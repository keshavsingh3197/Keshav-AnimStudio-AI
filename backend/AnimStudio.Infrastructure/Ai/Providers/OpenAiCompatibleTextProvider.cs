using System.Text;
using System.Text.Json;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Ai;
using AnimStudio.Application.Options;
using AnimStudio.Domain.Ai;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace AnimStudio.Infrastructure.Ai.Providers;

/// <summary>
/// Text generation against any endpoint that speaks OpenAI's <c>/chat/completions</c>.
/// </summary>
/// <remarks>
/// <para>
/// One class covers Groq, OpenRouter, Together, Ollama and LM Studio, because they all
/// implement the same request and response shape. Which one an instance is talking to comes
/// entirely from configuration - the id, base URL, model and whether it is local - so adding
/// another compatible service is a config entry, not a class.
/// </para>
/// <para>
/// The only place they genuinely differ is JSON mode, which older self-hosted builds do not
/// implement and reject outright. That is handled by degrading rather than by asking the
/// operator to find a flag: a request refused with a 400 while JSON mode was on is retried
/// once without it, and the prompt already instructs the model to answer in JSON, so the
/// schema check on the way out is what actually guarantees the shape either way.
/// </para>
/// </remarks>
public sealed class OpenAiCompatibleTextProvider(
    AiProviderId id,
    IAiHttpClientFactory clients,
    IAiSecretResolver secrets,
    IOptionsMonitor<AiOptions> options,
    ILogger<OpenAiCompatibleTextProvider> logger,
    IGoogleModelCatalog? googleCatalog = null)
    : HttpAiProviderBase(id, AiCapability.Text, clients, secrets, options, logger), ITextAiProvider
{
    private const string Endpoint = "chat/completions";
    private const string DefaultGeminiFallback = "gemini-3.8-flash";
    private const string SecondaryGeminiFallback = "gemini-4-carbon";

    private static readonly HashSet<string> ReasoningEfforts =
        new(["minimal", "low", "medium", "high"], StringComparer.Ordinal);

    // Set once the endpoint has refused a seed on its own (Gemini does), so later calls skip
    // the doomed first attempt instead of paying a 400 round-trip each time.
    private volatile bool _seedRefused;

    private bool IsGemini => string.Equals(Id.Value, KnownAiProviders.Gemini, StringComparison.OrdinalIgnoreCase);

    public async Task<AiTextResult> CompleteAsync(AiTextRequest request, CancellationToken ct)
    {
        if (_seedRefused && request.Seed is not null) request = request with { Seed = null };

        var wantsJson = !string.IsNullOrWhiteSpace(request.JsonSchema);
        var useJsonMode = wantsJson && ProviderOptions?.SupportsJsonMode != false;

        string? resolvedModel = null;
        if (IsGemini)
        {
            if (googleCatalog is not null)
            {
                resolvedModel = await googleCatalog
                    .ResolveModelAsync(GoogleModelCapability.Text, Model, ct: ct)
                    .ConfigureAwait(false);
            }
            else if (IGoogleModelCatalog.IsAutoModel(Model))
            {
                resolvedModel = DefaultGeminiFallback;
            }
        }

        try
        {
            return await AttemptWithBadRequestFallbackAsync(request, useJsonMode, resolvedModel, ct)
                .ConfigureAwait(false);
        }
        catch (AiProviderException ex) when (ex.Code == "endpoint-or-model-not-found" && IsGemini)
        {
            var failedModel = resolvedModel ?? Model;
            var fallbackModel = await ResolveGeminiFallbackAfterNotFoundAsync(failedModel, ct)
                .ConfigureAwait(false);

            if (string.IsNullOrWhiteSpace(fallbackModel)
                || string.Equals(fallbackModel, failedModel, StringComparison.OrdinalIgnoreCase))
            {
                throw;
            }

            Logger.LogWarning(
                "AI provider {ProviderId} reported unavailable model {OldModel} (404); retrying with {FallbackModel}.",
                Id.Value, failedModel ?? "(unset)", fallbackModel);

            return await AttemptWithBadRequestFallbackAsync(request, useJsonMode, fallbackModel, ct)
                .ConfigureAwait(false);
        }
    }

    private async Task<AiTextResult> AttemptWithBadRequestFallbackAsync(
        AiTextRequest request, bool useJsonMode, string? modelOverride, CancellationToken ct)
    {
        try
        {
            return await AttemptAsync(request, useJsonMode, modelOverride, ct).ConfigureAwait(false);
        }
        catch (AiProviderException ex) when (ex.Code == "bad-request" && (useJsonMode || request.Seed is not null))
        {
            // Optional fields some compatible endpoints refuse with a 400; the answer matters more than either.
            Logger.LogInformation(
                "AI provider {ProviderId} refused a request with JSON mode {JsonMode} and seed {HasSeed}; retrying without them.",
                Id.Value, useJsonMode, request.Seed is not null);

            var result = await AttemptAsync(request with { Seed = null }, useJsonMode: false, modelOverride, ct)
                .ConfigureAwait(false);

            // Only when the seed was the one optional field sent is it known to be the cause.
            if (!useJsonMode) _seedRefused = true;

            return result;
        }
    }

    private async Task<string?> ResolveGeminiFallbackAfterNotFoundAsync(string? failedModel, CancellationToken ct)
    {
        if (!string.IsNullOrWhiteSpace(failedModel))
            googleCatalog?.MarkUnavailable(failedModel);

        if (googleCatalog is not null)
        {
            await googleCatalog.RefreshAsync(bypassThrottle: false, ct).ConfigureAwait(false);
            var candidates = await googleCatalog
                .GetCandidateModelsAsync(GoogleModelCapability.Text, preferredModel: null, ct: ct)
                .ConfigureAwait(false);

            var next = candidates.FirstOrDefault(c =>
                !string.Equals(c, failedModel, StringComparison.OrdinalIgnoreCase));
            if (!string.IsNullOrWhiteSpace(next))
                return next;
        }

        if (!string.Equals(failedModel, DefaultGeminiFallback, StringComparison.OrdinalIgnoreCase))
            return DefaultGeminiFallback;

        if (!string.Equals(failedModel, SecondaryGeminiFallback, StringComparison.OrdinalIgnoreCase))
            return SecondaryGeminiFallback;

        return null;
    }

    private async Task<AiTextResult> AttemptAsync(
        AiTextRequest request, bool useJsonMode, string? modelOverride, CancellationToken ct)
    {
        var effectiveModel = modelOverride ?? Model;
        var messages = new List<object>(2);

        if (!string.IsNullOrWhiteSpace(request.SystemPrompt))
            messages.Add(new { role = "system", content = request.SystemPrompt });

        messages.Add(new { role = "user", content = request.Prompt });

        var body = new Dictionary<string, object?>(StringComparer.Ordinal)
        {
            ["messages"] = messages,
            ["max_tokens"] = Math.Clamp(request.MaxOutputTokens, 16, 32_768),
            ["temperature"] = Math.Clamp(request.Temperature, 0d, 2d),
            ["stream"] = false
        };

        // LM Studio serves whichever model is loaded and takes the field as advisory, so an
        // unset model is legitimate rather than a misconfiguration.
        if (!string.IsNullOrWhiteSpace(effectiveModel)) body["model"] = effectiveModel;

        // Sent only when the caller pinned one: an unrequested seed would make every call
        // for the same prompt return the identical answer, including a bad one.
        if (request.Seed is { } seed) body["seed"] = seed;

        if (useJsonMode) body["response_format"] = new { type = "json_object" };

        // Only a value the API defines is sent; anything else is operator input with no meaning there.
        if (ProviderOptions?.ReasoningEffort?.Trim().ToLowerInvariant() is { } effort &&
            ReasoningEfforts.Contains(effort))
        {
            body["reasoning_effort"] = effort;
        }

        using var response = await PostJsonAsync(Endpoint, body, ct).ConfigureAwait(false);

        var choice = FirstChoice(response.RootElement);
        var text = ReadContent(choice);

        if (string.IsNullOrWhiteSpace(text))
        {
            // A blank completion is how several services express a safety refusal. Treated
            // as a provider failure so the chain moves on instead of returning nothing.
            throw new AiProviderException("empty-response",
                $"'{Id.Value}' returned an empty completion.");
        }

        var truncated = choice.TryGetProperty("finish_reason", out var finish) &&
                        finish.ValueKind == JsonValueKind.String &&
                        string.Equals(finish.GetString(), "length", StringComparison.Ordinal);

        if (truncated && !string.IsNullOrWhiteSpace(request.JsonSchema))
        {
            // Truncated JSON cannot be repaired by guessing the closing braces.
            throw new AiProviderException("output-truncated",
                $"'{Id.Value}' hit the output limit before finishing its JSON response.");
        }

        if (truncated)
        {
            Logger.LogWarning(
                "AI provider {ProviderId} hit the {Limit}-token output limit; the text is cut short.",
                Id.Value, request.MaxOutputTokens);
        }

        var content = string.IsNullOrWhiteSpace(request.JsonSchema)
            ? text
            : AiJsonResponse.Require(text, request.JsonSchema!);

        var (promptTokens, completionTokens) = ReadUsage(response.RootElement);

        return new AiTextResult(
            content,
            new AiProvenance
            {
                ProviderId = Id.Value,
                Capability = AiCapability.Text,
                Model = effectiveModel,
                PromptTemplateKey = request.PromptTemplateKey,
                PromptTemplateVersion = request.PromptTemplateVersion,
                Seed = request.Seed,
                GeneratedAtUtc = DateTime.UtcNow
            },
            promptTokens,
            completionTokens);
    }

    private JsonElement FirstChoice(JsonElement root)
    {
        if (!root.TryGetProperty("choices", out var choices) ||
            choices.ValueKind != JsonValueKind.Array ||
            choices.GetArrayLength() == 0)
        {
            throw new AiProviderException("malformed-response",
                $"'{Id.Value}' returned no choices.");
        }

        return choices[0];
    }

    /// <summary>
    /// Reads <c>message.content</c>, which is normally a string but which some models
    /// behind OpenRouter return as an array of typed parts. Both are handled because the
    /// alternative is a provider that works for most models and mysteriously fails for a few.
    /// </summary>
    private static string? ReadContent(JsonElement choice)
    {
        if (!choice.TryGetProperty("message", out var message) ||
            message.ValueKind != JsonValueKind.Object)
        {
            return null;
        }

        if (!message.TryGetProperty("content", out var content)) return null;

        switch (content.ValueKind)
        {
            case JsonValueKind.String:
                return content.GetString();

            case JsonValueKind.Array:
                var builder = new StringBuilder();

                foreach (var part in content.EnumerateArray())
                {
                    if (part.ValueKind == JsonValueKind.String)
                    {
                        builder.Append(part.GetString());
                    }
                    else if (part.ValueKind == JsonValueKind.Object &&
                             part.TryGetProperty("text", out var partText) &&
                             partText.ValueKind == JsonValueKind.String)
                    {
                        builder.Append(partText.GetString());
                    }
                }

                return builder.Length == 0 ? null : builder.ToString();

            default:
                return null;
        }
    }

    private static (int? Prompt, int? Completion) ReadUsage(JsonElement root)
    {
        if (!root.TryGetProperty("usage", out var usage) ||
            usage.ValueKind != JsonValueKind.Object)
        {
            return (null, null);
        }

        return (Count(usage, "prompt_tokens"), Count(usage, "completion_tokens"));

        static int? Count(JsonElement usage, string name) =>
            usage.TryGetProperty(name, out var value) &&
            value.ValueKind == JsonValueKind.Number &&
            value.TryGetInt32(out var count)
                ? count
                : null;
    }
}

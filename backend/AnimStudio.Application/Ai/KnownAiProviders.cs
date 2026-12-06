using AnimStudio.Domain.Ai;

namespace AnimStudio.Application.Ai;

/// <summary>
/// The wire format a provider speaks. Several services share one - which is the whole
/// reason a single OpenAI-compatible implementation can cover Groq, OpenRouter, Together,
/// Ollama and LM Studio.
/// </summary>
public enum AiProviderFamily
{
    OpenAiCompatibleText = 1,
    PollinationsImage = 3,
    CloudflareWorkersAiImage = 4,
    HuggingFaceImage = 5,
    ComfyUiImage = 6,
    PiperSpeech = 7,
    OpenAiCompatibleTts = 8,
    WhisperCppTranscription = 9,
    OpenAiCompatibleAsr = 10,
    /// <summary>A signed-in command-line agent on this machine (Claude Code, Copilot CLI).</summary>
    LocalCliText = 12,
    /// <summary>Gemini's native <c>generateContent</c> with audio output; its OpenAI route has no speech.</summary>
    GeminiSpeech = 13,
    /// <summary>Gemini's native <c>generateContent</c> with image output (<c>gemini-2.5-flash-image</c>).</summary>
    GeminiImage = 14,
    /// <summary>Google Translate TTS (<c>gTTS</c>) keyless neural-style voice synthesis.</summary>
    GoogleTranslateTts = 15
}

/// <summary>
/// Everything needed to offer a provider in the admin console and to construct it, without
/// anyone having to know a base URL or a model name by heart.
/// </summary>
/// <param name="DefaultDailyRequestLimit">
/// A deliberately conservative reading of the service's published free allowance. It exists
/// so that the first time someone pastes a key they cannot burn a day's quota in a single
/// runaway batch; it is not a billing guarantee, and an operator can raise it.
/// </param>
public sealed record AiProviderDescriptor(
    string Id,
    AiCapability Capability,
    AiProviderFamily Family,
    string DisplayName,
    string? DefaultBaseUrl,
    string? DefaultModel,
    bool RunsLocally,
    string FreeTierNote,
    string? KeyUrl,
    string LicenseClass = "Unknown",
    int? DefaultDailyRequestLimit = null,
    IReadOnlyList<AiModelChoice>? Models = null)
{
    /// <summary>
    /// Whether a model may be asked for per request: one this catalogue offers, or the one the
    /// operator configured. Anything else is refused - a model name reaches a request path.
    /// </summary>
    public bool Allows(string model, string? configuredModel) =>
        (Models ?? []).Any(m => string.Equals(m.Id, model, StringComparison.Ordinal))
        || string.Equals(model, configuredModel, StringComparison.Ordinal);

    /// <summary>
    /// A provider on this machine needs no key; a hosted one does. Derived rather than
    /// declared, so a local endpoint can never be configured to send a key over the wire.
    /// </summary>
    public bool RequiresApiKey => !RunsLocally;

    public AiProviderId ProviderId => AiProviderId.Parse(Id);
}

/// <summary>A model a user may pick per request, with a label that says what it trades.</summary>
/// <param name="Detail">Quality, price and daily-limit differences, shown when the model is picked.</param>
/// <param name="Tier">Where it sits against its siblings: <c>best</c>, <c>balanced</c>, <c>cheaper</c>, <c>cheapest</c> or <c>legacy</c>.</param>
/// <param name="Recommended">The one picked when nothing is chosen.</param>
/// <param name="Source">Where this model entry came from: <c>live</c> (Google API) or <c>catalog</c> (built-in seed).</param>
/// <param name="Deprecated">True when Google has deprecated, retired, or rerouted this model.</param>
/// <param name="Available">False when missing from the live API catalog or recently 404'd.</param>
public sealed record AiModelChoice(
    string Id,
    string Label,
    string? Detail = null,
    string? Tier = null,
    bool Recommended = false,
    string Source = "catalog",
    bool Deprecated = false,
    bool Available = true);

/// <summary>
/// The catalogue of providers this build can actually construct.
/// </summary>
/// <remarks>
/// Only implemented providers appear here. A catalogue entry is a promise the admin console
/// makes to the user - offering one with no implementation behind it would let someone
/// configure a key, see it accepted, and get nothing.
/// </remarks>
public static class KnownAiProviders
{
    public const string Groq = "groq";
    public const string Gemini = "gemini";
    public const string OpenRouter = "openrouter";
    public const string Together = "together";
    public const string Ollama = "ollama";
    public const string LmStudio = "lmstudio";
    public const string Pollinations = "pollinations";
    public const string CloudflareWorkersAi = "cloudflare-ai";
    public const string HuggingFace = "huggingface";
    public const string ComfyUiLocal = "comfyui-local";
    public const string PiperLocal = "piper-local";
    public const string Kokoro = "kokoro";
    public const string GeminiTts = "gemini-tts";
    public const string GoogleTts = "gtts";
    public const string OpenAiTts = "openai-tts";
    public const string WhisperCppLocal = "whispercpp-local";
    public const string FasterWhisper = "faster-whisper";
    public const string GroqWhisper = "groq-whisper";
    public const string GeminiImage = "gemini-image";
    public const string OpenAiAsr = "openai-asr";
    public const string ClaudeCodeLocal = "claude-code";
    public const string CopilotCliLocal = "copilot-cli";

    public static IReadOnlyList<AiProviderDescriptor> All { get; } =
    [
        new(Groq, AiCapability.Text, AiProviderFamily.OpenAiCompatibleText,
            "Groq",
            "https://api.groq.com/openai/v1",
            "llama-3.3-70b-versatile",
            RunsLocally: false,
            "Free tier with a generous daily request allowance and very fast responses. " +
            "The best default for extraction work, which is many small calls.",
            "https://console.groq.com/keys",
            DefaultDailyRequestLimit: 900,
            Models:
            [
                new("llama-3.3-70b-versatile", "Llama 3.3 70B - best quality (recommended)",
                    "Large model: better writing and instruction-following. Free tier with a smaller daily token allowance.",
                    "best", Recommended: true),
                new("llama-3.1-8b-instant", "Llama 3.1 8B Instant - fastest, larger free allowance",
                    "Small model: much faster and a far bigger free daily allowance, but weaker writing and Hindi.",
                    "cheaper")
            ]),

        new(Gemini, AiCapability.Text, AiProviderFamily.OpenAiCompatibleText,
            "Google Gemini",
            "https://generativelanguage.googleapis.com/v1beta/openai",
            "gemini-3.8-flash",
            RunsLocally: false,
            "Free tier from Google AI Studio, no card needed. The strongest free choice for " +
            "Hindi and other Indian languages, so it suits YouTube titles and descriptions. " +
            "On the free tier Google may use prompts to improve its models - only public " +
            "video details are sent from the checkup.",
            "https://aistudio.google.com/apikey",
            DefaultDailyRequestLimit: 200,
            Models:
            [
                new("gemini-3.8-flash", "3.8 Flash - best quality (recommended)",
                    "Best writing and Hindi of the Flash family. Paid: $0.75 in / $3.75 out per 1M tokens " +
                    "(doubles on 1 Jan 2027) - a short story is well under 1 cent. Tier 1: 10K requests/day. " +
                    "Free tier without billing.",
                    "best", Recommended: true),
                new("gemini-4-carbon", "Gemini 4 Carbon - flagship quality",
                    "Next-generation Gemini 4 flagship with stronger reasoning and creative storytelling.",
                    "best"),
                new("gemini-4-neon", "Gemini 4 Neon - fast next-gen Flash",
                    "Fast, balanced Gemini 4 model suited to everyday scripts, titles, and Hindi narration drafts.",
                    "balanced"),
                new("gemini-3.1-pro-preview", "3.1 Pro (preview) - deepest reasoning, paid only",
                    "Stronger reasoning than Flash but slower. $2 in / $12 out per 1M tokens - about 3x 3.8 Flash. " +
                    "Tier 1: 250 requests/day. No free tier.",
                    "best"),
                new("gemini-3.6-flash", "3.6 Flash - previous Flash, same price",
                    "Same price and limits as 3.8 Flash with slightly lower quality; useful if 3.8 Flash is busy.",
                    "balanced"),
                new("gemini-3.5-flash-lite", "3.5 Flash-Lite - cheaper and faster",
                    "Good enough for titles and short scripts. $0.30 in / $2.50 out per 1M tokens - " +
                    "about 2.5x cheaper input than 3.8 Flash. Tier 1: 150K requests/day.",
                    "cheaper"),
                new("gemini-3.1-flash-lite", "3.1 Flash-Lite - cheapest, for bulk small calls",
                    "Lowest quality of the list. $0.25 in / $1.50 out per 1M tokens. Tier 1: 150K requests/day.",
                    "cheapest"),
                new("gemini-flash-latest", "Flash Latest - auto-tracks current Flash release",
                    "Always the newest Flash, so price and quality change when Google moves the alias.",
                    "balanced"),
                new("gemini-4-argon", "Gemini 4 Argon (legacy - superseded by Carbon/Neon)",
                    "Earlier Gemini 4 release superseded by Carbon and Neon.",
                    "legacy", Deprecated: true),
                new("gemini-2.5-flash", "2.5 Flash (deprecated - rerouted to 3.5 Flash-Lite)",
                    null, "legacy", Deprecated: true),
                new("gemini-2.5-flash-lite", "2.5 Flash-Lite (legacy)", null, "legacy", Deprecated: true)
            ]),


        new(OpenRouter, AiCapability.Text, AiProviderFamily.OpenAiCompatibleText,
            "OpenRouter",
            "https://openrouter.ai/api/v1",
            "meta-llama/llama-3.3-70b-instruct:free",
            RunsLocally: false,
            "Routes to many models behind one key, including several marked ':free'. " +
            "Useful as a third fallback because it rarely rate-limits at the same time as the others.",
            "https://openrouter.ai/keys",
            DefaultDailyRequestLimit: 200),

        new(Together, AiCapability.Text, AiProviderFamily.OpenAiCompatibleText,
            "Together AI",
            "https://api.together.xyz/v1",
            "meta-llama/Llama-3.3-70B-Instruct-Turbo-Free",
            RunsLocally: false,
            "Free endpoints for a small set of models.",
            "https://api.together.ai/settings/api-keys",
            DefaultDailyRequestLimit: 200),

        new(Ollama, AiCapability.Text, AiProviderFamily.OpenAiCompatibleText,
            "Ollama (local)",
            "http://localhost:11434/v1",
            "llama3.2",
            RunsLocally: true,
            "Runs on this machine, so there is no key, no quota and no request leaving the " +
            "network. Slower, and the only option that stays free at any volume.",
            KeyUrl: null),

        new(LmStudio, AiCapability.Text, AiProviderFamily.OpenAiCompatibleText,
            "LM Studio (local)",
            "http://localhost:1234/v1",
            null,
            RunsLocally: true,
            "Same as Ollama, for people who already run LM Studio's server. The model is " +
            "whichever one LM Studio has loaded, so the model name may be left empty.",
            KeyUrl: null),

        new(ClaudeCodeLocal, AiCapability.Text, AiProviderFamily.LocalCliText,
            "Claude Code (local session)",
            DefaultBaseUrl: null,
            DefaultModel: null,
            RunsLocally: true,
            "Uses the Claude Code CLI already signed in on this machine, so a Claude " +
            "subscription does the writing and no API key is stored here. Install Claude Code, " +
            "run \"claude\" once to sign in, then enable this. Runs with its tools switched off.",
            KeyUrl: null),

        new(CopilotCliLocal, AiCapability.Text, AiProviderFamily.LocalCliText,
            "GitHub Copilot CLI (local session)",
            DefaultBaseUrl: null,
            DefaultModel: null,
            RunsLocally: true,
            "Uses the GitHub Copilot CLI signed in on this machine (Copilot Pro, Business or " +
            "Enterprise). Run \"copilot\" once and /login, then enable this. Point the " +
            "executable at copilot.exe, not the npm .cmd shim.",
            KeyUrl: null),

        new(Pollinations, AiCapability.Image, AiProviderFamily.PollinationsImage,
            "Pollinations",
            "https://image.pollinations.ai",
            "flux",
            RunsLocally: false,
            "No account and no key - the one provider that works the moment it is switched " +
            "on. It sends the prompt in the URL, so it suits public material better than " +
            "private material.",
            KeyUrl: null,
            DefaultDailyRequestLimit: 500),

        new(GeminiImage, AiCapability.Image, AiProviderFamily.GeminiImage,
            "Google Gemini Image (Nano Banana)",
            "https://generativelanguage.googleapis.com/v1beta",
            "gemini-2.5-flash-image",
            RunsLocally: false,
            "Rich multi-character devotional and realistic story scene illustrations using Google Gemini image generation.",
            "https://aistudio.google.com/apikey",
            DefaultDailyRequestLimit: 150,
            Models:
            [
                new("nano-banana-2.1", "Nano Banana 2.1 - newest Gemini image model (recommended)",
                    "Latest Nano Banana native image generation with sharp character consistency and multi-scene styling.",
                    "best", Recommended: true),
                new("gemini-2.5-flash-image", "Gemini 2.5 Flash Image - fast scene illustration fallback",
                    "Fast multi-scene illustration and consistent character scenes.", "balanced")
            ]),

        new(ComfyUiLocal, AiCapability.Image, AiProviderFamily.ComfyUiImage,
            "ComfyUI (local)",
            "http://localhost:8188",
            null,
            RunsLocally: true,
            "Runs on this machine with no quota at all, which is the only way a " +
            "hundred-scene video gets a hundred backgrounds. Set the model to a checkpoint " +
            "filename your install has.",
            KeyUrl: null,
            LicenseClass: "PublicDomain"),

        new(CloudflareWorkersAi, AiCapability.Image, AiProviderFamily.CloudflareWorkersAiImage,
            "Cloudflare Workers AI",
            null,
            "@cf/black-forest-labs/flux-1-schnell",
            RunsLocally: false,
            "Free daily allowance. The base URL must include your account id: " +
            "https://api.cloudflare.com/client/v4/accounts/YOUR_ACCOUNT_ID/ai/run/",
            "https://dash.cloudflare.com/profile/api-tokens",
            DefaultDailyRequestLimit: 100),

        new(HuggingFace, AiCapability.Image, AiProviderFamily.HuggingFaceImage,
            "Hugging Face Inference",
            "https://api-inference.huggingface.co",
            "black-forest-labs/FLUX.1-schnell",
            RunsLocally: false,
            "The widest range of open models behind one key. A model that has been idle is " +
            "asleep, so the first request after a pause is slow rather than failed.",
            "https://huggingface.co/settings/tokens",
            DefaultDailyRequestLimit: 100),

        new(PiperLocal, AiCapability.Speech, AiProviderFamily.PiperSpeech,
            "Piper (local)",
            DefaultBaseUrl: null,
            DefaultModel: null,
            RunsLocally: true,
            "A narrated video is one call per line and a transcript has hundreds, which no " +
            "hosted free tier survives. Piper runs on the CPU with no quota at all. Set the " +
            "executable path and a folder of .onnx voices.",
            KeyUrl: null,
            LicenseClass: "PublicDomain"),

        new(Kokoro, AiCapability.Speech, AiProviderFamily.OpenAiCompatibleTts,
            "Kokoro (local server)",
            "http://localhost:8880/v1",
            "kokoro",
            RunsLocally: true,
            "Better-sounding than Piper and still local, for people already running " +
            "Kokoro-FastAPI. It implements the same route as the hosted services.",
            KeyUrl: null,
            LicenseClass: "PublicDomain"),

        new(GeminiTts, AiCapability.Speech, AiProviderFamily.GeminiSpeech,
            "Google Gemini speech",
            "https://generativelanguage.googleapis.com/v1beta",
            "gemini-3.8-flash-tts",
            RunsLocally: false,
            "Free on an AI Studio project without billing; paid per audio token once billing is on. 30 voices that speak any language plus Google's " +
            "per-language library and any voices designed in your Google project, with a " +
            "delivery style per line. It speaks Hindi and 100+ other languages, detected from " +
            "the line itself. The free daily allowance is small, so " +
            "it suits short videos rather than a long transcript. It needs its own copy of the " +
            "Gemini key, since credentials are held per provider id.",
            "https://aistudio.google.com/apikey",
            // Google's Tier 1 allowance for every TTS model is 100 a day; 90 keeps a margin for retries.
            DefaultDailyRequestLimit: 90,
            Models:
            [
                new("gemini-3.8-flash-tts", "3.8 Flash TTS - most natural voice (recommended)",
                    "Studio-grade, expressive, steady over long narration; 130+ languages. Audio $9 per 1M tokens " +
                    "(about $0.0023 per 10 s, roughly 1.4 cents per minute; doubles on 1 Jan 2027). Tier 1: 100 requests/day.",
                    "best", Recommended: true),
                new("gemini-3.8-flash-lite-tts", "3.8 Flash-Lite TTS - a third cheaper, faster",
                    "Slightly flatter delivery; 100+ languages. Audio $6 per 1M tokens (about $0.0015 per 10 s, " +
                    "roughly 0.9 cents per minute; doubles on 1 Jan 2027). Tier 1: 100 requests/day.",
                    "cheaper"),
                new("gemini-2.5-pro-preview-tts", "2.5 Pro TTS - Pro studio voice (paid)",
                    "Pro-tier studio audio ($20 per 1M tokens) with rich multi-speaker acting and dramatic nuance. Tier 1: 50 requests/day.",
                    "best"),
                new("gemini-2.5-flash-preview-tts", "2.5 Flash TTS (older)",
                    "Older generation. Audio $10 per 1M tokens - costs more than 3.8 Flash TTS and sounds worse.",
                    "legacy", Deprecated: true)
            ]),

        new(GoogleTts, AiCapability.Speech, AiProviderFamily.GoogleTranslateTts,
            "Google Translate TTS (gTTS)",
            "https://translate.google.com",
            "gtts-hi",
            RunsLocally: false,
            "Free Google Hindi & English voice engine with crisp Indian pronunciation across any machine, zero API key required.",
            KeyUrl: null,
            DefaultDailyRequestLimit: 2000,
            Models:
            [
                new("gtts-hi", "Google Hindi (gTTS) - recommended keyless voice",
                    "Consistent Google Hindi voice on every machine with zero local Windows SAPI robotics.", "best", Recommended: true),
                new("gtts-en", "Google English (gTTS)",
                    "Clear Google English narration.", "balanced")
            ]),

        new(OpenAiTts, AiCapability.Speech, AiProviderFamily.OpenAiCompatibleTts,
            "OpenAI-compatible speech",
            null,
            "tts-1",
            RunsLocally: false,
            "Any hosted service implementing /audio/speech. Paid rather than free, so it " +
            "belongs last in the chain if it is configured at all.",
            KeyUrl: null),

        new(WhisperCppLocal, AiCapability.Transcription, AiProviderFamily.WhisperCppTranscription,
            "whisper.cpp (local)",
            DefaultBaseUrl: null,
            DefaultModel: "ggml-base.en",
            RunsLocally: true,
            "The provider that makes a link-to-video run free: a match is an hour of audio " +
            "and every hosted recognizer meters by the minute. Nothing leaves the machine, " +
            "so a private recording stays private. Set the executable path, a folder of " +
            "ggml .bin models, and which one to load by its filename without the extension.",
            KeyUrl: null,
            LicenseClass: "PublicDomain"),

        new(FasterWhisper, AiCapability.Transcription, AiProviderFamily.OpenAiCompatibleAsr,
            "faster-whisper (local server)",
            "http://localhost:8000/v1",
            null,
            RunsLocally: true,
            "Several times faster than whisper.cpp on the same machine, for people already " +
            "running faster-whisper-server or Speaches. It implements the same route as the " +
            "hosted services, and serves whichever model it has loaded.",
            KeyUrl: null,
            LicenseClass: "PublicDomain"),

        new(GroqWhisper, AiCapability.Transcription, AiProviderFamily.OpenAiCompatibleAsr,
            "Groq Whisper",
            "https://api.groq.com/openai/v1",
            "whisper-large-v3-turbo",
            RunsLocally: false,
            "A free hosted recognizer, and far faster than transcribing on a machine with " +
            "no GPU. It needs its own copy of the Groq key: credentials are held per " +
            "provider id, and this is a separate id from the text provider on purpose, so " +
            "that turning one off does not turn off the other.",
            "https://console.groq.com/keys",
            DefaultDailyRequestLimit: 300,
            Models:
            [
                new("whisper-large-v3-turbo", "Whisper Large v3 Turbo - fast (recommended)",
                    "Nearly the accuracy of Large v3 at several times the speed, and cheaper per hour once past the free tier.",
                    "balanced", Recommended: true),
                new("whisper-large-v3", "Whisper Large v3 - most accurate, slower",
                    "Best accuracy, especially for Hindi and noisy audio; slower and costs more per hour.",
                    "best")
            ]),

        new(OpenAiAsr, AiCapability.Transcription, AiProviderFamily.OpenAiCompatibleAsr,
            "OpenAI-compatible transcription",
            null,
            "whisper-1",
            RunsLocally: false,
            "Any hosted service implementing /audio/transcriptions. Paid rather than free, " +
            "so it belongs last in the chain if it is configured at all.",
            KeyUrl: null)
    ];

    /// <summary>
    /// What a wire format can do. Needed for a provider this build has never heard of: an
    /// operator names a <c>Family</c> in configuration, and that is the only thing which
    /// says whether the id belongs in the Text chain or the Speech one.
    /// </summary>
    public static AiCapability CapabilityOf(AiProviderFamily family) => family switch
    {
        AiProviderFamily.OpenAiCompatibleText
            or AiProviderFamily.LocalCliText => AiCapability.Text,

        AiProviderFamily.PollinationsImage
            or AiProviderFamily.CloudflareWorkersAiImage
            or AiProviderFamily.HuggingFaceImage
            or AiProviderFamily.ComfyUiImage
            or AiProviderFamily.GeminiImage => AiCapability.Image,

        AiProviderFamily.PiperSpeech
            or AiProviderFamily.OpenAiCompatibleTts
            or AiProviderFamily.GeminiSpeech
            or AiProviderFamily.GoogleTranslateTts => AiCapability.Speech,

        AiProviderFamily.WhisperCppTranscription
            or AiProviderFamily.OpenAiCompatibleAsr => AiCapability.Transcription,

        // A new family with no case here would otherwise silently land in whichever chain
        // was listed first, so it is refused until someone states the answer.
        _ => throw new ArgumentOutOfRangeException(nameof(family), family, "Unknown provider family.")
    };

    public static IReadOnlyList<AiProviderDescriptor> For(AiCapability capability) =>
        [.. All.Where(d => d.Capability == capability)];

    public static AiProviderDescriptor? Find(string? id) =>
        id is null ? null : All.FirstOrDefault(d => string.Equals(d.Id, id, StringComparison.OrdinalIgnoreCase));
}

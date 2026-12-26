using System.Text.Json.Serialization;
using AnimStudio.Api.Common;
using AnimStudio.Api.Controllers;
using AnimStudio.Api.Security;
using AnimStudio.Application.Security;
using AnimStudio.Infrastructure;
using AnimStudio.Infrastructure.Settings;
using AnimStudio.Infrastructure.Storage;
using KeshavSingh.Core;
using Microsoft.AspNetCore.Mvc;

var builder = WebApplication.CreateBuilder(args);

// Every working folder hangs off Storage:DataRoot (see AppDataPaths), so the studio's files
// land where the config says - never under bin/ - and moving drives is one setting.
var dataPaths = AppDataPaths.Resolve(builder.Configuration, builder.Environment.ContentRootPath);
dataPaths.EnsureCreated();
builder.Services.AddSingleton(dataPaths);

// Rolling logs under <DataRoot>/logs - one file per day.
builder.Logging.AddProvider(new DailyFileLoggerProvider(dataPaths.Logs, "animstudio"));

// Settings changed in the admin console live in the WebSettings table. This source goes
// last, so a stored value wins over appsettings.json and the environment; it is filled from
// the database just before the app starts (below) and on every save or refresh.
var webSettings = new WebSettingsConfigurationSource();
((IConfigurationBuilder)builder.Configuration).Add(webSettings);
builder.Services.AddSingleton(webSettings);

builder.Services.AddAnimStudioInfrastructure(
    builder.Configuration,
    isDevelopment: builder.Environment.IsDevelopment());

// Who may administer this server, and who the caller is. Registered after the
// infrastructure so this ICurrentUser replaces the local-only one: in JWT mode the owner
// of a record is the token's subject, and every ownership check in the application already
// reads it from here.
builder.Services.AddAnimStudioAdminAccess(builder.Configuration, builder.Environment);
builder.Services.AddScoped<ICurrentUser, HttpContextCurrentUser>();
builder.Services.AddSingleton<AnimStudio.Application.Security.IStudioAccessEvaluator, AnimStudio.Infrastructure.Security.StudioAccessEvaluator>();
builder.Services.AddHttpClient();
builder.Services.AddIdentityProxyHttpClient();
builder.Services.AddSingleton<StudioIdentityClient>();

// Anonymous access requests are the one public write that costs the identity service something,
// so they are limited per address. The partition is the TCP peer, never a header a caller writes.
builder.Services.AddRateLimiter(limiter =>
{
    limiter.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    limiter.AddPolicy(StudioSignupLimits.PolicyName, context =>
        System.Threading.RateLimiting.RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new System.Threading.RateLimiting.FixedWindowRateLimiterOptions
            {
                PermitLimit = StudioSignupLimits.PermitsPerWindow,
                Window = StudioSignupLimits.Window,
                QueueLimit = 0,
            }));

    // Reading a video with AI sends the whole video to the operator's Gemini key; limited per signed-in user
    // (the token's subject, which the authorization step has already checked), the address only as a fallback.
    limiter.AddPolicy(VideoUnderstandingLimits.PolicyName, context =>
        System.Threading.RateLimiting.RateLimitPartition.GetFixedWindowLimiter(
            context.User.FindFirst("sub")?.Value
                ?? context.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                ?? "ip:" + (context.Connection.RemoteIpAddress?.ToString() ?? "unknown"),
            _ => new System.Threading.RateLimiting.FixedWindowRateLimiterOptions
            {
                PermitLimit = VideoUnderstandingLimits.PermitsPerWindow,
                Window = VideoUnderstandingLimits.Window,
                QueueLimit = 0,
            }));

    // Speaking or rewriting a cartoon's script spends the operator's AI keys; limited per signed-in user the same way.
    limiter.AddPolicy(CartoonScriptLimits.PolicyName, context =>
        System.Threading.RateLimiting.RateLimitPartition.GetFixedWindowLimiter(
            context.User.FindFirst("sub")?.Value
                ?? context.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                ?? "ip:" + (context.Connection.RemoteIpAddress?.ToString() ?? "unknown"),
            _ => new System.Threading.RateLimiting.FixedWindowRateLimiterOptions
            {
                PermitLimit = CartoonScriptLimits.PermitsPerWindow,
                Window = CartoonScriptLimits.Window,
                QueueLimit = 0,
            }));
});

// Enums cross the wire as names, not numbers. Responses already map them with ToString(),
// so without this a client would have to READ "Fade" and WRITE 1 - and a reordered enum
// would silently change what an old client's number meant.
builder.Services.AddControllers()
    .ConfigureApplicationPartManager(manager =>
    {
        // Exclude external KeshavSingh.Auth controller to avoid ambiguous route collision
        var authParts = manager.ApplicationParts
            .Where(p => string.Equals(p.Name, "KeshavSingh.Auth", StringComparison.OrdinalIgnoreCase))
            .ToList();
        foreach (var p in authParts)
        {
            manager.ApplicationParts.Remove(p);
        }
    })
    .ConfigureApiBehaviorOptions(options =>
    {
        options.InvalidModelStateResponseFactory = context =>
        {
            var errors = context.ModelState
                .Where(e => e.Value?.Errors.Count > 0)
                .SelectMany(e => e.Value!.Errors.Select(err => new ApiError(
                    e.Key.ToLowerInvariant(),
                    !string.IsNullOrWhiteSpace(err.ErrorMessage) ? err.ErrorMessage : "Invalid field value",
                    e.Key)))
                .ToArray();

            var firstMsg = errors.FirstOrDefault()?.Message ?? "Validation failed.";
            return new BadRequestObjectResult(ApiResponse<EmptyPayload>.Fail(firstMsg, errors));
        };
    })
    .AddJsonOptions(options =>
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddOpenApi();

// One envelope for every failure, and nothing internal in it.
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddProblemDetails();

// CORS comes from KeshavSingh.Core so the whole family shares one policy definition.
// Localhost is allowed in development only - in production it buys nothing and would
// leave http://localhost:* as a credentialed origin.
const string CorsPolicy = "AnimStudioCors";
var allowedOrigins = builder.Configuration.GetSection("AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddKeshavSsoCors(
    CorsPolicy,
    allowedOrigins,
    allowLocalhost: builder.Environment.IsDevelopment());

builder.Services.PostConfigure<Microsoft.AspNetCore.Cors.Infrastructure.CorsOptions>(cors =>
{
    var policy = cors.GetPolicy(CorsPolicy);
    if (policy is null) return;
    foreach (var header in (string[])
        [
            "X-Model-Id", "X-Model-Name", "X-Device-Used", "X-Encoder",
            "X-Elapsed-Ms", "X-Frames-Generated", "X-Video-Duration", "X-Conversion-Notes",
            "X-Preview-Token", "X-Prompt-Used"
        ])
    {
        if (!policy.ExposedHeaders.Contains(header))
            policy.ExposedHeaders.Add(header);
    }
});

var app = builder.Build();

// Before any hosted service starts and reads its options.
await WebSettingsService.LoadAtStartupAsync(app.Services, CancellationToken.None);

app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

// Baseline headers on every response. Cheap, and each one closes a class of attack that
// does not otherwise show up in testing.
app.Use(async (context, next) =>
{
    var headers = context.Response.Headers;
    headers["X-Content-Type-Options"] = "nosniff";
    headers["X-Frame-Options"] = "DENY";
    headers["Referrer-Policy"] = "no-referrer";
    await next();
});

app.UseCors(CorsPolicy);
app.UseStaticFiles();

// Authentication before authorization, and both before the endpoints they guard. In the
// local modes the scheme authenticates nobody and exists only to turn a failed policy into
// a clean 403 - see AdminAccessSetup.
app.UseAuthentication();

// A bearer token that failed validation (expired, wrong key) is refused outright rather than
// quietly downgraded to another identity: the 401 is what tells the SPA to refresh its token
// and retry. Endpoints marked [AllowAnonymous] (sign-in, session) still answer.
app.Use(async (context, next) =>
{
    if (context.Request.Headers.Authorization.Count > 0 &&
        context.User.Identity?.IsAuthenticated != true &&
        context.GetEndpoint()?.Metadata.GetMetadata<Microsoft.AspNetCore.Authorization.IAllowAnonymous>() is null)
    {
        app.Logger.LogWarning("Rejected bearer token on {Method} {Path} from {RemoteIp}",
            context.Request.Method, context.Request.Path, context.Connection.RemoteIpAddress);
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        await context.Response.WriteAsJsonAsync(ApiResponse<EmptyPayload>.Fail(
            "Your session has expired. Sign in again.",
            new ApiError("session-expired", "Your session has expired. Sign in again.")));
        return;
    }
    await next();
});

app.UseAuthorization();

app.UseRateLimiter();

app.MapControllers();

app.MapGet("/health", () => Results.Ok(new { status = "ok" })).AllowAnonymous();

app.Run();

using System.Text;
using System.Text.Encodings.Web;
using AnimStudio.Api.Common;
using AnimStudio.Application.Options;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace AnimStudio.Api.Security;

/// <summary>
/// Wires up the admin authorization boundary, and refuses to start in a configuration
/// that would leave it open.
/// </summary>
public static class AdminAccessSetup
{
    /// <summary>
    /// HS256 needs a key with at least as much entropy as the digest it produces. A shorter
    /// one is accepted by the algorithm and is not worth the trouble of having a boundary.
    /// </summary>
    private const int MinimumSigningKeyBytes = 32;

    /// <summary>Picks bearer or media-ticket authentication per request.</summary>
    private const string DefaultScheme = "AnimStudio";

    public static IServiceCollection AddAnimStudioAdminAccess(
        this IServiceCollection services,
        IConfiguration configuration,
        IWebHostEnvironment environment)
    {
        services.Configure<AdminOptions>(configuration.GetSection(AdminOptions.Section));

        var options = configuration.GetSection(AdminOptions.Section).Get<AdminOptions>()
                      ?? new AdminOptions();

        Validate(options, environment);

        services.AddHttpContextAccessor();
        services.AddSingleton<IAuthorizationHandler, AdminRequirementHandler>();

        var signingKey = options.Jwt.SigningKey;
        var hasKey = !string.IsNullOrWhiteSpace(signingKey) &&
                     Encoding.UTF8.GetByteCount(signingKey) >= MinimumSigningKeyBytes;

        services.AddDataProtection();
        services.AddSingleton<MediaTicketService>();

        services
            .AddAuthentication(DefaultScheme)
            // A media element's request carries no bearer header, so a marked media endpoint
            // may be authenticated by its ticket instead; everything else is the bearer token.
            .AddPolicyScheme(DefaultScheme, DefaultScheme, policy =>
                policy.ForwardDefaultSelector = context => MediaTicketService.Applies(context)
                    ? MediaTicketAuthenticationHandler.SchemeName
                    : JwtBearerDefaults.AuthenticationScheme)
            .AddScheme<AuthenticationSchemeOptions, MediaTicketAuthenticationHandler>(
                MediaTicketAuthenticationHandler.SchemeName, _ => { })
            .AddJwtBearer(bearer =>
            {
                bearer.UseSecurityTokenValidators = true;
                bearer.MapInboundClaims = false;
                bearer.RequireHttpsMetadata = !environment.IsDevelopment();
                // Every token must be signed with the family key, in HS256, by the family
                // issuer for the family audience. Without a key there is nothing to verify a
                // signature against, so every token is refused (fail closed) and the local
                // modes fall back to their single local user - an unsigned token is never
                // accepted, since anyone could write one naming any user, admin included.
                bearer.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidIssuer = options.Jwt.Issuer,
                    ValidAudience = options.Jwt.Audience,
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    RequireExpirationTime = true,
                    ClockSkew = TimeSpan.FromSeconds(60),
                    RequireSignedTokens = true,
                    ValidateIssuerSigningKey = true,
                    ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
                    IssuerSigningKey = hasKey
                        ? new SymmetricSecurityKey(Encoding.UTF8.GetBytes(signingKey!))
                        : null
                };

                bearer.Events = new JwtBearerEvents
                {
                    OnAuthenticationFailed = ctx =>
                    {
                        Console.Error.WriteLine($"[JwtBearer] Auth failed: {ctx.Exception.Message}");
                        return Task.CompletedTask;
                    },
                    OnTokenValidated = ctx =>
                    {
                        // Token validated
                        return Task.CompletedTask;
                    },
                    OnChallenge = async ctx =>
                    {
                        ctx.HandleResponse();
                        ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
                        ctx.Response.ContentType = "application/json";
                        await ctx.Response.WriteAsJsonAsync(ApiResponse<EmptyPayload>.Fail(
                            "Sign in with an administrator account to access settings.",
                            new ApiError("admin-unauthorized", "Sign in with an administrator account to access settings.")));
                    },
                    OnForbidden = async ctx =>
                    {
                        ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
                        ctx.Response.ContentType = "application/json";
                        await ctx.Response.WriteAsJsonAsync(ApiResponse<EmptyPayload>.Fail(
                            "Administration is only available to accounts with the Admin role.",
                            new ApiError("admin-forbidden", "Administration is only available to accounts with the Admin role.")));
                    }
                };
            });

        services.AddAuthorization(auth =>
        {
            auth.AddPolicy(AdminAccess.Policy, policy => policy.AddRequirements(new AdminRequirement()));

            // In JWT mode every endpoint requires a signed token, not just the admin ones -
            // record ownership is read from the token's subject, so an anonymous request
            // has no owner to check against. The local modes have exactly one user and no
            // sign-in, so they keep the open API they have always had.
            if (options.Mode == AdminAccessMode.Jwt && !options.AnonymousPolicy.Enabled)
            {
                auth.FallbackPolicy = new AuthorizationPolicyBuilder()
                    .RequireAuthenticatedUser()
                    .Build();
            }
        });

        return services;
    }

    /// <summary>
    /// Fails closed at startup rather than at the first admin request, because the
    /// dangerous configurations here are the ones nobody would notice working.
    /// </summary>
    private static void Validate(AdminOptions options, IWebHostEnvironment environment)
    {
        // In any mode: a key that is set but too short would refuse every sign-in without a
        // word, which is worse than not starting.
        if (!string.IsNullOrWhiteSpace(options.Jwt.SigningKey) &&
            Encoding.UTF8.GetByteCount(options.Jwt.SigningKey) < MinimumSigningKeyBytes)
        {
            throw new InvalidOperationException(
                $"Admin:Jwt:SigningKey is shorter than {MinimumSigningKeyBytes} bytes, which is " +
                "too short for HS256. Use the family signing key.");
        }

        if (options.Mode == AdminAccessMode.Jwt)
        {
            var key = options.Jwt.SigningKey;

            if (string.IsNullOrWhiteSpace(key))
            {
                throw new InvalidOperationException(
                    "Admin:Mode is Jwt but no signing key is configured. The key is a secret and " +
                    "must never be committed to appsettings.json. Supply it with either:\n" +
                    "  dotnet user-secrets set \"Admin:Jwt:SigningKey\" \"<the family signing key>\"\n" +
                    "or the environment variable Admin__Jwt__SigningKey.\n" +
                    "It has to be byte-identical to the key used by the identity provider.");
            }

            if (Encoding.UTF8.GetByteCount(key) < MinimumSigningKeyBytes)
            {
                throw new InvalidOperationException(
                    $"Admin:Jwt:SigningKey is shorter than {MinimumSigningKeyBytes} bytes, which is " +
                    "too short for HS256. Use the family signing key.");
            }

            return;
        }

        // Disabled admits nobody, so it is safe anywhere - it is the setting this method's
        // own message recommends for a production server nobody administers.
        if (options.Mode == AdminAccessMode.Disabled || !environment.IsProduction()) return;

        // Reached only by a deployment that left the development default in place. Behind a
        // reverse proxy the TCP peer is the proxy, which can be loopback - so LocalOnly in
        // Production is not a weaker boundary, it is potentially no boundary at all.
        throw new InvalidOperationException(
            $"Admin:Mode is {options.Mode} in the Production environment, which is refused. " +
            "LocalOnly trusts the connection's peer address, and behind a reverse proxy that " +
            "peer is the proxy rather than the caller. Set Admin:Mode to Jwt and configure " +
            "Admin:Jwt:SigningKey, or to Disabled to switch the admin API off entirely.");
    }
}

/// <summary>
/// The authentication scheme used when there is no token to validate: it authenticates
/// nobody, and turns a failed authorization policy into a clean 403 in the standard
/// envelope instead of an empty body.
/// </summary>
public sealed class RefusalAuthenticationHandler(
    IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory logger,
    UrlEncoder encoder) : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    public const string SchemeName = "AnimStudioLocal";

    protected override Task<AuthenticateResult> HandleAuthenticateAsync() =>
        Task.FromResult(AuthenticateResult.NoResult());

    protected override Task HandleChallengeAsync(AuthenticationProperties properties) => Deny();

    protected override Task HandleForbiddenAsync(AuthenticationProperties properties) => Deny();

    private Task Deny()
    {
        const string message =
            "Administration is only available from the machine this server runs on.";

        Response.StatusCode = StatusCodes.Status403Forbidden;

        return Response.WriteAsJsonAsync(
            ApiResponse<EmptyPayload>.Fail(message, new ApiError("admin-forbidden", message)));
    }
}

using System.Net;
using System.Security.Claims;
using System.Text.Json;
using AnimStudio.Application.Options;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.Options;

namespace AnimStudio.Api.Security;

/// <summary>The one authorization policy guarding every administrative endpoint.</summary>
public static class AdminAccess
{
    public const string Policy = "AnimStudioAdmin";
}

/// <summary>
/// Whether a caller may administer this server, stated once.
/// </summary>
/// <remarks>
/// <para>
/// Pure and static so that the authorization handler and the endpoint that tells the UI
/// whether to show an admin link cannot disagree. A second, more generous copy of this
/// rule written for the UI's convenience is the classic way an admin console ends up
/// showing controls that the server then refuses - or worse, the other way round.
/// </para>
/// <para>
/// The loopback test reads the connection's remote address, which is the TCP peer. It
/// deliberately ignores <c>X-Forwarded-For</c> and every other header: a header is written
/// by whoever sent the request, so honouring one would let any caller claim to be local.
/// That is also why <see cref="AdminAccessMode.LocalOnly"/> is refused in Production, where
/// a reverse proxy is normal - see <c>AdminAccessSetup</c>.
/// </para>
/// </remarks>
public static class AdminAccessRules
{
    public static bool IsAdmitted(AdminOptions options, HttpContext? http, ClaimsPrincipal? user)
    {
        // Unauthenticated callers or guests without authenticated tokens can NEVER administer the server
        if (user?.Identity?.IsAuthenticated != true)
        {
            return false;
        }

        // Must possess the Admin role
        if (!HasAdminRole(user, options.Jwt))
        {
            return false;
        }

        return options.Mode switch
        {
            // Both, not either: a signed-in admin, connecting from this machine. An admin
            // elsewhere uses Jwt mode; local mode must not be a second, unnamed token mode.
            AdminAccessMode.LocalOnly => IsLoopback(http),
            AdminAccessMode.Jwt => true,
            _ => false
        };
    }

    public static bool IsLoopback(HttpContext? http)
    {
        var address = http?.Connection.RemoteIpAddress;

        if (address is null) return false;

        // ::ffff:127.0.0.1 is loopback wearing a v6 hat, and is what Kestrel reports on a
        // dual-stack listener.
        if (address.IsIPv4MappedToIPv6) address = address.MapToIPv4();

        return IPAddress.IsLoopback(address);
    }

    private static bool HasAdminRole(ClaimsPrincipal? user, AdminJwtOptions jwt)
    {
        if (user?.Identity?.IsAuthenticated != true) return false;

        return user.Claims.Any(claim =>
        {
            var isRoleType = claim.Type == jwt.RoleClaim ||
                             claim.Type == ClaimTypes.Role ||
                             claim.Type.Equals("role", StringComparison.OrdinalIgnoreCase) ||
                             claim.Type.Equals("roles", StringComparison.OrdinalIgnoreCase);

            // Exact and case-sensitive: role names are a contract shared with the identity
            // provider. Matching loosely ("admin", or any role containing "Admin") is how a
            // typo or an unrelated role such as "NotAdmin" becomes an escalation.
            return isRoleType && RoleValues(claim.Value)
                .Any(role => string.Equals(role, jwt.AdminRole, StringComparison.Ordinal));
        });
    }

    /// <summary>
    /// The role names in one claim value: usually a single name, but some tokens carry the
    /// whole list as a JSON array string, e.g. <c>["Admin","Editor"]</c>.
    /// </summary>
    private static IEnumerable<string> RoleValues(string value)
    {
        var trimmed = value.Trim();
        if (!(trimmed.StartsWith('[') && trimmed.EndsWith(']'))) return [trimmed];

        try
        {
            using var doc = JsonDocument.Parse(trimmed);
            return doc.RootElement.ValueKind == JsonValueKind.Array
                ? doc.RootElement.EnumerateArray()
                    .Where(item => item.ValueKind == JsonValueKind.String)
                    .Select(item => item.GetString()!)
                    .ToList()
                : [trimmed];
        }
        catch (JsonException)
        {
            // Not JSON after all: the bracketed text is itself the role name.
            return [trimmed];
        }
    }
}

public sealed class AdminRequirement : IAuthorizationRequirement;

/// <summary>
/// Applies <see cref="AdminAccessRules"/> and records every refusal, because an
/// authorization failure is a security event and is worth being able to see afterwards.
/// </summary>
public sealed class AdminRequirementHandler(
    IOptionsMonitor<AdminOptions> options,
    IHttpContextAccessor accessor,
    ILogger<AdminRequirementHandler> logger) : AuthorizationHandler<AdminRequirement>
{
    protected override Task HandleRequirementAsync(
        AuthorizationHandlerContext context, AdminRequirement requirement)
    {
        var settings = options.CurrentValue;
        var http = accessor.HttpContext;

        if (AdminAccessRules.IsAdmitted(settings, http, context.User))
        {
            context.Succeed(requirement);
            return Task.CompletedTask;
        }

        // Who, where and what - and nothing that could itself be sensitive. The subject
        // claim is an opaque id, never a name or an address.
        logger.LogWarning(
            "Admin access refused at {TimestampUtc:o}: mode {Mode}, path {Path}, " +
            "remote {RemoteAddress}, authenticated {Authenticated}, subject {Subject}.",
            DateTimeOffset.UtcNow,
            settings.Mode,
            http?.Request.Path.Value ?? "(none)",
            http?.Connection.RemoteIpAddress?.ToString() ?? "(unknown)",
            context.User.Identity?.IsAuthenticated == true,
            context.User.FindFirst(settings.Jwt.SubjectClaim)?.Value ?? "(none)");

        return Task.CompletedTask;
    }
}

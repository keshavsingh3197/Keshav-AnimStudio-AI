using AnimStudio.Api.Security;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.FileProviders;

namespace AnimStudio.Application.Tests.Admin;

/// <summary>
/// The start-up check on how the admin API is protected: it refuses the configurations that
/// would quietly leave it open, and accepts the ones that cannot.
/// </summary>
public class AdminAccessSetupTests
{
    private sealed class Host(string environmentName) : IWebHostEnvironment
    {
        public string EnvironmentName { get; set; } = environmentName;
        public string ApplicationName { get; set; } = "AnimStudio.Api";
        public string WebRootPath { get; set; } = string.Empty;
        public IFileProvider WebRootFileProvider { get; set; } = new NullFileProvider();
        public string ContentRootPath { get; set; } = string.Empty;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }

    // Test-only filler of the minimum length; never a real key.
    private static readonly string LongEnoughKey = new('k', 32);

    private static void Start(string environment, params (string Key, string Value)[] settings)
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(settings.Select(s => new KeyValuePair<string, string?>(s.Key, s.Value)))
            .Build();
        new ServiceCollection().AddAnimStudioAdminAccess(configuration, new Host(environment));
    }

    [Fact]
    public void Production_accepts_the_admin_api_switched_off()
    {
        // The refusal message for LocalOnly recommends exactly this setting.
        var error = Record.Exception(() => Start("Production", ("Admin:Mode", "Disabled")));

        Assert.Null(error);
    }

    [Fact]
    public void Production_accepts_token_mode_with_a_long_enough_key()
    {
        var error = Record.Exception(() => Start("Production",
            ("Admin:Mode", "Jwt"), ("Admin:Jwt:SigningKey", LongEnoughKey)));

        Assert.Null(error);
    }

    [Fact]
    public void Production_refuses_local_only_access_because_behind_a_proxy_every_caller_looks_local()
    {
        var error = Assert.Throws<InvalidOperationException>(() => Start("Production", ("Admin:Mode", "LocalOnly")));

        Assert.Contains("Disabled", error.Message);
    }

    [Fact]
    public void Production_refuses_the_development_default_when_no_mode_is_set()
    {
        Assert.Throws<InvalidOperationException>(() => Start("Production"));
    }

    [Theory]
    [InlineData("")]
    [InlineData("too-short-for-hs256")]
    public void Token_mode_refuses_a_missing_or_short_key(string key)
    {
        Assert.Throws<InvalidOperationException>(() => Start("Production",
            ("Admin:Mode", "Jwt"), ("Admin:Jwt:SigningKey", key)));
    }

    [Fact]
    public void Development_allows_local_only_access()
    {
        var error = Record.Exception(() => Start("Development", ("Admin:Mode", "LocalOnly")));

        Assert.Null(error);
    }
}

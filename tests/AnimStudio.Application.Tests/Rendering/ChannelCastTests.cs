using AnimStudio.Domain.Ai;
using AnimStudio.Domain.Rendering;

namespace AnimStudio.Application.Tests.Rendering;

public sealed class ChannelCastTests
{
    [Fact]
    public void Normalize_keeps_order_drops_blanks_and_repeats_and_keeps_the_marked_main()
    {
        var cast = ChannelCast.Normalize([("bunty", false), (" ", false), ("masterji", true), ("bunty", true), ("mummy", false)]);

        Assert.Equal(["bunty", "masterji", "mummy"], cast.Select(m => m.VaultCharacterId));
        Assert.Equal("masterji", Assert.Single(cast, m => m.IsMain).VaultCharacterId);
    }

    [Fact]
    public void Normalize_makes_the_first_character_main_when_none_is_marked()
    {
        var cast = ChannelCast.Normalize([("bunty", false), ("mummy", false)]);

        Assert.Equal("bunty", Assert.Single(cast, m => m.IsMain).VaultCharacterId);
    }

    [Fact]
    public void Normalize_keeps_only_one_main_when_several_are_marked()
    {
        var cast = ChannelCast.Normalize([("a", true), ("b", true)]);

        Assert.Equal("a", Assert.Single(cast, m => m.IsMain).VaultCharacterId);
    }

    [Fact]
    public void Normalize_caps_the_cast()
    {
        var cast = ChannelCast.Normalize(Enumerable.Range(0, 40).Select(i => ((string?)$"c{i}", false)));

        Assert.Equal(ChannelCast.MaxMembers, cast.Count);
    }

    [Fact]
    public void Normalize_of_nothing_is_an_empty_cast()
    {
        Assert.Empty(ChannelCast.Normalize([]));
    }

    [Fact]
    public void CastFor_reads_a_channels_own_cast_and_falls_back_to_the_default_for_a_deleted_channel()
    {
        var settings = new AiSettings
        {
            DefaultCast = [new ChannelCastMember { VaultCharacterId = "default-hero", IsMain = true }],
            Channels = [new BrandChannel { Id = "comedy", Name = "Comedy", Cast = [new ChannelCastMember { VaultCharacterId = "bunty", IsMain = true }] }],
        };

        Assert.Equal("bunty", Assert.Single(settings.CastFor("comedy")).VaultCharacterId);
        Assert.Equal("default-hero", Assert.Single(settings.CastFor(null)).VaultCharacterId);
        Assert.Equal("default-hero", Assert.Single(settings.CastFor("gone")).VaultCharacterId);
    }

    [Fact]
    public void Making_a_channel_the_default_takes_its_cast_with_it()
    {
        var comedy = new BrandChannel { Id = "comedy", Name = "Comedy", Cast = [new ChannelCastMember { VaultCharacterId = "bunty", IsMain = true }] };
        var settings = new AiSettings
        {
            DefaultCast = [new ChannelCastMember { VaultCharacterId = "default-hero", IsMain = true }],
            Channels = [comedy],
        };

        settings.SwapWithDefault(comedy);

        Assert.Equal("bunty", Assert.Single(settings.DefaultCast).VaultCharacterId);
        Assert.Equal("default-hero", Assert.Single(comedy.Cast).VaultCharacterId);
    }
}

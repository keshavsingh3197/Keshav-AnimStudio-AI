using AnimStudio.Application.Rendering;

namespace AnimStudio.Application.Tests.Rendering;

public sealed class LabOfficeSettingTests
{
    [Theory]
    [InlineData("research lab", SceneSetting.Lab)]
    [InlineData("the science laboratory at night", SceneSetting.Lab)]
    [InlineData("aboard the space station", SceneSetting.Lab)]
    [InlineData("the robot is ready for the experiment", SceneSetting.Lab)]
    [InlineData("प्रयोगशाला", SceneSetting.Lab)]
    [InlineData("office", SceneSetting.Office)]
    [InlineData("the boardroom on the top floor", SceneSetting.Office)]
    [InlineData("दफ्तर", SceneSetting.Office)]
    [InlineData("busy city street", SceneSetting.ModernCity)]
    [InlineData("a tech startup street", SceneSetting.ModernCity)]
    [InlineData("stars in deep space", SceneSetting.Cosmos)]
    public void Lab_and_office_words_pick_their_own_sets(string text, SceneSetting expected) =>
        Assert.Equal(expected, SceneDirectives.InferSetting(text));

    [Fact]
    public void A_word_that_only_contains_lab_is_not_a_lab() =>
        Assert.NotEqual(SceneSetting.Lab, SceneDirectives.InferSetting("label the labour union"));

    [Theory]
    [InlineData(SceneSetting.Lab)]
    [InlineData(SceneSetting.Office)]
    public void Lab_and_office_are_indoor_sets(SceneSetting setting) =>
        Assert.Equal(ProceduralSceneTheme.ComedyStage3D, SceneDirectives.ThemeFor(setting, ProceduralSceneTheme.CosmosSacred3D));
}

using System;
using System.Collections.Generic;

namespace AnimStudio.UnityStudio
{
    [Serializable]
    public sealed class UnityRenderJob
    {
        public int width = 720;
        public int height = 1280;
        public int fps = 24;
        public int durationSeconds = 15;
        public int totalFrames = 360;
        public int startFrame = 0;
        public int endFrame = 360;
        public int seed = 42;
        public string theme = "Auto";
        public string vfxStyle = "Auto";
        public bool enableDynamicCamera = true;
        public bool isSeamlessLoop = false;
        public bool isComedyMode = false;
        public int uniqueVariant = 0;
        public string topCategoryLabel;
        public string footerLabel;
        public bool showWatermark = true;
        public string title;
        public UnityPalette palette = new UnityPalette();
        public bool hasCharacters = false;
        public UnityCharacterSpec leftCharacter;
        public UnityCharacterSpec rightCharacter;
        public List<UnityCharacterSpec> supportingCast = new List<UnityCharacterSpec>();
        public List<UnityTurn> turns = new List<UnityTurn>();
        public List<UnityMemeCue> memeCues = new List<UnityMemeCue>();
        public List<UnitySceneRun> sceneRuns = new List<UnitySceneRun>();
        public float[] speechEnvelope;
        public int backdropCount = 0;
        public UnityStageLayout stageLayout;
    }

    [Serializable]
    public sealed class UnityPalette
    {
        public string primaryHex = "#EA580C";
        public string secondaryHex = "#F59E0B";
        public string speakerAHex = "#38BDF8";
        public string speakerBHex = "#FB923C";
        public string topBackdropHex = "#1A1230";
        public string midBackdropHex = "#281845";
        public string botBackdropHex = "#0D0B18";
        public string headerBadgeText;
    }

    [Serializable]
    public sealed class UnityCharacterSpec
    {
        public string slot = "Left";
        public string name = "Speaker";
        public string role = "ComicBobble";
        public string robeHex;
        public bool? hasGlasses;
        public string voiceId;
    }

    [Serializable]
    public sealed class UnityTurn
    {
        public int index;
        public double startSeconds;
        public double endSeconds;
        public string slot = "Left";
        public string speakerName = string.Empty;
        public string text = string.Empty;
        public bool isTitleHook;
        public string speakerRole;
        public string sceneBackdropCue;
        public string emotion;
        public string action;
        public string listenerAction;
        public string cameraShot;
        public string stageTarget;
        public string speakerProp;
        public string listenerProp;
        public string listenerEmotion;
    }

    [Serializable]
    public sealed class UnityMemeCue
    {
        public int afterTurnIndex;
        public string name = string.Empty;
        public string caption;
        public double seconds;
        public double startSeconds;
    }

    [Serializable]
    public sealed class UnitySceneRun
    {
        public double startSeconds;
        public double endSeconds;
        public string setting;
        public string timeOfDay;
        public int sceneIndex;
        public List<string> activeCharacters;
        public Dictionary<string, double> characterEntryAt;
    }

    [Serializable]
    public sealed class UnityStageLayout
    {
        public string backgroundMotion;
        public bool devotionalReelFrame;
    }
}

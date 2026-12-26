using System;

namespace PushpaStudio
{
    [Serializable]
    public class WorldPreset
    {
        public string id;
        public string name;
        public string description;
        public string sourceYoutubeUrl;
        public EngineConfig engine;
        public WorldConfig world;
        public CharacterPreset[] characters;
        public PopulationConfig population;
        public CameraConfig camera;
    }

    [Serializable]
    public class EngineConfig
    {
        public string preferred;
        public string blenderMode;
        public bool unityEnabled;
        public ResolutionConfig resolution;
        public int fps;
        public int samples;
    }

    [Serializable]
    public class ResolutionConfig
    {
        public int width;
        public int height;
    }

    [Serializable]
    public class WorldConfig
    {
        public string biome;
        public string timeOfDay;
        public float fogDensity;
        public float[] sunColor;
        public float[] skyColor;
        public WaterConfig water;
        public StructureConfig[] structures;
    }

    [Serializable]
    public class WaterConfig
    {
        public bool enabled;
        public float[] color;
        public float roughness;
        public bool hasBoat;
    }

    [Serializable]
    public class StructureConfig
    {
        public string id;
        public string kind;
        public string label;
        public float[] position;
        public float yawDeg;
    }

    [Serializable]
    public class CharacterPreset
    {
        public string id;
        public string name;
        public string role;
        public float[] position;
        public float yawDeg;
        public string action;
        public string voice;
    }

    [Serializable]
    public class PopulationConfig
    {
        public int count;
        public string archetype;
        public string activity;
        public float spreadRadius;
    }

    [Serializable]
    public class CameraConfig
    {
        public string preset;
        public float lensMm;
        public float[] position;
        public float[] lookAt;
    }
}

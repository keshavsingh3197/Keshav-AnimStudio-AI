using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Rendering;
using AnimStudio.Application.Abstractions.Storage;
using AnimStudio.Application.Rendering;
using AnimStudio.Domain.Ai;
using AnimStudio.Domain.Rendering;
using AnimStudio.Infrastructure.CloudGpu;
using AnimStudio.Infrastructure.Ffmpeg;
using AnimStudio.Infrastructure.Rendering;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace AnimStudio.Application.Tests.Rendering;

public sealed class AnimatedMediaLabTests
{
    private static readonly byte[] FakePngBytes =
        [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, .. new byte[200]];

    [Theory]
    [InlineData("ffmpeg-cel-anime", "480p", "480", "edgedetect", "multiply")]
    [InlineData("ffmpeg-3d-cartoon", "720p", "720", "gblur", "screen")]
    [InlineData("ffmpeg-comic-ink", "1080p", "1080", "curves=", "multiply")]
    [InlineData("ffmpeg-devotional-glow", "720p", "720", "colorbalance=", "gblur")]
    public void BuildVideoFilterGraph_emits_valid_style_and_resolution(
        string modelId, string resolution, string expectedDim, string expectedOp, string expectedBlend)
    {
        var graph = AnimatedFilterGraphBuilder.BuildVideoFilterGraph(modelId, resolution, 0.75);

        Assert.Contains(expectedDim, graph);
        Assert.Contains(expectedOp, graph);
        Assert.Contains(expectedBlend, graph);
        Assert.EndsWith("format=yuv420p[v]", graph);
    }

    [Theory]
    [InlineData("ffmpeg-anime-motion", "landscape", 1280, 720, "zoompan=")]
    [InlineData("ffmpeg-comic-motion", "vertical", 720, 1280, "curves=")]
    public void BuildImageFilterGraph_matches_format_canvas_and_motion(
        string modelId, string format, int expectedW, int expectedH, string expectedToken)
    {
        var (w, h) = AnimatedFilterGraphBuilder.ResolveCanvas(format, "720p");
        Assert.Equal((expectedW, expectedH), (w, h));

        var graph = AnimatedFilterGraphBuilder.BuildImageFilterGraph(modelId, "pan-right", 0.3, w, h, 24, 6);
        Assert.Contains(expectedToken, graph);
        Assert.Contains($"s={expectedW}x{expectedH}:fps=24", graph);
        Assert.EndsWith("format=yuv420p[v]", graph);
    }

    [Fact]
    public void BuildKeyframeMorphFilterGraph_chains_xfade_across_multiple_frames()
    {
        var graph = AnimatedFilterGraphBuilder.BuildKeyframeMorphFilterGraph(3, 1280, 720, 24, 8.0, 0.25);

        Assert.Contains("[0:v]", graph);
        Assert.Contains("[1:v]", graph);
        Assert.Contains("[2:v]", graph);
        Assert.Contains("xfade=transition=smoothleft", graph);
        Assert.Contains("xfade=transition=dissolve", graph);
        Assert.Contains("[v]", graph);
    }

    [Fact]
    public async Task ConvertImageToAnimated_gemini_morph_sends_reference_image_and_morphs_keyframes()
    {
        var executor = new CapturingAiExecutor();
        var runner = new FakeFfmpegRunner(writeOutputOnSuccess: true);
        var wsFactory = new TempWorkspaceFactory();
        var sut = CreateService(executor, runner, wsFactory, qsv: true, geminiAvailable: true);

        var res = await sut.ConvertImageToAnimatedAsync(
            new ImageToAnimatedRequest(
                FakePngBytes,
                ".png",
                "gemini-keyframe-morph",
                Prompt: "Golden Hanuman flying across clouds",
                DurationSeconds: 6,
                Format: "vertical",
                KeyframeCount: 2),
            AiCallContext.None,
            CancellationToken.None);

        Assert.Equal(2, executor.ImageRequests.Count);
        Assert.All(executor.ImageRequests, req =>
        {
            Assert.NotNull(req.ReferenceImages);
            Assert.Single(req.ReferenceImages!);
            Assert.Equal(FakePngBytes.Length, req.ReferenceImages![0].Content.Length);
        });
        Assert.Equal("gemini-keyframe-morph", res.ModelId);
        Assert.Equal(2, res.FramesGenerated);
        Assert.Contains("gemini-image", res.DeviceUsed);
        Assert.NotEmpty(res.Mp4Bytes);
    }

    [Fact]
    public async Task ConvertImageToAnimated_gemini_morph_throws_actionable_error_when_ai_unavailable()
    {
        var executor = new CapturingAiExecutor { FailImageCalls = true };
        var runner = new FakeFfmpegRunner(writeOutputOnSuccess: true);
        var wsFactory = new TempWorkspaceFactory();
        var sut = CreateService(executor, runner, wsFactory, qsv: false, geminiAvailable: false);

        var ex = await Assert.ThrowsAsync<InvalidOperationException>(() => sut.ConvertImageToAnimatedAsync(
            new ImageToAnimatedRequest(FakePngBytes, ".png", "gemini-keyframe-morph"),
            AiCallContext.None,
            CancellationToken.None));

        Assert.Contains("Gemini multimodal keyframe generation", ex.Message);
    }

    [Fact]
    public async Task ConvertVideoToAnimated_falls_back_cleanly_when_hardware_encoder_fails()
    {
        var executor = new CapturingAiExecutor();
        var runner = new FakeFfmpegRunner(writeOutputOnSuccess: true) { FailOnEncoder = "h264_qsv" };
        var wsFactory = new TempWorkspaceFactory();
        var sut = CreateService(executor, runner, wsFactory, qsv: true, geminiAvailable: true);

        var res = await sut.ConvertVideoToAnimatedAsync(
            new VideoToAnimatedRequest([0, 0, 0, 24, 102, 116, 121, 112, 109, 112, 52, 50], ".mp4", "ffmpeg-qsv-anime"),
            AiCallContext.None,
            CancellationToken.None);

        Assert.Equal(2, runner.Invocations.Count);
        Assert.Equal("libx264", res.EncoderUsed);
        Assert.Single(res.Notes);
        Assert.Contains("fell back to CPU libx264", res.Notes[0]);
    }

    [Fact]
    public async Task ProbeDeviceAndModels_reports_real_ffmpeg_hw_and_ai_readiness()
    {
        var executor = new CapturingAiExecutor();
        var runner = new FakeFfmpegRunner(writeOutputOnSuccess: true);
        var wsFactory = new TempWorkspaceFactory();
        var sut = CreateService(executor, runner, wsFactory, qsv: true, geminiAvailable: true);

        var snapshot = await sut.ProbeDeviceAndModelsAsync(forceRefresh: true, CancellationToken.None);

        Assert.True(snapshot.Device.FfmpegAvailable);
        Assert.Equal("h264_qsv", snapshot.Device.HardwareEncoder);
        Assert.True(snapshot.Device.HasIntelQuickSync);
        Assert.Contains(snapshot.Models, m => m.Id == "ffmpeg-cel-anime" && m.Available && m.Mode == "video");
        Assert.Contains(snapshot.Models, m => m.Id == "ffmpeg-qsv-anime" && m.Available);
        Assert.Contains(snapshot.Models, m => m.Id == "gemini-keyframe-morph" && m.Available && m.Mode == "image");
    }

    private static AnimatedMediaLabService CreateService(
        IAiExecutor ai,
        IFfmpegRunner runner,
        IRenderWorkspaceFactory workspaces,
        bool qsv,
        bool geminiAvailable)
    {
        var caps = new FfmpegCapabilities
        {
            IsAvailable = true,
            Version = "9.0.2",
            HasLibx264 = true,
            HasQsv = qsv,
            HasXfade = true,
            HasZoompan = true,
        };
        var cfg = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Ai:Providers:comfyui:Endpoint"] = "http://127.0.0.1:65531" })
            .Build();
        var registry = new StubProviderRegistry(geminiAvailable);
        var cloudGpu = new CloudGpuManager(
            new ServiceCollection().BuildServiceProvider().GetRequiredService<IServiceScopeFactory>(),
            new ComputeEngineClient(NullLogger<ComputeEngineClient>.Instance),
            new StubOptionsMonitor<Application.CloudGpu.CloudGpuOptions>(new Application.CloudGpu.CloudGpuOptions { Enabled = false }),
            TimeProvider.System,
            NullLogger<CloudGpuManager>.Instance);

        var probe = new LiveHardwareProbe(
            caps,
            new StubEngineCaps(),
            registry,
            cloudGpu,
            cfg,
            NullLogger<LiveHardwareProbe>.Instance);

        return new AnimatedMediaLabService(
            probe,
            caps,
            runner,
            workspaces,
            new StubImageAnimator(),
            new StubWebGlDepthRenderer(),
            ai,
            registry,
            NullLogger<AnimatedMediaLabService>.Instance);
    }

    [Fact]
    public void Scene3DPromptBuilder_preserves_cycle_and_background_while_swapping_character()
    {
        var req = new ConvertTo3DRequest(
            SourceImageBytes: FakePngBytes,
            SourceImageExtension: ".png",
            RealismStyle: "ue5-photoreal",
            CharacterMode: "replace-vault",
            VaultCharacterId: "char-hanuman",
            CharacterInstruction: "3D Bal Hanuman with golden crown",
            PropRule: "keep-exact-3d",
            PropInstruction: "Convert vintage black cycle into realistic 3D alloy bicycle",
            BackgroundMode: "keep-exact-3d",
            AnalyzedCharacters: "Man in blue shirt",
            AnalyzedObjects: "Black commuter bicycle",
            AnalyzedBackground: "Tree-lined village road");

        var prompt = Scene3DPromptBuilder.BuildReconstructionPrompt(req, hasCharacterRefImage: true, hasBackgroundRefImage: false, beatIndex: 0, totalBeats: 2);

        Assert.Contains("Unreal Engine 5", prompt);
        Assert.Contains("[replacement-3d-character-identity]", prompt);
        Assert.Contains("Black commuter bicycle", prompt);
        Assert.Contains("Tree-lined village road", prompt);
        Assert.Contains("zero direct photographic pixel cloning", prompt);
    }

    private sealed class StubWebGlDepthRenderer : IWebGl3DDepthRenderer
    {
        public bool IsAvailable => true;
        public Task<byte[]> RenderImageDepthMp4Async(
            byte[] imageBytes, string mimeType, int width, int height, int fps,
            int durationSeconds, string cameraMode, double depthScale, CancellationToken ct) =>
            Task.FromResult(new byte[] { 0, 0, 0, 24, 102, 116, 121, 112 });
    }

    private sealed class StubEngineCaps : I3DEngineCapabilitiesProvider
    {
        public IReadOnlyList<EngineCapabilityInfo> DescribeEngines() =>
            [new EngineCapabilityInfo(ProceduralRenderEngine.WebGl3D, "WebGl3D", "Three.js", "Three.js", "WebGL2", true, null, null, null)];
    }

    private sealed class StubImageAnimator : IImageAnimationRenderer
    {
        public Task<byte[]> RenderAsync(byte[] image, string extension, CinematicImageSettings settings, Canvas canvas, double seconds, CancellationToken ct) =>
            Task.FromResult(new byte[] { 0, 0, 0, 24, 102, 116, 121, 112, 109, 112, 52, 50 });
    }

    private sealed class StubProviderRegistry(bool geminiAvailable) : IAiProviderRegistry
    {
        public IReadOnlyList<ITextAiProvider> TextChain() => [];
        public IReadOnlyList<ITextAiProvider> UsableTextProviders() => [];
        public IReadOnlyList<IImageAiProvider> ImageChain() =>
            geminiAvailable ? [new StubGeminiImageProvider()] : [];
        public IReadOnlyList<ISpeechAiProvider> SpeechChain() => [];
        public IReadOnlyList<ITranscriptionProvider> TranscriptionChain() => [];
        public AiCapabilityStatus Describe(AiCapability capability) =>
            capability == AiCapability.Image && geminiAvailable
                ? new AiCapabilityStatus(AiCapability.Image, "gemini-image", "gemini-2.5-flash-image", true, AiUnavailableReason.None, ["gemini-image"])
                : new AiCapabilityStatus(capability, null, null, false, AiUnavailableReason.NotConfigured, []);
        public IReadOnlyList<AiCapabilityStatus> DescribeAll() => [Describe(AiCapability.Image)];
        public void ReportOutcome(AiProviderId providerId, bool success) { }
    }

    private sealed class StubGeminiImageProvider : IImageAiProvider
    {
        public AiProviderId Id => AiProviderId.Parse("gemini-image");
        public AiCapability Capability => AiCapability.Image;
        public string Model => "gemini-2.5-flash-image";
        public bool IsConfigured => true;
        public Task<AiProviderHealth> CheckHealthAsync(CancellationToken ct) => Task.FromResult(AiProviderHealth.Healthy);
        public Task<AiImageResult> GenerateAsync(AiImageRequest request, CancellationToken ct) =>
            throw new NotSupportedException();
    }

    private sealed class StubOptionsMonitor<T>(T currentValue) : IOptionsMonitor<T>
    {
        public T CurrentValue => currentValue;
        public T Get(string? name) => currentValue;
        public IDisposable? OnChange(Action<T, string?> listener) => null;
    }

    private sealed class CapturingAiExecutor : IAiExecutor
    {
        public List<AiImageRequest> ImageRequests { get; } = [];
        public bool FailImageCalls { get; set; }

        public Task<AiOutcome<AiTextResult>> TextAsync(AiTextRequest request, AiCallContext context, CancellationToken ct) =>
            throw new NotSupportedException();

        public Task<AiOutcome<AiImageResult>> ImageAsync(AiImageRequest request, AiCallContext context, CancellationToken ct)
        {
            ImageRequests.Add(request);
            if (FailImageCalls)
                return Task.FromResult(AiOutcome<AiImageResult>.Unavailable(AiUnavailableReason.NotConfigured, "No API key"));

            return Task.FromResult(AiOutcome<AiImageResult>.Success(new AiImageResult(
                FakePngBytes,
                "image/png",
                new AiProvenance
                {
                    ProviderId = "gemini-image",
                    Capability = AiCapability.Image,
                    Model = "gemini-2.5-flash-image",
                })));
        }

        public Task<AiOutcome<AiSpeechResult>> SpeechAsync(AiSpeechRequest request, AiCallContext context, CancellationToken ct) =>
            throw new NotSupportedException();

        public Task<AiOutcome<AiTranscriptionResult>> TranscribeAsync(AiTranscriptionRequest request, AiCallContext context, CancellationToken ct) =>
            throw new NotSupportedException();
    }

    private sealed class FakeFfmpegRunner(bool writeOutputOnSuccess) : IFfmpegRunner
    {
        public List<FfmpegInvocation> Invocations { get; } = [];
        public string? FailOnEncoder { get; set; }

        public async Task<FfmpegResult> RunAsync(FfmpegInvocation invocation, IProgress<FfmpegProgress>? progress, CancellationToken ct)
        {
            Invocations.Add(invocation);
            if (!string.IsNullOrEmpty(FailOnEncoder) && invocation.Arguments.Contains(FailOnEncoder))
                return new FfmpegResult(1, "", "Simulated hardware failure", TimeSpan.FromMilliseconds(10));

            if (writeOutputOnSuccess && invocation.Arguments.Count > 0)
            {
                var relOut = invocation.Arguments[^1];
                var fullOut = Path.Combine(invocation.WorkingDirectory, relOut);
                Directory.CreateDirectory(Path.GetDirectoryName(fullOut)!);
                await File.WriteAllBytesAsync(fullOut, [0, 0, 0, 24, 102, 116, 121, 112], ct);
            }
            return new FfmpegResult(0, "", "", TimeSpan.FromMilliseconds(25));
        }
    }

    private sealed class TempWorkspaceFactory : IRenderWorkspaceFactory
    {
        public Task<IRenderWorkspace> CreateAsync(string jobId, CancellationToken ct)
        {
            var root = Path.Combine(Path.GetTempPath(), "animstudio-test-ws", jobId);
            Directory.CreateDirectory(Path.Combine(root, "in"));
            Directory.CreateDirectory(Path.Combine(root, "out"));
            return Task.FromResult<IRenderWorkspace>(new TempWorkspace(jobId, root));
        }

        private sealed class TempWorkspace(string jobId, string root) : IRenderWorkspace
        {
            public string JobId => jobId;
            public string RootPath => root;
            public string Resolve(string relativeName)
            {
                var full = Path.GetFullPath(Path.Combine(root, relativeName));
                Directory.CreateDirectory(Path.GetDirectoryName(full)!);
                return full;
            }
            public Task<string> MaterializeAsync(string storageKey, string relativeName, CancellationToken ct) =>
                throw new NotSupportedException();
            public Task<string> WriteTextAsync(string relativeName, string content, CancellationToken ct) =>
                throw new NotSupportedException();
            public Task PublishAsync(string relativeName, string storageKey, string contentType, CancellationToken ct) =>
                throw new NotSupportedException();
            public void MarkFailed(string reason) { }
            public ValueTask DisposeAsync()
            {
                try { Directory.Delete(root, recursive: true); } catch { }
                return ValueTask.CompletedTask;
            }
        }
    }
}

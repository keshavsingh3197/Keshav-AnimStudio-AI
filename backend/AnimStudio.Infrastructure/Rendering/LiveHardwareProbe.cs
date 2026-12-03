using System.Diagnostics;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Text.Json;
using AnimStudio.Application.Abstractions.Ai;
using AnimStudio.Application.Abstractions.Rendering;
using AnimStudio.Application.Rendering;
using AnimStudio.Infrastructure.CloudGpu;
using AnimStudio.Infrastructure.Ffmpeg;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.Rendering;

/// <summary>
/// Probes live workstation CPU, RAM, GPU, Intel QuickSync / NVIDIA CUDA, ComfyUI (:8188),
/// Cloud GPU VM state, and locally installed AI tool directories. Static motherboard/GPU specs
/// are cached briefly (30s) while live runtime services are checked dynamically on demand.
/// </summary>
internal sealed class LiveHardwareProbe(
    IRenderCapabilities renderCapabilities,
    I3DEngineCapabilitiesProvider engineCaps,
    IAiProviderRegistry aiRegistry,
    CloudGpuManager cloudGpu,
    IConfiguration configuration,
    ILogger<LiveHardwareProbe> logger)
{
    private static readonly HttpClient ComfyHttp = new() { Timeout = TimeSpan.FromMilliseconds(1200) };

    private sealed record StaticMachineSpecs(
        string CpuName,
        string GpuName,
        double? GpuVramGb,
        string? GpuDriver,
        bool HasNvidiaCuda,
        IReadOnlyList<string> InstalledTools,
        DateTimeOffset CachedAt);

    private readonly SemaphoreSlim _gate = new(1, 1);
    private StaticMachineSpecs? _cachedStatic;

    public async Task<HardwareDeviceInfo> ProbeAsync(bool forceRefresh, CancellationToken ct)
    {
        var specs = await GetStaticSpecsAsync(forceRefresh, ct).ConfigureAwait(false);
        var fc = renderCapabilities as FfmpegCapabilities;
        var hwEncoder = fc?.BestHardwareEncoder;

        var (comfyOk, comfySummary) = await ProbeComfyUiAsync(ct).ConfigureAwait(false);

        bool cloudConnected = false;
        string? cloudStatusText = "Not connected";
        try
        {
            var cloud = await cloudGpu.GetStatusAsync(ct).ConfigureAwait(false);
            cloudConnected = cloud.Connected && string.Equals(cloud.VmStatus, "RUNNING", StringComparison.OrdinalIgnoreCase);
            cloudStatusText = cloud.Connected
                ? $"{cloud.VmStatus} ({cloud.Gpu ?? cloud.MachineType ?? "GCP VM"})"
                : "Not connected";
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Live hardware probe could not read CloudGpu status.");
        }

        var engines = engineCaps.DescribeEngines();
        var tools = new List<string>(specs.InstalledTools);
        foreach (var e in engines.Where(x => x.IsAvailable))
        {
            var label = e.Name;
            if (!tools.Contains(label, StringComparer.OrdinalIgnoreCase))
                tools.Add(label);
        }

        if (renderCapabilities.IsAvailable)
        {
            var ffLabel = string.IsNullOrWhiteSpace(renderCapabilities.Version)
                ? "FFmpeg"
                : $"FFmpeg {renderCapabilities.Version}";
            if (!tools.Contains(ffLabel, StringComparer.OrdinalIgnoreCase))
                tools.Add(ffLabel);
        }

        var imageStatus = aiRegistry.Describe(AnimStudio.Domain.Ai.AiCapability.Image);
        if (imageStatus.Available && !string.IsNullOrWhiteSpace(imageStatus.ProviderId))
        {
            var aiLabel = string.IsNullOrWhiteSpace(imageStatus.Model)
                ? $"AI Image: {imageStatus.ProviderId}"
                : $"AI Image: {imageStatus.ProviderId} ({imageStatus.Model})";
            if (!tools.Contains(aiLabel, StringComparer.OrdinalIgnoreCase))
                tools.Add(aiLabel);
        }

        var totalBytes = GC.GetGCMemoryInfo().TotalAvailableMemoryBytes;
        var ramGb = totalBytes > 0
            ? Math.Round(totalBytes / (1024d * 1024d * 1024d), 1)
            : 0d;

        return new HardwareDeviceInfo(
            HostName: Environment.MachineName,
            OsDescription: RuntimeInformation.OSDescription.Trim(),
            Architecture: RuntimeInformation.OSArchitecture.ToString(),
            CpuName: specs.CpuName,
            LogicalCores: Environment.ProcessorCount,
            RamTotalGb: ramGb,
            GpuName: specs.GpuName,
            GpuVramGb: specs.GpuVramGb,
            GpuDriver: specs.GpuDriver,
            HasNvidiaCuda: specs.HasNvidiaCuda || (fc?.HasNvenc ?? false),
            HasIntelQuickSync: fc?.HasQsv ?? false,
            FfmpegAvailable: renderCapabilities.IsAvailable,
            FfmpegVersion: renderCapabilities.Version,
            HardwareEncoder: hwEncoder,
            ComfyUiReachable: comfyOk,
            ComfyUiSummary: comfySummary,
            CloudGpuConnected: cloudConnected,
            CloudGpuStatus: cloudStatusText,
            InstalledTools: tools,
            ProbedAt: DateTimeOffset.UtcNow);
    }

    private async Task<StaticMachineSpecs> GetStaticSpecsAsync(bool forceRefresh, CancellationToken ct)
    {
        var current = _cachedStatic;
        var hasValidCache = current is not null && DateTimeOffset.UtcNow - current.CachedAt < TimeSpan.FromHours(6);
        if (!forceRefresh && hasValidCache)
            return current!;

        await _gate.WaitAsync(ct).ConfigureAwait(false);
        try
        {
            current = _cachedStatic;
            hasValidCache = current is not null && DateTimeOffset.UtcNow - current.CachedAt < TimeSpan.FromHours(6);
            if (!forceRefresh && hasValidCache)
                return current!;

            var cpu = current is not null && current.CpuName != "Unknown CPU"
                ? current.CpuName
                : (Environment.GetEnvironmentVariable("PROCESSOR_IDENTIFIER")?.Trim() is { Length: > 0 } envCpu
                    ? envCpu
                    : "Unknown CPU");
            var gpu = current is not null && current.GpuName != "Integrated / Standard Display"
                ? current.GpuName
                : "Integrated / Standard Display";
            double? vramGb = current?.GpuVramGb;
            string? driver = current?.GpuDriver;
            bool hasNvidia = current?.HasNvidiaCuda ?? false;

            if (OperatingSystem.IsWindows())
            {
                var (wmiCpu, wmiGpu, wmiVram, wmiDriver) = await ProbeWindowsCimAsync(ct).ConfigureAwait(false);
                if (!string.IsNullOrWhiteSpace(wmiCpu)) cpu = wmiCpu;
                if (!string.IsNullOrWhiteSpace(wmiGpu)) gpu = wmiGpu;
                vramGb = wmiVram;
                driver = wmiDriver;
            }
            else if (OperatingSystem.IsLinux())
            {
                cpu = await ProbeLinuxCpuAsync(ct).ConfigureAwait(false) ?? cpu;
            }

            var (nvOk, nvName, nvVram, nvDriver) = await ProbeNvidiaSmiAsync(ct).ConfigureAwait(false);
            if (nvOk)
            {
                hasNvidia = true;
                if (!string.IsNullOrWhiteSpace(nvName)) gpu = nvName;
                if (nvVram is > 0) vramGb = nvVram;
                if (!string.IsNullOrWhiteSpace(nvDriver)) driver = nvDriver;
            }
            else if (gpu.Contains("NVIDIA", StringComparison.OrdinalIgnoreCase))
            {
                hasNvidia = true;
            }

            var tools = ScanInstalledLocalTools();
            var fresh = new StaticMachineSpecs(cpu, gpu, vramGb, driver, hasNvidia, tools, DateTimeOffset.UtcNow);
            _cachedStatic = fresh;
            return fresh;
        }
        finally
        {
            _gate.Release();
        }
    }

    private IReadOnlyList<string> ScanInstalledLocalTools()
    {
        var found = new List<string>();
        var dataRoot = configuration["Storage:DataRoot"];
        if (string.IsNullOrWhiteSpace(dataRoot))
            return found;

        var toolsDir = Path.Combine(dataRoot, "tools");
        if (!Directory.Exists(toolsDir))
            return found;

        try
        {
            foreach (var dir in Directory.EnumerateDirectories(toolsDir))
            {
                var name = Path.GetFileName(dir);
                if (!string.IsNullOrWhiteSpace(name))
                    found.Add($"Tool: {name}");
            }
        }
        catch
        {
            // Optional diagnostic enumeration only.
        }

        return found;
    }

    private async Task<(bool Reachable, string? Summary)> ProbeComfyUiAsync(CancellationToken ct)
    {
        var baseUrl = configuration["Ai:Providers:comfyui:Endpoint"];
        if (string.IsNullOrWhiteSpace(baseUrl))
            baseUrl = "http://127.0.0.1:8188";

        try
        {
            using var linked = CancellationTokenSource.CreateLinkedTokenSource(ct);
            linked.CancelAfter(TimeSpan.FromMilliseconds(1100));
            var uri = new Uri(new Uri(baseUrl.TrimEnd('/') + "/"), "system_stats");
            using var res = await ComfyHttp.GetAsync(uri, linked.Token).ConfigureAwait(false);
            if (!res.IsSuccessStatusCode)
                return (false, $"HTTP {(int)res.StatusCode}");

            var body = await res.Content.ReadAsStringAsync(linked.Token).ConfigureAwait(false);
            using var doc = JsonDocument.Parse(body);
            if (doc.RootElement.TryGetProperty("devices", out var devs) && devs.ValueKind == JsonValueKind.Array && devs.GetArrayLength() > 0)
            {
                var d0 = devs[0];
                var dName = d0.TryGetProperty("name", out var n) ? n.GetString() : "ComfyUI Device";
                return (true, $"Online ({dName})");
            }
            return (true, "ComfyUI Online");
        }
        catch
        {
            return (false, $"Not running on {baseUrl}");
        }
    }

    private static async Task<(string? Cpu, string? Gpu, double? VramGb, string? Driver)> ProbeWindowsCimAsync(CancellationToken ct)
    {
        try
        {
            var script = "$c=(Get-CimInstance Win32_Processor | Select-Object -First 1).Name; " +
                         "$g=Get-CimInstance Win32_VideoController | Select-Object -First 1 Name,AdapterRAM,DriverVersion; " +
                         "@{cpu=$c;gpu=$g.Name;vram=$g.AdapterRAM;driver=$g.DriverVersion} | ConvertTo-Json -Compress";
            var json = await RunQuickProcessAsync("powershell.exe", $"-NoProfile -NonInteractive -Command \"{script}\"", 8000, ct).ConfigureAwait(false);
            if (string.IsNullOrWhiteSpace(json)) return (null, null, null, null);

            using var doc = JsonDocument.Parse(json);
            var root = doc.RootElement;
            var cpu = root.TryGetProperty("cpu", out var cp) ? cp.GetString()?.Trim() : null;
            var gpu = root.TryGetProperty("gpu", out var gp) ? gp.GetString()?.Trim() : null;
            var drv = root.TryGetProperty("driver", out var dr) ? dr.GetString()?.Trim() : null;
            double? vram = null;
            if (root.TryGetProperty("vram", out var vr) && vr.ValueKind == JsonValueKind.Number && vr.TryGetInt64(out var bytes) && bytes > 0)
                vram = Math.Round(bytes / (1024d * 1024d * 1024d), 1);

            return (cpu, gpu, vram, drv);
        }
        catch
        {
            return (null, null, null, null);
        }
    }

    private static async Task<string?> ProbeLinuxCpuAsync(CancellationToken ct)
    {
        try
        {
            if (!File.Exists("/proc/cpuinfo")) return null;
            var lines = await File.ReadAllLinesAsync("/proc/cpuinfo", ct).ConfigureAwait(false);
            var model = lines.FirstOrDefault(l => l.StartsWith("model name", StringComparison.OrdinalIgnoreCase));
            var idx = model?.IndexOf(':') ?? -1;
            return idx >= 0 ? model![(idx + 1)..].Trim() : null;
        }
        catch
        {
            return null;
        }
    }

    private static async Task<(bool Ok, string? Name, double? VramGb, string? Driver)> ProbeNvidiaSmiAsync(CancellationToken ct)
    {
        try
        {
            var output = await RunQuickProcessAsync("nvidia-smi", "--query-gpu=name,memory.total,driver_version --format=csv,noheader,nounits", 1200, ct).ConfigureAwait(false);
            if (string.IsNullOrWhiteSpace(output)) return (false, null, null, null);
            var firstLine = output.Split(['\r', '\n'], StringSplitOptions.RemoveEmptyEntries).FirstOrDefault();
            if (string.IsNullOrWhiteSpace(firstLine)) return (false, null, null, null);
            var parts = firstLine.Split(',', StringSplitOptions.TrimEntries);
            if (parts.Length < 2) return (false, null, null, null);
            double? vram = double.TryParse(parts[1], NumberStyles.Float, CultureInfo.InvariantCulture, out var mb)
                ? Math.Round(mb / 1024d, 1)
                : null;
            var driver = parts.Length >= 3 ? parts[2] : null;
            return (true, parts[0], vram, driver);
        }
        catch
        {
            return (false, null, null, null);
        }
    }

    private static async Task<string?> RunQuickProcessAsync(string fileName, string args, int timeoutMs, CancellationToken ct)
    {
        try
        {
            var psi = new ProcessStartInfo
            {
                FileName = fileName,
                Arguments = args,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                CreateNoWindow = true,
            };
            using var proc = Process.Start(psi);
            if (proc is null) return null;

            using var linked = CancellationTokenSource.CreateLinkedTokenSource(ct);
            linked.CancelAfter(timeoutMs);
            var readTask = proc.StandardOutput.ReadToEndAsync(linked.Token);
            await proc.WaitForExitAsync(linked.Token).ConfigureAwait(false);
            return proc.ExitCode == 0 ? await readTask.ConfigureAwait(false) : null;
        }
        catch
        {
            return null;
        }
    }
}

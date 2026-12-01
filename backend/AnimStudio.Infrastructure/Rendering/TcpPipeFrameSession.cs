using System.Diagnostics;
using System.Net.Sockets;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.Rendering;

/// <summary>
/// Receives deterministic top-down RGBA8 video frames streamed over a local TCP loopback socket from external
/// native 3D renderers (Godot 4 .NET or Unity Batchmode) while capturing process stderr for clean diagnostics.
/// </summary>
internal sealed class TcpPipeFrameSession : IFrameRendererSession
{
    private static readonly TimeSpan ConnectTimeout = TimeSpan.FromSeconds(75);

    private readonly TcpListener _listener;
    private readonly Process _proc;
    private readonly int _frameBytes;
    private readonly ILogger _logger;
    private readonly string? _logFilePath;
    private readonly Task<string> _stderrTask;
    private TcpClient? _client;
    private NetworkStream? _stream;
    private bool _disposed;

    public string EngineLabel { get; }
    public string StageTitle { get; }

    public TcpPipeFrameSession(
        string engineLabel,
        string stageTitle,
        TcpListener listener,
        Process proc,
        int frameBytes,
        ILogger logger,
        string? logFilePath = null)
    {
        EngineLabel = engineLabel;
        StageTitle = stageTitle;
        _listener = listener;
        _proc = proc;
        _frameBytes = frameBytes;
        _logger = logger;
        _logFilePath = logFilePath;
        _stderrTask = ReadTailAsync(proc.StandardError);
    }

    public async Task<bool> ReadNextFrameAsync(byte[] destination, CancellationToken ct)
    {
        if (destination.Length < _frameBytes)
            throw new ArgumentException("Destination buffer smaller than expected RGBA frame.", nameof(destination));

        if (_stream is null)
        {
            using var connectCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            connectCts.CancelAfter(ConnectTimeout);
            try
            {
                var acceptTask = _listener.AcceptTcpClientAsync(connectCts.Token).AsTask();
                var exitTask = _proc.WaitForExitAsync(connectCts.Token);
                var winner = await Task.WhenAny(acceptTask, exitTask).ConfigureAwait(false);
                if (winner == exitTask && !acceptTask.IsCompleted)
                    return false;
                _client = await acceptTask.ConfigureAwait(false);
                _client.NoDelay = true;
                _stream = _client.GetStream();
            }
            catch (OperationCanceledException) when (!ct.IsCancellationRequested)
            {
                _logger.LogWarning("{Engine} did not connect to frame socket within {Seconds}s.", EngineLabel, ConnectTimeout.TotalSeconds);
                return false;
            }
            catch
            {
                return false;
            }
        }

        var total = 0;
        while (total < _frameBytes)
        {
            var n = await _stream.ReadAsync(destination.AsMemory(total, _frameBytes - total), ct).ConfigureAwait(false);
            if (n == 0)
            {
                if (total == 0) return false;
                var err = await _stderrTask.ConfigureAwait(false);
                _logger.LogWarning("{Engine} ended mid-frame ({Read}/{Expected} bytes): {Err}", EngineLabel, total, _frameBytes, err);
                return false;
            }
            total += n;
        }
        return true;
    }

    public async Task<string> GetStderrAsync()
    {
        var err = await _stderrTask.ConfigureAwait(false);
        if (!string.IsNullOrWhiteSpace(err) || string.IsNullOrWhiteSpace(_logFilePath) || !File.Exists(_logFilePath))
            return err;
        try
        {
            var text = await File.ReadAllTextAsync(_logFilePath).ConfigureAwait(false);
            return text.Length > 1500 ? text[^1500..] : text;
        }
        catch
        {
            return err;
        }
    }

    public async ValueTask DisposeAsync()
    {
        if (_disposed) return;
        _disposed = true;
        try { _stream?.Dispose(); } catch { /* best effort */ }
        try { _client?.Dispose(); } catch { /* best effort */ }
        try { _listener.Stop(); } catch { /* best effort */ }
        try
        {
            if (!_proc.HasExited)
                _proc.Kill(entireProcessTree: true);
            await _proc.WaitForExitAsync(CancellationToken.None).ConfigureAwait(false);
        }
        catch { /* best effort */ }
        finally
        {
            _proc.Dispose();
        }
    }

    private static async Task<string> ReadTailAsync(StreamReader reader)
    {
        try
        {
            var text = await reader.ReadToEndAsync().ConfigureAwait(false);
            return text.Length > 1500 ? text[^1500..] : text;
        }
        catch
        {
            return string.Empty;
        }
    }
}

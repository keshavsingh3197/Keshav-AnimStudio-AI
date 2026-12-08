using AnimStudio.Application.Abstractions.Persistence;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace AnimStudio.Infrastructure.Automation;

/// <summary>
/// Local machine delivery worker: runs inside AnimStudio.Api and automatically picks up queued
/// <see cref="Domain.Automation.RemakeDeliveryJob"/>s, executing end-to-end extraction, original
/// script creation, 1080p video/Short/thumbnail rendering, and YouTube scheduled delivery.
/// </summary>
public sealed class RemakeAgentBackgroundWorker(
    IServiceScopeFactory scopes,
    ILogger<RemakeAgentBackgroundWorker> logger) : BackgroundService
{
    private static readonly TimeSpan PollInterval = TimeSpan.FromSeconds(4);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Let startup warmup settle cleanly before polling MongoDB
        await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken).ConfigureAwait(false);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                var repo = scope.ServiceProvider.GetRequiredService<IRemakeDeliveryRepository>();
                var pending = await repo.ListPendingWorkerJobsAsync(limit: 2, stoppingToken).ConfigureAwait(false);

                foreach (var job in pending)
                {
                    if (stoppingToken.IsCancellationRequested) break;
                    var service = scope.ServiceProvider.GetRequiredService<RemakeAgentService>();
                    logger.LogInformation("Remake delivery worker starting job {JobId} -> target channel {Channel}.", job.Id, job.TargetChannelTitle);
                    await service.ExecuteJobAsync(job, stoppingToken).ConfigureAwait(false);
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogDebug(ex, "Remake delivery worker poll tick skipped.");
            }

            await Task.Delay(PollInterval, stoppingToken).ConfigureAwait(false);
        }
    }
}

// Fichier backend: .\api\services\CampaignCleanupService.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using api.data.Entities;
using api.data.Repositories;
using api.services.RealtimeService;
using Microsoft.EntityFrameworkCore;

namespace api.services
{
    public class CampaignCleanupService(
        IServiceScopeFactory scopeFactory,
        ILogger<CampaignCleanupService> logger) : BackgroundService
    {
        private readonly TimeSpan _checkInterval = TimeSpan.FromSeconds(15);

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            logger.LogInformation("Campaign Cleanup Service is starting.");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await DoCleanup();
                }
                catch (Exception ex)
                {
                    logger.LogError(ex, "Error occurred while running campaign cleanup.");
                }

                await Task.Delay(_checkInterval, stoppingToken);
            }

            logger.LogInformation("Campaign Cleanup Service is stopping.");
        }

        private async Task DoCleanup()
        {
            using var scope = scopeFactory.CreateScope();
            var repo = scope.ServiceProvider.GetRequiredService<IRepositoryWrapper>();
            var realtime = scope.ServiceProvider.GetRequiredService<IRealtimeService>();

            var now = DateTime.UtcNow;
            var statusChanges = 0;

            var activatedCampaignsCount = await repo.Campaign.ActivateScheduledCampaigns(now);
            statusChanges += activatedCampaignsCount;

            if (activatedCampaignsCount > 0)
            {
                logger.LogInformation("Auto-activated {Count} scheduled campaigns.", activatedCampaignsCount);
            }

            var closedCampaignsCount = await repo.Campaign.CloseExpiredActiveCampaigns(now);
            statusChanges += closedCampaignsCount;

            if (closedCampaignsCount > 0)
            {
                logger.LogInformation("Auto-closed {Count} expired active campaigns.", closedCampaignsCount);
            }

            var closedScheduledCampaignsCount = await repo.Campaign.CloseExpiredScheduledCampaigns(now);
            statusChanges += closedScheduledCampaignsCount;

            if (closedScheduledCampaignsCount > 0)
            {
                logger.LogInformation("Auto-closed {Count} expired scheduled campaigns.", closedScheduledCampaignsCount);
            }

            if (statusChanges > 0)
            {
                await realtime.BroadcastDataChangedAsync("campaign", "status-auto-updated");
            }

        }
    }
}

using Microsoft.AspNetCore.SignalR;
using SocketsPOC.Cache;

namespace SocketsPOC.EvidenceLock;

public class EvidenceLockService(
    ICacheService cacheService,
    IHubContext<EvidenceHub> hubContext,
    ILogger<EvidenceLockService> logger)
    : IEvidenceLockService
{
    private readonly TimeSpan _lockDuration = TimeSpan.FromMinutes(15);

    public async Task<bool> TryAcquireEvidenceLockAsync(int evidenceId, Guid userId, string userName)
    {
        logger.LogInformation("TryAcquireEvidenceLockAsync called. EvidenceId={EvidenceId} UserId={UserId} UserName={UserName}", evidenceId, userId, userName);

        var userIdString = userId.ToString();
        var lockKey = $"lock:evidence:{evidenceId}";
        var lockValue = $"{userIdString}|{userName}";
        var lockAcquired = await cacheService.TryAcquireLockAsync(
            lockKey,
            lockValue,
            _lockDuration
        );

        if (lockAcquired)
        {
            logger.LogInformation("Lock acquired for EvidenceId={EvidenceId} by UserId={UserId} UserName={UserName}", evidenceId, userId, userName);
            await hubContext.Clients.All.SendAsync("EvidenceLocked", evidenceId, userName);
            return true;
        }

        var existingLockValue = await cacheService.GetLockOwnerValueAsync(lockKey);
        var ownerName = existingLockValue != null && existingLockValue.Split('|').Length > 1
            ? existingLockValue.Split('|')[1]
            : "Otro Usuario";

        logger.LogInformation("Lock not acquired for EvidenceId={EvidenceId}. CurrentOwner={OwnerName}", evidenceId, ownerName);
        await hubContext.Clients.User(userIdString).SendAsync("EvidenceLockFailed", evidenceId, ownerName);
        return false;
    }

    public async Task ReleaseEvidenceLockAsync(int evidenceId, Guid userId)
    {
        logger.LogInformation("ReleaseEvidenceLockAsync called. EvidenceId={EvidenceId} UserId={UserId}", evidenceId, userId);

        var userIdString = userId.ToString();
        var lockKey = $"lock:evidence:{evidenceId}";
        var actualLockValue = await cacheService.GetLockOwnerValueAsync(lockKey);
        if (actualLockValue != null && actualLockValue.StartsWith($"{userIdString}|"))
        {
            var lockReleased = await cacheService.TryReleaseLockAsync(lockKey, actualLockValue);

            if (lockReleased)
            {
                logger.LogInformation("Lock released for EvidenceId={EvidenceId} by UserId={UserId}", evidenceId, userId);
                await hubContext.Clients.All.SendAsync("EvidenceUnlocked", evidenceId);
            }
            else
            {
                logger.LogWarning("Attempt to release lock for EvidenceId={EvidenceId} by UserId={UserId} failed (TryReleaseLockAsync returned false)", evidenceId, userId);
            }
        }
        else
        {
            logger.LogWarning("ReleaseEvidenceLockAsync: No matching lock found for EvidenceId={EvidenceId} and UserId={UserId}", evidenceId, userId);
        }
    }
}
using Microsoft.AspNetCore.SignalR;

namespace SocketsPOC.EvidenceLock;

public class EvidenceHub(IEvidenceLockService lockService, ILogger<EvidenceHub> logger) : Hub
{
    public override async Task OnConnectedAsync()
    {
        logger.LogInformation("SignalR: Connection established. ConnectionId={ConnectionId}", Context.ConnectionId);
        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        if (exception != null)
            logger.LogWarning(exception, "SignalR: Connection disconnected with error. ConnectionId={ConnectionId}", Context.ConnectionId);
        else
            logger.LogInformation("SignalR: Connection disconnected. ConnectionId={ConnectionId}", Context.ConnectionId);

        await base.OnDisconnectedAsync(exception);
    }

    public async Task TryAcquireEvidenceLock(int evidenceId, Guid userId, string userName)
    {
        logger.LogInformation("SignalR: TryAcquireEvidenceLock called. EvidenceId={EvidenceId} UserId={UserId} UserName={UserName} ConnectionId={ConnectionId}", evidenceId, userId, userName, Context.ConnectionId);
        await lockService.TryAcquireEvidenceLockAsync(
            evidenceId,
            userId,
            userName
        );
    }

    public async Task ReleaseEvidenceLock(int evidenceId, Guid userId)
    {
        logger.LogInformation("SignalR: ReleaseEvidenceLock called. EvidenceId={EvidenceId} UserId={UserId} ConnectionId={ConnectionId}", evidenceId, userId, Context.ConnectionId);
        await lockService.ReleaseEvidenceLockAsync(
            evidenceId,
            userId
        );
    }
}

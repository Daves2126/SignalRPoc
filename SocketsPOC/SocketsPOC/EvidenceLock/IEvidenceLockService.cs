namespace SocketsPOC.EvidenceLock;

public interface IEvidenceLockService
{
    Task<bool> TryAcquireEvidenceLockAsync(int evidenceId, Guid userId, string userName);

    Task ReleaseEvidenceLockAsync(int evidenceId, Guid userId);
}
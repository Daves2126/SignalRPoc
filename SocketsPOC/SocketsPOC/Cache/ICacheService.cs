namespace SocketsPOC.Cache;

public interface ICacheService
{
    Task<T?> GetAsync<T>(string key) where T : class;

    Task SetAsync<T>(string key, T value, TimeSpan? expiry = null);

    Task RemoveAsync(string key);

    Task<bool> TryAcquireLockAsync(string key, string lockValue, TimeSpan expiry);

    Task<string?> GetLockOwnerValueAsync(string key);

    Task<bool> TryReleaseLockAsync(string key, string expectedValue);
}
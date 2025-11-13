using System.Text.Json;
using StackExchange.Redis;

namespace SocketsPOC.Cache;

public class RedisCacheService(IDatabase redisDb) : ICacheService
{
    public async Task<T?> GetAsync<T>(string key) where T : class
    {
        var value = await redisDb.StringGetAsync(key);
        return !value.HasValue ? null : JsonSerializer.Deserialize<T>(value.ToString());
    }

    public async Task SetAsync<T>(string key, T value, TimeSpan? expiry = null)
    {
        var jsonValue = JsonSerializer.Serialize(value);
        await redisDb.StringSetAsync(key, jsonValue, expiry);
    }

    public Task RemoveAsync(string key)
    {
        return redisDb.KeyDeleteAsync(key);
    }

    public async Task<bool> TryAcquireLockAsync(string key, string lockValue, TimeSpan expiry)
    {
        return await redisDb.StringSetAsync(
            key,
            lockValue,
            expiry,
            When.NotExists
        );
    }

    public async Task<string?> GetLockOwnerValueAsync(string key)
    {
        var value = await redisDb.StringGetAsync(key);
        return value.HasValue ? value.ToString() : null;
    }

    public async Task<bool> TryReleaseLockAsync(string key, string expectedValue)
    {
        const string luaScript = """

                                             if redis.call('get', KEYS[1]) == ARGV[1] then
                                                 return redis.call('del', KEYS[1])
                                             else
                                                 return 0
                                             end
                                         
                                 """;

        var result = await redisDb.ScriptEvaluateAsync(
            luaScript,
            [key],
            [expectedValue]
        );

        return (long)result == 1;
    }
}
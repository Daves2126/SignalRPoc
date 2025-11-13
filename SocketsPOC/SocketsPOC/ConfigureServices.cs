using SocketsPOC.Cache;
using SocketsPOC.EvidenceLock;
using StackExchange.Redis;

namespace SocketsPOC;

public static class ConfigureServices
{
    public static void ConfigureCache(this IServiceCollection services)
    {
        var redisConnection = ConnectionMultiplexer.Connect("localhost:6379");
        services.AddSingleton<IConnectionMultiplexer>(redisConnection);
        services.AddSingleton(redisConnection.GetDatabase());

        services.AddScoped<ICacheService, RedisCacheService>();
        services.AddScoped<IEvidenceLockService, EvidenceLockService>();
    }
}
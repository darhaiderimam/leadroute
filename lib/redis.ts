import Redis from "ioredis";
import { appConfig } from "./config";

let client: Redis | null | undefined;

/** Lazy Redis client. Returns null when REDIS_HOST is unset or unreachable. */
export async function getRedis(): Promise<Redis | null> {
  const host = appConfig.redisHost();
  if (!host) {
    client = null;
    return null;
  }

  if (client !== undefined) {
    return client;
  }

  try {
    const redis = new Redis({
      host,
      port: appConfig.redisPort(),
      keyPrefix: appConfig.redisPrefix(),
      connectTimeout: 500,
      maxRetriesPerRequest: 1,
      lazyConnect: true,
      enableOfflineQueue: false,
    });

    redis.on("error", () => {
      /* swallow connection noise; callers fall back to file */
    });

    await redis.connect();
    await redis.ping();
    client = redis;
    return client;
  } catch {
    client = null;
    return null;
  }
}

export async function redisPing(): Promise<boolean> {
  try {
    const redis = await getRedis();
    if (!redis) return false;
    const pong = await redis.ping();
    return pong === "PONG";
  } catch {
    return false;
  }
}

/** Test helper to reset singleton between suites. */
export function resetRedisClient(): void {
  if (client) {
    void client.quit().catch(() => undefined);
  }
  client = undefined;
}

import IORedis from "ioredis";

// Read the Redis URL from environment variables, default to localhost
const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

// maxRetriesPerRequest: null is required by BullMQ
const connection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
});

export { connection };
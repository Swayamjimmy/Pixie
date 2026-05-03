import { Queue } from "bullmq";
import { connection } from "./redis.js";

// Create a named queue with retry and cleanup settings
const imageQueue = new Queue("image-processing", {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 1000,
    },
    removeOnComplete: { count: 50 },
    removeOnFail: { count: 100 },
  },
});

export { imageQueue };
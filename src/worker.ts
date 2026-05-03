import "dotenv/config";
import { Worker } from "bullmq";
import sharp from "sharp";
import path from "path";
import fs from "fs";
import { prisma } from "./lib/prisma.js";
import { connection } from "./lib/redis.js";
import { hf } from "./lib/ai.js";

if (!fs.existsSync("processed")) {
  fs.mkdirSync("processed", { recursive: true });
}

const worker = new Worker(
  "image-processing",
  async (job) => {
    const { imageId, filePath } = job.data;

    await prisma.imageFile.update({
      where: { id: imageId },
      data: { status: "PROCESSING" },
    });

    const processedFileName = `processed-${Date.now()}.webp`;
    const outputPath = path.join("processed", processedFileName);

    await sharp(filePath)
      .resize(800, null, { withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(outputPath);

    const stats = fs.statSync(outputPath);

    let tags: string[] = [];
    try {
      const imageBuffer = fs.readFileSync(filePath);
      const blob = new Blob([imageBuffer], { type: "image/jpeg" });
      const classifications = await hf.imageClassification({
        data: blob,
        model: "google/vit-base-patch16-224",
      });
      tags = classifications.slice(0, 5).map((c) => c.label);
    } catch (err) {
        console.warn(`AI tagging failed for job ${job.id}:`, err);
    }

    await prisma.imageFile.update({
      where: { id: imageId },
      data: {
        status: "COMPLETED",
        processedFileName,
        processedSize: stats.size,
        tags,
      },
    });

    return { processedFileName, processedSize: stats.size, tags };
  },
  {
    connection,
    concurrency: 2,
  }
);

worker.on("completed", (job) => {
  console.log(`Job ${job.id} completed`);
});

worker.on("failed", async (job, err) => {
  console.error(`Job ${job?.id} failed:`, err.message);
  if (job) {
    await prisma.imageFile.update({
      where: { id: job.data.imageId },
      data: { status: "FAILED" },
    });
  }
});

console.log("Worker started, waiting for jobs...");
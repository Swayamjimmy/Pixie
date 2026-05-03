import "dotenv/config";
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { prisma } from "./lib/prisma.js";
import { imageQueue } from "./lib/queue.js";
import { hf } from "./lib/ai.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "../public")));
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, uniqueSuffix + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

app.post("/api/upload", upload.single("image"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "No image file uploaded" });
    return;
  }

  const imageRecord = await prisma.imageFile.create({
    data: {
      originalName: req.file.originalname,
      fileName: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
      status: "PENDING",
    },
  });

  await imageQueue.add("process-image", {
    imageId: imageRecord.id,
    filePath: req.file.path,
  });

  res.status(201).json(imageRecord);
});

app.get("/api/images", async (req, res) => {
  const images = await prisma.imageFile.findMany({
    orderBy: { createdAt: "desc" },
  });
  res.json(images);
});

app.get("/api/images/:id", async (req, res) => {
  const image = await prisma.imageFile.findUnique({
    where: { id: req.params.id },
  });
  if (!image) {
    res.status(404).json({ error: "Image not found" });
    return;
  }
  res.json(image);
});

app.get("/api/images/:id/download", async (req, res) => {
  const image = await prisma.imageFile.findUnique({
    where: { id: req.params.id },
  });
  if (!image) {
    res.status(404).json({ error: "Image not found" });
    return;
  }
  if (image.status !== "COMPLETED" || !image.processedFileName) {
    res.status(400).json({ error: "Image processing not complete" });
    return;
  }
  const filePath = path.join("processed", image.processedFileName);
  res.download(filePath, image.processedFileName);
});

app.post("/api/images/:id/caption", async (req, res) => {
  const image = await prisma.imageFile.findUnique({
    where: { id: req.params.id },
  });
  if (!image) {
    res.status(404).json({ error: "Image not found" });
    return;
  }
  if (image.caption) {
    res.json({ caption: image.caption });
    return;
  }

  const imageBuffer = fs.readFileSync(path.join("uploads", image.fileName));
  const blob = new Blob([imageBuffer]);

  const result = await hf.imageToText({
  data: blob,
  model: "Salesforce/blip-image-captioning-base",
  provider: "hf-inference",
});

  const caption = result.generated_text || "No caption generated";

  await prisma.imageFile.update({
    where: { id: image.id },
    data: { caption },
  });

  res.json({ caption });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});




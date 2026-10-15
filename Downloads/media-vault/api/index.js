const express = require("express");
const cors = require("cors");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
require("dotenv").config();

const app = express();

app.use(cors({
  origin: ["http://127.0.0.1:5500", "http://localhost:5500", "http://localhost:3000", "http://localhost:3001"],
  methods: ["GET", "POST", "DELETE"],
}));

app.use(express.json());

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const upload = multer({ storage: multer.memoryStorage() });

app.get("/api", (req, res) => {
  res.json({ message: "Backend working" });
});

// Upload files
app.post("/api/upload", upload.array("files"), async (req, res) => {
  console.log("UPLOAD REQUEST RECEIVED");
  console.log(req.files);

  try {
    const uploadedFiles = [];

    for (const file of req.files) {
      const result = await new Promise((resolve, reject) => {
        cloudinary.uploader
          .upload_stream({ folder: "media-vault", resource_type: "auto" }, (error, result) => {
            if (error) reject(error);
            else resolve(result);
          })
          .end(file.buffer);
      });

      uploadedFiles.push({
        id: result.public_id,
        name: file.originalname,
        url: result.secure_url,
        type: file.mimetype,
        resourceType: result.resource_type,
        date: new Date().toLocaleDateString(),
      });
    }

    res.json({ success: true, files: uploadedFiles });
  } catch (error) {
    console.log("CLOUDINARY ERROR:");
    console.log(error);
    res.status(500).json({ error: error.message });
  }
});

// List all uploaded files — asks Cloudinary directly, no local db file
app.get("/api/files", async (req, res) => {
  try {
    const images = await cloudinary.api.resources({
      type: "upload",
      prefix: "media-vault/",
      resource_type: "image",
      max_results: 100,
    });
    const videos = await cloudinary.api.resources({
      type: "upload",
      prefix: "media-vault/",
      resource_type: "video",
      max_results: 100,
    });

    const files = [...images.resources, ...videos.resources].map((r) => ({
      id: r.public_id,
      name: r.public_id.split("/").pop(),
      url: r.secure_url,
      type: r.resource_type === "video" ? "video/mp4" : "image/jpeg",
      resourceType: r.resource_type,
      date: new Date(r.created_at).toLocaleDateString(),
    }));

    res.json({ files });
  } catch (err) {
    console.log("LIST FILES ERROR:", err);
    res.status(500).json({ error: err.message });
  }
});

// Delete a file
app.delete("/api/files/*splat", async (req, res) => {
  try {
    const publicId = req.params.splat; // full path after /api/files/, e.g. "media-vault/abc123"
    const resourceType = req.query.resourceType || "image";

    const result = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });

    if (result.result !== "ok") {
      return res.status(404).json({ error: "File not found on Cloudinary", detail: result });
    }

    res.json({ success: true });
  } catch (err) {
    console.log("DELETE ERROR:", err);
    res.status(500).json({ error: err.message });
  }
});

const serverless = require("serverless-http");
module.exports = app;
module.exports.handler = serverless(app);
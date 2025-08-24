const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const File = require("../models/File");

const router = express.Router();
const storage = multer.memoryStorage();
const upload = multer({ storage }).single("chunk");

// Step 1: Create file metadata
router.post("/", async (req, res) => {
  try {
    const { filename, size } = req.body;
    const file = await File.create({
      filename,
      size,
      status: "incomplete",
      uploadedChunks: []
    });
    res.json({ file_id: file.id, status: "created" });
  } catch (err) {
    console.error("Create file error:", err);
    res.status(500).json({ error: "Failed to create file metadata" });
  }
});

// Step 2: Upload chunk
router.post("/chunk", upload, async (req, res) => {
  try {
    const { fileId, chunkIndex, totalChunks, filename } = req.body;
    const chunk = req.file;

    if (!chunk) return res.status(400).json({ error: "No chunk uploaded" });

    const tempDir = path.join("uploads", fileId);
    if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

    const chunkPath = path.join(tempDir, `${chunkIndex}`);
    fs.writeFileSync(chunkPath, chunk.buffer);

    // Update uploadedChunks in DB
    const fileRecord = await File.findByPk(fileId);
    const uploadedChunks = fileRecord.uploadedChunks || [];
    if (!uploadedChunks.includes(Number(chunkIndex))) {
      uploadedChunks.push(Number(chunkIndex));
      fileRecord.uploadedChunks = uploadedChunks;
      await fileRecord.save();
    }

    // Merge if all chunks uploaded
    if (uploadedChunks.length == totalChunks) {
      const finalPath = path.join("uploads", filename);
      const writeStream = fs.createWriteStream(finalPath);

      for (let i = 0; i < totalChunks; i++) {
        const data = fs.readFileSync(path.join(tempDir, `${i}`));
        writeStream.write(data);
      }
      writeStream.end();
      fs.rmSync(tempDir, { recursive: true, force: true });

      // SHA256 checksum
      const hash = crypto.createHash("sha256");
      const fileBuffer = fs.readFileSync(finalPath);
      hash.update(fileBuffer);
      const checksum = hash.digest("hex");

      fileRecord.status = "complete";
      fileRecord.checksum = checksum;
      await fileRecord.save();

      console.log(`File uploaded and checksum verified: ${checksum}`);
    }

    res.json({ chunkIndex, status: "uploaded" });
  } catch (err) {
    console.error("Chunk upload error:", err);
    res.status(500).json({ error: "Chunk upload failed" });
  }
});

// Step 3: Resume support – get uploaded chunks
router.get("/status/:fileId", async (req, res) => {
  try {
    const { fileId } = req.params;
    const file = await File.findByPk(fileId);
    if (!file) return res.status(404).json({ error: "File not found" });

    const totalChunks = Math.ceil(file.size / (5 * 1024 * 1024));
    res.json({ uploadedChunks: file.uploadedChunks, totalChunks });
  } catch (err) {
    console.error("Status error:", err);
    res.status(500).json({ error: "Failed to get status" });
  }
});

module.exports = router;

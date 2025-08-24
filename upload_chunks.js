const fs = require("fs");
const path = require("path");
const axios = require("axios");
const FormData = require("form-data");

const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB
const filePath = "C:\\Users\\Vishnu\\bigfile.bin"; // adjust your file path
const serverUrl = "http://localhost:8000";

(async () => {
  try {
    const fileStat = fs.statSync(filePath);
    const totalChunks = Math.ceil(fileStat.size / CHUNK_SIZE);
    const filename = path.basename(filePath);

    // Step 1: Create file metadata
    const res = await axios.post(`${serverUrl}/upload`, { filename, size: fileStat.size });
    const fileId = res.data.file_id;

    // Step 2: Check already uploaded chunks (resume support)
    const statusRes = await axios.get(`${serverUrl}/upload/status/${fileId}`);
    const alreadyUploaded = statusRes.data.uploadedChunks || [];

    // Step 3: Upload chunks with retry
    for (let i = 0; i < totalChunks; i++) {
      if (alreadyUploaded.includes(i)) {
        console.log(`Skipping chunk ${i} (already uploaded)`);
        continue;
      }

      const start = i * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, fileStat.size);
      const buffer = Buffer.alloc(end - start);
      const fd = fs.openSync(filePath, "r");
      fs.readSync(fd, buffer, 0, end - start, start);
      fs.closeSync(fd);

      const form = new FormData();
      form.append("chunk", buffer, { filename: `chunk-${i}` });
      form.append("fileId", fileId);
      form.append("chunkIndex", i);
      form.append("totalChunks", totalChunks);
      form.append("filename", filename);

      let success = false;
      let attempts = 0;

      while (!success && attempts < 3) {
        try {
          await axios.post(`${serverUrl}/upload/chunk`, form, { headers: form.getHeaders() });
          success = true;
          console.log(`Uploaded chunk ${i}`);
        } catch (err) {
          attempts++;
          console.log(`Retrying chunk ${i} (attempt ${attempts})`);
          await new Promise(r => setTimeout(r, 1000 * attempts)); // exponential backoff
        }
      }

      if (!success) throw new Error(`Failed to upload chunk ${i}`);
    }

    console.log("File uploaded successfully!");
  } catch (err) {
    console.error("Upload failed:", err.message);
  }
})();

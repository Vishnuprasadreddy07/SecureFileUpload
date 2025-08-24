const fs = require("fs");
const crypto = require("crypto");

const filePath = "C:\\Users\\Vishnu\\bigfile.bin"; // your original file
const fileBuffer = fs.readFileSync(filePath);

// Create SHA256 hash
const hash = crypto.createHash("sha256");
hash.update(fileBuffer);
const checksum = hash.digest("hex");

console.log("Original file checksum:", checksum);

const express = require("express");
const multer = require("multer");
const fs = require("fs");
const { uploadToS3 } = require("./uploadlarge");
require("dotenv").config();
const { ListObjectsV2Command, GetObjectCommand  } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const s3 = require("./s3client");
const cors = require("cors");
const app = express();



// Middleware
app.use(cors());
app.use(express.json());
const upload = multer({ dest: "uploads/" }); // temp folder

// Route: health check
app.get("/", (req, res) => {
  res.send("S3 Upload Server is running 🚀");
});

// Route: upload file
app.post("/upload", upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const localPath = req.file.path;
  const fileName = req.file.originalname;

  try {
    const result = await uploadToS3(localPath, fileName);
    // remove temp file
    fs.unlinkSync(localPath);

    res.json({
      message: "✅ File uploaded successfully!",
      s3Key: fileName,
      s3Bucket: process.env.S3_BUCKET,
      s3Response: result
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Upload failed", details: err.message });
  }
});


// Route: list all files in the S3 bucket
app.get("/files", async (req, res) => {
  try {
    const command = new ListObjectsV2Command({
      Bucket: process.env.S3_BUCKET,
    });

    const data = await s3.send(command);

    const files = data.Contents
      ? data.Contents.map((file) => ({
        key: file.Key,
        size: file.Size,
        lastModified: file.LastModified,
      }))
      : [];

    res.json(files);
  } catch (err) {
    console.error("Error listing files:", err);
    res.status(500).json({ error: "Could not list files" });
  }
});

// Route: Get presigned URL for download
app.get("/file-url/:key", async (req, res) => {
  try {
    const key = decodeURIComponent(req.params.key);
    console.log("Generating presigned URL for key:", key);

    
    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: key,
    });

    const url = await getSignedUrl(s3, command, { expiresIn: 300 });

    res.json({ downloadUrl: url });
  } catch (err) {
    console.error("Error generating presigned URL:", err);
    res.status(500).json({ error: "Could not generate presigned URL" });
  }
});


// Start server
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

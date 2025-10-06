const fs = require("fs");
const path = require("path");
const { Upload } = require("@aws-sdk/lib-storage");
const s3 = require("./s3client");
require("dotenv").config();

async function uploadToS3(filePath, fileName) {
  const fileStream = fs.createReadStream(filePath);

  const upload = new Upload({
    client: s3,
    params: {
      Bucket: process.env.S3_BUCKET,
      Key: fileName,
      Body: fileStream
    },
    queueSize: 4,
    partSize: 5 * 1024 * 1024
  });

  upload.on("httpUploadProgress", (progress) => {
    console.log("Progress:", progress);
  });

  return upload.done();
}

module.exports = { uploadToS3 };

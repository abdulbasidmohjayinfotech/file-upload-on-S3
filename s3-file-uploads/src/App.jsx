import { useState, useEffect } from "react";
import axios from "axios";
import "./App.css"; // add custom styles

function App() {
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const [progress, setProgress] = useState(0);
  const [files, setFiles] = useState([]);

  const fetchFiles = async () => {
    try {
      const res = await axios.get("http://localhost:3000/files");
      setFiles(res.data);
    } catch (err) {
      console.error("Error fetching files:", err);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleUpload = async () => {
    if (!file) {
      setMessage("Please select a file first");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await axios.post("http://localhost:3000/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        onUploadProgress: (progressEvent) => {
          const percent = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setProgress(percent);
        },
      });

      setMessage(`Uploaded successfully: ${res.data.s3Key}`);
      setFile(null);
      setProgress(0);

      fetchFiles();
    } catch (err) {
      console.error(err);
      setMessage("Upload failed");
    }
  };

  const handleDownload = async (key) => {
    try {
       const res = await axios.get(`http://localhost:3000/file-url/${encodeURIComponent(key)}`);
      window.open(res.data.downloadUrl, "_blank");
    } catch (err) {
      console.error("Error downloading file:", err);
    }
  };

  return (
    <div className="container">
      <h2 className="title">S3 File Manager</h2>


      <div className="upload-box">
        <input type="file" onChange={handleFileChange} />
        <button className="btn" onClick={handleUpload}>
          Upload
        </button>
      </div>

      {progress > 0 && (
        <div className="progress-bar">
          <progress value={progress} max="100"></progress>
          <span>{progress}%</span>
        </div>
      )}

      {message && <p className="message">{message}</p>}

    
      <h3 className="subtitle">Files in Bucket</h3>
      {files.length === 0 ? (
        <p className="empty">No files found</p>
      ) : (
        <div className="file-list">
          {files.map((file) => (
            <div className="file-card" key={file.key}>
              <div className="file-info">
                <strong>{file.key}</strong>
                <p>{(file.size / 1024).toFixed(2)} KB</p>
              </div>
              <button
                className="btn small"
                onClick={() => handleDownload(file.key)}
              >
                Download
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;

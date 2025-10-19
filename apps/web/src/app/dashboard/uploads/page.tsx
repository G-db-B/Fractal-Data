'use client';

import { useState, useEffect, ChangeEvent } from 'react';

interface UploadedFile {
  id: string;
  originalName: string;
  ext: string;
  size: number;
  createdAt: string;
}

interface PreviewData {
  headers: string[];
  rows: string[][];
}

export default function UploadsPage() {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<UploadedFile | null>(null);
  const [previewData, setPreviewData] = useState<PreviewData | null>(null);

  useEffect(() => {
    fetch('/api/v1/uploads')
      .then(res => res.json())
      .then(setFiles);
  }, []);

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;
    const formData = new FormData();
    Array.from(files).forEach(file => {
      formData.append('files', file);
    });
    await fetch('/api/v1/uploads', {
      method: 'POST',
      body: formData,
    });
    // Refresh file list
    fetch('/api/v1/uploads')
      .then(res => res.json())
      .then(setFiles);
  };

  const handlePreview = async (file: UploadedFile) => {
    setSelectedFile(file);
    const res = await fetch(`/api/v1/uploads/${file.id}/preview`);
    const data = await res.json();
    setPreviewData(data);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Uploads</h1>
      <div className="mb-4">
        <input type="file" multiple onChange={handleUpload} />
      </div>
      <table className="w-full">
        <thead>
          <tr>
            <th>File</th>
            <th>Type</th>
            <th>Size</th>
            <th>Date</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {files.map(file => (
            <tr key={file.id}>
              <td>{file.originalName}</td>
              <td>{file.ext}</td>
              <td>{file.size}</td>
              <td>{new Date(file.createdAt).toLocaleString()}</td>
              <td>
                <button onClick={() => handlePreview(file)}>Preview</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {previewData && selectedFile && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white p-4 rounded">
            <h2 className="text-xl font-bold mb-2">{selectedFile.originalName}</h2>
            <table className="w-full">
              <thead>
                <tr>
                  {previewData.headers.map(header => <th key={header}>{header}</th>)}
                </tr>
              </thead>
              <tbody>
                {previewData.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => <td key={j}>{cell}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
            <button onClick={() => setPreviewData(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

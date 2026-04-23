'use client';

import { useState } from 'react';

export default function FileUploadForm() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [uploadedFile, setUploadedFile] = useState<Record<string, unknown> | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      if (!file) {
        setMessage('Please select a file');
        setLoading(false);
        return;
      }

      const userId = localStorage.getItem('userId') || 'anonymous';
      const formData = new FormData();
      formData.append('file', file);
      formData.append('userId', userId);

      const response = await fetch('/api/file-upload', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        setMessage(`✅ File uploaded successfully!`);
        setUploadedFile(data.data);
        setFile(null);
      } else {
        setMessage(`❌ ${data.error}`);
      }
    } catch (error) {
      setMessage('❌ Upload failed');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-md mx-auto bg-white rounded-lg shadow-md">
      <h1 className="text-2xl font-bold mb-6">Upload File</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="border-2 border-dashed border-blue-300 rounded p-6 text-center">
          <input
            type="file"
            onChange={handleFileChange}
            className="hidden"
            id="file-input"
          />
          <label htmlFor="file-input" className="cursor-pointer">
            <p className="text-gray-600">
              {file ? file.name : 'Click to select a file'}
            </p>
          </label>
        </div>

        <button
          type="submit"
          disabled={loading || !file}
          className="w-full bg-green-600 text-white p-3 rounded hover:bg-green-700 disabled:bg-gray-400"
        >
          {loading ? 'Uploading...' : 'Upload'}
        </button>
      </form>

      {message && (
        <p className="mt-4 p-3 bg-gray-100 rounded">{message}</p>
      )}

      {uploadedFile && (
        <div className="mt-4 p-4 bg-blue-50 rounded">
          <h3 className="font-semibold mb-2">Upload Details</h3>
          <p className="text-sm text-gray-700">
            Name: {String(uploadedFile.fileName)}
          </p>
          <p className="text-sm text-gray-700">
            Size: {((uploadedFile.fileSize as number) / 1024).toFixed(2)} KB
          </p>
          <p className="text-sm text-gray-700 break-all mt-2">
            ID: {String(uploadedFile.fileId)}
          </p>
        </div>
      )}
    </div>
  );
}

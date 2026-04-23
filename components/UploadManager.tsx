'use client';

import { useState } from 'react';
import { queryDocuments, updateDocument } from '@/lib/firestore';

interface Upload {
  id: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  status: 'processing' | 'completed' | 'failed';
  createdAt: unknown;
}

export default function UploadHistory() {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState('');

  /**
   * Fetch uploads for a user
   */
  const fetchUserUploads = async () => {
    if (!userId.trim()) {
      alert('Please enter a user ID');
      return;
    }

    setLoading(true);
    try {
      const results = await queryDocuments('uploads', 'userId', userId);
      setUploads(results as Upload[]);
    } catch (error) {
      console.error('Error fetching uploads:', error);
      alert('Failed to fetch uploads');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Record a new file upload
   */
  const recordUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const uploadData = {
      fileName: formData.get('fileName'),
      fileSize: parseInt(formData.get('fileSize') as string),
      fileType: formData.get('fileType'),
      userId: formData.get('userId'),
      uploadPath: `/uploads/${Date.now()}-${formData.get('fileName')}`,
      metadata: {
        uploadedFrom: 'web',
        ipAddress: '127.0.0.1', // In production, get from server
      },
    };

    try {
      const response = await fetch('/api/uploads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(uploadData),
      });

      if (response.ok) {
        const { docId } = await response.json();
        alert(`Upload recorded! ID: ${docId}`);
        (e.target as HTMLFormElement).reset();
      } else {
        alert('Failed to record upload');
      }
    } catch (error) {
      console.error('Error recording upload:', error);
      alert('Failed to record upload');
    }
  };

  /**
   * Mark upload as completed
   */
  const markAsCompleted = async (docId: string) => {
    try {
      const response = await fetch(`/api/uploads?id=${docId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'completed' }),
      });

      if (response.ok) {
        setUploads((prev) =>
          prev.map((u) => (u.id === docId ? { ...u, status: 'completed' } : u))
        );
      }
    } catch (error) {
      console.error('Error updating upload:', error);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">Upload Manager</h1>

      {/* Record New Upload */}
      <div className="mb-8 p-6 bg-blue-50 rounded-lg">
        <h2 className="text-xl font-semibold mb-4">Record File Upload</h2>
        <form onSubmit={recordUpload} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <input
              type="text"
              name="fileName"
              placeholder="File name"
              required
              className="p-2 border rounded"
            />
            <input
              type="number"
              name="fileSize"
              placeholder="File size (bytes)"
              required
              className="p-2 border rounded"
            />
            <input
              type="text"
              name="fileType"
              placeholder="File type (pdf, mp3, etc)"
              required
              className="p-2 border rounded"
            />
            <input
              type="text"
              name="userId"
              placeholder="User ID"
              required
              className="p-2 border rounded"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700"
          >
            Record Upload
          </button>
        </form>
      </div>

      {/* Fetch Uploads */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4">View User Uploads</h2>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Enter user ID"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="flex-1 p-2 border rounded"
          />
          <button
            onClick={fetchUserUploads}
            disabled={loading}
            className="bg-green-600 text-white px-6 p-2 rounded hover:bg-green-700 disabled:bg-gray-400"
          >
            {loading ? 'Loading...' : 'Fetch'}
          </button>
        </div>
      </div>

      {/* Uploads List */}
      {uploads.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold mb-4">
            Found {uploads.length} uploads
          </h2>
          {uploads.map((upload) => (
            <div
              key={upload.id}
              className="p-4 border rounded-lg bg-gray-50 flex justify-between items-center"
            >
              <div>
                <p className="font-semibold">{upload.fileName}</p>
                <p className="text-sm text-gray-600">
                  {(upload.fileSize / 1024).toFixed(2)} KB • {upload.fileType}
                </p>
                <p className="text-xs text-gray-500">ID: {upload.id}</p>
                <span
                  className={`inline-block mt-2 px-3 py-1 rounded text-xs font-semibold ${
                    upload.status === 'completed'
                      ? 'bg-green-200 text-green-800'
                      : upload.status === 'processing'
                        ? 'bg-yellow-200 text-yellow-800'
                        : 'bg-red-200 text-red-800'
                  }`}
                >
                  {upload.status}
                </span>
              </div>
              {upload.status === 'processing' && (
                <button
                  onClick={() => markAsCompleted(upload.id)}
                  className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700"
                >
                  Mark Done
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

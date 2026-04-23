'use client';

import { useState } from 'react';

export default function FileUploadExample() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleAddFile = async () => {
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch('/api/files/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          filename: 'document.pdf',
          fileSize: 2048576, // 2 MB
          fileType: 'application/pdf',
          userId: 'user123',
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage(`✅ File saved! ID: ${data.fileId}`);
      } else {
        setMessage(`❌ Error: ${data.error}`);
      }
    } catch (error) {
      setMessage('❌ Failed to save file');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-6">Firestore File Example</h1>

      <button
        onClick={handleAddFile}
        disabled={loading}
        className="w-full bg-blue-600 text-white p-3 rounded hover:bg-blue-700 disabled:bg-gray-400"
      >
        {loading ? 'Saving...' : 'Add File to Firestore'}
      </button>

      {message && (
        <p className="mt-4 p-3 bg-gray-100 rounded">{message}</p>
      )}
    </div>
  );
}

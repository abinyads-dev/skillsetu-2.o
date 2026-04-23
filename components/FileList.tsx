'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';

interface FileItem {
  id: string;
  filename: string;
  fileSize: number;
  fileType: string;
  userId: string;
  storagePath?: string;
  downloadURL?: string;
  timestamp?: unknown;
}

export default function FileList() {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [message, setMessage] = useState('');

  // Real-time listener for user's files from Firestore
  useEffect(() => {
    const userId = localStorage.getItem('userId');
    if (!userId) {
      setMessage('Please login to view files');
      setLoading(false);
      return;
    }

    console.log('📂 Setting up real-time listener for userId:', userId);

    // ONE real-time listener
    const unsubscribe = onSnapshot(
      query(collection(db, 'files'), where('userId', '==', userId)),
      (snapshot) => {
        const fileList = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as FileItem[];

        console.log('📊 Real-time files count:', fileList.length);
        console.log('📄 File IDs:', fileList.map(f => f.id));

        setFiles(fileList);
        setMessage(`✅ Found ${fileList.length} file(s)`);
        setLoading(false);
      },
      (err) => {
        console.error('❌ Firestore listener error:', err);
        setMessage('Failed to load files');
        setLoading(false);
      }
    );

    return () => {
      console.log('🔌 Unsubscribing from file listener');
      unsubscribe();
    };
  }, []);

  const deleteFile = async (fileId: string) => {
    if (!confirm('Are you sure you want to delete this file?')) return;

    try {
      const response = await fetch(`/api/files/manage?id=${fileId}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (response.ok) {
        console.log('✅ File deleted from Firestore');
        // Real-time listener will update automatically
        setMessage('✅ File deleted');
      } else {
        setMessage(`❌ ${data.error}`);
      }
    } catch (error) {
      setMessage('❌ Delete failed');
      console.error(error);
    }
  };

  // Filter files by search term (client-side)
  const filteredFiles = searchTerm
    ? files.filter((f) =>
        f.filename.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : files;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">My Files</h1>

      <div className="mb-6 space-y-3">
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Search files (client-side)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 p-3 border rounded"
          />
        </div>

        {searchTerm && (
          <button
            onClick={() => setSearchTerm('')}
            className="text-blue-600 hover:underline text-sm"
          >
            Clear search
          </button>
        )}
      </div>

      {message && (
        <p className="mb-4 p-3 bg-gray-100 rounded">{message}</p>
      )}

      {loading && <p className="text-gray-600">Loading from Firestore...</p>}

      {filteredFiles.length > 0 ? (
        <div className="space-y-3">
          {filteredFiles.map((file) => (
            <div
              key={file.id}
              className="p-4 border rounded-lg bg-white flex justify-between items-center"
            >
              <div className="flex-1">
                <p className="font-semibold">{file.filename}</p>
                <p className="text-sm text-gray-600">
                  {(file.fileSize / 1024).toFixed(2)} KB • {file.fileType}
                </p>
                {file.storagePath && (
                  <p className="text-xs text-gray-500 mt-1 break-all">
                    Storage: {file.storagePath}
                  </p>
                )}
                {file.downloadURL && (
                  <p className="text-xs text-blue-600 mt-1">
                    <a href={file.downloadURL} target="_blank" rel="noreferrer">
                      View/download
                    </a>
                  </p>
                )}
                <p className="text-xs text-gray-500 mt-1">ID: {file.id}</p>
              </div>
              <div className="flex flex-col gap-2 ml-4">
                <button
                  onClick={() => deleteFile(file.id)}
                  className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-gray-600">{loading ? '' : 'No files found'}</p>
      )}

      <p className="mt-6 text-xs text-gray-500">
        🔄 Real-time updates from Firestore
      </p>
    </div>
  );
}

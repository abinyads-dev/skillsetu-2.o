'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot } from 'firebase/firestore';

export default function TotalUploadsCount() {
  const [count, setCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // ONE real-time listener - Firestore as single source of truth
    const unsubscribe = onSnapshot(
      collection(db, 'files'),
      (snapshot) => {
        const fileCount = snapshot.size;
        console.log('📊 Real-time files count from Firestore:', fileCount);
        console.log('📄 Document IDs:', snapshot.docs.map(doc => doc.id));
        
        setCount(fileCount);
        setError(null);
        setLoading(false);
      },
      (err) => {
        console.error('❌ Firestore listener error:', err);
        setError('Unable to load upload count');
        setLoading(false);
      }
    );

    // Cleanup listener on unmount
    return () => {
      console.log('🔌 Unsubscribing from real-time listener');
      unsubscribe();
    };
  }, []);

  return (
    <div className="p-6 bg-white rounded-lg shadow-md max-w-md">
      <h2 className="text-lg font-semibold mb-4">Total Uploads</h2>

      {loading && <p className="text-gray-600">Loading...</p>}

      {error && <p className="text-red-600">{error}</p>}

      {count !== null && (
        <div className="flex items-center gap-3">
          <div className="text-4xl font-bold text-blue-600">{count}</div>
          <p className="text-gray-600">file{count !== 1 ? 's' : ''}</p>
        </div>
      )}

      <p className="mt-4 text-xs text-gray-500">
        🔄 Real-time updates from Firestore
      </p>
    </div>
  );
}

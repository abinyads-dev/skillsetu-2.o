import {
  db,
  auth,
  storage,
} from './firebase';
import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  getDoc,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

/**
 * Add a new document to Firestore
 * @param collectionName - Name of the collection
 * @param data - Document data
 * @returns Document ID
 */
export async function addDocument(
  collectionName: string,
  data: Record<string, unknown>
) {
  try {
    const docRef = await addDoc(collection(db, collectionName), {
      ...data,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    return docRef.id;
  } catch (error) {
    console.error(`Error adding document to ${collectionName}:`, error);
    throw error;
  }
}

/**
 * Get a document by ID
 * @param collectionName - Name of the collection
 * @param docId - Document ID
 * @returns Document data or null
 */
export async function getDocument(collectionName: string, docId: string) {
  try {
    const docRef = doc(db, collectionName, docId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
  } catch (error) {
    console.error(
      `Error getting document from ${collectionName}:`,
      error
    );
    throw error;
  }
}

/**
 * Query documents by field
 * @param collectionName - Name of the collection
 * @param fieldName - Field to query
 * @param value - Value to match
 * @returns Array of documents
 */
export async function queryDocuments(
  collectionName: string,
  fieldName: string,
  value: unknown
) {
  try {
    const q = query(
      collection(db, collectionName),
      where(fieldName, '==', value)
    );
    const querySnapshot = await getDocs(q);

    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
  } catch (error) {
    console.error(`Error querying ${collectionName}:`, error);
    throw error;
  }
}

/**
 * Update a document
 * @param collectionName - Name of the collection
 * @param docId - Document ID
 * @param data - Partial data to update
 */
export async function updateDocument(
  collectionName: string,
  docId: string,
  data: Record<string, unknown>
) {
  try {
    const docRef = doc(db, collectionName, docId);
    await updateDoc(docRef, {
      ...data,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error(
      `Error updating document in ${collectionName}:`,
      error
    );
    throw error;
  }
}

/**
 * Delete a document
 * @param collectionName - Name of the collection
 * @param docId - Document ID
 */
export async function deleteDocument(collectionName: string, docId: string) {
  try {
    const docRef = doc(db, collectionName, docId);
    await deleteDoc(docRef);
  } catch (error) {
    console.error(
      `Error deleting document from ${collectionName}:`,
      error
    );
    throw error;
  }
}

/**
 * Upload file to Firebase Storage
 * @param filePath - Path in storage (e.g., "uploads/documents/file.pdf")
 * @param file - File blob or buffer
 * @returns Download URL
 */
export async function uploadToStorage(
  filePath: string,
  file: Blob | ArrayBuffer
) {
  try {
    const fileRef = ref(storage, filePath);
    await uploadBytes(fileRef, file);
    const downloadURL = await getDownloadURL(fileRef);
    return downloadURL;
  } catch (error) {
    console.error('Error uploading file:', error);
    throw error;
  }
}

/**
 * Batch write multiple documents
 * @param operations - Array of { type, collection, docId?, data }
 */
export async function batchWrite(
  operations: Array<{
    type: 'set' | 'update' | 'delete';
    collection: string;
    docId?: string;
    data?: Record<string, unknown>;
  }>
) {
  try {
    const batch = writeBatch(db);

    for (const op of operations) {
      const docRef = doc(db, op.collection, op.docId || '');

      if (op.type === 'set') {
        batch.set(docRef, {
          ...op.data,
          createdAt: Timestamp.now(),
        });
      } else if (op.type === 'update') {
        batch.update(docRef, {
          ...op.data,
          updatedAt: Timestamp.now(),
        });
      } else if (op.type === 'delete') {
        batch.delete(docRef);
      }
    }

    await batch.commit();
  } catch (error) {
    console.error('Error in batch write:', error);
    throw error;
  }
}

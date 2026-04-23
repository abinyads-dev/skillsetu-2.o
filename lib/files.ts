import { db } from './firebase';
import {
  collection,
  addDoc,
  serverTimestamp,
  getDocs,
  query,
  where,
  deleteDoc,
  doc,
  updateDoc,
} from 'firebase/firestore';

interface FileDocument {
  id: string;
  filename: string;
  fileSize: number;
  fileType: string;
  userId: string;
  storagePath?: string;
  downloadURL?: string;
  timestamp?: any;
}

/**
 * Add a file document to Firestore "files" collection
 * @param filename - Name of the file
 * @param fileSize - Size of the file in bytes
 * @param fileType - MIME type (e.g., "application/pdf")
 * @param userId - User ID who uploaded the file
 * @param storagePath - Optional path in Firebase Storage
 * @param downloadURL - Optional download URL for the file
 * @returns Document ID
 */
export async function addFileToFirestore(
  filename: string,
  fileSize: number,
  fileType: string,
  userId: string,
  storagePath?: string,
  downloadURL?: string
) {
  try {
    const docData: Record<string, unknown> = {
      filename,
      fileSize,
      fileType,
      userId,
      timestamp: serverTimestamp(),
    };

    if (storagePath) docData.storagePath = storagePath;
    if (downloadURL) docData.downloadURL = downloadURL;

    const docRef = await addDoc(collection(db, 'files'), docData);

    console.log('File added with ID:', docRef.id);
    return docRef.id;
  } catch (error) {
    console.error('Error adding file:', error);
    throw error;
  }
}

/**
 * Get total count of documents in "files" collection
 * @returns Total number of files
 */
export async function getTotalFilesCount(): Promise<number> {
  try {
    const querySnapshot = await getDocs(collection(db, 'files'));
    const count = querySnapshot.size;

    console.log(`Total files in collection: ${count}`);
    return count;
  } catch (error) {
    console.error('Error getting files count:', error);
    throw error;
  }
}

/**
 * Fetch all files from "files" collection
 * @returns Array of all files
 */
export async function getAllFiles(): Promise<FileDocument[]> {
  try {
    const querySnapshot = await getDocs(collection(db, 'files'));
    const files = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as FileDocument[];

    console.log(`Fetched ${files.length} files`);
    return files;
  } catch (error) {
    console.error('Error fetching files:', error);
    throw error;
  }
}

/**
 * Get files by user ID
 * @param userId - User ID to filter by
 * @returns Array of user's files
 */
export async function getFilesByUserId(userId: string): Promise<FileDocument[]> {
  try {
    const q = query(collection(db, 'files'), where('userId', '==', userId));
    const querySnapshot = await getDocs(q);
    const files = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as FileDocument[];

    console.log(`Found ${files.length} files for user ${userId}`);
    return files;
  } catch (error) {
    console.error('Error fetching user files:', error);
    throw error;
  }
}

/**
 * Search files by filename
 * @param searchTerm - Filename to search for
 * @returns Array of matching files
 */
export async function searchFilesByName(searchTerm: string) {
  try {
    const allFiles = await getAllFiles();
    const results = allFiles.filter((file) =>
      file.filename.toLowerCase().includes(searchTerm.toLowerCase())
    );

    console.log(`Found ${results.length} files matching "${searchTerm}"`);
    return results;
  } catch (error) {
    console.error('Error searching files:', error);
    throw error;
  }
}

/**
 * Delete a file document
 * @param fileId - Document ID to delete
 */
export async function deleteFile(fileId: string) {
  try {
    const fileRef = doc(db, 'files', fileId);
    await deleteDoc(fileRef);

    console.log(`File ${fileId} deleted`);
  } catch (error) {
    console.error('Error deleting file:', error);
    throw error;
  }
}

/**
 * Update file metadata
 * @param fileId - Document ID to update
 * @param updates - Partial data to update
 */
export async function updateFile(
  fileId: string,
  updates: Record<string, unknown>
) {
  try {
    const fileRef = doc(db, 'files', fileId);
    await updateDoc(fileRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });

    console.log(`File ${fileId} updated`);
  } catch (error) {
    console.error('Error updating file:', error);
    throw error;
  }
}

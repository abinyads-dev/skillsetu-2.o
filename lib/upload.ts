import { storage } from './firebase';
import { addFileToFirestore } from './files';
import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';

/**
 * Upload file to Firebase Storage and save metadata to Firestore
 * @param file - File object
 * @param userId - User ID
 * @param customPath - Optional custom storage path
 * @returns Object with file ID, URL, and metadata
 */
export async function uploadFile(
  file: File,
  userId: string,
  customPath?: string
) {
  try {
    const timestamp = Date.now();
    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const storagePath = customPath
      ? `${customPath}/${timestamp}-${safeName}`
      : `uploads/${userId}/${timestamp}-${safeName}`;

    // Upload to Firebase Storage
    const fileRef = ref(storage, storagePath);
    const snapshot = await uploadBytes(fileRef, file);

    // Get download URL
    const downloadURL = await getDownloadURL(snapshot.ref);

    // Save metadata to Firestore
    const fileId = await addFileToFirestore(
      file.name,
      file.size,
      file.type,
      userId,
      storagePath,
      downloadURL
    );

    console.log('File uploaded successfully:', {
      fileId,
      downloadURL,
      storagePath,
    });

    return {
      fileId,
      downloadURL,
      storagePath,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
    };
  } catch (error) {
    console.error('Error uploading file:', error);
    throw error;
  }
}

/**
 * Upload multiple files
 * @param files - Array of files
 * @param userId - User ID
 * @returns Array of upload results
 */
export async function uploadMultipleFiles(files: File[], userId: string) {
  try {
    const uploadPromises = files.map((file) =>
      uploadFile(file, userId)
    );

    const results = await Promise.all(uploadPromises);
    console.log(`Successfully uploaded ${results.length} files`);

    return results;
  } catch (error) {
    console.error('Error uploading multiple files:', error);
    throw error;
  }
}

/**
 * Delete file from Firebase Storage
 * @param storagePath - Path to file in storage
 */
export async function deleteFileFromStorage(storagePath: string) {
  try {
    const fileRef = ref(storage, storagePath);
    await deleteObject(fileRef);

    console.log(`File deleted from storage: ${storagePath}`);
  } catch (error) {
    console.error('Error deleting file from storage:', error);
    throw error;
  }
}

/**
 * Get file download URL from storage path
 * @param storagePath - Path to file in storage
 * @returns Download URL
 */
export async function getFileUrl(storagePath: string): Promise<string> {
  try {
    const fileRef = ref(storage, storagePath);
    const downloadURL = await getDownloadURL(fileRef);

    return downloadURL;
  } catch (error) {
    console.error('Error getting file URL:', error);
    throw error;
  }
}

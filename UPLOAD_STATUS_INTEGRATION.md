/**
 * INTEGRATION GUIDE: Dynamic Upload Status in app/upload/page.tsx
 *
 * This file shows how to integrate the UploadStatus component with the existing upload flow.
 *
 * STEP 1: Import the new components at the top of app/upload/page.tsx
 * =====================================================================
 * import { UploadStatus } from '../../components/UploadStatus';
 * import { uploadStateReducer, INITIAL_UPLOAD_STATE, UploadAction } from '../../lib/uploadState';
 *
 *
 * STEP 2: Replace useState calls with useReducer in the component
 * ================================================================
 * OLD CODE (around line 104):
 *   const [docStatus, setDocStatus] = useState('Ready to upload a document.');
 *   const [docProgress, setDocProgress] = useState(0);
 *   const [docProgressStage, setDocProgressStage] = useState('');
 *   const [docError, setDocError] = useState(false);
 *
 * NEW CODE (replace with):
 *   const [uploadStatus, dispatchUploadStatus] = useReducer(
 *     uploadStateReducer,
 *     INITIAL_UPLOAD_STATE,
 *   );
 *
 *
 * STEP 3: Update the processDocument function
 * =============================================
 * At the beginning of processDocument (around line 256):
 *   dispatchUploadStatus({ type: 'START_UPLOAD', payload: { fileName: docFile.name } });
 *
 * In the onUploadProgress callback:
 *   dispatchUploadStatus({
 *     type: 'UPDATE_PROGRESS',
 *     payload: { progress: percent, stage: `Uploading file: ${percent}%` },
 *   });
 *
 * When upload succeeds (after response):
 *   dispatchUploadStatus({
 *     type: 'UPLOAD_SUCCESS',
 *     payload: {
 *       language: document.language || 'Unknown',
 *       source: response.data.extractionSource || 'unknown',
 *     },
 *   });
 *   dispatchUploadStatus({ type: 'PROCESSING_COMPLETE', payload: { hasTranslation: !!response.data.translatedText } });
 *   dispatchUploadStatus({ type: 'READY' });
 *
 * In the error handler:
 *   dispatchUploadStatus({
 *     type: 'UPLOAD_ERROR',
 *     payload: { error: errorMessage },
 *   });
 *
 *
 * STEP 4: Replace the old status display
 * ======================================
 * OLD CODE (around line 564):
 *   <div className="rounded-[1.8rem] border border-white/10 bg-slate-900/70 p-4 text-sm text-slate-300">
 *     <p className="font-semibold text-white">Status</p>
 *     <p className="mt-2">{docStatus}</p>
 *     ...
 *   </div>
 *
 * NEW CODE (replace with):
 *   <UploadStatus
 *     state={uploadStatus.state}
 *     message={uploadStatus.message}
 *     progress={uploadStatus.progress}
 *     progressStage={uploadStatus.progressStage}
 *     detectedLanguage={uploadStatus.detectedLanguage}
 *     extractionSource={uploadStatus.extractionSource}
 *     hasExtractedText={uploadStatus.hasExtractedText}
 *     hasTranslation={uploadStatus.hasTranslation}
 *     error={uploadStatus.error}
 *   />
 *
 *
 * STEP 5: Update button disabled states
 * =====================================
 * Instead of checking `!docFile || docLoading`:
 *   OLD: disabled={!docFile || docLoading}
 *
 * NEW: Check the upload state:
 *   disabled={!docFile || uploadStatus.state === 'uploading' || uploadStatus.state === 'processing'}
 *
 * For translation/quiz buttons, check if text is ready:
 *   <button
 *     disabled={uploadStatus.state !== 'ready' && uploadStatus.state !== 'uploaded'}
 *     ...
 *   >
 *     Check Accuracy
 *   </button>
 *
 *
 * STEP 6: Update resetDocumentState
 * ==================================
 * OLD CODE:
 *   const resetDocumentState = () => {
 *     setDocStatus('Ready to upload a document.');
 *     setDocTranscript('');
 *     ...
 *   };
 *
 * NEW CODE:
 *   const resetDocumentState = () => {
 *     dispatchUploadStatus({ type: 'RESET' });
 *     setDocTranscript('');
 *     ...
 *   };
 *
 *
 * BENEFITS
 * ========
 * - Single source of truth for upload state
 * - Prevents state inconsistencies
 * - Cleaner transitions between states
 * - Easier to debug state changes
 * - Scalable (add more states easily)
 * - Better UX with clear status messages
 *
 *
 * STATE FLOW
 * ==========
 * idle -> uploading -> uploaded -> processing -> ready
 *       ↓                      ↓
 *     error (can retry)    error (can retry)
 *
 * Each state shows appropriate UI and enables/disables buttons automatically.
 */

export const INTEGRATION_GUIDE = 'See comments above for setup instructions.';

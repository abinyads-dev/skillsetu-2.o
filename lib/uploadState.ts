export type UploadState = 'idle' | 'uploading' | 'uploaded' | 'processing' | 'ready' | 'error';

export interface DocumentUploadState {
  state: UploadState;
  message: string;
  progress: number;
  progressStage: string;
  error: string;
  detectedLanguage: string;
  extractionSource: string;
  hasExtractedText: boolean;
  hasTranslation: boolean;
}

export const INITIAL_UPLOAD_STATE: DocumentUploadState = {
  state: 'idle',
  message: 'Please upload a document',
  progress: 0,
  progressStage: '',
  error: '',
  detectedLanguage: '',
  extractionSource: '',
  hasExtractedText: false,
  hasTranslation: false,
};

export type UploadAction =
  | { type: 'START_UPLOAD'; payload?: { fileName?: string } }
  | { type: 'UPDATE_PROGRESS'; payload: { progress: number; stage: string } }
  | { type: 'UPLOAD_SUCCESS'; payload: { language: string; source: string } }
  | { type: 'START_PROCESSING' }
  | { type: 'PROCESSING_COMPLETE'; payload: { hasTranslation: boolean } }
  | { type: 'UPLOAD_ERROR'; payload: { error: string } }
  | { type: 'READY' }
  | { type: 'RESET' };

export function uploadStateReducer(
  state: DocumentUploadState,
  action: UploadAction,
): DocumentUploadState {
  switch (action.type) {
    case 'START_UPLOAD':
      return {
        ...state,
        state: 'uploading',
        message: 'Uploading document...',
        progress: 0,
        error: '',
        hasExtractedText: false,
        hasTranslation: false,
      };

    case 'UPDATE_PROGRESS':
      return {
        ...state,
        progress: action.payload.progress,
        progressStage: action.payload.stage,
      };

    case 'UPLOAD_SUCCESS':
      return {
        ...state,
        state: 'uploaded',
        message: '✓ Document uploaded successfully',
        progress: 100,
        progressStage: 'Upload complete',
        detectedLanguage: action.payload.language,
        extractionSource: action.payload.source,
        hasExtractedText: true,
        error: '',
      };

    case 'START_PROCESSING':
      return {
        ...state,
        state: 'processing',
        message: 'Processing document...',
        progress: 0,
        progressStage: 'Processing',
      };

    case 'PROCESSING_COMPLETE':
      return {
        ...state,
        state: 'ready',
        message: '✓ Ready for translation and quiz generation',
        progress: 100,
        progressStage: 'Complete',
        hasTranslation: action.payload.hasTranslation,
      };

    case 'UPLOAD_ERROR':
      return {
        ...state,
        state: 'error',
        message: '✗ Upload failed',
        error: action.payload.error,
        progress: 0,
        progressStage: '',
      };

    case 'READY':
      return {
        ...state,
        state: 'ready',
        message: '✓ Ready for translation and quiz generation',
      };

    case 'RESET':
      return INITIAL_UPLOAD_STATE;

    default:
      return state;
  }
}

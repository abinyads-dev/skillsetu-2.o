'use client';

import { CheckCircle2, AlertCircle, Loader, FileText, Globe } from 'lucide-react';

export type UploadState = 'idle' | 'uploading' | 'uploaded' | 'processing' | 'completed' | 'ready' | 'error';

export interface UploadStatusProps {
  state: UploadState;
  message: string;
  progress?: number;
  progressStage?: string;
  detectedLanguage?: string;
  extractionSource?: string;
  hasExtractedText?: boolean;
  hasTranslation?: boolean;
  error?: string;
}

export function UploadStatus({
  state,
  message,
  progress = 0,
  progressStage = '',
  detectedLanguage = '',
  extractionSource = '',
  hasExtractedText = false,
  hasTranslation = false,
  error = '',
}: UploadStatusProps) {
  const getStatusIcon = () => {
    switch (state) {
      case 'uploading':
      case 'processing':
        return <Loader className="h-5 w-5 animate-spin text-cyan-400" />;
      case 'uploaded':
      case 'ready':
      case 'completed':
        return <CheckCircle2 className="h-5 w-5 text-emerald-400" />;
      case 'error':
        return <AlertCircle className="h-5 w-5 text-rose-400" />;
      default:
        return <FileText className="h-5 w-5 text-slate-400" />;
    }
  };

  const getStatusColor = () => {
    switch (state) {
      case 'uploading':
      case 'processing':
        return 'border-cyan-400/30 bg-cyan-950/20';
      case 'uploaded':
      case 'ready':
      case 'completed':
        return 'border-emerald-400/30 bg-emerald-950/20';
      case 'error':
        return 'border-rose-400/30 bg-rose-950/20';
      default:
        return 'border-white/10 bg-slate-900/70';
    }
  };

  const getStatusTextColor = () => {
    switch (state) {
      case 'uploading':
      case 'processing':
        return 'text-cyan-200';
      case 'uploaded':
      case 'ready':
      case 'completed':
        return 'text-emerald-200';
      case 'error':
        return 'text-rose-200';
      default:
        return 'text-slate-300';
    }
  };

  return (
    <div className={`rounded-[1.8rem] border ${getStatusColor()} p-4 text-sm`}>
      <div className="flex items-start gap-3">
        <div className="pt-0.5 flex-shrink-0">{getStatusIcon()}</div>
        <div className="flex-1">
          <div className={`font-semibold text-white flex items-center gap-2`}>
            <span>{message}</span>
          </div>

          {/* Progress bar for uploading/processing */}
          {(state === 'uploading' || state === 'processing') && progress > 0 && (
            <div className="mt-3 space-y-1">
              <div className="flex justify-between text-xs text-slate-400">
                <span>{progressStage || 'Processing...'}</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-cyan-500 to-cyan-400 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Extracted info for uploaded state */}
          {(state === 'uploaded' || state === 'ready' || state === 'completed') && (
            <div className="mt-3 space-y-2">
              {extractionSource && (
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <FileText className="h-3 w-3" />
                  <span>Source: {extractionSource === 'ocr' ? 'OCR' : extractionSource === 'pdf-parse' ? 'PDF text' : 'Raw text'}</span>
                </div>
              )}
              {detectedLanguage && (
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Globe className="h-3 w-3" />
                  <span>Detected language: {detectedLanguage}</span>
                </div>
              )}
              {hasExtractedText && (
                <div className="text-xs text-emerald-300">
                  ✓ Text extracted and ready for translation
                </div>
              )}
              {hasTranslation && (
                <div className="text-xs text-emerald-300">
                  ✓ Translation completed
                </div>
              )}
            </div>
          )}

          {/* Error message */}
          {state === 'error' && error && (
            <div className={`mt-2 text-xs ${getStatusTextColor()}`}>
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

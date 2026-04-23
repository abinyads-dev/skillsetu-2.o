'use client';

import axios from 'axios';
import { useEffect, useState, useRef, type ChangeEvent } from 'react';
import { CloudUpload, Play, FileText, Music, Film, Loader, Download, CheckCircle2, Languages } from 'lucide-react';
import { PageShell } from '../../components/PageShell';
import { Document, Packer, Paragraph } from 'docx';
import { QuizGeneratorDisplay } from '../../components/QuizGeneratorDisplay';
import { UploadStatus, type UploadState } from '../../components/UploadStatus';
import { getAvailableDomains } from '../../lib/vocabulary';
import { INDIAN_LANGUAGES, getGroupedLanguages } from '../../lib/languages';

type FileMode = 'pdf' | 'docx' | 'txt' | 'image';
type PanelKey = 'document' | 'audio' | 'video';

const MAX_SIZE_BYTES = 500 * 1024 * 1024;
const targetLanguages = INDIAN_LANGUAGES.map((lang) => lang.name);
const translationDomains = getAvailableDomains();
const documentModes = [
  { id: 'pdf' as FileMode, label: 'PDF' },
  { id: 'docx' as FileMode, label: 'DOCX' },
  { id: 'txt' as FileMode, label: 'TXT' },
];
const supportedAudio = ['mp3', 'wav', 'm4a', 'flac', 'aac', 'ogg'];
const supportedVideo = ['mp4', 'avi', 'mov', 'webm'];

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

const formatTime = (seconds: number) => {
  if (!seconds || Number.isNaN(seconds)) return '00:00';
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const createPdfBlob = (text: string) => {
  const lines = text.split('\n').slice(0, 80).map((line) =>
    line.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
  );
  const contentLines = ['BT', '/F1 12 Tf', '50 770 Td'];
  lines.forEach((line, index) => {
    if (index > 0) contentLines.push('0 -16 Td');
    contentLines.push(`(${line}) Tj`);
  });
  contentLines.push('ET');
  const contentStream = contentLines.join('\n');
  const streamObject = `4 0 obj\n<< /Length ${new TextEncoder().encode(contentStream).length} >>\nstream\n${contentStream}\nendstream\nendobj`;
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj',
    streamObject,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj',
  ];
  let body = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((object) => {
    offsets.push(new TextEncoder().encode(body).length);
    body += object + '\n';
  });
  let xref = 'xref\n0 6\n0000000000 65535 f\n';
  offsets.forEach((offset) => {
    xref += `${String(offset).padStart(10, '0')} 00000 n\n`;
  });
  const startXref = new TextEncoder().encode(body).length;
  body += `${xref}trailer << /Size 6 /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF`;
  return new Blob([body], { type: 'application/pdf' });
};

const createDocxBlob = async (text: string) => {
  const lines = text.split('\n').map((line) => new Paragraph(line || ''));
  const doc = new Document({ sections: [{ children: lines }] });
  return Packer.toBlob(doc);
};

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};

export default function UploadPage() {
  const [activePanel, setActivePanel] = useState<PanelKey>('document');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docMode, setDocMode] = useState<FileMode>('pdf');
  const [docLanguage, setDocLanguage] = useState('Tamil');
  const [docDomain, setDocDomain] = useState('General'); // Domain-specific translation
  const [status, setStatus] = useState<UploadState>('idle');
  const [docStatus, setDocStatus] = useState('');
  const [docTranscript, setDocTranscript] = useState('');
  const [docTranslation, setDocTranslation] = useState('');
  const [docLoading, setDocLoading] = useState(false);
  const [docAbortController, setDocAbortController] = useState<AbortController | null>(null);
  const [docExtractionSource, setDocExtractionSource] = useState('');
  const [docExtractionType, setDocExtractionType] = useState<'native' | 'ocr' | ''>('');
  const [docOcrUsed, setDocOcrUsed] = useState(false);
  const [docDetectedLanguage, setDocDetectedLanguage] = useState('');
  const [docDocumentId, setDocDocumentId] = useState('');
  const [showQuizGenerator, setShowQuizGenerator] = useState(false);
  const [docProgress, setDocProgress] = useState(0);
  const [docProgressStage, setDocProgressStage] = useState('');
  const [docOcrTimeMs, setDocOcrTimeMs] = useState<number | null>(null);
  const [docOcrEvaluation, setDocOcrEvaluation] = useState<{
    score: number;
    label: string;
    message: string;
  } | null>(null);
  const [docTranslationEvaluation, setDocTranslationEvaluation] = useState<{
    accuracy: number;
    similarityScore: number;
    message: string;
    level: string;
    details?: string;
  } | null>(null);
  const [docError, setDocError] = useState(false);
  const [audioFile, setAudioFile] = useState<File | null>(null);

  useEffect(() => {
    console.log('STATUS:', status);
  }, [status]);

  const statusMessage = (() => {
    switch (status) {
      case 'idle':
        return 'Please upload a document';
      case 'uploading':
        return 'Uploading...';
      case 'uploaded':
        return 'Document uploaded';
      case 'processing':
        return 'Processing...';
      case 'completed':
        return 'Translation ready';
      case 'error':
        return 'Something went wrong';
      default:
        return 'Please upload a document';
    }
  })();

  const isBusy = status === 'uploading' || status === 'processing';
  const [audioDuration, setAudioDuration] = useState('');
  const [audioLanguage, setAudioLanguage] = useState('Tamil');
  const [audioDomain, setAudioDomain] = useState('General'); // Domain-specific translation
  const [audioStatus, setAudioStatus] = useState('Upload audio to begin.');
  const [audioTranscript, setAudioTranscript] = useState('');
  const [audioTranslation, setAudioTranslation] = useState('');
  const [audioProcessing, setAudioProcessing] = useState(false);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState('');
  const [videoDuration, setVideoDuration] = useState('');
  const [videoLanguage, setVideoLanguage] = useState('Tamil');
  const [videoDomain, setVideoDomain] = useState('General'); // Domain-specific translation
  const [videoStatus, setVideoStatus] = useState('Upload video to begin.');
  const [videoTranscript, setVideoTranscript] = useState('');
  const [videoTranslation, setVideoTranslation] = useState('');
  const [videoProcessing, setVideoProcessing] = useState(false);
  const [videoOutputUrl, setVideoOutputUrl] = useState('');
  const [videoSubtitleUrl, setVideoSubtitleUrl] = useState('');
  const [videoDetectedLanguage, setVideoDetectedLanguage] = useState('');
  const [videoConfidence, setVideoConfidence] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (videoPreview) URL.revokeObjectURL(videoPreview);
    };
  }, [videoPreview]);

  const resetDocumentState = () => {
    setStatus('idle');
    setDocStatus('');
    setDocTranscript('');
    setDocTranslation('');
    setDocFile(null);
    setDocExtractionSource('');
    setDocDetectedLanguage('');
    setDocDocumentId('');
    setDocExtractionType('');
    setDocOcrUsed(false);
    setShowQuizGenerator(false);
    setDocProgress(0);
    setDocProgressStage('');
    setDocOcrTimeMs(null);
    setDocOcrEvaluation(null);
    setDocTranslationEvaluation(null);
    setDocError(false);
    setDocLoading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    console.log('🔄 Document state reset - ready for new upload');
  };

  const onDocumentFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;

    console.log('📁 File selected:', { name: file.name, size: (file.size / 1024 / 1024).toFixed(2) + 'MB' });
    const ext = file.name.split('.').pop()?.toLowerCase();
    const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

    // Reset state on new selection
    setStatus('idle');
    setDocStatus('');

    // File size validation
    if (file.size > MAX_FILE_SIZE) {
      setStatus('error');
      setDocError(true);
      setDocStatus(`File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Maximum size is ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB. Please choose a smaller file.`);
      setDocFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    // File type validation
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ];

    if (!allowedTypes.includes(file.type)) {
      setStatus('error');
      setDocError(true);
      setDocStatus('Only PDF, DOC, DOCX, and TXT files are allowed.');
      setDocFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    if (ext && ['pdf', 'docx', 'txt'].includes(ext)) {
      setDocMode(ext as FileMode);
      setStatus('idle');
      setDocError(false);
      setDocStatus(`${ext.toUpperCase()} file selected. Ready for processing.`);
    } else {
      setStatus('error');
      setDocError(true);
      setDocStatus('Unsupported file type. Please upload PDF, DOCX, or TXT files.');
      setDocFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    resetDocumentState();
    setDocFile(file);
    setStatus('idle');
    setDocError(false);
  };

  const onAudioFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!supportedAudio.includes(ext)) {
      setAudioStatus('Unsupported audio format.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setAudioStatus('Audio exceeds 500MB limit.');
      return;
    }
    const url = URL.createObjectURL(file);
    setAudioFile(file);
    setAudioStatus('Ready for processing.');
    setAudioTranscript('');
    setAudioTranslation('');
    const audioEl = new Audio(url);
    audioEl.onloadedmetadata = () => {
      setAudioDuration(formatTime(audioEl.duration));
      URL.revokeObjectURL(url);
    };
  };

  const onVideoFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!supportedVideo.includes(ext)) {
      setVideoStatus('Unsupported video format.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setVideoStatus('Video exceeds 500MB limit.');
      return;
    }
    const url = URL.createObjectURL(file);
    setVideoFile(file);
    setVideoPreview(url);
    setVideoStatus('Ready to localize video.');
    setVideoTranscript('');
    setVideoTranslation('');
    const videoEl = document.createElement('video');
    videoEl.src = url;
    videoEl.onloadedmetadata = () => setVideoDuration(formatTime(videoEl.duration));
  };

  const processDocument = async () => {
    console.log('🚀 processDocument started', { docFile: !!docFile, docTranscript: !!docTranscript, status });

    if (!docFile) {
      setStatus('error');
      setDocError(true);
      setDocStatus('Please select a document file first.');
      return;
    }

    const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
    if (docFile.size > MAX_FILE_SIZE) {
      setStatus('error');
      setDocError(true);
      setDocStatus(`File too large. Maximum size is ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB. Please choose a smaller file.`);
      return;
    }

    const ext = docFile.name.split('.').pop()?.toLowerCase();
    if (!ext || (docMode === 'pdf' && ext !== 'pdf') || (docMode === 'docx' && ext !== 'docx') || (docMode === 'txt' && ext !== 'txt')) {
      setStatus('error');
      setDocError(true);
      setDocStatus(`Please upload a valid ${docMode.toUpperCase()} file for processing.`);
      return;
    }

    setStatus('uploading');
    setDocLoading(true);
    setDocError(false);
    setDocStatus('');
    setDocProgress(0);
    setDocProgressStage('Uploading...');

    const abortController = new AbortController();
    setDocAbortController(abortController);

    try {
      const formData = new FormData();
      formData.append('file', docFile);
      formData.append('language', docLanguage);
      formData.append('mode', docMode);
      formData.append('domain', docDomain);

      console.log('🚀 Starting upload process at', new Date().toISOString());
      const response = await axios.post('/api/upload', formData, {
        signal: abortController.signal,
        timeout: 300000, // Increased back to 5 minutes for large files
        timeoutErrorMessage: 'Upload timed out after 5 minutes. Please try a smaller or clearer file.',
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setDocProgress(percent);
            setDocProgressStage(`Uploading file: ${percent}%`);
            console.log(`📤 Upload progress: ${percent}%`);
          }
        }
      });

      console.log('✅ Upload request completed at', new Date().toISOString());
      console.log('UPLOAD RESPONSE:', response);

      if (response.status !== 200 || response.data?.success === false) {
        throw new Error(response.data?.error || 'Upload failed without a valid server response.');
      }

      setDocExtractionSource(response.data.extractionSource || 'unknown');
      setDocExtractionType(response.data.extractionType || (response.data.extractionSource === 'ocr' ? 'ocr' : 'native'));
      setDocOcrUsed(Boolean(response.data.ocrUsed));
      setDocDetectedLanguage(response.data.detectedLanguage || '');
      setDocTranscript(response.data.extractedText || '');
      setDocDocumentId(response.data.documentId || '');
      setDocOcrTimeMs(typeof response.data.ocrTimeMs === 'number' ? response.data.ocrTimeMs : null);
      setDocOcrEvaluation(response.data.ocrEvaluation || null);
      setDocError(false);

      setStatus('uploaded');
      setDocProgress(100);
      setDocProgressStage('Upload complete');
      setDocStatus('Document uploaded successfully.');
      console.log('✅ Upload complete - status set to uploaded');

      const extractedText = response.data.extractedText || '';
      if (!extractedText.trim()) {
        throw new Error('Upload returned no extracted text for translation.');
      }

      setStatus('processing');
      setDocStatus('Translating the uploaded document...');
      setDocProgressStage('Translating...');
      setDocProgress(50); // Show immediate progress

      const translationResponse = await axios.post('/api/translate-document', {
        documentId: response.data.documentId,
        text: extractedText,
        language: docLanguage,
        domain: docDomain,
        fileName: response.data.fileName || docFile.name,
      });

      setDocProgress(90); // Show near completion

      console.log('TRANSLATION RESPONSE:', translationResponse);

      if (translationResponse.status !== 200 || translationResponse.data?.success === false) {
        throw new Error(translationResponse.data?.error || 'Translation failed without a valid server response.');
      }

      setDocTranslation(translationResponse.data.translatedText || '');
      setDocTranslationEvaluation(translationResponse.data.translationEvaluation || null);
      setDocStatus('Translation completed successfully.');
      setStatus('completed');
      setDocProgressStage('Completed');
      setDocError(false);

      console.log('✅ Document translation completed', {
        transcript: !!extractedText,
        translation: !!translationResponse.data.translatedText,
        language: translationResponse.data.language || docLanguage,
        documentId: response.data.documentId
      });
    } catch (error: any) {
      if (error.name === 'AbortError') {
        setStatus('error');
        setDocStatus('Document processing cancelled.');
        setDocProgress(0);
        setDocProgressStage('Cancelled');
        setDocError(true);
        console.warn('⚠️ Upload cancelled by user');
      } else {
        setStatus('error');
        console.error('❌ Document processing error:', error);
        console.error('Error response:', error.response);
        console.error('Error status:', error.response?.status);
        console.error('Error data:', error.response?.data);

        const errorData = error.response?.data;
        const statusCode = error.response?.status;

        if (errorData?.progress !== undefined) {
          setDocProgress(errorData.progress);
          setDocProgressStage(errorData.stage || 'Failed');
        }

        let errorMessage = '❌ Document processing failed. Please try again.';

        if (error.code === 'ECONNABORTED' || error.message?.toLowerCase().includes('timeout')) {
          errorMessage = '⏱️ Upload timed out after 300 seconds. Please try a smaller or clearer file.';
          setDocProgressStage('⏱️ Upload timed out');
        }

        if (statusCode === 408) {
          errorMessage = '⏱️ Server processing timed out. The image may be too complex or large. Please try a smaller, clearer file or retry again.';
          setDocProgressStage('⏱️ Server timed out');
        } else if (statusCode === 400) {
          errorMessage = `❌ ${errorData?.error || 'Invalid file. Please check the file format and size.'}`;
          setDocProgressStage('❌ Validation failed');
        } else if (statusCode === 413) {
          errorMessage = '📁 File too large. Please upload a smaller file (maximum 50MB).';
          setDocProgressStage('📁 File too large');
        } else if (statusCode === 422) {
          errorMessage = '📝 No text could be extracted from the file. Please ensure it contains readable text.';
          setDocProgressStage('📝 No text found');
        } else if (statusCode === 500) {
          errorMessage = '🔧 Server error occurred. Please try again later.';
          setDocProgressStage('🔧 Server error');
        } else if (errorData?.error) {
          if (errorData.error.includes('too large') || errorData.error.includes('Maximum size')) {
            errorMessage = `📁 ${errorData.error}`;
            setDocProgressStage('📁 File too large');
          } else if (errorData.error.includes('Timeout') || errorData.error.includes('timeout')) {
            errorMessage = 'OCR is taking too long. Try a smaller or clearer image.';
            setDocProgressStage('⏱️ OCR timed out');
          } else if (errorData.error.includes('OCR failed') || errorData.error.includes('extraction failed')) {
            errorMessage = '🔍 Text extraction failed. Please ensure the image contains clear, readable text and try again.';
            setDocProgressStage('🔍 OCR failed');
          } else if (errorData.error.includes('No text') || errorData.error.includes('meaningful text')) {
            errorMessage = '📝 No readable text found in the image. Please try a clearer image with visible text.';
            setDocProgressStage('📝 No text extracted');
          } else {
            errorMessage = `❌ ${errorData.error}`;
            setDocProgressStage('❌ Processing failed');
          }
        } else if (error.request && !error.response) {
          errorMessage = error.message || '🌐 Network error. Please check your connection and try again.';
          setDocProgressStage('🌐 Network error');
        } else {
          errorMessage = error.message || '❌ Document processing failed. Please try again.';
          setDocProgressStage('❌ Processing failed');
        }

        setDocStatus(errorMessage);
        setDocError(true);
      }
    } finally {
      setDocLoading(false);
      setDocAbortController(null);
      console.log('📝 Upload handler completed - docLoading set to false');
    }
  };

  const retryDocumentProcessing = () => {
    if (docFile) {
      setDocError(false);
      processDocument();
    }
  };

  const cancelDocumentProcessing = () => {
    if (docAbortController) {
      docAbortController.abort();
      setDocAbortController(null);
      setDocLoading(false);
      setDocError(true);
      setDocStatus('Document processing cancelled.');
      setDocProgress(0);
      setDocProgressStage('Cancelled');
      console.warn('❌ User cancelled upload');
    }
  };

  const processAudio = async () => {
    if (!audioFile) {
      setAudioStatus('Please select an audio file first.');
      return;
    }
    setAudioProcessing(true);
    setAudioStatus('Transcribing audio...');
    try {
      const formData = new FormData();
      formData.append('file', audioFile);
      formData.append('language', audioLanguage);
      formData.append('domain', audioDomain);
      const response = await axios.post('/api/audio/transcribe', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setAudioTranscript(response.data.transcript || '');
      setAudioTranslation(response.data.translation || '');
      setAudioStatus('Audio localization completed.');
    } catch (error) {
      console.error(error);
      setAudioStatus('Audio localization failed.');
    } finally {
      setAudioProcessing(false);
    }
  };

  const processVideo = async () => {
    if (!videoFile) {
      setVideoStatus('Please select a video file first.');
      return;
    }
    setVideoProcessing(true);
    setVideoStatus('Generating subtitles...');
    try {
      const formData = new FormData();
      formData.append('file', videoFile);
      formData.append('language', videoLanguage);
      formData.append('domain', videoDomain);
      const response = await axios.post('/api/video/subtitles', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setVideoTranscript(response.data.transcript || '');
      setVideoTranslation(response.data.translation || '');
      setVideoSubtitleUrl(response.data.subtitleUrl || '');
      setVideoOutputUrl(response.data.videoUrl || '');
      setVideoDetectedLanguage(response.data.detectedLanguage || 'Unknown');
      setVideoConfidence(typeof response.data.confidence === 'number' ? response.data.confidence : null);
      setVideoStatus('Video localization complete.');
    } catch (error) {
      console.error(error);
      setVideoStatus('Video localization failed.');
    } finally {
      setVideoProcessing(false);
    }
  };

  const downloadText = (text: string, filename: string) => {
    downloadBlob(new Blob([text], { type: 'text/plain' }), filename);
  };

  const documentPanel = () => (
    <div className="space-y-8">
      <div className="rounded-[2rem] border border-white/10 bg-slate-950/80 p-6 shadow-soft">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Document Translation</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">Translate course materials</h2>
            <p className="mt-3 text-slate-400">Upload a document and localize it for regional learners with AI-powered translation.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {documentModes.map((modeOption) => (
              <button
                key={modeOption.id}
                type="button"
                onClick={() => setDocMode(modeOption.id)}
                className={`rounded-full border px-4 py-3 text-sm transition ${docMode === modeOption.id ? 'border-cyan-300 bg-cyan-400/10 text-white' : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-cyan-300'}`}
              >
                {modeOption.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 rounded-[2rem] border border-dashed border-white/20 bg-slate-950/70 p-10 text-center text-slate-400">
          <CloudUpload className="mx-auto h-14 w-14 text-cyan-300" />
          <p className="mt-5 text-xl font-semibold text-white">Drag & drop your document</p>
          <p className="mt-3 text-sm leading-6">Supports PDF, DOCX, and TXT uploads up to 50MB.
          Scanned pages will automatically use OCR when needed.</p>
          <label className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/5 px-5 py-3 text-sm text-white transition hover:bg-white/10">
            Choose file
            <input type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={onDocumentFileChange} />
          </label>
        </div>

        <div className="mt-8">
          <p className="text-sm font-semibold text-slate-300 mb-4">🇮🇳 Select Language</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {targetLanguages.map((lang) => {
              const langObj = INDIAN_LANGUAGES.find((l) => l.name === lang);
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setDocLanguage(lang)}
                  className={`rounded-lg border px-3 py-2.5 text-sm transition ${
                    docLanguage === lang
                      ? 'border-cyan-300 bg-cyan-400/15 text-white shadow-lg shadow-cyan-500/10'
                      : 'border-white/10 bg-slate-800/50 text-slate-300 hover:border-cyan-300/50 hover:bg-slate-800'
                  }`}
                >
                  <p className="font-medium">{lang}</p>
                  {langObj && <p className="text-xs text-slate-400">{langObj.nativeName}</p>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Domain-Specific Vocabulary Selection */}
        <div className="mt-6">
          <p className="text-sm uppercase tracking-[0.24em] text-slate-400 mb-3">Translation Domain</p>
          <div className="grid gap-3 sm:grid-cols-4">
            {translationDomains.map((domain) => (
              <button
                key={domain}
                type="button"
                onClick={() => setDocDomain(domain)}
                className={`rounded-full border px-4 py-3 text-xs transition ${docDomain === domain ? 'border-emerald-300 bg-emerald-400/10 text-white' : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-emerald-300'}`}
              >
                {domain}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-2">Enhanced Translation using Domain Knowledge</p>
        </div>

        <div className="mt-8 space-y-4">
          {/* Status Display - First Priority */}
          <UploadStatus
            state={status}
            message={statusMessage}
            progress={docProgress}
            progressStage={docProgressStage}
            detectedLanguage={docDetectedLanguage}
            extractionSource={docExtractionSource}
            hasExtractedText={!!docTranscript}
            hasTranslation={!!docTranslation}
            error={status === 'error' ? docStatus : undefined}
          />

          {/* Action Buttons Grid */}
          <div className="grid gap-4 sm:grid-cols-2">
            <button 
              type="button" 
              onClick={processDocument} 
              disabled={(!docFile && !docTranscript) || isBusy}
              className="inline-flex items-center justify-center gap-3 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-6 py-4 text-base font-semibold text-white shadow-glow transition hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isBusy ? <Loader className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}
              {isBusy ? 'Processing…' : status === 'completed' ? 'Translate Again' : docTranscript ? 'Translate to ' + docLanguage : 'Translate Document'}
            </button>
            {isBusy && docAbortController ? (
              <button type="button" onClick={cancelDocumentProcessing} className="inline-flex items-center justify-center gap-3 rounded-full border border-red-500/50 bg-red-500/10 px-6 py-4 text-base font-semibold text-red-300 transition hover:bg-red-500/20">
                ❌ Cancel Processing
              </button>
            ) : status === 'error' && (docFile || docTranscript) ? (
              <button type="button" onClick={retryDocumentProcessing} className="inline-flex items-center justify-center gap-3 rounded-full border border-orange-500/50 bg-orange-500/10 px-6 py-4 text-base font-semibold text-orange-300 transition hover:bg-orange-500/20">
                🔄 Retry Processing
              </button>
            ) : status === 'completed' ? (
              <button type="button" onClick={resetDocumentState} className="inline-flex items-center justify-center gap-3 rounded-full border border-slate-500/50 bg-slate-500/10 px-6 py-4 text-base font-semibold text-slate-300 transition hover:bg-slate-500/20">
                ↻ New Upload
              </button>
            ) : null}
          </div>
        </div>

        {docTranscript ? (
          <div className="mt-6 rounded-[1.8rem] border border-white/10 bg-slate-950/80 p-5 text-sm text-slate-300 shadow-soft">
            <div className="flex items-center gap-2 mb-3 text-white"><FileText className="h-4 w-4 text-slate-400" /><p className="font-semibold">Extracted transcript</p></div>
            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Source: {docExtractionSource === 'ocr' ? 'OCR' : docExtractionSource === 'pdf-parse' ? 'PDF text' : 'Raw text'}</p>
            <p className="mt-2 whitespace-pre-wrap leading-7">{docTranscript}</p>
          </div>
        ) : null}

        {docExtractionType && (
          <div className={`mt-6 rounded-[1.8rem] border p-5 text-sm shadow-soft ${docExtractionType === 'native' ? 'border-emerald-400/20 bg-emerald-950/10 text-slate-200' : 'border-sky-400/20 bg-sky-950/10 text-slate-200'}`}>
            <div className="flex items-center gap-2 mb-3">
              <FileText className={`h-4 w-4 ${docExtractionType === 'native' ? 'text-emerald-300' : 'text-sky-300'}`} />
              <div>
                <p className="font-semibold text-white">Extraction Details</p>
                <p className={`text-xs ${docExtractionType === 'native' ? 'text-emerald-300' : 'text-sky-300'}`}>
                  {docExtractionType === 'native'
                    ? 'Direct extraction (high accuracy)'
                    : 'OCR applied (may vary in accuracy)'}
                </p>
              </div>
            </div>
            <div className="grid gap-3 text-xs text-slate-300">
              <div className="flex items-center justify-between">
                <span>Extraction Method</span>
                <span className="font-semibold text-white">
                  {docExtractionType === 'native' ? 'Native Text Extraction' : 'OCR Processing'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>OCR Status</span>
                <span className="font-semibold text-white">
                  {docExtractionType === 'native' ? 'Not Used' : 'Applied'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>OCR Quality</span>
                <span className="font-semibold text-white">
                  {docExtractionType === 'native'
                    ? 'N/A'
                    : docOcrEvaluation?.score !== undefined
                      ? `${docOcrEvaluation.score}%`
                      : 'Pending'}
                </span>
              </div>
              <div className="rounded-lg bg-white/5 p-3 text-[11px] leading-5 text-slate-400">
                OCR quality is only applicable when OCR is used. Native text extraction does not require OCR and is considered lossless.
              </div>
            </div>
          </div>
        )}

        {docTranslation ? (
          <div className="mt-6 rounded-[1.8rem] border border-cyan-400/30 bg-cyan-950/20 p-5 text-sm text-slate-200 shadow-soft">
            <div className="flex items-center gap-2 mb-3 text-white"><Languages className="h-4 w-4 text-cyan-300" /><p className="font-semibold">Translated output</p></div>
            <p className="whitespace-pre-wrap leading-7">{docTranslation}</p>
          </div>
        ) : null}

        {(docOcrEvaluation || docTranslationEvaluation) && (
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {docOcrEvaluation && (
              <div className="rounded-[1.8rem] border border-white/10 bg-slate-950/80 p-5 text-sm text-slate-300 shadow-soft">
                <div className="flex items-center gap-2 mb-3 text-white"><FileText className="h-4 w-4 text-slate-400" /><p className="font-semibold">OCR Evaluation</p></div>
                <div className="mb-2 text-sm text-slate-400">Source: {docExtractionSource === 'ocr' ? 'OCR' : docExtractionSource === 'pdf-parse' ? 'PDF text' : 'Raw text'}</div>
                <div className="grid gap-2">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>Quality score</span>
                    <span className="font-semibold text-white">{docOcrEvaluation.score}%</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>Confidence level</span>
                    <span className="font-semibold text-white">{docOcrEvaluation.label}</span>
                  </div>
                  {docOcrTimeMs !== null && (
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span>OCR time</span>
                      <span className="font-semibold text-white">{formatTime(docOcrTimeMs / 1000)}</span>
                    </div>
                  )}
                  <div className="mt-3 text-xs leading-5 text-slate-400">{docOcrEvaluation.message}</div>
                </div>
              </div>
            )}
            {docTranslationEvaluation && (
              <div className="rounded-[1.8rem] border border-cyan-400/20 bg-cyan-950/20 p-5 text-sm text-slate-200 shadow-soft">
                <div className="flex items-center gap-2 mb-3 text-white"><Languages className="h-4 w-4 text-cyan-300" /><p className="font-semibold">Translation accuracy</p></div>
                <div className="grid gap-2">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>Accuracy</span>
                    <span className="font-semibold text-white">{docTranslationEvaluation.accuracy}%</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>Similarity</span>
                    <span className="font-semibold text-white">{docTranslationEvaluation.similarityScore.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>Quality</span>
                    <span className="font-semibold text-white">{docTranslationEvaluation.level}</span>
                  </div>
                  <div className="mt-3 text-xs leading-5 text-slate-400">{docTranslationEvaluation.message}</div>
                  {docTranslationEvaluation.details ? (
                    <div className="mt-2 rounded-lg bg-white/5 p-3 text-[11px] text-slate-400">{docTranslationEvaluation.details}</div>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <button type="button" onClick={() => downloadText(docTranscript, 'document-transcript.txt')} disabled={!docTranscript} className="rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm text-white transition hover:border-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed">Download Transcript</button>
          <button type="button" onClick={() => downloadText(docTranslation, 'document-translation.txt')} disabled={!docTranslation} className="rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm text-white transition hover:border-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed">Download Translation</button>
          <button type="button" onClick={() => setShowQuizGenerator(!showQuizGenerator)} disabled={!docDocumentId} className="rounded-full border border-orange-500/50 bg-orange-500/10 px-4 py-3 text-sm text-orange-300 transition hover:border-orange-400 hover:bg-orange-500/20 disabled:opacity-50 disabled:cursor-not-allowed">Generate Quiz</button>
        </div>

        {showQuizGenerator && docDocumentId && (
          <div className="mt-6">
            <QuizGeneratorDisplay
              documentId={docDocumentId}
              documentTitle={docFile?.name.split('.')[0] || 'Document'}
              language={docLanguage}
              onClose={() => setShowQuizGenerator(false)}
            />
          </div>
        )}
      </div>
    </div>
  );

  const audioPanel = () => (
    <div className="space-y-8">
      <div className="rounded-[2rem] border border-white/10 bg-slate-950/80 p-6 shadow-soft">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Audio Localization</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">Transcribe and translate audio</h2>
            <p className="mt-3 text-slate-400">Upload spoken content and create translated transcripts with playback support.</p>
          </div>
          <div className="rounded-3xl bg-slate-900/70 px-4 py-3 text-sm text-slate-300">MP3, WAV, M4A, FLAC, AAC, OGG</div>
        </div>

        <div className="mt-8 rounded-[2rem] border border-dashed border-white/20 bg-slate-950/70 p-10 text-center text-slate-400">
          <Music className="mx-auto h-14 w-14 text-cyan-300" />
          <p className="mt-5 text-xl font-semibold text-white">Upload your audio file</p>
          <p className="mt-3 text-sm leading-6">Max 500MB. The backend transcribes, translates, and returns downloadable output.</p>
          <label className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/5 px-5 py-3 text-sm text-white transition hover:bg-white/10">
            Select audio
            <input type="file" accept=".mp3,.wav,.m4a,.flac,.aac,.ogg" className="hidden" onChange={onAudioFileChange} />
          </label>
        </div>

        {audioFile ? (
          <div className="mt-6 grid gap-3 rounded-[1.8rem] border border-white/10 bg-slate-900/80 p-5 text-sm text-slate-200 sm:grid-cols-3">
            <div><p className="font-semibold text-white">File</p><p className="mt-2 text-slate-400">{audioFile.name}</p></div>
            <div><p className="font-semibold text-white">Size</p><p className="mt-2 text-slate-400">{formatBytes(audioFile.size)}</p></div>
            <div><p className="font-semibold text-white">Duration</p><p className="mt-2 text-slate-400">{audioDuration || 'Pending'}</p></div>
          </div>
        ) : null}

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-slate-300 mb-3">🎙️ Target Language</p>
            <div className="flex flex-wrap gap-2">
              {targetLanguages.map((lang) => {
                const langObj = INDIAN_LANGUAGES.find((l) => l.name === lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setAudioLanguage(lang)}
                    title={langObj?.nativeName}
                    className={`rounded-lg border px-3 py-1.5 text-xs sm:text-sm transition whitespace-nowrap ${
                      audioLanguage === lang
                        ? 'border-cyan-300 bg-cyan-400/15 text-white'
                        : 'border-white/10 bg-slate-800/50 text-slate-300 hover:border-cyan-300/50'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
            {/* Domain-Specific Vocabulary for Audio */}
            <p className="text-sm uppercase tracking-[0.24em] text-slate-400 mt-4 mb-2">Translation Domain</p>
            <div className="flex flex-wrap gap-2">
              {translationDomains.map((domain) => (
                <button
                  key={domain}
                  type="button"
                  onClick={() => setAudioDomain(domain)}
                  className={`rounded-full border px-3 py-1 text-xs transition ${audioDomain === domain ? 'border-emerald-300 bg-emerald-400/10 text-white' : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-emerald-300'}`}
                >
                  {domain}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400 mt-2">Enhanced Translation using Domain Knowledge</p>
          </div>
          <div className="rounded-[1.8rem] border border-white/10 bg-slate-900/80 p-4 text-slate-300">
            <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Status</p>
            <p className="mt-3 text-sm">{audioStatus}</p>
          </div>
        </div>

        <button type="button" onClick={processAudio} disabled={!audioFile || audioProcessing} className="mt-8 inline-flex w-full items-center justify-center gap-3 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-6 py-4 text-base font-semibold text-white shadow-glow transition hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed">{audioProcessing ? <Loader className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}{audioProcessing ? 'Processing…' : 'Transcribe & Translate'}</button>

        {audioTranscript ? (
          <div className="mt-6 rounded-[1.8rem] border border-white/10 bg-slate-950/80 p-5 text-sm text-slate-300 shadow-soft">
            <div className="flex items-center gap-2 mb-3 text-white"><FileText className="h-4 w-4 text-slate-400" /><p className="font-semibold">Transcript</p></div>
            <p className="whitespace-pre-wrap leading-7">{audioTranscript}</p>
          </div>
        ) : null}

        {audioTranslation ? (
          <div className="mt-6 rounded-[1.8rem] border border-cyan-400/30 bg-cyan-950/20 p-5 text-sm text-slate-200 shadow-soft">
            <div className="flex items-center gap-2 mb-3 text-white"><Languages className="h-4 w-4 text-cyan-300" /><p className="font-semibold">Translated text</p></div>
            <p className="whitespace-pre-wrap leading-7">{audioTranslation}</p>
          </div>
        ) : null}

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => downloadText(audioTranscript, 'audio-transcript.txt')} disabled={!audioTranscript} className="rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm text-white transition hover:border-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed">Download transcript</button>
          <button type="button" onClick={() => downloadText(audioTranslation, 'audio-translation.txt')} disabled={!audioTranslation} className="rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm text-white transition hover:border-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed">Download translation</button>
        </div>
      </div>
    </div>
  );

  const videoPanel = () => (
    <div className="space-y-8">
      <div className="rounded-[2rem] border border-white/10 bg-slate-950/80 p-6 shadow-soft">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Video Localization</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">Subtitle and localize video</h2>
            <p className="mt-3 text-slate-400">Upload video and generate translated subtitles plus embedded preview output.</p>
          </div>
          <div className="rounded-3xl bg-slate-900/70 px-4 py-3 text-sm text-slate-300">MP4, AVI, MOV, WEBM</div>
        </div>

        <div className="mt-8 rounded-[2rem] border border-dashed border-white/20 bg-slate-950/70 p-10 text-center text-slate-400">
          <Film className="mx-auto h-14 w-14 text-cyan-300" />
          <p className="mt-5 text-xl font-semibold text-white">Upload your video</p>
          <p className="mt-3 text-sm leading-6">Max 500MB. The app extracts audio, transcribes, translates, and burns subtitles into a preview video.</p>
          <label className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/5 px-5 py-3 text-sm text-white transition hover:bg-white/10">
            Select video
            <input type="file" accept=".mp4,.avi,.mov,.webm" className="hidden" onChange={onVideoFileChange} />
          </label>
        </div>

        {videoFile ? (
          <div className="mt-6 grid gap-3 rounded-[1.8rem] border border-white/10 bg-slate-900/80 p-5 text-sm text-slate-200 sm:grid-cols-3">
            <div><p className="font-semibold text-white">File</p><p className="mt-2 text-slate-400">{videoFile.name}</p></div>
            <div><p className="font-semibold text-white">Size</p><p className="mt-2 text-slate-400">{formatBytes(videoFile.size)}</p></div>
            <div><p className="font-semibold text-white">Duration</p><p className="mt-2 text-slate-400">{videoDuration || 'Pending'}</p></div>
          </div>
        ) : null}

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-slate-300 mb-3">🎬 Target Subtitle Language</p>
            <div className="flex flex-wrap gap-2">
              {targetLanguages.map((lang) => {
                const langObj = INDIAN_LANGUAGES.find((l) => l.name === lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setVideoLanguage(lang)}
                    title={langObj?.nativeName}
                    className={`rounded-lg border px-3 py-1.5 text-xs sm:text-sm transition whitespace-nowrap ${
                      videoLanguage === lang
                        ? 'border-cyan-300 bg-cyan-400/15 text-white'
                        : 'border-white/10 bg-slate-800/50 text-slate-300 hover:border-cyan-300/50'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
            {/* Domain-Specific Vocabulary for Video */}
            <p className="text-sm uppercase tracking-[0.24em] text-slate-400 mt-4 mb-2">Translation Domain</p>
            <div className="flex flex-wrap gap-2">
              {translationDomains.map((domain) => (
                <button
                  key={domain}
                  type="button"
                  onClick={() => setVideoDomain(domain)}
                  className={`rounded-full border px-3 py-1 text-xs transition ${videoDomain === domain ? 'border-emerald-300 bg-emerald-400/10 text-white' : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-emerald-300'}`}
                >
                  {domain}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400 mt-2">Enhanced Translation using Domain Knowledge</p>
          </div>
          <div className="rounded-[1.8rem] border border-white/10 bg-slate-900/80 p-4 text-slate-300">
            <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Status</p>
            <p className="mt-3 text-sm">{videoStatus}</p>
            {videoDetectedLanguage ? <p className="mt-2 text-sm text-slate-400">Detected: {videoDetectedLanguage} · Confidence {videoConfidence?.toFixed(2) ?? 'N/A'}</p> : null}
          </div>
        </div>

        <button type="button" onClick={processVideo} disabled={!videoFile || videoProcessing} className="mt-8 inline-flex w-full items-center justify-center gap-3 rounded-full bg-gradient-to-r from-orange-500 to-pink-500 px-6 py-4 text-base font-semibold text-white shadow-glow transition hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed">{videoProcessing ? <Loader className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}{videoProcessing ? 'Generating…' : 'Generate Subtitles'}</button>

        {videoTranscript ? (
          <div className="mt-6 rounded-[1.8rem] border border-white/10 bg-slate-950/80 p-5 text-sm text-slate-300 shadow-soft">
            <div className="flex items-center gap-2 mb-3 text-white"><FileText className="h-4 w-4 text-slate-400" /><p className="font-semibold">Transcript</p></div>
            <p className="whitespace-pre-wrap leading-7">{videoTranscript}</p>
          </div>
        ) : null}

        {videoTranslation ? (
          <div className="mt-6 rounded-[1.8rem] border border-cyan-400/30 bg-cyan-950/20 p-5 text-sm text-slate-200 shadow-soft">
            <div className="flex items-center gap-2 mb-3 text-white"><Languages className="h-4 w-4 text-cyan-300" /><p className="font-semibold">Translated subtitles</p></div>
            <p className="whitespace-pre-wrap leading-7">{videoTranslation}</p>
          </div>
        ) : null}

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {videoSubtitleUrl ? <a href={videoSubtitleUrl} download className="rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm text-white transition hover:border-cyan-300">Download SRT</a> : null}
          {videoOutputUrl ? <a href={videoOutputUrl} download className="rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm text-white transition hover:border-cyan-300">Download localized video</a> : null}
        </div>

        {videoOutputUrl ? <div className="mt-6 rounded-[2rem] border border-white/10 bg-slate-950/80 p-5 shadow-soft"><video controls className="w-full rounded-[1.6rem] bg-black" src={videoOutputUrl} /></div> : null}
      </div>
    </div>
  );

  return (
    <PageShell title="Upload & Localization" subtitle="Translate documents, audio, and video from one dashboard">
      <div className="space-y-6">
        <div className="glass-panel rounded-[2rem] border border-white/10 bg-slate-950/80 p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Localization suite</p>
              <h1 className="mt-2 text-3xl font-semibold text-white">Document, audio, and video workflows in one place</h1>
            </div>
            <div className="flex flex-wrap gap-3">
              {(['document', 'audio', 'video'] as PanelKey[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActivePanel(tab)}
                  className={`rounded-full border px-5 py-3 text-sm font-semibold transition ${activePanel === tab ? 'border-cyan-300 bg-cyan-400/10 text-white' : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-cyan-300'}`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {activePanel === 'document' ? documentPanel() : null}
        {activePanel === 'audio' ? audioPanel() : null}
        {activePanel === 'video' ? videoPanel() : null}
      </div>
    </PageShell>
  );
}

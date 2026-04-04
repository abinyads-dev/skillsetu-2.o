'use client';

import axios from 'axios';
import { useEffect, useState, type ChangeEvent } from 'react';
import { CloudUpload, Play, FileText, Music, Film, Loader, Download, CheckCircle2, Languages } from 'lucide-react';
import { PageShell } from '../../components/PageShell';
import { Document, Packer, Paragraph } from 'docx';
import { AudioPlayer } from '../../components/AudioPlayer';

type FileMode = 'pdf' | 'docx' | 'txt';
type PanelKey = 'document' | 'audio' | 'video';

const MAX_SIZE_BYTES = 500 * 1024 * 1024;
const targetLanguages = ['Tamil', 'Hindi', 'Telugu', 'Bengali'];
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
  const [docStatus, setDocStatus] = useState('Ready to upload a document.');
  const [docTranscript, setDocTranscript] = useState('');
  const [docTranslation, setDocTranslation] = useState('');
  const [docLoading, setDocLoading] = useState(false);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreview, setAudioPreview] = useState('');
  const [audioDuration, setAudioDuration] = useState('');
  const [audioLanguage, setAudioLanguage] = useState('Tamil');
  const [audioStatus, setAudioStatus] = useState('Upload audio to begin.');
  const [audioTranscript, setAudioTranscript] = useState('');
  const [audioTranslation, setAudioTranslation] = useState('');
  const [audioProcessing, setAudioProcessing] = useState(false);
  const [audioOutputUrl, setAudioOutputUrl] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState('');
  const [videoDuration, setVideoDuration] = useState('');
  const [videoLanguage, setVideoLanguage] = useState('Tamil');
  const [videoStatus, setVideoStatus] = useState('Upload video to begin.');
  const [videoTranscript, setVideoTranscript] = useState('');
  const [videoTranslation, setVideoTranslation] = useState('');
  const [videoProcessing, setVideoProcessing] = useState(false);
  const [videoOutputUrl, setVideoOutputUrl] = useState('');
  const [videoSubtitleUrl, setVideoSubtitleUrl] = useState('');
  const [videoDetectedLanguage, setVideoDetectedLanguage] = useState('');
  const [videoConfidence, setVideoConfidence] = useState<number | null>(null);

  useEffect(() => {
    return () => {
      if (audioPreview) URL.revokeObjectURL(audioPreview);
      if (videoPreview) URL.revokeObjectURL(videoPreview);
    };
  }, [audioPreview, videoPreview]);

  const resetDocumentState = () => {
    setDocStatus('Ready to upload a document.');
    setDocTranscript('');
    setDocTranslation('');
  };

  const onDocumentFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setDocFile(file);
    resetDocumentState();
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
    setAudioPreview(url);
    setAudioStatus('Ready for processing.');
    setAudioTranscript('');
    setAudioTranslation('');
    const audioEl = new Audio(url);
    audioEl.onloadedmetadata = () => setAudioDuration(formatTime(audioEl.duration));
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
    if (!docFile) {
      setDocStatus('Please select a document file first.');
      return;
    }
    const ext = docFile.name.split('.').pop()?.toLowerCase();
    if (!ext || (docMode === 'pdf' && ext !== 'pdf') || (docMode === 'docx' && ext !== 'docx') || (docMode === 'txt' && ext !== 'txt')) {
      setDocStatus(`Please upload a .${docMode} file for processing.`);
      return;
    }
    setDocLoading(true);
    setDocStatus('Translating document...');
    try {
      const formData = new FormData();
      formData.append('file', docFile);
      formData.append('language', docLanguage);
      formData.append('mode', docMode);
      const response = await axios.post('/api/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setDocTranscript(response.data.transcript || '');
      setDocTranslation(response.data.translatedText || '');
      setDocStatus('Document translated successfully.');
    } catch (error) {
      console.error(error);
      setDocStatus('Document translation failed.');
    } finally {
      setDocLoading(false);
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
      const response = await axios.post('/api/audio/transcribe', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setAudioTranscript(response.data.transcript || '');
      setAudioTranslation(response.data.translation || '');
      setAudioOutputUrl(response.data.audioUrl || audioPreview);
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
          <p className="mt-3 text-sm leading-6">Supports PDF, DOCX, and TXT uploads up to 500MB.</p>
          <label className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/5 px-5 py-3 text-sm text-white transition hover:bg-white/10">
            Choose file
            <input type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={onDocumentFileChange} />
          </label>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {targetLanguages.map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setDocLanguage(lang)}
              className={`rounded-full border px-5 py-3 text-sm transition ${docLanguage === lang ? 'border-cyan-300 bg-cyan-400/10 text-white' : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-cyan-300'}`}
            >
              {lang}
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <button type="button" onClick={processDocument} disabled={!docFile || docLoading} className="inline-flex items-center justify-center gap-3 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 px-6 py-4 text-base font-semibold text-white shadow-glow transition hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed">{docLoading ? <Loader className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}{docLoading ? 'Translating…' : 'Translate Document'}</button>
          <div className="rounded-[1.8rem] border border-white/10 bg-slate-900/70 p-4 text-sm text-slate-300">
            <p className="font-semibold text-white">Status</p>
            <p className="mt-2">{docStatus}</p>
          </div>
        </div>

        {docTranscript ? (
          <div className="mt-6 rounded-[1.8rem] border border-white/10 bg-slate-950/80 p-5 text-sm text-slate-300 shadow-soft">
            <div className="flex items-center gap-2 mb-3 text-white"><FileText className="h-4 w-4 text-slate-400" /><p className="font-semibold">Extracted transcript</p></div>
            <p className="whitespace-pre-wrap leading-7">{docTranscript}</p>
          </div>
        ) : null}

        {docTranslation ? (
          <div className="mt-6 rounded-[1.8rem] border border-cyan-400/30 bg-cyan-950/20 p-5 text-sm text-slate-200 shadow-soft">
            <div className="flex items-center gap-2 mb-3 text-white"><Languages className="h-4 w-4 text-cyan-300" /><p className="font-semibold">Translated output</p></div>
            <p className="whitespace-pre-wrap leading-7">{docTranslation}</p>
          </div>
        ) : null}

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <button type="button" onClick={() => downloadText(docTranscript, 'document-transcript.txt')} disabled={!docTranscript} className="rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm text-white transition hover:border-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed">Download Transcript</button>
          <button type="button" onClick={() => downloadText(docTranslation, 'document-translation.txt')} disabled={!docTranslation} className="rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm text-white transition hover:border-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed">Download Translation</button>
        </div>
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
            <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Target language</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {targetLanguages.map((lang) => (
                <button key={lang} type="button" onClick={() => setAudioLanguage(lang)} className={`rounded-full border px-4 py-2 text-sm transition ${audioLanguage === lang ? 'border-cyan-300 bg-cyan-400/10 text-white' : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-cyan-300'}`}>{lang}</button>
              ))}
            </div>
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

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <button type="button" onClick={() => downloadText(audioTranscript, 'audio-transcript.txt')} disabled={!audioTranscript} className="rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm text-white transition hover:border-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed">Download transcript</button>
          <button type="button" onClick={() => downloadText(audioTranslation, 'audio-translation.txt')} disabled={!audioTranslation} className="rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm text-white transition hover:border-cyan-300 disabled:opacity-50 disabled:cursor-not-allowed">Download translation</button>
          {audioOutputUrl ? <a href={audioOutputUrl} download className="rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm text-white transition hover:border-cyan-300">Download audio</a> : null}
        </div>

        {audioOutputUrl ? <div className="mt-6"><AudioPlayer audioUrl={audioOutputUrl} title="Localized audio preview" description="Play the translated audio output." /></div> : null}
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
            <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Target subtitle language</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {targetLanguages.map((lang) => (
                <button key={lang} type="button" onClick={() => setVideoLanguage(lang)} className={`rounded-full border px-4 py-2 text-sm transition ${videoLanguage === lang ? 'border-cyan-300 bg-cyan-400/10 text-white' : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-cyan-300'}`}>{lang}</button>
              ))}
            </div>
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

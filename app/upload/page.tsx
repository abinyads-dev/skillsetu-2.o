'use client';

import { useState, type ChangeEvent } from 'react';
import { CloudUpload, Play, CheckCircle2, Loader, Languages, FileText } from 'lucide-react';
import { PageShell } from '../../components/PageShell';
import { Document, Packer, Paragraph } from 'docx';

type FileMode = 'pdf' | 'docx' | 'txt';

const formats = [
  { id: 'pdf' as FileMode, title: 'PDF Processing', hint: 'Auto-extract lessons, tables and diagrams from manuals.', icon: <CloudUpload className="h-6 w-6" /> },
  { id: 'docx' as FileMode, title: 'DOCX Conversion', hint: 'Preserve structure while localizing terminology.', icon: <Play className="h-6 w-6" /> },
  { id: 'txt' as FileMode, title: 'TXT Parsing', hint: 'Parse scripts, handouts and training notes instantly.', icon: <CheckCircle2 className="h-6 w-6" /> },
];

const targetLanguages = ['Tamil', 'Hindi', 'Telugu', 'Bengali'];

export default function UploadPage() {
  const [selected, setSelected] = useState('Tamil');
  const [fileName, setFileName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [transcript, setTranscript] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [translationError, setTranslationError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [mode, setMode] = useState<FileMode>('pdf');
  const [success, setSuccess] = useState(false);

  const resetFormState = () => {
    setStatusMessage('');
    setTranscript('');
    setTranslatedText('');
    setTranslationError('');
    setSuccess(false);
  };

  const handleFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
    setFileName(file?.name ?? '');
    resetFormState();
  };

  const handleUpload = async (requestedMode?: FileMode) => {
    const activeMode = requestedMode || mode;

    if (!selectedFile) {
      setStatusMessage('Please choose a file first.');
      return;
    }

    const extension = selectedFile.name.split('.').pop()?.toLowerCase();

    if (!extension || (activeMode === 'pdf' && extension !== 'pdf') || (activeMode === 'docx' && extension !== 'docx') || (activeMode === 'txt' && extension !== 'txt')) {
      setStatusMessage(`Please upload a .${activeMode} file to use ${activeMode.toUpperCase()} mode.`);
      return;
    }

    setMode(activeMode);
    setUploading(true);
    setStatusMessage(`${activeMode.toUpperCase()} conversion in progress...`);

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('language', selected);
    formData.append('mode', activeMode);

    setUploading(true);
    setSuccess(false);
    setStatusMessage('Uploading and localizing...');
    setTranscript('');
    setTranslatedText('');
    setTranslationError('');

    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();
    setUploading(false);

    if (!response.ok) {
      setStatusMessage(`❌ ${data.error || 'Upload failed.'}`);
      return;
    }

    setSuccess(true);
    setStatusMessage(`✅ ${data.message}\nDocument: ${data.fileName} → ${data.language}`);
    setTranscript(data.transcript || '');
    setTranslatedText(data.translatedText || '');
    setTranslationError(data.translationError || '');
  };

  const escapeRTF = (value: string) =>
    value
      .replace(/\\/g, '\\\\')
      .replace(/\{/g, '\\{')
      .replace(/\}/g, '\\}')
      .replace(/\n/g, '\\par ');

  const downloadFile = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const createDocxBlob = async (text: string) => {
    const lines = text.split('\n').map((line) => new Paragraph(line || ''));
    const doc = new Document({
      sections: [
        {
          properties: {},
          children: lines,
        },
      ],
    });

    const blob = await Packer.toBlob(doc);
    return blob;
  };

  const createPdfBlob = (text: string) => {
    const lines = text.split('\n').slice(0, 80).map((line) =>
      line
        .replace(/\\/g, '\\\\')
        .replace(/\(/g, '\\(')
        .replace(/\)/g, '\\)')
    );

    const contentLines = ['BT', '/F1 12 Tf', '50 770 Td'];
    lines.forEach((line, i) => {
      if (i > 0) contentLines.push('0 -16 Td');
      contentLines.push(`(${line}) Tj`);
    });
    contentLines.push('ET');

    const contentStream = contentLines.join('\n');
    const contentBytes = new TextEncoder().encode(contentStream);
    const pageObject = `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj`;
    const streamObject = `4 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n${contentStream}\nendstream\nendobj`;

    const objects = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj',
      pageObject,
      streamObject,
      '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj',
    ];

    let xrefContent = 'xref\n0 6\n0000000000 65535 f\n';
    let body = '%PDF-1.4\n';
    const offsets: number[] = [];
    objects.forEach((obj) => {
      offsets.push(new TextEncoder().encode(body).length);
      body += obj + '\n';
    });

    offsets.forEach((offs) => {
      xrefContent += `${offs.toString().padStart(10, '0')} 00000 n\n`;
    });

    const startXref = new TextEncoder().encode(body).length;
    body += `${xrefContent}trailer << /Size 6 /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF`;

    return new Blob([body], { type: 'application/pdf' });
  };

  const handleQuickConvert = async (fileMode: FileMode) => {
    if (!selectedFile && !transcript && !translatedText) {
      setStatusMessage('Select a file and localize it first before converting.');
      return;
    }

    setUploading(true);
    setStatusMessage(`Preparing ${fileMode.toUpperCase()} conversion using localized content...`);

    try {
      let content = translatedText.trim() || transcript.trim();

      if (!content && selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('language', selected);

        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          const errorData = await response.json();
          setStatusMessage(errorData.error ?? 'Upload/localize API failed.');
          return;
        }

        const data = (await response.json()) as { transcript?: string; translatedText?: string; error?: string };
        const localized = (data.translatedText || data.transcript || '').trim();

        if (!localized) {
          setStatusMessage('No localized transcript available for download.');
          return;
        }

        content = localized;
        setTranscript(data.transcript || '');
        setTranslatedText(data.translatedText || '');
      }

      if (!content) {
        setStatusMessage('No localized text available to convert.');
        return;
      }

      let blob: Blob;
      let name: string;
      const baseName = fileName?.replace(/\.[^.]+$/, '') || 'localized-document';

      if (fileMode === 'txt') {
        blob = new Blob([content], { type: 'text/plain' });
        name = `${baseName}.txt`;
      } else if (fileMode === 'docx') {
        blob = await createDocxBlob(content);
        name = `${baseName}.docx`;
      } else {
        blob = createPdfBlob(content);
        name = `${baseName}.pdf`;
      }

      downloadFile(blob, name);
      setStatusMessage(`${fileMode.toUpperCase()} downloaded as ${name}.`);
    } catch (error) {
      setStatusMessage('Quick conversion failed. Please try again.');
      console.error(error);
    } finally {
      setUploading(false);
    }
  };

  const hasResults = transcript || translatedText;
  const isProcessing = uploading;

  return (
    <PageShell title="Upload & Localization" subtitle="Turn course materials into local learning assets">
      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        {/* ── Left panel ── */}
        <div className="glass-panel rounded-[2rem] border border-white/10 p-6 shadow-soft">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Upload File</p>
              <h2 className="mt-2 text-2xl font-semibold text-white">Add your vocational document</h2>
            </div>
            <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200">
              Drag &amp; drop
            </div>
          </div>

          {/* Drop zone */}
          <div className="mt-8 rounded-[2rem] border border-dashed border-white/20 bg-slate-950/70 p-10 text-center text-slate-400">
            <CloudUpload className="mx-auto h-14 w-14 text-cyan-300" />
            <p className="mt-5 text-xl font-semibold text-white">Drop PDF, DOCX or TXT here</p>
            <p className="mt-3 text-sm leading-6">
              Supported formats for vocational training, course outlines and lesson plans.
            </p>
            <label className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/5 px-5 py-3 text-sm text-white transition hover:bg-white/10">
              Choose file
              <input
                type="file"
                accept=".pdf,.docx,.txt,.doc"
                className="hidden"
                onChange={handleFileSelect}
              />
            </label>
          </div>

          {fileName ? (
            <div className={`mt-6 rounded-[1.8rem] p-5 text-sm shadow-soft ${success ? 'border-green-500/30 bg-green-500/10' : 'bg-slate-900/80'}`}>
              <p className={`font-semibold ${success ? 'text-green-300' : 'text-white'}`}>
                {success ? '✅ Ready for Library' : 'Selected file'}
              </p>
              <p className={`mt-2 ${success ? 'text-green-200' : 'text-slate-300'}`}>{fileName}</p>
            </div>
          ) : null}

          {/* Language selector */}
          <div className="mt-8">
            <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Select target language</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {targetLanguages.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setSelected(lang)}
                  className={`rounded-[1.5rem] border px-5 py-4 text-left transition ${
                    selected === lang
                      ? 'border-cyan-300 bg-cyan-400/10 text-white'
                      : 'border-white/10 text-slate-300 hover:border-cyan-300'
                  }`}
                >
                  <p className="font-semibold">{lang}</p>
                  <p className="mt-1 text-sm text-slate-400">Translate and localize for learners.</p>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleUpload()}
            disabled={uploading || !fileName}
            className="btn-glow mt-8 inline-flex w-full items-center justify-center gap-3 rounded-full px-8 py-4 text-base font-semibold text-white shadow-glow transition hover:-translate-y-1 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {uploading ? (
              <>
                <Loader className="h-5 w-5 animate-spin" />
                Localizing...
              </>
            ) : (
              <>
                <span>{success ? 'Saved to Library!' : 'Localize Course'}</span>
                <span className="rounded-full bg-white/10 px-3 py-2">🔥</span>
              </>
            )}
          </button>

          {statusMessage ? (
            <p className={`mt-4 rounded-3xl border px-4 py-3 text-sm whitespace-pre-wrap ${
              success
                ? 'border-green-500/30 bg-green-500/10 text-green-200'
                : 'border-white/10 bg-slate-950/80 text-slate-200'
            }`}>
              {statusMessage}
            </p>
          ) : null}

          {hasResults ? (
            <div className="mt-6 space-y-4">
              {transcript ? (
                <div className="rounded-[1.8rem] border border-white/10 bg-slate-950/80 p-5 text-sm text-slate-300 shadow-soft">
                  <div className="flex items-center gap-2 mb-3">
                    <FileText className="h-4 w-4 text-slate-400" />
                    <p className="font-semibold text-white">Source Text</p>
                  </div>
                  <p className="whitespace-pre-wrap leading-6">{transcript}</p>
                </div>
              ) : null}

              {translatedText ? (
                <div className="rounded-[1.8rem] border border-cyan-400/30 bg-cyan-950/20 p-5 text-sm text-slate-200 shadow-soft">
                  <div className="flex items-center gap-2 mb-3">
                    <Languages className="h-4 w-4 text-cyan-300" />
                    <p className="font-semibold text-white">Localized Text</p>
                  </div>
                  <p className="whitespace-pre-wrap leading-7">{translatedText}</p>
                </div>
              ) : null}

              {translationError ? (
                <div className="rounded-[1.8rem] border border-red-400/30 bg-red-950/20 p-5 text-sm text-red-300 shadow-soft">
                  <p className="font-semibold text-red-200 mb-1">Translation error</p>
                  <p>{translationError}</p>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* ── Right panel ── */}
        <div className="space-y-6">
          <div className="glass-panel rounded-[2rem] border border-white/10 p-6 shadow-soft">
            <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">AI Progress</p>
            <h3 className="mt-3 text-2xl font-semibold text-white">
              {isProcessing ? 'Translating with AI…' : success ? 'Localization complete' : 'Ready to translate'}
            </h3>
            <p className="mt-4 text-sm leading-7 text-slate-300">
              {isProcessing
                ? 'The model is customizing course vocabulary and preserving local cultural context.'
                : success
                ? 'Your document has been localized successfully. You can now save or review the translated content.'
                : 'Upload a file and choose a target language to start the AI translation flow.'}
            </p>
            <div className="mt-6 h-4 overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 ${
                  isProcessing ? 'w-4/5 animate-[progress_4s_ease-in-out_infinite]' : 'w-full'
                }`}
              />
            </div>
            <p className="mt-3 text-sm text-slate-400">
              {isProcessing ? 'Localizing content now... Please wait.' : success ? 'AI localization has finished.' : 'Waiting for your file.'}
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Quick converter</p>
            <div className="grid gap-3">
              {formats.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleQuickConvert(item.id)}
                  className={`flex items-center justify-between gap-3 rounded-[1.6rem] border p-4 text-left transition ${
                    mode === item.id ? 'border-cyan-300 bg-cyan-500/10 text-white' : 'border-white/10 bg-slate-900/70 text-slate-300 hover:border-cyan-300'
                  }`}
                  disabled={uploading}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 rounded-2xl bg-white/10 p-2 text-cyan-200">{item.icon}</div>
                    <div>
                      <p className="font-semibold">{item.title}</p>
                      <p className="text-sm text-slate-400">{item.hint}</p>
                    </div>
                  </div>
                  <span className="rounded-full border px-3 py-1 text-xs font-semibold text-cyan-200">
                    {mode === item.id ? 'Active' : 'Use'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}

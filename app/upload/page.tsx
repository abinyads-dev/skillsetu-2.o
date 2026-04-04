'use client';

import { useState, type ChangeEvent } from 'react';
import { CloudUpload, Play, CheckCircle2, Loader, Languages, FileText } from 'lucide-react';
import { PageShell } from '../../components/PageShell';
import { FeatureCard } from '../../components/FeatureCard';

const formats = [
  {
    title: 'PDF Processing',
    hint: 'Auto-extract lessons, tables and diagrams from manuals.',
    icon: <CloudUpload className="h-6 w-6" />,
  },
  {
    title: 'DOCX Conversion',
    hint: 'Preserve structure while localizing terminology.',
    icon: <Play className="h-6 w-6" />,
  },
  {
    title: 'TXT Parsing',
    hint: 'Parse scripts, handouts and training notes instantly.',
    icon: <CheckCircle2 className="h-6 w-6" />,
  },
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

  const handleUpload = async () => {
    if (!selectedFile) {
      setStatusMessage('Please choose a file first.');
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('language', selected);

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

    setTimeout(() => {
      setSelectedFile(null);
      setFileName('');
    }, 2000);
  };

  const hasResults = transcript || translatedText;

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
            onClick={handleUpload}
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
                    <p className="font-semibold text-white">Translated Preview</p>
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
            <h3 className="mt-3 text-2xl font-semibold text-white">Translating with AI…</h3>
            <p className="mt-4 text-sm leading-7 text-slate-300">
              The model is customizing course vocabulary and preserving local cultural context.
            </p>
            <div className="mt-6 h-4 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 animate-[progress_4s_ease-in-out_infinite]" />
            </div>
            <p className="mt-3 text-sm text-slate-400">Estimated completion: 18 seconds</p>
          </div>

          <div className="grid gap-4">
            {formats.map((item) => (
              <FeatureCard key={item.title} title={item.title} hint={item.hint} icon={item.icon} />
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}

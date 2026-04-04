import Link from 'next/link';
import { CloudUpload, Layers, Sparkles, BookOpen, ArrowRight } from 'lucide-react';

const features = [
  {
    title: 'Upload documents',
    description: 'Upload PDF, DOCX or TXT files and let the app extract and localize the content.',
    icon: CloudUpload,
  },
  {
    title: 'Translate for learners',
    description: 'Localize vocational material into Tamil, Hindi, Telugu, or Bengali.',
    icon: Sparkles,
  },
  {
    title: 'Save & manage',
    description: 'Store translated assets in the library and access conversion history.',
    icon: Layers,
  },
  {
    title: 'Export any format',
    description: 'Download your localized content as TXT, DOCX, or PDF files.',
    icon: BookOpen,
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen px-4 py-12 sm:px-6 lg:px-10">
      <div className="mx-auto flex max-w-screen-2xl flex-col gap-12">
        <section className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] items-center">
          <div className="space-y-6">
            <p className="text-sm uppercase tracking-[0.35em] text-cyan-300">SkillSetu AI</p>
            <h1 className="max-w-3xl text-5xl font-semibold tracking-tight text-white sm:text-6xl">
              Turn training documents into localized learning assets.
            </h1>
            <p className="max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
              Upload your course materials, translate them into local Indian languages, and export them as PDF, DOCX, or TXT.
              Use the navigation above to explore Upload, Dashboard, Library, History, and more.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/upload"
                className="inline-flex items-center justify-center rounded-full bg-cyan-500 px-6 py-3 text-sm font-semibold text-white shadow-glow transition hover:bg-cyan-400"
              >
                Upload document
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center rounded-full border border-white/10 bg-white/5 px-6 py-3 text-sm font-semibold text-slate-100 transition hover:border-cyan-300 hover:text-white"
              >
                View dashboard
              </Link>
            </div>
          </div>

          <div className="glass-panel rounded-[2rem] border border-white/10 p-8 shadow-soft">
            <div className="space-y-6">
              <div className="rounded-[1.6rem] border border-cyan-500/20 bg-cyan-500/10 p-6">
                <p className="text-sm uppercase tracking-[0.3em] text-cyan-200">Fast route</p>
                <h2 className="mt-4 text-2xl font-semibold text-white">All your tools on one platform</h2>
                <p className="mt-3 text-sm text-slate-300">
                  Manage file uploads, localization, downloads, and training progress from a single app.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {features.map((feature) => {
                  const Icon = feature.icon;
                  return (
                    <div key={feature.title} className="rounded-[1.8rem] border border-white/10 bg-slate-950/80 p-5 shadow-soft">
                      <div className="flex h-12 w-12 items-center justify-center rounded-3xl bg-cyan-500/10 text-cyan-300">
                        <Icon className="h-6 w-6" />
                      </div>
                      <h3 className="mt-4 text-lg font-semibold text-white">{feature.title}</h3>
                      <p className="mt-2 text-sm leading-6 text-slate-300">{feature.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-3">
          <Link href="/upload" className="group rounded-[2rem] border border-white/10 bg-slate-950/80 p-6 transition hover:border-cyan-300">
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Upload</p>
            <h2 className="mt-4 text-xl font-semibold text-white">Upload curriculum files</h2>
            <p className="mt-3 text-sm text-slate-300">Choose PDF, DOCX, or TXT and localize it for your learners.</p>
          </Link>
          <Link href="/library" className="group rounded-[2rem] border border-white/10 bg-slate-950/80 p-6 transition hover:border-cyan-300">
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Library</p>
            <h2 className="mt-4 text-xl font-semibold text-white">Saved translations</h2>
            <p className="mt-3 text-sm text-slate-300">Review previously localized assets and download them anytime.</p>
          </Link>
          <Link href="/history" className="group rounded-[2rem] border border-white/10 bg-slate-950/80 p-6 transition hover:border-cyan-300">
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">History</p>
            <h2 className="mt-4 text-xl font-semibold text-white">Conversion history</h2>
            <p className="mt-3 text-sm text-slate-300">Track what you uploaded, translated, and exported.</p>
          </Link>
        </section>
      </div>
    </main>
  );
}

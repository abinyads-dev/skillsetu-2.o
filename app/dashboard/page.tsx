'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, CloudUpload, Headphones, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { PageShell } from '../../components/PageShell';
import { StatCard } from '../../components/StatCard';
import { AudioPlayer } from '../../components/AudioPlayer';

interface StatItem {
  label: string;
  value: string;
  accent: string;
  icon: ReactNode;
}

const defaultStats: StatItem[] = [
  { label: 'Documents Uploaded', value: '0', accent: 'bg-violet-500/20 text-violet-200', icon: <CloudUpload className="h-5 w-5" /> },
  { label: 'Languages Translated', value: '0', accent: 'bg-cyan-500/20 text-cyan-200', icon: <Sparkles className="h-5 w-5" /> },
  { label: 'Audio Generated', value: '0', accent: 'bg-orange-500/20 text-orange-200', icon: <Headphones className="h-5 w-5" /> },
];

const activity = [
  'Uploaded Tamil hospitality course syllabus',
  'Generated audio for welding safety module',
  'Saved Hindi agriculture lesson',
  'Reviewed Bengali trade glossary',
];

export default function DashboardPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [stats, setStats] = useState<StatItem[]>(defaultStats);
  const [recentActivity, setRecentActivity] = useState<string[]>(activity);
  const greetingName = session?.user?.name ?? 'Abinaya';

  useEffect(() => {
    async function loadDashboard() {
      const response = await fetch('/api/dashboard');
      if (!response.ok) return;
      const data = await response.json();
      setStats([
        { label: 'Documents Uploaded', value: String(data.documentsUploaded), accent: 'bg-violet-500/20 text-violet-200', icon: <CloudUpload className="h-5 w-5" /> },
        { label: 'Languages Translated', value: String(data.languagesTranslated), accent: 'bg-cyan-500/20 text-cyan-200', icon: <Sparkles className="h-5 w-5" /> },
        { label: 'Audio Generated', value: String(data.audioGenerated), accent: 'bg-orange-500/20 text-orange-200', icon: <Headphones className="h-5 w-5" /> },
      ]);
      setRecentActivity(data.recentActivity);
    }

    loadDashboard();
  }, []);

  return (
    <PageShell title="Dashboard" subtitle={`Welcome back, ${greetingName} 👋`}>
      <section className="grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
        <div className="grid gap-6 md:grid-cols-2">
          {stats.map((card) => (
            <StatCard key={card.label} label={card.label} value={card.value} accent={card.accent} icon={card.icon} />
          ))}
        </div>
        <div className="glass-panel rounded-[2rem] border border-white/10 p-6 shadow-soft">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Today</p>
              <h2 className="mt-2 text-2xl font-semibold text-white">Quick Actions</h2>
            </div>
            <button
              type="button"
              onClick={() => router.push('/library')}
              className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white transition hover:border-cyan-300"
            >
              View all
            </button>
          </div>
          <div className="mt-6 grid gap-4">
            <button
              type="button"
              onClick={() => router.push('/upload')}
              className="flex items-center justify-between rounded-3xl border border-white/10 bg-slate-950/80 px-5 py-4 text-left text-white transition hover:-translate-y-1 hover:border-cyan-300"
            >
              <span>Upload New File</span>
              <ArrowRight className="h-4 w-4 text-cyan-300" />
            </button>
            <button
              type="button"
              onClick={() => router.push('/history')}
              className="flex items-center justify-between rounded-3xl border border-white/10 bg-slate-950/80 px-5 py-4 text-left text-white transition hover:-translate-y-1 hover:border-cyan-300"
            >
              <span>Resume Learning</span>
              <ArrowRight className="h-4 w-4 text-cyan-300" />
            </button>
            <button
              type="button"
              onClick={() => router.push('/library')}
              className="flex items-center justify-between rounded-3xl border border-white/10 bg-slate-950/80 px-5 py-4 text-left text-white transition hover:-translate-y-1 hover:border-cyan-300"
            >
              <span>Open Library</span>
              <ArrowRight className="h-4 w-4 text-cyan-300" />
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-panel rounded-[2rem] border border-white/10 p-6 shadow-soft">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Recent Activity</p>
              <h2 className="mt-2 text-2xl font-semibold text-white">Your latest localized content</h2>
            </div>
            <BookOpen className="h-6 w-6 text-cyan-300" />
          </div>
          <ul className="mt-6 space-y-4">
            {recentActivity.map((item) => (
              <li key={item} className="rounded-3xl border border-white/10 bg-slate-950/80 p-5 text-slate-300 transition hover:bg-slate-900">
                {item}
              </li>
            ))}
          </ul>
        </motion.div>

        <div className="space-y-6">
          <AudioPlayer 
            audioUrl="/api/audio/sample.mp3"
            title="Tamil Vocational Lesson"
            description="Translated learning audio with adaptive pacing and voice clarity."
          />
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-panel rounded-[2rem] border border-white/10 p-6 shadow-soft">
            <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">AI Highlights</p>
            <h3 className="mt-3 text-2xl font-semibold text-white">Localized vocabulary engine</h3>
            <p className="mt-4 text-sm leading-7 text-slate-300">
              Adaptive translation preserves vocational context and local dialects so every learner can understand industry skills clearly.
            </p>
          </motion.div>
        </div>
      </section>
    </PageShell>
  );
}

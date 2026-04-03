'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, CloudUpload, Headphones, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { PageShell } from '../../components/PageShell';
import { StatCard } from '../../components/StatCard';
import { AudioPlayer } from '../../components/AudioPlayer';
import { listenToAuthState, logout } from './Firebase';
import { User } from 'firebase/auth';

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

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState<StatItem[]>(defaultStats);
  const [recentActivity, setRecentActivity] = useState<string[]>(activity);

  // ✅ Firebase Auth instead of NextAuth
  useEffect(() => {
    const unsubscribe = listenToAuthState((firebaseUser: User | null) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        setLoading(false);
      } else {
        setUser(null);
        setLoading(false);
        router.push('/login');
      }
    });

    return () => unsubscribe();
  }, [router]);

  const greetingName = user?.displayName || user?.email || 'User';

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  useEffect(() => {
    async function loadDashboard() {
      try {
        const response = await fetch('/api/dashboard');
        if (!response.ok) return;

        const data = await response.json();

        setStats([
          { label: 'Documents Uploaded', value: String(data.documentsUploaded), accent: 'bg-violet-500/20 text-violet-200', icon: <CloudUpload className="h-5 w-5" /> },
          { label: 'Languages Translated', value: String(data.languagesTranslated), accent: 'bg-cyan-500/20 text-cyan-200', icon: <Sparkles className="h-5 w-5" /> },
          { label: 'Audio Generated', value: String(data.audioGenerated), accent: 'bg-orange-500/20 text-orange-200', icon: <Headphones className="h-5 w-5" /> },
        ]);

        setRecentActivity(data.recentActivity);
      } catch (err) {
        console.error(err);
      }
    }

    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600">
        Loading dashboard...
      </div>
    );
  }

  return (
    <PageShell title="Dashboard" subtitle={`Welcome back, ${greetingName} 👋`}>
      
      {/* Logout Button */}
      <div className="flex justify-end mb-4">
        <button
          onClick={handleLogout}
          className="rounded-xl bg-red-500 px-4 py-2 text-white hover:bg-red-600"
        >
          Logout
        </button>
      </div>

      <section className="grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
        <div className="grid gap-6 md:grid-cols-2">
          {stats.map((card) => (
            <StatCard key={card.label} {...card} />
          ))}
        </div>

        <div className="glass-panel rounded-[2rem] border border-white/10 p-6 shadow-soft">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl text-white">Quick Actions</h2>
          </div>

          <div className="mt-6 grid gap-4">
            <button onClick={() => router.push('/upload')} className="btn">Upload New File <ArrowRight /></button>
            <button onClick={() => router.push('/history')} className="btn">Resume Learning <ArrowRight /></button>
            <button onClick={() => router.push('/library')} className="btn">Open Library <ArrowRight /></button>
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-panel p-6">
          <h2 className="text-white text-xl">Recent Activity</h2>

          <ul className="mt-4 space-y-3">
            {recentActivity.map((item) => (
              <li key={item} className="text-slate-300">{item}</li>
            ))}
          </ul>
        </motion.div>

        <div className="space-y-6">
          <AudioPlayer
            audioUrl="/api/audio/sample.mp3"
            title="Tamil Lesson"
            description="AI generated audio"
          />
        </div>
      </section>
    </PageShell>
  );
}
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

interface ActivityItem {
  id: string;
  action: string;
  timestamp: number;
}

const defaultStats: StatItem[] = [
  { label: 'Documents Uploaded', value: '0', accent: 'bg-violet-500/20 text-violet-200', icon: <CloudUpload className="h-5 w-5" /> },
  { label: 'Languages Translated', value: '0', accent: 'bg-cyan-500/20 text-cyan-200', icon: <Sparkles className="h-5 w-5" /> },
  { label: 'Audio Generated', value: '0', accent: 'bg-orange-500/20 text-orange-200', icon: <Headphones className="h-5 w-5" /> },
];

const defaultActivities: ActivityItem[] = [
  { id: '1', action: 'Welcome to SkillSetu AI!', timestamp: Date.now() },
];

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState<StatItem[]>(defaultStats);
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>(defaultActivities);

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

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  // Function to add new activity
  const addActivity = (action: string) => {
    const newActivity: ActivityItem = {
      id: Date.now().toString(),
      action,
      timestamp: Date.now(),
    };
    setRecentActivity(prev => [newActivity, ...prev.slice(0, 4)]); // Keep only latest 5
  };

  // Function to format relative time
  const formatTimeAgo = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} min ago`;
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    return `${days} day${days > 1 ? 's' : ''} ago`;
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

        // Convert static activities to dynamic format
        const activities = data.recentActivity?.map((item: string, index: number) => ({
          id: `activity-${index}`,
          action: item,
          timestamp: Date.now() - (index * 3600000), // Mock timestamps
        })) || defaultActivities;

        setRecentActivity(activities);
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
    <PageShell title="Dashboard" subtitle="Your personalized learning dashboard">
      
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
            <button
              onClick={() => {
                addActivity('Started uploading a new document');
                router.push('/upload');
              }}
              className="group relative overflow-hidden rounded-xl bg-gradient-to-r from-violet-500/20 to-cyan-500/20 border border-violet-500/30 p-4 text-left transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-violet-500/25"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-violet-500 to-cyan-500 opacity-0 transition-opacity duration-300 group-hover:opacity-20"></div>
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-violet-500/20 p-2">
                    <CloudUpload className="h-5 w-5 text-violet-300" />
                  </div>
                  <span className="font-semibold text-white">Upload New File</span>
                </div>
                <ArrowRight className="h-5 w-5 text-violet-300 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            <button
              onClick={() => {
                addActivity('Resumed learning session');
                router.push('/history');
              }}
              className="group relative overflow-hidden rounded-xl bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 p-4 text-left transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-cyan-500/25"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-blue-500 opacity-0 transition-opacity duration-300 group-hover:opacity-20"></div>
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-cyan-500/20 p-2">
                    <BookOpen className="h-5 w-5 text-cyan-300" />
                  </div>
                  <span className="font-semibold text-white">Resume Learning</span>
                </div>
                <ArrowRight className="h-5 w-5 text-cyan-300 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            <button
              onClick={() => {
                addActivity('Opened document library');
                router.push('/library');
              }}
              className="group relative overflow-hidden rounded-xl bg-gradient-to-r from-orange-500/20 to-pink-500/20 border border-orange-500/30 p-4 text-left transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-orange-500/25"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-orange-500 to-pink-500 opacity-0 transition-opacity duration-300 group-hover:opacity-20"></div>
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-orange-500/20 p-2">
                    <Sparkles className="h-5 w-5 text-orange-300" />
                  </div>
                  <span className="font-semibold text-white">Open Library</span>
                </div>
                <ArrowRight className="h-5 w-5 text-orange-300 transition-transform group-hover:translate-x-1" />
              </div>
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-panel p-6">
          <h2 className="text-white text-xl mb-4">Recent Activity</h2>

          <ul className="space-y-3">
            {recentActivity.map((item) => (
              <li key={item.id} className="flex items-center justify-between rounded-lg bg-slate-800/50 p-3">
                <span className="text-slate-300">{item.action}</span>
                <span className="text-xs text-slate-500">{formatTimeAgo(item.timestamp)}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        <div className="space-y-6">
          {/* Audio player removed from dashboard - moved to upload page */}
        </div>
      </section>
    </PageShell>
  );
}
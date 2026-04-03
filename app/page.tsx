'use client';

import { motion } from 'framer-motion';
import { ArrowRight, Lock, Mail, Globe2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';

const languages = ['English', 'Tamil', 'Hindi'];

export default function HomePage() {
  const router = useRouter();
  const [language, setLanguage] = useState('English');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setLoading(true);

    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password, language }),
    });

    const result = await response.json();
    setLoading(false);

    if (!response.ok) {
      setError(result.error || 'Login failed.');
      return;
    }

    localStorage.setItem('skillsetu_user', JSON.stringify(result.user));
    router.push('/dashboard');
  };

  const handleGoogleSignIn = async () => {
    await signIn('google', { callbackUrl: '/dashboard' });
  };

  return (
    <div className="relative min-h-screen overflow-hidden px-4 py-8 sm:px-6 lg:px-8">
      <div className="absolute inset-0 bg-hero-gradient opacity-60" />
      <div className="relative mx-auto grid max-w-7xl gap-10 xl:grid-cols-[1.2fr_0.9fr]">
        <motion.section
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.9 }}
          className="flex flex-col justify-center gap-8 rounded-[2.5rem] bg-slate-950/80 p-10 shadow-glow backdrop-blur-xl"
        >
          <div className="max-w-xl text-white">
            <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">SkillSetu AI</p>
            <h1 className="mt-4 text-5xl font-semibold sm:text-6xl">Breaking language barriers in skill education</h1>
            <p className="mt-6 text-lg leading-8 text-slate-300">
              Welcome to a futuristic AI workspace for translating vocational learning into native Indian languages with heart and clarity.
            </p>
          </div>
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-violet-500/20 via-slate-950/30 to-orange-400/15 p-8 shadow-soft">
            <div className="absolute -left-14 top-10 h-40 w-40 rounded-full bg-cyan-400/20 blur-3xl" />
            <div className="absolute right-10 top-28 h-28 w-28 rounded-full bg-violet-400/20 blur-3xl" />
            <div className="relative grid gap-6 sm:grid-cols-2">
              <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6 text-white shadow-xl">
                <p className="text-sm uppercase tracking-[0.3em] text-cyan-200">AI + India</p>
                <h2 className="mt-4 text-2xl font-semibold">Smart learning pathways</h2>
                <p className="mt-3 text-sm text-slate-300">Auto-detects context, localizes industry vocabulary, and delivers rural-first course design.</p>
              </div>
              <div className="rounded-[2rem] border border-white/10 bg-white/5 p-6 text-white shadow-xl">
                <p className="text-sm uppercase tracking-[0.3em] text-cyan-200">Language focus</p>
                <h2 className="mt-4 text-2xl font-semibold">Tamil, Hindi, Telugu, Bengali</h2>
                <p className="mt-3 text-sm text-slate-300">From onboarding to assessment, every lesson becomes accessible in local speech and script.</p>
              </div>
            </div>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.15 }}
          className="glass-panel rounded-[2.5rem] border border-white/10 p-8 shadow-soft shadow-slate-900/30 backdrop-blur-xl"
        >
          <div className="mb-8 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Welcome</p>
              <h2 className="mt-2 text-3xl font-semibold text-white">Login to SkillSetu AI</h2>
            </div>
            <div className="rounded-full bg-white/5 px-4 py-2 text-sm text-slate-200">Beginner-friendly</div>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            {error ? <p className="rounded-3xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p> : null}
            <label className="block text-sm text-slate-300">
              Email
              <div className="mt-2 relative rounded-3xl border border-white/10 bg-slate-950/80 px-4 py-3 focus-within:border-cyan-400/80">
                <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-300" />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="hello@skillsetu.ai"
                  className="w-full bg-transparent pl-10 text-white outline-none placeholder:text-slate-500"
                />
              </div>
            </label>
            <label className="block text-sm text-slate-300">
              Password
              <div className="mt-2 relative rounded-3xl border border-white/10 bg-slate-950/80 px-4 py-3 focus-within:border-cyan-400/80">
                <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-300" />
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter password"
                  className="w-full bg-transparent pl-10 text-white outline-none placeholder:text-slate-500"
                />
              </div>
            </label>
            <div>
              <p className="text-sm text-slate-300">Select language</p>
              <div className="mt-3 flex flex-wrap gap-3">
                {languages.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={`rounded-full border px-4 py-2 text-sm transition ${
                      language === lang
                        ? 'border-cyan-300 bg-cyan-400/10 text-white'
                        : 'border-white/10 text-slate-300 hover:border-cyan-300'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="submit"
                disabled={loading}
                className="btn-glow inline-flex items-center justify-center rounded-full px-8 py-4 text-base font-semibold text-white transition hover:shadow-glow disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Logging in…' : 'Login'}
                <ArrowRight className="ml-3 h-5 w-5" />
              </button>
              <button type="button" className="rounded-full border border-white/10 bg-white/5 px-7 py-4 text-sm text-white transition hover:bg-white/10">
                Sign Up
              </button>
            </div>
          </form>

          <div className="mt-8 flex items-center gap-4 text-slate-400">
            <span className="h-px flex-1 bg-white/10" />
            <span className="text-sm">Or continue with</span>
            <span className="h-px flex-1 bg-white/10" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="mt-6 inline-flex w-full items-center justify-center gap-3 rounded-full border border-white/10 bg-slate-950/90 px-5 py-4 text-sm text-white transition hover:border-cyan-300 hover:bg-white/5"
          >
            <Globe2 className="h-5 w-5 text-cyan-300" />
            Continue with Google
          </button>

          <div className="mt-8 rounded-[2rem] border border-white/10 bg-white/5 p-5 text-sm text-slate-300 shadow-soft">
            <p className="font-semibold text-white">Quick note</p>
            <p className="mt-2 leading-6">
              SkillSetu AI is built for rural learners and vocational trainers. Access localized courses, audio lessons, and translation history in one premium experience.
            </p>
          </div>
        </motion.section>
      </div>
    </div>
  );
}

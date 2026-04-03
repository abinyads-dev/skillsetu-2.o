'use client';

import Link from 'next/link';
import { Sidebar } from './Sidebar';
import { ThemeToggle } from './ThemeToggle';

interface PageShellProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}

export function PageShell({ children, title, subtitle }: PageShellProps) {
  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto grid max-w-screen-2xl gap-6 xl:grid-cols-[320px_1fr]">
        <Sidebar />
        <main className="space-y-6">
          <div className="flex flex-col gap-4 rounded-[2rem] border border-white/10 bg-slate-950/70 p-6 shadow-soft backdrop-blur-xl">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">{title}</p>
                <h1 className="mt-2 text-3xl font-semibold text-white sm:text-4xl">{subtitle || 'SkillSetu AI platform'}</h1>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-3">
                <ThemeToggle />
                <Link href="/" className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white transition hover:bg-white/10">
                  Logout
                </Link>
              </div>
            </div>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}

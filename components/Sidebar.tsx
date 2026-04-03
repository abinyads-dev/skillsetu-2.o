'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Home, UploadCloud, Clock3, Settings2, Archive } from 'lucide-react';

const navItems = [
  { label: 'Dashboard', href: '/dashboard', icon: Home },
  { label: 'Upload Document', href: '/upload', icon: UploadCloud },
  { label: 'My Library', href: '/library', icon: Archive },
  { label: 'Translation History', href: '/history', icon: Clock3 },
  { label: 'Expected Solution', href: '/expected', icon: BookOpen },
  { label: 'Testimonials', href: '/testimonials', icon: Settings2 },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden xl:flex xl:w-80 xl:flex-col xl:gap-6 p-6 glass-panel rounded-[2rem] shadow-soft">
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 rounded-3xl bg-gradient-to-br from-violet-500 to-cyan-400 flex items-center justify-center text-white shadow-glow">
          AI
        </div>
        <div>
          <p className="text-sm text-slate-300 uppercase tracking-[0.28em]">SkillSetu AI</p>
          <h2 className="text-xl font-semibold text-white">Localize skills faster</h2>
        </div>
      </div>

      <nav className="flex flex-col gap-2 mt-8">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group flex items-center gap-3 rounded-3xl px-4 py-3 transition-all duration-300 ${
                active ? 'bg-white/10 text-white shadow-soft' : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto rounded-[1.8rem] border border-white/10 bg-white/5 p-4">
        <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Need help?</p>
        <p className="mt-3 text-sm text-slate-200">Try the floating AI assistant for smart guidance.</p>
      </div>
    </aside>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
import { FloatingAssistant } from '../components/FloatingAssistant';
import { Providers } from '../components/Providers';
import { ThemeToggle } from '../components/ThemeToggle';

export const metadata: Metadata = {
  title: 'SkillSetu AI',
  description: 'Breaking language barriers in skill education with AI-powered localization.',
};

const navLinks = [
  { href: '/login', label: 'Login' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/upload', label: 'Upload' },
  { href: '/library', label: 'Library' },
  { href: '/quizzes', label: 'Quizzes' },
  { href: '/history', label: 'History' },
  { href: '/testimonials', label: 'Testimonials' },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <Providers>
          <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/90 backdrop-blur-xl">
            <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-10">
              <Link href="/" className="text-lg font-semibold tracking-tight text-white">
                SkillSetu AI
              </Link>
              <nav className="hidden flex-wrap items-center gap-3 md:flex">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="rounded-full px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/10 hover:text-white"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
              <div className="flex items-center gap-3">
                <ThemeToggle />
                <Link
                  href="/upload"
                  className="rounded-full bg-cyan-500/15 px-4 py-2 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
                >
                  Upload document
                </Link>
              </div>
            </div>
          </header>
          {children}
          <FloatingAssistant />
        </Providers>
      </body>
    </html>
  );
}

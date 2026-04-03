'use client';

import { PageShell } from '../../components/PageShell';

const reviews = [
  {
    avatar: 'SM',
    name: 'Meena',
    role: 'Rural Student',
    quote: 'SkillSetu AI turned my training notes into easy Tamil lessons that I could follow every day.',
  },
  {
    avatar: 'AR',
    name: 'Arun',
    role: 'Trainer',
    quote: 'The localization engine saves hours and makes my vocational classes feel native and relevant.',
  },
  {
    avatar: 'NG',
    name: 'Nisha',
    role: 'NGO Partner',
    quote: 'A beautiful interface that helps our communities learn faster and with confidence.',
  },
  {
    avatar: 'GR',
    name: 'Raghav',
    role: 'Government Official',
    quote: 'This platform can scale language-inclusive skill training across states.',
  },
];

export default function TestimonialsPage() {
  return (
    <PageShell title="What People Say" subtitle="What people say about SkillSetu AI">
      <div className="grid gap-6 xl:grid-cols-2">
        {reviews.map((item) => (
          <div key={item.name} className="glass-panel rounded-[2rem] border border-white/10 p-6 shadow-soft transition hover:-translate-y-1">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-500 to-cyan-400 text-lg font-semibold text-white shadow-glow">
                {item.avatar}
              </div>
              <div>
                <p className="text-lg font-semibold text-white">{item.name}</p>
                <p className="text-sm text-slate-400">{item.role}</p>
              </div>
            </div>
            <p className="mt-6 text-sm leading-7 text-slate-300">“{item.quote}”</p>
          </div>
        ))}
      </div>
    </PageShell>
  );
}

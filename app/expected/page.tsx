'use client';

import { ShieldCheck, Globe2, Activity, Layers, ServerCog } from 'lucide-react';
import { PageShell } from '../../components/PageShell';
import { FeatureCard } from '../../components/FeatureCard';

const features = [
  { title: 'AI translation engine', hint: '22 Indian languages with contextual accuracy.', icon: <Globe2 className="h-6 w-6" /> },
  { title: 'Domain vocabulary engine', hint: 'Preserves trade-specific terminology.', icon: <Activity className="h-6 w-6" /> },
  { title: 'Cultural adaptation system', hint: 'Local tone, examples and values for learners.', icon: <ShieldCheck className="h-6 w-6" /> },
  { title: 'Multi-format processing', hint: 'PDF, DOCX, TXT, audio and structured course flows.', icon: <Layers className="h-6 w-6" /> },
  { title: 'Scalable architecture', hint: 'Built for thousands of classrooms and training centers.', icon: <ServerCog className="h-6 w-6" /> },
];

export default function ExpectedPage() {
  return (
    <PageShell title="Expected Solution" subtitle="What judges need to know">
      <section className="grid gap-6 xl:grid-cols-2">
        {features.map((card) => (
          <FeatureCard key={card.title} title={card.title} hint={card.hint} icon={card.icon} />
        ))}
      </section>
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="glass-panel rounded-[2rem] border border-white/10 p-6 shadow-soft">
          <h3 className="text-xl font-semibold text-white">API Integrations</h3>
          <p className="mt-4 text-sm leading-7 text-slate-300">Connects with NCVET, MSDE and training management systems for accreditation and course updates.</p>
        </div>
        <div className="glass-panel rounded-[2rem] border border-white/10 p-6 shadow-soft">
          <h3 className="text-xl font-semibold text-white">Accessibility First</h3>
          <p className="mt-4 text-sm leading-7 text-slate-300">Voice commands, screen-reader friendly navigation, and readable cards for all learners.</p>
        </div>
        <div className="glass-panel rounded-[2rem] border border-white/10 p-6 shadow-soft">
          <h3 className="text-xl font-semibold text-white">Future-ready UI</h3>
          <p className="mt-4 text-sm leading-7 text-slate-300">A polished experience designed for investors, rural users, and education partners.</p>
        </div>
      </div>
    </PageShell>
  );
}

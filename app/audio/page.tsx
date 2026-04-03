'use client';

import { Mic, Volume2 } from 'lucide-react';
import { PageShell } from '../../components/PageShell';
import { AudioPlayer } from '../../components/AudioPlayer';

export default function AudioPage() {
  return (
    <PageShell title="Audio Output" subtitle="Hear translated lessons for learners">
      <section className="grid gap-6 lg:grid-cols-[0.9fr_0.7fr]">
        <AudioPlayer 
          audioUrl="/api/audio/sample.mp3"
          title="Tamil Vocational Lesson"
          description="Translated learning audio with adaptive pacing and voice clarity."
        />
        <div className="glass-panel rounded-[2rem] border border-white/10 p-6 shadow-soft">
          <div className="flex items-center gap-3">
            <div className="rounded-3xl bg-cyan-500/10 p-3 text-cyan-300">
              <Mic className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Voice Commands</p>
              <h2 className="mt-2 text-2xl font-semibold text-white">Say “Next Lesson”</h2>
            </div>
          </div>
          <p className="mt-5 text-sm leading-7 text-slate-300">
            The interface is optimized for hands-free learning with auditory feedback and clear playback controls.
          </p>
          <div className="mt-6 grid gap-4">
            <div className="rounded-[1.8rem] border border-white/10 bg-slate-950/80 p-4">
              <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Language label</p>
              <p className="mt-2 text-lg font-semibold text-white">Tamil audio lesson</p>
            </div>
            <div className="rounded-[1.8rem] border border-white/10 bg-slate-950/80 p-4">
              <div className="flex items-center gap-3 text-slate-300">
                <Volume2 className="h-5 w-5 text-cyan-300" />
                <span>Animated waveform while playing</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}

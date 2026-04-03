'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface FeatureCardProps {
  title: string;
  hint: string;
  icon: ReactNode;
}

export function FeatureCard({ title, hint, icon }: FeatureCardProps) {
  return (
    <motion.div
      whileHover={{ y: -8 }}
      className="glass-panel rounded-[2rem] border border-white/10 p-6 shadow-soft"
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-white/10 text-cyan-200">{icon}</div>
      <h3 className="mt-5 text-xl font-semibold text-white">{title}</h3>
      <p className="mt-3 text-sm leading-6 text-slate-300">{hint}</p>
    </motion.div>
  );
}

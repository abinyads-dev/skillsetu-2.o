'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { getGroupedLanguages, INDIAN_LANGUAGES } from '@/lib/languages';

interface LanguageSelectorProps {
  value: string;
  onChange: (language: string) => void;
  label?: string;
}

export function LanguageSelector({
  value,
  onChange,
  label = 'Language',
}: LanguageSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const groupedLanguages = getGroupedLanguages();

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-slate-300 mb-2">
        {label}
      </label>

      <div className="relative group/dropdown">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-full text-left rounded-lg border border-white/10 bg-slate-800 px-3 py-2 text-white hover:border-white/20 transition flex items-center justify-between"
        >
          <span>
            {INDIAN_LANGUAGES.find((l) => l.name === value)?.nativeName &&
              `${value} (${INDIAN_LANGUAGES.find((l) => l.name === value)?.nativeName})`}
            {!INDIAN_LANGUAGES.find((l) => l.name === value)?.nativeName && value}
          </span>
          <ChevronDown className={`h-4 w-4 transition ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && (
          <div className="absolute top-full left-0 right-0 mt-1 rounded-lg bg-slate-900 border border-white/10 shadow-lg z-50 max-h-96 overflow-y-auto">
            {groupedLanguages.map((group, idx) => (
              <div key={idx}>
                {/* Group Header */}
                <div className="px-3 py-2 bg-slate-800/50 border-b border-white/10 sticky top-0">
                  <p className="text-xs font-semibold text-cyan-300">
                    {group.emoji} {group.group}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">{group.description}</p>
                </div>

                {/* Languages in Group */}
                {group.languages.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => {
                      onChange(lang.name);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 hover:bg-slate-800/70 transition border-b border-white/5 last:border-b-0 ${
                      value === lang.name ? 'bg-slate-800 border-l-2 border-l-cyan-500' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-white">{lang.name}</p>
                        <p className="text-xs text-slate-400">{lang.nativeName}</p>
                      </div>
                      {value === lang.name && (
                        <div className="w-2 h-2 bg-cyan-400 rounded-full" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Close dropdown when clicking outside */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}

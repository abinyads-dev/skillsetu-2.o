'use client';

import QuestionCard from './QuestionCard';

interface ResultItem {
  question: string;
  selectedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  options: string[];
}

interface ResultScreenProps {
  score: number;
  total: number;
  correctAnswers: number;
  passed: boolean;
  results: ResultItem[];
  onRetry: () => void;
}

export default function ResultScreen({
  score,
  total,
  correctAnswers,
  passed,
  results,
  onRetry,
}: ResultScreenProps) {
  return (
    <div className="rounded-[2rem] border border-white/10 bg-slate-950/80 p-6 shadow-soft">
      <div className="mb-6 rounded-3xl border border-white/10 bg-slate-900/80 p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Result</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">{score}%</h2>
            <p className="text-slate-400">{correctAnswers} out of {total} correct</p>
          </div>
          <div className={`rounded-3xl px-4 py-3 text-sm font-semibold ${passed ? 'bg-emerald-500/10 text-emerald-200' : 'bg-rose-500/10 text-rose-200'}`}>
            {passed ? 'Passed' : 'Needs Improvement'}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3 text-slate-300 text-sm">
          <span className="rounded-2xl bg-slate-900/70 px-4 py-2">Correct: {correctAnswers}</span>
          <span className="rounded-2xl bg-slate-900/70 px-4 py-2">Incorrect: {total - correctAnswers}</span>
          <span className="rounded-2xl bg-slate-900/70 px-4 py-2">Total Questions: {total}</span>
        </div>
      </div>

      <div className="space-y-6">
        {results.map((item, index) => (
          <QuestionCard
            key={index}
            question={item.question}
            options={item.options}
            questionNumber={index + 1}
            selectedAnswer={item.selectedAnswer}
            onSelect={() => undefined}
            disabled
            reviewMode
            correctAnswer={item.correctAnswer}
            isCorrect={item.isCorrect}
          />
        ))}
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center rounded-2xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-600"
        >
          Retry Quiz
        </button>
      </div>
    </div>
  );
}

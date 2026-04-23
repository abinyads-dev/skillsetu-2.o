'use client';

interface QuestionCardProps {
  question: string;
  options: string[];
  questionNumber: number;
  selectedAnswer: string | null;
  onSelect: (option: string) => void;
  disabled?: boolean;
  reviewMode?: boolean;
  correctAnswer?: string;
  isCorrect?: boolean;
}

export default function QuestionCard({
  question,
  options,
  questionNumber,
  selectedAnswer,
  onSelect,
  disabled = false,
  reviewMode = false,
  correctAnswer,
  isCorrect,
}: QuestionCardProps) {
  return (
    <div className="rounded-[1.5rem] border border-white/10 bg-slate-950/70 p-5 shadow-soft">
      <div className="mb-4 flex items-center justify-between gap-4">
        <span className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">
          Question {questionNumber}
        </span>
        {reviewMode && (
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${isCorrect ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>
            {isCorrect ? 'Correct' : 'Incorrect'}
          </span>
        )}
      </div>

      <p className="mb-5 text-base leading-7 text-slate-100">{question}</p>

      <div className="space-y-3">
        {options.map((option) => {
          const isSelected = selectedAnswer === option;
          const isCorrectAnswer = reviewMode && option === correctAnswer;
          const optionClasses = reviewMode
            ? isCorrectAnswer
              ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-100'
              : isSelected
              ? 'border-rose-400/40 bg-rose-500/10 text-rose-100'
              : 'border-white/10 bg-slate-900 text-slate-200'
            : isSelected
            ? 'border-cyan-400/60 bg-cyan-500/10 text-cyan-100'
            : 'border-white/10 bg-slate-900 text-slate-200';

          return (
            <button
              key={option}
              type="button"
              onClick={() => onSelect(option)}
              disabled={disabled}
              className={`w-full rounded-2xl border px-4 py-3 text-left transition ${optionClasses} ${disabled ? 'cursor-not-allowed opacity-80' : 'hover:border-cyan-300/70 hover:bg-slate-800'}`}
            >
              <div className="flex items-center justify-between gap-3">
                <span>{option}</span>
                {reviewMode && isSelected && (
                  <span className="text-xs uppercase tracking-[0.2em] text-slate-300">Your answer</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

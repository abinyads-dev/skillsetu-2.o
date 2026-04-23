'use client';

import { useEffect, useState } from 'react';
import { Loader, Zap, AlertCircle, CheckCircle2 } from 'lucide-react';

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
}

interface QuizGeneratorDisplayProps {
  documentId: string;
  documentTitle: string;
  language: string;
  onClose?: () => void;
}

export function QuizGeneratorDisplay({
  documentId,
  documentTitle,
  language,
  onClose,
}: QuizGeneratorDisplayProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  // Initial quiz generation
  useEffect(() => {
    generateQuiz();
  }, [documentId]);

  const generateQuiz = async () => {
    setLoading(true);
    setError('');
    const normalizedDocumentId = String(documentId ?? '').trim();
    if (!normalizedDocumentId) {
      setError('Invalid document ID. Please refresh and try again.');
      setLoading(false);
      return;
    }
    try {
      const response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId: normalizedDocumentId,
          numQuestions: 3,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to generate quiz');
      }

      const data = await response.json();
      if (data.success && data.questions) {
        setQuestions(data.questions);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate quiz');
      console.error('Quiz generation error:', err);
    } finally {
      setLoading(false);
    }
  };

  const generateMoreQuestions = async () => {
    setLoadingMore(true);
    setError('');
    try {
      const existingQuestionTexts = questions.map((q) => q.question);
      const normalizedDocumentId = String(documentId ?? '').trim();
      if (!normalizedDocumentId) {
        throw new Error('Invalid document ID. Please refresh and try again.');
      }
      const response = await fetch('/api/generate-more', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId: normalizedDocumentId,
          existingQuestions: existingQuestionTexts,
          numQuestions: 2,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to generate more questions');
      }

      const data = await response.json();
      if (data.success && data.questions) {
        setQuestions((prev) => [...prev, ...data.questions]);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate more questions');
      console.error('Generate more error:', err);
    } finally {
      setLoadingMore(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-lg border border-slate-700 bg-slate-900/50 p-8">
        <div className="flex flex-col items-center justify-center gap-4">
          <Loader className="h-8 w-8 animate-spin text-orange-500" />
          <p className="text-center text-slate-300">Generating quiz questions from {documentTitle}...</p>
          <p className="text-sm text-slate-400">This may take a moment as we analyze the content</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 rounded-lg border border-slate-700 bg-slate-900/50 p-6">
      {/* Header */}
      <div className="border-b border-slate-700 pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white">Generated Quiz</h3>
            <p className="mt-1 text-sm text-slate-400">
              {documentTitle} • {language} • {questions.length} questions
            </p>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="text-slate-400 transition hover:text-white"
              aria-label="Close quiz"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex gap-3 rounded-lg border border-red-500/50 bg-red-500/10 p-4">
          <AlertCircle className="h-5 w-5 flex-shrink-0 text-red-500" />
          <div className="text-sm text-red-400">{error}</div>
        </div>
      )}

      {/* Questions */}
      {questions.length > 0 ? (
        <div className="space-y-6">
          {questions.map((question, index) => (
            <div key={index} className="space-y-3 border-l-4 border-orange-500 bg-slate-800/50 p-4">
              {/* Question Number and Text */}
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-orange-500">
                  Question {index + 1}
                </p>
                <p className="text-base text-white">{question.question}</p>
              </div>

              {/* Options */}
              <div className="space-y-2 pt-2">
                {question.options.map((option, optionIndex) => {
                  const isCorrect = option === question.correctAnswer;
                  return (
                    <div
                      key={optionIndex}
                      className={`flex gap-3 rounded-lg border p-3 transition ${
                        isCorrect
                          ? 'border-green-500/50 bg-green-500/10'
                          : 'border-slate-700 bg-slate-800/50'
                      }`}
                    >
                      <div className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border border-slate-500 text-xs">
                        {String.fromCharCode(65 + optionIndex)}
                      </div>
                      <div className="flex flex-1 items-center justify-between">
                        <span className={isCorrect ? 'text-green-400' : 'text-slate-300'}>
                          {option}
                        </span>
                        {isCorrect && (
                          <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-green-500" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-6 text-center">
          <p className="text-slate-400">No questions generated yet</p>
        </div>
      )}

      {/* Generate More Button */}
      <div className="flex gap-3 border-t border-slate-700 pt-6">
        <button
          onClick={generateMoreQuestions}
          disabled={loadingMore || questions.length === 0}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-orange-500 to-pink-500 px-4 py-3 font-medium text-white transition hover:-translate-y-1 hover:shadow-glow disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loadingMore ? (
            <>
              <Loader className="h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Zap className="h-4 w-4" />
              Generate More Questions
            </>
          )}
        </button>
        {onClose && (
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-600 px-4 py-3 font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Done
          </button>
        )}
      </div>
    </div>
  );
}

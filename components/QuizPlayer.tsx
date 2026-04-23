'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Shuffle, Square } from 'lucide-react';
import QuestionCard from './QuestionCard';
import ResultScreen from './ResultScreen';

interface QuizQuestion {
  question: string;
  options: string[];
  originalIndex: number;
}

interface QuizData {
  id: string;
  title: string;
  language: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questions: QuizQuestion[];
}

interface SubmissionAnswer {
  questionIndex: number;
  selectedAnswer: string;
}

interface QuizPlayerProps {
  quizId: string;
}

function shuffleArray<T>(array: T[]) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function QuizPlayer({ quizId }: QuizPlayerProps) {
  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [sourceQuestions, setSourceQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<(string | null)[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [showAllQuestions, setShowAllQuestions] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [score, setScore] = useState(0);
  const [passed, setPassed] = useState(false);
  const [randomize, setRandomize] = useState(true);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timerActive, setTimerActive] = useState(false);

  const buildQuizQuestions = (questions: QuizQuestion[], randomizeOrder: boolean) => {
    const normalized = questions.map((item) => ({
      question: item.question,
      options: randomizeOrder ? shuffleArray(item.options) : item.options,
      originalIndex: item.originalIndex,
    }));

    return randomizeOrder ? shuffleArray(normalized) : normalized;
  };

  const activeQuestions = useMemo(() => {
    if (!quiz) {
      return [] as QuizQuestion[];
    }
    return quiz.questions;
  }, [quiz]);

  const startTimer = () => {
    setTimeLeft(30);
    setTimerActive(true);
  };

  const stopTimer = () => {
    setTimerActive(false);
    setTimeLeft(0);
  };

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timerActive && timeLeft > 0 && !isSubmitted) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            // Time's up - auto advance to next question
            if (currentQuestionIndex < activeQuestions.length - 1) {
              setCurrentQuestionIndex((prev) => prev + 1);
              return 30; // Reset timer for next question
            } else {
              // Last question - auto-submit quiz
              setIsSubmitted(true);
              setTimerActive(false);
              return 0;
            }
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerActive, timeLeft, currentQuestionIndex, activeQuestions.length, isSubmitted]);

  const fetchQuiz = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/quiz/${quizId}`);
      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload.error || 'Could not load quiz');
      }

      const data = await response.json();
      const rawQuestions = data.questions.map((item: any, index: number) => ({
        question: item.question,
        options: item.options,
        originalIndex: index,
      }));

      setSourceQuestions(rawQuestions);
      setQuiz({
        id: data.id,
        title: data.title,
        language: data.language,
        difficulty: data.difficulty,
        questions: buildQuizQuestions(rawQuestions, randomize),
      });
      setSelectedAnswers(Array(rawQuestions.length).fill(null));
      setCurrentQuestionIndex(0);
      setIsSubmitted(false);
      setResults([]);
      setScore(0);
      setPassed(false);
      startTimer();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to load quiz');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuiz();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizId]);

  const allAnswered = selectedAnswers.length > 0 && selectedAnswers.every((answer) => answer !== null);

  const handleSelectAnswer = (questionIndex: number, option: string) => {
    setSelectedAnswers((prev) => {
      const updated = [...prev];
      updated[questionIndex] = option;
      return updated;
    });
  };

  const handleSubmit = async () => {
    if (!quiz) {
      return;
    }
    if (!allAnswered) {
      setError('Please answer all questions before submitting.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const answers: SubmissionAnswer[] = activeQuestions.map((question, index) => ({
        questionIndex: question.originalIndex,
        selectedAnswer: selectedAnswers[index] ?? '',
      }));

      const response = await fetch('/api/submit-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quizId: quiz.id, answers }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || 'Failed to submit quiz');
      }

      setResults(payload.results);
      setScore(payload.score);
      setPassed(payload.passed);
      setIsSubmitted(true);
      stopTimer();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  // Auto-submit when timer expires and quiz is marked as submitted
  useEffect(() => {
    if (isSubmitted && !results.length && allAnswered && quiz) {
      handleSubmit();
    }
  }, [isSubmitted, results.length, allAnswered, quiz]);

  const currentQuestion = activeQuestions[currentQuestionIndex];

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center text-slate-300">Loading quiz...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-[2rem] border border-red-500/20 bg-slate-950/80 p-8 text-slate-100 shadow-soft">
        <p className="text-lg font-semibold text-red-300">Unable to load quiz</p>
        <p className="mt-3 text-slate-400">{error}</p>
        <button
          type="button"
          onClick={fetchQuiz}
          className="mt-6 rounded-2xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-cyan-600"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!quiz) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="rounded-[2rem] border border-white/10 bg-slate-950/80 p-6 shadow-soft">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-cyan-300">{quiz.language} Quiz</p>
            <h1 className="mt-2 text-3xl font-semibold text-white">{quiz.title}</h1>
            <p className="mt-2 text-slate-400">{quiz.questions.length} questions · Difficulty: {quiz.difficulty}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setRandomize((value) => {
                  const nextValue = !value;
                  if (sourceQuestions.length > 0) {
                    setQuiz((prev) =>
                      prev
                        ? {
                            ...prev,
                            questions: buildQuizQuestions(sourceQuestions, nextValue),
                          }
                        : prev
                    );
                    setSelectedAnswers(Array(sourceQuestions.length).fill(null));
                    setCurrentQuestionIndex(0);
                    setIsSubmitted(false);
                    setResults([]);
                  }
                  return nextValue;
                });
              }}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/70 px-4 py-2 text-sm text-slate-200 transition hover:border-cyan-300/50 hover:text-cyan-200"
            >
              <Shuffle className="h-4 w-4" />
              {randomize ? 'Randomized' : 'Fixed order'}
            </button>

            <button
              type="button"
              onClick={() => {
                if (timerActive) {
                  stopTimer();
                } else {
                  startTimer();
                }
              }}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/70 px-4 py-2 text-sm text-slate-200 transition hover:border-cyan-300/50 hover:text-cyan-200"
            >
              <Square className="h-4 w-4" />
              {timerActive ? 'Stop Timer' : 'Start Timer'}
            </button>

            <button
              type="button"
              onClick={() => setShowAllQuestions((value) => !value)}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/70 px-4 py-2 text-sm text-slate-200 transition hover:border-cyan-300/50 hover:text-cyan-200"
            >
              <Square className="h-4 w-4" />
              {showAllQuestions ? 'Show one question' : 'Show all questions'}
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-[2rem] border border-white/10 bg-slate-950/80 p-6 shadow-soft">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-slate-400">Progress</p>
            <p className="mt-1 text-lg text-white">Question {Math.min(currentQuestionIndex + 1, quiz.questions.length)} of {quiz.questions.length}</p>
          </div>

          <div className="flex items-center gap-4">
            {timerActive && !isSubmitted && (
              <div className="text-center">
                <p className="text-sm text-slate-400">Time Left</p>
                <p className={`mt-1 text-lg font-semibold ${timeLeft <= 10 ? 'text-red-400' : 'text-cyan-400'}`}>
                  {timeLeft}s
                </p>
              </div>
            )}

            <div className="h-3 w-32 overflow-hidden rounded-full bg-slate-900/80">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 transition-all"
                style={{ width: `${((currentQuestionIndex + 1) / quiz.questions.length) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {showAllQuestions ? (
          <div className="space-y-6">
            {activeQuestions.map((question, index) => (
              <QuestionCard
                key={question.question}
                questionNumber={index + 1}
                question={question.question}
                options={question.options}
                selectedAnswer={selectedAnswers[index]}
                onSelect={(option) => handleSelectAnswer(index, option)}
                disabled={isSubmitted}
              />
            ))}
          </div>
        ) : (
          currentQuestion && (
            <div className="transition-opacity duration-300 ease-in-out" key={currentQuestionIndex}>
              <QuestionCard
                questionNumber={currentQuestionIndex + 1}
                question={currentQuestion.question}
                options={currentQuestion.options}
                selectedAnswer={selectedAnswers[currentQuestionIndex]}
                onSelect={(option) => handleSelectAnswer(currentQuestionIndex, option)}
                disabled={isSubmitted}
              />
            </div>
          )
        )}

        {!isSubmitted && (
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setCurrentQuestionIndex((prev) => Math.max(prev - 1, 0));
                  if (timerActive) setTimeLeft(30); // Reset timer when going back
                }}
                disabled={currentQuestionIndex === 0}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-3 text-sm text-slate-200 transition disabled:opacity-50 disabled:cursor-not-allowed hover:border-cyan-300/50"
              >
                <ArrowLeft className="h-4 w-4" />
                Previous
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentQuestionIndex((prev) => Math.min(prev + 1, quiz.questions.length - 1));
                  if (timerActive) setTimeLeft(30); // Reset timer for next question
                }}
                disabled={currentQuestionIndex === quiz.questions.length - 1}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-3 text-sm text-slate-200 transition disabled:opacity-50 disabled:cursor-not-allowed hover:border-cyan-300/50"
              >
                Next
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={!allAnswered || submitting}
              className="inline-flex items-center justify-center rounded-2xl bg-cyan-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-cyan-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Submitting...' : 'Submit Quiz'}
            </button>
          </div>
        )}

        {error && !isSubmitted && (
          <p className="mt-4 text-sm text-rose-300">{error}</p>
        )}
      </div>

      {isSubmitted && (
        <ResultScreen
          score={score}
          total={results.length}
          correctAnswers={results.filter((item) => item.isCorrect).length}
          passed={passed}
          results={results}
          onRetry={fetchQuiz}
        />
      )}
    </div>
  );
}

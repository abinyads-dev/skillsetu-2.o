'use client';

import { useState } from 'react';
import { Plus, Trash2, Save, Edit3, Check, X } from 'lucide-react';

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
}

interface QuizPreviewProps {
  questions: QuizQuestion[];
  documentTitle: string;
  language: string;
  onSave: (quizData: { title: string; questions: QuizQuestion[]; difficulty: string }) => Promise<void>;
  onClose: () => void;
  isLoading?: boolean;
}

export default function QuizPreview({
  questions: initialQuestions,
  documentTitle,
  language,
  onSave,
  onClose,
  isLoading = false,
}: QuizPreviewProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>(initialQuestions);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [quizTitle, setQuizTitle] = useState(`${documentTitle} - Quiz`);
  const [difficulty, setDifficulty] = useState('medium');
  const [saving, setSaving] = useState(false);

  const handleEditQuestion = (index: number, field: keyof QuizQuestion, value: string | string[]) => {
    const updatedQuestions = [...questions];
    (updatedQuestions[index] as any)[field] = value;
    setQuestions(updatedQuestions);
  };

  const handleDeleteQuestion = (index: number) => {
    if (questions.length <= 3) {
      alert('Quiz must have at least 3 questions');
      return;
    }
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const handleAddQuestion = () => {
    const newQuestion: QuizQuestion = {
      question: 'New question?',
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      correctAnswer: 'Option A',
    };
    setQuestions([...questions, newQuestion]);
    setEditingIndex(questions.length);
  };

  const handleSave = async () => {
    // Validate all questions
    for (const question of questions) {
      if (!question.question.trim()) {
        alert('All questions must have text');
        return;
      }
      if (question.options.length !== 4) {
        alert('All questions must have exactly 4 options');
        return;
      }
      if (!question.correctAnswer.trim()) {
        alert('All questions must have a correct answer');
        return;
      }
      if (!question.options.includes(question.correctAnswer)) {
        alert('Correct answer must be one of the options');
        return;
      }
    }

    setSaving(true);
    try {
      await onSave({
        title: quizTitle,
        questions,
        difficulty,
      });
      alert('Quiz saved successfully!');
      onClose();
    } catch (error) {
      alert('Failed to save quiz. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 rounded-[2rem] border border-white/10 max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header - Fixed */}
        <div className="flex-shrink-0 p-6 border-b border-white/10">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-white">Quiz Preview</h2>
              <p className="text-slate-400 mt-1">
                {documentTitle} • {language} • {questions.length} questions
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white transition"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Quiz Title
              </label>
              <input
                type="text"
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-3 py-2 text-white placeholder:text-slate-500"
                placeholder="Enter quiz title"
              />
            </div>
            <div className="sm:min-w-[150px]">
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-slate-800 px-3 py-2 text-white"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">
            {questions.map((question, index) => (
              <div key={index} className="border border-white/10 rounded-lg p-4">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-cyan-300 font-semibold">Q{index + 1}.</span>
                      {editingIndex === index ? (
                        <input
                          type="text"
                          value={question.question}
                          onChange={(e) => handleEditQuestion(index, 'question', e.target.value)}
                          className="flex-1 rounded border border-white/10 bg-slate-800 px-2 py-1 text-white text-sm"
                        />
                      ) : (
                        <span className="text-white">{question.question}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditingIndex(editingIndex === index ? null : index)}
                      className="text-slate-400 hover:text-cyan-300 transition"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteQuestion(index)}
                      className="text-slate-400 hover:text-red-400 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {question.options.map((option, optionIndex) => (
                    <div key={optionIndex} className="flex items-center gap-3">
                      <input
                        type="radio"
                        name={`question-${index}`}
                        checked={question.correctAnswer === option}
                        onChange={() => handleEditQuestion(index, 'correctAnswer', option)}
                        className="text-cyan-300"
                      />
                      {editingIndex === index ? (
                        <input
                          type="text"
                          value={option}
                          onChange={(e) => {
                            const newOptions = [...question.options];
                            newOptions[optionIndex] = e.target.value;
                            handleEditQuestion(index, 'options', newOptions);
                          }}
                          className="flex-1 rounded border border-white/10 bg-slate-800 px-2 py-1 text-white text-sm"
                        />
                      ) : (
                        <span className={`flex-1 ${question.correctAnswer === option ? 'text-green-300 font-semibold' : 'text-slate-300'}`}>
                          {option}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={handleAddQuestion}
            className="mt-6 w-full flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-white/20 py-3 text-slate-400 hover:border-cyan-300/50 hover:text-cyan-300 transition"
          >
            <Plus className="h-4 w-4" />
            Add Question
          </button>
        </div>

        {/* Footer - Fixed / Sticky */}
        <div className="flex-shrink-0 p-6 border-t border-white/10 bg-slate-900/50">
          <div className="flex justify-end gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-slate-300 hover:text-white transition"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving || isLoading}
              className="flex items-center gap-2 rounded-lg bg-cyan-500 px-6 py-2 text-white font-medium hover:bg-cyan-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="h-4 w-4" />
              {saving || isLoading ? 'Saving...' : 'Save Quiz'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
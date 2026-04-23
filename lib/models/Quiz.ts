import mongoose from 'mongoose';

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
}

export interface Quiz {
  _id?: string;
  documentId: string;
  title: string;
  language: string;
  questions: QuizQuestion[];
  difficulty: 'easy' | 'medium' | 'hard';
  createdAt: Date;
  updatedAt: Date;
}

const QuizQuestionSchema = new mongoose.Schema({
  question: {
    type: String,
    required: true,
    trim: true,
  },
  options: [{
    type: String,
    required: true,
    trim: true,
  }],
  correctAnswer: {
    type: String,
    required: true,
    trim: true,
  },
}, { _id: false });

const QuizSchema = new mongoose.Schema({
  documentId: {
    type: String,
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  language: {
    type: String,
    required: true,
    trim: true,
  },
  questions: [QuizQuestionSchema],
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium',
  },
}, {
  timestamps: true,
});

// Prevent duplicate quizzes for the same document
QuizSchema.index({ documentId: 1 }, { unique: false });

export default mongoose.models.Quiz || mongoose.model<Quiz>('Quiz', QuizSchema);
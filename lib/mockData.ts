// Mock database for quizzes when MongoDB is not available
interface MockQuiz {
  _id: string;
  id: string;
  title: string;
  language: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questions: Array<{
    question: string;
    options: string[];
    correctAnswer: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

// In-memory quiz storage
let mockQuizzes: MockQuiz[] = [
  {
    _id: '1',
    id: '1',
    title: 'General Knowledge Quiz',
    language: 'English',
    difficulty: 'easy',
    questions: [
      {
        question: 'What is the capital of France?',
        options: ['London', 'Berlin', 'Paris', 'Madrid'],
        correctAnswer: 'Paris',
      },
      {
        question: 'Which planet is known as the Red Planet?',
        options: ['Venus', 'Mars', 'Jupiter', 'Saturn'],
        correctAnswer: 'Mars',
      },
      {
        question: 'What is 2 + 2?',
        options: ['3', '4', '5', '6'],
        correctAnswer: '4',
      },
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    _id: '2',
    id: '2',
    title: 'Science Basics',
    language: 'English',
    difficulty: 'medium',
    questions: [
      {
        question: 'What is the chemical symbol for Gold?',
        options: ['Go', 'Au', 'Gd', 'Gl'],
        correctAnswer: 'Au',
      },
      {
        question: 'What is the speed of light?',
        options: ['300,000 km/s', '150,000 km/s', '500,000 km/s', '100,000 km/s'],
        correctAnswer: '300,000 km/s',
      },
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

export async function getMockQuizzes() {
  return mockQuizzes;
}

export async function getMockQuizById(id: string) {
  return mockQuizzes.find(q => q.id === id || q._id === id);
}

export async function createMockQuiz(quiz: Omit<MockQuiz, '_id' | 'createdAt' | 'updatedAt'>) {
  const newQuiz: MockQuiz = {
    ...quiz,
    _id: String(Date.now()),
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  mockQuizzes.push(newQuiz);
  return newQuiz;
}

export function getCachedQuizzes() {
  return mockQuizzes;
}

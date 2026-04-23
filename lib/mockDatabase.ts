/**
 * Mock In-Memory Database for Quiz Data
 * This provides a local fallback when MongoDB is unavailable
 */

interface Quiz {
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

class MockDatabase {
  private quizzes: Map<string, Quiz> = new Map();
  private counter = 1;

  // Create a quiz
  async createQuiz(data: Omit<Quiz, '_id' | 'id' | 'createdAt' | 'updatedAt'>): Promise<Quiz> {
    const id = `quiz_${Date.now()}_${this.counter++}`;
    const quiz: Quiz = {
      _id: id,
      id,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.quizzes.set(id, quiz);
    return quiz;
  }

  // Get all quizzes
  async getAllQuizzes(): Promise<Quiz[]> {
    return Array.from(this.quizzes.values());
  }

  // Get quiz by ID
  async getQuizById(id: string): Promise<Quiz | null> {
    return this.quizzes.get(id) || null;
  }

  // Update quiz
  async updateQuiz(id: string, updates: Partial<Quiz>): Promise<Quiz | null> {
    const quiz = this.quizzes.get(id);
    if (!quiz) return null;
    
    const updated = {
      ...quiz,
      ...updates,
      updatedAt: new Date(),
    };
    this.quizzes.set(id, updated);
    return updated;
  }

  // Delete quiz
  async deleteQuiz(id: string): Promise<boolean> {
    return this.quizzes.delete(id);
  }

  // Add sample quizzes
  addSampleQuizzes() {
    const sampleQuizzes = [
      {
        title: 'JavaScript Basics',
        language: 'EN',
        difficulty: 'easy' as const,
        questions: [
          {
            question: 'What is the correct way to declare a variable in JavaScript?',
            options: ['var x = 5;', 'variable x = 5;', 'v x = 5;', 'declare x = 5;'],
            correctAnswer: 'var x = 5;',
          },
          {
            question: 'Which of the following is a falsy value in JavaScript?',
            options: ['1', '0', '"hello"', 'true'],
            correctAnswer: '0',
          },
          {
            question: 'What does JSON stand for?',
            options: [
              'Java Script Object Notation',
              'JavaScript Object Notation',
              'Java Serialized Object Notation',
              'JavaScript Oriented Notation',
            ],
            correctAnswer: 'JavaScript Object Notation',
          },
        ],
      },
      {
        title: 'React Hooks',
        language: 'EN',
        difficulty: 'medium' as const,
        questions: [
          {
            question: 'Which hook is used to manage state in functional components?',
            options: ['useEffect', 'useState', 'useContext', 'useReducer'],
            correctAnswer: 'useState',
          },
          {
            question: 'What does useEffect do?',
            options: [
              'Manages state',
              'Handles side effects',
              'Manages context',
              'Handles routing',
            ],
            correctAnswer: 'Handles side effects',
          },
        ],
      },
      {
        title: 'Python Fundamentals',
        language: 'EN',
        difficulty: 'easy' as const,
        questions: [
          {
            question: 'What is the output of `print(2 ** 3)` in Python?',
            options: ['6', '8', '5', '9'],
            correctAnswer: '8',
          },
          {
            question: 'Which of the following is a mutable data type in Python?',
            options: ['tuple', 'string', 'list', 'frozenset'],
            correctAnswer: 'list',
          },
        ],
      },
    ];

    sampleQuizzes.forEach((quiz) => {
      this.createQuiz(quiz);
    });
  }
}

export const mockDb = new MockDatabase();
mockDb.addSampleQuizzes();

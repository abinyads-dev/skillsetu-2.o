#!/usr/bin/env node

const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/skillsetu';

const quizSchema = new mongoose.Schema({
  documentId: {
    type: String,
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: true,
  },
  language: {
    type: String,
    required: true,
  },
  questions: [{
    question: String,
    options: [String],
    correctAnswer: String,
  }],
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

const Quiz = mongoose.model('Quiz', quizSchema);

const sampleQuiz = {
  documentId: 'sample-doc-001',
  title: 'JavaScript Fundamentals Quiz',
  language: 'English',
  difficulty: 'easy',
  questions: [
    {
      question: 'What does JS stand for?',
      options: ['JavaScript', 'Java Source', 'Joy Script', 'JSON Script'],
      correctAnswer: 'JavaScript',
    },
    {
      question: 'Which company developed JavaScript?',
      options: ['Microsoft', 'Netscape', 'Google', 'Apple'],
      correctAnswer: 'Netscape',
    },
    {
      question: 'What is the correct way to declare a variable in modern JavaScript?',
      options: ['var x = 5;', 'let x = 5;', 'const x = 5;', 'All of the above'],
      correctAnswer: 'All of the above',
    },
    {
      question: 'Which method is used to find an element in an array?',
      options: ['array.search()', 'array.find()', 'array.locate()', 'array.lookup()'],
      correctAnswer: 'array.find()',
    },
    {
      question: 'What is the output of typeof undefined?',
      options: ['"undefined"', '"null"', '"object"', 'undefined'],
      correctAnswer: '"undefined"',
    },
  ],
};

async function seedDatabase() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✓ Connected to MongoDB');

    // Clear existing sample quizzes
    await Quiz.deleteMany({ documentId: 'sample-doc-001' });
    console.log('✓ Cleared existing sample quizzes');

    // Insert sample quiz
    const result = await Quiz.create(sampleQuiz);
    console.log('✓ Sample quiz created successfully!');
    console.log(`  Quiz ID: ${result._id}`);
    console.log(`  Title: ${result.title}`);
    console.log(`  Questions: ${result.questions.length}`);

    await mongoose.disconnect();
    console.log('✓ Database connection closed');
    process.exit(0);
  } catch (error) {
    console.error('✗ Error seeding database:', error.message);
    process.exit(1);
  }
}

seedDatabase();

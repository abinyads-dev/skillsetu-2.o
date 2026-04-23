import { textGeneration } from '@huggingface/inference';

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
}

export interface GenerateQuizParams {
  content: string;
  language: string;
  numQuestions: number;
  difficulty: 'easy' | 'medium' | 'hard';
}

const HUGGINGFACE_MODEL = 'google/flan-t5-large';

function normalizeGeneratedJson(rawText: string): string {
  console.log('Raw text to normalize:', rawText.substring(0, 300));
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    console.log('No JSON match found in text');
    throw new Error('No JSON found in Hugging Face response');
  }

  const jsonText = jsonMatch[0];
  console.log('Extracted JSON text:', jsonText.substring(0, 200));

  if (jsonText.includes('"')) {
    console.log('JSON contains double quotes, using as-is');
    return jsonText;
  }

  if (jsonText.includes("'")) {
    console.log('JSON contains single quotes, converting to double quotes');
    const candidate = jsonText.replace(/'/g, '"');
    try {
      JSON.parse(candidate);
      console.log('Single quote conversion successful');
      return candidate;
    } catch (e) {
      console.log('Single quote conversion failed:', e);
      // Fall back to a more conservative conversion.
      const converted = jsonText
        .replace(/:\s*'([^']*)'/g, ': "$1"')
        .replace(/'([^']*)'(?=\s*:\s*)/g, '"$1"')
        .replace(/'([^']*)'(?=[,\]}])/g, '"$1"');
      try {
        JSON.parse(converted);
        console.log('Conservative conversion successful');
        return converted;
      } catch (e2) {
        console.log('Conservative conversion failed:', e2);
        throw new Error('Unable to convert Hugging Face output to valid JSON');
      }
    }
  }

  console.log('JSON does not contain quotes, returning as-is');
  return jsonText;
}

export async function generateQuiz({
  content,
  language,
  numQuestions,
  difficulty,
}: GenerateQuizParams): Promise<QuizQuestion[]> {
  console.log('HuggingFace generateQuiz called with:', { language, numQuestions, difficulty, contentLength: content.length });

  // Try Hugging Face first
  try {
    return await generateQuizWithHuggingFace(content, language, numQuestions, difficulty);
  } catch (error) {
    console.log('Hugging Face failed, falling back to local generator:', error);
    return generateQuizLocally(content, language, numQuestions, difficulty);
  }
}

async function generateQuizWithHuggingFace(
  content: string,
  language: string,
  numQuestions: number,
  difficulty: 'easy' | 'medium' | 'hard'
): Promise<QuizQuestion[]> {
  // Truncate content if too long (Hugging Face has token limits)
  const maxContentLength = 2000; // More conservative limit for free tier
  const truncatedContent = content.length > maxContentLength
    ? content.substring(0, maxContentLength) + '...'
    : content;

  const difficultyInstructions = {
    easy: 'Focus on basic concepts and definitions',
    medium: 'Include practical applications and intermediate concepts',
    hard: 'Emphasize advanced concepts, problem-solving, and complex scenarios',
  };

  const prompt = `Generate ${numQuestions} multiple-choice questions from the following content. Return only valid JSON.

Content: ${truncatedContent}

Requirements:
- Language: ${language}
- Difficulty: ${difficulty} - ${difficultyInstructions[difficulty]}
- Each question must have exactly 4 options
- Only one correct answer per question
- Format: {"questions": [{"question": "text", "options": ["A", "B", "C", "D"], "correctAnswer": "correct"}]}`;

  const apiKey = process.env.HUGGINGFACE_API_KEY;
  if (!apiKey) {
    throw new Error('Missing HUGGINGFACE_API_KEY environment variable');
  }
  console.log('HuggingFace API key present, calling textGeneration...');

  const result = await textGeneration({
    accessToken: apiKey,
    model: HUGGINGFACE_MODEL,
    inputs: prompt,
    parameters: {
      max_new_tokens: 1024,
      temperature: 0.7,
      do_sample: true,
    },
  });
  console.log('HuggingFace textGeneration response received');

  const generatedText = result.generated_text;
  console.log('Generated text length:', generatedText?.length);
  console.log('Generated text preview:', generatedText?.substring(0, 500));
  if (!generatedText) {
    throw new Error('No text returned from Hugging Face response');
  }

  const jsonText = normalizeGeneratedJson(generatedText);
  console.log('Normalized JSON text:', jsonText.substring(0, 200) + '...');
  const parsedResponse = JSON.parse(jsonText);
  console.log('Parsed response:', parsedResponse);

  if (!parsedResponse.questions || !Array.isArray(parsedResponse.questions)) {
    throw new Error('Invalid quiz format: missing questions array');
  }

  for (const question of parsedResponse.questions) {
    if (!question?.question || !question?.options || !question?.correctAnswer) {
      throw new Error('Invalid question format: missing required fields');
    }
    if (!Array.isArray(question.options) || question.options.length !== 4) {
      throw new Error('Invalid question format: options must be an array of 4 strings');
    }
    if (!question.options.includes(question.correctAnswer)) {
      // Try case-insensitive match
      const normalizedCorrect = question.correctAnswer.trim().toLowerCase();
      const matchingOption = question.options.find((opt: string) => opt.trim().toLowerCase() === normalizedCorrect);

      if (matchingOption) {
        // Fix the correctAnswer to match the option exactly
        question.correctAnswer = matchingOption;
      } else {
        console.error('Question validation failed:', {
          question: question.question,
          options: question.options,
          correctAnswer: question.correctAnswer
        });
        throw new Error('Invalid question format: correctAnswer must be one of the options');
      }
    }
  }

  return parsedResponse.questions;
}

function generateQuizLocally(
  content: string,
  language: string,
  numQuestions: number,
  difficulty: 'easy' | 'medium' | 'hard'
): QuizQuestion[] {
  console.log('Generating quiz locally as fallback');

  // Extract key sentences from content
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 10);
  const keySentences = sentences.slice(0, Math.min(numQuestions * 2, sentences.length));

  const questions: QuizQuestion[] = [];

  // Predefined question templates based on difficulty
  const templates = {
    easy: [
      'What is the main topic of this text?',
      'What does this content primarily discuss?',
      'What is the central idea presented here?',
    ],
    medium: [
      'According to the text, what is the key concept?',
      'What important information is provided about?',
      'What does the content explain in detail?',
    ],
    hard: [
      'What is the most significant aspect mentioned?',
      'What critical point does the text emphasize?',
      'What advanced concept is being described?',
    ]
  };

  const templateList = templates[difficulty] || templates.medium;

  for (let i = 0; i < numQuestions; i++) {
    let question: string;
    let correctAnswer: string;

    if (i < keySentences.length) {
      // Use actual content for questions
      const sentence = keySentences[i].trim();
      question = `${templateList[i % templateList.length]} "${sentence.substring(0, 80)}${sentence.length > 80 ? '...' : ''}"`;

      // Extract a reasonable answer from the sentence
      const words = sentence.split(' ');
      correctAnswer = words.slice(0, Math.min(3, words.length)).join(' ');
    } else {
      // Fallback generic questions
      question = `Question ${i + 1}: What does this content discuss?`;
      correctAnswer = 'The main topic';
    }

    // Generate options
    const options = [
      correctAnswer,
      'Something different',
      'Not mentioned in the text',
      'Unrelated information'
    ];

    // Shuffle options
    const shuffledOptions = [...options].sort(() => Math.random() - 0.5);

    questions.push({
      question,
      options: shuffledOptions,
      correctAnswer,
    });
  }

  console.log(`Generated ${questions.length} local questions`);
  return questions;
}
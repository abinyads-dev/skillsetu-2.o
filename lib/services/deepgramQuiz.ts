export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
}

export interface GenerateQuizParams {
  content: string;
  language: string;
  numQuestions: number;
  existingQuestions?: string[];
}

function buildDeepgramPrompt(content: string, language: string, numQuestions: number, existingQuestions: string[]) {
  const existingText = existingQuestions.length > 0
    ? `\n\nAvoid previously generated questions: ${existingQuestions.join(', ')}`
    : '';

  return `You are an expert vocational trainer.\n\nGenerate ${numQuestions} multiple-choice questions from the following content.\n\nRequirements:\n* Language: same as input (${language})\n* Focus on key concepts and practical knowledge\n* Each question must have exactly 4 options\n* Only one correct answer\n* Avoid repetition${existingText}\n\nReturn ONLY valid JSON in this format:\n{\n"questions": [\n{\n"question": "...",\n"options": ["...", "...", "...", "..."],\n"correctAnswer": "..."\n}\n]\n}\n\nContent:\n${content}`;
}

function normalizeGeneratedJson(rawText: string) {
  console.log('Raw response text:', rawText.substring(0, 500));

  // Try to find JSON object in the response
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error(`No JSON found in response. Raw text: ${rawText.substring(0, 200)}`);
  }

  let jsonText = jsonMatch[0];

  // Replace single quotes with double quotes for JSON compatibility
  jsonText = jsonText.replace(/'/g, '"');

  // Fix common JSON formatting issues
  jsonText = jsonText.replace(/,\s*]/g, ']'); // Remove trailing commas before closing brackets
  jsonText = jsonText.replace(/,\s*}/g, '}'); // Remove trailing commas before closing braces

  // Fix unquoted keys (common LLM issue)
  jsonText = jsonText.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":');

  // Fix trailing commas in arrays and objects
  jsonText = jsonText.replace(/,(\s*[}\]])/g, '$1');

  console.log('Normalized JSON text:', jsonText.substring(0, 300));

  return jsonText;
}

export async function generateQuizWithDeepgram({
  content,
  language,
  numQuestions,
  existingQuestions = [],
}: GenerateQuizParams): Promise<QuizQuestion[]> {
  console.log('Generating quiz with Deepgram:', {
    language,
    numQuestions,
    contentLength: content.length,
    existingQuestionsCount: existingQuestions.length,
  });

  const openRouterKey = process.env.OPENROUTER_API_KEY;
  if (!openRouterKey) {
    throw new Error('Missing OPENROUTER_API_KEY environment variable');
  }

  const prompt = buildDeepgramPrompt(content, language, numQuestions, existingQuestions);

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${openRouterKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 1200,
    }),
  });

  const data = await response.json();
  console.log('OpenRouter response payload:', JSON.stringify(data, null, 2).substring(0, 1000));

  const responseText =
    data?.choices?.[0]?.message?.content ||
    data?.output?.[0]?.content?.[0]?.text ||
    data?.output?.text ||
    data?.response ||
    data?.text ||
    data?.result ||
    '';

  if (!responseText || typeof responseText !== 'string') {
    throw new Error(`No text returned from OpenRouter response: ${JSON.stringify(data)}`);
  }

  const jsonText = normalizeGeneratedJson(responseText);

  let parsedResponse;
  try {
    parsedResponse = JSON.parse(jsonText);
  } catch (parseError) {
    console.error('JSON parse error:', parseError);
    console.error('Failed JSON text:', jsonText);
    throw new Error(`Invalid JSON format: ${parseError instanceof Error ? parseError.message : 'Unknown parse error'}`);
  }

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

  const uniqueQuestionsMap = new Map<string, QuizQuestion>();
  for (const question of parsedResponse.questions) {
    const key = question.question.trim();
    if (!uniqueQuestionsMap.has(key)) {
      uniqueQuestionsMap.set(key, question);
    }
  }

  return Array.from(uniqueQuestionsMap.values());
}

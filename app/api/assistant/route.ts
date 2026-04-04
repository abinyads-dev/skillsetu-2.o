import { NextRequest, NextResponse } from 'next/server';

const apiKey = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';

export async function POST(request: NextRequest) {
  try {
    const requestData = await request.json();
    const system = typeof requestData.system === 'string' ? requestData.system.trim() : '';
    const user = typeof requestData.user === 'string' ? requestData.user.trim() : '';

    if (!user) {
      return NextResponse.json({ error: 'User prompt is required.' }, { status: 400 });
    }

    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY is not set. The chatbot needs a valid API key to answer.' }, { status: 500 });
    }

    const systemPrompt =
      system?.trim() ||
      'You are SkillSetu Helper, a vocational training assistant for vocational training and localization. Provide concise, practical advice and answer in clear, direct language. Focus on learner success, terminology preservation, and conversion best practices.';
    const promptText = `${systemPrompt}\n\nUser: ${user}\nAssistant:`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        instances: [{ content: promptText }],
        parameters: {
          temperature: 0.25,
          maxOutputTokens: 450,
          topP: 0.95,
          candidateCount: 1,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json({ error: 'Gemini API error', details: errorText }, { status: response.status });
    }

    const json = await response.json();
    const candidate = json?.candidates?.[0];
    const reply =
      candidate?.content?.[0]?.text ||
      candidate?.content?.parts?.[0]?.text ||
      candidate?.content?.parts?.map((part: any) => part.text).join('') ||
      candidate?.text ||
      'No response from model.';

    return NextResponse.json({ reply });

  } catch (error) {
    const details = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: 'Assistant request failed', details }, { status: 500 });
  }
}
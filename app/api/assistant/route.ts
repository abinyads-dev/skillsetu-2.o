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
      return NextResponse.json({ error: 'GEMINI_API_KEY is not set.' }, { status: 500 });
    }

    const systemPrompt = system || 'You are SkillSetu Helper, a vocational training assistant focused on localization and learning content.';
    const promptText = `${systemPrompt}\n\nUser: ${user}`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 350 },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json({ error: 'Gemini API error', details: errorText }, { status: response.status });
    }

    const json = await response.json();
    const reply = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? 'No response from model.';

    return NextResponse.json({ reply });

  } catch (error) {
    const details = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: 'Assistant request failed', details }, { status: 500 });
  }
}
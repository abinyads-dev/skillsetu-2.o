import { NextRequest, NextResponse } from 'next/server';

const apiKey = process.env.OPENROUTER_API_KEY;

export async function POST(request: NextRequest) {
  try {
    let requestData;

    try {
      requestData = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid or missing JSON body" },
        { status: 400 }
      );
    }

    const system = typeof requestData.system === 'string' ? requestData.system.trim() : '';
    const user = typeof requestData.user === 'string' ? requestData.user.trim() : '';

    if (!user) {
      return NextResponse.json({ error: 'User prompt is required.' }, { status: 400 });
    }

    if (!apiKey) {
      return NextResponse.json({ error: 'OPENROUTER_API_KEY is not set.' }, { status: 500 });
    }

    const systemPrompt =
      system ||
      'You are SkillSetu Helper, a vocational training assistant.';

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-3.5-turbo", // 🔥 FIXED MODEL
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: user }
        ],
      }),
    });

    const data = await response.json();

    // 🔍 DEBUG LOG (check terminal if needed)
    console.log("OPENROUTER RESPONSE:", data);

    if (!response.ok) {
      return NextResponse.json(
        { error: "OpenRouter error", details: data },
        { status: 500 }
      );
    }

    const reply = data?.choices?.[0]?.message?.content;

    return NextResponse.json({
      reply: reply || "No response from AI"
    });

  } catch (error) {
    return NextResponse.json(
      { error: 'Assistant failed', details: String(error) },
      { status: 500 }
    );
  }
}
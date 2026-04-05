export async function translateText(text: string, targetLanguage: string): Promise<string> {
  if (!text.trim()) return '';

  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    throw new Error("Missing OPENROUTER_API_KEY");
  }

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: "You are a professional translator. Translate accurately and return ONLY translated text."
          },
          {
            role: "user",
            content: `Translate the following text into ${targetLanguage}:\n\n${text}`
          }
        ],
        temperature: 0.2,
      }),
    });

    const data = await response.json();

    console.log("TRANSLATION RESPONSE:", data);

    const translated = data?.choices?.[0]?.message?.content?.trim();

    if (!translated) {
      throw new Error("Empty translation response");
    }

    return translated;

  } catch (error) {
    console.error("Translation failed:", error);

    // fallback (just in case)
    return `[Translation failed]\n\n${text}`;
  }
}
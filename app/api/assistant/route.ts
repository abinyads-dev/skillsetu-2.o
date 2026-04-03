import { NextRequest, NextResponse } from 'next/server';
import { GoogleAuth } from 'google-auth-library';

const projectId = process.env.GCP_PROJECT_ID;
const rawLocation = (process.env.GCP_LOCATION || 'us-central1').trim();
const apiKey = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || 'text-bison-001';
const recommendedGenerativeModel = model === 'gemini-2.5' ? 'text-bison-001' : model;

const allowedLocations = ['us-central1', 'europe-west4', 'us-east1', 'asia-south1'];
const location = allowedLocations.includes(rawLocation) ? rawLocation : 'us-central1';

if (!projectId) {
  throw new Error('GCP_PROJECT_ID must be set in environment variables');
}


if (rawLocation !== location) {
  console.warn(`GCP_LOCATION '${rawLocation}' is not a supported Gemini location; using '${location}' instead.`);
}

export async function POST(request: NextRequest) {
  try {
    const requestData = await request.json();
    const system = typeof requestData.system === 'string' ? requestData.system.trim() : '';
    const user = typeof requestData.user === 'string' ? requestData.user.trim() : '';

  if (!user) {
    return NextResponse.json({ error: 'User prompt is required.' }, { status: 400 });
  }

  const systemPrompt = system || 'You are SkillSetu Helper, a vocational training assistant focused on localization and learning content.';
  const promptText = `${systemPrompt}\n\nUser: ${user}`;

  const sendRequest = async (endpointUrl: string, requestHeaders: Record<string, string>, requestBody: any) => {
    const httpResponse = await fetch(endpointUrl, {
      method: 'POST',
      headers: requestHeaders,
      body: JSON.stringify(requestBody),
    });

    if (!httpResponse.ok) {
      return {
        ok: false,
        status: httpResponse.status,
        details: (await httpResponse.text()).trim() || 'no body returned',
        endpoint: endpointUrl,
      };
    }

    return {
      ok: true,
      json: await httpResponse.json(),
      endpoint: endpointUrl,
    };
  };

  const glModel = recommendedGenerativeModel;
  const glEndpoint = `https://generativelanguage.googleapis.com/v1beta2/models/${glModel}:generate?key=${apiKey}`;
  const glHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
  const glPayload = { prompt: { text: promptText }, temperature: 0.3, maxOutputTokens: 350 };

  let apiResponse: any = null;
  let fallbackErrors: any[] = [];

  if (apiKey) {
    const result = await sendRequest(glEndpoint, glHeaders, glPayload);
    if (result.ok) {
      apiResponse = result;
    } else {
      fallbackErrors.push(result);
    }
  }

  if (!apiResponse) {
    // Fallback to Vertex AI (service account credentials)
    const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] });
    const client = await auth.getClient();
    const tokenResponse = await client.getAccessToken();
    const accessToken = tokenResponse?.token;

    if (!accessToken) {
      return NextResponse.json(
        {
          error: 'Failed to obtain access token for Google Cloud authentication. Set GOOGLE_APPLICATION_CREDENTIALS to a service-account JSON file path.',
          details: 'No access token was returned',
        },
        { status: 500 }
      );
    }

    const aiplatformEndpoint = `https://${location}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${location}/publishers/google/models/${model}:predict`;
    const aiplatformHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    };
    const aiplatformPayload = { instances: [{ content: promptText }], parameters: { temperature: 0.3, maxOutputTokens: 350 } };

    const result = await sendRequest(aiplatformEndpoint, aiplatformHeaders, aiplatformPayload);
    if (result.ok) {
      apiResponse = result;
    } else {
      fallbackErrors.push(result);
    }
  }

  const json = apiResponse.json;

  // Gemini/Generative Language response parsing
  let reply = '';

  if (json?.candidates?.[0]?.output) {
    reply = json.candidates[0].output;
  } else if (json?.candidates?.[0]?.content) {
    reply = json.candidates[0].content;
  } else if (json?.predictions?.[0]?.content) {
    reply = json.predictions[0].content;
  } else if (json?.predictions?.[0]?.output?.[0]?.content) {
    reply = json.predictions[0].output[0].content;
  } else if (json?.predictions?.[0]?.candidates?.[0]?.content) {
    reply = json.predictions[0].candidates[0].content;
  } else if (json?.predictions?.[0]?.text) {
    reply = json.predictions[0].text;
  } else {
    reply = JSON.stringify(json, null, 2);
  }

    return NextResponse.json({ reply });
  } catch (error) {
    const details = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: 'Gemini assistant request failed', details }, { status: 500 });
  }
}


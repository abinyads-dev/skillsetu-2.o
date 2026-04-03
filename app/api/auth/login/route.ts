import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { email, password, language } = body;

  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
  }

  // Simulated backend login validation
  if (password.length < 6) {
    return NextResponse.json({ error: 'Password must be at least 6 characters.' }, { status: 400 });
  }

  const user = {
    name: 'Abinaya',
    email,
    language: language || 'English',
    role: 'Vocational Trainer',
  };

  return NextResponse.json({ token: 'skillsetu-demo-token', user });
}

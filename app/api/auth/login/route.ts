import { NextRequest, NextResponse } from 'next/server';
import { signInUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    // Use Firebase Auth
    const user = await signInUser(email, password);

    return NextResponse.json({
      success: true,
      message: 'User signed in successfully',
      user: {
        uid: user.uid,
        email: user.email,
      },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Authentication failed';
    return NextResponse.json(
      { error: errorMessage },
      { status: 401 }
    );
  }
}

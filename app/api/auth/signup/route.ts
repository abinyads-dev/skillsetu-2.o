import { NextRequest, NextResponse } from 'next/server';
import { signUpUser } from '@/lib/auth';

/**
 * POST /api/auth/signup
 * Create a new user account
 */
export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const user = await signUpUser(email, password);

    return NextResponse.json(
      {
        success: true,
        message: 'User created successfully',
        userId: user.uid,
        email: user.email,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: errorMessage },
      { status: 400 }
    );
  }
}

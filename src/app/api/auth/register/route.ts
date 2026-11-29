import { NextRequest, NextResponse } from 'next/server';
import { hashPassword, setSessionCookie } from '@/features/auth/session';
import {
  createUser,
  findUserByEmail,
  toPublicUser,
} from '@/features/auth/userStore';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      password?: string;
    };

    const name = body.name?.trim() ?? '';
    const email = body.email?.trim().toLowerCase() ?? '';
    const password = body.password ?? '';

    if (name.length < 2) {
      return NextResponse.json(
        { error: 'Name must be at least 2 characters.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    if (findUserByEmail(email)) {
      return NextResponse.json(
        { error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }

    const { hash, salt } = hashPassword(password);
    const user = createUser({
      name,
      email,
      passwordHash: hash,
      passwordSalt: salt,
    });

    await setSessionCookie(user.id);

    return NextResponse.json({ user: toPublicUser(user) }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: 'Invalid request payload.' },
      { status: 400 }
    );
  }
}

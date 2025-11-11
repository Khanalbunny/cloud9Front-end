import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { user, account } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { hashPassword } from 'better-auth/crypto';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    // Validate required fields
    if (!email || !password) {
      return NextResponse.json(
        { 
          error: 'Email and password are required',
          code: 'MISSING_REQUIRED_FIELDS'
        },
        { status: 400 }
      );
    }

    // Normalize email
    const normalizedEmail = email.trim().toLowerCase();

    // Verify user exists
    const existingUser = await db.select()
      .from(user)
      .where(eq(user.email, normalizedEmail))
      .limit(1);

    if (existingUser.length === 0) {
      return NextResponse.json(
        { 
          error: 'User not found',
          code: 'USER_NOT_FOUND'
        },
        { status: 404 }
      );
    }

    // Verify user is admin
    if (!existingUser[0].isAdmin) {
      return NextResponse.json(
        { 
          error: 'User is not an admin',
          code: 'NOT_ADMIN'
        },
        { status: 403 }
      );
    }

    // Hash password using Better Auth
    const hashedPassword = await hashPassword(password);

    // Update account table with hashed password
    const updatedAccount = await db.update(account)
      .set({
        password: hashedPassword,
        updatedAt: new Date()
      })
      .where(
        and(
          eq(account.userId, existingUser[0].id),
          eq(account.providerId, 'credential')
        )
      )
      .returning();

    if (updatedAccount.length === 0) {
      return NextResponse.json(
        { 
          error: 'Credential account not found for user',
          code: 'ACCOUNT_NOT_FOUND'
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Password set successfully',
        email: normalizedEmail
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('POST /api/admin/set-initial-password error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
        code: 'INTERNAL_SERVER_ERROR'
      },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { user, account } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import bcrypt from 'bcrypt';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, newPassword, email } = body;

    // Validate required fields
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required', code: 'MISSING_USER_ID' },
        { status: 400 }
      );
    }

    if (!newPassword) {
      return NextResponse.json(
        { error: 'New password is required', code: 'MISSING_PASSWORD' },
        { status: 400 }
      );
    }

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required', code: 'MISSING_EMAIL' },
        { status: 400 }
      );
    }

    // Validate password length
    if (newPassword.length < 8) {
      return NextResponse.json(
        { 
          error: 'Password must be at least 8 characters long', 
          code: 'PASSWORD_TOO_SHORT' 
        },
        { status: 400 }
      );
    }

    // Normalize email to lowercase
    const normalizedEmail = email.trim().toLowerCase();

    // Verify user exists and is an admin
    const existingUser = await db
      .select()
      .from(user)
      .where(
        and(
          eq(user.id, userId),
          eq(user.email, normalizedEmail)
        )
      )
      .limit(1);

    if (existingUser.length === 0) {
      return NextResponse.json(
        { 
          error: 'User not found or not an admin', 
          code: 'USER_NOT_FOUND' 
        },
        { status: 404 }
      );
    }

    // Check if user is admin
    if (!existingUser[0].isAdmin) {
      return NextResponse.json(
        { 
          error: 'User not found or not an admin', 
          code: 'USER_NOT_FOUND' 
        },
        { status: 404 }
      );
    }

    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Delete existing account record for this user with credential provider
    await db
      .delete(account)
      .where(
        and(
          eq(account.userId, userId),
          eq(account.providerId, 'credential')
        )
      );

    // Get current timestamp in milliseconds
    const currentTimestamp = new Date();

    // Insert new account record with hashed password
    await db.insert(account).values({
      id: `account_${userId}`,
      accountId: normalizedEmail,
      providerId: 'credential',
      userId: userId,
      password: hashedPassword,
      accessToken: null,
      refreshToken: null,
      idToken: null,
      accessTokenExpiresAt: null,
      refreshTokenExpiresAt: null,
      scope: null,
      createdAt: currentTimestamp,
      updatedAt: currentTimestamp,
    });

    return NextResponse.json(
      { 
        success: true, 
        message: 'Password reset successfully' 
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
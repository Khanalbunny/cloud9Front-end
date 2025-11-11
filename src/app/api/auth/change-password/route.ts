import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { account } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';
import { auth } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { currentPassword, newPassword, confirmPassword } = body;

    // Security check: reject if userId provided in body
    if ('userId' in body || 'user_id' in body) {
      return NextResponse.json(
        {
          error: 'User ID cannot be provided in request body',
          code: 'USER_ID_NOT_ALLOWED',
        },
        { status: 400 }
      );
    }

    // Validate required fields
    if (!currentPassword) {
      return NextResponse.json(
        {
          error: 'Current password is required',
          code: 'MISSING_CURRENT_PASSWORD',
        },
        { status: 400 }
      );
    }

    if (!newPassword) {
      return NextResponse.json(
        {
          error: 'New password is required',
          code: 'MISSING_NEW_PASSWORD',
        },
        { status: 400 }
      );
    }

    if (!confirmPassword) {
      return NextResponse.json(
        {
          error: 'Password confirmation is required',
          code: 'MISSING_CONFIRM_PASSWORD',
        },
        { status: 400 }
      );
    }

    // Validate password confirmation matches
    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        {
          error: 'New passwords do not match',
          code: 'PASSWORD_MISMATCH',
        },
        { status: 400 }
      );
    }

    // Validate new password length
    if (newPassword.length < 8) {
      return NextResponse.json(
        {
          error: 'New password must be at least 8 characters long',
          code: 'PASSWORD_TOO_SHORT',
        },
        { status: 400 }
      );
    }

    // Query account table for credential provider account
    const userAccount = await db
      .select()
      .from(account)
      .where(
        and(eq(account.userId, user.id), eq(account.providerId, 'credential'))
      )
      .limit(1);

    if (userAccount.length === 0 || !userAccount[0].password) {
      return NextResponse.json(
        {
          error: 'User account not found or password not set',
          code: 'ACCOUNT_NOT_FOUND',
        },
        { status: 404 }
      );
    }

    // Use better-auth's password verification
    try {
      // Verify current password using better-auth
      const verifyResult = await auth.api.signInEmail({
        body: {
          email: user.email,
          password: currentPassword,
        },
      });

      // If verification fails, better-auth will throw or return error
      if (!verifyResult || verifyResult.error) {
        return NextResponse.json(
          {
            error: 'Current password is incorrect',
            code: 'INVALID_PASSWORD',
          },
          { status: 401 }
        );
      }
    } catch (error) {
      return NextResponse.json(
        {
          error: 'Current password is incorrect',
          code: 'INVALID_PASSWORD',
        },
        { status: 401 }
      );
    }

    // Check if new password is same as current password
    if (currentPassword === newPassword) {
      return NextResponse.json(
        {
          error: 'New password must be different from current password',
          code: 'SAME_PASSWORD',
        },
        { status: 400 }
      );
    }

    // Use better-auth to update the password
    try {
      await auth.api.changePassword({
        body: {
          newPassword: newPassword,
          currentPassword: currentPassword,
        },
        headers: request.headers,
      });

      return NextResponse.json(
        {
          success: true,
          message: 'Password changed successfully',
        },
        { status: 200 }
      );
    } catch (error) {
      console.error('Password update error:', error);
      return NextResponse.json(
        {
          error: 'Failed to update password',
          code: 'UPDATE_FAILED',
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error as Error).message,
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}
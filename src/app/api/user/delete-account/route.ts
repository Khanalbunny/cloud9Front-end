import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { user, session, account, carts, addresses, notifications, bookings } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';

export async function POST(request: NextRequest) {
  try {
    // Authentication check using better-auth session
    const sessionData = await auth.api.getSession({ headers: await headers() });
    
    if (!sessionData?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { reason } = body;

    // Validate reason is provided
    if (reason === undefined || reason === null) {
      return NextResponse.json(
        { error: 'Deletion reason is required', code: 'REASON_REQUIRED' },
        { status: 400 }
      );
    }

    // Validate reason is a non-empty string
    if (typeof reason !== 'string' || reason.trim().length === 0) {
      return NextResponse.json(
        { error: 'Deletion reason must be a non-empty string', code: 'INVALID_REASON' },
        { status: 400 }
      );
    }

    const userId = sessionData.user.id;

    // Delete all user data (hard delete)
    // 1. Delete all sessions (logs user out everywhere)
    await db.delete(session).where(eq(session.userId, userId));

    // 2. Delete authentication credentials (prevents login)
    await db.delete(account).where(eq(account.userId, userId));

    // 3. Delete cart items
    await db.delete(carts).where(eq(carts.userId, userId));

    // 4. Delete addresses
    await db.delete(addresses).where(eq(addresses.userId, userId));

    // 5. Delete notifications
    await db.delete(notifications).where(eq(notifications.userId, userId));

    // 6. Delete bookings
    await db.delete(bookings).where(eq(bookings.userId, userId));

    // 7. Finally, delete the user record itself (hard delete)
    // Note: Orders and reviews are kept for business records but user is removed
    const deletedUser = await db
      .delete(user)
      .where(eq(user.id, userId))
      .returning();

    // Check if deletion was successful
    if (!deletedUser || deletedUser.length === 0) {
      return NextResponse.json(
        { error: 'User not found', code: 'USER_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Return success response
    return NextResponse.json(
      {
        success: true,
        message: 'Account and all associated data deleted successfully. You will need to sign up again to create a new account.',
        deletionReason: reason.trim(),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('DELETE ACCOUNT error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
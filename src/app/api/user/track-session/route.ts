import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { user } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const authenticatedUser = await getCurrentUser(request);
    if (!authenticatedUser) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { duration } = body;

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

    // Validate duration is provided
    if (duration === undefined || duration === null) {
      return NextResponse.json(
        { error: 'Duration is required', code: 'MISSING_DURATION' },
        { status: 400 }
      );
    }

    // Validate duration is a valid number
    const parsedDuration = typeof duration === 'number' ? duration : parseFloat(duration);
    
    if (isNaN(parsedDuration)) {
      return NextResponse.json(
        { error: 'Duration must be a valid number', code: 'INVALID_DURATION_FORMAT' },
        { status: 400 }
      );
    }

    // Validate duration is non-negative
    if (parsedDuration < 0) {
      return NextResponse.json(
        { error: 'Duration must be non-negative', code: 'INVALID_DURATION_VALUE' },
        { status: 400 }
      );
    }

    // Get current user data
    const currentUser = await db
      .select({ totalTimeSpent: user.totalTimeSpent })
      .from(user)
      .where(eq(user.id, authenticatedUser.id))
      .limit(1);

    if (currentUser.length === 0) {
      return NextResponse.json(
        { error: 'User not found', code: 'USER_NOT_FOUND' },
        { status: 404 }
      );
    }

    const currentTotalTime = currentUser[0].totalTimeSpent || 0;
    const newTotalTime = currentTotalTime + Math.floor(parsedDuration);

    // Update total time spent
    const updated = await db
      .update(user)
      .set({
        totalTimeSpent: newTotalTime,
        updatedAt: new Date()
      })
      .where(eq(user.id, authenticatedUser.id))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: 'Failed to update session time', code: 'UPDATE_FAILED' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        totalTimeSpent: updated[0].totalTimeSpent,
        durationAdded: Math.floor(parsedDuration)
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
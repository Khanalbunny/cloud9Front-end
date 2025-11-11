import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { user } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const authenticatedUser = await getCurrentUser(request);
    if (!authenticatedUser) {
      return NextResponse.json(
        { 
          error: 'Authentication required',
          code: 'UNAUTHORIZED'
        },
        { status: 401 }
      );
    }

    // Update user's emailVerified status
    const updatedUser = await db
      .update(user)
      .set({
        emailVerified: true,
        updatedAt: new Date()
      })
      .where(eq(user.id, authenticatedUser.id))
      .returning();

    // Check if update was successful
    if (updatedUser.length === 0) {
      return NextResponse.json(
        {
          error: 'Failed to update user',
          code: 'UPDATE_FAILED'
        },
        { status: 500 }
      );
    }

    // Return updated user
    return NextResponse.json(updatedUser[0], { status: 200 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error as Error).message
      },
      { status: 500 }
    );
  }
}
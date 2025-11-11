import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { user } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function PATCH(request: NextRequest) {
  try {
    // Check authentication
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

    // Parse request body
    const body = await request.json();
    const { gender } = body;

    // Validate gender field is provided
    if (gender === undefined || gender === null) {
      return NextResponse.json(
        {
          error: 'Gender is required',
          code: 'MISSING_GENDER'
        },
        { status: 400 }
      );
    }

    // Validate gender is a non-empty string
    if (typeof gender !== 'string' || gender.trim() === '') {
      return NextResponse.json(
        {
          error: 'Gender must be a non-empty string',
          code: 'INVALID_GENDER'
        },
        { status: 400 }
      );
    }

    // Fetch current user to check genderUpdated status
    const currentUser = await db
      .select({
        genderUpdated: user.genderUpdated
      })
      .from(user)
      .where(eq(user.id, authenticatedUser.id))
      .limit(1);

    if (currentUser.length === 0) {
      return NextResponse.json(
        { 
          error: 'User not found',
          code: 'USER_NOT_FOUND' 
        },
        { status: 404 }
      );
    }

    // Check if gender was already updated
    if (currentUser[0].genderUpdated === true) {
      return NextResponse.json(
        {
          error: 'Gender can only be updated once',
          code: 'GENDER_ALREADY_UPDATED'
        },
        { status: 400 }
      );
    }

    // Update the user's gender and set genderUpdated flag
    const updatedUser = await db
      .update(user)
      .set({
        gender: gender.trim(),
        genderUpdated: true,
        updatedAt: new Date()
      })
      .where(eq(user.id, authenticatedUser.id))
      .returning();

    if (updatedUser.length === 0) {
      return NextResponse.json(
        { 
          error: 'Failed to update gender',
          code: 'UPDATE_FAILED' 
        },
        { status: 500 }
      );
    }

    return NextResponse.json(updatedUser[0], { status: 200 });

  } catch (error) {
    console.error('PATCH error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error as Error).message
      },
      { status: 500 }
    );
  }
}
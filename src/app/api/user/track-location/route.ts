import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { user } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    // Authentication check
    const authenticatedUser = await getCurrentUser(request);
    if (!authenticatedUser) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'AUTHENTICATION_REQUIRED' },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { latitude, longitude } = body;

    // Security check: reject if userId provided in body
    if ('userId' in body || 'user_id' in body) {
      return NextResponse.json(
        {
          error: 'User ID cannot be provided in request body',
          code: 'USER_ID_NOT_ALLOWED'
        },
        { status: 400 }
      );
    }

    // Validate required fields
    if (latitude === undefined || latitude === null) {
      return NextResponse.json(
        {
          error: 'Latitude is required',
          code: 'MISSING_LATITUDE'
        },
        { status: 400 }
      );
    }

    if (longitude === undefined || longitude === null) {
      return NextResponse.json(
        {
          error: 'Longitude is required',
          code: 'MISSING_LONGITUDE'
        },
        { status: 400 }
      );
    }

    // Validate latitude and longitude are numbers
    if (typeof latitude !== 'number' || isNaN(latitude)) {
      return NextResponse.json(
        {
          error: 'Latitude must be a valid number',
          code: 'INVALID_LATITUDE_TYPE'
        },
        { status: 400 }
      );
    }

    if (typeof longitude !== 'number' || isNaN(longitude)) {
      return NextResponse.json(
        {
          error: 'Longitude must be a valid number',
          code: 'INVALID_LONGITUDE_TYPE'
        },
        { status: 400 }
      );
    }

    // Validate latitude range
    if (latitude < -90 || latitude > 90) {
      return NextResponse.json(
        {
          error: 'Latitude must be between -90 and 90',
          code: 'INVALID_LATITUDE_RANGE'
        },
        { status: 400 }
      );
    }

    // Validate longitude range
    if (longitude < -180 || longitude > 180) {
      return NextResponse.json(
        {
          error: 'Longitude must be between -180 and 180',
          code: 'INVALID_LONGITUDE_RANGE'
        },
        { status: 400 }
      );
    }

    // Update user location in database
    const updatedUser = await db
      .update(user)
      .set({
        latitude,
        longitude,
        updatedAt: new Date()
      })
      .where(eq(user.id, authenticatedUser.id))
      .returning();

    if (updatedUser.length === 0) {
      return NextResponse.json(
        {
          error: 'User not found',
          code: 'USER_NOT_FOUND'
        },
        { status: 404 }
      );
    }

    return NextResponse.json(updatedUser[0], { status: 200 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
      },
      { status: 500 }
    );
  }
}
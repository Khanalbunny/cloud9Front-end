import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { addresses } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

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

    const { locationStreet, landmark, path, houseNumber, phone, isDefault, latitude, longitude } = body;

    // Validate required fields
    if (!locationStreet || !landmark || !path || !phone) {
      return NextResponse.json(
        {
          error: 'Missing required fields: locationStreet, landmark, path, and phone are required',
          code: 'MISSING_REQUIRED_FIELDS',
        },
        { status: 400 }
      );
    }

    // Validate field types and formats
    if (typeof locationStreet !== 'string' || locationStreet.trim() === '') {
      return NextResponse.json(
        { error: 'locationStreet must be a non-empty string', code: 'INVALID_LOCATION_STREET' },
        { status: 400 }
      );
    }

    if (typeof landmark !== 'string' || landmark.trim() === '') {
      return NextResponse.json(
        { error: 'landmark must be a non-empty string', code: 'INVALID_LANDMARK' },
        { status: 400 }
      );
    }

    if (typeof path !== 'string' || path.trim() === '') {
      return NextResponse.json(
        { error: 'path must be a non-empty string', code: 'INVALID_PATH' },
        { status: 400 }
      );
    }

    if (typeof phone !== 'string' || phone.trim() === '') {
      return NextResponse.json(
        { error: 'phone must be a non-empty string', code: 'INVALID_PHONE' },
        { status: 400 }
      );
    }

    if (houseNumber !== undefined && houseNumber !== null && typeof houseNumber !== 'string') {
      return NextResponse.json(
        { error: 'houseNumber must be a string if provided', code: 'INVALID_HOUSE_NUMBER' },
        { status: 400 }
      );
    }

    // Validate latitude if provided
    if (latitude !== undefined && latitude !== null) {
      if (typeof latitude !== 'number' || isNaN(latitude)) {
        return NextResponse.json(
          { error: 'latitude must be a valid number', code: 'INVALID_LATITUDE' },
          { status: 400 }
        );
      }
      if (latitude < -90 || latitude > 90) {
        return NextResponse.json(
          { error: 'latitude must be between -90 and 90', code: 'INVALID_LATITUDE_RANGE' },
          { status: 400 }
        );
      }
    }

    // Validate longitude if provided
    if (longitude !== undefined && longitude !== null) {
      if (typeof longitude !== 'number' || isNaN(longitude)) {
        return NextResponse.json(
          { error: 'longitude must be a valid number', code: 'INVALID_LONGITUDE' },
          { status: 400 }
        );
      }
      if (longitude < -180 || longitude > 180) {
        return NextResponse.json(
          { error: 'longitude must be between -180 and 180', code: 'INVALID_LONGITUDE_RANGE' },
          { status: 400 }
        );
      }
    }

    // If isDefault is true, first set all other user addresses to isDefault=false
    const shouldSetDefault = isDefault === true;
    
    if (shouldSetDefault) {
      await db
        .update(addresses)
        .set({ isDefault: false })
        .where(eq(addresses.userId, user.id));
    }

    // Create new address
    const newAddress = await db
      .insert(addresses)
      .values({
        userId: user.id,
        locationStreet: locationStreet.trim(),
        landmark: landmark.trim(),
        path: path.trim(),
        houseNumber: houseNumber ? houseNumber.trim() : null,
        phone: phone.trim(),
        isDefault: shouldSetDefault,
        latitude: latitude !== undefined && latitude !== null ? latitude : null,
        longitude: longitude !== undefined && longitude !== null ? longitude : null,
        createdAt: new Date().toISOString(),
      })
      .returning();

    return NextResponse.json(newAddress[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    // Get user's addresses, ordered by isDefault DESC, then createdAt DESC
    const userAddresses = await db
      .select()
      .from(addresses)
      .where(eq(addresses.userId, user.id))
      .orderBy(desc(addresses.isDefault), desc(addresses.createdAt));

    return NextResponse.json(userAddresses, { status: 200 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    const body = await request.json();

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

    // Check if address exists and belongs to user
    const existingAddress = await db
      .select()
      .from(addresses)
      .where(and(eq(addresses.id, parseInt(id)), eq(addresses.userId, user.id)))
      .limit(1);

    if (existingAddress.length === 0) {
      return NextResponse.json(
        { error: 'Address not found', code: 'ADDRESS_NOT_FOUND' },
        { status: 404 }
      );
    }

    const { locationStreet, landmark, path, houseNumber, phone, isDefault, latitude, longitude } = body;

    // Validate provided fields
    if (locationStreet !== undefined && (typeof locationStreet !== 'string' || locationStreet.trim() === '')) {
      return NextResponse.json(
        { error: 'locationStreet must be a non-empty string', code: 'INVALID_LOCATION_STREET' },
        { status: 400 }
      );
    }

    if (landmark !== undefined && (typeof landmark !== 'string' || landmark.trim() === '')) {
      return NextResponse.json(
        { error: 'landmark must be a non-empty string', code: 'INVALID_LANDMARK' },
        { status: 400 }
      );
    }

    if (path !== undefined && (typeof path !== 'string' || path.trim() === '')) {
      return NextResponse.json(
        { error: 'path must be a non-empty string', code: 'INVALID_PATH' },
        { status: 400 }
      );
    }

    if (phone !== undefined && (typeof phone !== 'string' || phone.trim() === '')) {
      return NextResponse.json(
        { error: 'phone must be a non-empty string', code: 'INVALID_PHONE' },
        { status: 400 }
      );
    }

    if (houseNumber !== undefined && houseNumber !== null && typeof houseNumber !== 'string') {
      return NextResponse.json(
        { error: 'houseNumber must be a string if provided', code: 'INVALID_HOUSE_NUMBER' },
        { status: 400 }
      );
    }

    // Validate latitude if provided
    if (latitude !== undefined && latitude !== null) {
      if (typeof latitude !== 'number' || isNaN(latitude)) {
        return NextResponse.json(
          { error: 'latitude must be a valid number', code: 'INVALID_LATITUDE' },
          { status: 400 }
        );
      }
      if (latitude < -90 || latitude > 90) {
        return NextResponse.json(
          { error: 'latitude must be between -90 and 90', code: 'INVALID_LATITUDE_RANGE' },
          { status: 400 }
        );
      }
    }

    // Validate longitude if provided
    if (longitude !== undefined && longitude !== null) {
      if (typeof longitude !== 'number' || isNaN(longitude)) {
        return NextResponse.json(
          { error: 'longitude must be a valid number', code: 'INVALID_LONGITUDE' },
          { status: 400 }
        );
      }
      if (longitude < -180 || longitude > 180) {
        return NextResponse.json(
          { error: 'longitude must be between -180 and 180', code: 'INVALID_LONGITUDE_RANGE' },
          { status: 400 }
        );
      }
    }

    // If setting this address as default, unset all other defaults
    if (isDefault === true) {
      await db
        .update(addresses)
        .set({ isDefault: false })
        .where(eq(addresses.userId, user.id));
    }

    // Build update object with only provided fields
    const updateData: any = {};
    
    if (locationStreet !== undefined) updateData.locationStreet = locationStreet.trim();
    if (landmark !== undefined) updateData.landmark = landmark.trim();
    if (path !== undefined) updateData.path = path.trim();
    if (houseNumber !== undefined) updateData.houseNumber = houseNumber ? houseNumber.trim() : null;
    if (phone !== undefined) updateData.phone = phone.trim();
    if (isDefault !== undefined) updateData.isDefault = isDefault;
    if (latitude !== undefined) updateData.latitude = latitude !== null ? latitude : null;
    if (longitude !== undefined) updateData.longitude = longitude !== null ? longitude : null;

    // Update address
    const updatedAddress = await db
      .update(addresses)
      .set(updateData)
      .where(and(eq(addresses.id, parseInt(id)), eq(addresses.userId, user.id)))
      .returning();

    if (updatedAddress.length === 0) {
      return NextResponse.json(
        { error: 'Address not found', code: 'ADDRESS_NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json(updatedAddress[0], { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Check if address exists and belongs to user
    const existingAddress = await db
      .select()
      .from(addresses)
      .where(and(eq(addresses.id, parseInt(id)), eq(addresses.userId, user.id)))
      .limit(1);

    if (existingAddress.length === 0) {
      return NextResponse.json(
        { error: 'Address not found', code: 'ADDRESS_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Delete address
    const deletedAddress = await db
      .delete(addresses)
      .where(and(eq(addresses.id, parseInt(id)), eq(addresses.userId, user.id)))
      .returning();

    if (deletedAddress.length === 0) {
      return NextResponse.json(
        { error: 'Address not found', code: 'ADDRESS_NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: 'Address deleted successfully',
        address: deletedAddress[0],
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}
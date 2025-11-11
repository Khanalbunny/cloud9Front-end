import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { addresses } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { id } = params;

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

    const { locationStreet, landmark, path, houseNumber, phone, isDefault, latitude, longitude } = body;

    // Check if at least one field is provided for update
    if (
      locationStreet === undefined &&
      landmark === undefined &&
      path === undefined &&
      houseNumber === undefined &&
      phone === undefined &&
      isDefault === undefined &&
      latitude === undefined &&
      longitude === undefined
    ) {
      return NextResponse.json(
        {
          error: 'At least one field must be provided for update',
          code: 'NO_UPDATE_FIELDS',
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

    // If isDefault is being set to true, first set all other user addresses to false
    if (isDefault === true) {
      await db
        .update(addresses)
        .set({ isDefault: false })
        .where(eq(addresses.userId, user.id));
    }

    // Build update object with only provided fields
    const updateData: any = {
      updatedAt: new Date().toISOString(),
    };

    if (locationStreet !== undefined)
      updateData.locationStreet = locationStreet.trim();
    if (landmark !== undefined) updateData.landmark = landmark.trim();
    if (path !== undefined) updateData.path = path.trim();
    if (houseNumber !== undefined)
      updateData.houseNumber = houseNumber ? houseNumber.trim() : null;
    if (phone !== undefined) updateData.phone = phone.trim();
    if (isDefault !== undefined) updateData.isDefault = isDefault;
    if (latitude !== undefined) updateData.latitude = latitude !== null ? latitude : null;
    if (longitude !== undefined) updateData.longitude = longitude !== null ? longitude : null;

    // Update the address
    const updated = await db
      .update(addresses)
      .set(updateData)
      .where(and(eq(addresses.id, parseInt(id)), eq(addresses.userId, user.id)))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: 'Failed to update address', code: 'UPDATE_FAILED' },
        { status: 500 }
      );
    }

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { id } = params;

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

    const addressToDelete = existingAddress[0];
    const wasDefault = addressToDelete.isDefault;

    // Delete the address
    const deleted = await db
      .delete(addresses)
      .where(and(eq(addresses.id, parseInt(id)), eq(addresses.userId, user.id)))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json(
        { error: 'Failed to delete address', code: 'DELETE_FAILED' },
        { status: 500 }
      );
    }

    // If the deleted address was default, set the first remaining address as default
    if (wasDefault) {
      const remainingAddresses = await db
        .select()
        .from(addresses)
        .where(eq(addresses.userId, user.id))
        .limit(1);

      if (remainingAddresses.length > 0) {
        await db
          .update(addresses)
          .set({ isDefault: true })
          .where(eq(addresses.id, remainingAddresses[0].id));
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Address deleted',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
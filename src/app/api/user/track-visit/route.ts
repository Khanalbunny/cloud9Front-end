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

    // Parse request body for additional tracking data
    const body = await request.json();
    const { 
      batteryLevel, 
      batteryCharging, 
      latitude, 
      longitude,
      browser,
      device,
      deviceModel 
    } = body;

    // Get current user data
    const currentUser = await db
      .select({ visitCount: user.visitCount })
      .from(user)
      .where(eq(user.id, authenticatedUser.id))
      .limit(1);

    if (currentUser.length === 0) {
      return NextResponse.json(
        { error: 'User not found', code: 'USER_NOT_FOUND' },
        { status: 404 }
      );
    }

    const currentVisitCount = currentUser[0].visitCount || 0;

    // Build update object
    const updateData: any = {
      visitCount: currentVisitCount + 1,
      lastVisitAt: new Date(),
      updatedAt: new Date()
    };

    // Update battery status if provided (real-time tracking)
    if (batteryLevel !== undefined) {
      updateData.batteryLevel = batteryLevel.toString();
      updateData.batteryCharging = batteryCharging === true;
      updateData.batteryLastUpdated = new Date();
    }

    // Update location if provided (real-time tracking)
    if (latitude !== undefined && longitude !== undefined) {
      updateData.latitude = latitude;
      updateData.longitude = longitude;
    }

    // Update browser/device info if provided
    if (browser) updateData.browser = browser;
    if (device) updateData.device = device;
    if (deviceModel) updateData.deviceModel = deviceModel;

    // Increment visit count and update tracking data
    const updated = await db
      .update(user)
      .set(updateData)
      .where(eq(user.id, authenticatedUser.id))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: 'Failed to update tracking data', code: 'UPDATE_FAILED' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        visitCount: updated[0].visitCount,
        lastVisitAt: updated[0].lastVisitAt,
        batteryLevel: updated[0].batteryLevel,
        batteryCharging: updated[0].batteryCharging,
        latitude: updated[0].latitude,
        longitude: updated[0].longitude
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
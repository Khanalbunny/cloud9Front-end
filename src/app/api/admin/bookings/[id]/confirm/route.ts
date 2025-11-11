import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { bookings, notifications } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Authentication check
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    // Admin authorization check
    if (!user.isAdmin) {
      return NextResponse.json(
        { error: 'Admin access required', code: 'ADMIN_REQUIRED' },
        { status: 403 }
      );
    }

    // Validate ID parameter
    const id = params.id;
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    const bookingId = parseInt(id);

    // Fetch booking by ID
    const existingBooking = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (existingBooking.length === 0) {
      return NextResponse.json(
        { error: 'Booking not found', code: 'BOOKING_NOT_FOUND' },
        { status: 404 }
      );
    }

    const booking = existingBooking[0];

    // Check if booking is already confirmed
    if (booking.status === 'confirmed') {
      return NextResponse.json(
        { error: 'Booking is already confirmed', code: 'ALREADY_CONFIRMED' },
        { status: 400 }
      );
    }

    // Update booking status to confirmed
    const updatedBooking = await db
      .update(bookings)
      .set({
        status: 'confirmed',
        updatedAt: Date.now(),
      })
      .where(eq(bookings.id, bookingId))
      .returning();

    // Create notification for the user
    await db.insert(notifications).values({
      userId: booking.userId,
      title: 'Booking Confirmed! ✅',
      message: `Your table booking for ${booking.bookingDate} at ${booking.bookingTime} has been confirmed!`,
      type: 'general',
      isRead: false,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json(updatedBooking[0], { status: 200 });
  } catch (error) {
    console.error('POST /api/admin/bookings/[id]/confirm error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
      },
      { status: 500 }
    );
  }
}
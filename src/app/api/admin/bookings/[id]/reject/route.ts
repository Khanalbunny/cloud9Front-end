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

    // Admin check
    if (!user.isAdmin) {
      return NextResponse.json(
        { error: 'Admin access required', code: 'ADMIN_REQUIRED' },
        { status: 403 }
      );
    }

    // Validate ID
    const bookingId = parseInt(params.id);
    if (!params.id || isNaN(bookingId)) {
      return NextResponse.json(
        { error: 'Valid booking ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    // Fetch booking
    const booking = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .limit(1);

    if (booking.length === 0) {
      return NextResponse.json(
        { error: 'Booking not found', code: 'BOOKING_NOT_FOUND' },
        { status: 404 }
      );
    }

    const existingBooking = booking[0];

    // Check if already cancelled
    if (existingBooking.status === 'cancelled') {
      return NextResponse.json(
        { error: 'Booking is already cancelled', code: 'ALREADY_CANCELLED' },
        { status: 400 }
      );
    }

    // Update booking status to cancelled
    const updatedBooking = await db
      .update(bookings)
      .set({
        status: 'cancelled',
        updatedAt: Date.now(),
      })
      .where(eq(bookings.id, bookingId))
      .returning();

    // Create notification for the user
    if (existingBooking.userId) {
      await db.insert(notifications).values({
        userId: existingBooking.userId,
        title: 'Booking Declined ❌',
        message: `Your table booking for ${existingBooking.bookingDate} at ${existingBooking.bookingTime} has been declined. Please contact us for more information.`,
        type: 'general',
        isRead: false,
        createdAt: new Date().toISOString(),
      });
    }

    return NextResponse.json(updatedBooking[0], { status: 200 });
  } catch (error) {
    console.error('POST /api/admin/bookings/[id]/reject error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
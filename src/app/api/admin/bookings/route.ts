import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { bookings, user } from '@/db/schema';
import { eq, desc, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // Authentication check
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    // Admin access check
    if (!currentUser.isAdmin) {
      return NextResponse.json(
        { error: 'Admin access required', code: 'ADMIN_REQUIRED' },
        { status: 403 }
      );
    }

    // Extract query parameters
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    // Build query with LEFT JOIN to user table
    let query = db
      .select({
        id: bookings.id,
        userId: bookings.userId,
        name: bookings.name,
        email: bookings.email,
        phone: bookings.phone,
        bookingDate: bookings.bookingDate,
        bookingTime: bookings.bookingTime,
        guests: bookings.guests,
        notes: bookings.notes,
        status: bookings.status,
        createdAt: bookings.createdAt,
        updatedAt: bookings.updatedAt,
        userName: user.name,
        userEmail: user.email,
        userPhone: user.phone,
      })
      .from(bookings)
      .leftJoin(user, eq(bookings.userId, user.id));

    // Apply status filter if provided
    if (status) {
      query = query.where(eq(bookings.status, status));
    }

    // Order by bookingDate DESC, then createdAt DESC
    const results = await query.orderBy(desc(bookings.bookingDate), desc(bookings.createdAt));

    // Format response with nested user object
    const formattedBookings = results.map((booking) => ({
      id: booking.id,
      userId: booking.userId,
      name: booking.name,
      email: booking.email,
      phone: booking.phone,
      bookingDate: booking.bookingDate,
      bookingTime: booking.bookingTime,
      guests: booking.guests,
      notes: booking.notes,
      status: booking.status,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
      user: booking.userId
        ? {
            id: booking.userId,
            name: booking.userName,
            email: booking.userEmail,
            phone: booking.userPhone,
          }
        : null,
    }));

    return NextResponse.json(formattedBookings, { status: 200 });
  } catch (error) {
    console.error('GET admin bookings error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error') },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { bookings, notifications, user } from '@/db/schema';
import { eq, and, ne, desc } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    const body = await request.json();

    // SECURITY: Check if userId provided in request body
    if ('userId' in body || 'user_id' in body) {
      return NextResponse.json(
        {
          error: 'User ID cannot be provided in request body',
          code: 'USER_ID_NOT_ALLOWED',
        },
        { status: 400 }
      );
    }

    const { name, email, phone, bookingDate, bookingTime, guests, notes } = body;

    // Validate required fields
    if (!name || !email || !phone || !bookingDate || !bookingTime || guests === undefined) {
      return NextResponse.json(
        {
          error: 'Missing required fields: name, email, phone, bookingDate, bookingTime, guests',
          code: 'MISSING_REQUIRED_FIELDS',
        },
        { status: 400 }
      );
    }

    // Validate fields are non-empty
    if (
      typeof name !== 'string' ||
      name.trim() === '' ||
      typeof email !== 'string' ||
      email.trim() === '' ||
      typeof phone !== 'string' ||
      phone.trim() === '' ||
      typeof bookingDate !== 'string' ||
      bookingDate.trim() === '' ||
      typeof bookingTime !== 'string' ||
      bookingTime.trim() === ''
    ) {
      return NextResponse.json(
        {
          error: 'All required fields must be non-empty strings',
          code: 'INVALID_FIELD_VALUES',
        },
        { status: 400 }
      );
    }

    // Validate guests is a positive integer
    const guestsNum = parseInt(guests);
    if (isNaN(guestsNum) || guestsNum <= 0) {
      return NextResponse.json(
        {
          error: 'Guests must be a positive integer',
          code: 'INVALID_GUESTS',
        },
        { status: 400 }
      );
    }

    // Validate bookingDate format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(bookingDate)) {
      return NextResponse.json(
        {
          error: 'Invalid booking date format. Expected YYYY-MM-DD',
          code: 'INVALID_DATE_FORMAT',
        },
        { status: 400 }
      );
    }

    // Validate bookingTime format (HH:MM)
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(bookingTime)) {
      return NextResponse.json(
        {
          error: 'Invalid booking time format. Expected HH:MM',
          code: 'INVALID_TIME_FORMAT',
        },
        { status: 400 }
      );
    }

    // Check for duplicate booking
    const existingBooking = await db
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.userId, currentUser.id),
          eq(bookings.bookingDate, bookingDate),
          ne(bookings.status, 'cancelled')
        )
      )
      .limit(1);

    if (existingBooking.length > 0) {
      return NextResponse.json(
        {
          error: 'You already have a booking for this date. Please choose a different date or cancel your existing booking.',
          code: 'DUPLICATE_BOOKING',
        },
        { status: 409 }
      );
    }

    // Create booking
    const now = Date.now();
    const newBooking = await db
      .insert(bookings)
      .values({
        userId: currentUser.id,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        bookingDate: bookingDate.trim(),
        bookingTime: bookingTime.trim(),
        guests: guestsNum,
        notes: notes ? notes.trim() : null,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    // Find admin user(s) and create notification
    try {
      const adminUsers = await db
        .select()
        .from(user)
        .where(eq(user.isAdmin, true));

      if (adminUsers.length > 0) {
        const notificationPromises = adminUsers.map((admin) =>
          db.insert(notifications).values({
            userId: admin.id,
            title: 'New Table Booking Request',
            message: `New table booking request from ${name.trim()} for ${bookingDate} at ${bookingTime}`,
            type: 'general',
            isRead: false,
            createdAt: new Date().toISOString(),
          })
        );

        await Promise.all(notificationPromises);
      }
    } catch (notificationError) {
      console.error('Failed to create admin notification:', notificationError);
      // Don't fail the booking creation if notification fails
    }

    return NextResponse.json(newBooking[0], { status: 201 });
  } catch (error) {
    console.error('POST /api/bookings error:', error);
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
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    const userBookings = await db
      .select()
      .from(bookings)
      .where(eq(bookings.userId, currentUser.id))
      .orderBy(desc(bookings.bookingDate), desc(bookings.createdAt));

    return NextResponse.json(userBookings, { status: 200 });
  } catch (error) {
    console.error('GET /api/bookings error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}
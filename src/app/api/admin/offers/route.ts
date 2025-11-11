import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { offers, user, offerNotifications, notifications } from '@/db/schema';
import { eq, desc, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';
import { sendOfferNotificationEmail } from '@/lib/email';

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

    // Admin authorization check
    if (!authenticatedUser.isAdmin) {
      return NextResponse.json(
        { error: 'Admin access required', code: 'ADMIN_ACCESS_REQUIRED' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      code,
      title,
      type,
      value,
      minOrder,
      startDate,
      endDate,
      usageLimit,
      perUserLimit,
    } = body;

    // Validate required fields
    if (!code) {
      return NextResponse.json(
        { error: 'Code is required', code: 'CODE_REQUIRED' },
        { status: 400 }
      );
    }

    if (!title) {
      return NextResponse.json(
        { error: 'Title is required', code: 'TITLE_REQUIRED' },
        { status: 400 }
      );
    }

    if (!type) {
      return NextResponse.json(
        { error: 'Type is required', code: 'TYPE_REQUIRED' },
        { status: 400 }
      );
    }

    if (value === undefined || value === null) {
      return NextResponse.json(
        { error: 'Value is required', code: 'VALUE_REQUIRED' },
        { status: 400 }
      );
    }

    if (minOrder === undefined || minOrder === null) {
      return NextResponse.json(
        { error: 'Minimum order is required', code: 'MIN_ORDER_REQUIRED' },
        { status: 400 }
      );
    }

    if (!startDate) {
      return NextResponse.json(
        { error: 'Start date is required', code: 'START_DATE_REQUIRED' },
        { status: 400 }
      );
    }

    if (!endDate) {
      return NextResponse.json(
        { error: 'End date is required', code: 'END_DATE_REQUIRED' },
        { status: 400 }
      );
    }

    // Validate code format (uppercase alphanumeric, no spaces)
    const codeRegex = /^[A-Z0-9]+$/;
    if (!codeRegex.test(code)) {
      return NextResponse.json(
        {
          error: 'Code must be uppercase alphanumeric with no spaces',
          code: 'INVALID_CODE_FORMAT',
        },
        { status: 400 }
      );
    }

    // Check if code already exists
    const existingOffer = await db
      .select()
      .from(offers)
      .where(eq(offers.code, code))
      .limit(1);

    if (existingOffer.length > 0) {
      return NextResponse.json(
        { error: 'Offer code already exists', code: 'DUPLICATE_CODE' },
        { status: 409 }
      );
    }

    // Validate type
    if (type !== 'flat' && type !== 'percentage') {
      return NextResponse.json(
        {
          error: 'Type must be either "flat" or "percentage"',
          code: 'INVALID_TYPE',
        },
        { status: 400 }
      );
    }

    // Validate value
    if (value <= 0) {
      return NextResponse.json(
        { error: 'Value must be greater than 0', code: 'INVALID_VALUE' },
        { status: 400 }
      );
    }

    // Validate percentage value
    if (type === 'percentage' && value > 100) {
      return NextResponse.json(
        {
          error: 'Percentage value must be less than or equal to 100',
          code: 'INVALID_PERCENTAGE_VALUE',
        },
        { status: 400 }
      );
    }

    // Validate minOrder
    if (minOrder < 0) {
      return NextResponse.json(
        {
          error: 'Minimum order must be greater than or equal to 0',
          code: 'INVALID_MIN_ORDER',
        },
        { status: 400 }
      );
    }

    // Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime())) {
      return NextResponse.json(
        {
          error: 'Start date must be a valid ISO datetime string',
          code: 'INVALID_START_DATE',
        },
        { status: 400 }
      );
    }

    if (isNaN(end.getTime())) {
      return NextResponse.json(
        {
          error: 'End date must be a valid ISO datetime string',
          code: 'INVALID_END_DATE',
        },
        { status: 400 }
      );
    }

    if (start >= end) {
      return NextResponse.json(
        {
          error: 'Start date must be before end date',
          code: 'INVALID_DATE_RANGE',
        },
        { status: 400 }
      );
    }

    // Validate usage limits if provided
    if (usageLimit !== undefined && usageLimit !== null) {
      if (!Number.isInteger(usageLimit) || usageLimit <= 0) {
        return NextResponse.json(
          {
            error: 'Usage limit must be a positive integer',
            code: 'INVALID_USAGE_LIMIT',
          },
          { status: 400 }
        );
      }
    }

    if (perUserLimit !== undefined && perUserLimit !== null) {
      if (!Number.isInteger(perUserLimit) || perUserLimit <= 0) {
        return NextResponse.json(
          {
            error: 'Per user limit must be a positive integer',
            code: 'INVALID_PER_USER_LIMIT',
          },
          { status: 400 }
        );
      }
    }

    // Determine status based on end date
    const now = new Date();
    const offerStatus = end < now ? 'expired' : 'active';

    // Create the offer
    const currentTimestamp = new Date().toISOString();
    const newOffer = await db
      .insert(offers)
      .values({
        code: code.trim(),
        title: title.trim(),
        type,
        value,
        minOrder,
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        usageLimit: usageLimit || null,
        usageCount: 0,
        perUserLimit: perUserLimit || null,
        status: offerStatus,
        createdAt: currentTimestamp,
        updatedAt: currentTimestamp,
      })
      .returning();

    const offer = newOffer[0];

    // Send notifications to all users
    try {
      const allUsers = await db.select().from(user).where(eq(user.isDeleted, false));

      // Send email and in-app notifications to all users
      for (const usr of allUsers) {
        // Send email notification
        if (usr.email) {
          await sendOfferNotificationEmail(usr.email, {
            title: offer.title,
            code: offer.code,
            type: offer.type,
            value: offer.value,
            minOrder: offer.minOrder,
            startDate: offer.startDate,
            endDate: offer.endDate,
          });
        }

        // Create in-app notification
        await db.insert(notifications).values({
          userId: usr.id,
          title: '🎉 New Offer Available!',
          message: `Check out our latest offer: ${offer.title} - Use code ${offer.code} to save!`,
          type: 'offer',
          isRead: false,
          createdAt: currentTimestamp,
        });

        // Record notification sent
        await db.insert(offerNotifications).values({
          offerId: offer.id,
          userId: usr.id,
          notificationSent: true,
          emailSent: true,
          createdAt: currentTimestamp,
        });
      }

      console.log(`✅ Sent offer notifications to ${allUsers.length} users`);
    } catch (notificationError) {
      console.error('Error sending offer notifications:', notificationError);
      // Don't fail offer creation if notifications fail
    }

    return NextResponse.json(offer, { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Authentication check
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'AUTHENTICATION_REQUIRED' },
        { status: 401 }
      );
    }

    // Admin authorization check
    if (!user.isAdmin) {
      return NextResponse.json(
        { error: 'Admin access required', code: 'ADMIN_ACCESS_REQUIRED' },
        { status: 403 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status');
    const limit = Math.min(
      parseInt(searchParams.get('limit') ?? '50'),
      100
    );
    const offset = parseInt(searchParams.get('offset') ?? '0');

    // Build query
    let query = db.select().from(offers);

    // Apply status filter if provided
    if (status) {
      if (
        status !== 'active' &&
        status !== 'inactive' &&
        status !== 'expired'
      ) {
        return NextResponse.json(
          {
            error:
              'Status must be one of: active, inactive, expired',
            code: 'INVALID_STATUS',
          },
          { status: 400 }
        );
      }
      query = query.where(eq(offers.status, status));
    }

    // Get total count
    const allOffers = await query;
    const total = allOffers.length;

    // Apply pagination and ordering
    const results = await query
      .orderBy(desc(offers.createdAt))
      .limit(limit)
      .offset(offset);

    return NextResponse.json({
      offers: results,
      total,
    });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { loyaltyPoints, loyaltyTransactions } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    // Authentication check
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    // Parse request body
    const body = await request.json();
    const { points } = body;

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

    // Validate points field
    if (!points) {
      return NextResponse.json(
        {
          error: 'Points field is required',
          code: 'MISSING_REQUIRED_FIELD',
        },
        { status: 400 }
      );
    }

    // Validate points is positive integer
    if (!Number.isInteger(points) || points <= 0) {
      return NextResponse.json(
        {
          error: 'Points must be a positive integer',
          code: 'INVALID_POINTS',
        },
        { status: 400 }
      );
    }

    // Fetch user's loyalty record
    const userLoyalty = await db
      .select()
      .from(loyaltyPoints)
      .where(eq(loyaltyPoints.userId, user.id))
      .limit(1);

    // Check if user has loyalty record
    if (userLoyalty.length === 0) {
      return NextResponse.json(
        {
          error: 'No loyalty record found for user',
          code: 'LOYALTY_RECORD_NOT_FOUND',
        },
        { status: 404 }
      );
    }

    const loyalty = userLoyalty[0];

    // Check if user has sufficient balance
    if (loyalty.currentBalance < points) {
      return NextResponse.json(
        {
          error: `Insufficient balance. Current balance: ${loyalty.currentBalance} points, requested: ${points} points`,
          code: 'INSUFFICIENT_BALANCE',
        },
        { status: 400 }
      );
    }

    // Calculate discount amount
    const discount = points * (1 / loyalty.conversionRate);

    // Update loyalty points
    const updatedLoyalty = await db
      .update(loyaltyPoints)
      .set({
        pointsRedeemed: loyalty.pointsRedeemed + points,
        currentBalance: loyalty.currentBalance - points,
        updatedAt: new Date().toISOString(),
      })
      .where(and(eq(loyaltyPoints.id, loyalty.id), eq(loyaltyPoints.userId, user.id)))
      .returning();

    if (updatedLoyalty.length === 0) {
      return NextResponse.json(
        {
          error: 'Failed to update loyalty points',
          code: 'UPDATE_FAILED',
        },
        { status: 500 }
      );
    }

    // Create loyalty transaction record
    const transaction = await db
      .insert(loyaltyTransactions)
      .values({
        userId: user.id,
        orderId: null,
        type: 'redeemed',
        points: -points,
        description: `Redeemed ${points} points for Rs. ${discount.toFixed(2)} discount`,
        createdAt: new Date().toISOString(),
      })
      .returning();

    // Return redemption details
    return NextResponse.json(
      {
        success: true,
        pointsRedeemed: points,
        discountAmount: parseFloat(discount.toFixed(2)),
        newBalance: updatedLoyalty[0].currentBalance,
        transaction: {
          id: transaction[0].id,
          type: transaction[0].type,
          points: transaction[0].points,
          description: transaction[0].description,
          createdAt: transaction[0].createdAt,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
        code: 'INTERNAL_SERVER_ERROR',
      },
      { status: 500 }
    );
  }
}
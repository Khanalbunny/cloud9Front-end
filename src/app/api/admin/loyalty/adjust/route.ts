import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { loyaltyPoints, loyaltyTransactions, user } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    // Authentication check
    const adminUser = await getCurrentUser(request);
    if (!adminUser) {
      return NextResponse.json({ 
        error: 'Authentication required',
        code: 'UNAUTHORIZED' 
      }, { status: 401 });
    }

    // Admin authorization check
    if (!adminUser.isAdmin) {
      return NextResponse.json({ 
        error: 'Admin access required',
        code: 'FORBIDDEN' 
      }, { status: 403 });
    }

    // Parse request body
    const body = await request.json();
    const { userId, points, description, type = 'adjusted' } = body;

    // Validate required fields
    if (!userId) {
      return NextResponse.json({ 
        error: 'userId is required',
        code: 'MISSING_USER_ID' 
      }, { status: 400 });
    }

    if (points === undefined || points === null) {
      return NextResponse.json({ 
        error: 'points is required',
        code: 'MISSING_POINTS' 
      }, { status: 400 });
    }

    if (!description || typeof description !== 'string' || description.trim() === '') {
      return NextResponse.json({ 
        error: 'description is required and must be non-empty',
        code: 'MISSING_DESCRIPTION' 
      }, { status: 400 });
    }

    // Validate points is a non-zero integer
    const pointsNum = parseInt(points);
    if (isNaN(pointsNum) || pointsNum === 0) {
      return NextResponse.json({ 
        error: 'points must be a non-zero integer',
        code: 'INVALID_POINTS' 
      }, { status: 400 });
    }

    // Check if user exists
    const targetUser = await db.select()
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);

    if (targetUser.length === 0) {
      return NextResponse.json({ 
        error: 'User not found',
        code: 'USER_NOT_FOUND' 
      }, { status: 404 });
    }

    // Check if user has loyalty points record
    const existingLoyalty = await db.select()
      .from(loyaltyPoints)
      .where(eq(loyaltyPoints.userId, userId))
      .limit(1);

    let currentLoyalty;
    const now = new Date().toISOString();

    if (existingLoyalty.length === 0) {
      // Create new loyalty points record
      if (pointsNum < 0) {
        return NextResponse.json({ 
          error: 'Cannot create negative balance for new user',
          code: 'NEGATIVE_BALANCE_ERROR' 
        }, { status: 400 });
      }

      const newLoyalty = await db.insert(loyaltyPoints)
        .values({
          userId,
          pointsEarned: pointsNum,
          pointsRedeemed: 0,
          currentBalance: pointsNum,
          conversionRate: 0.05,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      currentLoyalty = newLoyalty[0];
    } else {
      currentLoyalty = existingLoyalty[0];

      // Calculate new balance
      const newBalance = currentLoyalty.currentBalance + pointsNum;

      // Check if balance would go negative
      if (newBalance < 0) {
        return NextResponse.json({ 
          error: `Insufficient balance. Current balance: ${currentLoyalty.currentBalance}, attempted adjustment: ${pointsNum}`,
          code: 'INSUFFICIENT_BALANCE' 
        }, { status: 400 });
      }

      // Update loyalty points
      let updateData;
      if (pointsNum > 0) {
        updateData = {
          pointsEarned: currentLoyalty.pointsEarned + pointsNum,
          currentBalance: newBalance,
          updatedAt: now,
        };
      } else {
        updateData = {
          pointsRedeemed: currentLoyalty.pointsRedeemed + Math.abs(pointsNum),
          currentBalance: newBalance,
          updatedAt: now,
        };
      }

      const updatedLoyalty = await db.update(loyaltyPoints)
        .set(updateData)
        .where(eq(loyaltyPoints.userId, userId))
        .returning();

      currentLoyalty = updatedLoyalty[0];
    }

    // Create loyalty transaction record
    const transaction = await db.insert(loyaltyTransactions)
      .values({
        userId,
        orderId: null,
        type,
        points: pointsNum,
        description: description.trim(),
        createdAt: now,
      })
      .returning();

    // Return success response
    return NextResponse.json({
      success: true,
      userId,
      adjustedPoints: pointsNum,
      newBalance: currentLoyalty.currentBalance,
      transaction: {
        id: transaction[0].id,
        type: transaction[0].type,
        points: transaction[0].points,
        description: transaction[0].description,
        createdAt: transaction[0].createdAt,
      }
    }, { status: 200 });

  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
      code: 'INTERNAL_SERVER_ERROR' 
    }, { status: 500 });
  }
}
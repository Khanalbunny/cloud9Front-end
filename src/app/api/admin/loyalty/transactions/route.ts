import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { loyaltyTransactions, user, orders } from '@/db/schema';
import { eq, and, gte, lte, desc, sql } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // Authentication check
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    // Admin authorization check
    if (!currentUser.isAdmin) {
      return NextResponse.json({ 
        error: 'Admin access required',
        code: 'FORBIDDEN'
      }, { status: 403 });
    }

    const searchParams = request.nextUrl.searchParams;
    
    // Parse query parameters
    const userIdFilter = searchParams.get('userId');
    const typeFilter = searchParams.get('type');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '50'), 200);
    const offset = parseInt(searchParams.get('offset') ?? '0');

    // Validate type parameter if provided
    const validTypes = ['earned', 'redeemed', 'expired', 'adjusted'];
    if (typeFilter && !validTypes.includes(typeFilter)) {
      return NextResponse.json({ 
        error: `Invalid type parameter. Must be one of: ${validTypes.join(', ')}`,
        code: 'INVALID_TYPE'
      }, { status: 400 });
    }

    // Validate date parameters
    if (startDate && isNaN(Date.parse(startDate))) {
      return NextResponse.json({ 
        error: 'Invalid startDate format. Use ISO 8601 format',
        code: 'INVALID_START_DATE'
      }, { status: 400 });
    }

    if (endDate && isNaN(Date.parse(endDate))) {
      return NextResponse.json({ 
        error: 'Invalid endDate format. Use ISO 8601 format',
        code: 'INVALID_END_DATE'
      }, { status: 400 });
    }

    // Build WHERE conditions
    const conditions = [];
    
    if (userIdFilter) {
      conditions.push(eq(loyaltyTransactions.userId, userIdFilter));
    }
    
    if (typeFilter) {
      conditions.push(eq(loyaltyTransactions.type, typeFilter));
    }
    
    if (startDate) {
      conditions.push(gte(loyaltyTransactions.createdAt, startDate));
    }
    
    if (endDate) {
      conditions.push(lte(loyaltyTransactions.createdAt, endDate));
    }

    // Build the query with JOINs
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const transactionsQuery = db
      .select({
        id: loyaltyTransactions.id,
        userId: loyaltyTransactions.userId,
        userName: user.name,
        userEmail: user.email,
        orderId: loyaltyTransactions.orderId,
        orderAmount: orders.totalAmount,
        type: loyaltyTransactions.type,
        points: loyaltyTransactions.points,
        description: loyaltyTransactions.description,
        createdAt: loyaltyTransactions.createdAt,
      })
      .from(loyaltyTransactions)
      .innerJoin(user, eq(loyaltyTransactions.userId, user.id))
      .leftJoin(orders, eq(loyaltyTransactions.orderId, orders.id))
      .where(whereClause)
      .orderBy(desc(loyaltyTransactions.createdAt))
      .limit(limit)
      .offset(offset);

    const transactions = await transactionsQuery;

    // Get total count for the same filters
    const countQuery = db
      .select({ count: sql<number>`count(*)` })
      .from(loyaltyTransactions)
      .where(whereClause);

    const countResult = await countQuery;
    const total = countResult[0]?.count ?? 0;

    // Calculate summary statistics with the same filters
    const summaryQuery = db
      .select({
        type: loyaltyTransactions.type,
        totalPoints: sql<number>`sum(${loyaltyTransactions.points})`,
      })
      .from(loyaltyTransactions)
      .where(whereClause)
      .groupBy(loyaltyTransactions.type);

    const summaryResults = await summaryQuery;

    // Process summary
    let totalEarned = 0;
    let totalRedeemed = 0;

    summaryResults.forEach((item) => {
      const points = item.totalPoints || 0;
      if (item.type === 'earned') {
        totalEarned += points;
      } else if (item.type === 'redeemed') {
        totalRedeemed += Math.abs(points);
      } else if (item.type === 'expired') {
        totalRedeemed += Math.abs(points);
      } else if (item.type === 'adjusted') {
        if (points > 0) {
          totalEarned += points;
        } else {
          totalRedeemed += Math.abs(points);
        }
      }
    });

    const netPoints = totalEarned - totalRedeemed;

    return NextResponse.json({
      transactions,
      total,
      summary: {
        totalEarned,
        totalRedeemed,
        netPoints
      }
    }, { status: 200 });

  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
    }, { status: 500 });
  }
}
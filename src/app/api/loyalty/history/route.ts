import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { loyaltyTransactions, orders } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // Authentication check
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;

    // Parse and validate pagination parameters
    const limitParam = searchParams.get('limit');
    const offsetParam = searchParams.get('offset');
    const typeParam = searchParams.get('type');

    const limit = Math.min(
      limitParam ? parseInt(limitParam) : 20,
      50
    );
    const offset = offsetParam ? parseInt(offsetParam) : 0;

    // Validate pagination parameters
    if (isNaN(limit) || limit < 1) {
      return NextResponse.json(
        { error: 'Invalid limit parameter', code: 'INVALID_LIMIT' },
        { status: 400 }
      );
    }

    if (isNaN(offset) || offset < 0) {
      return NextResponse.json(
        { error: 'Invalid offset parameter', code: 'INVALID_OFFSET' },
        { status: 400 }
      );
    }

    // Build WHERE conditions
    let whereConditions = eq(loyaltyTransactions.userId, user.id);

    // Add type filter if provided
    if (typeParam) {
      whereConditions = and(
        whereConditions,
        eq(loyaltyTransactions.type, typeParam)
      ) as any;
    }

    // Fetch transactions with LEFT JOIN to orders
    const transactions = await db
      .select({
        id: loyaltyTransactions.id,
        orderId: loyaltyTransactions.orderId,
        orderAmount: orders.totalAmount,
        type: loyaltyTransactions.type,
        points: loyaltyTransactions.points,
        description: loyaltyTransactions.description,
        createdAt: loyaltyTransactions.createdAt,
      })
      .from(loyaltyTransactions)
      .leftJoin(orders, eq(loyaltyTransactions.orderId, orders.id))
      .where(whereConditions)
      .orderBy(desc(loyaltyTransactions.createdAt))
      .limit(limit)
      .offset(offset);

    // Get total count for pagination metadata
    const totalCountResult = await db
      .select({ count: loyaltyTransactions.id })
      .from(loyaltyTransactions)
      .where(whereConditions);

    const total = totalCountResult.length;

    // Return formatted response
    return NextResponse.json({
      transactions: transactions.map(tx => ({
        id: tx.id,
        orderId: tx.orderId,
        orderAmount: tx.orderAmount,
        type: tx.type,
        points: tx.points,
        description: tx.description,
        createdAt: tx.createdAt,
      })),
      total,
    });
  } catch (error) {
    console.error('GET loyalty transactions error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
        code: 'INTERNAL_ERROR'
      },
      { status: 500 }
    );
  }
}
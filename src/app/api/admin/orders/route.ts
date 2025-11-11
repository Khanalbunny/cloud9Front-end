import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { orders, user } from '@/db/schema';
import { and, gte, lte, eq, desc, count } from 'drizzle-orm';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // Verify admin authentication
    const session = await auth.api.getSession({ headers: await headers() });
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    // Verify user is admin
    const userRecord = await db
      .select({ isAdmin: user.isAdmin })
      .from(user)
      .where(eq(user.id, session.user.id))
      .limit(1);

    if (!userRecord[0]?.isAdmin) {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    
    // Extract and validate parameters
    const status = searchParams.get('status');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const limitParam = searchParams.get('limit');
    const offsetParam = searchParams.get('offset');

    // Validate and set pagination
    let limit = 50;
    let offset = 0;

    if (limitParam) {
      const parsedLimit = parseInt(limitParam);
      if (isNaN(parsedLimit) || parsedLimit < 1) {
        return NextResponse.json(
          { 
            error: 'Invalid limit parameter. Must be a positive integer.',
            code: 'INVALID_LIMIT'
          },
          { status: 400 }
        );
      }
      limit = Math.min(parsedLimit, 200);
    }

    if (offsetParam) {
      const parsedOffset = parseInt(offsetParam);
      if (isNaN(parsedOffset) || parsedOffset < 0) {
        return NextResponse.json(
          { 
            error: 'Invalid offset parameter. Must be a non-negative integer.',
            code: 'INVALID_OFFSET'
          },
          { status: 400 }
        );
      }
      offset = parsedOffset;
    }

    // Validate date parameters
    if (startDate) {
      const startDateObj = new Date(startDate);
      if (isNaN(startDateObj.getTime())) {
        return NextResponse.json(
          { 
            error: 'Invalid startDate parameter. Must be a valid ISO date string.',
            code: 'INVALID_START_DATE'
          },
          { status: 400 }
        );
      }
    }

    if (endDate) {
      const endDateObj = new Date(endDate);
      if (isNaN(endDateObj.getTime())) {
        return NextResponse.json(
          { 
            error: 'Invalid endDate parameter. Must be a valid ISO date string.',
            code: 'INVALID_END_DATE'
          },
          { status: 400 }
        );
      }
    }

    // Build where conditions
    const conditions = [];

    if (status) {
      conditions.push(eq(orders.status, status));
    }

    if (startDate) {
      conditions.push(gte(orders.createdAt, startDate));
    }

    if (endDate) {
      conditions.push(lte(orders.createdAt, endDate));
    }

    // Build queries with conditions
    let ordersQuery = db.select().from(orders);
    let countQuery = db.select({ count: count() }).from(orders);

    if (conditions.length > 0) {
      const whereCondition = and(...conditions);
      ordersQuery = ordersQuery.where(whereCondition);
      countQuery = countQuery.where(whereCondition);
    }

    // Execute queries
    const [orderResults, totalResults] = await Promise.all([
      ordersQuery
        .orderBy(desc(orders.createdAt))
        .limit(limit)
        .offset(offset),
      countQuery
    ]);

    const total = totalResults[0]?.count || 0;

    return NextResponse.json(
      {
        orders: orderResults,
        total,
        limit,
        offset
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('GET orders error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
        code: 'INTERNAL_SERVER_ERROR'
      },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { user, loyaltyPoints } from '@/db/schema';
import { eq, or, like, desc, sql } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    if (!currentUser.isAdmin) {
      return NextResponse.json({ 
        error: 'Admin access required',
        code: 'FORBIDDEN' 
      }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const limitParam = searchParams.get('limit');
    const offsetParam = searchParams.get('offset');
    const search = searchParams.get('search');

    const limit = limitParam ? Math.min(parseInt(limitParam), 100) : 50;
    const offset = offsetParam ? parseInt(offsetParam) : 0;

    if (isNaN(limit) || limit < 1) {
      return NextResponse.json({ 
        error: 'Invalid limit parameter',
        code: 'INVALID_LIMIT' 
      }, { status: 400 });
    }

    if (isNaN(offset) || offset < 0) {
      return NextResponse.json({ 
        error: 'Invalid offset parameter',
        code: 'INVALID_OFFSET' 
      }, { status: 400 });
    }

    let query = db
      .select({
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        pointsEarned: sql<number>`COALESCE(${loyaltyPoints.pointsEarned}, 0)`,
        pointsRedeemed: sql<number>`COALESCE(${loyaltyPoints.pointsRedeemed}, 0)`,
        currentBalance: sql<number>`COALESCE(${loyaltyPoints.currentBalance}, 0)`,
        conversionRate: sql<number>`COALESCE(${loyaltyPoints.conversionRate}, 0.05)`,
        loyaltyCreatedAt: loyaltyPoints.createdAt,
      })
      .from(user)
      .leftJoin(loyaltyPoints, eq(user.id, loyaltyPoints.userId));

    let countQuery = db
      .select({ count: sql<number>`count(*)` })
      .from(user);

    if (search) {
      const searchCondition = or(
        like(user.name, `%${search}%`),
        like(user.email, `%${search}%`)
      );
      query = query.where(searchCondition);
      countQuery = countQuery.where(searchCondition);
    }

    query = query
      .orderBy(desc(sql`COALESCE(${loyaltyPoints.currentBalance}, 0)`))
      .limit(limit)
      .offset(offset);

    const [users, totalCount] = await Promise.all([
      query,
      countQuery
    ]);

    const total = totalCount[0]?.count || 0;

    return NextResponse.json({
      users: users.map(u => ({
        userId: u.userId,
        userName: u.userName,
        userEmail: u.userEmail,
        pointsEarned: u.pointsEarned,
        pointsRedeemed: u.pointsRedeemed,
        currentBalance: u.currentBalance,
        conversionRate: u.conversionRate,
        loyaltyCreatedAt: u.loyaltyCreatedAt
      })),
      total
    }, { status: 200 });

  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}
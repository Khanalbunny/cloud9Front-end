import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { recommendations, menuItems, orderItems, user } from '@/db/schema';
import { eq, sql, desc, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // Authentication required
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json({ 
        error: 'Authentication required',
        code: 'AUTHENTICATION_REQUIRED' 
      }, { status: 401 });
    }

    // Admin check
    if (!currentUser.isAdmin) {
      return NextResponse.json({ 
        error: 'Admin access required',
        code: 'FORBIDDEN' 
      }, { status: 403 });
    }

    // Calculate total recommendations count
    const totalRecommendationsResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(recommendations);
    const totalRecommendations = totalRecommendationsResult[0]?.count || 0;

    // Calculate unique users with recommendations
    const uniqueUsersResult = await db
      .select({ count: sql<number>`count(distinct ${recommendations.userId})` })
      .from(recommendations);
    const uniqueUsers = uniqueUsersResult[0]?.count || 0;

    // Breakdown by reason
    const reasonBreakdown = await db
      .select({
        reason: recommendations.reason,
        count: sql<number>`count(*)`
      })
      .from(recommendations)
      .groupBy(recommendations.reason);

    const byReason = {
      popular: 0,
      trending: 0,
      past_order: 0,
      time_based: 0,
      admin_pick: 0
    };

    reasonBreakdown.forEach(item => {
      const reason = item.reason as keyof typeof byReason;
      if (reason in byReason) {
        byReason[reason] = item.count;
      }
    });

    // Top 10 most recommended menu items with detailed stats
    const topRecommendedQuery = await db
      .select({
        menuItemId: recommendations.menuItemId,
        name: menuItems.name,
        category: menuItems.category,
        price: menuItems.price,
        imageUrl: menuItems.imageUrl,
        timesRecommended: sql<number>`count(${recommendations.id})`,
        averageScore: sql<number>`avg(${recommendations.score})`
      })
      .from(recommendations)
      .leftJoin(menuItems, eq(recommendations.menuItemId, menuItems.id))
      .groupBy(recommendations.menuItemId, menuItems.name, menuItems.category, menuItems.price, menuItems.imageUrl)
      .orderBy(desc(sql`count(${recommendations.id})`))
      .limit(10);

    // Enrich with order statistics
    const topRecommended = await Promise.all(
      topRecommendedQuery.map(async (item) => {
        const orderStats = await db
          .select({
            totalOrders: sql<number>`sum(${orderItems.quantity})`,
            revenueGenerated: sql<number>`sum(${orderItems.price} * ${orderItems.quantity})`
          })
          .from(orderItems)
          .where(eq(orderItems.menuItemId, item.menuItemId))
          .groupBy(orderItems.menuItemId);

        const stats = orderStats[0] || { totalOrders: 0, revenueGenerated: 0 };

        return {
          menuItemId: item.menuItemId,
          name: item.name || '',
          category: item.category || '',
          price: item.price || 0,
          imageUrl: item.imageUrl || '',
          timesRecommended: item.timesRecommended,
          averageScore: Math.round((item.averageScore || 0) * 100) / 100,
          totalOrders: stats.totalOrders || 0,
          revenueGenerated: Math.round((stats.revenueGenerated || 0) * 100) / 100
        };
      })
    );

    // Recent recommendation activity (last 20 recommendations)
    const recentActivityQuery = await db
      .select({
        id: recommendations.id,
        userId: recommendations.userId,
        menuItemName: menuItems.name,
        reason: recommendations.reason,
        badge: recommendations.badge,
        score: recommendations.score,
        createdAt: recommendations.createdAt
      })
      .from(recommendations)
      .leftJoin(menuItems, eq(recommendations.menuItemId, menuItems.id))
      .orderBy(desc(recommendations.createdAt))
      .limit(20);

    const recentActivity = recentActivityQuery.map(item => ({
      id: item.id,
      userId: item.userId,
      menuItemName: item.menuItemName || '',
      reason: item.reason,
      badge: item.badge || '',
      score: item.score,
      createdAt: item.createdAt
    }));

    // Build response
    const response = {
      summary: {
        totalRecommendations,
        uniqueUsers,
        byReason
      },
      topRecommended,
      recentActivity
    };

    return NextResponse.json(response, { status: 200 });

  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
    }, { status: 500 });
  }
}
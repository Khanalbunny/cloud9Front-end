import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { recommendations, menuItems, orderItems, orders, adminPicks } from '@/db/schema';
import { eq, and, desc, sql, gte } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // Delete old recommendations for this user
    await db.delete(recommendations).where(eq(recommendations.userId, user.id));

    const newRecommendations: Array<{
      userId: string;
      menuItemId: number;
      score: number;
      reason: string;
      badge: string;
      createdAt: string;
      updatedAt: string;
    }> = [];

    // 1. Admin picks (score: 100)
    const adminPicksData = await db
      .select({
        menuItemId: adminPicks.menuItemId,
        priority: adminPicks.priority,
        isAvailable: menuItems.isAvailable,
      })
      .from(adminPicks)
      .innerJoin(menuItems, eq(adminPicks.menuItemId, menuItems.id))
      .where(and(eq(adminPicks.active, true), eq(menuItems.isAvailable, true)))
      .orderBy(desc(adminPicks.priority));

    for (const pick of adminPicksData) {
      newRecommendations.push({
        userId: user.id,
        menuItemId: pick.menuItemId,
        score: 100,
        reason: 'admin_pick',
        badge: "Chef's Choice",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    // 2. User's past orders (score: 90)
    const userPastOrders = await db
      .select({
        menuItemId: orderItems.menuItemId,
        totalQuantity: sql<number>`SUM(${orderItems.quantity})`.as('total_quantity'),
        isAvailable: menuItems.isAvailable,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .innerJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
      .where(and(eq(orders.userId, user.id), eq(menuItems.isAvailable, true)))
      .groupBy(orderItems.menuItemId, menuItems.isAvailable)
      .orderBy(desc(sql`total_quantity`));

    for (const item of userPastOrders) {
      // Skip if already added as admin pick
      if (newRecommendations.some(r => r.menuItemId === item.menuItemId)) {
        continue;
      }

      newRecommendations.push({
        userId: user.id,
        menuItemId: item.menuItemId,
        score: 90,
        reason: 'past_order',
        badge: 'You ordered this before',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    // 3. Trending items in last 7 days (score: 80)
    const trendingItems = await db
      .select({
        menuItemId: orderItems.menuItemId,
        totalQuantity: sql<number>`SUM(${orderItems.quantity})`.as('total_quantity'),
        isAvailable: menuItems.isAvailable,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .innerJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
      .where(and(gte(orders.createdAt, sevenDaysAgo.toISOString()), eq(menuItems.isAvailable, true)))
      .groupBy(orderItems.menuItemId, menuItems.isAvailable)
      .orderBy(desc(sql`total_quantity`))
      .limit(10);

    for (const item of trendingItems) {
      // Skip if already added
      if (newRecommendations.some(r => r.menuItemId === item.menuItemId)) {
        continue;
      }

      newRecommendations.push({
        userId: user.id,
        menuItemId: item.menuItemId,
        score: 80,
        reason: 'trending',
        badge: 'Trending Now',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    // 4. Popular items (all-time, score: 70)
    const popularItems = await db
      .select({
        menuItemId: orderItems.menuItemId,
        totalQuantity: sql<number>`SUM(${orderItems.quantity})`.as('total_quantity'),
        isAvailable: menuItems.isAvailable,
      })
      .from(orderItems)
      .innerJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
      .where(eq(menuItems.isAvailable, true))
      .groupBy(orderItems.menuItemId, menuItems.isAvailable)
      .orderBy(desc(sql`total_quantity`))
      .limit(10);

    for (const item of popularItems) {
      // Skip if already added
      if (newRecommendations.some(r => r.menuItemId === item.menuItemId)) {
        continue;
      }

      newRecommendations.push({
        userId: user.id,
        menuItemId: item.menuItemId,
        score: 70,
        reason: 'popular',
        badge: 'Popular',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    // Limit to top 10 recommendations
    const topRecommendations = newRecommendations.slice(0, 10);

    // Insert new recommendations
    if (topRecommendations.length > 0) {
      await db.insert(recommendations).values(topRecommendations);
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Recommendations refreshed',
        recommendationsCount: topRecommendations.length,
        recommendations: topRecommendations.map(r => ({
          menuItemId: r.menuItemId,
          score: r.score,
          reason: r.reason,
          badge: r.badge,
        })),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error') },
      { status: 500 }
    );
  }
}
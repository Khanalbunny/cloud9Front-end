import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { recommendations, user, menuItems, orderItems, adminPicks, orders } from '@/db/schema';
import { eq, and, sql, desc, gte } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

interface RecommendationScore {
  menuItemId: number;
  score: number;
  reason: string;
  badge: string;
}

export async function POST(request: NextRequest) {
  try {
    const startTime = Date.now();
    
    // Authentication required
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json({ 
        error: 'Authentication required',
        code: 'AUTH_REQUIRED' 
      }, { status: 401 });
    }

    // Admin authorization required
    const adminUser = await db.select()
      .from(user)
      .where(eq(user.id, currentUser.id))
      .limit(1);

    if (adminUser.length === 0 || !adminUser[0].isAdmin) {
      return NextResponse.json({ 
        error: 'Admin access required',
        code: 'ADMIN_REQUIRED' 
      }, { status: 403 });
    }

    // Get all active users
    const activeUsers = await db.select({
      id: user.id
    })
    .from(user)
    .where(eq(user.isDeleted, false));

    if (activeUsers.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No active users found',
        stats: {
          totalUsers: 0,
          recommendationsGenerated: 0,
          processingTime: '0ms'
        }
      }, { status: 200 });
    }

    let totalRecommendations = 0;

    // Process recommendations for each user
    for (const activeUser of activeUsers) {
      const userRecommendations: RecommendationScore[] = [];

      // 1. Admin Picks - Chef's Choice
      const adminPickItems = await db.select({
        menuItemId: adminPicks.menuItemId,
        priority: adminPicks.priority,
        isAvailable: menuItems.isAvailable
      })
      .from(adminPicks)
      .innerJoin(menuItems, eq(adminPicks.menuItemId, menuItems.id))
      .where(and(
        eq(adminPicks.active, true),
        eq(menuItems.isAvailable, true)
      ))
      .orderBy(desc(adminPicks.priority));

      for (const pick of adminPickItems) {
        const score = 0.9 + (pick.priority / 100);
        userRecommendations.push({
          menuItemId: pick.menuItemId,
          score: Math.min(score, 1.0),
          reason: 'admin_pick',
          badge: "Chef's Choice"
        });
      }

      // 2. Popular Items - Based on total orders
      const popularItems = await db.select({
        menuItemId: orderItems.menuItemId,
        orderCount: sql<number>`cast(count(*) as integer)`,
        isAvailable: menuItems.isAvailable
      })
      .from(orderItems)
      .innerJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
      .where(eq(menuItems.isAvailable, true))
      .groupBy(orderItems.menuItemId, menuItems.isAvailable)
      .orderBy(desc(sql`count(*)`))
      .limit(20);

      if (popularItems.length > 0) {
        const maxOrders = popularItems[0].orderCount;
        for (const item of popularItems) {
          // Skip if already added as admin pick
          if (userRecommendations.some(r => r.menuItemId === item.menuItemId)) {
            continue;
          }
          const normalizedPopularity = maxOrders > 0 ? item.orderCount / maxOrders : 0;
          const score = 0.8 + (normalizedPopularity * 0.15);
          userRecommendations.push({
            menuItemId: item.menuItemId,
            score,
            reason: 'popular',
            badge: 'Popular'
          });
        }
      }

      // 3. Trending Items - Based on recent orders (last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const sevenDaysAgoISO = sevenDaysAgo.toISOString();

      const trendingItems = await db.select({
        menuItemId: orderItems.menuItemId,
        recentCount: sql<number>`cast(count(*) as integer)`,
        isAvailable: menuItems.isAvailable
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .innerJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
      .where(and(
        gte(orders.createdAt, sevenDaysAgoISO),
        eq(menuItems.isAvailable, true)
      ))
      .groupBy(orderItems.menuItemId, menuItems.isAvailable)
      .orderBy(desc(sql`count(*)`))
      .limit(20);

      if (trendingItems.length > 0) {
        const maxRecent = trendingItems[0].recentCount;
        for (const item of trendingItems) {
          // Skip if already added
          if (userRecommendations.some(r => r.menuItemId === item.menuItemId)) {
            continue;
          }
          const normalizedTrending = maxRecent > 0 ? item.recentCount / maxRecent : 0;
          const score = 0.75 + (normalizedTrending * 0.15);
          userRecommendations.push({
            menuItemId: item.menuItemId,
            score,
            reason: 'trending',
            badge: 'Trending Now'
          });
        }
      }

      // 4. User's Past Orders - Personalized recommendations
      const userPastOrders = await db.select({
        menuItemId: orderItems.menuItemId,
        orderFrequency: sql<number>`cast(count(*) as integer)`,
        isAvailable: menuItems.isAvailable
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .innerJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
      .where(and(
        eq(orders.userId, activeUser.id),
        eq(menuItems.isAvailable, true)
      ))
      .groupBy(orderItems.menuItemId, menuItems.isAvailable)
      .orderBy(desc(sql`count(*)`))
      .limit(20);

      if (userPastOrders.length > 0) {
        const maxFrequency = userPastOrders[0].orderFrequency;
        for (const item of userPastOrders) {
          // Skip if already added
          if (userRecommendations.some(r => r.menuItemId === item.menuItemId)) {
            continue;
          }
          const normalizedFrequency = maxFrequency > 0 ? item.orderFrequency / maxFrequency : 0;
          const score = 0.7 + (normalizedFrequency * 0.15);
          userRecommendations.push({
            menuItemId: item.menuItemId,
            score,
            reason: 'past_order',
            badge: 'You ordered this before'
          });
        }
      }

      // Sort by score descending and take top 10
      userRecommendations.sort((a, b) => b.score - a.score);
      const top10Recommendations = userRecommendations.slice(0, 10);

      if (top10Recommendations.length > 0) {
        // Delete old recommendations for this user
        await db.delete(recommendations)
          .where(eq(recommendations.userId, activeUser.id));

        // Insert new recommendations
        const now = new Date().toISOString();
        const recommendationsToInsert = top10Recommendations.map(rec => ({
          userId: activeUser.id,
          menuItemId: rec.menuItemId,
          score: rec.score,
          reason: rec.reason,
          badge: rec.badge,
          createdAt: now,
          updatedAt: now
        }));

        await db.insert(recommendations)
          .values(recommendationsToInsert);

        totalRecommendations += recommendationsToInsert.length;
      }
    }

    const endTime = Date.now();
    const processingTime = `${endTime - startTime}ms`;

    return NextResponse.json({
      success: true,
      message: 'Recommendations refreshed for all users',
      stats: {
        totalUsers: activeUsers.length,
        recommendationsGenerated: totalRecommendations,
        processingTime
      }
    }, { status: 200 });

  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
      code: 'INTERNAL_ERROR'
    }, { status: 500 });
  }
}
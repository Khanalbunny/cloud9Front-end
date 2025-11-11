import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { menuItems, orderItems, adminPicks } from '@/db/schema';
import { eq, sql, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    // Get admin picks with menu item details
    const adminPicksData = await db
      .select({
        menuItemId: adminPicks.menuItemId,
        priority: adminPicks.priority,
        name: menuItems.name,
        description: menuItems.description,
        category: menuItems.category,
        price: menuItems.price,
        imageUrl: menuItems.imageUrl,
      })
      .from(adminPicks)
      .innerJoin(menuItems, eq(adminPicks.menuItemId, menuItems.id))
      .where(eq(adminPicks.active, true))
      .where(eq(menuItems.isAvailable, true))
      .orderBy(desc(adminPicks.priority))
      .limit(10);

    // Get most ordered items with counts
    const mostOrderedData = await db
      .select({
        menuItemId: orderItems.menuItemId,
        orderCount: sql<number>`cast(sum(${orderItems.quantity}) as integer)`,
        name: menuItems.name,
        description: menuItems.description,
        category: menuItems.category,
        price: menuItems.price,
        imageUrl: menuItems.imageUrl,
      })
      .from(orderItems)
      .innerJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
      .where(eq(menuItems.isAvailable, true))
      .groupBy(orderItems.menuItemId)
      .orderBy(desc(sql`sum(${orderItems.quantity})`))
      .limit(10);

    // Create a map to track included items and their data
    const includedItems = new Map<number, {
      menuItemId: number;
      name: string;
      description: string | null;
      category: string;
      price: number;
      imageUrl: string | null;
      badge: string;
      score: number;
    }>();

    // Add admin picks first (highest priority)
    adminPicksData.forEach((pick) => {
      includedItems.set(pick.menuItemId, {
        menuItemId: pick.menuItemId,
        name: pick.name,
        description: pick.description,
        category: pick.category,
        price: pick.price,
        imageUrl: pick.imageUrl,
        badge: "Chef's Choice",
        score: pick.priority + 10000, // Add high base score to ensure admin picks are first
      });
    });

    // Add most ordered items (if not already included)
    mostOrderedData.forEach((item) => {
      if (!includedItems.has(item.menuItemId)) {
        includedItems.set(item.menuItemId, {
          menuItemId: item.menuItemId,
          name: item.name,
          description: item.description,
          category: item.category,
          price: item.price,
          imageUrl: item.imageUrl,
          badge: "Popular",
          score: item.orderCount,
        });
      }
    });

    // Convert map to array and sort by score (descending)
    const popularItems = Array.from(includedItems.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);

    return NextResponse.json(popularItems, { status: 200 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
      },
      { status: 500 }
    );
  }
}
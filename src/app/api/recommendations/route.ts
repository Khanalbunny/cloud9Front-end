import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { recommendations, menuItems } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const userRecommendations = await db
      .select({
        id: recommendations.id,
        menuItemId: recommendations.menuItemId,
        score: recommendations.score,
        reason: recommendations.reason,
        badge: recommendations.badge,
        menuItem: {
          id: menuItems.id,
          name: menuItems.name,
          description: menuItems.description,
          category: menuItems.category,
          price: menuItems.price,
          imageUrl: menuItems.imageUrl,
        },
      })
      .from(recommendations)
      .innerJoin(menuItems, eq(recommendations.menuItemId, menuItems.id))
      .where(
        and(
          eq(recommendations.userId, user.id),
          eq(menuItems.isAvailable, true)
        )
      )
      .orderBy(desc(recommendations.score))
      .limit(10);

    return NextResponse.json(userRecommendations, { status: 200 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
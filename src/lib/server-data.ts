import { db } from '@/db';
import { menuItems, offers, recommendations, orderItems, adminPicks } from '@/db/schema';
import { eq, and, desc, sql, lte, gte } from 'drizzle-orm';

// Server-side data fetching functions for SSR

export interface RecommendedItem {
  menuItemId: number;
  name: string;
  description: string | null;
  category: string;
  price: number;
  imageUrl: string | null;
  badge: string;
  score: number;
}

export interface Offer {
  id: number;
  code: string;
  title: string;
  type: string;
  value: number;
  minOrder: number;
  startDate: string;
  endDate: string;
  perUserLimit: number | null;
}

export interface LoyaltyData {
  userId: string;
  pointsEarned: number;
  pointsRedeemed: number;
  currentBalance: number;
  conversionRate: number;
  conversionExample: string;
  redemptionValue: number;
}

export interface MenuItem {
  id: number;
  name: string;
  description: string | null;
  category: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
}

/**
 * Fetch popular menu items (Chef's Choice + Most Ordered)
 */
export async function getPopularItems(): Promise<RecommendedItem[]> {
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
      .where(and(eq(adminPicks.active, true), eq(menuItems.isAvailable, true)))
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

    const includedItems = new Map<number, RecommendedItem>();

    // Add admin picks first
    adminPicksData.forEach((pick) => {
      includedItems.set(pick.menuItemId, {
        menuItemId: pick.menuItemId,
        name: pick.name,
        description: pick.description,
        category: pick.category,
        price: pick.price,
        imageUrl: pick.imageUrl,
        badge: "Chef's Choice",
        score: pick.priority + 10000,
      });
    });

    // Add most ordered items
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

    return Array.from(includedItems.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  } catch (error) {
    console.error('Error fetching popular items:', error);
    return [];
  }
}

/**
 * Fetch personalized recommendations for a user
 */
export async function getPersonalizedRecommendations(userId: string): Promise<RecommendedItem[]> {
  try {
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
      .where(and(eq(recommendations.userId, userId), eq(menuItems.isAvailable, true)))
      .orderBy(desc(recommendations.score))
      .limit(10);

    return userRecommendations.map((item) => ({
      menuItemId: item.menuItem.id,
      name: item.menuItem.name,
      description: item.menuItem.description,
      category: item.menuItem.category,
      price: item.menuItem.price,
      imageUrl: item.menuItem.imageUrl,
      badge: item.badge || "Recommended",
      score: item.score,
    }));
  } catch (error) {
    console.error('Error fetching personalized recommendations:', error);
    return [];
  }
}

/**
 * Fetch active offers
 */
export async function getActiveOffers(): Promise<Offer[]> {
  try {
    const currentDate = new Date().toISOString();

    const activeOffers = await db
      .select({
        id: offers.id,
        code: offers.code,
        title: offers.title,
        type: offers.type,
        value: offers.value,
        minOrder: offers.minOrder,
        startDate: offers.startDate,
        endDate: offers.endDate,
        perUserLimit: offers.perUserLimit,
        usageLimit: offers.usageLimit,
        usageCount: offers.usageCount,
      })
      .from(offers)
      .where(
        and(
          eq(offers.status, 'active'),
          lte(offers.startDate, currentDate),
          gte(offers.endDate, currentDate)
        )
      )
      .orderBy(desc(offers.value));

    // Filter out offers that reached usage limit
    const availableOffers = activeOffers.filter(offer => {
      if (offer.usageLimit === null) return true;
      return offer.usageCount < offer.usageLimit;
    });

    return availableOffers.map(({ usageLimit, usageCount, ...offer }) => offer);
  } catch (error) {
    console.error('Error fetching offers:', error);
    return [];
  }
}

/**
 * Fetch menu items (all or by category)
 */
export async function getMenuItems(category?: string): Promise<MenuItem[]> {
  try {
    let query = db
      .select({
        id: menuItems.id,
        name: menuItems.name,
        description: menuItems.description,
        category: menuItems.category,
        price: menuItems.price,
        imageUrl: menuItems.imageUrl,
        isAvailable: menuItems.isAvailable,
      })
      .from(menuItems)
      .where(eq(menuItems.isAvailable, true));

    if (category && category !== 'All') {
      query = query.where(eq(menuItems.category, category)) as any;
    }

    const items = await query.orderBy(menuItems.name);
    return items;
  } catch (error) {
    console.error('Error fetching menu items:', error);
    return [];
  }
}

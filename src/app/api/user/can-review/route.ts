import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { orders, orderItems, reviews } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    // Get all delivered orders for this user
    const deliveredOrders = await db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.userId, user.id),
          eq(orders.status, 'delivered')
        )
      );

    if (deliveredOrders.length === 0) {
      return NextResponse.json({
        canReview: false,
        eligibleOrders: [],
        message: 'No delivered orders found',
      });
    }

    // For each order, get items and check which have been reviewed
    const eligibleOrders = await Promise.all(
      deliveredOrders.map(async (order) => {
        // Get all items in this order
        const items = await db
          .select()
          .from(orderItems)
          .where(eq(orderItems.orderId, order.id));

        // Get all reviews for this order by this user
        const userReviews = await db
          .select()
          .from(reviews)
          .where(
            and(
              eq(reviews.userId, user.id),
              eq(reviews.orderId, order.id)
            )
          );

        const reviewedItemIds = new Set(userReviews.map((r) => r.menuItemId));
        const itemsReviewed = Array.from(reviewedItemIds);
        const totalItems = items.length;
        const reviewedCount = reviewedItemIds.size;

        return {
          orderId: order.id,
          orderDate: order.createdAt,
          totalItems,
          reviewedCount,
          itemsReviewed,
          alreadyReviewed: reviewedCount === totalItems,
          canReview: reviewedCount < totalItems,
        };
      })
    );

    // Filter to only orders that have items that can be reviewed
    const ordersWithReviewableItems = eligibleOrders.filter(
      (order) => order.canReview
    );

    return NextResponse.json({
      canReview: ordersWithReviewableItems.length > 0,
      eligibleOrders: eligibleOrders,
      totalDeliveredOrders: deliveredOrders.length,
      ordersWithReviewableItems: ordersWithReviewableItems.length,
    });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error as Error).message,
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}

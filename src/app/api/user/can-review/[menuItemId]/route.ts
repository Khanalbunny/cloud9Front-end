import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { orders, orderItems, reviews } from '@/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: { menuItemId: string } }
) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const menuItemId = params.menuItemId;

    if (!menuItemId || isNaN(parseInt(menuItemId)) || parseInt(menuItemId) <= 0) {
      return NextResponse.json(
        { 
          error: 'Valid menu item ID is required',
          code: 'INVALID_MENU_ITEM_ID'
        },
        { status: 400 }
      );
    }

    const parsedMenuItemId = parseInt(menuItemId);

    const userOrders = await db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.userId, user.id),
          eq(orders.status, 'delivered')
        )
      );

    if (userOrders.length === 0) {
      return NextResponse.json({
        canReview: false,
        eligibleOrders: []
      });
    }

    const orderIds = userOrders.map(order => order.id);

    const relevantOrderItems = await db
      .select()
      .from(orderItems)
      .where(
        and(
          inArray(orderItems.orderId, orderIds),
          eq(orderItems.menuItemId, parsedMenuItemId)
        )
      );

    if (relevantOrderItems.length === 0) {
      return NextResponse.json({
        canReview: false,
        eligibleOrders: []
      });
    }

    const eligibleOrderIds = relevantOrderItems.map(item => item.orderId);

    const existingReviews = await db
      .select()
      .from(reviews)
      .where(
        and(
          eq(reviews.userId, user.id),
          eq(reviews.menuItemId, parsedMenuItemId),
          inArray(reviews.orderId, eligibleOrderIds)
        )
      );

    const reviewedOrderIds = new Set(
      existingReviews.map(review => review.orderId)
    );

    const eligibleOrders = userOrders
      .filter(order => eligibleOrderIds.includes(order.id))
      .map(order => ({
        orderId: order.id,
        orderDate: order.createdAt,
        alreadyReviewed: reviewedOrderIds.has(order.id)
      }));

    const canReview = eligibleOrders.some(order => !order.alreadyReviewed);

    return NextResponse.json({
      canReview,
      eligibleOrders
    });

  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { reviews, orderItems, orders, menuItems } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    const body = await request.json();

    // Security check: reject if userId provided in body
    if ('userId' in body || 'user_id' in body) {
      return NextResponse.json(
        {
          error: 'User ID cannot be provided in request body',
          code: 'USER_ID_NOT_ALLOWED',
        },
        { status: 400 }
      );
    }

    const { menuItemId, orderId, rating, comment } = body;

    // Validate required fields
    if (!menuItemId) {
      return NextResponse.json(
        { error: 'Menu item ID is required', code: 'MISSING_MENU_ITEM_ID' },
        { status: 400 }
      );
    }

    if (!orderId) {
      return NextResponse.json(
        { error: 'Order ID is required', code: 'MISSING_ORDER_ID' },
        { status: 400 }
      );
    }

    if (rating === undefined || rating === null) {
      return NextResponse.json(
        { error: 'Rating is required', code: 'MISSING_RATING' },
        { status: 400 }
      );
    }

    // Validate menuItemId is positive integer
    const parsedMenuItemId = parseInt(menuItemId);
    if (isNaN(parsedMenuItemId) || parsedMenuItemId <= 0) {
      return NextResponse.json(
        {
          error: 'Menu item ID must be a positive integer',
          code: 'INVALID_MENU_ITEM_ID',
        },
        { status: 400 }
      );
    }

    // FIXED: orderId is a string in the database, not an integer
    const orderIdStr = String(orderId).trim();
    if (!orderIdStr) {
      return NextResponse.json(
        {
          error: 'Order ID must be a valid string',
          code: 'INVALID_ORDER_ID',
        },
        { status: 400 }
      );
    }

    // Validate rating is integer between 1-5
    const parsedRating = parseInt(rating);
    if (isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return NextResponse.json(
        {
          error: 'Rating must be an integer between 1 and 5',
          code: 'INVALID_RATING',
        },
        { status: 400 }
      );
    }

    // Verify order exists and belongs to authenticated user
    const order = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderIdStr))
      .limit(1);

    if (order.length === 0) {
      return NextResponse.json(
        { error: 'Order not found', code: 'ORDER_NOT_FOUND' },
        { status: 404 }
      );
    }

    if (order[0].userId !== user.id) {
      return NextResponse.json(
        {
          error: 'Order does not belong to authenticated user',
          code: 'ORDER_FORBIDDEN',
        },
        { status: 403 }
      );
    }

    // CRITICAL: Verify order is delivered before allowing review
    if (order[0].status !== 'delivered') {
      return NextResponse.json(
        {
          error: 'Reviews can only be submitted for delivered orders',
          code: 'ORDER_NOT_DELIVERED',
        },
        { status: 400 }
      );
    }

    // Verify order contains the menu item
    const orderItem = await db
      .select()
      .from(orderItems)
      .where(
        and(
          eq(orderItems.orderId, orderIdStr),
          eq(orderItems.menuItemId, parsedMenuItemId)
        )
      )
      .limit(1);

    if (orderItem.length === 0) {
      return NextResponse.json(
        {
          error: 'Menu item not found in order',
          code: 'MENU_ITEM_NOT_IN_ORDER',
        },
        { status: 404 }
      );
    }

    // Verify menu item exists
    const menuItem = await db
      .select()
      .from(menuItems)
      .where(eq(menuItems.id, parsedMenuItemId))
      .limit(1);

    if (menuItem.length === 0) {
      return NextResponse.json(
        { error: 'Menu item not found', code: 'MENU_ITEM_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Verify user hasn't already reviewed this menu item for this order
    const existingReview = await db
      .select()
      .from(reviews)
      .where(
        and(
          eq(reviews.userId, user.id),
          eq(reviews.menuItemId, parsedMenuItemId),
          eq(reviews.orderId, orderIdStr)
        )
      )
      .limit(1);

    if (existingReview.length > 0) {
      return NextResponse.json(
        {
          error: 'User has already reviewed this item for this order',
          code: 'REVIEW_ALREADY_EXISTS',
        },
        { status: 409 }
      );
    }

    // Sanitize comment: trim and set to null if empty
    const sanitizedComment =
      typeof comment === 'string' && comment.trim() !== ''
        ? comment.trim()
        : null;

    // Insert review
    const newReview = await db
      .insert(reviews)
      .values({
        userId: user.id,
        menuItemId: parsedMenuItemId,
        orderId: orderIdStr,
        rating: parsedRating,
        comment: sanitizedComment,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      .returning();

    return NextResponse.json(newReview[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error as Error).message,
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}
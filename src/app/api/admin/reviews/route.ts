import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { reviews, menuItems, user, orders, orderItems } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

// GET all reviews (admin only)
export async function GET(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    if (!currentUser.isAdmin) {
      return NextResponse.json(
        { error: 'Admin access required', code: 'ADMIN_REQUIRED' },
        { status: 403 }
      );
    }

    // Fetch all reviews with user and menu item details
    const reviewsData = await db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        updatedAt: reviews.updatedAt,
        userId: reviews.userId,
        menuItemId: reviews.menuItemId,
        orderId: reviews.orderId,
        userName: user.name,
        userImage: user.image,
        menuItemName: menuItems.name,
      })
      .from(reviews)
      .leftJoin(user, eq(reviews.userId, user.id))
      .leftJoin(menuItems, eq(reviews.menuItemId, menuItems.id))
      .orderBy(desc(reviews.createdAt));

    const formattedReviews = reviewsData.map((review) => ({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      updatedAt: review.updatedAt,
      orderId: review.orderId,
      user: {
        id: review.userId || '',
        name: review.userName || 'Unknown User',
        image: review.userImage || null,
      },
      menuItem: {
        id: review.menuItemId || 0,
        name: review.menuItemName || 'Unknown Item',
      },
    }));

    return NextResponse.json(formattedReviews, { status: 200 });
  } catch (error) {
    console.error('GET reviews error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

// POST create review (admin only)
export async function POST(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    if (!currentUser.isAdmin) {
      return NextResponse.json(
        { error: 'Admin access required', code: 'ADMIN_REQUIRED' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { userId, menuItemId, orderId, rating, comment } = body;

    // Validate required fields
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required', code: 'MISSING_USER_ID' },
        { status: 400 }
      );
    }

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

    // Validate rating
    const parsedRating = parseInt(rating);
    if (isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return NextResponse.json(
        { error: 'Rating must be an integer between 1 and 5', code: 'INVALID_RATING' },
        { status: 400 }
      );
    }

    // Validate menuItemId
    const parsedMenuItemId = parseInt(menuItemId);
    if (isNaN(parsedMenuItemId) || parsedMenuItemId <= 0) {
      return NextResponse.json(
        { error: 'Menu item ID must be a positive integer', code: 'INVALID_MENU_ITEM_ID' },
        { status: 400 }
      );
    }

    // Validate orderId
    const parsedOrderId = parseInt(orderId);
    if (isNaN(parsedOrderId) || parsedOrderId <= 0) {
      return NextResponse.json(
        { error: 'Order ID must be a positive integer', code: 'INVALID_ORDER_ID' },
        { status: 400 }
      );
    }

    // Verify user exists
    const targetUser = await db
      .select()
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);

    if (targetUser.length === 0) {
      return NextResponse.json(
        { error: 'User not found', code: 'USER_NOT_FOUND' },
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

    // Verify order exists
    const order = await db
      .select()
      .from(orders)
      .where(eq(orders.id, parsedOrderId))
      .limit(1);

    if (order.length === 0) {
      return NextResponse.json(
        { error: 'Order not found', code: 'ORDER_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Sanitize comment
    const sanitizedComment =
      typeof comment === 'string' && comment.trim() !== ''
        ? comment.trim()
        : null;

    // Insert review
    const newReview = await db
      .insert(reviews)
      .values({
        userId: userId,
        menuItemId: parsedMenuItemId,
        orderId: parsedOrderId,
        rating: parsedRating,
        comment: sanitizedComment,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      .returning();

    return NextResponse.json(newReview[0], { status: 201 });
  } catch (error) {
    console.error('POST review error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

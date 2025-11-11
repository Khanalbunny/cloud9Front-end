import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { reviews, menuItems, user } from '@/db/schema';
import { eq, desc, avg, count, sql } from 'drizzle-orm';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;

    // Validate menu item ID
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { 
          error: 'Valid menu item ID is required',
          code: 'INVALID_MENU_ITEM_ID'
        },
        { status: 400 }
      );
    }

    const menuItemId = parseInt(id);

    if (menuItemId <= 0) {
      return NextResponse.json(
        { 
          error: 'Menu item ID must be a positive integer',
          code: 'INVALID_MENU_ITEM_ID'
        },
        { status: 400 }
      );
    }

    // Check if menu item exists
    const menuItem = await db.select()
      .from(menuItems)
      .where(eq(menuItems.id, menuItemId))
      .limit(1);

    if (menuItem.length === 0) {
      return NextResponse.json(
        { 
          error: 'Menu item not found',
          code: 'MENU_ITEM_NOT_FOUND'
        },
        { status: 404 }
      );
    }

    // Fetch all reviews for this menu item with user details
    const reviewsData = await db.select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      updatedAt: reviews.updatedAt,
      userId: reviews.userId,
      userName: user.name,
      userImage: user.image,
    })
      .from(reviews)
      .leftJoin(user, eq(reviews.userId, user.id))
      .where(eq(reviews.menuItemId, menuItemId))
      .orderBy(desc(reviews.createdAt));

    // Calculate aggregate statistics
    const stats = await db.select({
      averageRating: avg(reviews.rating),
      totalReviews: count(reviews.id),
    })
      .from(reviews)
      .where(eq(reviews.menuItemId, menuItemId));

    const averageRating = stats[0]?.averageRating 
      ? parseFloat(Number(stats[0].averageRating).toFixed(2))
      : 0;
    const totalReviews = stats[0]?.totalReviews || 0;

    // Format response
    const formattedReviews = reviewsData.map(review => ({
      id: review.id,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      updatedAt: review.updatedAt,
      user: {
        id: review.userId || '',
        name: review.userName || 'Unknown User',
        image: review.userImage || null,
      }
    }));

    return NextResponse.json({
      menuItemId,
      reviews: formattedReviews,
      statistics: {
        averageRating,
        totalReviews,
      }
    }, { status: 200 });

  } catch (error) {
    console.error('GET reviews error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
      },
      { status: 500 }
    );
  }
}
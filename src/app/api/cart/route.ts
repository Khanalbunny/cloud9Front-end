import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { carts, menuItems } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, menuItemId, quantity, comment } = body;

    // Validate required fields
    if (!userId || typeof userId !== 'string' || userId.trim() === '') {
      return NextResponse.json(
        { error: 'Valid userId is required', code: 'MISSING_USER_ID' },
        { status: 400 }
      );
    }

    if (!menuItemId || typeof menuItemId !== 'number' || isNaN(menuItemId)) {
      return NextResponse.json(
        { error: 'Valid menuItemId is required', code: 'MISSING_MENU_ITEM_ID' },
        { status: 400 }
      );
    }

    if (!quantity || typeof quantity !== 'number' || quantity <= 0 || !Number.isInteger(quantity)) {
      return NextResponse.json(
        { error: 'Valid quantity (positive integer) is required', code: 'INVALID_QUANTITY' },
        { status: 400 }
      );
    }

    // Check if menu item exists
    const menuItem = await db
      .select()
      .from(menuItems)
      .where(eq(menuItems.id, menuItemId))
      .limit(1);

    if (menuItem.length === 0) {
      return NextResponse.json(
        { error: 'Menu item not found', code: 'MENU_ITEM_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Check if item already exists in cart for this user
    const existingCartItem = await db
      .select()
      .from(carts)
      .where(and(eq(carts.userId, userId), eq(carts.menuItemId, menuItemId)))
      .limit(1);

    const now = new Date().toISOString();

    if (existingCartItem.length > 0) {
      // Update existing cart item
      const updated = await db
        .update(carts)
        .set({
          quantity,
          comment: comment || null,
          updatedAt: now,
        })
        .where(eq(carts.id, existingCartItem[0].id))
        .returning();

      return NextResponse.json(updated[0], { status: 201 });
    } else {
      // Create new cart item
      const newCartItem = await db
        .insert(carts)
        .values({
          userId,
          menuItemId,
          quantity,
          comment: comment || null,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      return NextResponse.json(newCartItem[0], { status: 201 });
    }
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    // Validate userId parameter
    if (!userId || userId.trim() === '') {
      return NextResponse.json(
        { error: 'Valid userId query parameter is required', code: 'MISSING_USER_ID' },
        { status: 400 }
      );
    }

    // Get cart items with menu item details using join
    const cartItems = await db
      .select({
        id: carts.id,
        userId: carts.userId,
        menuItemId: carts.menuItemId,
        quantity: carts.quantity,
        comment: carts.comment,
        createdAt: carts.createdAt,
        updatedAt: carts.updatedAt,
        menuItem: {
          id: menuItems.id,
          name: menuItems.name,
          description: menuItems.description,
          category: menuItems.category,
          price: menuItems.price,
          imageUrl: menuItems.imageUrl,
          isAvailable: menuItems.isAvailable,
        },
      })
      .from(carts)
      .innerJoin(menuItems, eq(carts.menuItemId, menuItems.id))
      .where(eq(carts.userId, userId))
      .orderBy(desc(carts.createdAt));

    return NextResponse.json(cartItems, { status: 200 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
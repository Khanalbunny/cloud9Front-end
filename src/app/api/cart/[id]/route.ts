import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { carts } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    const { id } = params;

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { quantity, comment } = body;

    if ('userId' in body || 'user_id' in body) {
      return NextResponse.json(
        {
          error: 'User ID cannot be provided in request body',
          code: 'USER_ID_NOT_ALLOWED',
        },
        { status: 400 }
      );
    }

    if (quantity === undefined && comment === undefined) {
      return NextResponse.json(
        {
          error: 'At least one field (quantity or comment) must be provided for update',
          code: 'NO_UPDATE_FIELDS',
        },
        { status: 400 }
      );
    }

    if (quantity !== undefined) {
      if (typeof quantity !== 'number' || !Number.isInteger(quantity)) {
        return NextResponse.json(
          {
            error: 'Quantity must be an integer',
            code: 'INVALID_QUANTITY_TYPE',
          },
          { status: 400 }
        );
      }

      if (quantity <= 0) {
        return NextResponse.json(
          {
            error: 'Quantity must be a positive integer',
            code: 'INVALID_QUANTITY',
          },
          { status: 400 }
        );
      }
    }

    const existingCart = await db
      .select()
      .from(carts)
      .where(and(eq(carts.id, parseInt(id)), eq(carts.userId, user.id)))
      .limit(1);

    if (existingCart.length === 0) {
      return NextResponse.json(
        { error: 'Cart item not found', code: 'CART_ITEM_NOT_FOUND' },
        { status: 404 }
      );
    }

    const updateData: {
      quantity?: number;
      comment?: string | null;
      updatedAt: string;
    } = {
      updatedAt: new Date().toISOString(),
    };

    if (quantity !== undefined) {
      updateData.quantity = quantity;
    }

    if (comment !== undefined) {
      updateData.comment = comment === null || comment.trim() === '' ? null : comment.trim();
    }

    const updated = await db
      .update(carts)
      .set(updateData)
      .where(and(eq(carts.id, parseInt(id)), eq(carts.userId, user.id)))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: 'Failed to update cart item', code: 'UPDATE_FAILED' },
        { status: 500 }
      );
    }

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    const { id } = params;

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    const existingCart = await db
      .select()
      .from(carts)
      .where(and(eq(carts.id, parseInt(id)), eq(carts.userId, user.id)))
      .limit(1);

    if (existingCart.length === 0) {
      return NextResponse.json(
        { error: 'Cart item not found', code: 'CART_ITEM_NOT_FOUND' },
        { status: 404 }
      );
    }

    const deleted = await db
      .delete(carts)
      .where(and(eq(carts.id, parseInt(id)), eq(carts.userId, user.id)))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json(
        { error: 'Failed to delete cart item', code: 'DELETE_FAILED' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Cart item removed',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
      },
      { status: 500 }
    );
  }
}
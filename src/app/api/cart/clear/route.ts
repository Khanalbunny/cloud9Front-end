import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { carts } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function DELETE(request: NextRequest) {
  try {
    // Authenticate user
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    // Get userId from query params
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    // Validate userId is provided and non-empty
    if (!userId || userId.trim() === '') {
      return NextResponse.json(
        { 
          error: 'Valid userId is required',
          code: 'MISSING_USER_ID' 
        },
        { status: 400 }
      );
    }

    // Security: Ensure authenticated user can only clear their own cart
    if (userId !== user.id) {
      return NextResponse.json(
        { 
          error: 'You can only clear your own cart',
          code: 'UNAUTHORIZED_ACCESS' 
        },
        { status: 403 }
      );
    }

    // Delete all cart items for the user
    const deleted = await db.delete(carts)
      .where(eq(carts.userId, userId))
      .returning();

    return NextResponse.json(
      {
        success: true,
        message: 'Cart cleared',
        deletedCount: deleted.length
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('DELETE cart clear error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
        code: 'INTERNAL_ERROR'
      },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { menuItems, carts, orderItems, reviews, recommendations, adminPicks } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { 
          error: "Valid ID is required",
          code: "INVALID_ID" 
        },
        { status: 400 }
      );
    }

    const menuItemId = parseInt(id);
    const body = await request.json();
    const { name, description, category, price, imageUrl, isAvailable } = body;

    // Validate at least one field to update
    if (!name && !description && !category && price === undefined && !imageUrl && isAvailable === undefined) {
      return NextResponse.json(
        { 
          error: "At least one field must be provided for update",
          code: "NO_UPDATE_FIELDS" 
        },
        { status: 400 }
      );
    }

    // Validate price if provided
    if (price !== undefined) {
      if (typeof price !== 'number' || price <= 0) {
        return NextResponse.json(
          { 
            error: "Price must be a positive number",
            code: "INVALID_PRICE" 
          },
          { status: 400 }
        );
      }
    }

    // Check if menu item exists
    const existingMenuItem = await db.select()
      .from(menuItems)
      .where(eq(menuItems.id, menuItemId))
      .limit(1);

    if (existingMenuItem.length === 0) {
      return NextResponse.json(
        { 
          error: "Menu item not found",
          code: "MENU_ITEM_NOT_FOUND" 
        },
        { status: 404 }
      );
    }

    // Build update object with only provided fields
    const updateData: Record<string, any> = {
      updatedAt: new Date().toISOString()
    };

    if (name !== undefined) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description?.trim() || null;
    if (category !== undefined) updateData.category = category.trim();
    if (price !== undefined) updateData.price = price;
    if (imageUrl !== undefined) updateData.imageUrl = imageUrl?.trim() || null;
    if (isAvailable !== undefined) updateData.isAvailable = isAvailable;

    // Update menu item
    const updated = await db.update(menuItems)
      .set(updateData)
      .where(eq(menuItems.id, menuItemId))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { 
          error: "Failed to update menu item",
          code: "UPDATE_FAILED" 
        },
        { status: 500 }
      );
    }

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { 
          error: "Valid ID is required",
          code: "INVALID_ID" 
        },
        { status: 400 }
      );
    }

    const menuItemId = parseInt(id);

    // Check if menu item exists
    const existingMenuItem = await db.select()
      .from(menuItems)
      .where(eq(menuItems.id, menuItemId))
      .limit(1);

    if (existingMenuItem.length === 0) {
      return NextResponse.json(
        { 
          error: "Menu item not found",
          code: "MENU_ITEM_NOT_FOUND" 
        },
        { status: 404 }
      );
    }

    // Check for references in other tables
    const [
      cartReferences,
      orderReferences,
      reviewReferences,
      recommendationReferences,
      adminPickReferences
    ] = await Promise.all([
      db.select().from(carts).where(eq(carts.menuItemId, menuItemId)).limit(1),
      db.select().from(orderItems).where(eq(orderItems.menuItemId, menuItemId)).limit(1),
      db.select().from(reviews).where(eq(reviews.menuItemId, menuItemId)).limit(1),
      db.select().from(recommendations).where(eq(recommendations.menuItemId, menuItemId)).limit(1),
      db.select().from(adminPicks).where(eq(adminPicks.menuItemId, menuItemId)).limit(1)
    ]);

    // If there are any references, handle them gracefully
    if (
      cartReferences.length > 0 ||
      orderReferences.length > 0 ||
      reviewReferences.length > 0 ||
      recommendationReferences.length > 0 ||
      adminPickReferences.length > 0
    ) {
      // Build a detailed message about references
      const references: string[] = [];
      if (cartReferences.length > 0) references.push("shopping carts");
      if (orderReferences.length > 0) references.push("orders");
      if (reviewReferences.length > 0) references.push("reviews");
      if (recommendationReferences.length > 0) references.push("recommendations");
      if (adminPickReferences.length > 0) references.push("admin picks");

      // Instead of blocking deletion, remove all references first
      try {
        // Delete all references in proper order
        await Promise.all([
          db.delete(carts).where(eq(carts.menuItemId, menuItemId)),
          db.delete(reviews).where(eq(reviews.menuItemId, menuItemId)),
          db.delete(recommendations).where(eq(recommendations.menuItemId, menuItemId)),
          db.delete(adminPicks).where(eq(adminPicks.menuItemId, menuItemId))
        ]);

        // Note: We keep orderItems intact to preserve order history
        // Set menuItemId to null in orderItems to maintain referential integrity
        await db.update(orderItems)
          .set({ menuItemId: null })
          .where(eq(orderItems.menuItemId, menuItemId));

      } catch (cleanupError) {
        console.error('Error cleaning up references:', cleanupError);
        return NextResponse.json(
          { 
            error: "Failed to remove item references. Please try again.",
            code: "CLEANUP_FAILED",
            details: references.join(", ")
          },
          { status: 500 }
        );
      }
    }

    // Now safe to delete the menu item
    const deleted = await db.delete(menuItems)
      .where(eq(menuItems.id, menuItemId))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json(
        { 
          error: "Failed to delete menu item",
          code: "DELETE_FAILED" 
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { 
        success: true, 
        message: "Menu item deleted successfully",
        deletedItem: deleted[0]
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
      },
      { status: 500 }
    );
  }
}
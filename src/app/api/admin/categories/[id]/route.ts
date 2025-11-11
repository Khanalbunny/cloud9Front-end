import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { categories, menuItems } from '@/db/schema';
import { eq, and, ne, count } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'AUTHENTICATION_REQUIRED' },
        { status: 401 }
      );
    }

    if (!user.isAdmin) {
      return NextResponse.json(
        { error: 'Admin access required', code: 'ADMIN_ACCESS_REQUIRED' },
        { status: 403 }
      );
    }

    const { id } = await params;
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    const categoryId = parseInt(id);

    const existingCategory = await db
      .select()
      .from(categories)
      .where(eq(categories.id, categoryId))
      .limit(1);

    if (existingCategory.length === 0) {
      return NextResponse.json(
        { error: 'Category not found', code: 'CATEGORY_NOT_FOUND' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { name, description, displayOrder, isActive } = body;

    const updates: any = {
      updatedAt: new Date().toISOString(),
    };

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length === 0) {
        return NextResponse.json(
          { error: 'Name must be a non-empty string', code: 'INVALID_NAME' },
          { status: 400 }
        );
      }

      if (name.length > 100) {
        return NextResponse.json(
          { error: 'Name must be 100 characters or less', code: 'NAME_TOO_LONG' },
          { status: 400 }
        );
      }

      const trimmedName = name.trim();
      const newSlug = generateSlug(trimmedName);

      const duplicateName = await db
        .select()
        .from(categories)
        .where(and(eq(categories.name, trimmedName), ne(categories.id, categoryId)))
        .limit(1);

      if (duplicateName.length > 0) {
        return NextResponse.json(
          { error: 'Category name already exists', code: 'DUPLICATE_NAME' },
          { status: 409 }
        );
      }

      const duplicateSlug = await db
        .select()
        .from(categories)
        .where(and(eq(categories.slug, newSlug), ne(categories.id, categoryId)))
        .limit(1);

      if (duplicateSlug.length > 0) {
        return NextResponse.json(
          { error: 'Generated slug already exists', code: 'DUPLICATE_SLUG' },
          { status: 409 }
        );
      }

      updates.name = trimmedName;
      updates.slug = newSlug;
    }

    if (description !== undefined) {
      if (description !== null) {
        if (typeof description !== 'string') {
          return NextResponse.json(
            { error: 'Description must be a string', code: 'INVALID_DESCRIPTION' },
            { status: 400 }
          );
        }

        if (description.length > 500) {
          return NextResponse.json(
            { error: 'Description must be 500 characters or less', code: 'DESCRIPTION_TOO_LONG' },
            { status: 400 }
          );
        }

        updates.description = description.trim();
      } else {
        updates.description = null;
      }
    }

    if (displayOrder !== undefined) {
      if (!Number.isInteger(displayOrder)) {
        return NextResponse.json(
          { error: 'Display order must be an integer', code: 'INVALID_DISPLAY_ORDER' },
          { status: 400 }
        );
      }

      updates.displayOrder = displayOrder;
    }

    if (isActive !== undefined) {
      if (typeof isActive !== 'boolean') {
        return NextResponse.json(
          { error: 'isActive must be a boolean', code: 'INVALID_IS_ACTIVE' },
          { status: 400 }
        );
      }

      updates.isActive = isActive;
    }

    const updated = await db
      .update(categories)
      .set(updates)
      .where(eq(categories.id, categoryId))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: 'Failed to update category', code: 'UPDATE_FAILED' },
        { status: 500 }
      );
    }

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error') },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'AUTHENTICATION_REQUIRED' },
        { status: 401 }
      );
    }

    if (!user.isAdmin) {
      return NextResponse.json(
        { error: 'Admin access required', code: 'ADMIN_ACCESS_REQUIRED' },
        { status: 403 }
      );
    }

    const { id } = await params;
    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    const categoryId = parseInt(id);

    const existingCategory = await db
      .select()
      .from(categories)
      .where(eq(categories.id, categoryId))
      .limit(1);

    if (existingCategory.length === 0) {
      return NextResponse.json(
        { error: 'Category not found', code: 'CATEGORY_NOT_FOUND' },
        { status: 404 }
      );
    }

    const category = existingCategory[0];

    const menuItemCount = await db
      .select({ count: count() })
      .from(menuItems)
      .where(eq(menuItems.category, category.name));

    if (menuItemCount[0].count > 0) {
      return NextResponse.json(
        {
          error: 'Cannot delete category with existing menu items. Please reassign or delete the items first.',
          code: 'CATEGORY_HAS_MENU_ITEMS',
        },
        { status: 400 }
      );
    }

    const deleted = await db
      .delete(categories)
      .where(eq(categories.id, categoryId))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json(
        { error: 'Failed to delete category', code: 'DELETE_FAILED' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        message: 'Category deleted successfully',
        category: deleted[0],
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error') },
      { status: 500 }
    );
  }
}
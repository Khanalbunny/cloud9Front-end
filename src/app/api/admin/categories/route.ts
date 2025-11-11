import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { categories, menuItems } from '@/db/schema';
import { eq, and, ne, sql, asc } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function checkAdminAccess(request: NextRequest) {
  const user = await getCurrentUser(request);
  
  if (!user) {
    return { 
      error: NextResponse.json({ 
        error: 'Authentication required',
        code: 'AUTH_REQUIRED' 
      }, { status: 401 }),
      user: null
    };
  }

  if (!user.isAdmin) {
    return {
      error: NextResponse.json({
        error: 'Admin access required',
        code: 'ADMIN_REQUIRED'
      }, { status: 403 }),
      user: null
    };
  }

  return { error: null, user };
}

export async function GET(request: NextRequest) {
  try {
    const { error } = await checkAdminAccess(request);
    if (error) return error;

    const categoriesWithStats = await db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        description: categories.description,
        displayOrder: categories.displayOrder,
        isActive: categories.isActive,
        createdAt: categories.createdAt,
        updatedAt: categories.updatedAt,
        itemCount: sql<number>`count(${menuItems.id})`.as('item_count')
      })
      .from(categories)
      .leftJoin(menuItems, eq(menuItems.category, categories.slug))
      .groupBy(categories.id)
      .orderBy(asc(categories.displayOrder), asc(categories.name));

    return NextResponse.json({
      categories: categoriesWithStats.map(cat => ({
        ...cat,
        itemCount: Number(cat.itemCount) || 0
      }))
    }, { status: 200 });

  } catch (error) {
    console.error('GET categories error:', error);
    return NextResponse.json({
      error: 'Internal server error: ' + (error as Error).message
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { error } = await checkAdminAccess(request);
    if (error) return error;

    const body = await request.json();
    const { name, description, displayOrder, isActive } = body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json({
        error: 'Name is required and must be a non-empty string',
        code: 'INVALID_NAME'
      }, { status: 400 });
    }

    if (name.length > 100) {
      return NextResponse.json({
        error: 'Name must not exceed 100 characters',
        code: 'NAME_TOO_LONG'
      }, { status: 400 });
    }

    if (description && typeof description === 'string' && description.length > 500) {
      return NextResponse.json({
        error: 'Description must not exceed 500 characters',
        code: 'DESCRIPTION_TOO_LONG'
      }, { status: 400 });
    }

    const slug = generateSlug(name.trim());

    const existingByName = await db
      .select()
      .from(categories)
      .where(eq(categories.name, name.trim()))
      .limit(1);

    if (existingByName.length > 0) {
      return NextResponse.json({
        error: 'A category with this name already exists',
        code: 'DUPLICATE_NAME'
      }, { status: 409 });
    }

    const existingBySlug = await db
      .select()
      .from(categories)
      .where(eq(categories.slug, slug))
      .limit(1);

    if (existingBySlug.length > 0) {
      return NextResponse.json({
        error: 'A category with this slug already exists',
        code: 'DUPLICATE_SLUG'
      }, { status: 409 });
    }

    const now = new Date().toISOString();

    const newCategory = await db
      .insert(categories)
      .values({
        name: name.trim(),
        slug,
        description: description?.trim() || null,
        displayOrder: displayOrder !== undefined ? parseInt(displayOrder) : 0,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        createdAt: now,
        updatedAt: now
      })
      .returning();

    return NextResponse.json(newCategory[0], { status: 201 });

  } catch (error) {
    console.error('POST categories error:', error);
    return NextResponse.json({
      error: 'Internal server error: ' + (error as Error).message
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { error } = await checkAdminAccess(request);
    if (error) return error;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({
        error: 'Valid ID is required',
        code: 'INVALID_ID'
      }, { status: 400 });
    }

    const categoryId = parseInt(id);

    const existing = await db
      .select()
      .from(categories)
      .where(eq(categories.id, categoryId))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({
        error: 'Category not found',
        code: 'NOT_FOUND'
      }, { status: 404 });
    }

    const body = await request.json();
    const { name, description, displayOrder, isActive } = body;

    const updates: any = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length === 0) {
        return NextResponse.json({
          error: 'Name must be a non-empty string',
          code: 'INVALID_NAME'
        }, { status: 400 });
      }

      if (name.length > 100) {
        return NextResponse.json({
          error: 'Name must not exceed 100 characters',
          code: 'NAME_TOO_LONG'
        }, { status: 400 });
      }

      const trimmedName = name.trim();

      const duplicateName = await db
        .select()
        .from(categories)
        .where(and(
          eq(categories.name, trimmedName),
          ne(categories.id, categoryId)
        ))
        .limit(1);

      if (duplicateName.length > 0) {
        return NextResponse.json({
          error: 'A category with this name already exists',
          code: 'DUPLICATE_NAME'
        }, { status: 409 });
      }

      const newSlug = generateSlug(trimmedName);

      const duplicateSlug = await db
        .select()
        .from(categories)
        .where(and(
          eq(categories.slug, newSlug),
          ne(categories.id, categoryId)
        ))
        .limit(1);

      if (duplicateSlug.length > 0) {
        return NextResponse.json({
          error: 'A category with this slug already exists',
          code: 'DUPLICATE_SLUG'
        }, { status: 409 });
      }

      updates.name = trimmedName;
      updates.slug = newSlug;
    }

    if (description !== undefined) {
      if (description === null || description === '') {
        updates.description = null;
      } else if (typeof description === 'string') {
        if (description.length > 500) {
          return NextResponse.json({
            error: 'Description must not exceed 500 characters',
            code: 'DESCRIPTION_TOO_LONG'
          }, { status: 400 });
        }
        updates.description = description.trim();
      }
    }

    if (displayOrder !== undefined) {
      updates.displayOrder = parseInt(displayOrder);
    }

    if (isActive !== undefined) {
      updates.isActive = Boolean(isActive);
    }

    updates.updatedAt = new Date().toISOString();

    const updated = await db
      .update(categories)
      .set(updates)
      .where(eq(categories.id, categoryId))
      .returning();

    return NextResponse.json(updated[0], { status: 200 });

  } catch (error) {
    console.error('PUT categories error:', error);
    return NextResponse.json({
      error: 'Internal server error: ' + (error as Error).message
    }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { error } = await checkAdminAccess(request);
    if (error) return error;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id))) {
      return NextResponse.json({
        error: 'Valid ID is required',
        code: 'INVALID_ID'
      }, { status: 400 });
    }

    const categoryId = parseInt(id);

    const existing = await db
      .select()
      .from(categories)
      .where(eq(categories.id, categoryId))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json({
        error: 'Category not found',
        code: 'NOT_FOUND'
      }, { status: 404 });
    }

    const categorySlug = existing[0].slug;

    const itemsCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(menuItems)
      .where(eq(menuItems.category, categorySlug));

    const count = Number(itemsCount[0]?.count || 0);

    if (count > 0) {
      return NextResponse.json({
        error: 'Cannot delete category with existing menu items',
        code: 'HAS_MENU_ITEMS',
        itemCount: count
      }, { status: 400 });
    }

    const deleted = await db
      .delete(categories)
      .where(eq(categories.id, categoryId))
      .returning();

    return NextResponse.json({
      message: 'Category deleted successfully',
      category: deleted[0]
    }, { status: 200 });

  } catch (error) {
    console.error('DELETE categories error:', error);
    return NextResponse.json({
      error: 'Internal server error: ' + (error as Error).message
    }, { status: 500 });
  }
}
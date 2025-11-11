import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { adminPicks, menuItems, user } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    // Check if user is admin
    const adminUser = await db.select()
      .from(user)
      .where(eq(user.id, currentUser.id))
      .limit(1);

    if (adminUser.length === 0 || !adminUser[0].isAdmin) {
      return NextResponse.json({ 
        error: 'Admin access required',
        code: 'FORBIDDEN' 
      }, { status: 403 });
    }

    const body = await request.json();
    const { menuItemId, priority = 0 } = body;

    // Validate required fields
    if (!menuItemId) {
      return NextResponse.json({ 
        error: 'Menu item ID is required',
        code: 'MISSING_MENU_ITEM_ID' 
      }, { status: 400 });
    }

    // Validate menuItemId is valid integer
    if (isNaN(parseInt(menuItemId.toString()))) {
      return NextResponse.json({ 
        error: 'Invalid menu item ID',
        code: 'INVALID_MENU_ITEM_ID' 
      }, { status: 400 });
    }

    const menuItemIdInt = parseInt(menuItemId.toString());

    // Check if menu item exists and is available
    const menuItem = await db.select()
      .from(menuItems)
      .where(eq(menuItems.id, menuItemIdInt))
      .limit(1);

    if (menuItem.length === 0) {
      return NextResponse.json({ 
        error: 'Menu item not found',
        code: 'MENU_ITEM_NOT_FOUND' 
      }, { status: 404 });
    }

    if (!menuItem[0].isAvailable) {
      return NextResponse.json({ 
        error: 'Menu item is not available',
        code: 'MENU_ITEM_NOT_AVAILABLE' 
      }, { status: 400 });
    }

    // Check if admin pick already exists for this menu item
    const existingPick = await db.select()
      .from(adminPicks)
      .where(eq(adminPicks.menuItemId, menuItemIdInt))
      .limit(1);

    if (existingPick.length > 0) {
      return NextResponse.json({ 
        error: 'Admin pick already exists for this menu item',
        code: 'DUPLICATE_ADMIN_PICK' 
      }, { status: 409 });
    }

    // Create admin pick
    const newAdminPick = await db.insert(adminPicks)
      .values({
        menuItemId: menuItemIdInt,
        priority: parseInt(priority.toString()) || 0,
        active: true,
        createdAt: new Date().toISOString()
      })
      .returning();

    // Return with menu item details
    const response = {
      id: newAdminPick[0].id,
      menuItemId: newAdminPick[0].menuItemId,
      priority: newAdminPick[0].priority,
      active: newAdminPick[0].active,
      createdAt: newAdminPick[0].createdAt,
      menuItem: {
        id: menuItem[0].id,
        name: menuItem[0].name,
        category: menuItem[0].category,
        price: menuItem[0].price,
        imageUrl: menuItem[0].imageUrl
      }
    };

    return NextResponse.json(response, { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    // Check if user is admin
    const adminUser = await db.select()
      .from(user)
      .where(eq(user.id, currentUser.id))
      .limit(1);

    if (adminUser.length === 0 || !adminUser[0].isAdmin) {
      return NextResponse.json({ 
        error: 'Admin access required',
        code: 'FORBIDDEN' 
      }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const activeParam = searchParams.get('active');

    // Build query with JOIN
    let query = db.select({
      id: adminPicks.id,
      menuItemId: adminPicks.menuItemId,
      priority: adminPicks.priority,
      active: adminPicks.active,
      createdAt: adminPicks.createdAt,
      menuItem: {
        id: menuItems.id,
        name: menuItems.name,
        category: menuItems.category,
        price: menuItems.price,
        imageUrl: menuItems.imageUrl,
        isAvailable: menuItems.isAvailable
      }
    })
    .from(adminPicks)
    .innerJoin(menuItems, eq(adminPicks.menuItemId, menuItems.id));

    // Filter by active status if provided
    if (activeParam !== null) {
      const isActive = activeParam === 'true';
      query = query.where(eq(adminPicks.active, isActive));
    }

    // Order by priority DESC, then createdAt DESC
    const results = await query
      .orderBy(desc(adminPicks.priority), desc(adminPicks.createdAt));

    return NextResponse.json(results, { status: 200 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error as Error).message 
    }, { status: 500 });
  }
}
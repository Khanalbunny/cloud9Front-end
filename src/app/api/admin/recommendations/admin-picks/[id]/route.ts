import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { adminPicks, menuItems } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ 
        error: 'Authentication required',
        code: 'AUTH_REQUIRED' 
      }, { status: 401 });
    }

    if (!user.isAdmin) {
      return NextResponse.json({ 
        error: 'Admin access required',
        code: 'ADMIN_REQUIRED' 
      }, { status: 403 });
    }

    const { id } = await params;

    if (!id || isNaN(parseInt(id)) || parseInt(id) <= 0) {
      return NextResponse.json({ 
        error: 'Valid positive integer ID is required',
        code: 'INVALID_ID' 
      }, { status: 400 });
    }

    const adminPickId = parseInt(id);

    const existingPick = await db.select()
      .from(adminPicks)
      .where(eq(adminPicks.id, adminPickId))
      .limit(1);

    if (existingPick.length === 0) {
      return NextResponse.json({ 
        error: 'Admin pick not found',
        code: 'ADMIN_PICK_NOT_FOUND' 
      }, { status: 404 });
    }

    const body = await request.json();
    const { priority, active } = body;

    const updates: { priority?: number; active?: boolean; updatedAt?: string } = {};

    if (priority !== undefined) {
      if (typeof priority !== 'number' || !Number.isInteger(priority)) {
        return NextResponse.json({ 
          error: 'Priority must be an integer',
          code: 'INVALID_PRIORITY' 
        }, { status: 400 });
      }
      updates.priority = priority;
    }

    if (active !== undefined) {
      if (typeof active !== 'boolean') {
        return NextResponse.json({ 
          error: 'Active must be a boolean',
          code: 'INVALID_ACTIVE' 
        }, { status: 400 });
      }
      updates.active = active;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ 
        error: 'No valid fields to update',
        code: 'NO_UPDATE_FIELDS' 
      }, { status: 400 });
    }

    const updatedPick = await db.update(adminPicks)
      .set(updates)
      .where(eq(adminPicks.id, adminPickId))
      .returning();

    return NextResponse.json(updatedPick[0], { status: 200 });

  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
    }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ 
        error: 'Authentication required',
        code: 'AUTH_REQUIRED' 
      }, { status: 401 });
    }

    if (!user.isAdmin) {
      return NextResponse.json({ 
        error: 'Admin access required',
        code: 'ADMIN_REQUIRED' 
      }, { status: 403 });
    }

    const { id } = await params;

    if (!id || isNaN(parseInt(id)) || parseInt(id) <= 0) {
      return NextResponse.json({ 
        error: 'Valid positive integer ID is required',
        code: 'INVALID_ID' 
      }, { status: 400 });
    }

    const adminPickId = parseInt(id);

    const existingPick = await db.select()
      .from(adminPicks)
      .where(eq(adminPicks.id, adminPickId))
      .limit(1);

    if (existingPick.length === 0) {
      return NextResponse.json({ 
        error: 'Admin pick not found',
        code: 'ADMIN_PICK_NOT_FOUND' 
      }, { status: 404 });
    }

    const deleted = await db.delete(adminPicks)
      .where(eq(adminPicks.id, adminPickId))
      .returning();

    return NextResponse.json({ 
      message: 'Admin pick deleted successfully',
      deletedPick: deleted[0]
    }, { status: 200 });

  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
    }, { status: 500 });
  }
}
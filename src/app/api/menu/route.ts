import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { menuItems } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    let query = db.select().from(menuItems);

    // Always filter for available items
    if (category) {
      query = query.where(
        and(
          eq(menuItems.isAvailable, true),
          eq(menuItems.category, category)
        )
      );
    } else {
      query = query.where(eq(menuItems.isAvailable, true));
    }

    const items = await query;

    return NextResponse.json(items, { status: 200 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error') },
      { status: 500 }
    );
  }
}
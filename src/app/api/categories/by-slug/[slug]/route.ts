import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { categories } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug');

    // Validate slug parameter
    if (!slug || slug.trim() === '') {
      return NextResponse.json(
        { 
          error: 'Slug is required',
          code: 'MISSING_SLUG' 
        },
        { status: 400 }
      );
    }

    // Query category by slug
    const category = await db
      .select()
      .from(categories)
      .where(eq(categories.slug, slug.trim()))
      .limit(1);

    // Return response based on whether category exists
    if (category.length === 0) {
      return NextResponse.json(
        { exists: false },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        exists: true,
        category: {
          id: category[0].id,
          name: category[0].name,
          slug: category[0].slug,
          description: category[0].description,
          displayOrder: category[0].displayOrder,
          isActive: category[0].isActive,
          createdAt: category[0].createdAt,
          updatedAt: category[0].updatedAt
        }
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
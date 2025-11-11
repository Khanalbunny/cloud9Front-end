import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { user } from '@/db/schema';
import { like, or, desc, sql } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    // Verify user is admin
    if (!currentUser.isAdmin) {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const limitParam = searchParams.get('limit');
    const offsetParam = searchParams.get('offset');
    const search = searchParams.get('search');

    // Validate and parse limit (default 50, max 200)
    let limit = 50;
    if (limitParam) {
      const parsedLimit = parseInt(limitParam);
      if (isNaN(parsedLimit) || parsedLimit < 1) {
        return NextResponse.json(
          { 
            error: 'Invalid limit parameter. Must be a positive integer.',
            code: 'INVALID_LIMIT' 
          },
          { status: 400 }
        );
      }
      limit = Math.min(parsedLimit, 200);
    }

    // Validate and parse offset (default 0)
    let offset = 0;
    if (offsetParam) {
      const parsedOffset = parseInt(offsetParam);
      if (isNaN(parsedOffset) || parsedOffset < 0) {
        return NextResponse.json(
          { 
            error: 'Invalid offset parameter. Must be a non-negative integer.',
            code: 'INVALID_OFFSET' 
          },
          { status: 400 }
        );
      }
      offset = parsedOffset;
    }

    // Build base query
    let query = db.select().from(user);

    // Apply search filter if provided
    if (search && search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      query = query.where(
        or(
          like(user.name, searchTerm),
          like(user.email, searchTerm)
        )
      );
    }

    // Get total count
    const countQueryBase = db.select({ count: sql<number>`count(*)` }).from(user);
    let countQuery = countQueryBase;
    
    if (search && search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      countQuery = countQueryBase.where(
        or(
          like(user.name, searchTerm),
          like(user.email, searchTerm)
        )
      );
    }

    const [{ count: total }] = await countQuery;

    // Execute query with pagination and ordering
    const users = await query
      .orderBy(desc(user.createdAt))
      .limit(limit)
      .offset(offset);

    return NextResponse.json(
      {
        users,
        total,
        limit,
        offset
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('GET /api/admin/users error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
        code: 'INTERNAL_ERROR'
      },
      { status: 500 }
    );
  }
}
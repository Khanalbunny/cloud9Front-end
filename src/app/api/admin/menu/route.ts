import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { menuItems } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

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

export async function POST(request: NextRequest) {
  try {
    const { error } = await checkAdminAccess(request);
    if (error) return error;

    const body = await request.json();
    const { name, description, category, price, imageUrl, isAvailable } = body;

    // Validate required fields
    if (!name) {
      return NextResponse.json(
        { 
          error: 'Name is required',
          code: 'MISSING_NAME' 
        },
        { status: 400 }
      );
    }

    if (!category) {
      return NextResponse.json(
        { 
          error: 'Category is required',
          code: 'MISSING_CATEGORY' 
        },
        { status: 400 }
      );
    }

    if (price === undefined || price === null) {
      return NextResponse.json(
        { 
          error: 'Price is required',
          code: 'MISSING_PRICE' 
        },
        { status: 400 }
      );
    }

    // Validate price is a positive number
    const parsedPrice = typeof price === 'string' ? parseFloat(price) : price;
    
    if (isNaN(parsedPrice)) {
      return NextResponse.json(
        { 
          error: 'Price must be a valid number',
          code: 'INVALID_PRICE_FORMAT' 
        },
        { status: 400 }
      );
    }

    if (parsedPrice <= 0) {
      return NextResponse.json(
        { 
          error: 'Price must be a positive number',
          code: 'INVALID_PRICE_VALUE' 
        },
        { status: 400 }
      );
    }

    // Prepare insert data
    const insertData = {
      name: name.trim(),
      description: description ? description.trim() : null,
      category: category.trim(),
      price: parsedPrice,
      imageUrl: imageUrl ? imageUrl.trim() : null,
      isAvailable: isAvailable !== undefined ? isAvailable : true,
      createdAt: new Date().toISOString(),
    };

    // Insert menu item
    const newMenuItem = await db.insert(menuItems)
      .values(insertData)
      .returning();

    return NextResponse.json(newMenuItem[0], { status: 201 });

  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
      },
      { status: 500 }
    );
  }
}
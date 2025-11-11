import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { offers } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    if (!user.isAdmin) {
      return NextResponse.json({ 
        error: 'Admin access required',
        code: 'FORBIDDEN' 
      }, { status: 403 });
    }

    const { id } = await params;

    if (!id || isNaN(parseInt(id)) || parseInt(id) <= 0) {
      return NextResponse.json({ 
        error: 'Valid positive integer ID is required',
        code: 'INVALID_ID' 
      }, { status: 400 });
    }

    const offerId = parseInt(id);

    const existingOffer = await db.select()
      .from(offers)
      .where(eq(offers.id, offerId))
      .limit(1);

    if (existingOffer.length === 0) {
      return NextResponse.json({ 
        error: 'Offer not found',
        code: 'OFFER_NOT_FOUND' 
      }, { status: 404 });
    }

    const body = await request.json();
    const {
      code,
      title,
      type,
      value,
      minOrder,
      startDate,
      endDate,
      usageLimit,
      perUserLimit,
      status,
      usageCount
    } = body;

    if (usageCount !== undefined) {
      return NextResponse.json({ 
        error: 'usageCount is read-only and cannot be modified',
        code: 'USAGE_COUNT_READONLY' 
      }, { status: 400 });
    }

    const updates: any = {};

    if (title !== undefined) {
      if (!title || typeof title !== 'string' || title.trim().length === 0) {
        return NextResponse.json({ 
          error: 'Title must be a non-empty string',
          code: 'INVALID_TITLE' 
        }, { status: 400 });
      }
      updates.title = title.trim();
    }

    if (code !== undefined) {
      if (!code || typeof code !== 'string' || code.trim().length === 0) {
        return NextResponse.json({ 
          error: 'Code must be a non-empty string',
          code: 'INVALID_CODE' 
        }, { status: 400 });
      }

      const trimmedCode = code.trim().toUpperCase();

      if (trimmedCode !== existingOffer[0].code) {
        const existingCode = await db.select()
          .from(offers)
          .where(eq(offers.code, trimmedCode))
          .limit(1);

        if (existingCode.length > 0) {
          return NextResponse.json({ 
            error: 'Offer code already exists',
            code: 'DUPLICATE_CODE' 
          }, { status: 400 });
        }
      }

      updates.code = trimmedCode;
    }

    if (type !== undefined) {
      if (!['percentage', 'fixed'].includes(type)) {
        return NextResponse.json({ 
          error: 'Type must be either "percentage" or "fixed"',
          code: 'INVALID_TYPE' 
        }, { status: 400 });
      }
      updates.type = type;
    }

    if (value !== undefined) {
      if (typeof value !== 'number' || value <= 0) {
        return NextResponse.json({ 
          error: 'Value must be a positive number',
          code: 'INVALID_VALUE' 
        }, { status: 400 });
      }

      const offerType = type || existingOffer[0].type;
      if (offerType === 'percentage' && value > 100) {
        return NextResponse.json({ 
          error: 'Percentage value cannot exceed 100',
          code: 'INVALID_PERCENTAGE' 
        }, { status: 400 });
      }

      updates.value = value;
    }

    if (minOrder !== undefined) {
      if (typeof minOrder !== 'number' || minOrder < 0) {
        return NextResponse.json({ 
          error: 'Minimum order must be a non-negative number',
          code: 'INVALID_MIN_ORDER' 
        }, { status: 400 });
      }
      updates.minOrder = minOrder;
    }

    if (startDate !== undefined) {
      if (!startDate || typeof startDate !== 'string') {
        return NextResponse.json({ 
          error: 'Start date is required and must be a valid date string',
          code: 'INVALID_START_DATE' 
        }, { status: 400 });
      }

      const start = new Date(startDate);
      if (isNaN(start.getTime())) {
        return NextResponse.json({ 
          error: 'Start date must be a valid date',
          code: 'INVALID_START_DATE' 
        }, { status: 400 });
      }

      updates.startDate = startDate;
    }

    if (endDate !== undefined) {
      if (!endDate || typeof endDate !== 'string') {
        return NextResponse.json({ 
          error: 'End date is required and must be a valid date string',
          code: 'INVALID_END_DATE' 
        }, { status: 400 });
      }

      const end = new Date(endDate);
      if (isNaN(end.getTime())) {
        return NextResponse.json({ 
          error: 'End date must be a valid date',
          code: 'INVALID_END_DATE' 
        }, { status: 400 });
      }

      const start = new Date(startDate || existingOffer[0].startDate);
      if (end <= start) {
        return NextResponse.json({ 
          error: 'End date must be after start date',
          code: 'INVALID_DATE_RANGE' 
        }, { status: 400 });
      }

      updates.endDate = endDate;
    }

    if (usageLimit !== undefined) {
      if (usageLimit !== null && (typeof usageLimit !== 'number' || usageLimit <= 0)) {
        return NextResponse.json({ 
          error: 'Usage limit must be a positive number or null',
          code: 'INVALID_USAGE_LIMIT' 
        }, { status: 400 });
      }
      updates.usageLimit = usageLimit;
    }

    if (perUserLimit !== undefined) {
      if (perUserLimit !== null && (typeof perUserLimit !== 'number' || perUserLimit <= 0)) {
        return NextResponse.json({ 
          error: 'Per user limit must be a positive number or null',
          code: 'INVALID_PER_USER_LIMIT' 
        }, { status: 400 });
      }
      updates.perUserLimit = perUserLimit;
    }

    if (status !== undefined) {
      if (!['active', 'inactive', 'expired'].includes(status)) {
        return NextResponse.json({ 
          error: 'Status must be "active", "inactive", or "expired"',
          code: 'INVALID_STATUS' 
        }, { status: 400 });
      }
      updates.status = status;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ 
        error: 'No valid fields to update',
        code: 'NO_UPDATES' 
      }, { status: 400 });
    }

    updates.updatedAt = new Date().toISOString();

    const updatedOffer = await db.update(offers)
      .set(updates)
      .where(eq(offers.id, offerId))
      .returning();

    if (updatedOffer.length === 0) {
      return NextResponse.json({ 
        error: 'Failed to update offer',
        code: 'UPDATE_FAILED' 
      }, { status: 500 });
    }

    return NextResponse.json(updatedOffer[0], { status: 200 });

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
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    if (!user.isAdmin) {
      return NextResponse.json({ 
        error: 'Admin access required',
        code: 'FORBIDDEN' 
      }, { status: 403 });
    }

    const { id } = await params;

    if (!id || isNaN(parseInt(id)) || parseInt(id) <= 0) {
      return NextResponse.json({ 
        error: 'Valid positive integer ID is required',
        code: 'INVALID_ID' 
      }, { status: 400 });
    }

    const offerId = parseInt(id);

    const existingOffer = await db.select()
      .from(offers)
      .where(eq(offers.id, offerId))
      .limit(1);

    if (existingOffer.length === 0) {
      return NextResponse.json({ 
        error: 'Offer not found',
        code: 'OFFER_NOT_FOUND' 
      }, { status: 404 });
    }

    const deletedOffer = await db.update(offers)
      .set({
        status: 'inactive',
        updatedAt: new Date().toISOString()
      })
      .where(eq(offers.id, offerId))
      .returning();

    if (deletedOffer.length === 0) {
      return NextResponse.json({ 
        error: 'Failed to delete offer',
        code: 'DELETE_FAILED' 
      }, { status: 500 });
    }

    return NextResponse.json({
      message: 'Offer successfully deleted (soft delete)',
      offer: deletedOffer[0]
    }, { status: 200 });

  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
    }, { status: 500 });
  }
}
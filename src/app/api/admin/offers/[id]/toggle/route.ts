import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { offers } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Authentication check
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ 
        error: 'Authentication required',
        code: 'AUTHENTICATION_REQUIRED' 
      }, { status: 401 });
    }

    // Admin authorization check
    if (!user.isAdmin) {
      return NextResponse.json({ 
        error: 'Admin access required',
        code: 'ADMIN_ACCESS_REQUIRED' 
      }, { status: 403 });
    }

    // Get and validate ID from params
    const { id } = await params;

    if (!id || isNaN(parseInt(id)) || parseInt(id) <= 0) {
      return NextResponse.json({ 
        error: 'Valid positive integer ID is required',
        code: 'INVALID_ID' 
      }, { status: 400 });
    }

    const offerId = parseInt(id);

    // Fetch existing offer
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

    const offer = existingOffer[0];

    // Check if offer is expired - cannot toggle expired offers
    if (offer.status === 'expired') {
      return NextResponse.json({ 
        error: 'Cannot toggle expired offer status',
        code: 'EXPIRED_OFFER_CANNOT_TOGGLE' 
      }, { status: 400 });
    }

    // Toggle status between active and inactive
    const newStatus = offer.status === 'active' ? 'inactive' : 'active';

    // Update offer with new status
    const updatedOffer = await db.update(offers)
      .set({
        status: newStatus,
        updatedAt: new Date().toISOString()
      })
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
    console.error('PATCH error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
      code: 'INTERNAL_SERVER_ERROR'
    }, { status: 500 });
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { offers, couponsUsed } from '@/db/schema';
import { eq, and, lt, count } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const { code, orderTotal } = body;

    // Validate required fields
    if (!code) {
      return NextResponse.json({
        valid: false,
        error: 'Promo code is required',
        code: 'OFFER_NOT_FOUND'
      }, { status: 400 });
    }

    if (!orderTotal || typeof orderTotal !== 'number' || orderTotal <= 0) {
      return NextResponse.json({
        valid: false,
        error: 'Valid order total is required',
        code: 'INVALID_ORDER_TOTAL'
      }, { status: 400 });
    }

    // Find offer by code (case-insensitive)
    const offerResults = await db.select()
      .from(offers)
      .where(eq(offers.code, code.toUpperCase()))
      .limit(1);

    if (offerResults.length === 0) {
      return NextResponse.json({
        valid: false,
        error: 'Promo code not found',
        code: 'OFFER_NOT_FOUND'
      }, { status: 400 });
    }

    const offer = offerResults[0];

    // Validate offer status
    if (offer.status !== 'active') {
      return NextResponse.json({
        valid: false,
        error: 'This promo code is not active',
        code: 'OFFER_INACTIVE'
      }, { status: 400 });
    }

    // Validate dates
    const now = new Date();
    const startDate = new Date(offer.startDate);
    const endDate = new Date(offer.endDate);

    if (now < startDate) {
      return NextResponse.json({
        valid: false,
        error: 'This promo code has not started yet',
        code: 'OFFER_NOT_STARTED'
      }, { status: 400 });
    }

    if (now > endDate) {
      return NextResponse.json({
        valid: false,
        error: 'This promo code has expired',
        code: 'OFFER_EXPIRED'
      }, { status: 400 });
    }

    // Validate minimum order
    if (orderTotal < offer.minOrder) {
      return NextResponse.json({
        valid: false,
        error: `Minimum order amount of ₹${offer.minOrder} required`,
        code: 'MIN_ORDER_NOT_MET'
      }, { status: 400 });
    }

    // Validate global usage limit
    if (offer.usageLimit !== null && offer.usageCount >= offer.usageLimit) {
      return NextResponse.json({
        valid: false,
        error: 'This promo code has reached its usage limit',
        code: 'USAGE_LIMIT_EXCEEDED'
      }, { status: 400 });
    }

    // Validate per-user limit
    if (offer.perUserLimit !== null) {
      const userUsageResult = await db.select({ count: count() })
        .from(couponsUsed)
        .where(
          and(
            eq(couponsUsed.userId, user.id),
            eq(couponsUsed.couponId, offer.id)
          )
        );

      const userUsageCount = userUsageResult[0]?.count || 0;

      if (userUsageCount >= offer.perUserLimit) {
        return NextResponse.json({
          valid: false,
          error: 'You have reached the usage limit for this promo code',
          code: 'USER_LIMIT_EXCEEDED'
        }, { status: 400 });
      }
    }

    // Calculate discount
    let discount = 0;
    if (offer.type === 'flat') {
      discount = offer.value;
    } else if (offer.type === 'percentage') {
      discount = (orderTotal * offer.value) / 100;
    }

    // Ensure discount doesn't exceed order total
    discount = Math.min(discount, orderTotal);

    // Round to 2 decimal places
    discount = Math.round(discount * 100) / 100;
    const finalAmount = Math.round((orderTotal - discount) * 100) / 100;

    return NextResponse.json({
      valid: true,
      offer: {
        id: offer.id,
        code: offer.code,
        title: offer.title,
        type: offer.type,
        value: offer.value
      },
      discount,
      finalAmount
    }, { status: 200 });

  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({
      valid: false,
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
      code: 'INTERNAL_ERROR'
    }, { status: 500 });
  }
}
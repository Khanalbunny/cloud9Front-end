import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { offers, couponsUsed, user } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    if (!currentUser.isAdmin) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id || isNaN(parseInt(id)) || parseInt(id) <= 0) {
      return NextResponse.json({ 
        error: 'Valid positive integer ID is required',
        code: 'INVALID_ID' 
      }, { status: 400 });
    }

    const offerId = parseInt(id);

    const offerRecord = await db.select()
      .from(offers)
      .where(eq(offers.id, offerId))
      .limit(1);

    if (offerRecord.length === 0) {
      return NextResponse.json({ 
        error: 'Offer not found',
        code: 'OFFER_NOT_FOUND' 
      }, { status: 404 });
    }

    const offer = offerRecord[0];

    const totalDiscountResult = await db.select({
      totalDiscount: sql<number>`COALESCE(SUM(${couponsUsed.discountAmount}), 0)`
    })
      .from(couponsUsed)
      .where(eq(couponsUsed.couponId, offerId));

    const totalDiscountGiven = totalDiscountResult[0]?.totalDiscount || 0;

    const uniqueUsersResult = await db.select({
      uniqueCount: sql<number>`COUNT(DISTINCT ${couponsUsed.userId})`
    })
      .from(couponsUsed)
      .where(eq(couponsUsed.couponId, offerId));

    const uniqueUsers = uniqueUsersResult[0]?.uniqueCount || 0;

    const totalRedemptions = offer.usageCount || 0;

    const averageDiscountPerUse = totalRedemptions > 0 
      ? totalDiscountGiven / totalRedemptions 
      : 0;

    const redemptionRate = offer.usageLimit 
      ? (totalRedemptions / offer.usageLimit) * 100 
      : null;

    const recentRedemptionsData = await db.select({
      userName: user.name,
      userEmail: user.email,
      discountAmount: couponsUsed.discountAmount,
      createdAt: couponsUsed.createdAt
    })
      .from(couponsUsed)
      .innerJoin(user, eq(couponsUsed.userId, user.id))
      .where(eq(couponsUsed.couponId, offerId))
      .orderBy(sql`${couponsUsed.createdAt} DESC`)
      .limit(10);

    const response = {
      offer: {
        id: offer.id,
        code: offer.code,
        title: offer.title,
        usageCount: offer.usageCount,
        usageLimit: offer.usageLimit
      },
      analytics: {
        totalRedemptions,
        totalDiscountGiven: parseFloat(totalDiscountGiven.toFixed(2)),
        uniqueUsers,
        averageDiscountPerUse: parseFloat(averageDiscountPerUse.toFixed(2)),
        redemptionRate: redemptionRate !== null ? parseFloat(redemptionRate.toFixed(2)) : null,
        recentRedemptions: recentRedemptionsData.map(redemption => ({
          userName: redemption.userName,
          userEmail: redemption.userEmail,
          discountAmount: redemption.discountAmount,
          createdAt: redemption.createdAt
        }))
      }
    };

    return NextResponse.json(response, { status: 200 });

  } catch (error) {
    console.error('GET offer analytics error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
    }, { status: 500 });
  }
}
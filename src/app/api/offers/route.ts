import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { offers } from '@/db/schema';
import { and, eq, lte, gte, lt, or, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const currentDate = new Date().toISOString();

    // Query active offers with all conditions
    const activeOffers = await db
      .select({
        id: offers.id,
        code: offers.code,
        title: offers.title,
        type: offers.type,
        value: offers.value,
        minOrder: offers.minOrder,
        startDate: offers.startDate,
        endDate: offers.endDate,
        perUserLimit: offers.perUserLimit,
        usageLimit: offers.usageLimit,
        usageCount: offers.usageCount,
      })
      .from(offers)
      .where(
        and(
          eq(offers.status, 'active'),
          lte(offers.startDate, currentDate),
          gte(offers.endDate, currentDate)
        )
      )
      .orderBy(desc(offers.value));

    // Filter out offers that have reached usage limit (do this in application layer since Drizzle doesn't support complex OR conditions well)
    const availableOffers = activeOffers.filter(offer => {
      // If usageLimit is null, offer is unlimited
      if (offer.usageLimit === null) return true;
      // If usageLimit exists, check if not fully redeemed
      return offer.usageCount < offer.usageLimit;
    });

    // Return simplified offer data without usageCount, usageLimit
    const simplifiedOffers = availableOffers.map(({ usageLimit, usageCount, ...offer }) => offer);

    return NextResponse.json(simplifiedOffers, { status: 200 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
      },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { loyaltyPoints } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const loyaltyRecord = await db.select()
      .from(loyaltyPoints)
      .where(eq(loyaltyPoints.userId, user.id))
      .limit(1);

    if (loyaltyRecord.length === 0) {
      const defaultConversionRate = 0.05;
      return NextResponse.json({
        userId: user.id,
        pointsEarned: 0,
        pointsRedeemed: 0,
        currentBalance: 0,
        conversionRate: defaultConversionRate,
        conversionExample: `Rs. ${Math.round(1 / defaultConversionRate)} = 1 point`,
        redemptionValue: 0
      }, { status: 200 });
    }

    const record = loyaltyRecord[0];
    const redemptionValue = record.currentBalance / record.conversionRate;
    const conversionExample = `Rs. ${Math.round(1 / record.conversionRate)} = 1 point`;

    return NextResponse.json({
      userId: record.userId,
      pointsEarned: record.pointsEarned,
      pointsRedeemed: record.pointsRedeemed,
      currentBalance: record.currentBalance,
      conversionRate: record.conversionRate,
      conversionExample,
      redemptionValue: Math.round(redemptionValue * 100) / 100
    }, { status: 200 });

  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
    }, { status: 500 });
  }
}
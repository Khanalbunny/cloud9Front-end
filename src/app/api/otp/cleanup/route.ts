import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { otps } from '@/db/schema';
import { lt } from 'drizzle-orm';

export async function DELETE(request: NextRequest) {
  try {
    const currentTimestamp = Date.now();

    const deletedRecords = await db.delete(otps)
      .where(lt(otps.expiresAt, currentTimestamp))
      .returning();

    return NextResponse.json({
      success: true,
      message: "Expired OTPs cleaned up",
      deletedCount: deletedRecords.length
    }, { status: 200 });

  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json({
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
      code: 'INTERNAL_ERROR'
    }, { status: 500 });
  }
}
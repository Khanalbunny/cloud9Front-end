import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { otps } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email');

    // Validate email parameter is provided
    if (!email) {
      return NextResponse.json(
        { 
          error: 'Email parameter is required',
          code: 'MISSING_EMAIL' 
        },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const sanitizedEmail = email.trim().toLowerCase();
    
    if (!emailRegex.test(sanitizedEmail)) {
      return NextResponse.json(
        { 
          error: 'Invalid email format',
          code: 'INVALID_EMAIL_FORMAT' 
        },
        { status: 400 }
      );
    }

    // Query database for OTP record (case-insensitive)
    const otpRecords = await db
      .select()
      .from(otps)
      .where(eq(otps.email, sanitizedEmail))
      .limit(1);

    // Check if record exists
    if (otpRecords.length === 0) {
      return NextResponse.json(
        { 
          error: 'OTP not found for this email',
          code: 'OTP_NOT_FOUND' 
        },
        { status: 404 }
      );
    }

    const otpRecord = otpRecords[0];

    // Check if OTP has expired
    const now = Date.now();
    if (otpRecord.expiresAt < now) {
      // Delete expired record
      await db
        .delete(otps)
        .where(eq(otps.id, otpRecord.id));

      return NextResponse.json(
        { 
          error: 'OTP has expired',
          code: 'OTP_EXPIRED' 
        },
        { status: 404 }
      );
    }

    // Return valid OTP record
    return NextResponse.json({
      id: otpRecord.id,
      email: otpRecord.email,
      otp: otpRecord.otp,
      expiresAt: otpRecord.expiresAt,
      createdAt: otpRecord.createdAt
    }, { status: 200 });

  } catch (error) {
    console.error('GET OTP error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error as Error).message 
      },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { otps } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, otp, expiresAt } = body;

    // Validate required fields
    if (!email) {
      return NextResponse.json(
        { error: 'Email is required', code: 'MISSING_EMAIL' },
        { status: 400 }
      );
    }

    if (!otp) {
      return NextResponse.json(
        { error: 'OTP is required', code: 'MISSING_OTP' },
        { status: 400 }
      );
    }

    if (expiresAt === undefined || expiresAt === null) {
      return NextResponse.json(
        { error: 'Expires at is required', code: 'MISSING_EXPIRES_AT' },
        { status: 400 }
      );
    }

    // Sanitize and validate email
    const sanitizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    if (!emailRegex.test(sanitizedEmail)) {
      return NextResponse.json(
        { error: 'Invalid email format', code: 'INVALID_EMAIL_FORMAT' },
        { status: 400 }
      );
    }

    // Validate OTP is a string
    if (typeof otp !== 'string') {
      return NextResponse.json(
        { error: 'OTP must be a string', code: 'INVALID_OTP_FORMAT' },
        { status: 400 }
      );
    }

    // Validate expiresAt is a positive number
    if (typeof expiresAt !== 'number' || expiresAt <= 0) {
      return NextResponse.json(
        { error: 'Expires at must be a positive number', code: 'INVALID_EXPIRES_AT' },
        { status: 400 }
      );
    }

    // Delete any existing OTP for the same email
    await db.delete(otps).where(eq(otps.email, sanitizedEmail));

    // Insert new OTP record
    const createdAt = Date.now();
    
    const newOtp = await db
      .insert(otps)
      .values({
        email: sanitizedEmail,
        otp,
        expiresAt,
        createdAt,
      })
      .returning();

    return NextResponse.json(newOtp[0], { status: 201 });
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error as Error).message },
      { status: 500 }
    );
  }
}
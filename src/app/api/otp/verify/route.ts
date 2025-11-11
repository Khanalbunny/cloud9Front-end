import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { otps } from "@/db/schema";
import { eq } from "drizzle-orm";

// Helper function to retry OTP retrieval with delays for database replication
async function retrieveOTPWithRetry(email: string, maxRetries = 3): Promise<any> {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const otpRecords = await db
      .select()
      .from(otps)
      .where(eq(otps.email, email))
      .limit(1);

    if (otpRecords.length > 0) {
      return otpRecords[0];
    }

    // Wait before retrying (exponential backoff)
    if (attempt < maxRetries - 1) {
      await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
    }
  }
  
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const { email, otp } = await request.json();

    if (!email || !otp) {
      return NextResponse.json(
        { success: false, error: "Email and OTP are required" },
        { status: 400 }
      );
    }

    // Retrieve OTP from database with retry mechanism
    const sanitizedEmail = email.trim().toLowerCase();
    const stored = await retrieveOTPWithRetry(sanitizedEmail);

    if (!stored) {
      return NextResponse.json(
        { success: false, error: "No OTP found for this email. Please request a new one." },
        { status: 404 }
      );
    }

    // Check if OTP expired
    if (stored.expiresAt < Date.now()) {
      await db.delete(otps).where(eq(otps.id, stored.id));
      return NextResponse.json(
        { success: false, error: "OTP has expired. Please request a new one." },
        { status: 400 }
      );
    }

    // Verify OTP
    if (stored.otp !== otp) {
      return NextResponse.json(
        { success: false, error: "Invalid OTP. Please check and try again." },
        { status: 400 }
      );
    }

    // OTP verified - remove from database
    await db.delete(otps).where(eq(otps.id, stored.id));

    return NextResponse.json({
      success: true,
      message: "OTP verified successfully",
    });
  } catch (error) {
    console.error("OTP verification error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to verify OTP" },
      { status: 500 }
    );
  }
}
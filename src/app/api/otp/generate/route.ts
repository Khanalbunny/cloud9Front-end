import { NextRequest, NextResponse } from "next/server";
import { sendOTPEmail } from "@/lib/email";
import { db } from "@/db";
import { otps } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, error: "Invalid email address" },
        { status: 400 }
      );
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Store OTP with 10 minute expiration in database
    const expiresAt = Date.now() + 10 * 60 * 1000;
    const sanitizedEmail = email.trim().toLowerCase();
    
    // Delete any existing OTP for this email
    await db.delete(otps).where(eq(otps.email, sanitizedEmail));
    
    // Insert new OTP
    await db.insert(otps).values({
      email: sanitizedEmail,
      otp,
      expiresAt,
      createdAt: Date.now()
    });

    // Send OTP via email
    const emailResult = await sendOTPEmail(email, otp);

    if (!emailResult.success) {
      return NextResponse.json(
        { success: false, error: "Failed to send verification email" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "OTP sent to your email",
    });
  } catch (error) {
    console.error("OTP generation error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to generate OTP" },
      { status: 500 }
    );
  }
}
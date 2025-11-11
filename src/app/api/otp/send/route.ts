import { NextRequest, NextResponse } from "next/server";
import { sendOTPEmail } from "@/lib/email";
import { db } from "@/db";
import { otps } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Invalid email format" },
        { status: 400 }
      );
    }

    // Retrieve OTP from database
    const sanitizedEmail = email.trim().toLowerCase();
    const otpRecords = await db
      .select()
      .from(otps)
      .where(eq(otps.email, sanitizedEmail))
      .limit(1);

    if (otpRecords.length === 0) {
      return NextResponse.json(
        { error: "No OTP found. Please generate an OTP first." },
        { status: 404 }
      );
    }

    const stored = otpRecords[0];

    // Check if OTP is expired
    if (stored.expiresAt < Date.now()) {
      await db.delete(otps).where(eq(otps.id, stored.id));
      return NextResponse.json(
        { error: "OTP has expired. Please generate a new one." },
        { status: 400 }
      );
    }

    // Send OTP via email
    const result = await sendOTPEmail(email, stored.otp);

    if (!result.success) {
      return NextResponse.json(
        { error: "Failed to send email", details: result.error },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "OTP sent successfully to your email",
    });
  } catch (error: any) {
    console.error("Error sending OTP:", error);
    return NextResponse.json(
      {
        error: "Failed to send OTP",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
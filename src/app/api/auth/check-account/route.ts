import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { user } from "@/db/schema";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const userRecord = await db
      .select({ isDeleted: user.isDeleted })
      .from(user)
      .where(eq(user.id, session.user.id))
      .limit(1);

    if (userRecord.length === 0) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      isDeleted: userRecord[0].isDeleted,
    });
  } catch (error) {
    console.error("Error checking account status:", error);
    return NextResponse.json(
      { error: "Failed to check account status" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { exists: false, error: "Email is required" },
        { status: 400 }
      );
    }

    // Check if user exists
    const userRecord = await db
      .select({ id: user.id, isDeleted: user.isDeleted })
      .from(user)
      .where(eq(user.email, email))
      .limit(1);

    if (userRecord.length === 0) {
      return NextResponse.json({ exists: false });
    }

    // Check if account is deleted
    if (userRecord[0].isDeleted) {
      return NextResponse.json({ exists: false, deleted: true });
    }

    return NextResponse.json({ exists: true });
  } catch (error) {
    console.error("Check account error:", error);
    return NextResponse.json(
      { exists: false, error: "Failed to check account" },
      { status: 500 }
    );
  }
}
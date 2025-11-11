import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { user } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function middleware(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  
  // Check if route is an admin route
  const isAdminRoute = request.nextUrl.pathname.startsWith('/admin');
  const isAdminLogin = request.nextUrl.pathname === '/admin-login' || request.nextUrl.pathname === '/admin-access';
  
  // If user is logged in, check if they're an admin
  let isUserAdmin = false;
  if (session?.user?.id) {
    const userRecord = await db
      .select({ isAdmin: user.isAdmin })
      .from(user)
      .where(eq(user.id, session.user.id))
      .limit(1);
    
    isUserAdmin = userRecord.length > 0 && userRecord[0].isAdmin;
  }
  
  // ADMIN RESTRICTION: If user is admin and trying to access non-admin pages, redirect to admin dashboard
  if (isUserAdmin && !isAdminRoute && !isAdminLogin) {
    // Don't allow admins to access regular site pages
    return NextResponse.redirect(new URL("/admin", request.url));
  }
  
  // Protect admin routes - check both authentication AND admin role
  if (isAdminRoute) {
    if (!session?.user?.id) {
      return NextResponse.redirect(new URL("/admin-login", request.url));
    }
    
    if (!isUserAdmin) {
      // Not an admin - redirect to home
      return NextResponse.redirect(new URL("/", request.url));
    }
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: ["/orders", "/checkout", "/profile", "/cart", "/admin/:path*", "/", "/menu", "/about", "/contact", "/book-table", "/signup", "/login", "/forgot-password", "/terms", "/privacy"],
};
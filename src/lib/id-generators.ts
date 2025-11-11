import { db } from "@/db";
import { user, orders } from "@/db/schema";
import { sql } from "drizzle-orm";

/**
 * Generate 8-digit user ID from date of birth + user sequence number
 * Format: DDMMYYNN (DD=day, MM=month, YY=year last 2 digits, NN=user number)
 * Example: 15031590 (DOB: 15 March 1990, user #90)
 */
export async function generateUserId(dateOfBirth: string): Promise<string> {
  // Parse date of birth (format: YYYY-MM-DD)
  const date = new Date(dateOfBirth);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear()).slice(-2);
  
  // Get total user count to determine sequence number
  const countResult = await db.select({ count: sql<number>`count(*)` }).from(user);
  const userCount = countResult[0]?.count || 0;
  
  // User number (2 digits, wraps around after 99)
  const userNumber = String((userCount + 1) % 100).padStart(2, '0');
  
  // Combine: DDMMYYNN
  const userId = `${day}${month}${year}${userNumber}`;
  
  // Check for collision (unlikely but handle it)
  const existing = await db.select().from(user).where(sql`${user.id} = ${userId}`).limit(1);
  if (existing.length > 0) {
    // If collision, add random 2 digits instead
    const randomNum = Math.floor(Math.random() * 100).toString().padStart(2, '0');
    return `${day}${month}${year}${randomNum}`;
  }
  
  return userId;
}

/**
 * Generate unique order ID: CNC + 7 random digits
 * Format: CNCNNNNNNN (CNC prefix + 7 random digits)
 * Example: CNC1234567
 * Total: 10 characters
 */
export async function generateOrderId(): Promise<string> {
  const maxAttempts = 10;
  
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    // Generate 7 random digits
    const randomDigits = Math.floor(1000000 + Math.random() * 9000000).toString();
    const orderId = `CNC${randomDigits}`;
    
    // Check if this order ID already exists
    const existing = await db.select().from(orders).where(sql`${orders.id} = ${orderId}`).limit(1);
    
    if (existing.length === 0) {
      return orderId;
    }
  }
  
  // Fallback: use timestamp-based ID if all random attempts failed
  const timestamp = Date.now().toString().slice(-7);
  return `CNC${timestamp}`;
}

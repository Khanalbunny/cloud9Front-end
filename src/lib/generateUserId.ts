import { db } from '@/db';
import { user } from '@/db/schema';
import { eq } from 'drizzle-orm';

/**
 * Generate a 10-character user ID based on phone/DOB + initials
 * 
 * Rules:
 * 1. Extract digits from phone. If ≥6 digits, use last 6 digits
 * 2. Otherwise, use DOB formatted as YYYYMMDD
 * 3. Create initials (first letter of first name + first letter of last name, lowercase)
 * 4. Construct ID:
 *    - If using phone: <last6digits><initials>
 *    - If using DOB: <yyyymmdd><initials>
 * 5. If <10 chars, pad with random numbers until length = 10
 * 6. If >10 chars, trim to exactly 10
 * 7. Ensure uniqueness: if exists, modify last 2 chars (01-99 or random)
 */
export async function generateUserId(
  firstName: string,
  lastName: string,
  phone?: string,
  dateOfBirth?: string
): Promise<string> {
  console.log('🔑 Generating userId with:', { firstName, lastName, phone, dateOfBirth });

  // Get initials (lowercase)
  const firstInitial = firstName.trim()[0]?.toLowerCase() || 'x';
  const lastInitial = lastName.trim()[0]?.toLowerCase() || 'x';
  const initials = firstInitial + lastInitial;

  let baseId = '';

  // Step 1: Try to use phone first
  if (phone) {
    const phoneDigits = phone.replace(/\D/g, '');
    console.log('📱 Phone digits extracted:', phoneDigits);
    
    if (phoneDigits.length >= 6) {
      const last6 = phoneDigits.slice(-6);
      baseId = last6 + initials;
      console.log('✅ Using phone last 6 digits:', last6, '+ initials:', initials, '=', baseId);
    }
  }

  // Step 2: Fallback to DOB if phone not available or insufficient digits
  if (!baseId && dateOfBirth) {
    // Format: YYYY-MM-DD -> YYYYMMDD
    const dobFormatted = dateOfBirth.replace(/-/g, '');
    baseId = dobFormatted + initials;
    console.log('📅 Using DOB:', dobFormatted, '+ initials:', initials, '=', baseId);
  }

  // Step 3: If still no base ID, use random numbers + initials
  if (!baseId) {
    const randomNum = Math.floor(Math.random() * 99999999).toString().padStart(8, '0');
    baseId = randomNum + initials;
    console.log('🎲 Using random fallback:', randomNum, '+ initials:', initials, '=', baseId);
  }

  // Step 4: Adjust length to exactly 10 characters
  if (baseId.length < 10) {
    console.log('⬆️ Padding from', baseId.length, 'to 10 chars');
    while (baseId.length < 10) {
      baseId += Math.floor(Math.random() * 10);
    }
  } else if (baseId.length > 10) {
    console.log('⬇️ Trimming from', baseId.length, 'to 10 chars');
    baseId = baseId.substring(0, 10);
  }

  console.log('📏 Base ID (10 chars):', baseId, 'length:', baseId.length);

  // Step 5: Ensure uniqueness
  let finalUserId = baseId;
  let attempts = 0;
  const maxAttempts = 100;

  while (attempts < maxAttempts) {
    // Check if userId already exists
    const existing = await db
      .select({ userId: user.userId })
      .from(user)
      .where(eq(user.userId, finalUserId))
      .limit(1);

    if (existing.length === 0) {
      // Unique ID found
      console.log('✅ Generated unique userId:', finalUserId, 'on attempt', attempts + 1);
      return finalUserId;
    }

    // Collision detected - modify last 2 characters
    attempts++;
    console.log('⚠️ Collision detected, attempt', attempts);
    
    if (attempts < 99) {
      // Use sequential numbers 01-99
      const suffix = attempts.toString().padStart(2, '0');
      finalUserId = baseId.substring(0, 8) + suffix;
    } else {
      // Use random digits for attempts beyond 99
      const randomSuffix = Math.floor(Math.random() * 100).toString().padStart(2, '0');
      finalUserId = baseId.substring(0, 8) + randomSuffix;
    }
    
    console.log('🔄 Trying new userId:', finalUserId);
  }

  // If still not unique after max attempts, throw error
  throw new Error('Failed to generate unique user ID after maximum attempts');
}

/**
 * Extract first and last name from full name string
 */
export function extractNames(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/);
  
  if (parts.length === 0) {
    return { firstName: 'User', lastName: 'User' };
  }
  
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: parts[0] };
  }
  
  const firstName = parts[0];
  const lastName = parts[parts.length - 1];
  
  return { firstName, lastName };
}
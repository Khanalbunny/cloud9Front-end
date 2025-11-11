import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { user } from '@/db/schema';
import { eq, and, ne } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';
import { generateUserId, extractNames } from '@/lib/generateUserId';

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user from session
    const authenticatedUser = await getCurrentUser(request);
    
    if (!authenticatedUser) {
      return NextResponse.json(
        { 
          error: 'Authentication required',
          code: 'UNAUTHORIZED' 
        },
        { status: 401 }
      );
    }

    // Fetch user profile from database
    const userProfile = await db
      .select({
        id: user.id,
        userId: user.userId,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        image: user.image,
        gender: user.gender,
        phone: user.phone,
        location: user.location,
        latitude: user.latitude,
        longitude: user.longitude,
        dateOfBirth: user.dateOfBirth,
        isDeleted: user.isDeleted,
        isAdmin: user.isAdmin,
        genderUpdated: user.genderUpdated,
        deletionReason: user.deletionReason,
        deletedAt: user.deletedAt,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      })
      .from(user)
      .where(eq(user.id, authenticatedUser.id))
      .limit(1);

    // Check if user profile exists
    if (userProfile.length === 0) {
      return NextResponse.json(
        { 
          error: 'User profile not found',
          code: 'USER_NOT_FOUND' 
        },
        { status: 404 }
      );
    }

    let profile = userProfile[0];

    // Generate userId if it doesn't exist
    if (!profile.userId && profile.name) {
      try {
        console.log('🔄 Generating userId for user:', profile.id);
        const { firstName, lastName } = extractNames(profile.name);
        const generatedUserId = await generateUserId(
          firstName,
          lastName,
          profile.phone || undefined,
          profile.dateOfBirth || undefined
        );

        console.log('✅ Generated userId:', generatedUserId);

        // Update the user record with the generated userId
        const updated = await db
          .update(user)
          .set({ 
            userId: generatedUserId,
            updatedAt: new Date()
          })
          .where(eq(user.id, authenticatedUser.id))
          .returning();

        if (updated.length > 0) {
          // Update profile object with new userId
          profile = { ...profile, userId: generatedUserId };
          console.log('✅ UserId saved to database');
        } else {
          console.error('⚠️ Database update returned empty array');
        }
      } catch (error) {
        console.error('❌ Failed to generate userId:', error);
        // Continue and return profile without userId
      }
    }

    // Return user profile data
    return NextResponse.json(profile, { status: 200 });

  } catch (error) {
    console.error('GET /api/profile error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const authenticatedUser = await getCurrentUser(request);
    
    if (!authenticatedUser) {
      return NextResponse.json(
        { 
          error: 'Authentication required',
          code: 'UNAUTHORIZED' 
        },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { phone, location, latitude, longitude, dateOfBirth } = body;

    // Validate at least one field is provided
    if (phone === undefined && location === undefined && latitude === undefined && longitude === undefined && dateOfBirth === undefined) {
      return NextResponse.json(
        {
          error: 'At least one field (phone, location, latitude, longitude, or dateOfBirth) must be provided',
          code: 'NO_UPDATE_FIELDS'
        },
        { status: 400 }
      );
    }

    // Build update object
    const updateData: {
      phone?: string | null;
      location?: string | null;
      latitude?: number | null;
      longitude?: number | null;
      dateOfBirth?: string | null;
      userId?: string;
      updatedAt: Date;
    } = {
      updatedAt: new Date()
    };

    // Validate and set phone - UPDATED VALIDATION
    if (phone !== undefined) {
      if (phone === null) {
        updateData.phone = null;
      } else if (typeof phone === 'string') {
        let trimmedPhone = phone.trim();
        
        if (trimmedPhone === '') {
          updateData.phone = null;
        } else {
          // Auto-normalize: Remove +977 prefix if present
          if (trimmedPhone.startsWith('+977')) {
            trimmedPhone = trimmedPhone.substring(4);
          } else if (trimmedPhone.startsWith('977')) {
            trimmedPhone = trimmedPhone.substring(3);
          }
          
          // Validate 10-digit phone format starting with 98
          const phoneRegex = /^98\d{8}$/;
          if (!phoneRegex.test(trimmedPhone)) {
            return NextResponse.json(
              { 
                error: 'Phone must be exactly 10 digits starting with 98 (e.g., 9812345678)',
                code: 'INVALID_PHONE' 
              },
              { status: 400 }
            );
          }

          // Check if all digits are the same
          const allSame = trimmedPhone.split('').every((digit) => digit === trimmedPhone[0]);
          if (allSame) {
            return NextResponse.json(
              { 
                error: 'Phone number cannot have all same digits',
                code: 'INVALID_PHONE_PATTERN' 
              },
              { status: 400 }
            );
          }

          // Check if remaining 9 digits after first digit are all the same
          const remainingDigits = trimmedPhone.substring(1);
          const remainingAllSame = remainingDigits.split('').every((digit) => digit === remainingDigits[0]);
          if (remainingAllSame) {
            return NextResponse.json(
              { 
                error: 'Phone number cannot have all remaining digits the same (e.g., 9888888888)',
                code: 'INVALID_PHONE_PATTERN' 
              },
              { status: 400 }
            );
          }

          // Check if phone number is already taken by another user
          const existingUser = await db
            .select({ id: user.id })
            .from(user)
            .where(and(eq(user.phone, trimmedPhone), ne(user.id, authenticatedUser.id)))
            .limit(1);

          if (existingUser.length > 0) {
            return NextResponse.json(
              { 
                error: 'This phone number is already registered to another account',
                code: 'PHONE_ALREADY_EXISTS' 
              },
              { status: 400 }
            );
          }

          updateData.phone = trimmedPhone;
        }
      } else {
        return NextResponse.json(
          { 
            error: 'Phone must be a string or null',
            code: 'INVALID_PHONE_TYPE' 
          },
          { status: 400 }
        );
      }
    }

    // Validate and set location
    if (location !== undefined) {
      if (location === null) {
        updateData.location = null;
      } else if (typeof location === 'string') {
        updateData.location = location.trim() || null;
      } else {
        return NextResponse.json(
          { 
            error: 'Location must be a string or null',
            code: 'INVALID_LOCATION' 
          },
          { status: 400 }
        );
      }
    }

    // Validate and set latitude
    if (latitude !== undefined) {
      if (latitude === null) {
        updateData.latitude = null;
      } else if (typeof latitude === 'number') {
        if (latitude < -90 || latitude > 90) {
          return NextResponse.json(
            { 
              error: 'Latitude must be between -90 and 90',
              code: 'INVALID_LATITUDE' 
            },
            { status: 400 }
          );
        }
        updateData.latitude = latitude;
      } else {
        return NextResponse.json(
          { 
            error: 'Latitude must be a number or null',
            code: 'INVALID_LATITUDE_TYPE' 
          },
          { status: 400 }
        );
      }
    }

    // Validate and set longitude
    if (longitude !== undefined) {
      if (longitude === null) {
        updateData.longitude = null;
      } else if (typeof longitude === 'number') {
        if (longitude < -180 || longitude > 180) {
          return NextResponse.json(
            { 
              error: 'Longitude must be between -180 and 180',
              code: 'INVALID_LONGITUDE' 
            },
            { status: 400 }
          );
        }
        updateData.longitude = longitude;
      } else {
        return NextResponse.json(
          { 
            error: 'Longitude must be a number or null',
            code: 'INVALID_LONGITUDE_TYPE' 
          },
          { status: 400 }
        );
      }
    }

    // Validate and set dateOfBirth
    if (dateOfBirth !== undefined) {
      if (dateOfBirth === null) {
        updateData.dateOfBirth = null;
      } else if (typeof dateOfBirth === 'string') {
        const trimmedDate = dateOfBirth.trim();
        if (trimmedDate === '') {
          updateData.dateOfBirth = null;
        } else {
          // Validate date format (YYYY-MM-DD)
          const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
          if (!dateRegex.test(trimmedDate)) {
            return NextResponse.json(
              { 
                error: 'Date of birth must be in YYYY-MM-DD format',
                code: 'INVALID_DATE_FORMAT' 
              },
              { status: 400 }
            );
          }
          
          // Validate it's a valid date
          const dateObj = new Date(trimmedDate);
          if (isNaN(dateObj.getTime())) {
            return NextResponse.json(
              { 
                error: 'Invalid date of birth',
                code: 'INVALID_DATE' 
              },
              { status: 400 }
            );
          }
          
          // Check date is not in the future
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          if (dateObj > today) {
            return NextResponse.json(
              { 
                error: 'Date of birth cannot be in the future',
                code: 'FUTURE_DATE' 
              },
              { status: 400 }
            );
          }

          // Check user is at least 15 years old
          const age = today.getFullYear() - dateObj.getFullYear();
          const monthDiff = today.getMonth() - dateObj.getMonth();
          const dayDiff = today.getDate() - dateObj.getDate();
          
          if (age < 15 || (age === 15 && (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)))) {
            return NextResponse.json(
              { 
                error: 'You must be at least 15 years old',
                code: 'AGE_REQUIREMENT_NOT_MET' 
              },
              { status: 400 }
            );
          }
          
          updateData.dateOfBirth = trimmedDate;
        }
      } else {
        return NextResponse.json(
          { 
            error: 'Date of birth must be a string or null',
            code: 'INVALID_DATE_TYPE' 
          },
          { status: 400 }
        );
      }
    }

    // Generate userId if phone or dateOfBirth is being updated and userId doesn't exist yet
    const currentUser = await db
      .select({ userId: user.userId, name: user.name })
      .from(user)
      .where(eq(user.id, authenticatedUser.id))
      .limit(1);

    if (currentUser.length > 0 && !currentUser[0].userId) {
      // Get the phone and DOB values (either from update or existing)
      const phoneValue = updateData.phone !== undefined ? updateData.phone : null;
      const dobValue = updateData.dateOfBirth !== undefined ? updateData.dateOfBirth : null;

      // Only generate userId if we have the necessary data
      if ((phoneValue || dobValue) && currentUser[0].name) {
        try {
          const { firstName, lastName } = extractNames(currentUser[0].name);
          const generatedUserId = await generateUserId(
            firstName,
            lastName,
            phoneValue || undefined,
            dobValue || undefined
          );
          updateData.userId = generatedUserId;
        } catch (error) {
          console.error('Failed to generate userId:', error);
          // Don't fail the entire request if userId generation fails
        }
      }
    }

    // Update user profile
    const updated = await db
      .update(user)
      .set(updateData)
      .where(eq(user.id, authenticatedUser.id))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { 
          error: 'Failed to update profile',
          code: 'UPDATE_FAILED' 
        },
        { status: 500 }
      );
    }

    return NextResponse.json(updated[0], { status: 200 });

  } catch (error) {
    console.error('PATCH /api/profile error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
      },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { user, orders, orderItems, carts, addresses, notifications, reviews, bookings, loyaltyPoints, loyaltyTransactions, couponsUsed, recommendations, offerNotifications } from '@/db/schema';
import { eq, and, inArray, or, ne } from 'drizzle-orm';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';
import { sendProfileUpdateEmail } from '@/lib/email';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Verify admin authentication
    const session = await auth.api.getSession({ headers: await headers() });
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    // Verify user is admin
    const adminUser = await db
      .select({ isAdmin: user.isAdmin })
      .from(user)
      .where(eq(user.id, session.user.id))
      .limit(1);

    if (!adminUser[0]?.isAdmin) {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const id = params.id;

    if (!id || typeof id !== 'string' || id.trim() === '') {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { 
      name, 
      email, 
      emailVerified, 
      image, 
      phone, 
      location, 
      gender,
      browser,
      device,
      deviceModel,
      sendNotification = true 
    } = body;

    // Check if at least one field is provided
    if (!name && !email && emailVerified === undefined && !image && 
        !phone && !location && !gender && !browser && !device && !deviceModel) {
      return NextResponse.json(
        {
          error: 'At least one field to update is required',
          code: 'NO_FIELDS_TO_UPDATE',
        },
        { status: 400 }
      );
    }

    const existingUser = await db
      .select()
      .from(user)
      .where(eq(user.id, id))
      .limit(1);

    if (existingUser.length === 0) {
      return NextResponse.json(
        { error: 'User not found', code: 'USER_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Validate email if provided
    if (email !== undefined) {
      if (typeof email !== 'string' || email.trim() === '') {
        return NextResponse.json(
          { error: 'Valid email is required', code: 'INVALID_EMAIL' },
          { status: 400 }
        );
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return NextResponse.json(
          { error: 'Invalid email format', code: 'INVALID_EMAIL_FORMAT' },
          { status: 400 }
        );
      }

      const normalizedEmail = email.toLowerCase().trim();

      const existingEmailUser = await db
        .select()
        .from(user)
        .where(and(eq(user.email, normalizedEmail)))
        .limit(1);

      if (
        existingEmailUser.length > 0 &&
        existingEmailUser[0].id !== id
      ) {
        return NextResponse.json(
          { error: 'Email already exists', code: 'EMAIL_EXISTS' },
          { status: 409 }
        );
      }
    }

    // Validate phone if provided - UPDATED VALIDATION
    if (phone !== undefined && phone !== null) {
      if (typeof phone !== 'string') {
        return NextResponse.json(
          { error: 'Phone must be a string', code: 'INVALID_PHONE' },
          { status: 400 }
        );
      }
      
      let trimmedPhone = phone.trim();
      
      if (trimmedPhone !== '') {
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
            { error: 'Phone must be exactly 10 digits starting with 98 (e.g., 9812345678)', code: 'INVALID_PHONE_FORMAT' },
            { status: 400 }
          );
        }

        // Check if phone number is already taken by another user
        const existingPhoneUser = await db
          .select({ id: user.id })
          .from(user)
          .where(and(eq(user.phone, trimmedPhone), ne(user.id, id)))
          .limit(1);

        if (existingPhoneUser.length > 0) {
          return NextResponse.json(
            { error: 'This phone number is already registered to another account', code: 'PHONE_ALREADY_EXISTS' },
            { status: 409 }
          );
        }
      }
    }

    // Build update object
    const updateData: {
      name?: string;
      email?: string;
      emailVerified?: boolean;
      image?: string;
      phone?: string | null;
      location?: string | null;
      gender?: string | null;
      browser?: string | null;
      device?: string | null;
      deviceModel?: string | null;
      updatedAt: Date;
    } = {
      updatedAt: new Date(),
    };

    // Track what fields were changed for notification
    const changedFields: string[] = [];
    const detailedChanges: Array<{ field: string; oldValue: string | null; newValue: string | null }> = [];

    if (name !== undefined) {
      if (typeof name !== 'string') {
        return NextResponse.json(
          { error: 'Name must be a string', code: 'INVALID_NAME' },
          { status: 400 }
        );
      }
      updateData.name = name.trim();
      if (existingUser[0].name !== name.trim()) {
        changedFields.push('Name');
        detailedChanges.push({
          field: 'Name',
          oldValue: existingUser[0].name,
          newValue: name.trim()
        });
      }
    }

    if (email !== undefined) {
      updateData.email = email.toLowerCase().trim();
      if (existingUser[0].email !== email.toLowerCase().trim()) {
        changedFields.push('Email');
        detailedChanges.push({
          field: 'Email',
          oldValue: existingUser[0].email,
          newValue: email.toLowerCase().trim()
        });
      }
    }

    if (emailVerified !== undefined) {
      if (typeof emailVerified !== 'boolean') {
        return NextResponse.json(
          {
            error: 'Email verified must be a boolean',
            code: 'INVALID_EMAIL_VERIFIED',
          },
          { status: 400 }
        );
      }
      updateData.emailVerified = emailVerified;
      if (existingUser[0].emailVerified !== emailVerified) {
        changedFields.push('Email Verification');
        detailedChanges.push({
          field: 'Email Verification',
          oldValue: existingUser[0].emailVerified ? 'Verified' : 'Not Verified',
          newValue: emailVerified ? 'Verified' : 'Not Verified'
        });
      }
    }

    if (image !== undefined) {
      if (image !== null && typeof image !== 'string') {
        return NextResponse.json(
          { error: 'Image must be a string or null', code: 'INVALID_IMAGE' },
          { status: 400 }
        );
      }
      updateData.image = image ? image.trim() : image;
      if (existingUser[0].image !== (image ? image.trim() : image)) {
        changedFields.push('Profile Image');
        detailedChanges.push({
          field: 'Profile Image',
          oldValue: existingUser[0].image,
          newValue: image ? image.trim() : null
        });
      }
    }

    if (phone !== undefined) {
      // Auto-normalize phone before saving
      let normalizedPhone = phone ? phone.trim() : null;
      if (normalizedPhone) {
        if (normalizedPhone.startsWith('+977')) {
          normalizedPhone = normalizedPhone.substring(4);
        } else if (normalizedPhone.startsWith('977')) {
          normalizedPhone = normalizedPhone.substring(3);
        }
      }
      updateData.phone = normalizedPhone;
      if (existingUser[0].phone !== normalizedPhone) {
        changedFields.push('Phone');
        detailedChanges.push({
          field: 'Phone',
          oldValue: existingUser[0].phone,
          newValue: normalizedPhone
        });
      }
    }

    if (location !== undefined) {
      updateData.location = location ? location.trim() : null;
      if (existingUser[0].location !== (location ? location.trim() : null)) {
        changedFields.push('Location');
        detailedChanges.push({
          field: 'Location',
          oldValue: existingUser[0].location,
          newValue: location ? location.trim() : null
        });
      }
    }

    if (gender !== undefined) {
      updateData.gender = gender ? gender.trim() : null;
      if (existingUser[0].gender !== (gender ? gender.trim() : null)) {
        changedFields.push('Gender');
        detailedChanges.push({
          field: 'Gender',
          oldValue: existingUser[0].gender,
          newValue: gender ? gender.trim() : null
        });
      }
    }

    if (browser !== undefined) {
      updateData.browser = browser ? browser.trim() : null;
    }

    if (device !== undefined) {
      updateData.device = device ? device.trim() : null;
    }

    if (deviceModel !== undefined) {
      updateData.deviceModel = deviceModel ? deviceModel.trim() : null;
    }

    // Update user
    const updatedUser = await db
      .update(user)
      .set(updateData)
      .where(eq(user.id, id))
      .returning();

    if (updatedUser.length === 0) {
      return NextResponse.json(
        { error: 'Failed to update user', code: 'UPDATE_FAILED' },
        { status: 500 }
      );
    }

    // Send notification and email to user if fields changed and sendNotification is true
    if (changedFields.length > 0 && sendNotification) {
      try {
        // Send in-app notification
        await db.insert(notifications).values({
          userId: id,
          title: 'Profile Updated by Admin',
          message: `Your profile has been updated by an administrator. Changed fields: ${changedFields.join(', ')}. Please review your profile information.`,
          type: 'info',
          isRead: false,
          createdAt: new Date().toISOString(),
        });

        // Send email notification
        await sendProfileUpdateEmail(existingUser[0].email, {
          name: updateData.name || existingUser[0].name,
          changedFields: detailedChanges
        });
      } catch (notificationError) {
        console.error('Failed to send notification or email:', notificationError);
        // Don't fail the request if notification/email fails
      }
    }

    return NextResponse.json({
      ...updatedUser[0],
      notificationSent: changedFields.length > 0 && sendNotification
    }, { status: 200 });
  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error as Error).message,
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Verify admin authentication
    const session = await auth.api.getSession({ headers: await headers() });
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    // Verify user is admin
    const adminUser = await db
      .select({ isAdmin: user.isAdmin })
      .from(user)
      .where(eq(user.id, session.user.id))
      .limit(1);

    if (!adminUser[0]?.isAdmin) {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const id = params.id;

    if (!id || typeof id !== 'string' || id.trim() === '') {
      return NextResponse.json(
        { error: 'Valid ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    const existingUser = await db
      .select()
      .from(user)
      .where(eq(user.id, id))
      .limit(1);

    if (existingUser.length === 0) {
      return NextResponse.json(
        { error: 'User not found', code: 'USER_NOT_FOUND' },
        { status: 404 }
      );
    }

    // Prevent deletion of admin users
    if (existingUser[0].isAdmin) {
      return NextResponse.json(
        { error: 'Cannot delete admin users', code: 'CANNOT_DELETE_ADMIN' },
        { status: 403 }
      );
    }

    // Delete all related records before deleting the user
    // Delete in proper order to respect foreign key constraints
    try {
      // Get all order IDs for this user first
      const userOrders = await db
        .select({ id: orders.id })
        .from(orders)
        .where(eq(orders.userId, id));
      
      const orderIds = userOrders.map(o => o.id);
      
      // 1. Delete order items first (if there are any orders)
      if (orderIds.length > 0) {
        await db.delete(orderItems).where(inArray(orderItems.orderId, orderIds));
      }
      
      // 2. Delete coupons used (references orders)
      if (orderIds.length > 0) {
        await db.delete(couponsUsed).where(inArray(couponsUsed.orderId, orderIds));
      }
      
      // 3. Delete loyalty transactions (references orders and user)
      if (orderIds.length > 0) {
        await db.delete(loyaltyTransactions).where(
          or(
            eq(loyaltyTransactions.userId, id),
            inArray(loyaltyTransactions.orderId, orderIds)
          )
        );
      } else {
        await db.delete(loyaltyTransactions).where(eq(loyaltyTransactions.userId, id));
      }
      
      // 4. Delete ALL reviews that reference these orders OR are by this user
      if (orderIds.length > 0) {
        await db.delete(reviews).where(
          or(
            eq(reviews.userId, id),
            inArray(reviews.orderId, orderIds)
          )
        );
      } else {
        await db.delete(reviews).where(eq(reviews.userId, id));
      }
      
      // 5. Delete ALL notifications that reference these orders
      if (orderIds.length > 0) {
        await db.delete(notifications).where(inArray(notifications.relatedOrderId, orderIds));
      }
      
      // 6. Delete user's own notifications (that don't reference orders)
      await db.delete(notifications).where(eq(notifications.userId, id));
      
      // 7. Delete bookings
      await db.delete(bookings).where(eq(bookings.userId, id));
      
      // 8. Delete cart items
      await db.delete(carts).where(eq(carts.userId, id));
      
      // 9. Delete addresses
      await db.delete(addresses).where(eq(addresses.userId, id));
      
      // 10. Delete loyalty points
      await db.delete(loyaltyPoints).where(eq(loyaltyPoints.userId, id));
      
      // 11. Delete recommendations
      await db.delete(recommendations).where(eq(recommendations.userId, id));
      
      // 12. Delete offer notifications
      await db.delete(offerNotifications).where(eq(offerNotifications.userId, id));
      
      // 13. Now delete orders (after all references to them are removed)
      if (orderIds.length > 0) {
        await db.delete(orders).where(inArray(orders.id, orderIds));
      }
      
      // 14. Finally delete the user (sessions and accounts will cascade automatically via onDelete: cascade)
      const deleted = await db
        .delete(user)
        .where(eq(user.id, id))
        .returning();

      if (deleted.length === 0) {
        return NextResponse.json(
          { error: 'Failed to delete user', code: 'DELETE_FAILED' },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          success: true,
          message: 'User and all related data deleted successfully',
        },
        { status: 200 }
      );
    } catch (deleteError) {
      console.error('Error during cascading delete:', deleteError);
      return NextResponse.json(
        { 
          error: 'Failed to delete user and related data: ' + (deleteError as Error).message,
          code: 'DELETE_FAILED' 
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error as Error).message,
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}
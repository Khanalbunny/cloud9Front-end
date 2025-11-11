import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { notifications } from '@/db/schema';
import { eq, desc, sql } from 'drizzle-orm';

const VALID_TYPES = ['order_status', 'order_update', 'profile_update', 'offer', 'promotion', 'welcome', 'general', 'info', 'warning', 'success', 'error'] as const;
type NotificationType = typeof VALID_TYPES[number];

function isValidNotificationType(type: string): type is NotificationType {
  return VALID_TYPES.includes(type as NotificationType);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, userIds, title, message, type, relatedOrderId } = body;

    // Support both single userId and bulk userIds
    const targetUserIds: string[] = userIds 
      ? (Array.isArray(userIds) ? userIds : [userIds])
      : (userId ? [userId] : []);

    // Validate required fields
    if (targetUserIds.length === 0) {
      return NextResponse.json({
        error: 'userId or userIds is required',
        code: 'MISSING_USER_ID'
      }, { status: 400 });
    }

    if (!title) {
      return NextResponse.json({
        error: 'title is required',
        code: 'MISSING_TITLE'
      }, { status: 400 });
    }

    if (!message) {
      return NextResponse.json({
        error: 'message is required',
        code: 'MISSING_MESSAGE'
      }, { status: 400 });
    }

    if (!type) {
      return NextResponse.json({
        error: 'type is required',
        code: 'MISSING_TYPE'
      }, { status: 400 });
    }

    // Validate type value
    if (!isValidNotificationType(type)) {
      return NextResponse.json({
        error: `type must be one of: ${VALID_TYPES.join(', ')}`,
        code: 'INVALID_TYPE'
      }, { status: 400 });
    }

    const now = new Date().toISOString();

    // Insert notifications for each user using raw SQL to avoid Drizzle id issue
    const newNotifications = [];
    
    for (const uid of targetUserIds) {
      if (relatedOrderId !== undefined && relatedOrderId !== null && !isNaN(parseInt(relatedOrderId))) {
        // With relatedOrderId
        const result = await db.run(
          sql`INSERT INTO notifications (user_id, title, message, type, is_read, related_order_id, created_at) 
              VALUES (${uid.trim()}, ${title.trim()}, ${message.trim()}, ${type}, 0, ${parseInt(relatedOrderId)}, ${now})`
        );
        
        // Get the inserted record
        const inserted = await db.select().from(notifications)
          .where(sql`id = last_insert_rowid()`)
          .limit(1);
        
        if (inserted.length > 0) {
          newNotifications.push(inserted[0]);
        }
      } else {
        // Without relatedOrderId
        const result = await db.run(
          sql`INSERT INTO notifications (user_id, title, message, type, is_read, created_at) 
              VALUES (${uid.trim()}, ${title.trim()}, ${message.trim()}, ${type}, 0, ${now})`
        );
        
        // Get the inserted record
        const inserted = await db.select().from(notifications)
          .where(sql`id = last_insert_rowid()`)
          .limit(1);
        
        if (inserted.length > 0) {
          newNotifications.push(inserted[0]);
        }
      }
    }

    // Return single notification or array based on input
    if (userId && !userIds) {
      return NextResponse.json(newNotifications[0], { status: 201 });
    }

    return NextResponse.json({
      success: true,
      count: newNotifications.length,
      notifications: newNotifications
    }, { status: 201 });

  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
    }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    // Validate userId parameter
    if (!userId) {
      return NextResponse.json({
        error: 'userId query parameter is required',
        code: 'MISSING_USER_ID'
      }, { status: 400 });
    }

    // Fetch notifications for user, ordered by newest first
    const userNotifications = await db.select()
      .from(notifications)
      .where(eq(notifications.userId, userId.trim()))
      .orderBy(desc(notifications.createdAt));

    return NextResponse.json(userNotifications, { status: 200 });

  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
    }, { status: 500 });
  }
}
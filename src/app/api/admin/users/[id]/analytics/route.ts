import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { user, userSessions, orders, loyaltyPoints } from '@/db/schema';
import { eq, desc, sql, and, isNotNull } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Authenticate user
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    // Check if user is admin
    if (!currentUser.isAdmin) {
      return NextResponse.json(
        { error: 'Admin access required', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    // Validate userId parameter
    const userId = params.id;
    if (!userId || userId.trim() === '') {
      return NextResponse.json(
        { error: 'User ID is required', code: 'INVALID_USER_ID' },
        { status: 400 }
      );
    }

    // Fetch user record
    const userRecord = await db
      .select()
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);

    if (userRecord.length === 0) {
      return NextResponse.json(
        { error: 'User not found', code: 'USER_NOT_FOUND' },
        { status: 404 }
      );
    }

    const userData = userRecord[0];

    // Fetch all user sessions ordered by startTime descending
    const sessions = await db
      .select()
      .from(userSessions)
      .where(eq(userSessions.userId, userId))
      .orderBy(desc(userSessions.startTime));

    // Fetch all user orders
    const userOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, userId));

    // Calculate order statistics
    const totalOrdersCount = userOrders.length;
    const totalSpent = userOrders.reduce((sum, order) => sum + (order.totalAmount || 0), 0);
    
    // Check if user has used any promo codes
    const promoUsed = userOrders.some(order => order.promoCode);
    const promoCodesUsed = [...new Set(userOrders.filter(o => o.promoCode).map(o => o.promoCode))];
    
    // Calculate total loyalty points used
    const totalLoyaltyPointsUsed = userOrders.reduce((sum, order) => sum + (order.loyaltyPointsUsed || 0), 0);

    // Fetch current loyalty balance
    const loyaltyRecord = await db
      .select()
      .from(loyaltyPoints)
      .where(eq(loyaltyPoints.userId, userId))
      .limit(1);
    
    const currentLoyaltyBalance = loyaltyRecord.length > 0 ? loyaltyRecord[0].currentBalance : 0;

    // Calculate aggregate statistics
    const totalSessions = sessions.length;
    const totalDuration = sessions.reduce((sum, session) => sum + (session.duration || 0), 0);
    const totalPages = sessions.reduce((sum, session) => sum + (session.pagesVisited || 0), 0);
    const totalOrdersFromSessions = sessions.reduce((sum, session) => sum + (session.ordersPlaced || 0), 0);
    const averageSessionDuration = totalSessions > 0 ? totalDuration / totalSessions : 0;

    // Calculate most used browser
    const browserCounts: { [key: string]: number } = {};
    sessions.forEach(session => {
      if (session.browser) {
        browserCounts[session.browser] = (browserCounts[session.browser] || 0) + 1;
      }
    });
    const mostUsedBrowser = Object.keys(browserCounts).length > 0
      ? Object.entries(browserCounts).reduce((a, b) => (b[1] > a[1] ? b : a))[0]
      : null;

    // Calculate most used device
    const deviceCounts: { [key: string]: number } = {};
    sessions.forEach(session => {
      if (session.device) {
        deviceCounts[session.device] = (deviceCounts[session.device] || 0) + 1;
      }
    });
    const mostUsedDevice = Object.keys(deviceCounts).length > 0
      ? Object.entries(deviceCounts).reduce((a, b) => (b[1] > a[1] ? b : a))[0]
      : null;

    // Build response with comprehensive tracking data
    const response = {
      userId: userData.id,
      userName: userData.name,
      userEmail: userData.email,
      analytics: {
        visitCount: userData.visitCount || 0,
        lastVisitAt: userData.lastVisitAt,
        totalTimeSpent: userData.totalTimeSpent || 0,
        browser: userData.browser,
        device: userData.device,
        deviceModel: userData.deviceModel,
        latitude: userData.latitude,
        longitude: userData.longitude,
        pageVisits: userData.visitCount || 0,
        batteryLevel: userData.batteryLevel,
        batteryCharging: userData.batteryCharging,
        batteryLastUpdated: userData.batteryLastUpdated,
      },
      aggregateStats: {
        totalSessions,
        totalDuration,
        totalPages,
        totalOrders: totalOrdersCount,
        totalSpent,
        averageSessionDuration: Math.round(averageSessionDuration),
        mostUsedBrowser,
        mostUsedDevice,
      },
      loyaltyStats: {
        currentBalance: currentLoyaltyBalance,
        totalPointsUsed: totalLoyaltyPointsUsed,
      },
      promoStats: {
        hasUsedPromo: promoUsed,
        promoCodesUsed,
      },
      sessions,
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error) {
    console.error('GET user analytics error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}
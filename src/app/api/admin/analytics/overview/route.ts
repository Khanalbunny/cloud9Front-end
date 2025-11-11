import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { user, userSessions } from '@/db/schema';
import { eq, desc, sql, gt } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json({ 
        error: 'Authentication required',
        code: 'AUTHENTICATION_REQUIRED'
      }, { status: 401 });
    }

    // Check if user is admin
    const [adminUser] = await db.select()
      .from(user)
      .where(eq(user.id, currentUser.id))
      .limit(1);

    if (!adminUser || !adminUser.isAdmin) {
      return NextResponse.json({ 
        error: 'Admin access required',
        code: 'FORBIDDEN'
      }, { status: 403 });
    }

    // Fetch all users
    const allUsers = await db.select().from(user);
    
    // Fetch all user sessions
    const allSessions = await db.select().from(userSessions);

    // Calculate total users
    const totalUsers = allUsers.length;

    // Calculate active users (visitCount > 0)
    const activeUsers = allUsers.filter(u => (u.visitCount ?? 0) > 0).length;

    // Calculate total sessions
    const totalSessions = allSessions.length;

    // Calculate total duration (sum of all session durations)
    const totalDuration = allSessions.reduce((sum, session) => sum + (session.duration ?? 0), 0);

    // Calculate total page views (sum of all pagesVisited)
    const totalPageViews = allSessions.reduce((sum, session) => sum + (session.pagesVisited ?? 0), 0);

    // Calculate total orders from sessions
    const totalOrders = allSessions.reduce((sum, session) => sum + (session.ordersPlaced ?? 0), 0);

    // Calculate average session duration
    const averageSessionDuration = totalSessions > 0 ? Math.round(totalDuration / totalSessions) : 0;

    // Calculate average visits per user
    const totalVisits = allUsers.reduce((sum, u) => sum + (u.visitCount ?? 0), 0);
    const averageVisitsPerUser = totalUsers > 0 ? parseFloat((totalVisits / totalUsers).toFixed(2)) : 0;

    // Device breakdown
    const deviceBreakdown = {
      mobile: allSessions.filter(s => s.device.toLowerCase() === 'mobile').length,
      desktop: allSessions.filter(s => s.device.toLowerCase() === 'desktop').length,
      tablet: allSessions.filter(s => s.device.toLowerCase() === 'tablet').length,
    };

    // Browser breakdown (top 5)
    const browserCounts: Record<string, number> = {};
    allSessions.forEach(session => {
      const browser = session.browser || 'Unknown';
      browserCounts[browser] = (browserCounts[browser] || 0) + 1;
    });

    const browserBreakdown = Object.entries(browserCounts)
      .map(([browser, count]) => ({ browser, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Top active users (top 10 by visitCount)
    const topActiveUsers = allUsers
      .filter(u => (u.visitCount ?? 0) > 0)
      .sort((a, b) => (b.visitCount ?? 0) - (a.visitCount ?? 0))
      .slice(0, 10)
      .map(u => ({
        userId: u.id,
        name: u.name,
        email: u.email,
        visitCount: u.visitCount ?? 0,
        totalTimeSpent: u.totalTimeSpent ?? 0,
      }));

    // Recent sessions (latest 20 with user details)
    const recentSessionsData = await db.select({
      sessionId: userSessions.id,
      userId: userSessions.userId,
      userName: user.name,
      userEmail: user.email,
      browser: userSessions.browser,
      device: userSessions.device,
      startTime: userSessions.startTime,
      duration: userSessions.duration,
    })
      .from(userSessions)
      .leftJoin(user, eq(userSessions.userId, user.id))
      .orderBy(desc(userSessions.startTime))
      .limit(20);

    const recentSessions = recentSessionsData.map(session => ({
      sessionId: session.sessionId,
      userId: session.userId,
      userName: session.userName || 'Unknown',
      userEmail: session.userEmail || 'Unknown',
      browser: session.browser,
      device: session.device,
      startTime: session.startTime,
      duration: session.duration ?? 0,
    }));

    // Build response
    const response = {
      overview: {
        totalUsers,
        activeUsers,
        totalSessions,
        totalDuration,
        totalPageViews,
        totalOrders,
        averageSessionDuration,
        averageVisitsPerUser,
      },
      deviceBreakdown,
      browserBreakdown,
      topActiveUsers,
      recentSessions,
    };

    return NextResponse.json(response, { status: 200 });

  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ 
      error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
      code: 'INTERNAL_SERVER_ERROR'
    }, { status: 500 });
  }
}
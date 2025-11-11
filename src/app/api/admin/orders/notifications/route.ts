import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { orders, user } from '@/db/schema';
import { desc, eq } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized', code: 'MISSING_TOKEN' },
        { status: 401 }
      );
    }

    // Fetch all orders from the last 7 days, ordered by newest first
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const sevenDaysAgoISO = sevenDaysAgo.toISOString();

    const allOrders = await db
      .select({
        id: orders.id,
        userId: orders.userId,
        totalAmount: orders.totalAmount,
        orderType: orders.orderType,
        status: orders.status,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .orderBy(desc(orders.createdAt));

    // Filter orders from last 7 days
    const recentOrders = allOrders.filter(order => order.createdAt >= sevenDaysAgoISO);

    // Fetch user details for each order
    const notifications = await Promise.all(
      recentOrders.map(async (order) => {
        let customerName = 'Unknown Customer';
        
        if (order.userId) {
          try {
            const userData = await db
              .select({ name: user.name })
              .from(user)
              .where(eq(user.id, order.userId))
              .limit(1);
            
            if (userData.length > 0) {
              customerName = userData[0].name;
            }
          } catch (error) {
            console.error('Error fetching user:', error);
          }
        }

        // Determine if notification is "read" based on order status
        // New orders (pending, confirmed) are unread; processing/completed orders are read
        const isRead = !['pending', 'confirming'].includes(order.status);

        return {
          id: order.id,
          orderId: order.id,
          customerName,
          totalAmount: order.totalAmount,
          orderType: order.orderType,
          createdAt: order.createdAt,
          isRead,
        };
      })
    );

    // Count unread notifications (pending/confirming orders)
    const unreadCount = notifications.filter(n => !n.isRead).length;

    return NextResponse.json(
      {
        notifications,
        unreadCount,
        total: notifications.length,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error instanceof Error ? error.message : String(error)) },
      { status: 500 }
    );
  }
}

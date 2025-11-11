import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { orders, notifications, user, orderItems, menuItems, loyaltyPoints, loyaltyTransactions } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { sendOrderStatusEmail } from '@/lib/email';

const VALID_STATUSES = [
  'confirming',
  'preparing',
  'ready',
  'out for delivery',
  'delivered',
  'cancelled'
] as const;

const STATUS_MESSAGES: Record<string, { title: string; message: string }> = {
  'confirming': {
    title: 'Order Confirmed! 🎉',
    message: 'Your order has been confirmed and will be prepared shortly.'
  },
  'preparing': {
    title: 'Preparing Your Order 👨‍🍳',
    message: 'Our chefs are preparing your delicious meal right now!'
  },
  'ready': {
    title: 'Order Ready! ✅',
    message: 'Your order is ready for pickup or delivery.'
  },
  'out for delivery': {
    title: 'Out for Delivery 🚚',
    message: 'Your order is on its way! It will arrive soon.'
  },
  'delivered': {
    title: 'Order Delivered! 🎊',
    message: 'Your order has been delivered. Enjoy your meal!'
  },
  'cancelled': {
    title: 'Order Cancelled ❌',
    message: 'Your order has been cancelled. Please contact us for details.'
  }
};

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Validate ID
    if (!id) {
      return NextResponse.json(
        {
          error: 'Valid ID is required',
          code: 'INVALID_ID'
        },
        { status: 400 }
      );
    }

    const orderId = id;

    // Parse request body
    const body = await request.json();
    const { status } = body;

    // Validate status field presence
    if (!status) {
      return NextResponse.json(
        {
          error: 'Status is required',
          code: 'MISSING_STATUS'
        },
        { status: 400 }
      );
    }

    // Validate status value
    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        {
          error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`,
          code: 'INVALID_STATUS'
        },
        { status: 400 }
      );
    }

    // Check if order exists
    const existingOrder = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (existingOrder.length === 0) {
      return NextResponse.json(
        {
          error: 'Order not found',
          code: 'ORDER_NOT_FOUND'
        },
        { status: 404 }
      );
    }

    const previousStatus = existingOrder[0].status;

    // Update order status
    const updatedOrder = await db
      .update(orders)
      .set({
        status: status
      })
      .where(eq(orders.id, orderId))
      .returning();

    if (updatedOrder.length === 0) {
      return NextResponse.json(
        {
          error: 'Failed to update order',
          code: 'UPDATE_FAILED'
        },
        { status: 500 }
      );
    }

    // Award loyalty points when order is delivered (only if status is changing to delivered)
    if (status === 'delivered' && previousStatus !== 'delivered') {
      try {
        const orderTotal = existingOrder[0].totalAmount;
        const userId = existingOrder[0].userId;
        
        // Calculate loyalty points: 1.5 points per 100 Rs
        const pointsToAward = Math.floor((orderTotal / 100) * 1.5);
        
        if (pointsToAward > 0 && userId) {
          // Check if user has loyalty account
          const userLoyalty = await db
            .select()
            .from(loyaltyPoints)
            .where(eq(loyaltyPoints.userId, userId))
            .limit(1);

          if (userLoyalty.length > 0) {
            // Update existing loyalty account
            const loyalty = userLoyalty[0];
            await db
              .update(loyaltyPoints)
              .set({
                pointsEarned: loyalty.pointsEarned + pointsToAward,
                currentBalance: loyalty.currentBalance + pointsToAward,
                updatedAt: new Date().toISOString(),
              })
              .where(eq(loyaltyPoints.id, loyalty.id));
          } else {
            // Create new loyalty account
            await db.insert(loyaltyPoints).values({
              userId: userId,
              pointsEarned: pointsToAward,
              pointsRedeemed: 0,
              currentBalance: pointsToAward,
              conversionRate: 0.05,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
          }

          // Record loyalty transaction
          await db.insert(loyaltyTransactions).values({
            userId: userId,
            orderId: orderId,
            type: 'earned',
            points: pointsToAward,
            description: `Earned ${pointsToAward} points from Order #${orderId} (Rs. ${orderTotal})`,
            createdAt: new Date().toISOString(),
          });

          // Send notification about loyalty points earned
          await db.insert(notifications).values({
            userId: userId,
            title: '🎁 Loyalty Points Earned!',
            message: `You earned ${pointsToAward} loyalty points from your order! Keep ordering to earn more rewards.`,
            type: 'loyalty',
            isRead: false,
            relatedOrderId: orderId,
            createdAt: new Date().toISOString()
          });
        }
      } catch (loyaltyError) {
        console.error('Failed to award loyalty points:', loyaltyError);
        // Continue even if loyalty points fail - don't block order status update
      }
    }

    // Send notification to user about status change
    const notificationContent = STATUS_MESSAGES[status] || {
      title: 'Order Status Updated',
      message: `Your order status has been changed to ${status}`
    };

    try {
      await db.insert(notifications).values({
        userId: existingOrder[0].userId,
        title: notificationContent.title,
        message: notificationContent.message,
        type: 'order_status',
        isRead: false,
        relatedOrderId: orderId,
        createdAt: new Date().toISOString()
      });
    } catch (notifError) {
      console.error('Failed to send notification:', notifError);
      // Continue even if notification fails
    }

    // Send email for status updates (confirming, preparing, ready, out for delivery, delivered)
    const emailStatuses = ['confirming', 'preparing', 'ready', 'out for delivery', 'delivered'];
    if (emailStatuses.includes(status)) {
      try {
        const userData = await db.select().from(user).where(eq(user.id, existingOrder[0].userId)).limit(1);
        
        if (userData.length > 0 && userData[0].email) {
          // Fetch order items with menu details
          const items = await db
            .select({
              quantity: orderItems.quantity,
              price: orderItems.price,
              menuItemName: menuItems.name,
            })
            .from(orderItems)
            .leftJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
            .where(eq(orderItems.orderId, orderId));

          const emailItems = items.map((item) => ({
            name: item.menuItemName || 'Unknown Item',
            quantity: item.quantity,
            price: item.price,
          }));

          await sendOrderStatusEmail(userData[0].email, {
            orderId: existingOrder[0].id,
            customerName: userData[0].name || 'Customer',
            status: status,
            items: emailItems,
            totalAmount: existingOrder[0].totalAmount,
            deliveryAddress: existingOrder[0].deliveryAddress,
            phone: existingOrder[0].phone,
            orderType: existingOrder[0].orderType,
            paymentMethod: existingOrder[0].paymentMethod,
          });
        }
      } catch (emailError) {
        console.error('Error sending status email:', emailError);
      }
    }

    return NextResponse.json(updatedOrder[0], { status: 200 });

  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
      },
      { status: 500 }
    );
  }
}
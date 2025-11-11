import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { orders, notifications, user, orderItems, menuItems } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { sendOrderCancellationEmail } from '@/lib/email';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Validate ID parameter
    const { id } = await params;
    
    if (!id) {
      return NextResponse.json(
        { 
          error: 'Valid ID is required',
          code: 'INVALID_ID' 
        },
        { status: 400 }
      );
    }

    const orderId = id; // Order IDs are strings, not integers

    // Parse request body
    const body = await request.json();
    const cancellationReason = body.cancellationReason || null;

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

    const order = existingOrder[0];

    // Check if order status allows cancellation
    const currentStatus = order.status.toLowerCase();

    if (currentStatus === 'delivered') {
      return NextResponse.json(
        {
          error: 'Order cannot be cancelled. It has already been delivered',
          code: 'ORDER_ALREADY_DELIVERED'
        },
        { status: 400 }
      );
    }

    if (currentStatus === 'cancelled') {
      return NextResponse.json(
        {
          error: 'Order cannot be cancelled. It has already been cancelled',
          code: 'ORDER_ALREADY_CANCELLED'
        },
        { status: 400 }
      );
    }

    // Allowed statuses: confirming, preparing, ready, out for delivery
    const allowedStatuses = ['confirming', 'preparing', 'ready', 'out for delivery'];
    if (!allowedStatuses.includes(currentStatus)) {
      return NextResponse.json(
        {
          error: `Order cannot be cancelled from status: ${order.status}`,
          code: 'INVALID_STATUS_FOR_CANCELLATION'
        },
        { status: 400 }
      );
    }

    // Update order status to cancelled
    const updatedOrder = await db
      .update(orders)
      .set({
        status: 'cancelled',
        cancellationReason: cancellationReason
      })
      .where(eq(orders.id, orderId))
      .returning();

    // Send notification to user about cancellation
    try {
      let notificationMessage = `Your order #${orderId} has been cancelled.`;
      if (cancellationReason) {
        notificationMessage += ` Reason: ${cancellationReason}`;
      }

      await db.insert(notifications).values({
        userId: order.userId,
        title: 'Order Cancelled',
        message: notificationMessage,
        type: 'order_status',
        isRead: false,
        relatedOrderId: orderId,
        createdAt: new Date().toISOString()
      });
    } catch (notificationError) {
      // Log notification error but don't fail the request
      console.error('Failed to send notification:', notificationError);
    }

    // Send cancellation email
    try {
      const userData = await db.select().from(user).where(eq(user.id, order.userId)).limit(1);
      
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

        await sendOrderCancellationEmail(userData[0].email, {
          orderId: order.id,
          customerName: userData[0].name || 'Customer',
          reason: cancellationReason || undefined,
          items: emailItems,
          totalAmount: order.totalAmount,
          deliveryAddress: order.deliveryAddress,
          phone: order.phone,
          orderType: order.orderType,
          paymentMethod: order.paymentMethod,
        });
      }
    } catch (emailError) {
      console.error('Error sending cancellation email:', emailError);
    }

    // Return success response
    return NextResponse.json(
      {
        success: true,
        message: 'Order cancelled successfully',
        order: updatedOrder[0]
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('PATCH error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error')
      },
      { status: 500 }
    );
  }
}
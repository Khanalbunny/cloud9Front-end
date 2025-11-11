import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { orders, orderItems, menuItems, user } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';
import { sendOrderStatusEmail, sendOrderCancellationEmail } from '@/lib/email';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    // Verify user is admin
    if (!currentUser.isAdmin) {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const orderId = params.id;

    // Get order
    const orderResult = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (orderResult.length === 0) {
      return NextResponse.json(
        { error: 'Order not found', code: 'ORDER_NOT_FOUND' },
        { status: 404 }
      );
    }

    const order = orderResult[0];

    // Get order items with menu item details
    const items = await db
      .select({
        id: orderItems.id,
        orderId: orderItems.orderId,
        menuItemId: orderItems.menuItemId,
        quantity: orderItems.quantity,
        price: orderItems.price,
        comment: orderItems.comment,
        createdAt: orderItems.createdAt,
        menuItemName: menuItems.name,
        menuItemDescription: menuItems.description,
        menuItemImageUrl: menuItems.imageUrl,
      })
      .from(orderItems)
      .leftJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
      .where(eq(orderItems.orderId, orderId));

    // Get user details (excluding password)
    let userData = null;
    if (order.userId) {
      const userResult = await db
        .select({
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          gender: user.gender,
          location: user.location,
          dateOfBirth: user.dateOfBirth,
          isAdmin: user.isAdmin,
          createdAt: user.createdAt,
        })
        .from(user)
        .where(eq(user.id, order.userId))
        .limit(1);

      if (userResult.length > 0) {
        userData = userResult[0];
      }
    }

    return NextResponse.json(
      {
        order: order,
        items,
        user: userData,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('GET order error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    // Verify user is admin
    if (!currentUser.isAdmin) {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const orderId = params.id;
    if (!orderId) {
      return NextResponse.json(
        { error: 'Valid order ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { status, deliveryAddress, phone, notes, cancellationReason, paymentStatus } = body;

    // Check if order exists
    const existingOrder = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (existingOrder.length === 0) {
      return NextResponse.json(
        { error: 'Order not found', code: 'ORDER_NOT_FOUND' },
        { status: 404 }
      );
    }

    const currentOrder = existingOrder[0];
    const updateData: any = {};

    // Validate status if provided
    const validStatuses = ['pending', 'confirming', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled'];
    if (status !== undefined) {
      if (!validStatuses.includes(status)) {
        return NextResponse.json(
          {
            error: `Status must be one of: ${validStatuses.join(', ')}`,
            code: 'INVALID_STATUS',
          },
          { status: 400 }
        );
      }
      updateData.status = status;
    }

    // Validate payment status if provided
    const validPaymentStatuses = ['pending', 'paid', 'failed', 'refunded'];
    if (paymentStatus !== undefined) {
      if (!validPaymentStatuses.includes(paymentStatus)) {
        return NextResponse.json(
          {
            error: `Payment status must be one of: ${validPaymentStatuses.join(', ')}`,
            code: 'INVALID_PAYMENT_STATUS',
          },
          { status: 400 }
        );
      }
      updateData.paymentStatus = paymentStatus;
    }

    if (deliveryAddress !== undefined) updateData.deliveryAddress = deliveryAddress;
    if (phone !== undefined) updateData.phone = phone;
    if (notes !== undefined) updateData.notes = notes;
    if (cancellationReason !== undefined) updateData.cancellationReason = cancellationReason;

    // Update order
    const updated = await db
      .update(orders)
      .set(updateData)
      .where(eq(orders.id, orderId))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: 'Failed to update order', code: 'UPDATE_FAILED' },
        { status: 500 }
      );
    }

    // Handle loyalty points when payment status changes to "paid"
    if (
      paymentStatus === 'paid' && 
      currentOrder.paymentStatus !== 'paid' && 
      currentOrder.userId
    ) {
      try {
        // Calculate points: 1 point per Rs. 100
        const pointsToAward = Math.floor(currentOrder.totalAmount / 100);
        
        if (pointsToAward > 0) {
          // Check if user has loyalty account, create if not
          const existingLoyalty = await db
            .select()
            .from(loyaltyPoints)
            .where(eq(loyaltyPoints.userId, currentOrder.userId))
            .limit(1);

          if (existingLoyalty.length === 0) {
            // Create loyalty account
            await db.insert(loyaltyPoints).values({
              userId: currentOrder.userId,
              pointsEarned: pointsToAward,
              pointsRedeemed: 0,
              currentBalance: pointsToAward,
              conversionRate: 0.05,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
          } else {
            // Update existing loyalty account
            const loyalty = existingLoyalty[0];
            await db
              .update(loyaltyPoints)
              .set({
                pointsEarned: loyalty.pointsEarned + pointsToAward,
                currentBalance: loyalty.currentBalance + pointsToAward,
                updatedAt: new Date().toISOString(),
              })
              .where(eq(loyaltyPoints.id, loyalty.id));
          }

          // Record transaction in loyalty history
          await db.insert(loyaltyTransactions).values({
            userId: currentOrder.userId,
            orderId: currentOrder.id,
            type: 'earned',
            points: pointsToAward,
            description: `Earned ${pointsToAward} points from Order #${currentOrder.id} (Payment Method: ${currentOrder.paymentMethod})`,
            createdAt: new Date().toISOString(),
          });

          // Send notification to user
          await db.insert(notifications).values({
            userId: currentOrder.userId,
            title: '🎁 Loyalty Points Earned!',
            message: `You earned ${pointsToAward} loyalty points from your order! (Rs. ${currentOrder.totalAmount})`,
            type: 'loyalty',
            isRead: false,
            relatedOrderId: currentOrder.id,
            createdAt: new Date().toISOString(),
          });
        }
      } catch (loyaltyError) {
        console.error('Error processing loyalty points:', loyaltyError);
        // Don't fail the order update if loyalty processing fails
      }
    }

    // If status changed, send notification and email to user
    if (status && status !== currentOrder.status && currentOrder.userId) {
      const statusMessages: Record<string, string> = {
        confirming: 'Your order is being confirmed',
        preparing: 'Your order is being prepared',
        ready: 'Your order is ready',
        out_for_delivery: 'Your order is out for delivery',
        delivered: 'Your order has been delivered',
        cancelled: 'Your order has been cancelled',
      };

      const message = statusMessages[status] || `Order status updated to ${status}`;

      try {
        await db.insert(notifications).values({
          userId: currentOrder.userId,
          title: 'Order Status Update',
          message: `${message}. Order #${orderId}`,
          type: 'order_status',
          isRead: false,
          relatedOrderId: orderId,
          createdAt: new Date().toISOString(),
        });
      } catch (notifError) {
        console.error('Failed to create notification:', notifError);
      }

      // Send email based on status
      try {
        const userData = await db.select().from(user).where(eq(user.id, currentOrder.userId)).limit(1);
        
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

          // Send cancellation email if cancelled
          if (status === 'cancelled') {
            await sendOrderCancellationEmail(userData[0].email, {
              orderId: currentOrder.id,
              customerName: userData[0].name || 'Customer',
              reason: cancellationReason || undefined,
              items: emailItems,
              totalAmount: currentOrder.totalAmount,
              deliveryAddress: currentOrder.deliveryAddress,
              phone: currentOrder.phone,
              orderType: currentOrder.orderType,
              paymentMethod: currentOrder.paymentMethod,
            });
          } else {
            // Send status update email for other statuses
            const emailStatuses = ['confirming', 'preparing', 'ready', 'out_for_delivery', 'delivered'];
            if (emailStatuses.includes(status)) {
              await sendOrderStatusEmail(userData[0].email, {
                orderId: currentOrder.id,
                customerName: userData[0].name || 'Customer',
                status: status.replace('_', ' '),
                items: emailItems,
                totalAmount: currentOrder.totalAmount,
                deliveryAddress: currentOrder.deliveryAddress,
                phone: currentOrder.phone,
                orderType: currentOrder.orderType,
                paymentMethod: currentOrder.paymentMethod,
              });
            }
          }
        }
      } catch (emailError) {
        console.error('Error sending email:', emailError);
      }
    }

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('PUT order error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = await getCurrentUser(request);
    if (!currentUser) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    // Verify user is admin
    if (!currentUser.isAdmin) {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const orderId = params.id;
    if (!orderId) {
      return NextResponse.json(
        { error: 'Valid order ID is required', code: 'INVALID_ID' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { status, deliveryAddress, phone, notes, cancellationReason } = body;

    // Check if order exists
    const existingOrder = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (existingOrder.length === 0) {
      return NextResponse.json(
        { error: 'Order not found', code: 'ORDER_NOT_FOUND' },
        { status: 404 }
      );
    }

    const currentOrder = existingOrder[0];
    const updateData: any = {};

    // Validate status if provided
    const validStatuses = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
    if (status !== undefined) {
      if (!validStatuses.includes(status)) {
        return NextResponse.json(
          {
            error: `Status must be one of: ${validStatuses.join(', ')}`,
            code: 'INVALID_STATUS',
          },
          { status: 400 }
        );
      }
      updateData.status = status;
      
      // If status is delivered and payment method is cash, mark payment as paid
      if (status === 'delivered' && currentOrder.paymentMethod === 'cash') {
        updateData.paymentStatus = 'paid';
      }
    }

    if (deliveryAddress !== undefined) updateData.deliveryAddress = deliveryAddress;
    if (phone !== undefined) updateData.phone = phone;
    if (notes !== undefined) updateData.notes = notes;
    if (cancellationReason !== undefined) updateData.cancellationReason = cancellationReason;

    // Update order
    const updated = await db
      .update(orders)
      .set(updateData)
      .where(eq(orders.id, orderId))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json(
        { error: 'Failed to update order', code: 'UPDATE_FAILED' },
        { status: 500 }
      );
    }

    // If status changed, send notification to user
    if (status && status !== currentOrder.status && currentOrder.userId) {
      const statusMessages: Record<string, string> = {
        confirmed: 'Your order has been confirmed',
        preparing: 'Your order is being prepared',
        out_for_delivery: 'Your order is out for delivery',
        delivered: 'Your order has been delivered',
        cancelled: 'Your order has been cancelled',
      };

      const message = statusMessages[status] || `Order status updated to ${status}`;

      try {
        await db.insert(notifications).values({
          userId: currentOrder.userId,
          title: 'Order Status Update',
          message: `${message}. Order #${orderId}`,
          type: 'order_status',
          isRead: false,
          relatedOrderId: orderId,
          createdAt: new Date().toISOString(),
        });
      } catch (notifError) {
        console.error('Failed to create notification:', notifError);
      }

      // Send email based on status (optional, only if email library is configured)
      try {
        const userData = await db.select().from(user).where(eq(user.id, currentOrder.userId)).limit(1);
        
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

          // Send cancellation email if cancelled
          if (status === 'cancelled') {
            await sendOrderCancellationEmail(userData[0].email, {
              orderId: currentOrder.id,
              customerName: userData[0].name || 'Customer',
              reason: cancellationReason || undefined,
              items: emailItems,
              totalAmount: currentOrder.totalAmount,
              deliveryAddress: currentOrder.deliveryAddress,
              phone: currentOrder.phone,
              orderType: currentOrder.orderType,
              paymentMethod: currentOrder.paymentMethod,
            });
          } else {
            // Send status update email for other statuses
            const emailStatuses = ['confirmed', 'preparing', 'out_for_delivery', 'delivered'];
            if (emailStatuses.includes(status)) {
              await sendOrderStatusEmail(userData[0].email, {
                orderId: currentOrder.id,
                customerName: userData[0].name || 'Customer',
                status: status.replace('_', ' '),
                items: emailItems,
                totalAmount: currentOrder.totalAmount,
                deliveryAddress: currentOrder.deliveryAddress,
                phone: currentOrder.phone,
                orderType: currentOrder.orderType,
                paymentMethod: currentOrder.paymentMethod,
              });
            }
          }
        }
      } catch (emailError) {
        console.error('Error sending email:', emailError);
      }
    }

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error) {
    console.error('PATCH order error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error instanceof Error ? error.message : 'Unknown error'),
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}
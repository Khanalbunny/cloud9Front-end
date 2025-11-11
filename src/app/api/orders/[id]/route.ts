import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { orders, orderItems, menuItems, user } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Validate ID parameter
    if (!id) {
      return NextResponse.json(
        {
          error: 'Valid ID is required',
          code: 'INVALID_ID',
        },
        { status: 400 }
      );
    }

    const orderId = id; // Order IDs are strings, not integers

    // Fetch order by ID with user information
    const orderResult = await db
      .select({
        order: orders,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          gender: user.gender,
          location: user.location,
          dateOfBirth: user.dateOfBirth,
          browser: user.browser,
          device: user.device,
          deviceModel: user.deviceModel,
          networkType: user.networkType,
          connectionSpeed: user.connectionSpeed,
          connectionQuality: user.connectionQuality,
          batteryLevel: user.batteryLevel,
          batteryCharging: user.batteryCharging,
          visitCount: user.visitCount,
          isAdmin: user.isAdmin,
          createdAt: user.createdAt,
        }
      })
      .from(orders)
      .leftJoin(user, eq(orders.userId, user.id))
      .where(eq(orders.id, orderId))
      .limit(1);

    // Return 404 if order not found
    if (orderResult.length === 0) {
      return NextResponse.json(
        {
          error: 'Order not found',
        },
        { status: 404 }
      );
    }

    const { order: orderData, user: userData } = orderResult[0];

    // Fetch all order items for this order with menu item details
    const items = await db
      .select({
        id: orderItems.id,
        orderId: orderItems.orderId,
        menuItemId: orderItems.menuItemId,
        quantity: orderItems.quantity,
        price: orderItems.price,
        comment: orderItems.comment,
        createdAt: orderItems.createdAt,
        menuItem: {
          id: menuItems.id,
          name: menuItems.name,
          description: menuItems.description,
          category: menuItems.category,
          price: menuItems.price,
          imageUrl: menuItems.imageUrl,
          isAvailable: menuItems.isAvailable,
        },
      })
      .from(orderItems)
      .innerJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
      .where(eq(orderItems.orderId, orderId));

    // Return order with order items, promo/loyalty data, and user information (no password)
    return NextResponse.json(
      {
        order: {
          id: orderData.id,
          userId: orderData.userId,
          totalAmount: orderData.totalAmount,
          status: orderData.status,
          deliveryAddress: orderData.deliveryAddress,
          phone: orderData.phone,
          alternatePhone: orderData.alternatePhone,
          notes: orderData.notes,
          orderType: orderData.orderType,
          paymentMethod: orderData.paymentMethod,
          paymentStatus: orderData.paymentStatus,
          promoCode: orderData.promoCode,
          promoDiscount: orderData.promoDiscount,
          loyaltyPointsUsed: orderData.loyaltyPointsUsed,
          loyaltyAmountRedeemed: orderData.loyaltyAmountRedeemed,
          deliveryFee: orderData.deliveryFee,
          cancellationReason: orderData.cancellationReason,
          createdAt: orderData.createdAt,
        },
        orderItems: items,
        user: userData,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      {
        error: 'Internal server error: ' + (error as Error).message,
      },
      { status: 500 }
    );
  }
}
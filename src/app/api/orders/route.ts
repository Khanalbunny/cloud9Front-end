import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { orders, orderItems, menuItems, user, loyaltyPoints, loyaltyTransactions, couponsUsed, offers } from '@/db/schema';
import { eq, desc, sql } from 'drizzle-orm';
import { sendOrderConfirmationEmail, sendAdminOrderNotification } from '@/lib/email';
import { generateOrderId } from '@/lib/id-generators';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      userId, 
      items, 
      totalAmount, 
      deliveryAddress, 
      phone, 
      alternatePhone, 
      notes, 
      orderType, 
      paymentMethod,
      offerId,
      loyaltyPointsRedeemed 
    } = body;

    // Validate required fields
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required', code: 'MISSING_USER_ID' },
        { status: 400 }
      );
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Items array must contain at least one item', code: 'INVALID_ITEMS' },
        { status: 400 }
      );
    }

    if (!totalAmount || typeof totalAmount !== 'number') {
      return NextResponse.json(
        { error: 'Total amount is required and must be a number', code: 'INVALID_TOTAL_AMOUNT' },
        { status: 400 }
      );
    }

    if (!deliveryAddress || typeof deliveryAddress !== 'string' || deliveryAddress.trim() === '') {
      return NextResponse.json(
        { error: 'Delivery address is required', code: 'MISSING_DELIVERY_ADDRESS' },
        { status: 400 }
      );
    }

    if (!phone || typeof phone !== 'string' || phone.trim() === '') {
      return NextResponse.json(
        { error: 'Phone number is required', code: 'MISSING_PHONE' },
        { status: 400 }
      );
    }

    // Validate alternatePhone if provided
    if (alternatePhone !== undefined && alternatePhone !== null && alternatePhone !== '') {
      if (typeof alternatePhone !== 'string') {
        return NextResponse.json(
          { error: 'Alternate phone must be a string', code: 'INVALID_ALTERNATE_PHONE_TYPE' },
          { status: 400 }
        );
      }

      // 10-digit format validation
      const phoneRegex = /^\d{10}$/;
      if (!phoneRegex.test(alternatePhone.trim())) {
        return NextResponse.json(
          { 
            error: 'Alternate phone must be a valid 10-digit number', 
            code: 'INVALID_ALTERNATE_PHONE_FORMAT' 
          },
          { status: 400 }
        );
      }
    }

    // Validate orderType
    if (!orderType || !['delivery', 'dine-in'].includes(orderType)) {
      return NextResponse.json(
        { error: 'Order type is required and must be "delivery" or "dine-in"', code: 'INVALID_ORDER_TYPE' },
        { status: 400 }
      );
    }

    // Validate paymentMethod
    if (!paymentMethod || !['cash', 'esewa', 'khalti'].includes(paymentMethod)) {
      return NextResponse.json(
        { error: 'Payment method is required and must be "cash", "esewa", or "khalti"', code: 'INVALID_PAYMENT_METHOD' },
        { status: 400 }
      );
    }

    // Validate each item in the items array
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      
      if (!item.menuItemId || typeof item.menuItemId !== 'number') {
        return NextResponse.json(
          { error: `Item at index ${i}: Menu item ID is required and must be a number`, code: 'INVALID_MENU_ITEM_ID' },
          { status: 400 }
        );
      }

      if (!item.quantity || typeof item.quantity !== 'number' || item.quantity <= 0) {
        return NextResponse.json(
          { error: `Item at index ${i}: Quantity is required and must be a positive number`, code: 'INVALID_QUANTITY' },
          { status: 400 }
        );
      }

      if (!item.price || typeof item.price !== 'number' || item.price < 0) {
        return NextResponse.json(
          { error: `Item at index ${i}: Price is required and must be a non-negative number`, code: 'INVALID_PRICE' },
          { status: 400 }
        );
      }
    }

    const createdAt = new Date().toISOString();

    // Prepare alternatePhone value
    const sanitizedAlternatePhone = alternatePhone && typeof alternatePhone === 'string' && alternatePhone.trim() !== ''
      ? alternatePhone.trim()
      : null;

    // Determine payment status based on payment method
    const paymentStatus = (paymentMethod === 'esewa' || paymentMethod === 'khalti') ? 'success' : 'pending';

    // Handle promo code if provided
    let promoCode = null;
    let promoDiscount = null;
    if (offerId) {
      const offerResult = await db.select().from(offers).where(eq(offers.id, offerId)).limit(1);
      if (offerResult.length > 0) {
        const offer = offerResult[0];
        promoCode = offer.code;
        
        // Calculate discount
        const subtotal = totalAmount - (orderType === 'delivery' ? 50 : 0);
        if (offer.type === 'flat') {
          promoDiscount = offer.value;
        } else if (offer.type === 'percentage') {
          promoDiscount = (subtotal * offer.value) / 100;
        }
        promoDiscount = Math.min(promoDiscount || 0, subtotal);
      }
    }

    // Handle loyalty points redemption
    let loyaltyAmountRedeemed = 0;
    if (loyaltyPointsRedeemed && loyaltyPointsRedeemed > 0) {
      const userLoyalty = await db
        .select()
        .from(loyaltyPoints)
        .where(eq(loyaltyPoints.userId, userId))
        .limit(1);

      if (userLoyalty.length > 0) {
        const loyalty = userLoyalty[0];
        
        // Validate sufficient balance
        if (loyalty.currentBalance >= loyaltyPointsRedeemed) {
          loyaltyAmountRedeemed = loyaltyPointsRedeemed * (1 / loyalty.conversionRate);
          
          // Deduct points from user's balance
          await db
            .update(loyaltyPoints)
            .set({
              pointsRedeemed: loyalty.pointsRedeemed + loyaltyPointsRedeemed,
              currentBalance: loyalty.currentBalance - loyaltyPointsRedeemed,
              updatedAt: new Date().toISOString(),
            })
            .where(eq(loyaltyPoints.id, loyalty.id));
        }
      }
    }

    // Calculate items subtotal (sum of all item prices × quantities)
    const itemsSubtotal = items.reduce((sum: number, item: any) => {
      return sum + (item.price * item.quantity);
    }, 0);

    // Calculate delivery fee based on orderType and subtotal
    let deliveryFee = 0;
    if (orderType === 'delivery') {
      if (itemsSubtotal < 499) {
        deliveryFee = 50;
      } else {
        deliveryFee = 0;
      }
    } else {
      deliveryFee = 0;
    }

    // Generate custom order ID
    const orderId = await generateOrderId();

    // Create order with custom ID, promo, loyalty data, and deliveryFee
    const newOrder = await db.insert(orders).values({
      id: orderId,
      userId,
      totalAmount,
      status: 'confirming',
      deliveryAddress: deliveryAddress.trim(),
      phone: phone.trim(),
      alternatePhone: sanitizedAlternatePhone,
      notes: notes ? notes.trim() : null,
      orderType,
      paymentMethod,
      paymentStatus,
      promoCode,
      promoDiscount,
      loyaltyPointsUsed: loyaltyPointsRedeemed || 0,
      loyaltyAmountRedeemed,
      deliveryFee,
      createdAt,
    }).returning();

    if (!newOrder || newOrder.length === 0) {
      return NextResponse.json(
        { error: 'Failed to create order', code: 'ORDER_CREATION_FAILED' },
        { status: 500 }
      );
    }

    const order = newOrder[0];

    // Create order items
    const orderItemsData = items.map((item) => ({
      orderId: order.id,
      menuItemId: item.menuItemId,
      quantity: item.quantity,
      price: item.price,
      comment: item.comment || null,
      createdAt,
    }));

    const createdOrderItems = await db.insert(orderItems).values(orderItemsData).returning();

    // Record coupon usage if promo was applied
    if (offerId && promoCode) {
      await db.insert(couponsUsed).values({
        userId,
        couponId: offerId,
        orderId: order.id,
        discountAmount: promoDiscount || 0,
        createdAt,
      });

      // Increment offer usage count
      await db
        .update(offers)
        .set({
          usageCount: sql`usage_count + 1`,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(offers.id, offerId));
    }

    // Record loyalty transaction if points were used
    if (loyaltyPointsRedeemed && loyaltyPointsRedeemed > 0) {
      await db.insert(loyaltyTransactions).values({
        userId,
        orderId: order.id,
        type: 'redeemed',
        points: -loyaltyPointsRedeemed,
        description: `Used ${loyaltyPointsRedeemed} points on Order #${order.id}`,
        createdAt,
      });
    }

    // Fetch user details for email
    try {
      const userData = await db.select().from(user).where(eq(user.id, userId)).limit(1);
      
      if (userData.length > 0) {
        const customer = userData[0];
        
        // Fetch menu item details for email
        const menuItemIds = items.map((item: any) => item.menuItemId);
        
        // Build a map of menu items
        const menuItemMap = new Map();
        for (const itemId of menuItemIds) {
          const itemData = await db.select().from(menuItems).where(eq(menuItems.id, itemId)).limit(1);
          if (itemData.length > 0) {
            menuItemMap.set(itemId, itemData[0]);
          }
        }

        // Prepare order details for email
        const emailItems = items.map((item: any) => {
          const menuItem = menuItemMap.get(item.menuItemId);
          return {
            name: menuItem?.name || 'Unknown Item',
            quantity: item.quantity,
            price: item.price,
          };
        });

        // Calculate subtotal from items only (sum of all item prices)
        const subtotal = emailItems.reduce((sum: number, item: any) => {
          return sum + (item.price * item.quantity);
        }, 0);

        // Calculate delivery fee based on subtotal
        const deliveryFee = orderType === 'delivery' 
          ? (subtotal >= 500 ? 0 : 50) 
          : 0;

        // Send confirmation email to customer
        if (customer.email) {
          await sendOrderConfirmationEmail(customer.email, {
            orderId: order.id,
            customerName: customer.name || 'Customer',
            items: emailItems,
            subtotal,
            deliveryFee,
            total: totalAmount,
            deliveryAddress,
            phone,
            orderType,
            paymentMethod,
          });
        }

        // Send notification email to admin
        await sendAdminOrderNotification({
          orderId: order.id,
          customerName: customer.name || 'Customer',
          customerEmail: customer.email || undefined,
          items: emailItems,
          subtotal,
          deliveryFee,
          total: totalAmount,
          deliveryAddress,
          phone,
          alternatePhone: sanitizedAlternatePhone,
          orderType,
          paymentMethod,
          notes: notes ? notes.trim() : null,
        });
      }
    } catch (emailError) {
      // Log email error but don't fail the order
      console.error('Error sending order emails:', emailError);
    }

    return NextResponse.json(
      {
        order,
        orderItems: createdOrderItems,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error instanceof Error ? error.message : String(error)) },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required', code: 'MISSING_USER_ID' },
        { status: 400 }
      );
    }

    const userOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.createdAt));

    return NextResponse.json(userOrders, { status: 200 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error: ' + (error instanceof Error ? error.message : String(error)) },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { orders, orderItems, menuItems, user } from '@/db/schema';
import { eq, gte, and, sql, desc, lte, between } from 'drizzle-orm';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth';

export async function GET(request: NextRequest) {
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
    const userRecord = await db
      .select({ isAdmin: user.isAdmin })
      .from(user)
      .where(eq(user.id, session.user.id))
      .limit(1);

    if (!userRecord[0]?.isAdmin) {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const period = searchParams.get('period') || 'week';
    const paymentMethod = searchParams.get('paymentMethod');
    const paymentStatus = searchParams.get('paymentStatus');
    const startDateParam = searchParams.get('startDate');
    const endDateParam = searchParams.get('endDate');

    // Calculate date ranges based on period
    const now = new Date();
    let startDate: Date;
    let endDate: Date = now;
    let previousStartDate: Date;
    let previousEndDate: Date;

    if (period === 'custom' && startDateParam && endDateParam) {
      // Custom date range
      startDate = new Date(startDateParam);
      endDate = new Date(endDateParam);
      const rangeDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      previousEndDate = new Date(startDate.getTime() - 1);
      previousStartDate = new Date(previousEndDate.getTime() - rangeDays * 24 * 60 * 60 * 1000);
    } else {
      // Predefined periods
      switch (period) {
        case 'today':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          previousEndDate = new Date(startDate.getTime() - 1);
          previousStartDate = new Date(previousEndDate.getFullYear(), previousEndDate.getMonth(), previousEndDate.getDate());
          break;
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          previousEndDate = new Date(startDate.getTime() - 1);
          previousStartDate = new Date(previousEndDate.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          previousEndDate = new Date(startDate.getTime() - 1);
          previousStartDate = new Date(previousEndDate.getFullYear(), previousEndDate.getMonth(), 1);
          break;
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1);
          previousEndDate = new Date(startDate.getTime() - 1);
          previousStartDate = new Date(previousEndDate.getFullYear(), 0, 1);
          break;
        default:
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          previousEndDate = new Date(startDate.getTime() - 1);
          previousStartDate = new Date(previousEndDate.getTime() - 7 * 24 * 60 * 60 * 1000);
      }
    }

    const startDateStr = startDate.toISOString();
    const endDateStr = endDate.toISOString();
    const previousStartDateStr = previousStartDate.toISOString();
    const previousEndDateStr = previousEndDate.toISOString();

    // Build where conditions for current period
    const currentConditions = [
      gte(orders.createdAt, startDateStr),
      lte(orders.createdAt, endDateStr)
    ];
    if (paymentMethod && paymentMethod !== 'all') {
      currentConditions.push(eq(orders.paymentMethod, paymentMethod));
    }
    if (paymentStatus && paymentStatus !== 'all') {
      currentConditions.push(eq(orders.paymentStatus, paymentStatus));
    }

    // Build where conditions for previous period
    const previousConditions = [
      gte(orders.createdAt, previousStartDateStr),
      lte(orders.createdAt, previousEndDateStr)
    ];
    if (paymentMethod && paymentMethod !== 'all') {
      previousConditions.push(eq(orders.paymentMethod, paymentMethod));
    }
    if (paymentStatus && paymentStatus !== 'all') {
      previousConditions.push(eq(orders.paymentStatus, paymentStatus));
    }

    // Fetch current period orders
    const currentOrders = await db
      .select()
      .from(orders)
      .where(and(...currentConditions));

    // Fetch previous period orders
    const previousOrders = await db
      .select()
      .from(orders)
      .where(and(...previousConditions));

    // Calculate current period metrics
    const currentRevenue = currentOrders.reduce((sum, order) => sum + order.totalAmount, 0);
    const currentOrdersCount = currentOrders.length;
    const currentAvgOrderValue = currentOrdersCount > 0 ? currentRevenue / currentOrdersCount : 0;

    // Calculate previous period metrics
    const previousRevenue = previousOrders.reduce((sum, order) => sum + order.totalAmount, 0);
    const previousOrdersCount = previousOrders.length;
    const previousAvgOrderValue = previousOrdersCount > 0 ? previousRevenue / previousOrdersCount : 0;

    // Calculate growth percentages
    const revenueGrowth = previousRevenue > 0 
      ? ((currentRevenue - previousRevenue) / previousRevenue) * 100 
      : currentRevenue > 0 ? 100 : 0;
    const ordersGrowth = previousOrdersCount > 0 
      ? ((currentOrdersCount - previousOrdersCount) / previousOrdersCount) * 100 
      : currentOrdersCount > 0 ? 100 : 0;
    const avgOrderValueGrowth = previousAvgOrderValue > 0 
      ? ((currentAvgOrderValue - previousAvgOrderValue) / previousAvgOrderValue) * 100 
      : currentAvgOrderValue > 0 ? 100 : 0;

    // Get orders from last 6 months for monthly breakdown
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const sixMonthsAgoStr = sixMonthsAgo.toISOString();

    const last6MonthsOrders = await db
      .select()
      .from(orders)
      .where(gte(orders.createdAt, sixMonthsAgoStr));

    // Group by month
    const monthlyBreakdown: Record<string, { revenue: number; orders: number }> = {};
    last6MonthsOrders.forEach(order => {
      const date = new Date(order.createdAt);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (!monthlyBreakdown[monthKey]) {
        monthlyBreakdown[monthKey] = { revenue: 0, orders: 0 };
      }
      monthlyBreakdown[monthKey].revenue += order.totalAmount;
      monthlyBreakdown[monthKey].orders += 1;
    });

    const monthlyData = Object.entries(monthlyBreakdown)
      .map(([month, data]) => ({
        month,
        revenue: data.revenue,
        orders: data.orders,
        avgOrderValue: data.orders > 0 ? data.revenue / data.orders : 0
      }))
      .sort((a, b) => a.month.localeCompare(b.month));

    // Daily breakdown for selected period
    const dailyBreakdown: Record<string, { revenue: number; orders: number }> = {};
    currentOrders.forEach(order => {
      const date = new Date(order.createdAt);
      const dayKey = date.toISOString().split('T')[0];
      if (!dailyBreakdown[dayKey]) {
        dailyBreakdown[dayKey] = { revenue: 0, orders: 0 };
      }
      dailyBreakdown[dayKey].revenue += order.totalAmount;
      dailyBreakdown[dayKey].orders += 1;
    });

    const dailyData = Object.entries(dailyBreakdown)
      .map(([date, data]) => ({
        date,
        revenue: data.revenue,
        orders: data.orders,
        avgOrderValue: data.orders > 0 ? data.revenue / data.orders : 0
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Top selling days (highest revenue days)
    const topSellingDays = [...dailyData]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    // Revenue by order type
    const revenueByOrderType: Record<string, number> = {};
    currentOrders.forEach(order => {
      if (!revenueByOrderType[order.orderType]) {
        revenueByOrderType[order.orderType] = 0;
      }
      revenueByOrderType[order.orderType] += order.totalAmount;
    });

    const orderTypeBreakdown = Object.entries(revenueByOrderType)
      .map(([type, revenue]) => ({ type, revenue }));

    // Get order items with menu details (existing logic)
    const allOrderItems = await db
      .select({
        orderId: orderItems.orderId,
        itemName: menuItems.name,
        category: menuItems.category,
        quantity: orderItems.quantity,
        price: orderItems.price,
      })
      .from(orderItems)
      .innerJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
      .where(sql`${orderItems.orderId} IN (${sql.join(
        currentOrders.map(o => sql`${o.id}`),
        sql`, `
      )})`);

    // Top selling items
    const itemSales: Record<string, { totalQuantity: number; totalRevenue: number }> = {};
    allOrderItems.forEach(item => {
      if (!itemSales[item.itemName]) {
        itemSales[item.itemName] = { totalQuantity: 0, totalRevenue: 0 };
      }
      itemSales[item.itemName].totalQuantity += item.quantity;
      itemSales[item.itemName].totalRevenue += item.price * item.quantity;
    });

    const topSellingItems = Object.entries(itemSales)
      .map(([itemName, data]) => ({ itemName, ...data }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, 5);

    // Revenue by category
    const categorySales: Record<string, number> = {};
    allOrderItems.forEach(item => {
      if (!categorySales[item.category]) {
        categorySales[item.category] = 0;
      }
      categorySales[item.category] += item.price * item.quantity;
    });

    const revenueByCategory = Object.entries(categorySales)
      .map(([category, revenue]) => ({ category, revenue }))
      .sort((a, b) => b.revenue - a.revenue);

    // Orders by status
    const statusCounts: Record<string, number> = {};
    currentOrders.forEach(order => {
      statusCounts[order.status] = (statusCounts[order.status] || 0) + 1;
    });

    const ordersByStatus = Object.entries(statusCounts)
      .map(([status, count]) => ({ status, count }));

    // Payment method breakdown
    const paymentMethodCounts: Record<string, { count: number; revenue: number }> = {};
    currentOrders.forEach(order => {
      if (!paymentMethodCounts[order.paymentMethod]) {
        paymentMethodCounts[order.paymentMethod] = { count: 0, revenue: 0 };
      }
      paymentMethodCounts[order.paymentMethod].count += 1;
      paymentMethodCounts[order.paymentMethod].revenue += order.totalAmount;
    });

    const paymentsByMethod = Object.entries(paymentMethodCounts)
      .map(([method, data]) => ({ method, ...data }))
      .sort((a, b) => b.revenue - a.revenue);

    // Payment status breakdown
    const paymentStatusCounts: Record<string, { count: number; revenue: number }> = {};
    currentOrders.forEach(order => {
      if (!paymentStatusCounts[order.paymentStatus]) {
        paymentStatusCounts[order.paymentStatus] = { count: 0, revenue: 0 };
      }
      paymentStatusCounts[order.paymentStatus].count += 1;
      paymentStatusCounts[order.paymentStatus].revenue += order.totalAmount;
    });

    const paymentsByStatus = Object.entries(paymentStatusCounts)
      .map(([status, data]) => ({ status, ...data }))
      .sort((a, b) => b.revenue - a.revenue);

    return NextResponse.json(
      {
        // Current period totals
        currentPeriod: {
          revenue: currentRevenue,
          orders: currentOrdersCount,
          avgOrderValue: currentAvgOrderValue,
          startDate: startDateStr,
          endDate: endDateStr
        },
        // Previous period totals
        previousPeriod: {
          revenue: previousRevenue,
          orders: previousOrdersCount,
          avgOrderValue: previousAvgOrderValue,
          startDate: previousStartDateStr,
          endDate: previousEndDateStr
        },
        // Growth metrics
        growth: {
          revenueGrowth: Math.round(revenueGrowth * 100) / 100,
          ordersGrowth: Math.round(ordersGrowth * 100) / 100,
          avgOrderValueGrowth: Math.round(avgOrderValueGrowth * 100) / 100
        },
        // Time-based breakdowns
        monthlyBreakdown: monthlyData,
        dailyBreakdown: dailyData,
        topSellingDays,
        // Revenue breakdowns
        revenueByOrderType: orderTypeBreakdown,
        // Existing data
        topSellingItems,
        revenueByCategory,
        ordersByStatus,
        paymentsByMethod,
        paymentsByStatus,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('GET sales report error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        code: 'INTERNAL_SERVER_ERROR'
      },
      { status: 500 }
    );
  }
}
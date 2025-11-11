"use client";

import { useState, useEffect } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingBag,
  Calendar,
  ArrowUp,
  ArrowDown,
  Minus,
  Download,
  RefreshCw,
} from "lucide-react";
import { Cloud9LoaderInline } from "@/components/ui/Cloud9Loader";

interface SalesData {
  currentPeriod: {
    revenue: number;
    orders: number;
    avgOrderValue: number;
    startDate: string;
    endDate: string;
  };
  previousPeriod: {
    revenue: number;
    orders: number;
    avgOrderValue: number;
    startDate: string;
    endDate: string;
  };
  growth: {
    revenueGrowth: number;
    ordersGrowth: number;
    avgOrderValueGrowth: number;
  };
  monthlyBreakdown: Array<{
    month: string;
    revenue: number;
    orders: number;
    avgOrderValue: number;
  }>;
  dailyBreakdown: Array<{
    date: string;
    revenue: number;
    orders: number;
    avgOrderValue: number;
  }>;
  topSellingDays: Array<{
    date: string;
    revenue: number;
    orders: number;
  }>;
  revenueByOrderType: Array<{
    type: string;
    revenue: number;
  }>;
  topSellingItems: Array<{
    itemName: string;
    totalQuantity: number;
    totalRevenue: number;
  }>;
  revenueByCategory: Array<{
    category: string;
    revenue: number;
  }>;
  ordersByStatus: Array<{
    status: string;
    count: number;
  }>;
  paymentsByMethod: Array<{
    method: string;
    count: number;
    revenue: number;
  }>;
}

type Period = "today" | "week" | "month" | "year";

export default function AdminReportsPage() {
  const [salesData, setSalesData] = useState<SalesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>("week");

  useEffect(() => {
    fetchSalesData();
  }, [period]);

  const fetchSalesData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/admin/reports/sales?period=${period}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setSalesData(data);
      } else {
        toast.error("Failed to fetch sales data");
      }
    } catch (error) {
      console.error("Error fetching sales data:", error);
      toast.error("Error loading sales data");
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return `NPR ${amount.toFixed(2)}`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatMonth = (monthStr: string) => {
    const [year, month] = monthStr.split("-");
    return new Date(parseInt(year), parseInt(month) - 1).toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    });
  };

  const getGrowthIcon = (growth: number) => {
    if (growth > 0) return <ArrowUp className="h-4 w-4 text-green-600" />;
    if (growth < 0) return <ArrowDown className="h-4 w-4 text-red-600" />;
    return <Minus className="h-4 w-4 text-gray-600" />;
  };

  const getGrowthColor = (growth: number) => {
    if (growth > 0) return "text-green-600";
    if (growth < 0) return "text-red-600";
    return "text-gray-600";
  };

  const getPeriodLabel = (period: Period) => {
    const labels: Record<Period, string> = {
      today: "Today",
      week: "This Week",
      month: "This Month",
      year: "This Year",
    };
    return labels[period];
  };

  const downloadReport = () => {
    if (!salesData) return;

    const csvContent = `Cloud 9 Cafe - Sales Report\nPeriod: ${getPeriodLabel(period)}\nGenerated: ${new Date().toLocaleString()}\n\n` +
      `SUMMARY METRICS\n` +
      `Metric,Current Period,Previous Period,Growth %\n` +
      `Total Revenue,${formatCurrency(salesData.currentPeriod.revenue)},${formatCurrency(salesData.previousPeriod.revenue)},${salesData.growth.revenueGrowth.toFixed(1)}%\n` +
      `Total Orders,${salesData.currentPeriod.orders},${salesData.previousPeriod.orders},${salesData.growth.ordersGrowth.toFixed(1)}%\n` +
      `Average Order Value,${formatCurrency(salesData.currentPeriod.avgOrderValue)},${formatCurrency(salesData.previousPeriod.avgOrderValue)},${salesData.growth.avgOrderValueGrowth.toFixed(1)}%\n\n` +
      `TOP SELLING ITEMS\n` +
      `Item,Quantity,Revenue\n` +
      salesData.topSellingItems.map(item =>
        `${item.itemName},${item.totalQuantity},${formatCurrency(item.totalRevenue)}`
      ).join('\n') + '\n\n' +
      `REVENUE BY CATEGORY\n` +
      `Category,Revenue\n` +
      salesData.revenueByCategory.map(cat =>
        `${cat.category},${formatCurrency(cat.revenue)}`
      ).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report-${period}-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    toast.success("Report downloaded successfully");
  };

  if (loading) {
    return (
      <AdminLayout>
        <Cloud9LoaderInline message="Loading sales reports..." />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-primary">Sales Report</h1>
            <p className="text-muted-foreground mt-1">
              Track your sales performance, growth metrics, and revenue insights
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Select value={period} onValueChange={(value) => setPeriod(value as Period)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
                <SelectItem value="year">This Year</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="icon"
              onClick={fetchSalesData}
              className="cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              onClick={downloadReport}
              disabled={!salesData}
              className="cursor-pointer"
            >
              <Download className="h-4 w-4 mr-2" />
              Download CSV
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="grid md:grid-cols-3 gap-6">
                {[...Array(3)].map((_, j) => (
                  <Card key={j}>
                    <CardHeader>
                      <Skeleton className="h-4 w-32" />
                    </CardHeader>
                    <CardContent>
                      <Skeleton className="h-8 w-24 mb-2" />
                      <Skeleton className="h-3 w-40" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ))}
          </div>
        ) : salesData ? (
          <>
            {/* Current Period Stats with Growth */}
            <div className="grid md:grid-cols-3 gap-6">
              {/* Total Revenue */}
              <Card className="border-l-4 border-l-green-500 hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Revenue
                  </CardTitle>
                  <DollarSign className="h-5 w-5 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary">
                    {formatCurrency(salesData.currentPeriod.revenue)}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    {getGrowthIcon(salesData.growth.revenueGrowth)}
                    <span className={`text-sm font-medium ${getGrowthColor(salesData.growth.revenueGrowth)}`}>
                      {salesData.growth.revenueGrowth > 0 ? "+" : ""}
                      {salesData.growth.revenueGrowth.toFixed(1)}%
                    </span>
                    <span className="text-xs text-muted-foreground">vs previous period</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Previous: {formatCurrency(salesData.previousPeriod.revenue)}
                  </p>
                </CardContent>
              </Card>

              {/* Total Orders */}
              <Card className="border-l-4 border-l-blue-500 hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Orders
                  </CardTitle>
                  <ShoppingBag className="h-5 w-5 text-blue-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary">
                    {salesData.currentPeriod.orders}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    {getGrowthIcon(salesData.growth.ordersGrowth)}
                    <span className={`text-sm font-medium ${getGrowthColor(salesData.growth.ordersGrowth)}`}>
                      {salesData.growth.ordersGrowth > 0 ? "+" : ""}
                      {salesData.growth.ordersGrowth.toFixed(1)}%
                    </span>
                    <span className="text-xs text-muted-foreground">vs previous period</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Previous: {salesData.previousPeriod.orders} orders
                  </p>
                </CardContent>
              </Card>

              {/* Average Order Value */}
              <Card className="border-l-4 border-l-purple-500 hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Avg Order Value
                  </CardTitle>
                  <TrendingUp className="h-5 w-5 text-purple-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary">
                    {formatCurrency(salesData.currentPeriod.avgOrderValue)}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    {getGrowthIcon(salesData.growth.avgOrderValueGrowth)}
                    <span className={`text-sm font-medium ${getGrowthColor(salesData.growth.avgOrderValueGrowth)}`}>
                      {salesData.growth.avgOrderValueGrowth > 0 ? "+" : ""}
                      {salesData.growth.avgOrderValueGrowth.toFixed(1)}%
                    </span>
                    <span className="text-xs text-muted-foreground">vs previous period</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Previous: {formatCurrency(salesData.previousPeriod.avgOrderValue)}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Period Comparison */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-orange-500" />
                  Period Comparison
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <h3 className="font-semibold text-sm text-muted-foreground">Current Period</h3>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(salesData.currentPeriod.startDate)} - {formatDate(salesData.currentPeriod.endDate)}
                    </p>
                    <div className="space-y-1">
                      <p className="text-sm">
                        <span className="font-medium">Revenue:</span> {formatCurrency(salesData.currentPeriod.revenue)}
                      </p>
                      <p className="text-sm">
                        <span className="font-medium">Orders:</span> {salesData.currentPeriod.orders}
                      </p>
                      <p className="text-sm">
                        <span className="font-medium">Avg Order:</span> {formatCurrency(salesData.currentPeriod.avgOrderValue)}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-semibold text-sm text-muted-foreground">Previous Period</h3>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(salesData.previousPeriod.startDate)} - {formatDate(salesData.previousPeriod.endDate)}
                    </p>
                    <div className="space-y-1">
                      <p className="text-sm">
                        <span className="font-medium">Revenue:</span> {formatCurrency(salesData.previousPeriod.revenue)}
                      </p>
                      <p className="text-sm">
                        <span className="font-medium">Orders:</span> {salesData.previousPeriod.orders}
                      </p>
                      <p className="text-sm">
                        <span className="font-medium">Avg Order:</span> {formatCurrency(salesData.previousPeriod.avgOrderValue)}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Monthly Breakdown */}
            {salesData.monthlyBreakdown.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Monthly Breakdown (Last 6 Months)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {salesData.monthlyBreakdown.map((month) => (
                      <div
                        key={month.month}
                        className="flex items-center justify-between p-4 bg-gradient-to-r from-orange-50 to-transparent rounded-lg hover:shadow-md transition-shadow"
                      >
                        <div>
                          <p className="font-semibold">{formatMonth(month.month)}</p>
                          <p className="text-sm text-muted-foreground">
                            {month.orders} orders • Avg: {formatCurrency(month.avgOrderValue)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-green-600">
                            {formatCurrency(month.revenue)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Daily Breakdown */}
            {salesData.dailyBreakdown.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Daily Breakdown - {getPeriodLabel(period)}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {salesData.dailyBreakdown.map((day) => (
                      <div
                        key={day.date}
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <div>
                          <p className="font-medium">{formatDate(day.date)}</p>
                          <p className="text-sm text-muted-foreground">
                            {day.orders} orders • Avg: {formatCurrency(day.avgOrderValue)}
                          </p>
                        </div>
                        <p className="font-bold text-orange-600">
                          {formatCurrency(day.revenue)}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Revenue Analysis */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Revenue by Order Type */}
              {salesData.revenueByOrderType.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Revenue by Order Type</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {salesData.revenueByOrderType.map((item) => (
                        <div key={item.type} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                          <span className="text-sm font-medium capitalize">{item.type}</span>
                          <span className="font-bold text-blue-600">
                            {formatCurrency(item.revenue)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Top Selling Items */}
              {salesData.topSellingItems.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Top Selling Items</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {salesData.topSellingItems.map((item, index) => (
                        <div key={item.itemName} className="flex items-center gap-3">
                          <div className="flex-shrink-0 w-6 h-6 rounded-full bg-orange-500 text-white flex items-center justify-center text-xs font-bold">
                            {index + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{item.itemName}</p>
                            <p className="text-xs text-muted-foreground">
                              Qty: {item.totalQuantity}
                            </p>
                          </div>
                          <span className="text-sm font-bold text-green-600">
                            {formatCurrency(item.totalRevenue)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Revenue by Category */}
              {salesData.revenueByCategory.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Revenue by Category</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {salesData.revenueByCategory.map((item) => (
                        <div key={item.category} className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                          <span className="text-sm font-medium capitalize">
                            {item.category.replace("-", " ")}
                          </span>
                          <span className="font-bold text-purple-600">
                            {formatCurrency(item.revenue)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Payment Methods */}
              {salesData.paymentsByMethod.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Payment Methods</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {salesData.paymentsByMethod.map((item) => (
                        <div key={item.method} className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                          <div>
                            <p className="text-sm font-medium capitalize">{item.method}</p>
                            <p className="text-xs text-muted-foreground">{item.count} orders</p>
                          </div>
                          <span className="font-bold text-green-600">
                            {formatCurrency(item.revenue)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Top Selling Days */}
            {salesData.topSellingDays.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Top Selling Days - Highest Revenue</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {salesData.topSellingDays.map((day, index) => (
                      <div
                        key={day.date}
                        className="flex items-center gap-3 p-4 bg-gradient-to-r from-orange-100 to-transparent rounded-lg hover:shadow-md transition-shadow"
                      >
                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-orange-500 text-white flex items-center justify-center font-bold">
                          {index + 1}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold">{formatDate(day.date)}</p>
                          <p className="text-sm text-muted-foreground">{day.orders} orders</p>
                        </div>
                        <p className="text-lg font-bold text-orange-600">
                          {formatCurrency(day.revenue)}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        ) : (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              No sales data available
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
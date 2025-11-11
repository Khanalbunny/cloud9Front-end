"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, ShoppingBag, DollarSign, TrendingUp, Clock, AlertCircle, Bell, CheckCircle, XCircle, UtensilsCrossed, CalendarDays } from "lucide-react";
import { Cloud9LoaderInline } from "@/components/ui/Cloud9Loader";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

interface DashboardStats {
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  totalUsers: number;
  totalMenuItems: number;
  totalRevenue: number;
  todayOrders: number;
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
}

interface RecentOrder {
  id: number;
  userId: string;
  userName: string;
  totalAmount: number;
  status: string;
  orderType: string;
  createdAt: string;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
    
    // Poll for new orders every 5 seconds
    const interval = setInterval(() => {
      fetchDashboardStats();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const token = localStorage.getItem("bearer_token");
      
      // Fetch all required data in parallel
      const [ordersRes, usersRes, menuRes, bookingsRes] = await Promise.all([
        fetch("/api/admin/orders", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("/api/admin/users", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("/api/menu"),
        fetch("/api/admin/bookings", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (ordersRes.ok && usersRes.ok && menuRes.ok && bookingsRes.ok) {
        const ordersData = await ordersRes.json();
        const usersData = await usersRes.json();
        const menuData = await menuRes.json();
        const bookingsData = await bookingsRes.json();

        const orders = ordersData.orders || [];
        const bookings = bookingsData || [];
        const today = new Date().toISOString().split("T")[0];

        const statsData: DashboardStats = {
          totalOrders: orders.length,
          pendingOrders: orders.filter((o: any) => o.status === "pending" || o.status === "confirming").length,
          completedOrders: orders.filter((o: any) => o.status === "delivered").length,
          cancelledOrders: orders.filter((o: any) => o.status === "cancelled").length,
          totalUsers: usersData.total || 0,
          totalMenuItems: menuData.length || 0,
          totalRevenue: orders
            .filter((o: any) => o.status === "delivered")
            .reduce((sum: number, o: any) => sum + (o.totalAmount || 0), 0),
          todayOrders: orders.filter((o: any) => 
            o.createdAt.startsWith(today)
          ).length,
          totalBookings: bookings.length,
          pendingBookings: bookings.filter((b: any) => b.status === "pending").length,
          confirmedBookings: bookings.filter((b: any) => b.status === "confirmed").length,
          cancelledBookings: bookings.filter((b: any) => b.status === "cancelled").length,
        };

        setStats(statsData);

        // Get last 5 orders
        const last5Orders = orders.slice(0, 5).map((order: any) => ({
          id: order.id,
          userId: order.userId,
          userName: order.userId || "Guest",
          totalAmount: order.totalAmount,
          status: order.status,
          orderType: order.orderType,
          createdAt: order.createdAt,
        }));
        
        setRecentOrders(last5Orders);
      }
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; className: string }> = {
      pending: { label: "Pending", className: "bg-yellow-100 text-yellow-800 border-yellow-300" },
      confirming: { label: "Confirming", className: "bg-blue-100 text-blue-800 border-blue-300" },
      preparing: { label: "Preparing", className: "bg-purple-100 text-purple-800 border-purple-300" },
      ready: { label: "Ready", className: "bg-indigo-100 text-indigo-800 border-indigo-300" },
      out_for_delivery: { label: "Out for Delivery", className: "bg-orange-100 text-orange-800 border-orange-300" },
      delivered: { label: "Delivered", className: "bg-green-100 text-green-800 border-green-300" },
      cancelled: { label: "Cancelled", className: "bg-red-100 text-red-800 border-red-300" },
    };

    const config = statusConfig[status] || statusConfig.pending;

    return (
      <Badge variant="outline" className={`${config.className} border`}>
        {config.label}
      </Badge>
    );
  };

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (seconds < 60) return "Just now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
  };

  const handleViewOrder = (orderId: number) => {
    router.push("/admin/orders");
  };

  if (loading) {
    return (
      <AdminLayout>
        <Cloud9LoaderInline message="Loading dashboard..." />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-primary">Dashboard Overview</h1>
            <p className="text-muted-foreground mt-1">
              Monitor your restaurant's performance and key metrics
            </p>
          </div>
          <div className="flex gap-3">
            {stats && stats.pendingOrders > 0 && (
              <Badge className="bg-red-500 text-white flex items-center gap-2 px-4 py-2 text-lg animate-pulse">
                <Bell className="h-5 w-5" />
                {stats.pendingOrders} New Order{stats.pendingOrders > 1 ? 's' : ''}
              </Badge>
            )}
            {stats && stats.pendingBookings > 0 && (
              <Badge className="bg-orange-500 text-white flex items-center gap-2 px-4 py-2 text-lg animate-pulse">
                <CalendarDays className="h-5 w-5" />
                {stats.pendingBookings} Pending Booking{stats.pendingBookings > 1 ? 's' : ''}
              </Badge>
            )}
          </div>
        </div>

        {/* Stats Grid */}
        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <Card key={i}>
                <CardHeader className="pb-2">
                  <Skeleton className="h-4 w-24" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-16 mb-2" />
                  <Skeleton className="h-3 w-32" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : stats ? (
          <>
            {/* Primary Stats Row */}
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="hover:shadow-lg transition-shadow border-l-4 border-l-orange-500">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Orders
                  </CardTitle>
                  <ShoppingBag className="h-5 w-5 text-orange-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary">{stats.totalOrders}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stats.todayOrders} orders today
                  </p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow border-l-4 border-l-blue-500">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Users
                  </CardTitle>
                  <Users className="h-5 w-5 text-blue-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary">{stats.totalUsers}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Registered customers
                  </p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow border-l-4 border-l-green-500">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Revenue
                  </CardTitle>
                  <DollarSign className="h-5 w-5 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary">
                    NPR {stats.totalRevenue.toFixed(2)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    From completed orders
                  </p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow border-l-4 border-l-purple-500">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Menu Items
                  </CardTitle>
                  <UtensilsCrossed className="h-5 w-5 text-purple-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary">{stats.totalMenuItems}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Available dishes
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Order Status Row */}
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Pending Orders
                  </CardTitle>
                  <Clock className="h-5 w-5 text-yellow-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-yellow-600">{stats.pendingOrders}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Awaiting confirmation
                  </p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Completed Orders
                  </CardTitle>
                  <CheckCircle className="h-5 w-5 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-600">{stats.completedOrders}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Successfully delivered
                  </p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Cancelled Orders
                  </CardTitle>
                  <XCircle className="h-5 w-5 text-red-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-red-600">{stats.cancelledOrders}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Order cancellations
                  </p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Success Rate
                  </CardTitle>
                  <TrendingUp className="h-5 w-5 text-blue-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-blue-600">
                    {stats.totalOrders > 0 
                      ? ((stats.completedOrders / stats.totalOrders) * 100).toFixed(1)
                      : 0}%
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Order completion rate
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Booking Stats Row */}
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="hover:shadow-lg transition-shadow border-l-4 border-l-indigo-500">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Bookings
                  </CardTitle>
                  <CalendarDays className="h-5 w-5 text-indigo-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary">{stats.totalBookings}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    All table reservations
                  </p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Pending Bookings
                  </CardTitle>
                  <Clock className="h-5 w-5 text-yellow-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-yellow-600">{stats.pendingBookings}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Awaiting confirmation
                  </p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Confirmed Bookings
                  </CardTitle>
                  <CheckCircle className="h-5 w-5 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-600">{stats.confirmedBookings}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Ready for service
                  </p>
                </CardContent>
              </Card>

              <Card className="hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Cancelled Bookings
                  </CardTitle>
                  <XCircle className="h-5 w-5 text-red-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-red-600">{stats.cancelledBookings}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Booking cancellations
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Recent Orders Section */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <AlertCircle className="h-5 w-5 text-orange-500" />
                    Recent Orders (Live)
                  </CardTitle>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => router.push("/admin/orders")}
                    className="cursor-pointer"
                  >
                    View All Orders
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {recentOrders.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <ShoppingBag className="h-12 w-12 mx-auto mb-3 opacity-30" />
                    <p>No orders yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentOrders.map((order) => (
                      <div
                        key={order.id}
                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                        onClick={() => handleViewOrder(order.id)}
                      >
                        <div className="flex items-center gap-4 flex-1">
                          <div className="p-2 bg-orange-100 rounded-full">
                            <ShoppingBag className="h-5 w-5 text-orange-500" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold">Order #{order.id}</p>
                              {getStatusBadge(order.status)}
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">
                              NPR {order.totalAmount.toFixed(2)} • {order.orderType} • {getTimeAgo(order.createdAt)}
                            </p>
                          </div>
                        </div>
                        <Button variant="outline" size="sm" className="cursor-pointer">
                          View Details
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>
    </AdminLayout>
  );
}
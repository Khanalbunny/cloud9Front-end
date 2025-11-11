"use client";

import { useState, useEffect } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Clock,
  CheckCircle,
  XCircle,
  Package,
  Truck,
  Eye,
  RefreshCw,
  AlertCircle,
  Bell,
  User,
  MapPin,
  Phone,
  CreditCard,
  Tag,
  Gift,
  Calendar,
  Check,
  FileText,
} from "lucide-react";
import { Cloud9LoaderInline } from "@/components/ui/Cloud9Loader";
import Image from "next/image";
import { OrderInvoice } from "@/components/OrderInvoice";

interface OrderItem {
  id: number;
  menuItemName: string | null;
  menuItemDescription: string | null;
  menuItemImageUrl: string | null;
  quantity: number;
  price: number;
  comment: string | null;
}

interface UserData {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  gender: string | null;
  location: string | null;
  dateOfBirth: string | null;
  isAdmin: boolean;
  createdAt: number;
}

interface Order {
  id: string;
  userId: string;
  totalAmount: number;
  status: string;
  deliveryAddress: string;
  phone: string;
  notes: string | null;
  orderType: string;
  paymentMethod: string;
  paymentStatus: string;
  cancellationReason: string | null;
  promoCode: string | null;
  promoDiscount: number | null;
  loyaltyPointsUsed: number | null;
  loyaltyAmountRedeemed: number | null;
  deliveryFee: number | null;
  createdAt: string;
}

interface OrderDetails {
  order: Order;
  items: OrderItem[];
  user: UserData | null;
}

type DateFilter = "today" | "yesterday" | "3days" | "5days" | "7days" | "15days" | "1month" | "all";
type StatusFilter = "all" | "pending" | "confirmed" | "preparing" | "out_for_delivery" | "delivered" | "cancelled";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<OrderDetails | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [orders, dateFilter, statusFilter]);

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch("/api/admin/orders", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setOrders(data.orders || []);
      } else {
        toast.error("Failed to fetch orders");
      }
    } catch (error) {
      console.error("Error fetching orders:", error);
      toast.error("Error loading orders");
    } finally {
      setLoading(false);
    }
  };

  const fetchOrderDetails = async (orderId: string) => {
    setDetailsLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setSelectedOrderDetails(data);
      } else {
        toast.error("Failed to fetch order details");
      }
    } catch (error) {
      console.error("Error fetching order details:", error);
      toast.error("Error loading order details");
    } finally {
      setDetailsLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...orders];

    // Apply date filter
    if (dateFilter !== "all") {
      const now = new Date();
      const filterDate = new Date();

      switch (dateFilter) {
        case "today":
          filterDate.setHours(0, 0, 0, 0);
          break;
        case "yesterday":
          filterDate.setDate(filterDate.getDate() - 1);
          filterDate.setHours(0, 0, 0, 0);
          break;
        case "3days":
          filterDate.setDate(filterDate.getDate() - 3);
          break;
        case "5days":
          filterDate.setDate(filterDate.getDate() - 5);
          break;
        case "7days":
          filterDate.setDate(filterDate.getDate() - 7);
          break;
        case "15days":
          filterDate.setDate(filterDate.getDate() - 15);
          break;
        case "1month":
          filterDate.setMonth(filterDate.getMonth() - 1);
          break;
      }

      filtered = filtered.filter((order) => {
        const orderDate = new Date(order.createdAt);
        if (dateFilter === "yesterday") {
          const startOfYesterday = new Date(filterDate);
          const endOfYesterday = new Date(filterDate);
          endOfYesterday.setHours(23, 59, 59, 999);
          return orderDate >= startOfYesterday && orderDate <= endOfYesterday;
        }
        return orderDate >= filterDate;
      });
    }

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((order) => order.status === statusFilter);
    }

    setFilteredOrders(filtered);
  };

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    setUpdating(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        toast.success("Order status updated successfully!", {
          description: "Customer has been notified via notification and email."
        });
        await fetchOrders();
        if (selectedOrderDetails?.order.id === orderId) {
          await fetchOrderDetails(orderId);
        }
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to update order status");
      }
    } catch (error) {
      console.error("Error updating order:", error);
      toast.error("Error updating order status");
    } finally {
      setUpdating(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; variant: any; icon: any }> = {
      pending: { label: "Pending", variant: "secondary", icon: Clock },
      confirmed: { label: "Confirmed", variant: "default", icon: CheckCircle },
      preparing: { label: "Preparing", variant: "default", icon: Package },
      out_for_delivery: { label: "Out for Delivery", variant: "default", icon: Truck },
      delivered: { label: "Delivered", variant: "default", icon: CheckCircle },
      cancelled: { label: "Cancelled", variant: "destructive", icon: XCircle },
    };

    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1 w-fit">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const getPaymentStatusBadge = (paymentStatus: string) => {
    if (paymentStatus === 'paid') {
      return (
        <Badge className="bg-green-600 text-white flex items-center gap-1 w-fit">
          <Check className="h-3 w-3" />
          Paid
        </Badge>
      );
    } else if (paymentStatus === 'failed') {
      return (
        <Badge variant="destructive" className="flex items-center gap-1 w-fit">
          <XCircle className="h-3 w-3" />
          Failed
        </Badge>
      );
    } else if (paymentStatus === 'refunded') {
      return (
        <Badge variant="outline" className="flex items-center gap-1 w-fit">
          <AlertCircle className="h-3 w-3" />
          Refunded
        </Badge>
      );
    } else {
      return (
        <Badge variant="secondary" className="flex items-center gap-1 w-fit">
          <Clock className="h-3 w-3" />
          Pending
        </Badge>
      );
    }
  };

  const updatePaymentStatus = async (orderId: string, newPaymentStatus: string) => {
    setUpdating(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ paymentStatus: newPaymentStatus }),
      });

      if (response.ok) {
        toast.success("Payment status updated successfully!", {
          description: newPaymentStatus === 'paid' 
            ? "Loyalty points awarded to customer automatically." 
            : "Customer has been notified."
        });
        await fetchOrders();
        if (selectedOrderDetails?.order.id === orderId) {
          await fetchOrderDetails(orderId);
        }
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to update payment status");
      }
    } catch (error) {
      console.error("Error updating payment status:", error);
      toast.error("Error updating payment status");
    } finally {
      setUpdating(false);
    }
  };

  const getOrderStats = () => {
    return {
      total: orders.length,
      pending: orders.filter((o) => o.status === "pending").length,
      confirmed: orders.filter((o) => o.status === "confirmed").length,
      outForDelivery: orders.filter((o) => o.status === "out_for_delivery").length,
      delivered: orders.filter((o) => o.status === "delivered").length,
      cancelled: orders.filter((o) => o.status === "cancelled").length,
    };
  };

  const handleViewDetails = async (order: Order) => {
    setDetailsOpen(true);
    await fetchOrderDetails(order.id);
  };

  const stats = getOrderStats();

  if (loading) {
    return (
      <AdminLayout>
        <Cloud9LoaderInline message="Loading orders..." />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-primary">Order Management</h1>
          <p className="text-muted-foreground mt-1">
            View and manage all customer orders. Status changes notify customers automatically via notification and email.
          </p>
        </div>

        {/* Order Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setStatusFilter("all")}>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-primary">{stats.total}</div>
              <p className="text-xs text-muted-foreground mt-1">Total Orders</p>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setStatusFilter("pending")}>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
              <p className="text-xs text-muted-foreground mt-1">Pending</p>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setStatusFilter("confirmed")}>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-blue-600">{stats.confirmed}</div>
              <p className="text-xs text-muted-foreground mt-1">Confirmed</p>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setStatusFilter("out_for_delivery")}>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-purple-600">{stats.outForDelivery}</div>
              <p className="text-xs text-muted-foreground mt-1">Out for Delivery</p>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setStatusFilter("delivered")}>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-green-600">{stats.delivered}</div>
              <p className="text-xs text-muted-foreground mt-1">Delivered</p>
            </CardContent>
          </Card>

          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setStatusFilter("cancelled")}>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-red-600">{stats.cancelled}</div>
              <p className="text-xs text-muted-foreground mt-1">Cancelled</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <label className="text-sm font-medium mb-2 block">Date Range</label>
              <Select value={dateFilter} onValueChange={(value) => setDateFilter(value as DateFilter)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="yesterday">Yesterday</SelectItem>
                  <SelectItem value="3days">Last 3 Days</SelectItem>
                  <SelectItem value="5days">Last 5 Days</SelectItem>
                  <SelectItem value="7days">Last 7 Days</SelectItem>
                  <SelectItem value="15days">Last 15 Days</SelectItem>
                  <SelectItem value="1month">Last Month</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex-1 min-w-[200px]">
              <label className="text-sm font-medium mb-2 block">Status</label>
              <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as StatusFilter)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Orders</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="preparing">Preparing</SelectItem>
                  <SelectItem value="out_for_delivery">Out for Delivery</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Orders Table */}
        <Card>
          <CardHeader>
            <CardTitle>
              New Order Requests ({filteredOrders.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No orders found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="min-w-[80px]">Order ID</TableHead>
                      <TableHead className="min-w-[120px]">User ID</TableHead>
                      <TableHead className="min-w-[140px]">Date & Time</TableHead>
                      <TableHead className="min-w-[120px]">Customer Phone</TableHead>
                      <TableHead className="min-w-[100px]">Amount</TableHead>
                      <TableHead className="min-w-[100px]">Delivery Fee</TableHead>
                      <TableHead className="min-w-[100px]">Status</TableHead>
                      <TableHead className="min-w-[100px]">Payment</TableHead>
                      <TableHead className="min-w-[120px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredOrders.map((order) => {
                      const deliveryFee = order.deliveryFee || 0;
                      const itemsAmount = order.totalAmount - deliveryFee;
                      
                      return (
                        <TableRow key={order.id}>
                          <TableCell className="font-medium whitespace-nowrap">#{order.id}</TableCell>
                          <TableCell className="min-w-[120px]">
                            <span className="font-mono text-xs block truncate" title={order.userId || 'N/A'}>
                              {order.userId || 'N/A'}
                            </span>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <div className="flex flex-col">
                              <span className="text-sm">
                                {new Date(order.createdAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric'
                                })}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {new Date(order.createdAt).toLocaleTimeString('en-US', {
                                  hour: 'numeric',
                                  minute: '2-digit',
                                  hour12: true
                                })}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">{order.phone}</TableCell>
                          <TableCell className="whitespace-nowrap font-medium">NPR {itemsAmount.toFixed(2)}</TableCell>
                          <TableCell className="whitespace-nowrap">
                            {order.orderType === 'delivery' ? (
                              itemsAmount >= 499 ? (
                                <span className="text-green-600 font-medium">FREE</span>
                              ) : (
                                <span className="font-medium">NPR 50.00</span>
                              )
                            ) : (
                              <span className="text-muted-foreground text-sm">—</span>
                            )}
                          </TableCell>
                          <TableCell>{getStatusBadge(order.status)}</TableCell>
                          <TableCell>{getPaymentStatusBadge(order.paymentStatus)}</TableCell>
                          <TableCell className="whitespace-nowrap">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleViewDetails(order)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View Details
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Order Details Dialog */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Order Details - #{selectedOrderDetails?.order.id}</DialogTitle>
            <DialogDescription>
              {selectedOrderDetails && `Placed on ${new Date(selectedOrderDetails.order.createdAt).toLocaleString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
              })}`}
            </DialogDescription>
          </DialogHeader>

          {detailsLoading ? (
            <div className="py-12">
              <Cloud9LoaderInline message="Loading order details..." />
            </div>
          ) : selectedOrderDetails && (
            <div className="space-y-6">
              {/* Notification Alert */}
              <Alert className="border-blue-200 bg-blue-50">
                <Bell className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-800">
                  <span className="font-semibold">Auto-Notification:</span> Customer will receive instant notification and email when you update the order status or payment status.
                </AlertDescription>
              </Alert>

              {/* Payment Status Update */}
              <Card className="border-green-200 bg-green-50">
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <CreditCard className="h-4 w-4" />
                    Update Payment Status
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Alert className="border-amber-200 bg-amber-50">
                    <Gift className="h-4 w-4 text-amber-600" />
                    <AlertDescription className="text-amber-800 text-xs">
                      <span className="font-semibold">Reward System:</span> When you mark payment as "Paid", customer will earn <strong>1 loyalty point per Rs. 100</strong> automatically.
                    </AlertDescription>
                  </Alert>
                  
                  <Select
                    value={selectedOrderDetails.order.paymentStatus}
                    onValueChange={(value) => updatePaymentStatus(selectedOrderDetails.order.id, value)}
                    disabled={updating}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="paid">✓ Paid (Awards Loyalty Points)</SelectItem>
                      <SelectItem value="failed">Failed</SelectItem>
                      <SelectItem value="refunded">Refunded</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  {updating && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <RefreshCw className="h-3 w-3 animate-spin" />
                      <span>Updating payment status...</span>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Order Status Update */}
              <Card className="border-orange-200 bg-orange-50">
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <RefreshCw className="h-4 w-4" />
                    Update Order Status
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(selectedOrderDetails.order.status === "delivered" || selectedOrderDetails.order.status === "cancelled") && (
                    <Alert className="border-amber-200 bg-amber-50">
                      <AlertCircle className="h-4 w-4 text-amber-600" />
                      <AlertDescription className="text-amber-800 text-xs">
                        <span className="font-semibold">Note:</span> This order is {selectedOrderDetails.order.status}. You can still change the status if needed.
                      </AlertDescription>
                    </Alert>
                  )}
                  
                  <Select
                    value={selectedOrderDetails.order.status}
                    onValueChange={(value) => updateOrderStatus(selectedOrderDetails.order.id, value)}
                    disabled={updating}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="confirming">Confirming</SelectItem>
                      <SelectItem value="preparing">Preparing</SelectItem>
                      <SelectItem value="ready">Ready</SelectItem>
                      <SelectItem value="out_for_delivery">Out for Delivery</SelectItem>
                      <SelectItem value="delivered">Delivered</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </CardContent>
              </Card>

              {/* Customer Information */}
              {selectedOrderDetails.user && (
                <Card className="border-purple-200 bg-purple-50">
                  <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <User className="h-4 w-4" />
                      Customer Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className="min-w-0 overflow-hidden">
                        <p className="text-xs text-muted-foreground mb-1">User ID</p>
                        <p className="font-mono text-xs break-words overflow-wrap-anywhere">{selectedOrderDetails.user.id}</p>
                      </div>
                      <div className="min-w-0 overflow-hidden">
                        <p className="text-xs text-muted-foreground mb-1">Name</p>
                        <p className="font-medium break-words" title={selectedOrderDetails.user.name}>{selectedOrderDetails.user.name}</p>
                      </div>
                      <div className="min-w-0 overflow-hidden">
                        <p className="text-xs text-muted-foreground mb-1">Email</p>
                        <p className="font-medium text-xs break-words overflow-wrap-anywhere" title={selectedOrderDetails.user.email}>{selectedOrderDetails.user.email}</p>
                      </div>
                      <div className="min-w-0 overflow-hidden">
                        <p className="text-xs text-muted-foreground mb-1">Phone</p>
                        <p className="font-medium">{selectedOrderDetails.user.phone || "N/A"}</p>
                      </div>
                      <div className="min-w-0 overflow-hidden">
                        <p className="text-xs text-muted-foreground mb-1">Gender</p>
                        <p className="font-medium capitalize">{selectedOrderDetails.user.gender || "N/A"}</p>
                      </div>
                      <div className="min-w-0 overflow-hidden">
                        <p className="text-xs text-muted-foreground mb-1">Location</p>
                        <p className="font-medium break-words" title={selectedOrderDetails.user.location || "N/A"}>{selectedOrderDetails.user.location || "N/A"}</p>
                      </div>
                      {selectedOrderDetails.user.dateOfBirth && (
                        <div className="min-w-0 overflow-hidden">
                          <p className="text-xs text-muted-foreground mb-1">Date of Birth</p>
                          <p className="font-medium">{new Date(selectedOrderDetails.user.dateOfBirth).toLocaleDateString()}</p>
                        </div>
                      )}
                      <div className="min-w-0 overflow-hidden">
                        <p className="text-xs text-muted-foreground mb-1">Account Type</p>
                        {selectedOrderDetails.user.isAdmin ? (
                          <Badge className="bg-orange-500">Admin</Badge>
                        ) : (
                          <Badge variant="secondary">User</Badge>
                        )}
                      </div>
                      <div className="min-w-0 overflow-hidden">
                        <p className="text-xs text-muted-foreground mb-1">Member Since</p>
                        <p className="font-medium text-sm">
                          {new Date(selectedOrderDetails.user.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            year: 'numeric'
                          })}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Menu Items */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    Order Items ({selectedOrderDetails.items.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {selectedOrderDetails.items.map((item, index) => (
                      <div key={item.id} className="flex gap-4 p-4 border rounded-lg bg-white">
                        {item.menuItemImageUrl && (
                          <div className="relative w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden">
                            <Image
                              src={item.menuItemImageUrl}
                              alt={item.menuItemName || "Menu item"}
                              fill
                              className="object-cover"
                            />
                          </div>
                        )}
                        <div className="flex-1">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h4 className="font-semibold">{item.menuItemName || "Unknown Item"}</h4>
                              {item.menuItemDescription && (
                                <p className="text-sm text-muted-foreground mt-1">{item.menuItemDescription}</p>
                              )}
                            </div>
                            <Badge variant="outline" className="ml-2">
                              Qty: {item.quantity}
                            </Badge>
                          </div>
                          <div className="flex justify-between items-center">
                            <div className="text-sm">
                              <span className="text-muted-foreground">Price: </span>
                              <span className="font-medium">NPR {item.price.toFixed(2)} each</span>
                            </div>
                            <div className="text-lg font-bold text-orange-600">
                              NPR {(item.price * item.quantity).toFixed(2)}
                            </div>
                          </div>
                          {item.comment && (
                            <div className="mt-2 p-2 bg-blue-50 rounded text-sm">
                              <span className="font-medium">Special Request: </span>
                              {item.comment}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Pricing & Discounts */}
              <Card className="border-green-200 bg-green-50">
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <CreditCard className="h-4 w-4" />
                    Order Total & Discounts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {/* Calculate items subtotal */}
                    {(() => {
                      const itemsSubtotal = selectedOrderDetails.items.reduce(
                        (sum, item) => sum + (item.price * item.quantity), 
                        0
                      );
                      const deliveryFee = selectedOrderDetails.order.deliveryFee || 0;
                      const pointsEarned = (itemsSubtotal / 100).toFixed(2);
                      
                      return (
                        <>
                          <div className="flex justify-between items-center py-2 border-b">
                            <span className="text-muted-foreground">Items Subtotal</span>
                            <span className="font-medium">NPR {itemsSubtotal.toFixed(2)}</span>
                          </div>

                          {/* Delivery Fee Section - Show only if items >= 499 OR there's a charge */}
                          {selectedOrderDetails.order.orderType === 'delivery' && (itemsSubtotal >= 499 || deliveryFee > 0) && (
                            <div className="flex justify-between items-center py-2 border-b bg-white px-3 rounded">
                              <div className="flex items-center gap-2">
                                <Truck className="h-4 w-4 text-blue-600" />
                                <div>
                                  <p className="font-medium text-sm">Delivery Fee</p>
                                  {deliveryFee === 0 && itemsSubtotal >= 499 && (
                                    <p className="text-xs text-green-600">Free delivery on orders above Rs. 499</p>
                                  )}
                                </div>
                              </div>
                              <span className={`font-semibold ${deliveryFee === 0 ? 'text-green-600' : ''}`}>
                                {deliveryFee === 0 ? 'FREE' : `NPR ${deliveryFee.toFixed(2)}`}
                              </span>
                            </div>
                          )}

                          {selectedOrderDetails.order.promoCode && (
                            <div className="flex justify-between items-center py-2 border-b bg-white px-3 rounded">
                              <div className="flex items-center gap-2">
                                <Tag className="h-4 w-4 text-orange-600" />
                                <div>
                                  <p className="font-medium text-sm">Promo Code Applied</p>
                                  <p className="text-xs text-muted-foreground">Code: {selectedOrderDetails.order.promoCode}</p>
                                </div>
                              </div>
                              <span className="font-semibold text-green-600">
                                - NPR {(selectedOrderDetails.order.promoDiscount || 0).toFixed(2)}
                              </span>
                            </div>
                          )}

                          {selectedOrderDetails.order.loyaltyPointsUsed && selectedOrderDetails.order.loyaltyPointsUsed > 0 && (
                            <div className="flex justify-between items-center py-2 border-b bg-white px-3 rounded">
                              <div className="flex items-center gap-2">
                                <Gift className="h-4 w-4 text-purple-600" />
                                <div>
                                  <p className="font-medium text-sm">Loyalty Points Redeemed</p>
                                  <p className="text-xs text-muted-foreground">
                                    {selectedOrderDetails.order.loyaltyPointsUsed} points used
                                  </p>
                                </div>
                              </div>
                              <span className="font-semibold text-green-600">
                                - NPR {(selectedOrderDetails.order.loyaltyAmountRedeemed || 0).toFixed(2)}
                              </span>
                            </div>
                          )}

                          <div className="flex justify-between items-center py-3 border-t-2 border-green-300">
                            <span className="text-lg font-bold">Final Total</span>
                            <span className="text-2xl font-bold text-green-700">
                              NPR {selectedOrderDetails.order.totalAmount.toFixed(2)}
                            </span>
                          </div>

                          {/* Loyalty Points Info */}
                          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mt-2">
                            <div className="flex items-start gap-2">
                              <Gift className="h-4 w-4 text-amber-600 mt-0.5" />
                              <div className="flex-1">
                                <p className="text-sm font-semibold text-amber-900">Loyalty Points Calculation</p>
                                <p className="text-xs text-amber-800 mt-1">
                                  Points earned: <strong>{pointsEarned} points</strong> (based on items amount only: Rs. {itemsSubtotal.toFixed(2)})
                                </p>
                                <p className="text-xs text-amber-700 mt-1">
                                  • Delivery charge excluded from points calculation
                                </p>
                                <p className="text-xs text-amber-700">
                                  • 1 point = Rs. 100 spent on items
                                </p>
                              </div>
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </CardContent>
              </Card>

              {/* Delivery Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Delivery & Payment Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        Phone Number
                      </p>
                      <p className="font-medium">{selectedOrderDetails.order.phone}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Order Type</p>
                      <p className="font-medium capitalize">{selectedOrderDetails.order.orderType}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Payment Method</p>
                      <p className="font-medium capitalize">{selectedOrderDetails.order.paymentMethod}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Payment Status</p>
                      {getPaymentStatusBadge(selectedOrderDetails.order.paymentStatus)}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground flex items-center gap-1 mb-1">
                      <MapPin className="h-3 w-3" />
                      Delivery Address
                    </p>
                    <p className="font-medium">{selectedOrderDetails.order.deliveryAddress}</p>
                  </div>
                  {selectedOrderDetails.order.notes && (
                    <div>
                      <p className="text-sm text-muted-foreground">Order Notes</p>
                      <p className="font-medium p-3 bg-gray-50 rounded">{selectedOrderDetails.order.notes}</p>
                    </div>
                  )}
                  {selectedOrderDetails.order.cancellationReason && (
                    <div>
                      <p className="text-sm text-muted-foreground">Cancellation Reason</p>
                      <p className="font-medium text-red-600 p-3 bg-red-50 rounded">{selectedOrderDetails.order.cancellationReason}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Invoice Section */}
              <Card className="border-[#D4AF37]">
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Invoice
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <OrderInvoice
                    invoiceData={{
                      orderId: selectedOrderDetails.order.id,
                      orderDate: selectedOrderDetails.order.createdAt,
                      userName: selectedOrderDetails.user?.name || "Guest User",
                      userPhone: selectedOrderDetails.order.phone,
                      deliveryAddress: selectedOrderDetails.order.deliveryAddress,
                      paymentStatus: selectedOrderDetails.order.paymentStatus,
                      paymentMethod: selectedOrderDetails.order.paymentMethod,
                      items: selectedOrderDetails.items.map((item) => ({
                        name: item.menuItemName || `Item #${item.id}`,
                        quantity: item.quantity,
                        price: item.price,
                      })),
                      promoDiscount: selectedOrderDetails.order.promoDiscount || 0,
                      loyaltyAmountRedeemed: selectedOrderDetails.order.loyaltyAmountRedeemed || 0,
                      orderType: selectedOrderDetails.order.orderType,
                      deliveryFee: selectedOrderDetails.order.deliveryFee || 0,
                    }}
                    canDownload={selectedOrderDetails.order.paymentStatus === 'paid'}
                  />
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
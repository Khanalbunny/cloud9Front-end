"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Package, Clock, CheckCircle, XCircle, Eye, ShoppingBag, Truck, AlertCircle, Check } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { Cloud9LoaderInline } from "@/components/ui/Cloud9Loader";
import Link from "next/link";

interface Order {
  id: number;
  userId: string;
  totalAmount: number;
  status: string;
  deliveryAddress: string;
  phone: string;
  notes: string | null;
  orderType: string;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
}

const statusConfig: Record<string, { color: string; icon: any; label: string; description: string }> = {
  pending: {
    color: "bg-yellow-500",
    icon: Clock,
    label: "Pending",
    description: "Awaiting confirmation"
  },
  confirming: {
    color: "bg-blue-500",
    icon: AlertCircle,
    label: "Confirming",
    description: "Being confirmed"
  },
  preparing: {
    color: "bg-purple-500",
    icon: Package,
    label: "Preparing",
    description: "Being prepared"
  },
  ready: {
    color: "bg-indigo-500",
    icon: CheckCircle,
    label: "Ready",
    description: "Ready for delivery"
  },
  out_for_delivery: {
    color: "bg-orange-500",
    icon: Truck,
    label: "Out for Delivery",
    description: "On the way"
  },
  delivered: {
    color: "bg-green-500",
    icon: CheckCircle,
    label: "Delivered",
    description: "Successfully delivered"
  },
  cancelled: {
    color: "bg-red-500",
    icon: XCircle,
    label: "Cancelled",
    description: "Order cancelled"
  },
};

export default function OrdersPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isPending) {
      if (!session?.user) {
        router.push("/login?redirect=/orders");
      } else {
        fetchOrders();
        
        // Poll for updates every 15 seconds to catch status changes
        const interval = setInterval(fetchOrders, 15000);
        return () => clearInterval(interval);
      }
    }
  }, [session, isPending, router]);

  const fetchOrders = async () => {
    if (!session?.user?.id) return;

    setLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/orders?userId=${session.user.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (!response.ok) throw new Error("Failed to fetch orders");
      
      const data = await response.json();
      setOrders(data);
    } catch (error) {
      console.error("Error fetching orders:", error);
      toast({
        title: "Error",
        description: "Failed to load orders",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getPaymentStatusBadge = (paymentStatus: string) => {
    if (paymentStatus === 'paid') {
      return (
        <Badge className="bg-green-600 text-white flex items-center gap-1">
          <Check className="h-3 w-3" />
          Paid
        </Badge>
      );
    } else if (paymentStatus === 'failed') {
      return (
        <Badge variant="destructive" className="flex items-center gap-1">
          <XCircle className="h-3 w-3" />
          Failed
        </Badge>
      );
    } else if (paymentStatus === 'refunded') {
      return (
        <Badge variant="outline" className="flex items-center gap-1">
          <AlertCircle className="h-3 w-3" />
          Refunded
        </Badge>
      );
    } else {
      return (
        <Badge variant="secondary" className="flex items-center gap-1">
          <Clock className="h-3 w-3" />
          Pending
        </Badge>
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <Cloud9LoaderInline message="Loading your orders..." />
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="flex-1 py-12">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-3xl md:text-4xl font-bold">My Orders</h1>
            <Badge variant="outline" className="text-xs">
              Auto-updates every 15s
            </Badge>
          </div>

          {orders.length === 0 ? (
            <div className="text-center py-20">
              <ShoppingBag className="h-24 w-24 text-slate-300 mx-auto mb-4" />
              <h2 className="text-2xl font-bold mb-2">No orders yet</h2>
              <p className="text-slate-600 mb-6">
                Start ordering to see your order history here!
              </p>
              <Link href="/menu">
                <Button className="bg-[#D4AF37] text-[#000000] hover:bg-[#B8941F] cursor-pointer">
                  Browse Menu
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const config = statusConfig[order.status] || statusConfig.pending;
                const StatusIcon = config.icon;
                
                return (
                  <Card key={order.id} className="hover:shadow-lg transition-all duration-200 border-l-4" style={{ borderLeftColor: config.color.replace('bg-', '#') }}>
                    <CardHeader>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <CardTitle className="text-lg flex items-center gap-2">
                            Order #{order.id}
                            {order.status === 'out_for_delivery' && (
                              <span className="text-xs font-normal text-orange-500 animate-pulse">● Live</span>
                            )}
                          </CardTitle>
                          <p className="text-sm text-muted-foreground mt-1">
                            {new Date(order.createdAt).toLocaleString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <Badge className={`${config.color} text-white flex items-center gap-1.5 px-3 py-1`}>
                            <StatusIcon className="h-3.5 w-3.5" />
                            {config.label}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{config.description}</span>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <p className="text-sm text-slate-600">Order Type</p>
                            <p className="font-medium">
                              {order.orderType === 'delivery' ? '🚚 Delivery' : '🍽️ Dine-in'}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-slate-600">Total Amount</p>
                            <p className="font-semibold text-[#D4AF37] text-lg">
                              Rs. {order.totalAmount}
                            </p>
                          </div>
                        </div>
                        
                        <div>
                          <p className="text-sm text-slate-600">Delivery Address</p>
                          <p className="text-sm">
                            {order.deliveryAddress}
                          </p>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <p className="text-sm text-slate-600">Payment Method</p>
                            <p className="text-sm font-medium">
                              {order.paymentMethod === 'cash' ? '💵 Cash on Delivery' :
                               order.paymentMethod === 'esewa' ? '📱 E-Sewa' : '📱 Khalti'}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm text-slate-600">Payment Status</p>
                            {getPaymentStatusBadge(order.paymentStatus)}
                          </div>
                        </div>
                        
                        {/* Status-specific messages */}
                        {order.status === 'out_for_delivery' && (
                          <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 flex items-start gap-2">
                            <Truck className="h-4 w-4 text-orange-600 flex-shrink-0 mt-0.5" />
                            <p className="text-xs text-orange-800">
                              <span className="font-semibold">Your order is on its way!</span> Our delivery partner will reach you soon.
                            </p>
                          </div>
                        )}
                        
                        {order.status === 'preparing' && (
                          <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 flex items-start gap-2">
                            <Package className="h-4 w-4 text-purple-600 flex-shrink-0 mt-0.5" />
                            <p className="text-xs text-purple-800">
                              <span className="font-semibold">Being prepared!</span> Our chefs are working on your order.
                            </p>
                          </div>
                        )}
                        
                        {order.status === 'delivered' && (
                          <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-start gap-2">
                            <CheckCircle className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
                            <p className="text-xs text-green-800">
                              <span className="font-semibold">Delivered successfully!</span> Hope you enjoyed your meal! 🎉
                            </p>
                          </div>
                        )}
                        
                        <div className="pt-3 border-t">
                          <Link href={`/orders/${order.id}`}>
                            <Button variant="outline" className="w-full cursor-pointer border-[#D4AF37]/30 hover:bg-[#D4AF37]/10 hover:border-[#D4AF37]">
                              View Full Details & Track Order
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}
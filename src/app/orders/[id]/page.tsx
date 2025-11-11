"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Order, OrderItem, MenuItem } from "@/types";
import { Loader2, ArrowLeft, CheckCircle, Check, XCircle, Bell, Clock, Package, Truck, AlertCircle, Gift, Crown, Tag, MapPin, FileText, Star, Download } from "lucide-react";
import { toast } from "sonner";
import { OrderInvoice } from "@/components/OrderInvoice";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-500",
  confirming: "bg-blue-500",
  preparing: "bg-purple-500",
  ready: "bg-indigo-500",
  out_for_delivery: "bg-orange-500",
  delivered: "bg-green-600",
  cancelled: "bg-red-500",
};

const ORDER_STATUSES = [
  { key: 'confirming', label: 'Order Confirmed', icon: CheckCircle },
  { key: 'preparing', label: 'Preparing', icon: Package },
  { key: 'ready', label: 'Ready', icon: CheckCircle },
  { key: 'out_for_delivery', label: 'Out for Delivery', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: CheckCircle },
];

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [menuItems, setMenuItems] = useState<Record<number, MenuItem>>({});
  const [loading, setLoading] = useState(true);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancellationReason, setCancellationReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  const [userName, setUserName] = useState<string>("");
  const [showInvoice, setShowInvoice] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [justDownloaded, setJustDownloaded] = useState(false);
  
  // Review states
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [selectedMenuItem, setSelectedMenuItem] = useState<{ id: number; name: string } | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewedItems, setReviewedItems] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (params.id) {
      fetchOrderDetails();
      
      // Poll for order updates every 10 seconds
      const interval = setInterval(fetchOrderDetails, 10000);
      return () => clearInterval(interval);
    }
  }, [params.id]);

  const fetchOrderDetails = async () => {
    try {
      // Fetch order details
      const response = await fetch(`/api/orders/${params.id}`);
      if (!response.ok) throw new Error("Failed to fetch order details");
      const data = await response.json();
      setOrder(data.order);
      setOrderItems(data.orderItems);

      // Set user name from API response
      if (data.user?.name) {
        setUserName(data.user.name);
      } else if (data.order?.userName) {
        setUserName(data.order.userName);
      }

      // Fetch menu items to get names and images
      const menuResponse = await fetch("/api/menu");
      if (menuResponse.ok) {
        const items: MenuItem[] = await menuResponse.json();
        const itemsMap: Record<number, MenuItem> = {};
        items.forEach(item => {
          itemsMap[item.id] = item;
        });
        setMenuItems(itemsMap);
      }

      // Check which items have been reviewed
      if (data.order.status === 'delivered') {
        await checkReviewedItems();
      }
    } catch (error) {
      console.error("Error fetching order details:", error);
    } finally {
      setLoading(false);
    }
  };

  const checkReviewedItems = async () => {
    try {
      const token = localStorage.getItem("bearer_token");
      if (!token) return;

      const response = await fetch(`/api/user/can-review`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        // Find reviews for this specific order
        const thisOrderReviews = data.eligibleOrders?.find(
          (o: any) => o.orderId === params.id
        );
        
        if (thisOrderReviews?.itemsReviewed) {
          setReviewedItems(new Set(thisOrderReviews.itemsReviewed));
        }
      }
    } catch (error) {
      console.error("Error checking reviewed items:", error);
    }
  };

  const handleOpenReviewDialog = (menuItemId: number, menuItemName: string) => {
    setSelectedMenuItem({ id: menuItemId, name: menuItemName });
    setReviewRating(5);
    setReviewComment("");
    setReviewDialogOpen(true);
  };

  const handleSubmitReview = async () => {
    if (!selectedMenuItem || !order) return;

    setSubmittingReview(true);
    try {
      const token = localStorage.getItem("bearer_token");
      if (!token) {
        toast.error("Please log in to submit a review");
        router.push("/login");
        return;
      }

      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          menuItemId: selectedMenuItem.id,
          orderId: order.id,
          rating: reviewRating,
          comment: reviewComment.trim() || null,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success("Review submitted successfully!");
        setReviewDialogOpen(false);
        setReviewedItems(prev => new Set([...prev, selectedMenuItem.id]));
      } else {
        if (data.code === 'ORDER_NOT_DELIVERED') {
          toast.error("Reviews can only be submitted for delivered orders");
        } else if (data.code === 'REVIEW_ALREADY_EXISTS') {
          toast.error("You have already reviewed this item");
        } else {
          toast.error(data.error || "Failed to submit review");
        }
      }
    } catch (error) {
      console.error("Error submitting review:", error);
      toast.error("Failed to submit review. Please try again.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!order || order.paymentStatus !== 'paid') {
      toast.error("Invoice download is only available for paid orders");
      return;
    }

    if (isDownloading) {
      return;
    }

    try {
      setIsDownloading(true);
      toast.info("Generating invoice...", { duration: 2000 });
      
      const response = await fetch(`/api/invoice/pdf?orderId=${order.id}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate PDF');
      }

      const pdfBlob = await response.blob();
      const pdfUrl = URL.createObjectURL(pdfBlob);
      
      const downloadLink = document.createElement('a');
      downloadLink.href = pdfUrl;
      downloadLink.download = `Invoice-${order.id}.pdf`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      
      const isInIframe = window.self !== window.top;
      
      if (!isInIframe) {
        window.open(pdfUrl, '_blank', 'noopener,noreferrer');
      }
      
      setJustDownloaded(true);
      toast.success("Invoice downloaded successfully!");
      
      setTimeout(() => {
        setJustDownloaded(false);
      }, 3000);
      
      setTimeout(() => URL.revokeObjectURL(pdfUrl), 5000);
      
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error(`Failed to generate invoice: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsDownloading(false);
    }
  };

  const renderStars = (rating: number, interactive = false, onRate?: (r: number) => void) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-5 w-5 ${
              star <= rating
                ? "fill-orange-500 text-orange-500"
                : "text-gray-300"
            } ${interactive ? "cursor-pointer hover:scale-110 transition-transform" : ""}`}
            onClick={() => interactive && onRate?.(star)}
          />
        ))}
      </div>
    );
  };

  const getPaymentStatusDisplay = (paymentStatus: string) => {
    if (paymentStatus === 'paid') {
      return (
        <div className="flex items-center gap-2 text-green-600">
          <Check className="h-5 w-5" />
          <span className="font-semibold">Paid</span>
        </div>
      );
    } else if (paymentStatus === 'failed') {
      return (
        <div className="flex items-center gap-2 text-red-600">
          <XCircle className="h-5 w-5" />
          <span className="font-semibold">Failed</span>
        </div>
      );
    } else if (paymentStatus === 'refunded') {
      return (
        <div className="flex items-center gap-2 text-amber-600">
          <AlertCircle className="h-5 w-5" />
          <span className="font-semibold">Refunded</span>
        </div>
      );
    } else {
      return (
        <div className="flex items-center gap-2 text-yellow-600">
          <Clock className="h-5 w-5" />
          <span className="font-semibold">Pending</span>
        </div>
      );
    }
  };

  const canCancelOrder = (status: string) => {
    const cancelableStatuses = ['pending', 'confirming', 'preparing', 'ready', 'out_for_delivery'];
    return cancelableStatuses.includes(status.toLowerCase());
  };

  const handleCancelOrder = async () => {
    if (!order) {
      toast.error("Order not found");
      return;
    }

    if (!cancellationReason.trim()) {
      toast.error("Please provide a reason for cancellation");
      return;
    }

    setIsCancelling(true);

    try {
      const token = localStorage.getItem("bearer_token");
      if (!token) {
        toast.error("Authentication required. Please log in again.");
        router.push("/login");
        return;
      }

      const response = await fetch(`/api/orders/${order.id}/cancel`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          cancellationReason: cancellationReason.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle specific error codes
        if (data.code === 'ORDER_ALREADY_DELIVERED') {
          toast.error("This order has already been delivered and cannot be cancelled");
        } else if (data.code === 'ORDER_ALREADY_CANCELLED') {
          toast.error("This order has already been cancelled");
        } else if (data.code === 'INVALID_STATUS_FOR_CANCELLATION') {
          toast.error(data.error || "This order cannot be cancelled at this stage");
        } else {
          toast.error(data.error || "Failed to cancel order");
        }
        return;
      }

      toast.success("Order cancelled successfully");

      setCancelDialogOpen(false);
      setCancellationReason("");
      
      // Refresh order details to show updated status
      await fetchOrderDetails();
    } catch (error) {
      console.error("Error cancelling order:", error);
      toast.error("Failed to cancel order. Please check your connection and try again.");
    } finally {
      setIsCancelling(false);
    }
  };

  const getStatusIndex = (status: string) => {
    if (status === 'cancelled') return -1;
    if (status === 'pending') return -1;
    const index = ORDER_STATUSES.findIndex(s => s.key === status);
    return index;
  };

  const currentStatusIndex = order ? getStatusIndex(order.status) : -1;
  const isCancelled = order?.status === 'cancelled';
  const isPending = order?.status === 'pending';

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex justify-center items-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
        </div>
        <Footer />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center py-20">
          <h2 className="text-2xl font-bold mb-4">Order not found</h2>
          <Link href="/orders">
            <Button className="bg-orange-500 hover:bg-orange-600">
              View All Orders
            </Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="flex-1 py-8 md:py-12">
        <div className="container mx-auto px-4 max-w-7xl">
          <Link href="/orders">
            <Button variant="ghost" className="mb-6">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Orders
            </Button>
          </Link>

          {/* Auto-update notification */}
          <Alert className="mb-6 border-blue-200 bg-blue-50">
            <Bell className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-800 text-sm">
              <span className="font-semibold">Live Tracking:</span> This page auto-updates every 10 seconds. You'll be notified when your order status changes.
            </AlertDescription>
          </Alert>

          {/* Success/Cancelled/Pending Banner */}
          {isCancelled ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 md:p-6 mb-6 flex flex-col sm:flex-row items-start gap-4">
              <XCircle className="h-6 w-6 text-red-500 flex-shrink-0 mt-1" />
              <div className="flex-1 w-full">
                <h2 className="text-lg md:text-xl font-bold text-red-900 mb-1">Order Cancelled</h2>
                <p className="text-sm md:text-base text-red-700 mb-2">
                  This order has been cancelled and will not be processed.
                </p>
                {order?.cancellationReason && (
                  <div className="mt-3 p-3 bg-red-100 rounded-md">
                    <p className="text-sm font-semibold text-red-900 mb-1">Cancellation Reason:</p>
                    <p className="text-sm text-red-800">{order.cancellationReason}</p>
                  </div>
                )}
              </div>
            </div>
          ) : isPending ? (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 md:p-6 mb-6 flex flex-col sm:flex-row items-start gap-4">
              <Clock className="h-6 w-6 text-yellow-500 flex-shrink-0 mt-1" />
              <div className="w-full">
                <h2 className="text-lg md:text-xl font-bold text-yellow-900 mb-1">Order Placed Successfully!</h2>
                <p className="text-sm md:text-base text-yellow-700">
                  Thank you for your order. We're reviewing it and will confirm shortly. You'll receive a notification once confirmed.
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 md:p-6 mb-6 flex flex-col sm:flex-row items-start gap-4">
              <CheckCircle className="h-6 w-6 text-green-500 flex-shrink-0 mt-1" />
              <div className="w-full">
                <h2 className="text-lg md:text-xl font-bold text-green-900 mb-1">Order Confirmed!</h2>
                <p className="text-sm md:text-base text-green-700">
                  Your order is being processed. Track the status below and get real-time updates.
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold break-all">Order #{order?.id}</h1>
            <Badge className={`${statusColors[order?.status || 'pending']} text-white text-xs md:text-sm px-3 py-1.5 whitespace-nowrap`}>
              {order?.status.replace('_', ' ').toUpperCase()}
            </Badge>
          </div>

          {/* Order Status Timeline */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <span className="text-lg md:text-xl">Order Status Tracking</span>
                {!isCancelled && !isPending && (
                  <Badge variant="outline" className="text-xs font-normal">
                    Updates automatically
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isCancelled ? (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <XCircle className="h-8 w-8 text-red-500" />
                  </div>
                  <p className="text-base md:text-lg font-semibold text-red-600">Order Cancelled</p>
                  <p className="text-xs md:text-sm text-muted-foreground mt-2">
                    This order has been cancelled. Please contact us for more information.
                  </p>
                </div>
              ) : isPending ? (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Clock className="h-8 w-8 text-yellow-500 animate-pulse" />
                  </div>
                  <p className="text-base md:text-lg font-semibold text-yellow-600">Order Pending</p>
                  <p className="text-xs md:text-sm text-muted-foreground mt-2">
                    Your order is awaiting confirmation from our team. You'll be notified once it's confirmed.
                  </p>
                </div>
              ) : (
                <div className="relative">
                  {/* Desktop/Tablet: Horizontal Layout */}
                  <div className="hidden md:block">
                    <div className="flex items-center justify-between relative pb-8">
                      {/* Connecting Line Background (Gray) */}
                      <div className="absolute top-5 left-0 right-0 h-1 bg-gray-200 z-0" style={{ left: '2.5rem', right: '2.5rem' }}></div>
                      
                      {/* Connecting Line Progress (Green) */}
                      <div 
                        className="absolute top-5 left-0 h-1 bg-green-500 z-0 transition-all duration-500"
                        style={{ 
                          left: '2.5rem',
                          width: currentStatusIndex >= 0 ? `calc(${(currentStatusIndex / (ORDER_STATUSES.length - 1)) * 100}% - 2.5rem)` : '0%'
                        }}
                      ></div>
                      
                      {/* Status Points */}
                      {ORDER_STATUSES.map((status, index) => {
                        const isCompleted = index <= currentStatusIndex;
                        const isCurrent = index === currentStatusIndex;
                        const StatusIcon = status.icon;
                        
                        return (
                          <div key={status.key} className="flex flex-col items-center z-10 flex-1">
                            {/* Circle with Icon */}
                            <div 
                              className={`w-10 h-10 rounded-full flex items-center justify-center border-4 transition-all duration-300 ${
                                isCompleted 
                                  ? 'bg-green-500 border-green-500' 
                                  : 'bg-white border-gray-300'
                              } ${isCurrent ? 'ring-4 ring-green-200 animate-pulse' : ''}`}
                            >
                              <StatusIcon className={`w-5 h-5 ${isCompleted ? 'text-white' : 'text-gray-400'}`} />
                            </div>
                            {/* Label */}
                            <p className={`text-xs mt-3 text-center font-medium ${
                              isCompleted ? 'text-green-600' : 'text-gray-400'
                            }`}>
                              {status.label}
                            </p>
                            {isCurrent && (
                              <Badge className="mt-2 bg-green-500 text-white text-xs">
                                Current
                              </Badge>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Mobile: Vertical Layout */}
                  <div className="md:hidden flex flex-col items-center">
                    {ORDER_STATUSES.map((status, index) => {
                      const isCompleted = index <= currentStatusIndex;
                      const isCurrent = index === currentStatusIndex;
                      const isLast = index === ORDER_STATUSES.length - 1;
                      const StatusIcon = status.icon;
                      
                      return (
                        <div key={status.key} className="flex items-start w-full max-w-xs">
                          <div className="flex flex-col items-center">
                            {/* Circle with Icon */}
                            <div 
                              className={`w-10 h-10 rounded-full flex items-center justify-center border-4 transition-all duration-300 ${
                                isCompleted 
                                  ? 'bg-green-500 border-green-500' 
                                  : 'bg-white border-gray-300'
                              } ${isCurrent ? 'ring-4 ring-green-200 animate-pulse' : ''}`}
                            >
                              <StatusIcon className={`w-5 h-5 ${isCompleted ? 'text-white' : 'text-gray-400'}`} />
                            </div>
                            
                            {/* Connecting Line (Vertical) */}
                            {!isLast && (
                              <div className={`w-1 h-16 transition-all duration-300 ${
                                index < currentStatusIndex ? 'bg-green-500' : 'bg-gray-200'
                              }`}></div>
                            )}
                          </div>
                          
                          {/* Label */}
                          <div className="ml-4 flex-1 pt-2">
                            <div className="flex items-center gap-2">
                              <p className={`text-sm font-medium ${
                                isCompleted ? 'text-green-600' : 'text-gray-400'
                              }`}>
                                {status.label}
                              </p>
                              {isCurrent && (
                                <Badge className="bg-green-500 text-white text-xs">
                                  Current
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Order Items - Takes 2 columns on large screens */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg md:text-xl">Order Items</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {orderItems.map((item) => {
                    const menuItem = menuItems[item.menuItemId];
                    const isDelivered = order?.status === 'delivered';
                    const hasReviewed = reviewedItems.has(item.menuItemId);
                    
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col sm:flex-row gap-4 pb-4 border-b border-border last:border-0 last:pb-0"
                      >
                        {menuItem?.imageUrl && (
                          <div className="relative w-full sm:w-20 h-48 sm:h-20 flex-shrink-0 rounded-lg overflow-hidden">
                            <Image
                              src={menuItem.imageUrl}
                              alt={menuItem.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-base md:text-lg mb-1 break-words">
                            {menuItem?.name || `Item #${item.menuItemId}`}
                          </h3>
                          <p className="text-xs md:text-sm text-slate-600 mb-2">
                            Quantity: {item.quantity} × Rs. {item.price}
                          </p>
                          {item.comment && (
                            <p className="text-xs md:text-sm text-slate-500 italic mb-2">
                              Note: {item.comment}
                            </p>
                          )}
                          <p className="font-semibold text-orange-500 text-base md:text-lg mb-3">
                            Rs. {item.price * item.quantity}
                          </p>
                          
                          {/* Review Button for Delivered Orders */}
                          {isDelivered && (
                            <div className="mt-2">
                              {hasReviewed ? (
                                <Badge className="bg-green-500 text-white">
                                  <Check className="h-3 w-3 mr-1" />
                                  Review Submitted
                                </Badge>
                              ) : (
                                <Button
                                  size="sm"
                                  onClick={() => handleOpenReviewDialog(item.menuItemId, menuItem?.name || `Item #${item.menuItemId}`)}
                                  className="bg-orange-500 hover:bg-orange-600"
                                >
                                  <Star className="h-4 w-4 mr-1" />
                                  Write Review
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Order Information - Takes 1 column */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg md:text-xl">Order Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Order Details Section */}
                <div className="space-y-3 pb-4 border-b">
                  <div>
                    <p className="text-xs md:text-sm text-slate-600">Order Date</p>
                    <p className="font-semibold text-sm md:text-base break-words">
                      {new Date(order.createdAt).toLocaleString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs md:text-sm text-slate-600">Order Type</p>
                    <p className="font-semibold text-sm md:text-base capitalize">{order.orderType}</p>
                  </div>
                  <div>
                    <p className="text-xs md:text-sm text-slate-600">Payment Method</p>
                    <p className="font-semibold text-sm md:text-base capitalize">{order.paymentMethod}</p>
                  </div>
                  <div>
                    <p className="text-xs md:text-sm text-slate-600">Payment Status</p>
                    {getPaymentStatusDisplay(order.paymentStatus)}
                  </div>
                </div>

                {/* Order Notes */}
                {order.notes && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <div className="flex items-start gap-2 mb-2">
                      <FileText className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
                      <p className="text-xs md:text-sm font-semibold text-blue-900">Order Notes</p>
                    </div>
                    <p className="text-xs md:text-sm text-blue-700 pl-6">{order.notes}</p>
                  </div>
                )}

                {/* Delivery Address */}
                {order.deliveryAddress && (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <div className="flex items-start gap-2 mb-2">
                      <MapPin className="h-4 w-4 text-slate-600 flex-shrink-0 mt-0.5" />
                      <p className="text-xs md:text-sm font-semibold text-slate-900">Delivery Address</p>
                    </div>
                    <p className="text-xs md:text-sm text-slate-700 pl-6 break-words">{order.deliveryAddress}</p>
                  </div>
                )}
                
                {/* Promo Code Display */}
                <div className={`${order.promoCode && order.promoDiscount ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-200'} border rounded-lg p-3`}>
                  <div className="flex items-center gap-2 mb-2">
                    <Gift className={`h-4 w-4 ${order.promoCode && order.promoDiscount ? 'text-green-600' : 'text-slate-400'} flex-shrink-0`} />
                    <p className={`text-xs md:text-sm font-semibold ${order.promoCode && order.promoDiscount ? 'text-green-900' : 'text-slate-600'}`}>
                      Promo Code
                    </p>
                  </div>
                  {order.promoCode && order.promoDiscount ? (
                    <div className="flex flex-wrap items-center gap-2 pl-6">
                      <Tag className="h-4 w-4 text-green-600 flex-shrink-0" />
                      <Badge className="bg-green-600 text-white text-xs">{order.promoCode}</Badge>
                      <span className="text-xs md:text-sm text-green-700">-Rs. {order.promoDiscount} discount</span>
                    </div>
                  ) : (
                    <p className="text-xs md:text-sm text-slate-500 pl-6">No promo applied</p>
                  )}
                </div>

                {/* Loyalty Points Display */}
                <div className={`${order.loyaltyPointsUsed && order.loyaltyPointsUsed > 0 ? 'bg-purple-50 border-purple-200' : 'bg-slate-50 border-slate-200'} border rounded-lg p-3`}>
                  <div className="flex items-center gap-2 mb-2">
                    <Crown className={`h-4 w-4 ${order.loyaltyPointsUsed && order.loyaltyPointsUsed > 0 ? 'text-purple-600' : 'text-slate-400'} flex-shrink-0`} />
                    <p className={`text-xs md:text-sm font-semibold ${order.loyaltyPointsUsed && order.loyaltyPointsUsed > 0 ? 'text-purple-900' : 'text-slate-600'}`}>
                      Loyalty Points
                    </p>
                  </div>
                  {order.loyaltyPointsUsed && order.loyaltyPointsUsed > 0 ? (
                    <div className="space-y-1 pl-6">
                      <p className="text-xs md:text-sm text-purple-700">
                        <span className="font-medium">{order.loyaltyPointsUsed} points</span> used
                      </p>
                      <p className="text-xs md:text-sm text-purple-700">
                        Saved <span className="font-semibold">Rs. {order.loyaltyAmountRedeemed || 0}</span>
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs md:text-sm text-slate-500 pl-6">No loyalty points used</p>
                  )}
                </div>

                {/* Price Breakdown Section */}
                <div className="border-t border-border pt-4 space-y-2">
                  {order.deliveryFee && order.deliveryFee > 0 && (
                    <div className="flex justify-between text-sm md:text-base">
                      <span className="text-slate-600">Subtotal</span>
                      <span className="font-semibold">Rs. {order.totalAmount - order.deliveryFee + (order.promoDiscount || 0) + (order.loyaltyAmountRedeemed || 0)}</span>
                    </div>
                  )}
                  {order.deliveryFee && order.deliveryFee > 0 && (
                    <div className="flex justify-between text-sm md:text-base">
                      <span className="text-slate-600">Delivery Fee</span>
                      <span className="font-semibold">Rs. {order.deliveryFee}</span>
                    </div>
                  )}
                  {order.promoDiscount && order.promoDiscount > 0 && (
                    <div className="flex justify-between text-green-600 text-sm md:text-base">
                      <span>Promo Discount</span>
                      <span className="font-semibold">-Rs. {order.promoDiscount}</span>
                    </div>
                  )}
                  {order.loyaltyAmountRedeemed && order.loyaltyAmountRedeemed > 0 && (
                    <div className="flex justify-between text-purple-600 text-sm md:text-base">
                      <span>Loyalty Discount</span>
                      <span className="font-semibold">-Rs. {order.loyaltyAmountRedeemed}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t">
                    <span className="font-bold text-base md:text-lg">Total</span>
                    <span className="text-xl md:text-2xl font-bold text-orange-500">
                      Rs. {order.totalAmount}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Invoice Section - Conditional Rendering */}
          {showInvoice && (
            <div className="mt-6">
              <OrderInvoice
                invoiceData={{
                  orderId: order.id,
                  orderDate: order.createdAt,
                  userName: userName || `User #${order.userId}`,
                  userPhone: order.phone,
                  deliveryAddress: order.deliveryAddress,
                  paymentStatus: order.paymentStatus,
                  paymentMethod: order.paymentMethod,
                  items: orderItems.map((item) => ({
                    name: menuItems[item.menuItemId]?.name || `Item #${item.menuItemId}`,
                    quantity: item.quantity,
                    price: item.price,
                  })),
                  promoDiscount: order.promoDiscount || 0,
                  loyaltyAmountRedeemed: order.loyaltyAmountRedeemed || 0,
                  orderType: order.orderType,
                }}
                canDownload={order.paymentStatus === 'paid'}
              />
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-6 flex flex-col sm:flex-row gap-4">
            {order.status !== 'cancelled' && order.paymentStatus === 'paid' && (
              <Button
                variant="outline"
                className="flex-1 border-[#D4AF37] text-[#D4AF37] hover:bg-[#D4AF37]/10"
                onClick={() => setShowInvoice(!showInvoice)}
              >
                <FileText className="mr-2 h-4 w-4" />
                {showInvoice ? "Hide Invoice" : "View Invoice"}
              </Button>
            )}
            {order.paymentStatus === 'paid' && order.status !== 'cancelled' && (
              <Button
                variant="outline"
                className="flex-1 border-[#D4AF37] text-[#D4AF37] hover:bg-[#D4AF37]/10 transition-all duration-300"
                onClick={handleDownloadPDF}
                disabled={isDownloading}
              >
                {justDownloaded ? (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Downloaded
                  </>
                ) : isDownloading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Download className="mr-2 h-4 w-4" />
                    Download Invoice
                  </>
                )}
              </Button>
            )}
            {order && canCancelOrder(order.status) && (
              <Button
                variant="outline"
                className="flex-1 border-red-500 text-red-500 hover:bg-red-50"
                onClick={() => setCancelDialogOpen(true)}
              >
                Cancel Order
              </Button>
            )}
            <Link href="/menu" className="flex-1">
              <Button className="w-full bg-[#D4AF37] text-[#000000] hover:bg-[#B8941F] cursor-pointer">
                Order Again
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <Footer />

      {/* Cancel Order Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Order</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this order? Please provide a reason for cancellation.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="reason">Cancellation Reason *</Label>
              <Textarea
                id="reason"
                placeholder="e.g., Changed my mind, Ordered by mistake, Found better option..."
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
                rows={4}
                disabled={isCancelling}
              />
              <p className="text-xs text-muted-foreground">
                Please provide a clear reason to help us improve our service.
              </p>
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setCancelDialogOpen(false);
                setCancellationReason("");
              }}
              disabled={isCancelling}
              className="w-full sm:w-auto"
            >
              Keep Order
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancelOrder}
              disabled={isCancelling || !cancellationReason.trim()}
              className="w-full sm:w-auto"
            >
              {isCancelling ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Cancelling...
                </>
              ) : (
                "Cancel Order"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Review Dialog */}
      <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Write Your Review</DialogTitle>
            <DialogDescription>
              Share your experience with {selectedMenuItem?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label className="block text-sm font-medium mb-2">Rating</Label>
              {renderStars(reviewRating, true, setReviewRating)}
            </div>

            <div>
              <Label htmlFor="review-comment" className="block text-sm font-medium mb-2">
                Comment (optional)
              </Label>
              <Textarea
                id="review-comment"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your thoughts about this item..."
                rows={4}
                disabled={submittingReview}
              />
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setReviewDialogOpen(false)}
              disabled={submittingReview}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmitReview}
              disabled={submittingReview}
              className="w-full sm:w-auto bg-orange-500 hover:bg-orange-600"
            >
              {submittingReview ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Review"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
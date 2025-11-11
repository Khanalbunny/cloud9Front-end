"use client";

import { useState, useEffect } from "react";
import { Bell, Loader2, Check, Package, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

interface OrderNotification {
  id: number;
  orderId: number;
  customerName: string;
  totalAmount: number;
  orderType: string;
  createdAt: string;
  isRead: boolean;
}

export default function AdminNotificationsDropdown() {
  const router = useRouter();
  const { data: session } = useSession();
  const [notifications, setNotifications] = useState<OrderNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [displayCount, setDisplayCount] = useState(10);

  useEffect(() => {
    if (session?.user) {
      fetchOrderNotifications();
      
      // Poll for new order notifications every 3 seconds for real-time updates
      const interval = setInterval(() => {
        fetchOrderNotifications();
      }, 3000);

      return () => clearInterval(interval);
    }
  }, [session]);

  const fetchOrderNotifications = async () => {
    if (!session?.user?.id) return;

    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/admin/orders/notifications`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (error) {
      console.error("Error fetching order notifications:", error);
    }
  };

  const markAsRead = async (notificationId: number) => {
    const notification = notifications.find(n => n.id === notificationId);
    
    if (notification && !notification.isRead) {
      // Update UI immediately (optimistic update)
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
      );
      
      setUnreadCount((prev) => Math.max(0, prev - 1));

      try {
        const token = localStorage.getItem("bearer_token");
        await fetch(`/api/notifications/${notificationId}/read?id=${notificationId}`, {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      } catch (error) {
        console.error("Error marking notification as read:", error);
        fetchOrderNotifications();
      }
    }
  };

  const markAllAsRead = async () => {
    if (!session?.user?.id) return;

    const currentUnread = notifications.filter(n => !n.isRead).length;
    
    if (currentUnread === 0) {
      toast.info("All notifications are already read");
      return;
    }

    // Update UI immediately
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);

    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/notifications/read-all`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ userId: session.user.id }),
      });

      if (response.ok) {
        toast.success("All notifications marked as read");
      } else {
        throw new Error("Failed to mark all as read");
      }
    } catch (error) {
      console.error("Error marking all as read:", error);
      toast.error("Failed to mark all as read");
      fetchOrderNotifications();
    }
  };

  const handleNotificationClick = async (notification: OrderNotification) => {
    // Mark as read
    if (!notification.isRead) {
      await markAsRead(notification.id);
    }

    // Navigate to order details
    setOpen(false);
    router.push(`/admin/orders`);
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

  if (!session?.user) return null;

  const displayedNotifications = notifications.slice(0, displayCount);
  const hasMore = notifications.length > displayCount;

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" className="relative cursor-pointer">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 bg-red-500 text-white text-xs border-0 animate-pulse">
              {unreadCount > 9 ? "9+" : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-96 max-h-[600px] overflow-y-auto">
        <div className="flex items-center justify-between px-3 py-2 border-b bg-orange-50">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-orange-500" />
            <h3 className="font-semibold text-orange-900">Order Notifications</h3>
          </div>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={markAllAsRead}
              className="h-8 px-2 text-xs cursor-pointer"
            >
              <Check className="h-3 w-3 mr-1" />
              Mark all read
            </Button>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Package className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No order notifications yet</p>
            <p className="text-xs mt-1">New orders will appear here</p>
          </div>
        ) : (
          <>
            {displayedNotifications.map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                className={`flex items-start gap-3 px-4 py-3 cursor-pointer ${
                  !notification.isRead ? "bg-orange-50 hover:bg-orange-100" : "hover:bg-gray-50"
                }`}
                onClick={() => handleNotificationClick(notification)}
              >
                <div className={`mt-1 p-2 rounded-full ${!notification.isRead ? "bg-orange-500" : "bg-gray-300"}`}>
                  <ShoppingBag className="h-4 w-4 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <p className="font-semibold text-sm">
                        New Order #{notification.orderId}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        From {notification.customerName}
                      </p>
                    </div>
                    {!notification.isRead && (
                      <div className="w-2 h-2 bg-orange-500 rounded-full flex-shrink-0 mt-1 animate-pulse"></div>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-2">
                    <Badge variant="secondary" className="text-xs">
                      NPR {notification.totalAmount.toFixed(2)}
                    </Badge>
                    <Badge variant="outline" className="text-xs capitalize">
                      {notification.orderType}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {getTimeAgo(notification.createdAt)}
                  </p>
                </div>
              </DropdownMenuItem>
            ))}

            {hasMore && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="justify-center text-orange-500 font-medium cursor-pointer"
                  onClick={() => setDisplayCount((prev) => prev + 10)}
                >
                  Load More
                </DropdownMenuItem>
              </>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

"use client";

import { Bell, Check, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useState, useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface Notification {
  id: number;
  userId: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  relatedOrderId: number | null;
  createdAt: string;
}

export default function NotificationBell() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [displayCount, setDisplayCount] = useState(5);
  const [isLoading, setIsLoading] = useState(false);
  const { data: session } = useSession();

  useEffect(() => {
    if (session?.user) {
      fetchNotifications();
      fetchUnreadCount();

      // Poll for updates every 30 seconds
      const interval = setInterval(() => {
        fetchUnreadCount();
        fetchNotifications();
      }, 30000);

      return () => clearInterval(interval);
    }
  }, [session]);

  const fetchNotifications = async () => {
    if (!session?.user?.id) return;

    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/notifications?userId=${session.user.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setNotifications(data);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  const fetchUnreadCount = async () => {
    if (!session?.user?.id) return;

    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch("/api/notifications/unread-count", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUnreadCount(data.unreadCount);
      }
    } catch (error) {
      console.error("Error fetching unread count:", error);
    }
  };

  const markAsRead = async (notificationId: number) => {
    // Find the notification to check if it's already read
    const notification = notifications.find(n => n.id === notificationId);
    if (notification?.isRead) return; // Already read, no need to update

    // Optimistic update
    setNotifications(
      notifications.map((n) =>
        n.id === notificationId ? { ...n, isRead: true } : n
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));

    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/notifications/${notificationId}/read?id=${notificationId}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        // Revert on failure
        setNotifications(
          notifications.map((n) =>
            n.id === notificationId ? { ...n, isRead: false } : n
          )
        );
        setUnreadCount(prev => prev + 1);
        toast.error("Failed to update notification");
      }
    } catch (error) {
      console.error("Error marking notification as read:", error);
      // Revert on failure
      setNotifications(
        notifications.map((n) =>
          n.id === notificationId ? { ...n, isRead: false } : n
        )
      );
      setUnreadCount(prev => prev + 1);
      toast.error("Failed to update notification");
    }
  };

  const markAllAsRead = async () => {
    if (!session?.user?.id) return;

    // Count how many are actually unread
    const unreadNotifications = notifications.filter(n => !n.isRead);
    if (unreadNotifications.length === 0) {
      toast.info("All notifications are already read");
      return;
    }

    // Optimistic update
    setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);

    setIsLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/notifications/read-all?userId=${session.user.id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        toast.success("All notifications marked as read");
        // Refresh to ensure sync
        await fetchNotifications();
        await fetchUnreadCount();
      } else {
        // Revert on failure
        await fetchNotifications();
        await fetchUnreadCount();
        toast.error("Failed to mark all as read");
      }
    } catch (error) {
      console.error("Error marking all as read:", error);
      // Revert on failure
      await fetchNotifications();
      await fetchUnreadCount();
      toast.error("Failed to mark all as read");
    } finally {
      setIsLoading(false);
    }
  };

  // Get redirect route based on notification type
  const getRedirectRoute = (notification: Notification): string | null => {
    const type = notification.type.toLowerCase();
    
    // Order-related notifications → Order Details page
    if (type === 'order_status' || type === 'order_update') {
      if (notification.relatedOrderId) {
        return `/orders/${notification.relatedOrderId}`;
      }
      return '/orders'; // Fallback to orders list
    }
    
    // Profile-related notifications → Profile page
    if (type === 'profile_update') {
      return '/profile';
    }
    
    // Offer/Promotion notifications → Menu page (as offers don't have dedicated page)
    if (type === 'offer' || type === 'promotion') {
      return '/menu';
    }
    
    // General notifications with order link
    if (notification.relatedOrderId) {
      return `/orders/${notification.relatedOrderId}`;
    }
    
    // No specific route for other types
    return null;
  };

  const handleNotificationClick = async (notification: Notification) => {
    // Mark as read if unread (this updates count immediately)
    if (!notification.isRead) {
      await markAsRead(notification.id);
    }

    // Get redirect route based on notification type
    const route = getRedirectRoute(notification);
    
    if (route) {
      router.push(route);
    }
  };

  const loadMore = () => {
    setDisplayCount((prev) => prev + 5);
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (!session?.user) return null;

  const displayedNotifications = notifications.slice(0, displayCount);
  const hasMore = notifications.length > displayCount;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" className="relative cursor-pointer">
          <Bell className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 sm:-top-2 sm:-right-2 bg-orange-500 text-white text-[10px] sm:text-xs rounded-full h-4 w-4 sm:h-5 sm:w-5 flex items-center justify-center font-semibold">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[calc(100vw-2rem)] sm:w-80 max-w-[380px]">
        <DropdownMenuLabel>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm sm:text-base">Notifications</span>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={markAllAsRead}
                disabled={isLoading}
                className="h-6 sm:h-7 text-[10px] sm:text-xs cursor-pointer px-2 flex-shrink-0"
              >
                <CheckCheck className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                <span className="hidden xs:inline">Mark all read</span>
                <span className="xs:hidden">Read all</span>
              </Button>
            )}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <ScrollArea className="h-[60vh] sm:h-[400px] max-h-[500px]">
          {notifications.length === 0 ? (
            <div className="p-6 sm:p-8 text-center text-muted-foreground text-xs sm:text-sm">
              <Bell className="h-6 w-6 sm:h-8 sm:w-8 mx-auto mb-2 opacity-50" />
              No notifications yet
            </div>
          ) : (
            <div className="space-y-1">
              {displayedNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-2.5 sm:p-3 hover:bg-accent transition-colors cursor-pointer ${
                    !notification.isRead ? "bg-orange-50" : ""
                  }`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="flex items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className={`text-xs sm:text-sm truncate ${!notification.isRead ? 'font-bold text-gray-900' : 'font-semibold text-gray-700'}`}>
                          {notification.title}
                        </p>
                        {!notification.isRead && (
                          <span className="flex-shrink-0 h-1.5 w-1.5 sm:h-2 sm:w-2 bg-orange-500 rounded-full animate-pulse" />
                        )}
                      </div>
                      <p className="text-[11px] sm:text-xs text-muted-foreground line-clamp-2">
                        {notification.message}
                      </p>
                      <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                        {formatTimestamp(notification.createdAt)}
                      </p>
                    </div>
                    {!notification.isRead && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          markAsRead(notification.id);
                        }}
                        className="h-5 w-5 sm:h-6 sm:w-6 p-0 cursor-pointer flex-shrink-0"
                      >
                        <Check className="h-3 w-3 sm:h-4 sm:w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {hasMore && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={loadMore}
                  className="w-full mt-2 cursor-pointer text-xs sm:text-sm h-8"
                >
                  Load More
                </Button>
              )}
            </div>
          )}
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
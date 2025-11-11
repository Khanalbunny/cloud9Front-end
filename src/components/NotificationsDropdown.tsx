"use client";

import { useState, useEffect, useRef } from "react";
import { Bell, Loader2, Check } from "lucide-react";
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

interface NotificationsDropdownProps {
  isLoggedIn: boolean;
  session: any;
}

export default function NotificationsDropdown({ isLoggedIn, session }: NotificationsDropdownProps) {
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [displayCount, setDisplayCount] = useState(5);
  const [hasLoadedNotifications, setHasLoadedNotifications] = useState(false);
  const previousUnreadCountRef = useRef<number>(0);

  // Fetch only unread count on mount (fast, non-blocking) - only when logged in
  useEffect(() => {
    if (isLoggedIn && session?.user?.id) {
      fetchUnreadCount();
      
      // Poll for unread count updates every 3 seconds (increased frequency for real-time updates)
      const interval = setInterval(() => {
        fetchUnreadCount();
      }, 3000);

      return () => clearInterval(interval);
    }
  }, [isLoggedIn, session?.user?.id]);

  // Poll for full notifications when dropdown is open
  useEffect(() => {
    if (open && isLoggedIn && session?.user?.id) {
      fetchNotifications();
      
      // Refresh notifications every 3 seconds when dropdown is open
      const interval = setInterval(() => {
        fetchNotifications();
      }, 3000);

      return () => clearInterval(interval);
    }
  }, [open, isLoggedIn, session?.user?.id]);

  // Fetch full notifications only when dropdown opens for first time
  useEffect(() => {
    if (open && isLoggedIn && session?.user?.id && !hasLoadedNotifications) {
      fetchNotifications();
    }
  }, [open, isLoggedIn, session?.user?.id]);

  const fetchNotifications = async () => {
    if (!session?.user?.id) return;

    setLoading(true);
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
        setHasLoadedNotifications(true);
        // Update count based on actual unread notifications
        const unread = data.filter((n: Notification) => !n.isRead).length;
        setUnreadCount(unread);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnreadCount = async () => {
    if (!session?.user?.id) return;

    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/notifications/unread-count?userId=${session.user.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        const newUnreadCount = data.unreadCount;
        
        // Show toast notification if unread count increased (new notification received)
        if (previousUnreadCountRef.current > 0 && newUnreadCount > previousUnreadCountRef.current) {
          const difference = newUnreadCount - previousUnreadCountRef.current;
          toast.info(
            difference === 1 
              ? "You have a new notification" 
              : `You have ${difference} new notifications`,
            {
              duration: 4000,
              action: {
                label: "View",
                onClick: () => setOpen(true),
              },
            }
          );
          
          // Refresh full notifications in background to have latest data
          if (hasLoadedNotifications) {
            fetchNotifications();
          }
        }
        
        previousUnreadCountRef.current = newUnreadCount;
        setUnreadCount(newUnreadCount);
      }
    } catch (error) {
      console.error("Error fetching unread count:", error);
    }
  };

  const markAsRead = async (notificationId: number) => {
    const notification = notifications.find(n => n.id === notificationId);
    
    // Only update if notification is currently unread
    if (notification && !notification.isRead) {
      // Update UI immediately (optimistic update)
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
      );
      
      // Update count immediately
      setUnreadCount((prev) => Math.max(0, prev - 1));
      previousUnreadCountRef.current = Math.max(0, previousUnreadCountRef.current - 1);

      try {
        const token = localStorage.getItem("bearer_token");
        const response = await fetch(`/api/notifications/${notificationId}/read?id=${notificationId}`, {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Failed to mark as read");
        }
      } catch (error) {
        console.error("Error marking notification as read:", error);
        // Revert on error
        fetchNotifications();
        fetchUnreadCount();
      }
    }
  };

  const markAllAsRead = async () => {
    if (!session?.user?.id) return;

    // Count current unread notifications
    const currentUnread = notifications.filter(n => !n.isRead).length;
    
    // Only proceed if there are unread notifications
    if (currentUnread === 0) {
      toast.info("All notifications are already read");
      return;
    }

    // Update UI immediately (optimistic update)
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    previousUnreadCountRef.current = 0;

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
      // Revert on error
      fetchNotifications();
      fetchUnreadCount();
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
      setOpen(false);
      router.push(route);
    }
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

  const displayedNotifications = notifications.slice(0, displayCount);
  const hasMore = notifications.length > displayCount;

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          size="icon" 
          className="relative cursor-pointer w-8 h-8 md:w-10 md:h-10 transition-all duration-300 bg-white border-2 md:border-1 border-[#BE9009] md:border-[#DEC165] hover:bg-[#BE9009]/10 md:hover:bg-[#DEC165]/10 text-[#BE9009] md:text-[#DEC165] shadow-md"
          disabled={!isLoggedIn}
        >
          <Bell className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-1 -right-1 sm:-top-2 sm:-right-2 h-4 w-4 sm:h-5 sm:w-5 flex items-center justify-center p-0 bg-red-500 text-white text-[10px] sm:text-xs font-bold animate-pulse shadow-md border-2 border-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      {isLoggedIn && (
        <DropdownMenuContent 
          align="end" 
          className="w-[calc(100vw-2rem)] sm:w-[360px] md:w-96 max-h-[70vh] sm:max-h-[500px] overflow-y-auto"
          sideOffset={8}
        >
          <div className="flex items-center justify-between px-3 py-2.5 border-b sticky top-0 bg-white z-10">
            <h3 className="font-semibold text-sm sm:text-base">Notifications</h3>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={markAllAsRead}
                className="h-7 sm:h-8 px-2 text-xs cursor-pointer hover:bg-orange-50"
              >
                <Check className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                <span className="hidden xs:inline">Mark all read</span>
                <span className="xs:hidden">Read all</span>
              </Button>
            )}
          </div>

          {loading && !hasLoadedNotifications ? (
            <div className="flex justify-center items-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              No notifications yet
            </div>
          ) : (
            <>
              {displayedNotifications.map((notification) => (
                <DropdownMenuItem
                  key={notification.id}
                  className={`flex flex-col items-start px-3 py-3 cursor-pointer min-h-[60px] active:bg-orange-100 transition-colors ${
                    !notification.isRead ? "bg-orange-50 hover:bg-orange-100 font-semibold" : "hover:bg-gray-50"
                  }`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="flex items-start justify-between w-full gap-2">
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs sm:text-sm line-clamp-2 ${!notification.isRead ? 'font-bold text-gray-900' : 'font-medium text-gray-700'}`}>
                        {notification.title}
                      </p>
                      <p className="text-[11px] sm:text-xs text-muted-foreground mt-1 line-clamp-2">
                        {notification.message}
                      </p>
                      <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                        {getTimeAgo(notification.createdAt)}
                      </p>
                    </div>
                    {!notification.isRead && (
                      <div className="w-2 h-2 bg-orange-500 rounded-full flex-shrink-0 mt-1 animate-pulse"></div>
                    )}
                  </div>
                </DropdownMenuItem>
              ))}

              {hasMore && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="justify-center text-orange-500 font-medium cursor-pointer hover:bg-orange-50 active:bg-orange-100 min-h-[44px]"
                    onClick={() => setDisplayCount((prev) => prev + 5)}
                  >
                    Load More
                  </DropdownMenuItem>
                </>
              )}
            </>
          )}
        </DropdownMenuContent>
      )}
    </DropdownMenu>
  );
}
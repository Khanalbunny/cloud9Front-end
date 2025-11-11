"use client";

import { useState, useEffect } from "react";
import { Bell, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import AdminNotificationsDropdown from "@/components/admin/AdminNotificationsDropdown";

interface AdminTopNavProps {
  adminName: string;
  adminEmail: string;
}

export default function AdminTopNav({ adminName, adminEmail }: AdminTopNavProps) {
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  return (
    <div className="h-16 bg-white border-b border-border flex items-center justify-between px-6">
      {/* Welcome Message */}
      <div>
        <h2 className="text-xl font-semibold text-primary">
          Welcome back, <span className="text-orange-500">{adminName}</span>
        </h2>
        <p className="text-sm text-muted-foreground">
          {formatDate(currentTime)}
        </p>
      </div>

      {/* Right Side - Time, Notifications, Profile */}
      <div className="flex items-center gap-6">
        {/* Real-time Clock */}
        <div className="text-right">
          <p className="text-sm font-medium text-primary">{formatTime(currentTime)}</p>
          <p className="text-xs text-muted-foreground">Current Time</p>
        </div>

        {/* Order Notifications */}
        <AdminNotificationsDropdown />

        {/* Admin Profile */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2">
              <div className="w-8 h-8 rounded-full bg-orange-500 text-white flex items-center justify-center font-semibold">
                {adminName.charAt(0).toUpperCase()}
              </div>
              <span className="font-medium">{adminName}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{adminName}</p>
                <p className="text-xs leading-none text-muted-foreground">
                  {adminEmail}
                </p>
              </div>
            </DropdownMenuLabel>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
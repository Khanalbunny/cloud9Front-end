"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  ShoppingBag, 
  Users, 
  UtensilsCrossed, 
  Bell,
  LogOut,
  TrendingUp,
  CalendarDays,
  Tag,
  Gift,
  Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

const menuItems = [
  {
    title: "Dashboard",
    icon: LayoutDashboard,
    href: "/admin",
  },
  {
    title: "Order Management",
    icon: ShoppingBag,
    href: "/admin/orders",
  },
  {
    title: "Table Bookings",
    icon: CalendarDays,
    href: "/admin/bookings",
  },
  {
    title: "User Management",
    icon: Users,
    href: "/admin/users",
  },
  {
    title: "Menu Management",
    icon: UtensilsCrossed,
    href: "/admin/menu",
  },
  {
    title: "Offers & Discounts",
    icon: Tag,
    href: "/admin/offers",
  },
  {
    title: "Loyalty Program",
    icon: Gift,
    href: "/admin/loyalty",
  },
  {
    title: "AI Recommendations",
    icon: Sparkles,
    href: "/admin/recommendations",
  },
  {
    title: "Sales Report",
    icon: TrendingUp,
    href: "/admin/reports",
  },
  {
    title: "Notifications",
    icon: Bell,
    href: "/admin/notifications",
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    const token = localStorage.getItem("bearer_token");
    
    const { error } = await authClient.signOut({
      fetchOptions: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    });
    
    if (error?.code) {
      toast.error("Failed to sign out");
    } else {
      localStorage.removeItem("bearer_token");
      toast.success("Logged out successfully");
      router.push("/admin-login");
    }
  };

  return (
    <div className="w-64 bg-white border-r border-border h-full flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-border">
        <Link href="/admin">
          <div className="text-2xl font-bold text-primary cursor-pointer">
            Cloud <span className="text-orange-500">9</span> Cafe
          </div>
          <p className="text-xs text-muted-foreground mt-1">Admin Dashboard</p>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          
          return (
            <Link key={item.href} href={item.href}>
              <div
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition-colors",
                  isActive
                    ? "bg-orange-500 text-white"
                    : "text-muted-foreground hover:bg-orange-50 hover:text-orange-500"
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="font-medium">{item.title}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Logout Button */}
      <div className="p-4 border-t border-border">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button 
              variant="outline" 
              className="w-full justify-start text-red-600 hover:text-red-600 hover:bg-red-50 border-red-200"
            >
              <LogOut className="h-5 w-5 mr-3" />
              Logout
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm Logout</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to logout from the admin dashboard?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleLogout}
                className="bg-red-600 hover:bg-red-700"
              >
                Logout
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { Loader2 } from "lucide-react";
import AdminSidebar from "./AdminSidebar";
import AdminTopNav from "./AdminTopNav";

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [isVerifyingAdmin, setIsVerifyingAdmin] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const verifyAdminAccess = async () => {
      if (!isPending) {
        if (!session?.user) {
          router.push("/admin-login");
          return;
        }

        // Verify admin status from database
        try {
          const response = await fetch("/api/user/profile", {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("bearer_token")}`,
            },
          });

          if (response.ok) {
            const data = await response.json();
            if (data.isAdmin) {
              setIsAdmin(true);
            } else {
              // Not an admin - redirect to home
              router.push("/");
            }
          } else {
            router.push("/admin-login");
          }
        } catch (error) {
          console.error("Error verifying admin access:", error);
          router.push("/");
        } finally {
          setIsVerifyingAdmin(false);
        }
      }
    };

    verifyAdminAccess();
  }, [session, isPending, router]);

  if (isPending || isVerifyingAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 via-white to-orange-50">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-orange-500 mx-auto mb-4" />
          <p className="text-muted-foreground">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  if (!session?.user || !isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen flex bg-gray-50">
      {/* Sidebar */}
      <AdminSidebar />

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Navigation */}
        <AdminTopNav 
          adminName={session.user.name || "Admin"} 
          adminEmail={session.user.email || ""} 
        />

        {/* Content Area */}
        <main className="flex-1 overflow-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
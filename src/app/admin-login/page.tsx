"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Loader2, Eye, EyeOff, Shield } from "lucide-react";
import { toast } from "sonner";
import { authClient, useSession } from "@/lib/auth-client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await authClient.signIn.email({
        email: formData.email,
        password: formData.password,
      });

      // Log the full response for debugging
      console.log("Auth response:", { data, error });

      if (error) {
        console.error("Auth error details:", error);
        setLoading(false);
        toast.error(`Login failed: ${error.message || "Invalid email or password"}`, { duration: 5000 });
        return;
      }

      if (!data) {
        console.error("No data returned from auth");
        setLoading(false);
        toast.error("Authentication failed. Please try again.");
        return;
      }

      // Wait for token to be stored
      await new Promise(resolve => setTimeout(resolve, 500));

      // Check if user is admin
      const token = localStorage.getItem("bearer_token");
      
      console.log("Token from localStorage:", token);

      if (!token) {
        setLoading(false);
        toast.error("Authentication token not found. Please try again.");
        return;
      }

      const userResponse = await fetch("/api/user/profile", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log("Profile response status:", userResponse.status);

      if (userResponse.ok) {
        const userData = await userResponse.json();
        console.log("User data:", userData);
        
        if (!userData.isAdmin) {
          // Sign out the user if they're not admin
          await authClient.signOut();
          localStorage.removeItem("bearer_token");
          setLoading(false);
          toast.error("Access Denied: This account does not have administrator privileges.", { duration: 5000 });
          return;
        }

        // Admin verified, redirect to admin dashboard
        toast.success("Welcome to Admin Dashboard!", { duration: 3000 });
        router.push("/admin");
      } else {
        const errorText = await userResponse.text();
        console.error("Profile fetch error:", errorText);
        setLoading(false);
        toast.error("Failed to verify admin status. Please try again.");
      }
    } catch (error) {
      console.error("Login exception:", error);
      setLoading(false);
      toast.error("Login failed. Please try again.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 bg-amber-50">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="w-full max-w-md bg-white/90 backdrop-blur-lg border border-amber-200 shadow-lg rounded-3xl p-8 sm:p-10"
        >
          <div className="mb-6 text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-amber-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-amber-900 mb-2">Admin Access</h1>
            <p className="text-amber-800">
              Login with your administrator credentials
            </p>
          </div>

          <div className="mb-6 bg-orange-50 border border-orange-200 rounded-2xl p-4">
            <p className="text-sm text-orange-800">
              <strong>Note:</strong> This login is restricted to authorized administrators only.
            </p>
          </div>
          
          <form onSubmit={handleAdminLogin} className="space-y-5">
            <div>
              <Label htmlFor="email" className="text-amber-900 font-medium">Admin Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                placeholder="admin@cloud9cafe.com"
                className="mt-1.5 border-amber-200 focus:border-amber-400 focus:ring-amber-400"
              />
            </div>
            <div>
              <Label htmlFor="password" className="text-amber-900 font-medium">Admin Password</Label>
              <div className="relative mt-1.5">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  placeholder="Enter your admin password"
                  autoComplete="off"
                  className="border-amber-200 focus:border-amber-400 focus:ring-amber-400 pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-amber-600" />
                  ) : (
                    <Eye className="h-4 w-4 text-amber-600" />
                  )}
                </Button>
              </div>
            </div>
            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-semibold py-2.5 rounded-xl shadow-md"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <Shield className="mr-2 h-4 w-4" />
                  Login as Admin
                </>
              )}
            </Button>
          </form>
          <div className="mt-6 text-center text-sm">
            <p className="text-amber-800">
              Not an admin?{" "}
              <Link
                href="/login"
                className="text-orange-600 hover:text-orange-700 font-semibold underline"
              >
                Regular login
              </Link>
            </p>
          </div>
        </motion.div>
      </div>

      <Footer />
    </div>
  );
}
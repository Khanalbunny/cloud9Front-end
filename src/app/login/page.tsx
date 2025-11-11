"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Loader2, Eye, EyeOff, Mail } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    rememberMe: false,
  });

  useEffect(() => {
    const registered = searchParams.get("registered");
    const verify = searchParams.get("verify");
    
    if (registered === "true") {
      toast.success("Account created successfully! Please login to continue", { duration: 3000 });
    }
    
    if (verify === "true") {
      toast.info("Check Your Email - A verification link has been sent to your email address. Please verify before logging in.", { duration: 6000 });
    }
  }, [searchParams]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await authClient.signIn.email({
        email: formData.email,
        password: formData.password,
        rememberMe: formData.rememberMe,
        callbackURL: "/",
      });

      if (error) {
        setLoading(false);
        
        if (error.message === "ACCOUNT_DELETED") {
          toast.error("You haven't created an account like this. Please sign up first.", { duration: 5000 });
          return;
        }
        
        if (error.message?.toLowerCase().includes("verify") || error.message?.toLowerCase().includes("verification")) {
          toast.error("Email Not Verified - Please check your email and click the verification link before logging in.", { duration: 6000 });
          return;
        }
        
        toast.error("Invalid email or password. If you don't have an account yet, please sign up first.", { duration: 5000 });
        return;
      }

      const userName = data?.user?.name || "there";
      toast.success(`Hi ${userName}! Welcome to Cloud 9 Cafe`, { duration: 3000 });
      router.push("/");
    } catch (error) {
      setLoading(false);
      toast.error("Login failed. Please try again.");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="w-full max-w-md bg-white/90 backdrop-blur-lg border border-amber-200 shadow-lg rounded-3xl p-8 sm:p-10"
    >
      <div className="mb-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-amber-900 mb-2">Welcome Back</h1>
        <p className="text-amber-800">
          Login to your Cloud 9 Cafe account
        </p>
      </div>

      {searchParams.get("verify") === "true" && (
        <div className="mb-6 bg-blue-50 border border-blue-200 rounded-2xl p-4 flex gap-3">
          <Mail className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-medium">Verify Your Email First</p>
            <p className="text-blue-700 mt-1">
              Check your inbox for the verification link before logging in.
            </p>
          </div>
        </div>
      )}
      
      <form onSubmit={handleLogin} className="space-y-5">
        <div>
          <Label htmlFor="email" className="text-amber-900 font-medium">Email</Label>
          <Input
            id="email"
            type="email"
            required
            value={formData.email}
            onChange={(e) =>
              setFormData({ ...formData, email: e.target.value })
            }
            placeholder="your.email@example.com"
            className="mt-1.5 border-amber-200 focus:border-amber-400 focus:ring-amber-400"
          />
        </div>
        <div>
          <Label htmlFor="password" className="text-amber-900 font-medium">Password</Label>
          <div className="relative mt-1.5">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              required
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              placeholder="Enter your password"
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
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="rememberMe"
              checked={formData.rememberMe}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, rememberMe: checked as boolean })
              }
              className="border-amber-300"
            />
            <label
              htmlFor="rememberMe"
              className="text-sm font-medium text-amber-800 leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              Remember me
            </label>
          </div>
          <Link href="/forgot-password" className="text-sm text-orange-600 hover:text-orange-700 font-semibold">
            Forgot Password?
          </Link>
        </div>
        <Button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-[#D4AF37] to-[#B8941F] hover:from-[#B8941F] hover:to-[#D4AF37] text-[#000000] font-semibold py-2.5 rounded-xl shadow-md cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Logging in...
            </>
          ) : (
            "Login"
          )}
        </Button>
      </form>
      <div className="mt-6 text-center text-sm">
        <p className="text-amber-800">
          Don't have an account?{" "}
          <Link
            href="/signup"
            className="text-orange-600 hover:text-orange-700 font-semibold underline"
          >
            Sign up here
          </Link>
        </p>
      </div>
    </motion.div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 bg-gradient-to-br from-[#D4AF37]/10 via-white to-[#D4AF37]/10">
        <Suspense fallback={
          <div className="w-full max-w-md bg-white/90 backdrop-blur-lg border border-amber-200 shadow-lg rounded-3xl p-8 sm:p-10">
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
            </div>
          </div>
        }>
          <LoginForm />
        </Suspense>
      </div>

      <Footer />
    </div>
  );
}
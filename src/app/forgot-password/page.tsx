"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Loader2, Eye, EyeOff, Mail, ShieldCheck, RefreshCw, ArrowLeft, KeyRound } from "lucide-react";
import { toast } from "sonner";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"email" | "otp" | "password">("email");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleCheckEmail = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Please enter a valid email address");
      return;
    }

    setLoading(true);

    try {
      const checkResponse = await fetch("/api/auth/check-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const checkData = await checkResponse.json();

      if (!checkResponse.ok || !checkData.exists) {
        toast.error("No account found with this email. Please sign up first.", { duration: 5000 });
        setLoading(false);
        return;
      }

      const otpResponse = await fetch("/api/otp/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const otpData = await otpResponse.json();

      if (!otpData.success) {
        toast.error(otpData.error || "Failed to send OTP");
        setLoading(false);
        return;
      }

      setStep("otp");
      toast.success("OTP sent to your email! Check your inbox.", { duration: 4000 });
    } catch (error) {
      toast.error("Failed to process request. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!otpInput || otpInput.length !== 6) {
      toast.error("Please enter a valid 6-digit OTP");
      return;
    }

    setLoading(true);

    try {
      const verifyResponse = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: otpInput }),
      });

      const verifyData = await verifyResponse.json();

      if (!verifyResponse.ok || !verifyData.success) {
        toast.error(verifyData.error || "Invalid OTP. Please try again.", { duration: 5000 });
        setLoading(false);
        return;
      }

      setStep("password");
      toast.success("OTP verified! Now set your new password.", { duration: 3000 });
    } catch (error) {
      toast.error("Failed to verify OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setLoading(true);
    setOtpInput("");

    try {
      const response = await fetch("/api/otp/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success("New OTP sent! Check your email.", { duration: 4000 });
      } else {
        toast.error("Failed to resend OTP");
      }
    } catch (error) {
      toast.error("Failed to resend OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newPassword || newPassword.length < 8) {
      toast.error("Password must be at least 8 characters long");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, newPassword }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast.error(data.error || "Failed to reset password");
        setLoading(false);
        return;
      }

      toast.success("Password reset successful! Redirecting to login...", { duration: 3000 });
      
      setTimeout(() => {
        router.push("/login");
      }, 1500);
    } catch (error) {
      toast.error("Failed to reset password. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 bg-gradient-to-br from-[#D4AF37]/10 via-white to-[#D4AF37]/10">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="w-full max-w-md bg-white/90 backdrop-blur-lg border border-amber-200 shadow-lg rounded-3xl p-8 sm:p-10"
        >
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-2">
              <KeyRound className="h-8 w-8 text-[#D4AF37]" />
              <h1 className="text-3xl sm:text-4xl font-extrabold text-amber-900">
                {step === "email" && "Forgot Password"}
                {step === "otp" && "Verify Your Email"}
                {step === "password" && "Set New Password"}
              </h1>
            </div>
            <p className="text-amber-800">
              {step === "email" && "Enter your email to receive a verification code"}
              {step === "otp" && "Enter the 6-digit code sent to your email"}
              {step === "password" && "Create a new secure password for your account"}
            </p>
          </div>

          {/* Step 1: Email Input */}
          {step === "email" && (
            <form onSubmit={handleCheckEmail} className="space-y-5">
              <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-5 text-center">
                <Mail className="h-12 w-12 text-amber-600 mx-auto mb-3" />
                <p className="text-sm text-amber-800">
                  We'll send a verification code to your email
                </p>
              </div>

              <div>
                <Label htmlFor="email" className="text-amber-900 font-medium">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@example.com"
                  className="mt-1.5 border-amber-200 focus:border-amber-400 focus:ring-amber-400"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-[#D4AF37] to-[#B8941F] hover:from-[#B8941F] hover:to-[#D4AF37] text-[#000000] font-semibold py-2.5 rounded-xl shadow-md cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Checking Account...
                  </>
                ) : (
                  "Continue"
                )}
              </Button>

              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/login")}
                className="w-full text-amber-900 hover:bg-amber-50 cursor-pointer"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Login
              </Button>
            </form>
          )}

          {/* Step 2: OTP Verification */}
          {step === "otp" && (
            <motion.form 
              onSubmit={handleVerifyOtp} 
              className="space-y-5"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-6 text-center">
                <ShieldCheck className="h-12 w-12 text-amber-600 mx-auto mb-3" />
                <p className="text-sm font-medium text-amber-900 mb-1">
                  Check Your Email
                </p>
                <p className="text-xs text-amber-800">
                  We've sent a 6-digit verification code to:
                </p>
                <p className="text-sm font-semibold text-[#D4AF37] mt-1">
                  {email}
                </p>
              </div>

              <div>
                <Label htmlFor="otp" className="text-amber-900 font-medium">Verification Code *</Label>
                <Input
                  id="otp"
                  type="text"
                  required
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter 6-digit code"
                  className="mt-1.5 text-center text-2xl tracking-widest font-semibold border-amber-200 focus:border-amber-400 focus:ring-amber-400"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-[#D4AF37] to-[#B8941F] hover:from-[#B8941F] hover:to-[#D4AF37] text-[#000000] font-semibold py-2.5 rounded-xl shadow-md cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  "Verify Code"
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={loading}
                onClick={handleResendOtp}
                className="w-full border-amber-300 text-amber-900 hover:bg-amber-50 cursor-pointer"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Resend Code
              </Button>

              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setStep("email");
                  setOtpInput("");
                }}
                className="w-full text-amber-900 hover:bg-amber-50 cursor-pointer"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Change Email
              </Button>
            </motion.form>
          )}

          {/* Step 3: New Password */}
          {step === "password" && (
            <motion.form 
              onSubmit={handleResetPassword} 
              className="space-y-5"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="bg-green-50 border-2 border-green-300 rounded-2xl p-5 text-center">
                <ShieldCheck className="h-12 w-12 text-green-600 mx-auto mb-3" />
                <p className="text-sm font-medium text-green-700">
                  Email Verified Successfully!
                </p>
                <p className="text-xs text-green-600 mt-1">
                  Now create a strong password for your account
                </p>
              </div>

              <div>
                <Label htmlFor="newPassword" className="text-amber-900 font-medium">New Password *</Label>
                <div className="relative mt-1.5">
                  <Input
                    id="newPassword"
                    type={showPassword ? "text" : "password"}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    autoComplete="off"
                    className="border-amber-200 focus:border-amber-400 focus:ring-amber-400 pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3 hover:bg-transparent cursor-pointer"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-amber-600" />
                    ) : (
                      <Eye className="h-4 w-4 text-amber-600" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-amber-700 mt-1.5">
                  Use at least 8 characters with a mix of letters and numbers
                </p>
              </div>

              <div>
                <Label htmlFor="confirmPassword" className="text-amber-900 font-medium">Confirm New Password *</Label>
                <div className="relative mt-1.5">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    autoComplete="off"
                    className="border-amber-200 focus:border-amber-400 focus:ring-amber-400 pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3 hover:bg-transparent cursor-pointer"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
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
                className="w-full bg-gradient-to-r from-[#D4AF37] to-[#B8941F] hover:from-[#B8941F] hover:to-[#D4AF37] text-[#000000] font-semibold py-2.5 rounded-xl shadow-md cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Resetting Password...
                  </>
                ) : (
                  "Reset Password"
                )}
              </Button>
            </motion.form>
          )}
        </motion.div>
      </div>

      <Footer />
    </div>
  );
}
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession, authClient } from "@/lib/auth-client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Cloud9Loader, Cloud9LoaderInline } from "@/components/ui/Cloud9Loader";
import { 
  Loader2, 
  Eye, 
  EyeOff, 
  ChevronDown, 
  ChevronUp, 
  Edit3, 
  Trash2, 
  AlertTriangle,
  Shield,
  Settings,
  User,
  Mail,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  MapPin,
  Phone,
  CalendarDays,
  Users,
  Crown,
  Gift,
  TrendingUp,
  History,
  ArrowUp,
  ArrowDown,
  Package
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface UserProfile {
  id: string;
  userId: string | null;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  gender: string | null;
  phone: string | null;
  location: string | null;
  dateOfBirth: string | null;
  genderUpdated: boolean;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Booking {
  id: number;
  userId: string;
  name: string;
  email: string;
  phone: string;
  bookingDate: string;
  bookingTime: string;
  guests: number;
  notes: string | null;
  status: string;
  createdAt: number;
  updatedAt: number;
}

interface LoyaltyData {
  userId: string;
  pointsEarned: number;
  pointsRedeemed: number;
  currentBalance: number;
  conversionRate: number;
  conversionExample: string;
  redemptionValue: number;
}

interface LoyaltyTransaction {
  id: number;
  orderId: string | null;
  orderAmount: number | null;
  type: string;
  points: number;
  description: string;
  createdAt: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const { data: session, isPending, refetch } = useSession();
  const [loading, setLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showDeleteWarning, setShowDeleteWarning] = useState(false);
  const [showLoyaltyHistory, setShowLoyaltyHistory] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [loyaltyData, setLoyaltyData] = useState<LoyaltyData | null>(null);
  const [loyaltyTransactions, setLoyaltyTransactions] = useState<LoyaltyTransaction[]>([]);
  const [loadingTransactions, setLoadingTransactions] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [editData, setEditData] = useState({
    name: "",
    phone: "",
    location: "",
    gender: "",
    dateOfBirth: "",
  });
  const [deleteReason, setDeleteReason] = useState("");

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push("/login?redirect=/profile");
    } else if (session?.user) {
      fetchAllData();
    }
  }, [session, isPending, router]);

  // Parallel data fetching for faster load
  const fetchAllData = async () => {
    setIsInitialLoading(true);
    const token = localStorage.getItem("bearer_token");
    
    try {
      // Fetch profile, bookings, and loyalty data in parallel
      const [profileResponse, bookingsResponse, loyaltyResponse] = await Promise.all([
        fetch("/api/user/profile", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("/api/bookings", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("/api/loyalty/balance", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      // Process profile data
      if (profileResponse.ok) {
        const profileData = await profileResponse.json();
        setUserProfile(profileData);
        setEditData({
          name: profileData.name || "",
          phone: profileData.phone || "",
          location: profileData.location || "",
          gender: profileData.gender || "",
          dateOfBirth: profileData.dateOfBirth || "",
        });
      } else {
        toast.error("Failed to load profile data");
      }

      // Process bookings data
      if (bookingsResponse.ok) {
        const bookingsData = await bookingsResponse.json();
        setBookings(bookingsData);
      }

      // Process loyalty data
      if (loyaltyResponse.ok) {
        const loyaltyDataRes = await loyaltyResponse.json();
        setLoyaltyData(loyaltyDataRes);
        
        // Fetch loyalty transactions
        fetchLoyaltyTransactions(token);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load profile data");
    } finally {
      setIsInitialLoading(false);
    }
  };

  const fetchLoyaltyTransactions = async (token: string | null) => {
    setLoadingTransactions(true);
    try {
      const response = await fetch("/api/loyalty/history", {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (response.ok) {
        const data = await response.json();
        setLoyaltyTransactions(data.transactions || []);
      }
    } catch (error) {
      console.error("Error fetching loyalty transactions:", error);
    } finally {
      setLoadingTransactions(false);
    }
  };

  const formatTransactionDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleCancelBooking = async (bookingId: number) => {
    if (!confirm("Are you sure you want to cancel this booking?")) {
      return;
    }

    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/bookings/${bookingId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        toast.success("Booking cancelled successfully");
        // Update bookings list locally
        setBookings(bookings.map(b => 
          b.id === bookingId ? { ...b, status: "cancelled" } : b
        ));
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to cancel booking");
      }
    } catch (error) {
      console.error("Error cancelling booking:", error);
      toast.error("Failed to cancel booking");
    }
  };

  const getBookingStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; className: string; icon: any }> = {
      pending: { label: "Pending", className: "bg-yellow-100 text-yellow-800 border-yellow-300", icon: Clock },
      confirmed: { label: "Confirmed", className: "bg-green-100 text-green-800 border-green-300", icon: CheckCircle },
      cancelled: { label: "Cancelled", className: "bg-red-100 text-red-800 border-red-300", icon: XCircle },
    };

    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <Badge variant="outline" className={`${config.className} border flex items-center gap-1`}>
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const formatBookingDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatBookingTime = (timeString: string) => {
    const [hours, minutes] = timeString.split(":");
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const handleEditProfile = async () => {
    setShowEditDialog(true);
  };

  const handleSaveProfile = async () => {
    if (!editData.name.trim()) {
      toast.error("Name is required");
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("bearer_token");
      
      // Prepare all requests
      const requests = [];
      
      // Profile update request
      const profileUpdateData: {
        phone?: string | null;
        location?: string | null;
        dateOfBirth?: string | null;
      } = {};

      if (editData.phone.trim()) {
        profileUpdateData.phone = editData.phone.trim();
      } else {
        profileUpdateData.phone = null;
      }

      if (editData.location.trim()) {
        profileUpdateData.location = editData.location.trim();
      } else {
        profileUpdateData.location = null;
      }

      if (editData.dateOfBirth.trim()) {
        profileUpdateData.dateOfBirth = editData.dateOfBirth.trim();
      } else {
        profileUpdateData.dateOfBirth = null;
      }

      requests.push(
        fetch("/api/user/profile", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(profileUpdateData),
        })
      );

      // Gender update request if needed
      if (editData.gender && editData.gender !== userProfile?.gender && !userProfile?.genderUpdated) {
        requests.push(
          fetch("/api/user/update-gender", {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ gender: editData.gender }),
          })
        );
      }

      // Execute all requests in parallel
      const responses = await Promise.all(requests);
      
      // Check if any request failed
      const failedResponse = responses.find(r => !r.ok);
      if (failedResponse) {
        const error = await failedResponse.json();
        toast.error(error.error || "Failed to update profile");
        setLoading(false);
        return;
      }

      toast.success("Profile updated successfully");
      setShowEditDialog(false);
      
      // Refresh only profile data
      const token2 = localStorage.getItem("bearer_token");
      const profileResponse = await fetch("/api/user/profile", {
        headers: { Authorization: `Bearer ${token2}` },
      });
      if (profileResponse.ok) {
        const profileData = await profileResponse.json();
        setUserProfile(profileData);
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error("Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deleteReason.trim()) {
      toast.error("Please provide a reason for deleting your account");
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch("/api/user/delete-account", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: deleteReason.trim() }),
      });

      if (!response.ok) {
        const error = await response.json();
        toast.error(error.error || "Failed to delete account");
        setLoading(false);
        return;
      }

      toast.success("Account deleted successfully. Signing out...", { duration: 2000 });
      
      await authClient.signOut();
      localStorage.removeItem("bearer_token");
      await refetch();
      
      setTimeout(() => {
        router.push("/");
      }, 1000);
    } catch (error) {
      console.error("Error deleting account:", error);
      toast.error("Failed to delete account");
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!passwordData.currentPassword) {
      toast.error("Please enter your current password");
      return;
    }

    if (!passwordData.newPassword || passwordData.newPassword.length < 8) {
      toast.error("New password must be at least 8 characters long");
      return;
    }

    if (passwordData.currentPassword === passwordData.newPassword) {
      toast.error("New password must be different from current password");
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
          confirmPassword: passwordData.confirmPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || "Failed to change password");
        setLoading(false);
        return;
      }

      toast.success("Your password has been changed successfully", { duration: 3000 });

      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setShowPasswordSection(false);
    } catch (error) {
      toast.error("Failed to change password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDateOnly = (dateString: string | null) => {
    if (!dateString) return "Not provided";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatGender = (gender: string | null) => {
    if (!gender) return "Not specified";
    return gender.charAt(0).toUpperCase() + gender.slice(1).replace(/-/g, " ");
  };

  if (isPending || isInitialLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 min-h-screen bg-gradient-to-br from-orange-200 via-white to-amber-100 flex items-center justify-center p-4 sm:p-8">
          <div className="bg-white/80 backdrop-blur-xl border border-gray-100 shadow-2xl rounded-3xl p-6 sm:p-10 max-w-4xl w-full">
            {/* Skeleton Loader */}
            <div className="animate-pulse">
              {/* Header Skeleton */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 sm:mb-10 border-b border-gray-200 pb-4 gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gray-200 rounded"></div>
                  <div>
                    <div className="h-6 sm:h-8 w-32 sm:w-48 bg-gray-200 rounded mb-2"></div>
                    <div className="h-3 sm:h-4 w-48 sm:w-64 bg-gray-200 rounded"></div>
                  </div>
                </div>
                <div className="h-10 w-full sm:w-32 bg-gray-200 rounded-xl"></div>
              </div>

              {/* Info Card Skeleton */}
              <div className="bg-gradient-to-br from-orange-50 to-white p-4 sm:p-6 rounded-2xl shadow-inner border border-gray-100 mb-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-6 h-6 bg-gray-200 rounded"></div>
                  <div className="h-5 sm:h-6 w-32 sm:w-48 bg-gray-200 rounded"></div>
                </div>
                <div className="h-3 sm:h-4 w-full bg-gray-200 rounded mb-6"></div>
                <div className="space-y-3">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="flex flex-col sm:flex-row gap-2 sm:gap-4">
                      <div className="h-4 w-full sm:w-1/3 bg-gray-200 rounded"></div>
                      <div className="h-4 w-full sm:w-2/3 bg-gray-200 rounded"></div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bookings Skeleton */}
              <div className="bg-gradient-to-br from-blue-50 to-white p-4 sm:p-6 rounded-2xl shadow-inner border border-gray-100 mb-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-6 h-6 bg-gray-200 rounded"></div>
                  <div className="h-5 sm:h-6 w-32 sm:w-48 bg-gray-200 rounded"></div>
                </div>
                <div className="space-y-4">
                  {[...Array(2)].map((_, i) => (
                    <div key={i} className="h-32 bg-gray-200 rounded-xl"></div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!session?.user || !userProfile) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="flex-1 min-h-screen bg-gradient-to-br from-orange-200 via-white to-amber-100 flex items-center justify-center p-4 sm:p-8">
        <div className="bg-white/80 backdrop-blur-xl border border-gray-100 shadow-2xl rounded-3xl p-6 sm:p-10 max-w-4xl w-full transition-all duration-500">
          {/* Header Section */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 sm:mb-10 border-b border-gray-200 pb-4 gap-4">
            <div className="flex items-center gap-3">
              <Shield className="text-orange-600 w-6 h-6 sm:w-8 sm:h-8 flex-shrink-0" />
              <div>
                <h2 className="text-2xl sm:text-4xl font-extrabold text-gray-800 tracking-tight">Profile Settings</h2>
                <p className="text-gray-500 mt-1 text-xs sm:text-sm">Manage your account information securely</p>
              </div>
            </div>
            <button 
              onClick={handleEditProfile}
              className="flex items-center justify-center gap-2 bg-gradient-to-r from-[#D4AF37] to-[#B8941F] text-[#000000] px-4 sm:px-5 py-2 rounded-xl hover:scale-105 hover:shadow-lg transition-transform cursor-pointer text-sm sm:text-base w-full sm:w-auto"
            >
              <Edit3 size={18} /> Edit Profile
            </button>
          </div>

          {/* Loyalty Points Section - UPDATED */}
          {loyaltyData && (
            <div className="bg-gradient-to-br from-purple-50 to-white p-4 sm:p-6 rounded-2xl shadow-inner border border-purple-100 mb-6">
              <div className="flex items-center gap-3 mb-3 sm:mb-5">
                <Crown className="text-purple-600 w-5 h-5 sm:w-6 sm:h-6" />
                <h3 className="text-xl sm:text-2xl font-semibold text-gray-800">My Loyalty Points</h3>
              </div>
              <p className="text-gray-500 mb-4 sm:mb-6 text-xs sm:text-sm">Earn 0.01 points for every Rs. 1 spent (only after payment is marked as "Paid")</p>

              {/* Available Points Display - Always Visible */}
              <div className="bg-gradient-to-br from-purple-100 to-pink-100 rounded-xl p-6 border border-purple-200 mb-4">
                <div className="flex items-center gap-2 mb-3">
                  <Gift className="h-6 w-6 text-purple-600" />
                  <p className="text-sm font-medium text-purple-800">Available Points</p>
                </div>
                <p className="text-5xl font-bold text-purple-600 mb-2">{loyaltyData.currentBalance.toFixed(2)}</p>
                <p className="text-sm text-purple-700">
                  Worth Rs. {loyaltyData.currentBalance.toFixed(2)}
                </p>
              </div>

              {/* View History Button */}
              <button
                onClick={() => setShowLoyaltyHistory(!showLoyaltyHistory)}
                className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl bg-white border border-purple-200 hover:bg-purple-50 transition-all cursor-pointer text-sm font-medium text-purple-700 mb-4"
              >
                {showLoyaltyHistory ? (
                  <>
                    <ChevronUp size={18} />
                    Hide Details
                  </>
                ) : (
                  <>
                    <ChevronDown size={18} />
                    View History & Details
                  </>
                )}
              </button>

              {/* Collapsible Content */}
              {showLoyaltyHistory && (
                <>
                  {/* Points Summary Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div className="bg-gradient-to-br from-green-100 to-teal-100 rounded-xl p-4 border border-green-200">
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingUp className="h-5 w-5 text-green-600" />
                        <p className="text-xs font-medium text-green-800">Total Earned</p>
                      </div>
                      <p className="text-3xl font-bold text-green-600">{loyaltyData.pointsEarned.toFixed(2)}</p>
                      <p className="text-xs text-green-700 mt-1">All-time points</p>
                    </div>

                    <div className="bg-gradient-to-br from-orange-100 to-amber-100 rounded-xl p-4 border border-orange-200">
                      <div className="flex items-center gap-2 mb-2">
                        <History className="h-5 w-5 text-orange-600" />
                        <p className="text-xs font-medium text-orange-800">Redeemed</p>
                      </div>
                      <p className="text-3xl font-bold text-orange-600">{loyaltyData.pointsRedeemed.toFixed(2)}</p>
                      <p className="text-xs text-orange-700 mt-1">Points used</p>
                    </div>
                  </div>

                  {/* Conversion Info */}
                  <div className="bg-white rounded-lg p-3 sm:p-4 border border-gray-200 mb-4">
                    <p className="text-sm text-gray-600 mb-1">
                      <strong>How it works:</strong>
                    </p>
                    <p className="text-xs sm:text-sm text-gray-600 mb-2">
                      💰 Earn 0.01 points for every Rs. 1 spent (Rs. 100 = 1 point)
                    </p>
                    <p className="text-xs sm:text-sm text-gray-600">
                      🎁 <strong>Redemption:</strong> 1 point = Rs. 1 discount (Min 10 points)
                    </p>
                    <p className="text-xs text-gray-500 mt-2">
                      Redeem your points at checkout for instant discounts on your orders!
                    </p>
                  </div>

                  {/* Points History Section */}
                  <div className="bg-white rounded-lg p-4 border border-purple-200">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                        <History className="h-5 w-5 text-purple-600" />
                        Points History
                      </h4>
                    </div>

                    {loadingTransactions ? (
                      <div className="text-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-purple-500 mx-auto" />
                        <p className="text-sm text-gray-500 mt-2">Loading transactions...</p>
                      </div>
                    ) : loyaltyTransactions.length === 0 ? (
                      <div className="text-center py-8">
                        <Gift className="h-12 w-12 mx-auto mb-3 opacity-30 text-purple-400" />
                        <p className="text-sm text-gray-500">No transaction history yet</p>
                        <p className="text-xs text-gray-400 mt-1">Start earning points by placing orders!</p>
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-[400px] overflow-y-auto">
                        {loyaltyTransactions.map((transaction) => (
                          <div
                            key={transaction.id}
                            className="border border-gray-200 rounded-lg p-3 hover:shadow-md transition-shadow"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  {transaction.orderId && (
                                    <div className="flex items-center gap-1 text-xs text-gray-600">
                                      <Package className="h-3 w-3" />
                                      <span className="font-mono">Order #{transaction.orderId}</span>
                                    </div>
                                  )}
                                </div>
                                <p className="text-sm text-gray-700 mb-1">{transaction.description}</p>
                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                  <Clock className="h-3 w-3" />
                                  <span>{formatTransactionDate(transaction.createdAt)}</span>
                                </div>
                                {transaction.orderAmount && (
                                  <p className="text-xs text-gray-500 mt-1">
                                    Order Amount: Rs. {transaction.orderAmount}
                                  </p>
                                )}
                              </div>
                              <div className="flex-shrink-0">
                                {transaction.type === 'earned' ? (
                                  <div className="flex items-center gap-1 text-green-600 font-bold">
                                    <ArrowUp className="h-4 w-4" />
                                    <span className="text-lg">+{Math.abs(transaction.points).toFixed(2)}</span>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-1 text-red-600 font-bold">
                                    <ArrowDown className="h-4 w-4" />
                                    <span className="text-lg">{transaction.points.toFixed(2)}</span>
                                  </div>
                                )}
                                <Badge 
                                  variant="outline" 
                                  className={`text-xs mt-1 ${
                                    transaction.type === 'earned' 
                                      ? 'bg-green-50 text-green-700 border-green-200' 
                                      : 'bg-red-50 text-red-700 border-red-200'
                                  }`}
                                >
                                  {transaction.type === 'earned' ? 'Earned' : 'Used'}
                                </Badge>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Info Card */}
          <div className="bg-gradient-to-br from-orange-50 to-white p-4 sm:p-6 rounded-2xl shadow-inner border border-gray-100 mb-6">
            <div className="flex items-center gap-3 mb-3 sm:mb-5">
              <Settings className="text-orange-600 w-5 h-5 sm:w-6 sm:h-6" />
              <h3 className="text-xl sm:text-2xl font-semibold text-gray-800">Account Information</h3>
            </div>
            <p className="text-gray-500 mb-4 sm:mb-6 text-xs sm:text-sm">Your personal details and account status</p>

            {/* Mobile-friendly layout - replacing table */}
            <div className="space-y-3 sm:hidden">
              <div className="bg-white rounded-lg p-3 border border-gray-200">
                <div className="text-xs font-medium text-gray-500 mb-1">User ID</div>
                <div className="text-sm text-gray-800 font-mono break-all">
                  {userProfile.userId || (
                    <span className="text-orange-600 flex items-center gap-1">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Generating...
                    </span>
                  )}
                </div>
              </div>
              <div className="bg-white rounded-lg p-3 border border-gray-200">
                <div className="text-xs font-medium text-gray-500 mb-1">Full Name</div>
                <div className="text-sm text-gray-800 flex items-center gap-2">
                  <User size={16} className="text-orange-500 flex-shrink-0" /> 
                  <span className="break-words">{userProfile.name}</span>
                </div>
              </div>
              <div className="bg-white rounded-lg p-3 border border-gray-200">
                <div className="text-xs font-medium text-gray-500 mb-1">Email Address</div>
                <div className="text-sm text-gray-800 flex items-center gap-2">
                  <Mail size={16} className="text-orange-500 flex-shrink-0" /> 
                  <span className="break-all">{userProfile.email}</span>
                </div>
              </div>
              <div className="bg-white rounded-lg p-3 border border-gray-200">
                <div className="text-xs font-medium text-gray-500 mb-1">Email Verified</div>
                <div className="flex items-center gap-2">
                  {userProfile.emailVerified ? (
                    <>
                      <CheckCircle size={18} className="text-green-500" />
                      <span className="text-sm text-green-600 font-semibold">Verified</span>
                    </>
                  ) : (
                    <>
                      <XCircle size={18} className="text-red-500" />
                      <span className="text-sm text-red-600 font-semibold">Not Verified</span>
                    </>
                  )}
                </div>
              </div>
              <div className="bg-white rounded-lg p-3 border border-gray-200">
                <div className="text-xs font-medium text-gray-500 mb-1">Gender</div>
                <div className="text-sm text-gray-800">{formatGender(userProfile.gender)}</div>
              </div>
              <div className="bg-white rounded-lg p-3 border border-gray-200">
                <div className="text-xs font-medium text-gray-500 mb-1">Date of Birth</div>
                <div className="text-sm text-gray-800 flex items-center gap-2">
                  <CalendarDays size={16} className="text-orange-500 flex-shrink-0" /> 
                  <span>{formatDateOnly(userProfile.dateOfBirth)}</span>
                </div>
              </div>
              <div className="bg-white rounded-lg p-3 border border-gray-200">
                <div className="text-xs font-medium text-gray-500 mb-1">Phone Number</div>
                <div className="text-sm text-gray-800 flex items-center gap-2">
                  <Phone size={16} className="text-orange-500 flex-shrink-0" /> 
                  <span className="break-all">{userProfile.phone || "Not provided"}</span>
                </div>
              </div>
              <div className="bg-white rounded-lg p-3 border border-gray-200">
                <div className="text-xs font-medium text-gray-500 mb-1">Location</div>
                <div className="text-sm text-gray-800 flex items-center gap-2">
                  <MapPin size={16} className="text-orange-500 flex-shrink-0" /> 
                  <span className="break-words">{userProfile.location || "Not provided"}</span>
                </div>
              </div>
              <div className="bg-white rounded-lg p-3 border border-gray-200">
                <div className="text-xs font-medium text-gray-500 mb-1">Account Created</div>
                <div className="text-sm text-gray-800 flex items-center gap-2">
                  <Calendar size={16} className="text-orange-500 flex-shrink-0" /> 
                  <span className="break-words">{formatDate(userProfile.createdAt)}</span>
                </div>
              </div>
              <div className="bg-white rounded-lg p-3 border border-gray-200">
                <div className="text-xs font-medium text-gray-500 mb-1">Last Updated</div>
                <div className="text-sm text-gray-800 flex items-center gap-2">
                  <Clock size={16} className="text-orange-500 flex-shrink-0" /> 
                  <span className="break-words">{formatDate(userProfile.updatedAt)}</span>
                </div>
              </div>
            </div>

            {/* Desktop table - hidden on mobile */}
            <div className="hidden sm:block overflow-hidden rounded-2xl border border-gray-200 shadow-sm">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gradient-to-r from-orange-100 to-orange-200 text-left">
                    <th className="py-4 px-6 font-semibold text-gray-700 w-1/3">Field</th>
                    <th className="py-4 px-6 font-semibold text-gray-700">Information</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b hover:bg-orange-50/70 transition-all">
                    <td className="py-3 px-6 font-medium text-gray-600">User ID</td>
                    <td className="py-3 px-6 text-gray-800 font-mono text-xs">
                      {userProfile.userId || (
                        <span className="text-orange-600 flex items-center gap-1">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Generating...
                        </span>
                      )}
                    </td>
                  </tr>
                  <tr className="border-b hover:bg-orange-50/70 transition-all">
                    <td className="py-3 px-6 font-medium text-gray-600">Full Name</td>
                    <td className="py-3 px-6 text-gray-800 flex items-center gap-2">
                      <User size={16} className="text-orange-500" /> {userProfile.name}
                    </td>
                  </tr>
                  <tr className="border-b hover:bg-orange-50/70 transition-all">
                    <td className="py-3 px-6 font-medium text-gray-600">Email Address</td>
                    <td className="py-3 px-6 text-gray-800 flex items-center gap-2">
                      <Mail size={16} className="text-orange-500" /> {userProfile.email}
                    </td>
                  </tr>
                  <tr className="border-b hover:bg-orange-50/70 transition-all">
                    <td className="py-3 px-6 font-medium text-gray-600">Email Verified</td>
                    <td className="py-3 px-6 flex items-center gap-2">
                      {userProfile.emailVerified ? (
                        <>
                          <CheckCircle size={18} className="text-green-500" />
                          <span className="text-green-600 font-semibold">Verified</span>
                        </>
                      ) : (
                        <>
                          <XCircle size={18} className="text-red-500" />
                          <span className="text-red-600 font-semibold">Not Verified</span>
                        </>
                      )}
                    </td>
                  </tr>
                  <tr className="border-b hover:bg-orange-50/70 transition-all">
                    <td className="py-3 px-6 font-medium text-gray-600">Gender</td>
                    <td className="py-3 px-6 text-gray-800">{formatGender(userProfile.gender)}</td>
                  </tr>
                  <tr className="border-b hover:bg-orange-50/70 transition-all">
                    <td className="py-3 px-6 font-medium text-gray-600">Date of Birth</td>
                    <td className="py-3 px-6 text-gray-800 flex items-center gap-2">
                      <CalendarDays size={16} className="text-orange-500" /> 
                      {formatDateOnly(userProfile.dateOfBirth)}
                    </td>
                  </tr>
                  <tr className="border-b hover:bg-orange-50/70 transition-all">
                    <td className="py-3 px-6 font-medium text-gray-600">Phone Number</td>
                    <td className="py-3 px-6 text-gray-800 flex items-center gap-2">
                      <Phone size={16} className="text-orange-500" /> 
                      {userProfile.phone || "Not provided"}
                    </td>
                  </tr>
                  <tr className="border-b hover:bg-orange-50/70 transition-all">
                    <td className="py-3 px-6 font-medium text-gray-600">Location</td>
                    <td className="py-3 px-6 text-gray-800 flex items-center gap-2">
                      <MapPin size={16} className="text-orange-500" /> 
                      {userProfile.location || "Not provided"}
                    </td>
                  </tr>
                  <tr className="border-b hover:bg-orange-50/70 transition-all">
                    <td className="py-3 px-6 font-medium text-gray-600">Account Created</td>
                    <td className="py-3 px-6 text-gray-800 flex items-center gap-2">
                      <Calendar size={16} className="text-orange-500" /> {formatDate(userProfile.createdAt)}
                    </td>
                  </tr>
                  <tr className="hover:bg-orange-50/70 transition-all">
                    <td className="py-3 px-6 font-medium text-gray-600">Last Updated</td>
                    <td className="py-3 px-6 text-gray-800 flex items-center gap-2">
                      <Clock size={16} className="text-orange-500" /> {formatDate(userProfile.updatedAt)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Table Bookings Section */}
          <div className="bg-gradient-to-br from-blue-50 to-white p-4 sm:p-6 rounded-2xl shadow-inner border border-gray-100 mb-6">
            <div className="flex items-center gap-3 mb-3 sm:mb-5">
              <CalendarDays className="text-blue-600 w-5 h-5 sm:w-6 sm:h-6" />
              <h3 className="text-xl sm:text-2xl font-semibold text-gray-800">Table Bookings</h3>
            </div>
            <p className="text-gray-500 mb-4 sm:mb-6 text-xs sm:text-sm">View and manage your table reservations</p>

            {bookingsLoading ? (
              <div className="text-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-orange-500 mx-auto" />
              </div>
            ) : bookings.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <CalendarDays className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p className="mb-4 text-sm sm:text-base">You don't have any table bookings yet</p>
                <Button
                  onClick={() => router.push("/book-table")}
                  className="bg-[#D4AF37] text-[#000000] hover:bg-[#B8941F] cursor-pointer w-full sm:w-auto"
                >
                  Book a Table
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {bookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="border border-gray-200 rounded-xl p-3 sm:p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex flex-col sm:flex-row items-start justify-between mb-3 gap-3">
                      <div className="flex items-center gap-3 w-full sm:w-auto">
                        <div className="p-2 bg-orange-100 rounded-lg flex-shrink-0">
                          <CalendarDays className="h-5 w-5 text-orange-600" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="font-semibold text-gray-800 text-sm sm:text-base">Booking #{booking.id}</h4>
                          <p className="text-xs sm:text-sm text-gray-500 break-words">
                            Created {formatDate(new Date(booking.createdAt).toISOString())}
                          </p>
                        </div>
                      </div>
                      <div className="w-full sm:w-auto">
                        {getBookingStatusBadge(booking.status)}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-sm">
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="h-4 w-4 text-orange-500 flex-shrink-0" />
                        <span className="break-words">{formatBookingDate(booking.bookingDate)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Clock className="h-4 w-4 text-orange-500 flex-shrink-0" />
                        <span>{formatBookingTime(booking.bookingTime)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Users className="h-4 w-4 text-orange-500 flex-shrink-0" />
                        <span>{booking.guests} Guest{booking.guests > 1 ? 's' : ''}</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Phone className="h-4 w-4 text-orange-500 flex-shrink-0" />
                        <span className="break-all">{booking.phone}</span>
                      </div>
                    </div>

                    {booking.notes && (
                      <div className="mt-3 p-3 bg-gray-50 rounded-lg text-xs sm:text-sm text-gray-600">
                        <strong>Special Requests:</strong> {booking.notes}
                      </div>
                    )}

                    {booking.status !== "cancelled" && (
                      <div className="mt-4 flex justify-end">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCancelBooking(booking.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 cursor-pointer w-full sm:w-auto text-sm"
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Cancel Booking
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Security Settings - Collapsible */}
          <div className="bg-gradient-to-br from-orange-50 to-white p-4 sm:p-6 rounded-2xl shadow-inner border border-gray-100 mb-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-3">
              <div className="flex items-center gap-3">
                <Shield className="text-orange-600 w-5 h-5 sm:w-6 sm:h-6" />
                <h3 className="text-xl sm:text-2xl font-semibold text-gray-800">Security Settings</h3>
              </div>
              <button
                onClick={() => setShowPasswordSection(!showPasswordSection)}
                className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 transition-all cursor-pointer text-sm w-full sm:w-auto"
              >
                {showPasswordSection ? (
                  <>
                    <ChevronUp size={18} />
                    Hide
                  </>
                ) : (
                  <>
                    <ChevronDown size={18} />
                    Change Password
                  </>
                )}
              </button>
            </div>
            
            {showPasswordSection && (
              <>
                <p className="text-gray-500 mb-4 sm:mb-6 text-xs sm:text-sm">Update your password to keep your account secure</p>
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div>
                    <Label htmlFor="currentPassword" className="text-sm">Current Password *</Label>
                    <div className="relative">
                      <Input
                        id="currentPassword"
                        type={showCurrentPassword ? "text" : "password"}
                        required
                        value={passwordData.currentPassword}
                        onChange={(e) =>
                          setPasswordData({ ...passwordData, currentPassword: e.target.value })
                        }
                        placeholder="Enter current password"
                        autoComplete="off"
                        className="text-sm"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-0 top-0 h-full px-3 hover:bg-transparent cursor-pointer"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      >
                        {showCurrentPassword ? (
                          <EyeOff className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <Eye className="h-4 w-4 text-muted-foreground" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="newPassword" className="text-sm">New Password *</Label>
                    <div className="relative">
                      <Input
                        id="newPassword"
                        type={showNewPassword ? "text" : "password"}
                        required
                        value={passwordData.newPassword}
                        onChange={(e) =>
                          setPasswordData({ ...passwordData, newPassword: e.target.value })
                        }
                        placeholder="Minimum 8 characters"
                        autoComplete="off"
                        className="text-sm"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-0 top-0 h-full px-3 hover:bg-transparent cursor-pointer"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                      >
                        {showNewPassword ? (
                          <EyeOff className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <Eye className="h-4 w-4 text-muted-foreground" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="confirmPassword" className="text-sm">Confirm New Password *</Label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        value={passwordData.confirmPassword}
                        onChange={(e) =>
                          setPasswordData({ ...passwordData, confirmPassword: e.target.value })
                        }
                        placeholder="Re-enter new password"
                        autoComplete="off"
                        className="text-sm"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-0 top-0 h-full px-3 hover:bg-transparent cursor-pointer"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <Eye className="h-4 w-4 text-muted-foreground" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-6 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B8941F] text-[#000000] font-semibold hover:scale-105 shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base w-full sm:w-auto"
                    >
                      {loading ? (
                        <span className="flex items-center justify-center">
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Updating...
                        </span>
                      ) : (
                        "Update Password"
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPasswordData({
                          currentPassword: "",
                          newPassword: "",
                          confirmPassword: "",
                        });
                        setShowPasswordSection(false);
                      }}
                      className="px-6 py-2 rounded-xl bg-gray-200 text-gray-700 font-medium hover:bg-gray-300 transition-all cursor-pointer text-sm sm:text-base w-full sm:w-auto"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>

          {/* Danger Zone */}
          <div className="bg-gradient-to-br from-red-50 to-white p-4 sm:p-6 rounded-2xl shadow-inner border border-red-200">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="text-red-600 w-5 h-5 sm:w-6 sm:h-6" />
              <h3 className="text-xl sm:text-2xl font-semibold text-red-600">Danger Zone</h3>
            </div>
            <p className="text-gray-500 mb-4 sm:mb-6 text-xs sm:text-sm">Permanently delete your account and all associated data</p>
            <button
              onClick={() => setShowDeleteDialog(true)}
              className="px-6 py-2 rounded-xl bg-red-600 text-white font-semibold hover:scale-105 hover:bg-red-700 shadow-md transition-all cursor-pointer text-sm sm:text-base w-full sm:w-auto"
            >
              <Trash2 className="inline mr-2 h-4 w-4" />
              Delete Account
            </button>
          </div>
        </div>
      </div>

      {/* Edit Profile Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl">Edit Profile</DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              Update your profile information. Fields marked with * are required.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="edit-phone" className="text-sm">Phone Number</Label>
              <Input
                id="edit-phone"
                value={editData.phone}
                onChange={(e) => setEditData({ ...editData, phone: e.target.value })}
                placeholder="+977 9812345678"
                className="text-sm"
              />
            </div>
            <div>
              <Label htmlFor="edit-location" className="text-sm">Location</Label>
              <Input
                id="edit-location"
                value={editData.location}
                onChange={(e) => setEditData({ ...editData, location: e.target.value })}
                placeholder="e.g., Devinagar-11, Butwal"
                className="text-sm"
              />
            </div>
            <div>
              <Label htmlFor="edit-dateOfBirth" className="text-sm">Date of Birth</Label>
              <Input
                id="edit-dateOfBirth"
                type="date"
                value={editData.dateOfBirth}
                onChange={(e) => setEditData({ ...editData, dateOfBirth: e.target.value })}
                max={new Date().toISOString().split("T")[0]}
                className="text-sm"
              />
            </div>
            <div>
              <Label htmlFor="edit-gender" className="text-sm">
                Gender {userProfile?.genderUpdated && "(Cannot be changed)"}
              </Label>
              <Select
                value={editData.gender}
                onValueChange={(value) => setEditData({ ...editData, gender: value })}
                disabled={userProfile?.genderUpdated}
              >
                <SelectTrigger id="edit-gender" className="text-sm">
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                  <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                </SelectContent>
              </Select>
              {userProfile?.genderUpdated && (
                <p className="text-xs text-muted-foreground mt-1">
                  Gender can only be updated once
                </p>
              )}
            </div>
            <div className="text-xs sm:text-sm text-muted-foreground bg-orange-50 p-3 rounded-md">
              <strong>Note:</strong> Name, Email, User ID, and account dates cannot be changed.
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setShowEditDialog(false)}
              className="cursor-pointer w-full sm:w-auto text-sm"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveProfile}
              disabled={loading}
              className="bg-[#D4AF37] text-[#000000] hover:bg-[#B8941F] cursor-pointer w-full sm:w-auto text-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Account Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-red-600 text-lg sm:text-xl">Delete Account</DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              Please tell us why you want to delete your account
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="delete-reason" className="text-sm">Reason for deletion *</Label>
            <Textarea
              id="delete-reason"
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              placeholder="Tell us why you're leaving..."
              rows={4}
              className="mt-2 text-sm"
            />
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteDialog(false);
                setDeleteReason("");
              }}
              className="cursor-pointer w-full sm:w-auto text-sm"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setShowDeleteDialog(false);
                setShowDeleteWarning(true);
              }}
              disabled={!deleteReason.trim()}
              className="cursor-pointer w-full sm:w-auto text-sm"
            >
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Warning Dialog */}
      <Dialog open={showDeleteWarning} onOpenChange={setShowDeleteWarning}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-3 text-red-600">
              <AlertTriangle className="h-5 w-5 sm:h-6 sm:w-6" />
              <DialogTitle className="text-lg sm:text-xl">Final Warning</DialogTitle>
            </div>
            <DialogDescription className="pt-4 text-xs sm:text-sm">
              <div className="space-y-3">
                <p className="font-semibold text-foreground">
                  Are you absolutely sure you want to delete your account?
                </p>
                <ul className="list-disc list-inside space-y-2 text-xs sm:text-sm">
                  <li>Your account will be deactivated immediately</li>
                  <li>You will be logged out and cannot log back in</li>
                  <li>Your data will be kept for record purposes</li>
                  <li>You can create a new account anytime with the same email</li>
                </ul>
                <p className="text-red-600 font-semibold pt-2">
                  This action cannot be undone!
                </p>
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteWarning(false);
                setDeleteReason("");
              }}
              className="cursor-pointer w-full sm:w-auto text-sm"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAccount}
              disabled={loading}
              className="cursor-pointer w-full sm:w-auto text-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete My Account
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
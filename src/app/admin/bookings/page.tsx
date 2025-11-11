"use client";

import { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  CalendarDays, 
  Clock, 
  Users, 
  Phone, 
  Mail, 
  CheckCircle, 
  XCircle, 
  Search,
  Filter,
  Loader2,
  User,
  MessageSquare
} from "lucide-react";
import { Cloud9LoaderInline } from "@/components/ui/Cloud9Loader";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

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
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
  } | null;
}

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filteredBookings, setFilteredBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);

  useEffect(() => {
    fetchBookings();
    
    // Poll for new bookings every 10 seconds
    const interval = setInterval(() => {
      fetchBookings();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    filterBookings();
  }, [bookings, searchTerm, statusFilter]);

  const fetchBookings = async () => {
    try {
      const token = localStorage.getItem("bearer_token");
      const url = statusFilter !== "all" 
        ? `/api/admin/bookings?status=${statusFilter}`
        : "/api/admin/bookings";
      
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setBookings(data);
      } else {
        toast.error("Failed to load bookings");
      }
    } catch (error) {
      console.error("Error fetching bookings:", error);
      toast.error("Failed to load bookings");
    } finally {
      setLoading(false);
    }
  };

  const filterBookings = () => {
    let filtered = [...bookings];

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(b => b.status === statusFilter);
    }

    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(b =>
        b.name.toLowerCase().includes(term) ||
        b.email.toLowerCase().includes(term) ||
        b.phone.includes(term) ||
        b.id.toString().includes(term)
      );
    }

    setFilteredBookings(filtered);
  };

  const handleConfirmBooking = async (bookingId: number) => {
    setActionLoading(bookingId);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/admin/bookings/${bookingId}/confirm`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        toast.success("Booking confirmed successfully!");
        fetchBookings();
        setShowDetailsDialog(false);
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to confirm booking");
      }
    } catch (error) {
      console.error("Error confirming booking:", error);
      toast.error("Failed to confirm booking");
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectBooking = async (bookingId: number) => {
    if (!confirm("Are you sure you want to reject this booking?")) {
      return;
    }

    setActionLoading(bookingId);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/admin/bookings/${bookingId}/reject`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        toast.success("Booking rejected successfully");
        fetchBookings();
        setShowDetailsDialog(false);
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to reject booking");
      }
    } catch (error) {
      console.error("Error rejecting booking:", error);
      toast.error("Failed to reject booking");
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusBadge = (status: string) => {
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

  const formatCreatedAt = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const viewBookingDetails = (booking: Booking) => {
    setSelectedBooking(booking);
    setShowDetailsDialog(true);
  };

  const getStatsForStatus = (status: string) => {
    return bookings.filter(b => b.status === status).length;
  };

  if (loading) {
    return (
      <AdminLayout>
        <Cloud9LoaderInline message="Loading bookings..." />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-primary">Table Bookings</h1>
            <p className="text-muted-foreground mt-1">
              Manage and confirm table reservations
            </p>
          </div>
          {getStatsForStatus("pending") > 0 && (
            <Badge className="bg-orange-500 text-white text-lg px-4 py-2 animate-pulse">
              {getStatsForStatus("pending")} Pending Request{getStatsForStatus("pending") > 1 ? 's' : ''}
            </Badge>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-4">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Bookings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{bookings.length}</div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow border-l-4 border-l-yellow-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Clock className="h-4 w-4 text-yellow-500" />
                Pending
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-600">{getStatsForStatus("pending")}</div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow border-l-4 border-l-green-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                Confirmed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{getStatsForStatus("confirmed")}</div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow border-l-4 border-l-red-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <XCircle className="h-4 w-4 text-red-500" />
                Cancelled
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">{getStatsForStatus("cancelled")}</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, email, phone, or booking ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="w-full md:w-48">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bookings List */}
        <Card>
          <CardHeader>
            <CardTitle>
              {filteredBookings.length} Booking{filteredBookings.length !== 1 ? 's' : ''} Found
            </CardTitle>
          </CardHeader>
          <CardContent>
            {filteredBookings.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <CalendarDays className="h-16 w-16 mx-auto mb-4 opacity-30" />
                <p className="text-lg">No bookings found</p>
                <p className="text-sm mt-2">Try adjusting your search or filter criteria</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => viewBookingDetails(booking)}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-orange-100 rounded-lg">
                          <CalendarDays className="h-6 w-6 text-orange-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg">Booking #{booking.id}</h3>
                          <p className="text-sm text-muted-foreground">
                            Created {formatCreatedAt(booking.createdAt)}
                          </p>
                        </div>
                      </div>
                      {getStatusBadge(booking.status)}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                      <div className="flex items-center gap-2 text-sm">
                        <User className="h-4 w-4 text-orange-500" />
                        <span className="font-medium">{booking.name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="h-4 w-4 text-orange-500" />
                        <span>{booking.email}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-4 w-4 text-orange-500" />
                        <span>{booking.phone}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <CalendarDays className="h-4 w-4 text-blue-500" />
                        <span>{formatBookingDate(booking.bookingDate)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <Clock className="h-4 w-4 text-blue-500" />
                        <span>{formatBookingTime(booking.bookingTime)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <Users className="h-4 w-4 text-blue-500" />
                        <span>{booking.guests} Guest{booking.guests > 1 ? 's' : ''}</span>
                      </div>
                    </div>

                    {booking.notes && (
                      <div className="mb-3 p-3 bg-gray-50 rounded-lg text-sm">
                        <div className="flex items-start gap-2">
                          <MessageSquare className="h-4 w-4 text-gray-500 mt-0.5 flex-shrink-0" />
                          <div>
                            <strong className="text-gray-700">Special Requests:</strong>
                            <p className="text-gray-600 mt-1">{booking.notes}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {booking.status === "pending" && (
                      <div className="flex gap-2 mt-4" onClick={(e) => e.stopPropagation()}>
                        <Button
                          onClick={() => handleConfirmBooking(booking.id)}
                          disabled={actionLoading === booking.id}
                          className="flex-1 bg-green-600 hover:bg-green-700 cursor-pointer"
                        >
                          {actionLoading === booking.id ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Confirming...
                            </>
                          ) : (
                            <>
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Confirm Booking
                            </>
                          )}
                        </Button>
                        <Button
                          variant="destructive"
                          onClick={() => handleRejectBooking(booking.id)}
                          disabled={actionLoading === booking.id}
                          className="flex-1 cursor-pointer"
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Booking Details Dialog */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-orange-500" />
              Booking #{selectedBooking?.id} Details
            </DialogTitle>
            <DialogDescription>
              Complete information about this table reservation
            </DialogDescription>
          </DialogHeader>
          
          {selectedBooking && (
            <div className="space-y-6">
              {/* Status */}
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <span className="font-medium">Status:</span>
                {getStatusBadge(selectedBooking.status)}
              </div>

              {/* Customer Info */}
              <div className="space-y-3">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <User className="h-5 w-5 text-orange-500" />
                  Customer Information
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Name:</span>
                    <p className="font-medium mt-1">{selectedBooking.name}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Email:</span>
                    <p className="font-medium mt-1">{selectedBooking.email}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Phone:</span>
                    <p className="font-medium mt-1">{selectedBooking.phone}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">User ID:</span>
                    <p className="font-mono text-xs mt-1">{selectedBooking.userId}</p>
                  </div>
                </div>
              </div>

              {/* Booking Details */}
              <div className="space-y-3">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <CalendarDays className="h-5 w-5 text-orange-500" />
                  Reservation Details
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Date:</span>
                    <p className="font-medium mt-1">{formatBookingDate(selectedBooking.bookingDate)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Time:</span>
                    <p className="font-medium mt-1">{formatBookingTime(selectedBooking.bookingTime)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Number of Guests:</span>
                    <p className="font-medium mt-1">{selectedBooking.guests} Guest{selectedBooking.guests > 1 ? 's' : ''}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Created:</span>
                    <p className="font-medium mt-1">{formatCreatedAt(selectedBooking.createdAt)}</p>
                  </div>
                </div>
              </div>

              {/* Special Requests */}
              {selectedBooking.notes && (
                <div className="space-y-3">
                  <h3 className="font-semibold text-lg flex items-center gap-2">
                    <MessageSquare className="h-5 w-5 text-orange-500" />
                    Special Requests
                  </h3>
                  <div className="p-4 bg-gray-50 rounded-lg text-sm">
                    {selectedBooking.notes}
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            {selectedBooking?.status === "pending" && (
              <div className="flex gap-2 w-full">
                <Button
                  onClick={() => handleConfirmBooking(selectedBooking.id)}
                  disabled={actionLoading === selectedBooking.id}
                  className="flex-1 bg-green-600 hover:bg-green-700 cursor-pointer"
                >
                  {actionLoading === selectedBooking.id ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Confirming...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Confirm Booking
                    </>
                  )}
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => handleRejectBooking(selectedBooking.id)}
                  disabled={actionLoading === selectedBooking.id}
                  className="flex-1 cursor-pointer"
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Reject
                </Button>
              </div>
            )}
            <Button
              variant="outline"
              onClick={() => setShowDetailsDialog(false)}
              className="cursor-pointer"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

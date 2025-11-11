"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarIcon, Clock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

export function BookTableSection() {
  const router = useRouter();
  const { data: session } = useSession();
  const [date, setDate] = useState<Date>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    guests: "",
    time: "",
    notes: "",
  });

  // Auto-fill user data from session
  useEffect(() => {
    if (session?.user) {
      setFormData((prev) => ({
        ...prev,
        name: session.user.name || prev.name,
        email: session.user.email || prev.email,
        phone: session.user.phone || prev.phone,
      }));
    }
  }, [session]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Check authentication
    if (!session?.user) {
      toast.error("Please login to book a table");
      router.push(`/login?redirect=${encodeURIComponent("/#book-table")}`);
      return;
    }

    if (!date) {
      toast.error("Please select a date");
      return;
    }

    // Validate phone number format
    if (!formData.phone.match(/^\+977\d{10}$/)) {
      toast.error("Phone number must be exactly 10 digits after +977");
      return;
    }

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          bookingDate: format(date, "yyyy-MM-dd"),
          bookingTime: formData.time,
          guests: parseInt(formData.guests),
          notes: formData.notes || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.code === "DUPLICATE_BOOKING") {
          toast.error("You already have a booking for this date. Please choose a different date or cancel your existing booking.");
        } else {
          toast.error(data.error || "Failed to create booking");
        }
        return;
      }

      toast.success("Table reserved successfully! We'll confirm your booking soon.");
      
      // Reset form
      setFormData({
        name: session.user.name || "",
        email: session.user.email || "",
        phone: session.user.phone || "",
        guests: "",
        time: "",
        notes: "",
      });
      setDate(undefined);
      
      // Redirect to profile/bookings after 2 seconds
      setTimeout(() => {
        router.push("/profile");
      }, 2000);
    } catch (error) {
      console.error("Booking error:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="book-table" className="py-16 bg-gradient-to-br from-[#D4AF37]/10 via-white to-[#D4AF37]/10">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4 text-[#000000]">Book a Table</h2>
          <p className="text-lg text-muted-foreground">
            Reserve your spot for an unforgettable dining experience
          </p>
        </div>

        <div className="max-w-3xl mx-auto">
          <Card className="border-[#D4AF37]/30">
            <CardHeader>
              <CardTitle>Reservation Details</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="booking-name">Full Name *</Label>
                    <Input
                      id="booking-name"
                      required
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder="Enter your name"
                      className="border-[#D4AF37]/30 focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <Label htmlFor="booking-email">Email *</Label>
                    <Input
                      id="booking-email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      placeholder="your.email@example.com"
                      className="border-[#D4AF37]/30 focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="booking-phone">Phone Number *</Label>
                    <Input
                      id="booking-phone"
                      type="tel"
                      required
                      maxLength={14}
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      placeholder="+97798XXXXXXXX"
                      className="border-[#D4AF37]/30 focus:border-[#D4AF37]"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Must be exactly 10 digits after +977</p>
                  </div>
                  <div>
                    <Label htmlFor="booking-guests">Number of Guests *</Label>
                    <Select
                      value={formData.guests}
                      onValueChange={(value) =>
                        setFormData({ ...formData, guests: value })
                      }
                      required
                    >
                      <SelectTrigger className="border-[#D4AF37]/30 focus:border-[#D4AF37]">
                        <SelectValue placeholder="Select guests" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 Guest</SelectItem>
                        <SelectItem value="2">2 Guests</SelectItem>
                        <SelectItem value="3">3 Guests</SelectItem>
                        <SelectItem value="4">4 Guests</SelectItem>
                        <SelectItem value="5">5 Guests</SelectItem>
                        <SelectItem value="6">6 Guests</SelectItem>
                        <SelectItem value="7">7+ Guests</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Date *</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full justify-start text-left font-normal border-[#D4AF37]/30"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {date ? format(date, "PPP") : "Pick a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={date}
                          onSelect={setDate}
                          disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div>
                    <Label htmlFor="booking-time">Time *</Label>
                    <Select
                      value={formData.time}
                      onValueChange={(value) =>
                        setFormData({ ...formData, time: value })
                      }
                      required
                    >
                      <SelectTrigger className="border-[#D4AF37]/30 focus:border-[#D4AF37]">
                        <SelectValue placeholder="Select time" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10:00">10:00 AM</SelectItem>
                        <SelectItem value="11:00">11:00 AM</SelectItem>
                        <SelectItem value="12:00">12:00 PM</SelectItem>
                        <SelectItem value="13:00">1:00 PM</SelectItem>
                        <SelectItem value="14:00">2:00 PM</SelectItem>
                        <SelectItem value="15:00">3:00 PM</SelectItem>
                        <SelectItem value="16:00">4:00 PM</SelectItem>
                        <SelectItem value="17:00">5:00 PM</SelectItem>
                        <SelectItem value="18:00">6:00 PM</SelectItem>
                        <SelectItem value="19:00">7:00 PM</SelectItem>
                        <SelectItem value="20:00">8:00 PM</SelectItem>
                        <SelectItem value="21:00">9:00 PM</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="booking-notes">Special Requests (Optional)</Label>
                  <Textarea
                    id="booking-notes"
                    value={formData.notes}
                    onChange={(e) =>
                      setFormData({ ...formData, notes: e.target.value })
                    }
                    placeholder="Any special requests or dietary requirements?"
                    rows={4}
                    className="border-[#D4AF37]/30 focus:border-[#D4AF37]"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-[#D4AF37] text-[#000000] hover:bg-[#B8941F] text-lg py-6 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Reserving...
                    </>
                  ) : (
                    "Reserve Table"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="mt-6 text-center text-muted-foreground">
            <p>
              <Clock className="inline h-4 w-4 mr-1" />
              Reservations are held for 15 minutes past the booking time
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

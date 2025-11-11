"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Loader2, Plus, MapPin, ArrowLeft, Truck, UtensilsCrossed, Banknote, Wallet, Check, Gift, Tag, Crown, X } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";

interface Address {
  id: number;
  locationStreet: string;
  landmark: string;
  path: string;
  houseNumber: string | null;
  phone: string;
  isDefault: boolean;
  latitude: number | null;
  longitude: number | null;
}

interface CartItem {
  id: number;
  menuItemId: number;
  quantity: number;
  comment: string | null;
  menuItem: {
    name: string;
    price: number;
  };
}

interface Offer {
  id: number;
  code: string;
  title: string;
  type: string;
  value: number;
  minOrder: number;
}

interface LoyaltyData {
  currentBalance: number;
  conversionRate: number;
  redemptionValue: number;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showAddressDialog, setShowAddressDialog] = useState(false);
  
  const [orderType, setOrderType] = useState<"delivery" | "dine-in">("delivery");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "esewa" | "khalti">("cash");
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [phone, setPhone] = useState("");
  const [alternatePhone, setAlternatePhone] = useState("");
  const [notes, setNotes] = useState("");
  
  const [newAddress, setNewAddress] = useState({
    locationStreet: "",
    landmark: "",
    path: "",
    houseNumber: "",
  });

  // New state for offers and loyalty
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loyaltyData, setLoyaltyData] = useState<LoyaltyData | null>(null);
  const [promoCode, setPromoCode] = useState("");
  const [appliedOffer, setAppliedOffer] = useState<{ id: number; code: string; discount: number } | null>(null);
  const [validatingPromo, setValidatingPromo] = useState(false);
  const [loyaltyPointsToRedeem, setLoyaltyPointsToRedeem] = useState(0);
  const [loyaltyDiscount, setLoyaltyDiscount] = useState(0);

  // Reset address form when dialog closes
  const handleDialogChange = (open: boolean) => {
    setShowAddressDialog(open);
    if (!open) {
      // Reset form when dialog closes
      setNewAddress({
        locationStreet: "",
        landmark: "",
        path: "",
        houseNumber: "",
      });
    }
  };

  useEffect(() => {
    if (!isPending) {
      if (!session?.user) {
        router.push("/login?redirect=/checkout");
      } else {
        fetchData();
      }
    }
  }, [session, isPending, router]);

  const fetchData = async () => {
    if (!session?.user?.id) return;

    try {
      const token = localStorage.getItem("bearer_token");
      
      // Fetch cart items
      const cartRes = await fetch(`/api/cart?userId=${session.user.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!cartRes.ok) throw new Error("Failed to fetch cart");
      const cartData = await cartRes.json();
      
      if (cartData.length === 0) {
        router.push("/cart");
        return;
      }
      
      setCartItems(cartData);

      // Fetch saved addresses
      const addressRes = await fetch(`/api/addresses?userId=${session.user.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (addressRes.ok) {
        const addressData = await addressRes.json();
        setAddresses(addressData);
        
        const defaultAddr = addressData.find((a: Address) => a.isDefault);
        if (defaultAddr) {
          setSelectedAddressId(defaultAddr.id);
          setPhone(defaultAddr.phone);
        } else if (addressData.length > 0) {
          setSelectedAddressId(addressData[0].id);
          setPhone(addressData[0].phone);
        }
      }

      if (!phone) {
        const profileRes = await fetch(`/api/user/profile?userId=${session.user.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (profileRes.ok) {
          const profileData = await profileRes.json();
          if (profileData.phone) {
            setPhone(profileData.phone);
          }
        }
      }
      
      // Fetch active offers
      const offersRes = await fetch("/api/offers");
      if (offersRes.ok) {
        const offersData = await offersRes.json();
        setOffers(offersData);
      }
      
      // Fetch loyalty data
      const loyaltyRes = await fetch("/api/loyalty/balance", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (loyaltyRes.ok) {
        const loyaltyDataRes = await loyaltyRes.json();
        setLoyaltyData(loyaltyDataRes);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load checkout data");
    } finally {
      setLoading(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!session?.user?.id) {
      toast.error("Please log in to add an address");
      return;
    }

    // Check if user already has 10 addresses
    if (addresses.length >= 10) {
      toast.error("Maximum 10 addresses allowed");
      return;
    }

    // Validate required fields
    if (!newAddress.locationStreet.trim() || !newAddress.landmark.trim() || !newAddress.path.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    // Get phone from the main contact field
    const addressPhone = phone.trim() || session.user.phone || "";
    
    if (!addressPhone) {
      toast.error("Please enter your phone number in the Contact Information section first");
      return;
    }

    try {
      const token = localStorage.getItem("bearer_token");
      if (!token) {
        toast.error("Authentication required. Please log in again.");
        router.push("/login?redirect=/checkout");
        return;
      }

      const response = await fetch("/api/addresses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...newAddress,
          latitude: null,
          longitude: null,
          phone: addressPhone,
          isDefault: addresses.length === 0,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to add address");
      }

      const savedAddress = await response.json();
      setAddresses([...addresses, savedAddress]);
      setSelectedAddressId(savedAddress.id);
      setShowAddressDialog(false);
      
      toast.success("Address saved successfully");
    } catch (error: any) {
      console.error("Error adding address:", error);
      toast.error(error.message || "Failed to save address. Please try again.");
    }
  };

  const handleApplyPromoCode = async () => {
    if (!promoCode.trim()) {
      toast.error("Please enter a promo code");
      return;
    }

    const subtotal = calculateSubtotal();
    setValidatingPromo(true);

    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch("/api/offers/validate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          code: promoCode.toUpperCase(),
          orderTotal: subtotal,
        }),
      });

      const data = await response.json();

      if (data.valid) {
        setAppliedOffer({
          id: data.offer.id,
          code: data.offer.code,
          discount: data.discount,
        });
        toast.success(`Promo code applied! You saved Rs. ${data.discount}`);
      } else {
        toast.error(data.error || "Invalid promo code");
      }
    } catch (error) {
      console.error("Error validating promo:", error);
      toast.error("Failed to validate promo code");
    } finally {
      setValidatingPromo(false);
    }
  };

  const handleRemovePromoCode = () => {
    setAppliedOffer(null);
    setPromoCode("");
    toast.success("Promo code removed");
  };

  const handleRedeemLoyaltyPoints = async () => {
    if (!loyaltyData || loyaltyPointsToRedeem <= 0) {
      toast.error("Please enter points to redeem");
      return;
    }

    if (loyaltyPointsToRedeem > loyaltyData.currentBalance) {
      toast.error("Insufficient loyalty points");
      return;
    }

    // Simple 1:1 conversion - 1 point = Rs 1
    const discount = loyaltyPointsToRedeem;
    
    // Validate that discount doesn't exceed total
    const subtotal = calculateSubtotal();
    const deliveryFee = orderType === "delivery" ? (subtotal >= 500 ? 0 : 50) : 0;
    const offerDiscount = appliedOffer?.discount || 0;
    const maxDiscount = subtotal + deliveryFee - offerDiscount;
    
    if (discount > maxDiscount) {
      toast.error(`You can only redeem up to ${Math.floor(maxDiscount)} points for this order`);
      return;
    }
    
    setLoyaltyDiscount(discount);
    toast.success(`${loyaltyPointsToRedeem} points applied! You saved Rs. ${discount}`);
  };

  const handleRemoveLoyaltyPoints = () => {
    setLoyaltyPointsToRedeem(0);
    setLoyaltyDiscount(0);
    toast.success("Loyalty points removed");
  };

  const calculateSubtotal = () => {
    return cartItems.reduce(
      (sum, item) => sum + item.menuItem.price * item.quantity,
      0
    );
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const deliveryFee = orderType === "delivery" ? (subtotal >= 500 ? 0 : 50) : 0;
    const offerDiscount = appliedOffer?.discount || 0;
    const loyaltyDiscountAmount = loyaltyDiscount;
    
    return Math.max(0, subtotal + deliveryFee - offerDiscount - loyaltyDiscountAmount);
  };

  const handleConfirmOrder = async () => {
    if (!session?.user?.id) return;

    // Validation
    if (orderType === "delivery" && !selectedAddressId) {
      toast.error("Please select or add a delivery address");
      return;
    }

    if (!phone.trim()) {
      toast.error("Please enter your phone number");
      return;
    }

    // Updated validation: 10-digit number only (no +977)
    const phoneRegex = /^\d{10}$/;
    if (!phoneRegex.test(phone.trim())) {
      toast.error("Enter a valid 10-digit mobile number");
      return;
    }

    // Alternate phone is optional, but if provided, must be valid 10-digit
    if (alternatePhone.trim() !== "") {
      if (!phoneRegex.test(alternatePhone.trim())) {
        toast.error("Alternate phone must be a valid 10-digit mobile number");
        return;
      }
    }

    // Check if payment method is available
    if (paymentMethod === "esewa" || paymentMethod === "khalti") {
      toast.error("This payment method is not yet available. Please select Cash on Delivery.");
      return;
    }

    setSubmitting(true);

    try {
      const token = localStorage.getItem("bearer_token");
      const selectedAddress = addresses.find((a) => a.id === selectedAddressId);
      
      const deliveryAddress = orderType === "dine-in" 
        ? "Dine-in at Cloud 9 Cafe"
        : selectedAddress 
          ? `${selectedAddress.locationStreet}, ${selectedAddress.landmark}, ${selectedAddress.path}${selectedAddress.houseNumber ? `, House: ${selectedAddress.houseNumber}` : ""}`
          : "Delivery address not specified";

      const orderData = {
        userId: session.user.id,
        items: cartItems.map((item) => ({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          price: item.menuItem.price,
          comment: item.comment,
        })),
        totalAmount: calculateTotal(),
        deliveryAddress,
        phone: phone.trim(),
        alternatePhone: alternatePhone.trim() || null,
        notes: notes.trim() || null,
        orderType,
        paymentMethod,
        offerId: appliedOffer?.id || null,
        loyaltyPointsRedeemed: loyaltyPointsToRedeem || null,
      };

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(orderData),
      });

      const result = await response.json();

      if (!response.ok) {
        const errorMessage = result.error || "Failed to place order. Please try again.";
        throw new Error(errorMessage);
      }

      const clearResponse = await fetch(`/api/cart/clear?userId=${session.user.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!clearResponse.ok) {
        console.error("Failed to clear cart after order placement");
      }

      window.dispatchEvent(new Event("cartUpdated"));

      toast.success(`Order #${result.order.id} placed successfully!`);
      router.push(`/orders/${result.order.id}`);
    } catch (error) {
      console.error("Error placing order:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to place order. Please try again.";
      toast.error(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  if (isPending || loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
        </div>
        <Footer />
      </div>
    );
  }

  const subtotal = calculateSubtotal();
  const deliveryFee = orderType === "delivery" ? (subtotal >= 500 ? 0 : 50) : 0;
  const total = calculateTotal();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="flex-1 py-12">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="mb-6">
            <Button
              variant="ghost"
              onClick={() => router.push("/cart")}
              className="cursor-pointer"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Cart
            </Button>
          </div>

          <h1 className="text-3xl md:text-4xl font-bold mb-8">Checkout</h1>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Checkout Form */}
            <div className="lg:col-span-2 space-y-6">
              {/* Order Type with Icons */}
              <Card>
                <CardHeader>
                  <CardTitle>Order Type</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-4">
                    <button
                      onClick={() => setOrderType("delivery")}
                      className={`flex-1 flex items-center justify-center gap-3 p-4 rounded-lg border-2 transition-all cursor-pointer ${
                        orderType === "delivery"
                          ? "border-[#D4AF37] bg-[#D4AF37]/10 text-[#D4AF37]"
                          : "border-gray-200 hover:border-[#D4AF37]/50"
                      }`}
                    >
                      <Truck className="h-5 w-5" />
                      <span className="font-medium">Delivery</span>
                      {orderType === "delivery" && (
                        <Check className="h-5 w-5 text-green-600 ml-auto" />
                      )}
                    </button>
                    <button
                      onClick={() => setOrderType("dine-in")}
                      className={`flex-1 flex items-center justify-center gap-3 p-4 rounded-lg border-2 transition-all cursor-pointer ${
                        orderType === "dine-in"
                          ? "border-[#D4AF37] bg-[#D4AF37]/10 text-[#D4AF37]"
                          : "border-gray-200 hover:border-[#D4AF37]/50"
                      }`}
                    >
                      <UtensilsCrossed className="h-5 w-5" />
                      <span className="font-medium">Dine-in</span>
                      {orderType === "dine-in" && (
                        <Check className="h-5 w-5 text-green-600 ml-auto" />
                      )}
                    </button>
                  </div>
                </CardContent>
              </Card>

              {/* Delivery Address (only for delivery) */}
              {orderType === "delivery" && (
                <Card>
                  <CardHeader>
                    <div className="flex justify-between items-center">
                      <CardTitle>Delivery Address</CardTitle>
                      <Dialog open={showAddressDialog} onOpenChange={handleDialogChange}>
                        <DialogTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="cursor-pointer border-[#D4AF37]/30 hover:bg-[#D4AF37]/10"
                            disabled={addresses.length >= 10}
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Add Address
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle>Add New Address</DialogTitle>
                          </DialogHeader>
                          <form onSubmit={handleAddAddress} className="space-y-4">
                            {/* Manual Address Input Fields */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <Label htmlFor="locationStreet">Street/Road *</Label>
                                <Input
                                  id="locationStreet"
                                  required
                                  value={newAddress.locationStreet}
                                  onChange={(e) =>
                                    setNewAddress({ ...newAddress, locationStreet: e.target.value })
                                  }
                                  placeholder="e.g., Main Road"
                                />
                              </div>
                              <div>
                                <Label htmlFor="landmark">Landmark *</Label>
                                <Input
                                  id="landmark"
                                  required
                                  value={newAddress.landmark}
                                  onChange={(e) =>
                                    setNewAddress({ ...newAddress, landmark: e.target.value })
                                  }
                                  placeholder="e.g., Near City Mall"
                                />
                              </div>
                              <div>
                                <Label htmlFor="path">Area/Path *</Label>
                                <Input
                                  id="path"
                                  required
                                  value={newAddress.path}
                                  onChange={(e) =>
                                    setNewAddress({ ...newAddress, path: e.target.value })
                                  }
                                  placeholder="e.g., Devinagar"
                                />
                              </div>
                              <div>
                                <Label htmlFor="houseNumber">House Number (Optional)</Label>
                                <Input
                                  id="houseNumber"
                                  value={newAddress.houseNumber}
                                  onChange={(e) =>
                                    setNewAddress({ ...newAddress, houseNumber: e.target.value })
                                  }
                                  placeholder="e.g., 123"
                                />
                              </div>
                            </div>

                            <div className="p-3 bg-blue-50 border border-blue-200 rounded text-sm text-blue-700">
                              <p>💡 <strong>Note:</strong> Your phone number from the Contact Information section will be used for this address.</p>
                            </div>

                            <Button type="submit" className="w-full bg-[#D4AF37] text-[#000000] hover:bg-[#B8941F] cursor-pointer">
                              Save Address
                            </Button>
                          </form>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {addresses.length === 0 ? (
                      <p className="text-muted-foreground text-sm">
                        No saved addresses. Click "Add Address" to add one.
                      </p>
                    ) : (
                      <>
                        {addresses.length >= 10 && (
                          <p className="text-sm text-[#D4AF37] mb-3">
                            Maximum 10 addresses reached
                          </p>
                        )}
                        <div className="space-y-3">
                          {addresses.map((address) => (
                            <button
                              key={address.id}
                              onClick={() => {
                                setSelectedAddressId(address.id);
                                setPhone(address.phone);
                              }}
                              className={`w-full text-left p-4 border-2 rounded-lg transition-all cursor-pointer ${
                                selectedAddressId === address.id
                                  ? "border-[#D4AF37] bg-[#D4AF37]/10"
                                  : "border-gray-200 hover:border-[#D4AF37]/50"
                              }`}
                            >
                              <div className="flex items-start">
                                <MapPin className="h-4 w-4 mr-2 mt-0.5 text-[#D4AF37] flex-shrink-0" />
                                <div className="flex-1">
                                  <p className="font-medium">{address.locationStreet}</p>
                                  <p className="text-sm text-muted-foreground">
                                    {address.landmark}, {address.path}
                                    {address.houseNumber && `, House: ${address.houseNumber}`}
                                  </p>
                                  <p className="text-sm text-muted-foreground mt-1">{address.phone}</p>
                                  {address.isDefault && (
                                    <span className="inline-block mt-1 text-xs bg-[#D4AF37]/20 text-[#D4AF37] px-2 py-0.5 rounded">
                                      Default
                                    </span>
                                  )}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Contact & Notes */}
              <Card>
                <CardHeader>
                  <CardTitle>Contact Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="phone">Phone Number *</Label>
                    <Input
                      id="phone"
                      type="tel"
                      required
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98XXXXXXXX"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Enter a valid 10-digit mobile number
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="alternatePhone">Alternate Phone Number (Optional)</Label>
                    <Input
                      id="alternatePhone"
                      type="tel"
                      maxLength={10}
                      value={alternatePhone}
                      onChange={(e) => setAlternatePhone(e.target.value)}
                      placeholder="98XXXXXXXX"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Optional - Enter a valid 10-digit mobile number if provided
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="notes">Order Notes (Optional)</Label>
                    <Textarea
                      id="notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Any special instructions for your order?"
                      rows={3}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Payment Method with Icons */}
              <Card>
                <CardHeader>
                  <CardTitle>Payment Method</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-row gap-3">
                    <button
                      onClick={() => setPaymentMethod("cash")}
                      className={`flex-1 flex flex-col items-center justify-center gap-2 p-4 border-2 rounded-lg transition-all cursor-pointer relative ${
                        paymentMethod === "cash"
                          ? "border-green-500 bg-green-50"
                          : "border-gray-200 hover:border-[#D4AF37]/50"
                      }`}
                    >
                      <Banknote className={`h-8 w-8 ${paymentMethod === "cash" ? "text-green-600" : "text-gray-600"}`} />
                      <span className={`font-medium text-sm ${paymentMethod === "cash" ? "text-green-700" : ""}`}>
                        Cash on Delivery
                      </span>
                      {paymentMethod === "cash" && (
                        <div className="absolute top-2 right-2">
                          <Check className="h-5 w-5 text-green-600" />
                        </div>
                      )}
                    </button>
                    
                    <button
                      disabled
                      className="flex-1 flex flex-col items-center justify-center gap-2 p-4 border-2 rounded-lg transition-all relative opacity-50 cursor-not-allowed border-gray-200 bg-gray-50"
                    >
                      <Wallet className="h-8 w-8 text-gray-400" />
                      <span className="font-medium text-sm text-gray-500">
                        eSewa
                      </span>
                      <span className="text-xs text-[#D4AF37] font-semibold mt-1">
                        Coming Soon
                      </span>
                    </button>
                    
                    <button
                      disabled
                      className="flex-1 flex flex-col items-center justify-center gap-2 p-4 border-2 rounded-lg transition-all relative opacity-50 cursor-not-allowed border-gray-200 bg-gray-50"
                    >
                      <Wallet className="h-8 w-8 text-gray-400" />
                      <span className="font-medium text-sm text-gray-500">
                        Khalti
                      </span>
                      <span className="text-xs text-[#D4AF37] font-semibold mt-1">
                        Coming Soon
                      </span>
                    </button>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Order Summary with Offers & Loyalty */}
            <div className="lg:col-span-1">
              <Card className="sticky top-24">
                <CardHeader>
                  <CardTitle>Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Promo Code Section */}
                  <div className="pb-6 border-b">
                    <div className="flex items-center gap-2 mb-3">
                      <Gift className="h-5 w-5 text-[#D4AF37]" />
                      <h3 className="font-semibold">Promo Code</h3>
                    </div>
                    {!appliedOffer ? (
                      <div className="space-y-3">
                        <div className="flex gap-2">
                          <Input
                            value={promoCode}
                            onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                            placeholder="Enter promo code"
                            disabled={validatingPromo}
                          />
                          <Button
                            onClick={handleApplyPromoCode}
                            disabled={validatingPromo || !promoCode.trim()}
                            className="cursor-pointer bg-[#D4AF37] text-[#000000] hover:bg-[#B8941F]"
                          >
                            {validatingPromo ? <Loader2 className="h-4 w-4 animate-spin" /> : "Apply"}
                          </Button>
                        </div>
                        {offers.length > 0 && (
                          <div className="text-xs text-muted-foreground space-y-1">
                            <p className="font-medium">Available offers:</p>
                            {offers.slice(0, 3).map((offer) => (
                              <p key={offer.id} className="flex items-center gap-1">
                                <Tag className="h-3 w-3" />
                                <span className="font-mono">{offer.code}</span> - {offer.title}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <Badge className="bg-green-600">
                                {appliedOffer.code}
                              </Badge>
                            </div>
                            <p className="text-sm font-semibold text-green-700">
                              -Rs. {appliedOffer.discount} discount applied
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={handleRemovePromoCode}
                            className="cursor-pointer h-6 w-6 p-0"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Loyalty Points Section */}
                  {loyaltyData && loyaltyData.currentBalance > 0 && (
                    <div className="pb-6 border-b">
                      <div className="flex items-center gap-2 mb-3">
                        <Crown className="h-5 w-5 text-purple-500" />
                        <h3 className="font-semibold">Redeem Loyalty Points</h3>
                      </div>
                      {loyaltyDiscount === 0 ? (
                        <div className="space-y-3">
                          <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                            <p className="text-sm font-semibold text-purple-700 mb-1">
                              Available Points: <span className="text-lg">{loyaltyData.currentBalance.toFixed(2)}</span>
                            </p>
                            <p className="text-xs text-purple-600">
                              Worth Rs. {loyaltyData.currentBalance.toFixed(2)} (1 point = Rs 1)
                            </p>
                          </div>
                          
                          <div>
                            <Label htmlFor="loyaltyPoints" className="text-sm mb-2 block">
                              Points to Redeem
                            </Label>
                            <div className="flex gap-2">
                              <Input
                                id="loyaltyPoints"
                                type="number"
                                min="10"
                                max={Math.floor(loyaltyData.currentBalance)}
                                step="1"
                                value={loyaltyPointsToRedeem || ""}
                                onChange={(e) => {
                                  const value = parseFloat(e.target.value) || 0;
                                  setLoyaltyPointsToRedeem(value);
                                }}
                                placeholder="Min 10 points"
                              />
                              <Button
                                onClick={handleRedeemLoyaltyPoints}
                                disabled={loyaltyPointsToRedeem < 10 || loyaltyPointsToRedeem > loyaltyData.currentBalance}
                                className="cursor-pointer bg-purple-500 hover:bg-purple-600 whitespace-nowrap"
                              >
                                Apply
                              </Button>
                            </div>
                          </div>
                          
                          <div className="text-xs text-muted-foreground space-y-1">
                            <p>💡 <strong>Redemption Rule:</strong></p>
                            <p>• 10 points = Rs 10 discount</p>
                            <p>• Each point is worth Rs 1</p>
                            <p>• Minimum redemption: 10 points</p>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="text-sm font-semibold text-purple-700 mb-1">
                                {loyaltyPointsToRedeem.toFixed(2)} points redeemed
                              </p>
                              <p className="text-lg font-bold text-purple-700">
                                -Rs. {loyaltyDiscount.toFixed(2)} discount
                              </p>
                              <p className="text-xs text-purple-600 mt-1">
                                Remaining: {(loyaltyData.currentBalance - loyaltyPointsToRedeem).toFixed(2)} points
                              </p>
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={handleRemoveLoyaltyPoints}
                              className="cursor-pointer h-6 w-6 p-0"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Order Items List */}
                  <div className="space-y-3">
                    <div className="max-h-[200px] overflow-y-auto space-y-2">
                      {cartItems.map((item) => (
                        <div key={item.id} className="flex justify-between text-sm">
                          <span className="text-muted-foreground">
                            {item.menuItem.name} x{item.quantity}
                          </span>
                          <span className="font-medium">
                            Rs. {item.menuItem.price * item.quantity}
                          </span>
                        </div>
                      ))}
                    </div>
                    
                    <div className="border-t pt-3 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Subtotal</span>
                        <span className="font-semibold">Rs. {subtotal}</span>
                      </div>
                      {orderType === "delivery" && (
                        <div className="flex justify-between">
                          <span className="text-slate-600">Delivery Charge</span>
                          {deliveryFee === 0 ? (
                            <span className="font-semibold text-green-600">Free</span>
                          ) : (
                            <span className="font-semibold">Rs. {deliveryFee}</span>
                          )}
                        </div>
                      )}
                      {appliedOffer && (
                        <div className="flex justify-between text-green-600">
                          <span>Promo Discount</span>
                          <span className="font-semibold">-Rs. {appliedOffer.discount}</span>
                        </div>
                      )}
                      {loyaltyDiscount > 0 && (
                        <div className="flex justify-between text-purple-600">
                          <span>Loyalty Discount</span>
                          <span className="font-semibold">-Rs. {loyaltyDiscount.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="border-t pt-2 flex justify-between">
                        <span className="font-bold text-lg">Total</span>
                        <span className="font-bold text-lg text-[#D4AF37]">
                          Rs. {total.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Points to be Earned Display */}
                  <div className="bg-gradient-to-r from-[#D4AF37]/10 to-purple-50 border border-[#D4AF37]/30 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Crown className="h-5 w-5 text-[#D4AF37]" />
                        <div>
                          <p className="text-sm font-semibold text-slate-700">
                            Points You'll Earn
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Based on item subtotal
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-[#D4AF37]">
                          {(subtotal * 0.01).toFixed(2)}
                        </p>
                        <p className="text-xs text-muted-foreground">points</p>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-[#D4AF37]/20">
                      <p className="text-xs text-muted-foreground">
                        💡 Points are calculated from item prices only (Rs. 1 = 0.01 points). 
                        Delivery fees and discounts are not included in points calculation.
                      </p>
                      <p className="text-xs text-purple-600 font-medium mt-2">
                        ✨ Points credited after payment is marked as "Paid"
                      </p>
                    </div>
                  </div>

                  <Button
                    onClick={handleConfirmOrder}
                    disabled={submitting}
                    className="w-full bg-[#D4AF37] text-[#000000] hover:bg-[#B8941F] text-lg py-6 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      "Confirm Order"
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
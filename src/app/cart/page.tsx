"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Minus, Plus, Trash2, ShoppingBag, Gift } from "lucide-react";
import { toast } from "sonner";
import Image from "next/image";
import { useSession } from "@/lib/auth-client";
import { Cloud9LoaderInline } from "@/components/ui/Cloud9Loader";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";

interface CartItem {
  id: number;
  userId: string;
  menuItemId: number;
  quantity: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
  menuItem: {
    id: number;
    name: string;
    description: string | null;
    category: string;
    price: number;
    imageUrl: string;
    isAvailable: boolean;
  };
}

export default function CartPage() {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingItems, setUpdatingItems] = useState<Set<number>>(new Set());
  const { data: session, isPending } = useSession();
  const router = useRouter();

  // Helper function to calculate points for an item
  const calculateItemPoints = (price: number, quantity: number) => {
    const subtotal = price * quantity;
    return subtotal / 100;
  };

  // Helper function to calculate total points for all items
  const calculateTotalPoints = () => {
    return cartItems.reduce((sum, item) => {
      const itemSubtotal = item.menuItem.price * item.quantity;
      return sum + (itemSubtotal / 100);
    }, 0);
  };

  useEffect(() => {
    if (!isPending) {
      if (!session?.user) {
        router.push("/login?redirect=/cart");
      } else {
        fetchCart();
      }
    }
  }, [session, isPending, router]);

  const fetchCart = async () => {
    if (!session?.user?.id) return;

    setLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/cart?userId=${session.user.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Failed to fetch cart");

      const data = await response.json();
      setCartItems(data);
    } catch (error) {
      console.error("Error fetching cart:", error);
      toast.error("Failed to load cart items");
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (itemId: number, newQuantity: number) => {
    // Prevent quantity from going below 1
    if (newQuantity < 1) {
      return;
    }

    // Optimistic update - update UI immediately
    const oldItems = [...cartItems];
    setCartItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, quantity: newQuantity } : item
      )
    );

    setUpdatingItems((prev) => new Set(prev).add(itemId));

    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/cart/${itemId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ quantity: newQuantity }),
      });

      if (!response.ok) {
        // Revert on error
        setCartItems(oldItems);
        throw new Error("Failed to update quantity");
      }

      // Trigger navbar cart count update AFTER successful update
      window.dispatchEvent(new Event("cartUpdated"));
    } catch (error) {
      console.error("Error updating quantity:", error);
      toast.error("Failed to update quantity");
    } finally {
      setUpdatingItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };

  const updateComment = async (itemId: number, comment: string) => {
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/cart/${itemId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ comment: comment || null }),
      });

      if (!response.ok) throw new Error("Failed to update comment");

      setCartItems((prev) =>
        prev.map((item) =>
          item.id === itemId ? { ...item, comment: comment || null } : item
        )
      );

      toast.success("Your comment has been saved");
    } catch (error) {
      console.error("Error updating comment:", error);
      toast.error("Failed to save comment");
    }
  };

  const removeItem = async (itemId: number) => {
    // Optimistic update - remove from UI immediately
    const oldItems = [...cartItems];
    setCartItems((prev) => prev.filter((item) => item.id !== itemId));

    setUpdatingItems((prev) => new Set(prev).add(itemId));

    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/cart/${itemId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        // Revert on error
        setCartItems(oldItems);
        throw new Error("Failed to remove item");
      }

      // Trigger navbar cart count update AFTER successful delete
      window.dispatchEvent(new Event("cartUpdated"));

      toast.success("Item has been removed from cart");
    } catch (error) {
      console.error("Error removing item:", error);
      toast.error("Failed to remove item");
    } finally {
      setUpdatingItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };

  const calculateTotal = () => {
    return cartItems.reduce(
      (sum, item) => sum + item.menuItem.price * item.quantity,
      0
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <Cloud9LoaderInline message="Loading your cart..." />
        <Footer />
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center py-20">
          <div className="text-center">
            <ShoppingBag className="h-24 w-24 text-slate-300 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Your cart is empty</h2>
            <p className="text-slate-600 mb-6">
              Add some delicious items to get started!
            </p>
            <Link href="/menu">
              <Button className="bg-[#D4AF37] text-[#000000] hover:bg-[#B8941F] cursor-pointer">
                Browse Menu
              </Button>
            </Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const total = calculateTotal();
  const deliveryFee = total >= 500 ? 0 : 50;
  const grandTotal = total + deliveryFee;
  const totalPoints = calculateTotalPoints();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="flex-1 py-12">
        <div className="container mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-bold mb-8">Your Cart</h1>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4">
              {cartItems.map((item) => {
                const itemPoints = calculateItemPoints(item.menuItem.price, item.quantity);
                
                return (
                  <Card key={item.id}>
                    <CardContent className="p-4">
                      <div className="flex gap-4">
                        <div className="relative w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden">
                          <Image
                            src={item.menuItem.imageUrl}
                            alt={item.menuItem.name}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h3 className="font-bold text-lg mb-1">
                                {item.menuItem.name}
                              </h3>
                              <p className="text-[#D4AF37] font-semibold">
                                Rs. {item.menuItem.price}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-lg">
                                Rs. {item.menuItem.price * item.quantity}
                              </p>
                              {itemPoints > 0 && (
                                <Badge 
                                  variant="outline" 
                                  className="mt-1 bg-purple-50 text-purple-700 border-purple-200 flex items-center gap-1 w-fit ml-auto"
                                >
                                  <Gift className="h-3 w-3" />
                                  +{itemPoints.toFixed(2)} {itemPoints === 1 ? 'point' : 'points'}
                                </Badge>
                              )}
                            </div>
                          </div>

                          {/* Quantity Controls */}
                          <div className="flex items-center gap-3 mb-3">
                            <div className="flex items-center border border-border rounded-lg">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity - 1)
                                }
                                disabled={updatingItems.has(item.id) || item.quantity <= 1}
                                className="px-3 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Minus className="h-4 w-4" />
                              </Button>
                              <span className="px-4 font-semibold">
                                {item.quantity}
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity + 1)
                                }
                                disabled={updatingItems.has(item.id)}
                                className="px-3 cursor-pointer"
                              >
                                <Plus className="h-4 w-4" />
                              </Button>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeItem(item.id)}
                              disabled={updatingItems.has(item.id)}
                              className="text-red-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>

                          {/* Comment Box */}
                          <div className="mt-3">
                            <Textarea
                              placeholder="Add special instructions (e.g., 'extra spicy', 'no onions')"
                              value={item.comment || ""}
                              onChange={(e) =>
                                setCartItems((prev) =>
                                  prev.map((i) =>
                                    i.id === item.id
                                      ? { ...i, comment: e.target.value }
                                      : i
                                  )
                                )
                              }
                              onBlur={() =>
                                updateComment(item.id, item.comment || "")
                              }
                              className="min-h-[60px] text-sm"
                              rows={2}
                            />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <Card className="sticky top-24">
                <CardContent className="p-6">
                  <h2 className="text-xl font-bold mb-4">Order Summary</h2>
                  <div className="space-y-3 mb-6">
                    <div className="flex justify-between">
                      <span className="text-slate-600">
                        Subtotal ({cartItems.length}{" "}
                        {cartItems.length === 1 ? "item" : "items"})
                      </span>
                      <span className="font-semibold">Rs. {total}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Delivery Fee</span>
                      <span className={`font-semibold ${deliveryFee === 0 ? 'text-green-600' : ''}`}>
                        {deliveryFee === 0 ? 'Free' : `Rs. ${deliveryFee}`}
                      </span>
                    </div>
                    {totalPoints > 0 && (
                      <div className="flex justify-between items-center bg-purple-50 -mx-2 px-2 py-2 rounded-lg">
                        <span className="text-purple-700 font-medium flex items-center gap-1">
                          <Gift className="h-4 w-4" />
                          Points to Earn
                        </span>
                        <span className="font-bold text-purple-700">
                          +{totalPoints.toFixed(2)} {totalPoints === 1 ? 'point' : 'points'}
                        </span>
                      </div>
                    )}
                    <div className="border-t border-border pt-3 flex justify-between">
                      <span className="font-bold text-lg">Total</span>
                      <span className="font-bold text-lg text-[#D4AF37]">
                        Rs. {grandTotal}
                      </span>
                    </div>
                  </div>
                  {totalPoints > 0 && (
                    <div className="mb-4 p-3 bg-purple-50 rounded-lg border border-purple-200">
                      <p className="text-xs text-purple-700">
                        <strong>💰 Earn {totalPoints.toFixed(2)} loyalty {totalPoints === 1 ? 'point' : 'points'}!</strong>
                        <br />
                        Points are credited after payment is marked as "Paid". Each point = Rs. 1 discount on future orders.
                      </p>
                    </div>
                  )}
                  <Link href="/checkout">
                    <Button className="w-full bg-[#D4AF37] text-[#000000] hover:bg-[#B8941F] text-lg py-6 cursor-pointer">
                      Proceed to Checkout
                    </Button>
                  </Link>
                  <Link href="/menu">
                    <Button
                      variant="outline"
                      className="w-full mt-3 cursor-pointer border-[#D4AF37]/30 hover:bg-[#D4AF37]/10"
                    >
                      Continue Shopping
                    </Button>
                  </Link>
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
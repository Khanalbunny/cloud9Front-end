"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Sparkles, TrendingUp, ChefHat, RefreshCw, Plus, Minus, ShoppingCart } from "lucide-react";
import Image from "next/image";
import { toast } from "sonner";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

interface RecommendedItem {
  menuItemId: number;
  name: string;
  description: string | null;
  category: string;
  price: number;
  imageUrl: string | null;
  badge: string;
  score: number;
}

interface Props {
  initialItems: RecommendedItem[];
  isPersonalized: boolean;
}

export function RecommendationsSectionClient({ initialItems, isPersonalized }: Props) {
  const [items, setItems] = useState<RecommendedItem[]>(initialItems);
  const [refreshing, setRefreshing] = useState(false);
  const [addingItems, setAddingItems] = useState<Set<number>>(new Set());
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const { data: session } = useSession();
  const router = useRouter();

  const handleRefresh = async () => {
    if (!session?.user?.id) {
      toast.error("Please log in to refresh recommendations");
      return;
    }

    setRefreshing(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch("/api/recommendations/refresh", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        toast.success("Recommendations refreshed!");
        // Fetch updated recommendations
        const updatedResponse = await fetch("/api/recommendations", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (updatedResponse.ok) {
          const data = await updatedResponse.json();
          const transformedData = data.map((item: any) => ({
            menuItemId: item.menuItem.id,
            name: item.menuItem.name,
            description: item.menuItem.description,
            category: item.menuItem.category,
            price: item.menuItem.price,
            imageUrl: item.menuItem.imageUrl,
            badge: item.badge || "Recommended",
            score: item.score,
          }));
          setItems(transformedData);
        }
      } else {
        toast.error("Failed to refresh recommendations");
      }
    } catch (error) {
      console.error("Error refreshing recommendations:", error);
      toast.error("Failed to refresh recommendations");
    } finally {
      setRefreshing(false);
    }
  };

  const handleAddToCart = async (item: RecommendedItem) => {
    if (!session?.user) {
      toast.error("Please log in to add items to your cart");
      router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    const quantity = quantities[item.menuItemId] || 1;
    setAddingItems((prev) => new Set(prev).add(item.menuItemId));

    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          userId: session.user.id,
          menuItemId: item.menuItemId,
          quantity: quantity,
        }),
      });

      if (!response.ok) throw new Error("Failed to add to cart");

      toast.success(`${item.name} added to cart`);
      window.dispatchEvent(new Event("cartUpdated"));
    } catch (error) {
      console.error("Error adding to cart:", error);
      toast.error("Failed to add item to cart");
    } finally {
      setAddingItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(item.menuItemId);
        return newSet;
      });
    }
  };

  const updateQuantity = (itemId: number, newQuantity: number) => {
    if (newQuantity < 1) return;
    setQuantities((prev) => ({ ...prev, [itemId]: newQuantity }));
  };

  const getBadgeIcon = (badge: string) => {
    if (badge === "Chef's Choice") return <ChefHat className="h-3 w-3" />;
    if (badge === "Popular" || badge === "Trending") return <TrendingUp className="h-3 w-3" />;
    return <Sparkles className="h-3 w-3" />;
  };

  const getBadgeColor = (badge: string) => {
    if (badge === "Chef's Choice") return "bg-[#D4AF37] text-[#000000]";
    if (badge === "Popular" || badge === "Trending") return "bg-[#000000] text-white";
    return "bg-[#D4AF37] text-[#000000]";
  };

  if (items.length === 0) {
    return null;
  }

  return (
    <section className="py-16 bg-gradient-to-br from-[#D4AF37]/10 via-white to-[#D4AF37]/10">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold mb-2 flex items-center gap-3 text-[#000000]">
              <Sparkles className="h-8 w-8 text-[#D4AF37]" />
              {isPersonalized ? "Recommended for You" : "Popular Dishes"}
            </h2>
            <p className="text-lg text-muted-foreground">
              {isPersonalized
                ? "Handpicked based on your taste and preferences"
                : "Trending favorites loved by our customers"}
            </p>
          </div>
          {session?.user?.id && isPersonalized && (
            <Button
              onClick={handleRefresh}
              disabled={refreshing}
              variant="outline"
              className="cursor-pointer border-[#D4AF37] text-[#D4AF37] hover:bg-[#D4AF37]/10"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          )}
        </div>

        {/* Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.slice(0, 8).map((item) => (
            <Card key={item.menuItemId} className="bg-white rounded-2xl shadow hover:shadow-lg transition-shadow border-[#D4AF37]/20">
              <CardContent className="p-4">
                {/* Image */}
                <div className="relative">
                  <Image
                    src={item.imageUrl || "/placeholder-food.jpg"}
                    alt={item.name}
                    width={400}
                    height={176}
                    className="w-full h-44 rounded-lg object-cover"
                  />
                  <Badge className={`absolute top-3 left-3 ${getBadgeColor(item.badge)} flex items-center gap-1`}>
                    {getBadgeIcon(item.badge)}
                    {item.badge}
                  </Badge>
                </div>

                {/* Item Details */}
                <h3 className="mt-3 text-lg font-semibold text-[#000000] line-clamp-1">
                  {item.name}
                </h3>
                <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                  {item.description || "Delicious and freshly prepared."}
                </p>

                {/* Price */}
                <div className="mt-3 w-full bg-[#D4AF37]/10 border border-[#D4AF37]/30 rounded-lg py-2 px-3 text-center">
                  <span className="text-xl font-bold text-[#D4AF37]">Rs. {item.price}</span>
                </div>

                {/* Quantity and Add to Cart */}
                <div className="mt-3 flex items-center gap-3">
                  <div className="flex items-center border border-[#D4AF37]/30 rounded-lg">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => updateQuantity(item.menuItemId, (quantities[item.menuItemId] || 1) - 1)}
                      disabled={(quantities[item.menuItemId] || 1) <= 1}
                      className="px-3 cursor-pointer h-9 hover:bg-[#D4AF37]/10"
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <span className="px-3 font-semibold text-sm min-w-[40px] text-center">
                      {quantities[item.menuItemId] || 1}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => updateQuantity(item.menuItemId, (quantities[item.menuItemId] || 1) + 1)}
                      className="px-3 cursor-pointer h-9 hover:bg-[#D4AF37]/10"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>

                  <Button
                    onClick={() => handleAddToCart(item)}
                    disabled={addingItems.has(item.menuItemId)}
                    className="flex-1 cursor-pointer bg-emerald-500 hover:bg-emerald-600 text-white"
                  >
                    {addingItems.has(item.menuItemId) ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <ShoppingCart className="h-4 w-4 mr-1" />
                        Add
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

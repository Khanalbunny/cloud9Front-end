"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Minus, Plus, Search, Loader2, Check, MessageSquare } from "lucide-react";
import Image from "next/image";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ReviewSection } from "@/components/ReviewSection";

interface MenuItem {
  id: number;
  name: string;
  description: string | null;
  category: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
}

interface Props {
  initialItems: MenuItem[];
  categories: string[];
}

// Helper functions
const categoryToSlug = (displayName: string): string => {
  if (displayName === "All") return "All";
  return displayName.toLowerCase().replace(/:/g, "-").replace(/\s+/g, "-");
};

const slugToDisplay = (slug: string): string => {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

export function MenuPageClient({ initialItems, categories }: Props) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [menuItems, setMenuItems] = useState<MenuItem[]>(initialItems);
  const [filteredItems, setFilteredItems] = useState<MenuItem[]>(initialItems);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [addingItems, setAddingItems] = useState<Set<number>>(new Set());
  const [addedItems, setAddedItems] = useState<Set<number>>(new Set());
  const [cartItemIds, setCartItemIds] = useState<Set<number>>(new Set());
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const { data: session } = useSession();
  const router = useRouter();

  // Review Dialog
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [selectedItemForReview, setSelectedItemForReview] = useState<MenuItem | null>(null);

  // Detail Modal
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedItemForDetail, setSelectedItemForDetail] = useState<MenuItem | null>(null);

  // Fetch menu items when category changes
  useEffect(() => {
    if (selectedCategory === "All") {
      setMenuItems(initialItems);
      setFilteredItems(initialItems);
    } else {
      fetchMenuItems();
    }
  }, [selectedCategory]);

  // Fetch cart
  useEffect(() => {
    if (session?.user?.id) fetchCartItems();
  }, [session]);

  // Filter items by search
  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredItems(menuItems);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = menuItems.filter(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          item.category.toLowerCase().includes(query) ||
          item.description?.toLowerCase().includes(query)
      );
      setFilteredItems(filtered);
    }
  }, [searchQuery, menuItems]);

  const fetchMenuItems = async () => {
    setLoading(true);
    try {
      const url =
        selectedCategory === "All"
          ? "/api/menu"
          : `/api/menu?category=${encodeURIComponent(categoryToSlug(selectedCategory))}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch menu items");
      const data = await response.json();
      setMenuItems(data);
      setFilteredItems(data);
    } catch (error) {
      console.error("Error fetching menu:", error);
      toast.error("Failed to load menu items");
    } finally {
      setLoading(false);
    }
  };

  const fetchCartItems = async () => {
    if (!session?.user?.id) return;
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/cart?userId=${session.user.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        const menuItemIds = new Set(data.map((item: any) => item.menuItemId));
        setCartItemIds(menuItemIds);
      }
    } catch (error) {
      console.error("Error fetching cart items:", error);
    }
  };

  const openReviewDialog = (item: MenuItem) => {
    setSelectedItemForReview(item);
    setReviewDialogOpen(true);
  };

  const openItemDetails = (item: MenuItem) => {
    setSelectedItemForDetail(item);
    setDetailModalOpen(true);
  };

  const handleAddToCart = async (item: MenuItem) => {
    if (!session?.user) {
      toast.error("Please log in to add items to your cart");
      router.push(`/login?redirect=${encodeURIComponent("/menu")}`);
      return;
    }

    const quantity = quantities[item.id] || 1;
    setAddingItems((prev) => new Set(prev).add(item.id));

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
          menuItemId: item.id,
          quantity,
        }),
      });

      if (!response.ok) throw new Error("Failed to add to cart");

      const wasInCart = cartItemIds.has(item.id);
      setCartItemIds((prev) => new Set(prev).add(item.id));

      setAddedItems((prev) => new Set(prev).add(item.id));
      setTimeout(() => {
        setAddedItems((prev) => {
          const newSet = new Set(prev);
          newSet.delete(item.id);
          return newSet;
        });
      }, 2000);

      toast.success(wasInCart ? `${item.name} quantity updated` : `${item.name} added to cart`);
      window.dispatchEvent(new Event("cartUpdated"));
    } catch (error) {
      console.error("Error adding to cart:", error);
      toast.error("Failed to add item to cart");
    } finally {
      setAddingItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(item.id);
        return newSet;
      });
    }
  };

  const updateQuantity = (itemId: number, newQuantity: number) => {
    if (newQuantity < 1) return;
    setQuantities((prev) => ({ ...prev, [itemId]: newQuantity }));
  };

  // Group by category
  const groupedItems = filteredItems.reduce((acc, item) => {
    const displayCategory = slugToDisplay(item.category);
    if (!acc[displayCategory]) acc[displayCategory] = [];
    acc[displayCategory].push(item);
    return acc;
  }, {} as Record<string, MenuItem[]>);

  const availableCategories = Object.keys(groupedItems).sort((a, b) => {
    const aIndex = categories.indexOf(a);
    const bIndex = categories.indexOf(b);
    if (aIndex === -1) return 1;
    if (bIndex === -1) return -1;
    return aIndex - bIndex;
  });

  return (
    <>
      {/* Search */}
      <div className="bg-white border-b border-border py-6">
        <div className="container mx-auto px-4 max-w-2xl mx-auto relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search by name or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-12 text-lg"
          />
        </div>
      </div>

      {/* Category Filter */}
      <div className="sticky top-16 z-40 bg-white border-b border-border py-4">
        <div className="container mx-auto px-4 flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {categories.map((category) => (
            <Button
              key={category}
              variant={selectedCategory === category ? "default" : "outline"}
              onClick={() => setSelectedCategory(category)}
              className={
                selectedCategory === category
                  ? "bg-[#D4AF37] text-[#000000] hover:bg-[#B8941F] cursor-pointer"
                  : "cursor-pointer border-[#D4AF37]/30 hover:bg-[#D4AF37]/10"
              }
            >
              {category}
            </Button>
          ))}
        </div>
      </div>

      {/* Menu Items */}
      <div className="flex-1 py-12 bg-gray-50">
        <div className="container mx-auto px-4">
          {loading ? (
            <div className="text-center py-20">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-[#D4AF37]" />
              <p className="mt-4 text-muted-foreground">Loading menu items...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="text-center py-20 text-xl text-slate-600">
              {searchQuery ? "No items found matching your search" : "No items found in this category"}
            </div>
          ) : (
            <div className="space-y-12">
              {availableCategories.map((categoryName) => (
                <div key={categoryName} className="space-y-6">
                  {(selectedCategory === "All" || searchQuery.trim() !== "") && (
                    <div className="border-b-2 border-[#D4AF37] pb-3">
                      <h2 className="text-3xl font-bold text-[#000000]">{categoryName}</h2>
                      <p className="text-sm text-muted-foreground mt-1">
                        {groupedItems[categoryName].length} {groupedItems[categoryName].length === 1 ? "item" : "items"}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {groupedItems[categoryName].map((item) => (
                      <Card
                        key={item.id}
                        className="bg-white rounded-2xl shadow p-4 cursor-pointer hover:shadow-lg transition"
                        onClick={() => openItemDetails(item)}
                      >
                        <div className="relative">
                          <Image src={item.imageUrl} alt={item.name} width={400} height={176} className="w-full h-44 rounded-lg object-cover" />
                          {item.category === "nepali-specials" && (
                            <Badge className="absolute top-3 left-3 bg-[#D4AF37] text-[#000000]">Special</Badge>
                          )}
                        </div>

                        <h3 className="mt-3 text-lg font-semibold text-gray-900">{item.name}</h3>
                        <p className="text-sm text-gray-500 mt-2 line-clamp-2">{item.description || "Delicious and freshly prepared."}</p>

                        <div className="mt-3 w-full bg-[#D4AF37]/10 border border-[#D4AF37]/30 rounded-lg py-2 px-3 text-center">
                          <span className="text-2xl font-bold text-[#D4AF37]">Rs. {item.price}</span>
                        </div>

                        {session?.user && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              openReviewDialog(item);
                            }}
                            className="w-full mt-3 cursor-pointer border-[#D4AF37]/30 hover:bg-[#D4AF37]/10"
                          >
                            <MessageSquare className="h-4 w-4 mr-2" />
                            View Reviews
                          </Button>
                        )}

                        {/* Quantity & Add to Cart */}
                        <div className="mt-3 flex items-center justify-between gap-3" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center border border-gray-300 rounded-lg">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => updateQuantity(item.id, (quantities[item.id] || 1) - 1)}
                              disabled={(quantities[item.id] || 1) <= 1}
                              className="px-3 h-9"
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                            <span className="px-3 font-semibold text-sm min-w-[40px] text-center">{quantities[item.id] || 1}</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => updateQuantity(item.id, (quantities[item.id] || 1) + 1)}
                              className="px-3 h-9"
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>

                          <Button
                            onClick={() => handleAddToCart(item)}
                            disabled={addingItems.has(item.id)}
                            className={`flex-1 transition-all ${
                              addedItems.has(item.id) ? "bg-green-500 hover:bg-green-600" : "bg-[#D4AF37] text-black hover:bg-[#B8941F]"
                            }`}
                          >
                            {addingItems.has(item.id) ? <Loader2 className="h-4 w-4 animate-spin" /> :
                              addedItems.has(item.id) ? <> <Check className="h-4 w-4 mr-1" /> Added </> : "Add to cart"}
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Review Dialog */}
      <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">
              Reviews for {selectedItemForReview?.name}
            </DialogTitle>
          </DialogHeader>
          {selectedItemForReview && (
            <ReviewSection
              menuItemId={selectedItemForReview.id}
              menuItemName={selectedItemForReview.name}
              isAdmin={false}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Item Detail Modal */}
      {detailModalOpen && selectedItemForDetail && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setDetailModalOpen(false)} />

          <div className="relative bg-white w-[90%] max-w-lg rounded-2xl shadow-2xl p-6 z-[1000] animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setDetailModalOpen(false)}
              className="absolute top-3 right-3 text-gray-600 hover:text-black text-xl"
            >
              ✕
            </button>

            <Image
              src={selectedItemForDetail.imageUrl}
              alt={selectedItemForDetail.name}
              width={600}
              height={300}
              className="rounded-lg w-full h-48 object-cover"
            />

            <h2 className="mt-4 text-2xl font-bold text-gray-900">{selectedItemForDetail.name}</h2>
            <p className="text-gray-500 mt-2">{selectedItemForDetail.description || "No description available."}</p>

            <div className="mt-4 text-3xl font-semibold text-[#D4AF37]">Rs. {selectedItemForDetail.price}</div>

            <div className="mt-6 flex items-center justify-between gap-3" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center border border-gray-300 rounded-lg">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => updateQuantity(selectedItemForDetail.id, (quantities[selectedItemForDetail.id] || 1) - 1)}
                  disabled={(quantities[selectedItemForDetail.id] || 1) <= 1}
                  className="px-3 h-9"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="px-3 font-semibold text-sm min-w-[40px] text-center">{quantities[selectedItemForDetail.id] || 1}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => updateQuantity(selectedItemForDetail.id, (quantities[selectedItemForDetail.id] || 1) + 1)}
                  className="px-3 h-9"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              <Button
                onClick={() => handleAddToCart(selectedItemForDetail)}
                className="flex-1 bg-[#D4AF37] text-black hover:bg-[#B8941F]"
              >
                Add to Cart
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

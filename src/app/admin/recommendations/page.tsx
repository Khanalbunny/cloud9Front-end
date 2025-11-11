"use client";

import { useState, useEffect } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Sparkles, Plus, Trash2, TrendingUp, ChefHat, RefreshCw } from "lucide-react";
import Image from "next/image";

interface AdminPick {
  id: number;
  menuItemId: number;
  priority: number;
  active: boolean;
  menuItem: {
    name: string;
    imageUrl: string | null;
    price: number;
  };
}

interface MenuItem {
  id: number;
  name: string;
  imageUrl: string;
  price: number;
}

interface RecommendationAnalytics {
  totalRecommendations: number;
  totalUsers: number;
  topItems: Array<{
    menuItemId: number;
    menuItemName: string;
    recommendationCount: number;
  }>;
}

export default function AdminRecommendationsPage() {
  const [adminPicks, setAdminPicks] = useState<AdminPick[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [analytics, setAnalytics] = useState<RecommendationAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedMenuItem, setSelectedMenuItem] = useState("");
  const [priority, setPriority] = useState("5");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const headers: HeadersInit = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      // Fetch admin picks
      const picksResponse = await fetch("/api/admin/recommendations/admin-picks", {
        headers,
        credentials: 'include',
      });
      if (picksResponse.ok) {
        const picksData = await picksResponse.json();
        // API already returns correct format - no transformation needed
        setAdminPicks(picksData);
      } else {
        console.error("Failed to fetch admin picks:", picksResponse.status);
        toast.error("Failed to load admin picks");
      }

      // Fetch menu items for dropdown
      const menuResponse = await fetch("/api/menu");
      if (menuResponse.ok) {
        const menuData = await menuResponse.json();
        setMenuItems(menuData);
      }

      // Fetch analytics
      const analyticsResponse = await fetch("/api/admin/recommendations/analytics", {
        headers,
        credentials: 'include',
      });
      if (analyticsResponse.ok) {
        const analyticsData = await analyticsResponse.json();
        setAnalytics(analyticsData);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load recommendations data");
    } finally {
      setLoading(false);
    }
  };

  const handleAddPick = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedMenuItem) {
      toast.error("Please select a menu item");
      return;
    }

    try {
      const token = localStorage.getItem("bearer_token");
      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch("/api/admin/recommendations/admin-picks", {
        method: "POST",
        headers,
        credentials: 'include',
        body: JSON.stringify({
          menuItemId: parseInt(selectedMenuItem),
          priority: parseInt(priority),
        }),
      });

      if (response.ok) {
        toast.success("Admin pick added successfully");
        setDialogOpen(false);
        setSelectedMenuItem("");
        setPriority("5");
        fetchData();
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to add admin pick");
      }
    } catch (error) {
      console.error("Error adding admin pick:", error);
      toast.error("Failed to add admin pick");
    }
  };

  const handleDeletePick = async (pickId: number) => {
    if (!confirm("Are you sure you want to remove this admin pick?")) return;

    try {
      const token = localStorage.getItem("bearer_token");
      const headers: HeadersInit = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch(`/api/admin/recommendations/admin-picks/${pickId}`, {
        method: "DELETE",
        headers,
        credentials: 'include',
      });

      if (response.ok) {
        toast.success("Admin pick removed successfully");
        fetchData();
      }
    } catch (error) {
      console.error("Error deleting admin pick:", error);
      toast.error("Failed to remove admin pick");
    }
  };

  const handleRefreshRecommendations = async () => {
    try {
      const token = localStorage.getItem("bearer_token");
      const headers: HeadersInit = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await fetch("/api/admin/recommendations/refresh", {
        method: "POST",
        headers,
        credentials: 'include',
      });

      if (response.ok) {
        const result = await response.json();
        toast.success(`Recommendations refreshed for ${result.usersUpdated} users`);
        fetchData();
      }
    } catch (error) {
      console.error("Error refreshing recommendations:", error);
      toast.error("Failed to refresh recommendations");
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="p-6">Loading...</div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">AI Recommendations Management</h1>
            <p className="text-muted-foreground">Manage personalized dish recommendations and admin picks</p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleRefreshRecommendations}
              variant="outline"
              className="cursor-pointer"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh All
            </Button>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button className="cursor-pointer">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Admin Pick
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Admin Pick</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddPick} className="space-y-4">
                  <div>
                    <Label>Menu Item</Label>
                    <Select value={selectedMenuItem} onValueChange={setSelectedMenuItem}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a menu item" />
                      </SelectTrigger>
                      <SelectContent>
                        {menuItems.map((item) => (
                          <SelectItem key={item.id} value={item.id.toString()}>
                            {item.name} - Rs. {item.price}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Priority (1-10)</Label>
                    <Select value={priority} onValueChange={setPriority}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((p) => (
                          <SelectItem key={p} value={p.toString()}>
                            {p} {p === 10 ? "(Highest)" : p === 1 ? "(Lowest)" : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-sm text-muted-foreground mt-1">
                      Higher priority items appear first
                    </p>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setDialogOpen(false)}
                      className="cursor-pointer"
                    >
                      Cancel
                    </Button>
                    <Button type="submit" className="cursor-pointer">
                      Add Pick
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Analytics Cards */}
        {analytics && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Total Recommendations</CardTitle>
                <Sparkles className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.totalRecommendations}</div>
                <p className="text-xs text-muted-foreground">Generated recommendations</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.totalUsers}</div>
                <p className="text-xs text-muted-foreground">Users with recommendations</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Admin Picks</CardTitle>
                <ChefHat className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{adminPicks.length}</div>
                <p className="text-xs text-muted-foreground">Featured items</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Admin Picks Grid */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ChefHat className="h-5 w-5" />
              Admin Picks (Chef's Choice)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {adminPicks.map((pick) => (
                <Card key={pick.id} className="relative">
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <div className="relative w-20 h-20 rounded-lg overflow-hidden flex-shrink-0">
                        <Image
                          src={pick.menuItem.imageUrl || "/placeholder-food.jpg"}
                          alt={pick.menuItem.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold mb-1">{pick.menuItem.name}</h3>
                        <p className="text-sm text-muted-foreground mb-2">Rs. {pick.menuItem.price}</p>
                        <div className="flex items-center justify-between">
                          <Badge variant="secondary">Priority: {pick.priority}</Badge>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeletePick(pick.id)}
                            className="cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            {adminPicks.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No admin picks added yet. Click "Add Admin Pick" to feature items.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Recommended Items */}
        {analytics && Array.isArray(analytics.topItems) && analytics.topItems.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Most Recommended Items</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analytics.topItems.slice(0, 10).map((item, index) => (
                  <div key={item.menuItemId} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-orange-100 text-orange-600 font-bold">
                        {index + 1}
                      </div>
                      <span className="font-medium">{item.menuItemName}</span>
                    </div>
                    <Badge variant="secondary">{item.recommendationCount} recommendations</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
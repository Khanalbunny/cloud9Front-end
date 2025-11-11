"use client";

import { useState, useEffect } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Search, Plus, Pencil, Trash2, Eye, MessageSquare, FolderEdit } from "lucide-react";
import Image from "next/image";
import { Cloud9Loader, Cloud9LoaderInline } from "@/components/ui/Cloud9Loader";
import { ReviewSection } from "@/components/ReviewSection";
import { ImageUploadField } from "@/components/admin/ImageUploadField";

interface MenuItem {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string;
  isAvailable: boolean;
}

interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  isActive: boolean;
  itemCount: number;
}

export default function AdminMenuPage() {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [categoryManageDialogOpen, setCategoryManageDialogOpen] = useState(false);
  const [editCategoryDialogOpen, setEditCategoryDialogOpen] = useState(false);
  const [deleteCategoryDialogOpen, setDeleteCategoryDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    imageUrl: "",
    isAvailable: true,
  });
  const [categoryFormData, setCategoryFormData] = useState({
    name: "",
    description: "",
    displayOrder: 0,
    isActive: true,
  });
  const [actionLoading, setActionLoading] = useState(false);
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [selectedItemForReviews, setSelectedItemForReviews] = useState<MenuItem | null>(null);

  useEffect(() => {
    fetchCategories();
    fetchMenuItems();
  }, []);

  const fetchCategories = async () => {
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch("/api/admin/categories", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setCategories(data.categories || []);
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const fetchMenuItems = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/menu");
      if (response.ok) {
        const data = await response.json();
        setMenuItems(data);
      } else {
        toast.error("Failed to fetch menu items");
      }
    } catch (error) {
      console.error("Error fetching menu items:", error);
      toast.error("Error loading menu items");
    } finally {
      setLoading(false);
    }
  };

  const handleAddCategory = async () => {
    if (!categoryFormData.name.trim()) {
      toast.error("Category name is required");
      return;
    }

    setActionLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch("/api/admin/categories", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(categoryFormData),
      });

      if (response.ok) {
        toast.success("Category added successfully");
        setCategoryDialogOpen(false);
        setCategoryFormData({ name: "", description: "", displayOrder: 0, isActive: true });
        fetchCategories();
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to add category");
      }
    } catch (error) {
      console.error("Error adding category:", error);
      toast.error("Failed to add category");
    } finally {
      setActionLoading(false);
    }
  };

  const handleEditCategory = (category: Category) => {
    setSelectedCategory(category);
    setCategoryFormData({
      name: category.name,
      description: category.description || "",
      displayOrder: category.displayOrder,
      isActive: category.isActive,
    });
    setEditCategoryDialogOpen(true);
  };

  const submitEditCategory = async () => {
    if (!selectedCategory) return;

    if (!categoryFormData.name.trim()) {
      toast.error("Category name is required");
      return;
    }

    setActionLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/admin/categories/${selectedCategory.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(categoryFormData),
      });

      if (response.ok) {
        toast.success("Category updated successfully");
        setEditCategoryDialogOpen(false);
        fetchCategories();
        fetchMenuItems(); // Refresh in case slug changed
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to update category");
      }
    } catch (error) {
      console.error("Error updating category:", error);
      toast.error("Failed to update category");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteCategory = (category: Category) => {
    setSelectedCategory(category);
    setDeleteCategoryDialogOpen(true);
  };

  const submitDeleteCategory = async () => {
    if (!selectedCategory) return;

    setActionLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/admin/categories/${selectedCategory.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        toast.success("Category deleted successfully");
        setDeleteCategoryDialogOpen(false);
        fetchCategories();
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to delete category");
      }
    } catch (error) {
      console.error("Error deleting category:", error);
      toast.error("Failed to delete category");
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddItem = () => {
    setFormData({
      name: "",
      description: "",
      price: "",
      category: categories.length > 0 ? categories[0].slug : "",
      imageUrl: "",
      isAvailable: true,
    });
    setAddDialogOpen(true);
  };

  const handleEditItem = (item: MenuItem) => {
    setSelectedItem(item);
    setFormData({
      name: item.name,
      description: item.description,
      price: item.price.toString(),
      category: item.category,
      imageUrl: item.imageUrl || "",
      isAvailable: item.isAvailable,
    });
    setEditDialogOpen(true);
  };

  const handleDeleteItem = (item: MenuItem) => {
    setSelectedItem(item);
    setDeleteDialogOpen(true);
  };

  const handleViewDetails = (item: MenuItem) => {
    setSelectedItem(item);
    setDetailsDialogOpen(true);
  };

  const handleViewReviews = (item: MenuItem) => {
    setSelectedItemForReviews(item);
    setReviewDialogOpen(true);
  };

  const submitAddItem = async () => {
    if (!formData.name.trim() || !formData.price || !formData.description.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    const price = parseFloat(formData.price);
    if (isNaN(price) || price <= 0) {
      toast.error("Please enter a valid price");
      return;
    }

    setActionLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch("/api/admin/menu", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          price: price,
        }),
      });

      if (response.ok) {
        toast.success("Menu item added successfully");
        setAddDialogOpen(false);
        fetchMenuItems();
        fetchCategories(); // Refresh category counts
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to add menu item");
      }
    } catch (error) {
      console.error("Error adding item:", error);
      toast.error("Failed to add menu item");
    } finally {
      setActionLoading(false);
    }
  };

  const submitEditItem = async () => {
    if (!selectedItem) return;

    if (!formData.name.trim() || !formData.price || !formData.description.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    const price = parseFloat(formData.price);
    if (isNaN(price) || price <= 0) {
      toast.error("Please enter a valid price");
      return;
    }

    setActionLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/admin/menu/${selectedItem.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          price: price,
        }),
      });

      if (response.ok) {
        toast.success("Menu item updated successfully");
        setEditDialogOpen(false);
        fetchMenuItems();
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to update menu item");
      }
    } catch (error) {
      console.error("Error updating item:", error);
      toast.error("Failed to update menu item");
    } finally {
      setActionLoading(false);
    }
  };

  const submitDeleteItem = async () => {
    if (!selectedItem) return;

    setActionLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/admin/menu/${selectedItem.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        toast.success("Menu item deleted successfully");
        setDeleteDialogOpen(false);
        // Refresh both menu items and categories (to update item counts)
        await Promise.all([fetchMenuItems(), fetchCategories()]);
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to delete menu item");
      }
    } catch (error) {
      console.error("Error deleting item:", error);
      toast.error("Failed to delete menu item");
    } finally {
      setActionLoading(false);
    }
  };

  const filteredItems = menuItems.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "all" || item.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-primary">Menu Management</h1>
            <p className="text-muted-foreground mt-1">
              Add, edit, or remove menu items and manage categories
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              onClick={() => setCategoryManageDialogOpen(true)}
              variant="outline"
              className="border-purple-500 text-purple-500 hover:bg-purple-50"
            >
              <FolderEdit className="mr-2 h-4 w-4" />
              Manage Categories
            </Button>
            <Button
              onClick={() => setCategoryDialogOpen(true)}
              variant="outline"
              className="border-orange-500 text-orange-500 hover:bg-orange-50"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Category
            </Button>
            <Button
              onClick={handleAddItem}
              className="bg-orange-500 hover:bg-orange-600"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-primary">{menuItems.length}</div>
              <p className="text-xs text-muted-foreground mt-1">Total Items</p>
            </CardContent>
          </Card>
          {categories.slice(0, 4).map((cat) => (
            <Card key={cat.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setCategoryFilter(cat.slug)}>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold text-orange-600">{cat.itemCount}</div>
                <p className="text-xs text-muted-foreground mt-1">{cat.name}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Filter Menu Items</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <Label className="mb-2 block">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search menu items..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex-1 min-w-[200px]">
              <Label className="mb-2 block">Category</Label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.slug}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Menu Items Grid */}
        {loading ? (
          <Cloud9LoaderInline message="Loading menu items..." />
        ) : filteredItems.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              No menu items found
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => (
              <Card key={item.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div className="relative h-48 bg-gray-100">
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                      No Image
                    </div>
                  )}
                  <div className="absolute top-2 right-2">
                    <Badge variant={item.isAvailable ? "default" : "secondary"}>
                      {item.isAvailable ? "Available" : "Unavailable"}
                    </Badge>
                  </div>
                </div>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">{item.name}</h3>
                      <p className="text-sm text-muted-foreground capitalize">
                        {categories.find(c => c.slug === item.category)?.name || item.category}
                      </p>
                    </div>
                    <p className="font-bold text-orange-500">NPR {item.price.toFixed(2)}</p>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                    {item.description}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewReviews(item)}
                      className="flex-1"
                    >
                      <MessageSquare className="mr-2 h-3 w-3" />
                      Reviews
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewDetails(item)}
                      className="flex-1"
                    >
                      <Eye className="mr-2 h-3 w-3" />
                      View
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditItem(item)}
                      className="flex-1"
                    >
                      <Pencil className="mr-2 h-3 w-3" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleDeleteItem(item)}
                      className="text-red-500 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Manage Categories Dialog */}
      <Dialog open={categoryManageDialogOpen} onOpenChange={setCategoryManageDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Categories</DialogTitle>
            <DialogDescription>
              Edit or delete existing categories. Note: Categories with menu items cannot be deleted.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {categories.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No categories found. Create one to get started.
              </div>
            ) : (
              categories.map((category) => (
                <Card key={category.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold text-lg">{category.name}</h3>
                          <Badge variant={category.isActive ? "default" : "secondary"}>
                            {category.isActive ? "Active" : "Inactive"}
                          </Badge>
                          <Badge variant="outline">{category.itemCount} items</Badge>
                        </div>
                        {category.description && (
                          <p className="text-sm text-muted-foreground mt-1">{category.description}</p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">
                          Slug: {category.slug} • Display Order: {category.displayOrder}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditCategory(category)}
                        >
                          <Pencil className="mr-2 h-3 w-3" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteCategory(category)}
                          className="text-red-500 hover:text-red-600"
                          disabled={category.itemCount > 0}
                        >
                          <Trash2 className="mr-2 h-3 w-3" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Category Dialog */}
      <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Category</DialogTitle>
            <DialogDescription>
              Create a new category for menu items.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="category-name">Category Name *</Label>
              <Input
                id="category-name"
                value={categoryFormData.name}
                onChange={(e) => setCategoryFormData({ ...categoryFormData, name: e.target.value })}
                placeholder="e.g., Appetizers, Main Course"
              />
            </div>
            <div>
              <Label htmlFor="category-description">Description</Label>
              <Textarea
                id="category-description"
                value={categoryFormData.description}
                onChange={(e) => setCategoryFormData({ ...categoryFormData, description: e.target.value })}
                placeholder="Brief description of this category"
                rows={3}
              />
            </div>
            <div>
              <Label htmlFor="category-order">Display Order</Label>
              <Input
                id="category-order"
                type="number"
                value={categoryFormData.displayOrder}
                onChange={(e) => setCategoryFormData({ ...categoryFormData, displayOrder: parseInt(e.target.value) || 0 })}
                placeholder="0"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="category-active"
                checked={categoryFormData.isActive}
                onChange={(e) => setCategoryFormData({ ...categoryFormData, isActive: e.target.checked })}
                className="rounded"
              />
              <Label htmlFor="category-active" className="cursor-pointer">
                Category is active
              </Label>
            </div>
          </div>
          {actionLoading && (
            <div className="py-4">
              <Cloud9Loader className="scale-75" />
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCategoryDialogOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddCategory}
              disabled={actionLoading}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {actionLoading ? "Adding..." : "Add Category"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Category Dialog */}
      <Dialog open={editCategoryDialogOpen} onOpenChange={setEditCategoryDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Category</DialogTitle>
            <DialogDescription>
              Update the category details.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-category-name">Category Name *</Label>
              <Input
                id="edit-category-name"
                value={categoryFormData.name}
                onChange={(e) => setCategoryFormData({ ...categoryFormData, name: e.target.value })}
                placeholder="e.g., Appetizers, Main Course"
              />
            </div>
            <div>
              <Label htmlFor="edit-category-description">Description</Label>
              <Textarea
                id="edit-category-description"
                value={categoryFormData.description}
                onChange={(e) => setCategoryFormData({ ...categoryFormData, description: e.target.value })}
                placeholder="Brief description of this category"
                rows={3}
              />
            </div>
            <div>
              <Label htmlFor="edit-category-order">Display Order</Label>
              <Input
                id="edit-category-order"
                type="number"
                value={categoryFormData.displayOrder}
                onChange={(e) => setCategoryFormData({ ...categoryFormData, displayOrder: parseInt(e.target.value) || 0 })}
                placeholder="0"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="edit-category-active"
                checked={categoryFormData.isActive}
                onChange={(e) => setCategoryFormData({ ...categoryFormData, isActive: e.target.checked })}
                className="rounded"
              />
              <Label htmlFor="edit-category-active" className="cursor-pointer">
                Category is active
              </Label>
            </div>
          </div>
          {actionLoading && (
            <div className="py-4">
              <Cloud9Loader className="scale-75" />
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditCategoryDialogOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={submitEditCategory}
              disabled={actionLoading}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {actionLoading ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Category Dialog */}
      <Dialog open={deleteCategoryDialogOpen} onOpenChange={setDeleteCategoryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Category</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this category? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {selectedCategory && (
            <div className="py-4 space-y-2">
              <p className="text-sm">
                <strong>Name:</strong> {selectedCategory.name}
              </p>
              <p className="text-sm">
                <strong>Slug:</strong> {selectedCategory.slug}
              </p>
              <p className="text-sm">
                <strong>Items:</strong> {selectedCategory.itemCount}
              </p>
              {selectedCategory.itemCount > 0 && (
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mt-3">
                  <p className="text-sm text-orange-800">
                    ⚠️ This category has {selectedCategory.itemCount} menu item(s). You must reassign or delete them before removing this category.
                  </p>
                </div>
              )}
            </div>
          )}
          {actionLoading && (
            <div className="py-4">
              <Cloud9Loader className="scale-75" />
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteCategoryDialogOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={submitDeleteCategory}
              disabled={actionLoading || (selectedCategory?.itemCount || 0) > 0}
            >
              {actionLoading ? "Deleting..." : "Delete Category"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Details Dialog */}
      <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Menu Item Details</DialogTitle>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-4">
              {selectedItem.imageUrl && (
                <div className="relative h-64 w-full bg-gray-100 rounded-lg overflow-hidden">
                  <Image
                    src={selectedItem.imageUrl}
                    alt={selectedItem.name}
                    fill
                    className="object-cover"
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Item ID</Label>
                  <p className="font-medium">#{selectedItem.id}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Status</Label>
                  <div className="mt-1">
                    <Badge variant={selectedItem.isAvailable ? "default" : "secondary"}>
                      {selectedItem.isAvailable ? "Available" : "Unavailable"}
                    </Badge>
                  </div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Name</Label>
                  <p className="font-medium">{selectedItem.name}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Price</Label>
                  <p className="font-medium text-orange-500">NPR {selectedItem.price.toFixed(2)}</p>
                </div>
                <div className="col-span-2">
                  <Label className="text-muted-foreground">Category</Label>
                  <p className="font-medium capitalize">{selectedItem.category.replace("-", " ")}</p>
                </div>
                <div className="col-span-2">
                  <Label className="text-muted-foreground">Description</Label>
                  <p className="font-medium">{selectedItem.description}</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Item Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Menu Item</DialogTitle>
            <DialogDescription>
              Add a new item to your menu. Fill in all the details below.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="add-name">Name *</Label>
              <Input
                id="add-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter item name"
              />
            </div>
            <div>
              <Label htmlFor="add-description">Description *</Label>
              <Textarea
                id="add-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Enter item description"
                rows={3}
              />
            </div>
            <div>
              <Label htmlFor="add-price">Price (NPR) *</Label>
              <Input
                id="add-price"
                type="number"
                step="0.01"
                min="0"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="0.00"
              />
            </div>
            <div>
              <Label htmlFor="add-category">Category *</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData({ ...formData, category: value })}
              >
                <SelectTrigger id="add-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.slug}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <ImageUploadField
              value={formData.imageUrl}
              onChange={(url) => setFormData({ ...formData, imageUrl: url })}
              label="Menu Item Image"
              required={false}
            />
          </div>
          {actionLoading && (
            <div className="py-4">
              <Cloud9Loader className="scale-75" />
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAddDialogOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={submitAddItem}
              disabled={actionLoading}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {actionLoading ? "Adding..." : "Add Item"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Item Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Menu Item</DialogTitle>
            <DialogDescription>
              Update the details of this menu item.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-name">Name *</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter item name"
              />
            </div>
            <div>
              <Label htmlFor="edit-description">Description *</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Enter item description"
                rows={3}
              />
            </div>
            <div>
              <Label htmlFor="edit-price">Price (NPR) *</Label>
              <Input
                id="edit-price"
                type="number"
                step="0.01"
                min="0"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="0.00"
              />
            </div>
            <div>
              <Label htmlFor="edit-category">Category *</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData({ ...formData, category: value })}
              >
                <SelectTrigger id="edit-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.slug}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <ImageUploadField
              value={formData.imageUrl}
              onChange={(url) => setFormData({ ...formData, imageUrl: url })}
              label="Menu Item Image"
              required={false}
            />
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="edit-isAvailable"
                checked={formData.isAvailable}
                onChange={(e) => setFormData({ ...formData, isAvailable: e.target.checked })}
                className="rounded"
              />
              <Label htmlFor="edit-isAvailable" className="cursor-pointer">
                Item is available for ordering
              </Label>
            </div>
          </div>
          {actionLoading && (
            <div className="py-4">
              <Cloud9Loader className="scale-75" />
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={submitEditItem}
              disabled={actionLoading}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {actionLoading ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Item Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Menu Item</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this item? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {selectedItem && (
            <div className="py-4 space-y-2">
              <p className="text-sm">
                <strong>Name:</strong> {selectedItem.name}
              </p>
              <p className="text-sm">
                <strong>Price:</strong> NPR {selectedItem.price.toFixed(2)}
              </p>
              <p className="text-sm">
                <strong>Category:</strong> {selectedItem.category.replace("-", " ")}
              </p>
            </div>
          )}
          {actionLoading && (
            <div className="py-4">
              <Cloud9Loader className="scale-75" />
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={submitDeleteItem}
              disabled={actionLoading}
            >
              {actionLoading ? "Deleting..." : "Delete Item"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Review Management Dialog */}
      <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">
              Manage Reviews - {selectedItemForReviews?.name}
            </DialogTitle>
            <DialogDescription>
              View and moderate user reviews for this menu item
            </DialogDescription>
          </DialogHeader>
          {selectedItemForReviews && (
            <ReviewSection
              menuItemId={selectedItemForReviews.id}
              menuItemName={selectedItemForReviews.name}
              isAdmin={true}
            />
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
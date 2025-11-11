"use client";

import { useState, useEffect } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Search, Pencil, Trash2, Mail, Eye, Wifi, Smartphone, Signal, Battery, BatteryCharging } from "lucide-react";
import { Cloud9LoaderInline } from "@/components/ui/Cloud9Loader";
import { useRouter } from "next/navigation";

interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  gender: string | null;
  location: string | null;
  browser: string | null;
  device: string | null;
  deviceModel: string | null;
  networkType: string | null;
  connectionSpeed: string | null;
  connectionQuality: string | null;
  batteryLevel: string | null;
  batteryCharging: boolean | null;
  batteryLastUpdated: string | null;
  visitCount: number;
  isAdmin: boolean;
  createdAt: string;
  dateOfBirth: string | null;
}

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [editFormData, setEditFormData] = useState({ 
    name: "", 
    email: "",
    phone: "",
    location: "",
    gender: "unspecified",
    sendNotification: true
  });
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch("/api/admin/users", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUsers(data.users || []);
      } else {
        toast.error("Failed to fetch users");
      }
    } catch (error) {
      console.error("Error fetching users:", error);
      toast.error("Error loading users");
    } finally {
      setLoading(false);
    }
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setEditFormData({ 
      name: user.name, 
      email: user.email,
      phone: user.phone || "",
      location: user.location || "",
      gender: user.gender || "unspecified",
      sendNotification: true
    });
    setEditDialogOpen(true);
  };

  const handleDeleteUser = (user: User) => {
    setSelectedUser(user);
    setDeleteDialogOpen(true);
  };

  const handleViewDetails = (user: User) => {
    setSelectedUser(user);
    setDetailsDialogOpen(true);
  };

  const submitEditUser = async () => {
    if (!selectedUser) return;

    if (!editFormData.name.trim() || !editFormData.email.trim()) {
      toast.error("Name and email are required");
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(editFormData.email)) {
      toast.error("Please enter a valid email address");
      return;
    }

    // Validate phone format if provided - UPDATED VALIDATION
    if (editFormData.phone && editFormData.phone.trim() !== "") {
      let phoneValue = editFormData.phone.trim();
      
      // Auto-normalize: Remove +977 prefix if present
      if (phoneValue.startsWith('+977')) {
        phoneValue = phoneValue.substring(4);
      } else if (phoneValue.startsWith('977')) {
        phoneValue = phoneValue.substring(3);
      }
      
      // Validate 10-digit phone format starting with 98
      const phoneRegex = /^98\d{8}$/;
      if (!phoneRegex.test(phoneValue)) {
        toast.error("Phone must be exactly 10 digits starting with 98 (e.g., 9812345678)");
        return;
      }
      
      // Update the phone value with normalized format
      editFormData.phone = phoneValue;
    }

    setActionLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");
      
      const response = await fetch(`/api/admin/users/${selectedUser.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editFormData.name,
          email: editFormData.email,
          phone: editFormData.phone || null,
          location: editFormData.location || null,
          gender: editFormData.gender === "unspecified" ? null : editFormData.gender,
          sendNotification: editFormData.sendNotification,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        toast.success(
          data.notificationSent 
            ? "User updated successfully. Notification sent to the user."
            : "User updated successfully"
        );
        setEditDialogOpen(false);
        fetchUsers();
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to update user");
      }
    } catch (error) {
      console.error("Error updating user:", error);
      toast.error("Failed to update user");
    } finally {
      setActionLoading(false);
    }
  };

  const submitDeleteUser = async () => {
    if (!selectedUser) return;

    setActionLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/admin/users/${selectedUser.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        toast.success("User deleted successfully");
        setDeleteDialogOpen(false);
        fetchUsers();
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to delete user");
      }
    } catch (error) {
      console.error("Error deleting user:", error);
      toast.error("Failed to delete user");
    } finally {
      setActionLoading(false);
    }
  };

  const filteredUsers = users.filter((user) =>
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (user.phone && user.phone.includes(searchTerm))
  );

  // Helper function to format network type for display
  const formatNetworkType = (type: string | null) => {
    if (!type || type === "unknown") return null;
    
    const icons: Record<string, typeof Wifi> = {
      wifi: Wifi,
      cellular: Smartphone,
      ethernet: Signal,
    };
    
    const Icon = icons[type.toLowerCase()] || Signal;
    const label = type.charAt(0).toUpperCase() + type.slice(1);
    
    return { Icon, label };
  };

  // Helper function to format connection speed
  const formatConnectionSpeed = (speed: string | null) => {
    if (!speed || speed === "unknown") return "Unknown";
    return speed.toUpperCase();
  };

  // Helper function to format battery display
  const formatBatteryDisplay = (level: string | null, charging: boolean | null) => {
    if (!level) return null;
    
    const batteryPercentage = parseInt(level.replace('%', ''));
    const Icon = charging ? BatteryCharging : Battery;
    
    let colorClass = "text-green-600";
    if (batteryPercentage < 20) colorClass = "text-red-600";
    else if (batteryPercentage < 50) colorClass = "text-orange-600";
    
    return { Icon, level, charging, colorClass, percentage: batteryPercentage };
  };

  if (loading) {
    return (
      <AdminLayout>
        <Cloud9LoaderInline message="Loading users..." />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-primary">User Management</h1>
          <p className="text-muted-foreground mt-1">
            View and manage all registered users
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-primary">{users.length}</div>
              <p className="text-xs text-muted-foreground mt-1">Total Users</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-orange-600">
                {users.filter(u => u.isAdmin).length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Admin Users</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-blue-600">
                {users.filter(u => !u.isAdmin).length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Regular Users</p>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <Card>
          <CardHeader>
            <CardTitle>Search Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, phone, or ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Users Table */}
        <Card>
          <CardHeader>
            <CardTitle>Users ({filteredUsers.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No users found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Visits</TableHead>
                      <TableHead>Joined Date</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">{user.name}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>{user.phone || "N/A"}</TableCell>
                        <TableCell>
                          {user.isAdmin ? (
                            <Badge className="bg-orange-500">Admin</Badge>
                          ) : (
                            <Badge variant="secondary">User</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{user.visitCount || 0}</Badge>
                        </TableCell>
                        <TableCell>
                          {new Date(user.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => handleViewDetails(user)}
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => handleEditUser(user)}
                              title="Edit User"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => handleDeleteUser(user)}
                              className="text-red-500 hover:text-red-600"
                              disabled={user.isAdmin}
                              title="Delete User"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* View Details Dialog */}
      <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">User Details</DialogTitle>
            <DialogDescription>Complete user information and activity</DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-6">
              {/* User Status Badge */}
              <div className="flex items-center gap-3 pb-4 border-b">
                {selectedUser.isAdmin ? (
                  <Badge className="bg-orange-500 text-lg px-4 py-1">Admin User</Badge>
                ) : (
                  <Badge variant="secondary" className="text-lg px-4 py-1">Regular User</Badge>
                )}
                <Badge variant="outline" className="text-sm">
                  {selectedUser.visitCount || 0} visits
                </Badge>
              </div>

              {/* Beautiful Details Table */}
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableBody>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30 w-1/3">User ID</TableCell>
                      <TableCell className="font-mono text-sm">{selectedUser.id}</TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30">Full Name</TableCell>
                      <TableCell className="font-medium">{selectedUser.name}</TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30">Email Address</TableCell>
                      <TableCell className="font-medium">{selectedUser.email}</TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30">Phone Number</TableCell>
                      <TableCell className="font-medium">
                        {selectedUser.phone || (
                          <span className="text-muted-foreground italic">Not provided</span>
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30">Gender</TableCell>
                      <TableCell className="font-medium capitalize">
                        {selectedUser.gender || (
                          <span className="text-muted-foreground italic">Not specified</span>
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30">Location</TableCell>
                      <TableCell className="font-medium">
                        {selectedUser.location || (
                          <span className="text-muted-foreground italic">Not provided</span>
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30">Date of Birth</TableCell>
                      <TableCell className="font-medium">
                        {selectedUser.dateOfBirth ? (
                          new Date(selectedUser.dateOfBirth).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })
                        ) : (
                          <span className="text-muted-foreground italic">Not provided</span>
                        )}
                      </TableCell>
                    </TableRow>
                    
                    {/* System Information Section */}
                    <TableRow className="bg-blue-50 dark:bg-blue-950/20">
                      <TableCell colSpan={2} className="font-bold text-blue-700 dark:text-blue-400">
                        System Information
                      </TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30">Browser</TableCell>
                      <TableCell className="font-medium">
                        {selectedUser.browser || (
                          <span className="text-muted-foreground italic">Unknown</span>
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30">Device Type</TableCell>
                      <TableCell className="font-medium capitalize">
                        {selectedUser.device || (
                          <span className="text-muted-foreground italic">Unknown</span>
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30">Device Model / OS</TableCell>
                      <TableCell className="font-medium">
                        {selectedUser.deviceModel || (
                          <span className="text-muted-foreground italic">Unknown</span>
                        )}
                      </TableCell>
                    </TableRow>
                    
                    {/* Network Information Section */}
                    <TableRow className="bg-green-50 dark:bg-green-950/20">
                      <TableCell colSpan={2} className="font-bold text-green-700 dark:text-green-400">
                        Network Information
                      </TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30">Network Type</TableCell>
                      <TableCell>
                        {selectedUser.networkType && selectedUser.networkType !== "unknown" ? (
                          <div className="flex items-center gap-2">
                            {(() => {
                              const networkInfo = formatNetworkType(selectedUser.networkType);
                              if (!networkInfo) return <span className="text-muted-foreground italic">Unknown</span>;
                              const { Icon, label } = networkInfo;
                              return (
                                <>
                                  <Icon className="h-4 w-4 text-green-600" />
                                  <span className="font-medium capitalize">{label}</span>
                                </>
                              );
                            })()}
                          </div>
                        ) : (
                          <span className="text-muted-foreground italic">Unknown</span>
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30">Connection Speed</TableCell>
                      <TableCell>
                        {selectedUser.connectionSpeed && selectedUser.connectionSpeed !== "unknown" ? (
                          <Badge variant="outline" className="font-semibold">
                            {formatConnectionSpeed(selectedUser.connectionSpeed)}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground italic">Unknown</span>
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30">Connection Quality</TableCell>
                      <TableCell className="font-medium text-sm">
                        {selectedUser.connectionQuality && selectedUser.connectionQuality !== "unknown" ? (
                          <span className="text-muted-foreground">{selectedUser.connectionQuality}</span>
                        ) : (
                          <span className="text-muted-foreground italic">Unknown</span>
                        )}
                      </TableCell>
                    </TableRow>
                    
                    {/* Battery Information Section */}
                    <TableRow className="bg-amber-50 dark:bg-amber-950/20">
                      <TableCell colSpan={2} className="font-bold text-amber-700 dark:text-amber-400">
                        Battery Information
                      </TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30">Battery Level</TableCell>
                      <TableCell>
                        {(() => {
                          const batteryInfo = formatBatteryDisplay(selectedUser.batteryLevel, selectedUser.batteryCharging);
                          if (!batteryInfo) {
                            return <span className="text-muted-foreground italic">Not available</span>;
                          }
                          const { Icon, level, charging, colorClass } = batteryInfo;
                          return (
                            <div className="flex items-center gap-2">
                              <Icon className={`h-5 w-5 ${colorClass}`} />
                              <span className={`font-bold ${colorClass}`}>{level}</span>
                              {charging && (
                                <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-300">
                                  Charging
                                </Badge>
                              )}
                            </div>
                          );
                        })()}
                      </TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30">Battery Last Updated</TableCell>
                      <TableCell className="font-medium text-sm">
                        {selectedUser.batteryLastUpdated ? (
                          <span className="text-muted-foreground">
                            {new Date(selectedUser.batteryLastUpdated).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        ) : (
                          <span className="text-muted-foreground italic">Never</span>
                        )}
                      </TableCell>
                    </TableRow>
                    
                    {/* Account Information Section */}
                    <TableRow className="bg-purple-50 dark:bg-purple-950/20">
                      <TableCell colSpan={2} className="font-bold text-purple-700 dark:text-purple-400">
                        Account Information
                      </TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30">Total Visits</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-semibold">
                          {selectedUser.visitCount || 0} visits
                        </Badge>
                      </TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30">Account Created</TableCell>
                      <TableCell className="font-medium">
                        {new Date(selectedUser.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </TableCell>
                    </TableRow>
                    <TableRow className="hover:bg-muted/50">
                      <TableCell className="font-semibold bg-muted/30">Account Type</TableCell>
                      <TableCell>
                        {selectedUser.isAdmin ? (
                          <Badge className="bg-orange-500">Administrator</Badge>
                        ) : (
                          <Badge variant="secondary">Regular User</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => {
                    setDetailsDialogOpen(false);
                    handleEditUser(selectedUser);
                  }}
                >
                  <Pencil className="h-4 w-4 mr-2" />
                  Edit User
                </Button>
                <Button
                  variant="outline"
                  onClick={() => router.push(`/admin/users/${selectedUser.id}/analytics`)}
                  className="bg-blue-500 hover:bg-blue-600 text-white"
                >
                  View Analytics
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              Update user information. A notification can be sent to inform the user of changes.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-name">Name *</Label>
                <Input
                  id="edit-name"
                  value={editFormData.name}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, name: e.target.value })
                  }
                  placeholder="Enter name"
                />
              </div>
              <div>
                <Label htmlFor="edit-email">Email *</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={editFormData.email}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, email: e.target.value })
                  }
                  placeholder="Enter email"
                />
              </div>
              <div>
                <Label htmlFor="edit-phone">Phone</Label>
                <Input
                  id="edit-phone"
                  value={editFormData.phone}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, phone: e.target.value })
                  }
                  placeholder="9812345678"
                  maxLength={14}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Format: 98XXXXXXXX (10 digits starting with 98)
                </p>
              </div>
              <div>
                <Label htmlFor="edit-location">Location</Label>
                <Input
                  id="edit-location"
                  value={editFormData.location}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, location: e.target.value })
                  }
                  placeholder="Enter location"
                />
              </div>
              <div>
                <Label htmlFor="edit-gender">Gender</Label>
                <Select
                  value={editFormData.gender}
                  onValueChange={(value) =>
                    setEditFormData({ ...editFormData, gender: value })
                  }
                >
                  <SelectTrigger id="edit-gender">
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unspecified">Not specified</SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center space-x-2 pt-4 border-t">
              <Checkbox
                id="send-notification"
                checked={editFormData.sendNotification}
                onCheckedChange={(checked) =>
                  setEditFormData({ ...editFormData, sendNotification: checked as boolean })
                }
              />
              <label
                htmlFor="send-notification"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center gap-2"
              >
                <Mail className="h-4 w-4" />
                Send notification to user about profile changes
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={submitEditUser}
              disabled={actionLoading}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {actionLoading ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete User Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete User</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this user? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="py-4 space-y-2">
              <p className="text-sm">
                <strong>Name:</strong> {selectedUser.name}
              </p>
              <p className="text-sm">
                <strong>Email:</strong> {selectedUser.email}
              </p>
              {selectedUser.isAdmin && (
                <p className="text-sm text-red-600 font-medium">
                  ⚠️ Cannot delete admin users
                </p>
              )}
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
              onClick={submitDeleteUser}
              disabled={actionLoading || selectedUser?.isAdmin}
            >
              {actionLoading ? "Deleting..." : "Delete User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
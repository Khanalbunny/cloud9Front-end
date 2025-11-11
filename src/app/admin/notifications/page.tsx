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
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Send, Bell, Users, User, AlertCircle, Info, CheckCircle } from "lucide-react";

interface User {
  id: string;
  name: string;
  email: string;
}

interface NotificationFormData {
  title: string;
  message: string;
  type: "info" | "warning" | "success" | "error";
  sendToAll: boolean;
  selectedUserIds: string[];
}

export default function AdminNotificationsPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [formData, setFormData] = useState<NotificationFormData>({
    title: "",
    message: "",
    type: "info",
    sendToAll: true,
    selectedUserIds: [],
  });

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

  const handleUserSelection = (userId: string, checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      selectedUserIds: checked
        ? [...prev.selectedUserIds, userId]
        : prev.selectedUserIds.filter((id) => id !== userId),
    }));
  };

  const handleSelectAll = () => {
    setFormData((prev) => ({
      ...prev,
      selectedUserIds: prev.selectedUserIds.length === users.length ? [] : users.map((u) => u.id),
    }));
  };

  const handleSendNotification = async () => {
    // Validation
    if (!formData.title.trim()) {
      toast.error("Please enter a notification title");
      return;
    }

    if (!formData.message.trim()) {
      toast.error("Please enter a notification message");
      return;
    }

    if (!formData.sendToAll && formData.selectedUserIds.length === 0) {
      toast.error("Please select at least one user or choose 'Send to All Users'");
      return;
    }

    setSending(true);
    try {
      const token = localStorage.getItem("bearer_token");
      
      // Prepare notification data
      const notificationData = {
        title: formData.title.trim(),
        message: formData.message.trim(),
        type: formData.type,
        userIds: formData.sendToAll ? users.map(u => u.id) : formData.selectedUserIds,
      };

      const response = await fetch("/api/notifications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(notificationData),
      });

      if (response.ok) {
        const recipientCount = formData.sendToAll ? users.length : formData.selectedUserIds.length;
        toast.success(`Notification sent successfully to ${recipientCount} user${recipientCount !== 1 ? 's' : ''}!`);
        
        // Reset form
        setFormData({
          title: "",
          message: "",
          type: "info",
          sendToAll: true,
          selectedUserIds: [],
        });
      } else {
        const data = await response.json();
        toast.error(data.error || "Failed to send notification");
      }
    } catch (error) {
      console.error("Error sending notification:", error);
      toast.error("Failed to send notification");
    } finally {
      setSending(false);
    }
  };

  const filteredUsers = users.filter((user) =>
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getNotificationTypeIcon = (type: string) => {
    switch (type) {
      case "info":
        return <Info className="h-5 w-5 text-blue-500" />;
      case "warning":
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case "error":
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Bell className="h-5 w-5" />;
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-primary">Notifications</h1>
          <p className="text-muted-foreground mt-1">
            Send notifications to all users or selected individuals
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-orange-100 rounded-full">
                  <Users className="h-6 w-6 text-orange-500" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-primary">{users.length}</div>
                  <p className="text-xs text-muted-foreground">Total Users</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-100 rounded-full">
                  <User className="h-6 w-6 text-blue-500" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-primary">
                    {formData.sendToAll ? users.length : formData.selectedUserIds.length}
                  </div>
                  <p className="text-xs text-muted-foreground">Selected Recipients</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-green-100 rounded-full">
                  <Bell className="h-6 w-6 text-green-500" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-primary capitalize">{formData.type}</div>
                  <p className="text-xs text-muted-foreground">Notification Type</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Notification Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="h-5 w-5" />
                Send Notification
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Enter notification title"
                  maxLength={100}
                />
              </div>

              <div>
                <Label htmlFor="message">Message *</Label>
                <Textarea
                  id="message"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Enter notification message"
                  rows={5}
                  maxLength={500}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {formData.message.length}/500 characters
                </p>
              </div>

              <div>
                <Label htmlFor="type">Notification Type</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value: any) => setFormData({ ...formData, type: value })}
                >
                  <SelectTrigger id="type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="info">
                      <div className="flex items-center gap-2">
                        <Info className="h-4 w-4 text-blue-500" />
                        Info
                      </div>
                    </SelectItem>
                    <SelectItem value="success">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        Success
                      </div>
                    </SelectItem>
                    <SelectItem value="warning">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-yellow-500" />
                        Warning
                      </div>
                    </SelectItem>
                    <SelectItem value="error">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-red-500" />
                        Error
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="pt-4 border-t">
                <div className="flex items-center space-x-2 mb-4">
                  <Checkbox
                    id="sendToAll"
                    checked={formData.sendToAll}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, sendToAll: checked as boolean })
                    }
                  />
                  <Label
                    htmlFor="sendToAll"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                  >
                    Send to all users
                  </Label>
                </div>

                {formData.sendToAll && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-sm text-blue-700">
                      This notification will be sent to all {users.length} registered users.
                    </p>
                  </div>
                )}
              </div>

              <Button
                onClick={handleSendNotification}
                disabled={sending}
                className="w-full bg-orange-500 hover:bg-orange-600"
              >
                {sending ? (
                  <>Sending...</>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Send Notification
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* User Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Select Recipients
                </div>
                {!formData.sendToAll && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSelectAll}
                  >
                    {formData.selectedUserIds.length === users.length ? "Deselect All" : "Select All"}
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {formData.sendToAll ? (
                <div className="text-center py-12">
                  <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    Notification will be sent to all users
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Uncheck "Send to all users" to select specific recipients
                  </p>
                </div>
              ) : (
                <>
                  <div className="mb-4">
                    <Input
                      placeholder="Search users..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>

                  {loading ? (
                    <div className="space-y-2">
                      {[...Array(5)].map((_, i) => (
                        <Skeleton key={i} className="h-12 w-full" />
                      ))}
                    </div>
                  ) : filteredUsers.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No users found
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[400px] overflow-y-auto">
                      {filteredUsers.map((user) => (
                        <div
                          key={user.id}
                          className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <Checkbox
                            id={`user-${user.id}`}
                            checked={formData.selectedUserIds.includes(user.id)}
                            onCheckedChange={(checked) =>
                              handleUserSelection(user.id, checked as boolean)
                            }
                          />
                          <Label
                            htmlFor={`user-${user.id}`}
                            className="flex-1 cursor-pointer"
                          >
                            <p className="font-medium">{user.name}</p>
                            <p className="text-sm text-muted-foreground">{user.email}</p>
                          </Label>
                        </div>
                      ))}
                    </div>
                  )}

                  {!loading && filteredUsers.length > 0 && (
                    <div className="mt-4 text-sm text-muted-foreground">
                      {formData.selectedUserIds.length} of {users.length} users selected
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Preview Card */}
        {(formData.title || formData.message) && (
          <Card>
            <CardHeader>
              <CardTitle>Notification Preview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg p-4 bg-gray-50">
                <div className="flex items-start gap-3">
                  {getNotificationTypeIcon(formData.type)}
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg mb-1">
                      {formData.title || "Notification Title"}
                    </h3>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                      {formData.message || "Notification message will appear here..."}
                    </p>
                  </div>
                  <Badge variant="secondary" className="capitalize">
                    {formData.type}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}

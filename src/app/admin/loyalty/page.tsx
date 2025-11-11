"use client";

import { useState, useEffect } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Crown, TrendingUp, Users, Settings, History, Info } from "lucide-react";

interface LoyaltyUser {
  userId: string;
  userName: string;
  userEmail: string;
  pointsEarned: number;
  pointsRedeemed: number;
  currentBalance: number;
  conversionRate: number;
  redemptionValue: number;
}

interface LoyaltyTransaction {
  id: number;
  userId: string;
  userName: string;
  type: string;
  points: number;
  description: string;
  createdAt: string;
}

interface LoyaltySettings {
  conversionRate: number;
  pointsPerRupee: number;
}

export default function AdminLoyaltyPage() {
  const [users, setUsers] = useState<LoyaltyUser[]>([]);
  const [transactions, setTransactions] = useState<LoyaltyTransaction[]>([]);
  const [settings, setSettings] = useState<LoyaltySettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [adjustDialogOpen, setAdjustDialogOpen] = useState(false);
  const [settingsDialogOpen, setSettingsDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<LoyaltyUser | null>(null);
  const [adjustPoints, setAdjustPoints] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  
  // New state for clearer settings input
  const [rupeesPerPoint, setRupeesPerPoint] = useState("20");

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    // Update rupeesPerPoint when settings load
    if (settings?.conversionRate) {
      const rupees = Math.round(1 / settings.conversionRate);
      setRupeesPerPoint(rupees.toString());
    }
  }, [settings]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");

      // Fetch users
      const usersResponse = await fetch("/api/admin/loyalty/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (usersResponse.ok) {
        const usersData = await usersResponse.json();
        setUsers(Array.isArray(usersData) ? usersData : (usersData.users || []));
      }

      // Fetch transactions
      const transactionsResponse = await fetch("/api/admin/loyalty/transactions", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (transactionsResponse.ok) {
        const transactionsData = await transactionsResponse.json();
        setTransactions(Array.isArray(transactionsData) ? transactionsData : (transactionsData.transactions || []));
      }

      // Fetch settings
      const settingsResponse = await fetch("/api/admin/loyalty/settings", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (settingsResponse.ok) {
        const settingsData = await settingsResponse.json();
        
        // Handle both old and new API response formats
        if (settingsData.settings) {
          // New format with settings object
          const conversionRate = parseFloat(settingsData.settings.conversion_rate?.value || "0.05");
          setSettings({
            conversionRate,
            pointsPerRupee: 1 / conversionRate,
          });
        } else if (settingsData.conversionRate !== undefined) {
          // Old format with direct conversionRate
          setSettings(settingsData);
        } else {
          // Default fallback
          setSettings({
            conversionRate: 0.05,
            pointsPerRupee: 20,
          });
        }
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load loyalty data");
    } finally {
      setLoading(false);
    }
  };

  const handleAdjustPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    const points = parseInt(adjustPoints);
    if (isNaN(points) || points === 0) {
      toast.error("Please enter a valid points amount");
      return;
    }

    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch("/api/admin/loyalty/adjust", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          userId: selectedUser.userId,
          points,
          description: adjustReason || "Manual adjustment by admin",
        }),
      });

      if (response.ok) {
        toast.success("Points adjusted successfully");
        setAdjustDialogOpen(false);
        setAdjustPoints("");
        setAdjustReason("");
        setSelectedUser(null);
        fetchData();
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to adjust points");
      }
    } catch (error) {
      console.error("Error adjusting points:", error);
      toast.error("Failed to adjust points");
    }
  };

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const rupees = parseFloat(rupeesPerPoint);
    if (isNaN(rupees) || rupees <= 0) {
      toast.error("Please enter a valid amount (must be greater than 0)");
      return;
    }

    // Calculate conversion rate: if Rs.20 = 1 point, then 1 rupee = 0.05 points
    const newConversionRate = 1 / rupees;

    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch("/api/admin/loyalty/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          settings: {
            conversion_rate: newConversionRate.toString(),
          },
        }),
      });

      if (response.ok) {
        toast.success("Loyalty settings updated successfully! Changes will apply to new orders.");
        setSettingsDialogOpen(false);
        fetchData();
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to update settings");
      }
    } catch (error) {
      console.error("Error updating settings:", error);
      toast.error("Failed to update settings");
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const totalBalance = users.reduce((sum, user) => sum + user.currentBalance, 0);
  const totalEarned = users.reduce((sum, user) => sum + user.pointsEarned, 0);
  const totalRedeemed = users.reduce((sum, user) => sum + user.pointsRedeemed, 0);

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
            <h1 className="text-3xl font-bold mb-2">Loyalty Program Management</h1>
            <p className="text-muted-foreground">Manage customer loyalty points and rewards</p>
          </div>
          <Dialog open={settingsDialogOpen} onOpenChange={setSettingsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="cursor-pointer">
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Loyalty Program Settings</DialogTitle>
                <DialogDescription>
                  Configure how customers earn loyalty points from their purchases
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleUpdateSettings} className="space-y-6">
                <div className="space-y-4">
                  <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <div className="flex items-start gap-2">
                      <Info className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                      <div className="text-sm text-blue-900 dark:text-blue-100">
                        <p className="font-medium mb-1">How it works:</p>
                        <p className="text-blue-700 dark:text-blue-300">
                          When customers place orders, they earn loyalty points based on their order total.
                          Set how much money equals 1 loyalty point below.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="rupeesPerPoint" className="text-base font-semibold">
                      Points Earning Rule
                    </Label>
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <Label htmlFor="rupeesPerPoint" className="text-sm text-muted-foreground mb-1 block">
                          Rupees spent
                        </Label>
                        <Input
                          id="rupeesPerPoint"
                          type="number"
                          step="1"
                          min="1"
                          value={rupeesPerPoint}
                          onChange={(e) => setRupeesPerPoint(e.target.value)}
                          className="text-lg font-semibold"
                          required
                        />
                      </div>
                      <div className="text-2xl font-bold text-muted-foreground pt-6">=</div>
                      <div className="flex-1">
                        <Label className="text-sm text-muted-foreground mb-1 block">
                          Loyalty points earned
                        </Label>
                        <div className="h-10 flex items-center justify-center bg-muted rounded-md border">
                          <span className="text-lg font-bold">1</span>
                        </div>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">
                      Example: If a customer orders Rs. {rupeesPerPoint || "20"}, they earn <strong>1 loyalty point</strong>.
                      An order of Rs. {(parseFloat(rupeesPerPoint || "20") * 5).toFixed(0)} earns <strong>5 points</strong>.
                    </p>
                  </div>

                  <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                    <div className="text-sm">
                      <p className="font-medium text-amber-900 dark:text-amber-100 mb-1">
                        Current Setting:
                      </p>
                      <p className="text-amber-700 dark:text-amber-300">
                        Rs. {settings ? Math.round(1 / settings.conversionRate) : 20} = 1 point
                      </p>
                      <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">
                        💡 Lower values = customers earn points faster
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 justify-end pt-4 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSettingsDialogOpen(false)}
                    className="cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button type="submit" className="cursor-pointer">
                    Save Settings
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Active Points</CardTitle>
              <Crown className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalBalance.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">
                Worth Rs. {(totalBalance * (1 / (settings?.conversionRate || 0.05))).toFixed(2)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Earned</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalEarned.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">All-time points earned</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Active Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{users.length}</div>
              <p className="text-xs text-muted-foreground">Users with loyalty points</p>
            </CardContent>
          </Card>
        </div>

        {/* Users Table */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>User Loyalty Balances</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="text-right">Earned</TableHead>
                  <TableHead className="text-right">Redeemed</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead className="text-right">Worth</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.userId}>
                    <TableCell className="font-medium">{user.userName}</TableCell>
                    <TableCell>{user.userEmail}</TableCell>
                    <TableCell className="text-right">{user.pointsEarned}</TableCell>
                    <TableCell className="text-right">{user.pointsRedeemed}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant="secondary">{user.currentBalance}</Badge>
                    </TableCell>
                    <TableCell className="text-right">Rs. {user.redemptionValue}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedUser(user);
                          setAdjustDialogOpen(true);
                        }}
                        className="cursor-pointer"
                      >
                        Adjust
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {users.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No loyalty users found
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Transactions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Recent Transactions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Points</TableHead>
                  <TableHead>Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.slice(0, 20).map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell>{formatDate(transaction.createdAt)}</TableCell>
                    <TableCell>{transaction.userName}</TableCell>
                    <TableCell>
                      <Badge variant={transaction.type === "earned" ? "default" : "secondary"}>
                        {transaction.type}
                      </Badge>
                    </TableCell>
                    <TableCell className={`text-right font-medium ${transaction.points > 0 ? "text-green-600" : "text-red-600"}`}>
                      {transaction.points > 0 ? "+" : ""}{transaction.points}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{transaction.description}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {transactions.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No transactions found
              </div>
            )}
          </CardContent>
        </Card>

        {/* Adjust Points Dialog */}
        <Dialog open={adjustDialogOpen} onOpenChange={setAdjustDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adjust Points for {selectedUser?.userName}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAdjustPoints} className="space-y-4">
              <div>
                <Label>Current Balance</Label>
                <p className="text-2xl font-bold">{selectedUser?.currentBalance} points</p>
              </div>
              <div>
                <Label>Points to Add/Remove</Label>
                <Input
                  type="number"
                  value={adjustPoints}
                  onChange={(e) => setAdjustPoints(e.target.value)}
                  placeholder="Enter positive or negative number"
                  required
                />
                <p className="text-sm text-muted-foreground mt-1">
                  Use positive numbers to add points, negative to remove
                </p>
              </div>
              <div>
                <Label>Reason</Label>
                <Input
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="Optional reason for adjustment"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setAdjustDialogOpen(false);
                    setAdjustPoints("");
                    setAdjustReason("");
                    setSelectedUser(null);
                  }}
                  className="cursor-pointer"
                >
                  Cancel
                </Button>
                <Button type="submit" className="cursor-pointer">
                  Adjust Points
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
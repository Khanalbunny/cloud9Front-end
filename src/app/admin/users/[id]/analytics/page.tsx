"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Cloud9LoaderInline } from "@/components/ui/Cloud9Loader";
import { toast } from "sonner";
import { ArrowLeft, Clock, Monitor, Smartphone, Eye, ShoppingCart, MapPin, Battery, BatteryCharging, DollarSign, Gift, Crown, Tag } from "lucide-react";

interface UserAnalytics {
  userId: string;
  userName: string;
  userEmail: string;
  analytics: {
    visitCount: number;
    lastVisitAt: Date | null;
    totalTimeSpent: number;
    browser: string | null;
    device: string | null;
    deviceModel: string | null;
    latitude: number | null;
    longitude: number | null;
    pageVisits: number;
    batteryLevel: string | null;
    batteryCharging: boolean | null;
    batteryLastUpdated: Date | null;
  };
  aggregateStats: {
    totalSessions: number;
    totalDuration: number;
    totalPages: number;
    totalOrders: number;
    totalSpent: number;
    averageSessionDuration: number;
    mostUsedBrowser: string | null;
    mostUsedDevice: string | null;
  };
  loyaltyStats: {
    currentBalance: number;
    totalPointsUsed: number;
  };
  promoStats: {
    hasUsedPromo: boolean;
    promoCodesUsed: string[];
  };
  sessions: Array<{
    id: number;
    browser: string;
    device: string;
    deviceModel: string | null;
    startTime: Date;
    endTime: Date | null;
    duration: number;
    pagesVisited: number;
    ordersPlaced: number;
  }>;
}

export default function UserAnalyticsPage() {
  const params = useParams();
  const router = useRouter();
  const userId = params.id as string;

  const [analytics, setAnalytics] = useState<UserAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
    
    // Auto-refresh every 30 seconds for real-time data
    const interval = setInterval(fetchAnalytics, 30000);
    return () => clearInterval(interval);
  }, [userId]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch(`/api/admin/users/${userId}/analytics`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setAnalytics(data);
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to fetch analytics");
      }
    } catch (error) {
      console.error("Error fetching analytics:", error);
      toast.error("Error loading analytics");
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  const formatDate = (date: Date | null) => {
    if (!date) return "Never";
    return new Date(date).toLocaleString();
  };

  if (loading) {
    return (
      <AdminLayout>
        <Cloud9LoaderInline message="Loading user analytics..." />
      </AdminLayout>
    );
  }

  if (!analytics) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">No analytics data found</p>
          <Button
            variant="outline"
            onClick={() => router.back()}
            className="mt-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Go Back
          </Button>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.back()}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <h1 className="text-3xl font-bold text-primary">User Analytics</h1>
            </div>
            <p className="text-muted-foreground ml-12">
              {analytics.userName} ({analytics.userEmail})
            </p>
          </div>
          <Badge variant="outline" className="text-xs">
            Auto-refreshes every 30s
          </Badge>
        </div>

        {/* Overview Cards - Row 1 */}
        <div className="grid md:grid-cols-6 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-2">
                <Eye className="h-5 w-5 text-blue-500" />
                <p className="text-sm text-muted-foreground">Page Visits</p>
              </div>
              <div className="text-2xl font-bold">{analytics.analytics.pageVisits || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="h-5 w-5 text-green-500" />
                <p className="text-sm text-muted-foreground">Time Spent</p>
              </div>
              <div className="text-2xl font-bold">
                {formatDuration(analytics.analytics.totalTimeSpent)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-2">
                <Monitor className="h-5 w-5 text-purple-500" />
                <p className="text-sm text-muted-foreground">Sessions</p>
              </div>
              <div className="text-2xl font-bold">
                {analytics.aggregateStats.totalSessions}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-2">
                <ShoppingCart className="h-5 w-5 text-orange-500" />
                <p className="text-sm text-muted-foreground">Total Orders</p>
              </div>
              <div className="text-2xl font-bold">
                {analytics.aggregateStats.totalOrders}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="h-5 w-5 text-emerald-500" />
                <p className="text-sm text-muted-foreground">Total Spent</p>
              </div>
              <div className="text-2xl font-bold">
                Rs. {analytics.aggregateStats.totalSpent || 0}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-2">
                <MapPin className="h-5 w-5 text-red-500" />
                <p className="text-sm text-muted-foreground">Location</p>
              </div>
              <div className="text-sm font-mono">
                {analytics.analytics.latitude && analytics.analytics.longitude ? (
                  <div>
                    <div>{analytics.analytics.latitude.toFixed(6)}</div>
                    <div>{analytics.analytics.longitude.toFixed(6)}</div>
                  </div>
                ) : (
                  <div className="text-muted-foreground">Not tracked</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Location, Battery, Loyalty & Promo Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Location Card */}
          {analytics.analytics.latitude && analytics.analytics.longitude && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-red-500" />
                  Location
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div>
                  <p className="text-xs text-muted-foreground">Latitude</p>
                  <p className="text-sm font-mono font-semibold">
                    {analytics.analytics.latitude.toFixed(6)}°
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Longitude</p>
                  <p className="text-sm font-mono font-semibold">
                    {analytics.analytics.longitude.toFixed(6)}°
                  </p>
                </div>
                <a
                  href={`https://www.google.com/maps?q=${analytics.analytics.latitude},${analytics.analytics.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-500 hover:underline text-xs block mt-2"
                >
                  View on Maps →
                </a>
              </CardContent>
            </Card>
          )}

          {/* Battery Status Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                {analytics.analytics.batteryCharging ? (
                  <BatteryCharging className="h-4 w-4 text-green-500" />
                ) : (
                  <Battery className="h-4 w-4 text-yellow-500" />
                )}
                Battery Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {analytics.analytics.batteryLevel ? (
                <>
                  <div>
                    <p className="text-xs text-muted-foreground">Current Level</p>
                    <p className="text-2xl font-bold text-green-600">
                      {analytics.analytics.batteryLevel}%
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Charging</p>
                    <Badge className={analytics.analytics.batteryCharging ? "bg-green-500" : "bg-gray-500"}>
                      {analytics.analytics.batteryCharging ? "Yes" : "No"}
                    </Badge>
                  </div>
                  {analytics.analytics.batteryLastUpdated && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Updated: {formatDate(analytics.analytics.batteryLastUpdated)}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Not tracked</p>
              )}
            </CardContent>
          </Card>

          {/* Loyalty Points Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Crown className="h-4 w-4 text-purple-500" />
                Loyalty Points
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div>
                <p className="text-xs text-muted-foreground">Current Balance</p>
                <p className="text-2xl font-bold text-purple-600">
                  {analytics.loyaltyStats.currentBalance} pts
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Used</p>
                <p className="text-sm font-semibold">
                  {analytics.loyaltyStats.totalPointsUsed} pts
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Promo Usage Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Gift className="h-4 w-4 text-orange-500" />
                Promo Usage
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div>
                <p className="text-xs text-muted-foreground">Has Used Promo</p>
                <Badge className={analytics.promoStats.hasUsedPromo ? "bg-green-500" : "bg-gray-500"}>
                  {analytics.promoStats.hasUsedPromo ? "Yes" : "No"}
                </Badge>
              </div>
              {analytics.promoStats.promoCodesUsed.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Codes Used</p>
                  <div className="flex flex-wrap gap-1">
                    {analytics.promoStats.promoCodesUsed.map((code, idx) => (
                      <Badge key={idx} variant="outline" className="text-xs">
                        <Tag className="h-3 w-3 mr-1" />
                        {code}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Device & Browser Info */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Current Device Information</CardTitle>
              <CardDescription>Most recent device used by this user</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Browser</p>
                <Badge variant="outline" className="text-base">
                  {analytics.analytics.browser || "Not tracked"}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Device Type</p>
                <Badge variant="outline" className="text-base capitalize">
                  {analytics.analytics.device || "Not tracked"}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Device Model</p>
                <Badge variant="outline" className="text-base">
                  {analytics.analytics.deviceModel || "Not tracked"}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Last Visit</p>
                <p className="text-sm font-medium">
                  {formatDate(analytics.analytics.lastVisitAt)}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Aggregate Statistics</CardTitle>
              <CardDescription>Overall activity summary</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Most Used Browser</p>
                <Badge variant="outline" className="text-base">
                  {analytics.aggregateStats.mostUsedBrowser || "N/A"}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Most Used Device</p>
                <Badge variant="outline" className="text-base capitalize">
                  {analytics.aggregateStats.mostUsedDevice || "N/A"}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Average Session Duration</p>
                <p className="text-sm font-medium">
                  {formatDuration(analytics.aggregateStats.averageSessionDuration)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total Pages Visited</p>
                <p className="text-sm font-medium">
                  {analytics.aggregateStats.totalPages} pages
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Session History */}
        <Card>
          <CardHeader>
            <CardTitle>Session History ({analytics.sessions.length})</CardTitle>
            <CardDescription>Detailed breakdown of all user sessions</CardDescription>
          </CardHeader>
          <CardContent>
            {analytics.sessions.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No sessions recorded yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Start Time</TableHead>
                      <TableHead>Browser</TableHead>
                      <TableHead>Device</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Pages</TableHead>
                      <TableHead>Orders</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {analytics.sessions.map((session) => (
                      <TableRow key={session.id}>
                        <TableCell className="font-mono text-sm">
                          {formatDate(session.startTime)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{session.browser}</Badge>
                        </TableCell>
                        <TableCell>
                          <div>
                            <Badge variant="outline" className="capitalize mb-1">
                              {session.device}
                            </Badge>
                            {session.deviceModel && (
                              <p className="text-xs text-muted-foreground mt-1">
                                {session.deviceModel}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{formatDuration(session.duration)}</TableCell>
                        <TableCell>{session.pagesVisited}</TableCell>
                        <TableCell>{session.ordersPlaced}</TableCell>
                        <TableCell>
                          {session.endTime ? (
                            <Badge variant="secondary">Completed</Badge>
                          ) : (
                            <Badge className="bg-green-500">Active</Badge>
                          )}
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
    </AdminLayout>
  );
}
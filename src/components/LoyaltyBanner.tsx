"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Crown, Gift, TrendingUp, History } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import Link from "next/link";
import { Progress } from "@/components/ui/progress";

interface LoyaltyData {
  userId: string;
  pointsEarned: number;
  pointsRedeemed: number;
  currentBalance: number;
  conversionRate: number;
  conversionExample: string;
  redemptionValue: number;
}

export function LoyaltyBanner() {
  const [loyaltyData, setLoyaltyData] = useState<LoyaltyData | null>(null);
  const [loading, setLoading] = useState(true);
  const { data: session, isPending } = useSession();

  useEffect(() => {
    if (session?.user?.id) {
      fetchLoyaltyData();
    } else if (!isPending) {
      setLoading(false);
    }
  }, [session, isPending]);

  const fetchLoyaltyData = async () => {
    if (!session?.user?.id) return;

    setLoading(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const response = await fetch("/api/loyalty/balance", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setLoyaltyData(data);
      }
    } catch (error) {
      console.error("Error fetching loyalty data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!session?.user || loading || isPending) {
    return null;
  }

  if (!loyaltyData || loyaltyData.currentBalance === 0) {
    return null;
  }

  // Calculate progress to next milestone (every 100 points)
  const nextMilestone = Math.ceil(loyaltyData.currentBalance / 100) * 100;
  const progress = (loyaltyData.currentBalance % 100);

  return (
    <section className="py-8 bg-gradient-to-r from-[#D4AF37]/10 via-white to-[#D4AF37]/10">
      <div className="container mx-auto px-4">
        <Card className="max-w-4xl mx-auto border-2 border-[#D4AF37]/30 shadow-lg bg-white">
          <CardContent className="p-6 md:p-8">
            <div className="grid md:grid-cols-3 gap-6 items-center">
              {/* Points Display */}
              <div className="md:col-span-2">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-3 bg-gradient-to-br from-[#D4AF37] to-[#B8941F] rounded-full">
                    <Crown className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-[#000000]">Loyalty Rewards</h3>
                    <p className="text-sm text-muted-foreground">Earn points with every order</p>
                  </div>
                </div>

                {/* Balance Cards */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-gradient-to-br from-[#D4AF37]/20 to-[#D4AF37]/10 rounded-lg p-4 border border-[#D4AF37]/20">
                    <div className="flex items-center gap-2 mb-1">
                      <Gift className="h-4 w-4 text-[#D4AF37]" />
                      <p className="text-xs font-medium text-[#000000]">Available Points</p>
                    </div>
                    <p className="text-3xl font-bold text-[#D4AF37]">{loyaltyData.currentBalance}</p>
                  </div>

                  <div className="bg-gradient-to-br from-[#000000]/10 to-[#000000]/5 rounded-lg p-4 border border-[#000000]/20">
                    <div className="flex items-center gap-2 mb-1">
                      <TrendingUp className="h-4 w-4 text-[#000000]" />
                      <p className="text-xs font-medium text-[#000000]">Worth</p>
                    </div>
                    <p className="text-3xl font-bold text-[#000000]">Rs. {loyaltyData.redemptionValue}</p>
                  </div>
                </div>

                {/* Progress to Next Milestone */}
                <div className="mb-4">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">Progress to {nextMilestone} points</span>
                    <span className="font-semibold text-[#D4AF37]">{progress}/100</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>

                {/* Conversion Info */}
                <p className="text-xs text-muted-foreground">
                  💰 {loyaltyData.conversionExample}
                </p>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-3">
                <Link href="/profile" className="w-full">
                  <Button className="w-full cursor-pointer bg-gradient-to-r from-[#D4AF37] to-[#B8941F] hover:from-[#B8941F] hover:to-[#D4AF37] text-[#000000]">
                    <Gift className="h-4 w-4 mr-2" />
                    Redeem Points
                  </Button>
                </Link>
                <Link href="/profile" className="w-full">
                  <Button variant="outline" className="w-full cursor-pointer border-[#D4AF37] text-[#D4AF37] hover:bg-[#D4AF37]/10">
                    <History className="h-4 w-4 mr-2" />
                    View History
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
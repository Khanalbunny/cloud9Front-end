"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Gift, Copy, Check, Calendar, Tag, TrendingDown } from "lucide-react";
import { toast } from "sonner";

interface Offer {
  id: number;
  code: string;
  title: string;
  type: string;
  value: number;
  minOrder: number;
  startDate: string;
  endDate: string;
  perUserLimit: number | null;
}

export function OffersSection() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    fetchOffers();
  }, []);

  const fetchOffers = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/offers");
      if (response.ok) {
        const data = await response.json();
        setOffers(data);
      }
    } catch (error) {
      console.error("Error fetching offers:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success("Promo code copied!");
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const getDiscountText = (offer: Offer) => {
    if (offer.type === "flat") {
      return `Rs. ${offer.value} OFF`;
    } else {
      return `${offer.value}% OFF`;
    }
  };

  if (loading) {
    return null;
  }

  if (offers.length === 0) {
    return null;
  }

  return (
    <section className="py-16 bg-white">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Gift className="h-8 w-8 text-[#D4AF37]" />
            <h2 className="text-3xl md:text-4xl font-bold text-[#000000]">Special Offers</h2>
          </div>
          <p className="text-lg text-muted-foreground">
            Save more with our exclusive deals and discounts
          </p>
        </div>

        {/* Offers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {offers.map((offer) => (
            <Card
              key={offer.id}
              className="relative overflow-hidden border-2 border-[#D4AF37]/30 hover:border-[#D4AF37] transition-all hover:shadow-lg"
            >
              <CardContent className="p-6">
                {/* Discount Badge */}
                <div className="absolute top-0 right-0 bg-gradient-to-br from-[#D4AF37] to-[#B8941F] text-[#000000] px-4 py-2 rounded-bl-2xl">
                  <div className="flex items-center gap-1">
                    <TrendingDown className="h-4 w-4" />
                    <span className="font-bold text-lg">{getDiscountText(offer)}</span>
                  </div>
                </div>

                {/* Title */}
                <h3 className="text-xl font-bold text-[#000000] mb-3 mt-2 pr-20">
                  {offer.title}
                </h3>

                {/* Min Order */}
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                  <Tag className="h-4 w-4 text-[#D4AF37]" />
                  <span>Min. order: Rs. {offer.minOrder}</span>
                </div>

                {/* Validity */}
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                  <Calendar className="h-4 w-4 text-[#D4AF37]" />
                  <span>Valid till {formatDate(offer.endDate)}</span>
                </div>

                {/* User Limit Badge */}
                {offer.perUserLimit && (
                  <Badge variant="outline" className="mb-4 border-[#D4AF37] text-[#D4AF37]">
                    Limited to {offer.perUserLimit} use{offer.perUserLimit > 1 ? "s" : ""} per user
                  </Badge>
                )}

                {/* Promo Code */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 border-2 border-dashed border-[#D4AF37] rounded-lg px-4 py-3 bg-[#D4AF37]/10">
                    <p className="text-xs text-muted-foreground mb-1">Promo Code</p>
                    <p className="font-mono font-bold text-lg text-[#D4AF37]">{offer.code}</p>
                  </div>
                  <Button
                    onClick={() => handleCopyCode(offer.code)}
                    size="lg"
                    className="cursor-pointer bg-[#D4AF37] hover:bg-[#B8941F] text-[#000000]"
                  >
                    {copiedCode === offer.code ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <Copy className="h-5 w-5" />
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
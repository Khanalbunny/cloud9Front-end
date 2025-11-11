import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { UtensilsCrossed, Clock, MapPin, Star } from "lucide-react";
import Image from "next/image";
import { HeroSlider } from "@/components/HeroSlider";
import { RecommendationsSectionClient } from "@/components/RecommendationsSectionClient";
import { OffersSectionClient } from "@/components/OffersSectionClient";
import { LoyaltyBanner } from "@/components/LoyaltyBanner";
import { getPopularItems, getActiveOffers } from "@/lib/server-data";

// Force dynamic rendering to ensure fresh data on each request (SSR)
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function Home() {
  // Server-side data fetching - runs on every request
  const [popularItems, activeOffers] = await Promise.all([
    getPopularItems(),
    getActiveOffers(),
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* Hero Section with Image Slider */}
      <HeroSlider />

      {/* Loyalty Banner */}
      <LoyaltyBanner />

      {/* AI Recommendations Section - SSR with popular items */}
      <RecommendationsSectionClient 
        initialItems={popularItems}
        isPersonalized={false}
      />

      {/* Offers Section - SSR */}
      <OffersSectionClient offers={activeOffers} />

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="border-[#D4AF37]/30 hover:shadow-lg transition-shadow">
              <CardContent className="pt-6 text-center">
                <div className="w-16 h-16 bg-[#D4AF37]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <UtensilsCrossed className="h-8 w-8 text-[#D4AF37]" />
                </div>
                <h3 className="text-xl font-semibold mb-2 text-[#000000]">Delicious Food</h3>
                <p className="text-muted-foreground">
                  Fresh ingredients and authentic recipes prepared with love
                </p>
              </CardContent>
            </Card>

            <Card className="border-[#D4AF37]/30 hover:shadow-lg transition-shadow">
              <CardContent className="pt-6 text-center">
                <div className="w-16 h-16 bg-[#D4AF37]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Clock className="h-8 w-8 text-[#D4AF37]" />
                </div>
                <h3 className="text-xl font-semibold mb-2 text-[#000000]">Fast Delivery</h3>
                <p className="text-muted-foreground">
                  Quick and reliable delivery to your doorstep
                </p>
              </CardContent>
            </Card>

            <Card className="border-[#D4AF37]/30 hover:shadow-lg transition-shadow">
              <CardContent className="pt-6 text-center">
                <div className="w-16 h-16 bg-[#D4AF37]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Star className="h-8 w-8 text-[#D4AF37]" />
                </div>
                <h3 className="text-xl font-semibold mb-2 text-[#000000]">Quality Service</h3>
                <p className="text-muted-foreground">
                  Exceptional service that keeps you coming back
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-[#D4AF37] text-[#000000]">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Ready to Order?
              </h2>
              <p className="text-lg mb-8 max-w-2xl mx-auto">
                Browse our delicious menu and place your order now. 
                Enjoy fresh, hot meals delivered right to your door!
              </p>
            </div>

            {/* Food Photos Grid */}
            <div className="relative overflow-hidden mb-10">
              <div className="flex gap-6 animate-slide-left">
                {[
                  "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/professional-food-photography-of-a-gourm-830c9726-20251103112115.jpg",
                  "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/professional-food-photography-of-a-color-62a30f68-20251103112113.jpg",
                  "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/professional-food-photography-of-golden--398c5a3a-20251103112114.jpg",
                  "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/professional-food-photography-of-a-decad-c34bd0bb-20251103131152.jpg",
                  "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/professional-food-photography-of-artisan-1d3ead1c-20251103131154.jpg",
                  "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/professional-food-photography-of-fresh-s-c178417b-20251103131155.jpg",
                  "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/professional-food-photography-of-creamy--a9334b8e-20251103131154.jpg",
                  "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/professional-food-photography-of-grilled-88b7de55-20251103131152.jpg",
                ].concat([
                  "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/professional-food-photography-of-a-gourm-830c9726-20251103112115.jpg",
                  "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/professional-food-photography-of-a-color-62a30f68-20251103112113.jpg",
                  "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/professional-food-photography-of-golden--398c5a3a-20251103112114.jpg",
                  "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/professional-food-photography-of-a-decad-c34bd0bb-20251103131152.jpg",
                  "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/professional-food-photography-of-artisan-1d3ead1c-20251103131154.jpg",
                  "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/professional-food-photography-of-fresh-s-c178417b-20251103131155.jpg",
                  "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/professional-food-photography-of-creamy--a9334b8e-20251103131154.jpg",
                  "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/professional-food-photography-of-grilled-88b7de55-20251103131152.jpg",
                ]).map((src, idx) => (
                  <div key={idx} className="relative h-64 w-80 flex-shrink-0 rounded-lg overflow-hidden shadow-xl transform hover:scale-105 transition-transform duration-300">
                    <Image
                      src={src}
                      alt={`Delicious dish ${idx + 1}`}
                      fill
                      className="object-cover"
                      sizes="320px"
                      loading="lazy"
                      quality={70}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link href="/menu">
                <Button size="default" className="bg-[#000000] cursor-pointer text-white hover:bg-[#000000]/90 font-semibold text-sm sm:text-base px-4 sm:px-6 w-auto">
                  View Menu
                </Button>
              </Link>
              <Link href="/book-table">
                <Button size="default" className="bg-white border-1 border-black cursor-pointer text-black hover:bg-[#D4AF37]/90  hover:text-white  font-semibold text-sm sm:text-base px-4 sm:px-6 w-auto">
                  Book Table
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
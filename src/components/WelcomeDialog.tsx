"use client";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface WelcomeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function WelcomeDialog({ open, onOpenChange }: WelcomeDialogProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  const slides = [
    {
      id: 1,
      title: "Premium Hookah Experience",
      image: "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/premium-hookah-lounge-interior-with-colo-de5a90e6-20251102170742.jpg",
      alt: "Hookah lounge with colorful smoke and ambient lighting",
    },
    {
      id: 2,
      title: "Artisan Coffee & Beverages",
      image: "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/artisan-coffee-cup-with-intricate-latte--5e90cd14-20251102170743.jpg",
      alt: "Expertly crafted coffee with latte art",
    },
    {
      id: 3,
      title: "Delicious Food & Ambiance",
      image: "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/cozy-modern-cafe-interior-with-delicious-44ff1877-20251102170744.jpg",
      alt: "Cozy cafe interior with delicious food",
    },
  ];

  // Auto-slide with pause on hover
  useEffect(() => {
    if (!open) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [open, slides.length]);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  // Touch handlers for mobile swipe
  const minSwipeDistance = 50;

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) {
      nextSlide();
    } else if (isRightSwipe) {
      prevSlide();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden">
        <div className="relative">
          {/* Animated Header */}
          <div className="bg-gradient-to-r from-orange-500 via-orange-400 to-amber-500 text-white py-6 sm:py-8 px-4 sm:px-6 text-center relative overflow-hidden">
            <div className="animate-fade-in">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2 animate-slide-down">
                Welcome to Cloud <span className="text-white">9</span> Cafe
              </h2>
              <p className="text-white/90 text-xs sm:text-sm md:text-base animate-slide-up">
                Experience the finest in Devinagar-11, Butwal, Nepal
              </p>
            </div>
            {/* Decorative elements */}
            <div className="absolute top-0 left-0 w-24 sm:w-32 h-24 sm:h-32 bg-white/10 rounded-full -translate-x-12 sm:-translate-x-16 -translate-y-12 sm:-translate-y-16 animate-pulse"></div>
            <div className="absolute bottom-0 right-0 w-20 sm:w-24 h-20 sm:h-24 bg-white/10 rounded-full translate-x-10 sm:translate-x-12 translate-y-10 sm:translate-y-12 animate-pulse delay-75"></div>
          </div>

          {/* Image Slider with touch support */}
          <div 
            className="relative h-[300px] sm:h-[350px] md:h-[400px] bg-gray-100 overflow-hidden"
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
          >
            {slides.map((slide, index) => (
              <div
                key={slide.id}
                className={`absolute inset-0 transition-all duration-700 ease-in-out ${
                  index === currentSlide
                    ? "opacity-100 translate-x-0 scale-100"
                    : index < currentSlide
                    ? "opacity-0 -translate-x-full scale-95"
                    : "opacity-0 translate-x-full scale-95"
                }`}
              >
                <Image
                  src={slide.image}
                  alt={slide.alt}
                  fill
                  className="object-cover grayscale"
                  priority={index === 0}
                  sizes="(max-width: 640px) 100vw, 600px"
                  quality={85}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex items-end">
                  <div className="p-4 sm:p-6 text-white w-full">
                    <h3 className="text-xl sm:text-2xl font-bold drop-shadow-lg">{slide.title}</h3>
                  </div>
                </div>
              </div>
            ))}

            {/* Navigation Arrows - Hidden on small mobile */}
            <Button
              variant="ghost"
              size="icon"
              className="hidden sm:flex absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white rounded-full backdrop-blur-sm cursor-pointer"
              onClick={prevSlide}
            >
              <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="hidden sm:flex absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 bg-black/40 hover:bg-black/60 text-white rounded-full backdrop-blur-sm cursor-pointer"
              onClick={nextSlide}
            >
              <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
            </Button>

            {/* Slide Indicators */}
            <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 sm:gap-2">
              {slides.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  className={`h-1.5 sm:h-2 rounded-full transition-all cursor-pointer ${
                    index === currentSlide
                      ? "w-6 sm:w-8 bg-white"
                      : "w-1.5 sm:w-2 bg-white/50 hover:bg-white/75"
                  }`}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
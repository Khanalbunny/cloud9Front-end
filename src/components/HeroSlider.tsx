"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function HeroSlider() {
  const [currentSlide, setCurrentSlide] = useState(0);

  const heroSlides = [
    {
      id: 1,
      image: "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/premium-hookah-lounge-interior-with-colo-de5a90e6-20251102170742.jpg",
      alt: "Premium hookah lounge with ambient lighting",
      title: "Welcome to Cloud 9",
      subtitle: "Where every meal is a journey to paradise",
      titleColor: "text-amber-300",
    },
    {
      id: 2,
      image: "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/artisan-coffee-cup-with-intricate-latte--5e90cd14-20251102170743.jpg",
      alt: "Artisan coffee with latte art",
      title: "Crafted with Passion",
      subtitle: "From our kitchen to your table with love",
      titleColor: "text-orange-300",
    },
    {
      id: 3,
      image: "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/cozy-modern-cafe-interior-with-delicious-44ff1877-20251102170744.jpg",
      alt: "Cozy cafe interior with delicious food",
      title: "Taste the Difference",
      subtitle: "Fresh ingredients, authentic flavors, unforgettable moments",
      titleColor: "text-rose-300",
    },
    {
      id: 4,
      image: "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/professional-food-photography-of-an-eleg-54dd2824-20251103114036.jpg",
      alt: "Elegant plated dessert with chocolate mousse",
      title: "Sweet Indulgence",
      subtitle: "Decadent desserts crafted to perfection",
      titleColor: "text-purple-300",
    },
    {
      id: 5,
      image: "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/artisan-wood-fired-pizza-with-melted-moz-fa2317a2-20251103114036.jpg",
      alt: "Artisan wood-fired pizza",
      title: "Authentic Italian",
      subtitle: "Wood-fired perfection in every slice",
      titleColor: "text-red-300",
    },
    {
      id: 6,
      image: "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/elegant-cafe-interior-with-comfortable-s-cc17c828-20251103114036.jpg",
      alt: "Elegant cafe interior",
      title: "Your Perfect Escape",
      subtitle: "A cozy atmosphere for every occasion",
      titleColor: "text-teal-300",
    },
    {
      id: 7,
      image: "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/fresh-sushi-platter-with-salmon-nigiri-t-28988891-20251103114036.jpg",
      alt: "Fresh sushi platter",
      title: "Japanese Excellence",
      subtitle: "Authentic sushi made with the finest ingredients",
      titleColor: "text-cyan-300",
    },
    {
      id: 8,
      image: "https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/project-uploads/bda9ef02-02d5-452f-945e-6fbd434c53d8/generated_images/gourmet-breakfast-spread-with-fluffy-pan-3bf0747b-20251103114036.jpg",
      alt: "Gourmet breakfast spread",
      title: "Morning Delights",
      subtitle: "Start your day with our signature breakfast",
      titleColor: "text-yellow-300",
    },
  ];

  // Auto-slide every 4 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [heroSlides.length]);

  const goToPrevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
  };

  const goToNextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
  };

  return (
    <section className="relative text-white py-20 md:py-32 overflow-hidden">
      {/* Image Slider Background */}
      <div className="absolute inset-0">
        {heroSlides.map((slide, index) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              index === currentSlide ? "opacity-100" : "opacity-0"
            }`}
          >
            <Image
              src={slide.image}
              alt={slide.alt}
              fill
              className="object-cover"
              priority={index === 0 || index === 1}
              loading={index > 1 ? "lazy" : undefined}
              sizes="100vw"
              quality={75}
            />
          </div>
        ))}
      </div>

      {/* Overlay */}
      <div className="absolute inset-0 bg-black/30"></div>

      {/* Navigation Arrows */}
      <button
        onClick={goToPrevSlide}
        className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-12 h-12 md:w-14 md:h-14 flex items-center justify-center rounded-full bg-[#D4AF37]/90 hover:bg-[#E5C962] text-black transition-all duration-300 hover:scale-110 shadow-lg"
        aria-label="Previous slide"
      >
        <ChevronLeft className="w-6 h-6 md:w-8 md:h-8" />
      </button>

      <button
        onClick={goToNextSlide}
        className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-12 h-12 md:w-14 md:h-14 flex items-center justify-center rounded-full bg-[#D4AF37]/90 hover:bg-[#E5C962] text-black transition-all duration-300 hover:scale-110 shadow-lg"
        aria-label="Next slide"
      >
        <ChevronRight className="w-6 h-6 md:w-8 md:h-8" />
      </button>

      {/* Content */}
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-3xl mx-auto text-center">
          {heroSlides.map((slide, index) => (
            <div
              key={slide.id}
              className={`duration-1000 ${
                index === currentSlide ? "opacity-100" : "opacity-0 absolute inset-0 pointer-events-none"
              }`}
            >
              <h1 className={`text-4xl md:text-6xl font-bold mb-6 drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)] ${slide.titleColor} animate-fade-in bg-transparent`}>
                {slide.title}
              </h1>
              <p className="text-lg md:text-xl mb-8 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] animate-slide-up bg-transparent">
                {slide.subtitle}
              </p>
            </div>
          ))}
          <div className="flex flex-col sm:flex-row gap-4 justify-center relative z-20">
            <Link href="/menu" className="cursor-pointer">
              <Button size="default" className="bg-[#D4AF37] text-[#000000] hover:bg-[#B8941F] font-semibold text-sm sm:text-base px-4 sm:px-6 cursor-pointer w-auto">
                View Menu
              </Button>
            </Link>
            <Link href="/book-table" className="cursor-pointer">
              <Button size="default" className="bg-white text-[#000000] hover:bg-gray-100 font-semibold text-sm sm:text-base px-4 sm:px-6 cursor-pointer w-auto">
                Book a Table
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Slide Indicators */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2 z-10">
        {heroSlides.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentSlide(index)}
            className={`h-2 rounded-full transition-all cursor-pointer ${
              index === currentSlide
                ? "w-8 bg-[#D4AF37]"
                : "w-2 bg-white/50 hover:bg-white/75"
            }`}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>
    </section>
  );
}
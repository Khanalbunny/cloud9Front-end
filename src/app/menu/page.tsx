import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { MenuPageClient } from "@/components/MenuPageClient";
import { getMenuItems } from "@/lib/server-data";

// Force dynamic rendering for SSR
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const categories = [
  "All", "Breakfast", "Hot Beverages", "Iced Beverage", "Refreshing Drinks", "Shake",
  "Cold Drinks", "Burger", "Veg Starters", "Sandwich", "Mo:Mo", "Noodles", "Roll",
  "Thupka", "Fried Items", "Chilly Items", "Sandheko Items", "Special Items",
  "Fried Rice", "Biryani", "Ramen", "Sizzler", "Grilled Chicken", "Beer",
  "Whisiky", "Rum", "Vodka", "Wine", "Cocktail",
];

export default async function MenuPage() {
  // Server-side data fetching - fetch all menu items on initial load
  const menuItems = await getMenuItems();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* Header */}
      <div className="bg-[#000000] text-white py-16">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Our Menu</h1>
          <p className="text-xl text-[#F5F5F5]">Explore our delicious selection of authentic Nepali cuisine</p>
        </div>
      </div>

      {/* Client-side interactive menu */}
      <MenuPageClient initialItems={menuItems} categories={categories} />

      <Footer />
    </div>
  );
}
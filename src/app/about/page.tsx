import Image from "next/image";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Award, Heart, Users } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* Header */}
      <div className="bg-[#000000] text-white py-16">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">About Us</h1>
          <p className="text-xl text-[#F5F5F5]">
            Discover the story behind Cloud 9 Cafe
          </p>
        </div>
      </div>

      {/* Story Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div className="relative h-[400px] rounded-lg overflow-hidden">
              <Image
                src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800"
                alt="Restaurant"
                fill
                className="object-cover"
              />
            </div>
            <div>
              <h2 className="text-3xl font-bold mb-6 text-[#000000]">Our Story</h2>
              <div className="space-y-4 text-slate-700">
                <p>
                  Cloud 9 Cafe was founded in the heart of Butwal with a simple
                  mission: to bring authentic Nepali cuisine to food lovers in a
                  warm and welcoming environment.
                </p>
                <p>
                  Located in Devinagar-11, we have been serving traditional
                  Nepali dishes prepared with love and care. Our recipes have
                  been passed down through generations, ensuring every dish
                  carries the authentic taste of Nepal.
                </p>
                <p>
                  From classic momos to traditional Dal Bhat and special Newari
                  delicacies, we take pride in using fresh, locally-sourced
                  ingredients to create memorable dining experiences for our
                  guests.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-16 bg-gradient-to-br from-[#D4AF37]/10 via-white to-[#D4AF37]/10">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12 text-[#000000]">Our Values</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="border-[#D4AF37]/30 hover:shadow-lg transition-shadow">
              <CardContent className="pt-6 text-center">
                <div className="w-16 h-16 bg-[#D4AF37]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Heart className="h-8 w-8 text-[#D4AF37]" />
                </div>
                <h3 className="text-xl font-bold mb-2 text-[#000000]">Passion</h3>
                <p className="text-slate-600">
                  We are passionate about bringing the authentic flavors of Nepal
                  to every plate we serve.
                </p>
              </CardContent>
            </Card>

            <Card className="border-[#D4AF37]/30 hover:shadow-lg transition-shadow">
              <CardContent className="pt-6 text-center">
                <div className="w-16 h-16 bg-[#D4AF37]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Award className="h-8 w-8 text-[#D4AF37]" />
                </div>
                <h3 className="text-xl font-bold mb-2 text-[#000000]">Quality</h3>
                <p className="text-slate-600">
                  We use only the freshest ingredients and maintain the highest
                  standards of food preparation.
                </p>
              </CardContent>
            </Card>

            <Card className="border-[#D4AF37]/30 hover:shadow-lg transition-shadow">
              <CardContent className="pt-6 text-center">
                <div className="w-16 h-16 bg-[#D4AF37]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="h-8 w-8 text-[#D4AF37]" />
                </div>
                <h3 className="text-xl font-bold mb-2 text-[#000000]">Community</h3>
                <p className="text-slate-600">
                  We are committed to serving our community and creating a space
                  where everyone feels at home.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12 text-[#000000]">
            Meet Our Team
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center">
              <div className="relative w-32 h-32 mx-auto mb-4 rounded-full overflow-hidden">
                <Image
                  src="https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=400"
                  alt="Chef"
                  fill
                  className="object-cover"
                />
              </div>
              <h3 className="font-bold text-lg text-[#000000]">Ram Sharma</h3>
              <p className="text-slate-600">Head Chef</p>
            </div>

            <div className="text-center">
              <div className="relative w-32 h-32 mx-auto mb-4 rounded-full overflow-hidden">
                <Image
                  src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400"
                  alt="Manager"
                  fill
                  className="object-cover"
                />
              </div>
              <h3 className="font-bold text-lg text-[#000000]">Sita Devi</h3>
              <p className="text-slate-600">Restaurant Manager</p>
            </div>

            <div className="text-center">
              <div className="relative w-32 h-32 mx-auto mb-4 rounded-full overflow-hidden">
                <Image
                  src="https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400"
                  alt="Sous Chef"
                  fill
                  className="object-cover"
                />
              </div>
              <h3 className="font-bold text-lg text-[#000000]">Hari Thapa</h3>
              <p className="text-slate-600">Sous Chef</p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
import Link from "next/link";
import { MapPin, Phone, Mail, Clock } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-[#B8941F] text-white">
      <div className="container mx-auto px-4 py-8 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {/* About */}
          <div>
            <h3 className="text-white text-base sm:text-lg font-bold mb-3 sm:mb-4">
              Cloud <span className="text-[#D4AF37]">9</span> Cafe
            </h3>
            <p className="text-xs sm:text-sm leading-relaxed">
              Experience authentic Nepali cuisine in the heart of Butwal. 
              We serve traditional dishes with modern hospitality. 
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white text-base sm:text-lg font-bold mb-3 sm:mb-4">Quick Links</h3>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <Link href="/menu" className="hover:text-[#D4AF37] transition-colors">
                  Menu
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#D4AF37] transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#D4AF37] transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/book-table" className="hover:text-[#D4AF37] transition-colors">
                  Book a Table
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-white text-base sm:text-lg font-bold mb-3 sm:mb-4">Contact Us</h3>
            <ul className="space-y-3 text-xs sm:text-sm">
              <li className="flex items-start gap-2">
                <MapPin className="h-4 w-4 sm:h-5 sm:w-5 text-[#D4AF37] flex-shrink-0 mt-0.5" />
                <span className="leading-relaxed">Devinagar-11, Butwal, Nepal</span>
              </li>
              <li className="flex items-start gap-2">
                <Phone className="h-4 w-4 sm:h-5 sm:w-5 text-[#D4AF37] flex-shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <span>+977 9867463988</span>
                  <span>+977 9869583852</span>
                  <span>+977 9840695497</span>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="h-4 w-4 sm:h-5 sm:w-5 text-[#D4AF37] flex-shrink-0 mt-0.5" />
                <span className="break-all leading-relaxed">cloud9cafebutwal@gmail.com</span>
              </li>
            </ul>
          </div>

          {/* Opening Hours */}
          <div>
            <h3 className="text-white text-base sm:text-lg font-bold mb-3 sm:mb-4">Opening Hours</h3>
            <ul className="space-y-3 text-xs sm:text-sm">
              <li className="flex items-start gap-2">
                <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-[#D4AF37] flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium">Monday - Friday</div>
                  <div className="text-[#D4AF37]">10:00 AM - 10:00 PM</div>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-[#D4AF37] flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium">Saturday - Sunday</div>
                  <div className="text-[#D4AF37]">9:00 AM - 11:00 PM</div>
                </div>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/20 mt-6 sm:mt-8 pt-6 sm:pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-3 sm:gap-4 text-xs sm:text-sm text-center md:text-left">
            <p className="leading-relaxed">
              &copy; {new Date().getFullYear()} Cloud 9 Cafe. All rights reserved. Made By <a href="https://www.facebook.com/bunnykhanal988/" className="text-[#D4AF37] hover:underline"> Bunny </a>❤️ in Butwal
            </p>
            <div className="flex flex-wrap justify-center gap-4 sm:gap-6">
              <Link href="/terms" className="hover:text-[#D4AF37] transition-colors whitespace-nowrap">
                Terms & Conditions
              </Link>
              <Link href="/privacy" className="hover:text-[#D4AF37] transition-colors whitespace-nowrap">
                Privacy Policy
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
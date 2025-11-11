"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ContactPage() {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: "Message sent!",
      description: "We'll get back to you as soon as possible.",
    });
    setFormData({ name: "", email: "", phone: "", message: "" });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* Header */}
      <div className="bg-[#000000] text-white py-16">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Contact Us</h1>
          <p className="text-xl text-[#F5F5F5]">
            We'd love to hear from you
          </p>
        </div>
      </div>

      {/* Contact Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Contact Form */}
            <Card className="border-[#D4AF37]/30">
              <CardHeader>
                <CardTitle className="text-[#000000]">Send us a Message</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="name" className="text-[#000000]">Full Name</Label>
                    <Input
                      id="name"
                      required
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      placeholder="Enter your name"
                      className="border-[#D4AF37]/30 focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <Label htmlFor="email" className="text-[#000000]">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      placeholder="your.email@example.com"
                      className="border-[#D4AF37]/30 focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone" className="text-[#000000]">Phone Number</Label>
                    <Input
                      id="phone"
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      placeholder="98XXXXXXXX"
                      className="border-[#D4AF37]/30 focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <Label htmlFor="message" className="text-[#000000]">Message</Label>
                    <Textarea
                      id="message"
                      required
                      value={formData.message}
                      onChange={(e) =>
                        setFormData({ ...formData, message: e.target.value })
                      }
                      placeholder="How can we help you?"
                      rows={5}
                      className="border-[#D4AF37]/30 focus:border-[#D4AF37]"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full bg-[#D4AF37] text-[#000000] hover:bg-[#B8941F] cursor-pointer"
                  >
                    Send Message
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Contact Information */}
            <div className="space-y-6">
              <Card className="border-[#D4AF37]/30">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-[#D4AF37]/10 rounded-full flex items-center justify-center flex-shrink-0">
                      <MapPin className="h-6 w-6 text-[#D4AF37]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-1 text-[#000000]">Address</h3>
                      <p className="text-slate-600">
                        Devinagar-11, Butwal, Nepal
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-[#D4AF37]/30">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-[#D4AF37]/10 rounded-full flex items-center justify-center flex-shrink-0">
                      <Phone className="h-6 w-6 text-[#D4AF37]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-1 text-[#000000]">Phone</h3>
                      <p className="text-slate-600">+977 9867463988</p>
                      <p className="text-slate-600">+977 9869583852</p>
                      <p className="text-slate-600">+977 9840695497</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-[#D4AF37]/30">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-[#D4AF37]/10 rounded-full flex items-center justify-center flex-shrink-0">
                      <Mail className="h-6 w-6 text-[#D4AF37]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-1 text-[#000000]">Email</h3>
                      <p className="text-slate-600">cloud9cafebutwal@gmail.com</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-[#D4AF37]/30">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-[#D4AF37]/10 rounded-full flex items-center justify-center flex-shrink-0">
                      <Clock className="h-6 w-6 text-[#D4AF37]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-1 text-[#000000]">Opening Hours</h3>
                      <p className="text-slate-600">
                        Monday - Friday: 10:00 AM - 10:00 PM
                      </p>
                      <p className="text-slate-600">
                        Saturday - Sunday: 9:00 AM - 11:00 PM
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Google Maps Section */}
      <section className="py-16 bg-gradient-to-br from-[#D4AF37]/10 via-white to-[#D4AF37]/10">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-[#000000]">Find Us</h2>
            <p className="text-slate-600">Visit us at our location in Butwal</p>
          </div>
          <div className="max-w-5xl mx-auto">
            <Card className="overflow-hidden border-[#D4AF37]/30">
              <CardContent className="p-0">
                <div className="relative w-full h-[450px]">
                  <iframe 
                    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d587.5625167229111!2d83.45756891636701!3d27.681808538012003!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3996876180f8ab21%3A0x30a84d15c05a72fa!2zQ2xvdWQgOSBDYWZlIOCkleCljeCksuCkvuCkieCkoSDgpKjgpL7gpIfgpKgg4KSV4KWN4KSv4KS-4KSr4KS84KWH!5e0!3m2!1sen!2snp!4v1762667404212!5m2!1sen!2snp" 
                    width="100%" 
                    height="450" 
                    style={{ border: 0 }} 
                    allowFullScreen 
                    loading="lazy" 
                    referrerPolicy="no-referrer-when-downgrade"
                    className="w-full h-full"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
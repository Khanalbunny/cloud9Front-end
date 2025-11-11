"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { toast } from "sonner";

export function ContactFormSection() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Message sent! We'll get back to you as soon as possible.");
    setFormData({ name: "", email: "", phone: "", message: "" });
  };

  return (
    <section id="contact" className="py-16 bg-white">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4 text-[#000000]">Contact Us</h2>
          <p className="text-lg text-muted-foreground">We'd love to hear from you</p>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-6xl mx-auto">
          {/* Contact Form */}
          <Card className="border-[#D4AF37]/30">
            <CardHeader>
              <CardTitle className="text-[#000000]">Send us a Message</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="contact-name" className="text-[#000000]">Full Name</Label>
                  <Input
                    id="contact-name"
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
                  <Label htmlFor="contact-email" className="text-[#000000]">Email</Label>
                  <Input
                    id="contact-email"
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
                  <Label htmlFor="contact-phone" className="text-[#000000]">Phone Number</Label>
                  <Input
                    id="contact-phone"
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    placeholder="+977 98XXXXXXXX"
                    className="border-[#D4AF37]/30 focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <Label htmlFor="contact-message" className="text-[#000000]">Message</Label>
                  <Textarea
                    id="contact-message"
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
                    <p className="text-muted-foreground">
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
                    <p className="text-muted-foreground">+977 9867463988</p>
                    <p className="text-muted-foreground">+977 9869583852</p>
                    <p className="text-muted-foreground">+977 9840695497</p>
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
                    <p className="text-muted-foreground">cloud9cafebutwal@gmail.com</p>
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
                    <p className="text-muted-foreground">
                      Monday - Friday: 10:00 AM - 10:00 PM
                    </p>
                    <p className="text-muted-foreground">
                      Saturday - Sunday: 9:00 AM - 11:00 PM
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Google Maps */}
        <div className="mt-16 max-w-6xl mx-auto">
          <div className="text-center mb-8">
            <h3 className="text-2xl md:text-3xl font-bold mb-2 text-[#000000]">Find Us</h3>
            <p className="text-muted-foreground">Visit us at our location in Butwal</p>
          </div>
          <Card className="overflow-hidden border-[#D4AF37]/30">
            <CardContent className="p-0">
              <div className="relative w-full h-[450px]">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3532.8547842926973!2d83.45!3d27.7!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMjfCsDQyJzAwLjAiTiA4M8KwMjcnMDAuMCJF!5e0!3m2!1sen!2snp!4v1234567890"
                  width="100%"
                  height="450"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Cloud 9 Cafe Location - Devinagar-11, Butwal, Nepal"
                ></iframe>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}

import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="flex-1 py-12 px-4 bg-gradient-to-br from-orange-50 via-white to-orange-50">
        <div className="container mx-auto max-w-4xl">
          <Link href="/">
            <Button variant="ghost" className="mb-6">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
          </Link>

          <div className="bg-white rounded-lg shadow-lg p-8 md:p-12">
            <h1 className="text-3xl md:text-4xl font-bold mb-4 text-orange-500">
              Terms and Conditions
            </h1>
            <p className="text-sm text-muted-foreground mb-8">
              Last Updated: {new Date().toLocaleDateString()}
            </p>

            <div className="space-y-6 text-muted-foreground">
              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">1. Acceptance of Terms</h2>
                <p>
                  Welcome to Cloud 9 Cafe. By accessing and using our website, mobile application, or services, 
                  you agree to be bound by these Terms and Conditions. If you do not agree to these terms, 
                  please do not use our services.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">2. Services Provided</h2>
                <p>
                  Cloud 9 Cafe operates a restaurant and online food ordering platform located at Devinagar-11, 
                  Butwal, Nepal. We provide:
                </p>
                <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
                  <li>Online menu browsing and food ordering</li>
                  <li>Table booking and reservation services</li>
                  <li>Food delivery and pickup services</li>
                  <li>Customer account management</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">3. User Accounts</h2>
                <p>
                  To place orders, you must create an account with accurate information. You are responsible for:
                </p>
                <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
                  <li>Maintaining the confidentiality of your account credentials</li>
                  <li>All activities that occur under your account</li>
                  <li>Notifying us immediately of any unauthorized access</li>
                  <li>Providing accurate and up-to-date contact information</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">4. Orders and Payments</h2>
                <p>
                  When placing an order through our platform:
                </p>
                <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
                  <li>All prices are in Nepali Rupees (NPR) and include applicable taxes</li>
                  <li>We reserve the right to refuse or cancel orders at our discretion</li>
                  <li>Payment must be made in full before order fulfillment</li>
                  <li>We accept cash on delivery and online payment methods</li>
                  <li>Order confirmation does not guarantee availability of all items</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">5. Delivery Policy</h2>
                <p>
                  Our delivery services are subject to:
                </p>
                <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
                  <li>Delivery times are estimates and may vary based on location and demand</li>
                  <li>Delivery charges may apply based on distance and order value</li>
                  <li>You must be available at the delivery address to receive your order</li>
                  <li>We are not responsible for delays due to weather or unforeseen circumstances</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">6. Cancellation and Refunds</h2>
                <p>
                  Orders may be cancelled within 5 minutes of placement. After food preparation begins, 
                  cancellations may not be possible. Refunds will be processed according to our refund policy:
                </p>
                <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
                  <li>Full refund for cancelled orders (within allowed timeframe)</li>
                  <li>Refunds for quality issues will be evaluated case-by-case</li>
                  <li>Refunds typically processed within 5-7 business days</li>
                  <li>No refunds for change of mind after preparation begins</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">7. Food Safety and Allergies</h2>
                <p>
                  While we take food safety seriously, customers are responsible for:
                </p>
                <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
                  <li>Informing us of any food allergies or dietary restrictions</li>
                  <li>Understanding that our kitchen handles various ingredients</li>
                  <li>Cross-contamination may occur despite our best efforts</li>
                  <li>Consuming food within recommended timeframes</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">8. Intellectual Property</h2>
                <p>
                  All content on our platform, including logos, images, text, and designs, are the property 
                  of Cloud 9 Cafe and protected by intellectual property laws. You may not use, reproduce, 
                  or distribute our content without written permission.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">9. User Conduct</h2>
                <p>
                  Users must not:
                </p>
                <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
                  <li>Provide false or misleading information</li>
                  <li>Abuse or harass our staff or delivery personnel</li>
                  <li>Attempt to hack or disrupt our services</li>
                  <li>Use our platform for fraudulent activities</li>
                  <li>Violate any applicable laws or regulations</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">10. Limitation of Liability</h2>
                <p>
                  Cloud 9 Cafe shall not be liable for any indirect, incidental, or consequential damages 
                  arising from the use of our services. Our liability is limited to the value of your order.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">11. Changes to Terms</h2>
                <p>
                  We reserve the right to modify these terms at any time. Changes will be effective immediately 
                  upon posting to our website. Continued use of our services constitutes acceptance of modified terms.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">12. Governing Law</h2>
                <p>
                  These terms are governed by the laws of Nepal. Any disputes shall be resolved in the courts 
                  of Butwal, Nepal.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">13. Contact Information</h2>
                <p>
                  For questions about these terms, please contact us:
                </p>
                <div className="mt-2 ml-4">
                  <p>Cloud 9 Cafe</p>
                  <p>Devinagar-11, Butwal, Nepal</p>
                  <p>Email: info@cloud9cafe.com</p>
                  <p>Phone: +977 9841234567</p>
                </div>
              </section>
            </div>

            <div className="mt-8 pt-6 border-t">
              <p className="text-sm text-muted-foreground text-center">
                By using Cloud 9 Cafe services, you acknowledge that you have read and agree to these Terms and Conditions.
              </p>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPage() {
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
              Privacy Policy
            </h1>
            <p className="text-sm text-muted-foreground mb-8">
              Last Updated: {new Date().toLocaleDateString()}
            </p>

            <div className="space-y-6 text-muted-foreground">
              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">1. Introduction</h2>
                <p>
                  At Cloud 9 Cafe, we are committed to protecting your privacy and personal information. 
                  This Privacy Policy explains how we collect, use, disclose, and safeguard your information 
                  when you use our website, mobile application, or services.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">2. Information We Collect</h2>
                <p>
                  We collect several types of information to provide and improve our services:
                </p>
                
                <h3 className="font-semibold text-foreground mt-4 mb-2">Personal Information:</h3>
                <ul className="list-disc list-inside ml-4 space-y-1">
                  <li>Name and contact information (email, phone number)</li>
                  <li>Delivery address and location details</li>
                  <li>Date of birth and gender (optional)</li>
                  <li>Account credentials (username and encrypted password)</li>
                  <li>Payment information (processed securely through payment providers)</li>
                </ul>

                <h3 className="font-semibold text-foreground mt-4 mb-2">Usage Information:</h3>
                <ul className="list-disc list-inside ml-4 space-y-1">
                  <li>Order history and preferences</li>
                  <li>Browsing behavior on our platform</li>
                  <li>Device information (IP address, browser type, operating system)</li>
                  <li>Cookies and similar tracking technologies</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">3. How We Use Your Information</h2>
                <p>
                  We use your information for the following purposes:
                </p>
                <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
                  <li>Processing and fulfilling your food orders</li>
                  <li>Managing table reservations and bookings</li>
                  <li>Communicating order status and delivery updates</li>
                  <li>Providing customer support and responding to inquiries</li>
                  <li>Personalizing your experience and recommendations</li>
                  <li>Sending promotional offers and marketing communications (with consent)</li>
                  <li>Improving our services and developing new features</li>
                  <li>Detecting and preventing fraud or security issues</li>
                  <li>Complying with legal obligations</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">4. Information Sharing and Disclosure</h2>
                <p>
                  We do not sell your personal information. We may share your information with:
                </p>
                
                <h3 className="font-semibold text-foreground mt-4 mb-2">Service Providers:</h3>
                <ul className="list-disc list-inside ml-4 space-y-1">
                  <li>Payment processors for secure transaction handling</li>
                  <li>Delivery partners for order fulfillment</li>
                  <li>Email service providers for communications</li>
                  <li>Cloud hosting and database service providers</li>
                </ul>

                <h3 className="font-semibold text-foreground mt-4 mb-2">Legal Requirements:</h3>
                <ul className="list-disc list-inside ml-4 space-y-1">
                  <li>When required by law or legal process</li>
                  <li>To protect our rights, property, or safety</li>
                  <li>To prevent fraud or security threats</li>
                  <li>In connection with business transfers or acquisitions</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">5. Data Security</h2>
                <p>
                  We implement industry-standard security measures to protect your information:
                </p>
                <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
                  <li>Encryption of sensitive data during transmission (SSL/TLS)</li>
                  <li>Secure storage of passwords using industry-standard hashing</li>
                  <li>Regular security audits and updates</li>
                  <li>Access controls limiting data access to authorized personnel</li>
                  <li>Monitoring for suspicious activity and security breaches</li>
                </ul>
                <p className="mt-2">
                  However, no method of transmission over the internet is 100% secure. While we strive to 
                  protect your information, we cannot guarantee absolute security.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">6. Cookies and Tracking Technologies</h2>
                <p>
                  We use cookies and similar technologies to enhance your experience:
                </p>
                <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
                  <li><strong>Essential Cookies:</strong> Required for basic functionality (login, cart)</li>
                  <li><strong>Analytics Cookies:</strong> Help us understand how you use our platform</li>
                  <li><strong>Preference Cookies:</strong> Remember your settings and preferences</li>
                  <li><strong>Marketing Cookies:</strong> Used for targeted advertising (with consent)</li>
                </ul>
                <p className="mt-2">
                  You can control cookies through your browser settings, though this may affect functionality.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">7. Your Privacy Rights</h2>
                <p>
                  You have the following rights regarding your personal information:
                </p>
                <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
                  <li><strong>Access:</strong> Request a copy of the information we hold about you</li>
                  <li><strong>Correction:</strong> Update or correct inaccurate information</li>
                  <li><strong>Deletion:</strong> Request deletion of your account and data</li>
                  <li><strong>Opt-out:</strong> Unsubscribe from marketing communications</li>
                  <li><strong>Data Portability:</strong> Receive your data in a structured format</li>
                  <li><strong>Restriction:</strong> Limit how we process your information</li>
                </ul>
                <p className="mt-2">
                  To exercise these rights, please contact us using the information provided below.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">8. Children's Privacy</h2>
                <p>
                  Our services are not intended for children under 13 years of age. We do not knowingly 
                  collect personal information from children. If you believe we have inadvertently collected 
                  information from a child, please contact us immediately.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">9. Data Retention</h2>
                <p>
                  We retain your personal information for as long as necessary to:
                </p>
                <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
                  <li>Fulfill the purposes outlined in this policy</li>
                  <li>Comply with legal, accounting, or reporting requirements</li>
                  <li>Resolve disputes and enforce our agreements</li>
                </ul>
                <p className="mt-2">
                  When information is no longer needed, we will securely delete or anonymize it.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">10. Third-Party Links</h2>
                <p>
                  Our platform may contain links to third-party websites or services. We are not responsible 
                  for the privacy practices of these external sites. We encourage you to review their privacy 
                  policies before providing any personal information.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">11. Changes to This Privacy Policy</h2>
                <p>
                  We may update this Privacy Policy from time to time to reflect changes in our practices or 
                  legal requirements. We will notify you of significant changes by:
                </p>
                <ul className="list-disc list-inside ml-4 mt-2 space-y-1">
                  <li>Posting the updated policy on our website</li>
                  <li>Updating the "Last Updated" date</li>
                  <li>Sending email notifications for material changes</li>
                </ul>
                <p className="mt-2">
                  Continued use of our services after changes constitutes acceptance of the updated policy.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">12. International Data Transfers</h2>
                <p>
                  Your information may be transferred to and processed in countries other than Nepal. We ensure 
                  appropriate safeguards are in place to protect your information in accordance with this policy.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-foreground mb-3">13. Contact Us</h2>
                <p>
                  If you have questions, concerns, or requests regarding this Privacy Policy or your personal 
                  information, please contact us:
                </p>
                <div className="mt-2 ml-4">
                  <p><strong>Cloud 9 Cafe</strong></p>
                  <p>Devinagar-11, Butwal, Nepal</p>
                  <p>Email: privacy@cloud9cafe.com</p>
                  <p>Phone: +977 9841234567</p>
                  <p>Hours: Monday - Sunday, 10:00 AM - 8:00 PM</p>
                </div>
              </section>
            </div>

            <div className="mt-8 pt-6 border-t">
              <p className="text-sm text-muted-foreground text-center">
                By using Cloud 9 Cafe services, you acknowledge that you have read and understood this Privacy Policy.
              </p>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

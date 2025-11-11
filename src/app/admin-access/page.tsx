import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { 
  Shield, 
  Users, 
  UtensilsCrossed, 
  FileText, 
  ShoppingCart, 
  BarChart3,
  ArrowRight,
  Lock
} from "lucide-react";

export default function AdminAccessPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="flex-1 py-16 bg-gradient-to-br from-orange-50 via-white to-amber-50">
        <div className="container mx-auto px-4 max-w-6xl">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="flex items-center justify-center mb-4">
              <Shield className="h-16 w-16 text-orange-500" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Admin Access</h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Manage your restaurant operations from the Cloud 9 Cafe admin dashboard
            </p>
          </div>

          {/* Main Access Card */}
          <Card className="mb-8 border-orange-200 shadow-lg">
            <CardHeader className="bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-t-lg">
              <CardTitle className="flex items-center gap-3 text-2xl">
                <Lock className="h-6 w-6" />
                Admin Dashboard Access
              </CardTitle>
              <CardDescription className="text-white/90">
                Access the full admin panel to manage all restaurant operations
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <p className="text-muted-foreground mb-2">
                    Login with your admin credentials to access the dashboard
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Manage menu, orders, users, and view detailed reports
                  </p>
                </div>
                <Link href="/admin">
                  <Button size="lg" className="bg-orange-500 hover:bg-orange-600 whitespace-nowrap">
                    Go to Admin Dashboard
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Features Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            <Card className="border-orange-100 hover:shadow-lg transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Users className="h-6 w-6 text-orange-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">User Management</h3>
                    <p className="text-sm text-muted-foreground">
                      View and manage all registered users and their accounts
                    </p>
                    <Link href="/admin/users">
                      <Button variant="link" className="pl-0 text-orange-500">
                        Manage Users <ArrowRight className="ml-1 h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-orange-100 hover:shadow-lg transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <UtensilsCrossed className="h-6 w-6 text-orange-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Menu Management</h3>
                    <p className="text-sm text-muted-foreground">
                      Add, edit, and manage menu items and categories
                    </p>
                    <Link href="/admin/menu">
                      <Button variant="link" className="pl-0 text-orange-500">
                        Manage Menu <ArrowRight className="ml-1 h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-orange-100 hover:shadow-lg transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <ShoppingCart className="h-6 w-6 text-orange-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Order Management</h3>
                    <p className="text-sm text-muted-foreground">
                      Track, update, and manage customer orders
                    </p>
                    <Link href="/admin/orders">
                      <Button variant="link" className="pl-0 text-orange-500">
                        Manage Orders <ArrowRight className="ml-1 h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-orange-100 hover:shadow-lg transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <BarChart3 className="h-6 w-6 text-orange-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Reports & Analytics</h3>
                    <p className="text-sm text-muted-foreground">
                      View sales reports and business analytics
                    </p>
                    <Link href="/admin/reports">
                      <Button variant="link" className="pl-0 text-orange-500">
                        View Reports <ArrowRight className="ml-1 h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-orange-100 hover:shadow-lg transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <FileText className="h-6 w-6 text-orange-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Order Details</h3>
                    <p className="text-sm text-muted-foreground">
                      Access detailed information about each order
                    </p>
                    <Link href="/admin/orders">
                      <Button variant="link" className="pl-0 text-orange-500">
                        View Details <ArrowRight className="ml-1 h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-orange-100 hover:shadow-lg transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Shield className="h-6 w-6 text-orange-500" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Security & Access</h3>
                    <p className="text-sm text-muted-foreground">
                      Secure admin access with authentication
                    </p>
                    <Button variant="link" className="pl-0 text-orange-500" disabled>
                      Protected <Lock className="ml-1 h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Info Section */}
          <Card className="bg-gradient-to-br from-orange-50 to-amber-50 border-orange-200">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <Shield className="h-8 w-8 text-orange-500 flex-shrink-0 mt-1" />
                <div>
                  <h3 className="font-semibold text-lg mb-2">Admin Access Requirements</h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-start">
                      <span className="text-orange-500 mr-2">•</span>
                      You must be logged in with an admin account to access the dashboard
                    </li>
                    <li className="flex items-start">
                      <span className="text-orange-500 mr-2">•</span>
                      Regular user accounts do not have access to admin features
                    </li>
                    <li className="flex items-start">
                      <span className="text-orange-500 mr-2">•</span>
                      All admin actions are logged for security and audit purposes
                    </li>
                    <li className="flex items-start">
                      <span className="text-orange-500 mr-2">•</span>
                      If you need admin access, please contact the system administrator
                    </li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Links */}
          <div className="mt-8 text-center">
            <p className="text-muted-foreground mb-4">Need help?</p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/contact">
                <Button variant="outline" className="border-orange-500 text-orange-500 hover:bg-orange-50">
                  Contact Support
                </Button>
              </Link>
              <Link href="/">
                <Button variant="outline">
                  Back to Home
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { toast } from "sonner";

// UI Components
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// Custom Components
import dynamic from "next/dynamic";

// Lazy load heavy components
const WelcomeDialog = dynamic(() => import("@/components/WelcomeDialog"), { ssr: false });
const NotificationsDropdown = dynamic(() => import("@/components/NotificationsDropdown"), { ssr: false });

// Auth
import { useSession, authClient } from "@/lib/auth-client";

// Icons
import { ShoppingCart, Menu, X, User, LogOut, Settings, Package, Mail, Phone, MapPin, Clock } from "lucide-react";

// Cache for cart count to reduce API calls
let cartCountCache: { count: number, timestamp: number } | null = null;
const CART_CACHE_DURATION = 30000; // 30 seconds

export default function Navbar() {
    const [isOpen, setIsOpen] = useState(false);
    const [welcomeOpen, setWelcomeOpen] = useState(false);
    const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
    const [cartCount, setCartCount] = useState(0);
    const [scrolled, setScrolled] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [hasBearerToken, setHasBearerToken] = useState(false);
    const { data: session, isPending } = useSession();
    const router = useRouter();
    const pathname = usePathname();

    // Handle client-side only hydration
    useEffect(() => {
        setMounted(true);
        setHasBearerToken(!!localStorage.getItem("bearer_token"));
    }, []);

    useEffect(() => {
        if (session?.user) {
            if (session.user.name) localStorage.setItem("user_name", session.user.name);
            if (session.user.email) localStorage.setItem("user_email", session.user.email);
        }
    }, [session?.user]);

    // Debounced scroll handler for better performance
    useEffect(() => {
        let rafId: number | null = null;
        let lastScroll = 0;

        const handleScroll = () => {
            if (rafId) return;

            rafId = requestAnimationFrame(() => {
                const currentScroll = window.scrollY;
                if (Math.abs(currentScroll - lastScroll) > 5) {
                    setScrolled(currentScroll > 10);
                    lastScroll = currentScroll;
                }
                rafId = null;
            });
        };

        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => {
            window.removeEventListener("scroll", handleScroll);
            if (rafId) cancelAnimationFrame(rafId);
        };
    }, []);

    const getUserName = useCallback(() => {
        if (!mounted) return undefined;
        if (session?.user?.name) return session.user.name;
        return localStorage.getItem("user_name") || undefined;
    }, [session?.user?.name, mounted]);

    const getUserEmail = useCallback(() => {
        if (!mounted) return undefined;
        if (session?.user?.email) return session.user.email;
        return localStorage.getItem("user_email") || undefined;
    }, [session?.user?.email, mounted]);

    const getInitial = useCallback((name?: string) => {
        if (!name) return "U";
        return name.charAt(0).toUpperCase();
    }, []);

    const getDisplayName = useCallback((name?: string) => {
        if (!name) return "User";
        return name;
    }, []);

    useEffect(() => {
        if (session?.user) fetchCartCount();
        else setCartCount(0);
    }, [session?.user?.id]);

    useEffect(() => {
        const handleCartUpdate = () => {
            if (session?.user) {
                cartCountCache = null; // Invalidate cache
                fetchCartCount();
            }
        };
        window.addEventListener("cartUpdated", handleCartUpdate);
        return () => window.removeEventListener("cartUpdated", handleCartUpdate);
    }, [session?.user]);

    const fetchCartCount = async () => {
        if (!session?.user?.id) return;

        // Check cache first
        if (cartCountCache && Date.now() - cartCountCache.timestamp < CART_CACHE_DURATION) {
            setCartCount(cartCountCache.count);
            return;
        }

        try {
            const token = localStorage.getItem("bearer_token");
            const response = await fetch(`/api/cart?userId=${session.user.id}`, { headers: { Authorization: `Bearer ${token}` } });
            if (response.ok) {
                const data = await response.json();
                const count = data.length;
                setCartCount(count);
                cartCountCache = { count, timestamp: Date.now() };
            }
        } catch (error) {
            console.error("Error fetching cart count:", error);
        }
    };

    const handleSignOut = async () => {
        const token = localStorage.getItem("bearer_token");
        const { error } = await authClient.signOut({
            fetchOptions: { headers: { Authorization: `Bearer ${token}` } },
        });
        if (error?.code) toast.error("Failed to sign out");
        else {
            localStorage.removeItem("bearer_token");
            localStorage.removeItem("user_name");
            localStorage.removeItem("user_email");
            cartCountCache = null; // Clear cache
            setHasBearerToken(false);
            toast.success("You have been successfully signed out", { duration: 3000 });
            router.push("/");
        }
        setLogoutDialogOpen(false);
    };

    const isLoggedIn = mounted && ((!isPending && session?.user) || hasBearerToken);
    const showAuthButtons = mounted && !isPending && !session?.user && !hasBearerToken;
    const displayName = getUserName();
    const displayEmail = getUserEmail();

    const handleHomeClick = useCallback((e: React.MouseEvent) => {
        if (pathname === '/' || pathname === '/home') {
            e.preventDefault();
            window.location.href = '/';
        }
    }, [pathname]);

    const handleNavClick = useCallback((href: string, e: React.MouseEvent) => {
        if (pathname === href) {
            e.preventDefault();
            window.location.href = href;
        }
    }, [pathname]);

    const getNavHref = useCallback((item: string) => {
        if (item === "Home") return "/";
        return `/${item.toLowerCase().replace(" ", "-")}`;
    }, []);

    // Memoize nav items to prevent recreation
    const navItems = useMemo(() => ["Home", "Menu", "About", "Contact", "Book Table"], []);

    return (
        <>
            {/* Top Header Bar */}
            <div className="bg-[#0A0A0A] text-[#F5F5F5] py-2.5 border-b border-[#BE9009]/20">
                <div className="container mx-auto px-4">
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                        <div className="flex items-center gap-3 md:gap-6">
                            <div className="flex items-center gap-1.5 sm:gap-2">
                                <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#BE9009] flex-shrink-0" />
                                <span className="text-[#F5F5F5]">cloud9cafebutwal@gmail.com</span>
                            </div>
                            <div className="flex items-center gap-1.5 sm:gap-2">
                                <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#BE9009] flex-shrink-0" />
                                <span className="text-[#F5F5F5]">+977 9867463988</span>
                            </div>
                        </div>
                        <div className="hidden lg:flex items-center gap-4">
                            <div className="flex items-center gap-2">
                                <MapPin className="h-4 w-4 text-[#BE9009] flex-shrink-0" />
                                <span className="text-[#F5F5F5]">Devinagar-11, Butwal</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4 text-[#BE9009] flex-shrink-0" />
                                <span className="text-[#F5F5F5]">Mon-Sun: 8:00 AM - 10:00 PM</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Navbar */}
            <nav
                className={`sticky top-0 z-50 border-b transition-all duration-300 ${scrolled
                    ? "bg-[#0A0A0A] backdrop-blur-xl border-[#BE9009]/30 shadow-lg"
                    : "bg-[#0A0A0A]/95 md:bg-transparent backdrop-blur-md md:backdrop-blur-none border-[#BE9009]/20 md:border-transparent"
                    }`}
            >
                <div className="container mx-auto px-4">
                    <div className="flex items-center justify-between h-16">
                        {/* Logo */}
                        <Link
                            href="/"
                            onClick={handleHomeClick}
                            className="flex items-center space-x-2 cursor-pointer hover:opacity-90 transition-opacity duration-300"
                        >
                            <img
                                src="https://i.imgur.com/DMzmCDt.png"
                                alt="Cloud 9 Cafe Logo"
                                className={`w-18 h-18 object-cover transition-all duration-300 ${scrolled ? "drop-shadow-lg" : ""
                                    }`}
                            />
                            <div
                                className={`text-2xl font-extrabold transition-colors duration-300 ${scrolled ? "text-[#BE9009]" : "text-[#BE9009] md:text-[#0A0A0A]"
                                    }`}
                                style={{ fontFamily: "Cinzel, serif", letterSpacing: "1px" }}
                            >
                                Cloud <span className={scrolled ? "text-white" : "text-white md:text-[#BE9009]"}>9</span> Cafe
                            </div>
                        </Link>



                        {/* Desktop Links */}
                        <div className="hidden md:flex items-center space-x-8">
                            {navItems.map((item) => (
                                <Link
                                    key={item}
                                    href={getNavHref(item)}
                                    onClick={(e) => handleNavClick(getNavHref(item), e)}
                                    className={`text-lg font-semibold relative group transition-all duration-300 ${scrolled
                                        ? "text-white hover:text-[#BE9009]"
                                        : "text-[#0A0A0A] hover:text-[#BE9009]"
                                        }`}
                                >
                                    {item}
                                    <span className={`absolute left-0 -bottom-1 w-0 h-0.5 transition-all group-hover:w-full bg-[#BE9009]`}></span>
                                </Link>
                            ))}
                        </div>

                        {/* Desktop Cart & Auth */}
                        <div className="hidden md:flex items-center space-x-4">
                            <Link href="/cart" className="relative">
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="w-10 h-10 cursor-pointer transition-all duration-300 bg-white border-1 border-[#DEC165] hover:bg-[#DEC165]/10 text-[#DEC165] hover:text-[#DEC165] shadow-md"
                                >
                                    <ShoppingCart className="h-5 w-5" />
                                    {cartCount > 0 && (
                                        <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold animate-pulse shadow-md">
                                            {cartCount}
                                        </span>
                                    )}
                                </Button>
                            </Link>

                            {isLoggedIn && (
                                <div className="flex items-center gap-3">
                                    <NotificationsDropdown isLoggedIn={isLoggedIn} session={session} />
                                </div>
                            )}

                            {showAuthButtons && (
                                <Link href="/login">
                                    <Button className={`cursor-pointer transition-all duration-300 ${scrolled
                                        ? "bg-[#BE9009] text-white hover:bg-[#BE9009]/90"
                                        : "bg-[#0A0A0A] text-white hover:bg-[#0A0A0A]/90"
                                        }`}>
                                        Login
                                    </Button>
                                </Link>
                            )}

                            {isLoggedIn && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            variant="outline"
                                            className="cursor-pointer h-10 px-3 font-bold transition-all duration-300 flex items-center gap-2 bg-white text-[#DEC165] hover: text-[#DEC165] hover:bg-[#DEC165]/10 border-1 border-[#DEC165] shadow-md"
                                        >
                                            <User className="h-4 w-4" />
                                            <span className="text-md tr font-bold">{getDisplayName(displayName)}</span>
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="bg-white/95 backdrop-blur-md shadow-2xl border border-[#BE9009]/20">
                                        <DropdownMenuLabel>
                                            <div className="flex flex-col space-y-1 ">
                                                <p className="text-sm font-semibold text-[#0A0A0A]">{getDisplayName(displayName)}</p>
                                                <p className="text-xs text-muted-foreground">{displayEmail || "user@example.com"}</p>
                                            </div>
                                        </DropdownMenuLabel>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem asChild>
                                            <Link href="/orders" className="bg-[#BE9009] cursor-pointer flex items-center gap-2 text-white hover:bg-[#BE9009]/90">
                                                <Package className="h-4 w-4" /> My Orders
                                            </Link>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem asChild className="mt-2">
                                            <Link href="/profile" className="bg-[#BE9009] cursor-pointer flex items-center gap-2 text-white hover:bg-[#BE9009]/90">
                                                <Settings className="h-4 w-4" /> Profile
                                            </Link>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onClick={handleSignOut} className="bg-white text-red-500 hover:bg-red-400 hover:text-white active:scale-95 transition-all cursor-pointer flex items-center gap-2">
                                            <LogOut className="h-4 w-4" /> Sign Out
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                        </div>

                        {/* Mobile Cart, Notifications & Menu Button */}
                        <div className="md:hidden flex items-center gap-2">
                            <Link href="/cart" className="relative">
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="cursor-pointer h-9 w-9 transition-all duration-300 bg-white border-2 border-[#BE9009] hover:bg-[#BE9009]/10 text-[#BE9009] shadow-md"
                                >
                                    <ShoppingCart className="h-4 w-4" />
                                    {cartCount > 0 && (
                                        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center font-bold animate-pulse shadow-md text-[10px]">
                                            {cartCount}
                                        </span>
                                    )}
                                </Button>
                            </Link>

                            {isLoggedIn && (
                                <div className="flex items-center">
                                    <NotificationsDropdown isLoggedIn={isLoggedIn} session={session} />
                                </div>
                            )}

                            <button
                                className={`p-2 cursor-pointer transition-all duration-300 ${scrolled ? "text-white hover:text-[#BE9009]" : "text-white hover:text-[#BE9009] md:text-[#0A0A0A]"
                                    }`}
                                onClick={() => setIsOpen(!isOpen)}
                            >
                                {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                            </button>
                        </div>
                    </div>

                    {/* Mobile Menu */}
                    {isOpen && (
                        <div className="md:hidden py-4 space-y-3 border-t border-[#BE9009]/30 bg-[#0A0A0A] backdrop-blur-xl rounded-b-xl shadow-2xl">
                            {isLoggedIn ? (
                                <div className="space-y-2">
                                    <div className="flex items-center py-3 px-4 bg-white/10 rounded-lg border border-[#BE9009]/30">
                                        <div className="w-9 h-9 rounded-full bg-[#BE9009] text-white flex items-center justify-center font-semibold text-lg">
                                            {getInitial(displayName)}
                                        </div>
                                        <div className="flex flex-col ml-3">
                                            <span className="text-sm font-semibold text-white">{getDisplayName(displayName)}</span>
                                            <span className="text-xs text-[#F5F5F5]/70">{displayEmail || "user@example.com"}</span>
                                        </div>
                                    </div>

                                    <Link href="/orders" onClick={() => setIsOpen(false)}>
                                        <Button className="w-full bg-[#BE9009] my-2 text-white hover:bg-[#A67F08] active:scale-95 transition-all justify-start flex items-center gap-2">
                                            <Package className="h-4 w-4" /> My Orders
                                        </Button>
                                    </Link>

                                    <Link href="/profile" onClick={() => setIsOpen(false)}>
                                        <Button className="w-full bg-[#BE9009] my-2 text-white hover:bg-[#A67F08] active:scale-95 transition-all justify-start flex items-center gap-2">
                                            <Settings className="h-4 w-4" /> Profile
                                        </Button>
                                    </Link>

                                    <Button
                                        className="w-full bg-red-500 my-2 text-white hover:bg-red-400 active:scale-95 transition-all justify-start flex items-center gap-2"
                                        onClick={() => {
                                            setIsOpen(false);
                                            setLogoutDialogOpen(true);
                                        }}
                                    >
                                        <LogOut className="h-4 w-4" /> Sign Out
                                    </Button>

                                </div>
                            ) : (
                                showAuthButtons && (
                                    <Link href="/login" onClick={() => setIsOpen(false)}>
                                        <Button className="w-full bg-[#BE9009] text-white hover:bg-[#BE9009]/90">
                                            Login
                                        </Button>
                                    </Link>
                                )
                            )}

                            <div className="space-y-2 mt-4">
                                {navItems.map((item) => (
                                    <Link
                                        key={item}
                                        href={getNavHref(item)}
                                        className="block py-2.5 px-4 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 hover:text-[#BE9009] rounded-lg transition-colors"
                                        onClick={(e) => {
                                            handleNavClick(getNavHref(item), e);
                                            setIsOpen(false);
                                        }}
                                    >
                                        {item}
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </nav>

            <WelcomeDialog open={welcomeOpen} onOpenChange={setWelcomeOpen} />

            <AlertDialog open={logoutDialogOpen} onOpenChange={setLogoutDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirm Logout</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure! You want to sign out? You'll need to login again to access your account.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleSignOut} className="bg-red-600 hover:bg-red-700">
                            Sign Out
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
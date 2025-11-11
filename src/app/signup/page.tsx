"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { OTPInput } from "@/components/ui/otp-input";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Loader2, Eye, EyeOff, Mail, ShieldCheck, RefreshCw, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";

// Field-specific error state
interface FieldErrors {
  name?: string;
  email?: string;
  gender?: string;
  dateOfBirth?: string;
  phone?: string;
  location?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
}

export default function SignupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [step, setStep] = useState<"form" | "otp">("form");
  const [otpInput, setOtpInput] = useState("");
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    gender: "",
    dateOfBirth: "",
    phone: "",
    location: "",
    password: "",
    confirmPassword: "",
  });

  // Prevent multiple OTP verifications
  const isVerifying = useRef(false);
  const hasCompletedVerification = useRef(false);

  // Field-specific errors
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [emailChecking, setEmailChecking] = useState(false);
  const [emailAvailable, setEmailAvailable] = useState<boolean | null>(null);
  const [touchedFields, setTouchedFields] = useState<Set<string>>(new Set());
  const [validFields, setValidFields] = useState<Set<string>>(new Set());

  // Mark field as touched
  const markFieldTouched = (fieldName: string) => {
    setTouchedFields(prev => new Set(prev).add(fieldName));
  };

  // Real-time name validation
  const validateName = useCallback((name: string): string | undefined => {
    if (!name.trim()) {
      return "Please enter your full name";
    }
    if (/\d/.test(name)) {
      return "Name cannot contain numbers";
    }
    if (name.trim().split(' ').length < 2) {
      return "Please enter both first and last name";
    }
    return undefined;
  }, []);

  // Real-time email validation
  const validateEmail = useCallback((email: string): string | undefined => {
    if (!email.trim()) {
      return "Please enter your email address";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return "Please enter a valid email address";
    }
    if (!email.toLowerCase().match(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)) {
      return "Please enter a valid email address with proper domain";
    }
    return undefined;
  }, []);

  // Real-time date of birth validation
  const validateDateOfBirth = useCallback((dob: string): string | undefined => {
    if (!dob) {
      return "Please select your date of birth";
    }
    const dobDate = new Date(dob);
    const today = new Date();
    
    if (dobDate > today) {
      return "Date of birth cannot be in the future";
    }
    
    const age = today.getFullYear() - dobDate.getFullYear();
    const monthDiff = today.getMonth() - dobDate.getMonth();
    const dayDiff = today.getDate() - dobDate.getDate();
    
    if (age < 15 || (age === 15 && (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)))) {
      return "You must be at least 15 years old to register";
    }
    
    return undefined;
  }, []);

  // Real-time phone validation
  const validatePhone = useCallback((phone: string): string | undefined => {
    if (!phone.trim()) {
      return "Please enter your phone number";
    }
    if (!phone.match(/^\d{10}$/)) {
      return "Please enter a valid 10-digit phone number";
    }
    if (phone[0] !== '9') {
      return "Phone number must start with 9";
    }
    const firstTwo = phone.substring(0, 2);
    if (!['97', '98', '96'].includes(firstTwo)) {
      return "Phone number must start with 97, 98, or 96";
    }
    const allSame = phone.split('').every((digit) => digit === phone[0]);
    if (allSame) {
      return "Phone number cannot have all same digits";
    }
    const remainingDigits = phone.substring(1);
    const remainingAllSame = remainingDigits.split('').every((digit) => digit === remainingDigits[0]);
    if (remainingAllSame) {
      return "Phone number cannot have all remaining digits the same";
    }
    return undefined;
  }, []);

  // Real-time password validation
  const validatePassword = useCallback((password: string): string | undefined => {
    if (!password || password.length < 8) {
      return "Password must be at least 8 characters long";
    }
    if (!/[a-z]/.test(password)) {
      return "Password must contain at least one lowercase letter";
    }
    if (!/[A-Z]/.test(password)) {
      return "Password must contain at least one uppercase letter";
    }
    if (!/[0-9]/.test(password)) {
      return "Password must contain at least one number";
    }
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      return "Password must contain at least one special character";
    }
    return undefined;
  }, []);

  // Real-time confirm password validation
  const validateConfirmPassword = useCallback((confirmPassword: string, password: string): string | undefined => {
    if (!confirmPassword) {
      return "Please confirm your password";
    }
    if (confirmPassword !== password) {
      return "Passwords do not match";
    }
    return undefined;
  }, []);

  // Check email availability with debounce
  useEffect(() => {
    const emailError = validateEmail(formData.email);
    if (emailError || !formData.email.trim()) {
      setEmailAvailable(null);
      return;
    }

    const timeoutId = setTimeout(async () => {
      setEmailChecking(true);
      try {
        const response = await fetch('/api/auth/check-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: formData.email.toLowerCase().trim() })
        });
        const data = await response.json();
        setEmailAvailable(data.available);
        
        if (!data.available) {
          setFieldErrors(prev => ({ ...prev, email: "This email is already registered" }));
        } else if (touchedFields.has('email')) {
          setFieldErrors(prev => ({ ...prev, email: undefined }));
        }
      } catch (error) {
        console.error('Email check failed:', error);
      } finally {
        setEmailChecking(false);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [formData.email, touchedFields, validateEmail]);

  // Handle field blur - validate on blur
  const handleFieldBlur = (fieldName: keyof typeof formData) => {
    markFieldTouched(fieldName);
    
    const newErrors: FieldErrors = { ...fieldErrors };
    const newValidFields = new Set(validFields);
    
    switch (fieldName) {
      case 'name':
        const nameError = validateName(formData.name);
        newErrors.name = nameError;
        if (!nameError && formData.name.trim()) {
          newValidFields.add('name');
        } else {
          newValidFields.delete('name');
        }
        break;
      case 'email':
        const emailError = validateEmail(formData.email);
        newErrors.email = emailError;
        if (!emailError && formData.email.trim() && emailAvailable === true) {
          newValidFields.add('email');
        } else {
          newValidFields.delete('email');
        }
        break;
      case 'gender':
        newErrors.gender = formData.gender ? undefined : "Please select your gender";
        if (formData.gender) {
          newValidFields.add('gender');
        } else {
          newValidFields.delete('gender');
        }
        break;
      case 'dateOfBirth':
        const dobError = validateDateOfBirth(formData.dateOfBirth);
        newErrors.dateOfBirth = dobError;
        if (!dobError && formData.dateOfBirth) {
          newValidFields.add('dateOfBirth');
        } else {
          newValidFields.delete('dateOfBirth');
        }
        break;
      case 'phone':
        const phoneError = validatePhone(formData.phone);
        newErrors.phone = phoneError;
        if (!phoneError && formData.phone) {
          newValidFields.add('phone');
        } else {
          newValidFields.delete('phone');
        }
        break;
      case 'location':
        newErrors.location = formData.location.trim() ? undefined : "Please enter your location";
        if (formData.location.trim()) {
          newValidFields.add('location');
        } else {
          newValidFields.delete('location');
        }
        break;
      case 'password':
        const passwordError = validatePassword(formData.password);
        newErrors.password = passwordError;
        if (!passwordError && formData.password) {
          newValidFields.add('password');
        } else {
          newValidFields.delete('password');
        }
        if (formData.confirmPassword && touchedFields.has('confirmPassword')) {
          const confirmError = validateConfirmPassword(formData.confirmPassword, formData.password);
          newErrors.confirmPassword = confirmError;
          if (!confirmError && formData.confirmPassword) {
            newValidFields.add('confirmPassword');
          } else {
            newValidFields.delete('confirmPassword');
          }
        }
        break;
      case 'confirmPassword':
        const confirmError = validateConfirmPassword(formData.confirmPassword, formData.password);
        newErrors.confirmPassword = confirmError;
        if (!confirmError && formData.confirmPassword) {
          newValidFields.add('confirmPassword');
        } else {
          newValidFields.delete('confirmPassword');
        }
        break;
    }
    
    setFieldErrors(newErrors);
    setValidFields(newValidFields);
  };

  // Handle field change
  const handleFieldChange = (fieldName: keyof typeof formData, value: string) => {
    setFormData(prev => ({ ...prev, [fieldName]: value }));
    
    // Only validate if field was touched
    if (touchedFields.has(fieldName)) {
      const newErrors: FieldErrors = { ...fieldErrors };
      const newValidFields = new Set(validFields);
      
      switch (fieldName) {
        case 'name':
          const nameError = validateName(value);
          newErrors.name = nameError;
          if (!nameError && value.trim()) {
            newValidFields.add('name');
          } else {
            newValidFields.delete('name');
          }
          break;
        case 'email':
          const emailError = validateEmail(value);
          newErrors.email = emailError;
          if (!emailError && value.trim() && emailAvailable === true) {
            newValidFields.add('email');
          } else {
            newValidFields.delete('email');
          }
          break;
        case 'dateOfBirth':
          const dobError = validateDateOfBirth(value);
          newErrors.dateOfBirth = dobError;
          if (!dobError && value) {
            newValidFields.add('dateOfBirth');
          } else {
            newValidFields.delete('dateOfBirth');
          }
          break;
        case 'phone':
          const phoneError = validatePhone(value);
          newErrors.phone = phoneError;
          if (!phoneError && value) {
            newValidFields.add('phone');
          } else {
            newValidFields.delete('phone');
          }
          break;
        case 'location':
          const locationError = value.trim() ? undefined : "Please enter your location";
          newErrors.location = locationError;
          if (!locationError && value.trim()) {
            newValidFields.add('location');
          } else {
            newValidFields.delete('location');
          }
          break;
        case 'password':
          const passwordError = validatePassword(value);
          newErrors.password = passwordError;
          if (!passwordError && value) {
            newValidFields.add('password');
          } else {
            newValidFields.delete('password');
          }
          if (formData.confirmPassword && touchedFields.has('confirmPassword')) {
            const confirmError = validateConfirmPassword(formData.confirmPassword, value);
            newErrors.confirmPassword = confirmError;
            if (!confirmError && formData.confirmPassword) {
              newValidFields.add('confirmPassword');
            } else {
              newValidFields.delete('confirmPassword');
            }
          }
          break;
        case 'confirmPassword':
          const confirmError = validateConfirmPassword(value, formData.password);
          newErrors.confirmPassword = confirmError;
          if (!confirmError && value) {
            newValidFields.add('confirmPassword');
          } else {
            newValidFields.delete('confirmPassword');
          }
          break;
      }
      
      setFieldErrors(newErrors);
      setValidFields(newValidFields);
    }
  };

  const validateForm = () => {
    const errors: FieldErrors = {
      name: validateName(formData.name),
      email: validateEmail(formData.email),
      gender: formData.gender ? undefined : "Please select your gender",
      dateOfBirth: validateDateOfBirth(formData.dateOfBirth),
      phone: validatePhone(formData.phone),
      location: formData.location.trim() ? undefined : "Please enter your location",
      password: validatePassword(formData.password),
      confirmPassword: validateConfirmPassword(formData.confirmPassword, formData.password),
      terms: agreeToTerms ? undefined : "You must agree to the Terms and Conditions"
    };

    setFieldErrors(errors);
    
    // Mark all fields as touched
    setTouchedFields(new Set(Object.keys(formData)));
    
    // Check if email is not available
    if (emailAvailable === false) {
      errors.email = "This email is already registered";
    }
    
    // Return true if no errors
    return !Object.values(errors).some(error => error !== undefined);
  };

  const handleGenerateOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error("Please fix all errors before continuing");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/otp/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email }),
      });

      const data = await response.json();

      if (!data.success) {
        toast.error(data.error || "Failed to send OTP");
        setLoading(false);
        return;
      }

      setStep("otp");
      toast.success("OTP sent to your email! Check your inbox.");
    } catch (error) {
      toast.error("Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndSignup = async (otp: string) => {
    // Guard against multiple simultaneous calls
    if (!otp || otp.length !== 6) {
      return;
    }

    if (isVerifying.current || loading || hasCompletedVerification.current) {
      console.log("Verification already in progress or completed");
      return;
    }

    isVerifying.current = true;
    hasCompletedVerification.current = true;
    setLoading(true);

    try {
      console.log("Starting OTP verification...");
      
      // ============================================================
      // STEP 1: VERIFY OTP FIRST - DO NOT CREATE USER YET
      // ============================================================
      const verifyResponse = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email, otp }),
      });

      const verifyData = await verifyResponse.json();

      // If OTP verification fails, stop here and DO NOT create user
      if (!verifyResponse.ok || !verifyData.success) {
        toast.error(verifyData.error || "Invalid OTP. Please try again.");
        isVerifying.current = false;
        hasCompletedVerification.current = false;
        setLoading(false);
        return;
      }

      console.log("✅ OTP verified successfully - proceeding to create user");

      // ============================================================
      // STEP 2: CREATE USER ONLY AFTER OTP VERIFICATION SUCCEEDS
      // ============================================================
      const signupResult = await authClient.signUp.email({
        email: formData.email,
        name: formData.name,
        password: formData.password,
        image: undefined,
      });

      if (signupResult.error) {
        const errorMap: Record<string, string> = {
          USER_ALREADY_EXISTS: "Email already registered. Please login instead.",
        };
        toast.error(errorMap[signupResult.error.code] || signupResult.error.message || "Registration failed. Please try again.");
        isVerifying.current = false;
        hasCompletedVerification.current = false;
        setLoading(false);
        return;
      }

      if (!signupResult.data?.user) {
        toast.error("Registration failed. Please try again.");
        isVerifying.current = false;
        hasCompletedVerification.current = false;
        setLoading(false);
        return;
      }

      console.log("✅ User created successfully with ID:", signupResult.data.user.id);

      // ============================================================
      // STEP 3: UPDATE USER PROFILE WITH ADDITIONAL DATA
      // ============================================================
      const token = localStorage.getItem("bearer_token");
      
      if (!token) {
        toast.error("Authentication failed. Please try logging in.");
        router.push("/login");
        return;
      }

      console.log("Updating user profile...");

      // Verify email
      await fetch("/api/user/verify-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      // Update gender
      if (formData.gender) {
        await fetch("/api/user/update-gender", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ gender: formData.gender }),
        });
      }

      // Update phone, location, and dateOfBirth (this will also generate userId)
      const profileData: {
        phone?: string;
        location?: string;
        dateOfBirth?: string;
      } = {};

      if (formData.phone) profileData.phone = formData.phone;
      if (formData.location) profileData.location = formData.location;
      if (formData.dateOfBirth) profileData.dateOfBirth = formData.dateOfBirth;

      if (Object.keys(profileData).length > 0) {
        const profileResponse = await fetch("/api/user/profile", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(profileData),
        });

        if (!profileResponse.ok) {
          const errorData = await profileResponse.json();
          console.error("Profile update failed:", errorData);
          toast.error(errorData.error || "Failed to update profile");
          isVerifying.current = false;
          hasCompletedVerification.current = false;
          setLoading(false);
          return;
        }

        console.log("✅ Profile updated successfully");
      }

      // ============================================================
      // STEP 4: SUCCESS - SIGN OUT AND REDIRECT TO LOGIN
      // ============================================================
      toast.success("Account created successfully! Redirecting to login...");
      
      // Sign out the user and redirect to login
      await authClient.signOut();
      localStorage.removeItem("bearer_token");
      
      // Redirect to login page
      setTimeout(() => {
        router.push("/login?registered=true");
      }, 1500);
      
    } catch (error: any) {
      console.error("❌ Signup error:", error);
      toast.error(error.message || "Registration failed. Please try again.");
      isVerifying.current = false;
      hasCompletedVerification.current = false;
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setLoading(true);
    setOtpInput("");
    isVerifying.current = false;
    hasCompletedVerification.current = false;

    try {
      const response = await fetch("/api/otp/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success("New OTP sent! Check your email.");
      }
    } catch (error) {
      toast.error("Failed to resend OTP");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 bg-gradient-to-br from-[#D4AF37]/10 via-white to-[#D4AF37]/10">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="w-full max-w-md bg-white/90 backdrop-blur-lg border border-amber-200 shadow-lg rounded-3xl p-8 sm:p-10"
        >
          <div className="mb-6">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-amber-900 mb-2">
              {step === "form" ? "Create Account" : "Verify Your Email"}
            </h1>
            <p className="text-amber-800">
              {step === "form"
                ? "Sign up to start ordering from Cloud 9 Cafe"
                : "Enter the verification code sent to your email"}
            </p>
          </div>

          {step === "form" ? (
            <form onSubmit={handleGenerateOtp} className="space-y-4">
              {/* Name Field */}
              <div>
                <Label htmlFor="name" className="text-amber-900 font-medium">Full Name *</Label>
                <Input
                  id="name"
                  required
                  value={formData.name}
                  onChange={(e) => handleFieldChange('name', e.target.value)}
                  onBlur={() => handleFieldBlur('name')}
                  placeholder="Enter your full name"
                  className={`mt-1.5 ${fieldErrors.name && touchedFields.has('name') ? 'border-red-500' : 'border-amber-200'} focus:border-amber-400 focus:ring-amber-400`}
                />
                {fieldErrors.name && touchedFields.has('name') && (
                  <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                    <XCircle className="h-3 w-3" />
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              {/* Email Field */}
              <div>
                <Label htmlFor="email" className="text-amber-900 font-medium">Email *</Label>
                <div className="relative">
                  <Input
                    id="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => handleFieldChange('email', e.target.value)}
                    onBlur={() => handleFieldBlur('email')}
                    placeholder="your.email@example.com"
                    className={`mt-1.5 ${
                      fieldErrors.email && touchedFields.has('email') 
                        ? 'border-red-500' 
                        : emailAvailable === true && validFields.has('email')
                        ? 'border-green-500' 
                        : 'border-amber-200'
                    } focus:border-amber-400 focus:ring-amber-400 pr-10`}
                  />
                  {emailChecking && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 mt-0.75">
                      <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
                    </div>
                  )}
                  {!emailChecking && emailAvailable === true && !fieldErrors.email && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 mt-0.75">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    </div>
                  )}
                  {!emailChecking && (fieldErrors.email || emailAvailable === false) && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 mt-0.75">
                      <XCircle className="h-4 w-4 text-red-600" />
                    </div>
                  )}
                </div>
                {fieldErrors.email && touchedFields.has('email') && (
                  <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                    <XCircle className="h-3 w-3" />
                    {fieldErrors.email}
                  </p>
                )}
                {emailAvailable === true && !fieldErrors.email && touchedFields.has('email') && (
                  <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    Email is available
                  </p>
                )}
              </div>

              {/* Gender Field */}
              <div>
                <Label htmlFor="gender" className="text-amber-900 font-medium">Gender *</Label>
                <Select
                  value={formData.gender}
                  onValueChange={(value) => {
                    handleFieldChange('gender', value);
                    markFieldTouched('gender');
                  }}
                  required
                >
                  <SelectTrigger id="gender" className={`mt-1.5 ${fieldErrors.gender && touchedFields.has('gender') ? 'border-red-500' : 'border-amber-200'} focus:border-amber-400 focus:ring-amber-400`}>
                    <SelectValue placeholder="Select your gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                    <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                  </SelectContent>
                </Select>
                {fieldErrors.gender && touchedFields.has('gender') && (
                  <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                    <XCircle className="h-3 w-3" />
                    {fieldErrors.gender}
                  </p>
                )}
              </div>

              {/* Date of Birth Field */}
              <div>
                <Label htmlFor="dateOfBirth" className="text-amber-900 font-medium">Date of Birth *</Label>
                <Input
                  id="dateOfBirth"
                  type="date"
                  required
                  value={formData.dateOfBirth}
                  onChange={(e) => handleFieldChange('dateOfBirth', e.target.value)}
                  onBlur={() => handleFieldBlur('dateOfBirth')}
                  max={new Date().toISOString().split("T")[0]}
                  className={`mt-1.5 ${fieldErrors.dateOfBirth && touchedFields.has('dateOfBirth') ? 'border-red-500' : 'border-amber-200'} focus:border-amber-400 focus:ring-amber-400`}
                />
                {fieldErrors.dateOfBirth && touchedFields.has('dateOfBirth') && (
                  <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                    <XCircle className="h-3 w-3" />
                    {fieldErrors.dateOfBirth}
                  </p>
                )}
              </div>

              {/* Phone Field */}
              <div>
                <Label htmlFor="phone" className="text-amber-900 font-medium">Phone Number *</Label>
                <div className="relative">
                  <Input
                    id="phone"
                    type="tel"
                    required
                    maxLength={10}
                    value={formData.phone}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, "");
                      handleFieldChange('phone', value);
                    }}
                    onBlur={() => handleFieldBlur('phone')}
                    placeholder="9812345678"
                    className={`mt-1.5 ${
                      fieldErrors.phone && touchedFields.has('phone') 
                        ? 'border-red-500' 
                        : validFields.has('phone') && touchedFields.has('phone')
                        ? 'border-green-500' 
                        : 'border-amber-200'
                    } focus:border-amber-400 focus:ring-amber-400 pr-10`}
                  />
                  {validFields.has('phone') && touchedFields.has('phone') && !fieldErrors.phone && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 mt-0.75">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    </div>
                  )}
                  {fieldErrors.phone && touchedFields.has('phone') && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 mt-0.75">
                      <XCircle className="h-4 w-4 text-red-600" />
                    </div>
                  )}
                </div>
                {fieldErrors.phone && touchedFields.has('phone') && (
                  <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                    <XCircle className="h-3 w-3" />
                    {fieldErrors.phone}
                  </p>
                )}
                {validFields.has('phone') && touchedFields.has('phone') && !fieldErrors.phone && (
                  <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    Phone number is valid
                  </p>
                )}
                {!touchedFields.has('phone') && !fieldErrors.phone && (
                  <p className="text-xs text-amber-700 mt-1">Must be exactly 10 digits starting with 96, 97, or 98</p>
                )}
              </div>

              {/* Location Field */}
              <div>
                <Label htmlFor="location" className="text-amber-900 font-medium">Location *</Label>
                <Input
                  id="location"
                  type="text"
                  required
                  value={formData.location}
                  onChange={(e) => handleFieldChange('location', e.target.value)}
                  onBlur={() => handleFieldBlur('location')}
                  placeholder="e.g., Devinagar-11, Butwal"
                  className={`mt-1.5 ${fieldErrors.location && touchedFields.has('location') ? 'border-red-500' : 'border-amber-200'} focus:border-amber-400 focus:ring-amber-400`}
                />
                {fieldErrors.location && touchedFields.has('location') && (
                  <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                    <XCircle className="h-3 w-3" />
                    {fieldErrors.location}
                  </p>
                )}
              </div>

              {/* Password Field */}
              <div>
                <Label htmlFor="password" className="text-amber-900 font-medium">Password *</Label>
                <div className="relative mt-1.5">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={formData.password}
                    onChange={(e) => handleFieldChange('password', e.target.value)}
                    onBlur={() => handleFieldBlur('password')}
                    placeholder="Minimum 8 characters"
                    autoComplete="off"
                    className={`${
                      fieldErrors.password && touchedFields.has('password') 
                        ? 'border-red-500' 
                        : validFields.has('password') && touchedFields.has('password')
                        ? 'border-green-500' 
                        : 'border-amber-200'
                    } focus:border-amber-400 focus:ring-amber-400 pr-10`}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-amber-600" />
                    ) : (
                      <Eye className="h-4 w-4 text-amber-600" />
                    )}
                  </Button>
                </div>
                {fieldErrors.password && touchedFields.has('password') && (
                  <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                    <XCircle className="h-3 w-3" />
                    {fieldErrors.password}
                  </p>
                )}
                {validFields.has('password') && touchedFields.has('password') && !fieldErrors.password && (
                  <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    Password is strong
                  </p>
                )}
                {!touchedFields.has('password') && !fieldErrors.password && (
                  <p className="text-xs text-amber-700 mt-1">Must include uppercase, lowercase, number, and special character</p>
                )}
              </div>

              {/* Confirm Password Field */}
              <div>
                <Label htmlFor="confirmPassword" className="text-amber-900 font-medium">Confirm Password *</Label>
                <div className="relative mt-1.5">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    value={formData.confirmPassword}
                    onChange={(e) => handleFieldChange('confirmPassword', e.target.value)}
                    onBlur={() => handleFieldBlur('confirmPassword')}
                    placeholder="Re-enter your password"
                    autoComplete="off"
                    className={`${
                      fieldErrors.confirmPassword && touchedFields.has('confirmPassword') 
                        ? 'border-red-500' 
                        : validFields.has('confirmPassword') && touchedFields.has('confirmPassword')
                        ? 'border-green-500' 
                        : 'border-amber-200'
                    } focus:border-amber-400 focus:ring-amber-400 pr-10`}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4 text-amber-600" />
                    ) : (
                      <Eye className="h-4 w-4 text-amber-600" />
                    )}
                  </Button>
                </div>
                {fieldErrors.confirmPassword && touchedFields.has('confirmPassword') && (
                  <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                    <XCircle className="h-3 w-3" />
                    {fieldErrors.confirmPassword}
                  </p>
                )}
                {validFields.has('confirmPassword') && touchedFields.has('confirmPassword') && !fieldErrors.confirmPassword && (
                  <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    Passwords match
                  </p>
                )}
              </div>

              {/* Terms Checkbox */}
              <div className="flex items-start space-x-2 pt-2">
                <Checkbox
                  id="terms"
                  checked={agreeToTerms}
                  onCheckedChange={(checked) => {
                    setAgreeToTerms(checked as boolean);
                    markFieldTouched('terms');
                    if (checked) {
                      setFieldErrors(prev => ({ ...prev, terms: undefined }));
                    } else {
                      setFieldErrors(prev => ({ ...prev, terms: "You must agree to the Terms and Conditions" }));
                    }
                  }}
                  className="mt-1 border-amber-300"
                />
                <label
                  htmlFor="terms"
                  className="text-sm leading-relaxed text-amber-800 peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  I agree to the{" "}
                  <Link href="/terms" target="_blank" className="text-orange-600 hover:text-orange-700 font-semibold underline">
                    Terms and Conditions
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" target="_blank" className="text-orange-600 hover:text-orange-700 font-semibold underline">
                    Privacy Policy
                  </Link>
                </label>
              </div>
              {fieldErrors.terms && touchedFields.has('terms') && (
                <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                  <XCircle className="h-3 w-3" />
                  {fieldErrors.terms}
                </p>
              )}

              <Button
                type="submit"
                disabled={loading || emailChecking || emailAvailable === false}
                className="w-full bg-gradient-to-r from-[#D4AF37] to-[#B8941F] hover:from-[#B8941F] hover:to-[#D4AF37] text-[#000000] font-semibold py-2.5 rounded-xl shadow-md cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending OTP...
                  </>
                ) : (
                  "Continue to Verification"
                )}
              </Button>
            </form>
          ) : (
            <motion.div
              className="space-y-5"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-6 text-center">
                <Mail className="h-12 w-12 text-amber-600 mx-auto mb-3" />
                <p className="text-sm font-medium text-amber-900 mb-1">
                  Check Your Email
                </p>
                <p className="text-xs text-amber-800">
                  We've sent a 6-digit verification code to:
                </p>
                <p className="text-sm font-semibold text-orange-600 mt-1">
                  {formData.email}
                </p>
              </div>

              <div>
                <Label className="text-amber-900 font-medium text-center block mb-3">
                  Enter Verification Code *
                </Label>
                <OTPInput
                  length={6}
                  value={otpInput}
                  onChange={(value) => {
                    setOtpInput(value);
                    // Only trigger verification when all 6 digits are entered
                    if (value.length === 6 && !isVerifying.current && !hasCompletedVerification.current) {
                      handleVerifyAndSignup(value);
                    }
                  }}
                  disabled={loading || hasCompletedVerification.current}
                />
              </div>

              <Button
                type="button"
                variant="outline"
                disabled={loading || hasCompletedVerification.current}
                onClick={handleResendOtp}
                className="w-full border-amber-300 text-amber-900 hover:bg-amber-50"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Resend Code
              </Button>

              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setStep("form");
                  setOtpInput("");
                  isVerifying.current = false;
                  hasCompletedVerification.current = false;
                }}
                disabled={loading || hasCompletedVerification.current}
                className="w-full text-amber-900 hover:bg-amber-50"
              >
                Back to Form
              </Button>

              {loading && (
                <div className="flex items-center justify-center gap-2 text-amber-700">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Verifying & Creating Account...</span>
                </div>
              )}
            </motion.div>
          )}

          <div className="mt-6 text-center text-sm">
            <p className="text-amber-800">
              Already have an account?{" "}
              <Link
                href="/login"
                className="text-orange-600 hover:text-orange-700 font-semibold underline"
              >
                Login here
              </Link>
            </p>
          </div>
        </motion.div>
      </div>

      <Footer />
    </div>
  );
}
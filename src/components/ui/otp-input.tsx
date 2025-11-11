"use client";

import { useRef, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface OTPInputProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

export function OTPInput({
  length = 6,
  value,
  onChange,
  onComplete,
  disabled = false,
  className,
}: OTPInputProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hasCompleted, setHasCompleted] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const digits = value.split("").slice(0, length);
  while (digits.length < length) {
    digits.push("");
  }

  useEffect(() => {
    // Focus first empty input or last input
    const firstEmptyIndex = digits.findIndex((d) => d === "");
    const indexToFocus = firstEmptyIndex === -1 ? length - 1 : firstEmptyIndex;
    inputRefs.current[indexToFocus]?.focus();
  }, []);

  useEffect(() => {
    // Auto-verify when all digits are entered (only once)
    if (value.length === length && onComplete && !hasCompleted) {
      setHasCompleted(true);
      onComplete(value);
    }
    
    // Reset completion flag if user clears the input
    if (value.length < length && hasCompleted) {
      setHasCompleted(false);
    }
  }, [value, length]);

  const handleChange = (index: number, newValue: string) => {
    // Only allow digits
    const digit = newValue.replace(/\D/g, "").slice(-1);

    const newDigits = [...digits];
    newDigits[index] = digit;
    const newOtp = newDigits.join("");

    onChange(newOtp);

    // Auto-advance to next input
    if (digit && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
      setActiveIndex(index + 1);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      
      const newDigits = [...digits];
      
      if (digits[index]) {
        // Clear current digit
        newDigits[index] = "";
        onChange(newDigits.join(""));
      } else if (index > 0) {
        // Move to previous and clear it
        newDigits[index - 1] = "";
        onChange(newDigits.join(""));
        inputRefs.current[index - 1]?.focus();
        setActiveIndex(index - 1);
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
      setActiveIndex(index - 1);
    } else if (e.key === "ArrowRight" && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
      setActiveIndex(index + 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text/plain");
    const pastedDigits = pastedData.replace(/\D/g, "").slice(0, length);
    onChange(pastedDigits);

    // Focus last input or first empty
    const nextIndex = Math.min(pastedDigits.length, length - 1);
    inputRefs.current[nextIndex]?.focus();
    setActiveIndex(nextIndex);
  };

  const handleFocus = (index: number) => {
    setActiveIndex(index);
    // Select text on focus for easy replacement
    inputRefs.current[index]?.select();
  };

  return (
    <div className={cn("flex gap-2 justify-center", className)}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => (inputRefs.current[index] = el)}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digit}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onFocus={() => handleFocus(index)}
          onPaste={handlePaste}
          disabled={disabled}
          className={cn(
            "w-12 h-14 text-center text-2xl font-bold rounded-lg",
            "border-2 transition-all duration-200",
            "focus:outline-none focus:ring-2 focus:ring-offset-2",
            digit
              ? "border-amber-400 bg-amber-50 text-amber-900"
              : "border-amber-200 bg-white text-gray-900",
            activeIndex === index && "ring-2 ring-amber-400 ring-offset-2",
            disabled && "opacity-50 cursor-not-allowed bg-gray-50",
            "hover:border-amber-300"
          )}
          aria-label={`Digit ${index + 1}`}
        />
      ))}
    </div>
  );
}
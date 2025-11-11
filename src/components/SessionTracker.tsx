"use client";

import { useEffect, useRef } from "react";
import { useSession } from "@/lib/auth-client";

/**
 * SessionTracker component - Automatically tracks user browser, device, network, battery, and session info
 * This component detects system information and sends it to the backend for analytics
 */
export default function SessionTracker() {
  const { data: session } = useSession();
  const hasTracked = useRef(false);
  const batteryListenersSetup = useRef(false);

  useEffect(() => {
    // Only track once per session and only for logged-in users
    if (!session?.user || hasTracked.current) return;

    const trackVisit = async () => {
      try {
        const systemInfo = detectSystemInfo();
        const networkInfo = detectNetworkInfo();
        const batteryInfo = await detectBatteryInfo();
        
        const token = localStorage.getItem("bearer_token");
        if (!token) return;

        const response = await fetch("/api/user/track-visit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...systemInfo,
            ...networkInfo,
            ...batteryInfo,
          }),
        });

        if (response.ok) {
          hasTracked.current = true;
          console.log("Session tracked successfully:", { ...systemInfo, ...networkInfo, ...batteryInfo });
        }
      } catch (error) {
        console.error("Error tracking visit:", error);
      }
    };

    trackVisit();
  }, [session?.user]);

  // Set up live battery tracking
  useEffect(() => {
    if (!session?.user || batteryListenersSetup.current) return;

    const setupBatteryTracking = async () => {
      try {
        if (!('getBattery' in navigator)) return;

        const battery = await (navigator as any).getBattery();
        batteryListenersSetup.current = true;

        // Function to update battery status
        const updateBatteryStatus = async () => {
          const token = localStorage.getItem("bearer_token");
          if (!token) return;

          const batteryLevel = Math.round(battery.level * 100) + "%";
          const batteryCharging = battery.charging;

          try {
            await fetch("/api/user/track-visit", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                batteryLevel,
                batteryCharging,
              }),
            });
            console.log("Battery status updated:", { batteryLevel, batteryCharging });
          } catch (error) {
            console.error("Error updating battery status:", error);
          }
        };

        // Listen for battery level changes
        battery.addEventListener("levelchange", updateBatteryStatus);
        
        // Listen for charging status changes
        battery.addEventListener("chargingchange", updateBatteryStatus);

        // Cleanup listeners on unmount
        return () => {
          battery.removeEventListener("levelchange", updateBatteryStatus);
          battery.removeEventListener("chargingchange", updateBatteryStatus);
        };
      } catch (error) {
        console.error("Error setting up battery tracking:", error);
      }
    };

    setupBatteryTracking();
  }, [session?.user]);

  return null; // This component doesn't render anything
}

/**
 * Detects browser, device type, and device model from user agent
 */
function detectSystemInfo() {
  const userAgent = navigator.userAgent;

  return {
    browser: detectBrowser(userAgent),
    device: detectDeviceType(userAgent),
    deviceModel: detectDeviceModel(userAgent),
  };
}

/**
 * Detects network information using Network Information API
 */
function detectNetworkInfo() {
  // TypeScript doesn't have native types for Network Information API, so we cast
  const connection = (navigator as any).connection || 
                     (navigator as any).mozConnection || 
                     (navigator as any).webkitConnection;

  if (!connection) {
    return {
      networkType: "unknown",
      connectionSpeed: "unknown",
      connectionQuality: "unknown",
    };
  }

  // Get effective connection type (4g, 3g, 2g, slow-2g)
  const effectiveType = connection.effectiveType || "unknown";
  
  // Get connection type (wifi, cellular, ethernet, bluetooth, other, unknown)
  let networkType = "unknown";
  if (connection.type) {
    networkType = connection.type;
  } else {
    // Fallback: Try to infer from effective type
    if (effectiveType === "4g" || effectiveType === "3g" || effectiveType === "2g" || effectiveType === "slow-2g") {
      // Could be cellular or wifi, we'll mark as cellular if slow
      networkType = effectiveType === "slow-2g" || effectiveType === "2g" ? "cellular" : "wifi";
    }
  }

  // Get additional quality metrics
  const downlink = connection.downlink || 0; // Mbps
  const rtt = connection.rtt || 0; // Round trip time in ms
  const saveData = connection.saveData || false; // Data saver mode
  
  // Build quality description
  const qualityParts = [];
  if (downlink > 0) qualityParts.push(`${downlink} Mbps`);
  if (rtt > 0) qualityParts.push(`${rtt}ms RTT`);
  if (saveData) qualityParts.push("Data Saver ON");
  
  const connectionQuality = qualityParts.length > 0 
    ? qualityParts.join(", ") 
    : "unknown";

  return {
    networkType,
    connectionSpeed: effectiveType,
    connectionQuality,
  };
}

/**
 * Detects battery information using Battery Status API
 */
async function detectBatteryInfo() {
  try {
    // Check if Battery Status API is available
    if (!('getBattery' in navigator)) {
      return {
        batteryLevel: null,
        batteryCharging: null,
      };
    }

    const battery = await (navigator as any).getBattery();
    
    // Battery level is a decimal between 0 and 1, convert to percentage
    const batteryLevel = Math.round(battery.level * 100) + "%";
    const batteryCharging = battery.charging;

    return {
      batteryLevel,
      batteryCharging,
    };
  } catch (error) {
    console.error("Error detecting battery info:", error);
    return {
      batteryLevel: null,
      batteryCharging: null,
    };
  }
}

/**
 * Detects browser name and version
 */
function detectBrowser(userAgent: string): string {
  // Chrome
  if (userAgent.includes("Chrome") && !userAgent.includes("Edg")) {
    const match = userAgent.match(/Chrome\/(\d+)/);
    return match ? `Chrome ${match[1]}` : "Chrome";
  }
  
  // Edge
  if (userAgent.includes("Edg")) {
    const match = userAgent.match(/Edg\/(\d+)/);
    return match ? `Edge ${match[1]}` : "Edge";
  }
  
  // Firefox
  if (userAgent.includes("Firefox")) {
    const match = userAgent.match(/Firefox\/(\d+)/);
    return match ? `Firefox ${match[1]}` : "Firefox";
  }
  
  // Safari (not Chrome/Edge)
  if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) {
    const match = userAgent.match(/Version\/(\d+)/);
    return match ? `Safari ${match[1]}` : "Safari";
  }
  
  // Opera
  if (userAgent.includes("OPR") || userAgent.includes("Opera")) {
    const match = userAgent.match(/(?:OPR|Opera)\/(\d+)/);
    return match ? `Opera ${match[1]}` : "Opera";
  }
  
  // Internet Explorer
  if (userAgent.includes("Trident") || userAgent.includes("MSIE")) {
    return "Internet Explorer";
  }

  return "Unknown Browser";
}

/**
 * Detects device type (Mobile, Tablet, Desktop)
 */
function detectDeviceType(userAgent: string): string {
  // Mobile devices
  if (/Mobile|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent)) {
    return "mobile";
  }
  
  // Tablets
  if (/iPad|Android(?!.*Mobile)|Tablet/i.test(userAgent)) {
    return "tablet";
  }
  
  // Desktop
  return "desktop";
}

/**
 * Detects device model or operating system
 */
function detectDeviceModel(userAgent: string): string {
  // Windows
  if (userAgent.includes("Windows NT 10.0")) return "Windows 10/11";
  if (userAgent.includes("Windows NT 6.3")) return "Windows 8.1";
  if (userAgent.includes("Windows NT 6.2")) return "Windows 8";
  if (userAgent.includes("Windows NT 6.1")) return "Windows 7";
  if (userAgent.includes("Windows")) return "Windows";
  
  // macOS
  if (userAgent.includes("Mac OS X")) {
    const match = userAgent.match(/Mac OS X (\d+[._]\d+)/);
    if (match) {
      const version = match[1].replace("_", ".");
      return `macOS ${version}`;
    }
    return "macOS";
  }
  
  // iOS devices
  if (userAgent.includes("iPhone")) {
    const match = userAgent.match(/iPhone OS (\d+[._]\d+)/);
    if (match) {
      const version = match[1].replace("_", ".");
      return `iPhone (iOS ${version})`;
    }
    return "iPhone";
  }
  
  if (userAgent.includes("iPad")) {
    const match = userAgent.match(/(?:CPU OS|iPhone OS) (\d+[._]\d+)/);
    if (match) {
      const version = match[1].replace("_", ".");
      return `iPad (iOS ${version})`;
    }
    return "iPad";
  }
  
  // Android devices
  if (userAgent.includes("Android")) {
    const match = userAgent.match(/Android (\d+(?:\.\d+)?)/);
    const version = match ? match[1] : "";
    
    // Try to detect device manufacturer/model
    if (userAgent.includes("Samsung")) return `Samsung (Android ${version})`;
    if (userAgent.includes("Huawei")) return `Huawei (Android ${version})`;
    if (userAgent.includes("Xiaomi")) return `Xiaomi (Android ${version})`;
    if (userAgent.includes("OnePlus")) return `OnePlus (Android ${version})`;
    if (userAgent.includes("Pixel")) return `Google Pixel (Android ${version})`;
    
    return version ? `Android ${version}` : "Android";
  }
  
  // Linux
  if (userAgent.includes("Linux")) return "Linux";
  
  // Chrome OS
  if (userAgent.includes("CrOS")) return "Chrome OS";
  
  return "Unknown Device";
}
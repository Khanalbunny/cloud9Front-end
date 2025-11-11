"use client";

import { useEffect, useRef } from 'react';
import { useSession } from '@/lib/auth-client';

export function useUserTracking() {
  const { data: session } = useSession();
  const hasTracked = useRef(false);
  const batteryRef = useRef<any>(null);
  const sessionStartTime = useRef<number>(Date.now());

  useEffect(() => {
    if (!session?.user || hasTracked.current) return;

    const token = localStorage.getItem('bearer_token');
    if (!token) return;

    // Track page visit with location, battery, and device info
    const trackVisit = async () => {
      try {
        const trackingData: any = {};

        // Get geolocation
        if ('geolocation' in navigator) {
          navigator.geolocation.getCurrentPosition(
            async (position) => {
              trackingData.latitude = position.coords.latitude;
              trackingData.longitude = position.coords.longitude;
              
              // Get battery status
              if ('getBattery' in navigator) {
                try {
                  const battery: any = await (navigator as any).getBattery();
                  batteryRef.current = battery;
                  
                  trackingData.batteryLevel = Math.round(battery.level * 100);
                  trackingData.batteryCharging = battery.charging;

                  // Set up real-time battery listeners
                  const updateBattery = async () => {
                    try {
                      await fetch('/api/user/track-visit', {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          'Authorization': `Bearer ${token}`,
                        },
                        body: JSON.stringify({
                          batteryLevel: Math.round(battery.level * 100),
                          batteryCharging: battery.charging,
                        }),
                      });
                      console.log('🔋 Battery status updated:', {
                        level: Math.round(battery.level * 100),
                        charging: battery.charging
                      });
                    } catch (error) {
                      console.error('Error updating battery:', error);
                    }
                  };

                  battery.addEventListener('levelchange', updateBattery);
                  battery.addEventListener('chargingchange', updateBattery);
                } catch (batteryError) {
                  console.log('Battery API not available:', batteryError);
                }
              }

              // Get device info
              const userAgent = navigator.userAgent;
              trackingData.browser = getBrowserName(userAgent);
              trackingData.device = getDeviceType(userAgent);
              trackingData.deviceModel = getDeviceModel(userAgent);

              // Send tracking data
              await fetch('/api/user/track-visit', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify(trackingData),
              });

              console.log('📍 User tracking data sent:', trackingData);
            },
            (error) => {
              console.log('Geolocation denied or unavailable:', error);
              // Send tracking without location
              sendBasicTracking(token);
            }
          );
        } else {
          // Geolocation not available
          sendBasicTracking(token);
        }

        hasTracked.current = true;
      } catch (error) {
        console.error('Error tracking visit:', error);
      }
    };

    const sendBasicTracking = async (token: string) => {
      try {
        const trackingData: any = {};

        // Get battery status even without location
        if ('getBattery' in navigator) {
          try {
            const battery: any = await (navigator as any).getBattery();
            batteryRef.current = battery;
            
            trackingData.batteryLevel = Math.round(battery.level * 100);
            trackingData.batteryCharging = battery.charging;

            // Set up real-time battery listeners
            const updateBattery = async () => {
              try {
                await fetch('/api/user/track-visit', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                  },
                  body: JSON.stringify({
                    batteryLevel: Math.round(battery.level * 100),
                    batteryCharging: battery.charging,
                  }),
                });
                console.log('🔋 Battery status updated');
              } catch (error) {
                console.error('Error updating battery:', error);
              }
            };

            battery.addEventListener('levelchange', updateBattery);
            battery.addEventListener('chargingchange', updateBattery);
          } catch (batteryError) {
            console.log('Battery API not available');
          }
        }

        // Get device info
        const userAgent = navigator.userAgent;
        trackingData.browser = getBrowserName(userAgent);
        trackingData.device = getDeviceType(userAgent);
        trackingData.deviceModel = getDeviceModel(userAgent);

        await fetch('/api/user/track-visit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify(trackingData),
        });

        console.log('📊 Basic tracking data sent');
      } catch (error) {
        console.error('Error sending basic tracking:', error);
      }
    };

    trackVisit();

    // Track session duration on page unload
    const trackSessionDuration = async () => {
      const duration = Math.floor((Date.now() - sessionStartTime.current) / 1000);
      if (duration > 0) {
        try {
          await fetch('/api/user/track-session', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({ duration }),
          });
        } catch (error) {
          console.error('Error tracking session duration:', error);
        }
      }
    };

    window.addEventListener('beforeunload', trackSessionDuration);

    return () => {
      window.removeEventListener('beforeunload', trackSessionDuration);
      
      // Remove battery listeners
      if (batteryRef.current) {
        batteryRef.current.removeEventListener('levelchange', () => {});
        batteryRef.current.removeEventListener('chargingchange', () => {});
      }
    };
  }, [session]);
}

// Helper functions
function getBrowserName(userAgent: string): string {
  if (userAgent.includes('Firefox')) return 'Firefox';
  if (userAgent.includes('SamsungBrowser')) return 'Samsung Internet';
  if (userAgent.includes('Opera') || userAgent.includes('OPR')) return 'Opera';
  if (userAgent.includes('Trident')) return 'Internet Explorer';
  if (userAgent.includes('Edge')) return 'Edge';
  if (userAgent.includes('Chrome')) return 'Chrome';
  if (userAgent.includes('Safari')) return 'Safari';
  return 'Unknown';
}

function getDeviceType(userAgent: string): string {
  if (/tablet|ipad|playbook|silk/i.test(userAgent)) return 'tablet';
  if (/mobile|iphone|ipod|blackberry|iemobile|opera mini/i.test(userAgent)) return 'mobile';
  return 'desktop';
}

function getDeviceModel(userAgent: string): string {
  // Try to extract device model from user agent
  const match = userAgent.match(/(iPhone|iPad|Android|Windows Phone).*?([a-zA-Z0-9\s]+)/);
  return match ? match[0].substring(0, 50) : 'Unknown';
}

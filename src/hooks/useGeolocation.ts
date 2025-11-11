'use client';

import { useState, useCallback } from 'react';
import type { LatLng, GeolocationError } from '@/lib/types/location';

export function useGeolocation() {
  const [location, setLocation] = useState<LatLng | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<GeolocationError | null>(null);

  const getCurrentLocation = useCallback(async () => {
    setLoading(true);
    setError(null);

    if (!navigator.geolocation) {
      const err: GeolocationError = {
        code: 0,
        message: 'Geolocation not supported by browser',
        type: 'UNKNOWN',
      };
      setError(err);
      setLoading(false);
      return null;
    }

    return new Promise<LatLng | null>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const coords: LatLng = { lat: latitude, lng: longitude };
          setLocation(coords);
          setLoading(false);
          resolve(coords);
        },
        (positionError) => {
          let geolocationError: GeolocationError;

          switch (positionError.code) {
            case 1:
              geolocationError = {
                code: 1,
                message: 'Permission denied. Enable location access in browser settings.',
                type: 'PERMISSION_DENIED',
              };
              break;
            case 2:
              geolocationError = {
                code: 2,
                message: 'Position unavailable. GPS signal lost.',
                type: 'POSITION_UNAVAILABLE',
              };
              break;
            case 3:
              geolocationError = {
                code: 3,
                message: 'Request timeout. Try again.',
                type: 'TIMEOUT',
              };
              break;
            default:
              geolocationError = {
                code: 0,
                message: 'Unknown geolocation error',
                type: 'UNKNOWN',
              };
          }

          setError(geolocationError);
          setLoading(false);
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    });
  }, []);

  return { location, loading, error, getCurrentLocation };
}

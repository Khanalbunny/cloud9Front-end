'use client';

import React, { useRef, useState, useCallback, useEffect } from 'react';
import { GoogleMap, Marker, useJsApiLoader } from '@react-google-maps/api';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useReverseGeocoding } from '@/hooks/useReverseGeocoding';
import type { LatLng, GeocodedAddress, LocationPickerState } from '@/lib/types/location';
import { Button } from '@/components/ui/button';
import { MapPin, Loader2, Navigation } from 'lucide-react';

interface LocationPickerProps {
  onLocationSelect?: (address: GeocodedAddress) => void;
  initialLocation?: LatLng;
}

// Default center - Butwal, Nepal coordinates
const DEFAULT_CENTER: LatLng = { lat: 27.7008, lng: 83.4641 };
const DEFAULT_ZOOM = 15;

const mapContainerStyle: React.CSSProperties = {
  width: '100%',
  height: '400px',
  borderRadius: '8px',
  overflow: 'hidden',
};

const libraries: ("places" | "geometry" | "drawing")[] = ['places'];

export function LocationPicker({
  onLocationSelect,
  initialLocation,
}: LocationPickerProps) {
  const mapRef = useRef<google.maps.Map | null>(null);
  const [state, setState] = useState<LocationPickerState>({
    selected: initialLocation || null,
    address: null,
    loading: false,
    error: null,
  });

  const { getCurrentLocation, loading: geoLoading, error: geoError } =
    useGeolocation();
  const { reverseGeocode } = useReverseGeocoding();
  
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
    libraries,
  });

  const handleLocateMe = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    const location = await getCurrentLocation();
    
    if (location) {
      setState((prev) => ({ ...prev, selected: location }));
      mapRef.current?.panTo(location);
      mapRef.current?.setZoom(17);

      const address = await reverseGeocode(location);
      if (address) {
        setState((prev) => ({ ...prev, address, loading: false }));
        onLocationSelect?.(address);
      } else {
        setState((prev) => ({ ...prev, loading: false }));
      }
    } else if (geoError) {
      setState((prev) => ({ ...prev, error: geoError, loading: false }));
    } else {
      setState((prev) => ({ ...prev, loading: false }));
    }
  }, [getCurrentLocation, reverseGeocode, onLocationSelect, geoError]);

  const handleMapClick = useCallback(
    async (e: google.maps.MapMouseEvent) => {
      if (!e.latLng) return;

      const location: LatLng = {
        lat: e.latLng.lat(),
        lng: e.latLng.lng(),
      };

      setState((prev) => ({ ...prev, loading: true, selected: location, error: null }));

      const address = await reverseGeocode(location);
      setState((prev) => ({
        ...prev,
        address,
        loading: false,
        error: address ? null : prev.error,
      }));

      if (address) {
        onLocationSelect?.(address);
      }
    },
    [reverseGeocode, onLocationSelect]
  );

  const handleMapLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
    if (state.selected) {
      map.panTo(state.selected);
    }
  }, [state.selected]);

  useEffect(() => {
    if (initialLocation && mapRef.current) {
      mapRef.current.panTo(initialLocation);
    }
  }, [initialLocation]);

  if (loadError) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded text-red-700">
        <p className="font-semibold">Failed to load Google Maps</p>
        <p className="text-sm mt-1">Please check your internet connection and API key configuration.</p>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-100 rounded animate-pulse">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-orange-500 mx-auto mb-2" />
          <p className="text-gray-600">Loading map...</p>
        </div>
      </div>
    );
  }

  const center = state.selected || initialLocation || DEFAULT_CENTER;

  return (
    <div className="space-y-4">
      {/* Locate Me Button */}
      <Button
        type="button"
        onClick={handleLocateMe}
        disabled={geoLoading || state.loading}
        className="w-full bg-orange-500 hover:bg-orange-600 cursor-pointer"
      >
        {geoLoading || state.loading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Locating...
          </>
        ) : (
          <>
            <Navigation className="mr-2 h-4 w-4" />
            Locate Me
          </>
        )}
      </Button>

      {/* Error Display */}
      {state.error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
          <strong>Location Error:</strong> {state.error.message}
          {state.error.type === 'PERMISSION_DENIED' && (
            <p className="mt-2 text-xs">
              Please enable location permissions in your browser settings and try again.
            </p>
          )}
        </div>
      )}

      {/* Map */}
      <div className="border-2 border-gray-200 rounded-lg overflow-hidden">
        <GoogleMap
          mapContainerStyle={mapContainerStyle}
          center={center}
          zoom={DEFAULT_ZOOM}
          onLoad={handleMapLoad}
          onClick={handleMapClick}
          options={{
            streetViewControl: false,
            fullscreenControl: true,
            mapTypeControl: false,
            zoomControl: true,
          }}
        >
          {state.selected && (
            <Marker
              position={state.selected}
              title="Selected Location"
              animation={google.maps.Animation.DROP}
            />
          )}
        </GoogleMap>
      </div>

      {/* Instructions */}
      <div className="p-3 bg-blue-50 border border-blue-200 rounded text-sm text-blue-700">
        <p className="flex items-start gap-2">
          <MapPin className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>Click anywhere on the map to select your location, or use the "Locate Me" button to use your current location.</span>
        </p>
      </div>

      {/* Selected Address Display */}
      {state.address && (
        <div className="p-4 bg-green-50 border border-green-200 rounded space-y-2">
          <h3 className="font-semibold text-green-900 flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            Selected Address
          </h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {state.address.streetNumber && (
              <div>
                <span className="font-medium text-gray-700">House #:</span>
                <p className="text-gray-600">{state.address.streetNumber}</p>
              </div>
            )}
            {state.address.street && (
              <div>
                <span className="font-medium text-gray-700">Street/Road:</span>
                <p className="text-gray-600">{state.address.street}</p>
              </div>
            )}
            {state.address.area && (
              <div>
                <span className="font-medium text-gray-700">Area/Path:</span>
                <p className="text-gray-600">{state.address.area}</p>
              </div>
            )}
            {state.address.landmark && (
              <div>
                <span className="font-medium text-gray-700">Landmark:</span>
                <p className="text-gray-600">{state.address.landmark}</p>
              </div>
            )}
            {state.address.city && (
              <div>
                <span className="font-medium text-gray-700">City:</span>
                <p className="text-gray-600">{state.address.city}</p>
              </div>
            )}
            <div className="col-span-2">
              <span className="font-medium text-gray-700">Full Address:</span>
              <p className="text-gray-600">{state.address.formattedAddress}</p>
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {state.loading && !geoLoading && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded text-blue-700 text-sm flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          Getting address details...
        </div>
      )}
    </div>
  );
}

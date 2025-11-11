'use client';

import { useCallback } from 'react';
import type { LatLng, GeocodedAddress, AddressComponent } from '@/lib/types/location';

export function useReverseGeocoding() {
  const reverseGeocode = useCallback(
    async (latLng: LatLng): Promise<GeocodedAddress | null> => {
      if (!window.google) {
        console.error('Google Maps not loaded');
        return null;
      }

      const geocoder = new window.google.maps.Geocoder();

      return new Promise((resolve) => {
        geocoder.geocode({ location: latLng }, (results, status) => {
          if (status !== google.maps.GeocoderStatus.OK || !results?.[0]) {
            resolve(null);
            return;
          }

          const result = results[0];
          const addressComponents = result.address_components || [];

          // Extract components by type
          const extractComponent = (type: string, nameType: 'long_name' | 'short_name' = 'long_name'): string => {
            const component = addressComponents.find((c: AddressComponent) =>
              c.types.includes(type)
            );
            return component?.[nameType] || '';
          };

          const address: GeocodedAddress = {
            streetNumber: extractComponent('street_number'),
            street: extractComponent('route'),
            area: extractComponent('neighborhood') || extractComponent('sublocality') || extractComponent('sublocality_level_1'),
            landmark: extractComponent('point_of_interest') || extractComponent('establishment'),
            city: extractComponent('locality') || extractComponent('administrative_area_level_2'),
            state: extractComponent('administrative_area_level_1', 'short_name'),
            postalCode: extractComponent('postal_code'),
            country: extractComponent('country', 'short_name'),
            formattedAddress: result.formatted_address,
            lat: latLng.lat,
            lng: latLng.lng,
          };

          resolve(address);
        });
      });
    },
    []
  );

  return { reverseGeocode };
}

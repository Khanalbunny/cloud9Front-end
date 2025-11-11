export interface LatLng {
  lat: number;
  lng: number;
}

export interface AddressComponent {
  long_name: string;
  short_name: string;
  types: string[];
}

export interface GeocodedAddress {
  street: string;
  streetNumber: string;
  area: string;
  landmark: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  formattedAddress: string;
  lat: number;
  lng: number;
}

export interface GeolocationError {
  code: number;
  message: string;
  type: 'PERMISSION_DENIED' | 'POSITION_UNAVAILABLE' | 'TIMEOUT' | 'UNKNOWN';
}

export interface LocationPickerState {
  selected: LatLng | null;
  address: GeocodedAddress | null;
  loading: boolean;
  error: GeolocationError | null;
}

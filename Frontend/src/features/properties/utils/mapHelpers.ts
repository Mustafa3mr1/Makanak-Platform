import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import type { PropertyListItemDto } from '@/shared/api/types';

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

export const defaultMarkerIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const CITY_CENTERS: Record<string, [number, number]> = {
  cairo: [30.0444, 31.2357],
  'new cairo': [30.0074, 31.4913],
  giza: [30.0131, 31.2089],
  '6th of october': [29.9285, 30.9188],
  '6 october': [29.9285, 30.9188],
  october: [29.9285, 30.9188],
  'sheikh zayed': [30.0226, 30.9765],
  alexandria: [31.2001, 29.9187],
  'north coast': [30.892, 28.951],
  maadi: [29.9602, 31.2569],
  zamalek: [30.0609, 31.2197],
  'nasr city': [30.0511, 31.3656],
};

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function getCityCenter(city?: string | null): [number, number] {
  if (!city) return CITY_CENTERS.cairo;
  const normalized = city.trim().toLowerCase();
  if (CITY_CENTERS[normalized]) return CITY_CENTERS[normalized];
  const matchedKey = Object.keys(CITY_CENTERS).find((k) => normalized.includes(k));
  return matchedKey ? CITY_CENTERS[matchedKey] : CITY_CENTERS.cairo;
}

export type PropertyWithOptionalCoords = PropertyListItemDto & {
  latitude?: number | null;
  longitude?: number | null;
};

export function resolvePropertyCoordinates(
  property: PropertyWithOptionalCoords,
  index: number
): [number, number] {
  const { latitude, longitude } = property;
  if (
    latitude != null &&
    longitude != null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    !(latitude === 0 && longitude === 0)
  ) {
    return [latitude, longitude];
  }

  const [baseLat, baseLng] = getCityCenter(property.city);
  const seed = hashString(`${property.publicId ?? ''}-${index}`);
  const angle = ((seed % 360) * Math.PI) / 180;
  const radius = 0.004 + (((seed >>> 8) % 100) / 100) * 0.014;

  return [
    baseLat + Math.sin(angle) * radius,
    baseLng + Math.cos(angle) * radius,
  ];
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

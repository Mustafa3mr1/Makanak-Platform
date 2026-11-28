import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { useTranslation } from 'react-i18next';
import { MapPin } from 'lucide-react';
import { formatEgp } from '@/shared/lib/formatters';

export interface PropertyMapProps {
  latitude?: number | null;
  longitude?: number | null;
  title?: string;
  address?: string;
  price?: number;
  className?: string;
}

// Fix default Leaflet marker icon paths in bundled SPA
const defaultMarkerIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

export const PropertyMap: React.FC<PropertyMapProps> = ({
  latitude,
  longitude,
  title,
  address,
  price,
  className = '',
}) => {
  const { t, i18n } = useTranslation();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const hasCoordinates =
    latitude != null &&
    longitude != null &&
    !isNaN(latitude) &&
    !isNaN(longitude);

  useEffect(() => {
    if (!hasCoordinates || !mapContainerRef.current) return;

    // Clean up any existing map instance before creating a new one
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapContainerRef.current, {
      center: [latitude!, longitude!],
      zoom: 14,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([latitude!, longitude!], { icon: defaultMarkerIcon }).addTo(map);

    const popupContent = `
      <div style="font-family: inherit; font-size: 13px; min-width: 140px;">
        <strong style="color: #0F172A; display: block; margin-bottom: 2px;">${title || ''}</strong>
        ${price != null ? `<span style="color: #3B82F6; font-weight: 700; display: block; margin-bottom: 4px;">${formatEgp(price, i18n.language)}</span>` : ''}
        ${address ? `<span style="color: #64748B; font-size: 11px;">${address}</span>` : ''}
      </div>
    `;

    marker.bindPopup(popupContent);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [hasCoordinates, latitude, longitude, title, address, price, i18n.language]);

  if (!hasCoordinates) {
    return (
      <div className="flex items-center gap-2 p-4 rounded-xl bg-slate-50 border border-line text-text-secondary text-sm">
        <MapPin className="w-4 h-4 text-text-muted shrink-0" />
        <span>{t('property.mapUnavailable')}</span>
      </div>
    );
  }

  return (
    <div className={`relative rounded-xl overflow-hidden border border-line ${className}`}>
      <div ref={mapContainerRef} className="w-full h-72 z-0" />
    </div>
  );
};

import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import { useTranslation } from 'react-i18next';
import { formatEgp } from '@/shared/lib/formatters';
import { getImageUrl } from '@/shared/api/env';
import { getPropertyTypeLabel } from '../utils';
import {
  defaultMarkerIcon,
  escapeHtml,
  resolvePropertyCoordinates,
  type PropertyWithOptionalCoords,
} from '../utils/mapHelpers';

export interface PropertiesMapViewProps {
  properties: PropertyWithOptionalCoords[];
  className?: string;
}

const FALLBACK_IMAGE = 'https://placehold.co/400x260?text=Makanak';

export const PropertiesMapView: React.FC<PropertiesMapViewProps> = ({
  properties,
  className = '',
}) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const isRTL = i18n.dir() === 'rtl';

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [30.0444, 31.2357],
      zoom: 11,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (properties.length === 0) return;

    const bounds = L.latLngBounds([]);
    const viewDetailsLabel = escapeHtml(t('property.viewDetails', 'View Details'));

    properties.forEach((property, index) => {
      const [lat, lng] = resolvePropertyCoordinates(property, index);
      bounds.extend([lat, lng]);

      const marker = L.marker([lat, lng], { icon: defaultMarkerIcon }).addTo(layer);
      const imgSrc = escapeHtml(getImageUrl(property.primaryImageUrl) || FALLBACK_IMAGE);
      const title = escapeHtml(property.title || 'Property');
      const city = escapeHtml(property.city || '');
      const propertyType = escapeHtml(getPropertyTypeLabel(property.propertyType, t));
      const priceText = escapeHtml(formatEgp(property.price, i18n.language));
      const publicId = escapeHtml(property.publicId || '');

      const popupHtml = `
        <div dir="${isRTL ? 'rtl' : 'ltr'}" style="width:220px;font-family:inherit;">
          <img src="${imgSrc}" alt="${title}" onerror="this.src='${FALLBACK_IMAGE}'"
            style="width:100%;height:110px;object-fit:cover;border-radius:8px;margin-bottom:8px;display:block;" />
          <div style="font-size:13px;font-weight:700;color:#0F172A;margin-bottom:2px;line-height:1.3;">${title}</div>
          ${propertyType ? `<div style="font-size:11px;color:#475569;margin-bottom:2px;">${propertyType}</div>` : ''}
          ${city ? `<div style="font-size:11px;color:#64748B;margin-bottom:4px;">${city}</div>` : ''}
          <div style="font-size:14px;font-weight:800;color:#2563EB;margin-bottom:8px;">${priceText}</div>
          ${
            publicId
              ? `<button type="button" data-view-property="${publicId}"
                  style="width:100%;padding:6px 10px;border-radius:8px;border:none;background:#2563EB;color:#fff;font-size:12px;font-weight:600;cursor:pointer;">
                  ${viewDetailsLabel}
                </button>`
              : ''
          }
        </div>
      `;

      marker.bindPopup(popupHtml, { maxWidth: 250 });
      marker.on('popupopen', () => {
        const btn = document.querySelector<HTMLButtonElement>(
          `button[data-view-property="${property.publicId}"]`
        );
        if (btn) {
          btn.onclick = () => navigate(`/properties/${property.publicId}`);
        }
      });
    });

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }
  }, [properties, i18n.language, isRTL, navigate, t]);

  return (
    <div className={`relative rounded-xl overflow-hidden border border-line bg-slate-100 ${className}`}>
      <div ref={mapContainerRef} className="w-full h-[460px] z-0" />
    </div>
  );
};

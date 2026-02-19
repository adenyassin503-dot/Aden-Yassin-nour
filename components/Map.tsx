
import React, { useEffect, useRef } from 'react';
import { LatLng } from '../types';

// Declare Leaflet global variable to resolve "Cannot find name 'L'" errors.
// This assumes Leaflet is loaded via a script tag in the HTML.
declare const L: any;

interface MapProps {
  onLocationSelect: (latlng: [number, number]) => void;
  pickup?: [number, number];
  drop?: [number, number];
  driverLocation?: [number, number];
}

const Map: React.FC<MapProps> = ({ onLocationSelect, pickup, drop, driverLocation }) => {
  // Use 'any' type for Leaflet instances to resolve "Cannot find namespace 'L'" errors.
  const mapRef = useRef<any>(null);
  const pickupMarkerRef = useRef<any>(null);
  const dropMarkerRef = useRef<any>(null);
  const driverMarkerRef = useRef<any>(null);

  useEffect(() => {
    if (!mapRef.current) {
      // Djibouti City coordinates
      mapRef.current = L.map('map-container').setView([11.5721, 43.1456], 13);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '© OpenStreetMap contributors'
      }).addTo(mapRef.current);

      // Using 'any' for event parameter to avoid namespace issues.
      mapRef.current.on('click', (e: any) => {
        onLocationSelect([e.latlng.lat, e.latlng.lng]);
      });
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;

    // Handle Pickup Marker
    if (pickup) {
      if (pickupMarkerRef.current) {
        pickupMarkerRef.current.setLatLng(pickup);
      } else {
        pickupMarkerRef.current = L.marker(pickup, {
          icon: L.divIcon({
            html: '<i class="fa fa-map-marker-alt text-blue-600 text-3xl"></i>',
            className: 'bg-transparent border-none',
            iconSize: [24, 24],
            iconAnchor: [12, 24]
          })
        }).addTo(mapRef.current);
      }
    } else if (pickupMarkerRef.current) {
      pickupMarkerRef.current.remove();
      pickupMarkerRef.current = null;
    }

    // Handle Drop Marker
    if (drop) {
      if (dropMarkerRef.current) {
        dropMarkerRef.current.setLatLng(drop);
      } else {
        dropMarkerRef.current = L.marker(drop, {
          icon: L.divIcon({
            html: '<i class="fa fa-flag-checkered text-red-600 text-3xl"></i>',
            className: 'bg-transparent border-none',
            iconSize: [24, 24],
            iconAnchor: [12, 24]
          })
        }).addTo(mapRef.current);
      }
    } else if (dropMarkerRef.current) {
      dropMarkerRef.current.remove();
      dropMarkerRef.current = null;
    }

    // Handle Driver Marker
    if (driverLocation) {
      if (driverMarkerRef.current) {
        driverMarkerRef.current.setLatLng(driverLocation);
      } else {
        driverMarkerRef.current = L.marker(driverLocation, {
          icon: L.divIcon({
            html: '<i class="fa fa-car text-yellow-500 text-3xl drop-shadow-md"></i>',
            className: 'bg-transparent border-none',
            iconSize: [30, 30],
            iconAnchor: [15, 15]
          })
        }).addTo(mapRef.current);
      }
    } else if (driverMarkerRef.current) {
      driverMarkerRef.current.remove();
      driverMarkerRef.current = null;
    }

    // Auto-zoom to fit markers
    if (pickup && drop) {
      const group = new L.FeatureGroup([pickupMarkerRef.current!, dropMarkerRef.current!]);
      mapRef.current.fitBounds(group.getBounds(), { padding: [50, 50] });
    }
  }, [pickup, drop, driverLocation]);

  return <div id="map-container" className="w-full h-full rounded-b-3xl shadow-inner border-b border-gray-200"></div>;
};

export default Map;

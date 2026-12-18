"use client";
// Port of the DeliveryMap chunk. Leaflet touches `window`, so only load this lazily in the browser.
import { useEffect, useRef } from "react";
import L from "leaflet";
import { STORE_LOCATION, type DeliveryLocation, type LatLng } from "@/lib/delivery";

const pinIcon = L.divIcon({ className: "delivery-map-pin", html: "<span></span>", iconSize: [28, 28], iconAnchor: [14, 28] });

interface Props {
  location: DeliveryLocation | null;
  onMove: (point: LatLng) => void;
}

export default function DeliveryMap({ location, onMove }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const latest = useRef({ location, onMove });
  useEffect(() => {
    latest.current = { location, onMove };
  });

  useEffect(() => {
    if (!containerRef.current) return;
    const start = latest.current.location;
    const center = start || STORE_LOCATION;
    const map = L.map(containerRef.current, {
      center: [center.latitude, center.longitude],
      zoom: start ? 16 : 12,
      attributionControl: true,
      scrollWheelZoom: false,
    });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap",
    }).addTo(map);
    const marker = L.marker([center.latitude, center.longitude], {
      draggable: true,
      icon: pinIcon,
      opacity: start ? 1 : 0.45,
    }).addTo(map);
    const move = (p: L.LatLng) => latest.current.onMove({ latitude: p.lat, longitude: p.lng });
    marker.on("dragend", () => move(marker.getLatLng()));
    map.on("click", (e) => {
      marker.setLatLng(e.latlng);
      move(e.latlng);
    });
    mapRef.current = map;
    markerRef.current = marker;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  const latitude = location?.latitude;
  const longitude = location?.longitude;
  useEffect(() => {
    const marker = markerRef.current;
    const map = mapRef.current;
    if (!marker || !map || latitude === undefined || longitude === undefined) return;
    marker.setOpacity(1);
    const at = marker.getLatLng();
    if (Math.abs(at.lat - latitude) > 1e-6 || Math.abs(at.lng - longitude) > 1e-6) {
      marker.setLatLng([latitude, longitude]);
      map.setView([latitude, longitude], Math.max(map.getZoom(), 15));
    }
  }, [latitude, longitude]);

  return <div ref={containerRef} className="delivery-map" />;
}

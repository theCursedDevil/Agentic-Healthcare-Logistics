import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Navigation, ExternalLink, LocateFixed, Loader2 } from 'lucide-react';

const KNOWN_PLACES = {
  'malegaon':               { lat: 20.5579, lng: 74.5089, label: 'Malegaon, Maharashtra' },
  'dhule':                  { lat: 20.9042, lng: 74.7749, label: 'Dhule, Maharashtra' },
  'nandurbar':              { lat: 21.3702, lng: 74.2400, label: 'Nandurbar, Maharashtra' },
  'nashik':                 { lat: 19.9975, lng: 73.7898, label: 'Nashik, Maharashtra' },
  'jalgaon':                { lat: 21.0077, lng: 75.5626, label: 'Jalgaon, Maharashtra' },
  'akola':                  { lat: 20.7002, lng: 77.0082, label: 'Akola, Maharashtra' },
  'amravati':               { lat: 20.9320, lng: 77.7523, label: 'Amravati, Maharashtra' },
  'sindhudurg':             { lat: 16.3492, lng: 73.5594, label: 'Sindhudurg, Maharashtra' },
  'pune':                   { lat: 18.5204, lng: 73.8567, label: 'Pune, Maharashtra' },
  'aurangabad':             { lat: 19.8762, lng: 75.3433, label: 'Aurangabad, Maharashtra' },
  'nagpur':                 { lat: 21.1458, lng: 79.0882, label: 'Nagpur, Maharashtra' },
  'mumbai':                 { lat: 19.0760, lng: 72.8777, label: 'Mumbai, Maharashtra' },
  'delhi':                  { lat: 28.6139, lng: 77.2090, label: 'New Delhi, Delhi' },
  'new delhi':              { lat: 28.6139, lng: 77.2090, label: 'New Delhi, Delhi' },
  'aiims delhi':            { lat: 28.5672, lng: 77.2100, label: 'AIIMS Delhi, Ansari Nagar' },
  'aiims mumbai':           { lat: 19.1141, lng: 72.8715, label: 'AIIMS Mumbai, Andheri East' },
  'kem hospital':           { lat: 19.0014, lng: 72.8411, label: 'KEM Hospital, Parel, Mumbai' },
  'nair hospital':          { lat: 18.9668, lng: 72.8199, label: 'Nair Hospital, Mumbai Central' },
  'tata memorial hospital': { lat: 19.0046, lng: 72.8414, label: 'Tata Memorial Hospital, Parel' },
  'sassoon hospital pune':  { lat: 18.5230, lng: 73.8589, label: 'Sassoon Hospital, Pune' },
  'gmch nagpur':            { lat: 21.1355, lng: 79.0821, label: 'GMCH Nagpur' },
};

const geocodeCache = new Map();

function haversineKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

function formatDuration(minutes) {
  if (!minutes || minutes <= 0) return null;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

async function resolvePlace(query, signal) {
  if (!query || !query.trim()) return null;
  const key = query.trim().toLowerCase();

  if (KNOWN_PLACES[key]) return KNOWN_PLACES[key];
  for (const [knownKey, coords] of Object.entries(KNOWN_PLACES)) {
    if (key.includes(knownKey) || knownKey.includes(key)) return coords;
  }

  if (geocodeCache.has(key)) return geocodeCache.get(key);

  try {
    const q = encodeURIComponent(`${query.trim()}, India`);
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${q}`, { signal });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data[0]) {
        const hit = {
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon),
          label: data[0].display_name?.split(',').slice(0, 2).join(',') || query,
        };
        geocodeCache.set(key, hit);
        return hit;
      }
    }
  } catch {
    // Offline or aborted — fall through cleanly
  }
  return null;
}

function makePinIcon(color, innerLabel) {
  return L.divIcon({
    className: '',
    html: `<div style="
      width: 28px; height: 28px; border-radius: 50%;
      background: ${color}; color: #fff;
      border: 2.5px solid #fff;
      box-shadow: 0 2px 8px rgba(15,23,42,0.28);
      display: flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 11px; font-family: system-ui, sans-serif;
    ">${innerLabel}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

/**
 * Interactive OpenStreetMap route preview showing patient origin (or live GPS) -> destination hospital.
 * Includes a zero-key Google Maps deep link for turn-by-turn navigation.
 */
export default function RouteMap({ fromLabel, toLabel, initialOriginCoords = null, height = 250 }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);

  const [gpsCoords, setGpsCoords] = useState(initialOriginCoords);
  const [locating, setLocating] = useState(false);
  const [routeMeta, setRouteMeta] = useState({ distanceKm: null, durationText: null, source: 'loading' });
  const [coordsState, setCoordsState] = useState({ origin: initialOriginCoords, dest: null });

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'Your current location',
        });
        setLocating(false);
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => {
    setGpsCoords(initialOriginCoords);
  }, [initialOriginCoords]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function loadRoute() {
      const [origin, dest] = await Promise.all([
        gpsCoords ? Promise.resolve(gpsCoords) : resolvePlace(fromLabel, controller.signal),
        resolvePlace(toLabel, controller.signal),
      ]);
      if (cancelled) return;

      setCoordsState({ origin, dest });

      if (!containerRef.current) return;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }

      if (!origin && !dest) {
        setRouteMeta({ distanceKm: null, durationText: null, source: 'unavailable' });
        return;
      }

      const center = origin || dest;
      const map = L.map(containerRef.current, {
        center: [center.lat, center.lng],
        zoom: origin && dest ? 7 : 12,
        scrollWheelZoom: false,
      });
      mapRef.current = map;

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 19,
      }).addTo(map);

      if (origin) {
        L.marker([origin.lat, origin.lng], { icon: makePinIcon('#0D9488', 'A') })
          .addTo(map)
          .bindPopup(`<strong>Start:</strong> ${origin.label || fromLabel || 'Your location'}`);
      }
      if (dest) {
        L.marker([dest.lat, dest.lng], { icon: makePinIcon('#2563EB', 'H') })
          .addTo(map)
          .bindPopup(`<strong>Hospital:</strong> ${dest.label || toLabel}`);
      }

      if (origin && dest) {
        let drawn = false;
        try {
          const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${dest.lng},${dest.lat}?overview=full&geometries=geojson`;
          const res = await fetch(osrmUrl, { signal: controller.signal });
          if (res.ok) {
            const json = await res.json();
            const route = json?.routes?.[0];
            if (route?.geometry?.coordinates?.length && !cancelled) {
              const latLngs = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
              const line = L.polyline(latLngs, { color: '#0D9488', weight: 4, opacity: 0.9 }).addTo(map);
              map.fitBounds(line.getBounds(), { padding: [36, 36] });
              setRouteMeta({
                distanceKm: Math.round(route.distance / 1000),
                durationText: formatDuration(route.duration / 60),
                source: 'osrm',
              });
              drawn = true;
            }
          }
        } catch {
          // Offline or timeout — fall back to straight-line preview
        }

        if (!drawn && !cancelled) {
          const line = L.polyline(
            [
              [origin.lat, origin.lng],
              [dest.lat, dest.lng],
            ],
            { color: '#0D9488', weight: 3, dashArray: '6 6', opacity: 0.85 }
          ).addTo(map);
          map.fitBounds(line.getBounds(), { padding: [36, 36] });
          const approxKm = Math.max(1, Math.round(haversineKm(origin, dest) * 1.18));
          setRouteMeta({
            distanceKm: approxKm,
            durationText: formatDuration((approxKm / 50) * 60),
            source: 'estimate',
          });
        }
      } else {
        setRouteMeta({ distanceKm: null, durationText: null, source: 'partial' });
      }
    }

    loadRoute();

    return () => {
      cancelled = true;
      controller.abort();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [fromLabel, toLabel, gpsCoords]);

  const originParam = coordsState.origin
    ? `${coordsState.origin.lat},${coordsState.origin.lng}`
    : (fromLabel || '').trim();
  const destParam = coordsState.dest
    ? `${coordsState.dest.lat},${coordsState.dest.lng}`
    : (toLabel || '').trim();

  const gmParams = new URLSearchParams({ api: '1' });
  if (originParam) gmParams.set('origin', originParam);
  if (destParam) gmParams.set('destination', destParam);
  const directionsUrl = `https://www.google.com/maps/dir/?${gmParams.toString()}`;

  const osmUrl = coordsState.origin && coordsState.dest
    ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${coordsState.origin.lat}%2C${coordsState.origin.lng}%3B${coordsState.dest.lat}%2C${coordsState.dest.lng}`
    : destParam
      ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(destParam)}`
      : 'https://www.openstreetmap.org/';

  return (
    <div style={{
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-lg)',
      overflow: 'hidden',
      background: '#FFFFFF',
    }}>
      <div style={{
        padding: '0.7rem 0.95rem',
        borderBottom: '1px solid var(--border)',
        background: 'var(--bg-primary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.5rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', minWidth: 0 }}>
          <Navigation size={15} color="var(--teal)" style={{ flexShrink: 0 }} />
          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            {gpsCoords ? 'Your GPS' : (fromLabel || 'Origin')} → {toLabel || 'Hospital'}
          </span>
          {routeMeta.distanceKm !== null && (
            <span style={{
              padding: '0.15rem 0.5rem',
              borderRadius: 999,
              background: 'var(--teal-glow)',
              border: '1px solid var(--teal-border)',
              color: 'var(--teal-hover)',
              fontSize: '0.72rem',
              fontWeight: 600,
              whiteSpace: 'nowrap',
            }}>
              ~{routeMeta.distanceKm} km{routeMeta.durationText ? ` · ${routeMeta.durationText}` : ''}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          {typeof navigator !== 'undefined' && navigator.geolocation && (
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className="btn btn-secondary"
              style={{ padding: '0.32rem 0.65rem', fontSize: '0.75rem' }}
            >
              {locating ? <Loader2 size={13} style={{ animation: 'spin 0.85s linear infinite' }} /> : <LocateFixed size={13} />}
              {gpsCoords ? 'Refresh GPS' : 'Use my GPS'}
            </button>
          )}
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
            style={{ padding: '0.32rem 0.65rem', fontSize: '0.75rem', textDecoration: 'none' }}
          >
            Google Maps <ExternalLink size={12} />
          </a>
          <a
            href={osmUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
            style={{ padding: '0.32rem 0.65rem', fontSize: '0.75rem', textDecoration: 'none' }}
          >
            OSM <ExternalLink size={12} />
          </a>
        </div>
      </div>

      {routeMeta.source === 'unavailable' ? (
        <div style={{
          height: 110,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '0.82rem',
          color: 'var(--text-muted)',
          padding: '1rem',
          textAlign: 'center',
        }}>
          Map coordinates unavailable offline for these names — use Directions above to open Google Maps.
        </div>
      ) : (
        <div ref={containerRef} style={{ height, width: '100%', zIndex: 1 }} />
      )}
    </div>
  );
}

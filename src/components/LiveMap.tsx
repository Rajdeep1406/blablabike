"use client";

import { useEffect, useRef, useState } from 'react';

interface LatLng {
  lat: number;
  lng: number;
}

interface Props {
  riderLocation: LatLng | null;
  passengerLocation: LatLng | null;
  origin?: string;
  destination?: string;
  originCoords?: LatLng | null;
  destinationCoords?: LatLng | null;
  showHUD?: boolean;
}

export default function LiveMap({ 
  riderLocation, 
  passengerLocation, 
  origin, 
  destination,
  originCoords,
  destinationCoords,
  showHUD = true
}: Props) {
  const mapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const riderMarkerRef = useRef<any>(null);
  const passengerMarkerRef = useRef<any>(null);
  const [routeDetail, setRouteDetail] = useState<{ duration: number; distance: number } | null>(null);
  const [liveTracking, setLiveTracking] = useState<{ duration: number; distance: number; status: string } | null>(null);
  const LRef = useRef<any>(null);

  useEffect(() => {
    // Dynamically import leaflet to avoid SSR issues
    const initMap = async () => {
      const L = (await import('leaflet')).default;
      LRef.current = L;

      // Fix default marker icons (leaflet webpack issue)
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      if (!mapContainerRef.current || mapRef.current) return;

      // Default center: India or specific coordinates
      const startLat = riderLocation?.lat || passengerLocation?.lat || originCoords?.lat || 20.5937;
      const startLng = riderLocation?.lng || passengerLocation?.lng || originCoords?.lng || 78.9629;

      mapRef.current = L.map(mapContainerRef.current, { attributionControl: false }).setView([startLat, startLng], 14);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
      }).addTo(mapRef.current);

      // Fix for Leaflet rendering inside absolute layout containers on load
      setTimeout(() => {
        if (mapRef.current) {
          mapRef.current.invalidateSize();
        }
      }, 300);

      // Icons for fixed points
      const pickupIcon = L.divIcon({
        html: `<div style="background:#f59e0b;width:32px;height:32px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:16px;">📍</div>`,
        className: '', iconSize: [32, 32], iconAnchor: [16, 16],
      });

      const dropIcon = L.divIcon({
        html: `<div style="background:#ef4444;width:32px;height:32px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:16px;">🏁</div>`,
        className: '', iconSize: [32, 32], iconAnchor: [16, 16],
      });

      // Static Markers
      if (originCoords) {
        L.marker([originCoords.lat, originCoords.lng], { icon: pickupIcon })
          .addTo(mapRef.current)
          .bindPopup(`<b>Pickup Point</b><br/>${origin || ''}`);
      }

      if (destinationCoords) {
        L.marker([destinationCoords.lat, destinationCoords.lng], { icon: dropIcon })
          .addTo(mapRef.current)
          .bindPopup(`<b>Destination Point</b><br/>${destination || ''}`);
      }

      // 🗺️ Draw Shortest Route (OSRM)
      if (originCoords && destinationCoords) {
        try {
          // Round coordinates to 5 decimal places (approx 1 meter) to increase cache hits
          const r = (n: number) => Math.round(n * 100000) / 100000;
          const coordsKey = `${r(originCoords.lng)},${r(originCoords.lat)};${r(destinationCoords.lng)},${r(destinationCoords.lat)}`;
          
          let data;
          const cachedRoute = sessionStorage.getItem(`route_${coordsKey}`);
          
          if (cachedRoute) {
            data = JSON.parse(cachedRoute);
          } else {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 4000); // 4s timeout

            try {
              const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${coordsKey}?overview=full&geometries=geojson`, {
                signal: controller.signal
              });
              data = await res.json();
              clearTimeout(timeoutId);
              if (data.routes && data.routes[0]) {
                sessionStorage.setItem(`route_${coordsKey}`, JSON.stringify(data));
              }
            } catch (fetchErr) {
              console.warn("OSRM fetch failed or timed out", fetchErr);
              return;
            }
          }

          if (data && data.routes && data.routes[0] && mapRef.current) {
            setRouteDetail({
              duration: Math.round(data.routes[0].duration / 60),
              distance: Math.round((data.routes[0].distance / 1000) * 10) / 10
            });
            L.geoJSON(data.routes[0].geometry, {
              style: {
                color: '#00AFF5',
                weight: 5,
                opacity: 0.8
              }
            }).addTo(mapRef.current);
          }
        } catch (err) {
          console.error("OSRM Routing Error:", err);
        }
      }

      // Rider icon (blue)
      const riderIcon = L.divIcon({
        html: `<div style="background:#00AFF5;width:36px;height:36px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:18px;">🏍️</div>`,
        className: '',
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });

      // Passenger icon (green)
      const passengerIcon = L.divIcon({
        html: `<div style="background:#22c55e;width:36px;height:36px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:18px;">👤</div>`,
        className: '',
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });

      if (riderLocation) {
        riderMarkerRef.current = L.marker([riderLocation.lat, riderLocation.lng], { icon: riderIcon })
          .addTo(mapRef.current)
          .bindPopup(`🏍️ Rider${origin ? ` (Going to ${destination})` : ''}`);
      }

      if (passengerLocation) {
        passengerMarkerRef.current = L.marker([passengerLocation.lat, passengerLocation.lng], { icon: passengerIcon })
          .addTo(mapRef.current)
          .bindPopup('👤 You (Passenger)');
      }
    };

    initMap();

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        riderMarkerRef.current = null;
        passengerMarkerRef.current = null;
      }
    };
  }, []); // Only init once

  // Haversine formula to compute distance locally without API rate limits
  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  };

  // Update marker positions live and Calculate dynamic ETA
  useEffect(() => {
    if (!mapRef.current) return;
    const updateMarkers = () => {
      const L = LRef.current;
      if (!L) return;

      const riderIcon = L.divIcon({
        html: `<div style="background:#00AFF5;width:36px;height:36px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:18px;">🏍️</div>`,
        className: '',
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });
      const passengerIcon = L.divIcon({
        html: `<div style="background:#22c55e;width:36px;height:36px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:18px;">👤</div>`,
        className: '',
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });

      if (riderLocation) {
        if (riderMarkerRef.current) {
          riderMarkerRef.current.setLatLng([riderLocation.lat, riderLocation.lng]);
        } else {
          riderMarkerRef.current = L.marker([riderLocation.lat, riderLocation.lng], { icon: riderIcon })
            .addTo(mapRef.current)
            .bindPopup('🏍️ Rider');
        }
      }

      if (passengerLocation) {
        if (passengerMarkerRef.current) {
          passengerMarkerRef.current.setLatLng([passengerLocation.lat, passengerLocation.lng]);
        } else {
          passengerMarkerRef.current = L.marker([passengerLocation.lat, passengerLocation.lng], { icon: passengerIcon })
            .addTo(mapRef.current)
            .bindPopup('👤 You (Passenger)');
        }
      }

      // Auto-fit bounds
      const points: [number, number][] = [];
      if (riderLocation) points.push([riderLocation.lat, riderLocation.lng]);
      if (passengerLocation) points.push([passengerLocation.lat, passengerLocation.lng]);
      if (originCoords) points.push([originCoords.lat, originCoords.lng]);
      if (destinationCoords) points.push([destinationCoords.lat, destinationCoords.lng]);

      if (points.length >= 2) {
        mapRef.current.fitBounds(points, { padding: [50, 50] });
      } else if (points.length === 1) {
        mapRef.current.setView(points[0], 15);
      }

      // Dynamic ETA Calculation
      if (riderLocation && originCoords && destinationCoords) {
        // Distance to pickup
        const distToPickup = getDistance(riderLocation.lat, riderLocation.lng, originCoords.lat, originCoords.lng);
        // Distance to dropoff
        const distToDropoff = getDistance(riderLocation.lat, riderLocation.lng, destinationCoords.lat, destinationCoords.lng);
        
        let targetDist = 0;
        let status = '';

        // If rider is very close to origin (< 0.2 km), assume they picked up and target dropoff
        if (distToPickup < 0.2) {
          targetDist = distToDropoff;
          status = 'To Destination';
        } else if (distToDropoff < distToPickup) {
           targetDist = distToDropoff;
           status = 'To Destination';
        } else {
          targetDist = distToPickup;
          status = 'To Pickup';
        }

        // Apply routing factor for road curves (approx 1.3x)
        const roadDistance = targetDist * 1.3;
        // Assume avg city bike speed of 35 km/h
        const estMinutes = Math.round((roadDistance / 35) * 60);

        setLiveTracking({
          distance: Math.round(roadDistance * 10) / 10,
          duration: estMinutes < 1 ? 1 : estMinutes,
          status
        });
      }

    };
    updateMarkers();
  }, [riderLocation, passengerLocation]);

  return (
    <div className="w-full h-full relative">
      {/* Dynamic Live Tracking HUD - Moved to right to avoid zoom controls overlap */}
      {showHUD && (liveTracking || routeDetail) && (
        <div className="absolute top-4 right-4 z-[1000] bg-white/90 dark:bg-gray-900/90 backdrop-blur-md px-5 py-3 rounded-2xl shadow-2xl border border-white/50 dark:border-gray-800 flex flex-col gap-1.5 text-xs font-bold animate-in fade-in slide-in-from-right-4 duration-500">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase text-gray-500 dark:text-gray-400 mb-0.5 tracking-widest">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
            </span>
            Live GPS • {liveTracking?.status || 'Route Info'}
          </div>
          <div className="flex items-center gap-2.5 text-[#00AFF5] text-xl font-black">
            <span className="text-2xl drop-shadow-sm">⏱</span> 
            <span>{liveTracking?.duration || routeDetail?.duration} mins</span>
          </div>
          <div className="flex items-center gap-2.5 text-green-600 dark:text-green-500 text-sm font-black">
            <span className="text-base drop-shadow-sm">📍</span> 
            <span>{liveTracking?.distance || routeDetail?.distance} km away</span>
          </div>
          <div className="mt-1 pt-2 border-t border-gray-100 dark:border-gray-800 text-[9px] text-gray-400 uppercase tracking-tighter text-center">
            Updated in Real-time
          </div>
        </div>
      )}
      <div ref={mapContainerRef} style={{ height: '100%', width: '100%' }} />
    </div>
  );
}

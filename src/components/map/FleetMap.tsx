'use client';

import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import {
  SCHOOL_LOCATION,
  PICKUP_STAGE_COORDS,
  BUS_ROUTE_COLORS,
  getBusColor,
  getBusRoutePolyline,
  fetchRoadSnappedRoute,
} from '@/lib/geo';
import { MapPin, Navigation, Layers, Eye, EyeOff, Crosshair } from 'lucide-react';

export interface MapBus {
  id: string;
  plateNumber: string;
  routeName: string;
  assistantName?: string;
}

export interface MapStudent {
  id: string;
  busId?: string | null;
  fullName: string;
  admNumber: string;
  pickupStage: string;
  transportFeeStatus: string;
}

export interface MapScanLog {
  id: string;
  action: string;
  verificationMethod: string;
  scannedAt: string | Date;
  gpsLat?: number | null;
  gpsLng?: number | null;
  student: {
    id: string;
    fullName: string;
    admNumber: string;
    pickupStage?: string;
  };
  trip?: {
    busId: string;
    bus?: {
      plateNumber: string;
    };
  };
}

interface FleetMapProps {
  buses: MapBus[];
  students: MapStudent[];
  scanLogs: MapScanLog[];
  schoolLocation?: {
    name: string;
    lat: number;
    lng: number;
    address?: string | null;
  };
  selectedBusId?: string;
  onSelectBus?: (busId: string) => void;
  focusedCoords?: { lat: number; lng: number; key: number } | null;
  heightClass?: string;
}

export default function FleetMap({
  buses,
  students,
  scanLogs,
  schoolLocation,
  selectedBusId = 'ALL',
  onSelectBus,
  focusedCoords,
  heightClass = 'h-[420px]',
}: FleetMapProps) {
  const activeSchool = schoolLocation || SCHOOL_LOCATION;
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const layerGroupRef = useRef<any>(null);
  const [mapStyle, setMapStyle] = useState<'dark' | 'street'>('dark');
  const [showScanPins, setShowScanPins] = useState<boolean>(true);
  const [routeStats, setRouteStats] = useState<
    Record<string, { distanceKm?: number; durationMin?: number }>
  >({});
  const tileLayerRef = useRef<any>(null);
  const lastBoundsRef = useRef<[number, number][]>([]);

  // 1. Initialize Leaflet Map once on mount
  useEffect(() => {
    let isMounted = true;

    async function initMap() {
      if (!mapContainerRef.current || mapInstanceRef.current) return;

      const L = (await import('leaflet')).default;
      if (!isMounted || !mapContainerRef.current) return;

      const map = L.map(mapContainerRef.current, {
        center: [activeSchool.lat, activeSchool.lng],
        zoom: 12,
        zoomControl: true,
      });

      const osmTiles = L.tileLayer(
        'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }
      );

      osmTiles.addTo(map);
      tileLayerRef.current = osmTiles;

      const layerGroup = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
      layerGroupRef.current = layerGroup;

      // Trigger marker render after init
      renderMarkers(L, map, layerGroup);
    }

    initMap();

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  // 2. Toggle Dark Mode CSS filter on OpenStreetMap tiles (no API key needed)
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapStyle === 'dark') {
      mapContainerRef.current.classList.add('shuleride-dark-tiles');
    } else {
      mapContainerRef.current.classList.remove('shuleride-dark-tiles');
    }
  }, [mapStyle]);

  // 3. Render Markers, Routes, Stages, and Scan Pins whenever filters/data change
  const renderMarkers = async (LParam?: any, mapParam?: any, groupParam?: any) => {
    const map = mapParam || mapInstanceRef.current;
    const layerGroup = groupParam || layerGroupRef.current;
    if (!map || !layerGroup) return;

    const L = LParam || (await import('leaflet')).default;
    layerGroup.clearLayers();

    const boundsPoints: [number, number][] = [[activeSchool.lat, activeSchool.lng]];

    // A. School Marker
    const schoolIcon = L.divIcon({
      className: 'shuleride-map-icon',
      html: `<div style="background:#facc15;color:#0f172a;padding:4px 10px;border-radius:9999px;font-weight:900;font-size:11px;border:2px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.5);white-space:nowrap;display:inline-flex;align-items:center;gap:4px;">🏫 ${activeSchool.name}</div>`,
      iconSize: [185, 28],
      iconAnchor: [92, 26],
    });

    L.marker([activeSchool.lat, activeSchool.lng], { icon: schoolIcon })
      .bindPopup(
        `<div style="font-family:sans-serif;min-width:160px;">
          <strong style="font-size:13px;">🏫 ${activeSchool.name}</strong><br/>
          <span style="font-size:11px;color:#475569;">${
            schoolLocation?.address || 'Main Campus & Bus Terminus'
          }</span><br/>
          <span style="font-size:10px;color:#64748b;">${activeSchool.lat.toFixed(4)}, ${activeSchool.lng.toFixed(4)}</span>
        </div>`
      )
      .addTo(layerGroup);

    // B. Bus Route Polylines (Road-Snapped) & Live Bus Positions
    const activeBuses =
      selectedBusId === 'ALL' ? buses : buses.filter((b) => b.id === selectedBusId);

    const newRouteStats: Record<string, { distanceKm?: number; durationMin?: number }> = {};

    for (let idx = 0; idx < activeBuses.length; idx++) {
      const bus = activeBuses[idx];
      const roadRoute = await fetchRoadSnappedRoute(bus.id, activeSchool);
      const routeCoords = roadRoute.coordinates;
      const color = getBusColor(bus.id, idx);

      if (roadRoute.distanceKm || roadRoute.durationMin) {
        newRouteStats[bus.id] = {
          distanceKm: roadRoute.distanceKm,
          durationMin: roadRoute.durationMin,
        };
      }

      if (routeCoords.length > 1) {
        // Outer glow line for crisp road visibility
        L.polyline(routeCoords, {
          color,
          weight: 7,
          opacity: 0.22,
        }).addTo(layerGroup);

        // Main road-snapped route line
        L.polyline(routeCoords, {
          color,
          weight: 4,
          opacity: 0.9,
        }).addTo(layerGroup);

        routeCoords.forEach((c) => boundsPoints.push(c));
      }

      // Find latest GPS scan for this bus to place live bus marker
      const latestBusScan = scanLogs.find(
        (log) => log.trip?.busId === bus.id && log.gpsLat != null && log.gpsLng != null
      );

      const fallbackStage = getBusRoutePolyline(bus.id, activeSchool)[0];
      const busLat = latestBusScan?.gpsLat ?? fallbackStage?.[0] ?? activeSchool.lat;
      const busLng = latestBusScan?.gpsLng ?? fallbackStage?.[1] ?? activeSchool.lng;

      if (busLat && busLng) {
        const busIcon = L.divIcon({
          className: 'shuleride-bus-icon',
          html: `<div style="background:${color};color:#0f172a;padding:5px 11px;border-radius:12px;font-weight:900;font-size:11px;border:2px solid #ffffff;box-shadow:0 0 0 5px rgba(250,204,21,0.32),0 6px 14px rgba(0,0,0,0.65);white-space:nowrap;display:inline-flex;align-items:center;gap:4px;">🚌 ${bus.plateNumber}</div>`,
          iconSize: [108, 30],
          iconAnchor: [54, 15],
        });

        L.marker([busLat, busLng], { icon: busIcon, zIndexOffset: 500 })
          .bindPopup(
            `<div style="font-family:sans-serif;min-width:190px;">
              <strong style="font-size:13px;">🚌 Bus ${bus.plateNumber}</strong><br/>
              <span style="font-size:11px;color:#334155;">${bus.routeName}</span><br/>
              ${bus.assistantName ? `<span style="font-size:11px;color:#64748b;">Conductor: ${bus.assistantName}</span><br/>` : ''}
              ${
                roadRoute.distanceKm
                  ? `<span style="font-size:11px;color:#0284c7;font-weight:bold;">Route: ${roadRoute.distanceKm} km (~${roadRoute.durationMin} min)</span><br/>`
                  : ''
              }
              <span style="font-size:10px;color:#059669;font-weight:bold;">${
                latestBusScan
                  ? `Last scan: ${latestBusScan.student.fullName}`
                  : 'At route start stage'
              }</span>
            </div>`
          )
          .addTo(layerGroup);
      }
    }

    setRouteStats(newRouteStats);

    // C. Pickup Stage Markers
    Object.values(PICKUP_STAGE_COORDS).forEach((stage) => {
      if (selectedBusId !== 'ALL' && stage.busId !== selectedBusId) return;

      const stageStudents = students.filter((s) => s.pickupStage === stage.name);
      const color = BUS_ROUTE_COLORS[stage.busId] || '#f59e0b';

      const stageIcon = L.divIcon({
        className: 'shuleride-stage-icon',
        html: `<div style="background:#0f172a;color:#f8fafc;width:24px;height:24px;border-radius:9999px;border:3px solid ${color};display:flex;align-items:center;justify-content:center;font-weight:900;font-size:11px;box-shadow:0 2px 8px rgba(0,0,0,0.6);">${stage.order}</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const studentListHtml =
        stageStudents.length > 0
          ? stageStudents
              .map((s) => `<li>${s.fullName} (${s.admNumber})</li>`)
              .join('')
          : '<li>No students assigned</li>';

      L.marker([stage.lat, stage.lng], { icon: stageIcon })
        .bindPopup(
          `<div style="font-family:sans-serif;min-width:180px;">
            <strong style="font-size:12px;">📍 ${stage.name}</strong><br/>
            <span style="font-size:11px;color:#475569;">${stageStudents.length} Assigned Student(s):</span>
            <ul style="margin:4px 0 0 14px;padding:0;font-size:11px;color:#1e293b;">${studentListHtml}</ul>
          </div>`
        )
        .addTo(layerGroup);

      boundsPoints.push([stage.lat, stage.lng]);
    });

    // D. GPS-Tagged Scan Log Pins
    if (showScanPins) {
      const filteredScans = scanLogs.filter((log) => {
        if (log.gpsLat == null || log.gpsLng == null) return false;
        if (selectedBusId !== 'ALL' && log.trip?.busId !== selectedBusId) return false;
        return true;
      });

      filteredScans.forEach((log) => {
        if (log.gpsLat == null || log.gpsLng == null) return;
        const isManual = log.verificationMethod === 'MANUAL_ROSTER';
        const pinColor = isManual ? '#f59e0b' : '#10b981';

        const scanIcon = L.divIcon({
          className: 'shuleride-scan-pin',
          html: `<div style="background:${pinColor};width:14px;height:14px;border-radius:9999px;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.6);"></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });

        const timeStr = new Date(log.scannedAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });

        L.marker([log.gpsLat, log.gpsLng], { icon: scanIcon })
          .bindPopup(
            `<div style="font-family:sans-serif;min-width:180px;">
              <strong style="font-size:12px;">${log.student.fullName}</strong><br/>
              <span style="font-size:11px;color:#475569;">Adm: ${log.student.admNumber}</span><br/>
              <span style="font-size:11px;font-weight:bold;color:${
                log.action === 'BOARDED' ? '#059669' : '#2563eb'
              };">${log.action}</span> at ${timeStr}<br/>
              <span style="font-size:10px;color:${isManual ? '#d97706' : '#059669'};">
                Method: ${log.verificationMethod}
              </span><br/>
              <span style="font-size:10px;color:#64748b;">GPS: ${log.gpsLat.toFixed(4)}, ${log.gpsLng.toFixed(4)}</span>
            </div>`
          )
          .addTo(layerGroup);

        boundsPoints.push([log.gpsLat, log.gpsLng]);
      });
    }

    lastBoundsRef.current = boundsPoints;

    if (boundsPoints.length > 1 && !focusedCoords) {
      map.fitBounds(boundsPoints, { padding: [36, 36], maxZoom: 14 });
    }
  };

  useEffect(() => {
    renderMarkers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buses, students, scanLogs, selectedBusId, showScanPins, activeSchool.lat, activeSchool.lng, activeSchool.name]);

  const handleFitAllRoutes = () => {
    if (mapInstanceRef.current && lastBoundsRef.current.length > 1) {
      mapInstanceRef.current.fitBounds(lastBoundsRef.current, {
        padding: [36, 36],
        maxZoom: 14,
      });
    }
  };

  // 4. Fly to focused coordinates when user clicks a row or stage
  useEffect(() => {
    if (focusedCoords && mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([focusedCoords.lat, focusedCoords.lng], 15, {
        duration: 0.8,
      });
    }
  }, [focusedCoords]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
      {/* Map Toolbar */}
      <div className="px-4 py-3 bg-slate-950/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <Navigation className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-white">
              Live Fleet & Boarding GPS Map
            </h3>
            <p className="text-[11px] text-slate-400">
              Thika Rd / Ruiru / Kiambu routes, pickup stages & scan coordinates
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Bus Filter Buttons */}
          {onSelectBus && (
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => onSelectBus('ALL')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  selectedBusId === 'ALL'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                All Routes
              </button>
              {buses.map((bus) => (
                <button
                  key={bus.id}
                  type="button"
                  onClick={() => onSelectBus(bus.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                    selectedBusId === bus.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {bus.plateNumber}
                </button>
              ))}
            </div>
          )}

          {/* Scan Pins Visibility Toggle */}
          <button
            type="button"
            onClick={() => setShowScanPins((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              showScanPins
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            {showScanPins ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>Scan Pins</span>
          </button>

          {/* Fit All Routes */}
          <button
            type="button"
            onClick={handleFitAllRoutes}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 transition"
          >
            <Crosshair className="w-3.5 h-3.5 text-amber-400" />
            <span>Fit All</span>
          </button>

          {/* Dark / Street Tile Toggle */}
          <button
            type="button"
            onClick={() => setMapStyle((s) => (s === 'dark' ? 'street' : 'dark'))}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 transition"
          >
            <Layers className="w-3.5 h-3.5 text-amber-400" />
            <span>{mapStyle === 'dark' ? 'Street View' : 'Dark Map'}</span>
          </button>
        </div>
      </div>

      {/* Leaflet Canvas + Floating Route Telemetry Chips */}
      <div className="relative">
        <div
          ref={mapContainerRef}
          className={`w-full ${heightClass} z-0 relative shuleride-dark-tiles`}
        />

        {Object.keys(routeStats).length > 0 && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap gap-2">
            {buses
              .filter((b) => routeStats[b.id])
              .map((bus) => {
                const stat = routeStats[bus.id];
                const color = BUS_ROUTE_COLORS[bus.id] || '#f59e0b';
                return (
                  <div
                    key={bus.id}
                    className="pointer-events-auto bg-slate-950/90 backdrop-blur-md border border-slate-700/80 rounded-xl px-3 py-1.5 text-[11px] shadow-xl flex items-center gap-2"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <span className="font-black text-white">{bus.plateNumber}</span>
                    {stat.distanceKm && (
                      <span className="text-slate-300 font-mono">
                        {stat.distanceKm} km • ~{stat.durationMin} min
                      </span>
                    )}
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* Map Legend */}
      <div className="px-4 py-2.5 bg-slate-950/90 border-t border-slate-800 flex flex-wrap items-center gap-4 text-[11px] text-slate-300">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-amber-400 border border-white inline-block" />
          <span>School & Bus KDD 450Y</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-blue-500 border border-white inline-block" />
          <span>Bus KCT 892M</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-emerald-500 border border-white inline-block" />
          <span>QR Scan Pin</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-amber-500 border border-white inline-block" />
          <span>Manual Roster Pin</span>
        </div>
        <div className="flex items-center gap-1.5 ml-auto text-slate-400">
          <MapPin className="w-3.5 h-3.5 text-amber-400" />
          <span>Click any pin for boarding details</span>
        </div>
      </div>
    </div>
  );
}

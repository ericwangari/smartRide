'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import TopNav from '@/components/layout/TopNav';
import PinSchoolLocationModal from '@/components/admin/PinSchoolLocationModal';
import { ArrowLeft, Bus, MapPin, Navigation, Radio, RefreshCw, Phone } from 'lucide-react';
import { PICKUP_STAGE_COORDS, SCHOOL_LOCATION, BUS_ROUTE_COLORS } from '@/lib/geo';

const FleetMap = dynamic(() => import('@/components/map/FleetMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[calc(100vh-140px)] bg-slate-900 border border-slate-800 rounded-3xl flex items-center justify-center text-slate-400 text-sm">
      Loading Kenya Fleet Map...
    </div>
  ),
});

interface LiveMapClientProps {
  schoolId: string;
  schoolName: string;
  schoolLat?: number | null;
  schoolLng?: number | null;
  schoolAddress?: string | null;
  buses: any[];
  students: any[];
  scanLogs: any[];
}

export default function LiveMapClient({
  schoolId,
  schoolName,
  schoolLat,
  schoolLng,
  schoolAddress,
  buses: initialBuses,
  students: initialStudents,
  scanLogs: initialScanLogs,
}: LiveMapClientProps) {
  const router = useRouter();
  const [showPinModal, setShowPinModal] = useState(false);
  const resolvedSchoolLoc = {
    name: schoolName,
    lat: schoolLat ?? SCHOOL_LOCATION.lat,
    lng: schoolLng ?? SCHOOL_LOCATION.lng,
    address: schoolAddress,
  };
  const [buses, setBuses] = useState(initialBuses);
  const [students, setStudents] = useState(initialStudents);
  const [scanLogs, setScanLogs] = useState(initialScanLogs);
  const [selectedBusId, setSelectedBusId] = useState<string>('ALL');
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<string>('Just now');
  const [focusedCoords, setFocusedCoords] = useState<{
    lat: number;
    lng: number;
    key: number;
  } | null>(null);

  const fetchLiveFleet = useCallback(async () => {
    try {
      setIsRefreshing(true);
      const res = await fetch(`/api/fleet/live?schoolId=${encodeURIComponent(schoolId)}`);
      const data = await res.json();
      if (data.success) {
        setBuses(data.buses);
        setStudents(data.students);
        setScanLogs(data.scanLogs);
        setLastUpdated(
          new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        );
      }
    } catch (err) {
      console.warn('Live fleet poll error:', err);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(fetchLiveFleet, 10000);
    return () => clearInterval(timer);
  }, [autoRefresh, fetchLiveFleet]);

  const stages = Object.values(PICKUP_STAGE_COORDS).filter(
    (st) => selectedBusId === 'ALL' || st.busId === selectedBusId
  );

  const filteredScans = scanLogs.filter(
    (log) =>
      log.gpsLat != null &&
      log.gpsLng != null &&
      (selectedBusId === 'ALL' || log.trip?.busId === selectedBusId)
  );

  return (
    <div className="min-h-screen text-slate-100">
      <TopNav schoolName={schoolName} />
      <div className="p-4 md:p-6 max-w-[1600px] mx-auto space-y-4">
      {/* Header */}
      <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/dashboard"
            className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 hover:text-white transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
              <Navigation className="w-5 h-5 text-amber-400" />
              <span>Live Fleet & Route Map</span>
            </h1>
            <p className="text-xs text-slate-400">
              {schoolName} • Real-time GPS boarding pins & pickup stages
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition ${
              autoRefresh
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                autoRefresh ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'
              }`}
            />
            <span>Live: {autoRefresh ? 'ON (10s)' : 'PAUSED'}</span>
          </button>

          <button
            type="button"
            onClick={fetchLiveFleet}
            disabled={isRefreshing}
            title={`Last updated: ${lastUpdated}`}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{lastUpdated}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPinModal(true)}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Pin Campus</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setFocusedCoords({
                lat: resolvedSchoolLoc.lat,
                lng: resolvedSchoolLoc.lng,
                key: Date.now(),
              })
            }
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 rounded-xl text-xs font-bold transition"
          >
            🏫 Center on School
          </button>
        </div>
      </header>

      {/* Main Split View: Map + Sidebar */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 xl:col-span-9">
          <FleetMap
            buses={buses}
            students={students}
            scanLogs={scanLogs}
            schoolLocation={resolvedSchoolLoc}
            selectedBusId={selectedBusId}
            onSelectBus={setSelectedBusId}
            focusedCoords={focusedCoords}
            heightClass="h-[520px] lg:h-[calc(100vh-170px)]"
          />
        </div>

        {/* Right Sidebar: Active Fleet, Stages & GPS Scan Events */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          {/* Active Fleet Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <Bus className="w-4 h-4 text-amber-400" />
              <span>Active Fleet ({buses.length})</span>
            </h2>
            <div className="space-y-2">
              {buses.map((bus) => {
                const color = BUS_ROUTE_COLORS[bus.id] || '#f59e0b';
                const busStudentsCount = students.filter((s) => s.busId === bus.id).length;
                const latestScan = scanLogs.find(
                  (l) => l.trip?.busId === bus.id && l.gpsLat != null && l.gpsLng != null
                );

                return (
                  <div
                    key={bus.id}
                    className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBusId(bus.id);
                          if (latestScan) {
                            setFocusedCoords({
                              lat: latestScan.gpsLat,
                              lng: latestScan.gpsLng,
                              key: Date.now(),
                            });
                          }
                        }}
                        className="flex items-center gap-2 text-left hover:opacity-80"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        <span className="text-xs font-black text-white">{bus.plateNumber}</span>
                      </button>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-amber-300">
                        {busStudentsCount} students
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">{bus.routeName}</p>
                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-800/80">
                      <span className="text-slate-300 truncate">{bus.assistantName}</span>
                      {bus.assistantPhone && (
                        <a
                          href={`tel:${bus.assistantPhone}`}
                          className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-bold shrink-0"
                        >
                          <Phone className="w-3 h-3" />
                          <span>Call</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pickup Stages Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-amber-400" />
              <span>Pickup Stages ({stages.length})</span>
            </h2>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {stages.map((stage) => {
                const count = students.filter((s) => s.pickupStage === stage.name).length;
                return (
                  <button
                    key={stage.name}
                    type="button"
                    onClick={() =>
                      setFocusedCoords({
                        lat: stage.lat,
                        lng: stage.lng,
                        key: Date.now(),
                      })
                    }
                    className="w-full text-left p-2.5 rounded-xl bg-slate-950/70 hover:bg-slate-800 border border-slate-800 transition flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{stage.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        {stage.lat.toFixed(4)}, {stage.lng.toFixed(4)}
                      </p>
                    </div>
                    <span className="text-[10px] font-bold bg-amber-400/20 text-amber-300 px-2 py-0.5 rounded-full shrink-0">
                      {count} kids
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recent GPS Scans Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <Radio className="w-4 h-4 text-emerald-400" />
              <span>GPS Boarding Pins ({filteredScans.length})</span>
            </h2>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {filteredScans.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No GPS-tagged scans recorded for this route yet.
                </p>
              ) : (
                filteredScans.map((log) => (
                  <button
                    key={log.id}
                    type="button"
                    onClick={() =>
                      setFocusedCoords({
                        lat: log.gpsLat,
                        lng: log.gpsLng,
                        key: Date.now(),
                      })
                    }
                    className="w-full text-left p-2.5 rounded-xl bg-slate-950/70 hover:bg-slate-800 border border-slate-800 transition space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white truncate">
                        {log.student.fullName}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          log.verificationMethod === 'MANUAL_ROSTER'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {log.action}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 font-mono">
                      {log.trip?.bus?.plateNumber || 'Bus'} •{' '}
                      {new Date(log.scannedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      • {log.gpsLat.toFixed(4)}, {log.gpsLng.toFixed(4)}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>
      </div>

      {showPinModal && (
        <PinSchoolLocationModal
          schoolId={schoolId}
          schoolName={schoolName}
          initialLat={schoolLat}
          initialLng={schoolLng}
          initialAddress={schoolAddress}
          onClose={() => setShowPinModal(false)}
          onSuccess={() => router.refresh()}
        />
      )}
    </div>
  );
}

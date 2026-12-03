'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import TopNav from '@/components/layout/TopNav';
import { ArrowLeft, Bus, MapPin, Navigation, Radio } from 'lucide-react';
import { PICKUP_STAGE_COORDS, SCHOOL_LOCATION } from '@/lib/geo';

const FleetMap = dynamic(() => import('@/components/map/FleetMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[calc(100vh-140px)] bg-slate-900 border border-slate-800 rounded-3xl flex items-center justify-center text-slate-400 text-sm">
      Loading Kenya Fleet Map...
    </div>
  ),
});

interface LiveMapClientProps {
  schoolName: string;
  buses: any[];
  students: any[];
  scanLogs: any[];
}

export default function LiveMapClient({
  schoolName,
  buses,
  students,
  scanLogs,
}: LiveMapClientProps) {
  const [selectedBusId, setSelectedBusId] = useState<string>('ALL');
  const [focusedCoords, setFocusedCoords] = useState<{
    lat: number;
    lng: number;
    key: number;
  } | null>(null);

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

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setFocusedCoords({
                lat: SCHOOL_LOCATION.lat,
                lng: SCHOOL_LOCATION.lng,
                key: Date.now(),
              })
            }
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 rounded-xl text-xs font-bold transition"
          >
            🏫 Center on School
          </button>
          <Link
            href="/scanner"
            className="px-3 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-xs transition flex items-center gap-1.5"
          >
            <Bus className="w-4 h-4" />
            <span>Bus Scanner</span>
          </Link>
        </div>
      </header>

      {/* Main Split View: Map + Sidebar */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 xl:col-span-9">
          <FleetMap
            buses={buses}
            students={students}
            scanLogs={scanLogs}
            selectedBusId={selectedBusId}
            onSelectBus={setSelectedBusId}
            focusedCoords={focusedCoords}
            heightClass="h-[520px] lg:h-[calc(100vh-170px)]"
          />
        </div>

        {/* Right Sidebar: Stages & GPS Scan Events */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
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
    </div>
  );
}

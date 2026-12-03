'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Bus, 
  QrCode, 
  Search, 
  Wifi, 
  WifiOff, 
  RefreshCw, 
  Power, 
  Sun, 
  Moon, 
  Users, 
  ArrowLeft,
  LayoutGrid
} from 'lucide-react';
import Link from 'next/link';
import { offlineDb, type OfflineStudent, type OfflineScanLog, type OfflineActiveTrip } from '@/lib/db-dexie';
import type { ScanAction, VerificationMethod } from '@/lib/types';
import { playSuccessBeep, playDuplicateWarning } from '@/lib/audio';
import { stopAllActiveCameraTracks } from '@/lib/camera';
import { PICKUP_STAGE_COORDS } from '@/lib/geo';
import CameraScanner from '@/components/scanner/CameraScanner';
import StudentVerificationModal from '@/components/scanner/StudentVerificationModal';
import VisualPhotoRoster from '@/components/scanner/VisualPhotoRoster';
import ManualRosterSearch from '@/components/scanner/ManualRosterSearch';

export default function BusAssistantScannerPage() {
  // --------------------------------------------------------------------------
  // State: Network Connectivity & Offline Queue
  // --------------------------------------------------------------------------
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncMessage, setLastSyncMessage] = useState<string | null>(null);

  // --------------------------------------------------------------------------
  // State: Buses & Active Trip
  // --------------------------------------------------------------------------
  const [availableBuses, setAvailableBuses] = useState<any[]>([]);
  const [selectedBusId, setSelectedBusId] = useState<string>('');
  const [activeTrip, setActiveTrip] = useState<OfflineActiveTrip | null>(null);
  const [isLoadingBuses, setIsLoadingBuses] = useState<boolean>(true);

  // --------------------------------------------------------------------------
  // State: Student Roster & Scans
  // --------------------------------------------------------------------------
  const [rosterStudents, setRosterStudents] = useState<OfflineStudent[]>([]);
  const [scannedStudentIds, setScannedStudentIds] = useState<Set<string>>(new Set());
  const recentScanTimestamps = useRef<Map<string, number>>(new Map());
  const lastKnownGpsRef = useRef<{ lat: number; lng: number } | null>(null);

  // --------------------------------------------------------------------------
  // State: Scanner UI & Modals
  // --------------------------------------------------------------------------
  const [activeTab, setActiveTab] = useState<'camera' | 'visual_roster' | 'manual'>('camera');
  const [verifiedStudent, setVerifiedStudent] = useState<{
    student: OfflineStudent;
    action: ScanAction;
    verificationMethod: VerificationMethod;
  } | null>(null);
  const [bannerAlert, setBannerAlert] = useState<{ message: string; type: 'warning' | 'info' | 'error' } | null>(null);

  // --------------------------------------------------------------------------
  // 1. Initial Load: Network Status & Active Trip Recovery
  // --------------------------------------------------------------------------
  useEffect(() => {
    setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);

    const handleOnline = () => {
      setIsOnline(true);
      triggerSync();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    loadBusesAndSavedTrip();
    refreshPendingCount();

    const syncInterval = setInterval(() => {
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        triggerSync();
      }
    }, 15000);

    let watchId: number | null = null;
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          lastKnownGpsRef.current = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          };
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 15000, timeout: 5000 }
      );
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(syncInterval);
      if (watchId !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchId);
      }
      stopAllActiveCameraTracks();
    };
  }, []);

  const refreshPendingCount = useCallback(async () => {
    try {
      const count = await offlineDb.scanQueue
        .where('syncStatus')
        .equals('QUEUED')
        .count();
      setPendingSyncCount(count);
    } catch (err) {
      console.warn('Dexie count error:', err);
    }
  }, []);

  // --------------------------------------------------------------------------
  // 2. Fetch Buses and Cached Trips
  // --------------------------------------------------------------------------
  const loadBusesAndSavedTrip = async () => {
    setIsLoadingBuses(true);
    try {
      const savedTrip = await offlineDb.activeTrip.toCollection().first();
      if (savedTrip) {
        setActiveTrip(savedTrip);
        const cachedStudents = await offlineDb.students
          .where('busId')
          .equals(savedTrip.busId)
          .toArray();
        if (cachedStudents.length > 0) {
          setRosterStudents(cachedStudents);
        }
      }

      const params = new URLSearchParams(window.location.search);
      const targetSchoolId = params.get('schoolId') || 'juja-prep-academy';
      const res = await fetch(`/api/buses?schoolId=${encodeURIComponent(targetSchoolId)}`);
      if (res.status === 401 || res.status === 403) {
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`;
        return;
      }
      const data = await res.json();
      if (data.success && data.buses.length > 0) {
        setAvailableBuses(data.buses);
        if (!selectedBusId) {
          setSelectedBusId(data.buses[0].id);
        }
      }
    } catch (e) {
      console.warn('Network fetch error, operating in offline mode:', e);
    } finally {
      setIsLoadingBuses(false);
    }
  };

  // --------------------------------------------------------------------------
  // 3. Start Trip & Cache Student Roster into Dexie
  // --------------------------------------------------------------------------
  const handleStartTrip = async (tripType: 'MORNING_PICKUP' | 'EVENING_DROPOFF') => {
    const bus = availableBuses.find((b) => b.id === selectedBusId) || availableBuses[0];
    if (!bus) return;

    try {
      let serverTripId = `local-trip-${Date.now()}`;

      if (isOnline) {
        const tripRes = await fetch('/api/trips', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            schoolId: bus.schoolId,
            busId: bus.id,
            tripType,
          }),
        });
        const tripData = await tripRes.json();
        if (tripData.success && tripData.trip) {
          serverTripId = tripData.trip.id;
        }
      }

      let students: OfflineStudent[] = [];
      try {
        const rosterRes = await fetch(`/api/buses/${bus.id}/roster`);
        const rosterData = await rosterRes.json();
        if (rosterData.success) {
          students = rosterData.students;
          await offlineDb.students.bulkPut(students);
        }
      } catch (rosterErr) {
        console.warn('Could not fetch online roster, loading from Dexie:', rosterErr);
        students = await offlineDb.students.where('busId').equals(bus.id).toArray();
      }

      const newActiveTrip: OfflineActiveTrip = {
        id: serverTripId,
        schoolId: bus.schoolId,
        busId: bus.id,
        busPlate: bus.plateNumber,
        routeName: bus.routeName,
        tripType,
        startedAt: new Date().toISOString(),
      };

      await offlineDb.activeTrip.clear();
      await offlineDb.activeTrip.put(newActiveTrip);

      setActiveTrip(newActiveTrip);
      setRosterStudents(students);
      setScannedStudentIds(new Set());
      recentScanTimestamps.current.clear();

      setBannerAlert({
        message: `Trip started: ${tripType === 'MORNING_PICKUP' ? 'Morning Pick-up' : 'Evening Drop-off'} on ${bus.plateNumber}`,
        type: 'info',
      });
      setTimeout(() => setBannerAlert(null), 4000);
    } catch (err) {
      console.error('Error starting trip:', err);
    }
  };

  // --------------------------------------------------------------------------
  // 4. End Current Trip
  // --------------------------------------------------------------------------
  const handleEndTrip = async () => {
    if (!activeTrip) return;
    const confirmEnd = window.confirm(
      `Are you sure you want to end the ${activeTrip.tripType === 'MORNING_PICKUP' ? 'Morning Pick-up' : 'Evening Drop-off'} trip?`
    );
    if (!confirmEnd) return;

    try {
      // Forcefully kill all camera hardware tracks immediately
      stopAllActiveCameraTracks();

      if (isOnline && !activeTrip.id.startsWith('local-')) {
        await fetch('/api/trips', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tripId: activeTrip.id }),
        });
      }
      await offlineDb.activeTrip.clear();
      setActiveTrip(null);
      setScannedStudentIds(new Set());
      recentScanTimestamps.current.clear();
      triggerSync();
    } catch (e) {
      console.error('Failed to end trip:', e);
    }
  };

  const handleTabChange = (tab: 'camera' | 'visual_roster' | 'manual') => {
    if (tab !== 'camera') {
      stopAllActiveCameraTracks();
    }
    setActiveTab(tab);
  };

  // --------------------------------------------------------------------------
  // 5. Offline Scan Sync Engine
  // --------------------------------------------------------------------------
  const triggerSync = async () => {
    if (isSyncing) return;
    try {
      setIsSyncing(true);
      const queuedScans = await offlineDb.scanQueue
        .where('syncStatus')
        .equals('QUEUED')
        .toArray();

      if (queuedScans.length === 0) {
        setIsSyncing(false);
        refreshPendingCount();
        return;
      }

      // Promote any offline-started local trip to a real server trip before syncing scans
      const hasLocalTrip = queuedScans.some((s) => s.tripId.startsWith('local-trip-'));
      if (hasLocalTrip) {
        const savedTrip = activeTrip || (await offlineDb.activeTrip.toCollection().first());
        if (savedTrip) {
          const tripRes = await fetch('/api/trips', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              schoolId: savedTrip.schoolId,
              busId: savedTrip.busId,
              tripType: savedTrip.tripType,
            }),
          });
          const tripData = await tripRes.json();
          if (tripData.success && tripData.trip?.id) {
            const realTripId = tripData.trip.id;
            for (const q of queuedScans) {
              if (q.tripId.startsWith('local-trip-') && q.id) {
                q.tripId = realTripId;
                await offlineDb.scanQueue.update(q.id, { tripId: realTripId });
              }
            }
            if (savedTrip.id.startsWith('local-trip-')) {
              const promoted = { ...savedTrip, id: realTripId };
              await offlineDb.activeTrip.clear();
              await offlineDb.activeTrip.put(promoted);
              setActiveTrip(promoted);
            }
          }
        }
      }

      const payload = {
        scans: queuedScans.map((s) => ({
          clientUuid: s.clientUuid,
          tripId: s.tripId,
          studentId: s.studentId,
          action: s.action,
          verificationMethod: s.verificationMethod,
          scannedAt: s.scannedAt,
          gpsLat: s.gpsLat,
          gpsLng: s.gpsLng,
        })),
      };

      const res = await fetch('/api/scans/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success && Array.isArray(data.syncedUuids)) {
        for (const uuid of data.syncedUuids) {
          const scanItem = queuedScans.find((s) => s.clientUuid === uuid);
          if (scanItem && scanItem.id) {
            await offlineDb.scanQueue.update(scanItem.id, {
              syncStatus: 'SYNCED',
              syncedAt: new Date().toISOString(),
            });
          }
        }
        setLastSyncMessage(`Synced ${data.syncedUuids.length} scans to server.`);
        setTimeout(() => setLastSyncMessage(null), 3500);
      }
    } catch (err) {
      console.warn('Sync failed (offline):', err);
    } finally {
      setIsSyncing(false);
      refreshPendingCount();
    }
  };

  // --------------------------------------------------------------------------
  // 6. Scan/Board Processing (QR Scan or Manual Roster)
  // --------------------------------------------------------------------------
  const handleProcessScan = useCallback(
    async (decodedText: string, method: VerificationMethod = 'QR_SCAN') => {
      if (!activeTrip) return;

      const student = rosterStudents.find(
        (s) =>
          s.qrToken.toLowerCase() === decodedText.toLowerCase() ||
          s.admNumber.toLowerCase() === decodedText.toLowerCase() ||
          s.id === decodedText
      );

      if (!student) {
        setBannerAlert({
          message: `Unknown Student/Tag: "${decodedText}". Not found on this bus roster.`,
          type: 'error',
        });
        playDuplicateWarning();
        setTimeout(() => setBannerAlert(null), 4000);
        return;
      }

      // Duplicate Scan Protection (3 minutes)
      const now = Date.now();
      const lastScanned = recentScanTimestamps.current.get(student.id);
      if (lastScanned && now - lastScanned < 3 * 60 * 1000) {
        const secondsAgo = Math.round((now - lastScanned) / 1000);
        setBannerAlert({
          message: `⚠️ Duplicate: ${student.fullName} already logged ${secondsAgo}s ago!`,
          type: 'warning',
        });
        playDuplicateWarning();
        setTimeout(() => setBannerAlert(null), 3000);
        return;
      }

      const action: ScanAction =
        activeTrip.tripType === 'EVENING_DROPOFF' || activeTrip.tripType === 'MORNING_SCHOOL_ARRIVAL'
          ? 'ALIGHTED'
          : 'BOARDED';

      playSuccessBeep();
      recentScanTimestamps.current.set(student.id, now);
      setScannedStudentIds((prev) => new Set(prev).add(student.id));

      const stageFallback = PICKUP_STAGE_COORDS[student.pickupStage];
      const gpsLat = lastKnownGpsRef.current?.lat ?? stageFallback?.lat ?? null;
      const gpsLng = lastKnownGpsRef.current?.lng ?? stageFallback?.lng ?? null;

      const scanItem: OfflineScanLog = {
        clientUuid: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        tripId: activeTrip.id,
        studentId: student.id,
        studentName: student.fullName,
        admNumber: student.admNumber,
        action,
        verificationMethod: method,
        scannedAt: new Date().toISOString(),
        gpsLat,
        gpsLng,
        syncStatus: 'QUEUED',
      };

      await offlineDb.scanQueue.add(scanItem);
      refreshPendingCount();

      // Show instant verification card with method
      setVerifiedStudent({ student, action, verificationMethod: method });

      if (typeof navigator !== 'undefined' && navigator.onLine) {
        triggerSync();
      }
    },
    [activeTrip, rosterStudents, refreshPendingCount]
  );

  // Manual one-tap logging from visual roster
  const handleManualStudentLog = (student: OfflineStudent, action: ScanAction) => {
    handleProcessScan(student.admNumber, 'MANUAL_ROSTER');
  };

  // ==========================================================================
  // RENDER: Screen 1 - Trip Selection Screen
  // ==========================================================================
  if (!activeTrip) {
    const selectedBus = availableBuses.find((b) => b.id === selectedBusId) || availableBuses[0];

    return (
      <main className="min-h-screen bg-slate-950 text-white p-4 md:p-8 flex flex-col justify-between max-w-lg mx-auto">
        <header className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <Link
              href="/"
              className="flex items-center gap-2 text-slate-400 hover:text-white text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Overview</span>
            </Link>

            <div
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                isOnline
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
              }`}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>{isOnline ? 'Online' : 'Offline Mode'}</span>
            </div>
          </div>

          <div className="text-center space-y-1">
            <div className="inline-flex p-3 rounded-2xl bg-amber-400 text-slate-950 shadow-lg mb-2">
              <Bus className="w-8 h-8" />
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-white">
              ShuleRide <span className="text-amber-400">Assistant</span>
            </h1>
            <p className="text-slate-400 text-xs">
              Bus Conductor Mobile Scanner • Offline-Ready PWA
            </p>
          </div>
        </header>

        <div className="space-y-6 my-6">
          <div className="bg-slate-900 border-2 border-slate-800 rounded-3xl p-5 space-y-3">
            <label className="text-xs uppercase font-bold text-slate-400 tracking-wider block">
              Assigned School Bus
            </label>

            {isLoadingBuses ? (
              <div className="flex items-center justify-center py-4 text-slate-400 text-sm">
                <RefreshCw className="w-5 h-5 animate-spin mr-2 text-amber-400" />
                Loading bus roster...
              </div>
            ) : (
              <div className="space-y-2">
                <select
                  value={selectedBusId}
                  onChange={(e) => setSelectedBusId(e.target.value)}
                  className="w-full bg-slate-800 border-2 border-slate-700 focus:border-amber-400 rounded-2xl p-4 text-base font-bold text-white outline-none cursor-pointer"
                >
                  {availableBuses.map((bus) => (
                    <option key={bus.id} value={bus.id}>
                      {bus.plateNumber} — {bus.routeName}
                    </option>
                  ))}
                </select>

                {selectedBus && (
                  <div className="bg-slate-950/70 rounded-xl p-3 text-xs text-slate-300 space-y-1">
                    <p className="flex justify-between">
                      <span className="text-slate-400">Assistant:</span>
                      <span className="font-bold text-white">{selectedBus.assistantName}</span>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-slate-400">Rostered Students:</span>
                      <span className="font-bold text-amber-400">
                        {selectedBus.studentCount ?? 10} Kids
                      </span>
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <p className="text-xs uppercase font-bold text-slate-400 tracking-wider text-center">
              Select Trip Workflow to Start
            </p>

            <button
              onClick={() => handleStartTrip('MORNING_PICKUP')}
              className="w-full bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 p-5 rounded-3xl font-black text-lg shadow-xl shadow-amber-500/10 flex items-center justify-between active:scale-98 transition group border-2 border-amber-300"
            >
              <div className="flex items-center gap-4 text-left">
                <div className="w-12 h-12 rounded-2xl bg-slate-950 text-amber-400 flex items-center justify-center font-bold">
                  <Sun className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-base font-black">Morning Pick-up Run</h3>
                  <p className="text-xs text-slate-900 font-semibold opacity-85">
                    Home ➔ School (Boarding Verification)
                  </p>
                </div>
              </div>
              <span className="bg-slate-950 text-amber-400 text-xs px-3 py-1.5 rounded-full font-bold">
                Start ▶
              </span>
            </button>

            <button
              onClick={() => handleStartTrip('EVENING_DROPOFF')}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white p-5 rounded-3xl font-black text-lg shadow-xl shadow-blue-600/10 flex items-center justify-between active:scale-98 transition group border-2 border-blue-400"
            >
              <div className="flex items-center gap-4 text-left">
                <div className="w-12 h-12 rounded-2xl bg-slate-950 text-blue-400 flex items-center justify-center font-bold">
                  <Moon className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-base font-black">Evening Drop-off Run</h3>
                  <p className="text-xs text-blue-200 font-semibold opacity-85">
                    School ➔ Home (Alighting Verification)
                  </p>
                </div>
              </div>
              <span className="bg-slate-950 text-blue-300 text-xs px-3 py-1.5 rounded-full font-bold">
                Start ▶
              </span>
            </button>
          </div>
        </div>

        <footer className="text-center text-xs text-slate-500 pt-4 border-t border-slate-900">
          <p>Stage-based Visual Roster & Dexie Offline Caching ready.</p>
        </footer>
      </main>
    );
  }

  // ==========================================================================
  // RENDER: Screen 2 - Active Trip Scanner & Tabs
  // ==========================================================================
  const boardedCount = scannedStudentIds.size;
  const totalRosterCount = rosterStudents.length;

  return (
    <main className="min-h-screen bg-slate-950 text-white p-3 md:p-6 max-w-lg mx-auto flex flex-col justify-between">
      {/* 1. Top Status & Trip Information Banner */}
      <header className="space-y-3 pb-3 border-b border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-black tracking-wide ${
              isOnline && pendingSyncCount === 0
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                : 'bg-amber-500/20 text-amber-400 border border-amber-500/40 animate-pulse'
            }`}
          >
            {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            <span>
              {isOnline
                ? pendingSyncCount === 0
                  ? 'Online — All Synced'
                  : `Online — ${pendingSyncCount} Pending`
                : `Offline — ${pendingSyncCount} Queued`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {pendingSyncCount > 0 && (
              <button
                onClick={triggerSync}
                disabled={isSyncing}
                className="bg-amber-400 text-slate-950 text-xs font-black px-3 py-1.5 rounded-full flex items-center gap-1 active:scale-95 shadow transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>Sync</span>
              </button>
            )}

            <button
              onClick={handleEndTrip}
              className="bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/40 text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1 active:scale-95 transition"
            >
              <Power className="w-3.5 h-3.5" />
              <span>End</span>
            </button>
          </div>
        </div>

        {/* Bus & Passenger counter with Progress Bar */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-amber-400 text-base">
                  {activeTrip.busPlate}
                </span>
                <span className="bg-slate-800 text-slate-300 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                  {activeTrip.tripType === 'MORNING_PICKUP' ? '☀️ Morning Pick-up' : '🌇 Evening Drop-off'}
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate max-w-[200px] mt-0.5">
                {activeTrip.routeName}
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs text-slate-400">Boarded</p>
              <p className="text-xl font-black text-white">
                <span className="text-emerald-400">{boardedCount}</span>
                <span className="text-slate-500 text-sm">/{totalRosterCount}</span>
              </p>
            </div>
          </div>

          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-300"
              style={{
                width: `${totalRosterCount > 0 ? Math.min(100, Math.round((boardedCount / totalRosterCount) * 100)) : 0}%`,
              }}
            />
          </div>
        </div>

        {lastSyncMessage && (
          <div className="bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs px-3 py-1.5 rounded-xl text-center font-bold">
            {lastSyncMessage}
          </div>
        )}

        {bannerAlert && (
          <div
            className={`text-xs px-3 py-2 rounded-xl text-center font-bold animate-in fade-in ${
              bannerAlert.type === 'warning'
                ? 'bg-amber-500 text-slate-950'
                : bannerAlert.type === 'error'
                ? 'bg-rose-600 text-white'
                : 'bg-blue-600 text-white'
            }`}
          >
            {bannerAlert.message}
          </div>
        )}

        {/* 3 Core Tabs: QR Camera, Visual Photo Roster (No-Card Fallback), and Manual Search */}
        <div className="grid grid-cols-3 gap-1 bg-slate-900 p-1 rounded-2xl border border-slate-800">
          <button
            onClick={() => handleTabChange('camera')}
            className={`py-2 rounded-xl font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition ${
              activeTab === 'camera'
                ? 'bg-amber-400 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>QR Cam</span>
          </button>

          <button
            onClick={() => handleTabChange('visual_roster')}
            className={`py-2 rounded-xl font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition ${
              activeTab === 'visual_roster'
                ? 'bg-amber-400 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>No Card</span>
          </button>

          <button
            onClick={() => handleTabChange('manual')}
            className={`py-2 rounded-xl font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition ${
              activeTab === 'manual'
                ? 'bg-amber-400 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search</span>
          </button>
        </div>
      </header>

      {/* 2. Main Work Area based on Selected Tab */}
      <section className="my-4 flex-1">
        {activeTab === 'camera' && (
          <div className="space-y-4">
            <CameraScanner
              onScan={(code) => handleProcessScan(code, 'QR_SCAN')}
              isScanningActive={activeTab === 'camera'}
            />

            {/* Quick Demo Simulator Helper */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Quick Scan Simulator (1-Tap Test)
                </span>
                <span className="text-[10px] text-amber-400 font-mono">Van Test Mode</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {rosterStudents.slice(0, 4).map((s) => (
                  <button
                    key={s.id}
                    onClick={() => handleProcessScan(s.qrToken, 'QR_SCAN')}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-left border border-slate-700/60 active:scale-95 transition"
                  >
                    <p className="text-xs font-bold text-white truncate">{s.fullName}</p>
                    <p className="text-[10px] text-slate-400 font-mono">
                      {s.admNumber} • {s.transportFeeStatus}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'visual_roster' && (
          <VisualPhotoRoster
            students={rosterStudents}
            scannedStudentIds={scannedStudentIds}
            tripType={activeTrip.tripType}
            onManualLog={handleManualStudentLog}
          />
        )}

        {activeTab === 'manual' && (
          <ManualRosterSearch
            students={rosterStudents}
            scannedStudentIds={scannedStudentIds}
            tripType={activeTrip.tripType}
            onManualLog={handleManualStudentLog}
          />
        )}
      </section>

      {/* 3. Instant Verification Modal */}
      {verifiedStudent && (
        <StudentVerificationModal
          student={verifiedStudent.student}
          action={verifiedStudent.action}
          verificationMethod={verifiedStudent.verificationMethod}
          busPlate={activeTrip.busPlate}
          onDismiss={() => setVerifiedStudent(null)}
          autoCloseMs={3500}
        />
      )}

      {/* Footer info */}
      <footer className="pt-2 border-t border-slate-900 text-center text-[11px] text-slate-400">
        Stage-grouped roster & camera scanner active.
      </footer>
    </main>
  );
}

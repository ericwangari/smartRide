'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Camera, CameraOff, RefreshCw, Zap, Power } from 'lucide-react';
import { stopAllActiveCameraTracks } from '@/lib/camera';

interface CameraScannerProps {
  onScan: (decodedText: string) => void;
  isScanningActive: boolean;
}

export default function CameraScanner({ onScan, isScanningActive }: CameraScannerProps) {
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isCameraRunning, setIsCameraRunning] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  const scannerRef = useRef<any>(null);
  const isStartingRef = useRef(false);
  const readerElementId = 'shuleride-qr-reader';

  // Forceful teardown of the scanner and camera hardware tracks
  const stopScanner = useCallback(async () => {
    isStartingRef.current = false;

    if (scannerRef.current) {
      const scanner = scannerRef.current;
      scannerRef.current = null;

      try {
        if (scanner.isScanning) {
          await scanner.stop();
        }
      } catch (err) {
        console.warn('html5-qrcode stop warning:', err);
      }

      try {
        scanner.clear();
      } catch (err) {
        // ignore
      }
    }

    // Forcefully kill any lingering MediaStream tracks so the camera hardware turns OFF
    stopAllActiveCameraTracks();
    setIsCameraRunning(false);
    setIsInitializing(false);
  }, []);

  const startScanner = useCallback(async () => {
    if (isStartingRef.current) return;
    isStartingRef.current = true;

    try {
      setIsInitializing(true);
      setCameraError(null);

      // Clean up any stale instances or tracks first
      await stopScanner();
      isStartingRef.current = true;

      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode');

      // Check if container element exists in DOM
      const container = document.getElementById(readerElementId);
      if (!container) {
        isStartingRef.current = false;
        return;
      }

      const html5QrCode = new Html5Qrcode(readerElementId, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
      });

      scannerRef.current = html5QrCode;

      const config = {
        fps: 12,
        qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
          const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
          const edgeSize = Math.floor(minEdge * 0.75);
          return { width: edgeSize, height: edgeSize };
        },
        aspectRatio: 1.0,
      };

      await html5QrCode.start(
        { facingMode: 'environment' },
        config,
        (decodedText) => {
          if (onScan) {
            onScan(decodedText.trim());
          }
        },
        () => {
          // Silent frame scanning
        }
      );

      setIsCameraRunning(true);
      setIsInitializing(false);
      isStartingRef.current = false;
    } catch (err: any) {
      console.error('Camera startup error:', err);
      setIsCameraRunning(false);
      setIsInitializing(false);
      isStartingRef.current = false;
      stopAllActiveCameraTracks();

      setCameraError(
        err?.message?.includes('Permission')
          ? 'Camera permission denied. Please allow camera access in browser settings.'
          : 'Could not activate camera. Use "No Card" photo roster or tap retry.'
      );
    }
  }, [onScan, stopScanner]);

  useEffect(() => {
    if (isScanningActive && !userPaused) {
      startScanner();
    } else {
      stopScanner();
    }

    return () => {
      stopScanner();
    };
  }, [isScanningActive, userPaused, startScanner, stopScanner]);

  const togglePauseResume = async () => {
    if (userPaused) {
      setUserPaused(false);
    } else {
      setUserPaused(true);
      await stopScanner();
    }
  };

  return (
    <div className="space-y-2">
      {/* Viewfinder Frame */}
      <div className="relative w-full overflow-hidden rounded-3xl bg-black border-4 border-amber-400 shadow-2xl">
        {/* html5-qrcode reader element */}
        <div
          id={readerElementId}
          className={`w-full aspect-square md:aspect-video max-h-[360px] bg-slate-950 flex items-center justify-center text-white transition-opacity ${
            userPaused ? 'opacity-20' : 'opacity-100'
          }`}
        />

        {/* Target Aiming Crosshairs (When active) */}
        {!cameraError && !userPaused && isCameraRunning && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="w-56 h-56 border-2 border-dashed border-amber-400/70 rounded-2xl relative flex items-center justify-center">
              <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-amber-400 -mt-1 -ml-1 rounded-tl-lg" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-amber-400 -mt-1 -mr-1 rounded-tr-lg" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-amber-400 -mb-1 -ml-1 rounded-bl-lg" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-amber-400 -mb-1 -mr-1 rounded-br-lg" />
              <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent animate-pulse" />
            </div>
          </div>
        )}

        {/* Initializing / Loading Indicator */}
        {isInitializing && !cameraError && !userPaused && (
          <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center">
            <RefreshCw className="w-10 h-10 text-amber-400 animate-spin mb-3" />
            <p className="text-white font-bold text-lg">Connecting Camera...</p>
            <p className="text-slate-400 text-xs mt-1">Starting optical QR feed</p>
          </div>
        )}

        {/* User Paused State Overlay */}
        {userPaused && (
          <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-800 text-slate-400 flex items-center justify-center border-2 border-slate-700">
              <CameraOff className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-base font-black text-white">Camera Hardware Turned Off</h4>
              <p className="text-slate-400 text-xs mt-1">Battery saver mode active. Camera lens is completely disconnected.</p>
            </div>
            <button
              onClick={() => setUserPaused(false)}
              className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider shadow active:scale-95 transition"
            >
              Resume Camera
            </button>
          </div>
        )}

        {/* Camera Error Fallback */}
        {cameraError && !userPaused && (
          <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center text-white space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
              <CameraOff className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-black text-rose-400">Camera Unavailable</h4>
              <p className="text-slate-300 text-xs mt-1 max-w-xs">{cameraError}</p>
            </div>
            <button
              onClick={startScanner}
              className="flex items-center gap-2 bg-amber-400 text-slate-950 font-black px-5 py-2.5 rounded-xl text-xs shadow active:scale-95 transition"
            >
              <RefreshCw className="w-4 h-4" />
              Retry Camera
            </button>
          </div>
        )}

        {/* Status Pill Badge */}
        <div className="absolute top-3 left-3 bg-slate-950/85 backdrop-blur-md px-3 py-1 rounded-full border border-slate-700 flex items-center gap-2 text-[11px] font-bold">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              isCameraRunning ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'
            }`}
          />
          <span className={isCameraRunning ? 'text-emerald-300' : 'text-slate-400'}>
            {isCameraRunning ? 'Camera Active' : 'Camera Off'}
          </span>
        </div>
      </div>

      {/* Manual Camera Hardware Power / Battery Saver Toggle */}
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] text-slate-400">
          Hardware Camera Control:
        </span>
        <button
          type="button"
          onClick={togglePauseResume}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 ${
            userPaused
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 hover:bg-emerald-500/30'
              : 'bg-slate-800 text-rose-400 border border-slate-700 hover:bg-slate-750'
          }`}
        >
          <Power className="w-3.5 h-3.5" />
          <span>{userPaused ? 'Turn Camera ON' : 'Turn Camera OFF'}</span>
        </button>
      </div>
    </div>
  );
}

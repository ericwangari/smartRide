'use client';

import { useState, useMemo } from 'react';
import type { OfflineStudent } from '@/lib/db-dexie';
import type { ScanAction } from '@/lib/types';
import { 
  Search, 
  MapPin, 
  UserCheck, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert,
  ChevronDown,
  Sparkles,
  UserX
} from 'lucide-react';

interface VisualPhotoRosterProps {
  students: OfflineStudent[];
  scannedStudentIds: Set<string>;
  tripType: string;
  onManualLog: (student: OfflineStudent, action: ScanAction) => void;
}

export default function VisualPhotoRoster({
  students,
  scannedStudentIds,
  tripType,
  onManualLog,
}: VisualPhotoRosterProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [collapsedStages, setCollapsedStages] = useState<Record<string, boolean>>({});

  const defaultAction: ScanAction =
    tripType === 'EVENING_DROPOFF' || tripType === 'MORNING_SCHOOL_ARRIVAL'
      ? 'ALIGHTED'
      : 'BOARDED';

  // Group students by pickup_stage
  const groupedStages = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    const groups: Record<string, OfflineStudent[]> = {};

    for (const student of students) {
      if (
        term &&
        !student.fullName.toLowerCase().includes(term) &&
        !student.admNumber.toLowerCase().includes(term) &&
        !student.pickupStage.toLowerCase().includes(term)
      ) {
        continue;
      }

      const stage = student.pickupStage || 'Stage 1: Main Pick-up';
      if (!groups[stage]) {
        groups[stage] = [];
      }
      groups[stage].push(student);
    }

    return groups;
  }, [students, searchTerm]);

  const toggleStage = (stageName: string) => {
    setCollapsedStages((prev) => ({
      ...prev,
      [stageName]: !prev[stageName],
    }));
  };

  const stageKeys = Object.keys(groupedStages).sort();

  return (
    <div className="space-y-4">
      {/* Search Header Filter */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
          <Search className="w-5 h-5 text-amber-400" />
        </div>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Filter by Student Name, Adm No, or Stage..."
          className="w-full pl-12 pr-10 py-3.5 bg-slate-900 border-2 border-slate-700 focus:border-amber-400 rounded-2xl text-white placeholder-slate-400 font-medium text-sm outline-none transition shadow-inner"
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm('')}
            className="absolute inset-y-0 right-0 pr-4 flex items-center text-xs text-slate-400 hover:text-white"
          >
            Clear
          </button>
        )}
      </div>

      {/* Helper Guidance Banner */}
      <div className="bg-amber-400/10 border border-amber-400/30 rounded-2xl p-3 flex items-start gap-2.5 text-xs text-amber-200">
        <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-amber-300">No-Card Fallback: </span>
          Tap a student&apos;s photo to log attendance when their physical ID card is forgotten or lost. Parents will receive an automated alert with a reminder note.
        </div>
      </div>

      {/* Stage Grouped Sections */}
      {stageKeys.length === 0 ? (
        <div className="text-center py-10 text-slate-400 bg-slate-900/60 rounded-3xl border border-slate-800">
          <UserX className="w-8 h-8 text-slate-500 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-300">No students match &quot;{searchTerm}&quot;</p>
          <p className="text-xs text-slate-500 mt-1">Try searching by first name or stage</p>
        </div>
      ) : (
        <div className="space-y-4 pb-4">
          {stageKeys.map((stageName) => {
            const stageStudents = groupedStages[stageName];
            const isCollapsed = !!collapsedStages[stageName];
            const boardedInStage = stageStudents.filter((s) => scannedStudentIds.has(s.id)).length;

            return (
              <div
                key={stageName}
                className="bg-slate-900/90 border-2 border-slate-800 rounded-3xl overflow-hidden shadow-lg transition"
              >
                {/* Stage Header Accordion Toggle */}
                <button
                  type="button"
                  onClick={() => toggleStage(stageName)}
                  className="w-full px-4 py-3 bg-slate-850 hover:bg-slate-800/80 flex items-center justify-between border-b border-slate-800 transition"
                >
                  <div className="flex items-center gap-2 text-left">
                    <div className="w-7 h-7 rounded-lg bg-amber-400/20 text-amber-400 flex items-center justify-center">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-white">{stageName}</h3>
                      <p className="text-[11px] text-slate-400 font-mono">
                        {boardedInStage} of {stageStudents.length} boarded
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-amber-400 bg-slate-900 px-2 py-0.5 rounded-full border border-slate-700">
                      {stageStudents.length} kids
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform ${
                        isCollapsed ? '-rotate-90' : ''
                      }`}
                    />
                  </div>
                </button>

                {/* Stage Student Grid */}
                {!isCollapsed && (
                  <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {stageStudents.map((student) => {
                      const hasScanned = scannedStudentIds.has(student.id);
                      const isPaid = student.transportFeeStatus === 'PAID';
                      const isArrears = student.transportFeeStatus === 'ARREARS';

                      // Extract First Name for huge high-visibility display
                      const firstName = student.fullName.split(' ')[0] || student.fullName;

                      return (
                        <div
                          key={student.id}
                          className={`relative rounded-2xl p-3.5 border-2 transition flex flex-col justify-between ${
                            hasScanned
                              ? 'bg-slate-950/60 border-emerald-500/40 opacity-70'
                              : 'bg-slate-800/90 border-slate-700 hover:border-amber-400'
                          }`}
                        >
                          {/* Student Header */}
                          <div className="flex items-start gap-3">
                            {/* Passport Photo */}
                            <div className="relative shrink-0">
                              <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-950 border-2 border-slate-600 shadow-md flex items-center justify-center font-black text-amber-400 text-xl">
                                {student.photoUrl ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={student.photoUrl}
                                    alt={student.fullName}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  firstName.charAt(0)
                                )}
                              </div>
                              {hasScanned && (
                                <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center text-xs font-black shadow border border-white">
                                  ✓
                                </span>
                              )}
                            </div>

                            {/* Details */}
                            <div className="min-w-0 flex-1">
                              <h4 className="text-base font-black text-white leading-tight truncate">
                                {firstName}
                              </h4>
                              <p className="text-xs text-slate-300 truncate font-semibold">
                                {student.fullName}
                              </p>
                              <div className="flex items-center gap-1.5 mt-1 font-mono text-[11px] text-slate-400">
                                <span>{student.admNumber}</span>
                                <span>•</span>
                                <span>{student.grade}</span>
                              </div>

                              {/* Fee badge */}
                              <div className="mt-1.5">
                                {isPaid ? (
                                  <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded border border-emerald-500/30">
                                    Paid
                                  </span>
                                ) : isArrears ? (
                                  <span className="text-[10px] font-bold text-rose-300 bg-rose-500/20 px-2 py-0.5 rounded border border-rose-500/40">
                                    Arrears ⚠️
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-bold text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/30">
                                    Partial
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Giant One-Tap Action Button */}
                          <div className="mt-3 pt-2.5 border-t border-slate-700/60">
                            {hasScanned ? (
                              <div className="w-full py-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-center text-xs font-bold text-emerald-400 flex items-center justify-center gap-1.5">
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Logged ({defaultAction === 'BOARDED' ? 'Boarded' : 'Alighted'})</span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onManualLog(student, defaultAction)}
                                className={`w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg active:scale-95 transition ${
                                  defaultAction === 'BOARDED'
                                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
                                    : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/20'
                                }`}
                              >
                                <UserCheck className="w-4 h-4" />
                                <span>
                                  {defaultAction === 'BOARDED' ? 'Tap to Board' : 'Tap to Drop-off'}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

'use client';

import { useState } from 'react';
import type { OfflineStudent } from '@/lib/db-dexie';
import type { ScanAction } from '@/lib/types';
import { Search, UserCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface ManualRosterSearchProps {
  students: OfflineStudent[];
  scannedStudentIds: Set<string>;
  tripType: string;
  onManualLog: (student: OfflineStudent, action: ScanAction) => void;
}

export default function ManualRosterSearch({
  students,
  scannedStudentIds,
  tripType,
  onManualLog,
}: ManualRosterSearchProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const defaultAction: ScanAction =
    tripType === 'EVENING_DROPOFF' || tripType === 'MORNING_SCHOOL_ARRIVAL'
      ? 'ALIGHTED'
      : 'BOARDED';

  const filteredStudents = students.filter((s) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      s.fullName.toLowerCase().includes(term) ||
      s.admNumber.toLowerCase().includes(term) ||
      s.grade.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-4">
      {/* Search Input Box */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
          <Search className="w-6 h-6 text-amber-400" />
        </div>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by Adm No or Name (e.g. JPA-001 or Kevin)..."
          className="w-full pl-13 pr-4 py-3.5 bg-slate-900 border-2 border-slate-700 focus:border-amber-400 rounded-2xl text-white placeholder-slate-400 font-medium text-base outline-none transition shadow-inner"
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

      {/* Roster List */}
      <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
        {filteredStudents.length === 0 ? (
          <div className="text-center py-8 text-slate-400 bg-slate-900/60 rounded-2xl border border-slate-800">
            <p className="text-sm font-semibold">No students found matching &quot;{searchTerm}&quot;</p>
            <p className="text-xs text-slate-500 mt-1">Check the admission number or student name</p>
          </div>
        ) : (
          filteredStudents.map((student) => {
            const hasScanned = scannedStudentIds.has(student.id);
            const isArrears = student.transportFeeStatus === 'ARREARS';

            return (
              <div
                key={student.id}
                className={`p-3.5 rounded-2xl border-2 transition flex items-center justify-between gap-3 ${
                  hasScanned
                    ? 'bg-slate-900/40 border-slate-800 opacity-60'
                    : 'bg-slate-900 border-slate-700/80 hover:border-amber-400/60'
                }`}
              >
                {/* Student Info */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-full bg-slate-800 border-2 border-slate-700 shrink-0 overflow-hidden flex items-center justify-center font-bold text-amber-400">
                    {student.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={student.photoUrl}
                        alt={student.fullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      student.fullName.charAt(0)
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-white text-sm truncate">
                        {student.fullName}
                      </p>
                      {isArrears && (
                        <span className="bg-rose-500/20 text-rose-300 text-[10px] font-bold px-1.5 py-0.5 rounded border border-rose-500/40">
                          ARREARS
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 font-mono">
                      {student.admNumber} • {student.grade}
                    </p>
                  </div>
                </div>

                {/* Big Action Button */}
                <div>
                  {hasScanned ? (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 px-3 py-2 bg-emerald-500/10 rounded-xl border border-emerald-500/30">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Logged</span>
                    </div>
                  ) : (
                    <button
                      onClick={() => onManualLog(student, defaultAction)}
                      className={`px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-md active:scale-95 transition ${
                        defaultAction === 'BOARDED'
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                          : 'bg-blue-500 hover:bg-blue-400 text-white'
                      }`}
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>{defaultAction === 'BOARDED' ? 'Board' : 'Drop'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

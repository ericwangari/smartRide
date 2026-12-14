'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { 
  Bus, 
  Users, 
  ShieldAlert, 
  AlertTriangle, 
  CheckCircle2, 
  Printer, 
  ArrowLeft, 
  QrCode, 
  Phone, 
  Radio, 
  Search,
  DollarSign,
  Tag,
  MapPin,
  Maximize2,
  Plus,
  UserPlus
} from 'lucide-react';
import ReplacementTagModal from '@/components/admin/ReplacementTagModal';
import RegisterBusModal from '@/components/admin/RegisterBusModal';
import RegisterStudentModal from '@/components/admin/RegisterStudentModal';
import PinSchoolLocationModal from '@/components/admin/PinSchoolLocationModal';
import { SCHOOL_LOCATION } from '@/lib/geo';

const FleetMap = dynamic(() => import('@/components/map/FleetMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[420px] bg-slate-900 border border-slate-800 rounded-3xl flex items-center justify-center text-slate-400 text-sm">
      Loading interactive Kenya fleet map...
    </div>
  ),
});

interface AdminDashboardClientProps {
  school: any;
  buses: any[];
  students: any[];
  threeStrikeStudents: any[];
  recentScans: any[];
}

export default function AdminDashboardClient({
  school,
  buses,
  students,
  threeStrikeStudents,
  recentScans,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [selectedStudentForTag, setSelectedStudentForTag] = useState<any | null>(null);
  const [showRegisterBusModal, setShowRegisterBusModal] = useState(false);
  const [showRegisterStudentModal, setShowRegisterStudentModal] = useState(false);
  const [showPinLocationModal, setShowPinLocationModal] = useState(false);
  const [updatingFeeId, setUpdatingFeeId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStage, setFilterStage] = useState('ALL');
  const [filterFeeStatus, setFilterFeeStatus] = useState<'ALL' | 'PAID' | 'PARTIAL' | 'ARREARS'>('ALL');
  const [billedStudentIds, setBilledStudentIds] = useState<Set<string>>(new Set());
  const [selectedMapBusId, setSelectedMapBusId] = useState<string>('ALL');
  const [focusedCoords, setFocusedCoords] = useState<{ lat: number; lng: number; key: number } | null>(null);

  const handleFeeStatusChange = async (
    studentId: string,
    transportFeeStatus: 'PAID' | 'PARTIAL' | 'ARREARS'
  ) => {
    try {
      setUpdatingFeeId(studentId);
      const res = await fetch('/api/students', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId, transportFeeStatus }),
      });
      if (res.ok) {
        router.refresh();
      }
    } catch (err) {
      console.error('Failed to update fee status:', err);
    } finally {
      setUpdatingFeeId(null);
    }
  };

  const handleBilled = async (studentId: string) => {
    setBilledStudentIds((prev) => new Set(prev).add(studentId));
    await handleFeeStatusChange(studentId, 'ARREARS');
  };

  const paidCount = students.filter((s) => s.transportFeeStatus === 'PAID').length;
  const arrearsCount = students.filter((s) => s.transportFeeStatus === 'ARREARS').length;
  const paidPercent = students.length > 0 ? Math.round((paidCount / students.length) * 100) : 0;

  const filteredStudents = students.filter((s) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      !term ||
      s.fullName.toLowerCase().includes(term) ||
      s.admNumber.toLowerCase().includes(term) ||
      s.pickupStage.toLowerCase().includes(term);

    const matchesStage = filterStage === 'ALL' || s.pickupStage === filterStage;
    const matchesFee = filterFeeStatus === 'ALL' || s.transportFeeStatus === filterFeeStatus;
    return matchesSearch && matchesStage && matchesFee;
  });

  const uniqueStages = Array.from(new Set(students.map((s) => s.pickupStage))).sort();

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-400 hover:text-white transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl md:text-3xl font-black text-white">
                  School Admin <span className="text-amber-400">Dashboard</span>
                </h1>
                <span className="bg-blue-500/20 text-blue-300 text-xs px-2.5 py-0.5 rounded-full font-bold border border-blue-500/30">
                  {school.name}
                </span>
              </div>
              <p className="text-slate-400 text-xs">
                Fleet Logistics, Live Boarding Telemetry & 3-Strike Tag Management
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowPinLocationModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 font-bold rounded-xl text-xs transition active:scale-95"
          >
            <MapPin className="w-4 h-4" />
            <span>Pin School Location</span>
          </button>
          <button
            type="button"
            onClick={() => setShowRegisterBusModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs transition shadow-lg shadow-emerald-500/15 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Register Bus &amp; Route</span>
          </button>
          <Link
            href={`/admin/map?schoolId=${encodeURIComponent(school?.id || 'juja-prep-academy')}`}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-bold rounded-xl text-xs transition active:scale-95"
          >
            <Maximize2 className="w-4 h-4 text-emerald-400" />
            <span>Full-Screen Map</span>
          </Link>
          <Link
            href={`/scanner?schoolId=${encodeURIComponent(school?.id || 'juja-prep-academy')}`}
            className="flex items-center gap-2 px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-xs transition shadow-lg shadow-amber-400/10 active:scale-95"
          >
            <Bus className="w-4 h-4" />
            <span>Launch Bus Scanner</span>
          </Link>
        </div>
      </header>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <p className="text-[11px] uppercase font-bold tracking-wider text-slate-400">Active Fleet</p>
          <p className="text-2xl font-black text-white mt-1">{buses.length} Buses</p>
          <p className="text-[11px] text-amber-400 mt-0.5 font-medium">Thika Rd &amp; Kiambu Rd</p>
        </div>
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <p className="text-[11px] uppercase font-bold tracking-wider text-slate-400">Transport Fee Paid</p>
          <p className="text-2xl font-black text-emerald-400 mt-1">{paidPercent}%</p>
          <p className="text-[11px] text-slate-400 mt-0.5">{paidCount} of {students.length} students cleared</p>
        </div>
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <p className="text-[11px] uppercase font-bold tracking-wider text-slate-400">Fee Arrears</p>
          <p className="text-2xl font-black text-rose-400 mt-1">{arrearsCount}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Students needing follow-up</p>
        </div>
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <p className="text-[11px] uppercase font-bold tracking-wider text-slate-400">3-Strike Tag Alerts</p>
          <p className="text-2xl font-black text-amber-400 mt-1">{threeStrikeStudents.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Ready for KES 200 replacement</p>
        </div>
      </div>

      {/* 3-STRIKE FORGOTTEN CARD ALERT SECTION */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-rose-500 animate-ping" />
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-500" />
              <span>3-Strike Forgotten Smart Card Alerts</span>
            </h2>
          </div>
          <span className="text-xs bg-rose-500/20 text-rose-300 border border-rose-500/40 px-2.5 py-1 rounded-full font-bold">
            {threeStrikeStudents.length} Students Flagged
          </span>
        </div>

        {threeStrikeStudents.length === 0 ? (
          <div className="bg-slate-800/40 border border-slate-700/60 rounded-2xl p-6 text-center text-slate-400">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <p className="font-bold text-white text-sm">All Smart Tags Active</p>
            <p className="text-xs mt-1">No students have exceeded 3 consecutive manual boardings.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {threeStrikeStudents.map((item) => {
              const student = item.student;
              const isBilled = billedStudentIds.has(student.id);

              return (
                <div
                  key={student.id}
                  className="bg-gradient-to-br from-rose-950/40 via-slate-900 to-slate-900 border-2 border-rose-500/60 rounded-3xl p-5 shadow-xl space-y-4 relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-bl-xl shadow">
                    🚨 3 Consecutive Manual Logs
                  </div>

                  <div className="flex items-start gap-3 pt-2">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-950 border-2 border-rose-500/60 shrink-0 flex items-center justify-center font-bold text-amber-400 text-xl">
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

                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-black text-white truncate">
                        {student.fullName}
                      </h3>
                      <p className="text-xs font-mono text-amber-400 font-bold">
                        Adm: {student.admNumber} • {student.grade}
                      </p>
                      <p className="text-xs text-slate-300 mt-1">
                        📍 {student.pickupStage}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Bus: {student.bus?.plateNumber || 'KDD 450Y'} • Parent: {student.parentPhone}
                      </p>
                    </div>
                  </div>

                  <div className="bg-slate-950/70 border border-rose-500/30 rounded-2xl p-3 text-xs text-slate-300 space-y-1">
                    <p className="font-semibold text-rose-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>Smart Card missing for 3 consecutive trips!</span>
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Print a replacement Bag Tag and bill KES 200 replacement fee to parent account.
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => setSelectedStudentForTag(student)}
                      className="flex-1 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow transition active:scale-95"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Print Bag Tag</span>
                    </button>

                    <button
                      onClick={() => handleBilled(student.id)}
                      disabled={isBilled}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition active:scale-95 ${
                        isBilled
                          ? 'bg-emerald-600/30 text-emerald-400 border border-emerald-500/40 cursor-default'
                          : 'bg-rose-600 hover:bg-rose-500 text-white shadow'
                      }`}
                    >
                      <DollarSign className="w-4 h-4" />
                      <span>{isBilled ? 'Billed KES 200 ✓' : 'Bill KES 200'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* LIVE FLEET & BOARDING GPS MAP */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <MapPin className="w-5 h-5 text-amber-400" />
            <span>Live Fleet Route & Pickup Stage Map</span>
          </h2>
          <Link
            href="/admin/map"
            className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1"
          >
            <span>Open Full-Screen View</span>
            <Maximize2 className="w-3.5 h-3.5" />
          </Link>
        </div>

        <FleetMap
          buses={buses}
          students={students}
          scanLogs={recentScans}
          schoolLocation={{
            name: school?.name || SCHOOL_LOCATION.name,
            lat: school?.latitude ?? SCHOOL_LOCATION.lat,
            lng: school?.longitude ?? SCHOOL_LOCATION.lng,
            address: school?.address,
          }}
          selectedBusId={selectedMapBusId}
          onSelectBus={setSelectedMapBusId}
          focusedCoords={focusedCoords}
          heightClass="h-[420px]"
        />
      </section>

      {/* RECENT SCAN TELEMETRY WITH VERIFICATION METHOD */}
      <section className="space-y-4">
        <h2 className="text-lg font-black text-white flex items-center gap-2">
          <Radio className="w-5 h-5 text-emerald-400" />
          <span>Live Boarding Telemetry & Verification Method</span>
        </h2>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3">Adm No.</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Verification Method</th>
                  <th className="px-4 py-3">GPS Location</th>
                  <th className="px-4 py-3">Parent SMS Notification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-mono text-xs">
                {recentScans.map((log) => {
                  const isManual = log.verificationMethod === 'MANUAL_ROSTER';
                  const hasGps = log.gpsLat != null && log.gpsLng != null;

                  return (
                    <tr key={log.id} className="hover:bg-slate-850/50">
                      <td className="px-4 py-3 text-slate-400">
                        {new Date(log.scannedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-4 py-3 font-sans font-bold text-white">
                        {log.student.fullName}
                      </td>
                      <td className="px-4 py-3 text-amber-400 font-mono">
                        {log.student.admNumber}
                      </td>
                      <td className="px-4 py-3">
                        <span className="bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded text-[10px] font-bold">
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {isManual ? (
                          <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1">
                            ⚠️ MANUAL_ROSTER
                          </span>
                        ) : (
                          <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1">
                            ✓ QR_SCAN
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {hasGps ? (
                          <button
                            type="button"
                            onClick={() =>
                              setFocusedCoords({
                                lat: log.gpsLat,
                                lng: log.gpsLng,
                                key: Date.now(),
                              })
                            }
                            className="inline-flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300 underline decoration-dotted"
                          >
                            <MapPin className="w-3 h-3" />
                            <span>
                              {log.gpsLat.toFixed(3)}, {log.gpsLng.toFixed(3)}
                            </span>
                          </button>
                        ) : (
                          <span className="text-slate-500 text-[11px]">No GPS</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-sans max-w-xs truncate text-[11px] text-slate-300">
                        {log.smsMessage || 'Automated SMS sent'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* STUDENT ROSTER & TAG GENERATOR */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
          <div>
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-400" />
              <span>Student Roster & Smart Bag Tag Generator</span>
            </h2>
            <p className="text-slate-400 text-xs">
              Generate and print standard QR smart tags for any student
            </p>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search students..."
                className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-400 outline-none focus:border-amber-400"
              />
            </div>

            <select
              value={filterStage}
              onChange={(e) => setFilterStage(e.target.value)}
              className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white outline-none"
            >
              <option value="ALL">All Pickup Stages</option>
              {uniqueStages.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
              {(['ALL', 'PAID', 'PARTIAL', 'ARREARS'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setFilterFeeStatus(status)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                    filterFeeStatus === status
                      ? status === 'ARREARS'
                        ? 'bg-rose-500 text-white'
                        : status === 'PAID'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-amber-400 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <Link
              href={`/admin/students?schoolId=${encodeURIComponent(school?.id || 'juja-prep-academy')}`}
              className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 font-bold text-xs flex items-center gap-1.5 transition"
            >
              <span>CSV Import &amp; Bulk Assign</span>
            </Link>

            <button
              type="button"
              onClick={() => setShowRegisterStudentModal(true)}
              className="px-3.5 py-2 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-black text-xs flex items-center gap-1.5 transition active:scale-95 shadow"
            >
              <UserPlus className="w-4 h-4" />
              <span>Register Student</span>
            </button>
          </div>
        </div>

        {/* Student Cards Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStudents.map((student) => {
            const isPaid = student.transportFeeStatus === 'PAID';
            const isArrears = student.transportFeeStatus === 'ARREARS';

            return (
              <div
                key={student.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between hover:border-slate-700 transition"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-800 border border-slate-700 shrink-0 flex items-center justify-center font-bold text-amber-400">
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
                      <h4 className="text-sm font-bold text-white truncate">
                        {student.fullName}
                      </h4>
                      <p className="text-xs font-mono text-amber-400 font-semibold">
                        {student.admNumber} • {student.grade}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs text-slate-300">
                    <p className="text-slate-400">📍 {student.pickupStage}</p>
                    <p className="text-slate-400">🚌 Bus: {student.bus?.plateNumber || 'Unassigned'}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-400">Fee Status:</span>
                      <select
                        value={student.transportFeeStatus}
                        disabled={updatingFeeId === student.id}
                        onChange={(e) =>
                          handleFeeStatusChange(
                            student.id,
                            e.target.value as 'PAID' | 'PARTIAL' | 'ARREARS'
                          )
                        }
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border bg-slate-950 outline-none cursor-pointer ${
                          isPaid
                            ? 'text-emerald-300 border-emerald-500/40'
                            : isArrears
                            ? 'text-rose-300 border-rose-500/40'
                            : 'text-amber-300 border-amber-500/40'
                        }`}
                      >
                        <option value="PAID">PAID</option>
                        <option value="PARTIAL">PARTIAL</option>
                        <option value="ARREARS">ARREARS</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800">
                  <button
                    onClick={() => setSelectedStudentForTag(student)}
                    className="w-full py-2 bg-slate-800 hover:bg-slate-750 text-amber-400 border border-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition active:scale-95"
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>View / Print Smart Tag</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* REGISTERED FLEET & ROUTES */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Bus className="w-5 h-5 text-amber-400" />
              <span>Registered Fleet &amp; Routes ({buses.length})</span>
            </h2>
            <p className="text-slate-400 text-xs">
              Buses and routes synced to the Bus Assistant Scanner PWA and Live Map
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowRegisterBusModal(true)}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Bus / Route</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {buses.map((bus) => (
            <div
              key={bus.id}
              className="bg-slate-900 border border-slate-800 hover:border-amber-400/50 rounded-2xl p-4 space-y-3 transition"
            >
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-xl bg-amber-400 text-slate-950 font-mono font-black text-xs">
                  {bus.plateNumber}
                </span>
                <span className="text-[11px] font-bold text-slate-300 bg-slate-800 px-2.5 py-0.5 rounded-full">
                  {bus._count?.students ?? 0} / {bus.capacity} seats
                </span>
              </div>
              <div>
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">{bus.routeName}</span>
                </p>
              </div>
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span className="truncate">{bus.assistantName}</span>
                <span className="font-mono text-emerald-400 text-[11px]">{bus.assistantPhone}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Modal for Printing Smart Tag */}
      {selectedStudentForTag && (
        <ReplacementTagModal
          student={selectedStudentForTag}
          onClose={() => setSelectedStudentForTag(null)}
          onBilled={() => handleBilled(selectedStudentForTag.id)}
        />
      )}

      {/* Modal for Registering New Bus & Route */}
      {showRegisterBusModal && (
        <RegisterBusModal
          schoolId={school?.id || 'juja-prep-academy'}
          onClose={() => setShowRegisterBusModal(false)}
          onSuccess={() => router.refresh()}
        />
      )}

      {/* Modal for Registering New Student */}
      {showRegisterStudentModal && (
        <RegisterStudentModal
          schoolId={school?.id || 'juja-prep-academy'}
          buses={buses}
          onClose={() => setShowRegisterStudentModal(false)}
          onSuccess={() => router.refresh()}
        />
      )}

      {/* Modal for Pinning School Campus Location */}
      {showPinLocationModal && (
        <PinSchoolLocationModal
          schoolId={school?.id || 'juja-prep-academy'}
          schoolName={school?.name || 'School Campus'}
          initialLat={school?.latitude}
          initialLng={school?.longitude}
          initialAddress={school?.address}
          onClose={() => setShowPinLocationModal(false)}
          onSuccess={() => router.refresh()}
        />
      )}
    </div>
  );
}

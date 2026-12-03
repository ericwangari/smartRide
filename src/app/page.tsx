import { prisma } from '@/lib/prisma';
import { getServerSession } from '@/lib/auth';
import Link from 'next/link';
import TopNav from '@/components/layout/TopNav';
import { 
  Bus, 
  Users, 
  Smartphone, 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle, 
  Radio, 
  BellRing,
  ArrowRight,
  MapPin
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const session = await getServerSession();
  const activeSchoolId = session?.schoolId || 'juja-prep-academy';

  let school: any = null;
  let allStudents: any[] = [];
  let totalStudents = 0;
  let totalBuses = 0;
  let activeTripsCount = 0;
  let totalScans = 0;
  let dbError: string | null = null;

  try {
    school = await prisma.school.findFirst({
      where: { id: activeSchoolId },
      include: {
        buses: {
          include: {
            students: true,
            trips: {
              where: { status: 'ACTIVE' },
              include: {
                scanLogs: {
                  include: {
                    student: true,
                  },
                  orderBy: { scannedAt: 'desc' },
                },
              },
            },
          },
        },
      },
    });

    const tenantId = school?.id || activeSchoolId;

    [allStudents, totalStudents, totalBuses, activeTripsCount, totalScans] =
      await Promise.all([
        prisma.student.findMany({
          where: { schoolId: tenantId },
          take: 10,
          orderBy: { admNumber: 'asc' },
        }),
        prisma.student.count({ where: { schoolId: tenantId } }),
        prisma.bus.count({ where: { schoolId: tenantId } }),
        prisma.trip.count({ where: { schoolId: tenantId, status: 'ACTIVE' } }),
        prisma.scanLog.count({ where: { trip: { schoolId: tenantId } } }),
      ]);
  } catch (err: any) {
    console.error('Database connection error on HomePage:', err);
    dbError = err?.message || 'Unable to connect to PostgreSQL database.';
  }

  return (
    <div className="min-h-screen text-slate-100">
      <TopNav
        schoolName={school?.name || 'Juja Preparatory Academy'}
        smsBalance={school?.smsBalance ?? 0}
        userRole={session?.role ?? null}
      />

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-8">
        {/* Hero Overview Banner */}
        <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-6 md:p-8 shadow-2xl">
          <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>Multi-Tenant Live • {school?.name || 'Juja Preparatory Academy'}</span>
              </div>
              <h1 className="text-2xl md:text-4xl font-black tracking-tight text-white">
                Safe School Transit,{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-amber-500">
                  Verified in Real Time
                </span>
              </h1>
              <p className="text-slate-400 text-sm md:text-base">
                Offline-first QR &amp; Visual Roster boarding for conductors, live GPS route maps for school admins, and instant Kenyan SMS alerts for parents.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/admin/dashboard"
                className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-bold text-xs transition active:scale-95"
              >
                <ShieldCheck className="w-4 h-4 text-blue-400" />
                <span>Admin Console</span>
              </Link>
              <Link
                href="/admin/map"
                className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 font-bold text-xs transition active:scale-95"
              >
                <MapPin className="w-4 h-4 text-emerald-400" />
                <span>Live Fleet Map</span>
              </Link>
              <Link
                href="/scanner"
                className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 transition active:scale-95"
              >
                <Smartphone className="w-4 h-4" />
                <span>Open Bus Scanner</span>
              </Link>
            </div>
          </div>
        </section>

        {dbError && (
          <div className="bg-rose-950/60 border-2 border-rose-500/60 rounded-2xl p-5 text-rose-200 space-y-2">
            <div className="flex items-center gap-2 font-black text-rose-300 text-sm">
              <AlertTriangle className="w-5 h-5 text-rose-400" />
              <span>Database Connection / Setup Required</span>
            </div>
            <p className="text-xs text-rose-200/90">
              Ensure <code className="bg-rose-900/60 px-1.5 py-0.5 rounded">DATABASE_URL</code> is set in your Vercel Environment Variables and your database tables are initialized &amp; seeded.
            </p>
            <p className="text-[11px] font-mono text-rose-300/80 break-all">{dbError}</p>
          </div>
        )}

        {/* Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-900/80 border border-slate-800 hover:border-amber-400/40 rounded-2xl p-5 transition shadow-lg">
            <div className="flex justify-between items-start mb-3">
              <p className="text-slate-400 text-[11px] uppercase font-bold tracking-wider">Buses Active</p>
              <div className="p-2 rounded-xl bg-amber-400/15 text-amber-400">
                <Bus className="w-4 h-4" />
              </div>
            </div>
            <p className="text-3xl font-black text-white">{totalBuses}</p>
            <p className="text-xs text-slate-400 mt-1">KDD 450Y &amp; KCT 892M</p>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 hover:border-blue-400/40 rounded-2xl p-5 transition shadow-lg">
            <div className="flex justify-between items-start mb-3">
              <p className="text-slate-400 text-[11px] uppercase font-bold tracking-wider">Rostered Students</p>
              <div className="p-2 rounded-xl bg-blue-500/15 text-blue-400">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <p className="text-3xl font-black text-white">{totalStudents}</p>
            <p className="text-xs text-slate-400 mt-1">Assigned with QR Smart Tags</p>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 hover:border-emerald-400/40 rounded-2xl p-5 transition shadow-lg">
            <div className="flex justify-between items-start mb-3">
              <p className="text-slate-400 text-[11px] uppercase font-bold tracking-wider">Active Trips</p>
              <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400">
                <Radio className="w-4 h-4 animate-pulse" />
              </div>
            </div>
            <p className="text-3xl font-black text-emerald-400">{activeTripsCount}</p>
            <p className="text-xs text-emerald-300/80 mt-1">Morning Pick-up ongoing</p>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 hover:border-amber-400/40 rounded-2xl p-5 transition shadow-lg">
            <div className="flex justify-between items-start mb-3">
              <p className="text-slate-400 text-[11px] uppercase font-bold tracking-wider">Scan Events</p>
              <div className="p-2 rounded-xl bg-amber-400/15 text-amber-400">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <p className="text-3xl font-black text-white">{totalScans}</p>
            <p className="text-xs text-slate-400 mt-1">Automated SMS dispatched</p>
          </div>
        </div>

        {/* 3 Core Interfaces Navigation */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <span>Core Interfaces Architecture</span>
            <span className="text-xs font-normal text-slate-400 bg-slate-800 px-2.5 py-1 rounded-md">
              Step 1 Foundation Complete
            </span>
          </h2>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Interface 1: School Admin Dashboard */}
            <Link
              href="/admin/dashboard"
              className="bg-gradient-to-br from-slate-800/90 to-slate-850/90 border border-slate-700/80 rounded-2xl p-6 flex flex-col justify-between hover:border-blue-400 hover:scale-[1.01] transition shadow-lg shadow-blue-500/5 group"
            >
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white group-hover:text-blue-400 transition">
                    1. School Admin Dashboard
                  </h3>
                  <p className="text-slate-400 text-sm mt-1">
                    Manage buses, assign routes, monitor live trip telemetry, fee arrears, and 3-strike forgotten card alerts with printable Smart Bag Tags.
                  </p>
                </div>
                <div className="space-y-1.5 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                    <span>3-Strike Forgotten Tag Alert & KES 200 fee billing</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                    <span>Verification method tracking (QR vs Manual)</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-700/60 flex items-center justify-between text-blue-400 font-semibold text-sm">
                <span>Open Admin Console (/admin/dashboard)</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
              </div>
            </Link>

            {/* Interface 2: Bus Assistant Scanner App */}
            <Link
              href="/scanner"
              className="bg-gradient-to-br from-amber-950/30 via-slate-800/90 to-slate-850/90 border-2 border-amber-500/50 rounded-2xl p-6 flex flex-col justify-between hover:border-amber-400 hover:scale-[1.01] transition shadow-lg shadow-amber-500/5 group"
            >
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-bold shadow-md">
                  <Smartphone className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-white group-hover:text-amber-400 transition">
                      2. Bus Assistant PWA App
                    </h3>
                    <span className="bg-amber-400/20 text-amber-300 text-[10px] px-2 py-0.5 rounded font-bold uppercase">
                      Offline-First
                    </span>
                  </div>
                  <p className="text-slate-400 text-sm mt-1">
                    Designed for conductor Android phones in bright sunlight. Camera QR scanner, Dexie IndexedDB caching, and zero-connectivity sync queue.
                  </p>
                </div>
                <div className="space-y-1.5 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    <span>Continuous camera scanning with audio beep</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    <span>Offline roster & queue via <code>dexie</code></span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-700/60 flex items-center justify-between text-amber-400 font-bold text-sm">
                <span>Launch Scanner PWA (/scanner)</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
              </div>
            </Link>

            {/* Interface 3: Parent SMS Notification Engine */}
            <div className="bg-gradient-to-br from-emerald-950/30 via-slate-800/90 to-slate-850/90 border border-emerald-500/30 rounded-2xl p-6 flex flex-col justify-between hover:border-emerald-400 transition">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                  <BellRing className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">3. Parent Notification Engine</h3>
                  <p className="text-slate-400 text-sm mt-1">
                    Instant automated SMS/WhatsApp alerts to Kenyan parent mobile numbers (+2547... and +2541...) upon boarding and alighting.
                  </p>
                </div>
                <div className="space-y-1.5 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>E.164 Kenyan phone formatting (+254)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>GPS geostamp: Ruiru, Toll, Bypass</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-700/60 flex items-center justify-between text-emerald-400 font-semibold text-sm">
                <span>Backend Dispatch Engine</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          </div>
        </section>

        {/* Live Seeded Students Table */}
        <section className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-6 backdrop-blur-sm space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-amber-400" />
                Seeded Student Roster & Transport Fee Status
              </h2>
              <p className="text-slate-400 text-xs">
                Multi-tenant records initialized for Juja Preparatory Academy
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                PAID
              </span>
              <span className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-400 font-bold border border-amber-500/30">
                PARTIAL
              </span>
              <span className="px-2.5 py-1 rounded bg-rose-500/20 text-rose-400 font-bold border border-rose-500/30">
                ARREARS
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-900/60 text-xs uppercase text-slate-400 border-b border-slate-700/80">
                <tr>
                  <th className="px-4 py-3">Adm No.</th>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3">Grade</th>
                  <th className="px-4 py-3">Parent & Kenyan Phone</th>
                  <th className="px-4 py-3">QR Token</th>
                  <th className="px-4 py-3">Fee Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/40 font-mono text-xs">
                {allStudents.map((student) => {
                  const feeBadge =
                    student.transportFeeStatus === 'PAID'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : student.transportFeeStatus === 'PARTIAL'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : 'bg-rose-500/20 text-rose-300 border-rose-500/40 font-bold';

                  return (
                    <tr key={student.id} className="hover:bg-slate-800/50 transition">
                      <td className="px-4 py-3 font-bold text-amber-400">{student.admNumber}</td>
                      <td className="px-4 py-3 font-sans">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full overflow-hidden bg-slate-800 border border-slate-700 shrink-0 flex items-center justify-center text-xs font-bold text-amber-400">
                            {student.photoUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={student.photoUrl} alt={student.fullName} className="w-full h-full object-cover" />
                            ) : (
                              student.fullName.charAt(0)
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-white">{student.fullName}</p>
                            <p className="text-[11px] text-slate-400">{student.pickupStage}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-sans text-slate-300">{student.grade}</td>
                      <td className="px-4 py-3 font-sans">
                        <span className="text-slate-200">{student.parentName}</span>
                        <span className="block font-mono text-slate-400 text-[11px]">{student.parentPhone}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-400">{student.qrToken}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-sans border ${feeBadge}`}>
                          {student.transportFeeStatus}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Live Active Trip & Boarding Telemetry */}
        {school?.buses?.[0]?.trips?.[0] && (
          <section className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-6 backdrop-blur-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                  <h2 className="text-lg font-bold text-white">
                    Live Active Trip Telemetry: {school.buses[0].plateNumber}
                  </h2>
                </div>
                <p className="text-slate-400 text-xs mt-0.5">
                  Route: {school.buses[0].routeName} • Conductor: {school.buses[0].assistantName} ({school.buses[0].assistantPhone})
                </p>
              </div>
              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs px-3 py-1 rounded-full font-bold">
                TRIP TYPE: {school.buses[0].trips[0].tripType}
              </span>
            </div>

            <div className="space-y-3 pt-2">
              <h3 className="text-xs uppercase font-bold text-slate-400 tracking-wider">
                Recent Boarding Scans & SMS Dispatch Logs:
              </h3>
              <div className="grid gap-2">
                {school.buses[0].trips[0].scanLogs.map((log: any) => (
                  <div
                    key={log.id}
                    className="bg-slate-900/80 border border-slate-700/60 rounded-xl p-3 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                        ✓
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-sm">{log.student.fullName}</span>
                          <span className="text-slate-400 font-mono">({log.student.admNumber})</span>
                          <span className="bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded text-[10px]">
                            {log.action}
                          </span>
                        </div>
                        <p className="text-slate-400 font-mono text-[11px] mt-0.5">
                          GPS: {log.gpsLat}, {log.gpsLng} • Time: {new Date(log.scannedAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>

                    <div className="bg-slate-800/80 border border-slate-700/40 px-3 py-1.5 rounded-lg text-slate-300 max-w-md">
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5">
                        <span className="text-emerald-400 font-semibold">SMS Status: {log.smsSentStatus}</span>
                        <span>To: {log.student.parentPhone}</span>
                      </div>
                      <p className="text-[11px] text-slate-300 truncate">{log.smsMessage}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

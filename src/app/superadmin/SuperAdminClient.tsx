'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Building2,
  Bus,
  Users,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  MapPin,
  Smartphone,
  Radio,
  CreditCard,
  Sparkles,
} from 'lucide-react';
import RegisterSchoolModal from '@/components/superadmin/RegisterSchoolModal';

interface SchoolSummary {
  id: string;
  name: string;
  paybillNumber?: string | null;
  smsBalance: number;
  latitude?: number | null;
  longitude?: number | null;
  address?: string | null;
  createdAt: string | Date;
  busCount: number;
  studentCount: number;
  tripCount: number;
  activeTripsCount: number;
}

interface SuperAdminClientProps {
  schools: SchoolSummary[];
  totalScans: number;
}

export default function SuperAdminClient({
  schools,
  totalScans,
}: SuperAdminClientProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [toppingUpId, setToppingUpId] = useState<string | null>(null);

  const totalBuses = schools.reduce((sum, s) => sum + s.busCount, 0);
  const totalStudents = schools.reduce((sum, s) => sum + s.studentCount, 0);
  const totalActiveTrips = schools.reduce((sum, s) => sum + s.activeTripsCount, 0);
  const totalSmsCredits = schools.reduce((sum, s) => sum + s.smsBalance, 0);

  const filteredSchools = schools.filter((s) => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return true;
    return (
      s.name.toLowerCase().includes(term) ||
      s.id.toLowerCase().includes(term) ||
      (s.paybillNumber || '').toLowerCase().includes(term)
    );
  });

  const handleTopUpSms = async (schoolId: string, amount = 500) => {
    try {
      setToppingUpId(schoolId);
      const res = await fetch('/api/schools', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schoolId, addSmsCredits: amount }),
      });
      if (res.ok) {
        router.refresh();
      }
    } catch (err) {
      console.error('SMS top-up failed:', err);
    } finally {
      setToppingUpId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[11px] font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3 h-3" />
            <span>Platform SuperAdmin</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-white">
            ShuleRide <span className="text-amber-400">Multi-Tenant Control</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Global SaaS overview, school onboarding, SMS wallet management &amp; tenant switching
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowRegisterModal(true)}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-500/20 active:scale-95 transition"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Register New School</span>
        </button>
      </header>

      {/* Platform-Wide KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
            <span>Schools</span>
            <Building2 className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-white mt-2">{schools.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Active tenants</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
            <span>Total Fleet</span>
            <Bus className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-black text-white mt-2">{totalBuses}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Registered school buses</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
            <span>Students</span>
            <Users className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-white mt-2">{totalStudents}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">{totalScans} total scans logged</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
            <span>Active Trips</span>
            <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
          </div>
          <p className="text-2xl font-black text-emerald-400 mt-2">{totalActiveTrips}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Live on roads right now</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-lg col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
            <span>SMS Pool</span>
            <MessageSquare className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-amber-400 mt-2">
            {totalSmsCredits.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Credits across schools</p>
        </div>
      </div>

      {/* Schools Directory */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-amber-400" />
              <span>Registered School Tenants ({filteredSchools.length})</span>
            </h2>
            <p className="text-xs text-slate-400">
              Switch into any school&apos;s Admin Console, Fleet Map, or Bus Scanner
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search school name, ID, paybill..."
              className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl text-xs text-white placeholder-slate-400 outline-none"
            />
          </div>
        </div>

        {filteredSchools.length === 0 ? (
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-10 text-center space-y-3">
            <Building2 className="w-10 h-10 text-slate-500 mx-auto" />
            <p className="text-sm font-bold text-white">No schools found</p>
            <p className="text-xs text-slate-400">
              Register a new Kenyan school to provision its multi-tenant transport workspace.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {filteredSchools.map((school) => (
              <div
                key={school.id}
                className="bg-slate-900/90 border border-slate-800 hover:border-amber-400/50 rounded-3xl p-5 space-y-4 shadow-xl transition"
              >
                {/* School Card Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-black text-white">{school.name}</h3>
                      {school.activeTripsCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                          {school.activeTripsCount} Active Trip
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                      Tenant ID: <span className="text-amber-400">{school.id}</span>
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                      {typeof school.latitude === 'number' && typeof school.longitude === 'number' ? (
                        <span className="font-mono text-emerald-300">
                          {school.address ? `${school.address} • ` : ''}
                          {school.latitude.toFixed(4)}, {school.longitude.toFixed(4)}
                        </span>
                      ) : (
                        <span className="text-amber-300">Campus pin not set yet</span>
                      )}
                    </p>
                  </div>

                  {school.paybillNumber && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-emerald-300 shrink-0">
                      <CreditCard className="w-3 h-3 text-emerald-400" />
                      Paybill: {school.paybillNumber}
                    </span>
                  )}
                </div>

                {/* Tenant Stats Row */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3 text-center">
                    <p className="text-[10px] uppercase font-bold text-slate-400">Buses</p>
                    <p className="text-lg font-black text-white">{school.busCount}</p>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3 text-center">
                    <p className="text-[10px] uppercase font-bold text-slate-400">Students</p>
                    <p className="text-lg font-black text-white">{school.studentCount}</p>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3 text-center">
                    <p className="text-[10px] uppercase font-bold text-slate-400">SMS Credits</p>
                    <p className="text-lg font-black text-amber-400 font-mono">
                      {school.smsBalance.toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={toppingUpId === school.id}
                    onClick={() => handleTopUpSms(school.id, 500)}
                    className="px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-bold transition active:scale-95 disabled:opacity-50"
                  >
                    {toppingUpId === school.id ? 'Adding...' : '+500 SMS'}
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/dashboard?schoolId=${school.id}`}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                      <span>Admin</span>
                    </Link>
                    <Link
                      href={`/admin/map?schoolId=${school.id}`}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Map</span>
                    </Link>
                    <Link
                      href={`/scanner?schoolId=${school.id}`}
                      className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 transition"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Scanner</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {showRegisterModal && (
        <RegisterSchoolModal
          onClose={() => setShowRegisterModal(false)}
          onSuccess={() => router.refresh()}
        />
      )}
    </div>
  );
}

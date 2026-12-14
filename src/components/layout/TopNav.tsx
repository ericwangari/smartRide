'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bus,
  LayoutDashboard,
  MapPin,
  Smartphone,
  Sparkles,
  Home,
  Building2,
  Users,
  LogOut,
  LogIn,
} from 'lucide-react';
import type { UserRole } from '@/lib/auth';

interface TopNavProps {
  schoolName?: string;
  smsBalance?: number;
  userRole?: UserRole | null;
}

export default function TopNav({
  schoolName = 'Juja Preparatory Academy',
  smsBalance,
  userRole,
}: TopNavProps) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { href: '/', label: 'Overview', icon: Home },
    { href: '/superadmin', label: 'SuperAdmin', icon: Building2 },
    { href: '/admin/dashboard', label: 'Admin Console', icon: LayoutDashboard },
    { href: '/admin/students', label: 'Students', icon: Users },
    { href: '/admin/map', label: 'Live Fleet Map', icon: MapPin },
  ];

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  return (
    <nav className="no-print sticky top-0 z-40 w-full border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-3 group shrink-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform">
            <Bus className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-black text-lg tracking-tight text-white">
                Shule<span className="text-amber-400">Ride</span>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                <Sparkles className="w-2.5 h-2.5" />
                Kenya
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block truncate max-w-[190px]">
              {schoolName}
            </p>
          </div>
        </Link>

        {/* Center Navigation Pills */}
        <div className="hidden md:flex items-center gap-1 bg-slate-900/90 p-1 rounded-2xl border border-slate-800">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-slate-800 text-amber-400 shadow-sm border border-slate-700/80'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          {typeof smsBalance === 'number' && (
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-slate-400">SMS:</span>
              <span className="font-mono font-bold text-amber-400">
                {smsBalance.toLocaleString()}
              </span>
            </div>
          )}

          {userRole ? (
            <button
              type="button"
              onClick={handleLogout}
              title={`Signed in as ${userRole}`}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs font-bold transition"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 text-xs font-bold transition"
            >
              <LogIn className="w-3.5 h-3.5 text-emerald-400" />
              <span>Sign In</span>
            </Link>
          )}

          <Link
            href="/scanner"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20 active:scale-95 transition"
          >
            <Smartphone className="w-4 h-4" />
            <span>Bus Scanner</span>
          </Link>
        </div>
      </div>

      {/* Mobile Bottom-of-Header Quick Tabs */}
      <div className="flex md:hidden items-center gap-1 px-4 pb-2.5 overflow-x-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition ${
                isActive
                  ? 'bg-slate-800 text-amber-400 border border-slate-700'
                  : 'text-slate-400 bg-slate-900/60 border border-slate-800/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

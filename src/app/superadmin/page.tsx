import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getServerSession } from '@/lib/auth';
import TopNav from '@/components/layout/TopNav';
import SuperAdminClient from './SuperAdminClient';

export const dynamic = 'force-dynamic';

export default async function SuperAdminPage() {
  const session = await getServerSession();
  if (!session || session.role !== 'SUPERADMIN') {
    redirect('/login?redirect=/superadmin');
  }

  let schools: any[] = [];
  let totalScans = 0;

  try {
    const rawSchools = await prisma.school.findMany({
      include: {
        _count: {
          select: {
            buses: true,
            students: true,
            trips: true,
          },
        },
        trips: {
          where: { status: 'ACTIVE' },
          select: { id: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    schools = rawSchools.map((s) => ({
      id: s.id,
      name: s.name,
      paybillNumber: s.paybillNumber,
      smsBalance: s.smsBalance,
      latitude: s.latitude,
      longitude: s.longitude,
      address: s.address,
      createdAt: s.createdAt.toISOString(),
      busCount: s._count.buses,
      studentCount: s._count.students,
      tripCount: s._count.trips,
      activeTripsCount: s.trips.length,
    }));

    totalScans = await prisma.scanLog.count();
  } catch (err) {
    console.error('Database error on SuperAdminPage:', err);
  }

  return (
    <div className="min-h-screen text-slate-100">
      <TopNav schoolName="Platform SuperAdmin" userRole={session.role} />
      <main className="p-4 md:p-8 max-w-7xl mx-auto">
        <SuperAdminClient schools={schools} totalScans={totalScans} />
      </main>
    </div>
  );
}

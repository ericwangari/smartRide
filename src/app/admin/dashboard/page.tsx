import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getServerSession } from '@/lib/auth';
import AdminDashboardClient from './AdminDashboardClient';
import TopNav from '@/components/layout/TopNav';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams?: { schoolId?: string };
}) {
  const session = await getServerSession();
  if (!session || (session.role !== 'SUPERADMIN' && session.role !== 'SCHOOL_ADMIN')) {
    redirect('/login?redirect=/admin/dashboard');
  }

  const activeSchoolId =
    session.role === 'SUPERADMIN'
      ? searchParams?.schoolId || 'juja-prep-academy'
      : session.schoolId!;

  let school: any = null;
  let buses: any[] = [];
  let students: any[] = [];
  let recentScans: any[] = [];
  let threeStrikeStudents: any[] = [];

  try {
    school = await prisma.school.findFirst({
      where: { id: activeSchoolId },
    });

    const [fetchedBuses, fetchedStudents, fetchedRecentScans, manualScans] =
      await Promise.all([
        prisma.bus.findMany({
          where: { schoolId: activeSchoolId },
          include: {
            _count: {
              select: { students: true },
            },
          },
          orderBy: { plateNumber: 'asc' },
        }),
        prisma.student.findMany({
          where: { schoolId: activeSchoolId },
          include: { bus: true },
          orderBy: [{ pickupStage: 'asc' }, { fullName: 'asc' }],
        }),
        prisma.scanLog.findMany({
          where: {
            trip: { schoolId: activeSchoolId },
          },
          take: 20,
          orderBy: { scannedAt: 'desc' },
          include: {
            student: true,
            trip: {
              include: { bus: true },
            },
          },
        }),
        prisma.scanLog.findMany({
          where: {
            verificationMethod: 'MANUAL_ROSTER',
            trip: { schoolId: activeSchoolId },
          },
          include: {
            student: {
              include: { bus: true },
            },
          },
          orderBy: { scannedAt: 'desc' },
        }),
      ]);

    buses = fetchedBuses;
    students = fetchedStudents;
    recentScans = fetchedRecentScans;

    const studentManualCount: Record<
      string,
      {
        count: number;
        student: any;
        lastScannedAt: Date;
      }
    > = {};

    for (const scan of manualScans) {
      if (!studentManualCount[scan.studentId]) {
        studentManualCount[scan.studentId] = {
          count: 0,
          student: scan.student,
          lastScannedAt: scan.scannedAt,
        };
      }
      studentManualCount[scan.studentId].count += 1;
    }

    threeStrikeStudents = Object.values(studentManualCount).filter(
      (item) => item.count >= 3
    );
  } catch (err) {
    console.error('Database error on AdminDashboardPage:', err);
  }

  const resolvedSchool = school || {
    id: activeSchoolId,
    name: 'School Workspace',
    smsBalance: 0,
  };

  return (
    <div className="min-h-screen text-slate-100">
      <TopNav
        schoolName={resolvedSchool.name}
        smsBalance={resolvedSchool.smsBalance}
        userRole={session.role}
      />
      <main className="p-4 md:p-8 max-w-7xl mx-auto">
        <AdminDashboardClient
          school={resolvedSchool}
          buses={buses}
          students={students}
          threeStrikeStudents={threeStrikeStudents}
          recentScans={recentScans}
        />
      </main>
    </div>
  );
}

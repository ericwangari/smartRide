import { prisma } from '@/lib/prisma';
import AdminDashboardClient from './AdminDashboardClient';
import TopNav from '@/components/layout/TopNav';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams?: { schoolId?: string };
}) {
  const requestedSchoolId = searchParams?.schoolId || 'juja-prep-academy';
  let school: any = null;
  let buses: any[] = [];
  let students: any[] = [];
  let recentScans: any[] = [];
  let threeStrikeStudents: any[] = [];

  try {
    school = await prisma.school.findFirst({
      where: { id: requestedSchoolId },
    });

    const activeSchoolId = school?.id || requestedSchoolId;

    buses = await prisma.bus.findMany({
      where: { schoolId: activeSchoolId },
      include: {
        _count: {
          select: { students: true },
        },
      },
    });

    students = await prisma.student.findMany({
      where: { schoolId: activeSchoolId },
      include: { bus: true },
      orderBy: [
        { pickupStage: 'asc' },
        { fullName: 'asc' },
      ],
    });

    recentScans = await prisma.scanLog.findMany({
      take: 20,
      orderBy: { scannedAt: 'desc' },
      include: {
        student: true,
        trip: {
          include: { bus: true },
        },
      },
    });

    const manualScans = await prisma.scanLog.findMany({
      where: {
        verificationMethod: 'MANUAL_ROSTER',
      },
      include: {
        student: {
          include: { bus: true },
        },
      },
      orderBy: { scannedAt: 'desc' },
    });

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

  const resolvedSchool = school || { name: 'Juja Preparatory Academy', smsBalance: 1450 };

  return (
    <div className="min-h-screen text-slate-100">
      <TopNav schoolName={resolvedSchool.name} smsBalance={resolvedSchool.smsBalance} />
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

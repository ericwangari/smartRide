import { prisma } from '@/lib/prisma';
import AdminDashboardClient from './AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const school = await prisma.school.findFirst({
    where: { id: 'juja-prep-academy' },
  });

  const buses = await prisma.bus.findMany({
    where: { schoolId: school?.id || 'juja-prep-academy' },
    include: {
      _count: {
        select: { students: true },
      },
    },
  });

  const students = await prisma.student.findMany({
    where: { schoolId: school?.id || 'juja-prep-academy' },
    include: { bus: true },
    orderBy: [
      { pickupStage: 'asc' },
      { fullName: 'asc' },
    ],
  });

  const recentScans = await prisma.scanLog.findMany({
    take: 20,
    orderBy: { scannedAt: 'desc' },
    include: {
      student: true,
      trip: {
        include: { bus: true },
      },
    },
  });

  // Calculate 3-Strike Students:
  // Find students who have been logged via 'MANUAL_ROSTER' 3 or more times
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

  // Group by student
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

  // Filter those with 3 or more manual strikes
  const threeStrikeStudents = Object.values(studentManualCount).filter(
    (item) => item.count >= 3
  );

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8 max-w-7xl mx-auto">
      <AdminDashboardClient
        school={school || { name: 'Juja Preparatory Academy', smsBalance: 1450 }}
        buses={buses}
        students={students}
        threeStrikeStudents={threeStrikeStudents}
        recentScans={recentScans}
      />
    </main>
  );
}

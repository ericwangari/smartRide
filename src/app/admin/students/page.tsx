import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getServerSession } from '@/lib/auth';
import TopNav from '@/components/layout/TopNav';
import StudentsClient from './StudentsClient';

export const dynamic = 'force-dynamic';

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams?: { schoolId?: string };
}) {
  const session = await getServerSession();
  if (!session || (session.role !== 'SUPERADMIN' && session.role !== 'SCHOOL_ADMIN')) {
    redirect('/login?redirect=/admin/students');
  }

  const activeSchoolId =
    session.role === 'SUPERADMIN'
      ? searchParams?.schoolId || 'juja-prep-academy'
      : session.schoolId!;

  let school: any = null;
  let buses: any[] = [];
  let students: any[] = [];

  try {
    [school, buses, students] = await Promise.all([
      prisma.school.findFirst({ where: { id: activeSchoolId } }),
      prisma.bus.findMany({
        where: { schoolId: activeSchoolId },
        orderBy: { plateNumber: 'asc' },
      }),
      prisma.student.findMany({
        where: { schoolId: activeSchoolId },
        include: { bus: true },
        orderBy: [{ pickupStage: 'asc' }, { fullName: 'asc' }],
      }),
    ]);
  } catch (err) {
    console.error('Database error on AdminStudentsPage:', err);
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
        <StudentsClient
          school={resolvedSchool}
          buses={buses}
          students={students}
        />
      </main>
    </div>
  );
}

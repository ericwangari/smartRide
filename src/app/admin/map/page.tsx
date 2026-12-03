import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getServerSession } from '@/lib/auth';
import LiveMapClient from './LiveMapClient';

export const dynamic = 'force-dynamic';

export default async function LiveMapPage({
  searchParams,
}: {
  searchParams?: { schoolId?: string };
}) {
  const session = await getServerSession();
  if (!session || (session.role !== 'SUPERADMIN' && session.role !== 'SCHOOL_ADMIN')) {
    redirect('/login?redirect=/admin/map');
  }

  const schoolId =
    session.role === 'SUPERADMIN'
      ? searchParams?.schoolId || 'juja-prep-academy'
      : session.schoolId!;

  let school: any = null;
  let buses: any[] = [];
  let students: any[] = [];
  let scanLogs: any[] = [];

  try {
    const [fetchedSchool, fetchedBuses, fetchedStudents, fetchedScanLogs] =
      await Promise.all([
        prisma.school.findFirst({ where: { id: schoolId } }),
        prisma.bus.findMany({
          where: { schoolId },
          orderBy: { plateNumber: 'asc' },
        }),
        prisma.student.findMany({
          where: { schoolId },
          orderBy: [{ pickupStage: 'asc' }, { fullName: 'asc' }],
        }),
        prisma.scanLog.findMany({
          where: {
            trip: { schoolId },
          },
          take: 50,
          orderBy: { scannedAt: 'desc' },
          include: {
            student: true,
            trip: {
              include: { bus: true },
            },
          },
        }),
      ]);

    school = fetchedSchool;
    buses = fetchedBuses;
    students = fetchedStudents;
    scanLogs = fetchedScanLogs;
  } catch (err) {
    console.error('Database error on LiveMapPage:', err);
  }

  return (
    <LiveMapClient
      schoolId={school?.id || schoolId}
      schoolName={school?.name || 'School Fleet Map'}
      schoolLat={school?.latitude ?? null}
      schoolLng={school?.longitude ?? null}
      schoolAddress={school?.address ?? null}
      buses={buses}
      students={students}
      scanLogs={scanLogs}
    />
  );
}

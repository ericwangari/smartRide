import { prisma } from '@/lib/prisma';
import LiveMapClient from './LiveMapClient';

export const dynamic = 'force-dynamic';

export default async function LiveMapPage({
  searchParams,
}: {
  searchParams?: { schoolId?: string };
}) {
  const requestedSchoolId = searchParams?.schoolId || 'juja-prep-academy';
  let school: any = null;
  let buses: any[] = [];
  let students: any[] = [];
  let scanLogs: any[] = [];

  try {
    school = await prisma.school.findFirst({
      where: { id: requestedSchoolId },
    });

    const schoolId = school?.id || requestedSchoolId;

    buses = await prisma.bus.findMany({
      where: { schoolId },
      orderBy: { plateNumber: 'asc' },
    });

    students = await prisma.student.findMany({
      where: { schoolId },
      orderBy: [{ pickupStage: 'asc' }, { fullName: 'asc' }],
    });

    scanLogs = await prisma.scanLog.findMany({
      take: 50,
      orderBy: { scannedAt: 'desc' },
      include: {
        student: true,
        trip: {
          include: { bus: true },
        },
      },
    });
  } catch (err) {
    console.error('Database error on LiveMapPage:', err);
  }

  return (
    <LiveMapClient
      schoolId={school?.id || requestedSchoolId}
      schoolName={school?.name || 'Juja Preparatory Academy'}
      buses={buses}
      students={students}
      scanLogs={scanLogs}
    />
  );
}

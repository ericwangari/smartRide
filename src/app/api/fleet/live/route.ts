import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireApiSession, resolveScopedSchoolId } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireApiSession(['SUPERADMIN', 'SCHOOL_ADMIN']);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const scoped = resolveScopedSchoolId(auth.session, searchParams.get('schoolId'));
    if (scoped.errorResponse) return scoped.errorResponse;
    if (!scoped.schoolId) {
      return NextResponse.json(
        { success: false, error: 'schoolId is required' },
        { status: 400 }
      );
    }

    const activeSchoolId = scoped.schoolId;

    const [buses, students, scanLogs] = await Promise.all([
      prisma.bus.findMany({
        where: { schoolId: activeSchoolId },
        include: {
          trips: {
            where: { status: 'ACTIVE' },
            orderBy: { startedAt: 'desc' },
            take: 1,
          },
          _count: {
            select: { students: true },
          },
        },
        orderBy: { plateNumber: 'asc' },
      }),
      prisma.student.findMany({
        where: { schoolId: activeSchoolId },
        orderBy: [{ pickupStage: 'asc' }, { fullName: 'asc' }],
      }),
      prisma.scanLog.findMany({
        where: {
          trip: { schoolId: activeSchoolId },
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

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      buses,
      students,
      scanLogs,
    });
  } catch (error) {
    console.error('Failed to fetch live fleet telemetry:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch live fleet data' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const schoolId = searchParams.get('schoolId') || 'juja-prep-academy';

    const [buses, students, scanLogs] = await Promise.all([
      prisma.bus.findMany({
        where: { schoolId },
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
        where: { schoolId },
        orderBy: [{ pickupStage: 'asc' }, { fullName: 'asc' }],
      }),
      prisma.scanLog.findMany({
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

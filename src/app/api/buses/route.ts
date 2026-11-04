import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const schoolId = searchParams.get('schoolId') || 'juja-prep-academy';

    const buses = await prisma.bus.findMany({
      where: { schoolId },
      include: {
        _count: {
          select: { students: true },
        },
        trips: {
          where: { status: 'ACTIVE' },
          orderBy: { startedAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { plateNumber: 'asc' },
    });

    return NextResponse.json({
      success: true,
      buses: buses.map((bus) => ({
        id: bus.id,
        schoolId: bus.schoolId,
        plateNumber: bus.plateNumber,
        routeName: bus.routeName,
        capacity: bus.capacity,
        assistantName: bus.assistantName,
        assistantPhone: bus.assistantPhone,
        studentCount: bus._count.students,
        activeTrip: bus.trips[0] || null,
      })),
    });
  } catch (error) {
    console.error('Failed to fetch buses:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve buses' },
      { status: 500 }
    );
  }
}

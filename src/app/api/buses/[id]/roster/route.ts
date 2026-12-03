import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireApiSession(['SUPERADMIN', 'SCHOOL_ADMIN', 'BUS_ASSISTANT']);
  if (auth.errorResponse) return auth.errorResponse;
  const { session } = auth;

  try {
    const busId = params.id;

    const bus = await prisma.bus.findUnique({
      where: { id: busId },
      include: {
        students: {
          orderBy: [{ pickupStage: 'asc' }, { fullName: 'asc' }],
        },
      },
    });

    if (!bus) {
      return NextResponse.json(
        { success: false, error: 'Bus not found' },
        { status: 404 }
      );
    }

    if (session.role !== 'SUPERADMIN' && bus.schoolId !== session.schoolId) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: cross-tenant bus access denied.' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      bus: {
        id: bus.id,
        schoolId: bus.schoolId,
        plateNumber: bus.plateNumber,
        routeName: bus.routeName,
        assistantName: bus.assistantName,
      },
      students: bus.students.map((student) => ({
        id: student.id,
        schoolId: student.schoolId,
        busId: student.busId,
        admNumber: student.admNumber,
        fullName: student.fullName,
        grade: student.grade,
        pickupStage: student.pickupStage,
        parentName: student.parentName,
        parentPhone: student.parentPhone,
        qrToken: student.qrToken,
        transportFeeStatus: student.transportFeeStatus,
        photoUrl: student.photoUrl,
      })),
    });
  } catch (error) {
    console.error('Failed to fetch bus student roster:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve roster' },
      { status: 500 }
    );
  }
}

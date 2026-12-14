import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const VALID_FEE_STATUSES = ['PAID', 'PARTIAL', 'ARREARS'] as const;

export async function PATCH(request: Request) {
  const auth = await requireApiSession(['SUPERADMIN', 'SCHOOL_ADMIN']);
  if (auth.errorResponse) return auth.errorResponse;
  const { session } = auth;

  try {
    const body = await request.json();
    const { studentIds, busId, pickupStage, transportFeeStatus } = body as {
      studentIds: string[];
      busId?: string | null;
      pickupStage?: string;
      transportFeeStatus?: string;
    };

    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Select at least one student.' },
        { status: 400 }
      );
    }

    const data: Record<string, any> = {};

    if (busId !== undefined) {
      if (busId) {
        const bus = await prisma.bus.findUnique({ where: { id: busId } });
        if (!bus) {
          return NextResponse.json({ success: false, error: 'Bus not found.' }, { status: 404 });
        }
        if (session.role !== 'SUPERADMIN' && bus.schoolId !== session.schoolId) {
          return NextResponse.json(
            { success: false, error: 'Forbidden: bus belongs to another school.' },
            { status: 403 }
          );
        }
        data.busId = busId;
      } else {
        data.busId = null;
      }
    }

    if (typeof pickupStage === 'string' && pickupStage.trim()) {
      data.pickupStage = pickupStage.trim();
    }

    if (transportFeeStatus && VALID_FEE_STATUSES.includes(transportFeeStatus as any)) {
      data.transportFeeStatus = transportFeeStatus;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { success: false, error: 'No fields selected to update.' },
        { status: 400 }
      );
    }

    const result = await prisma.student.updateMany({
      where: {
        id: { in: studentIds },
        ...(session.role !== 'SUPERADMIN' ? { schoolId: session.schoolId! } : {}),
      },
      data,
    });

    return NextResponse.json({
      success: true,
      updatedCount: result.count,
      message: `Updated ${result.count} student(s).`,
    });
  } catch (error) {
    console.error('Bulk student update failed:', error);
    return NextResponse.json(
      { success: false, error: 'Bulk update failed.' },
      { status: 500 }
    );
  }
}

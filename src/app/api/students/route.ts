import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireApiSession, resolveScopedSchoolId } from '@/lib/auth';
import { normalizeKenyanPhoneNumber } from '@/lib/sms';

export const dynamic = 'force-dynamic';

const VALID_FEE_STATUSES = ['PAID', 'PARTIAL', 'ARREARS'] as const;

export async function GET(request: Request) {
  const auth = await requireApiSession(['SUPERADMIN', 'SCHOOL_ADMIN', 'BUS_ASSISTANT']);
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

    const students = await prisma.student.findMany({
      where: { schoolId: scoped.schoolId },
      include: { bus: true },
      orderBy: [{ pickupStage: 'asc' }, { fullName: 'asc' }],
    });

    return NextResponse.json({ success: true, students });
  } catch (error) {
    console.error('Failed to fetch students:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve students' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireApiSession(['SUPERADMIN', 'SCHOOL_ADMIN']);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const {
      schoolId: requestedSchoolId,
      busId,
      admNumber,
      fullName,
      grade,
      pickupStage,
      parentName,
      parentPhone,
      transportFeeStatus = 'PAID',
      photoUrl,
    } = body;

    const scoped = resolveScopedSchoolId(auth.session, requestedSchoolId);
    if (scoped.errorResponse) return scoped.errorResponse;
    if (!scoped.schoolId) {
      return NextResponse.json(
        { success: false, error: 'schoolId is required' },
        { status: 400 }
      );
    }

    if (
      !admNumber?.trim() ||
      !fullName?.trim() ||
      !grade?.trim() ||
      !parentName?.trim() ||
      !parentPhone?.trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          error: 'Admission number, student name, grade, parent name, and phone are required.',
        },
        { status: 400 }
      );
    }

    let formattedPhone: string;
    try {
      formattedPhone = normalizeKenyanPhoneNumber(parentPhone, true);
    } catch (phoneErr: any) {
      return NextResponse.json(
        { success: false, error: phoneErr.message },
        { status: 400 }
      );
    }

    if (busId) {
      const bus = await prisma.bus.findUnique({ where: { id: busId } });
      if (!bus || bus.schoolId !== scoped.schoolId) {
        return NextResponse.json(
          { success: false, error: 'Selected bus does not belong to this school.' },
          { status: 400 }
        );
      }
    }

    const cleanAdm = admNumber.trim().toUpperCase();
    const existing = await prisma.student.findFirst({
      where: {
        schoolId: scoped.schoolId,
        admNumber: cleanAdm,
      },
    });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          error: `Student with Admission No. ${cleanAdm} already exists in this school.`,
        },
        { status: 409 }
      );
    }

    const feeStatus = VALID_FEE_STATUSES.includes(transportFeeStatus)
      ? transportFeeStatus
      : 'PAID';

    const qrToken = `QR-${cleanAdm}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    const student = await prisma.student.create({
      data: {
        schoolId: scoped.schoolId,
        busId: busId || null,
        admNumber: cleanAdm,
        fullName: fullName.trim(),
        grade: grade.trim(),
        pickupStage: pickupStage?.trim() || 'Stage 1: School Gate',
        parentName: parentName.trim(),
        parentPhone: formattedPhone,
        qrToken,
        transportFeeStatus: feeStatus,
        photoUrl: photoUrl?.trim() || null,
      },
      include: { bus: true },
    });

    return NextResponse.json({
      success: true,
      student,
      message: `${student.fullName} (${student.admNumber}) registered!`,
    });
  } catch (error) {
    console.error('Failed to register student:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to register student' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireApiSession(['SUPERADMIN', 'SCHOOL_ADMIN']);
  if (auth.errorResponse) return auth.errorResponse;
  const { session } = auth;

  try {
    const body = await request.json();
    const { studentId, transportFeeStatus, busId, pickupStage } = body;

    if (!studentId) {
      return NextResponse.json(
        { success: false, error: 'studentId is required' },
        { status: 400 }
      );
    }

    const existing = await prisma.student.findUnique({ where: { id: studentId } });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'Student not found' },
        { status: 404 }
      );
    }

    if (session.role !== 'SUPERADMIN' && existing.schoolId !== session.schoolId) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: cross-tenant student update denied.' },
        { status: 403 }
      );
    }

    const data: Record<string, any> = {};
    if (transportFeeStatus && VALID_FEE_STATUSES.includes(transportFeeStatus)) {
      data.transportFeeStatus = transportFeeStatus;
    }
    if (typeof busId === 'string') {
      if (busId) {
        const bus = await prisma.bus.findUnique({ where: { id: busId } });
        if (!bus || bus.schoolId !== existing.schoolId) {
          return NextResponse.json(
            { success: false, error: 'Selected bus does not belong to this school.' },
            { status: 400 }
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

    const updated = await prisma.student.update({
      where: { id: studentId },
      data,
      include: { bus: true },
    });

    return NextResponse.json({
      success: true,
      student: updated,
    });
  } catch (error) {
    console.error('Failed to update student:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update student' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await requireApiSession(['SUPERADMIN', 'SCHOOL_ADMIN']);
  if (auth.errorResponse) return auth.errorResponse;
  const { session } = auth;

  try {
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get('studentId');

    if (!studentId) {
      return NextResponse.json(
        { success: false, error: 'studentId is required' },
        { status: 400 }
      );
    }

    const existing = await prisma.student.findUnique({ where: { id: studentId } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Student not found' }, { status: 404 });
    }

    if (session.role !== 'SUPERADMIN' && existing.schoolId !== session.schoolId) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: cross-tenant delete denied.' },
        { status: 403 }
      );
    }

    await prisma.student.delete({ where: { id: studentId } });
    return NextResponse.json({ success: true, message: 'Student removed.' });
  } catch (error) {
    console.error('Failed to delete student:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete student' },
      { status: 500 }
    );
  }
}

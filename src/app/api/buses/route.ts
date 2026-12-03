import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireApiSession, resolveScopedSchoolId } from '@/lib/auth';
import { normalizeKenyanPhoneNumber } from '@/lib/sms';

export const dynamic = 'force-dynamic';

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

    const buses = await prisma.bus.findMany({
      where: { schoolId: scoped.schoolId },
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

export async function POST(request: Request) {
  const auth = await requireApiSession(['SUPERADMIN', 'SCHOOL_ADMIN']);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const {
      schoolId: requestedSchoolId,
      plateNumber,
      routeName,
      capacity = 33,
      assistantName,
      assistantPhone,
    } = body;

    const scoped = resolveScopedSchoolId(auth.session, requestedSchoolId);
    if (scoped.errorResponse) return scoped.errorResponse;
    if (!scoped.schoolId) {
      return NextResponse.json(
        { success: false, error: 'schoolId is required' },
        { status: 400 }
      );
    }

    if (!plateNumber?.trim() || !routeName?.trim() || !assistantName?.trim() || !assistantPhone?.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: 'Plate number, route name, conductor name, and phone are required.',
        },
        { status: 400 }
      );
    }

    const formattedPlate = plateNumber.trim().toUpperCase();
    let formattedPhone: string;
    try {
      formattedPhone = normalizeKenyanPhoneNumber(assistantPhone, true);
    } catch (phoneErr: any) {
      return NextResponse.json(
        { success: false, error: phoneErr.message },
        { status: 400 }
      );
    }

    const existing = await prisma.bus.findFirst({
      where: {
        schoolId: scoped.schoolId,
        plateNumber: formattedPlate,
      },
    });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          error: `Bus ${formattedPlate} is already registered for this school.`,
        },
        { status: 409 }
      );
    }

    const newBus = await prisma.bus.create({
      data: {
        schoolId: scoped.schoolId,
        plateNumber: formattedPlate,
        routeName: routeName.trim(),
        capacity: Number(capacity) || 33,
        assistantName: assistantName.trim(),
        assistantPhone: formattedPhone,
      },
    });

    return NextResponse.json({
      success: true,
      bus: newBus,
      message: `Bus ${newBus.plateNumber} registered on ${newBus.routeName}`,
    });
  } catch (error) {
    console.error('Failed to register bus:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to register bus' },
      { status: 500 }
    );
  }
}

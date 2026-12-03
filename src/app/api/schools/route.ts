import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireApiSession, resolveScopedSchoolId } from '@/lib/auth';
import { normalizeKenyanPhoneNumber } from '@/lib/sms';

export const dynamic = 'force-dynamic';

function slugifySchoolName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'school'}-${suffix}`;
}

export async function GET() {
  const auth = await requireApiSession(['SUPERADMIN']);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const schools = await prisma.school.findMany({
      include: {
        _count: {
          select: {
            buses: true,
            students: true,
            trips: true,
          },
        },
        trips: {
          where: { status: 'ACTIVE' },
          select: { id: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const totalScans = await prisma.scanLog.count();

    return NextResponse.json({
      success: true,
      schools: schools.map((s) => ({
        id: s.id,
        name: s.name,
        paybillNumber: s.paybillNumber,
        smsBalance: s.smsBalance,
        latitude: s.latitude,
        longitude: s.longitude,
        address: s.address,
        createdAt: s.createdAt,
        busCount: s._count.buses,
        studentCount: s._count.students,
        tripCount: s._count.trips,
        activeTripsCount: s.trips.length,
      })),
      totalScans,
    });
  } catch (error) {
    console.error('Failed to fetch schools:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve schools' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireApiSession(['SUPERADMIN']);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const {
      name,
      paybillNumber,
      smsBalance = 500,
      latitude,
      longitude,
      address,
      initialBusPlate,
      initialRouteName,
      initialAssistantName,
      initialAssistantPhone,
    } = body;

    if (!name?.trim()) {
      return NextResponse.json(
        { success: false, error: 'School name is required.' },
        { status: 400 }
      );
    }

    const hasCoords =
      typeof latitude === 'number' &&
      Number.isFinite(latitude) &&
      typeof longitude === 'number' &&
      Number.isFinite(longitude);

    const schoolId = slugifySchoolName(name.trim());

    const createdSchool = await prisma.school.create({
      data: {
        id: schoolId,
        name: name.trim(),
        paybillNumber: paybillNumber?.trim() || null,
        smsBalance: Number(smsBalance) || 500,
        latitude: hasCoords ? latitude : null,
        longitude: hasCoords ? longitude : null,
        address: address?.trim() || null,
      },
    });

    let createdBus = null;
    if (initialBusPlate?.trim() && initialRouteName?.trim()) {
      createdBus = await prisma.bus.create({
        data: {
          schoolId: createdSchool.id,
          plateNumber: initialBusPlate.trim().toUpperCase(),
          routeName: initialRouteName.trim(),
          capacity: 33,
          assistantName: initialAssistantName?.trim() || 'Bus Conductor',
          assistantPhone: initialAssistantPhone?.trim()
            ? normalizeKenyanPhoneNumber(initialAssistantPhone, true)
            : '+254700000000',
        },
      });
    }

    return NextResponse.json({
      success: true,
      school: createdSchool,
      bus: createdBus,
      message: `${createdSchool.name} onboarded successfully!`,
    });
  } catch (error: any) {
    console.error('Failed to register school:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to register school' },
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
    const { schoolId: requestedSchoolId, addSmsCredits, paybillNumber, latitude, longitude, address } = body;

    const scoped = resolveScopedSchoolId(session, requestedSchoolId);
    if (scoped.errorResponse) return scoped.errorResponse;
    if (!scoped.schoolId) {
      return NextResponse.json(
        { success: false, error: 'schoolId is required' },
        { status: 400 }
      );
    }

    const data: Record<string, any> = {};

    // Only SUPERADMIN may top up SMS credits or change Paybill
    if (session.role === 'SUPERADMIN') {
      if (typeof addSmsCredits === 'number' && addSmsCredits > 0) {
        data.smsBalance = { increment: addSmsCredits };
      }
      if (typeof paybillNumber === 'string') {
        data.paybillNumber = paybillNumber.trim() || null;
      }
    }

    if (
      typeof latitude === 'number' &&
      Number.isFinite(latitude) &&
      typeof longitude === 'number' &&
      Number.isFinite(longitude)
    ) {
      data.latitude = latitude;
      data.longitude = longitude;
    }

    if (typeof address === 'string') {
      data.address = address.trim() || null;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { success: false, error: 'No permitted fields provided for update.' },
        { status: 400 }
      );
    }

    const updated = await prisma.school.update({
      where: { id: scoped.schoolId },
      data,
    });

    return NextResponse.json({
      success: true,
      school: updated,
    });
  } catch (error) {
    console.error('Failed to update school:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update school' },
      { status: 500 }
    );
  }
}

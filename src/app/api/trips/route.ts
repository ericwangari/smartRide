import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireApiSession, resolveScopedSchoolId } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET active trip for a bus (tenant-scoped)
export async function GET(request: Request) {
  const auth = await requireApiSession(['SUPERADMIN', 'SCHOOL_ADMIN', 'BUS_ASSISTANT']);
  if (auth.errorResponse) return auth.errorResponse;
  const { session } = auth;

  try {
    const { searchParams } = new URL(request.url);
    const busId = searchParams.get('busId');

    if (!busId) {
      return NextResponse.json(
        { success: false, error: 'busId is required' },
        { status: 400 }
      );
    }

    const activeTrip = await prisma.trip.findFirst({
      where: {
        busId,
        status: 'ACTIVE',
        ...(session.role !== 'SUPERADMIN' ? { schoolId: session.schoolId! } : {}),
      },
      include: {
        bus: true,
        scanLogs: {
          include: {
            student: true,
          },
          orderBy: { scannedAt: 'desc' },
        },
      },
      orderBy: { startedAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      trip: activeTrip,
    });
  } catch (error) {
    console.error('Failed to get active trip:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST: Start a new trip (or return existing active trip)
export async function POST(request: Request) {
  const auth = await requireApiSession(['SUPERADMIN', 'SCHOOL_ADMIN', 'BUS_ASSISTANT']);
  if (auth.errorResponse) return auth.errorResponse;
  const { session } = auth;

  try {
    const body = await request.json();
    const { schoolId: requestedSchoolId, busId, tripType } = body;

    const scoped = resolveScopedSchoolId(session, requestedSchoolId);
    if (scoped.errorResponse) return scoped.errorResponse;

    if (!busId || !tripType) {
      return NextResponse.json(
        { success: false, error: 'Missing busId or tripType' },
        { status: 400 }
      );
    }

    const bus = await prisma.bus.findUnique({ where: { id: busId } });
    if (!bus) {
      return NextResponse.json({ success: false, error: 'Bus not found' }, { status: 404 });
    }

    if (session.role !== 'SUPERADMIN' && bus.schoolId !== session.schoolId) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: bus belongs to another school.' },
        { status: 403 }
      );
    }

    const existingActiveTrip = await prisma.trip.findFirst({
      where: {
        busId,
        schoolId: bus.schoolId,
        status: 'ACTIVE',
      },
      include: { bus: true },
    });

    if (existingActiveTrip) {
      return NextResponse.json({
        success: true,
        trip: existingActiveTrip,
        message: 'Resumed existing active trip',
      });
    }

    const newTrip = await prisma.trip.create({
      data: {
        schoolId: bus.schoolId,
        busId,
        tripType,
        status: 'ACTIVE',
      },
      include: { bus: true },
    });

    return NextResponse.json({
      success: true,
      trip: newTrip,
      message: 'New trip started successfully',
    });
  } catch (error) {
    console.error('Failed to start trip:', error);
    return NextResponse.json(
      { success: false, error: 'Could not start trip' },
      { status: 500 }
    );
  }
}

// PATCH: End / Complete a trip
export async function PATCH(request: Request) {
  const auth = await requireApiSession(['SUPERADMIN', 'SCHOOL_ADMIN', 'BUS_ASSISTANT']);
  if (auth.errorResponse) return auth.errorResponse;
  const { session } = auth;

  try {
    const body = await request.json();
    const { tripId } = body;

    if (!tripId) {
      return NextResponse.json(
        { success: false, error: 'tripId is required' },
        { status: 400 }
      );
    }

    const existingTrip = await prisma.trip.findUnique({ where: { id: tripId } });
    if (!existingTrip) {
      return NextResponse.json({ success: false, error: 'Trip not found' }, { status: 404 });
    }

    if (session.role !== 'SUPERADMIN' && existingTrip.schoolId !== session.schoolId) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: cross-tenant trip update denied.' },
        { status: 403 }
      );
    }

    const updatedTrip = await prisma.trip.update({
      where: { id: tripId },
      data: {
        status: 'COMPLETED',
        endedAt: new Date(),
      },
      include: { bus: true },
    });

    return NextResponse.json({
      success: true,
      trip: updatedTrip,
      message: 'Trip completed successfully',
    });
  } catch (error) {
    console.error('Failed to end trip:', error);
    return NextResponse.json(
      { success: false, error: 'Could not end trip' },
      { status: 500 }
    );
  }
}

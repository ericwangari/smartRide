import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET active trip for a bus
export async function GET(request: Request) {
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
  try {
    const body = await request.json();
    const { schoolId, busId, tripType } = body;

    if (!schoolId || !busId || !tripType) {
      return NextResponse.json(
        { success: false, error: 'Missing schoolId, busId or tripType' },
        { status: 400 }
      );
    }

    // Check if there is already an active trip for this bus
    const existingActiveTrip = await prisma.trip.findFirst({
      where: {
        busId,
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

    // Create new active trip
    const newTrip = await prisma.trip.create({
      data: {
        schoolId,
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
  try {
    const body = await request.json();
    const { tripId } = body;

    if (!tripId) {
      return NextResponse.json(
        { success: false, error: 'tripId is required' },
        { status: 400 }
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

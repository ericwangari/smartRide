import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';
import { sendParentNotification } from '@/lib/sms';
import type { VerificationMethod } from '@/lib/types';

export const dynamic = 'force-dynamic';

interface SyncScanItem {
  clientUuid: string;
  tripId: string;
  studentId: string;
  action: 'BOARDED' | 'ALIGHTED';
  verificationMethod?: VerificationMethod;
  scannedAt: string;
  gpsLat?: number | null;
  gpsLng?: number | null;
}

export async function POST(request: Request) {
  const auth = await requireApiSession(['SUPERADMIN', 'SCHOOL_ADMIN', 'BUS_ASSISTANT']);
  if (auth.errorResponse) return auth.errorResponse;
  const { session } = auth;

  try {
    const body = await request.json();
    const { scans } = body as { scans: SyncScanItem[] };

    if (!Array.isArray(scans) || scans.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No scans to sync',
        syncedUuids: [],
      });
    }

    // Deduplicate incoming batch by clientUuid
    const uniqueScansMap = new Map<string, SyncScanItem>();
    for (const scan of scans) {
      if (scan?.clientUuid && !uniqueScansMap.has(scan.clientUuid)) {
        uniqueScansMap.set(scan.clientUuid, scan);
      }
    }
    const uniqueScans = Array.from(uniqueScansMap.values());

    const clientUuids = uniqueScans.map((s) => s.clientUuid);
    const tripIds = Array.from(new Set(uniqueScans.map((s) => s.tripId)));
    const studentIds = Array.from(new Set(uniqueScans.map((s) => s.studentId)));

    // 1. Batch-fetch existing logs, trips, and students in 3 parallel queries (tenant-scoped)
    const tenantFilter =
      session.role === 'SUPERADMIN' ? {} : { schoolId: session.schoolId! };

    const [existingLogs, trips, students] = await Promise.all([
      prisma.scanLog.findMany({
        where: { clientUuid: { in: clientUuids } },
        select: { clientUuid: true },
      }),
      prisma.trip.findMany({
        where: { id: { in: tripIds }, ...tenantFilter },
        include: { bus: true },
      }),
      prisma.student.findMany({
        where: { id: { in: studentIds }, ...tenantFilter },
      }),
    ]);

    const existingUuidSet = new Set(
      existingLogs.map((l) => l.clientUuid).filter((u): u is string => Boolean(u))
    );
    const tripMap = new Map(trips.map((t) => [t.id, t]));
    const studentMap = new Map(students.map((s) => [s.id, s]));

    const syncedUuids: string[] = [];
    const dispatchResults: Array<{
      clientUuid: string;
      studentName: string;
      parentPhone: string;
      verificationMethod: string;
      smsStatus: string;
      deduplicated?: boolean;
    }> = [];

    for (const scan of uniqueScans) {
      // Idempotency check: already synced in a previous request
      if (existingUuidSet.has(scan.clientUuid)) {
        syncedUuids.push(scan.clientUuid);
        dispatchResults.push({
          clientUuid: scan.clientUuid,
          studentName: studentMap.get(scan.studentId)?.fullName || 'Unknown',
          parentPhone: studentMap.get(scan.studentId)?.parentPhone || '',
          verificationMethod: scan.verificationMethod || 'QR_SCAN',
          smsStatus: 'ALREADY_SYNCED',
          deduplicated: true,
        });
        continue;
      }

      const trip = tripMap.get(scan.tripId);
      const student = studentMap.get(scan.studentId);

      // Enforce tenant integrity: both trip and student must exist and belong to the same school
      if (!trip || !student || trip.schoolId !== student.schoolId) {
        console.warn(
          `Skipping unauthorized or invalid scan: clientUuid=${scan.clientUuid}, trip=${scan.tripId}, student=${scan.studentId}`
        );
        continue;
      }

      const method: VerificationMethod = scan.verificationMethod || 'QR_SCAN';
      const hasValidGps =
        typeof scan.gpsLat === 'number' &&
        Number.isFinite(scan.gpsLat) &&
        typeof scan.gpsLng === 'number' &&
        Number.isFinite(scan.gpsLng);

      // 2. Atomically reserve 1 SMS credit BEFORE sending
      const reserved = await prisma.school.updateMany({
        where: {
          id: trip.schoolId,
          smsBalance: { gte: 1 },
        },
        data: {
          smsBalance: { decrement: 1 },
        },
      });

      let smsStatus: 'SENT' | 'FAILED' = 'FAILED';
      let smsMessage = 'Skipped: Insufficient school SMS credits.';

      if (reserved.count > 0) {
        const smsResult = await sendParentNotification({
          studentName: student.fullName,
          admNumber: student.admNumber,
          parentPhone: student.parentPhone,
          parentName: student.parentName,
          action: scan.action,
          verificationMethod: method,
          busPlate: trip.bus.plateNumber,
          routeName: trip.bus.routeName,
          locationName: hasValidGps
            ? `GPS [${scan.gpsLat!.toFixed(3)}, ${scan.gpsLng!.toFixed(3)}]`
            : undefined,
          timestamp: new Date(scan.scannedAt),
        });

        smsMessage = smsResult.formattedText;

        if (smsResult.success) {
          smsStatus = 'SENT';
        } else {
          // Refund the reserved credit if the SMS gateway failed to accept the message
          await prisma.school.update({
            where: { id: trip.schoolId },
            data: { smsBalance: { increment: 1 } },
          });
          smsStatus = 'FAILED';
        }
      }

      try {
        await prisma.scanLog.create({
          data: {
            clientUuid: scan.clientUuid,
            tripId: trip.id,
            studentId: student.id,
            action: scan.action,
            verificationMethod: method,
            scannedAt: new Date(scan.scannedAt),
            gpsLat: hasValidGps ? scan.gpsLat : null,
            gpsLng: hasValidGps ? scan.gpsLng : null,
            smsSentStatus: smsStatus,
            smsMessage,
          },
        });

        syncedUuids.push(scan.clientUuid);
        dispatchResults.push({
          clientUuid: scan.clientUuid,
          studentName: student.fullName,
          parentPhone: student.parentPhone,
          verificationMethod: method,
          smsStatus,
        });
      } catch (createErr: any) {
        // Handle race-condition duplicate clientUuid (Prisma P2002 unique constraint)
        if (createErr?.code === 'P2002') {
          syncedUuids.push(scan.clientUuid);
        } else {
          console.error(`Failed to persist scan ${scan.clientUuid}:`, createErr);
        }
      }
    }

    return NextResponse.json({
      success: true,
      syncedUuids,
      syncedCount: syncedUuids.length,
      dispatches: dispatchResults,
    });
  } catch (error) {
    console.error('Batch scan sync error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process sync batch' },
      { status: 500 }
    );
  }
}

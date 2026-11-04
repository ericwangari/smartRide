import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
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

    const syncedUuids: string[] = [];
    const dispatchResults: Array<{
      clientUuid: string;
      studentName: string;
      parentPhone: string;
      verificationMethod: string;
      smsStatus: string;
    }> = [];

    for (const scan of scans) {
      try {
        const trip = await prisma.trip.findUnique({
          where: { id: scan.tripId },
          include: { bus: true, school: true },
        });

        const student = await prisma.student.findUnique({
          where: { id: scan.studentId },
        });

        if (!trip || !student) {
          console.warn(`Skipping invalid scan record: trip=${scan.tripId}, student=${scan.studentId}`);
          continue;
        }

        const method: VerificationMethod = scan.verificationMethod || 'QR_SCAN';

        // Send parent notification via Kenyan SMS engine
        const smsResult = await sendParentNotification({
          studentName: student.fullName,
          admNumber: student.admNumber,
          parentPhone: student.parentPhone,
          parentName: student.parentName,
          action: scan.action,
          verificationMethod: method,
          busPlate: trip.bus.plateNumber,
          routeName: trip.bus.routeName,
          locationName: scan.gpsLat && scan.gpsLng ? `GPS [${scan.gpsLat.toFixed(3)}, ${scan.gpsLng.toFixed(3)}]` : undefined,
          timestamp: new Date(scan.scannedAt),
        });

        // Save scan log to database with verification_method
        await prisma.scanLog.create({
          data: {
            tripId: trip.id,
            studentId: student.id,
            action: scan.action,
            verificationMethod: method,
            scannedAt: new Date(scan.scannedAt),
            gpsLat: scan.gpsLat || null,
            gpsLng: scan.gpsLng || null,
            smsSentStatus: smsResult.success ? 'SENT' : 'FAILED',
            smsMessage: smsResult.formattedText,
          },
        });

        // Decrement tenant SMS balance if sent
        if (smsResult.success && trip.school.smsBalance > 0) {
          await prisma.school.update({
            where: { id: trip.schoolId },
            data: { smsBalance: { decrement: 1 } },
          });
        }

        syncedUuids.push(scan.clientUuid);
        dispatchResults.push({
          clientUuid: scan.clientUuid,
          studentName: student.fullName,
          parentPhone: student.parentPhone,
          verificationMethod: method,
          smsStatus: smsResult.success ? 'SENT' : 'FAILED',
        });
      } catch (scanErr) {
        console.error(`Failed to process individual scan: ${scan.clientUuid}`, scanErr);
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

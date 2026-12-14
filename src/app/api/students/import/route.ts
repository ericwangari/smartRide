import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireApiSession, resolveScopedSchoolId } from '@/lib/auth';
import { normalizeKenyanPhoneNumber } from '@/lib/sms';

export const dynamic = 'force-dynamic';

const VALID_FEE_STATUSES = ['PAID', 'PARTIAL', 'ARREARS'] as const;

interface CsvStudentRow {
  admNumber: string;
  fullName: string;
  grade: string;
  pickupStage?: string;
  parentName: string;
  parentPhone: string;
  busPlate?: string;
  busId?: string | null;
  transportFeeStatus?: string;
}

export async function POST(request: Request) {
  const auth = await requireApiSession(['SUPERADMIN', 'SCHOOL_ADMIN']);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const { schoolId: requestedSchoolId, rows } = body as {
      schoolId?: string;
      rows: CsvStudentRow[];
    };

    const scoped = resolveScopedSchoolId(auth.session, requestedSchoolId);
    if (scoped.errorResponse) return scoped.errorResponse;
    if (!scoped.schoolId) {
      return NextResponse.json(
        { success: false, error: 'schoolId is required' },
        { status: 400 }
      );
    }

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No student rows provided for import.' },
        { status: 400 }
      );
    }

    const schoolId = scoped.schoolId;

    // Fetch existing buses and existing admission numbers for this school in parallel
    const [buses, existingStudents] = await Promise.all([
      prisma.bus.findMany({ where: { schoolId } }),
      prisma.student.findMany({
        where: { schoolId },
        select: { admNumber: true },
      }),
    ]);

    const busByPlate = new Map(
      buses.map((b) => [b.plateNumber.replace(/\s+/g, '').toUpperCase(), b.id])
    );
    const busIdSet = new Set(buses.map((b) => b.id));
    const existingAdmSet = new Set(
      existingStudents.map((s) => s.admNumber.toUpperCase())
    );

    let importedCount = 0;
    let skippedCount = 0;
    const errors: Array<{ row: number; admNumber?: string; reason: string }> = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 1;

      const admNumber = row.admNumber?.trim().toUpperCase();
      const fullName = row.fullName?.trim();
      const grade = row.grade?.trim();
      const parentName = row.parentName?.trim();
      const rawPhone = row.parentPhone?.trim();

      if (!admNumber || !fullName || !grade || !parentName || !rawPhone) {
        errors.push({
          row: rowNum,
          admNumber,
          reason: 'Missing required field (admNumber, fullName, grade, parentName, or parentPhone).',
        });
        continue;
      }

      if (existingAdmSet.has(admNumber)) {
        skippedCount++;
        continue;
      }

      let formattedPhone: string;
      try {
        formattedPhone = normalizeKenyanPhoneNumber(rawPhone, true);
      } catch (err: any) {
        errors.push({
          row: rowNum,
          admNumber,
          reason: err.message || 'Invalid Kenyan phone number.',
        });
        continue;
      }

      // Resolve bus by explicit busId or by plate number (e.g. "KDD 450Y" or "KDD450Y")
      let resolvedBusId: string | null = null;
      if (row.busId && busIdSet.has(row.busId)) {
        resolvedBusId = row.busId;
      } else if (row.busPlate?.trim()) {
        const normalizedPlate = row.busPlate.replace(/\s+/g, '').toUpperCase();
        resolvedBusId = busByPlate.get(normalizedPlate) || null;
      }

      const rawFee = row.transportFeeStatus?.trim().toUpperCase() || 'PAID';
      const feeStatus = VALID_FEE_STATUSES.includes(rawFee as any) ? rawFee : 'PAID';
      const qrToken = `QR-${admNumber}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

      try {
        await prisma.student.create({
          data: {
            schoolId,
            busId: resolvedBusId,
            admNumber,
            fullName,
            grade,
            pickupStage: row.pickupStage?.trim() || 'Stage 1: School Gate',
            parentName,
            parentPhone: formattedPhone,
            qrToken,
            transportFeeStatus: feeStatus,
          },
        });
        existingAdmSet.add(admNumber);
        importedCount++;
      } catch (err: any) {
        errors.push({
          row: rowNum,
          admNumber,
          reason: err?.message || 'Database insert failed.',
        });
      }
    }

    return NextResponse.json({
      success: true,
      importedCount,
      skippedCount,
      errorCount: errors.length,
      errors,
      message: `Imported ${importedCount} student(s)${
        skippedCount > 0 ? `, skipped ${skippedCount} duplicate(s)` : ''
      }${errors.length > 0 ? `, ${errors.length} error(s)` : ''}.`,
    });
  } catch (error) {
    console.error('CSV student import failed:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process CSV import' },
      { status: 500 }
    );
  }
}

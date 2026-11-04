import Dexie, { type Table } from 'dexie';
import type { TransportFeeStatus, ScanAction, VerificationMethod } from './types';

export interface OfflineStudent {
  id: string;
  schoolId: string;
  busId?: string | null;
  admNumber: string;
  fullName: string;
  grade: string;
  pickupStage: string;
  parentName: string;
  parentPhone: string;
  qrToken: string;
  transportFeeStatus: TransportFeeStatus;
  photoUrl?: string | null;
}

export interface OfflineScanLog {
  id?: number; // Auto-incremented local ID
  clientUuid: string;
  tripId: string;
  studentId: string;
  studentName: string;
  admNumber: string;
  action: ScanAction;
  verificationMethod: VerificationMethod;
  scannedAt: string; // ISO string
  gpsLat?: number | null;
  gpsLng?: number | null;
  syncStatus: 'QUEUED' | 'SYNCED' | 'FAILED';
  syncedAt?: string | null;
  errorMessage?: string | null;
}

export interface OfflineActiveTrip {
  id: string;
  schoolId: string;
  busId: string;
  busPlate: string;
  routeName: string;
  tripType: string;
  startedAt: string;
}

export class ShuleRideOfflineDatabase extends Dexie {
  students!: Table<OfflineStudent, string>;
  scanQueue!: Table<OfflineScanLog, number>;
  activeTrip!: Table<OfflineActiveTrip, string>;

  constructor() {
    super('ShuleRideOfflineDB');
    this.version(2).stores({
      students: 'id, admNumber, qrToken, busId, schoolId, pickupStage',
      scanQueue: '++id, clientUuid, tripId, studentId, syncStatus, scannedAt, verificationMethod',
      activeTrip: 'id, busId',
    });
  }
}

export const offlineDb = new ShuleRideOfflineDatabase();

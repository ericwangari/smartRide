// Domain Types for ShuleRide

export type TransportFeeStatus = 'PAID' | 'PARTIAL' | 'ARREARS';

export type TripType =
  | 'MORNING_PICKUP'
  | 'MORNING_SCHOOL_ARRIVAL'
  | 'EVENING_BOARDING'
  | 'EVENING_DROPOFF';

export type TripStatus = 'ACTIVE' | 'COMPLETED';

export type ScanAction = 'BOARDED' | 'ALIGHTED';

export type VerificationMethod = 'QR_SCAN' | 'NFC_TAP' | 'MANUAL_ROSTER';

export type SmsSentStatus = 'PENDING' | 'SENT' | 'FAILED';

export interface School {
  id: string;
  name: string;
  paybillNumber?: string | null;
  smsBalance: number;
  latitude?: number | null;
  longitude?: number | null;
  address?: string | null;
  createdAt: Date;
}

export interface Bus {
  id: string;
  schoolId: string;
  plateNumber: string;
  routeName: string;
  capacity: number;
  assistantName: string;
  assistantPhone: string;
  createdAt: Date;
}

export interface Student {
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
  createdAt: Date;
}

export interface Trip {
  id: string;
  schoolId: string;
  busId: string;
  tripType: TripType;
  status: TripStatus;
  startedAt: Date;
  endedAt?: Date | null;
}

export interface ScanLog {
  id: string;
  clientUuid?: string | null;
  tripId: string;
  studentId: string;
  action: ScanAction;
  verificationMethod: VerificationMethod;
  scannedAt: Date;
  gpsLat?: number | null;
  gpsLng?: number | null;
  smsSentStatus: SmsSentStatus;
  smsMessage?: string | null;
}

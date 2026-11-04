/**
 * ShuleRide Automated Parent Notification Engine
 * Formats and dispatches SMS/WhatsApp alerts to Kenyan parent phone numbers (+254...)
 */

import type { VerificationMethod } from './types';

export interface NotificationPayload {
  studentName: string;
  admNumber: string;
  parentPhone: string;
  parentName: string;
  action: 'BOARDED' | 'ALIGHTED';
  verificationMethod?: VerificationMethod;
  busPlate: string;
  routeName: string;
  locationName?: string;
  timestamp?: Date;
}

export interface SmsDispatchResult {
  success: boolean;
  messageId?: string;
  recipient: string;
  formattedText: string;
  error?: string;
}

/**
 * Normalizes Kenyan phone numbers to E.164 international format (+254...)
 * Handles 07xx, 01xx (Safaricom/Airtel new prefixes), 2547xx, +2547xx
 */
export function normalizeKenyanPhoneNumber(phone: string): string {
  const cleaned = phone.trim().replace(/[\s\-\(\)]/g, '');

  if (cleaned.startsWith('+254')) {
    return cleaned;
  }
  if (cleaned.startsWith('254')) {
    return `+${cleaned}`;
  }
  if (cleaned.startsWith('07') || cleaned.startsWith('01')) {
    return `+254${cleaned.slice(1)}`;
  }
  return cleaned;
}

/**
 * Composes standard parent SMS alert according to Kenyan MoE/Transport safety norms
 * If logged manually, appends gentle reminder about carrying smart card tag
 */
export function formatParentSms(payload: NotificationPayload): string {
  const time = (payload.timestamp || new Date()).toLocaleTimeString('en-KE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const verb = payload.action === 'BOARDED' ? 'safely BOARDED' : 'safely ALIGHTED from';
  const loc = payload.locationName ? ` near ${payload.locationName}` : '';

  let message = `ShuleRide Alert: Dear ${payload.parentName}, your child ${payload.studentName} (Adm: ${payload.admNumber}) has ${verb} School Bus ${payload.busPlate} at ${time}${loc}. Safe journey!`;

  if (payload.verificationMethod === 'MANUAL_ROSTER') {
    message += ` (Note: Logged manually by conductor - please ensure student carries their Smart Tag tomorrow)`;
  }

  return message;
}

/**
 * Dispatch SMS Notification (integrates Africa's Talking / mock sandbox)
 */
export async function sendParentNotification(
  payload: NotificationPayload
): Promise<SmsDispatchResult> {
  const formattedPhone = normalizeKenyanPhoneNumber(payload.parentPhone);
  const textMessage = formatParentSms(payload);

  console.log('----------------------------------------------------');
  console.log(`📨 [SMS DISPATCH ENGINE] Sending SMS to ${formattedPhone}`);
  console.log(`📄 Message: "${textMessage}"`);
  console.log('----------------------------------------------------');

  // Simulated provider latency
  await new Promise((resolve) => setTimeout(resolve, 80));

  return {
    success: true,
    messageId: `AT-MSG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    recipient: formattedPhone,
    formattedText: textMessage,
  };
}

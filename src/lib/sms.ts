/**
 * ShuleRide Automated Parent Notification Engine
 * Integrates with Africa's Talking SMS REST API and validates Kenyan E.164 phone numbers (+2547... / +2541...)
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

const KENYAN_E164_REGEX = /^\+254(7|1)\d{8}$/;

/**
 * Validates whether a phone number is a valid Kenyan mobile number in E.164 format (+2547XXXXXXXX or +2541XXXXXXXX).
 */
export function isValidKenyanPhoneNumber(phone: string): boolean {
  return KENYAN_E164_REGEX.test(phone);
}

/**
 * Normalizes Kenyan phone numbers to E.164 international format (+254...)
 * Handles 07xx, 01xx, 2547xx, +2547xx. Returns normalized string or throws if invalid when strict=true.
 */
export function normalizeKenyanPhoneNumber(phone: string, strict = false): string {
  const cleaned = phone.trim().replace(/[\s\-\(\)]/g, '');

  let normalized = cleaned;
  if (cleaned.startsWith('07') || cleaned.startsWith('01')) {
    normalized = `+254${cleaned.slice(1)}`;
  } else if (cleaned.startsWith('254')) {
    normalized = `+${cleaned}`;
  }

  if (strict && !KENYAN_E164_REGEX.test(normalized)) {
    throw new Error(`Invalid Kenyan phone number: "${phone}". Expected +2547XXXXXXXX or +2541XXXXXXXX.`);
  }

  return normalized;
}

/**
 * Composes standard parent SMS alert according to Kenyan MoE/Transport safety norms.
 */
export function formatParentSms(payload: NotificationPayload): string {
  const time = (payload.timestamp || new Date()).toLocaleTimeString('en-KE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Africa/Nairobi',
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
 * Dispatches a real SMS via Africa's Talking REST API.
 * Fails honestly (success: false) if credentials are missing/placeholder, phone is invalid, or API rejects.
 */
export async function sendParentNotification(
  payload: NotificationPayload
): Promise<SmsDispatchResult> {
  const formattedPhone = normalizeKenyanPhoneNumber(payload.parentPhone);
  const textMessage = formatParentSms(payload);

  if (!isValidKenyanPhoneNumber(formattedPhone)) {
    return {
      success: false,
      recipient: formattedPhone,
      formattedText: textMessage,
      error: `Invalid Kenyan phone number: ${formattedPhone}`,
    };
  }

  const username = process.env.AFRICASTALKING_USERNAME?.trim();
  const apiKey = process.env.AFRICASTALKING_API_KEY?.trim();
  const senderId = process.env.AFRICASTALKING_SENDER_ID?.trim();

  if (!username || !apiKey || apiKey === 'atsk_sample_key') {
    return {
      success: false,
      recipient: formattedPhone,
      formattedText: textMessage,
      error: 'Africa\'s Talking API credentials are not configured.',
    };
  }

  const endpoint =
    username === 'sandbox'
      ? 'https://api.sandbox.africastalking.com/version1/messaging'
      : 'https://api.africastalking.com/version1/messaging';

  const formParams = new URLSearchParams({
    username,
    to: formattedPhone,
    message: textMessage,
  });
  if (senderId && username !== 'sandbox') {
    formParams.set('from', senderId);
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
        apiKey,
      },
      body: formParams.toString(),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const data = await response.json().catch(() => null);
    const recipientEntry = data?.SMSMessageData?.Recipients?.[0];

    if (!response.ok || !recipientEntry) {
      return {
        success: false,
        recipient: formattedPhone,
        formattedText: textMessage,
        error: `Africa's Talking HTTP ${response.status}: ${JSON.stringify(data)}`,
      };
    }

    // Africa's Talking statusCode 100/101/102 indicate Sent/Queued/Success
    const isAccepted =
      recipientEntry.status === 'Success' ||
      recipientEntry.statusCode === 100 ||
      recipientEntry.statusCode === 101 ||
      recipientEntry.statusCode === 102;

    if (!isAccepted) {
      return {
        success: false,
        recipient: formattedPhone,
        formattedText: textMessage,
        error: `Gateway rejected (${recipientEntry.statusCode}): ${recipientEntry.status}`,
      };
    }

    return {
      success: true,
      messageId: recipientEntry.messageId,
      recipient: formattedPhone,
      formattedText: textMessage,
    };
  } catch (err: any) {
    return {
      success: false,
      recipient: formattedPhone,
      formattedText: textMessage,
      error: err?.message || 'Network error calling Africa\'s Talking',
    };
  }
}

import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export type UserRole = 'SUPERADMIN' | 'SCHOOL_ADMIN' | 'BUS_ASSISTANT';

export interface SessionPayload {
  userId: string;
  name: string;
  role: UserRole;
  schoolId: string | null; // null only for SUPERADMIN platform-wide view
  exp: number;
}

export const SESSION_COOKIE_NAME = 'shuleride_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.DATABASE_URL ||
    'shuleride-local-dev-secret-change-in-prod'
  );
}

export function signSessionToken(
  payload: Omit<SessionPayload, 'exp'>,
  ttlSeconds = SESSION_TTL_SECONDS
): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token || !token.includes('.')) return null;

  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionPayload | null> {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    return verifySessionToken(token);
  } catch {
    return null;
  }
}

export async function requireApiSession(allowedRoles?: UserRole[]): Promise<
  | { session: SessionPayload; errorResponse: null }
  | { session: null; errorResponse: NextResponse }
> {
  const session = await getServerSession();
  if (!session) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { success: false, error: 'Authentication required. Please sign in.' },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { success: false, error: 'Forbidden: insufficient permissions for this action.' },
        { status: 403 }
      ),
    };
  }

  return { session, errorResponse: null };
}

/**
 * Enforces strict multi-tenant isolation:
 * - SUPERADMIN may scope to any requested schoolId (or fallback).
 * - SCHOOL_ADMIN & BUS_ASSISTANT are locked to their session.schoolId; passing another schoolId returns 403.
 */
export function resolveScopedSchoolId(
  session: SessionPayload,
  requestedSchoolId?: string | null
): { schoolId: string | null; errorResponse: NextResponse | null } {
  if (session.role === 'SUPERADMIN') {
    return {
      schoolId: requestedSchoolId || session.schoolId || null,
      errorResponse: null,
    };
  }

  if (!session.schoolId) {
    return {
      schoolId: null,
      errorResponse: NextResponse.json(
        { success: false, error: 'Account is not bound to a school tenant.' },
        { status: 403 }
      ),
    };
  }

  if (requestedSchoolId && requestedSchoolId !== session.schoolId) {
    return {
      schoolId: null,
      errorResponse: NextResponse.json(
        { success: false, error: 'Forbidden: cross-tenant access denied.' },
        { status: 403 }
      ),
    };
  }

  return { schoolId: session.schoolId, errorResponse: null };
}

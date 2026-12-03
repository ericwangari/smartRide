import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  type UserRole,
} from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { role, schoolId, password, name } = body as {
      role?: UserRole;
      schoolId?: string;
      password?: string;
      name?: string;
    };

    if (!role || !password) {
      return NextResponse.json(
        { success: false, error: 'Role and password are required.' },
        { status: 400 }
      );
    }

    const expectedPasswords: Record<UserRole, string> = {
      SUPERADMIN: process.env.SUPERADMIN_PASSWORD || 'superadmin123',
      SCHOOL_ADMIN: process.env.SCHOOL_ADMIN_PASSWORD || 'admin123',
      BUS_ASSISTANT: process.env.BUS_ASSISTANT_PASSWORD || 'conductor123',
    };

    if (!expectedPasswords[role] || password !== expectedPasswords[role]) {
      return NextResponse.json(
        { success: false, error: 'Invalid credentials.' },
        { status: 401 }
      );
    }

    let boundSchoolId: string | null = null;
    let displayName = name?.trim() || 'ShuleRide User';

    if (role === 'SUPERADMIN') {
      boundSchoolId = null;
      displayName = name?.trim() || 'Platform SuperAdmin';
    } else {
      const targetSchoolId = schoolId?.trim() || 'juja-prep-academy';
      const school = await prisma.school.findUnique({
        where: { id: targetSchoolId },
        select: { id: true, name: true },
      });

      if (!school) {
        return NextResponse.json(
          { success: false, error: `School tenant "${targetSchoolId}" not found.` },
          { status: 404 }
        );
      }

      boundSchoolId = school.id;
      displayName =
        name?.trim() ||
        (role === 'SCHOOL_ADMIN' ? `${school.name} Admin` : `${school.name} Conductor`);
    }

    const token = signSessionToken({
      userId: `${role.toLowerCase()}-${boundSchoolId || 'platform'}`,
      name: displayName,
      role,
      schoolId: boundSchoolId,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        role,
        schoolId: boundSchoolId,
        name: displayName,
      },
    });

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, error: 'Authentication failed.' },
      { status: 500 }
    );
  }
}

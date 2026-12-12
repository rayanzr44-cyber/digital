import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  ALL_PERMISSIONS,
  ASSIGNABLE_ROLES,
  PERMISSION_GROUPS,
  normalizePermissionList,
} from '@/lib/permissions';
import { getAllRolePermissionsFromDb } from '@/lib/rolePermissionsStore';
import { requireStaffRole } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

const CONFIGURABLE_ROLES = ASSIGNABLE_ROLES;
const ALL_STAFF_ROLES = ['OWNER', ...ASSIGNABLE_ROLES];

export async function GET(request) {
  try {
    const { errorResponse } = await requireStaffRole(ALL_STAFF_ROLES, request);
    if (errorResponse) {
      return errorResponse;
    }

    const roles = await getAllRolePermissionsFromDb();
    return NextResponse.json({
      roles,
      permissionGroups: PERMISSION_GROUPS,
      allPermissions: ALL_PERMISSIONS,
    });
  } catch (error) {
    console.error('Error fetching role permissions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch role permissions' },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const { errorResponse } = await requireStaffRole('OWNER', request);
    if (errorResponse) {
      return errorResponse;
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON request body' },
        { status: 400 }
      );
    }

    const updates = [];

    if (body?.roles && typeof body.roles === 'object') {
      for (const roleKey of CONFIGURABLE_ROLES) {
        if (body.roles[roleKey] !== undefined) {
          if (!Array.isArray(body.roles[roleKey])) {
            return NextResponse.json(
              { error: `Permissions for ${roleKey} must be an array` },
              { status: 400 }
            );
          }
          updates.push({
            role: roleKey,
            permissions: normalizePermissionList(body.roles[roleKey]),
          });
        }
      }
    } else if (body?.role) {
      if (!CONFIGURABLE_ROLES.includes(body.role)) {
        return NextResponse.json(
          {
            error: `Only ${CONFIGURABLE_ROLES.join(', ')} role permissions can be customized`,
          },
          { status: 400 }
        );
      }
      if (!Array.isArray(body.permissions)) {
        return NextResponse.json(
          { error: 'permissions must be an array' },
          { status: 400 }
        );
      }
      updates.push({
        role: body.role,
        permissions: normalizePermissionList(body.permissions),
      });
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { error: 'No valid role permission updates provided' },
        { status: 400 }
      );
    }

    await prisma.$transaction(
      updates.map((item) =>
        prisma.rolePermission.upsert({
          where: { role: item.role },
          update: { permissions: JSON.stringify(item.permissions) },
          create: {
            role: item.role,
            permissions: JSON.stringify(item.permissions),
          },
        })
      )
    );

    const updatedRoles = await getAllRolePermissionsFromDb();
    return NextResponse.json({
      roles: updatedRoles,
      permissionGroups: PERMISSION_GROUPS,
      allPermissions: ALL_PERMISSIONS,
    });
  } catch (error) {
    console.error('Error updating role permissions:', error);
    return NextResponse.json(
      { error: 'Failed to update role permissions' },
      { status: 500 }
    );
  }
}

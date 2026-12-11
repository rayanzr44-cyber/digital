import prisma from './prisma';
import {
  ALL_PERMISSIONS,
  ROLE_PERMISSIONS,
  getRolePermissions,
  normalizePermissionList,
} from './permissions';

/**
 * Loads live permissions for a role from the SQL database, falling back to defaults.
 */
export async function getRolePermissionsFromDb(role) {
  if (!role || typeof role !== 'string') {
    return [];
  }
  if (role === 'OWNER') {
    return [...ALL_PERMISSIONS];
  }

  try {
    const record = await prisma.rolePermission.findUnique({
      where: { role },
    });
    if (record) {
      return normalizePermissionList(record.permissions);
    }
  } catch {
    // Fall back to defaults if table is empty or unavailable
  }

  return getRolePermissions(role);
}

/**
 * Loads the permission map for all system roles from the SQL database.
 */
export async function getAllRolePermissionsFromDb() {
  const result = {
    OWNER: [...ALL_PERMISSIONS],
    CO_OWNER: [...ROLE_PERMISSIONS.CO_OWNER],
    CATALOG_MANAGER: [...ROLE_PERMISSIONS.CATALOG_MANAGER],
    EMPLOYEE: [...ROLE_PERMISSIONS.EMPLOYEE],
  };

  try {
    const records = await prisma.rolePermission.findMany();
    for (const record of records) {
      if (record.role === 'OWNER') continue;
      if (
        record.role === 'CO_OWNER' ||
        record.role === 'CATALOG_MANAGER' ||
        record.role === 'EMPLOYEE'
      ) {
        result[record.role] = normalizePermissionList(record.permissions);
      }
    }
  } catch {
    // Fall back to defaults
  }

  return result;
}

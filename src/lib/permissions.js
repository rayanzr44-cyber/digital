export const PERMISSIONS = {
  VIEW_DASHBOARD: 'VIEW_DASHBOARD',
  VIEW_CATEGORIES: 'VIEW_CATEGORIES',
  MANAGE_CATEGORIES: 'MANAGE_CATEGORIES',
  VIEW_PRODUCTS: 'VIEW_PRODUCTS',
  MANAGE_PRODUCTS: 'MANAGE_PRODUCTS',
  VIEW_ORDERS: 'VIEW_ORDERS',
  MANAGE_ORDERS: 'MANAGE_ORDERS',
  VIEW_SETTINGS: 'VIEW_SETTINGS',
  MANAGE_SETTINGS: 'MANAGE_SETTINGS',
  MANAGE_USERS: 'MANAGE_USERS',
};

export const ALL_PERMISSIONS = Object.values(PERMISSIONS);

export const PERMISSION_GROUPS = [
  {
    key: 'dashboard',
    permissions: [PERMISSIONS.VIEW_DASHBOARD],
  },
  {
    key: 'categories',
    permissions: [PERMISSIONS.VIEW_CATEGORIES, PERMISSIONS.MANAGE_CATEGORIES],
  },
  {
    key: 'products',
    permissions: [PERMISSIONS.VIEW_PRODUCTS, PERMISSIONS.MANAGE_PRODUCTS],
  },
  {
    key: 'orders',
    permissions: [PERMISSIONS.VIEW_ORDERS, PERMISSIONS.MANAGE_ORDERS],
  },
  {
    key: 'settings',
    permissions: [PERMISSIONS.VIEW_SETTINGS, PERMISSIONS.MANAGE_SETTINGS],
  },
  {
    key: 'users',
    permissions: [PERMISSIONS.MANAGE_USERS],
  },
];

export const ASSIGNABLE_ROLES = ['CO_OWNER', 'CATALOG_MANAGER', 'EMPLOYEE'];

export const ROLE_LABELS = {
  OWNER: 'Owner (Full Access)',
  CO_OWNER: 'Store Manager / Co-Owner',
  CATALOG_MANAGER: 'Catalog Manager',
  EMPLOYEE: 'Staff Employee',
};

export const ROLE_PERMISSIONS = {
  OWNER: [...ALL_PERMISSIONS],
  CO_OWNER: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_CATEGORIES,
    PERMISSIONS.MANAGE_CATEGORIES,
    PERMISSIONS.VIEW_PRODUCTS,
    PERMISSIONS.MANAGE_PRODUCTS,
    PERMISSIONS.VIEW_ORDERS,
    PERMISSIONS.MANAGE_ORDERS,
    PERMISSIONS.VIEW_SETTINGS,
    PERMISSIONS.MANAGE_SETTINGS,
  ],
  CATALOG_MANAGER: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_CATEGORIES,
    PERMISSIONS.MANAGE_CATEGORIES,
    PERMISSIONS.VIEW_PRODUCTS,
    PERMISSIONS.MANAGE_PRODUCTS,
  ],
  EMPLOYEE: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_CATEGORIES,
    PERMISSIONS.VIEW_PRODUCTS,
    PERMISSIONS.VIEW_ORDERS,
  ],
};

/**
 * Safely parses a JSON array of permission keys and enforces view/manage consistency.
 */
export function normalizePermissionList(rawPermissions) {
  let list = rawPermissions;
  if (typeof rawPermissions === 'string') {
    try {
      list = JSON.parse(rawPermissions);
    } catch {
      list = [];
    }
  }
  if (!Array.isArray(list)) {
    return [];
  }

  const validSet = new Set(ALL_PERMISSIONS);
  const normalized = new Set();
  for (const perm of list) {
    if (typeof perm === 'string' && validSet.has(perm)) {
      normalized.add(perm);
    }
  }

  if (normalized.has(PERMISSIONS.MANAGE_CATEGORIES)) normalized.add(PERMISSIONS.VIEW_CATEGORIES);
  if (normalized.has(PERMISSIONS.MANAGE_PRODUCTS)) normalized.add(PERMISSIONS.VIEW_PRODUCTS);
  if (normalized.has(PERMISSIONS.MANAGE_ORDERS)) normalized.add(PERMISSIONS.VIEW_ORDERS);
  if (normalized.has(PERMISSIONS.MANAGE_SETTINGS)) normalized.add(PERMISSIONS.VIEW_SETTINGS);

  return Array.from(normalized);
}

/**
 * Returns default permissions for a role.
 */
export function getRolePermissions(role) {
  if (!role || typeof role !== 'string') {
    return [];
  }
  return ROLE_PERMISSIONS[role] || [];
}

/**
 * Checks whether a user object (containing role and live permissions array)
 * or a role string has the specified permission.
 */
export function hasPermission(roleOrUser, permission) {
  if (!roleOrUser || !permission) {
    return false;
  }

  if (typeof roleOrUser === 'object') {
    if (roleOrUser.role === 'OWNER') {
      return true;
    }
    if (Array.isArray(roleOrUser.permissions)) {
      return roleOrUser.permissions.includes(permission);
    }
    return getRolePermissions(roleOrUser.role).includes(permission);
  }

  if (roleOrUser === 'OWNER') {
    return true;
  }
  return getRolePermissions(roleOrUser).includes(permission);
}

export const AUTH_COOKIE_NAME = 'session_token';
export const CLIENT_VISIT_COOKIE = 'client_visit_session';

export const STAFF_ROLES = [
  'OWNER',
  'CO_OWNER',
  'CATALOG_MANAGER',
  'EMPLOYEE',
];

/**
 * Resolves the shared HS256 JWT secret consistently across all API routes,
 * Server Components, and NextAuth — with a deterministic fallback so
 * deployments without JWT_SECRET / NEXTAUTH_SECRET set never fail or mismatch.
 */
export function getJwtSecret() {
  const secret =
    process.env.JWT_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.AUTH_SECRET ||
    'star-services-unified-jwt-fallback-secret-2026';
  return secret.trim() || 'star-services-unified-jwt-fallback-secret-2026';
}

export function isStaffAccount(payloadOrUser) {
  if (!payloadOrUser) return false;
  return (
    payloadOrUser.accountType === 'STAFF' ||
    STAFF_ROLES.includes(payloadOrUser.role)
  );
}

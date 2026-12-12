import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export function buildApiManifest() {
  return {
    service: 'digital-store-backend',
    version: '1.0.0',
    mode: 'headless-api',
    status: 'ok',
    timestamp: new Date().toISOString(),
    endpoints: {
      health: 'GET /api',
      auth: {
        register: 'POST /api/auth/register',
        verify: 'GET /api/auth/verify?token=',
        resendVerification: 'POST /api/auth/resend-verification',
        login: 'POST /api/auth/login',
        logout: 'POST /api/auth/logout',
        me: 'GET /api/auth/me',
        nextAuth: 'GET|POST /api/auth/[...nextauth]',
      },
      stats: {
        dashboard: 'GET /api/stats',
      },
      categories: {
        list: 'GET /api/categories',
        create: 'POST /api/categories',
        detail: 'GET /api/categories/:id',
        update: 'PUT /api/categories/:id',
        delete: 'DELETE /api/categories/:id',
      },
      products: {
        list: 'GET /api/products?categoryId=&search=',
        create: 'POST /api/products',
        detail: 'GET /api/products/:id',
        update: 'PUT /api/products/:id',
        delete: 'DELETE /api/products/:id',
      },
      orders: {
        list: 'GET /api/orders?status=',
        checkout: 'POST /api/orders',
        detail: 'GET /api/orders/:id',
        updateStatus: 'PUT /api/orders/:id',
        accept: 'POST /api/orders/:id/accept',
        messages: 'GET|POST /api/orders/:id/messages',
        receiptPdf: 'GET /api/orders/:id/receipt?download=1&format=pdf|json',
      },
      clients: {
        register: 'POST /api/client/register',
        myOrders: 'GET /api/client/orders',
        adminAnalytics: 'GET /api/admin/clients',
      },
      notifications: {
        unread: 'GET /api/notifications/unread',
      },
      users: {
        list: 'GET /api/users',
        create: 'POST /api/users',
        detail: 'GET /api/users/:id',
        update: 'PUT /api/users/:id',
        permissions: 'PATCH /api/users/:id/permissions',
        delete: 'DELETE /api/users/:id',
      },
      roles: {
        getMatrix: 'GET /api/roles',
        updateMatrix: 'PUT /api/roles',
      },
      settings: {
        get: 'GET /api/settings',
        update: 'PUT /api/settings',
      },
    },
  };
}

export async function GET() {
  return NextResponse.json(buildApiManifest());
}

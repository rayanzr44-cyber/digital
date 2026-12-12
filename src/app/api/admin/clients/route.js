import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { ASSIGNABLE_ROLES } from '@/lib/permissions';
import { requireStaffRole } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

const ALL_STAFF_ROLES = ['OWNER', ...ASSIGNABLE_ROLES];

export async function GET(request) {
  try {
    const { errorResponse } = await requireStaffRole(ALL_STAFF_ROLES, request);
    if (errorResponse) {
      return errorResponse;
    }

    const [clients, settings] = await Promise.all([
      prisma.client.findMany({
        select: {
          id: true,
          username: true,
          visitCount: true,
          lastVisitAt: true,
          createdAt: true,
          orders: {
            orderBy: { createdAt: 'desc' },
            include: {
              items: {
                include: {
                  product: {
                    select: {
                      id: true,
                      nameEn: true,
                    },
                  },
                },
              },
              assignedTo: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: { lastVisitAt: 'desc' },
      }),
      prisma.setting.findMany({
        where: { key: { in: ['currency'] } },
      }),
    ]);

    const currency =
      settings.find((s) => s.key === 'currency')?.value || 'DZD';

    const enrichedClients = clients.map((c) => {
      const totalOrders = c.orders.length;
      const totalSpent =
        Math.round(
          c.orders
            .filter((o) => o.status !== 'CANCELLED')
            .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0) * 100
        ) / 100;

      return {
        id: c.id,
        username: c.username,
        visitCount: c.visitCount,
        lastVisitAt: c.lastVisitAt,
        createdAt: c.createdAt,
        totalOrders,
        totalSpent,
        orders: c.orders,
      };
    });

    return NextResponse.json(
      {
        clients: enrichedClients,
        currency,
      },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (error) {
    console.error('Error loading admin clients analytics:', error);
    return NextResponse.json(
      { error: 'Failed to load clients analytics' },
      { status: 500 }
    );
  }
}

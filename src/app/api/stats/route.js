import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { PERMISSIONS, hasPermission } from '@/lib/permissions';
import { requireApiPermission } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const { session, errorResponse } = await requireApiPermission(
      PERMISSIONS.VIEW_DASHBOARD,
      request
    );
    if (errorResponse) {
      return errorResponse;
    }

    const canViewOrders = hasPermission(session.user, PERMISSIONS.VIEW_ORDERS);

    const [categoriesCount, products, orders] = await Promise.all([
      prisma.category.count(),
      prisma.product.findMany({
        select: { id: true, quantity: true, price: true },
      }),
      canViewOrders
        ? prisma.order.findMany({
            include: {
              items: {
                include: {
                  product: true,
                },
              },
            },
            orderBy: { createdAt: 'desc' },
          })
        : Promise.resolve(null),
    ]);

    let totalStockUnits = 0;
    let outOfStockProducts = 0;
    let lowStockProducts = 0;

    for (const product of products) {
      const qty = Number(product.quantity) || 0;
      totalStockUnits += qty;
      if (qty <= 0) {
        outOfStockProducts += 1;
      } else if (qty <= 5) {
        lowStockProducts += 1;
      }
    }

    const payload = {
      categoriesCount,
      productsCount: products.length,
      inventory: {
        totalStockUnits,
        outOfStockProducts,
        lowStockProducts,
      },
    };

    if (canViewOrders && Array.isArray(orders)) {
      let completedRevenue = 0;
      const ordersByStatus = {
        PENDING: 0,
        COMPLETED: 0,
        CANCELLED: 0,
      };

      for (const order of orders) {
        if (ordersByStatus[order.status] !== undefined) {
          ordersByStatus[order.status] += 1;
        }
        if (order.status === 'COMPLETED') {
          completedRevenue += Number(order.totalAmount) || 0;
        }
      }

      payload.orders = {
        totalOrders: orders.length,
        byStatus: ordersByStatus,
        completedRevenue: Math.round(completedRevenue * 100) / 100,
        recentOrders: orders.slice(0, 5),
      };
    }

    return NextResponse.json(payload);
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard stats' },
      { status: 500 }
    );
  }
}

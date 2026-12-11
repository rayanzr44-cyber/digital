import React from 'react';
import prisma from '@/lib/prisma';
import StorefrontShell from '@/components/store/StorefrontShell';

export const dynamic = 'force-dynamic';

async function loadStorefrontData() {
  try {
    const [products, categories, settings] = await Promise.all([
      prisma.product.findMany({
        where: { isActive: true },
        include: { category: true },
        orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.category.findMany({
        include: {
          _count: {
            select: { products: true },
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.setting.findMany({
        where: {
          key: { in: ['store_name', 'currency'] },
        },
      }),
    ]);

    const settingsMap = Object.fromEntries(
      settings.map((entry) => [entry.key, entry.value])
    );

    return {
      products: JSON.parse(JSON.stringify(products)),
      categories: JSON.parse(JSON.stringify(categories)),
      storeName: settingsMap.store_name || 'Star Services',
      currency: settingsMap.currency || 'DZD',
    };
  } catch (error) {
    console.error('Failed to query storefront data:', error);
    return {
      products: [],
      categories: [],
      storeName: 'Star Services',
      currency: 'DZD',
    };
  }
}

export default async function StorefrontPage() {
  const { products, categories, storeName, currency } =
    await loadStorefrontData();

  return (
    <StorefrontShell
      initialProducts={products}
      initialCategories={categories}
      storeName={storeName}
      currency={currency}
    />
  );
}

import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { PERMISSIONS } from '@/lib/permissions';
import { requireApiPermission } from '@/lib/apiAuth';

export const dynamic = 'force-dynamic';

const DAY_MS = 24 * 60 * 60 * 1000;

function toUtcDayStart(date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
}

function toDayKey(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toMonthKey(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function toWeekStart(date) {
  const dayStart = toUtcDayStart(date);
  const dow = (dayStart.getUTCDay() + 6) % 7; // Monday = 0
  return new Date(dayStart.getTime() - dow * DAY_MS);
}

function formatShortDate(date) {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function formatFullDate(date) {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatMonthLabel(date) {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  });
}

function computeGrowthPercent(current, previous) {
  if (previous <= 0) {
    return current > 0 ? 100 : 0;
  }
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function parseTimestamp(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function buildTimeSeries(range, userEvents, orderEvents, now) {
  const todayStart = toUtcDayStart(now);
  let granularity = 'day';
  let startDate;

  if (range === '7d') {
    startDate = new Date(todayStart.getTime() - 6 * DAY_MS);
  } else if (range === '30d') {
    startDate = new Date(todayStart.getTime() - 29 * DAY_MS);
  } else {
    const allDates = [...userEvents, ...orderEvents].filter(Boolean);
    const earliest =
      allDates.length > 0
        ? new Date(Math.min(...allDates.map((d) => d.getTime())))
        : new Date(todayStart.getTime() - 6 * DAY_MS);
    const earliestDay = toUtcDayStart(earliest);
    const minWindowStart = new Date(todayStart.getTime() - 6 * DAY_MS);
    startDate = earliestDay < minWindowStart ? earliestDay : minWindowStart;

    const spanDays = Math.ceil((todayStart.getTime() - startDate.getTime()) / DAY_MS);
    if (spanDays > 180) {
      granularity = 'month';
      startDate = new Date(
        Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), 1)
      );
    } else if (spanDays > 45) {
      granularity = 'week';
      startDate = toWeekStart(startDate);
    }
  }

  // Create contiguous buckets
  const buckets = [];
  const bucketMap = new Map();

  if (granularity === 'day') {
    for (
      let t = startDate.getTime();
      t <= todayStart.getTime();
      t += DAY_MS
    ) {
      const d = new Date(t);
      const key = toDayKey(d);
      const entry = {
        key,
        label: formatShortDate(d),
        fullDate: formatFullDate(d),
        newUsers: 0,
        cumulativeUsers: 0,
        orders: 0,
      };
      buckets.push(entry);
      bucketMap.set(key, entry);
    }
  } else if (granularity === 'week') {
    const endWeek = toWeekStart(todayStart);
    for (
      let t = startDate.getTime();
      t <= endWeek.getTime();
      t += 7 * DAY_MS
    ) {
      const d = new Date(t);
      const key = toDayKey(d);
      const entry = {
        key,
        label: formatShortDate(d),
        fullDate: `Week of ${formatFullDate(d)}`,
        newUsers: 0,
        cumulativeUsers: 0,
        orders: 0,
      };
      buckets.push(entry);
      bucketMap.set(key, entry);
    }
  } else {
    let cursor = new Date(
      Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), 1)
    );
    const endMonth = new Date(
      Date.UTC(todayStart.getUTCFullYear(), todayStart.getUTCMonth(), 1)
    );
    while (cursor <= endMonth) {
      const key = toMonthKey(cursor);
      const entry = {
        key,
        label: formatMonthLabel(cursor),
        fullDate: cursor.toLocaleDateString('en-US', {
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC',
        }),
        newUsers: 0,
        cumulativeUsers: 0,
        orders: 0,
      };
      buckets.push(entry);
      bucketMap.set(key, entry);
      cursor = new Date(
        Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1)
      );
    }
  }

  // Baseline users created strictly before the visible window
  let baselineUsers = 0;
  for (const dt of userEvents) {
    if (dt < startDate) {
      baselineUsers += 1;
      continue;
    }
    const key =
      granularity === 'day'
        ? toDayKey(dt)
        : granularity === 'week'
          ? toDayKey(toWeekStart(dt))
          : toMonthKey(dt);
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.newUsers += 1;
    }
  }

  for (const dt of orderEvents) {
    if (dt < startDate) continue;
    const key =
      granularity === 'day'
        ? toDayKey(dt)
        : granularity === 'week'
          ? toDayKey(toWeekStart(dt))
          : toMonthKey(dt);
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.orders += 1;
    }
  }

  let runningTotal = baselineUsers;
  for (const bucket of buckets) {
    runningTotal += bucket.newUsers;
    bucket.cumulativeUsers = runningTotal;
  }

  return { granularity, series: buckets };
}

export async function GET(request) {
  try {
    const { errorResponse } = await requireApiPermission(
      PERMISSIONS.VIEW_DASHBOARD,
      request
    );
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(request.url);
    const rawRange = (searchParams.get('range') || '30d').toLowerCase();
    const range = ['7d', '30d', 'all'].includes(rawRange) ? rawRange : '30d';

    const [visitors, users, orders] = await Promise.all([
      prisma.$queryRaw`
        SELECT "id", "visitorKey", "visitCount", "lastSeenAt", "createdAt"
        FROM "StoreVisitor"
      `.catch(() => []),
      prisma.user.findMany({
        select: { id: true, email: true, createdAt: true },
      }),
      prisma.order.findMany({
        select: { id: true, customerPhone: true, customerEmail: true, createdAt: true },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    const now = new Date();
    const todayStart = toUtcDayStart(now);
    const yesterdayStart = new Date(todayStart.getTime() - DAY_MS);
    const thirtyDaysAgo = new Date(todayStart.getTime() - 29 * DAY_MS);
    const sixtyDaysAgo = new Date(todayStart.getTime() - 59 * DAY_MS);

    // Collect real user/visitor acquisition timestamps
    const visitorDates = [];
    let activeToday = 0;

    for (const v of visitors) {
      const created = parseTimestamp(v.createdAt);
      const lastSeen = parseTimestamp(v.lastSeenAt);
      if (created) visitorDates.push(created);
      if (lastSeen && lastSeen >= todayStart) activeToday += 1;
    }

    const accountDates = users
      .map((u) => parseTimestamp(u.createdAt))
      .filter(Boolean);

    // Deduplicate ordering clients by normalized phone or email
    const clientFirstOrderMap = new Map();
    const orderDates = [];
    for (const o of orders) {
      const created = parseTimestamp(o.createdAt);
      if (created) orderDates.push(created);
      const clientKey =
        (o.customerPhone || '').replace(/\D/g, '') ||
        (o.customerEmail || '').trim().toLowerCase() ||
        o.id;
      if (created && !clientFirstOrderMap.has(clientKey)) {
        clientFirstOrderMap.set(clientKey, created);
      }
    }

    // Combined unique user/visitor events (visitors + registered accounts + unique clients)
    const userEvents = [
      ...visitorDates,
      ...accountDates,
      ...Array.from(clientFirstOrderMap.values()),
    ];

    const totalUsers = userEvents.length;
    const newUsersToday = userEvents.filter((d) => d >= todayStart).length;
    const newUsersYesterday = userEvents.filter(
      (d) => d >= yesterdayStart && d < todayStart
    ).length;

    const newUsersThisMonth = userEvents.filter((d) => d >= thirtyDaysAgo).length;
    const newUsersPrevMonth = userEvents.filter(
      (d) => d >= sixtyDaysAgo && d < thirtyDaysAgo
    ).length;

    const dailyGrowthPercent = computeGrowthPercent(
      newUsersToday,
      newUsersYesterday
    );
    const monthlyGrowthPercent = computeGrowthPercent(
      newUsersThisMonth,
      newUsersPrevMonth
    );

    const { granularity, series } = buildTimeSeries(
      range,
      userEvents,
      orderDates,
      now
    );

    return NextResponse.json(
      {
        range,
        granularity,
        summary: {
          totalUsers,
          totalVisitors: visitorDates.length,
          registeredAccounts: accountDates.length,
          uniqueClients: clientFirstOrderMap.size,
          totalOrders: orders.length,
          newUsersToday,
          activeToday: Math.max(activeToday, newUsersToday),
          dailyGrowthPercent,
          newUsersThisMonth,
          monthlyGrowthPercent,
        },
        series,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Error computing user analytics:', error);
    return NextResponse.json(
      { error: 'Failed to load user analytics' },
      { status: 500 }
    );
  }
}

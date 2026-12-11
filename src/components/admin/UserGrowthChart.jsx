'use client';

import React, { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';

const VIEW_W = 840;
const VIEW_H = 290;
const PAD = { top: 20, right: 20, bottom: 38, left: 46 };

/**
 * Generates a smooth monotone-like cubic Bezier SVG path through points
 * so the curve never overshoots below the baseline.
 */
function buildSmoothLinePath(points) {
  if (!points.length) return '';
  if (points.length === 1) {
    return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  }

  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX.toFixed(2)} ${p0.y.toFixed(2)}, ${midX.toFixed(2)} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  }
  return d;
}

export default function UserGrowthChart({
  series = [],
  metric = 'cumulativeUsers', // 'cumulativeUsers' | 'newUsers'
}) {
  const [activeIndex, setActiveIndex] = useState(null);

  const plotW = VIEW_W - PAD.left - PAD.right;
  const plotH = VIEW_H - PAD.top - PAD.bottom;
  const baselineY = PAD.top + plotH;

  const { points, yTicks, linePath, areaPath, xLabelIndices } = useMemo(() => {
    if (!series.length) {
      return {
        points: [],
        yTicks: [0, 1, 2, 3, 4],
        linePath: '',
        areaPath: '',
        xLabelIndices: new Set(),
      };
    }

    const values = series.map((item) => Number(item?.[metric] ?? 0));
    const rawMax = Math.max(...values, 1);
    const step =
      rawMax <= 4
        ? 1
        : rawMax <= 20
          ? Math.ceil(rawMax / 4)
          : Math.ceil(rawMax / 4 / 5) * 5;
    const maxVal = Math.max(step * 4, 4);

    const ticks = [0, step, step * 2, step * 3, maxVal];

    const computed = series.map((item, idx) => {
      const val = Number(item?.[metric] ?? 0);
      const x =
        series.length === 1
          ? PAD.left + plotW / 2
          : PAD.left + (idx / (series.length - 1)) * plotW;
      const y = baselineY - (val / maxVal) * plotH;
      return { x, y, val, item };
    });

    const line = buildSmoothLinePath(computed);
    const first = computed[0];
    const last = computed[computed.length - 1];
    const area =
      computed.length > 0
        ? `${line} L ${last.x.toFixed(2)} ${baselineY.toFixed(2)} L ${first.x.toFixed(2)} ${baselineY.toFixed(2)} Z`
        : '';

    // Pick evenly spaced X-axis labels (max 7 labels) so labels never overlap
    const labelSet = new Set();
    const maxLabels = Math.min(7, series.length);
    if (series.length <= maxLabels) {
      series.forEach((_, idx) => labelSet.add(idx));
    } else {
      for (let i = 0; i < maxLabels; i += 1) {
        const idx = Math.round((i * (series.length - 1)) / (maxLabels - 1));
        labelSet.add(idx);
      }
    }

    return {
      points: computed,
      yTicks: ticks,
      linePath: line,
      areaPath: area,
      xLabelIndices: labelSet,
    };
  }, [series, metric, plotW, plotH, baselineY]);

  const activePoint =
    activeIndex !== null && points[activeIndex] ? points[activeIndex] : null;

  const handlePointerMove = (event) => {
    if (!points.length) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const relX = ((event.clientX - rect.left) / rect.width) * VIEW_W;
    let nearest = 0;
    let minDist = Infinity;
    for (let i = 0; i < points.length; i += 1) {
      const dist = Math.abs(points[i].x - relX);
      if (dist < minDist) {
        minDist = dist;
        nearest = i;
      }
    }
    setActiveIndex(nearest);
  };

  if (!series.length) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-line-strong text-xs text-ink-muted">
        No visitor data recorded yet.
      </div>
    );
  }

  // Position tooltip as percentage of SVG width, flipping near right edge
  const tooltipLeftPct = activePoint ? (activePoint.x / VIEW_W) * 100 : 0;
  const tooltipTopPct = activePoint ? (activePoint.y / VIEW_H) * 100 : 0;
  const flipLeft = tooltipLeftPct > 68;

  return (
    <div
      className="relative w-full select-none"
      onMouseLeave={() => setActiveIndex(null)}
    >
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        role="img"
        aria-label="User and visitor growth curve"
        className="h-64 w-full overflow-visible sm:h-72"
        onMouseMove={handlePointerMove}
        onTouchMove={(e) => {
          if (e.touches?.[0]) {
            handlePointerMove({
              clientX: e.touches[0].clientX,
              currentTarget: e.currentTarget,
            });
          }
        }}
      >
        <defs>
          <linearGradient id="star-orange-area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F45B1A" stopOpacity="0.34" />
            <stop offset="65%" stopColor="#F45B1A" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#F45B1A" stopOpacity="0" />
          </linearGradient>
          <filter id="star-orange-glow" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Horizontal Gridlines & Y-Axis Ticks */}
        {yTicks.map((tickVal) => {
          const maxTick = yTicks[yTicks.length - 1] || 1;
          const y = baselineY - (tickVal / maxTick) * plotH;
          return (
            <g key={tickVal}>
              <line
                x1={PAD.left}
                x2={VIEW_W - PAD.right}
                y1={y}
                y2={y}
                stroke="var(--border-subtle)"
                strokeWidth="1"
                strokeDasharray={tickVal === 0 ? undefined : '4 4'}
              />
              <text
                x={PAD.left - 10}
                y={y + 3.5}
                textAnchor="end"
                fill="var(--text-muted)"
                fontSize="10.5"
                className="num-tabular font-mono"
              >
                {tickVal}
              </text>
            </g>
          );
        })}

        {/* Smooth Gradient Area Fill */}
        <path d={areaPath} fill="url(#star-orange-area-fill)" />

        {/* Smooth Orange Curve */}
        <path
          d={linePath}
          fill="none"
          stroke="#F45B1A"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#star-orange-glow)"
        />

        {/* Subtle Node Markers when few points */}
        {points.length <= 14 &&
          points.map((pt, idx) => (
            <circle
              key={pt.item.key}
              cx={pt.x}
              cy={pt.y}
              r={activeIndex === idx ? 5 : 3}
              fill={activeIndex === idx ? '#F45B1A' : 'var(--bg-canvas)'}
              stroke="#F45B1A"
              strokeWidth="2"
              className="transition-all duration-150"
            />
          ))}

        {/* Active Crosshair & Glowing Focus Dot */}
        {activePoint && (
          <g>
            <line
              x1={activePoint.x}
              x2={activePoint.x}
              y1={PAD.top}
              y2={baselineY}
              stroke="#F45B1A"
              strokeOpacity="0.45"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="10"
              fill="#F45B1A"
              fillOpacity="0.2"
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="4.5"
              fill="#F45B1A"
              stroke="var(--bg-canvas)"
              strokeWidth="2"
            />
          </g>
        )}

        {/* X-Axis Labels */}
        {points.map((pt, idx) =>
          xLabelIndices.has(idx) ? (
            <text
              key={pt.item.key}
              x={pt.x}
              y={VIEW_H - 12}
              textAnchor={
                idx === 0
                  ? 'start'
                  : idx === points.length - 1
                    ? 'end'
                    : 'middle'
              }
              fill="var(--text-muted)"
              fontSize="10.5"
              className="font-mono"
            >
              {pt.item.label}
            </text>
          ) : null
        )}
      </svg>

      {/* Glassmorphic Hover Tooltip */}
      {activePoint && (
        <div
          className={cn(
            'liquid-glass-strong pointer-events-none absolute z-20 w-48 rounded-xl border border-line-strong p-3 shadow-xl transition-all duration-150',
            flipLeft ? '-translate-x-[108%]' : 'translate-x-[8%]'
          )}
          style={{
            left: `${tooltipLeftPct}%`,
            top: `${Math.max(4, Math.min(58, tooltipTopPct - 12))}%`,
          }}
        >
          <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
            {activePoint.item.fullDate}
          </div>
          <div className="mt-2 space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-ink-secondary">Total Users</span>
              <span className="num-tabular font-semibold text-ink-primary">
                {activePoint.item.cumulativeUsers}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-secondary">New Users</span>
              <span className="num-tabular font-semibold text-accent">
                +{activePoint.item.newUsers}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-line-subtle pt-1">
              <span className="text-ink-muted">Orders</span>
              <span className="num-tabular font-medium text-ink-primary">
                {activePoint.item.orders}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

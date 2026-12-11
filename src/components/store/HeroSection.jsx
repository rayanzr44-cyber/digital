'use client';

import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  LayoutGrid,
  Tv,
  Sparkles,
  MessageCircle,
  Gamepad2,
  Folder,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedField } from '@/lib/i18n';
import AppLogoBar from './AppLogoBar';
import { cn } from '@/lib/utils';

function resolveCategoryIcon(id, nameEn = '') {
  if (id === 'all') return LayoutGrid;
  const lower = nameEn.toLowerCase();
  if (lower.includes('stream')) return Tv;
  if (lower.includes('creative') || lower.includes('ai')) return Sparkles;
  if (lower.includes('social') || lower.includes('app')) return MessageCircle;
  if (lower.includes('gam')) return Gamepad2;
  return Folder;
}

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Hero Section:
 * 1. Continuous App Logo Carousel directly above categories (21st.dev Blurred/Logo Marquee)
 * 2. Compact, neat Gliding Category Pills (21st.dev Glide Pill Tabs)
 */
export default function HeroSection({
  categories = [],
  activeCategory = 'all',
  onSelectCategory,
  totalCount = 0,
  categoryCounts = {},
}) {
  const { locale, t } = useLanguage();
  const trackRef = useRef(null);
  const indicatorRef = useRef(null);
  const glideRef = useRef(null);
  const placedRef = useRef(false);

  const items = useMemo(
    () => [
      { id: 'all', nameEn: 'All', label: t.hero.all, count: totalCount },
      ...categories.map((cat) => ({
        id: cat.id,
        nameEn: cat.nameEn,
        label: getLocalizedField(cat, 'name', locale) || cat.nameEn,
        count: categoryCounts[cat.id] ?? cat._count?.products ?? 0,
      })),
    ],
    [categories, totalCount, categoryCounts, locale, t.hero.all]
  );

  // Smooth gliding active selection pill (LTR + RTL compatible)
  useIsomorphicLayoutEffect(() => {
    const track = trackRef.current;
    const indicator = indicatorRef.current;
    if (!track || !indicator) return;

    const escapeKey =
      typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? CSS.escape(activeCategory)
        : activeCategory.replace(/"/g, '\\"');

    const place = (animate) => {
      const tab = track.querySelector(`[data-cat-key="${escapeKey}"]`);
      if (!tab) return;

      if (!animate) indicator.style.transition = 'none';
      indicator.style.transform = `translate3d(${tab.offsetLeft}px, ${tab.offsetTop}px, 0)`;
      indicator.style.width = `${tab.offsetWidth}px`;
      indicator.style.height = `${tab.offsetHeight}px`;
      indicator.dataset.visible = 'true';

      if (!animate) {
        void indicator.offsetWidth;
        indicator.style.transition = '';
      }

      if (track.scrollWidth > track.clientWidth) {
        tab.scrollIntoView({
          behavior: animate ? 'smooth' : 'auto',
          block: 'nearest',
          inline: 'nearest',
        });
      }
    };

    place(placedRef.current);
    placedRef.current = true;

    let lastWidth = track.getBoundingClientRect().width;
    const observer = new ResizeObserver(() => {
      const width = track.getBoundingClientRect().width;
      if (Math.abs(width - lastWidth) < 0.5) return;
      lastWidth = width;
      place(false);
    });
    observer.observe(track);

    return () => observer.disconnect();
  }, [activeCategory, items.length, locale]);

  // Soft Star Navy (#0F1E4A) hover glide
  useEffect(() => {
    const track = trackRef.current;
    const glide = glideRef.current;
    if (!track || !glide) return;

    const controller = new AbortController();
    const { signal } = controller;
    let shown = false;

    const placeHover = (tab) => {
      if (!shown) glide.style.transition = 'opacity 150ms ease';
      glide.style.transform = `translate3d(${tab.offsetLeft}px, ${tab.offsetTop}px, 0)`;
      glide.style.width = `${tab.offsetWidth}px`;
      glide.style.height = `${tab.offsetHeight}px`;
      if (!shown) {
        void glide.offsetWidth;
        glide.style.transition = '';
        shown = true;
      }
      glide.dataset.visible = 'true';
    };

    const hideHover = () => {
      shown = false;
      delete glide.dataset.visible;
    };

    const handleEnter = (event) => {
      const tab =
        event.target instanceof Element
          ? event.target.closest('[data-cat-tab]')
          : null;
      if (tab && track.contains(tab)) placeHover(tab);
    };

    track.addEventListener('pointerover', handleEnter, { signal });
    track.addEventListener('focusin', handleEnter, { signal });
    track.addEventListener('pointerleave', hideHover, { signal });
    track.addEventListener(
      'focusout',
      (event) => {
        const inside =
          event.relatedTarget instanceof Node &&
          track.contains(event.relatedTarget);
        if (!inside) hideHover();
      },
      { signal }
    );

    return () => controller.abort();
  }, [items.length, locale]);

  return (
    <section
      id="top"
      aria-label={t.hero.sectionAria}
      className="relative overflow-hidden border-b border-line-subtle"
    >
      {/* Subtle Star Services Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="animate-glow-drift absolute -top-28 left-1/2 h-[220px] w-[560px] -translate-x-1/2 rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse at center, var(--glow-primary) 0%, transparent 72%)',
          }}
        />
      </div>

      <div className="relative mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        {/* 1. Continuous App Logo Carousel directly above categories */}
        <AppLogoBar
          categories={categories}
          onSelectCategory={onSelectCategory}
        />

        {/* 2. Compact, Neat Category Filter Pills */}
        <div
          ref={trackRef}
          role="tablist"
          aria-label={t.hero.categoryTabsAria}
          className="liquid-glass no-scrollbar relative inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full p-1 shadow-sm"
        >
          {/* Soft Star Navy (#0F1E4A) Hover Pill */}
          <span
            ref={glideRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-0 block rounded-full bg-navy-soft opacity-0 transition-[transform,width,height,opacity] duration-250 ease-[cubic-bezier(.32,.72,0,1)] data-[visible=true]:opacity-100"
          />

          {/* Active Star Orange (#F45B1A) Gliding Selection Pill */}
          <span
            ref={indicatorRef}
            aria-hidden="true"
            style={{
              boxShadow: '0 4px 14px -3px rgba(244, 91, 26, 0.45)',
            }}
            className="pointer-events-none absolute left-0 top-0 z-0 block rounded-full bg-accent opacity-0 transition-[transform,width,height,opacity] duration-[320ms] ease-[cubic-bezier(.32,.72,0,1)] data-[visible=true]:opacity-100"
          />

          {items.map((item) => {
            const selected = activeCategory === item.id;
            const Icon = resolveCategoryIcon(item.id, item.nameEn);

            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                data-cat-tab=""
                data-cat-key={item.id}
                aria-selected={selected}
                onClick={() => onSelectCategory?.(item.id)}
                className={cn(
                  'focus-ring group relative z-10 inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors duration-200 sm:h-8 sm:min-h-0',
                  selected
                    ? 'text-accent-fg'
                    : 'text-ink-secondary hover:text-ink-primary'
                )}
              >
                <Icon
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 transition-colors duration-200',
                    selected
                      ? 'text-accent-fg'
                      : 'text-accent group-hover:text-accent'
                  )}
                  strokeWidth={1.85}
                />
                <span className="whitespace-nowrap tracking-tight">
                  {item.label}
                </span>
                <span
                  className={cn(
                    'num-tabular inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full px-1 text-[10px] font-semibold transition-colors duration-200',
                    selected
                      ? 'bg-navy text-[#F8F7F4]'
                      : 'bg-elevated text-ink-muted group-hover:text-ink-primary'
                  )}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

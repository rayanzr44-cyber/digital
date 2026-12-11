'use client';

import React from 'react';
import { useLanguage } from '@/context/LanguageContext';

const APP_LOGOS = [
  {
    id: 'netflix',
    name: 'Netflix 4K',
    categoryHint: 'stream',
    svg: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
        <path d="M6 3h3.4l5.2 11.8V3H18v18h-3.4L9.4 9.2V21H6V3z" />
      </svg>
    ),
  },
  {
    id: 'spotify',
    name: 'Spotify',
    categoryHint: 'stream',
    svg: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
        <path d="M5.5 9.2c4.3-1.3 9.3-1 13.2 1.1" />
        <path d="M6.8 12.8c3.4-1 7.3-.7 10.4.9" />
        <path d="M8 16.2c2.5-.7 5.3-.5 7.6.7" />
      </svg>
    ),
  },
  {
    id: 'canva',
    name: 'Canva Pro',
    categoryHint: 'creative',
    svg: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
        <path d="M17.2 7.4A6.5 6.5 0 1 0 17.5 16.6" />
        <circle cx="17.5" cy="12" r="1.3" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    id: 'capcut',
    name: 'CapCut Pro',
    categoryHint: 'creative',
    svg: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 7l16 10" />
        <path d="M20 7L4 17" />
        <rect x="3" y="5" width="4" height="4" rx="1" />
        <rect x="3" y="15" width="4" height="4" rx="1" />
      </svg>
    ),
  },
  {
    id: 'google-ai',
    name: 'Google AI Pro',
    categoryHint: 'creative',
    svg: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
        <path d="M12 2.5c.7 4.8 4.7 8.8 9.5 9.5-4.8.7-8.8 4.7-9.5 9.5-.7-4.8-4.7-8.8-9.5-9.5 4.8-.7 8.8-4.7 9.5-9.5z" />
      </svg>
    ),
  },
  {
    id: 'snapchat',
    name: 'Snapchat+',
    categoryHint: 'social',
    svg: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 4a5 5 0 0 1 5 5v2.2c0 .7.6 1.2 1.3 1.4-.5.7-1.2 1.1-1.2 1.7 0 .8 1.5 1.5 2.4 1.9-.9.9-2.4 1.2-3.3 1.5-.5.2-.8.9-1.4 1.2-.8.3-1.8-.1-2.8-.1s-2 .4-2.8.1c-.6-.3-.9-1-1.4-1.2-.9-.3-2.4-.6-3.3-1.5.9-.4 2.4-1.1 2.4-1.9 0-.6-.7-1-1.2-1.7.7-.2 1.3-.7 1.3-1.4V9a5 5 0 0 1 5-5z" />
      </svg>
    ),
  },
  {
    id: 'playstation',
    name: 'PlayStation 5',
    categoryHint: 'gam',
    svg: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9.5 4v16" />
        <path d="M9.5 5l5.5 2a2.5 2.5 0 0 1 0 4.8l-3.5 1.2" />
        <path d="M4 17.5l5.5-2" />
        <path d="M13 18.5l6.5-2.2a1.5 1.5 0 0 0 0-2.8L16 12.4" />
      </svg>
    ),
  },
  {
    id: 'xbox',
    name: 'Xbox Pass',
    categoryHint: 'gam',
    svg: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M7.5 6.5c2.8 2.4 6.2 6 9 11" />
        <path d="M16.5 6.5c-2.8 2.4-6.2 6-9 11" />
      </svg>
    ),
  },
  {
    id: 'steam',
    name: 'Steam PC',
    categoryHint: 'gam',
    svg: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="15.5" cy="8.5" r="3.2" />
        <circle cx="8" cy="16" r="2.3" />
        <path d="M13.1 10.6L9.8 14.3" />
        <path d="M3.5 13.8L6.2 15" />
      </svg>
    ),
  },
  {
    id: 'youtube',
    name: 'YouTube 4K',
    categoryHint: 'stream',
    svg: (
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="5.5" width="18" height="13" rx="3.5" />
        <polygon points="10,9.2 15.5,12 10,14.8" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
];

/**
 * Continuous Spinning / Infinite App Logo Bar
 * Adapted from 21st.dev "Blurred Marquee" (grootstudio/blurred-marquee)
 * and "Logo Marquee" (ddoemonn/logo-marquee).
 */
export default function AppLogoBar({ categories = [], onSelectCategory }) {
  const { t } = useLanguage();
  const loopLogos = [...APP_LOGOS, ...APP_LOGOS];

  const handleLogoClick = (categoryHint) => {
    if (!onSelectCategory || !categories.length) return;
    const match = categories.find((cat) =>
      (cat.nameEn || '').toLowerCase().includes(categoryHint)
    );
    if (match) {
      onSelectCategory(match.id);
    }
  };

  return (
    <div
      dir="ltr"
      aria-label={t.hero.appBarAria}
      className="relative mx-auto w-full max-w-5xl overflow-hidden py-1"
      style={{
        maskImage:
          'linear-gradient(to right, transparent 0%, black 9%, black 91%, transparent 100%)',
        WebkitMaskImage:
          'linear-gradient(to right, transparent 0%, black 9%, black 91%, transparent 100%)',
      }}
    >
      <div className="animate-carousel-glide flex w-max items-center gap-2.5">
        {loopLogos.map((app, idx) => (
          <button
            key={`${app.id}-${idx}`}
            type="button"
            onClick={() => handleLogoClick(app.categoryHint)}
            className="focus-ring liquid-glass group inline-flex h-9 shrink-0 items-center gap-2 rounded-full pl-1.5 pr-3.5 text-xs font-medium text-ink-primary transition-all duration-200 ease-executive hover:-translate-y-0.5 hover:border-accent-border"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-navy-border bg-navy text-[#F8F7F4] transition-all duration-300 group-hover:rotate-12 group-hover:border-accent group-hover:bg-accent">
              {app.svg}
            </span>
            <span className="whitespace-nowrap tracking-tight text-ink-secondary transition-colors duration-200 group-hover:text-ink-primary">
              {app.name}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

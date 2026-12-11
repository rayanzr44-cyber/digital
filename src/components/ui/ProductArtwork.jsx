'use client';

import React from 'react';
import {
  Tv,
  Music,
  Palette,
  Clapperboard,
  Sparkles,
  MessageCircle,
  Gamepad2,
  Monitor,
  Star,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const VISUAL_MAP = {
  netflix: {
    Icon: Tv,
    tag: '4K UHD // 1 MONTH',
    lines: ['Private Profile PIN', 'Ultra HD + HDR10', 'Full Period Warranty'],
  },
  spotify: {
    Icon: Music,
    tag: 'HI-FI // INDIVIDUAL',
    lines: ['Ad-Free Listening', 'Offline Downloads', 'Direct Activation'],
  },
  canva: {
    Icon: Palette,
    tag: 'PRO // 12 MONTHS',
    lines: ['Brand Kit & Magic AI', '100M+ Stock Assets', 'Instant Team Invite'],
  },
  capcut: {
    Icon: Clapperboard,
    tag: 'PRO // 1 MONTH',
    lines: ['4K Export & AI Captions', 'Pro Effects Library', 'Desktop + Mobile'],
  },
  'google-ai': {
    Icon: Sparkles,
    tag: 'AI PRO // VERIFIED',
    lines: ['Advanced AI Models', '2 TB Cloud Storage', 'Workspace Integration'],
  },
  snapchat: {
    Icon: MessageCircle,
    tag: 'PLUS // EXCLUSIVE',
    lines: ['Custom App Themes', 'Story Rewatch Insights', 'Instant Upgrade'],
  },
  console: {
    Icon: Gamepad2,
    tag: 'PS5 / XBOX // DIGITAL',
    lines: ['Primary Console Access', 'Full Game Library', 'Verified Credentials'],
  },
  steam: {
    Icon: Monitor,
    tag: 'STEAM // PC GAMING',
    lines: ['Instant Account Delivery', 'Full Game Access', 'WhatsApp Support'],
  },
  streaming: {
    Icon: Star,
    tag: 'STAR SERVICES',
    lines: ['Instant Activation', 'PDF Order Ticket', 'Verified Warranty'],
  },
};

export default function ProductArtwork({
  image,
  visualKey = 'streaming',
  alt = 'Product preview',
  compact = false,
  className,
}) {
  if (image && image.trim().length > 0) {
    return (
      <img
        src={image}
        alt={alt}
        className={cn(
          'h-full w-full object-cover transition-transform duration-300 ease-executive group-hover:scale-105',
          className
        )}
        loading="lazy"
      />
    );
  }

  const config = VISUAL_MAP[visualKey] || VISUAL_MAP.streaming;
  const { Icon, tag, lines } = config;

  if (compact) {
    return (
      <div
        className={cn(
          'relative flex h-full w-full items-center justify-center overflow-hidden bg-elevated',
          className
        )}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(circle at 30% 25%, var(--accent-soft), transparent 70%)',
          }}
        />
        <Icon className="relative z-10 h-5 w-5 text-ink-primary" strokeWidth={1.75} />
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative flex h-full w-full flex-col justify-between overflow-hidden bg-elevated p-5 transition-transform duration-300 ease-executive group-hover:scale-[1.035]',
        className
      )}
      aria-label={alt}
    >
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.22]"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <pattern
            id={`grid-${visualKey}`}
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.75"
              className="text-ink-muted"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#grid-${visualKey})`} />
      </svg>

      <div
        className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full blur-2xl transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: 'var(--glow-primary)',
          opacity: 0.75,
        }}
      />

      <div className="relative z-10 flex items-center justify-end">
        <span className="rounded-md border border-line-subtle bg-surface/75 px-2 py-0.5 font-mono text-[10px] tracking-wider text-ink-muted backdrop-blur-md">
          {tag}
        </span>
      </div>

      <div className="relative z-10 my-auto flex items-center gap-3.5 rounded-xl border border-line-subtle bg-surface/85 p-3.5 shadow-sm backdrop-blur-md transition-colors duration-300 group-hover:border-accent-border">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-accent-border bg-accent-soft text-accent">
          <Icon className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="min-w-0 flex-1 space-y-1 font-mono text-[11px] leading-tight text-ink-secondary">
          {lines.map((line) => (
            <div key={line} className="truncate">
              {line}
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between pt-1">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          <span className="h-1 w-8 rounded-full bg-line-strong" />
        </div>
        <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
          INSTANT ACCESS
        </span>
      </div>
    </div>
  );
}

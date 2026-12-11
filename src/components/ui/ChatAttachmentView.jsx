'use client';

import React, { useState } from 'react';
import { FileText, Download, ExternalLink, X, Maximize2 } from 'lucide-react';
import { cn } from '@/lib/utils';

function openDataUrlPdf(dataUrl) {
  try {
    const [header, b64] = dataUrl.split(',');
    if (!b64 || !header) return;
    const binary = window.atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, '_blank', 'noopener,noreferrer');
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  } catch {
    window.open(dataUrl, '_blank', 'noopener,noreferrer');
  }
}

export default function ChatAttachmentView({
  attachmentData,
  attachmentName,
  attachmentType,
  isAccentBubble = false,
  viewPdfLabel = 'View / Download PDF',
  fullImageAlt = 'Attachment preview',
  closeLabel = 'Close preview',
}) {
  const [lightboxOpen, setLightboxOpen] = useState(false);

  if (!attachmentData) return null;

  const isPdf =
    attachmentType === 'pdf' ||
    attachmentData.startsWith('data:application/pdf');

  if (isPdf) {
    return (
      <div
        className={cn(
          'mt-1.5 flex items-center justify-between gap-3 rounded-xl border p-2.5 text-xs',
          isAccentBubble
            ? 'border-white/25 bg-navy/85 text-[#F8F7F4]'
            : 'border-line-strong bg-surface/90 text-ink-primary'
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-fg">
            <FileText className="h-4 w-4" strokeWidth={1.9} />
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">
              {attachmentName || 'document.pdf'}
            </p>
            <span className="font-mono text-[10px] uppercase opacity-75">
              PDF Document
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => openDataUrlPdf(attachmentData)}
            title={viewPdfLabel}
            className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg bg-accent px-2.5 text-[11px] font-semibold text-accent-fg transition-colors hover:bg-accent-hover"
          >
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.9} />
            <span className="hidden sm:inline">View</span>
          </button>

          <a
            href={attachmentData}
            download={attachmentName || 'document.pdf'}
            title={viewPdfLabel}
            className={cn(
              'focus-ring inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors',
              isAccentBubble
                ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                : 'border-line-subtle bg-elevated text-ink-secondary hover:text-ink-primary'
            )}
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.9} />
          </a>
        </div>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setLightboxOpen(true)}
        className="focus-ring group relative mt-1.5 block overflow-hidden rounded-xl border border-white/15 bg-canvas/40"
      >
        <img
          src={attachmentData}
          alt={attachmentName || fullImageAlt}
          className="max-h-52 w-auto max-w-full rounded-xl object-cover transition-transform duration-200 group-hover:scale-[1.02]"
        />
        <span className="pointer-events-none absolute bottom-2 end-2 inline-flex items-center gap-1 rounded-lg bg-navy/85 px-2 py-1 text-[10px] font-medium text-[#F8F7F4] opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
          <Maximize2 className="h-3 w-3" strokeWidth={2} />
        </span>
      </button>

      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={fullImageAlt}
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/85 p-4 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label={closeLabel}
            className="focus-ring fixed end-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-xl border border-line-strong bg-elevated text-ink-primary shadow-lg"
          >
            <X className="h-5 w-5" strokeWidth={1.9} />
          </button>

          <img
            src={attachmentData}
            alt={attachmentName || fullImageAlt}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[94vw] rounded-2xl border border-line-strong object-contain shadow-2xl"
          />
        </div>
      )}
    </>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import {
  getCachedUnifiedThumbnail,
  renderUnifiedTemplateThumbnail,
  type UnifiedTemplateItem,
} from '../unifiedTemplates';

interface UnifiedTemplateThumbnailProps {
  item: UnifiedTemplateItem;
  isThai: boolean;
  className?: string;
}

export function UnifiedTemplateThumbnail({
  item,
  isThai,
  className = '',
}: UnifiedTemplateThumbnailProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [src, setSrc] = useState<string | null>(() =>
    getCachedUnifiedThumbnail(item.id, isThai)
  );
  const [inView, setInView] = useState<boolean>(() =>
    Boolean(getCachedUnifiedThumbnail(item.id, isThai))
  );

  // Sync if item or locale changes
  useEffect(() => {
    const cached = getCachedUnifiedThumbnail(item.id, isThai);
    setSrc(cached);
    if (cached) {
      setInView(true);
    }
  }, [item.id, isThai]);

  // Lazy-observe when card approaches viewport
  useEffect(() => {
    if (inView) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '260px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [inView]);

  // Render real template thumbnail once visible
  useEffect(() => {
    if (!inView || src) return;
    let cancelled = false;
    void renderUnifiedTemplateThumbnail(item, isThai).then((url) => {
      if (!cancelled && url) {
        setSrc(url);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [inView, src, item, isThai]);

  return (
    <div
      ref={containerRef}
      className={`relative flex w-full items-center justify-center overflow-hidden bg-zinc-50/90 p-2.5 ${className}`}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={isThai ? item.nameTh : item.nameEn}
          loading="lazy"
          className="h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.08)] transition-transform duration-200 group-hover:scale-[1.03]"
        />
      ) : (
        <div
          className="flex h-[82%] w-[74%] animate-pulse flex-col items-center justify-center gap-2 rounded-xl border border-black/5 p-3"
          style={{ backgroundColor: item.bg }}
        >
          <span
            className="h-2 w-12 rounded-full opacity-50"
            style={{ backgroundColor: item.accent }}
          />
          <span className="h-12 w-12 rounded-lg bg-white/75" />
          <span
            className="h-1.5 w-16 rounded-full opacity-35"
            style={{ backgroundColor: item.accent }}
          />
        </div>
      )}
    </div>
  );
}

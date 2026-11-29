import { useLayoutEffect, useRef, useState } from 'react';
import type { LiveStateShape } from './types';
import './alert-banner.css';

/** Same overlay in the operator's program view and the audience/OBS output. */
export function AlertBanner({ alert }: { alert: NonNullable<LiveStateShape['alert']> }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [visibleText, setVisibleText] = useState(alert.text);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const text = textRef.current;
    if (!viewport || !text) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let animation: Animation | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let disposed = false;

    const update = () => {
      animation?.cancel();
      clearTimeout(timer);
      if (disposed || !viewport.clientWidth) return;
      const context = document.createElement('canvas').getContext('2d');
      if (!context) return;
      const style = getComputedStyle(text);
      context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      if (motion.matches) {
        // Stationary pages keep the entire message readable without motion,
        // including a long word or a message without spaces.
        const pages: string[] = [];
        let remaining = Array.from(alert.text);
        while (remaining.length) {
          let count = 1;
          while (count < remaining.length
            && context.measureText(remaining.slice(0, count + 1).join('')).width <= viewport.clientWidth - 8) count++;
          const candidate = remaining.slice(0, count).join('');
          const space = candidate.lastIndexOf(' ');
          if (count < remaining.length && space > candidate.length / 2) count = Array.from(candidate.slice(0, space + 1)).length;
          pages.push(remaining.splice(0, count).join('').trim());
        }
        let index = 0;
        const next = () => {
          const page = pages[index] ?? '';
          setVisibleText(page);
          index = (index + 1) % pages.length;
          if (pages.length > 1) timer = setTimeout(next, Math.max(7000, Array.from(page).length * 100));
        };
        next();
        return;
      }

      setVisibleText(alert.text);
      // Measure the full message even when switching from stationary pages.
      const width = context.measureText(alert.text).width;
      const speed = Math.max(1, parseFloat(style.fontSize) * 0.85);
      animation = text.animate([
        { transform: `translateX(${-width}px)` },
        { transform: `translateX(${viewport.clientWidth}px)` },
      ], { duration: (width + viewport.clientWidth) / speed * 1000, iterations: Infinity, easing: 'linear' });
      // Start with the beginning already visible instead of an empty band.
      animation.currentTime = width / speed * 1000;
    };

    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    motion.addEventListener('change', update);
    void document.fonts.ready.then(() => { if (!disposed) update(); });
    update();
    return () => {
      disposed = true;
      observer.disconnect();
      motion.removeEventListener('change', update);
      animation?.cancel();
      clearTimeout(timer);
    };
  }, [alert.text, alert.at]);

  const urgent = alert.style === 'urgent';
  return (
    <div className={`alert-banner${urgent ? ' urgent' : ''}`} role="status" aria-live="polite" aria-atomic="true">
      <span className="alert-banner-accessible">{alert.text}</span>
      <span className="alert-banner-label" aria-hidden="true">
        <span className="alert-banner-dot" />{urgent ? 'Alert' : 'Notice'}
      </span>
      <div className="alert-banner-viewport" ref={viewportRef} aria-hidden="true">
        <span className="alert-banner-text" ref={textRef}>{visibleText}</span>
      </div>
    </div>
  );
}

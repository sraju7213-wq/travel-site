"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * PageTransition
 * --------------
 * Mounted from `app/template.tsx`, which Next.js remounts on every navigation.
 *
 * The old full-screen curtain swept for over a second and made every route
 * change feel heavy. The modern treatment is a short, subtle lift of the
 * incoming content — no hiding layer, no staged reveal. Content is visible
 * immediately and the animation is CSS-driven, so a throttled rAF ticker can
 * only cost the flourish, never the page.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Clear the settle animation once it finishes so fixed descendants
    // (like mobile drawers) are never trapped by a lingering transform.
    const settleTimer = window.setTimeout(() => {
      if (contentRef.current) {
        contentRef.current.style.animation = "none";
        contentRef.current.style.willChange = "auto";
      }
    }, 190);

    // Defer ScrollTrigger.refresh() to idle time so it never causes a
    // synchronous layout-reflow stutter right during route transition.
    let idleId: number | null = null;
    let fallbackTimer: number | null = null;
    const refreshTriggers = () => {
      if (ScrollTrigger.getAll().length > 0) {
        ScrollTrigger.refresh(true);
      }
    };

    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(refreshTriggers, { timeout: 600 });
    } else {
      fallbackTimer = window.setTimeout(refreshTriggers, 260);
    }

    return () => {
      window.clearTimeout(settleTimer);
      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
      }
    };
  }, []);

  return <div ref={contentRef} className="page-transition-content">{children}</div>;
}

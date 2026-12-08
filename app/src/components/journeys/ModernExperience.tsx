"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Container from "@/components/Container";
import CtaZoom from "@/components/CtaZoom";
import SearchAndFilters from "@/components/SearchAndFilters";
import type { ResolvedPlace } from "@/data/places";
import type { PackageViewModel } from "@/types/travel";
import "./modern.css";

interface ModernExperienceProps {
  places: ResolvedPlace[];
  /** Catalogue journeys grouped by place name. */
  journeysByPlace: Record<string, PackageViewModel[]>;
  /** Full package catalogue so Modern uses the same list style as Orbit. */
  allPackages?: PackageViewModel[];
}

/**
 * ModernExperience
 * ----------------
 * Cinematic alternative to the Orbit hero: a full-bleed scenic backdrop that
 * crossfades to the selected destination, an editorial headline block on the
 * left, and a horizontal rail of destination cards on the right.
 *
 * Selecting a card promotes it to the featured slot: it widens, its copy
 * unfolds, the headline block re-writes to that destination and the backdrop
 * transitions to its photograph. The expansion is CSS-driven (flex-grow +
 * grid-template-rows) rather than a carousel, so no extra dependency is needed.
 */
export default function ModernExperience({ places, journeysByPlace, allPackages }: ModernExperienceProps) {
  const [active, setActive] = useState(0);
  const heroRef = useRef<HTMLElement>(null);
  const cardArticleRefs = useRef<(HTMLElement | null)[]>([]);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const railRef = useRef<HTMLDivElement>(null);
  const expandKeyRef = useRef(0);
  const expandTimersRef = useRef<number[]>([]);
  const [expanding, setExpanding] = useState<{
    key: number;
    image: string;
    clipInset: string;
    expanded: boolean;
    fading: boolean;
  } | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const touchCurrentX = useRef<number | null>(null);
  const isDragging = useRef(false);
  const [dragOffset, setDragOffset] = useState(0);
  const current = places[active];
  const currentJourneys = journeysByPlace[current?.name] ?? [];

  // Keep the expanded card inside the rail viewport.
  useEffect(() => {
    const card = cardRefs.current[active];
    const rail = railRef.current;
    if (!card || !rail) return;
    const cardBox = card.getBoundingClientRect();
    const railBox = rail.getBoundingClientRect();
    if (cardBox.right > railBox.right - 8) {
      rail.scrollBy({ left: cardBox.right - railBox.right + 24, behavior: "smooth" });
    } else if (cardBox.left < railBox.left + 8) {
      rail.scrollBy({ left: cardBox.left - railBox.left - 24, behavior: "smooth" });
    }
  }, [active]);

  const triggerExpandTransition = useCallback(
    (nextIndex: number) => {
      if (typeof window === "undefined") return;
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
      const heroEl = heroRef.current;
      const cardEl = cardArticleRefs.current[nextIndex];
      const nextPlace = places[nextIndex];
      if (!heroEl || !cardEl || !nextPlace) return;

      expandTimersRef.current.forEach((id) => window.clearTimeout(id));
      expandTimersRef.current = [];

      const heroRect = heroEl.getBoundingClientRect();
      const cardRect = cardEl.getBoundingClientRect();
      const key = ++expandKeyRef.current;

      const top = Math.max(0, cardRect.top - heroRect.top);
      const left = Math.max(0, cardRect.left - heroRect.left);
      const right = Math.max(0, heroRect.right - cardRect.right);
      const bottom = Math.max(0, heroRect.bottom - cardRect.bottom);

      setExpanding({
        key,
        image: nextPlace.image,
        clipInset: `inset(${top}px ${right}px ${bottom}px ${left}px round 10px)`,
        expanded: false,
        fading: false,
      });

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setExpanding((prev) => (prev && prev.key === key ? { ...prev, expanded: true } : prev));
        });
      });

      const fadeTimer = window.setTimeout(() => {
        setExpanding((prev) => (prev && prev.key === key ? { ...prev, fading: true } : prev));
      }, 860);
      const clearTimer = window.setTimeout(() => {
        setExpanding((prev) => (prev && prev.key === key ? null : prev));
      }, 1260);
      expandTimersRef.current = [fadeTimer, clearTimer];
    },
    [places],
  );

  useEffect(() => {
    return () => {
      expandTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const select = useCallback(
    (index: number) => {
      const next = (index + places.length) % places.length;
      if (next !== active) {
        triggerExpandTransition(next);
        setActive(next);
      }
    },
    [active, places.length, triggerExpandTransition],
  );

  const move = useCallback(
    (delta: number) => {
      const next = (active + delta + places.length) % places.length;
      if (next !== active) {
        triggerExpandTransition(next);
        setActive(next);
      }
    },
    [active, places.length, triggerExpandTransition],
  );

  const onRailTouchStart = useCallback((event: React.TouchEvent) => {
    touchStartX.current = event.touches[0].clientX;
    touchStartY.current = event.touches[0].clientY;
    touchCurrentX.current = event.touches[0].clientX;
    isDragging.current = false;
  }, []);

  const onRailTouchMove = useCallback((event: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    touchCurrentX.current = event.touches[0].clientX;
    const deltaX = touchCurrentX.current - touchStartX.current;
    const deltaY = (event.touches[0].clientY - (touchStartY.current ?? 0));
    // Only engage drag if horizontal dominates and exceeds threshold
    if (!isDragging.current && Math.abs(deltaX) > 10 && Math.abs(deltaX) > Math.abs(deltaY)) {
      isDragging.current = true;
    }
    if (isDragging.current) {
      // Dampen the offset so it feels resistance
      setDragOffset(deltaX * 0.35);
    }
  }, []);

  const onRailTouchEnd = useCallback(
    (event: React.TouchEvent) => {
      if (touchStartX.current === null || touchStartY.current === null) {
        setDragOffset(0);
        isDragging.current = false;
        return;
      }
      const deltaX = event.changedTouches[0].clientX - touchStartX.current;
      const deltaY = event.changedTouches[0].clientY - touchStartY.current;
      touchStartX.current = null;
      touchStartY.current = null;
      touchCurrentX.current = null;
      isDragging.current = false;
      setDragOffset(0);
      // Only treat it as a horizontal swipe when horizontal travel dominates,
      // so vertical page scrolling is never hijacked.
      if (Math.abs(deltaX) < 40 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
      // Swipe left advances, swipe right goes back.
      move(deltaX < 0 ? 1 : -1);
    },
    [move],
  );

  if (!current) return null;

  return (
    <>
      <section ref={heroRef} className="md-hero" aria-labelledby="md-title">
        <div className="md-hero__bg" aria-hidden="true">
          {places.map((place, index) => {
            // Only the active slide and its neighbours need a full-size image.
            // Distant slides keep a 16px placeholder in the srcset; when they
            // become active the browser upgrades from the same srcset, so the
            // crossfade still works without downloading every backdrop up front.
            const distance = Math.abs(index - active);
            const near = distance <= 1 || distance >= places.length - 1;
            return (
              <Image
                key={place.name}
                src={place.image}
                alt=""
                fill
                sizes={near ? "100vw" : "32px"}
                quality={85}
                className="md-hero__bg-img"
                data-active={index === active}
                priority={index === 0}
                loading={index === 0 ? undefined : "lazy"}
              />
            );
          })}
        </div>
        {expanding && (
          <div
            key={expanding.key}
            aria-hidden="true"
            className="md-hero__expand"
            data-expanded={expanding.expanded}
            data-fading={expanding.fading}
            style={
              expanding.expanded
                ? undefined
                : {
                    clipPath: expanding.clipInset,
                  }
            }
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={expanding.image} alt="" className="md-hero__expand-img" />
          </div>
        )}
        <div className="md-hero__veil" aria-hidden="true" />

        <div className="md-hero__inner">
          <div key={current.name} className="md-hero__copy">
            <p className="md-eyebrow">
              {current.country} &middot; {current.journeys}{" "}
              {current.journeys === 1 ? "journey" : "journeys"}
            </p>
            <h1 id="md-title" className="md-title">
              {current.name}
            </h1>
            <p className="md-sub">{current.blurb}</p>

            <div className="md-actions">
              <a href="#modern-catalogue" className="md-btn md-btn--primary">
                Explore destination
              </a>
              <button
                type="button"
                className="md-btn md-btn--ghost"
                onClick={() => move(1)}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
                <span className="sr-only">Show next destination</span>
              </button>
            </div>
          </div>

          <div className="md-hero__rail">
            <div
              ref={railRef}
              className="md-cards"
              role="group"
              aria-label="Featured destinations"
              onTouchStart={onRailTouchStart}
              onTouchMove={onRailTouchMove}
              onTouchEnd={onRailTouchEnd}
              onKeyDown={(event) => {
                // Only handles arrows when the rail itself holds focus — a card
                // button handles its own arrows and stops propagation.
                if (event.target !== event.currentTarget) return;
                if (event.key === "ArrowRight") {
                  event.preventDefault();
                  move(1);
                }
                if (event.key === "ArrowLeft") {
                  event.preventDefault();
                  move(-1);
                }
              }}
              style={{
                transform: dragOffset !== 0 ? `translateX(${dragOffset}px)` : undefined,
                transition: dragOffset !== 0 ? "none" : "transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
              }}
            >
              {places.map((place, index) => {
                const isActive = index === active;
                return (
                  <article
                    key={place.name}
                    ref={(el) => {
                      cardArticleRefs.current[index] = el;
                    }}
                    className="md-card"
                    data-active={isActive}
                  >
                    <Image
                      src={place.image}
                      alt={place.alt}
                      fill
                      sizes="(min-width: 1024px) 288px, (min-width: 768px) 22vw, 192px"
                      quality={75}
                      className="md-card__img"
                      loading={index < 4 ? "eager" : "lazy"}
                    />
                    <span className="md-card__veil" aria-hidden="true" />

                    <button
                      ref={(el) => {
                        cardRefs.current[index] = el;
                      }}
                      type="button"
                      className="md-card__hit"
                      aria-label={`Feature ${place.name} — ${place.journeys} ${
                        place.journeys === 1 ? "journey" : "journeys"
                      }`}
                      aria-pressed={isActive}
                      aria-current={isActive ? "true" : undefined}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => select(index)}
                      onKeyDown={(event) => {
                        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                        event.preventDefault();
                        event.stopPropagation();
                        const next =
                          (index + (event.key === "ArrowRight" ? 1 : -1) + places.length) %
                          places.length;
                        select(next);
                        cardRefs.current[next]?.focus();
                      }}
                    />

                    <div className="md-card__body">
                      <p className="md-card__country">{place.country}</p>
                      <h2 className="md-card__title">{place.name}</h2>
                      <div className="md-card__more" aria-hidden={!isActive}>
                        <div>
                          <p className="md-card__blurb">{place.blurb}</p>
                          <a
                            href="#modern-catalogue"
                            className="md-card__cta"
                            tabIndex={isActive ? 0 : -1}
                            aria-hidden={!isActive}
                          >
                            View {place.name} journeys
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M5 12h14M13 6l6 6-6 6" />
                            </svg>
                          </a>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <p className="md-swipe-hint" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 6l-6 6 6 6" />
              </svg>
              Swipe to explore
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </p>

            <div className="md-controls">
              <button
                type="button"
                className="md-arrow"
                onClick={() => move(-1)}
                aria-label="Previous destination"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M15 6l-6 6 6 6" />
                </svg>
              </button>
              <button
                type="button"
                className="md-arrow"
                onClick={() => move(1)}
                aria-label="Next destination"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
              <span className="md-progress" aria-hidden="true">
                <span
                  className="md-progress__fill"
                  style={{ width: `${((active + 1) / places.length) * 100}%` }}
                />
              </span>
              <span className="md-counter" aria-hidden="true">
                {String(active + 1).padStart(2, "0")}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section
        id="modern-catalogue"
        className="section-journeys scroll-mt-20 border-t border-white/10 py-12 md:py-16"
        aria-labelledby="md-catalogue-h"
      >
        <Container wide>
          <h2 id="md-catalogue-h" className="sr-only">
            Journey catalogue
          </h2>
          <Suspense fallback={<p className="py-20 font-display text-white/70">Loading journeys…</p>}>
            <SearchAndFilters packages={allPackages ?? currentJourneys} />
          </Suspense>
        </Container>
      </section>

      <CtaZoom
        image={current.image}
        imageAlt={current.alt}
        eyebrow={`${current.name} — ${current.journeys} ${
          current.journeys === 1 ? "journey" : "journeys"
        }`}
        title={
          <>
            {current.name},
            <br className="hidden sm:block" /> your way.
          </>
        }
        body={current.blurb}
        ctaLabel="Enquire now"
        ctaHref="/enquiry"
        hideOnMobile
      />
    </>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import type { YearRingHandle } from "./yearRingScene";

function canRun3D(): boolean {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return false;
  // Phones get the plain hero: no pinned scrolling and no 3D download, so
  // visitors reach the courses straight away.
  if (window.matchMedia("(max-width: 767px)").matches) return false;
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

const STEP_TEXT = ["Learn one skill a day", "", "Day by day, it adds up", "365 days. That's Skill 365."];

/**
 * The home page hero with the scroll-driven 3D "year ring". While the visitor
 * scrolls through it, the hero stays pinned: the ring lights up day by day,
 * then rebuilds itself as the Skill 365 logo, and the page carries on.
 *
 * The server sends the plain hero with the Admin picture. three.js is only
 * downloaded in the browser, and only where WebGL works and Save-Data is off;
 * everywhere else the plain hero simply stays.
 */
export function ScrollHero({
  id,
  className,
  intro,
  extra,
  fallbackSrc,
  fallbackAlt,
}: {
  id: string;
  className: string;
  /** Badge, headline, text and buttons. */
  intro: React.ReactNode;
  /** The stats row: under the headline on computers, after the 3D part on phones. */
  extra: React.ReactNode;
  fallbackSrc: string;
  fallbackAlt: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [enhanced, setEnhanced] = useState(false);
  const [ready, setReady] = useState(false);
  const [state, setState] = useState({ day: 1, step: 0 });

  useEffect(() => {
    if (canRun3D()) setEnhanced(true);
  }, []);

  useEffect(() => {
    if (!enhanced) return;
    const stage = stageRef.current;
    const track = trackRef.current;
    const pin = pinRef.current;
    if (!stage || !track || !pin) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let handle: YearRingHandle | null = null;
    let cancelled = false;
    const cleanups: (() => void)[] = [];

    const progress = () => {
      // How far the pinned part has travelled down its track, 0 → 1.
      const travelled = pin.getBoundingClientRect().top - track.getBoundingClientRect().top;
      const room = track.offsetHeight - pin.offsetHeight;
      return room > 0 ? Math.min(Math.max(travelled / room, 0), 1) : 0;
    };

    (async () => {
      try {
        const mod = await import("./yearRingScene");
        await mod.loadLogoFont();
        if (cancelled) return;
        handle = mod.createYearRing(stage, { reducedMotion, onChange: setState });
        const onScroll = () => handle?.setProgress(progress());
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);

        // Pause when the hero is off screen or the tab is hidden.
        let onScreen = true;
        const sync = () => handle?.setActive(onScreen && !document.hidden);
        const io = new IntersectionObserver(([entry]) => {
          onScreen = entry.isIntersecting;
          sync();
        });
        io.observe(stage);
        document.addEventListener("visibilitychange", sync);
        cleanups.push(() => {
          window.removeEventListener("scroll", onScroll);
          window.removeEventListener("resize", onScroll);
          io.disconnect();
          document.removeEventListener("visibilitychange", sync);
        });
        requestAnimationFrame(() => {
          if (cancelled) return;
          setReady(true);
          // The hero just grew taller, so a link like /#products would now land
          // inside it. Jump to the section the link asked for once more.
          const target = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : null;
          if (target && window.scrollY > 0) requestAnimationFrame(() => target.scrollIntoView());
        });
      } catch {
        // three.js could not load or start: show the plain hero instead.
        if (!cancelled) setEnhanced(false);
      }
    })();

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
      handle?.dispose();
    };
  }, [enhanced]);

  if (!enhanced) {
    return (
      <section id={id} className={className}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 flex flex-col gap-6">
            {intro}
            {extra}
          </div>
          <div className="lg:col-span-6">
            <img
              src={fallbackSrc}
              alt={fallbackAlt}
              className="w-full aspect-video object-cover rounded-lg border border-outline-variant"
            />
          </div>
        </div>
      </section>
    );
  }

  const caption = STEP_TEXT[state.step];
  return (
    <section id={id} className={className}>
      {/* The tall track gives the visitor something to scroll through while the hero stays pinned. */}
      <div ref={trackRef} className="relative h-[180vh]">
        <div
          ref={pinRef}
          className="sticky top-16 h-[calc(100svh-4rem-3.75rem)] md:h-[calc(100svh-4rem)] overflow-hidden"
        >
          <div className="max-w-7xl h-full mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-8 flex flex-col lg:grid lg:grid-cols-12 gap-4 lg:gap-12 lg:items-center">
            <div className="lg:col-span-5 flex flex-col gap-4 lg:gap-6 shrink-0">
              {intro}
              <div className="hidden lg:block">{extra}</div>
            </div>
            <div className="lg:col-span-7 flex-1 min-h-0 lg:flex-none lg:h-[min(76vh,620px)] relative rounded-lg overflow-hidden border border-outline-variant bg-[#0a0c1a]">
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background: "radial-gradient(60% 55% at 50% 48%, rgba(31,69,181,0.22), transparent 70%)",
                }}
              />
              <img
                src={fallbackSrc}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
                style={{ opacity: ready ? 0 : 1 }}
              />
              <div
                ref={stageRef}
                role="img"
                aria-label="A ring of 365 day tiles lights up as you scroll, then rebuilds itself as the Skill 365 logo. Drag sideways to spin it."
                className="absolute inset-0 transition-opacity duration-700 cursor-grab active:cursor-grabbing [touch-action:pan-y]"
                style={{ opacity: ready ? 1 : 0 }}
              />
              {ready && (
                <div
                  aria-hidden="true"
                  className="absolute left-3 bottom-3 sm:left-4 sm:bottom-4 flex items-baseline gap-2 px-3 py-1.5 rounded bg-black/50 backdrop-blur border border-white/10 text-[#a5abc8] font-label text-label-md pointer-events-none"
                >
                  {caption || (
                    <>
                      <span>Day</span>
                      <span className="font-headline text-title-md text-white tabular-nums w-[3ch] text-right">{state.day}</span>
                      <span>of 365</span>
                    </>
                  )}
                </div>
              )}
              {ready && (
                <div aria-hidden="true" className="absolute right-3 bottom-4 sm:right-4 sm:bottom-5 flex gap-1.5 pointer-events-none">
                  {[0, 1, 2, 3].map((i) => (
                    <span
                      key={i}
                      className="w-2 h-2 rounded-full"
                      style={{ background: i === state.step ? "#9DB2F5" : "rgba(255,255,255,.25)" }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="lg:hidden max-w-7xl mx-auto px-4 sm:px-6 pb-10">{extra}</div>
    </section>
  );
}

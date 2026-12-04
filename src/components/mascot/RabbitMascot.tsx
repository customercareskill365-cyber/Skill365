"use client";

import React, { useEffect, useRef, useState } from "react";

interface MascotAction {
  id: string;
  /** Sprite strip: N frames side by side, each square. */
  strip: string;
  frames: number;
  fps: number;
  /** Total play time in ms (the strip loops until then). */
  durationMs: number;
  label: string;
}

const IDLE_SPRITE = "/mascot/walk.png";

const MASCOT_ACTIONS: MascotAction[] = [
  { id: "run", strip: "/mascot/anim/run.png", frames: 6, fps: 12, durationMs: 1500, label: "Running!" },
  { id: "roll", strip: "/mascot/anim/roll.png", frames: 6, fps: 9, durationMs: 1500, label: "Rolling over!" },
  { id: "backflip", strip: "/mascot/anim/backflip.png", frames: 14, fps: 14, durationMs: 1100, label: "Backflip!" },
  { id: "laugh", strip: "/mascot/anim/laugh.png", frames: 12, fps: 10, durationMs: 1400, label: "Haha!" },
  { id: "walk-fast", strip: "/mascot/anim/walk-fast.png", frames: 6, fps: 12, durationMs: 1500, label: "Walking fast!" },
  { id: "jump", strip: "/mascot/anim/jump.png", frames: 12, fps: 12, durationMs: 1100, label: "Boing!" },
];

const PRELOAD_SPRITES = [IDLE_SPRITE, ...MASCOT_ACTIONS.map((action) => action.strip)];

export function RabbitMascot() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [frame, setFrame] = useState(0);
  const [clickSeq, setClickSeq] = useState(0);
  const nextIndexRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimers = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (tickRef.current) clearInterval(tickRef.current);
    timerRef.current = null;
    tickRef.current = null;
  };

  useEffect(() => {
    PRELOAD_SPRITES.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
    return stopTimers;
  }, []);

  const handleClick = () => {
    const idx = nextIndexRef.current;
    nextIndexRef.current = (idx + 1) % MASCOT_ACTIONS.length;
    const action = MASCOT_ACTIONS[idx];

    stopTimers();
    setActiveIndex(idx);
    setFrame(0);
    setClickSeq((seq) => seq + 1);

    // Real frame-by-frame animation: step through the drawn frames, looping until done.
    let f = 0;
    tickRef.current = setInterval(() => {
      f = (f + 1) % action.frames;
      setFrame(f);
    }, 1000 / action.fps);

    timerRef.current = setTimeout(() => {
      stopTimers();
      setActiveIndex(null);
    }, action.durationMs);
  };

  const activeAction = activeIndex !== null ? MASCOT_ACTIONS[activeIndex] : null;

  return (
    <div className="relative inline-flex items-center shrink-0">
      <button
        type="button"
        data-testid="rabbit-mascot"
        onClick={handleClick}
        aria-label="Skill 365 Rabbit Mascot — click for a reaction"
        title="Click me for a trick!"
        className="relative inline-flex items-center justify-center w-12 h-14 sm:w-14 sm:h-16 -my-1 rounded-full hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change cursor-pointer select-none"
      >
        {activeAction ? (
          <span
            role="img"
            data-testid="mascot-sprite"
            data-frame={frame}
            aria-label={`Skill 365 Rabbit Mascot — ${activeAction.label}`}
            className="pointer-events-none block w-14 h-14 sm:w-16 sm:h-16 drop-shadow-md"
            style={{
              backgroundImage: `url(${activeAction.strip})`,
              backgroundRepeat: "no-repeat",
              backgroundSize: `${activeAction.frames * 100}% 100%`,
              backgroundPosition: `${(frame / (activeAction.frames - 1)) * 100}% 0`,
            }}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={IDLE_SPRITE}
            alt="Skill 365 Rabbit Mascot"
            draggable={false}
            className="w-12 h-14 sm:w-14 sm:h-16 object-contain drop-shadow-md pointer-events-none"
          />
        )}
      </button>


      {activeAction && (
        <span className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-1 z-40">
          <span
            key={`mascot-pill-${clickSeq}`}
            data-testid="mascot-reaction"
            role="status"
            aria-live="polite"
            className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-container-lowest dark:bg-surface-container-high text-primary border border-primary/30 shadow-md font-label text-[11px] leading-4 whitespace-nowrap animate-mascot-pop"
          >
            {activeAction.label}
          </span>
        </span>
      )}
    </div>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";

interface MascotAction {
  id: string;
  src: string;
  animClass: string;
  label: string;
}

const IDLE_SPRITE = "/mascot/walk.png";

const MASCOT_ACTIONS: MascotAction[] = [
  { id: "run", src: "/mascot/run.png", animClass: "animate-mascot-run", label: "Running!" },
  { id: "roll", src: "/mascot/roll.png", animClass: "animate-mascot-roll", label: "Rolling over!" },
  { id: "backflip", src: "/mascot/backflip.png", animClass: "animate-mascot-backflip", label: "Backflip!" },
  { id: "laugh", src: "/mascot/laugh.png", animClass: "animate-mascot-laugh", label: "Haha!" },
  { id: "walk-fast", src: "/mascot/walk-fast.png", animClass: "animate-mascot-walk-fast", label: "Walking fast!" },
  { id: "jump", src: "/mascot/jump.png", animClass: "animate-mascot-jump", label: "Boing!" },
];

const PRELOAD_SPRITES = [IDLE_SPRITE, ...MASCOT_ACTIONS.map((action) => action.src)];
const IDLE_TIMEOUT_MS = 1100;

export function RabbitMascot() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [clickSeq, setClickSeq] = useState(0);
  const nextIndexRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    PRELOAD_SPRITES.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleClick = () => {
    const idx = nextIndexRef.current;
    nextIndexRef.current = (idx + 1) % MASCOT_ACTIONS.length;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    setActiveIndex(idx);
    setClickSeq((seq) => seq + 1);

    timerRef.current = setTimeout(() => {
      setActiveIndex(null);
      timerRef.current = null;
    }, IDLE_TIMEOUT_MS);
  };

  const activeAction = activeIndex !== null ? MASCOT_ACTIONS[activeIndex] : null;
  const currentSrc = activeAction ? activeAction.src : IDLE_SPRITE;
  const currentAnimClass = activeAction ? activeAction.animClass : "animate-mascot-idle";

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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={activeAction ? `mascot-action-${clickSeq}` : "mascot-idle"}
          src={currentSrc}
          alt={
            activeAction
              ? `Skill 365 Rabbit Mascot — ${activeAction.label}`
              : "Skill 365 Rabbit Mascot"
          }
          draggable={false}
          className={`w-12 h-14 sm:w-14 sm:h-16 object-contain drop-shadow-md pointer-events-none ${currentAnimClass}`}
        />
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

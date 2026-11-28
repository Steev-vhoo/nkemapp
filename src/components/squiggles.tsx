import type React from "react";

/** Decorative brush-stroke squiggles, inspired by playful poster art. */
export function HeroSquiggles() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 390 430"
      preserveAspectRatio="xMidYMin slice"
      fill="none"
      strokeLinecap="round"
      strokeWidth={18}
      className="pointer-events-none absolute inset-x-0 top-0 h-[430px] w-full"
    >
      <path className="draw" pathLength={1} style={{ "--d": "0ms" } as React.CSSProperties} d="M-20 70 C 60 10, 120 130, 200 80 S 330 10, 420 60" stroke="#FFB3CF" />
      <path className="draw" pathLength={1} style={{ "--d": "200ms" } as React.CSSProperties} d="M-10 330 C 40 230, 140 290, 160 210 S 270 140, 300 60" stroke="#F26B1D" />
      <path className="draw" pathLength={1} style={{ "--d": "400ms" } as React.CSSProperties} d="M250 440 C 290 350, 420 350, 400 260" stroke="#2F6FEB" />
      <path className="draw" pathLength={1} style={{ "--d": "550ms" } as React.CSSProperties} d="M30 -20 C 50 40, 100 40, 120 10" stroke="#FFC633" />
      <path className="draw" pathLength={1} style={{ "--d": "700ms" } as React.CSSProperties} d="M330 150 C 360 200, 350 260, 410 290" stroke="#1FA35B" />
    </svg>
  );
}

export function CornerSquiggle({ color = "#FFB3CF", className = "" }: { color?: string; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      width="180"
      height="150"
      viewBox="0 0 180 150"
      fill="none"
      strokeLinecap="round"
      strokeWidth={16}
      className={`pointer-events-none absolute right-0 top-0 ${className}`}
    >
      <path d="M30 -10 C 60 60, 130 30, 150 90 S 190 140, 210 130" stroke={color} />
      <path d="M90 -20 C 110 20, 150 30, 190 10" stroke="#FFC633" />
    </svg>
  );
}

export function BottomSquiggle() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 390 260"
      fill="none"
      strokeLinecap="round"
      strokeWidth={18}
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[260px] w-full"
    >
      <path d="M200 280 C 230 180, 330 220, 350 140 S 400 90, 420 100" stroke="#FFC633" />
      <path d="M-20 230 C 40 170, 90 260, 150 220" stroke="#FFB3CF" />
    </svg>
  );
}

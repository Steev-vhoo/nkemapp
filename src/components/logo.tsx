type MarkProps = {
  size?: number;
  left?: string;
  right?: string;
  className?: string;
  title?: string;
};

/** The Nkem heart: two strokes (you and your person), the right one ending in a little message tail. */
export function HeartMark({ size = 32, left = "#D6246E", right = "#F26B1D", className, title }: MarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={13}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path d="M50 30 C 36 8, 6 14, 10 38 C 13 56, 34 72, 50 86" stroke={left} />
      <path d="M50 30 C 64 8, 94 14, 90 38 C 87 56, 66 72, 50 86 C 42 92, 32 95, 22 92" stroke={right} />
    </svg>
  );
}

export function Logo({ size = "md", beat = false }: { size?: "sm" | "md" | "lg"; beat?: boolean }) {
  const s = {
    sm: { mark: 28, text: "text-2xl", gap: "gap-1.5" },
    md: { mark: 40, text: "text-4xl", gap: "gap-2" },
    lg: { mark: 56, text: "text-[3.75rem]", gap: "gap-2.5" },
  }[size];
  return (
    <span className={`inline-flex items-center ${s.gap}`}>
      <HeartMark size={s.mark} className={beat ? "heartbeat" : undefined} />
      <span className={`font-display font-extrabold leading-none tracking-[-0.05em] ${s.text}`}>nkem</span>
      <span className="sr-only">Nkem</span>
    </span>
  );
}

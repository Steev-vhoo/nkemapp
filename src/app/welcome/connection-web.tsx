import type { CSSProperties } from "react";
import { initials } from "@/lib/constants";

export type WebPerson = { id: string; name: string; colour: string };

const PALETTE: Record<string, { line: string; fill: string; text: string }> = {
  pink: { line: "#D6246E", fill: "#FFE1EC", text: "#B8165A" },
  blue: { line: "#2F6FEB", fill: "#E1EBFF", text: "#1D4FB8" },
  yellow: { line: "#FFC633", fill: "#FFF1C7", text: "#8A5A00" },
  green: { line: "#1FA35B", fill: "#DDF4E6", text: "#157A43" },
};

const W = 390;
const H = 440;
const CX = W / 2;
const CY = H / 2;
const MAX_NODES = 10;

type Node = WebPerson & { x: number; y: number; lx: number; ly: number; anchor: "start" | "middle" | "end"; more?: number };

function radiusFor(count: number) {
  return count <= 4 ? 30 : count <= 6 ? 26 : 22;
}

function layout(people: WebPerson[]): Node[] {
  const shown = people.slice(0, people.length > MAX_NODES ? MAX_NODES - 1 : MAX_NODES);
  const extra = people.length - shown.length;
  const all: (WebPerson & { more?: number })[] = extra > 0
    ? [...shown, { id: "more", name: `+${extra}`, colour: "pink", more: extra }]
    : shown;
  const n = all.length;
  const r = radiusFor(n);
  return all.map((p, i) => {
    // Spread around an ellipse, alternating inner and outer rings so it reads as a web.
    const angle = -Math.PI / 2 + (i / n) * Math.PI * 2 + (n > 1 ? 0.18 : 0);
    const ring = n > 5 && i % 2 === 1 ? 0.7 : 1;
    const rx = 140 * ring;
    const ry = 170 * ring;
    const x = CX + Math.cos(angle) * rx;
    const y = CY + Math.sin(angle) * ry;
    // Put the name on the outer side of the circle, away from the lines into the middle.
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    if (sin < -0.55) {
      // Top of the web: the line arrives from below, so the side is free (and the heading is above).
      return { ...p, x, y, lx: x + (cos >= 0 ? r + 9 : -r - 9), ly: y + 5, anchor: cos >= 0 ? ("start" as const) : ("end" as const) };
    }
    return { ...p, x, y, lx: x, ly: y + r + 20, anchor: "middle" as const };
  });
}

/** A gently curved path from a to b, bowing to one side so links look hand-drawn. */
function curve(ax: number, ay: number, bx: number, by: number, bow: number) {
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx + (-dy / len) * bow;
  const cy = my + (dx / len) * bow;
  return `M ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
}

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

export function ConnectionWeb({ people, youLabel }: { people: WebPerson[]; youLabel: string }) {
  const nodes = layout(people);
  const r = radiusFor(nodes.length);
  const empty = nodes.length === 0;

  // Ghost nodes invite the user to add people when the web is empty.
  const ghosts = empty
    ? [0, 1, 2].map((i) => {
        const angle = -Math.PI / 2 + (i / 3) * Math.PI * 2 + 0.4;
        return { x: CX + Math.cos(angle) * 130, y: CY + Math.sin(angle) * 150 };
      })
    : [];

  const sparkles = [
    { x: 40, y: 60, c: "#FFC633", t: 2.6 },
    { x: 350, y: 90, c: "#2F6FEB", t: 3.4 },
    { x: 30, y: 330, c: "#1FA35B", t: 3 },
    { x: 360, y: 370, c: "#D6246E", t: 2.2 },
    { x: 200, y: 20, c: "#F26B1D", t: 3.8 },
    { x: 120, y: 420, c: "#FFC633", t: 2.9 },
    { x: 300, y: 425, c: "#2F6FEB", t: 3.1 },
  ];

  const linkBase = 250;
  const step = Math.min(160, 1200 / Math.max(nodes.length, 1));

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full overflow-visible"
      role="img"
      aria-label={
        empty
          ? "Your web of connections. It's empty for now."
          : `Your web of connections: you in the middle, linked to ${people.map((p) => p.name).join(", ")}.`
      }
    >
      {/* Soft background loops */}
      <g fill="none" strokeLinecap="round" strokeWidth={14} opacity={0.35}>
        <path className="draw" pathLength={1} style={delay(0)} d="M -20 80 C 60 20, 120 140, 200 90 S 330 20, 420 70" stroke="#FFB3CF" />
        <path className="draw" pathLength={1} style={delay(150)} d="M -20 380 C 50 330, 110 430, 190 400 S 320 330, 420 380" stroke="#FFD978" />
      </g>

      {/* Faint orbits */}
      <g fill="none" stroke="#C9B3A8" strokeWidth={1.5} strokeDasharray="3 7" opacity={0.6}>
        <ellipse className="fade-in" style={delay(200)} cx={CX} cy={CY} rx={140} ry={170} />
        <ellipse className="fade-in" style={delay(300)} cx={CX} cy={CY} rx={98} ry={119} />
      </g>

      {sparkles.map((s, i) => (
        <circle
          key={i}
          className="twinkle"
          style={{ "--t": `${s.t}s`, "--d": `${i * 300}ms` } as CSSProperties}
          cx={s.x}
          cy={s.y}
          r={4}
          fill={s.c}
        />
      ))}

      {/* Threads between neighbours make it a web */}
      {nodes.length > 2 && (
        <g fill="none" strokeLinecap="round" strokeWidth={2.5} strokeDasharray="1 0">
          {nodes.map((a, i) => {
            const b = nodes[(i + 1) % nodes.length];
            const p = PALETTE[a.colour] ?? PALETTE.pink;
            return (
              <path
                key={`ring-${a.id}`}
                className="draw"
                pathLength={1}
                style={delay(linkBase + nodes.length * step + 200 + i * 90)}
                d={curve(a.x, a.y, b.x, b.y, 18)}
                stroke={p.line}
                opacity={0.35}
              />
            );
          })}
        </g>
      )}

      {/* Main links from you to each person */}
      <g fill="none" strokeLinecap="round" strokeWidth={6}>
        {nodes.map((n, i) => {
          const p = PALETTE[n.colour] ?? PALETTE.pink;
          return (
            <path
              key={`link-${n.id}`}
              className="draw"
              pathLength={1}
              style={delay(linkBase + i * step)}
              d={curve(CX, CY, n.x, n.y, i % 2 ? 26 : -26)}
              stroke={n.more ? "#C9B3A8" : p.line}
            />
          );
        })}
        {ghosts.map((g, i) => (
          <path
            key={`ghost-link-${i}`}
            className="fade-in"
            style={delay(400 + i * 150)}
            d={curve(CX, CY, g.x, g.y, i % 2 ? 22 : -22)}
            stroke="#C9B3A8"
            strokeWidth={3}
            strokeDasharray="6 10"
          />
        ))}
      </g>

      {/* People */}
      {nodes.map((n, i) => {
        const p = PALETTE[n.colour] ?? PALETTE.pink;
        const appear = linkBase + i * step + 650;
        return (
          <g key={n.id} className="float" style={{ "--t": `${4 + (i % 3)}s`, "--d": `${appear + 600}ms` } as CSSProperties}>
            <g className="pop" style={delay(appear)}>
              <circle cx={n.x} cy={n.y} r={r + 5} fill="#FFFFFF" />
              <circle cx={n.x} cy={n.y} r={r} fill={n.more ? "#FBF3EC" : p.fill} stroke={n.more ? "#C9B3A8" : p.line} strokeWidth={3} />
              <text
                x={n.x}
                y={n.y + 5}
                textAnchor="middle"
                fontSize={r > 22 ? 15 : 13}
                fontWeight={800}
                fill={n.more ? "#6B5F66" : p.text}
                fontFamily="var(--font-jakarta), sans-serif"
              >
                {n.more ? n.name : initials(n.name)}
              </text>
              {!n.more && (
                <text
                  x={n.lx}
                  y={n.ly}
                  textAnchor={n.anchor}
                  fontSize={13}
                  fontWeight={700}
                  fill="#1E1A1D"
                  fontFamily="var(--font-jakarta), sans-serif"
                >
                  {n.name.length > 12 ? `${n.name.slice(0, 11)}…` : n.name}
                </text>
              )}
            </g>
          </g>
        );
      })}

      {ghosts.map((g, i) => (
        <g key={`ghost-${i}`} className="float" style={{ "--t": `${4 + i}s` } as CSSProperties}>
          <g className="pop" style={delay(700 + i * 150)}>
            <circle cx={g.x} cy={g.y} r={24} fill="#FFFFFF" stroke="#C9B3A8" strokeWidth={2.5} strokeDasharray="5 6" />
            <path d={`M ${g.x - 8} ${g.y} H ${g.x + 8} M ${g.x} ${g.y - 8} V ${g.y + 8}`} stroke="#6B5F66" strokeWidth={2.5} strokeLinecap="round" />
          </g>
        </g>
      ))}

      {/* You, in the middle */}
      <g className="pop" style={delay(0)}>
        <circle className="pulse-ring" cx={CX} cy={CY} r={44} fill="none" stroke="#D6246E" strokeWidth={3} />
        <circle cx={CX} cy={CY} r={46} fill="#FFFFFF" />
        <circle cx={CX} cy={CY} r={42} fill="#FFFFFF" stroke="#1E1A1D" strokeWidth={3} />
        <g className="heartbeat">
          <g transform={`translate(${CX - 20} ${CY - 27}) scale(0.4)`} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={13}>
            <path d="M50 30 C 36 8, 6 14, 10 38 C 13 56, 34 72, 50 86" stroke="#D6246E" />
            <path d="M50 30 C 64 8, 94 14, 90 38 C 87 56, 66 72, 50 86 C 42 92, 32 95, 22 92" stroke="#F26B1D" />
          </g>
        </g>
        <text
          x={CX}
          y={CY + 27}
          textAnchor="middle"
          fontSize={12}
          fontWeight={800}
          fill="#1E1A1D"
          fontFamily="var(--font-jakarta), sans-serif"
        >
          {youLabel.length > 10 ? "You" : youLabel}
        </text>
      </g>
    </svg>
  );
}

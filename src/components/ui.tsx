import Link from "next/link";
import type { ReactNode } from "react";
import { BackIcon } from "./icons";

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      transitionTypes={["nav-back"]}
      className="press flex h-11 w-11 items-center justify-center rounded-full bg-white"
    >
      <BackIcon size={22} />
    </Link>
  );
}

export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="font-display text-[2.125rem] font-extrabold leading-[1.05] tracking-[-0.03em]">{children}</h1>
  );
}

/** A radio or checkbox rendered as a pill. Works without JavaScript. */
export function ChoiceChip({
  name,
  value,
  label,
  type = "radio",
  defaultChecked,
  required,
}: {
  name: string;
  value: string;
  label: string;
  type?: "radio" | "checkbox";
  defaultChecked?: boolean;
  required?: boolean;
}) {
  return (
    <label className="cursor-pointer">
      <input
        type={type}
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        required={required}
        className="peer sr-only"
      />
      <span className="flex h-10 items-center rounded-full bg-white px-4 text-sm font-semibold transition-colors peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-blue">
        {label}
      </span>
    </label>
  );
}

export function PillButton({
  active,
  onClick,
  children,
  activeClass = "bg-pink text-white",
  idleClass = "bg-white text-ink",
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  activeClass?: string;
  idleClass?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`h-9 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${active ? activeClass : idleClass}`}
    >
      {children}
    </button>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[18px] bg-white p-4 ${className}`}>{children}</div>;
}

export function ListSkeleton({ rows = 3, height = "h-24" }: { rows?: number; height?: string }) {
  return (
    <div className="flex flex-col gap-2.5" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className={`skeleton ${height}`} />
      ))}
    </div>
  );
}

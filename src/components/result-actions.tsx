"use client";

import { useState, useTransition } from "react";
import { toggleSaved } from "@/app/actions";
import { CheckIcon, CopyIcon, HeartIcon, ShareIcon } from "./icons";

export function CopyButton({ text, compact = false }: { text: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Older browsers: fall back to a hidden textarea.
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      el.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }
  return (
    <button
      type="button"
      onClick={copy}
      className="flex h-10 items-center gap-1.5 rounded-xl border-[1.5px] border-ink bg-white px-3.5 text-[13px] font-bold"
    >
      {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
      {copied ? "Copied" : compact ? "Copy" : "Copy"}
      <span className="sr-only" aria-live="polite">
        {copied ? "Copied to clipboard" : ""}
      </span>
    </button>
  );
}

/** Opens the phone's share sheet (WhatsApp, SMS…), or WhatsApp on desktop. */
export function ShareButton({ text, label = "Share" }: { text: string; label?: string }) {
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }
  return (
    <button
      type="button"
      onClick={share}
      className="flex h-10 items-center gap-1.5 rounded-xl bg-orange px-3.5 text-[13px] font-bold text-ink"
    >
      <ShareIcon size={16} />
      {label}
    </button>
  );
}

export function SaveButton({ id, initial }: { id: string; initial: boolean }) {
  const [saved, setSavedState] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved" : "Save"}
      disabled={pending}
      onClick={() => {
        const next = !saved;
        setSavedState(next);
        start(async () => {
          try {
            await toggleSaved(id, next);
          } catch {
            setSavedState(!next);
          }
        });
      }}
      className="ml-auto flex h-10 w-10 items-center justify-center rounded-xl bg-pink-soft text-pink-dark disabled:opacity-60"
    >
      <HeartIcon size={18} filled={saved} />
    </button>
  );
}

"use client";

import { useState, useTransition, type CSSProperties } from "react";
import Link from "next/link";
import { setReminderDone } from "@/app/actions";
import { colourStyle, initials } from "@/lib/constants";
import { dueLabel } from "@/lib/dates";
import { CheckIcon } from "./icons";

export type ReminderItem = {
  id: string;
  text: string;
  dueDate: string;
  friendId?: string;
  friendName?: string;
  friendColour?: string;
};

/** Reminders with a tick-off circle. Ticked items fade out. */
export function ReminderList({ items, showPerson = false }: { items: ReminderItem[]; showPerson?: boolean }) {
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [, start] = useTransition();
  const visible = items.filter((r) => !done[r.id]);

  if (visible.length === 0) {
    return items.length > 0 ? (
      <p className="rounded-[16px] bg-green-soft px-4 py-3 text-sm font-semibold text-green-dark">All done. Nice work!</p>
    ) : null;
  }

  return (
    <ul className="flex flex-col gap-2">
      {visible.map((r, i) => {
        const label = dueLabel(r.dueDate);
        const overdue = label === "Overdue";
        const c = r.friendColour ? colourStyle(r.friendColour) : null;
        return (
          <li key={r.id} className="rise flex items-center gap-3 rounded-[16px] bg-white py-2.5 pl-2.5 pr-3" style={{ "--i": i } as CSSProperties}>
            <button
              type="button"
              aria-label={`Mark done: ${r.text}`}
              onClick={() => {
                setDone((d) => ({ ...d, [r.id]: true }));
                start(async () => {
                  try {
                    await setReminderDone(r.id, true);
                  } catch {
                    setDone((d) => ({ ...d, [r.id]: false }));
                  }
                });
              }}
              className="group flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#C9B3A8] text-transparent group-hover:border-green group-hover:text-green">
                <CheckIcon size={13} />
              </span>
            </button>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm font-semibold leading-snug">{r.text}</span>
              <span className={`text-xs font-bold ${overdue ? "text-pink-dark" : "text-muted"}`}>{label}</span>
            </div>
            {showPerson && r.friendId && r.friendName && c && (
              <Link
                href={`/people/${r.friendId}`}
                transitionTypes={["nav-forward"]}
                aria-label={`Open ${r.friendName}`}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${c.soft} ${c.text}`}
              >
                {initials(r.friendName)}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

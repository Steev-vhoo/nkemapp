"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { CheckInTrigger } from "@/components/check-in-sheet";
import { SparkleIcon } from "@/components/icons";
import { ReminderList, type ReminderItem } from "@/components/reminder-list";
import { colourStyle, RELATIONSHIP_FILTERS } from "@/lib/constants";

export type PersonCard = {
  id: string;
  name: string;
  colour: string;
  relationship: string;
  tag: string;
  summary: string;
  lastTalked: string;
  overdue: boolean;
  event: string | null;
};

const FILTER_STYLES: Record<string, string> = {
  all: "bg-white text-ink",
  partner: "bg-pink-soft text-pink-dark",
  friends: "bg-blue-soft text-blue-dark",
  family: "bg-yellow-soft text-yellow-dark",
  coworker: "bg-green-soft text-green-dark",
};

function matches(filter: string, rel: string) {
  if (filter === "all") return true;
  if (filter === "friends") return rel === "close_friend" || rel === "new";
  return rel === filter;
}

export function PeopleList({
  people,
  reminders,
  nudge,
}: {
  people: PersonCard[];
  reminders: ReminderItem[];
  nudge: { id: string; name: string; since: string | null } | null;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const q = query.trim().toLowerCase();
  const shown = people.filter(
    (p) => matches(filter, p.relationship) && (!q || `${p.name} ${p.tag} ${p.summary}`.toLowerCase().includes(q)),
  );

  return (
    <div className="relative flex flex-col gap-3.5 px-5 pt-3.5">
      <div>
        <label htmlFor="search" className="sr-only">
          Search your people
        </label>
        <input
          id="search"
          type="search"
          placeholder="Search your people"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-[46px] w-full rounded-[14px] bg-white px-4 text-sm placeholder:text-[#8f8189] focus:outline-none focus:ring-2 focus:ring-pink"
        />
      </div>

      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        {RELATIONSHIP_FILTERS.map((f) => {
          const active = filter === f.value;
          const count = f.value === "all" ? ` · ${people.length}` : "";
          return (
            <button
              key={f.value}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(f.value)}
              className={`h-9 shrink-0 rounded-full px-3.5 text-[13px] font-semibold ${
                active ? "bg-ink text-white" : FILTER_STYLES[f.value]
              }`}
            >
              {f.label}
              {count}
            </button>
          );
        })}
      </div>

      <div className="rise flex items-center gap-3 rounded-[18px] bg-white py-3 pl-4 pr-3">
        <div className="flex-1">
          <p className="text-sm font-bold">Daily check-in</p>
          <p className="text-[13px] leading-snug text-muted">Talked to someone today? Log it and get ideas to follow up.</p>
        </div>
        <CheckInTrigger
          people={people.map((p) => ({ id: p.id, name: p.name, colour: p.colour }))}
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-pink px-3.5 text-[13px] font-bold text-white"
        >
          <SparkleIcon size={15} />
          Check in
        </CheckInTrigger>
      </div>

      {reminders.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-[13px] font-bold">Coming up</h2>
          <ReminderList items={reminders} showPerson />
        </section>
      )}

      {nudge && (
        <div className="rise flex items-center gap-3 rounded-[18px] bg-orange py-3 pl-4 pr-3">
          <p className="flex-1 text-sm leading-snug text-ink">
            {nudge.since ? (
              <>
                It&apos;s been <strong>{nudge.since}</strong> since you talked to {nudge.name}.
              </>
            ) : (
              <>
                When did you last talk to <strong>{nudge.name}</strong>?
              </>
            )}
          </p>
          <Link
            href={`/people/${nudge.id}`}
            transitionTypes={["nav-forward"]}
            className="press flex h-10 shrink-0 items-center rounded-xl bg-ink px-3.5 text-[13px] font-bold text-white"
          >
            Say hi
          </Link>
        </div>
      )}

      <ul className="flex flex-col gap-2.5">
        {shown.map((p, i) => {
          const c = colourStyle(p.colour);
          return (
            <li key={`${filter}-${p.id}`} className="rise" style={{ "--i": i } as CSSProperties}>
              <Link
                href={`/people/${p.id}`}
                transitionTypes={["nav-forward"]}
                className="press flex gap-3 rounded-[18px] bg-white p-3.5"
              >
                <Avatar name={p.name} colour={p.colour} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-base font-bold">{p.name}</span>
                    <span className={`shrink-0 rounded-[10px] px-2 py-0.5 text-[11px] font-bold ${c.soft} ${c.text}`}>
                      {p.tag}
                    </span>
                  </div>
                  {p.summary && <span className="line-clamp-2 text-[13px] leading-snug text-muted">{p.summary}</span>}
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full ${p.overdue ? "bg-orange" : "bg-green"}`}
                    />
                    <span>{p.lastTalked}</span>
                    {p.event && <span className="font-bold text-pink-dark">· {p.event}</span>}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      {shown.length === 0 && <p className="py-6 text-center text-sm text-muted">No one matches that yet.</p>}
    </div>
  );
}

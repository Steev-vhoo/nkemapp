"use client";

import { useState, useTransition, type ReactNode } from "react";
import type React from "react";
import Link from "next/link";
import { createFriend, deleteFriend, updateFriend, type FriendInputValues } from "@/app/actions";
import {
  AGE_RANGES,
  AREAS,
  BUDGETS,
  CARE_STYLES,
  COMM_STYLES,
  INTEREST_SUGGESTIONS,
  KNOWN_FOR,
  RELATIONSHIPS,
  VIBES,
} from "@/lib/constants";
import { CloseIcon } from "./icons";

type Values = {
  name: string;
  relationship: string;
  relationshipDetail: string;
  ageRange: string;
  area: string;
  howMet: string;
  knownFor: string;
  interests: string[];
  careStyle: string;
  commStyle: string;
  vibe: string;
  budget: string;
  avoid: string;
  birthday: string;
  notes: string;
};

const EMPTY: Values = {
  name: "",
  relationship: "",
  relationshipDetail: "",
  ageRange: "",
  area: "",
  howMet: "",
  knownFor: "",
  interests: [],
  careStyle: "",
  commStyle: "",
  vibe: "",
  budget: "",
  avoid: "",
  birthday: "",
  notes: "",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const STEPS = 8;

export function FriendWizard({
  friendId,
  initial,
}: {
  friendId?: string;
  initial?: Partial<Values>;
}) {
  const editing = Boolean(friendId);
  const [v, setV] = useState<Values>({ ...EMPTY, ...initial });
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [customInterest, setCustomInterest] = useState("");
  const [pending, start] = useTransition();

  const set = <K extends keyof Values>(key: K, value: Values[K]) => setV((prev) => ({ ...prev, [key]: value }));
  const name = v.name.trim() || "them";

  const canContinue = step === 0 ? v.name.trim().length > 0 : step === 1 ? Boolean(v.relationship) : true;

  function submit() {
    setError(null);
    const payload: FriendInputValues = { ...v };
    start(async () => {
      const result = editing ? await updateFriend(friendId!, payload) : await createFriend(payload);
      if (result?.error) setError(result.error);
    });
  }

  function next() {
    if (!canContinue) return;
    if (step < STEPS - 1) setStep(step + 1);
    else submit();
  }

  const [bMonth, bDay] = v.birthday ? v.birthday.split("-") : ["", ""];

  const steps: { title: string; hint?: string; body: ReactNode }[] = [
    {
      title: editing ? "Their name" : "Who would you like to keep close?",
      hint: "Just a first name or nickname is fine.",
      body: (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="name" className="text-[13px] font-bold">
            Name
          </label>
          <input
            id="name"
            autoFocus
            maxLength={60}
            value={v.name}
            onChange={(e) => set("name", e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && next()}
            placeholder="e.g. Efua"
            className="field"
          />
        </div>
      ),
    },
    {
      title: `Who is ${name} to you?`,
      hint: "This shapes the tone of messages and whether we suggest dates or hangouts.",
      body: (
        <div className="flex flex-col gap-4">
          <fieldset className="flex flex-col gap-2.5">
            <legend className="sr-only">Relationship</legend>
            {RELATIONSHIPS.map((r) => {
              const checked = v.relationship === r.value;
              return (
                <label
                  key={r.value}
                  className={`flex h-[58px] cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 text-[15px] ${
                    checked ? "border-pink bg-pink-soft font-bold" : "border-transparent bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="relationship"
                    value={r.value}
                    checked={checked}
                    onChange={() => set("relationship", r.value)}
                    className="h-5 w-5 accent-pink"
                  />
                  {r.label}
                </label>
              );
            })}
          </fieldset>
          {v.relationship && v.relationship !== "partner" && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="detail" className="text-[13px] font-bold">
                More specifically <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id="detail"
                maxLength={40}
                value={v.relationshipDetail}
                onChange={(e) => set("relationshipDetail", e.target.value)}
                placeholder={v.relationship === "family" ? "e.g. Sister, Auntie, Dad" : "e.g. Gym buddy, Mentor"}
                className="field"
              />
            </div>
          )}
        </div>
      ),
    },
    {
      title: `A bit about ${name}`,
      hint: "Helps us suggest things that fit their stage of life and where they are.",
      body: (
        <div className="flex flex-col gap-5">
          <Chips label="Age range" options={AGE_RANGES} value={v.ageRange} onChange={(x) => set("ageRange", x)} />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="area" className="text-[13px] font-bold">
              Where do they live?
            </label>
            <select id="area" value={v.area} onChange={(e) => set("area", e.target.value)} className="field">
              <option value="">Choose an area</option>
              {AREAS.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </div>
        </div>
      ),
    },
    {
      title: `How do you know ${name}?`,
      body: (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="howMet" className="text-[13px] font-bold">
              How did you meet?
            </label>
            <input
              id="howMet"
              maxLength={200}
              value={v.howMet}
              onChange={(e) => set("howMet", e.target.value)}
              placeholder="e.g. Uni at Legon, church choir, work"
              className="field"
            />
          </div>
          <Chips label="How long?" options={KNOWN_FOR} value={v.knownFor} onChange={(x) => set("knownFor", x)} />
        </div>
      ),
    },
    {
      title: `What does ${name} love?`,
      hint: "Pick as many as fit, or add your own.",
      body: (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {[...new Set([...INTEREST_SUGGESTIONS, ...v.interests])].map((i) => {
              const on = v.interests.includes(i);
              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set("interests", on ? v.interests.filter((x) => x !== i) : [...v.interests, i])}
                  className={`h-10 rounded-full px-4 text-sm font-semibold ${on ? "bg-ink text-white" : "bg-white"}`}
                >
                  {i}
                </button>
              );
            })}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const val = customInterest.trim();
              if (val && !v.interests.includes(val) && v.interests.length < 15) set("interests", [...v.interests, val]);
              setCustomInterest("");
            }}
          >
            <label htmlFor="custom" className="sr-only">
              Add an interest
            </label>
            <input
              id="custom"
              maxLength={40}
              value={customInterest}
              onChange={(e) => setCustomInterest(e.target.value)}
              placeholder="Add something else, e.g. Waakye"
              className="field flex-1"
            />
            <button type="submit" className="h-[52px] rounded-[14px] bg-white px-4 text-sm font-bold">
              Add
            </button>
          </form>
        </div>
      ),
    },
    {
      title: `How does ${name} feel most cared for?`,
      hint: "Go with your gut. You can change it later.",
      body: (
        <fieldset className="flex flex-col gap-2.5">
          <legend className="sr-only">Feels cared for through</legend>
          {CARE_STYLES.map((c) => {
            const checked = v.careStyle === c.value;
            return (
              <label
                key={c.value}
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 px-4 py-3 ${
                  checked ? "border-pink bg-pink-soft" : "border-transparent bg-white"
                }`}
              >
                <input
                  type="radio"
                  name="care"
                  checked={checked}
                  onChange={() => set("careStyle", c.value)}
                  className="mt-0.5 h-5 w-5 accent-pink"
                />
                <span className="flex flex-col">
                  <span className="text-[15px] font-bold">{c.label}</span>
                  <span className="text-[13px] text-muted">{c.hint}</span>
                </span>
              </label>
            );
          })}
        </fieldset>
      ),
    },
    {
      title: `How do you two keep in touch?`,
      body: (
        <div className="flex flex-col gap-5">
          <Chips label={`${name} prefers`} options={COMM_STYLES} value={v.commStyle} onChange={(x) => set("commStyle", x)} />
          <Chips label="Their vibe" options={VIBES} value={v.vibe} onChange={(x) => set("vibe", x)} />
        </div>
      ),
    },
    {
      title: "Last few details",
      hint: "All optional, but they make suggestions much better.",
      body: (
        <div className="flex flex-col gap-5">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[13px] font-bold">Usual budget for outings</legend>
            <div className="grid grid-cols-3 gap-2">
              {BUDGETS.map((b) => {
                const on = v.budget === b.value;
                return (
                  <button
                    key={b.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set("budget", on ? "" : b.value)}
                    className={`flex h-14 flex-col items-center justify-center rounded-2xl text-sm ${on ? "bg-ink text-white" : "bg-white"}`}
                  >
                    <span className="font-extrabold">{b.label}</span>
                    <span className={`text-xs ${on ? "text-white/80" : "text-muted"}`}>{b.hint}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[13px] font-bold">Birthday</legend>
            <div className="grid grid-cols-2 gap-2">
              <label className="sr-only" htmlFor="bmonth">
                Month
              </label>
              <select
                id="bmonth"
                value={bMonth}
                onChange={(e) => set("birthday", e.target.value ? `${e.target.value}-${bDay || "01"}` : "")}
                className="field"
              >
                <option value="">Month</option>
                {MONTHS.map((m, i) => (
                  <option key={m} value={String(i + 1).padStart(2, "0")}>
                    {m}
                  </option>
                ))}
              </select>
              <label className="sr-only" htmlFor="bday">
                Day
              </label>
              <select
                id="bday"
                value={bDay}
                disabled={!bMonth}
                onChange={(e) => set("birthday", `${bMonth}-${e.target.value}`)}
                className="field disabled:opacity-50"
              >
                <option value="">Day</option>
                {Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, "0")).map((d) => (
                  <option key={d} value={d}>
                    {Number(d)}
                  </option>
                ))}
              </select>
            </div>
          </fieldset>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="avoid" className="text-[13px] font-bold">
              Anything to avoid?
            </label>
            <input
              id="avoid"
              maxLength={300}
              value={v.avoid}
              onChange={(e) => set("avoid", e.target.value)}
              placeholder="e.g. Doesn't drink, not a fan of crowds"
              className="field"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="notes" className="text-[13px] font-bold">
              Anything else Nkem should know?
            </label>
            <textarea
              id="notes"
              maxLength={600}
              value={v.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="e.g. Just started a new job, training for a 10k"
              className="field"
            />
          </div>
        </div>
      ),
    },
  ];

  const current = steps[step];

  return (
    <div className="flex min-h-dvh flex-col gap-5 px-5 pb-7 pt-6">
      <div className="flex items-center justify-between">
        <Link
          href={editing ? `/people/${friendId}` : "/people"}
          aria-label="Close"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white"
        >
          <CloseIcon />
        </Link>
        <span className="text-[13px] font-bold text-muted">
          Step {step + 1} of {STEPS}
        </span>
        {step >= 2 && step < STEPS - 1 ? (
          <button type="button" onClick={() => setStep(step + 1)} className="px-1 py-2.5 text-sm font-semibold">
            Skip
          </button>
        ) : (
          <span className="w-10" />
        )}
      </div>

      <div className="grid grid-cols-8 gap-1" aria-hidden="true">
        {Array.from({ length: STEPS }).map((_, i) => (
          <div key={i} className={`h-1.5 rounded-full ${i <= step ? "bg-pink" : "bg-[#EADBD3]"}`} />
        ))}
      </div>

      <div key={`title-${step}`} className="rise flex flex-col gap-2">
        <h1 className="font-display text-[2rem] font-extrabold leading-[1.05] tracking-[-0.03em]">{current.title}</h1>
        {current.hint && <p className="text-sm leading-relaxed text-muted">{current.hint}</p>}
      </div>

      <div key={`body-${step}`} className="rise" style={{ "--d": "60ms" } as React.CSSProperties}>
        {current.body}
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-pink-soft px-3 py-2 text-sm text-pink-dark">
          {error}
        </p>
      )}

      <div className="mt-auto flex flex-col gap-3 pt-4">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setStep(Math.max(0, step - 1))}
            disabled={step === 0 || pending}
            className="h-[52px] rounded-[14px] bg-white text-[15px] font-bold disabled:opacity-40"
          >
            Back
          </button>
          <button
            type="button"
            onClick={next}
            disabled={!canContinue || pending}
            className="h-[52px] rounded-[14px] bg-pink text-[15px] font-bold text-white disabled:opacity-50"
          >
            {pending ? "Saving…" : step === STEPS - 1 ? (editing ? "Save changes" : `Save ${name}`) : "Next"}
          </button>
        </div>
        {editing && step < STEPS - 1 && (
          <button
            type="button"
            onClick={submit}
            disabled={!v.name.trim() || !v.relationship || pending}
            className="h-11 text-sm font-bold text-pink-dark underline disabled:opacity-50"
          >
            Save changes now
          </button>
        )}
        {editing && step === STEPS - 1 && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (confirm(`Remove ${name} and everything Nkem saved for them? This can't be undone.`)) {
                start(() => deleteFriend(friendId!));
              }
            }}
            className="h-11 text-sm font-bold text-pink-dark"
          >
            Remove {name}
          </button>
        )}
        {pending && !editing && step === STEPS - 1 && (
          <p role="status" className="text-center text-sm text-muted">
            Saving and writing {name}&apos;s profile…
          </p>
        )}
      </div>
    </div>
  );
}

function Chips({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-[13px] font-bold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value === o;
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? "" : o)}
              className={`h-10 rounded-full px-4 text-sm font-semibold ${on ? "bg-ink text-white" : "bg-white"}`}
            >
              {o}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

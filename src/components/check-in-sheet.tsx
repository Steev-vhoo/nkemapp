"use client";

import { useEffect, useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { deleteReminder, logCheckIn, type CheckInResult } from "@/app/actions";
import { CHANNELS, MOODS, colourStyle, initials } from "@/lib/constants";
import { dueLabel } from "@/lib/dates";
import { CheckIcon, CloseIcon } from "./icons";
import { HeartMark } from "./logo";
import { CopyButton, ShareButton } from "./result-actions";

export type SheetPerson = { id: string; name: string; colour: string };

type Result = Extract<CheckInResult, { ok: true }>;

const IDEA_TINTS = ["bg-pink-soft text-pink-dark", "bg-blue-soft text-blue-dark", "bg-green-soft text-green-dark"];

export function CheckInSheet({
  open,
  onClose,
  people,
  initialPersonId,
}: {
  open: boolean;
  onClose: () => void;
  people: SheetPerson[];
  initialPersonId?: string;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [personId, setPersonId] = useState(initialPersonId ?? (people.length === 1 ? people[0].id : ""));
  const [channel, setChannel] = useState<string>("");
  const [mood, setMood] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [removed, setRemoved] = useState<Record<string, boolean>>({});
  const [pending, start] = useTransition();

  const person = people.find((p) => p.id === personId);
  const name = person?.name ?? "them";

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  function reset() {
    setChannel("");
    setMood("");
    setNotes("");
    setError(null);
    setResult(null);
    setRemoved({});
    setPersonId(initialPersonId ?? (people.length === 1 ? people[0].id : ""));
  }

  function close() {
    const logged = Boolean(result);
    onClose();
    // Let the closing finish before clearing, so the content doesn't flash.
    setTimeout(reset, 200);
    if (logged) router.refresh();
  }

  function submit(wantIdeas: boolean) {
    setError(null);
    start(async () => {
      const res = await logCheckIn({ friendId: personId, channel: channel as (typeof CHANNELS)[number], mood, notes, wantIdeas });
      if (res.ok) setResult(res);
      else setError(res.error);
    });
  }

  const canSave = Boolean(personId && channel) && !pending;

  return (
    <dialog
      ref={dialog}
      onClose={() => open && close()}
      onClick={(e) => {
        // Tap on the dimmed backdrop closes the sheet (but not while saving).
        if (e.target === dialog.current && !pending) close();
      }}
      aria-labelledby="checkin-title"
      className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-cream p-0 text-ink backdrop:bg-ink/45 open:animate-[rise_0.35s_cubic-bezier(0.22,1,0.36,1)]"
    >
      <div className="flex flex-col gap-5 px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3">
        <div className="mx-auto h-1.5 w-10 rounded-full bg-[#E3D2C8]" aria-hidden="true" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.08em] text-pink-dark">Daily check-in</p>
            <h2 id="checkin-title" className="font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.03em]">
              {result
                ? result.valueIdeas.length || result.reminders.length
                  ? `Nice one. Here's how to show up for ${result.friendName}`
                  : `Saved your chat with ${result.friendName}`
                : person
                  ? `How was your chat with ${name}?`
                  : "Who did you connect with?"}
            </h2>
          </div>
          <button
            type="button"
            onClick={close}
            disabled={pending}
            aria-label="Close"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white"
          >
            <CloseIcon />
          </button>
        </div>

        {pending ? (
          <Thinking name={name} withIdeas={Boolean(notes.trim())} />
        ) : result ? (
          <ResultView result={result} removed={removed} onRemove={(id) => {
            setRemoved((r) => ({ ...r, [id]: true }));
            void deleteReminder(id);
          }} onDone={close} />
        ) : (
          <>
            {!initialPersonId && people.length > 1 && (
              <Field label="Who?">
                <div className="-mx-5 flex gap-2.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
                  {people.map((p) => {
                    const c = colourStyle(p.colour);
                    const on = p.id === personId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setPersonId(p.id)}
                        className={`flex shrink-0 flex-col items-center gap-1.5 rounded-2xl px-2 py-2 ${on ? "bg-white ring-2 ring-pink" : ""}`}
                      >
                        <span className={`flex h-12 w-12 items-center justify-center rounded-full text-sm font-extrabold ${c.soft} ${c.text}`}>
                          {initials(p.name)}
                        </span>
                        <span className="max-w-16 truncate text-xs font-semibold">{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </Field>
            )}

            <Field label="How did you connect?">
              <Chips options={CHANNELS} value={channel} onChange={setChannel} />
            </Field>

            <Field label="How did it feel?">
              <Chips options={MOODS} value={mood} onChange={setMood} optional />
            </Field>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="checkin-notes" className="text-[13px] font-bold">
                What did you talk about?
              </label>
              <textarea
                id="checkin-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={1500}
                rows={4}
                placeholder={`e.g. ${name === "them" ? "They're" : `${name}'s`} nervous about a job interview on Friday. Their mum hasn't been well. We laughed about the Black Stars match.`}
                className="field"
              />
              <p className="text-xs text-muted">
                Nkem uses this to suggest ways to be there and reminders to follow up. Only you can see it.
              </p>
            </div>

            {error && (
              <p role="alert" className="rounded-xl bg-pink-soft px-3 py-2 text-sm text-pink-dark">
                {error}
              </p>
            )}

            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={!canSave}
                onClick={() => submit(true)}
                className="h-[52px] rounded-[14px] bg-pink text-[15px] font-bold text-white disabled:opacity-50"
              >
                {notes.trim() ? "Save & get ideas" : "Save check-in"}
              </button>
              {notes.trim() && (
                <button
                  type="button"
                  disabled={!canSave}
                  onClick={() => submit(false)}
                  className="h-11 text-sm font-bold disabled:opacity-50"
                >
                  Just log it
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

function Thinking({ name, withIdeas }: { name: string; withIdeas: boolean }) {
  return (
    <div role="status" className="flex flex-col items-center gap-4 py-10 text-center">
      <HeartMark size={64} className="heartbeat" />
      <p className="max-w-xs text-[15px] leading-relaxed text-muted">
        {withIdeas ? `Thinking about how you can show up for ${name}…` : "Saving…"}
      </p>
    </div>
  );
}

function ResultView({
  result,
  removed,
  onRemove,
  onDone,
}: {
  result: Result;
  removed: Record<string, boolean>;
  onRemove: (id: string) => void;
  onDone: () => void;
}) {
  const reminders = result.reminders.filter((r) => !removed[r.id]);
  const nothing = result.valueIdeas.length === 0 && result.reminders.length === 0 && !result.followUp;
  return (
    <div className="flex flex-col gap-5">
      <p className="rise flex items-center gap-2 text-sm font-semibold text-green-dark">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-green-soft">
          <CheckIcon size={14} />
        </span>
        Check-in logged
      </p>

      {result.aiError && (
        <p className="rounded-xl bg-yellow-soft px-3 py-2 text-sm text-yellow-dark">{result.aiError}</p>
      )}

      {result.valueIdeas.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <h3 className="text-[13px] font-bold">Ways to be there</h3>
          {result.valueIdeas.map((idea, i) => (
            <div key={i} className="rise flex gap-3 rounded-[18px] bg-white p-4" style={{ "--i": i } as CSSProperties}>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${IDEA_TINTS[i % IDEA_TINTS.length]}`}>
                {i + 1}
              </span>
              <div className="flex flex-col gap-1">
                <p className="font-bold leading-snug">{idea.title}</p>
                <p className="text-[13px] leading-relaxed text-muted">{idea.detail}</p>
              </div>
            </div>
          ))}
        </section>
      )}

      {result.reminders.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <h3 className="text-[13px] font-bold">Reminders added</h3>
          {reminders.length === 0 && <p className="text-sm text-muted">No reminders kept.</p>}
          <ul className="flex flex-col gap-2">
            {reminders.map((r, i) => (
              <li
                key={r.id}
                className="rise flex items-center gap-3 rounded-[16px] bg-white py-2.5 pl-4 pr-2"
                style={{ "--i": i + 3 } as CSSProperties}
              >
                <span className="shrink-0 rounded-[10px] bg-orange-soft px-2.5 py-1 text-xs font-extrabold text-orange-dark">
                  {dueLabel(r.dueDate)}
                </span>
                <span className="flex-1 text-sm font-semibold leading-snug">{r.text}</span>
                <button
                  type="button"
                  aria-label={`Remove reminder: ${r.text}`}
                  onClick={() => onRemove(r.id)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted"
                >
                  <CloseIcon size={16} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {result.followUp && (
        <section className="flex flex-col gap-2.5">
          <h3 className="text-[13px] font-bold">A message to show you listened</h3>
          <div className="rise flex flex-col gap-3 rounded-[18px] bg-white p-4" style={{ "--i": 6 } as CSSProperties}>
            <p className="text-[15px] leading-relaxed">{result.followUp}</p>
            <div className="flex gap-2">
              <CopyButton text={result.followUp} />
              <ShareButton text={result.followUp} />
            </div>
          </div>
        </section>
      )}

      {nothing && !result.aiError && (
        <p className="text-sm text-muted">Saved. Add a few notes next time and Nkem will suggest ways to follow up.</p>
      )}

      <button type="button" onClick={onDone} className="h-[52px] rounded-[14px] bg-ink text-[15px] font-bold text-white">
        Done
      </button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-bold">{label}</span>
      {children}
    </div>
  );
}

function Chips({
  options,
  value,
  onChange,
  optional = false,
}: {
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  optional?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value === o;
        return (
          <button
            key={o}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on && optional ? "" : o)}
            className={`h-10 rounded-full px-4 text-sm font-semibold ${on ? "bg-ink text-white" : "bg-white"}`}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

/** A button that opens the check-in sheet. */
export function CheckInTrigger({
  people,
  personId,
  className,
  children,
}: {
  people: SheetPerson[];
  personId?: string;
  className: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {children}
      </button>
      <CheckInSheet open={open} onClose={() => setOpen(false)} people={people} initialPersonId={personId} />
    </>
  );
}

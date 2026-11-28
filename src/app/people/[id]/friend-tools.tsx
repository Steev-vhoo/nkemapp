"use client";

import { createContext, use, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import { generate, type GeneratedItem } from "@/app/actions";
import type { GenerationContent, GenerationKind } from "@/db/schema";
import { BookIcon, SparkleIcon } from "@/components/icons";
import { CopyButton, SaveButton, ShareButton } from "@/components/result-actions";
import { ListSkeleton, PillButton } from "@/components/ui";
import {
  BUDGETS,
  CATEGORY_STYLES,
  IDEA_SETTING,
  IDEA_WHEN,
  occasionsFor,
  QUESTION_CATEGORIES,
  TONES,
} from "@/lib/constants";

type Item = GeneratedItem & { input?: Record<string, string> };

/* The tabs live in the coloured header and the panels below it, so they share state through context. */
const TabContext = createContext<{ tab: GenerationKind; setTab: (t: GenerationKind) => void } | null>(null);

export function FriendToolsProvider({ children }: { children: ReactNode }) {
  const [tab, setTab] = useState<GenerationKind>("message");
  return <TabContext value={{ tab, setTab }}>{children}</TabContext>;
}

function useTab() {
  const ctx = use(TabContext);
  if (!ctx) throw new Error("FriendTabs and FriendPanels must be inside FriendToolsProvider");
  return ctx;
}

export function FriendTabs({ ideasLabel, colourText }: { ideasLabel: string; colourText: string }) {
  const { tab, setTab } = useTab();
  const tabs: { id: GenerationKind; label: string }[] = [
    { id: "message", label: "Messages" },
    { id: "question", label: "Questions" },
    { id: "idea", label: ideasLabel },
  ];
  return (
    <div role="tablist" aria-label="Ways to connect" className="relative grid grid-cols-3">
      {tabs.map((t) => {
        const active = tab === t.id;
        return (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={active}
            aria-controls={`panel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`h-12 border-b-[3px] text-sm ${
              active ? `border-pink font-extrabold ${colourText}` : "border-transparent font-semibold text-muted"
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

export function FriendPanels(props: {
  friendId: string;
  name: string;
  relationship: string;
  defaultBudget: string;
  initial: Record<GenerationKind, Item[]>;
}) {
  const { tab } = useTab();
  return (
    <div className="flex flex-col gap-3.5 px-5 pb-8 pt-[18px]">
      <div role="tabpanel" id="panel-message" aria-labelledby="tab-message" hidden={tab !== "message"} className={tab === "message" ? "fade-in" : undefined}>
        <MessagesPanel {...props} />
      </div>
      <div role="tabpanel" id="panel-question" aria-labelledby="tab-question" hidden={tab !== "question"} className={tab === "question" ? "fade-in" : undefined}>
        <QuestionsPanel {...props} />
      </div>
      <div role="tabpanel" id="panel-idea" aria-labelledby="tab-idea" hidden={tab !== "idea"} className={tab === "idea" ? "fade-in" : undefined}>
        <IdeasPanel {...props} />
      </div>
    </div>
  );
}

function useGenerator(friendId: string, kind: GenerationKind, initial: Item[]) {
  const [items, setItems] = useState<Item[]>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  function run(input: Record<string, string>) {
    setError(null);
    start(async () => {
      const res = await generate(friendId, kind, input);
      if (res.ok) setItems(res.items);
      else setError(res.error);
    });
  }
  return { items, error, pending, run };
}

function GenerateButton({ pending, onClick, children }: { pending: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className="flex h-[52px] items-center justify-center gap-2 rounded-[14px] bg-pink text-[15px] font-bold text-white disabled:opacity-70"
    >
      <SparkleIcon size={18} />
      {pending ? "Nkem is thinking…" : children}
    </button>
  );
}

function Results({ pending, error, children, count }: { pending: boolean; error: string | null; children: ReactNode; count: number }) {
  if (pending) {
    return (
      <div role="status" aria-label="Writing suggestions">
        <ListSkeleton rows={count} height="h-28" />
      </div>
    );
  }
  return (
    <>
      {error && (
        <p role="alert" className="rounded-xl bg-pink-soft px-3 py-2 text-sm text-pink-dark">
          {error}
        </p>
      )}
      {children}
    </>
  );
}

/* ---------- Messages ---------- */

function MessagesPanel({ friendId, name, relationship, initial }: Parameters<typeof FriendPanels>[0]) {
  const occasions = occasionsFor(relationship);
  const last = initial.message[0]?.input;
  const [occasion, setOccasion] = useState(last?.occasion && occasions.includes(last.occasion) ? last.occasion : occasions[0]);
  const [tone, setTone] = useState(last?.tone ?? TONES[0]);
  const { items, error, pending, run } = useGenerator(friendId, "message", initial.message);

  return (
    <div className="flex flex-col gap-3.5">
      <Group label="What's the occasion?">
        {occasions.map((o) => (
          <PillButton key={o} active={occasion === o} onClick={() => setOccasion(o)}>
            {o}
          </PillButton>
        ))}
      </Group>
      <Group label="Tone">
        {TONES.map((t) => (
          <PillButton key={t} active={tone === t} onClick={() => setTone(t)} activeClass="bg-ink text-white">
            {t}
          </PillButton>
        ))}
      </Group>
      <GenerateButton pending={pending} onClick={() => run({ occasion, tone })}>
        Write 3 messages
      </GenerateButton>
      <Results pending={pending} error={error} count={3}>
        {items.length === 0 && !error && <Empty>Pick an occasion and tone, and Nkem will draft messages for {name}.</Empty>}
        {items.map((item, i) => {
          const c = item.content as Extract<GenerationContent, { kind: "message" }>;
          return (
            <article key={item.id} className="rise flex flex-col gap-3 rounded-[18px] bg-white p-4" style={{ "--i": i } as CSSProperties}>
              <p className="whitespace-pre-line text-[15px] leading-relaxed">{c.text}</p>
              {c.inspiredBy && (
                <p className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                  <BookIcon size={14} /> Inspired by {c.inspiredBy}
                </p>
              )}
              <div className="flex gap-2">
                <CopyButton text={c.text} />
                <ShareButton text={c.text} />
                <SaveButton id={item.id} initial={item.saved} />
              </div>
            </article>
          );
        })}
      </Results>
    </div>
  );
}

/* ---------- Questions ---------- */

function QuestionsPanel({ friendId, name, initial }: Parameters<typeof FriendPanels>[0]) {
  const last = initial.question[0]?.input;
  const [category, setCategory] = useState(last?.category ?? "Light");
  const [asked, setAsked] = useState<Record<string, boolean>>({});
  const { items, error, pending, run } = useGenerator(friendId, "question", initial.question);

  return (
    <div className="flex flex-col gap-3.5">
      <p className="text-sm leading-relaxed text-muted">Questions to ask {name} next time you talk, picked for your relationship.</p>
      <div className="flex flex-wrap gap-2">
        {QUESTION_CATEGORIES.map((cat) => (
          <PillButton
            key={cat}
            active={category === cat}
            onClick={() => setCategory(cat)}
            activeClass="bg-ink text-white"
            idleClass={CATEGORY_STYLES[cat]}
          >
            {cat}
          </PillButton>
        ))}
      </div>
      <GenerateButton pending={pending} onClick={() => run({ category })}>
        {items.length ? "Give me more questions" : "Suggest questions"}
      </GenerateButton>
      <Results pending={pending} error={error} count={4}>
        {items.length === 0 && !error && <Empty>Choose a mood and get questions that help you two grow closer.</Empty>}
        {items.map((item, i) => {
          const c = item.content as Extract<GenerationContent, { kind: "question" }>;
          return (
            <article key={item.id} className="rise flex flex-col gap-2.5 rounded-[18px] bg-white p-4" style={{ "--i": i } as CSSProperties}>
              <div className="flex gap-3">
                <span className="shrink-0 font-display text-[26px] font-extrabold leading-none text-blue-deep">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className={`text-[15px] font-semibold leading-normal ${asked[item.id] ? "text-muted line-through" : ""}`}>
                  {c.text}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex min-h-10 items-center gap-2 text-[13px] text-muted">
                  <input
                    type="checkbox"
                    checked={!!asked[item.id]}
                    onChange={(e) => setAsked({ ...asked, [item.id]: e.target.checked })}
                    className="h-[18px] w-[18px] accent-green"
                  />
                  Asked
                </label>
                <span className="ml-auto" />
                <CopyButton text={c.text} />
                <ShareButton text={c.text} />
                <SaveButton id={item.id} initial={item.saved} />
              </div>
            </article>
          );
        })}
      </Results>
    </div>
  );
}

/* ---------- Ideas ---------- */

const IDEA_TINTS = [
  "bg-yellow-soft text-yellow-dark",
  "bg-orange-soft text-orange-dark",
  "bg-blue-soft text-blue-dark",
  "bg-green-soft text-green-dark",
];

function IdeasPanel({ friendId, name, relationship, defaultBudget, initial }: Parameters<typeof FriendPanels>[0]) {
  const last = initial.idea[0]?.input;
  const [budget, setBudget] = useState(last?.budget ?? defaultBudget);
  const [when, setWhen] = useState(last?.when ?? "Weekend");
  const [setting, setSetting] = useState(last?.setting ?? "Any");
  const { items, error, pending, run } = useGenerator(friendId, "idea", initial.idea);
  const isPartner = relationship === "partner";

  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid grid-cols-3 gap-2">
        <Select id="budget" label="Budget" value={budget} onChange={setBudget}>
          {BUDGETS.map((b) => (
            <option key={b.value} value={b.value}>
              {b.label} {b.short}
            </option>
          ))}
        </Select>
        <Select id="when" label="When" value={when} onChange={setWhen}>
          {IDEA_WHEN.map((w) => (
            <option key={w}>{w}</option>
          ))}
        </Select>
        <Select id="setting" label="Setting" value={setting} onChange={setSetting}>
          {IDEA_SETTING.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      </div>
      <GenerateButton pending={pending} onClick={() => run({ budget, when, setting })}>
        Find ideas in Accra
      </GenerateButton>
      <Results pending={pending} error={error} count={3}>
        {items.length === 0 && !error && (
          <Empty>
            Get {isPartner ? "date" : "hangout"} ideas around Accra that {name} will actually enjoy.
          </Empty>
        )}
        {items.map((item, i) => {
          const c = item.content as Extract<GenerationContent, { kind: "idea" }>;
          const invite = isPartner
            ? `Hey love, I've got an idea: ${c.title.toLowerCase()} this ${when === "Weekend" ? "weekend" : "week"}? 😊`
            : `Hey ${name}! Fancy ${c.title.toLowerCase()} sometime this ${when === "Weekend" ? "weekend" : "week"}?`;
          const shareText = `${c.title} (${c.area}, ${c.cost}, ${c.duration})\n${c.why}`;
          return (
            <article key={item.id} className="rise flex flex-col overflow-hidden rounded-[20px] bg-white" style={{ "--i": i } as CSSProperties}>
              <div className={`flex h-14 items-center justify-between px-4 text-xs font-bold ${IDEA_TINTS[i % IDEA_TINTS.length]}`}>
                <span>{c.area}</span>
                <span>{c.setting}</span>
              </div>
              <div className="flex flex-col gap-2 px-4 pb-4 pt-3.5">
                <h3 className="font-display text-xl font-extrabold leading-tight tracking-[-0.02em]">{c.title}</h3>
                <p className="text-[13px] leading-normal text-muted">{c.why}</p>
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-[10px] bg-orange-soft px-2.5 py-1 text-xs font-extrabold text-orange-dark">{c.cost}</span>
                  <span className="rounded-[10px] bg-cream px-2.5 py-1 text-xs font-semibold">{c.duration}</span>
                </div>
                <div className="mt-1 flex gap-2">
                  <ShareButton text={invite} label="Send invite" />
                  <CopyButton text={shareText} />
                  <SaveButton id={item.id} initial={item.saved} />
                </div>
              </div>
            </article>
          );
        })}
      </Results>
    </div>
  );
}

/* ---------- Bits ---------- */

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-bold">{label}</span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Select({
  id,
  label,
  value,
  onChange,
  children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-bold">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full rounded-xl bg-white px-2 text-[13px] font-semibold"
      >
        {children}
      </select>
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-[18px] border-[1.5px] border-dashed border-[#C9B3A8] px-4 py-6 text-center text-sm text-muted">{children}</p>;
}


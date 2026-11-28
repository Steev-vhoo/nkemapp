import { Suspense, type CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { CornerSquiggle } from "@/components/squiggles";
import { BackLink, ListSkeleton } from "@/components/ui";
import { colourStyle, ideasLabel, relationshipLabel } from "@/lib/constants";
import { friendReminders, getFriend, latestBatches, recentCheckIns } from "@/lib/data";
import { lastTalkedLabel } from "@/lib/dates";
import { requireProfile } from "@/lib/session";
import { PageTransition } from "@/components/motion";
import { FriendPanels, FriendTabs, FriendToolsProvider } from "./friend-tools";
import { CheckInTrigger } from "@/components/check-in-sheet";
import { CheckIcon } from "@/components/icons";

export const metadata: Metadata = { title: "Your person" };

export default function PersonPage({ params }: PageProps<"/people/[id]">) {
  return (
    <main className="flex min-h-dvh flex-col">
      <Suspense
        fallback={
          <div className="flex flex-col gap-4 p-5">
            <div className="skeleton h-52" />
            <ListSkeleton rows={3} />
          </div>
        }
      >
        <Content params={params} />
      </Suspense>
    </main>
  );
}

async function Content({ params }: { params: PageProps<"/people/[id]">["params"] }) {
  const { user } = await requireProfile();
  const { id } = await params;
  const f = await getFriend(user.id, id);
  if (!f) notFound();

  const [latest, checkIns, reminders] = await Promise.all([
    latestBatches(user.id, f.id),
    recentCheckIns(user.id, f.id, 20),
    friendReminders(user.id, f.id),
  ]);
  const c = colourStyle(f.colour);
  const meta = [
    relationshipLabel(f.relationship, f.relationshipDetail),
    f.knownFor && f.relationship === "partner" ? `together ${f.knownFor.toLowerCase()}` : null,
    f.area,
  ].filter(Boolean);
  const toItems = (rows: typeof latest.message) =>
    (rows ?? []).map((r) => ({ id: r.id, content: r.content, saved: r.saved, input: r.input }));

  return (
    <PageTransition>
    <FriendToolsProvider>
      <header className={`relative flex flex-col gap-3.5 overflow-hidden rounded-b-[28px] px-5 pt-5 ${c.soft}`}>
        <CornerSquiggle color={c.squiggle} />
        <div className="relative flex items-center justify-between">
          <BackLink href="/people" label="Back to my people" />
          <Link href={`/people/${f.id}/edit`} transitionTypes={["nav-forward"]} className="px-1 py-2.5 text-sm font-semibold">
            Edit profile
          </Link>
        </div>
        <div className="rise relative flex items-center gap-3.5" style={{ "--d": "80ms" } as CSSProperties}>
          <Avatar name={f.name} colour={f.colour} size="lg" solid />
          <div className="min-w-0">
            <h1 className="truncate font-display text-[2rem] font-extrabold leading-none tracking-[-0.03em]">
              {f.name}
            </h1>
            <p className="mt-1 text-[13px] text-muted">{meta.join(" · ")}</p>
          </div>
        </div>
        {f.summary && (
          <div className="rise relative flex flex-col gap-1.5 rounded-2xl bg-white px-3.5 py-3" style={{ "--d": "160ms" } as CSSProperties}>
            <span className={`text-[11px] font-bold uppercase tracking-[0.08em] ${c.text}`}>{f.name} at a glance</span>
            <p className="text-[13px] leading-normal">{f.summary}</p>
          </div>
        )}
        <div className="relative flex items-center justify-between gap-3">
          <span className="text-xs text-muted">{lastTalkedLabel(f.lastContactedAt, new Date())}</span>
          <CheckInTrigger
            people={[{ id: f.id, name: f.name, colour: f.colour }]}
            personId={f.id}
            className="flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[13px] font-bold"
          >
            <CheckIcon size={15} />
            Log a check-in
          </CheckInTrigger>
        </div>
        <FriendTabs ideasLabel={ideasLabel(f.relationship)} colourText={c.text} />
      </header>

      <FriendPanels
        friendId={f.id}
        name={f.name}
        relationship={f.relationship}
        defaultBudget={f.budget ?? "mid"}
        colour={f.colour}
        reminders={reminders.map((r) => ({ id: r.id, text: r.text, dueDate: r.dueDate }))}
        checkIns={checkIns.map((c) => ({
          id: c.id,
          when: lastTalkedLabel(c.createdAt, new Date()).replace("Talked ", "").replace(/^today$/, "Today").replace(/^yesterday$/, "Yesterday"),
          channel: c.channel,
          mood: c.mood,
          notes: c.notes,
          support: c.support,
        }))}
        initial={{
          message: toItems(latest.message),
          question: toItems(latest.question),
          idea: toItems(latest.idea),
        }}
      />
    </FriendToolsProvider>
    </PageTransition>
  );
}

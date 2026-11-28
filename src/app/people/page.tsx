import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BottomNav } from "@/components/bottom-nav";
import { PlusIcon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { CornerSquiggle } from "@/components/squiggles";
import { ListSkeleton } from "@/components/ui";
import { relationshipLabel } from "@/lib/constants";
import { listFriends, upcomingReminders } from "@/lib/data";
import { addDaysISO, birthdayLabel, daysSince, daysUntilBirthday, lastTalkedLabel } from "@/lib/dates";
import { requireProfile } from "@/lib/session";
import { PeopleList, type PersonCard } from "./people-list";

export const metadata: Metadata = { title: "My people" };

export default function PeoplePage() {
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden pb-[120px]">
      <CornerSquiggle className="opacity-90" />
      <header className="relative flex flex-col gap-3.5 px-5 pt-5">
        <div className="flex items-center justify-between">
          <Logo size="sm" />
          <Link
            href="/me"
            aria-label="Your profile"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-sm font-bold text-cream"
          >
            Me
          </Link>
        </div>
        <h1 className="mt-1 font-display text-4xl font-extrabold leading-none tracking-[-0.03em]">My people</h1>
      </header>

      <Suspense
        fallback={
          <div className="px-5 pt-4">
            <ListSkeleton rows={4} />
          </div>
        }
      >
        <Content />
      </Suspense>

      <Link
        href="/people/new"
        transitionTypes={["nav-forward"]}
        className="press fixed bottom-24 right-[max(1.25rem,calc(50%-14rem+1.25rem))] z-10 flex h-[54px] items-center gap-2 rounded-full bg-pink px-5 text-[15px] font-bold text-white shadow-[0_10px_24px_rgba(214,36,110,0.35)]"
      >
        <PlusIcon />
        Add someone
      </Link>
      <BottomNav />
    </main>
  );
}

async function Content() {
  const { user } = await requireProfile();
  const [friends, reminders] = await Promise.all([listFriends(user.id), upcomingReminders(user.id, addDaysISO(7))]);
  const now = new Date();

  const people: PersonCard[] = friends.map((f) => {
    const bday = birthdayLabel(daysUntilBirthday(f.birthday, now));
    return {
      id: f.id,
      name: f.name,
      colour: f.colour,
      relationship: f.relationship,
      tag: relationshipLabel(f.relationship, f.relationshipDetail),
      summary: f.summary ?? (f.interests.length ? `Loves ${f.interests.slice(0, 3).join(", ")}.` : ""),
      lastTalked: lastTalkedLabel(f.lastContactedAt, now),
      overdue: daysSince(f.lastContactedAt ?? f.createdAt, now) >= 14,
      event: bday,
    };
  });

  const overdue = friends
    .filter((f) => daysSince(f.lastContactedAt ?? f.createdAt, now) >= 14)
    .sort((a, b) => +(a.lastContactedAt ?? a.createdAt) - +(b.lastContactedAt ?? b.createdAt))[0];

  if (people.length === 0) {
    return (
      <div className="rise relative mx-5 mt-6 flex flex-col items-center gap-3 rounded-3xl bg-white px-6 py-10 text-center">
        <p className="font-display text-2xl font-extrabold tracking-[-0.02em]">Who matters to you?</p>
        <p className="text-[15px] leading-relaxed text-muted">
          Add your partner, a close friend or family member. Answer a few questions and Nkem will help you
          show up for them.
        </p>
        <Link href="/people/new" transitionTypes={["nav-forward"]} className="press mt-2 flex h-12 items-center rounded-[14px] bg-pink px-6 font-bold text-white">
          Add your first person
        </Link>
      </div>
    );
  }

  return (
    <PeopleList
      people={people}
      reminders={reminders}
      nudge={
        overdue
          ? {
              id: overdue.id,
              name: overdue.name,
              since: overdue.lastContactedAt ? lastTalkedLabel(overdue.lastContactedAt, now).replace(" ago", "") : null,
            }
          : null
      }
    />
  );
}

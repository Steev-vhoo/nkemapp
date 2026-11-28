import { Suspense, type CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageTransition } from "@/components/motion";
import { listFriends } from "@/lib/data";
import { birthdayLabel, daysSince, daysUntilBirthday } from "@/lib/dates";
import { requireProfile } from "@/lib/session";
import { ConnectionWeb } from "./connection-web";

export const metadata: Metadata = { title: "Welcome" };

export default function WelcomePage() {
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden px-5 pb-8 pt-8">
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center">
            <div className="skeleton h-24 w-24 rounded-full" />
          </div>
        }
      >
        <Content />
      </Suspense>
    </main>
  );
}

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

async function Content() {
  const { profile } = await requireProfile();
  const friends = await listFriends(profile.userId);
  const now = new Date();
  const first = profile.displayName.split(" ")[0];
  const empty = friends.length === 0;

  // Time for the text to arrive: after the web has finished drawing.
  const webDone = empty ? 1100 : 250 + Math.min(friends.length, 10) * Math.min(160, 1200 / friends.length) + 900;

  const counts = {
    partner: friends.filter((f) => f.relationship === "partner").length,
    friends: friends.filter((f) => f.relationship === "close_friend" || f.relationship === "new").length,
    family: friends.filter((f) => f.relationship === "family").length,
    work: friends.filter((f) => f.relationship === "coworker").length,
  };
  const breakdown = [
    counts.partner && `${counts.partner} partner`,
    counts.friends && `${counts.friends} friend${counts.friends > 1 ? "s" : ""}`,
    counts.family && `${counts.family} family`,
    counts.work && `${counts.work} from work`,
  ].filter(Boolean);

  const highlights: string[] = [];
  const soonest = friends
    .map((f) => ({ f, d: daysUntilBirthday(f.birthday, now) }))
    .filter((x) => x.d !== null && x.d <= 14)
    .sort((a, b) => a.d! - b.d!)[0];
  if (soonest) highlights.push(`${soonest.f.name}: ${birthdayLabel(soonest.d)!.toLowerCase()}`);
  const overdue = friends
    .filter((f) => daysSince(f.lastContactedAt ?? f.createdAt, now) >= 14)
    .sort((a, b) => +(a.lastContactedAt ?? a.createdAt) - +(b.lastContactedAt ?? b.createdAt))[0];
  if (overdue) highlights.push(`${overdue.name} would love to hear from you`);

  return (
    <PageTransition>
      <div className="flex flex-1 flex-col">
        <p className="fade-in text-center text-sm font-semibold text-muted" style={delay(100)}>
          {empty ? `Akwaaba, ${first}` : `Welcome back, ${first}`}
        </p>
        <h1
          className="fade-in mt-1 text-center font-display text-[2.125rem] font-extrabold leading-[1.05] tracking-[-0.03em]"
          style={delay(200)}
        >
          {empty ? "Your web starts here" : "Your people, all connected"}
        </h1>

        <div className="-mx-2 mt-2">
          <ConnectionWeb
            people={friends.map((f) => ({ id: f.id, name: f.name, colour: f.colour }))}
            youLabel="You"
          />
        </div>

        <div className="rise flex flex-col items-center gap-3 text-center" style={delay(webDone)}>
          {empty ? (
            <p className="max-w-xs text-[15px] leading-relaxed text-muted">
              Add the people who matter most, and watch your web grow.
            </p>
          ) : (
            <p className="text-[15px] leading-relaxed text-muted">
              <strong className="text-ink">
                {friends.length} {friends.length === 1 ? "person" : "people"}
              </strong>{" "}
              in your circle{breakdown.length > 1 ? `: ${breakdown.join(" · ")}` : ""}.
            </p>
          )}
          {highlights.length > 0 && (
            <ul className="flex flex-wrap justify-center gap-2">
              {highlights.map((h, i) => (
                <li
                  key={h}
                  className={`rounded-full px-3.5 py-1.5 text-[13px] font-bold ${i === 0 ? "bg-pink-soft text-pink-dark" : "bg-orange-soft text-orange-dark"}`}
                >
                  {h}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rise mt-auto flex flex-col gap-2.5 pt-6" style={delay(webDone + 250)}>
          {empty ? (
            <>
              <Link
                href="/people/new"
                transitionTypes={["nav-forward"]}
                className="press flex h-[54px] items-center justify-center rounded-[16px] bg-pink text-base font-bold text-white shadow-[0_10px_24px_rgba(214,36,110,0.3)]"
              >
                Add your first person
              </Link>
              <Link href="/people" transitionTypes={["nav-forward"]} className="press flex h-11 items-center justify-center text-sm font-bold">
                I&apos;ll do it later
              </Link>
            </>
          ) : (
            <Link
              href="/people"
              transitionTypes={["nav-forward"]}
              className="press flex h-[54px] items-center justify-center gap-2 rounded-[16px] bg-pink text-base font-bold text-white shadow-[0_10px_24px_rgba(214,36,110,0.3)]"
            >
              See my people
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          )}
        </div>
      </div>
    </PageTransition>
  );
}

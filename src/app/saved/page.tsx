import { Suspense, type CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { BottomNav } from "@/components/bottom-nav";
import { PageTransition } from "@/components/motion";
import { CopyButton, SaveButton, ShareButton } from "@/components/result-actions";
import { ListSkeleton, PageTitle } from "@/components/ui";
import { savedItems } from "@/lib/data";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "Saved" };

const KIND_LABEL = { message: "Message", question: "Question", idea: "Idea" } as const;

export default function SavedPage() {
  return (
    <main className="flex min-h-dvh flex-col gap-4 px-5 pb-28 pt-6">
      <div className="flex flex-col gap-1">
        <PageTitle>Saved</PageTitle>
        <p className="text-sm text-muted">Messages, questions and ideas you&apos;ve kept for later.</p>
      </div>
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <PageTransition>
          <Content />
        </PageTransition>
      </Suspense>
      <BottomNav />
    </main>
  );
}

async function Content() {
  const { user } = await requireProfile();
  const items = await savedItems(user.id);

  if (items.length === 0) {
    return (
      <p className="rounded-[18px] border-[1.5px] border-dashed border-[#C9B3A8] px-4 py-10 text-center text-sm leading-relaxed text-muted">
        Nothing saved yet. Tap the heart on any message, question or idea to keep it here.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((item, i) => {
        const c = item.content;
        const text =
          c.kind === "idea" ? `${c.title} (${c.area}, ${c.cost}, ${c.duration})\n${c.why}` : c.text;
        return (
          <li key={item.id} className="rise flex flex-col gap-3 rounded-[18px] bg-white p-4" style={{ "--i": i } as CSSProperties}>
            <Link href={`/people/${item.friendId}`} className="flex items-center gap-2.5">
              <span className="scale-75 origin-left -mr-3">
                <Avatar name={item.friendName} colour={item.friendColour} />
              </span>
              <span className="text-sm font-bold">{item.friendName}</span>
              <span className="text-xs text-muted">· {KIND_LABEL[item.kind]}</span>
            </Link>
            {c.kind === "idea" ? (
              <div className="flex flex-col gap-1">
                <p className="font-display text-lg font-extrabold leading-tight">{c.title}</p>
                <p className="text-[13px] text-muted">{c.why}</p>
              </div>
            ) : (
              <p className="whitespace-pre-line text-[15px] leading-relaxed">{c.text}</p>
            )}
            <div className="flex gap-2">
              <CopyButton text={text} />
              <ShareButton text={text} />
              <SaveButton id={item.id} initial />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

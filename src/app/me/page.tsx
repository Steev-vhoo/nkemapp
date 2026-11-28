import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BottomNav } from "@/components/bottom-nav";
import { PageTransition } from "@/components/motion";
import { ProfileForm } from "@/components/profile-form";
import { Card, ListSkeleton, PageTitle } from "@/components/ui";
import { requireProfile } from "@/lib/session";
import { SignOutButton } from "./sign-out-button";

export const metadata: Metadata = { title: "Me" };

export default function MePage({ searchParams }: PageProps<"/me">) {
  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pb-28 pt-6">
      <PageTitle>Me</PageTitle>
      <Suspense fallback={<ListSkeleton rows={4} height="h-16" />}>
        <PageTransition>
          <Content searchParams={searchParams} />
        </PageTransition>
      </Suspense>
      <BottomNav />
    </main>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/me">["searchParams"] }) {
  const { user, profile } = await requireProfile();
  const saved = (await searchParams).saved === "1";
  return (
    <>
      <Card className="flex flex-col gap-1">
        <span className="text-xs font-bold uppercase tracking-[0.08em] text-muted">Signed in as</span>
        <span className="font-semibold">{user.email}</span>
      </Card>

      {saved && (
        <p role="status" className="rounded-xl bg-green-soft px-3 py-2 text-sm font-semibold text-green-dark">
          Saved. New suggestions will use your updated details.
        </p>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">About you</h2>
        <ProfileForm
          initial={{
            displayName: profile.displayName,
            ageRange: profile.ageRange,
            area: profile.area,
            commStyle: profile.commStyle,
          }}
          submitLabel="Save changes"
        />
      </section>

      <div className="flex flex-col gap-3 border-t border-line pt-5">
        <SignOutButton />
        <Link href="/privacy" className="text-center text-sm text-muted underline">
          Terms &amp; privacy
        </Link>
      </div>
    </>
  );
}

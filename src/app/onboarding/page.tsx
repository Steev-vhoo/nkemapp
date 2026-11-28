import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { ProfileForm } from "@/components/profile-form";
import { CornerSquiggle } from "@/components/squiggles";
import { ListSkeleton, PageTitle } from "@/components/ui";
import { getProfile, requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "About you" };

export default function OnboardingPage() {
  return (
    <main className="relative flex min-h-dvh flex-col gap-6 overflow-hidden px-5 pb-10 pt-6">
      <CornerSquiggle />
      <div className="relative">
        <Logo size="sm" />
      </div>
      <div className="relative flex flex-col gap-2">
        <PageTitle>Akwaaba! First, a little about you</PageTitle>
        <p className="text-[15px] leading-relaxed text-muted">
          Three quick questions so Nkem can suggest messages and plans that fit your life.
        </p>
      </div>
      <Suspense fallback={<ListSkeleton rows={4} height="h-16" />}>
        <Form />
      </Suspense>
    </main>
  );
}

async function Form() {
  const user = await requireUser();
  if (await getProfile(user.id)) redirect("/welcome");
  const firstName = user.name?.split(" ")[0] ?? "";
  return <ProfileForm initial={{ displayName: firstName }} submitLabel="Continue" />;
}

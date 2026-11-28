import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FriendWizard } from "@/components/friend-wizard";
import { PageTransition } from "@/components/motion";
import { ListSkeleton } from "@/components/ui";
import { getFriend } from "@/lib/data";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "Edit profile" };

export default function EditPersonPage({ params }: PageProps<"/people/[id]/edit">) {
  return (
    <main>
      <Suspense
        fallback={
          <div className="p-5">
            <ListSkeleton rows={3} height="h-16" />
          </div>
        }
      >
        <PageTransition>
          <Wizard params={params} />
        </PageTransition>
      </Suspense>
    </main>
  );
}

async function Wizard({ params }: { params: PageProps<"/people/[id]/edit">["params"] }) {
  const { user } = await requireProfile();
  const { id } = await params;
  const f = await getFriend(user.id, id);
  if (!f) notFound();
  return (
    <FriendWizard
      friendId={f.id}
      initial={{
        name: f.name,
        relationship: f.relationship,
        relationshipDetail: f.relationshipDetail ?? "",
        ageRange: f.ageRange ?? "",
        area: f.area ?? "",
        howMet: f.howMet ?? "",
        knownFor: f.knownFor ?? "",
        interests: f.interests,
        careStyle: f.careStyle ?? "",
        commStyle: f.commStyle ?? "",
        vibe: f.vibe ?? "",
        budget: f.budget ?? "",
        avoid: f.avoid ?? "",
        birthday: f.birthday ?? "",
        notes: f.notes ?? "",
      }}
    />
  );
}

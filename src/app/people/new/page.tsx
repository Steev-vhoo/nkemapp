import { Suspense } from "react";
import type { Metadata } from "next";
import { FriendWizard } from "@/components/friend-wizard";
import { PageTransition } from "@/components/motion";
import { ListSkeleton } from "@/components/ui";
import { requireProfile } from "@/lib/session";

export const metadata: Metadata = { title: "Add someone" };

export default function NewPersonPage() {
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
          <Wizard />
        </PageTransition>
      </Suspense>
    </main>
  );
}

async function Wizard() {
  await requireProfile();
  return <FriendWizard />;
}

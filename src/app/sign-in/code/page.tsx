import { Suspense } from "react";
import type { Metadata } from "next";
import { BottomSquiggle } from "@/components/squiggles";
import { BackLink, PageTitle } from "@/components/ui";
import { CodeForm } from "./code-form";

export const metadata: Metadata = { title: "Enter your code" };

export default function CodePage() {
  return (
    <main className="relative flex min-h-dvh flex-col gap-6 overflow-hidden px-6 pb-8 pt-6">
      <BottomSquiggle />
      <div className="relative">
        <BackLink href="/" label="Back to sign in" />
      </div>
      <Suspense fallback={<PageTitle>Check your email</PageTitle>}>
        <CodeForm />
      </Suspense>
    </main>
  );
}

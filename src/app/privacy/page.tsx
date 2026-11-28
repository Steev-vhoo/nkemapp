import type { Metadata } from "next";
import { BackLink, PageTitle } from "@/components/ui";

export const metadata: Metadata = { title: "Terms & privacy" };

export default function PrivacyPage() {
  return (
    <main className="flex min-h-dvh flex-col gap-5 px-5 pb-12 pt-6">
      <BackLink href="/" label="Back" />
      <PageTitle>Terms &amp; privacy</PageTitle>
      <div className="flex flex-col gap-4 text-[15px] leading-relaxed">
        <p>
          Nkem helps you stay close to the people in your life. To do that, you tell us a little about yourself and
          about the people you add. Here is what happens with that information.
        </p>
        <h2 className="text-lg font-bold">What we store</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Your email address (and your name and photo if you sign in with Google).</li>
          <li>Your answers about yourself: name, age range, area and how you keep in touch.</li>
          <li>What you tell us about the people you add, and the suggestions Nkem writes for them.</li>
        </ul>
        <h2 className="text-lg font-bold">How it is used</h2>
        <p>
          When you ask for messages, questions or ideas, the relevant details are sent to our AI provider (Anthropic)
          to write the suggestions. We don&apos;t sell your data or use it for advertising.
        </p>
        <h2 className="text-lg font-bold">The people you add</h2>
        <p>
          The people you add haven&apos;t signed up for Nkem, so please only add what you&apos;d be comfortable
          with them knowing you wrote down. Avoid sensitive details such as health, finances or passwords.
        </p>
        <h2 className="text-lg font-bold">Deleting your data</h2>
        <p>
          You can remove any person at any time from their Edit profile screen; everything saved for them is deleted
          too. To delete your whole account, contact us.
        </p>
        <h2 className="text-lg font-bold">Suggestions</h2>
        <p>
          Suggestions are written by AI and may not always be right for your situation. Use your own judgement before
          sending anything.
        </p>
      </div>
    </main>
  );
}

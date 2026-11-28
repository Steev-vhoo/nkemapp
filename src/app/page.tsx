import { Suspense, type CSSProperties } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { HeroSquiggles } from "@/components/squiggles";
import { getSessionUser } from "@/lib/session";
import { SignInForm } from "./sign-in-form";

export default function SignInPage() {
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>

      <HeroSquiggles />
      <div aria-hidden="true" style={{ "--r": "-6deg", "--t": "6s" } as CSSProperties} className="drift absolute left-[22px] top-24 flex h-[92px] w-[118px] items-center justify-center rounded-2xl bg-blue-soft p-2 text-center text-[11px] font-semibold text-blue-dark">
        Friends
      </div>
      <div aria-hidden="true" style={{ "--r": "5deg", "--t": "7s" } as CSSProperties} className="drift absolute right-[22px] top-[60px] flex h-[104px] w-[112px] items-center justify-center rounded-2xl bg-pink-soft p-2 text-center text-[11px] font-semibold text-pink-dark">
        Partners
      </div>
      <div aria-hidden="true" style={{ "--r": "-3deg", "--t": "5.5s" } as CSSProperties} className="drift absolute left-[150px] top-[250px] flex h-20 w-[104px] items-center justify-center rounded-2xl bg-yellow-soft p-2 text-center text-[11px] font-semibold text-yellow-dark">
        Family
      </div>

      <div className="rise relative mt-[352px] flex flex-col items-center gap-1" style={{ "--d": "500ms" } as CSSProperties}>
        <h1>
          <Logo size="lg" beat />
        </h1>
        <p className="font-semibold text-muted">Keep your people close.</p>
      </div>

      <div style={{ "--d": "750ms" } as CSSProperties} className="rise relative mx-4 mb-4 mt-auto flex flex-col gap-3 rounded-3xl bg-white p-5 shadow-[0_8px_28px_rgba(30,26,29,0.08)]">
        <SignInForm />
        <p className="text-center text-xs leading-relaxed text-muted">
          By continuing you agree to our{" "}
          <Link href="/privacy" className="underline">
            terms and privacy policy
          </Link>
          .
        </p>
      </div>
    </main>
  );
}

async function RedirectIfSignedIn() {
  const user = await getSessionUser();
  if (user) redirect("/people");
  return null;
}

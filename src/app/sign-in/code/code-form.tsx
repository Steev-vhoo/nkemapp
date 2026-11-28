"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PageTitle } from "@/components/ui";
import { authClient } from "@/lib/auth-client";

const LENGTH = 6;

/** Turn auth errors into something a person can act on. */
function explain(error: { message?: string; status?: number; code?: string }, fallback: string) {
  const msg = error.message ?? "";
  if (error.status === 403 || /origin/i.test(msg)) {
    return "Sign-in isn't allowed from this web address yet. (Site owner: set BETTER_AUTH_URL to this site's address and redeploy.)";
  }
  if (error.status === 429) return "Too many attempts. Please wait a minute and try again.";
  if (/invalid otp|invalid code/i.test(msg)) return "That code isn't right. Check it and try again.";
  if (/expired/i.test(msg)) return "That code has expired. Tap Resend code to get a new one.";
  if (/too many attempts/i.test(msg)) return "Too many wrong tries. Tap Resend code to get a new one.";
  if (error.status && error.status >= 500) {
    return "We couldn't send your code right now. Please try again in a moment.";
  }
  return msg || fallback;
}


export function CodeForm() {
  const router = useRouter();
  const email = useSearchParams().get("email") ?? "";
  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(""));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [wait, setWait] = useState(30);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function verify(code: string) {
    setPending(true);
    setError(null);
    const { error } = await authClient.signIn.emailOtp({ email, otp: code });
    if (error) {
      setError(explain(error, "That code didn't work. Check it and try again."));
      setPending(false);
      return;
    }
    router.replace("/welcome");
    router.refresh();
  }

  function setDigit(i: number, value: string) {
    const clean = value.replace(/\D/g, "");
    if (clean.length > 1) {
      // Pasted the whole code.
      const next = clean.slice(0, LENGTH).split("");
      const filled = [...next, ...Array(LENGTH - next.length).fill("")];
      setDigits(filled);
      inputs.current[Math.min(next.length, LENGTH - 1)]?.focus();
      if (next.length === LENGTH) void verify(next.join(""));
      return;
    }
    const next = [...digits];
    next[i] = clean;
    setDigits(next);
    if (clean && i < LENGTH - 1) inputs.current[i + 1]?.focus();
    if (next.every(Boolean)) void verify(next.join(""));
  }

  async function resend() {
    setError(null);
    const { error } = await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" });
    if (error) setError(explain(error, "We couldn't resend the code."));
    else setWait(30);
  }

  if (!email) {
    return (
      <div className="relative flex flex-col gap-3">
        <PageTitle>Let&apos;s start again</PageTitle>
        <p className="text-muted">We lost track of your email address. Go back and enter it again.</p>
      </div>
    );
  }

  return (
    <form
      className="relative flex flex-1 flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (digits.every(Boolean)) void verify(digits.join(""));
      }}
    >
      <div className="flex flex-col gap-2">
        <PageTitle>Check your email</PageTitle>
        <p className="text-[15px] leading-relaxed text-muted">
          We sent a 6-digit code to <strong className="text-ink">{email}</strong>. It expires in 10 minutes. Can&apos;t see it? Check your spam or promotions folder.
        </p>
      </div>

      <fieldset>
        <legend className="mb-2.5 text-[13px] font-semibold">Sign-in code</legend>
        <div className="grid grid-cols-6 gap-2">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                inputs.current[i] = el;
              }}
              aria-label={`Digit ${i + 1}`}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              autoFocus={i === 0}
              value={d}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Backspace" && !digits[i] && i > 0) inputs.current[i - 1]?.focus();
              }}
              className="h-[58px] w-full rounded-[14px] border-[1.5px] border-line bg-white text-center text-[22px] font-bold focus:border-[2.5px] focus:border-pink focus:outline-none"
            />
          ))}
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={pending || !digits.every(Boolean)}
        className="h-[52px] rounded-[14px] bg-pink text-[15px] font-bold text-white disabled:opacity-60"
      >
        {pending ? "Checking…" : "Verify & continue"}
      </button>

      {error && (
        <p role="alert" className="rounded-xl bg-pink-soft px-3 py-2 text-sm text-pink-dark">
          {error}
        </p>
      )}

      <p className="text-center text-sm text-muted">
        Didn&apos;t get it?{" "}
        {wait > 0 ? (
          <span>Resend in 0:{String(wait).padStart(2, "0")}</span>
        ) : (
          <button type="button" onClick={resend} className="font-semibold text-ink underline">
            Resend code
          </button>
        )}
      </p>
    </form>
  );
}

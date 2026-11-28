"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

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

export function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"google" | "email" | null>(null);

  async function google() {
    setError(null);
    setPending("google");
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: "/welcome", newUserCallbackURL: "/onboarding" });
    if (error) {
      setError(explain(error, "Google sign-in isn't available right now. Use your email instead."));
      setPending(null);
    }
  }

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending("email");
    const address = email.trim().toLowerCase();
    const { error } = await authClient.emailOtp.sendVerificationOtp({ email: address, type: "sign-in" });
    if (error) {
      setError(explain(error, "We couldn't send the code. Please try again."));
      setPending(null);
      return;
    }
    router.push(`/sign-in/code?email=${encodeURIComponent(address)}`);
  }

  return (
    <>
      <button
        type="button"
        onClick={google}
        disabled={pending !== null}
        className="flex h-[52px] items-center justify-center gap-2.5 rounded-[14px] border-[1.5px] border-ink bg-white text-[15px] font-semibold disabled:opacity-60"
      >
        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z" />
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5z" />
        </svg>
        {pending === "google" ? "Opening Google…" : "Continue with Google"}
      </button>

      <div className="flex items-center gap-3 text-[13px] text-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={sendCode} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-[13px] font-semibold">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field bg-cream"
          />
        </div>
        <button
          type="submit"
          disabled={pending !== null}
          className="h-[52px] rounded-[14px] bg-pink text-[15px] font-bold text-white disabled:opacity-60"
        >
          {pending === "email" ? "Sending…" : "Send me a code"}
        </button>
      </form>

      {error && (
        <p role="alert" className="rounded-xl bg-pink-soft px-3 py-2 text-sm text-pink-dark">
          {error}
        </p>
      )}
    </>
  );
}

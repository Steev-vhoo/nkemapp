import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { Resend } from "resend";

/**
 * Sign-in codes go out through the first provider that's configured:
 *   1. Gmail (GMAIL_USER + GMAIL_APP_PASSWORD): a stopgap that can email anyone, ~500 a day.
 *   2. Resend (RESEND_API_KEY): the long-term option once a domain is verified.
 *   3. Neither: the code is printed in the server log (fine for local development only).
 * When you verify a domain in Resend, remove the Gmail settings to switch over.
 */
export type EmailProvider = "gmail" | "resend" | "log";

export function emailProvider(): EmailProvider {
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) return "gmail";
  if (process.env.RESEND_API_KEY) return "resend";
  return "log";
}

let gmail: Transporter | null = null;
function gmailTransport() {
  gmail ??= nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER,
      // Google shows app passwords with spaces ("abcd efgh ijkl mnop"); they work either way.
      pass: process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, ""),
    },
  });
  return gmail;
}

let resend: Resend | null = null;

function content(code: string) {
  return {
    subject: `${code} is your Nkem code`,
    text: `Your Nkem sign-in code is ${code}.\n\nIt expires in 10 minutes. If you didn't ask for it, you can ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;background:#FBF3EC;padding:32px">
  <div style="max-width:420px;margin:0 auto;background:#ffffff;border-radius:20px;padding:28px">
    <p style="margin:0 0 4px;font-size:28px;font-weight:800;color:#1E1A1D;letter-spacing:-1px">nkem</p>
    <p style="margin:0 0 24px;color:#6B5F66">Keep your people close.</p>
    <p style="margin:0 0 8px;color:#1E1A1D">Your sign-in code is</p>
    <p style="margin:0 0 24px;font-size:36px;font-weight:800;letter-spacing:8px;color:#B8165A">${code}</p>
    <p style="margin:0;font-size:13px;color:#6B5F66">It expires in 10 minutes. If you didn't ask for it, you can ignore this email.</p>
  </div>
</div>`,
  };
}

export async function sendSignInCode(email: string, code: string) {
  const provider = emailProvider();

  if (provider === "gmail") {
    try {
      await gmailTransport().sendMail({
        from: `Nkem <${process.env.GMAIL_USER}>`,
        to: email,
        ...content(code),
      });
    } catch (err) {
      // Usually a wrong app password, 2-Step Verification turned off, or Gmail's daily sending limit.
      console.error("[nkem] Gmail refused the sign-in email:", (err as Error).message);
      throw new Error("Could not send the sign-in email.");
    }
    return;
  }

  if (provider === "resend") {
    resend ??= new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: process.env.EMAIL_FROM ?? "Nkem <onboarding@resend.dev>",
      to: email,
      ...content(code),
    });
    if (error) {
      // Common causes: EMAIL_FROM uses a domain not verified in Resend, or the account is in test mode
      // (onboarding@resend.dev can only send to the Resend account owner's own address).
      console.error("[nkem] Resend refused the sign-in email:", error.name, error.message);
      throw new Error(`Could not send the sign-in email: ${error.message}`);
    }
    return;
  }

  if (process.env.VERCEL_ENV === "production") {
    console.warn("[nkem] No email provider is set up, so sign-in codes are not being emailed.");
  }
  console.log(`[nkem] Sign-in code for ${email}: ${code}`);
}

import "server-only";
import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

export async function sendSignInCode(email: string, code: string) {
  if (!resend) {
    // Local development without an email provider: show the code in the server log.
    console.log(`[nkem] Sign-in code for ${email}: ${code}`);
    return;
  }

  const { error } = await resend.emails.send({
    from: process.env.EMAIL_FROM ?? "Nkem <onboarding@resend.dev>",
    to: email,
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
  });
  if (error) throw new Error(`Could not send the sign-in email: ${error.message}`);
}

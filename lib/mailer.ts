import nodemailer from "nodemailer";

// Shared SMTP mailer for the chatbot leads and the contact form.
// Configure with SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS (and optionally
// SMTP_FROM, LEAD_TO_EMAIL) environment variables.

export function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

/** Sends an email to Ashfaque. Throws if SMTP isn't configured or sending fails. */
export async function sendMailToOwner(mail: { subject: string; text: string; replyTo?: string }) {
  if (!smtpConfigured()) throw new Error("SMTP not configured (SMTP_HOST/SMTP_USER/SMTP_PASS)");
  const port = Number(process.env.SMTP_PORT || 465);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 10_000,
  });
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: process.env.LEAD_TO_EMAIL || process.env.SMTP_USER,
    replyTo: mail.replyTo,
    subject: mail.subject.replace(/[\r\n]+/g, " "),
    text: mail.text,
  });
}

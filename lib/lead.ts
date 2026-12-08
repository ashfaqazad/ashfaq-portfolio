import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import nodemailer from "nodemailer";
import type { ChatMessage } from "./llm";

export type Lead = {
  name: string;
  contact: string;
  need?: string;
  transcript: ChatMessage[];
  ip: string;
  at: string;
};

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const PHONE_RE = /(?:\+?\d[\d\s-]{8,}\d)/;

/** Deterministic fallback: does this text contain an email or phone number? */
export function findContact(text: string): string | null {
  return text.match(EMAIL_RE)?.[0] ?? text.match(PHONE_RE)?.[0]?.trim() ?? null;
}

function smtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function formatTranscript(t: ChatMessage[]) {
  return t.map(m => `${m.role === "user" ? "Visitor" : "Bot"}: ${m.content}`).join("\n\n");
}

/**
 * Emails the lead to Ashfaque, or saves it locally if SMTP isn't configured or fails.
 * Returns true only if the email was sent. Never throws.
 */
export async function handleLead(lead: Lead): Promise<boolean> {
  if (smtpConfigured()) {
    try {
      await emailLead(lead);
      console.info(`[chat] lead emailed: ${lead.name}`);
      return true;
    } catch (err) {
      console.error("[chat] lead email failed, saving locally instead:", (err as Error).message);
    }
  } else {
    console.warn("[chat] SMTP not configured (SMTP_HOST/SMTP_USER/SMTP_PASS), lead not emailed");
  }
  await saveLead(lead);
  return false;
}

async function emailLead(lead: Lead) {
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
    replyTo: EMAIL_RE.test(lead.contact) ? lead.contact : undefined,
    subject: `New chatbot lead: ${lead.name}`,
    text: [
      `Name: ${lead.name}`,
      `Contact: ${lead.contact}`,
      `Need: ${lead.need || "-"}`,
      `Time: ${lead.at}`,
      "",
      "--- Conversation ---",
      formatTranscript(lead.transcript),
    ].join("\n"),
  });
}

// Keeps the lead in a local file (gitignored). On serverless hosts the
// filesystem is read-only, so it falls back to the server log.
async function saveLead(lead: Lead) {
  const line = JSON.stringify(lead) + "\n";
  try {
    const dir = path.join(process.cwd(), ".leads");
    await mkdir(dir, { recursive: true });
    await appendFile(path.join(dir, "leads.jsonl"), line);
    console.info(`[chat] lead saved to .leads/leads.jsonl: ${lead.name}`);
  } catch {
    console.info(`[chat] LEAD (not emailed): ${line}`);
  }
}

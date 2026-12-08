import { streamChat, type ChatMessage } from "@/lib/llm";
import { handleLead, findContact } from "@/lib/lead";
import {
  SYSTEM_PROMPT, BUSY_MESSAGE, LEAD_OPEN, LEAD_CLOSE,
  MAX_MESSAGE_LENGTH, HISTORY_LIMIT, RATE_LIMIT,
} from "@/lib/chatbot";

export const runtime = "nodejs";
export const maxDuration = 30;

// ---- Rate limiting (in-memory, per server instance) ----
// Good enough for a portfolio. On serverless hosts each instance has its own
// memory, so for a strict global limit swap this for Redis/Upstash.
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter(t => now - t < RATE_LIMIT.windowMs);
  if (recent.length >= RATE_LIMIT.max) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.every(t => now - t >= RATE_LIMIT.windowMs)) hits.delete(k);
  }
  return false;
}

function clientIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

function json(body: unknown, status: number) {
  return Response.json(body, { status });
}

/** Validates the request body and returns the last HISTORY_LIMIT messages. */
function parseMessages(body: unknown): ChatMessage[] | string {
  const raw = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(raw) || raw.length === 0) return "Please type a message.";

  const msgs: ChatMessage[] = raw
    .filter(
      (m): m is ChatMessage =>
        !!m && typeof m === "object" &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" && m.content.trim() !== "",
    )
    .slice(-HISTORY_LIMIT)
    .map(m => ({ role: m.role, content: m.content.slice(0, 2000) }));

  const last = msgs[msgs.length - 1];
  if (!last || last.role !== "user") return "Please type a message.";
  if (last.content.length > MAX_MESSAGE_LENGTH)
    return `Your message is too long. Please keep it under ${MAX_MESSAGE_LENGTH} characters.`;
  return msgs;
}

export async function POST(req: Request) {
  const ip = clientIp(req);

  if (rateLimited(ip)) {
    return json(
      { error: "You've sent too many messages. Please try again in 10 minutes, or contact me by email or WhatsApp." },
      429,
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  const history = parseMessages(body);
  if (typeof history === "string") return json({ error: history }, 400);

  const systemPrompt = SYSTEM_PROMPT + languageHint(history[history.length - 1].content);

  let chunks: AsyncGenerator<string>;
  try {
    chunks = await streamChat([{ role: "system", content: systemPrompt }, ...history]);
  } catch (err) {
    console.error("[chat] LLM error:", (err as Error).message);
    return json({ error: BUSY_MESSAGE }, 503);
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let shown = "";       // what the visitor actually saw
      let pending = "";     // text not yet shown (may hold part of a lead tag)
      let tagHandled = false;
      // "start": waiting to see if the reply opens with a lead tag
      // "text":  streaming normally   "tail": collecting a tag found mid-reply
      // "drop":  lead failed, the model's own wording is discarded
      type Mode = "start" | "text" | "tail" | "drop";
      let mode = "start" as Mode;
      const emit = (s: string) => {
        if (!s) return;
        shown += s;
        controller.enqueue(encoder.encode(s));
      };

      // Sends the lead; returns true only if it reached Ashfaque by email.
      const deliver = async (tagText: string) => {
        tagHandled = true;
        const lead = parseLeadTag(tagText);
        if (!lead) return false;
        return captureLead(lead, history, shown, ip);
      };

      const flushText = () => {
        if (!shown) pending = pending.trimStart();
        const idx = pending.indexOf(LEAD_OPEN);
        if (idx !== -1) {
          emit(pending.slice(0, idx).trimEnd());
          pending = pending.slice(idx);
          mode = "tail";
          return;
        }
        // Hold back a trailing piece that could be the beginning of "[[LEAD]]".
        let keep = 0;
        for (let k = Math.min(pending.length, LEAD_OPEN.length - 1); k > 0; k--) {
          if (LEAD_OPEN.startsWith(pending.slice(-k))) { keep = k; break; }
        }
        emit(pending.slice(0, pending.length - keep));
        pending = pending.slice(pending.length - keep);
      };

      try {
        for await (const chunk of chunks) {
          if (mode === "drop") continue;
          pending += chunk;

          if (mode === "start") {
            const head = pending.trimStart();
            if (head.startsWith(LEAD_OPEN)) {
              const end = head.indexOf(LEAD_CLOSE);
              if (end === -1) continue; // wait for the whole tag
              // Lead is complete before any words were shown: email it first,
              // then let the model's reply through only if the email worked.
              const ok = await deliver(head.slice(0, end + LEAD_CLOSE.length));
              if (!ok) { emit(leadFailedMessage(head)); mode = "drop"; continue; }
              pending = head.slice(end + LEAD_CLOSE.length).trimStart();
              mode = "text";
            } else if (LEAD_OPEN.startsWith(head)) {
              continue; // could still become a tag
            } else {
              mode = "text";
            }
          }
          if ((mode as Mode) === "text") flushText();
        }

        const finalMode = mode as Mode; // flushText() may have changed it
        if (finalMode === "start" || finalMode === "text") {
          const rest = pending.trimStart().startsWith(LEAD_OPEN) ? pending.trimStart() : pending;
          if (rest.startsWith(LEAD_OPEN)) {
            if (!(await deliver(rest))) emit(leadFailedMessage(rest));
            else if (!shown) emit("Thank you! Ashfaque will get in touch with you soon.");
          } else emit(rest);
        } else if (finalMode === "tail") {
          // Tag came after the reply text: the visitor may already have read
          // "Ashfaque will contact you", so correct that if the email failed.
          if (!(await deliver(pending)))
            emit((shown.endsWith("\n") ? "\n" : "\n\n") + leadFailedMessage(pending));
        }
        if (!shown) emit(BUSY_MESSAGE);
      } catch (err) {
        console.error("[chat] stream error:", (err as Error).message);
        if (!shown) emit(BUSY_MESSAGE);
      }

      // Fallback: the visitor typed an email/number but the model didn't tag it.
      // Recorded for Ashfaque only; the reply is not changed.
      if (!tagHandled) {
        const contact = findContact(history[history.length - 1].content);
        if (contact) await captureLead({ name: "", contact, need: "" }, history, shown, ip);
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/** Tells the model which script the visitor's latest message uses. */
function languageHint(text: string): string {
  const urduScript = /[؀-ۿ]/.test(text);
  return urduScript
    ? "\n\n(The visitor's latest message is written in Urdu script, so reply in Urdu script.)"
    : "\n\n(The visitor's latest message is written in English letters. Reply using English letters only, never Urdu script: in English if they wrote English, in Roman Urdu if they wrote Roman Urdu.)";
}

type TagLead = { name: string; contact: string; need: string };

function parseLeadTag(text: string): TagLead | null {
  const start = text.indexOf(LEAD_OPEN);
  if (start === -1) return null;
  const end = text.indexOf(LEAD_CLOSE, start);
  const raw = text.slice(start + LEAD_OPEN.length, end === -1 ? undefined : end).trim();
  try {
    const data = JSON.parse(raw);
    const lead = {
      name: String(data.name ?? "").slice(0, 100).trim(),
      contact: String(data.contact ?? "").slice(0, 100).trim(),
      need: String(data.need ?? "").slice(0, 300).trim(),
    };
    return lead.contact ? lead : null;
  } catch {
    console.warn("[chat] could not parse lead tag");
    return null;
  }
}

/** Shown instead of "Ashfaque will contact you" when the lead email didn't go through. */
function leadFailedMessage(tagText: string): string {
  const name = parseLeadTag(tagText)?.name;
  return `Thank you${name ? `, ${name}` : ""}! I couldn't pass your details to Ashfaque automatically right now, so please message him directly on WhatsApp (+92 333 2758958) or email (ashfaqahmedazad@gmail.com).`;
}

// Contacts already emailed, so one visitor isn't emailed twice.
// A tagged lead (with the visitor's name) may still follow a fallback one.
const emailedContacts = new Map<string, "tag" | "fallback">();

/** Records a lead. Returns true only if it was emailed to Ashfaque. */
async function captureLead(lead: TagLead, history: ChatMessage[], reply: string, ip: string) {
  const key = lead.contact.replace(/[\s-]/g, "").toLowerCase();
  const source = lead.name ? "tag" : "fallback";
  const seen = emailedContacts.get(key);
  if (seen === "tag" || (seen === "fallback" && source === "fallback")) return true;

  const emailed = await handleLead({
    name: lead.name || "(not given, see conversation)",
    contact: lead.contact,
    need: lead.need,
    transcript: [...history, ...(reply.trim() ? [{ role: "assistant" as const, content: reply.trim() }] : [])],
    ip,
    at: new Date().toISOString(),
  });
  if (emailed) emailedContacts.set(key, source);
  return emailed;
}

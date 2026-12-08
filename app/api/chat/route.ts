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

// Contacts already turned into leads, so one visitor isn't emailed twice.
// A tagged lead (with the visitor's name) may follow an untagged fallback one.
const notifiedContacts = new Map<string, "tag" | "fallback">();

function json(body: unknown, status: number) {
  return Response.json(body, { status });
}

/** Validates the request body and returns the last HISTORY_LIMIT messages. */
function parseMessages(body: unknown): ChatMessage[] | string {
  const raw = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(raw) || raw.length === 0) return "Message khali hai.";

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
  if (!last || last.role !== "user") return "Message khali hai.";
  if (last.content.length > MAX_MESSAGE_LENGTH)
    return `Message bohot lamba hai. Please ${MAX_MESSAGE_LENGTH} characters se kam likhein.`;
  return msgs;
}

export async function POST(req: Request) {
  const ip = clientIp(req);

  if (rateLimited(ip)) {
    return json(
      { error: "Aap ne bohot zyada messages bhej diye hain. Please 10 minute baad dobara koshish karein, ya mujhe email/WhatsApp karein." },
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

  let chunks: AsyncGenerator<string>;
  try {
    chunks = await streamChat([{ role: "system", content: SYSTEM_PROMPT }, ...history]);
  } catch (err) {
    console.error("[chat] LLM error:", (err as Error).message);
    return json({ error: BUSY_MESSAGE }, 503);
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let full = "";       // everything the model said, including any lead tag
      let pending = "";    // text held back in case it's the start of the tag
      let inTag = false;
      let sentAny = false;
      const emit = (s: string) => {
        if (!s) return;
        sentAny = true;
        controller.enqueue(encoder.encode(s));
      };

      try {
        for await (const chunk of chunks) {
          full += chunk;
          if (inTag) continue;
          pending += chunk;
          const idx = pending.indexOf(LEAD_OPEN);
          if (idx !== -1) {
            emit(pending.slice(0, idx).trimEnd());
            inTag = true;
            continue;
          }
          // Hold back a trailing piece that could be the beginning of "[[LEAD]]".
          let keep = 0;
          for (let k = Math.min(pending.length, LEAD_OPEN.length - 1); k > 0; k--) {
            if (LEAD_OPEN.startsWith(pending.slice(-k))) { keep = k; break; }
          }
          emit(pending.slice(0, pending.length - keep));
          pending = pending.slice(pending.length - keep);
        }
        if (!inTag) emit(pending);
        if (!sentAny) emit(BUSY_MESSAGE);
      } catch (err) {
        console.error("[chat] stream error:", (err as Error).message);
        if (!sentAny) emit(BUSY_MESSAGE);
      }

      await captureLead(full, history, ip);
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

/** Turns the model's hidden lead tag (or a contact in the visitor's message) into a lead. */
async function captureLead(reply: string, history: ChatMessage[], ip: string) {
  let name = "";
  let contact = "";
  let need = "";

  const start = reply.indexOf(LEAD_OPEN);
  if (start !== -1) {
    const end = reply.indexOf(LEAD_CLOSE, start);
    const raw = reply.slice(start + LEAD_OPEN.length, end === -1 ? undefined : end).trim();
    try {
      const data = JSON.parse(raw);
      name = String(data.name ?? "").slice(0, 100);
      contact = String(data.contact ?? "").slice(0, 100);
      need = String(data.need ?? "").slice(0, 300);
    } catch {
      console.warn("[chat] could not parse lead tag");
    }
  }

  // Fallback: the visitor typed an email/number even if the model didn't tag it.
  if (!contact) {
    const lastUser = history[history.length - 1].content;
    contact = findContact(lastUser) ?? "";
  }
  if (!contact) return;

  const key = contact.replace(/\s|-/g, "").toLowerCase();
  const source = start !== -1 && name ? "tag" : "fallback";
  const seen = notifiedContacts.get(key);
  if (seen === "tag" || (seen === "fallback" && source === "fallback")) return;
  notifiedContacts.set(key, source);

  const cleanReply = (start === -1 ? reply : reply.slice(0, start)).trim();
  await handleLead({
    name: name || "(not given, see conversation)",
    contact,
    need,
    transcript: [...history, { role: "assistant", content: cleanReply }],
    ip,
    at: new Date().toISOString(),
  });
}

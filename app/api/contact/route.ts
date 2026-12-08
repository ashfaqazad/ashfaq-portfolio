import { sendMailToOwner } from "@/lib/mailer";
import { createRateLimiter, clientIp } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const maxDuration = 20;

const LIMITS = { name: 100, email: 200, message: 3000 };
// 5 messages per IP per 10 minutes
const rateLimited = createRateLimiter(5, 10 * 60 * 1000);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const SEND_FAILED =
  "Sorry, your message couldn't be sent right now. Please email me at ashfaqahmedazad@gmail.com or WhatsApp +92 333 2758958.";

function json(body: unknown, status: number) {
  return Response.json(body, { status });
}

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (rateLimited(ip)) {
    return json(
      { error: "Too many messages. Please try again in 10 minutes, or email me at ashfaqahmedazad@gmail.com." },
      429,
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!name || !email || !message) return json({ error: "Please fill in your name, email and message." }, 400);
  if (name.length > LIMITS.name) return json({ error: `Name must be under ${LIMITS.name} characters.` }, 400);
  if (email.length > LIMITS.email || !EMAIL_RE.test(email))
    return json({ error: "Please enter a valid email address." }, 400);
  if (message.length > LIMITS.message)
    return json({ error: `Message must be under ${LIMITS.message} characters.` }, 400);

  try {
    await sendMailToOwner({
      subject: `New contact form message: ${name}`,
      replyTo: email,
      text: [
        `Name: ${name}`,
        `Email: ${email}`,
        `Time: ${new Date().toISOString()}`,
        "",
        "--- Message ---",
        message,
      ].join("\n"),
    });
  } catch (err) {
    // Logged for Ashfaque (message included so it isn't lost); the visitor
    // gets a clear failure, never a false success.
    console.error(
      "[contact] email failed:",
      (err as Error).message,
      JSON.stringify({ name, email, message, ip, at: new Date().toISOString() }),
    );
    return json({ error: SEND_FAILED }, 503);
  }

  console.info(`[contact] message emailed from ${name}`);
  return json({ ok: true }, 200);
}

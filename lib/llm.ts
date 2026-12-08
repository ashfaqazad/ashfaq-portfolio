/**
 * LLM provider layer. Everything provider-specific lives here, so switching
 * providers only means changing this file (or the LLM_PROVIDER env value).
 *
 * Both Groq and Ollama expose an OpenAI-compatible /chat/completions endpoint,
 * so they share one streaming implementation.
 */

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export class LLMError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
    this.name = "LLMError";
  }
}

type ProviderConfig = {
  name: string;
  url: string;
  model: string;
  apiKey?: string;
  extraBody?: Record<string, unknown>;
};

// Fast, multilingual and on Groq's free tier. Override with GROQ_MODEL.
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b";
const DEFAULT_OLLAMA_MODEL = "llama3.2";

function getProvider(): ProviderConfig {
  const provider = (process.env.LLM_PROVIDER || "groq").toLowerCase();

  if (provider === "ollama") {
    const base = (process.env.OLLAMA_BASE_URL || "http://localhost:11434").replace(/\/+$/, "");
    return {
      name: "ollama",
      url: `${base}/v1/chat/completions`,
      model: process.env.OLLAMA_MODEL || DEFAULT_OLLAMA_MODEL,
    };
  }

  if (provider !== "groq") throw new LLMError(`Unknown LLM_PROVIDER "${provider}"`);

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new LLMError("GROQ_API_KEY is not set");
  const model = process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL;

  return {
    name: "groq",
    url: "https://api.groq.com/openai/v1/chat/completions",
    model,
    apiKey,
    // gpt-oss models are reasoning models: keep thinking short for fast replies.
    extraBody: model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : undefined,
  };
}

/**
 * Streams the assistant's reply as plain text chunks.
 * Throws LLMError before the first chunk if the provider is misconfigured or fails.
 */
export async function streamChat(
  messages: ChatMessage[],
  opts: { maxTokens?: number; temperature?: number; signal?: AbortSignal } = {},
): Promise<AsyncGenerator<string>> {
  const p = getProvider();

  let res: Response;
  try {
    res = await fetch(p.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(p.apiKey ? { Authorization: `Bearer ${p.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: p.model,
        messages,
        stream: true,
        temperature: opts.temperature ?? 0.5,
        max_tokens: opts.maxTokens ?? 400,
        ...p.extraBody,
      }),
      signal: opts.signal ?? AbortSignal.timeout(30_000),
    });
  } catch (err) {
    throw new LLMError(`${p.name} request failed: ${(err as Error).message}`);
  }

  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => "");
    throw new LLMError(`${p.name} returned ${res.status}: ${detail.slice(0, 300)}`, res.status);
  }

  return parseSSE(res.body);
}

async function* parseSSE(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let nl: number;
    while ((nl = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") return;
      try {
        const json = JSON.parse(data);
        if (json.error) throw new LLMError(`stream error: ${JSON.stringify(json.error).slice(0, 300)}`);
        // Only `content` is shown; reasoning tokens (delta.reasoning) are ignored.
        const text: string | undefined = json.choices?.[0]?.delta?.content;
        if (text) yield text;
      } catch (err) {
        if (err instanceof LLMError) throw err;
        // ignore malformed keep-alive lines
      }
    }
  }
}

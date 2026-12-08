"use client";
import { useEffect, useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };

const GREETING = "Assalam o Alaikum! Main Ashfaque ka AI assistant hoon. Aap kya jaanna chahte hain?";
const MAX_LEN = 500;
const FALLBACK_ERROR =
  "Abhi chatbot busy hai, please mujhe email (ashfaqahmedazad@gmail.com) ya WhatsApp (+92 333 2758958) pe contact karein.";

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([{ role: "assistant", content: GREETING }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to the newest message
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const setLastAssistant = (fn: (prev: string) => string) =>
    setMessages(prev => {
      const next = [...prev];
      const last = next[next.length - 1];
      next[next.length - 1] = { ...last, content: fn(last.content) };
      return next;
    });

  const send = async () => {
    const text = input.trim();
    if (!text || loading || text.length > MAX_LEN) return;

    const history: Msg[] = [...messages, { role: "user", content: text }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The greeting is UI-only; the server keeps just the last 10 messages.
        body: JSON.stringify({ messages: history.slice(1) }),
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => null);
        setLastAssistant(() => data?.error || FALLBACK_ERROR);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (chunk) setLastAssistant(prev => prev + chunk);
      }
      setLastAssistant(prev => prev.trim() || FALLBACK_ERROR);
    } catch {
      setLastAssistant(prev => prev || FALLBACK_ERROR);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  const last = messages[messages.length - 1];
  const showTyping = loading && last.role === "assistant" && last.content === "";
  const tooLong = input.length > MAX_LEN;

  return (
    <>
      {/* Floating launcher */}
      <button
        className="chatw-launcher"
        onClick={() => setOpen(o => !o)}
        aria-label={open ? "Close chat" : "Chat with Ashfaque's AI assistant"}
        aria-expanded={open}
      >
        {open ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
        ) : (
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /><path d="M8 10h.01M12 10h.01M16 10h.01" strokeWidth="3" /></svg>
        )}
      </button>

      {open && (
        <div className="chatw-window" role="dialog" aria-label="AI assistant chat">
          {/* Header */}
          <div className="chatw-header">
            <div className="chatw-avatar">AI</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>Ashfaque&apos;s AI Assistant</div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.75rem", color: "rgba(248,244,255,0.6)" }}>
                <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#22C55E", boxShadow: "0 0 6px #22C55E" }} />
                Online · live AI demo
              </div>
            </div>
            <button className="chatw-close" onClick={() => setOpen(false)} aria-label="Close chat">✕</button>
          </div>

          {/* Messages */}
          <div className="chatw-list" ref={listRef} aria-live="polite">
            {messages.map((m, i) =>
              m.role === "assistant" && m.content === "" ? null : (
                <div key={i} dir="auto" className={`chatw-msg ${m.role === "user" ? "chatw-user" : "chatw-bot"}`}>
                  {m.content}
                </div>
              ),
            )}
            {showTyping && (
              <div className="chatw-msg chatw-bot chatw-typing" aria-label="Assistant is typing">
                <span /><span /><span />
              </div>
            )}
          </div>

          {/* Input */}
          <div className="chatw-input-row">
            <textarea
              ref={inputRef}
              dir="auto"
              rows={1}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Apna sawal likhein... / Type your question..."
              aria-label="Your message"
              className="chatw-input"
              style={tooLong ? { borderColor: "#EF4444" } : undefined}
            />
            <button
              className="chatw-send"
              onClick={send}
              disabled={loading || !input.trim() || tooLong}
              aria-label="Send message"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m22 2-7 20-4-9-9-4z" /><path d="M22 2 11 13" /></svg>
            </button>
          </div>
          <div className="chatw-footnote" style={tooLong ? { color: "#F87171" } : undefined}>
            {tooLong ? `Message ${MAX_LEN} characters se kam rakhein (${input.length}/${MAX_LEN})` : "AI replies can be imperfect · Enter to send"}
          </div>
        </div>
      )}

      <style>{`
        .chatw-launcher {
          position: fixed; right: 24px; bottom: 24px; z-index: 1002;
          width: 58px; height: 58px; border-radius: 50%; border: none; cursor: pointer;
          display: flex; align-items: center; justify-content: center; color: #fff;
          background: linear-gradient(135deg, #9B5DE5, #F15BB5);
          box-shadow: 0 8px 30px rgba(155,93,229,0.5);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .chatw-launcher:hover { transform: translateY(-3px) scale(1.05); box-shadow: 0 12px 38px rgba(155,93,229,0.65); }
        .chatw-launcher:focus-visible, .chatw-send:focus-visible, .chatw-close:focus-visible { outline: 2px solid #FFD166; outline-offset: 3px; }

        .chatw-window {
          position: fixed; right: 24px; bottom: 96px; z-index: 1002;
          width: 380px; height: min(580px, calc(100vh - 130px));
          display: flex; flex-direction: column; overflow: hidden;
          border-radius: 22px; background: rgba(13,10,26,0.97);
          border: 1px solid rgba(155,93,229,0.3);
          box-shadow: 0 24px 70px rgba(0,0,0,0.55), 0 0 40px rgba(155,93,229,0.15);
          backdrop-filter: blur(18px);
          font-family: var(--font-jakarta), sans-serif; color: var(--text);
          animation: chatw-in 0.22s ease;
        }
        @keyframes chatw-in { from { opacity: 0; transform: translateY(14px) scale(0.98); } to { opacity: 1; transform: none; } }

        .chatw-header {
          display: flex; align-items: center; gap: 12px; padding: 14px 16px;
          background: linear-gradient(135deg, rgba(155,93,229,0.22), rgba(241,91,181,0.12));
          border-bottom: 1px solid rgba(155,93,229,0.22);
        }
        .chatw-avatar {
          width: 38px; height: 38px; border-radius: 12px; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          background: linear-gradient(135deg, #9B5DE5, #F15BB5); font-weight: 800; font-size: 0.8rem;
        }
        .chatw-close {
          width: 34px; height: 34px; border-radius: 10px; cursor: pointer; color: #BF5AF2;
          background: rgba(155,93,229,0.1); border: 1px solid rgba(155,93,229,0.28);
        }

        .chatw-list {
          flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 10px;
          overscroll-behavior: contain;
        }
        .chatw-msg {
          max-width: 85%; padding: 10px 14px; border-radius: 16px;
          font-size: 0.9rem; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere;
          unicode-bidi: plaintext;
        }
        .chatw-bot {
          align-self: flex-start; border-bottom-left-radius: 5px;
          background: rgba(255,255,255,0.06); border: 1px solid rgba(155,93,229,0.18);
        }
        .chatw-user {
          align-self: flex-end; border-bottom-right-radius: 5px; color: #fff;
          background: linear-gradient(135deg, #9B5DE5, #F15BB5);
        }
        .chatw-typing { display: flex; gap: 5px; padding: 14px 16px; }
        .chatw-typing span {
          width: 7px; height: 7px; border-radius: 50%; background: #BF5AF2;
          animation: chatw-dot 1.2s infinite ease-in-out;
        }
        .chatw-typing span:nth-child(2) { animation-delay: 0.15s; }
        .chatw-typing span:nth-child(3) { animation-delay: 0.3s; }
        @keyframes chatw-dot { 0%,80%,100% { opacity: 0.3; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-4px); } }

        .chatw-input-row {
          display: flex; align-items: flex-end; gap: 8px; padding: 12px 12px 6px;
          border-top: 1px solid rgba(155,93,229,0.18);
        }
        .chatw-input {
          flex: 1; resize: none; max-height: 110px; min-height: 44px;
          padding: 11px 14px; border-radius: 14px; outline: none;
          background: rgba(255,255,255,0.04); border: 1px solid rgba(155,93,229,0.25);
          color: var(--text); font-size: 16px; line-height: 1.4;
          font-family: var(--font-jakarta), sans-serif; field-sizing: content;
        }
        .chatw-input:focus { border-color: rgba(155,93,229,0.6); box-shadow: 0 0 0 3px rgba(155,93,229,0.13); }
        .chatw-input::placeholder { color: rgba(248,244,255,0.4); }
        .chatw-send {
          width: 44px; height: 44px; flex-shrink: 0; border-radius: 14px; border: none; cursor: pointer;
          display: flex; align-items: center; justify-content: center; color: #fff;
          background: linear-gradient(135deg, #9B5DE5, #F15BB5);
          box-shadow: 0 4px 16px rgba(155,93,229,0.35); transition: opacity 0.2s;
        }
        .chatw-send:disabled { opacity: 0.45; cursor: not-allowed; }
        .chatw-footnote { text-align: center; font-size: 0.7rem; color: rgba(248,244,255,0.38); padding: 0 12px 10px; }

        @media (max-width: 520px) {
          .chatw-window {
            inset: 0; width: 100%; height: 100%; height: 100dvh; border-radius: 0; border: none;
          }
          .chatw-launcher { right: 18px; bottom: 18px; }
          .chatw-launcher[aria-expanded="true"] { display: none; }
        }
      `}</style>
    </>
  );
}

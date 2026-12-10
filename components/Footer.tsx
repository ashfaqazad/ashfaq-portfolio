"use client";
import { useEffect, useState } from "react";

const sections = ["home", "about", "skills", "services", "projects", "contact"];
// Brand icons from Material Design Icons (Apache 2.0), inlined so they need no network request.
const socials = [
  { label: "GitHub", href: "https://github.com/ashfaqazad/", color: "#F8F4FF", path: "M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5c.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34c-.46-1.16-1.11-1.47-1.11-1.47c-.91-.62.07-.6.07-.6c1 .07 1.53 1.03 1.53 1.03c.87 1.52 2.34 1.07 2.91.83c.09-.65.35-1.09.63-1.34c-2.22-.25-4.55-1.11-4.55-4.92c0-1.11.38-2 1.03-2.71c-.1-.25-.45-1.29.1-2.64c0 0 .84-.27 2.75 1.02c.79-.22 1.65-.33 2.5-.33s1.71.11 2.5.33c1.91-1.29 2.75-1.02 2.75-1.02c.55 1.35.2 2.39.1 2.64c.65.71 1.03 1.6 1.03 2.71c0 3.82-2.34 4.66-4.57 4.91c.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/ashfaque-ahmed-bhutto-a0a44827b", color: "#0A66C2", path: "M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.32 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93zM6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37z" },
  { label: "WhatsApp", href: "https://wa.me/923332758958", color: "#25D366", path: "M12.04 2c-5.46 0-9.91 4.45-9.91 9.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91c0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.42a8.23 8.23 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23c-1.48 0-2.93-.39-4.19-1.15l-.3-.17l-3.12.82l.83-3.04l-.2-.32a8.2 8.2 0 0 1-1.26-4.38c.01-4.54 3.7-8.24 8.25-8.24M8.53 7.33c-.16 0-.43.06-.66.31c-.22.25-.87.86-.87 2.07c0 1.22.89 2.39 1 2.56c.14.17 1.76 2.67 4.25 3.73c.59.27 1.05.42 1.41.53c.59.19 1.13.16 1.56.1c.48-.07 1.46-.6 1.67-1.18s.21-1.07.15-1.18c-.07-.1-.23-.16-.48-.27c-.25-.14-1.47-.74-1.69-.82c-.23-.08-.37-.12-.56.12c-.16.25-.64.81-.78.97c-.15.17-.29.19-.53.07c-.26-.13-1.06-.39-2-1.23c-.74-.66-1.23-1.47-1.38-1.72c-.12-.24-.01-.39.11-.5c.11-.11.27-.29.37-.44c.13-.14.17-.25.25-.41c.08-.17.04-.31-.02-.43c-.06-.11-.56-1.35-.77-1.84c-.2-.48-.4-.42-.56-.43c-.14 0-.3-.01-.47-.01" },
];

export default function Footer() {
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  // Scroll-to-top button visibility
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 400);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <footer style={{ background: "var(--dark-bg)", borderTop: "1px solid rgba(155,93,229,0.12)", position: "relative", overflow: "hidden" }}>
      {/* Top glow */}
      <div style={{ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", width: 600, height: 2, background: "linear-gradient(90deg, transparent, #9B5DE5, #F15BB5, transparent)" }} />

      {/* Main footer */}
      <div className="container" style={{ padding: "60px 28px 32px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 1fr", gap: 48, marginBottom: 48 }} className="footer-grid">

          {/* Brand col */}
          <div>
            <button onClick={() => go("home")} style={{ background: "none", border: "none", cursor: "pointer", padding: 0, marginBottom: 16, display: "block" }}>
              <span style={{ fontWeight: 800, fontSize: "1.6rem", letterSpacing: "-0.03em", background: "linear-gradient(135deg, #9B5DE5, #F15BB5)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>Ashfaq</span>
              <span style={{ fontWeight: 800, fontSize: "1.6rem", color: "rgba(248,244,255,0.85)" }}>Dev</span>
            </button>
            <p style={{ color: "rgba(248,244,255,0.4)", fontSize: "0.9rem", lineHeight: 1.8, maxWidth: 280, marginBottom: 24 }}>
              Full Stack Developer building premium web experiences. Based in Pakistan, available worldwide.
            </p>
            {/* Social links */}
            <div style={{ display: "flex", gap: 10 }}>
              {socials.map(s => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer"
                  aria-label={s.label} title={s.label}
                  className="footer-social" style={{ "--brand": s.color } as React.CSSProperties}>
                  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d={s.path} /></svg>
                </a>
              ))}
            </div>
          </div>

          {/* Navigation col */}
          <div>
            <h4 style={{ fontSize: "0.78rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "#BF5AF2", fontWeight: 700, marginBottom: 20 }}>Navigation</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {sections.map(s => (
                <button key={s} onClick={() => go(s)} style={{
                  background: "none", border: "none", cursor: "pointer",
                  color: "rgba(248,244,255,0.45)", fontSize: "0.9rem", fontWeight: 500,
                  textAlign: "left", padding: 0, textTransform: "capitalize",
                  transition: "color 0.2s", fontFamily: "var(--font-jakarta), sans-serif",
                }}
                  onMouseEnter={e => { (e.target as HTMLElement).style.color = "#BF5AF2"; }}
                  onMouseLeave={e => { (e.target as HTMLElement).style.color = "rgba(248,244,255,0.45)"; }}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Contact col */}
          <div>
            <h4 style={{ fontSize: "0.78rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "#F15BB5", fontWeight: 700, marginBottom: 20 }}>Contact</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[
                { icon: "✉️", val: "ashfaqahmedazad@gmail.com", href: "mailto:ashfaqahmedazad@gmail.com" },
                { icon: "🌐", val: "ashfaqdev.cloud", href: "https://ashfaqdev.cloud" },
                { icon: "📍", val: "Pakistan", href: "#" },
              ].map((c, i) => (
                <a key={i} href={c.href} target="_blank" rel="noopener noreferrer" style={{
                  display: "flex", gap: 10, alignItems: "center",
                  color: "rgba(248,244,255,0.4)", fontSize: "0.87rem", textDecoration: "none",
                  transition: "color 0.2s",
                }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "rgba(248,244,255,0.85)"; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "rgba(248,244,255,0.4)"; }}>
                  <span>{c.icon}</span>
                  <span>{c.val}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div style={{ borderTop: "1px solid rgba(155,93,229,0.1)", paddingTop: 24, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <p style={{ color: "rgba(248,244,255,0.25)", fontSize: "0.82rem" }}>
            © {new Date().getFullYear()} Ashfaque Ahmed Bhutto · All rights reserved
          </p>
          <p style={{ color: "rgba(248,244,255,0.2)", fontSize: "0.82rem" }}>
            Built with ❤️ using <span style={{ color: "#BF5AF2" }}>Next.js</span> & <span style={{ color: "#F15BB5" }}>Tailwind CSS</span>
          </p>
        </div>
      </div>

      {/* Scroll-to-top floating button */}
      <button
        onClick={scrollToTop}
        aria-label="Scroll to top"
        style={{
          position: "fixed",
          bottom: 96, // sits above the chat widget button
          right: 30,
          width: 46,
          height: 46,
          borderRadius: "50%",
          background: "linear-gradient(135deg, #9B5DE5, #F15BB5)",
          border: "none",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#fff",
          fontSize: "1.1rem",
          fontWeight: 700,
          boxShadow: "0 6px 24px rgba(155,93,229,0.45)",
          opacity: showTop ? 1 : 0,
          transform: showTop ? "translateY(0) scale(1)" : "translateY(12px) scale(0.9)",
          pointerEvents: showTop ? "auto" : "none",
          transition: "opacity 0.3s ease, transform 0.3s ease, box-shadow 0.2s ease",
          zIndex: 999,
        }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow = "0 10px 34px rgba(155,93,229,0.65)"; (e.currentTarget as HTMLElement).style.transform = "translateY(-3px) scale(1.05)"; }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow = "0 6px 24px rgba(155,93,229,0.45)"; (e.currentTarget as HTMLElement).style.transform = showTop ? "translateY(0) scale(1)" : "translateY(12px) scale(0.9)"; }}
      >
        ↑
      </button>

      <style>{`
        .footer-social {
          width: 42px; height: 42px; border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
          background: rgba(155,93,229,0.08); border: 1px solid rgba(155,93,229,0.2);
          color: rgba(248,244,255,0.7); text-decoration: none;
          transition: background 0.2s, border-color 0.2s, color 0.2s, transform 0.2s, box-shadow 0.2s;
        }
        .footer-social:hover, .footer-social:focus-visible {
          color: var(--brand);
          background: color-mix(in srgb, var(--brand) 14%, transparent);
          border-color: color-mix(in srgb, var(--brand) 55%, transparent);
          box-shadow: 0 6px 20px color-mix(in srgb, var(--brand) 25%, transparent);
          transform: translateY(-3px);
          outline: none;
        }
        @media (max-width: 768px) {
          .footer-grid { grid-template-columns: 1fr !important; gap: 32px !important; }
        }
      `}</style>
    </footer>
  );
}

import { ImageResponse } from "next/og";

export const alt = "Ashfaque Ahmed — Full Stack Developer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 90px",
          background: "radial-gradient(circle at 80% 20%, #3b1d6e 0%, #0d0a1a 55%, #07050f 100%)",
          color: "#fff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, letterSpacing: 6, textTransform: "uppercase", color: "#BF5AF2" }}>
          Portfolio
        </div>
        <div style={{ display: "flex", fontSize: 88, fontWeight: 800, marginTop: 20 }}>Ashfaque Ahmed</div>
        <div
          style={{
            display: "flex",
            fontSize: 48,
            fontWeight: 700,
            marginTop: 8,
            backgroundImage: "linear-gradient(90deg, #9B5DE5, #F15BB5)",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          Full Stack Developer
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#b8b3c9", marginTop: 32 }}>
          React · Next.js · Node.js · MongoDB · AI Agents
        </div>
      </div>
    ),
    size,
  );
}

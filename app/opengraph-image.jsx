import { ImageResponse } from "next/og";

export const alt = "Pratyush Patel. I build software that checks other software.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const bar = (color, left, width) => (
  <div style={{ display: "flex", height: 48, width, marginLeft: left, borderRadius: 24, background: color }} />
);

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#11121B",
          color: "#EEEFF7",
        }}
      >
        <div style={{ display: "flex", fontSize: 34 }}>Pratyush Patel</div>
        <div style={{ display: "flex", fontSize: 84, lineHeight: 1.05, letterSpacing: -3, maxWidth: 950 }}>
          I build software that checks other software.
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {bar("#F6B73C", 0, 380)}
          {bar("#9DB2FF", 300, 460)}
        </div>
      </div>
    ),
    { ...size }
  );
}

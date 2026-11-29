import { ImageResponse } from "next/og";
import { about } from "@/data/about";
import { profile } from "@/data/profile";

// The social image for every page: generated at build time, so there is no
// static PNG to fall out of date with the copy. It uses the renderer's
// built-in face (regular weight only): fetching Bricolage Grotesque at build
// time would make the build depend on the network.

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${profile.name}: ${about.headline} ${about.headlineAccent}`;

// The image renderer cannot read CSS variables, so the colours are spelled
// out here. They are the tokens in app/globals.css (e2e/meta.spec.ts checks).
const color = {
  bg: "#0f1a2e",
  fg: "#f1ead9",
  muted: "#a3b3cf",
  accent: "#d9a441",
  line: "#2c3d61",
};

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
          padding: "72px 80px",
          backgroundColor: color.bg,
          color: color.fg,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", fontSize: 40 }}>{profile.name}</div>
          <div
            style={{
              display: "flex",
              fontSize: 26,
              color: color.muted,
              textTransform: "uppercase",
              letterSpacing: 4,
            }}
          >
            {profile.tagline}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 92, lineHeight: 1.05 }}>
          <span>{about.headline}</span>
          <span style={{ color: color.accent }}>{about.headlineAccent}</span>
        </div>
        <div style={{ display: "flex", height: 6, width: 160, backgroundColor: color.accent, borderRadius: 999 }} />
        <div style={{ display: "flex", position: "absolute", left: 0, right: 0, bottom: 0, height: 2, backgroundColor: color.line }} />
      </div>
    ),
    size,
  );
}

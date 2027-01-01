import { ImageResponse } from "next/og";

export const OG_CARD_SIZE = {
  width: 1200,
  height: 630,
};

export function createBrandedOgImage(options: {
  eyebrow: string;
  title: string;
  subtitle?: string;
}) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          backgroundColor: "#080b10",
          color: "#f1f5f9",
          border: "18px solid #10b981",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 28,
            fontWeight: 700,
            color: "#34d399",
          }}
        >
          {options.eyebrow}
        </div>
        <div
          style={{
            display: "flex",
            maxWidth: "1020px",
            fontSize: 60,
            lineHeight: 1.15,
            fontWeight: 700,
          }}
        >
          {options.title}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 26,
            color: "#9aa6b8",
          }}
        >
          {options.subtitle ?? "Real-time Markdown notes & 500 MB file vault · filesp.pages.dev"}
        </div>
      </div>
    ),
    OG_CARD_SIZE
  );
}

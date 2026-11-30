import { ImageResponse } from "next/og";

export const dynamic = "force-static";

export function GET() {
  return new ImageResponse(
    <div style={{
      display: "flex", flexDirection: "column", justifyContent: "space-between",
      width: "100%", height: "100%", padding: "66px 78px", background: "#f7f6f2",
      color: "#111b21", borderTop: "15px solid #b4411c",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 37, fontWeight: 700 }}>
        <div style={{ display: "flex", padding: "7px 13px", background: "#111b21", color: "#edbf60" }}>FF</div>
        FutureFunded
      </div>
      <div style={{ display: "flex", flexDirection: "column", fontSize: 80, lineHeight: 1.07, fontWeight: 700 }}>
        <span>Your mission.</span>
        <span>A system to fund it.</span>
      </div>
      <div style={{ display: "flex", fontSize: 31, color: "#59666d" }}>
        A workspace for community fundraising
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}

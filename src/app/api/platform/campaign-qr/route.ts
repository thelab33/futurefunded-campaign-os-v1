import QRCode from "qrcode";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Server-authoritative QR destination. No client supplied URL is accepted. */
export async function GET(request: Request): Promise<Response> {
  let site: URL;
  try {
    const configured = process.env.NEXT_PUBLIC_SITE_URL || process.env.FF_PLATFORM_ORIGIN;
    if (process.env.NODE_ENV === "production" && !configured) {
      return new Response("Campaign QR is not configured", {status: 503});
    }
    site = new URL(configured || request.url);
    if (!(["http:", "https:"].includes(site.protocol)) || site.username || site.password) {
      return new Response("Invalid campaign origin", {status: 503});
    }
    if (process.env.NODE_ENV === "production" && site.protocol !== "https:") {
      return new Response("HTTPS origin required", {status: 503});
    }
  } catch {
    return new Response("Campaign QR unavailable", {status: 503});
  }

  const target = new URL("/c/connect-atx-elite", site.origin).toString();
  try {
    const svg = await QRCode.toString(target, {
      type: "svg", errorCorrectionLevel: "M", margin: 2, width: 256,
      color: {dark: "#11191b", light: "#ffffff"},
    });
    return new Response(svg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Campaign QR generation failed", {status: 500});
  }
}

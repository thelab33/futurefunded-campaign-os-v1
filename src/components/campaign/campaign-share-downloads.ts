export type NativeShareResult = "unavailable" | "opened" | "cancelled" | "failed";

export async function openNativeShare(
  data: ShareData,
  api: { share?: (data: ShareData) => Promise<void>; canShare?: (data: ShareData) => boolean } = navigator,
): Promise<NativeShareResult> {
  if (typeof api.share !== "function") return "unavailable";
  try {
    if (typeof api.canShare === "function" && !api.canShare(data)) return "unavailable";
    await api.share(data);
    return "opened";
  } catch (error) {
    return error && typeof error === "object" && "name" in error && error.name === "AbortError"
      ? "cancelled" : "failed";
  }
}

function imageFromUrl(url: string, crossOrigin = false): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    if (crossOrigin) image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The campaign image could not be loaded."));
    const timer = window.setTimeout(() => { image.src = ""; reject(new Error("The campaign image timed out.")); }, 15000);
    image.onload = () => { window.clearTimeout(timer); resolve(image); };
    image.onerror = () => { window.clearTimeout(timer); reject(new Error("The campaign image could not be loaded.")); };
    image.src = url;
  });
}

// Embed a small, self-contained PNG so the downloaded SVG rasterizes with
// the same centered mark as the on-screen code.
export async function campaignQrMark(src: string): Promise<string> {
  const image = await imageFromUrl(src, true);
  const { result, context } = canvas(128, 128);
  context.fillStyle = "#fff";
  context.fillRect(0, 0, 128, 128);
  const scale = 112 / Math.max(image.naturalWidth, image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  context.drawImage(image, (128 - width) / 2, (128 - height) / 2, width, height);
  return result.toDataURL("image/png");
}

async function qrImage(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", "1024");
  clone.setAttribute("height", "1024");
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml;charset=utf-8" }));
  try { return await imageFromUrl(url); }
  finally { URL.revokeObjectURL(url); }
}

function canvas(width: number, height: number) {
  const result = document.createElement("canvas");
  result.width = width;
  result.height = height;
  const context = result.getContext("2d");
  if (!context) throw new Error("Image downloads are not supported by this browser.");
  return { result, context };
}

async function downloadPng(image: HTMLCanvasElement, name: string): Promise<void> {
  const blob = await new Promise<Blob>((resolve, reject) => image.toBlob(value => {
    if (value) resolve(value);
    else reject(new Error("The image download could not be prepared."));
  }, "image/png"));
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Allow the browser to consume the download URL before releasing it.
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export async function downloadCampaignQr(svg: SVGSVGElement, filename: string): Promise<void> {
  const image = await qrImage(svg);
  const { result, context } = canvas(1024, 1024);
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, 1024, 1024);
  context.drawImage(image, 0, 0, 1024, 1024);
  await downloadPng(result, filename);
}

function textLines(context: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width <= maxWidth) { line = candidate; continue; }
    if (line) lines.push(line);
    line = word;
  }
  if (line) lines.push(line);
  const result = lines.slice(0, maxLines);
  if (lines.length > maxLines) result[maxLines - 1] += "…";
  return result.map(value => {
    if (context.measureText(value).width <= maxWidth) return value;
    let shortened = value;
    while (shortened.length && context.measureText(`${shortened}…`).width > maxWidth) shortened = shortened.slice(0, -1);
    return `${shortened}…`;
  });
}

function focal(value: string | undefined): [number, number] {
  const pair = (value ?? "center center").trim().split(/\s+/);
  const coordinate = (part: string | undefined) => {
    if (part === "left" || part === "top") return 0;
    if (part === "right" || part === "bottom") return 1;
    if (part?.endsWith("%")) {
      const parsed = Number.parseFloat(part);
      if (Number.isFinite(parsed)) return Math.max(0, Math.min(1, parsed / 100));
    }
    return 0.5;
  };
  return [coordinate(pair[0]), coordinate(pair[1])];
}

export type CampaignCardData = {
  organization: string;
  location: string;
  season: string;
  headline: string;
  subhead: string;
  url: string;
  photo?: { src: string; objectPosition?: string };
  logo?: { src: string };
  actionColor?: string;
  local: boolean;
  mode: "preview" | "test" | "live";
  fontFamily: string;
};

export async function downloadCampaignCard(svg: SVGSVGElement, data: CampaignCardData, filename: string): Promise<void> {
  let fontTimer: number | undefined;
  try { await Promise.race([document.fonts.ready, new Promise(resolve => { fontTimer = window.setTimeout(resolve, 3000); })]); }
  finally { window.clearTimeout(fontTimer); }
  const [photo, qr, logo] = await Promise.all([
    data.photo ? imageFromUrl(data.photo.src, true) : Promise.resolve(null), qrImage(svg),
    data.logo ? imageFromUrl(data.logo.src, true) : Promise.resolve(null),
  ]);
  const { result, context: ctx } = canvas(1200, 1500);
  ctx.fillStyle = "#f7f5f1";
  ctx.fillRect(0, 0, 1200, 1500);
  ctx.fillStyle = "#111820";
  ctx.fillRect(0, 0, 1200, 190);
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 42px ${data.fontFamily}`;
  const identityX = logo ? 172 : 64;
  if (logo) {
    const scale=Math.min(84/logo.naturalWidth,84/logo.naturalHeight);
    ctx.fillStyle="#ffffff";ctx.fillRect(64,34,84,84);
    ctx.drawImage(logo,64+(84-logo.naturalWidth*scale)/2,34+(84-logo.naturalHeight*scale)/2,logo.naturalWidth*scale,logo.naturalHeight*scale);
  }
  ctx.fillStyle="#ffffff";
  textLines(ctx, data.organization, 1136-identityX, 2).forEach((line, index) => ctx.fillText(line, identityX, 62 + index * 48));
  ctx.fillStyle = "#d0d6dd";
  ctx.font = `500 24px ${data.fontFamily}`;
  textLines(ctx, `${data.location} · ${data.season}`, 1072, 1).forEach(line => ctx.fillText(line, 64, 151));
  if (photo && data.photo) {
    const scale = Math.max(1200 / photo.naturalWidth, 650 / photo.naturalHeight);
    const width = photo.naturalWidth * scale, height = photo.naturalHeight * scale;
    const [x, y] = focal(data.photo.objectPosition);
    ctx.save();ctx.beginPath();ctx.rect(0,190,1200,650);ctx.clip();
    ctx.drawImage(photo,(1200-width)*x,190+(650-height)*y,width,height);ctx.restore();
  } else {
    ctx.fillStyle = data.actionColor ?? "#b5411b";ctx.fillRect(0,190,1200,650);
  }
  ctx.fillStyle = data.actionColor ?? "#b5411b"; ctx.fillRect(64, 891, 68, 6);
  ctx.fillStyle = "#1c242c"; ctx.font = `700 66px ${data.fontFamily}`;
  textLines(ctx, data.headline, 1072, 2).forEach((line, index) => ctx.fillText(line, 64, 965 + index * 76));
  ctx.fillStyle = "#4d5863"; ctx.font = `400 28px ${data.fontFamily}`;
  textLines(ctx, data.subhead, 1072, 2).forEach((line, index) => ctx.fillText(line, 64, 1158 + index * 38));
  ctx.fillStyle = "#dedfdc"; ctx.fillRect(64, 1230, 1072, 2);
  ctx.fillStyle = "#1c242c"; ctx.font = `700 27px ${data.fontFamily}`;
  ctx.fillText(data.mode === "live" && !data.local ? "Explore the campaign" : "Explore this campaign preview", 64, 1294);
  ctx.font = `500 24px ${data.fontFamily}`;
  textLines(ctx, data.url, 790, 2).forEach((line, index) => ctx.fillText(line, 64, 1350 + index * 34));
  ctx.fillStyle = "#4d5863"; ctx.font = `500 22px ${data.fontFamily}`;
  const status = data.local ? "Local preview · This link opens on this device only."
    : data.mode === "test" ? "Test mode · No real money collected."
    : data.mode === "preview" ? "Preview only · Payments are not being accepted."
    : "One shared fund · Powered by FutureFunded";
  textLines(ctx, status, 790, 2).forEach((line, index) => ctx.fillText(line, 64, 1434 + index * 30));
  ctx.drawImage(qr, 920, 1264, 216, 216);
  await downloadPng(result, filename);
}

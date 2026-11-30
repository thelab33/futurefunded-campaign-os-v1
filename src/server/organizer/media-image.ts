import "server-only";
import sharp from "sharp";
import { mediaUploadLimit, type MediaSlot } from "@/domain/organizer/campaign-media";

export class MediaInputError extends Error {
  constructor(message: string, readonly status: 400 | 413 | 415 | 422) { super(message); }
}

export async function normalizePrivateImage(request: Request, slot: MediaSlot) {
  if (Number(request.headers.get("content-length")) > mediaUploadLimit) {
    throw new MediaInputError("Choose an image no larger than 5 MiB.", 413);
  }
  const reader = request.body?.getReader();
  if (!reader) throw new MediaInputError("Choose an image to upload.", 400);
  const parts: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > mediaUploadLimit) {
        void reader.cancel().catch(() => {});
        throw new MediaInputError("Choose an image no larger than 5 MiB.", 413);
      }
      parts.push(value);
    }
  } finally { reader.releaseLock(); }

  const input = Buffer.concat(parts, total);
  const format = input.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? "png"
    : input.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ? "jpeg"
    : input.toString("ascii", 0, 4) === "RIFF" && input.toString("ascii", 8, 12) === "WEBP" ? "webp"
    : undefined;
  if (!format) throw new MediaInputError("Choose a PNG, JPEG, or WebP image.", 415);

  try {
    const decoder = sharp(input, { failOn: "warning", limitInputPixels: 16_000_000 });
    const metadata = await decoder.metadata();
    if (metadata.format !== format || !metadata.width || !metadata.height ||
        metadata.width > 8192 || metadata.height > 8192 || (metadata.pages ?? 1) !== 1) {
      throw new Error("Invalid image dimensions or format");
    }
    const size = slot === "logo" ? 640 : 2000;
    const { data, info } = await decoder.autoOrient()
      .resize({ width: size, height: size, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
    if (data.byteLength > mediaUploadLimit) throw new Error("Normalized image exceeds limit");
    return { bytes: data, width: info.width, height: info.height };
  } catch {
    throw new MediaInputError("Use a valid single-frame image within 16 megapixels and 8192 pixels per side.", 422);
  }
}

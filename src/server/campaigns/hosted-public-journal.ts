import { get } from "node:https";
import { load } from "cheerio";
import type { CampaignUpdate } from "@/domain/organizer/dispatch-types";

const updatesUrl = "https://getfuturefunded.com/c/connect-atx-elite?view=updates";

export function parseHostedPublicJournal(html: string): CampaignUpdate[] {
  const $ = load(html);
  const published = $('section[data-season-journal="published"]');
  const empty = $("section[data-updates-empty]");

  if (empty.length === 1 && published.length === 0) return [];
  if (published.length !== 1 || empty.length !== 0) {
    throw new Error("Hosted Updates page did not contain the R5 journal.");
  }

  const cards = published.find("article[data-dispatch-id], li[data-dispatch-id]");
  if (cards.length === 0) throw new Error("Hosted journal contained no article cards.");

  const updates: CampaignUpdate[] = [];
  for (const element of cards.toArray()) {
    const card = $(element);
    const id = card.attr("data-dispatch-id");
    const title = card.find("h3").first().text().trim();
    const summary = card.find("p").first().text().trim();
    const publishedAt = card.find("time").first().attr("datetime");
    if (!id || !title || !summary || !publishedAt || !Number.isFinite(Date.parse(publishedAt))) {
      throw new Error("Hosted journal article was incomplete.");
    }
    updates.push({ id, title, summary, publishedAt, status: "published" });
  }
  return updates;
}

export async function readHostedPublicJournal(): Promise<CampaignUpdate[]> {
  // A fresh public GET also avoids development-mode framework fetch caching.
  const html = await new Promise<string>((resolve, reject) => {
    const req = get(updatesUrl, {
      signal: AbortSignal.timeout(7000),
      headers: { Accept: "text/html", "Cache-Control": "no-cache" },
    }, response => {
      if (response.statusCode !== 200 ||
          !response.headers["content-type"]?.toLowerCase().includes("text/html")) {
        response.resume();
        reject(new Error(`Hosted Updates returned HTTP ${response.statusCode}.`));
        return;
      }

      const chunks: Buffer[] = [];
      let bytes = 0;
      response.on("error", reject);
      response.on("data", (chunk: Buffer) => {
        bytes += chunk.length;
        if (bytes > 4 * 1024 * 1024) {
          req.destroy(new Error("Hosted Updates response exceeded the size limit."));
          return;
        }
        chunks.push(chunk);
      });
      response.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    });
    req.on("error", reject);
  });
  return parseHostedPublicJournal(html);
}

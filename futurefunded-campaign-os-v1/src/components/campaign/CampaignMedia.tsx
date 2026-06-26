"use client";

import { useState } from "react";
import type { CampaignMediaItem } from "../../lib/campaign";

function SmartMediaImage({
  item,
  className,
}: {
  item: CampaignMediaItem;
  className?: string;
}) {
  const [src, setSrc] = useState(item.src);
  const [failed, setFailed] = useState(false);

  return (
    <img
      className={className}
      src={src}
      alt={item.alt}
      loading={item.id === "hero" ? "eager" : "lazy"}
      onError={() => {
        if (!failed) {
          setFailed(true);
          setSrc(item.fallbackSrc);
        }
      }}
    />
  );
}

export function CampaignMediaConsole({
  media,
  eyebrow = "Live season cinema",
}: {
  media: CampaignMediaItem[];
  eyebrow?: string;
}) {
  const [activeId, setActiveId] = useState(media[0]?.id ?? "");
  const active = media.find((item) => item.id === activeId) ?? media[0];

  if (!active) return null;

  return (
    <section className="ffCinema" aria-label="Campaign media console">
      <div className="ffCinema__top">
        <span>
          <i aria-hidden="true" />
          {eyebrow}
        </span>
        <strong>Austin, TX</strong>
      </div>

      <figure className="ffCinema__stage">
        <SmartMediaImage item={active} />
        <figcaption>
          <strong>{active.title}</strong>
          <span>{active.caption}</span>
        </figcaption>
      </figure>

      <div className="ffCinema__pulse">
        <article>
          <span>Live season pulse</span>
          <strong>Families are helping close the gap.</strong>
        </article>
        <article>
          <span>Community backing</span>
          <strong>143 supporters</strong>
        </article>
      </div>

      <div className="ffCinema__thumbs" role="tablist" aria-label="Campaign media">
        {media.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === active.id}
            className={item.id === active.id ? "is-active" : ""}
            onClick={() => setActiveId(item.id)}
          >
            <SmartMediaImage item={item} />
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import type { CampaignMediaItem } from "../../lib/campaign";

type SmartMediaImageProps = {
  item: CampaignMediaItem;
  className?: string;
  priority?: boolean;
};

type CampaignMediaConsoleProps = {
  media: CampaignMediaItem[];
  eyebrow?: string;
};

function SmartMediaImage({ item, className, priority = false }: SmartMediaImageProps) {
  const [src, setSrc] = useState(item.src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSrc(item.src);
    setFailed(false);
  }, [item.id, item.src]);

  return (
    <img
      className={className}
      src={src}
      alt={item.alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => {
        if (!failed) {
          setFailed(true);
          setSrc(item.fallbackSrc);
        }
      }}
    />
  );
}

function mediaStatusFor(item: CampaignMediaItem) {
  return item.label || item.title || "Campaign media";
}

export function CampaignMediaConsole({
  media,
  eyebrow = "Live season cinema",
}: CampaignMediaConsoleProps) {
  const initialActiveId = media[0]?.id ?? "";
  const [activeId, setActiveId] = useState(initialActiveId);

  useEffect(() => {
    if (!media.some((item) => item.id === activeId)) {
      setActiveId(media[0]?.id ?? "");
    }
  }, [activeId, media]);

  const active = useMemo(() => {
    return media.find((item) => item.id === activeId) ?? media[0];
  }, [activeId, media]);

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

      <figure className="ffCinema__stage" aria-labelledby={`media-title-${active.id}`}>
        <SmartMediaImage key={active.id} item={active} priority={active.id === "hero"} />

        <figcaption>
          <strong id={`media-title-${active.id}`}>{active.title}</strong>
          <span>{active.caption}</span>
        </figcaption>
      </figure>

      <div className="ffCinema__pulse" aria-label="Campaign media proof points">
        <article>
          <span>Live season pulse</span>
          <strong>Families are helping close the gap.</strong>
        </article>
        <article>
          <span>Community backing</span>
          <strong>143 supporters</strong>
        </article>
      </div>

      <div className="ffCinema__thumbs" role="list" aria-label="Campaign media options">
        {media.map((item) => {
          const isActive = item.id === active.id;

          return (
            <button
              key={item.id}
              type="button"
              role="listitem"
              aria-pressed={isActive}
              aria-label={`Show ${mediaStatusFor(item)}`}
              className={isActive ? "is-active" : ""}
              onClick={() => setActiveId(item.id)}
            >
              <SmartMediaImage item={item} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

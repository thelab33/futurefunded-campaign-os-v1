"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./ProgramSpotlight.module.css";

type SpotlightImage = {
  src: string;
  alt: string;
  objectPosition?: string;
  mobileObjectPosition?: string;
};

function SpotlightPhoto({ image, index }: { image: SpotlightImage; index: number }) {
  const [state, setState] = useState<"loading" | "ready" | "unavailable">("loading");
  const photoRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const photo = photoRef.current;
    if (!photo) return;
    const frame = requestAnimationFrame(() => {
      if (photo.complete) {
        setState(photo.naturalWidth > 0 ? "ready" : "unavailable");
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return <span className={styles.photo} data-archive-photo data-photo-state={state}
    style={{
      "--spotlight-position": image.objectPosition || "center 35%",
      "--spotlight-mobile-position": image.mobileObjectPosition || image.objectPosition || "center 35%",
    } as CSSProperties}>
    {state !== "unavailable" && <Image ref={photoRef} unoptimized src={image.src} alt={image.alt} fill loading="lazy"
      sizes={index === 0 ? "(min-width: 980px) 38vw, 46vw" : "(min-width: 980px) 24vw, 46vw"}
      onLoad={() => setState("ready")} onError={() => setState("unavailable")} />}
    {state !== "ready" && <span className={styles.photoStatus}
      aria-hidden={state === "loading" ? true : undefined}
      role={state === "unavailable" ? "status" : undefined}>
      {state === "loading" ? "Loading photo…" : "Photo unavailable"}
    </span>}
  </span>;
}

export function ProgramSpotlight({
  images,
  labels,
  gallery,
  onOpen,
  ready,
}: {
  images: readonly SpotlightImage[];
  labels?: readonly string[];
  gallery: readonly SpotlightImage[];
  onOpen: (index: number) => void;
  ready: boolean;
}) {
  const preview = images
    .map((image, index) => ({
      image,
      label: labels?.[index]?.trim() || image.alt,
      galleryIndex: gallery.findIndex((photo) => photo.src === image.src),
    }))
    .filter(({ image }) => Boolean(image.src))
    .slice(0, 4);

  return (
    <div className={styles.spread} data-preview-count={preview.length}>
      {preview.map(({ image, label, galleryIndex }, index) => {
        const photo = (
          <>
            <SpotlightPhoto key={image.src} image={image} index={index} />
            <span className={styles.caption}>{label}</span>
          </>
        );
        return galleryIndex >= 0 ? (
          <button
            key={`${image.src}-${index}`}
            type="button"
            className={styles.tile}
            aria-label={`View photo: ${label}`}
            aria-haspopup="dialog"
            disabled={!ready}
            onFocus={({ currentTarget }) => {
              if (currentTarget.matches(":focus-visible")) {
                currentTarget.scrollIntoView({
                  block: "nearest",
                  inline: "nearest",
                  behavior: "instant",
                });
              }
            }}
            onClick={() => onOpen(galleryIndex)}
          >
            {photo}
          </button>
        ) : (
          <div key={`${image.src}-${index}`} className={styles.tile}>{photo}</div>
        );
      })}
    </div>
  );
}

/* FF_CAMPAIGN_REFINEMENT_DIRECT_V1 */

"use client";

import Image from "next/image";
import styles from "./ProgramSpotlight.module.css";

type SpotlightImage = {
  src: string;
  alt: string;
  objectPosition?: string;
};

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
            <Image
              unoptimized
              src={image.src}
              alt={image.alt}
              fill
              sizes={index === 0 ? "(min-width: 980px) 38vw, 46vw" : "(min-width: 980px) 24vw, 46vw"}
              style={{ objectPosition: image.objectPosition || "center 35%" }}
            />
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

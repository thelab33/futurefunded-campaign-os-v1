import Image from "next/image";
import styles from "./PlatformWordmark.module.css";

/** Shared platform identity. Organization logos remain independent. */
export function PlatformWordmark() {
  return <><span className={styles.mark} aria-hidden="true"><Image className={styles.artwork} src="/brand/futurefunded/uplift-graphite-copper.png" alt="" width={40} height={27} sizes="40px"/><svg className={styles.mono} viewBox="0 0 64 48" width="36" height="27" focusable="false"><path fill="currentColor" d="M31 1 9 11Q2 14 2 22v25h13V34l12-4q2-1 2-4v-4l-14 4v-5q0-3 3-4l10-5q3-3 3-11Z"/><path fill="currentColor" transform="translate(64 0) scale(-1 1)" d="M31 1 9 11Q2 14 2 22v25h13V34l12-4q2-1 2-4v-4l-14 4v-5q0-3 3-4l10-5q3-3 3-11Z"/></svg></span><span className={styles.name}>FutureFunded</span></>;
}

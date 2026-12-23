"use client";

import { useState } from "react";
import { PHOTO_IDS, avatarFallbackUrl, exactFallbackUrl, photoUrl, remoteAssetUrl } from "@/game/data/photos";

/**
 * Exact-name-only zero-duplicate image loader:
 * 1) local bundled APK asset (/photos/<id>.jpg)
 * 2) exact GitHub raw URL (automatically loads newly added photos without APK rebuild)
 * 3) exact 1-to-1 name-matched Wikimedia Commons URL (NEVER reuses another item's photo)
 * 4) clean themed gradient placeholder
 */
export function AssetPhoto({ id, src, alt, className = "" }: { id?: string; src?: string; alt: string; className?: string }) {
  const localUrl = src ?? (id && PHOTO_IDS.has(id) ? photoUrl(id) : null);
  const exactUrl = exactFallbackUrl(id || localUrl || "");
  const [stage, setStage] = useState<"local" | "remote" | "exact" | "failed">("local");

  if (!localUrl || stage === "failed" || (stage === "exact" && !exactUrl)) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`bg-gradient-to-br from-slate-800 via-slate-900 to-emerald-950/60 flex items-center justify-center ${className}`}
      />
    );
  }

  const activeUrl =
    stage === "local"
      ? localUrl
      : stage === "remote"
        ? remoteAssetUrl(localUrl)
        : exactUrl!;

  // Plain img: the same component also runs inside the offline Android bundle
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={activeUrl}
      alt={alt}
      loading="lazy"
      onError={() =>
        setStage((s) => (s === "local" ? "remote" : s === "remote" && exactUrl ? "exact" : "failed"))
      }
      className={`object-cover ${className}`}
    />
  );
}

/**
 * Unique character portrait loader:
 * 1) local bundled portrait
 * 2) exact GitHub raw portrait URL
 * 3) unique DiceBear avatar seeded by character's own name
 * 4) initials monogram
 */
export function Avatar({ src, name, className = "" }: { src?: string | null; name: string; className?: string }) {
  const [stage, setStage] = useState<"local" | "remote" | "dicebear" | "failed">("local");
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");

  if (stage === "failed") {
    return (
      <div
        role="img"
        aria-label={name}
        className={`bg-gradient-to-br from-emerald-500/30 via-slate-800 to-violet-600/40 text-emerald-100 font-bold flex items-center justify-center text-sm select-none ${className}`}
      >
        {initials || "?"}
      </div>
    );
  }

  const activeUrl =
    !src || stage === "dicebear"
      ? avatarFallbackUrl(name)
      : stage === "local"
        ? src
        : remoteAssetUrl(src);

  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={activeUrl}
      alt={name}
      loading="lazy"
      onError={() =>
        setStage((s) => (!src ? "failed" : s === "local" ? "remote" : s === "remote" ? "dicebear" : "failed"))
      }
      className={`object-cover object-top ${className}`}
    />
  );
}

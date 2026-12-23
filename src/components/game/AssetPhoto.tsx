"use client";

import { useState } from "react";
import { PHOTO_IDS, photoUrl, remoteAssetUrl } from "@/game/data/photos";

/** Loads local bundled asset first (instant & offline), then falls back to GitHub raw URL, then clean gradient. */
export function AssetPhoto({ id, src, alt, className = "" }: { id?: string; src?: string; alt: string; className?: string }) {
  const localUrl = src ?? (id && PHOTO_IDS.has(id) ? photoUrl(id) : null);
  const [stage, setStage] = useState<"local" | "remote" | "failed">("local");

  if (!localUrl || stage === "failed") {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`bg-gradient-to-br from-slate-800 via-slate-900 to-emerald-950/60 flex items-center justify-center ${className}`}
      />
    );
  }

  const activeUrl = stage === "local" ? localUrl : remoteAssetUrl(localUrl);
  // Plain img: the same component also runs inside the offline Android bundle
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={activeUrl}
      alt={alt}
      loading="lazy"
      onError={() => setStage((s) => (s === "local" ? "remote" : "failed"))}
      className={`object-cover ${className}`}
    />
  );
}

export function Avatar({ src, name, className = "" }: { src?: string | null; name: string; className?: string }) {
  const [stage, setStage] = useState<"local" | "remote" | "failed">("local");
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
  if (!src || stage === "failed") {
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
  const activeUrl = stage === "local" ? src : remoteAssetUrl(src);
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={activeUrl}
      alt={name}
      loading="lazy"
      onError={() => setStage((s) => (s === "local" ? "remote" : "failed"))}
      className={`object-cover object-top ${className}`}
    />
  );
}

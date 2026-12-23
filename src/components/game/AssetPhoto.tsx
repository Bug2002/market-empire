"use client";

import { useState } from "react";
import { PHOTO_IDS, photoUrl } from "@/game/data/photos";

export function AssetPhoto({ id, src, alt, className = "" }: { id?: string; src?: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const url = src ?? (id && PHOTO_IDS.has(id) ? photoUrl(id) : null);
  if (!url || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`bg-gradient-to-br from-slate-800 via-slate-900 to-emerald-950/60 flex items-center justify-center ${className}`}
      />
    );
  }
  // Plain img: the same component also runs inside the offline Android bundle
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} loading="lazy" onError={() => setFailed(true)} className={`object-cover ${className}`} />;
}

export function Avatar({ src, name, className = "" }: { src?: string | null; name: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
  if (!src || failed) {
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
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={name} loading="lazy" onError={() => setFailed(true)} className={`object-cover object-top ${className}`} />;
}

import { PHOTO_IDS, photoUrl } from "@/game/data/photos";

export function AssetPhoto({ id, src, alt, className = "" }: { id?: string; src?: string; alt: string; className?: string }) {
  const url = src ?? (id && PHOTO_IDS.has(id) ? photoUrl(id) : null);
  if (!url) return null;
  // Plain img: the same component also runs inside the offline Android bundle
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
}

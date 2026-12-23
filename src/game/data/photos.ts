/** Real photographs. Pexels photos use the Pexels License; the Wikimedia Commons photos below require credit. */
export const PHOTO_IDS = new Set<string>(["mercedes-c","bmw-m4","audi-rs6","audi-etron","tesla-plaid","porsche-911","range-rover","lambo-huracan","ferrari-sf90","bentley-bentayga","rr-phantom","shared-pg","rented-room","studio-ahmedabad","1bhk-navrangpura","giftcity-apartment","ahmedabad-house","mumbai-penthouse","goa-villa","dubai-palm-villa","singapore-penthouse","london-mayfair","nyc-central-park","mumbai-private-estate","hnm-tee-white","zara-tee-olive","nike-tee-dri","zara-shirt-sky","levis-shirt-denim","armani-shirt-white","hugo-zara-trouser","levis-501","hnm-jeans-black","gucci-jeans","prada-trouser","nike-air-force","adidas-samba","nike-pegasus","gucci-ace","prada-oxford","lv-trainer","zara-bomber","levis-trucker","gucci-jacket","armani-blazer","dior-jacket","zara-suit","armani-suit","dior-suit","casio-style-watch","gucci-g-watch","lv-watch","prada-sunglasses","dior-sunglasses","lv-keepall","gucci-tote","used-ideapad","redmi-basic","galaxy-a55","pixel-9","galaxy-s25-ultra","iphone-16-pro","iphone-16-pro-max","hp-victus","lenovo-yoga","dell-xps","asus-tuf","asus-g16","macbook-pro","alienware-m18","lenovo-thinkpad-p1","single-monitor","triple-desk","workstation-rig","sony-display"]);

export const GITHUB_ASSET_BASE = "https://raw.githubusercontent.com/Bug2002/market-empire/main/public";

export const photoUrl = (id: string) => `/photos/${id}.jpg`;
export const remoteAssetUrl = (path: string) => `${GITHUB_ASSET_BASE}${path.startsWith("/") ? path : `/${path}`}`;
export const cityPhoto = (city: string) => photoUrl(`city-${city.toLowerCase().replace(/\s/g, "")}`);

/** Guaranteed HTTP-200 GitHub-hosted real photo fallback by category so no card is ever blank or broken. */
export function categoryFallbackUrl(idOrPath: string): string {
  const k = idOrPath.toLowerCase();
  if (/mercedes|bmw|audi|tesla|porsche|range-rover|lambo|ferrari|bentley|rr-phantom/.test(k)) {
    return `${GITHUB_ASSET_BASE}/photos/porsche-911.jpg`;
  }
  if (/iphone|galaxy|pixel|redmi|macbook|laptop|ideapad|victus|yoga|dell|asus|alienware|thinkpad|monitor|desk|workstation|sony|miner/.test(k)) {
    return `${GITHUB_ASSET_BASE}/photos/iphone-16-pro.jpg`;
  }
  if (/goa/.test(k)) return `${GITHUB_ASSET_BASE}/photos/goa-villa.jpg`;
  if (/dubai/.test(k)) return `${GITHUB_ASSET_BASE}/photos/dubai-palm-villa.jpg`;
  if (/penthouse|mayfair|nyc|central-park|estate/.test(k)) return `${GITHUB_ASSET_BASE}/photos/mumbai-penthouse.jpg`;
  if (/studio|1bhk|apartment|shared-pg/.test(k)) return `${GITHUB_ASSET_BASE}/photos/studio-ahmedabad.jpg`;
  if (/rented-room/.test(k)) return `${GITHUB_ASSET_BASE}/photos/rented-room.jpg`;
  if (/house|villa/.test(k)) return `${GITHUB_ASSET_BASE}/photos/dubai-palm-villa.jpg`;
  if (/city-ahmedabad|city-gandhinagar/.test(k)) return `${GITHUB_ASSET_BASE}/photos/city-ahmedabad.jpg`;
  if (/city-mumbai|city-bengaluru|city-delhi/.test(k)) return `${GITHUB_ASSET_BASE}/photos/city-mumbai.jpg`;
  if (/city-/.test(k)) return `${GITHUB_ASSET_BASE}/photos/city-dubai.jpg`;
  return `${GITHUB_ASSET_BASE}/images/empire-cover.jpg`;
}

export function avatarFallbackUrl(name: string): string {
  return `https://api.dicebear.com/9.x/adventurer/svg?seed=${encodeURIComponent(name.trim() || "player")}`;
}
export const rigPhoto = (rigId: string, brand: string) =>
  photoUrl(rigId === "m66s" ? "miner-hydro" : brand.includes("Antminer") ? "miner-antminer" : "miner-farm");

/** Cropped and resized for the game; modified versions stay under the licence shown. */
export const COMMONS_CREDITS: { title: string; author: string; licence: string; url: string }[] = [
  {
    "title": "BMW M4 (G82) Competition 1X7A0305",
    "author": "Alexander Migl",
    "licence": "CC BY-SA 4.0",
    "url": "https://commons.wikimedia.org/wiki/File:BMW_M4_(G82)_Competition_1X7A0305.jpg"
  },
  {
    "title": "Porsche 992 Carrera S coupe IMG 5838",
    "author": "Alexander Migl",
    "licence": "CC BY-SA 4.0",
    "url": "https://commons.wikimedia.org/wiki/File:Porsche_992_Carrera_S_coupe_IMG_5838.jpg"
  },
  {
    "title": "Bentley Bentayga S 1X7A6395",
    "author": "Alexander Migl",
    "licence": "CC BY-SA 4.0",
    "url": "https://commons.wikimedia.org/wiki/File:Bentley_Bentayga_S_1X7A6395.jpg"
  },
  {
    "title": "Rolls-Royce Phantom VIII Series I IMG 9101",
    "author": "Alexander-93",
    "licence": "CC BY-SA 4.0",
    "url": "https://commons.wikimedia.org/wiki/File:Rolls-Royce_Phantom_VIII_Series_I_IMG_9101.jpg"
  },
  {
    "title": "IPhone 16 Pro Max Desert Titanium Rear",
    "author": "Padgriffin",
    "licence": "CC BY 4.0",
    "url": "https://commons.wikimedia.org/wiki/File:IPhone_16_Pro_Max_Desert_Titanium_Rear.png"
  },
  {
    "title": "HP Victus 15 gaming laptop side view",
    "author": "Laziz940",
    "licence": "CC0",
    "url": "https://commons.wikimedia.org/wiki/File:HP_Victus_15_gaming_laptop_side_view.jpg"
  },
  {
    "title": "ASUS ROG Zephyrus 2026-08-15 G14",
    "author": "P1898",
    "licence": "CC BY 4.0",
    "url": "https://commons.wikimedia.org/wiki/File:ASUS_ROG_Zephyrus_2026-08-15_G14.jpg"
  },
  {
    "title": "Alienware M14x (2)",
    "author": "Jun Wang",
    "licence": "CC BY-SA 2.0",
    "url": "https://commons.wikimedia.org/wiki/File:Alienware_M14x_(2).jpg"
  },
  {
    "title": "ThinkPad P70 (2)",
    "author": "TAKA@P.P.R.S",
    "licence": "CC BY-SA 2.0",
    "url": "https://commons.wikimedia.org/wiki/File:ThinkPad_P70_(2).jpg"
  },
  {
    "title": "Antminer ASIC Miner",
    "author": "Steve Rainwater from Irving, US",
    "licence": "CC BY-SA 2.0",
    "url": "https://commons.wikimedia.org/wiki/File:Antminer_ASIC_Miner.jpeg"
  },
  {
    "title": "Bitcoin mining farm",
    "author": "Marko Ahtisaari",
    "licence": "CC BY 2.0",
    "url": "https://commons.wikimedia.org/wiki/File:Bitcoin_mining_farm.jpg"
  },
  {
    "title": "Cell BiXBiT",
    "author": "Stealth2021",
    "licence": "CC BY-SA 4.0",
    "url": "https://commons.wikimedia.org/wiki/File:Cell_BiXBiT.jpg"
  }
];

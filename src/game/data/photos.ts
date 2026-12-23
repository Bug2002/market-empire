/** Real photographs. Pexels photos use the Pexels License; the Wikimedia Commons photos below require credit. */
export const PHOTO_IDS = new Set<string>(["mercedes-c","bmw-m4","audi-rs6","audi-etron","tesla-plaid","porsche-911","range-rover","lambo-huracan","ferrari-sf90","bentley-bentayga","rr-phantom","shared-pg","rented-room","studio-ahmedabad","1bhk-navrangpura","giftcity-apartment","ahmedabad-house","mumbai-penthouse","goa-villa","dubai-palm-villa","singapore-penthouse","london-mayfair","nyc-central-park","mumbai-private-estate","hnm-tee-white","zara-tee-olive","nike-tee-dri","zara-shirt-sky","levis-shirt-denim","armani-shirt-white","hugo-zara-trouser","levis-501","hnm-jeans-black","gucci-jeans","prada-trouser","nike-air-force","adidas-samba","nike-pegasus","gucci-ace","prada-oxford","lv-trainer","zara-bomber","levis-trucker","gucci-jacket","armani-blazer","dior-jacket","zara-suit","armani-suit","dior-suit","casio-style-watch","gucci-g-watch","lv-watch","prada-sunglasses","dior-sunglasses","lv-keepall","gucci-tote","used-ideapad","redmi-basic","galaxy-a55","pixel-9","galaxy-s25-ultra","iphone-16-pro","iphone-16-pro-max","hp-victus","lenovo-yoga","dell-xps","asus-tuf","asus-g16","macbook-pro","alienware-m18","lenovo-thinkpad-p1","single-monitor","triple-desk","workstation-rig","sony-display"]);

export const GITHUB_ASSET_BASE = "https://raw.githubusercontent.com/Bug2002/market-empire/main/public";

export const photoUrl = (id: string) => `/photos/${id}.jpg`;
export const remoteAssetUrl = (path: string) => `${GITHUB_ASSET_BASE}${path.startsWith("/") ? path : `/${path}`}`;
export const cityPhoto = (city: string) => photoUrl(`city-${city.toLowerCase().replace(/\s/g, "")}`);

/**
 * Exact 1-to-1 name-matched Wikimedia Commons HTTPS URLs.
 * Never reuses another item's photo.
 */
export const EXACT_IMAGE_URLS: Record<string, string> = {
  // Cars (exact model matches)
  "mercedes-c": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ac/MERCEDES-BENZ_C-CLASS_LWB_%28W206%29_China_%2817%29.jpg/960px-MERCEDES-BENZ_C-CLASS_LWB_%28W206%29_China_%2817%29.jpg",
  "bmw-m4": "https://upload.wikimedia.org/wikipedia/commons/c/cc/BMW_M4_%28G82%29_Competition_1X7A0305.jpg",
  "porsche-911": "https://upload.wikimedia.org/wikipedia/commons/b/b8/Porsche_992_Carrera_S_coupe_IMG_5838.jpg",
  "range-rover": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/eb/LAND_ROVER_RANGE_ROVER_%28L460%29_China.jpg/960px-LAND_ROVER_RANGE_ROVER_%28L460%29_China.jpg",
  "lambo-huracan": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fa/Lamborghini_Hurac%C3%A1n_Evo_GT_Celebration_1X7A1627.jpg/960px-Lamborghini_Hurac%C3%A1n_Evo_GT_Celebration_1X7A1627.jpg",
  "bentley-bentayga": "https://upload.wikimedia.org/wikipedia/commons/a/a6/Bentley_Bentayga_S_1X7A6395.jpg",
  "rr-phantom": "https://upload.wikimedia.org/wikipedia/commons/b/b8/Rolls-Royce_Phantom_VIII_Series_I_IMG_9101.jpg",
  // Tech (exact model matches)
  "iphone-16-pro-max": "https://upload.wikimedia.org/wikipedia/commons/e/e2/IPhone_16_Pro_Max_Desert_Titanium_Rear.png",
  "galaxy-s25-ultra": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/46/Samsung_Galaxy_S24_%28webtekno%29_008.png/960px-Samsung_Galaxy_S24_%28webtekno%29_008.png",
  "hp-victus": "https://upload.wikimedia.org/wikipedia/commons/6/67/HP_Victus_15_gaming_laptop_side_view.jpg",
  "asus-g16": "https://upload.wikimedia.org/wikipedia/commons/c/c6/ASUS_ROG_Zephyrus_2026-08-15_G14.jpg",
  "alienware-m18": "https://upload.wikimedia.org/wikipedia/commons/b/bb/Alienware_M14x_%282%29.jpg",
  "lenovo-thinkpad-p1": "https://upload.wikimedia.org/wikipedia/commons/b/b1/ThinkPad_P70_%282%29.jpg",
  "macbook-pro": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c4/Apple_MacBook_Pro_15%22_%282017%29.jpg/960px-Apple_MacBook_Pro_15%22_%282017%29.jpg",
  "pixel-9": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Pixel_9_%26_Pixel_9_Pro_Hands-On_Impressions_%28ShoAndTech%29_%282160p_24fps_VP9_LQ-160kbit_Opus%29-00.02.08.000.png/960px-Pixel_9_%26_Pixel_9_Pro_Hands-On_Impressions_%28ShoAndTech%29_%282160p_24fps_VP9_LQ-160kbit_Opus%29-00.02.08.000.png",
  "lenovo-yoga": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bb/Lenovo_Yoga_13_2_in_1_convertible_PC.jpg/960px-Lenovo_Yoga_13_2_in_1_convertible_PC.jpg",
  // Mining rigs (exact type matches)
  "miner-antminer": "https://upload.wikimedia.org/wikipedia/commons/9/9a/Antminer_ASIC_Miner.jpeg",
  "miner-farm": "https://upload.wikimedia.org/wikipedia/commons/f/f7/Bitcoin_mining_farm.jpg",
  "miner-hydro": "https://upload.wikimedia.org/wikipedia/commons/0/03/Cell_BiXBiT.jpg",
  // Cities (exact city matches)
  "city-newyork": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5f/Manhattan_from_Weehawken%2C_NJ.jpg/960px-Manhattan_from_Weehawken%2C_NJ.jpg",
  "city-nyc": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5f/Manhattan_from_Weehawken%2C_NJ.jpg/960px-Manhattan_from_Weehawken%2C_NJ.jpg",
  "city-tokyo": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/Tokyo_Tower%2C_Minato_City.jpg/960px-Tokyo_Tower%2C_Minato_City.jpg",
  "city-london": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/75/London_Skyline_from_Waterloo_Bridge%2C_London%2C_UK_-_Diliff.jpg/960px-London_Skyline_from_Waterloo_Bridge%2C_London%2C_UK_-_Diliff.jpg",
  "city-singapore": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/1_singapore_national_day_parade_2011_fireworks.jpg/960px-1_singapore_national_day_parade_2011_fireworks.jpg",
  "city-goa": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f9/The_Terekhol_River_and_Querim_Beach%2C_panoramic_view%2C_Goa%2C_India.jpg/960px-The_Terekhol_River_and_Querim_Beach%2C_panoramic_view%2C_Goa%2C_India.jpg",
  "city-bengaluru": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/97/A_photo_of_a_city_scene_in_Bengaluru.jpg/960px-A_photo_of_a_city_scene_in_Bengaluru.jpg",
  "city-delhi": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/86/India_Gate_1_%28New_Delhi%29.jpg/960px-India_Gate_1_%28New_Delhi%29.jpg",
};

/** Returns ONLY the exact matching external URL for an item key (never another item's photo). */
export function exactFallbackUrl(idOrPath: string): string | null {
  const clean = idOrPath.replace(/^\/?photos\//, "").replace(/\.(jpg|jpeg|png|webp)$/i, "");
  return EXACT_IMAGE_URLS[clean] ?? null;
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

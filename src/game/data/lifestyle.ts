export interface FashionItem {
  id: string;
  brand: string;
  name: string;
  category: "T-Shirt" | "Shirt" | "Jeans" | "Trousers" | "Shoes" | "Sneakers" | "Jacket" | "Watch" | "Sunglasses" | "Bag" | "Formal Suit" | "Accessory";
  slot: "top" | "bottom" | "shoes" | "outerwear" | "watch" | "eyewear" | "bag";
  price: number;
  prestige: number; // 1..100 style impression
  styles: string[]; // Casual, Business, Formal, Luxury, Sport, Street
  color: string;
  material: string;
  deliveryHours: number;
}

export const FASHION_ITEMS: FashionItem[] = [
  { id: "hnm-tee-white", brand: "H&M", name: "Essential Cotton Crew Tee", category: "T-Shirt", slot: "top", price: 799, prestige: 8, styles: ["Casual"], color: "#eceff3", material: "100% organic cotton", deliveryHours: 8 },
  { id: "zara-tee-olive", brand: "Zara", name: "Washed Heavyweight Tee", category: "T-Shirt", slot: "top", price: 1490, prestige: 12, styles: ["Casual", "Street"], color: "#4b5543", material: "Washed jersey cotton", deliveryHours: 8 },
  { id: "nike-tee-dri", brand: "Nike", name: "Dri-FIT Performance Tee", category: "T-Shirt", slot: "top", price: 1795, prestige: 14, styles: ["Sport", "Casual"], color: "#1f2937", material: "Moisture-wicking knit", deliveryHours: 6 },
  { id: "zara-shirt-sky", brand: "Zara", name: "Slim Poplin Shirt", category: "Shirt", slot: "top", price: 2990, prestige: 22, styles: ["Business", "Casual"], color: "#9bc4e2", material: "Stretch cotton poplin", deliveryHours: 10 },
  { id: "levis-shirt-denim", brand: "Levi's", name: "Barstow Western Denim Shirt", category: "Shirt", slot: "top", price: 3499, prestige: 20, styles: ["Casual", "Street"], color: "#34557a", material: "Washed denim", deliveryHours: 10 },
  { id: "armani-shirt-white", brand: "Armani", name: "Emporio Cotton Dress Shirt", category: "Shirt", slot: "top", price: 18500, prestige: 55, styles: ["Business", "Formal"], color: "#f8fafc", material: "Two-ply Egyptian cotton", deliveryHours: 24 },
  { id: "hugo-zara-trouser", brand: "Zara", name: "Comfort Stretch Trousers", category: "Trousers", slot: "bottom", price: 3290, prestige: 22, styles: ["Business", "Smart Casual"], color: "#8a8468", material: "Tailored twill", deliveryHours: 10 },
  { id: "levis-501", brand: "Levi's", name: "501 Original Straight Jeans", category: "Jeans", slot: "bottom", price: 4599, prestige: 24, styles: ["Casual", "Street"], color: "#263b59", material: "Rigid selvedge-look denim", deliveryHours: 10 },
  { id: "hnm-jeans-black", brand: "H&M", name: "Slim Fit Jeans Black", category: "Jeans", slot: "bottom", price: 1999, prestige: 10, styles: ["Casual"], color: "#18181b", material: "Stretch denim", deliveryHours: 6 },
  { id: "gucci-jeans", brand: "Gucci", name: "Washed Denim Trousers", category: "Jeans", slot: "bottom", price: 92000, prestige: 68, styles: ["Luxury", "Street"], color: "#3f5a78", material: "Italian washed denim", deliveryHours: 24 },
  { id: "prada-trouser", brand: "Prada", name: "Re-Nylon Tailored Trousers", category: "Trousers", slot: "bottom", price: 128000, prestige: 76, styles: ["Formal", "Luxury"], color: "#18181b", material: "Technical Re-Nylon gabardine", deliveryHours: 24 },
  { id: "nike-air-force", brand: "Nike", name: "Air Force 1 '07 Sneakers", category: "Sneakers", slot: "shoes", price: 8495, prestige: 26, styles: ["Street", "Casual"], color: "#f8fafc", material: "Leather upper, rubber cupsole", deliveryHours: 12 },
  { id: "adidas-samba", brand: "Adidas", name: "Samba OG Sneakers", category: "Sneakers", slot: "shoes", price: 10999, prestige: 32, styles: ["Street", "Casual"], color: "#e7e5e4", material: "Leather & suede overlays", deliveryHours: 12 },
  { id: "nike-pegasus", brand: "Nike", name: "Air Zoom Pegasus Runners", category: "Shoes", slot: "shoes", price: 12495, prestige: 24, styles: ["Sport"], color: "#2563eb", material: "Engineered mesh, Zoom Air", deliveryHours: 12 },
  { id: "gucci-ace", brand: "Gucci", name: "Ace Embroidered Sneakers", category: "Sneakers", slot: "shoes", price: 98000, prestige: 72, styles: ["Luxury", "Street"], color: "#fafaf9", material: "Italian calf leather", deliveryHours: 24 },
  { id: "prada-oxford", brand: "Prada", name: "Brushed Leather Oxford Shoes", category: "Shoes", slot: "shoes", price: 112000, prestige: 82, styles: ["Formal", "Business", "Luxury"], color: "#171310", material: "Hand-brushed calf leather", deliveryHours: 24 },
  { id: "lv-trainer", brand: "Louis Vuitton", name: "LV Trainer Sneakers", category: "Sneakers", slot: "shoes", price: 165000, prestige: 90, styles: ["Luxury", "Street"], color: "#8f3d2b", material: "Grained calf leather", deliveryHours: 36 },
  { id: "zara-bomber", brand: "Zara", name: "Water-Repellent Bomber Jacket", category: "Jacket", slot: "outerwear", price: 5990, prestige: 28, styles: ["Street", "Casual"], color: "#1f2937", material: "Technical nylon blend", deliveryHours: 12 },
  { id: "levis-trucker", brand: "Levi's", name: "Type III Sherpa Trucker Jacket", category: "Jacket", slot: "outerwear", price: 8999, prestige: 27, styles: ["Casual"], color: "#4a6282", material: "Cotton denim, sherpa lining", deliveryHours: 12 },
  { id: "gucci-jacket", brand: "Gucci", name: "GG Jacquard Caban Jacket", category: "Jacket", slot: "outerwear", price: 285000, prestige: 86, styles: ["Luxury"], color: "#2d2438", material: "Wool-cotton jacquard", deliveryHours: 36 },
  { id: "armani-blazer", brand: "Armani", name: "Upton Line Wool Blazer", category: "Jacket", slot: "outerwear", price: 145000, prestige: 84, styles: ["Business", "Formal", "Luxury"], color: "#1e2530", material: "Virgin wool, half canvas", deliveryHours: 24 },
  { id: "dior-jacket", brand: "Dior", name: "Bar Jacket Wool Silk", category: "Jacket", slot: "outerwear", price: 520000, prestige: 95, styles: ["Formal", "Luxury"], color: "#0f172a", material: "Wool and silk twill", deliveryHours: 48 },
  { id: "zara-suit", brand: "Zara", name: "Textured Two-Piece Suit", category: "Formal Suit", slot: "outerwear", price: 9990, prestige: 38, styles: ["Business", "Formal"], color: "#27272a", material: "Poly-viscose suiting", deliveryHours: 16 },
  { id: "armani-suit", brand: "Armani", name: "Giorgio Armani Made-to-Measure Suit", category: "Formal Suit", slot: "outerwear", price: 295000, prestige: 92, styles: ["Business", "Formal", "Luxury"], color: "#0f172a", material: "Super 150s virgin wool", deliveryHours: 72 },
  { id: "dior-suit", brand: "Dior", name: "Dior Oblique Tuxedo Suit", category: "Formal Suit", slot: "outerwear", price: 890000, prestige: 100, styles: ["Formal", "Luxury"], color: "#09090b", material: "Barathea wool-silk", deliveryHours: 96 },
  { id: "casio-style-watch", brand: "Tissot", name: "Classic Steel Chronograph", category: "Watch", slot: "watch", price: 32000, prestige: 34, styles: ["Casual", "Business"], color: "#94a3b8", material: "Stainless steel bracelet", deliveryHours: 8 },
  { id: "gucci-g-watch", brand: "Gucci", name: "G-Timeless Automatic Watch", category: "Watch", slot: "watch", price: 165000, prestige: 78, styles: ["Luxury", "Business"], color: "#d4af37", material: "Steel & PVD gold case, sapphire crystal", deliveryHours: 24 },
  { id: "lv-watch", brand: "Louis Vuitton", name: "Tambour Horizon Timepiece", category: "Watch", slot: "watch", price: 390000, prestige: 90, styles: ["Luxury"], color: "#b4862c", material: "Polished steel & sapphire", deliveryHours: 36 },
  { id: "prada-sunglasses", brand: "Prada", name: "Symbole Acetate Sunglasses", category: "Sunglasses", slot: "eyewear", price: 42000, prestige: 66, styles: ["Luxury", "Casual"], color: "#111827", material: "Italian acetate, UV400 lenses", deliveryHours: 16 },
  { id: "dior-sunglasses", brand: "Dior", name: "DiorSignature Sunglasses", category: "Sunglasses", slot: "eyewear", price: 58000, prestige: 74, styles: ["Luxury", "Formal"], color: "#1c1917", material: "Sculpted acetate", deliveryHours: 16 },
  { id: "lv-keepall", brand: "Louis Vuitton", name: "Keepall Bandoulière 50", category: "Bag", slot: "bag", price: 245000, prestige: 91, styles: ["Luxury", "Business"], color: "#4b2e20", material: "Monogram coated canvas, vachetta trim", deliveryHours: 24 },
  { id: "gucci-tote", brand: "Gucci", name: "Ophidia Leather Briefcase Tote", category: "Bag", slot: "bag", price: 198000, prestige: 85, styles: ["Luxury", "Business"], color: "#3b2418", material: "GG Supreme canvas & leather", deliveryHours: 24 },
];

// Starting basics owned at game start
export const STARTER_FASHION_IDS = ["hnm-tee-white", "hnm-jeans-black"];

export interface ElectronicItem {
  id: string;
  brand: string;
  name: string;
  type: "PHONE" | "LAPTOP" | "MONITOR" | "SETUP";
  price: number;
  compute: number; // AI & productivity score
  prestige: number;
  specs: string;
  deliveryHours: number;
  requiresStage?: number;
}

export const ELECTRONICS: ElectronicItem[] = [
  { id: "used-ideapad", brand: "Lenovo", name: "Second-Hand IdeaPad Slim 3 (2019)", type: "LAPTOP", price: 14500, compute: 9, prestige: 4, specs: "Pre-owned Intel Core i3 (8th Gen) • 8GB DDR4 • 256GB SSD • 5h worn battery • scratched palmrest, runs charts fine", deliveryHours: 4 },
  { id: "asus-tuf", brand: "ASUS", name: "ASUS TUF Gaming F15", type: "LAPTOP", price: 89990, compute: 45, prestige: 40, specs: "Intel Core i7 HX • RTX 4070 Laptop GPU • 16GB RAM (upgradeable 64GB) • 1TB SSD • MIL-STD durability", deliveryHours: 24 },
  { id: "redmi-basic", brand: "Xiaomi", name: "Redmi Note (Budget 4G)", type: "PHONE", price: 11999, compute: 4, prestige: 5, specs: "6.5\" LCD • 4GB RAM • 64GB storage • 10W charging", deliveryHours: 6 },
  { id: "galaxy-a55", brand: "Samsung", name: "Samsung Galaxy A55 5G", type: "PHONE", price: 37999, compute: 12, prestige: 18, specs: "6.6\" Super AMOLED 120Hz • Exynos • 50MP OIS • IP67", deliveryHours: 12 },
  { id: "pixel-9", brand: "Google", name: "Google Pixel 9", type: "PHONE", price: 79999, compute: 24, prestige: 38, specs: "6.3\" Actua OLED • Tensor G4 • 12GB RAM • Gemini AI features", deliveryHours: 12 },
  { id: "galaxy-s25-ultra", brand: "Samsung", name: "Samsung Galaxy S25 Ultra", type: "PHONE", price: 129999, compute: 32, prestige: 58, specs: "6.9\" QHD+ Dynamic AMOLED • Snapdragon 8 Elite • S Pen • Titanium", deliveryHours: 24 },
  { id: "iphone-16-pro", brand: "Apple", name: "Apple iPhone 16 Pro", type: "PHONE", price: 119900, compute: 34, prestige: 62, specs: "6.3\" Super Retina XDR ProMotion • A18 Pro • 48MP Fusion camera", deliveryHours: 24 },
  { id: "iphone-16-pro-max", brand: "Apple", name: "Apple iPhone 16 Pro Max (1TB)", type: "PHONE", price: 164900, compute: 38, prestige: 72, specs: "6.9\" Super Retina XDR • A18 Pro • 1TB storage • Titanium Desert", deliveryHours: 24 },
  { id: "hp-victus", brand: "HP", name: "HP Victus 15 Gaming Laptop", type: "LAPTOP", price: 72990, compute: 22, prestige: 20, specs: "Intel Core i7 • RTX 4060 8GB • 16GB RAM • 1TB SSD • 144Hz IPS", deliveryHours: 24 },
  { id: "lenovo-yoga", brand: "Lenovo", name: "Lenovo Yoga Slim 7 OLED", type: "LAPTOP", price: 99990, compute: 26, prestige: 34, specs: "Intel Core Ultra 7 • 32GB LPDDR5x • 1TB SSD • 2.8K OLED", deliveryHours: 24 },
  { id: "dell-xps", brand: "Dell", name: "Dell XPS 14 Creator", type: "LAPTOP", price: 189990, compute: 38, prestige: 56, specs: "Core Ultra 9 • RTX 4050 • 32GB RAM • 2TB SSD • CNC aluminium", deliveryHours: 36 },
  { id: "asus-g16", brand: "ASUS", name: "ASUS ROG Zephyrus G16", type: "LAPTOP", price: 219990, compute: 55, prestige: 60, specs: "Ryzen AI 9 HX • RTX 4080 Laptop GPU • 32GB RAM • 240Hz OLED", deliveryHours: 36 },
  { id: "macbook-pro", brand: "Apple", name: "Apple MacBook Pro 16 (M4 Pro)", type: "LAPTOP", price: 249900, compute: 62, prestige: 76, specs: "M4 Pro 14-core CPU • 20-core GPU • 48GB unified memory • Liquid Retina XDR", deliveryHours: 48 },
  { id: "alienware-m18", brand: "Alienware", name: "Alienware m18 R2 Workstation Laptop", type: "LAPTOP", price: 349990, compute: 78, prestige: 84, specs: "Intel Core i9 HX • RTX 4090 16GB GPU • 64GB DDR5 • 4TB SSD", deliveryHours: 48 },
  { id: "lenovo-thinkpad-p1", brand: "Lenovo", name: "Lenovo ThinkPad P1 Gen 7 Studio", type: "LAPTOP", price: 289000, compute: 68, prestige: 72, specs: "Core Ultra 9 • RTX 4070 Ada workstation GPU • 64GB RAM • MIL-STD durability", deliveryHours: 48 },
  { id: "single-monitor", brand: "Dell", name: "Dell 27\" QHD IPS Monitor", type: "MONITOR", price: 28990, compute: 5, prestige: 12, specs: "2560×1440 • USB-C 90W PD • height-adjustable stand", deliveryHours: 18 },
  { id: "triple-desk", brand: "ASUS", name: "Triple-Monitor Pro Trading Desk Setup", type: "SETUP", price: 125000, compute: 18, prestige: 40, specs: "3× 27\" 4K IPS monitors • monitor arm • mechanical keyboard • gigabit router", deliveryHours: 48 },
  { id: "workstation-rig", brand: "HP", name: "HP Z by HP Z6 Workstation Tower", type: "SETUP", price: 480000, compute: 85, prestige: 78, specs: "Xeon workstation CPU • RTX 6000 Ada 48GB VRAM • 128GB ECC RAM • UPS backup", deliveryHours: 72 },
  { id: "sony-display", brand: "Sony", name: "Sony BRAVIA 65\" 4K OLED Display", type: "MONITOR", price: 219990, compute: 2, prestige: 48, specs: "65-inch OLED • 120Hz • Acoustic Surface audio • smart home hub", deliveryHours: 48 },
];

export const INTERNET_PLANS = [
  { id: "basic-50", name: "Shared 2.4GHz Broadband • 50 Mbps", price: 0, monthly: 499, quality: 0.75, desc: "Second-hand router, occasional evening packet loss." },
  { id: "fiber-300", name: "FiberX Pro • 300 Mbps Symmetrical", price: 12000, monthly: 1799, quality: 0.92, desc: "Dedicated fiber line, Wi-Fi 6 mesh, lower latency for active trading." },
  { id: "leased-1g", name: "Enterprise Leased Line • 1 Gbps + 5G Failover", price: 95000, monthly: 8900, quality: 1.08, desc: "Static IP, SLA-backed uptime, dual-carrier automatic failover." },
];

export const SOFTWARE_PLANS = [
  { id: "basic-terminal", name: "Broker Basic Charts", price: 0, monthly: 0, quality: 1, desc: "Standard charting, delayed depth, basic indicators." },
  { id: "pro-charts", name: "QuantView Pro Terminal", price: 45000, monthly: 4900, quality: 1.05, desc: "Advanced order ladder, multi-timeframe scans, custom screeners. Improves research speed." },
  { id: "institutional-desk", name: "NexTrade Institutional Suite", price: 350000, monthly: 28000, quality: 1.1, desc: "Level-2 depth simulation, execution analytics, portfolio factor risk and API routing." },
];

export interface VehicleModel {
  id: string;
  brand: string;
  model: string;
  body: string;
  price: number; // INR on-road simulated
  hp: number;
  topSpeed: number;
  zeroTo100: number;
  fuelType: "Petrol" | "Diesel" | "Electric" | "Hybrid";
  rangeKm: number;
  maintenanceMonthly: number;
  fuelMonthly: number;
  insuranceAnnualPct: number;
  interior: string;
  color: string;
  prestige: number;
  stageReq: number;
}

export const VEHICLES: VehicleModel[] = [
  { id: "mercedes-c", brand: "Mercedes-Benz", model: "C 220d AMG Line", body: "Luxury Sedan", price: 6800000, hp: 197, topSpeed: 250, zeroTo100: 7.3, fuelType: "Diesel", rangeKm: 950, maintenanceMonthly: 28000, fuelMonthly: 14000, insuranceAnnualPct: 2.2, interior: "ARTICO leather, MBUX widescreen, ambient 64-color lighting, Burmester audio", color: "#c7d0dc", prestige: 48, stageReq: 2 },
  { id: "bmw-m4", brand: "BMW", model: "M4 Competition", body: "Sports Coupe", price: 15600000, hp: 510, topSpeed: 290, zeroTo100: 3.9, fuelType: "Petrol", rangeKm: 540, maintenanceMonthly: 55000, fuelMonthly: 26000, insuranceAnnualPct: 2.5, interior: "Merino leather M Carbon bucket seats, curved display, carbon-fiber trim", color: "#3f6212", prestige: 64, stageReq: 3 },
  { id: "audi-rs6", brand: "Audi", model: "RS 6 Avant Performance", body: "Super Wagon", price: 19500000, hp: 630, topSpeed: 305, zeroTo100: 3.4, fuelType: "Petrol", rangeKm: 580, maintenanceMonthly: 68000, fuelMonthly: 34000, insuranceAnnualPct: 2.4, interior: "Valcona leather RS bucket seats, Bang & Olufsen 3D, virtual cockpit plus", color: "#475569", prestige: 70, stageReq: 3 },
  { id: "audi-etron", brand: "Audi", model: "RS e-tron GT", body: "Electric Gran Tourer", price: 20800000, hp: 646, topSpeed: 250, zeroTo100: 3.3, fuelType: "Electric", rangeKm: 495, maintenanceMonthly: 38000, fuelMonthly: 5200, insuranceAnnualPct: 2.1, interior: "Dinamica and leather-free sports interior, acoustic glass, matrix LED cockpit", color: "#991b1b", prestige: 72, stageReq: 3 },
  { id: "tesla-plaid", brand: "Tesla", model: "Model S Plaid", body: "Electric Performance Sedan", price: 24500000, hp: 1020, topSpeed: 322, zeroTo100: 2.1, fuelType: "Electric", rangeKm: 600, maintenanceMonthly: 32000, fuelMonthly: 6500, insuranceAnnualPct: 2.0, interior: "17-inch cinematic touchscreen, yoke steering, tri-motor torque vectoring", color: "#e2e8f0", prestige: 74, stageReq: 3 },
  { id: "porsche-911", brand: "Porsche", model: "911 Carrera 4S", body: "Iconic Sports Car", price: 23800000, hp: 450, topSpeed: 308, zeroTo100: 3.4, fuelType: "Petrol", rangeKm: 620, maintenanceMonthly: 82000, fuelMonthly: 30000, insuranceAnnualPct: 2.8, interior: "Club leather interior, Sport Chrono stopwatch, BOSE surround, 18-way adaptive seats", color: "#eab308", prestige: 82, stageReq: 3 },
  { id: "range-rover", brand: "Range Rover", model: "Autobiography LWB P400", body: "Full-size Luxury SUV", price: 34500000, hp: 400, topSpeed: 225, zeroTo100: 5.7, fuelType: "Petrol", rangeKm: 840, maintenanceMonthly: 95000, fuelMonthly: 42000, insuranceAnnualPct: 2.5, interior: "Semi-aniline Windsor leather, Executive Class rear seats, Meridian Signature audio", color: "#1c1917", prestige: 86, stageReq: 3 },
  { id: "lambo-huracan", brand: "Lamborghini", model: "Revuelto V12 Hybrid", body: "V12 Hybrid Hypercar", price: 89000000, hp: 1015, topSpeed: 350, zeroTo100: 2.5, fuelType: "Hybrid", rangeKm: 450, maintenanceMonthly: 340000, fuelMonthly: 78000, insuranceAnnualPct: 3.4, interior: "Carbon-fiber monofuselage, Corsa-Tex and leather cockpit, 8.4-inch vertical touchscreen", color: "#f59e0b", prestige: 95, stageReq: 4 },
  { id: "ferrari-sf90", brand: "Ferrari", model: "SF90 Stradale", body: "Hybrid Supercar", price: 82500000, hp: 1000, topSpeed: 340, zeroTo100: 2.5, fuelType: "Hybrid", rangeKm: 430, maintenanceMonthly: 310000, fuelMonthly: 76000, insuranceAnnualPct: 3.5, interior: "Alcantara cockpit, carbon racing seats, HMI full-digital steering wheel", color: "#dc2626", prestige: 96, stageReq: 4 },
  { id: "bentley-bentayga", brand: "Bentley", model: "Bentayga Mulliner V8", body: "Ultra-luxury SUV", price: 56000000, hp: 550, topSpeed: 290, zeroTo100: 4.5, fuelType: "Petrol", rangeKm: 680, maintenanceMonthly: 230000, fuelMonthly: 54000, insuranceAnnualPct: 3.1, interior: "Diamond-quilted hides, Mulliner bespoke veneers, Naim for Bentley audio", color: "#0f766e", prestige: 92, stageReq: 4 },
  { id: "rr-phantom", brand: "Rolls-Royce", model: "Phantom Extended", body: "Flagship Limousine", price: 132000000, hp: 563, topSpeed: 250, zeroTo100: 5.3, fuelType: "Petrol", rangeKm: 650, maintenanceMonthly: 480000, fuelMonthly: 82000, insuranceAnnualPct: 3.2, interior: "Bespoke starlight headliner, gallery artwork dashboard, lambswool rugs, champagne cooler", color: "#111827", prestige: 100, stageReq: 5 },
];

export const VEHICLE_MAP: Record<string, VehicleModel> = Object.fromEntries(VEHICLES.map((v) => [v.id, v]));

export interface PropertyDef {
  id: string;
  name: string;
  tier: number; // 1..10 progression
  city: string;
  location: string;
  buyPrice: number;
  rentMonthly: number;
  areaSqFt: number;
  bedrooms: number;
  bathrooms: number;
  parking: number;
  interior: string;
  outdoor: string;
  amenities: string[];
  maintenanceMonthly: number;
  taxAnnualPct: number;
  rentalYieldPct: number; // annual gross rental yield if leased out (not player home)
  loanMaxLtv: number;
  style: "room" | "studio" | "apartment" | "penthouse" | "house" | "villa" | "mansion" | "estate";
  description: string;
}

export const PROPERTIES: PropertyDef[] = [
  { id: "shared-pg", name: "Shared Paying Guest Bed", tier: 1, city: "Ahmedabad", location: "Maninagar, Ahmedabad", buyPrice: 0, rentMonthly: 3000, areaSqFt: 120, bedrooms: 0, bathrooms: 1, parking: 0, interior: "Shared bunk and shared cupboard", outdoor: "Small common balcony", amenities: ["Shared Wi-Fi", "Mess food optional"], maintenanceMonthly: 0, taxAnnualPct: 0, rentalYieldPct: 0, loanMaxLtv: 0, style: "room", description: "A bed in a shared room. Cheapest way to survive, zero privacy." },
  { id: "rented-room", name: "Small Rented Room (Starter)", tier: 1, city: "Ahmedabad", location: "Ghatlodia, Ahmedabad", buyPrice: 0, rentMonthly: 4500, areaSqFt: 180, bedrooms: 1, bathrooms: 1, parking: 0, interior: "Old steel bed, basic wooden desk, second-hand laptop, tube light", outdoor: "Iron-barred window facing a lane", amenities: ["Shared inverter power", "Ceiling fan"], maintenanceMonthly: 0, taxAnnualPct: 0, rentalYieldPct: 0, loanMaxLtv: 0, style: "room", description: "Your starting point. Damp paint, slow fan, big dreams." },
  { id: "studio-ahmedabad", name: "Modern Studio Apartment", tier: 3, city: "Ahmedabad", location: "SG Highway, Ahmedabad", buyPrice: 3200000, rentMonthly: 15000, areaSqFt: 520, bedrooms: 1, bathrooms: 1, parking: 1, interior: "Open-plan studio, vinyl flooring, compact modular kitchen", outdoor: "Juliet balcony with city lights", amenities: ["Lift", "24×7 water", "Society security"], maintenanceMonthly: 2800, taxAnnualPct: 0.35, rentalYieldPct: 3.2, loanMaxLtv: 0.7, style: "studio", description: "Your first place with four walls and a front door key that is entirely yours." },
  { id: "1bhk-navrangpura", name: "Premium 2BHK Residence", tier: 4, city: "Ahmedabad", location: "Navrangpura, Ahmedabad", buyPrice: 8900000, rentMonthly: 36000, areaSqFt: 1250, bedrooms: 2, bathrooms: 2, parking: 1, interior: "Italian marble flooring, oak veneer wardrobes, blackout curtains", outdoor: "Corner sit-out balcony with green canopy views", amenities: ["Covered parking", "Power backup", "Gym club access"], maintenanceMonthly: 8500, taxAnnualPct: 0.4, rentalYieldPct: 3.1, loanMaxLtv: 0.75, style: "apartment", description: "Quiet residential neighbourhood close to cafés and finance firms." },
  { id: "giftcity-apartment", name: "GIFT City Executive Apartment", tier: 4, city: "Gandhinagar", location: "GIFT City SEZ", buyPrice: 18500000, rentMonthly: 68000, areaSqFt: 1680, bedrooms: 3, bathrooms: 3, parking: 2, interior: "Smart climate control, engineered oak floors, panoramic double glazing", outdoor: "Wide deck overlooking Sabarmati riverfront and financial towers", amenities: ["Concierge", "Clubhouse", "EV charging", "City fibre loop"], maintenanceMonthly: 16000, taxAnnualPct: 0.45, rentalYieldPct: 3.4, loanMaxLtv: 0.75, style: "apartment", description: "Designed for finance professionals working in India's International Financial Services Centre." },
  { id: "ahmedabad-house", name: "Independent Contemporary House", tier: 6, city: "Ahmedabad", location: "Shilaj, Ahmedabad", buyPrice: 48000000, rentMonthly: 165000, areaSqFt: 4200, bedrooms: 4, bathrooms: 5, parking: 3, interior: "Travertine stone walls, teak woodwork, double-height living atrium", outdoor: "Landscaped lawn, sit-out deck and fruit trees", amenities: ["Private garden", "Servant quarter", "Solar roof"], maintenanceMonthly: 42000, taxAnnualPct: 0.45, rentalYieldPct: 3.0, loanMaxLtv: 0.7, style: "house", description: "A private home with space for a proper home office, garden and growing family." },
  { id: "mumbai-penthouse", name: "Worli Sea-Facing Penthouse", tier: 5, city: "Mumbai", location: "Worli Sea Face, Mumbai", buyPrice: 285000000, rentMonthly: 1100000, areaSqFt: 6800, bedrooms: 4, bathrooms: 6, parking: 4, interior: "Bespoke Italian joinery, bronzed mirror finishes, floating staircase, Lutron lighting", outdoor: "270° Arabian Sea and Bandra-Worli Sea Link terrace", amenities: ["Private elevator lobby", "Concierge", "Residents' infinity pool"], maintenanceMonthly: 185000, taxAnnualPct: 0.55, rentalYieldPct: 2.6, loanMaxLtv: 0.65, style: "penthouse", description: "Arrive by private lift above Mumbai's skyline. A symbol you have entered another league." },
  { id: "goa-villa", name: "Modern Glass Villa with Pool", tier: 7, city: "Goa", location: "Assagao, North Goa", buyPrice: 360000000, rentMonthly: 1350000, areaSqFt: 9200, bedrooms: 5, bathrooms: 7, parking: 5, interior: "Laterite stone feature walls, teak ceilings, floor-to-ceiling glass pavilions", outdoor: "Heated infinity pool, tropical courtyard and outdoor cinema lawn", amenities: ["Private swimming pool", "Solar microgrid", "Staff cottage", "Wine cellar"], maintenanceMonthly: 260000, taxAnnualPct: 0.5, rentalYieldPct: 3.1, loanMaxLtv: 0.6, style: "villa", description: "Architectural tropical modernism hidden behind coconut palms." },
  { id: "dubai-palm-villa", name: "Palm Jumeirah Signature Villa", tier: 8, city: "Dubai", location: "Palm Jumeirah, Dubai", buyPrice: 780000000, rentMonthly: 3100000, areaSqFt: 16500, bedrooms: 7, bathrooms: 11, parking: 6, interior: "Bookmatched Calacatta marble, Bulthaup kitchen, bespoke walnut library", outdoor: "Private white-sand beach, 25m lap pool and yacht berth", amenities: ["Private beach", "Cinema", "Wellness spa", "Smart-home AI", "Security suite"], maintenanceMonthly: 620000, taxAnnualPct: 0.2, rentalYieldPct: 3.8, loanMaxLtv: 0.5, style: "villa", description: "Beachfront luxury on Dubai's iconic palm island with views of the skyline." },
  { id: "singapore-penthouse", name: "Marina Bay Sky Residence", tier: 8, city: "Singapore", location: "Marina Bay, Singapore", buyPrice: 920000000, rentMonthly: 3800000, areaSqFt: 14200, bedrooms: 6, bathrooms: 8, parking: 6, interior: "Bronze anodised millwork, Italian stone gallery hall, integrated KNX automation", outdoor: "Sky garden and cantilevered pool above Marina Bay", amenities: ["Private lift", "Sky lounge", "24×7 security", "Wine gallery"], maintenanceMonthly: 720000, taxAnnualPct: 0.6, rentalYieldPct: 2.8, loanMaxLtv: 0.5, style: "penthouse", description: "A trophy residence overlooking Marina Bay Sands and Singapore's financial district." },
  { id: "london-mayfair", name: "Mayfair Heritage Mansion", tier: 9, city: "London", location: "Mayfair, London", buyPrice: 1650000000, rentMonthly: 6800000, areaSqFt: 24000, bedrooms: 9, bathrooms: 13, parking: 6, interior: "Restored Georgian stucco, bespoke English oak panelling, museum lighting", outdoor: "Walled private garden and mews coach house", amenities: ["Private cinema", "Indoor pool", "Panic room", "Staff wing", "Art vault"], maintenanceMonthly: 1650000, taxAnnualPct: 1.1, rentalYieldPct: 2.2, loanMaxLtv: 0.45, style: "mansion", description: "A rare freehold London townhouse mansion in the heart of Mayfair." },
  { id: "nyc-central-park", name: "Billionaires' Row Triplex Penthouse", tier: 9, city: "New York", location: "57th Street, New York", buyPrice: 2450000000, rentMonthly: 10200000, areaSqFt: 28500, bedrooms: 8, bathrooms: 14, parking: 8, interior: "Smoked oak, limestone columns, museum-grade HVAC and private funicular lift", outdoor: "Four outdoor loggias framing Central Park and Manhattan", amenities: ["Private observatory", "Staff apartments", "Indoor sports court", "Boardroom"], maintenanceMonthly: 2450000, taxAnnualPct: 1.2, rentalYieldPct: 2.1, loanMaxLtv: 0.4, style: "mansion", description: "Three storeys above Central Park, belonging to the global one-percent-of-one-percent." },
  { id: "mumbai-private-estate", name: "Alibaug Private Coastal Estate", tier: 10, city: "Mumbai", location: "Alibaug Coast (Mumbai Region)", buyPrice: 3400000000, rentMonthly: 14500000, areaSqFt: 64000, bedrooms: 14, bathrooms: 22, parking: 18, interior: "Six teak-and-stone pavilions connected by glass corridors, curated contemporary Indian art", outdoor: "Private shoreline, coconut groves, polo lawn, helipad and two lagoon pools", amenities: ["Helipad", "Private shoreline", "Estate security command", "Organic farm", "Executive staff campus"], maintenanceMonthly: 4800000, taxAnnualPct: 0.65, rentalYieldPct: 2.0, loanMaxLtv: 0.35, style: "estate", description: "The ultimate private compound — six guest and family villas on a gated coastline." },
];

export const PROPERTY_MAP: Record<string, PropertyDef> = Object.fromEntries(PROPERTIES.map((p) => [p.id, p]));

export interface HomeUpgradeDef {
  id: string;
  name: string;
  room: "living" | "bedroom" | "trading" | "office" | "terrace" | "garage";
  cost: number;
  icon: string;
  effect: string;
  comfort: number;
}

export const HOME_UPGRADES: HomeUpgradeDef[] = [
  { id: "up-trading-desk", name: "Dedicated Multi-Screen Trading Room", room: "trading", cost: 380000, icon: "Monitor", effect: "Clean cable management, sit-stand desk, ticker boards. Boosts trading focus.", comfort: 8 },
  { id: "up-ergonomic-chair", name: "Precision Ergonomic Chair", room: "trading", cost: 95000, icon: "Armchair", effect: "Reduces fatigue on long research sessions.", comfort: 5 },
  { id: "up-home-theatre", name: "Dolby Atmos Home Theatre", room: "living", cost: 1450000, icon: "Clapperboard", effect: "120-inch laser projection, acoustic panelling and recliners.", comfort: 16 },
  { id: "up-gaming-room", name: "Next-Gen Gaming Room", room: "bedroom", cost: 850000, icon: "Gamepad2", effect: "RGB battlestation, sim-racing rig and console lounge. Great for relaxing.", comfort: 14 },
  { id: "up-private-office", name: "Executive Private Office", room: "office", cost: 2200000, icon: "Briefcase", effect: "Solid walnut desk, library wall and video-conference wall. Impresses visiting founders.", comfort: 12 },
  { id: "up-pool", name: "Infinity Swimming Pool & Cabana", room: "terrace", cost: 6800000, icon: "Waves", effect: "Temperature-controlled pool, teak deck and sun cabana. Unlocks luxury dates.", comfort: 25 },
  { id: "up-gym", name: "Private Wellness Gym & Spa", room: "terrace", cost: 3200000, icon: "Dumbbell", effect: "Weights, cardio, sauna and cold plunge. Home workouts restore more energy.", comfort: 18 },
  { id: "up-garden", name: "Landscaped Botanical Garden", room: "terrace", cost: 2100000, icon: "Trees", effect: "Sculptural trees, koi pond and lighting. Peaceful reading walks.", comfort: 14 },
  { id: "up-garage-studio", name: "Climate-Controlled Collector Garage", room: "garage", cost: 5400000, icon: "Car", effect: "Adds 4 garage parking spaces, detailing bay and turntable lighting.", comfort: 15 },
  { id: "up-security", name: "Biometric Security Command Room", room: "office", cost: 4800000, icon: "ShieldCheck", effect: "24×7 monitored access, safe room and biometric entry. Unlocks executive peace of mind.", comfort: 12 },
  { id: "up-smart-home", name: "AI-Controlled Smart Home Core", room: "living", cost: 3600000, icon: "Sparkles", effect: "Voice/scene automation across lights, climate, security and cinema.", comfort: 20 },
  { id: "up-staff-suite", name: "Personal Staff Suite & Chef Kitchen", room: "bedroom", cost: 12500000, icon: "ChefHat", effect: "Residential staff quarters and private chef kitchen (monthly salary ₹65,000).", comfort: 25 },
];

export const JOB_ROLES = [
  { id: "unemployed", title: "Freelancer / Self-Employed", salaryMonthly: 0, financeReq: 0, codingReq: 0, desc: "Set your own hours. Income comes from freelance gigs you complete." },
  { id: "data-entry", title: "Data Entry Assistant", salaryMonthly: 28000, financeReq: 0, codingReq: 0, desc: "Entry-level back-office spreadsheet work in Ahmedabad. ₹28,000/month paid per weekday shift." },
  { id: "retail-associate", title: "Retail Store Associate", salaryMonthly: 19000, financeReq: 0, codingReq: 0, desc: "Customer service and billing shifts. Flexible, modest pay." },
  { id: "junior-analyst", title: "Junior Financial Analyst", salaryMonthly: 68000, financeReq: 15, codingReq: 0, desc: "Build financial models and earnings summaries at a local brokerage." },
  { id: "software-dev", title: "Software Developer", salaryMonthly: 85000, financeReq: 0, codingReq: 20, desc: "Build web dashboards and data pipelines at a software firm." },
  { id: "ib-analyst", title: "Investment Banking Analyst", salaryMonthly: 195000, financeReq: 40, codingReq: 0, desc: "Valuation decks, M&A research and late nights in Mumbai." },
  { id: "quant-researcher", title: "Quant Research Associate", salaryMonthly: 420000, financeReq: 60, codingReq: 45, desc: "Research systematic strategies at an institutional trading firm." },
];

export const FREELANCE_GIGS = [
  { id: "excel-clean", title: "Clean SME Sales Spreadsheets", pay: 1200, hours: 2, skill: "coding", skillGain: 1, financeGain: 0, req: 0, desc: "Format invoices and clean messy ledger exports." },
  { id: "shop-banner", title: "Design Festival Store Posters", pay: 2200, hours: 3, skill: "coding", skillGain: 2, financeGain: 0, req: 0, desc: "Graphic design gigs for local retailers in CG Road." },
  { id: "market-summary", title: "Write Daily Market Wrap", pay: 3200, hours: 4, skill: "finance", skillGain: 2, financeGain: 2, req: 5, desc: "Summarise index movers and sector rotation for a finance newsletter." },
  { id: "landing-page", title: "Build SaaS Landing Page", pay: 5000, hours: 5, skill: "coding", skillGain: 3, financeGain: 0, req: 10, desc: "Responsive React landing page for a small startup founder." },
  { id: "valuation-model", title: "Three-Statement Valuation Model", pay: 7500, hours: 7, skill: "finance", skillGain: 4, financeGain: 4, req: 18, desc: "DCF and comparable-company model for a boutique advisory." },
  { id: "trading-script", title: "Automated Screener Script", pay: 11000, hours: 8, skill: "coding", skillGain: 5, financeGain: 2, req: 32, desc: "Python backtesting and screening script for a high-net-worth client." },
];

export const COURSES = [
  { id: "basics", name: "Markets, Order Types & Risk Basics", cost: 1200, hours: 2, skill: "finance", gain: 4, desc: "Learn bid/ask spreads, limit vs market orders, P/E and position sizing." },
  { id: "technical", name: "Technical Analysis Without Hype", cost: 3500, hours: 3, skill: "finance", gain: 5, desc: "Trend structure, volatility, moving averages and why indicators fail." },
  { id: "python", name: "Python & Data Pipelines for Trading", cost: 6800, hours: 4, skill: "coding", gain: 6, desc: "Time-series pandas analysis, data cleaning and backtesting hygiene." },
  { id: "negotiation", name: "Negotiation & Term-Sheet Clinic", cost: 12000, hours: 4, skill: "negotiation", gain: 7, desc: "Valuation anchors, liquidation preferences, dilution and BATNA." },
  { id: "ai-foundations", name: "Machine Learning & Overfitting Lab", cost: 25000, hours: 5, skill: "coding", gain: 8, desc: "Train/validation splits, leakage, walk-forward validation and risk metrics." },
  { id: "capital", name: "Portfolio Construction & Macro Regimes", cost: 48000, hours: 5, skill: "finance", gain: 9, desc: "Correlation, drawdown budgeting, duration sensitivity and interest rates." },
];

export const CITIES = [
  { id: "Ahmedabad", name: "Ahmedabad", region: "Gujarat, India", ticketCost: 0, travelHours: 0, unlockStage: 1, color: "#f59e0b", desc: "Where your story begins. Sabarmati Riverfront, Manek Chowk food lanes, GIFT City nearby." },
  { id: "Mumbai", name: "Mumbai", region: "Maharashtra, India", ticketCost: 6500, travelHours: 3, unlockStage: 1, color: "#38bdf8", desc: "India's financial capital — Dalal Street, Worli sea face and startup boardrooms." },
  { id: "Bengaluru", name: "Bengaluru", region: "Karnataka, India", ticketCost: 7200, travelHours: 3, unlockStage: 1, color: "#10b981", desc: "India's technology and AI startup capital." },
  { id: "Dubai", name: "Dubai", region: "United Arab Emirates", ticketCost: 28000, travelHours: 5, unlockStage: 3, color: "#fbbf24", desc: "Global wealth hub, Palm Jumeirah villas and international investor summits." },
  { id: "Singapore", name: "Singapore", region: "Southeast Asia", ticketCost: 52000, travelHours: 8, unlockStage: 3, color: "#f43f5e", desc: "Asia's family-office and fintech capital." },
  { id: "London", name: "London", region: "United Kingdom", ticketCost: 78000, travelHours: 11, unlockStage: 3, color: "#a78bfa", desc: "Centuries-old financial institutions, Mayfair townhouses and global art." },
  { id: "New York", name: "New York", region: "United States", ticketCost: 115000, travelHours: 17, unlockStage: 3, color: "#22d3ee", desc: "Wall Street, Midtown headquarters and global media influence." },
];

export const PAINT_COLORS = [
  { name: "Nardo Matte Grey", hex: "#8b939e" },
  { name: "Obsidian Black", hex: "#0f172a" },
  { name: "Rosso Corsa", hex: "#dc2626" },
  { name: "Giallo Modena", hex: "#facc15" },
  { name: "Verde Mantis", hex: "#84cc16" },
  { name: "Miami Blue", hex: "#0ea5e9" },
  { name: "British Racing Green", hex: "#14532d" },
  { name: "Champagne Gold", hex: "#c4a46a" },
];

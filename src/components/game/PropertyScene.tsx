"use client";

import React, { useState } from "react";
import { BedDouble, Sofa, LineChart, Cpu, Waves, Car, Sparkles, Zap } from "lucide-react";
import type { GameState } from "@/game/types";
import { isUnlocked, type Feature } from "@/game/progression";
import { photoUrl } from "@/game/data/photos";
import { FASHION_ITEMS, PROPERTY_MAP, ELECTRONICS, HOME_UPGRADES, VEHICLE_MAP } from "@/game/data/lifestyle";

type RoomId = "living" | "bedroom" | "trading" | "office" | "terrace" | "garage";

const ROOMS: { id: RoomId; label: string; icon: any }[] = [
  { id: "living", label: "Lounge", icon: Sofa },
  { id: "bedroom", label: "Bedroom", icon: BedDouble },
  { id: "trading", label: "Trading", icon: LineChart },
  { id: "office", label: "Office/AI", icon: Cpu },
  { id: "terrace", label: "Terrace", icon: Waves },
  { id: "garage", label: "Garage", icon: Car },
];

export function AvatarFigure({ equipped, scale = 1 }: { equipped: Record<string, string>; scale?: number }) {
  const map = Object.fromEntries(FASHION_ITEMS.map((i) => [i.id, i]));
  const top = map[equipped.top];
  const bottom = map[equipped.bottom];
  const shoes = map[equipped.shoes];
  const coat = map[equipped.outerwear];
  const shirtCol = coat ? coat.color : top?.color || "#e2e8f0";
  const pantsCol = bottom?.color || "#1f2937";
  const shoeCol = shoes?.color || "#334155";
  const hasWatch = !!equipped.watch;
  const hasEyewear = !!equipped.eyewear;
  const hasBag = !!equipped.bag;
  return (
    <g transform={`scale(${scale})`}>
      <ellipse cx="0" cy="176" rx="34" ry="7" fill="rgba(0,0,0,0.28)" />
      {/* Legs */}
      <path d="M-17 92 L-20 160 L-6 160 L-2 104 L4 104 L8 160 L22 160 L18 92 Z" fill={pantsCol} stroke="rgba(0,0,0,0.22)" strokeWidth="1.5" />
      {/* Shoes */}
      <path d="M-22 156 H-5 V170 H-26 C-28 170 -28 164 -22 156 Z" fill={shoeCol} stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
      <path d="M7 156 H23 C29 163 29 170 26 170 H6 Z" fill={shoeCol} stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
      {/* Arms */}
      <path d="M-30 50 C-40 75 -40 98 -33 112 L-24 108 C-27 92 -25 72 -21 58 Z" fill={shirtCol} />
      <path d="M28 52 C39 74 41 96 34 111 L25 107 C29 91 26 73 21 60 Z" fill={shirtCol} />
      <circle cx="-31" cy="115" r="6.5" fill="#d5a07c" />
      <circle cx="31" cy="114" r="6.5" fill="#d5a07c" />
      {/* Torso */}
      <path d="M-26 44 C-20 38 20 38 26 44 L23 96 C12 101 -12 101 -23 96 Z" fill={top?.color || shirtCol} />
      {coat && (
        <>
          <path d="M-26 44 L-12 41 L-7 97 L-23 96 Z" fill={coat.color} />
          <path d="M26 44 L12 41 L7 97 L23 96 Z" fill={coat.color} />
          <path d="M-12 41 L0 58 L12 41" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
        </>
      )}
      {/* Collar */}
      <path d="M-9 39 L0 50 L9 39" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2" />
      {/* Bag strap */}
      {hasBag && (
        <>
          <path d="M-20 43 L20 98" stroke="#5b3a29" strokeWidth="5" />
          <rect x="15" y="86" width="20" height="22" rx="4" fill="#6d442c" stroke="#c4a46a" strokeWidth="1.5" />
        </>
      )}
      {hasWatch && <rect x="-39" y="105" width="10" height="4" rx="2" fill="#f4b844" />}
      {/* Neck & Head */}
      <rect x="-7" y="27" width="14" height="15" rx="5" fill="#c88f6c" />
      <ellipse cx="0" cy="16" rx="17" ry="21" fill="#d5a07c" />
      <path d="M-18 14 C-20 -8 -6 -14 4 -12 C18 -12 21 -2 18 14 C14 3 6 1 -10 4 Z" fill="#231915" />
      <circle cx="-6" cy="16" r="1.6" fill="#1f1512" />
      <circle cx="6" cy="16" r="1.6" fill="#1f1512" />
      <path d="M-4 26 Q0 29 5 26" fill="none" stroke="#8a5642" strokeWidth="1.6" strokeLinecap="round" />
      {hasEyewear && (
        <g>
          <rect x="-15" y="10" width="12" height="9" rx="3" fill="#0f172a" />
          <rect x="3" y="10" width="12" height="9" rx="3" fill="#0f172a" />
          <line x1="-3" x2="3" y1="14" y2="14" stroke="#0f172a" strokeWidth="2" />
        </g>
      )}
    </g>
  );
}

export function CarSvg({ color, body, className = "w-full" }: { color: string; body: string; className?: string }) {
  const isSuv = /SUV/.test(body);
  const isSuper = /Supercar|Hypercar|Sports|Coupé|Coupe/.test(body) || /V12/.test(body);
  const yOff = isSuv ? -14 : isSuper ? 10 : 0;
  const roofY = isSuv ? 44 : isSuper ? 62 : 52;
  return (
    <svg viewBox="0 0 360 150" className={className}>
      <ellipse cx="180" cy="126" rx="150" ry="13" fill="rgba(0,0,0,0.45)" />
      {/* Body silhouette */}
      <path
        d={isSuv
          ? "M35 98 C32 78 42 68 62 66 L82 44 C95 36 226 36 258 42 L304 68 C322 72 328 82 326 102 L312 108 H48 Z"
          : isSuper
            ? "M28 104 C28 86 54 80 88 76 L128 58 C150 50 210 50 238 62 L278 80 C314 82 332 92 330 105 L314 110 H42 Z"
            : "M30 104 C28 84 46 76 76 74 L108 52 C124 46 220 46 244 54 L284 78 C312 80 328 90 326 104 L310 110 H44 Z"}
        fill={color}
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="1.5"
      />
      {/* Windows */}
      <path
        d={isSuv
          ? "M88 66 L106 48 C126 45 220 45 244 49 L286 66 Z"
          : "M94 75 L122 58 C144 54 206 54 230 62 L262 77 Z"}
        fill="#152335"
        opacity="0.95"
      />
      <line x1="168" x2="166" y1={roofY + 2} y2="77" stroke={color} strokeWidth="4" />
      {/* Highlights */}
      <path d="M48 90 Q140 78 306 90" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="2.5" />
      {/* Headlight & taillight */}
      <path d="M302 84 L322 90 L318 97 L300 93 Z" fill="#fef08a" opacity="0.95" />
      <rect x="32" y="85" width="12" height="6" rx="2" fill="#ef4444" />
      {/* Wheels */}
      {[86, 272].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="108" r="26" fill="#0b0f17" stroke="#1f2937" strokeWidth="4" />
          <circle cx={cx} cy="108" r="15" fill="#475569" stroke="#cbd5e1" strokeWidth="2" />
          <circle cx={cx} cy="108" r="5" fill={color} />
          {[0, 60, 120].map((deg) => (
            <line key={deg} x1={cx - 13} x2={cx + 13} y1="108" y2="108" stroke="#94a3b8" strokeWidth="2" transform={`rotate(${deg} ${cx} 108)`} />
          ))}
        </g>
      ))}
    </svg>
  );
}

const HOTSPOT_FEATURE: Record<string, Feature> = {
  markets: "markets", wardrobe: "shopping", vehicles: "vehicles", "garage-cars": "vehicles", ailab: "ailab",
  business: "business", startup: "startups", social: "social", date: "social", upgrades: "property",
};
const hotspotOpen = (s: GameState, id: string) => !HOTSPOT_FEATURE[id] || isUnlocked(s, HOTSPOT_FEATURE[id]);

export function PropertyScene({ state, onHotspot }: { state: GameState; onHotspot: (id: string) => void }) {
  const [room, setRoom] = useState<RoomId>("bedroom");
  const home = PROPERTY_MAP[state.homePropertyId] || PROPERTY_MAP["rented-room"];
  const tier = home.tier;
  const isLux = home.style === "penthouse" || home.style === "villa" || home.style === "mansion" || home.style === "estate";
  const isRich = tier >= 4 || isLux;
  const ownedHere = state.ownedProperties.some((p) => p.id === home.id && p.mode === "BUY");
  const hasUp = (id: string) => state.homeUpgrades.some((u) => u.id === id && (u.propertyId === state.homePropertyId || !u.propertyId));
  const t = state.minuteOfDay;
  const night = t < 380 || t > 1260;
  const dusk = !night && (t > 990 || t < 460);

  const wallColor = tier <= 1 ? "#8b8578" : isLux ? "#1c2333" : isRich ? "#283244" : "#c9c2b5";
  const wallShade = tier <= 1 ? "#736d63" : isLux ? "#131a27" : isRich ? "#1d2536" : "#b0a898";
  const floorColor = tier <= 1 ? "#6f6a61" : isLux ? "#3b2d26" : isRich ? "#4d3e33" : "#857663";
  const accentGold = isLux ? "#f4b844" : "#d97706";

  // Real market data for screens in scene
  const nvda = state.stocks.NVDA;
  const tcs = state.stocks.TCS;
  const btc = state.cryptos.BTC;
  const nvdaChg = nvda ? ((nvda.price - nvda.prevClose) / nvda.prevClose) * 100 : 0;
  const tcsChg = tcs ? ((tcs.price - tcs.prevClose) / tcs.prevClose) * 100 : 0;

  const hotspots: Record<RoomId, { id: string; label: string; x: string; y: string }[]> = {
    living: [
      { id: "wardrobe", label: "Wardrobe", x: "16%", y: "22%" },
      { id: "read", label: "Read Annual Reports", x: "47%", y: "28%" },
      { id: "chat-maa", label: "Family / Messages", x: "76%", y: "20%" },
      { id: "social", label: "Go Out / Socialise", x: "78%", y: "66%" },
    ],
    bedroom: [
      { id: "sleep", label: "Sleep till 7:30 AM", x: "22%", y: "72%" },
      { id: "wardrobe", label: "Dress & Outfits", x: "78%", y: "45%" },
      { id: "work", label: "Work Shift", x: "72%", y: "78%" },
      { id: "upgrades", label: "Furnish & Renovate", x: "50%", y: "18%" },
    ],
    trading: [
      { id: "markets", label: "Open Trading Terminal", x: "50%", y: "42%" },
      { id: "markets", label: "Live Portfolio", x: "22%", y: "20%" },
      { id: "upgrades", label: "Upgrade Trading Desk", x: "80%", y: "20%" },
      { id: "study", label: "Study Markets", x: "80%", y: "72%" },
    ],
    office: [
      { id: "ailab", label: "AI Laboratory", x: "76%", y: "52%" },
      { id: "business", label: "Business Empire", x: "50%", y: "36%" },
      { id: "startup", label: "Startup Deals", x: "22%", y: "20%" },
      { id: "study", label: "Coding & Finance Courses", x: "22%", y: "76%" },
    ],
    terrace: [
      { id: "gym", label: "Workout & Wellness", x: "78%", y: "66%" },
      { id: "date", label: "Plan a Date Here", x: "52%", y: "68%" },
      { id: "walk", label: "Relax & Breathe", x: "24%", y: "62%" },
      { id: "upgrades", label: "Terrace & Pool Upgrade", x: "50%", y: "20%" },
    ],
    garage: [
      { id: "vehicles", label: "Vehicle Dealership", x: "50%", y: "18%" },
      { id: "garage-cars", label: "Drive / Customise", x: "50%", y: "82%" },
    ],
  };

  // Determine mini candle bars on trading monitors from actual market history
  const chartBars = (tcs?.history || []).slice(-18);

  return (
    <div className="rounded-2xl overflow-hidden border border-white/10 bg-[#0b111c] shadow-xl">
      {/* Scene header */}
      <div className="px-3 py-2.5 flex items-center justify-between bg-gradient-to-r from-slate-900/95 to-slate-900/70 border-b border-white/10">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[13px] font-bold text-white truncate">{home.name}</span>
            <span className={`text-[11px] px-1.5 py-0.5 rounded font-semibold ${ownedHere ? "bg-emerald-400/15 text-emerald-300" : "bg-amber-400/15 text-amber-300"}`}>
              {ownedHere ? "OWNED" : "RENTED"}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 truncate">{home.location} • {home.areaSqFt.toLocaleString("en-IN")} sq.ft • {home.parking} parking</p>
        </div>
        <div className="text-right shrink-0 ml-2">
          <p className="text-[11px] font-semibold text-amber-300">{night ? "Night" : dusk ? "Golden Hour" : "Daylight"}</p>
          <p className="text-[11px] text-slate-500">{state.homeUpgrades.filter((u) => u.propertyId === home.id || !u.propertyId).length} upgrades</p>
        </div>
      </div>

      {/* Room tabs */}
      <div className="flex gap-1 overflow-x-auto no-scrollbar px-2 py-2 bg-[#0d1522] border-b border-white/5">
        {ROOMS.map((r) => {
          const Icon = r.icon;
          const active = room === r.id;
          return (
            <button
              key={r.id}
              onClick={() => setRoom(r.id)}
              className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition ${active ? "bg-emerald-400 text-slate-950" : "bg-white/5 text-slate-300 hover:bg-white/10"}`}
            >
              <Icon size={12} />{r.label}
            </button>
          );
        })}
      </div>

      {/* Interactive room SVG */}
      <div key={room} className="relative w-full aspect-[8/5] overflow-hidden animate-in-up">
        <svg viewBox="0 0 800 500" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={night ? "#0b132b" : dusk ? "#b45309" : "#3b82f6"} />
              <stop offset="100%" stopColor={night ? "#1e1b4b" : dusk ? "#f59e0b" : "#bae6fd"} />
            </linearGradient>
            <linearGradient id="poolGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0.95" />
            </linearGradient>
            <radialGradient id="lampGlow">
              <stop offset="0%" stopColor="#fde68a" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Back wall & side perspective */}
          <rect x="0" y="0" width="800" height="345" fill={wallColor} />
          <polygon points="0,0 95,34 95,345 0,410" fill={wallShade} />
          <polygon points="800,0 715,38 715,345 800,410" fill={wallShade} />
          <polygon points="0,345 800,345 800,500 0,500" fill={floorColor} />
          {/* Floor perspective boards */}
          {Array.from({ length: 9 }).map((_, i) => (
            <line key={i} x1={i * 100 - 50} y1="345" x2={(i - 2) * 170} y2="500" stroke="rgba(0,0,0,0.15)" strokeWidth="1.5" />
          ))}
          <line x1="0" y1="345" x2="800" y2="345" stroke="rgba(255,255,255,0.14)" strokeWidth="3" />
          {tier <= 1 && (
            <g opacity="0.25">
              <rect x="120" y="60" width="70" height="38" fill="#5e594e" />
              <rect x="540" y="220" width="90" height="30" fill="#5e594e" />
            </g>
          )}

          {/* Large windows with city skyline */}
          <g>
            <rect x="150" y="52" width="290" height="170" rx="4" fill="url(#skyGrad)" stroke={isLux || isRich ? "#f4b844" : "#475569"} strokeWidth="4" />
            {/* Skyline */}
            {home.city === "Mumbai" || isLux ? (
              <g>
                <path d="M155 190 Q250 130 365 185" fill="none" stroke={night ? "#64748b" : "#475569"} strokeWidth="3" />
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((b) => (
                  <rect key={b} x={158 + b * 27} y={95 + ((b * 19) % 55)} width={21} height={127} fill={night ? "#111827" : "#64748b"} opacity="0.85" />
                ))}
              </g>
            ) : home.city === "Dubai" ? (
              <g>
                <polygon points="292,35 276,140 308,140" fill={night ? "#1e293b" : "#94a3b8"} />
                {[0, 1, 2, 3, 4, 5].map((b) => (
                  <rect key={b} x={160 + b * 42} y={115 - (b % 3) * 20} width="28" height="110" fill={night ? "#0f172a" : "#64748b"} />
                ))}
              </g>
            ) : (
              <g>
                {/* Ahmedabad skyline */}
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((b) => {
                  const bh = 38 + ((b * 23) % 72);
                  return <rect key={b} x={156 + b * 25} y={222 - bh} width={21} height={bh} fill={night ? "#111827" : "#64748b"} />;
                })}
                {night && <circle cx="362" cy="76" r="13" fill="#fef3c7" opacity="0.85" />}
              </g>
            )}
            {/* Window frame cross */}
            <line x1="295" y1="52" x2="295" y2="222" stroke={isLux ? "#e2e8f0" : "#475569"} strokeWidth="3" />
            <line x1="150" y1="135" x2="440" y2="135" stroke={isLux ? "#e2e8f0" : "#475569"} strokeWidth="2" />
          </g>

          {room === "bedroom" && (
            <g>
              {/* Old bed vs luxury bed */}
              <g transform="translate(80,270)">
                {tier <= 1 ? (
                  <>
                    <rect x="0" y="55" width="210" height="42" rx="3" fill="#475569" />
                    <rect x="6" y="36" width="198" height="26" rx="6" fill="#3b82f6" />
                    <rect x="14" y="26" width="44" height="16" rx="5" fill="#e2e8f0" />
                    <rect x="0" y="0" width="6" height="108" fill="#334155" />
                    <rect x="205" y="20" width="5" height="92" fill="#334155" />
                    <rect x="6" y="16" width="199" height="8" fill="#334155" />
                  </>
                ) : (
                  <>
                    <rect x="-8" y="-18" width="226" height="74" rx="10" fill={isLux ? "#4c1d95" : "#5c3a24"} stroke={accentGold} strokeWidth="2" />
                    <rect x="0" y="45" width="214" height="44" rx="8" fill="#1f2937" />
                    <rect x="4" y="20" width="206" height="34" rx="10" fill="#f8fafc" />
                    <rect x="4" y="40" width="206" height="44" rx="8" fill={isLux ? "#b45309" : "#38bdf8"} opacity="0.85" />
                    <rect x="16" y="12" width="58" height="24" rx="10" fill="#ffffff" />
                    <rect x="82" y="12" width="58" height="24" rx="10" fill="#ffffff" />
                  </>
                )}
              </g>
              {/* Desk with starter laptop */}
              <g transform="translate(345,265)">
                <rect x="0" y="40" width="132" height="10" fill={isRich ? "#78350f" : "#5c4033"} />
                <rect x="8" y="50" width="8" height="76" fill="#3f2b20" />
                <rect x="116" y="50" width="8" height="76" fill="#3f2b20" />
                <polygon points="38,38 54,10 112,10 96,38" fill="#1e293b" />
                <rect x="53" y="12" width="56" height="25" fill="#0f172a" stroke="#38bdf8" strokeWidth="1" />
                <polyline points="58,30 70,24 82,27 100,17" fill="none" stroke="#12d992" strokeWidth="2" />
              </g>
              {/* Wardrobe */}
              <g transform="translate(555,150)">
                <rect x="0" y="0" width="135" height="205" rx="4" fill={isRich ? "#3b2f2a" : "#57534e"} stroke={isLux ? "#f4b844" : "#27272a"} strokeWidth="2" />
                <line x1="67" y1="0" x2="67" y2="205" stroke="#1c1917" strokeWidth="3" />
                <circle cx="58" cy="104" r="3" fill={accentGold} />
                <circle cx="77" cy="104" r="3" fill={accentGold} />
                {/* Hanging clothes visible rack */}
                <g transform="translate(18,30)" opacity="0.85">
                  {Object.values(state.equipped).slice(0, 3).map((id, idx) => {
                    const it = FASHION_ITEMS.find((f) => f.id === id);
                    return <rect key={idx} x={idx * 32} y="0" width="26" height="46" rx="4" fill={it?.color || "#64748b"} />;
                  })}
                </g>
              </g>
              {/* Rug & plant */}
              <ellipse cx="290" cy="435" rx="170" ry="32" fill={isRich ? "#7c2d12" : "#52525b"} opacity="0.5" />
              {hasUp("up-gaming-room") && (
                <g transform="translate(370,185)">
                  <rect x="0" y="0" width="128" height="64" rx="5" fill="#0f172a" stroke="#a855f7" strokeWidth="3" />
                  <circle cx="96" cy="34" r="18" fill="#7c3aed" opacity="0.45" />
                </g>
              )}
              <g transform="translate(360,318) scale(0.92)">
                <AvatarFigure equipped={state.equipped} />
              </g>
            </g>
          )}

          {room === "trading" && (
            <g>
              {/* Market wall board */}
              <rect x="478" y="56" width="218" height="122" rx="8" fill="#080d16" stroke="#334155" strokeWidth="3" />
              <text x="492" y="78" fontSize="12" fill="#94a3b8" fontWeight="bold">ME TERMINAL • LIVE</text>
              <text x="492" y="102" fontSize="12" fill={nvdaChg >= 0 ? "#12d992" : "#ff5a72"} fontWeight="bold">NVDA ${nvda?.price.toFixed(1) || "0"} ({nvdaChg >= 0 ? "+" : ""}{nvdaChg.toFixed(1)}%)</text>
              <text x="492" y="122" fontSize="12" fill={tcsChg >= 0 ? "#12d992" : "#ff5a72"}>TCS ₹{tcs?.price.toFixed(0)}</text>
              <polyline
                points={chartBars.map((c, i) => `${490 + i * 11},${168 - ((c.c - Math.min(...chartBars.map((x) => x.l))) / Math.max(1, Math.max(...chartBars.map((x) => x.h)) - Math.min(...chartBars.map((x) => x.l)))) * 36}`).join(" ")}
                fill="none"
                stroke={state.regime === "Bear Market" ? "#ff5a72" : "#12d992"}
                strokeWidth="2.5"
              />
              {/* Trading desk */}
              <rect x="175" y="310" width="410" height="16" rx="4" fill={isRich ? "#292524" : "#57433a"} stroke="rgba(255,255,255,0.2)" />
              <rect x="198" y="326" width="16" height="116" fill="#1f2937" />
              <rect x="548" y="326" width="16" height="116" fill="#1f2937" />
              {hasUp("up-trading-desk") || state.ownedElectronics.includes("triple-desk") || isRich ? (
                <g>
                  {[0, 1, 2].map((m) => (
                    <g key={m} transform={`translate(${185 + m * 134},${m === 1 ? 188 : 208}) rotate(${m === 0 ? 5 : m === 2 ? -5 : 0} 60 50)`}>
                      <rect x="0" y="0" width="124" height="78" rx="5" fill="#060b14" stroke="#475569" strokeWidth="3" />
                      {[0, 1, 2, 3, 4, 5, 6, 7].map((b) => {
                        const h = 10 + ((b * 13 + m * 9) % 32);
                        const up = (b + m) % 2 === 0;
                        return <rect key={b} x={12 + b * 13} y={60 - h} width="7" height={h} fill={up ? "#12d992" : "#ff5a72"} />;
                      })}
                      <rect x="50" y="78" width="10" height="24" fill="#475569" />
                    </g>
                  ))}
                </g>
              ) : (
                <g transform="translate(315,235)">
                  <rect x="0" y="0" width="118" height="72" rx="5" fill="#0f172a" stroke="#64748b" strokeWidth="4" />
                  <polyline points="10,55 32,42 52,48 78,22 106,30" fill="none" stroke="#12d992" strokeWidth="3" />
                  <rect x="46" y="72" width="24" height="18" fill="#64748b" />
                </g>
              )}
              {/* Chair */}
              <g transform="translate(342,335)">
                <rect x="12" y="0" width="64" height="72" rx="18" fill={hasUp("up-ergonomic-chair") ? "#1e293b" : "#3f3f46"} stroke={hasUp("up-ergonomic-chair") ? "#12d992" : "none"} />
                <rect x="4" y="56" width="78" height="18" rx="8" fill="#18181b" />
                <rect x="39" y="74" width="8" height="32" fill="#475569" />
              </g>
            </g>
          )}

          {room === "living" && (
            <g>
              {/* TV / home theatre */}
              <g transform="translate(500,110)">
                <rect x="0" y="0" width={hasUp("up-home-theatre") ? 210 : 150} height={hasUp("up-home-theatre") ? 116 : 90} rx="8" fill="#060b14" stroke="#334155" strokeWidth="5" />
                {hasUp("up-home-theatre") ? (
                  <>
                    <circle cx="80" cy="60" r="30" fill="#7c3aed" opacity="0.45" />
                    <circle cx="130" cy="48" r="22" fill="#f59e0b" opacity="0.45" />
                    <text x="70" y="96" fontSize="12" fill="#e2e8f0" letterSpacing="3">DOLBY THEATRE</text>
                  </>
                ) : (
                  <polyline points="15,68 45,40 72,52 100,24 130,34" fill="none" stroke="#12d992" strokeWidth="3" />
                )}
              </g>
              {/* Sofa */}
              <g transform="translate(170,295)">
                <ellipse cx="150" cy="120" rx="200" ry="28" fill="#0f172a" opacity="0.4" />
                <rect x="0" y="24" width="310" height="86" rx="18" fill={isLux ? "#78350f" : isRich ? "#334155" : "#6b5444"} />
                <rect x="-16" y="12" width="44" height="96" rx="16" fill={isLux ? "#92400e" : isRich ? "#3f4f67" : "#5d483b"} />
                <rect x="282" y="12" width="44" height="96" rx="16" fill={isLux ? "#92400e" : isRich ? "#3f4f67" : "#5d483b"} />
                <rect x="34" y="10" width="118" height="48" rx="12" fill={isLux ? "#b45309" : "#475569"} />
                <rect x="158" y="10" width="118" height="48" rx="12" fill={isLux ? "#b45309" : "#475569"} />
                <rect x="52" y="20" width="38" height="32" rx="8" fill="#f59e0b" opacity="0.75" />
              </g>
              {/* Coffee table */}
              <ellipse cx="320" cy="445" rx="95" ry="24" fill="#292524" />
              <rect x="285" y="425" width="42" height="10" rx="2" fill="#dc2626" />
              <circle cx="346" cy="434" r="9" fill="#f8fafc" />
              {/* Smart home panel */}
              {hasUp("up-smart-home") && (
                <g transform="translate(82,160)">
                  <rect width="48" height="70" rx="8" fill="#0f172a" stroke="#12d992" strokeWidth="2" />
                  <circle cx="24" cy="24" r="10" fill="#12d992" opacity="0.7" />
                  <rect x="10" y="46" width="28" height="5" rx="2" fill="#38bdf8" />
                </g>
              )}
              {/* Plant */}
              <g transform="translate(675,290)">
                <rect x="12" y="70" width="46" height="62" rx="6" fill="#92400e" />
                <ellipse cx="35" cy="52" rx="34" ry="26" fill="#16a34a" />
                <ellipse cx="20" cy="34" rx="20" ry="18" fill="#22c55e" />
                <ellipse cx="52" cy="32" rx="22" ry="20" fill="#15803d" />
              </g>
              <g transform="translate(555,315) scale(0.92)">
                <AvatarFigure equipped={state.equipped} />
              </g>
            </g>
          )}

          {room === "office" && (
            <g>
              {/* Bookshelf */}
              <g transform="translate(85,110)">
                <rect x="0" y="0" width="135" height="225" fill="#3b2a20" />
                {[35, 85, 135, 185].map((y) => <line key={y} x1="0" x2="135" y1={y} y2={y} stroke="#1c1917" strokeWidth="5" />)}
                {Array.from({ length: 24 }).map((_, i) => {
                  const row = Math.floor(i / 6);
                  return <rect key={i} x={10 + (i % 6) * 19} y={row * 50 + 10} width="14" height="22" rx="1" fill={["#dc2626", "#2563eb", "#ca8a04", "#16a34a"][i % 4]} />;
                })}
              </g>
              {/* Desk & whiteboard */}
              <g transform="translate(270,265)">
                <rect x="0" y="40" width="195" height="12" rx="4" fill={isRich ? "#451a03" : "#78350f"} />
                <rect x="10" y="52" width="12" height="90" fill="#292524" />
                <rect x="170" y="52" width="12" height="90" fill="#292524" />
                <polygon points="65,38 78,5 142,5 130,38" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
                <text x="82" y="28" fontSize="9" fill="#38bdf8">EMPIRE AI</text>
              </g>
              {/* AI Lab Racks based on labLevel */}
              <g transform="translate(530,135)">
                {state.labLevel === 1 ? (
                  <g>
                    <rect x="0" y="95" width="120" height="95" rx="6" fill="#334155" />
                    <rect x="20" y="112" width="80" height="46" fill="#0f172a" />
                    <text x="18" y="80" fontSize="11" fill="#94a3b8">BASIC CPU LAB</text>
                    <rect x="20" y="172" width="20" height="6" fill="#12d992" />
                  </g>
                ) : (
                  Array.from({ length: Math.min(4, state.labLevel + 1) }).map((_, rIdx) => (
                    <g key={rIdx} transform={`translate(${rIdx * 56},0)`}>
                      <rect x="0" y="0" width="48" height="205" rx="4" fill="#0b1220" stroke="#334155" strokeWidth="2" />
                      {Array.from({ length: 9 }).map((__, s) => (
                        <g key={s}>
                          <rect x="5" y={10 + s * 21} width="38" height="14" rx="2" fill="#1e293b" />
                          <circle cx="12" cy={17 + s * 21} r="2.5" fill={s % 3 === 0 ? "#f4b844" : "#12d992"} />
                          <rect x="20" y={15 + s * 21} width="18" height="4" fill="#38bdf8" opacity="0.6" />
                        </g>
                      ))}
                    </g>
                  ))
                )}
              </g>
              {hasUp("up-private-office") && (
                <rect x="262" y="72" width="206" height="70" rx="6" fill="#111827" stroke="#f4b844" strokeWidth="2" />
              )}
              <text x="278" y="115" fontSize="15" fill="#f4b844" fontWeight="bold">FOUNDER OFFICE • LAB LV {state.labLevel}</text>
            </g>
          )}

          {room === "terrace" && (
            <g>
              <rect x="0" y="220" width="800" height="280" fill="#1e293b" opacity="0.35" />
              {/* Sky visible above */}
              <rect x="0" y="0" width="800" height="270" fill="url(#skyGrad)" />
              {/* Distant skyline over terrace */}
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((b) => (
                <rect key={b} x={b * 70} y={170 - (b * 17 % 90)} width="54" height="120" fill={night ? "#0f172a" : "#475569"} opacity="0.8" />
              ))}
              {/* Glass railing */}
              <rect x="0" y="245" width="800" height="85" fill="#bae6fd" opacity="0.2" stroke="#e2e8f0" strokeOpacity="0.5" />
              {Array.from({ length: 9 }).map((_, i) => <rect key={i} x={i * 100} y="245" width="5" height="86" fill="#cbd5e1" opacity="0.6" />)}
              <polygon points="0,330 800,330 800,500 0,500" fill={isRich || isLux ? "#3f3028" : "#57534e"} />
              {/* Pool */}
              {(hasUp("up-pool") || isLux || home.style === "villa") && (
                <g>
                  <polygon points="110,365 510,355 585,475 70,485" fill="#e2e8f0" />
                  <polygon points="124,374 496,366 562,464 88,472" fill="url(#poolGrad)" />
                  {[0, 1, 2, 3, 4].map((w) => <path key={w} d={`M${120 + w * 75} 405 Q${160 + w * 75} 398 ${190 + w * 75} 408`} stroke="#e0f2fe" fill="none" strokeWidth="2" opacity="0.65" />)}
                </g>
              )}
              {hasUp("up-garden") && (
                <g>
                  {[0, 1, 2].map((p) => (
                    <g key={p} transform={`translate(${565 + p * 62},275)`}>
                      <rect x="12" y="55" width="32" height="40" fill="#92400e" />
                      <circle cx="28" cy="36" r="32" fill="#16a34a" />
                    </g>
                  ))}
                </g>
              )}
              {/* Sun lounger */}
              <g transform="translate(590,405)">
                <polygon points="0,0 85,-10 115,26 15,36" fill="#f8fafc" />
                <polygon points="0,0 -12,-45 8,-48 24,-2" fill="#f8fafc" />
              </g>
              {hasUp("up-gym") && (
                <g transform="translate(480,290)">
                  <rect x="0" y="50" width="95" height="8" fill="#1e293b" />
                  <line x1="0" y1="20" x2="95" y2="20" stroke="#94a3b8" strokeWidth="5" />
                  <rect x="4" y="5" width="10" height="30" fill="#111827" />
                  <rect x="81" y="5" width="10" height="30" fill="#111827" />
                </g>
              )}
            </g>
          )}

          {room === "garage" && (
            <g>
              <rect x="0" y="0" width="800" height="345" fill="#1e293b" />
              <rect x="0" y="345" width="800" height="155" fill="#0f172a" />
              <rect x="50" y="24" width="700" height="10" rx="5" fill="#e2e8f0" opacity="0.8" />
              {[0, 1, 2, 3].map((bay) => (
                <g key={bay}>
                  <line x1={35 + bay * 185} y1="350" x2={15 + bay * 192} y2="495" stroke="#eab308" strokeWidth="4" opacity="0.8" />
                </g>
              ))}
              {state.ownedVehicles.length === 0 ? (
                <g>
                  <text x="400" y="200" textAnchor="middle" fontSize="26" fontWeight="bold" fill="#cbd5e1">Your Garage Awaits Its First Machine</text>
                  <text x="400" y="232" textAnchor="middle" fontSize="15" fill="#94a3b8">Start with a Mercedes-Benz C-Class when Stage 2 unlocks — build all the way to Rolls-Royce & Lamborghini.</text>
                  <g transform="translate(250,250)" opacity="0.35">
                    <CarSvg color="#64748b" body="Luxury Sedan" className="w-80" />
                  </g>
                </g>
              ) : (
                state.ownedVehicles.slice(0, 4).map((car, i) => {
                  const model = VEHICLE_MAP[car.modelId];
                  const gx = i % 2 === 0 ? 75 : 430;
                  const gy = i < 2 ? 105 : 285;
                  return (
                    <g key={car.uid} transform={`translate(${gx},${gy}) scale(0.95)`}>
                      <rect x="-12" y="-8" width="310" height="126" rx="8" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.12)" />
                      <image href={photoUrl(car.modelId)} x="-8" y="-4" width="302" height="118" preserveAspectRatio="xMidYMid slice" />
                      <rect x="-8" y="94" width="302" height="22" fill="rgba(2,6,23,0.75)" />
                      <text x="140" y="110" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#f8fafc">{model?.brand} {model?.model}</text>
                    </g>
                  );
                })
              )}
            </g>
          )}

          {/* Ambient night lighting overlay */}
          {night && room !== "terrace" && (
            <rect x="0" y="0" width="800" height="500" fill="#0f172a" opacity="0.2" pointerEvents="none" />
          )}
        </svg>

        {/* Clickable hotspot pills */}
        <div className="absolute inset-0 pointer-events-none">
          {hotspots[room].filter((h) => hotspotOpen(state, h.id)).map((h, idx) => (
            <button
              key={`${h.id}-${idx}`}
              onClick={() => onHotspot(h.id)}
              style={{ left: h.x, top: h.y, transform: "translate(-50%, -50%)" }}
              className="pointer-events-auto absolute flex items-center gap-1 rounded-full bg-slate-950/80 hover:bg-slate-900/95 text-white border border-emerald-400/35 backdrop-blur-md px-2.5 py-1 text-[11px] font-semibold shadow-lg active:scale-95 transition whitespace-nowrap"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {h.label}
            </button>
          ))}
        </div>

      </div>

      <div className="px-3 py-2 bg-slate-950/50 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span className="flex items-center gap-1"><Zap size={11} className="text-amber-300" /> {ownedHere ? `Owning property saves ₹${home.rentMonthly.toLocaleString("en-IN")}/mo rent; maintenance & tax apply.` : `Rent ${formatShort(home.rentMonthly)}/mo is debited daily.`}</span>
        <span className="text-emerald-300 font-medium">{ownedHere ? "Yours forever" : "Building towards ownership"}</span>
      </div>
    </div>
  );
}

function formatShort(n: number) {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  return `₹${n.toLocaleString("en-IN")}`;
}

void HOME_UPGRADES;
void ELECTRONICS;

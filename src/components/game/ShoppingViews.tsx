"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Building, Shirt, Laptop, Car, Home, CheckCircle2, Heart, Zap, Wifi, Monitor, Sparkles, Gauge, Fuel, ShieldCheck } from "lucide-react";
import type { GameState } from "@/game/types";
import {
  PROPERTIES, PROPERTY_MAP, FASHION_ITEMS, ELECTRONICS, INTERNET_PLANS, SOFTWARE_PLANS, VEHICLES, VEHICLE_MAP, PAINT_COLORS, HOME_UPGRADES,
} from "@/game/data/lifestyle";
import { estimateHomeLoan } from "@/game/engine/life";
import { computeMaxGarageSlots, computeStageNumber, formatINR, getPlayerStyleScore, getVehicleResale } from "@/game/utils";
import { isUnlocked, type Feature } from "@/game/progression";
import { AssetPhoto } from "./AssetPhoto";
import { Gate } from "./Missions";
import { CarSvg, AvatarFigure } from "./PropertyScene";
import { Badge, Meter, Modal, SectionCard } from "./ui";

type ActionFn = (type: string, extra?: Record<string, any>) => void;
type TabId = "properties" | "fashion" | "wardrobe" | "tech" | "vehicles";

export default function ShoppingViews({
  state,
  onAction,
  sub,
  onOpenHome,
}: {
  state: GameState;
  onAction: ActionFn;
  sub?: string;
  onOpenHome: () => void;
}) {
  const [tab, setTab] = useState<TabId>(mapSub(sub));
  useEffect(() => { if (sub) setTab(mapSub(sub)); }, [sub]);

  return (
    <div className="space-y-3 pb-4">
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {([
          ["properties", "Real Estate", Building],
          ["fashion", "Fashion", Shirt],
          ["wardrobe", "Wardrobe", Home],
          ["tech", "Electronics", Laptop],
          ["vehicles", "Vehicles", Car],
        ] as const).filter(([id]) => isUnlocked(state, TAB_FEATURE[id])).map(([id, label, Icon]) => (
          <button key={id} onClick={() => setTab(id)} className={`shrink-0 px-3 py-2 rounded-xl text-[13px] font-bold flex items-center gap-1.5 border ${tab === id ? "bg-amber-400 text-slate-950 border-amber-400" : "bg-white/5 text-slate-300 border-white/10"}`}>
            <Icon size={13} />{label}
          </button>
        ))}
      </div>

      <Gate feature={TAB_FEATURE[tab]} state={state}>
      {tab === "properties" && <PropertyMarket state={state} onAction={onAction} onOpenHome={onOpenHome} />}
      {tab === "fashion" && <FashionMarket state={state} onAction={onAction} />}
      {tab === "wardrobe" && <WardrobeRoom state={state} onAction={onAction} />}
      {tab === "tech" && <TechMarket state={state} onAction={onAction} />}
      {tab === "vehicles" && <VehicleMarket state={state} onAction={onAction} />}
      </Gate>
    </div>
  );
}

const TAB_FEATURE: Record<TabId, Feature> = { properties: "property", fashion: "shopping", wardrobe: "shopping", tech: "shopping", vehicles: "vehicles" };

function mapSub(s?: string): TabId {
  if (!s) return "properties";
  if (["property", "properties", "realestate"].includes(s)) return "properties";
  if (["fashion", "shopping", "shop"].includes(s)) return "fashion";
  if (s === "wardrobe") return "wardrobe";
  if (["tech", "electronics"].includes(s)) return "tech";
  if (["vehicles", "cars", "car"].includes(s)) return "vehicles";
  return "properties";
}

function PropertyMarket({ state, onAction, onOpenHome }: { state: GameState; onAction: ActionFn; onOpenHome: () => void }) {
  const [modeFilter, setModeFilter] = useState<"BUY" | "RENT">(state.homePropertyId === "rented-room" && state.cash < 3400000 ? "RENT" : "BUY");
  const [cityFilter, setCityFilter] = useState("All");
  const [buyModal, setBuyModal] = useState<string | null>(null);
  const cities = ["All", ...Array.from(new Set(PROPERTIES.filter((p) => p.buyPrice > 0 || p.rentMonthly > 0).map((p) => p.city)))];

  return (
    <div className="space-y-3 animate-in-up">
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => setModeFilter("BUY")} className={`py-2.5 rounded-xl text-[13px] font-bold ${modeFilter === "BUY" ? "bg-emerald-400 text-slate-950" : "bg-white/5 text-slate-300"}`}>Buy</button>
        <button onClick={() => setModeFilter("RENT")} className={`py-2.5 rounded-xl text-[13px] font-bold ${modeFilter === "RENT" ? "bg-amber-400 text-slate-950" : "bg-white/5 text-slate-300"}`}>Rent</button>
      </div>



      {/* Owned Properties management */}
      {state.ownedProperties.filter((p) => p.mode === "BUY").length > 0 && (
        <SectionCard>
          <h3 className="text-[13px] font-bold text-white mb-2">Owned Real Estate Portfolio ({state.ownedProperties.filter((p) => p.mode === "BUY").length})</h3>
          <div className="space-y-2">
            {state.ownedProperties.filter((p) => p.mode === "BUY").map((op) => {
              const d = PROPERTY_MAP[op.id];
              if (!d) return null;
              const isHome = state.homePropertyId === op.id;
              return (
                <div key={op.id} className="bg-white/5 rounded-xl p-2.5 text-[13px] space-y-1.5">
                  <div className="flex justify-between font-bold text-white"><span>{d.name}</span>{isHome && <Badge tone="green">Living Here</Badge>}</div>
                  <p className="text-[11px] text-slate-400">{d.location} • Loan left {formatINR(op.loanPrincipal, true)} • {(op.monthlyRent || 0) > 0 ? `Leased for ${formatINR(op.monthlyRent || 0, true)}/mo` : "Vacant / Personal"}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {!isHome && <button onClick={() => onAction("MOVE_IN_OWNED", { id: op.id })} className="px-2.5 py-1 rounded bg-emerald-400/20 text-emerald-300 text-[11px] font-bold">Move In</button>}
                    {!isHome && <button onClick={() => onAction("TOGGLE_LEASE_PROPERTY", { id: op.id })} className="px-2.5 py-1 rounded bg-amber-400/15 text-amber-200 text-[11px] font-bold">{(op.monthlyRent || 0) > 0 ? "Stop Leasing" : `Lease Out (+${formatINR(d.rentMonthly, true)}/mo)`}</button>}
                    <button onClick={() => onAction("SELL_PROPERTY", { id: op.id })} className="px-2.5 py-1 rounded bg-rose-400/15 text-rose-200 text-[11px] font-bold">Sell</button>
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      )}

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {cities.map((c) => (
          <button key={c} onClick={() => setCityFilter(c)} className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold ${cityFilter === c ? "bg-amber-400 text-slate-950" : "bg-white/5 text-slate-300"}`}>{c}</button>
        ))}
      </div>

      {PROPERTIES.filter((p) => {
        if (cityFilter !== "All" && p.city !== cityFilter) return false;
        if (modeFilter === "BUY") return p.buyPrice > 0;
        return p.rentMonthly > 0;
      }).map((p) => {
        const owned = state.ownedProperties.some((o) => o.id === p.id && o.mode === "BUY");
        const rented = state.homePropertyId === p.id;
        return (
          <SectionCard key={p.id} className={`!p-0 overflow-hidden ${owned ? "border-emerald-400/40" : ""}`}>
            <div className="relative">
              <AssetPhoto id={p.id} alt={p.name} className="w-full h-44" />
              <span className="absolute bottom-2 left-3 text-[11px] font-bold bg-slate-950/75 text-white px-2.5 py-1 rounded-full">{p.city}</span>
            </div>
            <div className="p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">{p.name}</h3>
                  <p className="text-[12px] text-slate-400">{p.location}</p>
                </div>
                <div className="text-right shrink-0">
                  {modeFilter === "BUY" ? (
                    <>
                      <p className="text-sm font-extrabold font-mono-num text-emerald-300">{formatINR(p.buyPrice, true)}</p>
                      <p className="text-[11px] text-slate-500">+5.5% duty & registration</p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-extrabold font-mono-num text-amber-300">{formatINR(p.rentMonthly, true)}/mo</p>
                      <p className="text-[11px] text-slate-500">Deposit {formatINR(p.rentMonthly * 2, true)}</p>
                    </>
                  )}
                </div>
              </div>
              <p className="text-sm text-slate-300">{p.bedrooms > 0 ? `${p.bedrooms} bed, ` : ""}{p.areaSqFt.toLocaleString("en-IN")} sq ft, {p.parking} parking</p>
              <details className="text-[13px]"><summary className="text-sky-300 cursor-pointer py-1">More details</summary><div className="space-y-2 pt-1">
              <div className="grid grid-cols-4 text-center text-[11px] gap-1 bg-white/5 rounded-lg py-1.5">
                <div><p className="text-slate-500">Area</p><p className="font-bold text-white">{p.areaSqFt} ft²</p></div>
                <div><p className="text-slate-500">Beds/Baths</p><p className="font-bold text-white">{p.bedrooms}/{p.bathrooms}</p></div>
                <div><p className="text-slate-500">Parking</p><p className="font-bold text-white">{p.parking}</p></div>
                <div><p className="text-slate-500">Yield (gross)</p><p className="font-bold text-emerald-300">{p.rentalYieldPct}%</p></div>
              </div>
              <p className="text-[12px] text-slate-300 leading-snug"><b>Interior:</b> {p.interior}</p>
              <p className="text-[12px] text-slate-300 leading-snug"><b>Outdoor:</b> {p.outdoor}</p>
              <p className="text-[12px] text-slate-400 leading-snug">{p.description}</p>
              <div className="flex flex-wrap gap-1">
                {p.amenities.map((a) => <span key={a} className="text-[11px] bg-white/8 text-slate-300 px-1.5 py-0.5 rounded">{a}</span>)}
              </div>
              <div className="text-[11px] text-slate-400 flex justify-between font-mono-num">
                <span>Maint: {formatINR(p.maintenanceMonthly, true)}/mo</span>
                <span>Tax: {p.taxAnnualPct}%/yr</span>
                <span>Max Loan LTV {Math.round(p.loanMaxLtv * 100)}%</span>
              </div>
              </div></details>
              {modeFilter === "BUY" ? (
                owned ? (
                  <div className="flex gap-2">
                    {rented ? <button onClick={onOpenHome} className="flex-1 py-2 rounded-xl bg-emerald-400 text-slate-950 text-[13px] font-bold">Walk Through Your Home</button> : <button onClick={() => onAction("MOVE_IN_OWNED", { id: p.id })} className="flex-1 py-2 rounded-xl bg-emerald-400 text-slate-950 text-[13px] font-bold">Move Into This Home</button>}
                  </div>
                ) : (
                  <button onClick={() => setBuyModal(p.id)} className="w-full py-2.5 rounded-xl bg-emerald-400 text-slate-950 text-[13px] font-extrabold">Inspect & Buy Property</button>
                )
              ) : (
                rented ? (
                  <button onClick={onOpenHome} className="w-full py-2 rounded-xl bg-amber-400/20 text-amber-200 text-[13px] font-bold">Currently Your Home — Walk Inside</button>
                ) : (
                  <button onClick={() => onAction("RENT_PROPERTY", { id: p.id })} className="w-full py-2 rounded-xl bg-amber-400 text-slate-950 text-[13px] font-bold">Rent & Move In Here</button>
                )
              )}
            </div>
          </SectionCard>
        );
      })}

      <PropertyBuyModal state={state} id={buyModal} onClose={() => setBuyModal(null)} onAction={onAction} />
    </div>
  );
}

function PropertyBuyModal({ state, id, onClose, onAction }: { state: GameState; id: string | null; onClose: () => void; onAction: ActionFn }) {
  const p = id ? PROPERTY_MAP[id] : null;
  const [finance, setFinance] = useState(false);
  const [downPct, setDownPct] = useState(35);
  useEffect(() => { setFinance(false); if (p) setDownPct(Math.round(100 * (1 - Math.min(0.7, p.loanMaxLtv || 0.7)))); }, [id]);
  if (!p) return null;
  const loan = estimateHomeLoan(p.buyPrice, downPct);
  const cashNeed = finance ? loan.downPayment + loan.closingCosts : p.buyPrice + loan.closingCosts;
  return (
    <Modal open={!!p} onClose={onClose} title={`Buy ${p.name}`} subtitle={`${p.location} • Choose cash purchase or home loan financing`}>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setFinance(false)} className={`py-2.5 rounded-xl text-[13px] font-bold ${!finance ? "bg-emerald-400 text-slate-950" : "bg-white/10 text-slate-300"}`}>Pay Full Cash</button>
          <button disabled={p.loanMaxLtv <= 0} onClick={() => setFinance(true)} className={`py-2.5 rounded-xl text-[13px] font-bold ${finance ? "bg-emerald-400 text-slate-950" : "bg-white/10 text-slate-300"} ${p.loanMaxLtv <= 0 ? "opacity-40" : ""}`}>Home Loan (8.75%)</button>
        </div>
        {finance && (
          <SectionCard>
            <div className="flex justify-between text-[13px] mb-1"><span className="text-slate-300">Down Payment</span><span className="font-bold text-emerald-300">{downPct}%</span></div>
            <input type="range" min={Math.round(100 * (1 - p.loanMaxLtv))} max={80} value={downPct} onChange={(e) => setDownPct(Number(e.target.value))} className="w-full accent-emerald-400" />
            <p className="text-[11px] text-slate-400 mt-1">Bank checks your credit score ({state.creditScore}) and monthly income/asset cash flow against the EMI before approving.</p>
          </SectionCard>
        )}
        <SectionCard className="space-y-1.5 text-[13px] font-mono-num">
          <Row label="Property Price" val={formatINR(p.buyPrice, true)} />
          <Row label="Down Payment / Cash Price" val={formatINR(finance ? loan.downPayment : p.buyPrice, true)} />
          <Row label="Stamp Duty, Registration & Legal (5.5%)" val={formatINR(loan.closingCosts, true)} />
          {finance && <Row label={`Loan Principal (20 yrs @ 8.75%)`} val={formatINR(loan.principal, true)} />}
          {finance && <Row label="Monthly Home Loan EMI" val={formatINR(loan.emi, true)} color="text-amber-300" />}
          <div className="border-t border-white/10 pt-1.5"><Row label="Upfront Cash Needed" val={formatINR(cashNeed, true)} color="text-emerald-300 font-bold" /></div>
          <Row label="Your Liquid Cash" val={formatINR(state.cash, true)} color={state.cash >= cashNeed ? "text-white" : "text-rose-300"} />
        </SectionCard>
        <button onClick={() => { onAction("BUY_PROPERTY", { id: p.id, finance, downPct }); onClose(); }} className="w-full py-3 rounded-xl bg-emerald-400 text-slate-950 font-extrabold text-[13px]">Sign Deed & Move In</button>
      </div>
    </Modal>
  );
}

function FashionMarket({ state, onAction }: { state: GameState; onAction: ActionFn }) {
  const [brand, setBrand] = useState("All");
  const [cat, setCat] = useState("All");
  const [express, setExpress] = useState(false);
  const brands = ["All", ...Array.from(new Set(FASHION_ITEMS.map((f) => f.brand))).sort((a, b) => a.localeCompare(b))];
  const cats = ["All", ...Array.from(new Set(FASHION_ITEMS.map((f) => f.category)))];
  const list = FASHION_ITEMS.filter((f) => (brand === "All" || f.brand === brand) && (cat === "All" || f.category === cat));

  return (
    <div className="space-y-3 animate-in-up">
      <div className="flex items-center justify-between bg-white/5 rounded-xl p-2.5 text-[13px]">
        <span className="text-slate-300 flex items-center gap-1"><Zap size={12} className="text-amber-300" /> Express Delivery (3× faster)</span>
        <button onClick={() => setExpress(!express)} className={`px-3 py-1 rounded-full text-[12px] font-bold ${express ? "bg-amber-400 text-slate-950" : "bg-slate-800 text-slate-300"}`}>{express ? "ON" : "OFF"}</button>
      </div>
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {brands.map((b) => (
          <button key={b} onClick={() => setBrand(b)} className={`shrink-0 px-3 py-1.5 rounded-lg text-[12px] font-bold border ${brand === b ? "bg-white text-slate-950 border-white" : "bg-white/5 text-slate-300 border-white/10"}`}>{b}</button>
        ))}
      </div>
      <select value={cat} onChange={(e) => setCat(e.target.value)} className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-[13px] text-white">
        {cats.map((c) => <option key={c} value={c}>{c === "All" ? "All Clothing & Accessories" : c}</option>)}
      </select>

      <div className="grid grid-cols-2 gap-2.5">
        {list.map((item) => {
          const ownedQty = state.wardrobe.filter((w) => w.itemId === item.id).length;
          const hrs = express ? Math.max(2, Math.round(item.deliveryHours * 0.3)) : item.deliveryHours;
          const extra = express ? (item.price >= 50000 ? 4999 : 399) : item.price >= 5000 ? 0 : 79;
          return (
            <div key={item.id} className="rounded-2xl bg-[#101a2a] border border-white/10 overflow-hidden flex flex-col">
              <div className="h-32 bg-gradient-to-br from-slate-800/80 to-slate-900 flex items-center justify-center relative">
                <AssetPhoto id={item.id} alt={`${item.brand} ${item.name}`} className="absolute inset-0 w-full h-full" />
                <span className="absolute top-2 left-2 text-[11px] font-black tracking-wider text-white bg-black/45 px-1.5 py-0.5 rounded">{item.brand}</span>
                {ownedQty > 0 && <span className="absolute top-2 right-2 text-[10px] font-bold text-emerald-300 bg-emerald-950/90 px-1.5 py-0.5 rounded">Owned ×{ownedQty}</span>}
              </div>
              <div className="p-2.5 flex-1 flex flex-col justify-between space-y-1.5">
                <div>
                  <p className="text-[12px] font-bold text-white leading-tight line-clamp-2">{item.name}</p>
                  <p className="text-[11px] text-slate-400 mt-1">{item.category} • Style {item.prestige}</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {item.styles.map((s) => <span key={s} className="text-[10px] bg-white/5 text-slate-300 px-1 py-0.5 rounded">{s}</span>)}
                  </div>
                </div>
                <div>
                  <p className="text-[13px] font-extrabold font-mono-num text-amber-300">{formatINR(item.price + extra)}</p>
                  <p className="text-[11px] text-slate-500">Delivery ~{hrs}h</p>
                  <button data-tour="shop-buy" onClick={() => onAction("BUY_FASHION", { itemId: item.id, express })} className="mt-2 w-full py-1.5 rounded-xl bg-amber-400 text-slate-950 text-[12px] font-extrabold">Buy Now</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WardrobeRoom({ state, onAction }: { state: GameState; onAction: ActionFn }) {
  const [presetName, setPresetName] = useState("");
  const [slotFilter, setSlotFilter] = useState("all");
  const style = getPlayerStyleScore(state);
  const itemMap = Object.fromEntries(FASHION_ITEMS.map((i) => [i.id, i]));
  const slots = [
    { id: "top", label: "Top / Shirt" }, { id: "bottom", label: "Bottom" }, { id: "shoes", label: "Shoes / Sneakers" },
    { id: "outerwear", label: "Jacket / Suit" }, { id: "watch", label: "Watch" }, { id: "eyewear", label: "Sunglasses" }, { id: "bag", label: "Bag" },
  ];
  const filteredWardrobe = state.wardrobe.filter((w) => {
    if (slotFilter === "all") return true;
    const it = itemMap[w.itemId];
    return it && it.slot === slotFilter;
  });
  const nowAbs = (state.day - 1) * 1440 + state.minuteOfDay;

  return (
    <div className="space-y-3 animate-in-up">
      {state.deliveries.length > 0 && (
        <SectionCard className="!bg-amber-400/8 !border-amber-400/30">
          <h3 className="text-[13px] font-bold text-amber-200 mb-2">In-Transit Packages ({state.deliveries.length})</h3>
          <div className="space-y-1.5">
            {state.deliveries.map((d) => {
              const hoursLeft = Math.max(0, (d.arriveAtAbsMin - nowAbs) / 60);
              return (
                <div key={d.id} className="flex justify-between text-[12px] bg-black/20 rounded-lg px-2.5 py-1.5">
                  <span className="text-white">{d.label}</span>
                  <span className="text-amber-300 font-mono-num">Arrives in ~{hoursLeft.toFixed(1)}h</span>
                </div>
              );
            })}
          </div>
        </SectionCard>
      )}

      <SectionCard>
        <div className="grid grid-cols-2 gap-3 items-center">
          <div className="rounded-2xl bg-gradient-to-b from-slate-800/80 to-slate-900 flex justify-center items-center py-3 h-52">
            <svg viewBox="-55 -20 110 215" className="h-48 w-auto">
              <AvatarFigure equipped={state.equipped} />
            </svg>
          </div>
          <div className="space-y-2 text-[13px]">
            <Badge tone="purple">{style.dressLabel}</Badge>
            <p className="text-2xl font-black text-white">{style.score}<span className="text-[13px] text-slate-400 font-normal">/100 style</span></p>
            <p className="text-[11px] text-slate-400 leading-relaxed">Your outfit affects how guests read your presence at conferences, galas and dates.</p>
            {style.tags.map((t) => <span key={t} className="inline-block text-[11px] bg-emerald-400/15 text-emerald-300 rounded px-2 py-0.5 mr-1 font-semibold">{t}</span>)}
          </div>
        </div>
      </SectionCard>

      <SectionCard>
        <h3 className="text-[13px] font-bold text-white mb-2">Currently Wearing</h3>
        <div className="space-y-1.5">
          {slots.map((s) => {
            const it = state.equipped[s.id] ? itemMap[state.equipped[s.id]] : null;
            return (
              <div key={s.id} className="flex items-center justify-between bg-white/5 rounded-lg px-2.5 py-1.5 text-[12px]">
                <span className="text-slate-400">{s.label}</span>
                <div className="flex items-center gap-2">
                  <span className="text-white font-semibold">{it ? `${it.brand} ${it.category}` : "None"}</span>
                  {it && !["top", "bottom", "shoes"].includes(s.id) && (
                    <button onClick={() => onAction("EQUIP_FASHION", { slot: s.id })} className="text-[11px] text-rose-300">Remove</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard className="space-y-2">
        <h3 className="text-[13px] font-bold text-white">Outfit Presets & Combinations</h3>
        <div className="flex gap-2">
          <input value={presetName} onChange={(e) => setPresetName(e.target.value)} placeholder="e.g. Investor Gala Suit" className="flex-1 bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-[13px] text-white" />
          <button onClick={() => { onAction("SAVE_OUTFIT", { name: presetName }); setPresetName(""); }} className="px-3 py-2 rounded-xl bg-rose-400 text-slate-950 text-[13px] font-bold">Save Look</button>
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {state.savedOutfits.map((o) => (
            <button key={o.name} onClick={() => onAction("APPLY_OUTFIT", { name: o.name })} className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-[13px] text-white font-semibold">{o.name}</button>
          ))}
        </div>
      </SectionCard>

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        <button onClick={() => setSlotFilter("all")} className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${slotFilter === "all" ? "bg-amber-400 text-slate-950" : "bg-white/5 text-slate-300"}`}>All Owned</button>
        {slots.map((s) => (
          <button key={s.id} onClick={() => setSlotFilter(s.id)} className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${slotFilter === s.id ? "bg-amber-400 text-slate-950" : "bg-white/5 text-slate-300"}`}>{s.label}</button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {filteredWardrobe.map((w, i) => {
          const it = itemMap[w.itemId];
          if (!it) return null;
          const eq = state.equipped[it.slot] === it.id;
          return (
            <div key={`${w.itemId}-${i}`} className={`rounded-xl bg-white/5 border p-2.5 ${eq ? "border-emerald-400" : "border-white/10"}`}>
              <AssetPhoto id={it.id} alt={it.name} className="w-full h-24 rounded-lg mb-2" />
              <p className="text-[11px] font-bold text-white truncate">{it.brand} {it.category}</p>
              <p className="text-[11px] text-slate-400 line-clamp-1">{it.name}</p>
              <button onClick={() => onAction("EQUIP_FASHION", { itemId: it.id })} className={`mt-2 w-full py-1.5 rounded-lg text-[11px] font-bold ${eq ? "bg-emerald-400 text-slate-950" : "bg-white/10 text-white"}`}>{eq ? "Wearing" : "Wear Now"}</button>
            </div>
          );
        })}
      </div>

      {state.homeUpgrades.length > 0 && (
        <SectionCard>
          <p className="text-[13px] font-bold text-white mb-1">Installed Home Amenities ({state.homeUpgrades.length})</p>
          <div className="flex flex-wrap gap-1">
            {state.homeUpgrades.map((h) => {
              const u = HOME_UPGRADES.find((x) => x.id === h.id);
              return <span key={`${h.id}-${h.boughtDay}`} className="text-[11px] bg-emerald-400/10 text-emerald-200 px-2 py-1 rounded-lg">{u?.name}</span>;
            })}
          </div>
        </SectionCard>
      )}
    </div>
  );
}

function TechMarket({ state, onAction }: { state: GameState; onAction: ActionFn }) {
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [express, setExpress] = useState(false);
  const items = ELECTRONICS.filter((e) => typeFilter === "ALL" || (typeFilter === "DESK" ? e.type === "MONITOR" || e.type === "SETUP" : e.type === typeFilter));
  const laptop = ELECTRONICS.find((e) => e.id === state.equippedLaptop);
  const inet = INTERNET_PLANS.find((i) => i.id === state.internetPlan);

  return (
    <div className="space-y-3 animate-in-up">
      <div className="flex gap-1.5">
        {([["ALL", "All"], ["PHONE", "Phones"], ["LAPTOP", "Laptops"], ["DESK", "Monitors & Desks"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTypeFilter(k)} className={`px-3 py-1.5 rounded-xl text-[13px] font-bold ${typeFilter === k ? "bg-sky-400 text-slate-950" : "bg-white/5 text-slate-300"}`}>{l}</button>
        ))}
      </div>
      <SectionCard className="space-y-1 text-[13px]">
        <p className="font-bold text-white">Active Setup & Productivity Multiplier</p>
        <p className="text-slate-300">Phone: {ELECTRONICS.find((e) => e.id === state.equippedPhone)?.name} (changes smartphone skin!)</p>
        <p className="text-slate-300">Laptop: {laptop?.name} (+{laptop?.compute} compute) • Internet: {inet?.name} ({inet?.quality}×)</p>
        <p className="text-emerald-300 font-semibold">Coding gig payout multiplier: {((1 + (laptop?.compute || 8) / 220) * (inet?.quality || 1)).toFixed(2)}×</p>
      </SectionCard>

      <div className="flex items-center justify-between bg-white/5 rounded-xl p-2.5 text-[13px]">
        <span className="text-slate-300">Express courier dispatch</span>
        <button onClick={() => setExpress(!express)} className={`px-3 py-1 rounded-full text-[12px] font-bold ${express ? "bg-amber-400 text-slate-950" : "bg-slate-800 text-slate-300"}`}>{express ? "ON" : "OFF"}</button>
      </div>

      {state.deliveries.filter((d) => d.kind === "ELECTRONIC").length > 0 && (
        <SectionCard className="!bg-sky-400/10 text-[13px] text-sky-100">
          <p className="font-bold mb-1">Electronics On The Way</p>
          {state.deliveries.filter((d) => d.kind === "ELECTRONIC").map((d) => <p key={d.id} className="text-[12px]">• {d.label}</p>)}
        </SectionCard>
      )}

      <div className="space-y-2">
        {items.map((e) => {
          const owned = state.ownedElectronics.includes(e.id);
          const activePhone = state.equippedPhone === e.id;
          const activeLaptop = state.equippedLaptop === e.id;
          const hrs = express ? Math.max(3, Math.round(e.deliveryHours * 0.35)) : e.deliveryHours;
          return (
            <SectionCard key={e.id} className="space-y-2">
              <div className="flex items-start gap-3">
                <AssetPhoto id={e.id} alt={`${e.brand} ${e.name}`} className="w-24 h-20 rounded-xl shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge tone="blue">{e.brand}</Badge>
                    <Badge tone="slate">{e.type}</Badge>
                    {owned && <Badge tone="green">Owned</Badge>}
                  </div>
                  <h3 className="text-[13px] font-bold text-white mt-1">{e.name}</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{e.specs}</p>
                </div>
              </div>
              <div className="flex justify-between text-[12px] text-slate-300">
                <span>Compute score: <b className="text-white">{e.compute}</b> • Prestige <b className="text-white">{e.prestige}</b></span>
                <span className="font-mono-num font-bold text-amber-300">{formatINR(e.price)}</span>
              </div>
              <div className="flex gap-2">
                {e.type === "PHONE" && owned && !activePhone && <button onClick={() => onAction("EQUIP_ELECTRONIC", { itemId: e.id })} className="flex-1 py-2 rounded-xl bg-emerald-400/20 text-emerald-200 text-[13px] font-bold">Use This Phone</button>}
                {e.type === "PHONE" && activePhone && <span className="flex-1 py-2 rounded-xl bg-emerald-400/15 text-emerald-300 text-[13px] font-bold text-center">Active Smartphone</span>}
                {e.type === "LAPTOP" && owned && !activeLaptop && <button onClick={() => onAction("EQUIP_ELECTRONIC", { itemId: e.id })} className="flex-1 py-2 rounded-xl bg-emerald-400/20 text-emerald-200 text-[13px] font-bold">Use As Main Laptop</button>}
                {e.type === "LAPTOP" && activeLaptop && <span className="flex-1 py-2 rounded-xl bg-emerald-400/15 text-emerald-300 text-[13px] font-bold text-center">Main Workstation</span>}
                {e.type !== "PHONE" && e.type !== "LAPTOP" && owned && <span className="flex-1 py-2 rounded-xl bg-emerald-400/15 text-emerald-300 text-[13px] font-bold text-center">Installed in Home Setup</span>}
                {!owned && <button onClick={() => onAction("BUY_ELECTRONIC", { itemId: e.id, express })} className="flex-1 py-2 rounded-xl bg-sky-400 text-slate-950 text-[13px] font-bold">Order • ~{hrs}h Delivery</button>}
              </div>
            </SectionCard>
          );
        })}
      </div>

      <SectionCard className="space-y-2">
        <h3 className="text-[13px] font-bold text-white flex items-center gap-1.5"><Wifi size={14} className="text-cyan-300" /> Internet Connections</h3>
        {INTERNET_PLANS.map((p) => {
          const active = state.internetPlan === p.id;
          return (
            <div key={p.id} className={`rounded-xl p-2.5 border ${active ? "bg-emerald-400/10 border-emerald-400/35" : "bg-white/5 border-white/10"}`}>
              <div className="flex justify-between text-[13px] font-bold text-white"><span>{p.name}</span><span className="text-emerald-300">₹{p.monthly}/mo</span></div>
              <p className="text-[11px] text-slate-400 mt-0.5">{p.desc}</p>
              <p className="text-[11px] text-sky-300 mt-0.5">Setup ₹{p.price.toLocaleString("en-IN")} (from bank) • {p.quality}× connection quality</p>
              {!active && <button onClick={() => onAction("BUY_INTERNET", { id: p.id })} className="mt-1.5 w-full py-1.5 rounded-lg bg-cyan-400 text-slate-950 text-[12px] font-bold">Switch Connection</button>}
            </div>
          );
        })}
      </SectionCard>

      <SectionCard className="space-y-2">
        <h3 className="text-[13px] font-bold text-white flex items-center gap-1.5"><Monitor size={14} className="text-violet-300" /> Professional Trading Software</h3>
        {SOFTWARE_PLANS.map((p) => {
          const active = state.tradingSoftware === p.id;
          return (
            <div key={p.id} className={`rounded-xl p-2.5 border ${active ? "bg-emerald-400/10 border-emerald-400/35" : "bg-white/5 border-white/10"}`}>
              <div className="flex justify-between text-[13px] font-bold text-white"><span>{p.name}</span><span className="text-emerald-300">₹{p.monthly.toLocaleString("en-IN")}/mo</span></div>
              <p className="text-[11px] text-slate-400 mt-0.5">{p.desc}</p>
              {!active && <button onClick={() => onAction("BUY_SOFTWARE", { id: p.id })} className="mt-1.5 w-full py-1.5 rounded-lg bg-violet-400 text-slate-950 text-[12px] font-bold">Subscribe from Bank (Setup {formatINR(p.price, true)})</button>}
            </div>
          );
        })}
      </SectionCard>
    </div>
  );
}

function VehicleMarket({ state, onAction }: { state: GameState; onAction: ActionFn }) {
  const [brand, setBrand] = useState("All");
  const brands = ["All", ...Array.from(new Set(VEHICLES.map((v) => v.brand)))];
  const slots = computeMaxGarageSlots(state);
  const stage = computeStageNumber(state);

  return (
    <div className="space-y-3 animate-in-up">
      <SectionCard>
        <div className="flex items-center justify-between">
          <h3 className="text-[13px] font-bold text-white">Your garage</h3>
          <Badge tone="amber">{state.ownedVehicles.length}/{slots} spaces used</Badge>
        </div>
      </SectionCard>

      {state.ownedVehicles.map((v) => {
        const m = VEHICLE_MAP[v.modelId];
        if (!m) return null;
        const resale = getVehicleResale(v.pricePaid, v.condition, state.day - v.boughtDay);
        return (
          <SectionCard key={v.uid} className="space-y-2 !bg-gradient-to-b from-slate-900 to-[#0f1827]">
            <div className="flex justify-between items-start">
              <div>
                <h4 className="text-sm font-bold text-white">{m.brand} {m.model}</h4>
                <p className="text-[11px] text-slate-400">{m.body} • {v.mileageKm.toLocaleString("en-IN")} km • Condition {v.condition}%</p>
              </div>
              <Badge tone="green">OWNED</Badge>
            </div>
            <div className="relative">
              <AssetPhoto id={m.id} alt={`${m.brand} ${m.model}`} className="w-full h-48 rounded-xl" />
              <div className="absolute bottom-2 right-2 w-24 rounded-lg bg-slate-950/80 px-1.5 pt-1 pb-0.5 text-center"><CarSvg color={v.paint} body={m.body} /><span className="text-[10px] text-slate-300">Your paint</span></div>
            </div>
            <p className="text-[11px] text-slate-300"><b>Interior:</b> {v.interior}</p>
            <div className="text-[11px] text-slate-400 font-mono-num">Monthly upkeep, fuel & insurance: ~{formatINR(m.maintenanceMonthly + m.fuelMonthly + (v.pricePaid * m.insuranceAnnualPct) / 100 / 12, true)} • Resale value: {formatINR(resale, true)}</div>
            <div className="flex gap-1.5 flex-wrap items-center">
              {PAINT_COLORS.map((p) => (
                <button key={p.hex} title={`Repaint ${p.name} (₹1.85L)`} onClick={() => onAction("CUSTOMIZE_VEHICLE", { uid: v.uid, paint: p.hex })} style={{ backgroundColor: p.hex }} className={`w-6 h-6 rounded-full border-2 ${v.paint === p.hex ? "border-white scale-110" : "border-white/25"}`} />
              ))}
              <span className="text-[11px] text-slate-400 w-full">Tap swatch for bespoke wrap/paint (₹1.85L) • Ownership history logged</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => onAction("DRIVE_VEHICLE", { uid: v.uid })} className="py-2 rounded-xl bg-emerald-400 text-slate-950 text-[13px] font-bold">Take a Drive</button>
              <button onClick={() => onAction("SELL_VEHICLE", { uid: v.uid })} className="py-2 rounded-xl bg-white/10 text-amber-200 text-[13px] font-bold">Sell for {formatINR(resale, true)}</button>
            </div>
            <details className="text-[11px] text-slate-400">
              <summary className="cursor-pointer text-sky-300">Ownership History ({v.history.length})</summary>
              <div className="mt-1 space-y-1 pl-2">{v.history.map((h, i) => <p key={i}>• {h}</p>)}</div>
            </details>
          </SectionCard>
        );
      })}

      <h3 className="text-[13px] font-bold text-slate-300 pt-1">Cars for sale</h3>
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {brands.map((b) => (
          <button key={b} onClick={() => setBrand(b)} className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${brand === b ? "bg-red-500 text-white" : "bg-white/5 text-slate-300"}`}>{b}</button>
        ))}
      </div>

      {VEHICLES.filter((v) => brand === "All" || v.brand === brand).map((m) => (
        <ShowroomCard key={m.id} m={m} state={state} stage={stage} onAction={onAction} />
      ))}
    </div>
  );
}

function ShowroomCard({ m, state, stage, onAction }: { m: (typeof VEHICLES)[number]; state: GameState; stage: number; onAction: ActionFn }) {
  const [paint, setPaint] = useState(m.color);
  const locked = stage < m.stageReq;
  const monthlyCarry = m.maintenanceMonthly + m.fuelMonthly + (m.price * m.insuranceAnnualPct) / 100 / 12;
  return (
    <SectionCard className="space-y-2">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-[11px] font-bold text-red-300 tracking-wider uppercase">{m.brand}</p>
          <h3 className="text-sm font-bold text-white">{m.model}</h3>
          <p className="text-[11px] text-slate-400">{m.body}</p>
        </div>
        <p className="text-sm font-extrabold font-mono-num text-emerald-300">{formatINR(m.price, true)}</p>
      </div>
      <div className="relative">
        <AssetPhoto id={m.id} alt={`${m.brand} ${m.model}`} className={`w-full h-48 rounded-xl ${locked ? "grayscale brightness-75" : ""}`} />
        <div className="absolute bottom-2 right-2 w-24 rounded-lg bg-slate-950/80 px-1.5 pt-1 pb-0.5 text-center"><CarSvg color={paint} body={m.body} /><span className="text-[10px] text-slate-300">Paint choice</span></div>
      </div>
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5 items-center">
          <span className="text-[11px] text-slate-400 mr-1">Paint</span>
          {[m.color, ...PAINT_COLORS.slice(0, 5).map((p) => p.hex)].filter((v, i, arr) => arr.indexOf(v) === i).map((hex) => (
            <button key={hex} onClick={() => setPaint(hex)} style={{ backgroundColor: hex }} className={`w-5 h-5 rounded-full border ${paint === hex ? "border-white" : "border-white/20"}`} />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-4 text-center gap-1 text-[11px]">
        <div className="bg-white/5 rounded p-1.5"><p className="text-slate-500">Power</p><p className="font-bold text-white">{m.hp} hp</p></div>
        <div className="bg-white/5 rounded p-1.5"><p className="text-slate-500">0–100</p><p className="font-bold text-emerald-300">{m.zeroTo100}s</p></div>
        <div className="bg-white/5 rounded p-1.5"><p className="text-slate-500">Top Speed</p><p className="font-bold text-white">{m.topSpeed}</p></div>
        <div className="bg-white/5 rounded p-1.5"><p className="text-slate-500">{m.fuelType === "Electric" ? "Range" : "Range"}</p><p className="font-bold text-sky-300">{m.rangeKm}km</p></div>
      </div>
      <details className="text-[13px]"><summary className="text-sky-300 cursor-pointer py-1">Running costs and interior</summary><div className="space-y-2 pt-1">
      <p className="text-[11px] text-slate-300 leading-snug"><b>Interior & Comfort:</b> {m.interior}</p>
      <div className="text-[11px] text-slate-400 space-y-0.5 bg-white/5 rounded-lg p-2">
        <p className="flex items-center gap-1"><ShieldCheck size={11} /> Maintenance {formatINR(m.maintenanceMonthly, true)}/mo • Fuel/charge {formatINR(m.fuelMonthly, true)}/mo • Insurance {m.insuranceAnnualPct}%/yr</p>
        <p className="font-semibold text-amber-200">Total monthly carrying cost ~{formatINR(monthlyCarry, true)} (fuel, charging, service & insurance)</p>
      </div>
      </div></details>
      <button onClick={() => onAction("BUY_VEHICLE", { modelId: m.id, paint })} className={`w-full py-2.5 rounded-xl text-[13px] font-extrabold ${locked ? "bg-white/10 text-slate-400" : "bg-red-500 text-white"}`}>
        {locked ? `Unlocks Stage ${m.stageReq} Showroom Allocation` : `Buy ${m.brand} ${m.model}`}
      </button>
    </SectionCard>
  );
}

function Row({ label, val, color = "text-white" }: { label: string; val: string; color?: string }) {
  return <div className="flex justify-between"><span className="text-slate-400 font-sans text-[12px]">{label}</span><span className={color}>{val}</span></div>;
}

void Heart; void CheckCircle2;

"use client";

import React, { useState } from "react";
import type { GameState } from "@/game/types";
import { computeNetWorth, formatINR } from "@/game/utils";
import { PROPERTY_MAP } from "@/game/data/lifestyle";
import { LUXURY_SERVICES } from "@/game/engine/thrills";
import { SectionCard } from "./ui";

type ActionFn = (type: string, extra?: Record<string, any>) => void;

export function ThrillsCard({ state, onAction }: { state: GameState; onAction: ActionFn }) {
  const [optSym, setOptSym] = useState("RELIANCE");
  const [optAmt, setOptAmt] = useState("2000");
  const t = state.thrills;
  const nw = computeNetWorth(state);

  const board = [
    ...t.rivals.map((r) => ({ id: r.id, name: r.name, sub: r.city, nw: r.netWorth, isPlayer: false })),
    { id: "player", name: `${state.playerName} (You)`, sub: state.currentCity, nw, isPlayer: true },
  ].sort((a, b) => b.nw - a.nw);
  const rank = board.findIndex((x) => x.isPlayer) + 1;

  return (
    <>
      {/* Live Flash Event Dilemma */}
      {t.activeEvent && (
        <SectionCard className="space-y-2 border-amber-400/50 bg-amber-500/10">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">Flash Event • Act Now</p>
          <h4 className="text-[14px] font-black text-white">{t.activeEvent.title}</h4>
          <p className="text-[12px] text-slate-200 leading-relaxed">{t.activeEvent.body}</p>
          <div className="grid grid-cols-1 gap-1.5">
            <button onClick={() => onAction("FLASH_CHOICE", { choice: "A" })} className="py-2 rounded-xl bg-amber-400 text-slate-950 text-[12px] font-extrabold">
              {t.activeEvent.optionA.label}
            </button>
            <button onClick={() => onAction("FLASH_CHOICE", { choice: "B" })} className="py-2 rounded-xl bg-white/10 text-slate-200 text-[12px] font-bold">
              {t.activeEvent.optionB.label}
            </button>
          </div>
        </SectionCard>
      )}

      {/* IPO Lottery */}
      <SectionCard className="space-y-2">
        <h4 className="text-[13px] font-bold text-white">IPO Bidding Lottery (Bank)</h4>
        {t.ipos.slice(0, 2).map((ipo) => (
          <div key={ipo.id} className="rounded-xl bg-white/5 p-2.5 space-y-1.5">
            <div className="flex justify-between text-[12px]">
              <span className="font-bold text-white">{ipo.name}</span>
              <span className="text-slate-400">{ipo.status === "OPEN" ? `Lists Day ${ipo.listDay}` : `${ipo.resultPct ?? 0 >= 0 ? "+" : ""}${ipo.resultPct ?? 0}%`}</span>
            </div>
            <p className="text-[11px] text-slate-400">{ipo.sector} • Lot {formatINR(ipo.lotPrice)} • Applied: {ipo.lotsApplied}/5</p>
            {ipo.status === "OPEN" && ipo.lotsApplied < 5 && (
              <button onClick={() => onAction("IPO_APPLY", { ipoId: ipo.id, lots: 1 })} className="w-full py-1.5 rounded-lg bg-emerald-400 text-slate-950 text-[12px] font-bold">
                Apply 1 Lot ({formatINR(ipo.lotPrice)})
              </button>
            )}
          </div>
        ))}
      </SectionCard>

      {/* High-Stakes Options (Calls & Puts) */}
      <SectionCard className="space-y-2">
        <h4 className="text-[13px] font-bold text-white">Quick Options (2-Day Call / Put)</h4>
        <div className="flex gap-2">
          <select value={optSym} onChange={(e) => setOptSym(e.target.value)} className="flex-1 bg-slate-900 border border-white/15 rounded-lg px-2 py-2 text-[12px] text-white">
            {["RELIANCE", "TCS", "HDFCBANK", "NVDA", "BTC", "ETH"].map((sym) => (
              <option key={sym} value={sym}>{sym}</option>
            ))}
          </select>
          <input inputMode="numeric" value={optAmt} onChange={(e) => setOptAmt(e.target.value.replace(/\D/g, ""))} className="w-24 bg-slate-900 border border-white/15 rounded-lg px-2 py-2 text-[12px] text-white font-mono-num" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => onAction("OPTION_BUY", { symbol: optSym, side: "CALL", premium: Number(optAmt) })} className="py-2 rounded-xl bg-emerald-400 text-slate-950 text-[12px] font-bold">CALL (Up)</button>
          <button onClick={() => onAction("OPTION_BUY", { symbol: optSym, side: "PUT", premium: Number(optAmt) })} className="py-2 rounded-xl bg-rose-400 text-slate-950 text-[12px] font-bold">PUT (Down)</button>
        </div>
        {t.options.slice(0, 3).map((o) => (
          <div key={o.id} className="flex justify-between text-[11px] bg-white/5 rounded-lg px-2.5 py-1.5 text-slate-300">
            <span>{o.symbol} {o.side} • {formatINR(o.premium)}</span>
            <span className={o.status === "OPEN" ? "text-amber-300 font-bold" : (o.payout ?? 0) > 0 ? "text-emerald-300 font-bold" : "text-rose-300 font-bold"}>
              {o.status === "OPEN" ? `Exp Day ${o.expireDay}` : (o.payout ?? 0) > 0 ? `Won ${formatINR(o.payout ?? 0)}` : "Expired"}
            </span>
          </div>
        ))}
      </SectionCard>

      {/* Street Auction Wars */}
      {t.auction && t.auction.status === "OPEN" && (
        <SectionCard className="space-y-2">
          <div className="flex justify-between items-center">
            <h4 className="text-[13px] font-bold text-white">Live Auction</h4>
            <span className="text-[11px] text-amber-300 font-bold">Ends Day {t.auction.endDay}</span>
          </div>
          <p className="text-[12px] text-slate-200 font-semibold">{t.auction.name} <span className="text-slate-400">({t.auction.category})</span></p>
          <p className="text-[11px] text-slate-400">Current bid: <b className="text-white">{formatINR(t.auction.currentBid)}</b>{t.auction.playerBid > 0 ? ` • Your bid: ${formatINR(t.auction.playerBid)}` : ""}</p>
          <button onClick={() => onAction("AUCTION_BID", { bid: Math.round(t.auction!.currentBid * 1.1) })} className="w-full py-2 rounded-xl bg-amber-400 text-slate-950 text-[12px] font-bold">
            Outbid ({formatINR(Math.round(t.auction.currentBid * 1.1))})
          </button>
          {t.ownedCollectibles.length > 0 && (
            <p className="text-[11px] text-emerald-300">Owned collectibles: {t.ownedCollectibles.length} (adds to net worth)</p>
          )}
        </SectionCard>
      )}

      {/* Family (Maa) & Charity (80G) */}
      <SectionCard className="space-y-2">
        <h4 className="text-[13px] font-bold text-white">Family & Charity (from Bank)</h4>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => onAction("SEND_MAA", { amount: 2500 })} className="py-2 rounded-xl bg-pink-400/20 border border-pink-400/35 text-pink-100 text-[12px] font-bold">Send ₹2,500 to Maa</button>
          <button onClick={() => onAction("SEND_MAA", { amount: 10000 })} className="py-2 rounded-xl bg-amber-400/20 border border-amber-400/35 text-amber-100 text-[12px] font-bold">Festive Gift ₹10K</button>
        </div>
        <button onClick={() => onAction("CHARITY_DONATE", { amount: 5000 })} className="w-full py-2 rounded-xl bg-emerald-400/20 border border-emerald-400/35 text-emerald-100 text-[12px] font-bold">Charity ₹5,000 (80G Tax Break)</button>
        <div className="flex justify-between text-[11px] text-slate-400">
          <span>Sent to Maa: {formatINR(t.maaSentTotal)}</span>
          <span>80G Donated: {formatINR(t.charityTotal)}</span>
        </div>
      </SectionCard>

      {/* Company Boardroom Decisions */}
      {state.businesses.length > 0 && (
        <SectionCard className="space-y-2">
          <h4 className="text-[13px] font-bold text-white">Boardroom Decisions • {state.businesses[0].name}</h4>
          <div className="grid grid-cols-2 gap-1.5">
            <button onClick={() => onAction("BOARDROOM_DECISION", { choice: "SERIES_A" })} className="py-2 rounded-xl bg-violet-400 text-slate-950 text-[11px] font-bold">Raise Series A</button>
            <button onClick={() => onAction("BOARDROOM_DECISION", { choice: "DUBAI" })} className="py-2 rounded-xl bg-sky-400 text-slate-950 text-[11px] font-bold">Expand Dubai</button>
            <button onClick={() => onAction("BOARDROOM_DECISION", { choice: "PRODUCT" })} className="py-2 rounded-xl bg-emerald-400 text-slate-950 text-[11px] font-bold">New Product</button>
            <button onClick={() => onAction("BOARDROOM_DECISION", { choice: "COST" })} className="py-2 rounded-xl bg-white/10 text-slate-200 text-[11px] font-bold">Cut Burn</button>
          </div>
        </SectionCard>
      )}

      {/* Real Estate Portfolio Analytics */}
      {state.ownedProperties.some((p) => p.mode === "BUY") && (
        <SectionCard className="space-y-2">
          <h4 className="text-[13px] font-bold text-white">Real Estate Analytics</h4>
          {state.ownedProperties.filter((p) => p.mode === "BUY").map((op) => {
            const def = PROPERTY_MAP[op.id];
            if (!def) return null;
            const curVal = Math.round(def.buyPrice * (1 + Math.min(1.2, (state.day - op.acquiredDay) * 0.00032)));
            const netSell = curVal - op.loanPrincipal - Math.round(curVal * 0.02);
            const yieldPct = def.buyPrice > 0 ? (((op.monthlyRent || 0) * 12) / def.buyPrice) * 100 : 0;
            return (
              <div key={op.id} className="rounded-xl bg-white/5 p-2.5 text-[11px] space-y-1">
                <div className="flex justify-between text-white font-bold"><span>{def.name}</span><span>{formatINR(curVal, true)}</span></div>
                <div className="flex justify-between text-slate-400">
                  <span>Loan: {formatINR(op.loanPrincipal, true)} • Yield: {yieldPct.toFixed(1)}%</span>
                  <span className="text-emerald-300">Net Sell: {formatINR(netSell, true)}</span>
                </div>
              </div>
            );
          })}
        </SectionCard>
      )}

      {/* Luxury Concierge Services (Feel Rich) */}
      <SectionCard className="space-y-2 border-amber-400/25 bg-gradient-to-br from-slate-900 to-amber-950/25">
        <div className="flex items-center justify-between">
          <h4 className="text-[13px] font-bold text-amber-200">Luxury Concierge (Bank)</h4>
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">VIP</span>
        </div>
        <div className="space-y-1.5">
          {LUXURY_SERVICES.map((svc) => (
            <button
              key={svc.id}
              onClick={() => onAction("LUXURY_SERVICE", { serviceId: svc.id })}
              className="w-full flex items-center justify-between gap-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-2 text-left transition"
            >
              <div className="min-w-0">
                <p className="text-[12px] font-bold text-white truncate">{svc.name}</p>
                <p className="text-[10px] text-slate-400">{svc.desc}</p>
              </div>
              <span className="text-[11px] font-extrabold font-mono-num text-amber-300 shrink-0">{formatINR(svc.cost, true)}</span>
            </button>
          ))}
        </div>
      </SectionCard>

      {/* Rival Billionaire Leaderboard */}
      <SectionCard className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-[13px] font-bold text-white">Rival Leaderboard</h4>
          <span className="text-[11px] font-bold text-amber-300">Rank #{rank}</span>
        </div>
        <div className="space-y-1">
          {board.map((row, idx) => (
            <div key={row.id} className={`flex justify-between text-[12px] px-2.5 py-1.5 rounded-lg ${row.isPlayer ? "bg-emerald-400/20 border border-emerald-400/40 text-emerald-200 font-bold" : "bg-white/5 text-slate-300"}`}>
              <span className="truncate">#{idx + 1} {row.name} <span className="text-[10px] text-slate-500">({row.sub})</span></span>
              <span className="font-mono-num shrink-0">{formatINR(row.nw, true)}</span>
            </div>
          ))}
        </div>
      </SectionCard>
    </>
  );
}

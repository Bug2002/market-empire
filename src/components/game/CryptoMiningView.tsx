"use client";

import React, { useMemo, useState } from "react";
import { Pickaxe, Zap, Wind, Wrench, Thermometer, Coins, Server, Play, Square, Landmark, Users, ExternalLink } from "lucide-react";
import type { GameState } from "@/game/types";
import { MINING_RIGS, MINING_RIG_MAP, MINING_FACILITIES } from "@/game/data/ventures";
import { CRYPTO_MAP } from "@/game/data/market";
import {
  estimateDailyMiningEconomics, BTC_NETWORK_THS, LTC_NETWORK_GHS, DOGE_NETWORK_GHS, DOGE_DAILY_SUBSIDY, getDOGEPriceInr,
} from "@/game/engine/miningBusiness";
import { formatINR, getPositionKey, getRigResale } from "@/game/utils";
import { rigPhoto } from "@/game/data/photos";
import { AssetPhoto } from "./AssetPhoto";
import { Badge, Fold, Meter, SectionCard } from "./ui";

type ActionFn = (type: string, extra?: Record<string, any>) => void;

function singleRigEstimate(state: GameState, modelId: string) {
  const def = MINING_RIG_MAP[modelId];
  if (!def) return { rev: 0, powerCost: 0, maint: 0, net: 0, btcPerDay: 0 };
  const powerKw = def.powerW / 1000;
  const powerCost = powerKw * 24 * state.mining.electricityRate;
  const maint = def.price * 0.00025;
  let rev = 0;
  let btcPerDay = 0;
  if (def.coin === "BTC") {
    const share = def.hashrateTh / (BTC_NETWORK_THS * state.mining.networkDifficultyBtc);
    btcPerDay = share * (144 * state.mining.btcBlockReward + 144 * 0.32) * 0.985;
    rev = btcPerDay * state.cryptos.BTC.price;
  } else {
    const ltcShare = def.hashrateTh / (LTC_NETWORK_GHS * state.mining.networkDifficultyBtc);
    const ltcInr = ltcShare * (576 * 6.25) * state.cryptos.LTC.price;
    const dogeInr = (def.hashrateTh / (DOGE_NETWORK_GHS * state.mining.networkDifficultyBtc)) * DOGE_DAILY_SUBSIDY * getDOGEPriceInr(state);
    rev = (ltcInr + dogeInr) * 0.99;
  }
  return { rev, powerCost, maint, net: rev - powerCost - maint, btcPerDay };
}

export default function CryptoMiningView({
  state,
  onAction,
  onOpenCrypto,
}: {
  state: GameState;
  onAction: ActionFn;
  onOpenCrypto: (symbol?: string) => void;
}) {
  const [tab, setTab] = useState<"profit" | "hardware" | "rigs" | "staking">("profit");
  const [tierFilter, setTierFilter] = useState("All");
  const [qtyStr, setQtyStr] = useState("1");
  const [stakeAmts, setStakeAmts] = useState<Record<string, string>>({ ETH: "", SOL: "" });
  const [powerAdd, setPowerAdd] = useState("10");
  const [coolAdd, setCoolAdd] = useState("10");

  const econ = useMemo(() => estimateDailyMiningEconomics(state), [state]);
  const m = state.mining;
  const fac = MINING_FACILITIES[m.facilityLevel];
  const nextFac = m.facilityLevel < 4 ? MINING_FACILITIES[m.facilityLevel + 1] : null;
  const usedPower = m.rigs.reduce((s, r) => s + MINING_RIG_MAP[r.modelId].powerW / 1000, 0);
  const coolingDemand = m.rigs.reduce((s, r) => s + MINING_RIG_MAP[r.modelId].coolingNeedKw, 0);
  const avgTemp = m.rigs.length ? m.rigs.reduce((s, r) => s + r.tempC, 0) / m.rigs.length : 28;

  const tariffs = [
    { id: "residential", name: "Residential Grid", base: "₹8.5/kWh", desc: "Default home meter — thin mining margins.", minLevel: 0 },
    { id: "commercial", name: "Commercial Industrial", base: "₹6.9/kWh", desc: "Requires Level 1 Mining Room. Better base margin.", minLevel: 1 },
    { id: "solar", name: "Solar Rooftop PPA", base: "₹5.2/kWh", desc: "₹2.5L solar connection fee — cleaner cheap power.", minLevel: 1 },
    { id: "bulk", name: "Bulk Renewable PPA", base: "₹4.15/kWh", desc: "Level 3 industrial facility & ₹8.5L PPA deposit. Lowest cost.", minLevel: 3 },
  ];

  return (
    <div className="space-y-3 pb-4">
      <div className="grid grid-cols-4 gap-1 bg-[#0c1422] p-1 rounded-2xl border border-white/10">
        {[
          { id: "profit", label: "Profit" },
          { id: "hardware", label: "Buy" },
          { id: "rigs", label: "Machines" },
          { id: "staking", label: "Staking" },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id as any)} className={`py-2.5 rounded-xl text-[12px] font-bold ${tab === t.id ? "bg-orange-400 text-slate-950" : "text-slate-300"}`}>{t.label}</button>
        ))}
      </div>

      {tab === "profit" && (
        <div className="space-y-3 animate-in-up">
          <div className={`rounded-2xl p-4 border ${econ.profitDailyInr >= 0 ? "bg-emerald-500/10 border-emerald-400/35" : "bg-rose-500/10 border-rose-500/30"}`}>
            <p className="text-[13px] text-slate-300">Daily mining profit</p>
            <div className="flex items-end justify-between mt-1">
              <p className={`text-2xl font-extrabold font-mono-num ${econ.profitDailyInr >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{econ.profitDailyInr >= 0 ? "+" : ""}{formatINR(econ.profitDailyInr)}/day</p>
              <div className="text-right"><p className="text-[11px] text-slate-400">Est. Monthly</p><p className={`text-sm font-bold font-mono-num ${econ.profitMonthlyInr >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{formatINR(econ.profitMonthlyInr, true)}</p></div>
            </div>
          </div>

          {m.rigs.length === 0 ? (
            <SectionCard className="text-center space-y-3 py-5">
              <Server size={32} className="text-orange-300 mx-auto" />
              <h3 className="text-sm font-bold text-white">No machines yet</h3>
              <p className="text-[13px] text-slate-400 leading-relaxed">A first machine costs about ₹1.65 lakh. Check its daily profit before you buy, because electricity can cost more than it earns.</p>
              <button onClick={() => setTab("hardware")} className="px-4 py-2.5 rounded-xl bg-orange-400 text-slate-950 font-bold text-[13px]">See machines</button>
            </SectionCard>
          ) : (
            <SectionCard>
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-[13px] font-bold text-white">Live Fleet Health</h3>
                <div className="flex gap-2">
                  <button onClick={() => onAction("TOGGLE_RIG", { all: true, turnOn: true })} className="text-[11px] px-2 py-1 rounded bg-emerald-400/15 text-emerald-300 font-bold">Start All</button>
                  <button onClick={() => onAction("TOGGLE_RIG", { all: true, turnOn: false })} className="text-[11px] px-2 py-1 rounded bg-white/10 text-slate-200 font-bold">Stop All</button>
                </div>
              </div>
              <div className="space-y-1.5 text-[12px]">
                {m.rigs.slice(0, 8).map((r) => {
                  const def = MINING_RIG_MAP[r.modelId];
                  return (
                    <div key={r.uid} className="flex items-center justify-between bg-white/5 rounded-lg px-2.5 py-2">
                      <span className="font-semibold text-white">{def.name}</span>
                      <div className="flex items-center gap-2">
                        <span className={`font-mono-num ${r.tempC > 85 ? "text-rose-400 font-bold" : r.tempC > 78 ? "text-amber-300" : "text-emerald-300"}`}>{r.tempC.toFixed(0)}°C</span>
                        <Badge tone={r.running ? "green" : "slate"}>{r.running ? "ON" : "OFF"}</Badge>
                      </div>
                    </div>
                  );
                })}
                {m.rigs.length > 8 && <p className="text-[11px] text-slate-500 text-center">+{m.rigs.length - 8} more rigs in Facility tab</p>}
              </div>
            </SectionCard>
          )}
          {m.rigs.length > 0 && <Fold title="Income and cost details">
          <SectionCard>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[13px] font-bold text-white">Revenue = Rewards + Tx Fees</h3>
              <span className="text-[11px] text-slate-400">Difficulty Index {m.networkDifficultyBtc.toFixed(3)}×</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[13px]">
              <div className="rounded-xl bg-orange-500/10 border border-orange-400/20 p-2.5">
                <p className="text-[11px] text-orange-200 font-bold">Bitcoin (SHA-256)</p>
                <p className="text-sm font-bold text-white font-mono-num mt-1">{formatINR(econ.btcGrossRevenueInr)}/d</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{econ.btcRewardDaily.toFixed(6)} BTC/day (net of 1.5% pool fee)</p>
              </div>
              <div className="rounded-xl bg-slate-400/10 border border-slate-400/20 p-2.5">
                <p className="text-[11px] text-slate-200 font-bold">Scrypt (LTC + Merged DOGE)</p>
                <p className="text-sm font-bold text-white font-mono-num mt-1">{formatINR(econ.ltcGrossRevenueInr)}/d</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{econ.ltcDailyCoins.toFixed(3)} LTC-eq/day pool payout (1% pool fee)</p>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
              Why do Scrypt L7 machines profit mainly from DOGE? Litecoin block subsidy is 6.25 LTC (~2.5-min blocks), and Scrypt miners also earn Dogecoin rewards simultaneously via <b>AuxPoW merged mining</b> — real Antminer L7 pools auto-convert merged rewards into daily payouts!
            </p>
          </SectionCard>

          <SectionCard className="space-y-2">
            <h3 className="text-[13px] font-bold text-white">Bitcoin Halving Cycle & Block Rewards</h3>
            <div className="flex justify-between text-[13px]"><span className="text-slate-400">Current block subsidy</span><span className="font-bold text-orange-300">{m.btcBlockReward} BTC (~10-min block time)</span></div>
            <Meter value={m.btcHalvingProgress} max={1} color="#f7931a" />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Next halving in ~{Math.max(0, Math.round((1 - m.btcHalvingProgress) * 1458))} game days</span>
              <span>Halving cuts BTC subsidy by 50%!</span>
            </div>
            <p className="text-[12px] text-slate-400">Mined rewards {m.autoSellBtc ? "are auto-sold by the pool into INR cash" : "accumulate as BTC in your crypto portfolio"}.</p>
            <button onClick={() => onAction("TOGGLE_AUTO_SELL_BTC")} className="w-full py-2 rounded-xl bg-white/10 text-[13px] font-bold text-white">
              Auto-Sell BTC to INR: <span className={m.autoSellBtc ? "text-emerald-300" : "text-amber-300"}>{m.autoSellBtc ? "ON" : "OFF (HODL BTC)"}</span>
            </button>
          </SectionCard>

          <SectionCard className="space-y-2">
            <div className="flex justify-between text-[13px]"><span className="text-slate-300">Running Rigs</span><span className="font-bold text-white">{m.rigs.filter((r) => r.running).length} / {m.rigs.length}</span></div>
            <div className="flex justify-between text-[13px]"><span className="text-slate-300">Live Power Draw</span><span className="font-mono-num text-amber-300">{econ.powerKw.toFixed(1)} kW @ ₹{m.electricityRate.toFixed(2)}/kWh</span></div>
            <div className="flex justify-between text-[13px]"><span className="text-slate-300">Electricity Bill (Daily Est.)</span><span className="font-mono-num text-rose-300">−{formatINR(econ.electricityDailyInr)}</span></div>
            <div className="flex justify-between text-[13px]"><span className="text-slate-300">Technicians ({m.technicians}) & Land/Rent</span><span className="font-mono-num text-slate-200">{formatINR(econ.technicianSalaryDaily)}/d staff • {formatINR(econ.facilityRentDaily, true)}/d rent</span></div>
            <div className="flex justify-between text-[13px]"><span className="text-slate-300">Lifetime BTC / LTC-eq Mined</span><span className="font-mono-num text-emerald-300">{m.totalBtcMined.toFixed(4)} BTC</span></div>
          </SectionCard>

          </Fold>}
        </div>
      )}

      {tab === "hardware" && (
        <div className="space-y-3 animate-in-up">
          <div className="flex items-center justify-between bg-white/5 p-2.5 rounded-xl text-[13px]">
            <span className="text-slate-300">Buy Quantity per model</span>
            <div className="flex gap-1">
              {[1, 2, 5].map((q) => (
                <button key={q} onClick={() => setQtyStr(String(q))} className={`px-2.5 py-1 rounded font-bold ${qtyStr === String(q) ? "bg-orange-400 text-slate-950" : "bg-slate-900 text-slate-300"}`}>{q}</button>
              ))}
            </div>
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {["All", "Beginner", "Intermediate", "Professional", "Enterprise"].map((t) => (
              <button key={t} onClick={() => setTierFilter(t)} className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold shrink-0 ${tierFilter === t ? "bg-orange-400 text-slate-950" : "bg-white/5 text-slate-300"}`}>{t}</button>
            ))}
          </div>

          {MINING_RIGS.filter((d) => tierFilter === "All" || d.tier === tierFilter).map((def) => {
            const est = singleRigEstimate(state, def.id);
            return (
              <SectionCard key={def.id} className="space-y-2.5">
                <AssetPhoto src={rigPhoto(def.id, def.brand)} alt={`${def.brand} mining hardware`} className="w-full h-36 rounded-xl" />
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge tone="amber">{def.brand}</Badge>
                      <Badge tone={def.coin === "BTC" ? "gold" : "slate"}>{def.algorithm} → {def.coin}</Badge>
                    </div>
                    <h3 className="text-sm font-bold text-white mt-1">{def.name}</h3>
                    <p className="text-[11px] text-slate-400">{def.tier} tier • {def.unit} ASIC machine</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-extrabold font-mono-num text-orange-300">{formatINR(def.price)}</p>
                    <p className="text-[11px] text-slate-500">{formatINR(def.price * Number(qtyStr || 1), true)} total</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[11px] text-center">
                  <div className="bg-white/5 rounded-lg p-1.5"><p className="text-slate-500">Hashrate</p><p className="font-bold text-white">{def.hashrateTh} {def.unit}</p></div>
                  <div className="bg-white/5 rounded-lg p-1.5"><p className="text-slate-500">Power Draw</p><p className="font-bold text-amber-200">{(def.powerW / 1000).toFixed(2)} kW</p></div>
                  <div className="bg-white/5 rounded-lg p-1.5"><p className="text-slate-500">Efficiency</p><p className="font-bold text-white">{(def.powerW / def.hashrateTh).toFixed(1)} J/{def.unit.split("/")[1]}</p></div>
                  <div className="bg-white/5 rounded-lg p-1.5"><p className="text-slate-500">Cooling Need</p><p className="font-bold text-cyan-300">{def.coolingNeedKw} kW</p></div>
                  <div className="bg-white/5 rounded-lg p-1.5"><p className="text-slate-500">Noise</p><p className="font-bold text-slate-200">{def.noiseDb} dB</p></div>
                  <div className="bg-white/5 rounded-lg p-1.5"><p className="text-slate-500">Life Rating</p><p className="font-bold text-slate-200">{def.lifespanDays}d use</p></div>
                </div>
                <div className={`rounded-xl p-2.5 text-[12px] font-mono-num space-y-1 ${est.net >= 0 ? "bg-emerald-400/8 border border-emerald-400/20" : "bg-rose-500/10 border border-rose-500/20"}`}>
                  <div className="flex justify-between text-slate-300"><span>Est. Revenue / machine</span><span className="text-emerald-300">+{formatINR(est.rev)}/day</span></div>
                  <div className="flex justify-between text-slate-300"><span>Power @ ₹{state.mining.electricityRate.toFixed(2)}/kWh</span><span className="text-rose-300">−{formatINR(est.powerCost)}/day</span></div>
                  <div className="flex justify-between text-slate-300"><span>Maintenance reserve</span><span className="text-rose-300">−{formatINR(est.maint)}/day</span></div>
                  <div className="flex justify-between font-bold pt-1 border-t border-white/10"><span className="text-white font-sans">Est. Net / machine/day</span><span className={est.net >= 0 ? "text-emerald-300" : "text-rose-300"}>{est.net >= 0 ? "+" : ""}{formatINR(est.net)}/day</span></div>
                  <p className="font-sans text-[11px] text-slate-400">{est.net > 0 ? `Simple payback on machine price ~${Math.round(def.price / est.net)} game days (before difficulty rises or halving!).` : "Unprofitable at your current power tariff & network difficulty — hardware price does not guarantee profit!"}</p>
                </div>
                <button onClick={() => onAction("BUY_RIG", { modelId: def.id, qty: Number(qtyStr || 1) })} className="w-full py-2.5 rounded-xl bg-orange-400 text-slate-950 text-[13px] font-extrabold">Buy {qtyStr || 1}× {def.name}</button>
              </SectionCard>
            );
          })}
        </div>
      )}

      {tab === "rigs" && (
        <div className="space-y-3 animate-in-up">
          <SectionCard className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] text-orange-300 font-bold uppercase">Current Facility Level {m.facilityLevel}</p>
                <h3 className="text-sm font-bold text-white">{econ.fac.name}</h3>
              </div>
              <Badge tone="blue">{m.rigs.length}/{econ.fac.maxRigs} slots</Badge>
            </div>
            <p className="text-[12px] text-slate-400">{econ.fac.desc}</p>
            <Meter value={m.rigs.length} max={econ.fac.maxRigs} color="#fb923c" />
            {nextFac && (
              <div className="bg-white/5 rounded-xl p-3 space-y-2">
                <p className="text-[13px] font-bold text-white">Expand to {nextFac.name} ({nextFac.maxRigs} rigs)</p>
                <p className="text-[11px] text-slate-400">Power {nextFac.powerKwCap} kW • Cooling {nextFac.coolingKwCap} kW • Max rent ₹{nextFac.rentMonthly.toLocaleString("en-IN")}/mo (waived on owned land)</p>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => onAction("UPGRADE_MINING_FACILITY", { mode: "RENT" })} className="py-2 rounded-xl bg-sky-400/20 text-sky-200 text-[13px] font-bold">Rent & Lease ({formatINR(nextFac.cost * 0.18, true)})</button>
                  <button onClick={() => onAction("UPGRADE_MINING_FACILITY", { mode: "BUY" })} className="py-2 rounded-xl bg-orange-400 text-slate-950 text-[13px] font-bold">Buy Facility ({formatINR(nextFac.cost, true)})</button>
                </div>
              </div>
            )}
          </SectionCard>

          <SectionCard className="space-y-3">
            <h3 className="text-[13px] font-bold text-white">Power, Cooling & Land Infrastructure</h3>
            <div>
              <div className="flex justify-between text-[12px] mb-1"><span className="text-slate-400">Electrical Capacity</span><span className="font-mono-num text-white">{usedPower.toFixed(1)} / {m.powerKwCap.toFixed(0)} kW</span></div>
              <Meter value={usedPower} max={m.powerKwCap} color="#f59e0b" />
            </div>
            <div>
              <div className="flex justify-between text-[12px] mb-1"><span className="text-slate-400">Cooling Load vs Capacity</span><span className={`font-mono-num ${coolingDemand > m.coolingKwCap ? "text-rose-300 font-bold" : "text-cyan-300"}`}>{coolingDemand.toFixed(1)} / {m.coolingKwCap.toFixed(0)} kW</span></div>
              <Meter value={coolingDemand} max={m.coolingKwCap} color={coolingDemand > m.coolingKwCap ? "#ff5a72" : "#4cc9f0"} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-slate-900 rounded-xl p-2 space-y-1.5">
                <p className="text-[11px] text-slate-300 flex items-center gap-1"><Zap size={11} className="text-amber-300" /> Expand Power (kW)</p>
                <div className="flex gap-1">
                  <input value={powerAdd} onChange={(e) => setPowerAdd(e.target.value.replace(/[^0-9]/g, ""))} className="w-full bg-slate-800 rounded px-1.5 py-1 text-[13px] text-white text-center" />
                </div>
                <button onClick={() => onAction("EXPAND_POWER_COOLING", { kind: "POWER", kw: Number(powerAdd) })} className="w-full py-1.5 rounded bg-amber-400 text-slate-950 text-[11px] font-bold">{formatINR(Number(powerAdd || 0) * 18500, true)}</button>
              </div>
              <div className="bg-slate-900 rounded-xl p-2 space-y-1.5">
                <p className="text-[11px] text-slate-300 flex items-center gap-1"><Wind size={11} className="text-cyan-300" /> Expand Cooling (kW)</p>
                <input value={coolAdd} onChange={(e) => setCoolAdd(e.target.value.replace(/[^0-9]/g, ""))} className="w-full bg-slate-800 rounded px-1.5 py-1 text-[13px] text-white text-center" />
                <button onClick={() => onAction("EXPAND_POWER_COOLING", { kind: "COOLING", kw: Number(coolAdd) })} className="w-full py-1.5 rounded bg-cyan-400 text-slate-950 text-[11px] font-bold">{formatINR(Number(coolAdd || 0) * 26000, true)}</button>
              </div>
            </div>
            <div className="flex items-center justify-between bg-white/5 rounded-xl p-2.5 text-[13px]">
              <span className="text-slate-200 flex items-center gap-1.5"><Landmark size={13} className="text-emerald-300" /> {m.ownsLand ? "Land Owned (Rent Waived)" : "Buy Industrial Land (₹45L, rent 0)"}</span>
              {!m.ownsLand && <button onClick={() => onAction("MINING_LAND_TECH", { actionKind: "LAND" })} className="px-2.5 py-1 rounded-lg bg-emerald-400 text-slate-950 text-[11px] font-bold">Buy</button>}
            </div>
            <div className="flex items-center justify-between bg-white/5 rounded-xl p-2.5 text-[13px]">
              <span className="text-slate-200 flex items-center gap-1.5"><Users size={13} className="text-cyan-300" /> Technicians: {m.technicians} (₹52K/mo each)</span>
              <button onClick={() => onAction("MINING_LAND_TECH", { actionKind: "TECH" })} className="px-2.5 py-1 rounded-lg bg-cyan-400 text-slate-950 text-[11px] font-bold">+ Hire (₹35K)</button>
            </div>
          </SectionCard>

          <SectionCard>
            <h3 className="text-[13px] font-bold text-white mb-2">Electricity Contracts (Key to Profit)</h3>
            <div className="space-y-1.5">
              {tariffs.map((t) => {
                const active = (t.id === "residential" && m.electricityRate >= 7.6) || (t.id === "commercial" && m.electricityRate > 5.8 && m.electricityRate < 7.4) || (t.id === "solar" && m.electricityRate > 4.5 && m.electricityRate <= 5.8) || (t.id === "bulk" && m.electricityRate <= 4.5);
                return (
                  <div key={t.id} className={`rounded-xl p-2.5 border ${active ? "border-emerald-400/50 bg-emerald-400/10" : "bg-white/5 border-white/10"}`}>
                    <div className="flex justify-between text-[13px] font-bold text-white"><span>{t.name}</span><span className="text-amber-300 font-mono-num">{t.base}</span></div>
                    <p className="text-[11px] text-slate-400 mt-0.5">{t.desc}</p>
                    {!active && <button onClick={() => onAction("CHANGE_TARIFF", { plan: t.id })} className="mt-1.5 text-[11px] font-bold text-cyan-300">Switch Plan →</button>}
                  </div>
                );
              })}
            </div>
          </SectionCard>

          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => onAction("TOGGLE_RIG", { all: true, turnOn: true })} className="py-2.5 rounded-xl bg-emerald-400 text-slate-950 text-[13px] font-bold flex items-center justify-center gap-1"><Play size={12} /> Run All Rigs</button>
            <button onClick={() => onAction("TOGGLE_RIG", { all: true, turnOn: false })} className="py-2.5 rounded-xl bg-white/10 text-white text-[13px] font-bold flex items-center justify-center gap-1"><Square size={12} /> Shut Down All</button>
            <button onClick={() => onAction("MAINTAIN_RIGS", { all: true })} className="col-span-2 py-2.5 rounded-xl bg-sky-400/15 text-sky-200 text-[13px] font-bold flex items-center justify-center gap-1.5"><Wrench size={13} /> Full Fleet Maintenance & Thermal Service</button>
          </div>

          <div className="space-y-2">
            {m.rigs.map((r) => {
              const def = MINING_RIG_MAP[r.modelId];
              const resale = Math.round(getRigResale(r.costPaid, r.condition, r.ageDays));
              return (
                <SectionCard key={r.uid} className="space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-[13px] font-bold text-white">{def.name} <span className="text-[11px] text-slate-500 font-normal">#{r.uid.slice(-4)}</span></p>
                      <p className="text-[11px] text-slate-400">{def.hashrateTh} {def.unit} • {def.powerW}W • Age {r.ageDays.toFixed(0)}d</p>
                    </div>
                    <Badge tone={r.running ? "green" : "slate"}>{r.running ? "MINING" : "OFFLINE"}</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <p className="text-[11px] text-slate-400 mb-1">Condition {r.condition.toFixed(0)}%</p>
                      <Meter value={r.condition} color={r.condition > 40 ? "#12d992" : "#ff5a72"} />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] mb-1"><span className="text-slate-400 flex items-center gap-0.5"><Thermometer size={10} /> Temp</span><span className={r.tempC > 85 ? "text-rose-400 font-bold" : r.tempC > 78 ? "text-amber-300" : "text-emerald-300"}>{r.tempC.toFixed(1)}°C</span></div>
                      <Meter value={Math.min(100, (r.tempC / 100) * 100)} color={r.tempC > 85 ? "#ff5a72" : r.tempC > 78 ? "#f4b844" : "#38bdf8"} />
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Resale value: {formatINR(resale, true)}</span>
                    <div className="flex gap-1.5">
                      <button onClick={() => onAction("TOGGLE_RIG", { uid: r.uid, turnOn: !r.running })} className="px-2 py-1 rounded bg-white/10 text-white">{r.running ? "Stop" : "Start"}</button>
                      <button onClick={() => onAction("MAINTAIN_RIGS", { uid: r.uid })} className="px-2 py-1 rounded bg-sky-400/15 text-sky-200">Service</button>
                      <button onClick={() => onAction("SELL_RIG", { uid: r.uid })} className="px-2 py-1 rounded bg-amber-400/15 text-amber-200">Sell</button>
                    </div>
                  </div>
                </SectionCard>
              );
            })}
          </div>
        </div>
      )}

      {tab === "staking" && (
        <div className="space-y-3 animate-in-up">
          <div className="rounded-2xl bg-purple-500/10 border border-purple-400/30 p-3.5 text-[13px] text-purple-100 space-y-1.5">
            <p className="font-bold flex items-center gap-1.5"><Coins size={15} /> Proof-of-Stake vs Proof-of-Work</p>
            <p className="text-[12px] text-purple-200/85 leading-relaxed">
              Ethereum switched to Proof of Stake in The Merge (2022) and Solana is natively PoS. Buying Antminer machines cannot mine ETH or SOL. Instead, holders lock/stake ETH and SOL to validators and earn network staking rewards (subject to token price risk).
            </p>
          </div>
          {(["ETH", "SOL"] as const).map((sym) => {
            const def = CRYPTO_MAP[sym];
            const staked = sym === "ETH" ? m.stakedEth : m.stakedSol;
            const pos = state.positions[getPositionKey("CRYPTO", sym)];
            const walletBal = pos?.qty || 0;
            const price = state.cryptos[sym].price;
            const amt = Number(stakeAmts[sym]) || 0;
            return (
              <SectionCard key={sym} className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white">{def.name} ({sym}) Staking</h3>
                    <p className="text-[11px] text-slate-400">{def.consensus} • Price {formatINR(price)}</p>
                  </div>
                  <Badge tone="purple">~{(def.stakingApy * 100).toFixed(1)}% APY</Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[13px]">
                  <div className="bg-white/5 rounded-xl p-2.5"><p className="text-[11px] text-slate-400">Staked Balance</p><p className="font-bold text-purple-200 font-mono-num">{staked.toFixed(4)} {sym}</p><p className="text-[11px] text-slate-500">{formatINR(staked * price, true)}</p></div>
                  <div className="bg-white/5 rounded-xl p-2.5"><p className="text-[11px] text-slate-400">Liquid in Wallet</p><p className="font-bold text-white font-mono-num">{walletBal.toFixed(4)} {sym}</p><p className="text-[11px] text-slate-500">{formatINR(walletBal * price, true)}</p></div>
                </div>
                <input value={stakeAmts[sym]} onChange={(e) => setStakeAmts((p) => ({ ...p, [sym]: e.target.value }))} placeholder={`Amount of ${sym} to stake / unstake`} type="number" className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-[13px] text-white" />
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => onAction("STAKE_CRYPTO", { symbol: sym, amount: amt })} className="py-2 rounded-xl bg-purple-400 text-slate-950 text-[13px] font-bold">Stake {sym}</button>
                  <button onClick={() => onAction("UNSTAKE_CRYPTO", { symbol: sym, amount: amt })} className="py-2 rounded-xl bg-white/10 text-white text-[13px] font-bold">Unstake</button>
                </div>
                <p className="text-[11px] text-slate-500">Rewards compound daily into staked balance. Unstaking instantly via simulated liquidity pool deducts 0.5% fee. Press button below to buy {sym} first.</p>
                <button onClick={() => onOpenCrypto(sym)} className="w-full py-2 rounded-xl bg-sky-400/15 text-sky-200 text-[13px] font-bold flex items-center justify-center gap-1.5">
                  Open {def.name} Trading Chart <ExternalLink size={12} />
                </button>
              </SectionCard>
            );
          })}

          <SectionCard className="space-y-2 text-[13px] text-slate-300">
            <p className="font-bold text-white">Why Bitcoin & Litecoin Are Not Here</p>
            <p>Bitcoin (SHA-256 PoW) and Litecoin (Scrypt PoW) have no native staking yield. Holding BTC doesn't pay "staking" — you earn BTC by mining with ASICs or holding price appreciation. Any platform promising risk-free BTC staking is often rehypothecation (risk!).</p>
            <div className="flex gap-2 pt-1">
              <button onClick={() => onOpenCrypto("BTC")} className="px-3 py-2 rounded-xl bg-orange-400/15 text-orange-200 font-bold text-[13px]">Buy BTC in Market</button>
              <button onClick={() => setTab("hardware")} className="px-3 py-2 rounded-xl bg-white/10 text-white font-bold text-[13px]">Mine BTC with ASICs</button>
            </div>
          </SectionCard>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useState } from "react";
import type { GameState } from "@/game/types";
import { formatClock, formatINR } from "@/game/utils";
import {
  CAR_INS_MONTHLY,
  HEALTH_INS_MONTHLY,
  cardLimit,
  challengeProgress,
  getRecurringBills,
  getTrophies,
} from "@/game/engine/extras";
import { SectionCard } from "./ui";

type ActionFn = (type: string, extra?: Record<string, any>) => void;
type LogFilter = "all" | "income" | "subs" | "shopping" | "tax" | "other";

function classifyLog(label: string, amount: number): LogFilter {
  const l = label.toLowerCase();
  if (amount > 0) return "income";
  if (l.includes("subscription") || l.includes("renewal") || l.includes("sip") || l.includes("insurance") || l.includes("internet") || l.includes("software")) return "subs";
  if (l.includes("online order") || l.includes("travel") || l.includes("card")) return "shopping";
  if (l.includes("tax") || l.includes("itr") || l.includes("gst") || l.includes("ca ")) return "tax";
  return "other";
}

export function FilteredBankStatement({ state }: { state: GameState }) {
  const [filter, setFilter] = useState<LogFilter>("all");
  const totalIn = state.bankLog.filter((l) => l.amount > 0).reduce((t, l) => t + l.amount, 0);
  const totalOut = state.bankLog.filter((l) => l.amount < 0).reduce((t, l) => t + Math.abs(l.amount), 0);
  const rows = state.bankLog.filter((l) => filter === "all" || classifyLog(l.label, l.amount) === filter);

  return (
    <SectionCard className="space-y-2">
      <h4 className="text-sm font-bold text-white">Deposits and withdrawals</h4>
      <div className="grid grid-cols-3 gap-1.5 text-center bg-white/5 rounded-xl p-2 text-[11px]">
        <div><span className="text-slate-400 block">In</span><span className="text-emerald-300 font-bold font-mono-num">+{formatINR(totalIn, true)}</span></div>
        <div><span className="text-slate-400 block">Out</span><span className="text-rose-300 font-bold font-mono-num">−{formatINR(totalOut, true)}</span></div>
        <div><span className="text-slate-400 block">Net</span><span className={`font-bold font-mono-num ${totalIn - totalOut >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{formatINR(totalIn - totalOut, true)}</span></div>
      </div>
      <div className="flex gap-1 overflow-x-auto pb-1 no-scrollbar">
        {([["all", "All"], ["income", "In"], ["subs", "Subs"], ["shopping", "Shop"], ["tax", "Tax/CA"], ["other", "Other"]] as const).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${filter === id ? "bg-emerald-400 text-slate-950" : "bg-white/10 text-slate-300"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {rows.length === 0 && <p className="text-[12px] text-slate-400">No entries match this filter.</p>}
      {rows.slice(0, 20).map((l, i) => (
        <div key={`${l.day}-${l.minute}-${i}`} className="flex justify-between gap-3 text-[13px]">
          <span className="min-w-0">
            <span className="block text-slate-200">{l.label}</span>
            <span className="block text-[11px] text-slate-500">Day {l.day}, {formatClock(l.minute)}</span>
          </span>
          <span className={`font-bold font-mono-num shrink-0 ${l.amount >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
            {l.amount >= 0 ? "+" : "−"}{formatINR(Math.abs(l.amount))}
          </span>
        </div>
      ))}
    </SectionCard>
  );
}

export function BankingExtras({ state, onAction }: { state: GameState; onAction: ActionFn }) {
  const [sipAmt, setSipAmt] = useState("1000");
  const limit = cardLimit(state);
  const bills = getRecurringBills(state);
  const trophies = getTrophies(state);
  const ch = state.extras.challenge;
  const chProg = challengeProgress(state);

  return (
    <>
      {/* Tax Notice & GST */}
      {(state.extras.taxNotice || state.businesses.length > 0) && (
        <SectionCard className="space-y-2">
          <h4 className="text-[13px] font-bold text-white">Compliance & GST</h4>
          {state.extras.taxNotice && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 p-2.5 space-y-1.5">
              <p className="text-[12px] font-bold text-rose-200">Income Tax Notice • {formatINR(state.extras.taxNotice.amount)}</p>
              <p className="text-[11px] text-rose-100/80">{state.extras.taxNotice.reason}{state.ca.hired ? " (CA reduces settlement by 40%)" : ""}</p>
              <button onClick={() => onAction("TAX_NOTICE_SETTLE")} className="w-full py-1.5 rounded-lg bg-rose-400 text-slate-950 text-[12px] font-bold">
                Settle from Bank ({formatINR(state.ca.hired ? Math.round(state.extras.taxNotice.amount * 0.6) : state.extras.taxNotice.amount)})
              </button>
            </div>
          )}
          {state.businesses.length > 0 && (
            <button onClick={() => onAction("GST_FILE")} className="w-full py-2 rounded-xl bg-sky-400 text-slate-950 text-[12px] font-bold">
              File Business GST Return (from Bank)
            </button>
          )}
        </SectionCard>
      )}

      {/* Credit Card */}
      <SectionCard className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-[13px] font-bold text-white">Shakti Credit Card</h4>
          <span className="text-[11px] text-emerald-300 font-bold">1.5% Cashback</span>
        </div>
        <div className="flex justify-between text-[12px] text-slate-300">
          <span>Used: <b className="text-white font-mono-num">{formatINR(state.extras.cardUsed)}</b></span>
          <span>Limit: <b className="text-white font-mono-num">{formatINR(limit, true)}</b></span>
        </div>
        <div className="flex gap-2">
          <button onClick={() => onAction("CARD_SPEND", { amount: 2000, label: "Everyday card spend" })} className="flex-1 py-2 rounded-xl bg-white/10 text-white text-[12px] font-bold">Spend ₹2,000</button>
          <button disabled={state.extras.cardUsed <= 0} onClick={() => onAction("CARD_PAY_BILL", { amount: state.extras.cardUsed })} className="flex-1 py-2 rounded-xl bg-emerald-400 disabled:bg-white/10 disabled:text-slate-400 text-slate-950 text-[12px] font-bold">Pay Bill</button>
        </div>
      </SectionCard>

      {/* SIP & Mutual Funds */}
      <SectionCard className="space-y-2">
        <h4 className="text-[13px] font-bold text-white">SIP & Mutual Funds (Bank)</h4>
        <input
          inputMode="numeric"
          value={sipAmt}
          onChange={(e) => setSipAmt(e.target.value.replace(/\D/g, ""))}
          placeholder="Amount (min ₹500)"
          className="w-full bg-slate-900 border border-white/15 rounded-lg px-2.5 py-2 text-[13px] text-white font-mono-num"
        />
        {state.extras.sips.map((f) => {
          const val = f.units * f.nav;
          return (
            <div key={f.id} className="rounded-xl bg-white/5 p-2.5 space-y-1.5">
              <div className="flex justify-between text-[12px]">
                <span className="font-bold text-white">{f.name}</span>
                <span className="text-slate-300 font-mono-num">NAV ₹{f.nav.toFixed(1)}</span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>Value: <b className="text-emerald-300">{formatINR(val)}</b></span>
                <span>SIP: {f.monthly > 0 ? `${formatINR(f.monthly)}/mo` : "Off"}</span>
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => onAction("SIP_INVEST", { fundId: f.id, amount: Number(sipAmt) })} className="flex-1 py-1.5 rounded-lg bg-emerald-400 text-slate-950 text-[11px] font-bold">Buy</button>
                <button onClick={() => onAction("SIP_SET", { fundId: f.id, monthly: f.monthly > 0 ? 0 : Number(sipAmt) })} className="flex-1 py-1.5 rounded-lg bg-sky-400 text-slate-950 text-[11px] font-bold">{f.monthly > 0 ? "Stop SIP" : "Start SIP"}</button>
                {f.units > 0.001 && <button onClick={() => onAction("SIP_REDEEM", { fundId: f.id })} className="px-2.5 py-1.5 rounded-lg bg-white/10 text-white text-[11px] font-bold">Sell</button>}
              </div>
            </div>
          );
        })}
      </SectionCard>

      {/* Insurance */}
      <SectionCard className="space-y-2">
        <h4 className="text-[13px] font-bold text-white">Insurance (from Bank)</h4>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => onAction("INSURANCE_TOGGLE", { kind: "health" })} className={`py-2 px-2 rounded-xl text-[12px] font-bold ${state.extras.healthInsurance ? "bg-emerald-400 text-slate-950" : "bg-white/10 text-slate-200"}`}>
            Health {state.extras.healthInsurance ? "ON" : `(${formatINR(HEALTH_INS_MONTHLY)}/mo)`}
          </button>
          <button onClick={() => onAction("INSURANCE_TOGGLE", { kind: "car" })} className={`py-2 px-2 rounded-xl text-[12px] font-bold ${state.extras.carInsurance ? "bg-emerald-400 text-slate-950" : "bg-white/10 text-slate-200"}`}>
            Car {state.extras.carInsurance ? "ON" : `(${formatINR(CAR_INS_MONTHLY)}/mo)`}
          </button>
        </div>
      </SectionCard>

      {/* Recurring Bills / Subscription Manager */}
      <SectionCard className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-[13px] font-bold text-white">Recurring Bills & Subs</h4>
          <span className="text-[12px] font-mono-num font-bold text-amber-300">{formatINR(bills.totalMonthly, true)}/mo</span>
        </div>
        {bills.bills.length === 0 && <p className="text-[12px] text-slate-400">No active recurring bills.</p>}
        {bills.bills.map((b, i) => (
          <div key={`${b.label}-${i}`} className="flex items-center justify-between gap-2 text-[12px] bg-white/5 rounded-lg px-2.5 py-1.5">
            <span className="text-slate-200 truncate">{b.label} <span className="text-[10px] text-slate-500">({b.source})</span></span>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono-num text-white font-bold">{formatINR(b.monthly, true)}</span>
              {b.cancelAction && (
                <button onClick={() => onAction(b.cancelAction!.type, b.cancelAction!.extra)} className="text-[10px] text-rose-300 font-bold underline">Stop</button>
              )}
            </div>
          </div>
        ))}
      </SectionCard>

      {/* Mentor Weekly Challenge */}
      {ch && (
        <SectionCard className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-[13px] font-bold text-white">Mom and Dad Challenge</h4>
            <span className="text-[11px] font-bold text-amber-300">+{formatINR(ch.reward)}</span>
          </div>
          <p className="text-[12px] text-slate-300">{ch.title}</p>
          <p className="text-[11px] text-slate-400">Progress: {Math.min(chProg.value, chProg.goal).toLocaleString("en-IN")} / {chProg.goal.toLocaleString("en-IN")}</p>
          <button disabled={!chProg.done} onClick={() => onAction("CHALLENGE_CLAIM")} className="w-full py-2 rounded-xl bg-amber-400 disabled:bg-white/10 disabled:text-slate-400 text-slate-950 text-[12px] font-bold">
            {chProg.done ? "Claim Reward to Bank" : "In Progress"}
          </button>
        </SectionCard>
      )}

      {/* Trophies / Achievements Shelf */}
      <SectionCard className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-[13px] font-bold text-white">Trophies</h4>
          <span className="text-[11px] text-emerald-300 font-bold">{trophies.filter((t) => t.done).length}/{trophies.length}</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {trophies.map((t) => (
            <div key={t.id} className={`rounded-lg px-2 py-1.5 border ${t.done ? "bg-emerald-400/10 border-emerald-400/35" : "bg-white/5 border-white/10 opacity-60"}`}>
              <p className={`text-[11px] font-bold ${t.done ? "text-emerald-300" : "text-slate-300"}`}>{t.done ? "★ " : ""}{t.title}</p>
              <p className="text-[10px] text-slate-400">{t.desc}</p>
            </div>
          ))}
        </div>
      </SectionCard>
    </>
  );
}

"use client";

import React, { useState } from "react";
import type { GameState, TradeSignal } from "@/game/types";
import { COMPANY_MAP, CRYPTO_MAP } from "@/game/data/market";
import { longTermStats, MIN_LONG_TERM } from "@/game/engine/longTerm";
import { POWERS } from "@/game/engine/market";
import { LADDER, marketOf, MAX_TRADES, MIN_MONEY, planOf, SIGNAL_APP, SAFETY_STOP, SIGNAL_PLANS, signalMoney, signalPrice, STOP_PCT, tradeProfit, TRIAL_DAYS, TYPICAL_GAIN } from "@/game/engine/signals";
import { formatClock, formatINR } from "@/game/utils";
import { Fold, SectionCard } from "./ui";

type ActionFn = (type: string, extra?: Record<string, unknown>) => void;

export const signed = (n: number) => `${n >= 0 ? "+" : "−"}${formatINR(Math.abs(n))}`;
export const tone = (n: number) => (n >= 0 ? "text-emerald-300" : "text-rose-300");
/** Currencies need more decimals than shares. */
const price2 = (n: number) => (n < 1000 ? `₹${n.toFixed(2)}` : formatINR(n));
const companyName = (symbol: string) => (COMPANY_MAP[symbol] ?? CRYPTO_MAP[symbol]).name.replace(/ (Limited|Ltd\.)/, "").replace("(Commercial Vehicles)", "Trucks").replace("Passenger Vehicles", "Cars");

export default function SignalsView({ state, onAction }: { state: GameState; onAction: ActionFn }) {
  const sig = state.signals;
  const plan = planOf(state);
  const m = signalMoney(state);
  const waiting = sig.list.filter((s) => s.status === "OPEN" && !s.autoQty);
  const power = plan ? Math.min(sig.power, plan.maxPower) : 1;
  const hasMoney = m.value >= MIN_MONEY;

  return (
    <div className="space-y-3 animate-in-up">
      <div className="flex items-center justify-between">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <p className="text-lg font-extrabold text-white">{SIGNAL_APP}</p>
          <p className="text-[13px] text-slate-300">{plan ? `${plan.name}${sig.trial ? " free trial" : ""} until Day ${sig.paidUntil}` : "Quick trades in shares, forex and crypto"}</p>
        </div>
        {plan && !sig.trial && <button onClick={() => onAction("SIGNALS_RENEWAL")} className="text-[13px] text-slate-400 underline py-2">{sig.renews ? "Cancel" : "Renew"}</button>}
      </div>

      {!plan && !sig.trialUsed && (
        <button onClick={() => onAction("SIGNALS_SUBSCRIBE", { plan: "pro", trial: true })} className="w-full py-3.5 rounded-xl bg-emerald-400 text-slate-950 text-base font-extrabold">Try Pro free for {TRIAL_DAYS} days</button>
      )}
      {!plan && <Plans state={state} onAction={onAction} />}

      {(plan || sig.wallet > 0) && <Wallet state={state} onAction={onAction} />}

      {plan && (
        <SectionCard className={`space-y-3 ${sig.auto ? "!border-emerald-400/60" : ""}`}>
          {plan.auto && (
            <div className="flex items-center justify-between">
              <div>
                <p className="text-base font-bold text-white">Auto trading</p>
                <p className="text-[13px] text-slate-300">{sig.auto ? `On. Up to ${MAX_TRADES} trades run together` : hasMoney ? "Turn on and it trades for you" : "Add money to your wallet first"}</p>
              </div>
              <button role="switch" aria-checked={sig.auto} aria-label="Auto trading" onClick={() => onAction("SIGNALS_AUTO", { on: !sig.auto, power })} className={`w-16 h-9 rounded-full p-1 transition shrink-0 ${sig.auto ? "bg-emerald-400" : "bg-white/15"}`}>
                <span className={`block w-7 h-7 rounded-full bg-white transition-transform ${sig.auto ? "translate-x-7" : ""}`} />
              </button>
            </div>
          )}

          {plan.maxPower > 1 && (
            <div>
              <p className="text-sm text-slate-300 mb-1.5">Power</p>
              <div className="flex gap-2">
                {POWERS.filter((p) => p <= plan.maxPower).map((p) => (
                  <button key={p} aria-pressed={power === p} onClick={() => onAction("SIGNALS_POWER", { power: p })} className={`flex-1 py-2.5 rounded-lg text-base font-black ${power === p ? "bg-amber-400 text-slate-950" : "bg-white/8 text-slate-200"}`}>{p}x</button>
                ))}
              </div>
            </div>
          )}
          {hasMoney && <Example title="Each trade" stake={Math.min(plan.maxMoney, m.value) / MAX_TRADES} power={power} />}

          <div>
            <p className="text-sm text-slate-300 mb-1.5">Trade in</p>
            <div className="flex gap-2">
              {([["stock", "Shares", "from 9:15 AM"], ["forex", "Forex", "from 4 PM"], ["crypto", "Crypto", "night, weekend"]] as const).map(([id, label, when]) => (
                <button key={id} aria-pressed={sig.markets[id]} disabled={!plan.daily[id]} onClick={() => onAction("SIGNALS_MARKET", { market: id })} className={`flex-1 py-2 rounded-lg disabled:opacity-40 ${sig.markets[id] && plan.daily[id] ? "bg-sky-400 text-slate-950" : "bg-white/8 text-slate-200"}`}>
                  <span className="block text-[13px] font-bold">{label}</span>
                  <span className="block text-[11px]">{when}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm text-slate-300 mb-1.5">Profits</p>
            <div className="flex gap-2">
              {([["wallet", "Keep in wallet"], ["bank", "Send to bank"]] as const).map(([id, label]) => (
                <button key={id} aria-pressed={sig.payout === id} onClick={() => onAction("SIGNALS_PAYOUT", { payout: id })} className={`flex-1 py-2 rounded-lg text-[13px] font-bold ${sig.payout === id ? "bg-emerald-400 text-slate-950" : "bg-white/8 text-slate-200"}`}>{label}</button>
              ))}
            </div>
            <p className="text-[12px] text-slate-400 mt-1.5">{sig.payout === "wallet" ? `Trades grow with your wallet, up to ${formatINR(plan.maxMoney, true)}.` : "Sent once a day. After a loss, wins refill your wallet first."}</p>
          </div>
        </SectionCard>
      )}

      {m.open.length > 0 && (
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Running trades ({m.open.length})</h3>
            <button onClick={() => onAction("SIGNALS_SELL_ALL")} className="px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-200 text-[13px] font-bold">{sig.auto ? "Sell all and stop" : "Sell all"}</button>
          </div>
          {m.open.map((x) => <RunningTrade key={x.id} x={x} state={state} />)}
        </section>
      )}

      {plan && !sig.auto && waiting.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-base font-bold text-white">Buy now</h3>
          {waiting.map((x) => (
            <SectionCard key={x.id} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[15px] font-bold text-white truncate">{companyName(x.symbol)}</p>
                <p className="text-[13px] text-slate-400">{price2(signalPrice(state, x))} now, target {price2(x.target)}</p>
              </div>
              <button onClick={() => onAction("SIGNALS_BUY", { id: x.id, power })} className="px-5 py-2.5 rounded-lg bg-emerald-400 text-slate-950 text-sm font-extrabold shrink-0">Buy</button>
            </SectionCard>
          ))}
        </section>
      )}
      {plan && !m.open.length && (sig.auto || !waiting.length) && <p className="text-sm text-slate-400 text-center py-2">Waiting for the next trades. Shares start at 9:15 AM, forex at 4 PM and crypto at 7 PM. On weekends it trades crypto.</p>}

      <LongTerm state={state} onAction={onAction} />
      {(plan || sig.best > 0) && <Ladder best={sig.best} />}
      <Results list={sig.list} />
      {plan && <Fold title={sig.trial ? "Keep it after the trial" : "Change plan"}><Plans state={state} onAction={onAction} /></Fold>}
      <p className="text-[12px] text-slate-500">Some trades lose. Auto stops by itself if you lose {SAFETY_STOP * 100}% of what the wallet held when you turned it on. {SIGNAL_APP} exists only in this game and uses game money.</p>
    </div>
  );
}

/** Money inside the trading app: add it, watch the income, take it out. */
function Wallet({ state, onAction }: { state: GameState; onAction: ActionFn }) {
  const m = signalMoney(state);
  const sig = state.signals;
  const [mode, setMode] = useState<"add" | "out" | null>(null);
  const [typed, setTyped] = useState("");
  const amount = Number(typed) || 0;
  const open = (next: "add" | "out") => {
    setMode(mode === next ? null : next);
    setTyped(next === "add" ? String(Math.max(MIN_MONEY, Math.floor((state.cash * 0.5) / 1000) * 1000)) : String(Math.floor(sig.wallet)));
  };
  const move = (other: "cash" | "bank") => {
    onAction("TRANSFER", mode === "add" ? { from: other, to: "wallet", amount } : { from: "wallet", to: other, amount });
    setMode(null);
  };
  return (
    <SectionCard className="space-y-3">
      <div>
        <p className="text-[13px] text-slate-400">Trading wallet</p>
        <p className="text-3xl font-black font-mono-num text-white">{formatINR(m.value)}</p>
        {m.inUse > 0 && <p className="text-[13px] text-slate-400">{formatINR(sig.wallet)} free, the rest is in running trades</p>}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-white/5 px-3 py-2"><p className="text-[12px] text-slate-400">Today</p><p className={`text-base font-black font-mono-num ${tone(m.todayProfit)}`}>{signed(m.todayProfit)}</p></div>
        <div className="rounded-lg bg-white/5 px-3 py-2"><p className="text-[12px] text-slate-400">Total income</p><p className={`text-base font-black font-mono-num ${tone(m.income)}`}>{signed(m.income)}</p></div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button aria-expanded={mode === "add"} onClick={() => open("add")} className="py-2.5 rounded-xl bg-emerald-400 text-slate-950 text-sm font-extrabold">Add money</button>
        <button aria-expanded={mode === "out"} onClick={() => open("out")} className="py-2.5 rounded-xl bg-white/10 text-white text-sm font-extrabold">Withdraw</button>
      </div>
      {mode && (
        <div className="rounded-xl bg-white/5 p-3 space-y-2">
          <span className="flex items-center gap-1 rounded-lg bg-slate-900 border border-white/15 px-3 py-2.5 text-white">₹<input aria-label={mode === "add" ? "Amount to add" : "Amount to withdraw"} inputMode="numeric" value={typed} onChange={(e) => setTyped(e.target.value.replace(/\D/g, ""))} className="w-full bg-transparent font-mono-num outline-none" /></span>
          <div className="grid grid-cols-2 gap-2">
            {(["bank", "cash"] as const).map((p) => (
              <button key={p} disabled={!amount} onClick={() => move(p)} className="py-2.5 rounded-lg bg-sky-400 text-slate-950 text-[13px] font-extrabold disabled:opacity-40">{mode === "add" ? "From" : "To"} {p}{mode === "add" ? ` (${formatINR(p === "bank" ? state.bank : state.cash, true)})` : ""}</button>
            ))}
          </div>
        </div>
      )}
    </SectionCard>
  );
}

/** Slow investing, separate from the quick trades. Works without a plan. */
function LongTerm({ state, onAction }: { state: GameState; onAction: ActionFn }) {
  const [typed, setTyped] = useState<string | null>(null);
  const [selling, setSelling] = useState(false);
  const lt = state.longTerm;
  const t = longTermStats(state);
  const amount = typed ?? String(Math.max(MIN_LONG_TERM, Math.floor((state.cash * 0.25) / 1000) * 1000));
  const held = lt.startedDay ? state.day - lt.startedDay : 0;
  return (
    <SectionCard className="space-y-3">
      <div>
        <p className="text-base font-bold text-white">Long-term investing</p>
        <p className="text-[13px] text-slate-300">Buys a mix of shares, crypto and US dollars and keeps it. It grows slowly, so give it a year or more.</p>
      </div>
      {t.cost > 0 && (
        <div>
          <p className="text-[13px] text-slate-400">You invested {formatINR(t.cost)}, held for {held} {held === 1 ? "day" : "days"}</p>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl font-black font-mono-num text-white">{formatINR(t.value)}</p>
            <p className={`text-base font-black font-mono-num ${tone(t.profit)}`}>{signed(t.profit)} ({((t.profit / t.cost) * 100).toFixed(1)}%)</p>
          </div>
        </div>
      )}
      <div className="flex gap-2">
        <span className="flex-1 min-w-0 flex items-center gap-1 rounded-lg bg-slate-900 border border-white/15 px-3 py-2.5 text-white">₹<input aria-label="Long-term amount" inputMode="numeric" value={amount} onChange={(e) => setTyped(e.target.value.replace(/\D/g, ""))} className="w-full bg-transparent font-mono-num outline-none" /></span>
        <button onClick={() => onAction("LONG_INVEST", { amount: Number(amount) })} className="px-4 rounded-lg bg-emerald-400 text-slate-950 text-sm font-extrabold">{t.cost > 0 ? "Add" : "Invest"}</button>
      </div>
      <div className="flex items-center justify-between gap-3 text-[13px]">
        <button onClick={() => onAction("LONG_MONTHLY", { amount: lt.monthly ? 0 : Number(amount) })} className="text-sky-300 text-left py-1">{lt.monthly ? `Investing ${formatINR(lt.monthly)} every month. Stop` : "Invest this amount every month"}</button>
        {t.cost > 0 && (selling
          ? <button onClick={() => { onAction("LONG_SELL"); setSelling(false); }} className="shrink-0 px-3 py-2 rounded-lg bg-rose-500 text-white font-bold">Confirm sale</button>
          : <button onClick={() => setSelling(true)} className="shrink-0 px-3 py-2 rounded-lg bg-white/10 text-white font-bold">Sell all</button>)}
      </div>
    </SectionCard>
  );
}

/** The biggest profit made from one trade, and the next step to reach. */
function Ladder({ best }: { best: number }) {
  const next = LADDER.find((l) => l > best);
  return (
    <SectionCard>
      <div className="flex items-center justify-between">
        <p className="text-base font-bold text-white">Biggest win</p>
        <p className="text-lg font-black font-mono-num text-emerald-300">{best > 0 ? signed(best) : "None yet"}</p>
      </div>
      <ol className="grid grid-cols-6 gap-1.5 mt-3">
        {LADDER.map((l) => (
          <li key={l} aria-label={`${formatINR(l)}${best >= l ? ", reached" : ""}`} className={`rounded-lg py-2 text-center text-[13px] font-black ${best >= l ? "bg-emerald-400 text-slate-950" : l === next ? "border-2 border-amber-300 text-amber-200" : "bg-white/5 text-slate-500"}`}>
            {l >= 100000 ? `${l / 100000}L` : `${l / 1000}K`}
          </li>
        ))}
      </ol>
    </SectionCard>
  );
}

/** Explains power with the player's own numbers. */
function Example({ title, stake, power }: { title: string; stake: number; power: number }) {
  const size = stake * power;
  const fees = size * 0.0027;
  return (
    <div className="rounded-xl bg-white/5 p-3">
      <p className="text-[13px] text-slate-300">
        {title}: {formatINR(stake)} of yours{power > 1 ? `. The app lends the rest, so you trade ${formatINR(size)}.` : "."}
      </p>
      <div className="grid grid-cols-2 gap-2 mt-2 text-center">
        <div className="rounded-lg bg-emerald-400/10 py-2"><p className="text-[12px] text-slate-300">A win is about</p><p className="text-lg font-black font-mono-num text-emerald-300">{signed((size * TYPICAL_GAIN - fees) * 0.8)}</p></div>
        <div className="rounded-lg bg-rose-400/10 py-2"><p className="text-[12px] text-slate-300">A loss is about</p><p className="text-lg font-black font-mono-num text-rose-300">{signed(-size * STOP_PCT - fees)}</p></div>
      </div>
      {power > 1 && <p className="text-[12px] text-amber-200 mt-2">{power}x makes profits and losses {power} times bigger.</p>}
    </div>
  );
}

/** The dot moves between the stop price and the target price. */
function RunningTrade({ x, state }: { x: TradeSignal; state: GameState }) {
  const price = signalPrice(state, x);
  const at = (p: number) => Math.max(0, Math.min(100, ((p - x.stop) / (x.target - x.stop)) * 100));
  const p = tradeProfit(state, x);
  return (
    <SectionCard>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[15px] font-bold text-white truncate">{companyName(x.symbol)}</p>
          <p className="text-[13px] text-slate-400">{marketOf(x) === "stock" ? `${x.autoQty} shares` : marketOf(x) === "forex" ? "Forex" : "Crypto"}{(x.power ?? 1) > 1 ? ` at ${x.power}x` : ""}, sells by {formatClock(x.endAt % 1440)}</p>
        </div>
        <p className={`text-xl font-black font-mono-num shrink-0 ${tone(p)}`}>{signed(p)}</p>
      </div>
      <div className="relative h-2 rounded-full mt-4 bg-gradient-to-r from-rose-500 via-slate-600 to-emerald-400" role="img" aria-label={`Price ${formatINR(price)}, between ${price2(x.stop)} and ${price2(x.target)}`}>
        <span className="absolute -top-1 w-0.5 h-4 bg-white/60" style={{ left: `${at(x.entry)}%` }} />
        <span className="absolute -top-1.5 w-5 h-5 -ml-2.5 rounded-full bg-white border-2 border-slate-900 transition-[left] duration-700" style={{ left: `${at(price)}%` }} />
      </div>
      <div className="flex justify-between text-[12px] mt-2"><span className="text-rose-300">Loss {price2(x.stop)}</span><span className="text-emerald-300">Profit {price2(x.target)}</span></div>
    </SectionCard>
  );
}

function Results({ list }: { list: TradeSignal[] }) {
  const done = list.filter((x) => x.autoProfit !== undefined).slice(0, 12);
  if (!done.length) return null;
  const won = done.filter((x) => (x.autoProfit ?? 0) > 0).length;
  return (
    <SectionCard className="space-y-2">
      <p className="text-base font-bold text-white">Last {done.length} trades: {won} won, {done.length - won} lost</p>
      {done.map((x) => (
        <div key={x.id} className="flex justify-between gap-3 text-sm">
          <span className="text-slate-200 truncate min-w-0">{companyName(x.symbol)} <span className="text-slate-500">Day {x.day}</span></span>
          <span className={`font-bold font-mono-num shrink-0 whitespace-nowrap ${tone(x.autoProfit ?? 0)}`}>{signed(x.autoProfit ?? 0)}</span>
        </div>
      ))}
    </SectionCard>
  );
}

function Plans({ state, onAction }: { state: GameState; onAction: ActionFn }) {
  return (
    <div className="space-y-2">
      <p className="text-[12px] text-slate-400">Subscriptions are deducted from your Shakti Bank account and listed in your bank statement.</p>
      {SIGNAL_PLANS.map((p) => {
        const current = state.signals.plan === p.id && !state.signals.trial;
        return (
          <div key={p.id} className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-bold text-white">{p.name}</p>
              <p className="text-[13px] text-slate-300">{`${p.daily.stock + p.daily.forex + p.daily.crypto} signals a day${p.auto ? ", auto" : ", you tap Buy"}, up to ${p.maxPower}x`}. Uses up to {formatINR(p.maxMoney, true)}</p>
            </div>
            <button disabled={current} onClick={() => onAction("SIGNALS_SUBSCRIBE", { plan: p.id })} className={`px-3 py-2 rounded-lg text-[13px] font-bold shrink-0 ${current ? "bg-white/5 text-slate-400" : "bg-amber-400 text-slate-950"}`}>{current ? "Active" : `${formatINR(p.price)}/month`}</button>
          </div>
        );
      })}
    </div>
  );
}

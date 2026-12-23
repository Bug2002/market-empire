"use client";

import React, { useState } from "react";
import { Laptop, Server, Smartphone } from "lucide-react";
import type { GameState, StolenFile } from "@/game/types";
import { DARK_FEE, fairPrice, hackLevel, LAWYER_PRICE, MAX_TOOLS, saleChance, TARGETS, toolPrice } from "@/game/engine/hacking";
import { formatINR } from "@/game/utils";
import { Meter, Modal, SectionCard } from "./ui";

type ActionFn = (type: string, extra?: Record<string, unknown>) => void;
const ICONS = { Phone: Smartphone, Computer: Laptop, Server };
const digits = (v: string) => v.replace(/\D/g, "");

export default function HackView({ state, onAction }: { state: GameState; onAction: ActionFn }) {
  const h = state.hack;
  const [tab, setTab] = useState<"jobs" | "market" | "wallet">("jobs");
  const level = hackLevel(state);
  const heatWord = h.heat > 50 ? "They are close" : h.heat > 25 ? "They are asking around" : "They do not know you";

  return (
    <div className="space-y-3">
      <SectionCard className="space-y-2">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[13px] text-slate-400">Crypto wallet</p>
            <p className="text-3xl font-black font-mono-num text-white">{formatINR(h.wallet)}</p>
          </div>
          <p className="text-[13px] text-slate-300">Hacker level {level}</p>
        </div>
        <div>
          <div className="flex justify-between text-[13px] mb-1"><span className="text-slate-300">Police attention</span><span className={h.heat > 50 ? "text-rose-300 font-bold" : "text-slate-300"}>{heatWord}</span></div>
          <Meter value={h.heat} color={h.heat > 50 ? "#fb7185" : h.heat > 25 ? "#fbbf24" : "#34d399"} />
        </div>
      </SectionCard>

      <div className="flex gap-1 bg-[#0c1422] p-1 rounded-2xl border border-white/10">
        {([["jobs", "Jobs"], ["market", `Sell files${h.files.length ? ` (${h.files.length})` : ""}`], ["wallet", "Withdraw"]] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} className={`flex-1 py-2.5 rounded-xl text-[13px] font-bold ${tab === id ? "bg-lime-400 text-slate-950" : "text-slate-300"}`}>{label}</button>
        ))}
      </div>

      {tab === "jobs" && (
        <div className="space-y-2">
          {TARGETS.map((t) => {
            const Icon = ICONS[t.kind];
            const locked = level < t.level;
            const wait = (h.ready[t.id] ?? 0) > state.day;
            return (
              <SectionCard key={t.id} className={`flex items-center gap-3 ${locked ? "opacity-55" : ""}`}>
                <Icon size={26} className="text-lime-300 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-bold text-white">{t.name}</p>
                  <p className="text-[13px] text-slate-400">{t.about}</p>
                  <p className="text-[13px] text-lime-200">{formatINR(t.money[0], true)} to {formatINR(t.money[1], true)}, plus {t.files.map((f) => f.name.toLowerCase()).join(" and ")}</p>
                </div>
                <button disabled={locked || wait} onClick={() => onAction("HACK_START", { target: t.id })} className="px-3.5 py-2.5 rounded-lg text-sm font-extrabold shrink-0 bg-lime-400 text-slate-950 disabled:bg-white/8 disabled:text-slate-300 disabled:font-bold disabled:text-[12px]">{locked ? `Level ${t.level}` : wait ? `Day ${h.ready[t.id]}` : "Hack"}</button>
              </SectionCard>
            );
          })}
          <div className="grid grid-cols-2 gap-2">
            <button disabled={h.tools >= MAX_TOOLS} onClick={() => onAction("HACK_TOOLS")} className="rounded-xl bg-white/8 p-3 text-left disabled:opacity-50">
              <span className="block text-sm font-bold text-white">Better tools</span>
              <span className="block text-[12px] text-slate-300">{h.tools >= MAX_TOOLS ? "You have the best" : `One more try, ${formatINR(toolPrice(state), true)}`}</span>
            </button>
            <button onClick={() => onAction("HACK_LAWYER")} className="rounded-xl bg-white/8 p-3 text-left">
              <span className="block text-sm font-bold text-white">Call a lawyer</span>
              <span className="block text-[12px] text-slate-300">Less police, {formatINR(LAWYER_PRICE, true)}</span>
            </button>
          </div>
        </div>
      )}

      {tab === "market" && (
        <div className="space-y-2">
          {h.files.length === 0 && <p className="text-sm text-slate-400 text-center py-6">No files to sell. Finish a job to steal some.</p>}
          {h.files.map((f) => <FileCard key={f.id} f={f} onAction={onAction} />)}
          {h.sold > 0 && <p className="text-[13px] text-slate-400 text-center">Sold so far: {formatINR(h.sold)}</p>}
        </div>
      )}

      {tab === "wallet" && <Withdraw state={state} onAction={onAction} />}

      <p className="text-[12px] text-slate-500">All targets are made up, and this is only a puzzle. In real life hacking is a crime.</p>
      <CodeLock state={state} onAction={onAction} />
      <Outcome state={state} onAction={onAction} />
    </div>
  );
}

function FileCard({ f, onAction }: { f: StolenFile; onAction: ActionFn }) {
  const fair = fairPrice(f.power);
  const [typed, setTyped] = useState(String(f.price || fair));
  const chance = saleChance(f, Number(typed) || 1);
  const speed = chance === 0 ? "Nobody will pay this" : chance > 0.35 ? "Sells very fast" : chance > 0.12 ? "Sells within a day" : "May take many days";
  return (
    <SectionCard className="space-y-2.5">
      <div className="flex justify-between gap-3">
        <div className="min-w-0"><p className="text-[15px] font-bold text-white">{f.name}</p><p className="text-[13px] text-slate-400">From {f.from}</p></div>
        <div className="text-right shrink-0"><p className="text-xl font-black font-mono-num text-lime-300">{f.power}</p><p className="text-[12px] text-slate-400">power of 100</p></div>
      </div>
      <Meter value={f.power} color="#a3e635" />
      {f.price > 0 ? (
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-200">On sale for <b>{formatINR(f.price)}</b></p>
          <button onClick={() => onAction("DARK_LIST", { id: f.id, price: 0 })} className="px-3 py-2 rounded-lg bg-white/10 text-[13px] font-bold text-white">Change price</button>
        </div>
      ) : (
        <>
          <div className="flex gap-2">
            <span className="flex-1 min-w-0 flex items-center gap-1 rounded-lg bg-slate-900 border border-white/15 px-3 py-2.5 text-white">₹<input aria-label={`Price for ${f.name}`} inputMode="numeric" value={typed} onChange={(e) => setTyped(digits(e.target.value))} className="w-full bg-transparent font-mono-num outline-none" /></span>
            <button onClick={() => onAction("DARK_LIST", { id: f.id, price: Number(typed) })} className="px-5 rounded-lg bg-lime-400 text-slate-950 text-sm font-extrabold">Sell</button>
          </div>
          <p className="text-[13px] text-slate-300">Fair price {formatINR(fair)}. {speed}.</p>
        </>
      )}
    </SectionCard>
  );
}

function Withdraw({ state, onAction }: { state: GameState; onAction: ActionFn }) {
  const [typed, setTyped] = useState("");
  const amount = Number(typed) || 0;
  return (
    <SectionCard className="space-y-3">
      <div className="flex gap-2">
        <span className="flex-1 min-w-0 flex items-center gap-1 rounded-lg bg-slate-900 border border-white/15 px-3 py-2.5 text-white">₹<input aria-label="Amount to withdraw" inputMode="numeric" value={typed} onChange={(e) => setTyped(digits(e.target.value))} placeholder="Amount" className="w-full bg-transparent font-mono-num outline-none" /></span>
        <button onClick={() => setTyped(String(Math.floor(state.hack.wallet)))} className="px-4 rounded-lg bg-white/10 text-sm font-bold text-white">All</button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {([["bank", "Bank"], ["cash", "Cash"], ["wallet", "Trading wallet"]] as const).map(([to, label]) => (
          <button key={to} disabled={!amount} onClick={() => { onAction("DARK_WITHDRAW", { to, amount }); setTyped(""); }} className="py-2.5 px-1 rounded-lg bg-lime-400 text-slate-950 text-[13px] font-extrabold disabled:opacity-40">{label}</button>
        ))}
      </div>
      <p className="text-[13px] text-slate-300">The exchange keeps {DARK_FEE * 100}%. Sending ₹5 lakh or more to your bank at once draws police attention.</p>
    </SectionCard>
  );
}

/** The puzzle: find the number, each guess says higher or lower. */
function CodeLock({ state, onAction }: { state: GameState; onAction: ActionFn }) {
  const job = state.hack.job;
  const [guess, setGuess] = useState("");
  if (!job) return null;
  const t = TARGETS.find((x) => x.id === job.target);
  const size = t?.range ?? 100;
  const tryIt = () => {
    if (!guess) return;
    onAction("HACK_GUESS", { guess: Number(guess) });
    setGuess("");
  };
  return (
    <Modal open onClose={() => onAction("HACK_QUIT")} title={t?.name ?? "Job"} subtitle="Find the secret number">
      <div className="text-center">
        <p className="text-sm text-slate-300">The number is between</p>
        <p className="text-4xl font-black font-mono-num text-lime-300 my-1">{job.low} and {job.high}</p>
        <div className="relative h-3 rounded-full bg-white/10 mt-3" aria-hidden="true">
          <span className="absolute h-3 rounded-full bg-lime-400 transition-all duration-500" style={{ left: `${((job.low - 1) / size) * 100}%`, width: `${Math.max(2, ((job.high - job.low + 1) / size) * 100)}%` }} />
        </div>
        <p className="text-base font-bold text-white mt-4">{job.tries} {job.tries === 1 ? "try" : "tries"} left</p>
        <form onSubmit={(e) => { e.preventDefault(); tryIt(); }} className="flex gap-2 mt-3">
          <input aria-label="Your guess" autoFocus inputMode="numeric" value={guess} onChange={(e) => setGuess(digits(e.target.value).slice(0, 4))} placeholder="Your guess" className="flex-1 min-w-0 rounded-xl bg-slate-900 border border-white/20 px-4 py-3 text-xl text-center font-black font-mono-num text-white outline-none" />
          <button className="px-6 rounded-xl bg-lime-400 text-slate-950 text-base font-extrabold">Try</button>
        </form>
        <p className="text-[13px] text-slate-400 mt-3">Tip: guessing the middle rules out half the numbers.</p>
        <button onClick={() => onAction("HACK_QUIT")} className="mt-3 text-sm text-slate-400 py-2">Leave quietly</button>
      </div>
    </Modal>
  );
}

function Outcome({ state, onAction }: { state: GameState; onAction: ActionFn }) {
  const last = state.hack.last;
  if (!last) return null;
  const close = () => onAction("HACK_CLEAR");
  return (
    <Modal open onClose={close} title={last.won ? "You are in" : "Alarm! You ran out of tries"} subtitle={last.target}>
      {last.won ? (
        <div className="text-center">
          <p className="text-4xl font-black font-mono-num text-lime-300">+{formatINR(last.coins)}</p>
          <p className="text-sm text-slate-300 mt-1">added to your crypto wallet</p>
          <p className="text-[15px] text-white mt-4">You also took: <b>{last.files.join(", ")}</b></p>
          <p className="text-sm text-slate-400">Set a price under Sell files.</p>
        </div>
      ) : <p className="text-sm text-slate-300 text-center">You escaped with nothing, and the police noticed. This target is closed for two days.</p>}
      <button onClick={close} className="mt-5 w-full py-3 rounded-xl bg-lime-400 text-slate-950 text-base font-extrabold">Continue</button>
    </Modal>
  );
}

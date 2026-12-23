"use client";

import React from "react";
import { Check, HelpCircle, List, Lock, Target } from "lucide-react";
import type { GameState } from "@/game/types";
import { currentMission, FEATURE_NAMES, isUnlocked, MISSIONS, playerLevel, unlockLevel, type Feature, type Mission } from "@/game/progression";
import { GUIDES } from "@/game/guides";
import { formatINR } from "@/game/utils";
import { startMissionTour } from "./Tour";
import { Meter, Modal } from "./ui";

const OPEN_EVENT = "me:missions";
export const openMissions = () => window.dispatchEvent(new Event(OPEN_EVENT));

function progressText(m: Mission, s: GameState) {
  const p = m.progress(s);
  return p.money ? `${formatINR(Math.max(0, p.value), true)} / ${formatINR(p.goal, true)}` : `${Math.min(p.value, p.goal)}/${p.goal}`;
}

export function MissionBar({ state, onGo }: { state: GameState; onGo: (target: string) => void }) {
  const m = currentMission(state);
  if (!m) return null;
  return (
    <div className="border-t border-white/5 bg-amber-400/10 flex items-stretch">
      <button data-tour="mission" onClick={() => { onGo(m.target); startMissionTour(m.id); }} className="flex-1 min-w-0 px-3 py-2 flex items-center gap-2.5 text-left">
        <Target size={20} className="text-amber-300 shrink-0" />
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-bold text-white truncate">{m.title}</span>
          <span className="block text-[13px] text-slate-300 truncate">{m.progress(state).money ? progressText(m, state) : m.how}</span>
        </span>
        <span className="px-3.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-sm font-black shrink-0">Go</span>
      </button>
      <button onClick={openMissions} aria-label="All missions" className="px-3 text-amber-200"><List size={19} /></button>
    </div>
  );
}

const seenKey = (f: Feature) => `me_guide_${f}`;

/** Page title with a three-step explanation that opens by itself the first time. */
function PageGuide({ feature, title }: { feature: Feature; title: boolean }) {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => setOpen(localStorage.getItem(seenKey(feature)) !== "1"), [feature]);
  const close = () => {
    localStorage.setItem(seenKey(feature), "1");
    setOpen(false);
  };
  if (!title && !open) return null;
  return (
    <div className="mb-3">
      <div className={title ? "flex items-center justify-between" : "hidden"}>
        <h2 className="text-lg font-extrabold text-white">{FEATURE_NAMES[feature]}</h2>
        {!open && <button onClick={() => setOpen(true)} className="flex items-center gap-1 text-[13px] text-sky-300 py-1"><HelpCircle size={15} /> How it works</button>}
      </div>
      {open && (
        <div className="mt-2 rounded-2xl bg-sky-400/10 border border-sky-400/40 p-4">
          <ol className="space-y-2">
            {GUIDES[feature].map((g, i) => (
              <li key={g} className="flex gap-2.5 text-sm text-slate-100 leading-snug"><b className="text-sky-300">{i + 1}.</b>{g}</li>
            ))}
          </ol>
          <button onClick={close} className="mt-3 w-full py-2.5 rounded-xl bg-sky-400 text-slate-950 text-sm font-bold">Got it</button>
        </div>
      )}
    </div>
  );
}

/** Shows its children once the feature is open, otherwise what the player must do to open it. */
export function Gate({ feature, state, title = true, children }: { feature: Feature; state: GameState; title?: boolean; children: React.ReactNode }) {
  if (isUnlocked(state, feature)) return <><PageGuide feature={feature} title={title} />{children}</>;
  const m = currentMission(state);
  return (
    <div className="rounded-2xl bg-[#101a2a] border border-white/10 p-6 text-center animate-in-up">
      <div className="w-14 h-14 mx-auto rounded-full bg-white/5 flex items-center justify-center"><Lock size={24} className="text-amber-300" /></div>
      <h3 className="text-base font-extrabold text-white mt-3">{FEATURE_NAMES[feature]}</h3>
      <p className="text-[13px] text-slate-300 mt-1">Unlocks at Level {unlockLevel(feature)}. You are Level {playerLevel(state)}.</p>
      {m && <p className="text-[13px] text-slate-400 mt-3">Current mission: <b className="text-amber-200">{m.title}</b></p>}
      <button onClick={openMissions} className="mt-4 px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-[13px] font-extrabold">View missions</button>
    </div>
  );
}

export function MissionsModal({ state, onGo }: { state: GameState; onGo: (target: string) => void }) {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, []);
  const doneCount = state.progress.done.length;
  return (
    <Modal open={open} onClose={() => setOpen(false)} title={`Level ${playerLevel(state)}`} subtitle={`${doneCount} of ${MISSIONS.length} missions complete`}>
      <ol className="space-y-2">
        {MISSIONS.map((m, i) => {
          const done = i < doneCount;
          const active = i === doneCount;
          const p = m.progress(state);
          return (
            <li key={m.id} className={`rounded-xl border p-3 flex gap-3 ${active ? "bg-amber-400/10 border-amber-400/50" : "bg-white/5 border-white/10"} ${!done && !active ? "opacity-60" : ""}`}>
              <span className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[13px] font-bold ${done ? "bg-emerald-400 text-slate-950" : active ? "bg-amber-400 text-slate-950" : "bg-white/10 text-slate-400"}`}>
                {done ? <Check size={15} /> : active ? i + 1 : <Lock size={12} />}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-bold text-white">{m.title}</p>
                {!done && <p className="text-[12px] text-slate-300 mt-0.5">{m.how}</p>}
                <p className="text-[11px] text-amber-200 mt-1">Reward {formatINR(m.reward, true)}{m.unlocks.length > 0 && ` • Unlocks ${m.unlocks.map((f) => FEATURE_NAMES[f]).join(", ")}`}</p>
                {active && (
                  <div className="mt-2 flex items-center gap-3">
                    <div className="flex-1">
                      <Meter value={p.value} max={p.goal} color="#f4b844" />
                      <p className="text-[11px] text-slate-400 font-mono-num mt-1">{progressText(m, state)}</p>
                    </div>
                    <button onClick={() => { setOpen(false); onGo(m.target); startMissionTour(m.id); }} className="px-4 py-2 rounded-lg bg-amber-400 text-slate-950 text-[13px] font-extrabold">Go</button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </Modal>
  );
}

/** Pops up when a live action finishes one or more missions. */
export function LevelUp({ state }: { state: GameState }) {
  const seen = React.useRef<number | null>(null);
  const [won, setWon] = React.useState<Mission[]>([]);
  const n = state.progress.done.length;
  React.useEffect(() => {
    const before = seen.current;
    seen.current = n;
    if (before !== null && n > before) setWon((w) => [...w, ...MISSIONS.slice(before, n)]);
    else if (before !== null && n < before) setWon([]);
  }, [n]);
  const unlocked = won.flatMap((m) => m.unlocks);
  return (
    <Modal open={won.length > 0} onClose={() => setWon([])} title={`Level ${playerLevel(state)} reached!`} subtitle={won.map((m) => m.title).join(" • ")}>
      <div className="text-center py-2">
        <p className="text-3xl font-black font-mono-num text-emerald-300">+{formatINR(won.reduce((t, m) => t + m.reward, 0))}</p>
        <p className="text-[13px] text-slate-400 mt-1">Mission reward added to your cash</p>
        {unlocked.length > 0 && (
          <div className="mt-4 rounded-xl bg-amber-400/10 border border-amber-400/40 p-3">
            <p className="text-[12px] text-amber-200">New unlocked</p>
            <p className="text-base font-extrabold text-white">{unlocked.map((f) => FEATURE_NAMES[f]).join(", ")}</p>
          </div>
        )}
        <button onClick={() => setWon([])} className="mt-4 w-full py-3 rounded-xl bg-emerald-400 text-slate-950 text-sm font-extrabold">Continue</button>
      </div>
    </Modal>
  );
}

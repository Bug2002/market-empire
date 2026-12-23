"use client";

import React, { useEffect, useRef, useState } from "react";
import type { GameState } from "@/game/types";
import { pushBackHandler } from "@/lib/native";

/** One pointer: "tap" waits for the player to press the target, "next" just explains it. */
interface Step { target: string; text: string; kind: "tap" | "next" }
const tap = (target: string, text: string): Step => ({ target, text, kind: "tap" });
const next = (target: string, text: string): Step => ({ target, text, kind: "next" });

const BASICS: Step[] = [
  next("mission", "Your next goal is always here. If you ever feel lost, tap this bar."),
  next("phone", "Your phone has your messages, bank and news."),
  next("time", "Game time runs by itself. Pause it or speed it up here. That's everything. Good luck!"),
];
const INTRO: Step[] = [
  next("money", "This is everything you own. Grow it to ₹100 crore to win the game."),
  tap("mission", "This bar shows your next goal. Tap it."),
  tap("work", "Tap here to work a shift and earn your first pay."),
  ...BASICS,
];
/** Shown when the player taps Go on one of the early missions. */
const MISSION_STEPS: Record<string, Step[]> = {
  explore: [tap("visit", "Tap Visit to spend time by the river.")],
  study: [tap("learn", "Tap Learn to take this short course.")],
  stock: [
    tap("stock-ITC", "Shares of ITC are affordable. Tap it."),
    tap("buy", "Tap Buy."),
    tap("confirm-order", "You are buying 1 share. Tap to confirm."),
  ],
  shop: [tap("shop-buy", "Tap Buy Now to order it.")],
  event: [tap("attend", "Tap to attend this event.")],
  model: [tap("train", "Tap to train your first model.")],
};

const EVENT = "me:tour";
let active = false;
export const isTourActive = () => active;
const start = (steps: Step[]) => window.dispatchEvent(new CustomEvent(EVENT, { detail: steps }));
export const replayBasics = () => start([INTRO[0], ...BASICS]);
export const startMissionTour = (id: string) => {
  if (!active && MISSION_STEPS[id]) start(MISSION_STEPS[id]);
};

const isNew = (s: GameState) => !s.progress.allOpen && s.progress.done.length === 0;
export const needsWelcome = (s: GameState) => isNew(s) && !s.progress.started;

function findTarget(name: string): HTMLElement | null {
  const el = document.querySelector<HTMLElement>(`[data-tour="${name}"]`);
  return el && el.getClientRects().length > 0 ? el : null;
}

export function Tour({ state }: { state: GameState }) {
  const [steps, setSteps] = useState<Step[]>([]);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const step = steps[0];
  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; });

  useEffect(() => {
    const on = (e: Event) => setSteps((e as CustomEvent<Step[]>).detail);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);

  const { started, skipTour } = state.progress;
  useEffect(() => {
    if (started && !skipTour && isNew(stateRef.current)) start(INTRO);
  }, [started, skipTour]);

  useEffect(() => {
    active = steps.length > 0;
    if (active) return pushBackHandler(() => setSteps([]));
  }, [steps.length]);

  // Follow the target; stay hidden until it is on screen and nothing covers it
  useEffect(() => {
    setRect(null);
    if (!step) return;
    let scrolled = false;
    const timer = setInterval(() => {
      const el = findTarget(step.target);
      if (!el) return setRect(null);
      if (!scrolled) {
        el.scrollIntoView({ block: "center" });
        scrolled = true;
      }
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      setRect(top && (el.contains(top) || top.closest("[data-tour-overlay]")) ? r : null);
    }, 120);
    const click = (e: MouseEvent) => {
      if (step.kind === "tap" && findTarget(step.target)?.contains(e.target as Node)) setSteps((s) => s.slice(1));
    };
    document.addEventListener("click", click, true);
    return () => {
      clearInterval(timer);
      document.removeEventListener("click", click, true);
    };
  }, [step]);

  if (!step || !rect) return null;
  const pad = 6;
  const box = { left: rect.left - pad, top: rect.top - pad, right: rect.right + pad, bottom: rect.bottom + pad };
  const below = box.bottom < window.innerHeight * 0.55;
  const shade = "fixed bg-black/70";
  return (
    <div data-tour-overlay className="fixed inset-0 z-[110] pointer-events-none" role="dialog" aria-label="Guide">
      <div className={`${shade} pointer-events-auto inset-x-0 top-0`} style={{ height: Math.max(0, box.top) }} />
      <div className={`${shade} pointer-events-auto inset-x-0 bottom-0`} style={{ top: box.bottom }} />
      <div className={`${shade} pointer-events-auto left-0`} style={{ top: box.top, height: box.bottom - box.top, width: Math.max(0, box.left) }} />
      <div className={`${shade} pointer-events-auto right-0`} style={{ top: box.top, height: box.bottom - box.top, left: box.right }} />
      <div className={`fixed rounded-xl border-2 border-amber-300 tour-ring ${step.kind === "next" ? "pointer-events-auto" : ""}`} style={{ left: box.left, top: box.top, width: box.right - box.left, height: box.bottom - box.top }} />
      <div
        className="fixed left-1/2 -translate-x-1/2 w-[88%] max-w-[360px] rounded-2xl bg-white text-slate-900 p-4 shadow-2xl pointer-events-auto"
        style={below ? { top: box.bottom + 14 } : { bottom: window.innerHeight - box.top + 14 }}
      >
        <p className="text-[15px] font-semibold leading-snug">{step.text}</p>
        <div className="flex items-center justify-between mt-3">
          <button onClick={() => setSteps([])} className="text-[13px] text-slate-500 py-1">Skip guide</button>
          {step.kind === "next" && (
            <button onClick={() => setSteps((s) => s.slice(1))} className="px-5 py-2 rounded-lg bg-emerald-600 text-white text-[14px] font-bold">{steps.length > 1 ? "Next" : "Start playing"}</button>
          )}
        </div>
      </div>
    </div>
  );
}

export function Welcome({ state, onStart }: { state: GameState; onStart: (name: string, skipTour: boolean) => void }) {
  const [name, setName] = useState("");
  if (!needsWelcome(state)) return null;
  const begin = (skip: boolean) => onStart(name.trim() || state.playerName, skip);
  return (
    <div className="fixed inset-0 z-[105] bg-[#070b12] flex justify-center">
      <div
        className="w-full max-w-[450px] h-full flex flex-col justify-end p-6 bg-cover bg-top"
        style={{ backgroundImage: "linear-gradient(180deg, rgba(7,11,18,0) 25%, rgba(7,11,18,0.92) 60%, #070b12), url('/images/empire-cover.jpg')" }}
      >
        <h1 className="text-3xl font-black text-white leading-tight">Market Empire</h1>
        <p className="text-[16px] text-slate-200 mt-2 leading-snug">You have ₹38,000, a small rented room and a big dream. Can you become a billionaire?</p>
        <label className="text-[14px] text-slate-300 mt-6" htmlFor="player-name">Your name</label>
        <input id="player-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={state.playerName} className="mt-1 w-full bg-slate-900/90 border border-white/25 rounded-xl px-4 py-3 text-[16px] text-white outline-none focus:border-emerald-400" />
        <button onClick={() => begin(false)} className="mt-4 w-full py-4 rounded-xl bg-emerald-400 text-slate-950 text-[17px] font-black">Start my journey</button>
        <button onClick={() => begin(true)} className="mt-2 w-full py-3 text-[14px] text-slate-400">Start without the guide</button>
      </div>
    </div>
  );
}

"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Home, LineChart, Rocket, ShoppingBag, Users, Smartphone, Bell, Play, Pause, FastForward, SkipForward,
  Settings, SignalHigh, BatteryFull, Wifi, Download, Sparkles, Clock, HelpCircle, ShieldCheck, RotateCcw, CheckCircle2, AlertCircle,
} from "lucide-react";
import type { AssetType, GameState } from "@/game/types";
import { DEFAULT_SAVE_KEY } from "@/game/engine";
import { computeNetWorth, computeStageNumber, getTradeIncome, formatINR, formatIndianINR, formatPct, formatClock, getDateString, getDayName, REGIME_COLORS } from "@/game/utils";
import { COMPANIES } from "@/game/data/market";
import MarketTerminal from "./MarketTerminal";
import StartupsView from "./StartupsView";
import AiLabView from "./AiLabView";
import CryptoMiningView from "./CryptoMiningView";
import BusinessView from "./BusinessView";
import LifeWorldView from "./LifeWorldView";
import ShoppingViews from "./ShoppingViews";
import SocialView from "./SocialView";
import PhoneOverlay from "./PhoneOverlay";
import { Badge, Fold, Modal } from "./ui";
import { FEATURE_NAMES, isUnlocked, playerLevel, type Feature } from "@/game/progression";
import { COMMONS_CREDITS } from "@/game/data/photos";
import { isTourActive, needsWelcome, replayBasics, Tour, Welcome } from "./Tour";
import { GUIDES } from "@/game/guides";
import { signed, tone } from "./SignalsView";
import HackView from "./HackView";
import { TradeResult } from "./TradeResult";
import { Gate, LevelUp, MissionBar, MissionsModal } from "./Missions";
import { IS_NATIVE, pushBackHandler } from "@/lib/native";
import { isMuted, setMuted, sfxError, sfxSuccess } from "@/lib/sfx";

type MainTab = "life" | "markets" | "empire" | "lifestyle" | "social";
const EMPIRE_TABS = [["ailab", "AI Lab"], ["startups", "Startups"], ["mining", "Mining"], ["business", "Company"], ["hacking", "Dark Web"]] as const;
type Toast = { id: number; ok: boolean; text: string };

export default function GameClient() {
  const [state, setState] = useState<GameState | null>(null);
  const [mainTab, setMainTab] = useState<MainTab>("life");
  const [lifeSub, setLifeSub] = useState<string>("home");
  const [empireSub, setEmpireSub] = useState<"startups" | "ailab" | "mining" | "business" | "hacking">("startups");
  const [lifestyleSub, setLifestyleSub] = useState<string>("properties");
  const [socialSub, setSocialSub] = useState<string>("people");
  const [marketSub, setMarketSub] = useState("");
  const [marketMode, setMarketMode] = useState<AssetType>("STOCK");
  const [marketFocus, setMarketFocus] = useState<string | null>(null);
  const [startupFocus, setStartupFocus] = useState<string | null>(null);

  const [phoneOpen, setPhoneOpen] = useState(false);
  const [phoneApp, setPhoneApp] = useState<string | undefined>(undefined);
  const [phoneThread, setPhoneThread] = useState<string | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [renameStr, setRenameStr] = useState("");
  const [newLifeName, setNewLifeName] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"loading" | "saved" | "saving">("loading");
  const [sfxMuted, setSfxMuted] = useState(false);
  useEffect(() => { setSfxMuted(isMuted()); }, []);
  const [nwCompact, setNwCompact] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<GameState | null>(null);
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => { stateRef.current = state; }, [state]);

  const pushToast = useCallback((ok: boolean, text: string) => {
    if (!text || text === "Read") return;
    if (ok) sfxSuccess(); else sfxError();
    const id = Date.now() + Math.floor(Math.random() * 999);
    setToasts((prev) => [...prev.slice(-2), { id, ok, text }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 2600);
  }, []);

  // Load persisted game from database (with localStorage instant cache)
  useEffect(() => {
    const key = (localStorage.getItem("me_save_key") || DEFAULT_SAVE_KEY).slice(0, 80);
    localStorage.setItem("me_save_key", key);
    try {
      const cached = localStorage.getItem(`me_cache_${key}`);
      if (cached) {
        const parsed = JSON.parse(cached) as GameState;
        if (parsed && typeof parsed.day === "number") setState(parsed);
      }
    } catch {}
    fetch(`/api/game?key=${encodeURIComponent(key)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && d.state) {
          setState(d.state);
          stateRef.current = d.state;
          setSaveStatus("saved");
        } else {
          setSaveStatus("loading");
          pushToast(false, "Connecting to save database — retrying...");
        }
      })
      .catch(() => {
        setSaveStatus("loading");
      });

    // Register service worker for Android installability
    if (!IS_NATIVE && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, [pushToast]);

  // Strictly serialised action queue -> no overlapping state writes
  const dispatchRaw = useCallback((action: { type: string; [key: string]: any }, opts?: { silent?: boolean }) => {
    return new Promise<boolean>((resolve) => {
      queueRef.current = queueRef.current.then(async () => {
        const current = stateRef.current;
        const saveKey = current?.saveKey || localStorage.getItem("me_save_key") || DEFAULT_SAVE_KEY;
        try {
          if (!opts?.silent) setSaveStatus("saving");
          const res = await fetch("/api/game", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ saveKey, action }),
          });
          const data = await res.json();
          if (data.state && typeof data.state.day === "number") {
            stateRef.current = data.state;
            setState(data.state);
            setSaveStatus("saved");
            if (!IS_NATIVE) try {
              localStorage.setItem(`me_cache_${data.state.saveKey}`, JSON.stringify(data.state));
            } catch {}
          }
          if (!opts?.silent && action.type !== "MARK_THREAD_READ") pushToast(data.ok !== false, data.message ?? "Done");
          resolve(Boolean(data.ok));
        } catch {
          setSaveStatus("loading");
          if (!opts?.silent) pushToast(false, "Could not save that action — your last save is safe.");
          resolve(false);
        }
      });
    });
  }, [pushToast]);

  const onAction = useCallback((type: string, extra: Record<string, any> = {}) => {
    void dispatchRaw({ type, ...extra });
  }, [dispatchRaw]);

  // Simulation auto-clock loop
  useEffect(() => {
    if (!state) return;
    const interval = setInterval(() => {
      const s = stateRef.current;
      if (!s || s.speed === 0 || isTourActive() || needsWelcome(s) || document.visibilityState === "hidden") return;
      const mins = s.speed === 4 ? 120 : 30;
      void dispatchRaw({ type: "ADVANCE_TIME", minutes: mins }, { silent: true });
    }, 3400);
    return () => clearInterval(interval);
  }, [state?.speed !== undefined ? state.speed > 0 : false, dispatchRaw]);

  const openPhone = useCallback((app?: string, threadId?: string | null) => {
    setPhoneApp(app);
    setPhoneThread(threadId ?? null);
    setPhoneOpen(true);
  }, []);

  // Clear first so choosing the same section twice still switches to it
  const goSub = useCallback((set: (v: string) => void, value: string) => {
    set("");
    setTimeout(() => set(value), 0);
  }, []);

  const navigate = useCallback((target: string, refId?: string) => {
    // If opening social/message notification with NPC thread ref -> open phone directly to that DM
    const cur = stateRef.current;
    if ((target === "messages" || target === "social") && refId && cur?.threads.some((t) => t.id === refId)) {
      openPhone("messages", refId);
      return;
    }
    if (target === "signals" || target === "mystocks") {
      setMainTab("markets");
      goSub(setMarketSub, target);
    } else if (target === "markets") {
      setMainTab("markets");
      if (refId) {
        setMarketFocus(refId);
        setTimeout(() => setMarketFocus(null), 1800);
      }
    } else if (target === "markets-crypto") {
      setMarketMode("CRYPTO");
      setMainTab("markets");
      if (refId) {
        setMarketFocus(refId);
        setTimeout(() => setMarketFocus(null), 1800);
      }
    } else if (target === "startups") {
      setMainTab("empire");
      setEmpireSub("startups");
      if (refId) {
        setStartupFocus(refId);
        setTimeout(() => setStartupFocus(null), 1800);
      }
    } else if (target === "ailab") {
      setMainTab("empire"); setEmpireSub("ailab");
    } else if (target === "hacking") {
      setMainTab("empire"); setEmpireSub("hacking");
    } else if (target === "mining") {
      setMainTab("empire"); setEmpireSub("mining");
    } else if (target === "business") {
      setMainTab("empire"); setEmpireSub("business");
    } else if (target === "properties") {
      setMainTab("lifestyle"); goSub(setLifestyleSub, "properties");
    } else if (target === "vehicles") {
      setMainTab("lifestyle"); goSub(setLifestyleSub, "vehicles");
    } else if (target === "fashion" || target === "shopping") {
      setMainTab("lifestyle"); goSub(setLifestyleSub, "fashion");
    } else if (target === "wardrobe") {
      setMainTab("lifestyle"); goSub(setLifestyleSub, "wardrobe");
    } else if (target === "tech") {
      setMainTab("lifestyle"); goSub(setLifestyleSub, "tech");
    } else if (target === "events") {
      setMainTab("social"); goSub(setSocialSub, "events");
    } else if (target === "social") {
      setMainTab("social"); goSub(setSocialSub, "people");
    } else if (target === "messages") {
      openPhone("messages", refId || null);
    } else if (target === "banking") {
      openPhone("banking");
    } else if (target === "career") {
      setMainTab("life"); goSub(setLifeSub, "career");
    } else if (target === "travel") {
      setMainTab("life"); goSub(setLifeSub, "city");
    } else {
      setMainTab("life"); goSub(setLifeSub, "home");
    }
  }, [openPhone, goSub]);

  // Scroll to top on main tab change
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [mainTab, empireSub, lifestyleSub]);

  // Android back: return to the Life tab before leaving the app
  useEffect(() => (mainTab !== "life" ? pushBackHandler(() => setMainTab("life")) : undefined), [mainTab]);

  if (!state) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[#070b12] p-6">
        <div className="w-full max-w-sm rounded-3xl overflow-hidden border border-white/10 bg-slate-900 shadow-2xl animate-in-up">
          <div className="h-52 relative bg-cover bg-center" style={{ backgroundImage: "linear-gradient(180deg, rgba(7,11,18,0.1), #0f172a), url('/images/empire-cover.jpg')" }} />
          <div className="p-5 -mt-8 relative">
            <p className="text-[11px] tracking-[0.25em] text-emerald-300 font-extrabold uppercase">Market Empire</p>
            <h1 className="text-2xl font-black text-white leading-tight mt-1">From a Small Room to a Billionaire Lifestyle</h1>
            <p className="text-[13px] text-slate-400 mt-3">Opening your world in Ahmedabad...</p>
            <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden mt-4">
              <div className="h-full w-1/2 bg-emerald-400 animate-pulse rounded-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const nw = computeNetWorth(state);
  const stage = computeStageNumber(state);
  const tradeIncome = getTradeIncome(state);
  const unreadCount =
    state.notifications.filter((n) => !n.read).length +
    state.threads.reduce((s, t) => s + t.unread, 0) +
    state.emails.filter((e) => !e.read).length;

  const tabNeeds: Partial<Record<MainTab, Feature>> = { markets: "markets", empire: "ailab", lifestyle: "shopping", social: "social" };
  const NAV_ITEMS = [
    { id: "life", label: "Home", icon: Home },
    { id: "markets", label: "Stocks", icon: LineChart },
    { id: "empire", label: "Business", icon: Rocket },
    { id: "lifestyle", label: "Shop", icon: ShoppingBag },
    { id: "social", label: "People", icon: Users },
  ].filter((n) => { const need = tabNeeds[n.id as MainTab]; return !need || isUnlocked(state, need); }) as { id: MainTab; label: string; icon: any }[];

  const hourNow = Math.floor(state.minuteOfDay / 60);
  const ambientBg =
    hourNow >= 5 && hourNow < 11
      ? "bg-gradient-to-b from-[#0b1726] via-[#070d16] to-[#05080e]"
      : hourNow >= 11 && hourNow < 17
        ? "bg-gradient-to-b from-[#0a1a2b] via-[#060e18] to-[#05080e]"
        : hourNow >= 17 && hourNow < 20
          ? "bg-gradient-to-b from-[#1e1220] via-[#0c101b] to-[#05080e]"
          : "bg-[#05080e]";

  return (
    <div className={`min-h-dvh w-full flex items-center justify-center gap-7 md:px-4 md:py-2 transition-colors duration-1000 ${ambientBg}`}>
      {/* Desktop Left Showcase */}
      <aside className="hidden xl:flex w-[300px] shrink-0 flex-col gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-[13px] tracking-widest uppercase"><span className="w-2 h-2 bg-emerald-400 rounded-full" /> Android Lifestyle Simulation</div>
          <h1 className="text-4xl font-black leading-none tracking-tight mt-2 bg-gradient-to-r from-white via-emerald-100 to-amber-200 bg-clip-text text-transparent">MARKET<br />EMPIRE</h1>
          <p className="text-sm font-semibold text-slate-300 mt-2">From a Small Room in Ahmedabad to a Billionaire Lifestyle</p>
        </div>
        <div className="rounded-3xl overflow-hidden border border-white/10 relative h-52 shadow-2xl" style={{ backgroundImage: "url('/images/empire-cover.jpg')", backgroundSize: "cover", backgroundPosition: "center 22%" }}>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/85 to-transparent p-4">
            <p className="text-[13px] font-bold text-emerald-300">Chapter {stage} • Living in {state.currentCity}</p>
            <p className="text-[12px] text-slate-300 mt-0.5">Every rupee, relationship and achievement is earned inside one simulated economy.</p>
          </div>
        </div>
        <div className="rounded-2xl bg-[#0c1422] border border-white/10 p-4 space-y-2.5">
          <p className="text-[13px] font-bold text-slate-200 uppercase tracking-wider">5 Stages of Wealth & Power</p>
          {["The Beginner", "The Growing Trader", "The Professional Investor", "The Entrepreneur", "The Billionaire"].map((label, idx) => (
            <div key={label} className={`flex items-center gap-2.5 text-[13px] ${stage >= idx + 1 ? "text-white font-semibold" : "text-slate-500"}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${stage > idx + 1 ? "bg-emerald-400 text-slate-950" : stage === idx + 1 ? "bg-amber-400 text-slate-950" : "bg-white/10 text-slate-400"}`}>{stage > idx + 1 ? "✓" : idx + 1}</span>
              {label}
            </div>
          ))}
        </div>
        <div className="rounded-2xl bg-emerald-400/8 border border-emerald-400/20 p-3.5 text-[12px] text-emerald-100 leading-relaxed">
          Deep simulation: 27 verified stocks (incl. TMPV & TMCV post-demerger), 4 cryptos with PoW/PoS truth, 12 startups, 5-level AI lab & agents, ASIC mining, 10 business industries, 12 adult NPC relationships with memory.
        </div>
      </aside>

      {/* Android Device Shell */}
      <div className="game-shell relative w-full md:max-w-[450px] flex flex-col bg-[#070b12] phone-bezel">
        {/* Decorative status bar (the real one is shown in the Android app) */}
        {!IS_NATIVE && <div className="h-6 px-4 flex items-center justify-between bg-black text-[11px] text-slate-300 font-mono-num shrink-0">
          <span>{formatClock(state.minuteOfDay)}</span>
          <div className="w-16 h-3 bg-neutral-900 rounded-full -mt-1" />
          <span className="flex items-center gap-1"><SignalHigh size={11} /> 5G <BatteryFull size={14} className="text-emerald-400" /></span>
        </div>}

        {/* Game HUD */}
        <header className="shrink-0 bg-[#0b1320] border-b border-white/10 z-30">
          <div className="px-3 pt-2.5 pb-2 flex items-center justify-between gap-3">
            <div data-tour="money" className="min-w-0">
              <button className="block text-left max-w-full" onClick={() => setNwCompact(!nwCompact)}>
                <span className="block text-[13px] text-slate-400">Level {playerLevel(state)} • Net worth</span>
                <span className="block text-2xl font-black text-white font-mono-num leading-tight truncate">{nwCompact ? formatIndianINR(nw) : formatINR(nw)}</span>
              </button>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button data-tour="phone" onClick={() => openPhone()} className="relative w-12 h-12 rounded-2xl bg-emerald-400 text-slate-950 flex items-center justify-center" aria-label="Open Smartphone">
                <Smartphone size={23} />
                {unreadCount > 0 && <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 text-white text-[12px] font-bold flex items-center justify-center">{unreadCount > 99 ? "99+" : unreadCount}</span>}
              </button>
              <button onClick={() => { setRenameStr(state.playerName); setNewLifeName(""); setConfirmReset(false); setSettingsOpen(true); }} className="w-10 h-12 text-slate-300 flex items-center justify-center" aria-label="Settings"><Settings size={21} /></button>
            </div>
          </div>
          <div className="px-3 pb-2 grid grid-cols-3 gap-1.5">
            <div className="rounded-lg bg-white/5 px-2.5 py-1.5 min-w-0">
              <span className="block text-[12px] text-slate-400">Cash</span>
              <span className="block text-sm font-bold font-mono-num text-white truncate">{formatINR(state.cash, state.cash >= 1e7)}</span>
            </div>
            <button onClick={() => openPhone("banking")} className="rounded-lg bg-white/5 px-2.5 py-1.5 text-left min-w-0">
              <span className="block text-[12px] text-slate-400">Bank</span>
              <span className="block text-sm font-bold font-mono-num text-white truncate">{state.bank > 0 ? formatINR(state.bank, state.bank >= 1e7) : "₹0"}</span>
            </button>
            <button onClick={() => navigate(isUnlocked(state, "markets") ? "mystocks" : "home")} className="rounded-lg bg-white/5 px-2.5 py-1.5 text-left min-w-0">
              <span className="block text-[12px] text-slate-400 whitespace-nowrap">Trade income</span>
              <span className={`block text-sm font-bold font-mono-num truncate ${state.tradeHistory.length ? tone(tradeIncome) : "text-slate-400"}`}>{state.tradeHistory.length ? `${tradeIncome >= 0 ? "+" : "−"}${formatINR(Math.abs(tradeIncome), Math.abs(tradeIncome) >= 1e6)}` : "₹0"}</span>
            </button>
          </div>
          <div className="px-3 pb-2 flex items-center justify-between">
            <span className="text-sm text-slate-300">Day {state.day}, {formatClock(state.minuteOfDay)}</span>
            <div data-tour="time" className="flex items-center gap-1.5">
              <button onClick={() => onAction("SET_SPEED", { speed: state.speed === 0 ? 1 : 0 })} aria-label={state.speed === 0 ? "Play" : "Pause"} className={`h-8 px-3 rounded-lg flex items-center gap-1 text-[13px] font-bold ${state.speed === 0 ? "bg-amber-400 text-slate-950" : "bg-white/10 text-slate-200"}`}>
                {state.speed === 0 ? <><Play size={13} /> Play</> : <><Pause size={13} /> Pause</>}
              </button>
              <button onClick={() => onAction("SET_SPEED", { speed: state.speed === 4 ? 1 : 4 })} className={`h-8 px-3 rounded-lg flex items-center gap-1 text-[13px] font-bold ${state.speed === 4 ? "bg-emerald-400 text-slate-950" : "bg-white/10 text-slate-200"}`}><FastForward size={13} /> Fast</button>
            </div>
          </div>
          <MissionBar state={state} onGo={navigate} />
        </header>

        {/* Scrollable Content Area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto thin-scroll px-3 pt-2.5 bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.06),_transparent_50%)]">
          {mainTab === "life" && (
            <LifeWorldView
              state={state}
              onAction={onAction}
              onNavigate={navigate}
              onOpenMessages={(tid) => openPhone("messages", tid || null)}
              focusSub={lifeSub}
            />
          )}

          {mainTab === "markets" && (
            <Gate feature="markets" state={state}>
              <MarketTerminal state={state} onAction={onAction} focusSymbol={marketFocus} initialMode={marketMode} openTab={marketSub} />
            </Gate>
          )}

          {mainTab === "empire" && (
            <div>
              {EMPIRE_TABS.filter(([id]) => isUnlocked(state, id)).length > 1 && (
                <div className="flex gap-1 mb-3 bg-[#0c1422] p-1 rounded-2xl border border-white/10 overflow-x-auto no-scrollbar">
                  {EMPIRE_TABS.filter(([id]) => isUnlocked(state, id)).map(([id, label]) => (
                    <button key={id} onClick={() => setEmpireSub(id)} className={`flex-1 px-2.5 whitespace-nowrap py-2.5 rounded-xl text-[13px] font-bold ${empireSub === id ? "bg-violet-400 text-slate-950" : "text-slate-300"}`}>{label}</button>
                  ))}
                </div>
              )}
              <Gate feature={empireSub} state={state}>
              {empireSub === "hacking" && <HackView state={state} onAction={onAction} />}
              {empireSub === "startups" && (
                <StartupsView state={state} onAction={onAction} focusStartupId={startupFocus} onOpenMessages={(tid) => openPhone("messages", tid || null)} />
              )}
              {empireSub === "ailab" && <AiLabView state={state} onAction={onAction} />}
              {empireSub === "mining" && (
                <CryptoMiningView state={state} onAction={onAction} onOpenCrypto={(sym) => { setMarketMode("CRYPTO"); navigate("markets-crypto", sym); }} />
              )}
              {empireSub === "business" && <BusinessView state={state} onAction={onAction} />}
              </Gate>
            </div>
          )}

          {mainTab === "lifestyle" && (
            <ShoppingViews
              state={state}
              onAction={onAction}
              sub={lifestyleSub}
              onOpenHome={() => { setLifeSub("home"); setMainTab("life"); }}
            />
          )}

          {mainTab === "social" && (
            <Gate feature="social" state={state}>
              <SocialView state={state} onAction={onAction} onOpenMessages={(tid) => openPhone("messages", tid || null)} focusSub={socialSub} />
            </Gate>
          )}
        </div>

        {/* Bottom Android Game Navigation */}
        {NAV_ITEMS.length > 1 && <nav style={{ gridTemplateColumns: `repeat(${NAV_ITEMS.length}, 1fr)` }} className="shrink-0 h-[66px] bg-[#0a111d]/95 backdrop-blur-xl border-t border-white/10 grid px-1 pb-1 z-30">
          {NAV_ITEMS.map((n) => {
            const Icon = n.icon;
            const active = mainTab === n.id;
            return (
              <button
                key={n.id}
                onClick={() => {
                  setMainTab(n.id);
                  if (n.id === "lifestyle") setLifestyleSub(isUnlocked(state, "property") ? "properties" : "fashion");
                  if (n.id === "social") setSocialSub("people");
                  if (n.id === "empire" && !isUnlocked(state, empireSub)) setEmpireSub("ailab");
                }}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl transition ${active ? "text-emerald-300" : "text-slate-400"}`}
              >
                <div className={`px-3 py-1 rounded-full transition ${active ? "bg-emerald-400/15" : ""}`}>
                  <Icon size={22} />
                </div>
                <span className={`text-[13px] ${active ? "font-bold" : ""}`}>{n.label}</span>
              </button>
            );
          })}
        </nav>}
        {!IS_NATIVE && <div className="h-3 bg-black flex items-center justify-center shrink-0"><div className="w-20 h-1 bg-white/35 rounded-full" /></div>}
      </div>

      {/* Desktop Right Showcase */}
      <aside className="hidden xl:flex w-[300px] shrink-0 flex-col gap-4">
        <div className="rounded-3xl bg-gradient-to-br from-[#132a26] to-[#0d1524] border border-emerald-400/25 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-bold text-emerald-300 flex items-center gap-1.5"><Smartphone size={14} /> Android Companion</span>
            <Badge tone="green">APK</Badge>
          </div>
          <p className="text-[13px] text-slate-300 leading-relaxed">Download the full game as an Android app. It plays offline and keeps its own save on your phone.</p>
          <a href="/downloads/MarketEmpire.apk" download className="w-full py-2.5 rounded-xl bg-emerald-400 text-slate-950 font-bold text-[13px] flex items-center justify-center gap-1.5"><Download size={14} /> Download Android App</a>
        </div>

        <div className="rounded-2xl bg-[#0c1422] border border-white/10 p-4">
          <p className="text-[13px] font-bold text-white mb-3">Live Simulated Market Movers</p>
          <div className="space-y-2">
            {[...COMPANIES]
              .sort((a, b) => {
                const ca = state.stocks[a.symbol], cb = state.stocks[b.symbol];
                return Math.abs(((cb.price - cb.prevClose) / cb.prevClose)) - Math.abs(((ca.price - ca.prevClose) / ca.prevClose));
              })
              .slice(0, 5)
              .map((c) => {
                const st = state.stocks[c.symbol];
                const chg = ((st.price - st.prevClose) / st.prevClose) * 100;
                return (
                  <button key={c.symbol} onClick={() => { setMainTab("markets"); setMarketFocus(c.symbol); setTimeout(() => setMarketFocus(null), 1800); }} className="w-full flex items-center justify-between text-[13px] py-1 hover:text-emerald-300 text-left">
                    <span className="font-bold text-slate-200">{c.symbol}</span>
                    <span className="font-mono-num text-slate-400">{c.currency} {st.price.toFixed(1)}</span>
                    <span className={`font-mono-num font-bold ${chg >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{formatPct(chg)}</span>
                  </button>
                );
              })}
          </div>
        </div>

        <div className="rounded-2xl bg-[#0c1422] border border-white/10 p-4 space-y-2">
          <p className="text-[13px] font-bold text-white">Coming Up in Your World</p>
          {[...state.calendar].filter((c) => c.day >= state.day).sort((a, b) => a.day - b.day).slice(0, 3).map((c) => (
            <div key={c.id} className="text-[12px] text-slate-300 bg-white/5 rounded-lg px-2.5 py-2 flex justify-between">
              <span className="truncate pr-2">{c.title}</span><span className="text-amber-300 shrink-0">D{c.day}</span>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed px-1">Simulated game for entertainment & financial education. All prices, startups, events and corporate communications are fictional simulations. Never financial advice.</p>
      </aside>

      {/* Smartphone Overlay */}
      <PhoneOverlay
        open={phoneOpen}
        onClose={() => setPhoneOpen(false)}
        state={state}
        onAction={onAction}
        onNavigate={navigate}
        initialApp={phoneApp}
        initialThreadId={phoneThread}
      />

      <MissionsModal state={state} onGo={navigate} />
      <LevelUp state={state} />
      <TradeResult state={state} onAction={onAction} />
      <Tour state={state} />
      <Welcome state={state} onStart={(name, skipTour) => onAction("START_GAME", { name, skipTour })} />

      {/* Settings Modal */}
      <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Game Settings & World" subtitle={`Save slot: ${state.saveKey} • Revision ${state.revision}`}>
        <div className="space-y-4">
          <div className="rounded-xl bg-white/5 p-3 space-y-2">
            <label className="text-[13px] font-bold text-white">Player Name</label>
            <div className="flex gap-2">
              <input value={renameStr} onChange={(e) => setRenameStr(e.target.value)} className="flex-1 bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-[13px] text-white" />
              <button onClick={() => onAction("RENAME_PLAYER", { name: renameStr })} className="px-3 py-2 rounded-xl bg-emerald-400 text-slate-950 text-[13px] font-bold">Save</button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {!IS_NATIVE && (
              <a href="/downloads/MarketEmpire.apk" download className="p-3 rounded-xl bg-emerald-400/15 border border-emerald-400/30 text-left flex items-center gap-3">
                <Download size={18} className="text-emerald-300" />
                <div><p className="text-[13px] font-bold text-white">Download Android App (APK)</p><p className="text-[11px] text-slate-400">Plays offline. Starts its own save on your phone.</p></div>
              </a>
            )}
            <button onClick={() => { setSettingsOpen(false); setRulesOpen(true); }} className="p-3 rounded-xl bg-white/5 border border-white/10 text-left flex items-center gap-3">
              <HelpCircle size={18} className="text-sky-300" />
              <div><p className="text-[13px] font-bold text-white">How to play</p><p className="text-[11px] text-slate-400">The basics, and a short guide to everything you have opened</p></div>
            </button>
            <button
              onClick={() => {
                const next = !sfxMuted;
                setMuted(next);
                setSfxMuted(next);
                if (!next) sfxSuccess();
              }}
              className="p-3 rounded-xl bg-white/5 border border-white/10 text-left flex items-center justify-between gap-3"
            >
              <div><p className="text-[13px] font-bold text-white">Sound & Haptics</p><p className="text-[11px] text-slate-400">UPI chime, alerts & touch feedback</p></div>
              <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${sfxMuted ? "bg-white/10 text-slate-400" : "bg-emerald-400 text-slate-950"}`}>{sfxMuted ? "Muted" : "On"}</span>
            </button>
            <button
              onClick={() => {
                const bridge = (window as unknown as { MarketEmpireNative?: { checkUpdate?: () => void } }).MarketEmpireNative;
                if (bridge?.checkUpdate) {
                  bridge.checkUpdate();
                  pushToast(true, "Checking GitHub for updates...");
                } else {
                  pushToast(true, "Latest release available on GitHub.");
                }
              }}
              className="p-3 rounded-xl bg-white/5 border border-white/10 text-left flex items-center gap-3"
            >
              <Download size={18} className="text-emerald-300" />
              <div><p className="text-[13px] font-bold text-white">Check for updates</p><p className="text-[11px] text-slate-400">Check GitHub Releases for a newer APK</p></div>
            </button>
          </div>

          <div className="rounded-xl bg-white/5 p-3 space-y-2">
            <p className="text-[13px] font-bold text-white">Save Slots (3 Independent Lives)</p>
            <div className="grid grid-cols-3 gap-1.5">
              {([
                [DEFAULT_SAVE_KEY, "Slot 1"],
                ["empire-slot-2", "Slot 2"],
                ["empire-slot-3", "Slot 3"],
              ] as const).map(([key, label]) => {
                const active = (state.saveKey || DEFAULT_SAVE_KEY) === key;
                return (
                  <button
                    key={key}
                    onClick={() => {
                      if (active) return;
                      localStorage.setItem("me_save_key", key);
                      location.reload();
                    }}
                    className={`py-2 rounded-xl text-[12px] font-bold ${active ? "bg-emerald-400 text-slate-950" : "bg-white/10 text-slate-200"}`}
                  >
                    {label}{active ? " •" : ""}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-white/5 p-3 space-y-2">
            <p className="text-[13px] font-bold text-white flex items-center gap-1.5"><Download size={13} className="text-emerald-300" /> Backup / Restore Save</p>
            <p className="text-[11px] text-slate-400">Export your save as JSON before switching phones, or restore a backup anytime.</p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const blob = new Blob([JSON.stringify(state)], { type: "application/json" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `market-empire-day-${state.day}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                  pushToast(true, "Save backup exported!");
                }}
                className="flex-1 py-2 rounded-xl bg-emerald-400 text-slate-950 text-[12px] font-bold"
              >
                Export JSON
              </button>
              <label className="flex-1 py-2 rounded-xl bg-sky-400 text-slate-950 text-[12px] font-bold text-center cursor-pointer">
                Import JSON
                <input
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    file.text().then((txt) => {
                      try {
                        const parsed = JSON.parse(txt);
                        onAction("IMPORT_STATE", { save: parsed });
                        setSettingsOpen(false);
                      } catch {
                        pushToast(false, "Invalid JSON save file.");
                      }
                    });
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>

          <div className="rounded-xl bg-white/5 p-3 space-y-2">
            <p className="text-[13px] font-bold text-white flex items-center gap-1.5"><RotateCcw size={13} className="text-rose-300" /> Start a Brand-New Life</p>
            <p className="text-[11px] text-slate-400">Resets your save back to Day 1 in your Ghatlodia rented room with ₹38,000 savings.</p>
            <input value={newLifeName} onChange={(e) => setNewLifeName(e.target.value)} placeholder={`Name (default ${state.playerName})`} className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-[13px] text-white" />
            {!confirmReset ? (
              <button onClick={() => setConfirmReset(true)} className="w-full py-2 rounded-xl bg-rose-500/20 text-rose-200 text-[13px] font-bold">Reset Current Save</button>
            ) : (
              <button onClick={() => { onAction("RESET_GAME", { playerName: newLifeName || state.playerName }); setSettingsOpen(false); setConfirmReset(false); }} className="w-full py-2 rounded-xl bg-rose-500 text-white text-[13px] font-bold">Confirm — Wipe Progress & Restart</button>
            )}
          </div>

          <details className="rounded-xl bg-white/5 p-3 text-[12px] text-slate-400">
            <summary className="font-bold text-slate-200 cursor-pointer">Credits, Licensing & Portrait Attributions</summary>
            <p className="mt-2 leading-relaxed">
              Cover artwork generated specifically for Market Empire. NPC photography from Pexels under the Pexels License (free to use, models portrayed as fictional game characters — images do not imply real people endorse this game). Portrait photographers include Helena Lopes, RDNE Stock project, Shiva Kumar Reddy, Pavel Danilyuk, Vika Glitter, kaboompics, Eric Moura and Ionela Mat.
            </p>
            <p className="mt-2 leading-relaxed">
              Public company names, ticker symbols and exchange codes belong to their respective owners and are used strictly for simulated financial education (not endorsed by Apple, Reliance, Tata, NVIDIA, etc.). All startups are fictional.
            </p>
          </details>
          <details className="rounded-xl bg-white/5 p-3 text-[12px] text-slate-400">
            <summary className="font-bold text-slate-200 cursor-pointer">Photo credits</summary>
            <p className="mt-2 leading-relaxed">Car, property, city, clothing and gadget photos are from Pexels unless listed here. They illustrate each item and may show a similar model or place. The photos below are from Wikimedia Commons, cropped and resized; each stays under its own licence.</p>
            <ul className="mt-2 space-y-1.5">
              {COMMONS_CREDITS.map((c) => (
                <li key={c.url} className="break-words">{c.title} by {c.author}, {c.licence}. <span className="text-slate-500 break-all">{c.url}</span></li>
              ))}
            </ul>
          </details>
        </div>
      </Modal>

      {/* Simulation Rules Modal */}
      <Modal open={rulesOpen} onClose={() => setRulesOpen(false)} title="How to play" subtitle="Earn money, invest it, and grow from one room to ₹100 crore." wide>
        <div className="space-y-3 text-sm text-slate-200 leading-relaxed">
          <ol className="space-y-2 list-decimal pl-5">
            <li>Follow the yellow goal bar at the top. Tap Go and it takes you to the right place.</li>
            <li>Work shifts for steady pay, and sleep when your energy is low.</li>
            <li>Invest what you can spare. Prices go down as well as up.</li>
            <li>Each finished goal pays a reward and opens a new part of the game.</li>
          </ol>
          <button onClick={() => { setRulesOpen(false); replayBasics(); }} className="w-full py-3 rounded-xl bg-emerald-400 text-slate-950 font-bold">Show me the screen again</button>
          {(Object.keys(GUIDES) as Feature[]).filter((g) => isUnlocked(state, g)).map((g) => (
            <Fold key={g} title={FEATURE_NAMES[g]}><ul className="list-disc pl-5 space-y-1">{GUIDES[g].map((x) => <li key={x}>{x}</li>)}</ul></Fold>
          ))}
          <Fold title="Detailed rules">
          <section className="bg-white/5 rounded-xl p-3">
            <h4 className="font-bold text-emerald-300 mb-1">1. Stock & Crypto Market Model</h4>
            <p>Prices follow a stochastic log-return model combining fundamental long-run growth, P/E valuation stretch, market regime (Bull, Bear, Sideways, High Volatility, Market Crash), sector momentum & rotation, interest rates, inflation, decaying news impulses and your own order flow (large trades move prices relative to daily liquidity). Daily OHLC candles and 15-minute intraday candles are built from live ticks. Sessions follow IST times with NSE/NYSE holidays and extended-hours spreads. Real company tickers were verified (TMPV & TMCV after Tata Motors 2025 demerger; BYD HKEX 1211 after 2025 bonus adjustment; TSM NYSE ADR 1 ADS = 5 common shares; TM NYSE ADR 1 ADS = 10 ordinary shares).</p>
          </section>
          <section className="bg-white/5 rounded-xl p-3">
            <h4 className="font-bold text-amber-300 mb-1">2. Orders, Shorts, Fees & Simulated Indian Taxes</h4>
            <p>Market orders fill immediately with spread/slippage charges. Limit orders fill when price reaches your level; Stop orders trigger breakouts/stops. Bracket Stop-Loss & Take-Profit orders attach to positions and auto-close. Short selling (Sell without long position) requires Finance skill Lv 4 & ₹50k net worth, charges 9% p.a. borrow interest daily, pays dividends to lenders and can face margin calls. Simulated stock taxes: 20% STCG &lt;1 year, 12.5% LTCG after ₹1.25 lakh annual exemption; STT/brokerage/stamp charges per trade. Crypto: 30% on positive disposal gains + 1% TDS on sales + exchange fees.</p>
          </section>
          <section className="bg-white/5 rounded-xl p-3">
            <h4 className="font-bold text-violet-300 mb-1">3. Startups & AI Lab</h4>
            <p>Private startups are fictional scenarios. Founders evaluate pre-money valuation, your reputation and negotiation skill — countering unfair discounts. Signing moves cash into equity ownership; weekly simulation updates revenue, expenses, runway, funding rounds (diluting non-participants!), down rounds, failures, dividends, acquisition offers and strategic buyouts. AI Lab training calculates validation accuracy vs training accuracy (overfitting from excess epochs, poor splits and mismatched learning rates). Agents never touch your main bank once funded and obey hard position, stop-loss and daily-loss circuit breakers.</p>
          </section>
          <section className="bg-white/5 rounded-xl p-3">
            <h4 className="font-bold text-orange-300 mb-1">4. Mining vs Staking</h4>
            <p>Bitcoin uses SHA-256 PoW; Litecoin uses Scrypt PoW with real-world LTC + Dogecoin AuxPoW merged-mining payouts. Revenue = rewards + transaction fees; profit subtracts electricity, pool fees, maintenance, technicians and facility rent. Difficulty rises over time, ASICs wear and depreciate, heat above 80–85°C throttles and harms hardware, and Bitcoin halving cuts block subsidy by 50%. Ethereum and Solana are Proof of Stake — only stakeable, never mineable.</p>
          </section>
          <section className="bg-white/5 rounded-xl p-3">
            <h4 className="font-bold text-rose-300 mb-1">5. Consensual Relationships & NPC Memory</h4>
            <p>All romance-eligible characters are adults (ages 25–35 in-game profiles) with independent careers, schedules, ambitions and boundaries. Some characters explicitly prefer only friendship or professional partnerships — romance cannot be forced with them. Wealth unlocks venues and gifts, not affection; expensive gifts can be declined. Characters remember dates, gifts, promises, broken promises and how you respond to tension. Keep planned promises in your Calendar! You can also stay single anytime.</p>
          </section>
          </Fold>
          <p className="text-[11px] text-slate-500 text-center">This is a fictional simulation for entertainment and education — not investment advice.</p>
        </div>
      </Modal>

      {/* Toast Stack */}
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[120] w-[90%] max-w-[405px] space-y-2 pointer-events-none">
        {toasts.map((t) => (
          <div key={t.id} className={`pointer-events-auto rounded-2xl px-3.5 py-3 shadow-2xl border backdrop-blur-md flex items-start gap-2.5 animate-in-up ${t.ok ? "bg-[#102a23]/95 border-emerald-400/40" : "bg-[#2b1c17]/95 border-amber-400/40"}`}>
            {t.ok ? <CheckCircle2 size={17} className="text-emerald-300 shrink-0 mt-0.5" /> : <AlertCircle size={17} className="text-amber-300 shrink-0 mt-0.5" />}
            <p className="text-[13px] text-white font-medium leading-relaxed flex-1">{t.text}</p>
            <button onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))} className="text-slate-400 text-[13px] px-1">✕</button>
          </div>
        ))}
      </div>
    </div>
  );
}

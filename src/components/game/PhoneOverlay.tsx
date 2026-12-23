"use client";

import React, { useEffect, useState } from "react";
import {
  Smartphone, TrendingUp, VenetianMask, MessageCircle, Landmark, Mail, Calendar, Newspaper, LineChart, PieChart, ShoppingBag, Home,
  Car, Rocket, BrainCircuit, Pickaxe, Briefcase, Sparkles, ChevronLeft, Bell, Wifi, BatteryFull, SignalHigh,
  HeartHandshake, Wallet, Plus,
} from "lucide-react";
import type { GameState } from "@/game/types";
import { ELECTRONICS, JOB_ROLES } from "@/game/data/lifestyle";
import { dailyLivingCostEstimate } from "@/game/engine/life";
import { CA_ANNUAL_FEE, CA_NAME, estimateTaxSummary } from "@/game/engine/ca";
import { BankingExtras, FilteredBankStatement } from "./BankingExtras";
import { ThrillsCard } from "./ThrillsCard";
import { FlexCard } from "./FlexCard";
import { getCreditBreakdown, getInflationMultiplier, getWeather } from "@/game/engine/realism";
import { computeNetWorth, computeStageNumber, formatINR, formatClock, getDateString, STAGES } from "@/game/utils";
import { pushBackHandler } from "@/lib/native";
import { isUnlocked, tabFeature } from "@/game/progression";
import MessagesPanel from "./MessagesPanel";
import { Badge, Meter, SectionCard } from "./ui";

type ActionFn = (type: string, extra?: Record<string, any>) => void;

const APPS = [
  { id: "messages", label: "Messages", icon: MessageCircle, bg: "from-emerald-400 to-green-600", mode: "native" },
  { id: "pulse", label: "Feed", icon: HeartHandshake, bg: "from-rose-500 to-purple-600", mode: "native" },
  { id: "banking", label: "Banking", icon: Landmark, bg: "from-blue-500 to-indigo-700", mode: "native" },
  { id: "tax", label: "Tax & CA", icon: Wallet, bg: "from-amber-500 to-orange-700", mode: "native" },
  { id: "arena", label: "Arena", icon: Sparkles, bg: "from-fuchsia-500 to-emerald-600", mode: "native" },
  { id: "email", label: "Mail", icon: Mail, bg: "from-sky-400 to-blue-600", mode: "native" },
  { id: "calendar", label: "Calendar", icon: Calendar, bg: "from-red-500 to-rose-600", mode: "native" },
  { id: "news", label: "News", icon: Newspaper, bg: "from-slate-500 to-slate-700", mode: "native" },
  { id: "trading", label: "Trading", icon: LineChart, bg: "from-teal-400 to-emerald-700", mode: "nav", target: "markets" },
  { id: "signals", label: "BullMitra", icon: TrendingUp, bg: "from-emerald-500 to-lime-600", mode: "nav", target: "signals" },
  { id: "darkweb", label: "Dark Web", icon: VenetianMask, bg: "from-lime-600 to-slate-900", mode: "nav", target: "hacking" },
  { id: "portfolio", label: "Portfolio", icon: PieChart, bg: "from-emerald-500 to-teal-700", mode: "nav", target: "markets-portfolio" },
  { id: "shopping", label: "Shopping", icon: ShoppingBag, bg: "from-pink-400 to-rose-600", mode: "nav", target: "fashion" },
  { id: "property", label: "Property", icon: Home, bg: "from-amber-400 to-orange-600", mode: "nav", target: "properties" },
  { id: "vehicles", label: "Cars", icon: Car, bg: "from-red-500 to-slate-800", mode: "nav", target: "vehicles" },
  { id: "startups", label: "Startups", icon: Rocket, bg: "from-violet-400 to-indigo-700", mode: "nav", target: "startups" },
  { id: "ailab", label: "AI Lab", icon: BrainCircuit, bg: "from-cyan-400 to-blue-700", mode: "nav", target: "ailab" },
  { id: "mining", label: "Mining", icon: Pickaxe, bg: "from-orange-400 to-amber-700", mode: "nav", target: "mining" },
  { id: "business", label: "Business", icon: Briefcase, bg: "from-yellow-500 to-amber-700", mode: "nav", target: "business" },
  { id: "events", label: "Events", icon: Sparkles, bg: "from-fuchsia-500 to-purple-800", mode: "nav", target: "events" },
];

export default function PhoneOverlay({
  open,
  onClose,
  state,
  onAction,
  onNavigate,
  initialApp,
  initialThreadId,
}: {
  open: boolean;
  onClose: () => void;
  state: GameState;
  onAction: ActionFn;
  onNavigate: (target: string, refId?: string) => void;
  initialApp?: string;
  initialThreadId?: string | null;
}) {
  const [app, setApp] = useState<string>("home");
  const [threadId, setThreadId] = useState<string | null>(null);
  const [emailId, setEmailId] = useState<string | null>(null);
  const [ledger, setLedger] = useState<{ id: number; day: number; category: string; description: string; amount: number }[]>([]);
  const [fdAmt, setFdAmt] = useState("20000");
  const [fdMonths, setFdMonths] = useState(6);
  const [moveAmt, setMoveAmt] = useState("");
  const [loanAmt, setLoanAmt] = useState("50000");

  useEffect(() => {
    if (open) {
      if (initialApp === "messages") {
        setApp("messages");
        setThreadId(initialThreadId || null);
      } else if (initialApp) {
        // Check if native app or nav
        const found = APPS.find((a) => a.id === initialApp);
        if (found?.mode === "native") setApp(initialApp);
        else if (initialApp === "notifications") setApp("notifications");
        else setApp("home");
      } else {
        setApp("home");
        setThreadId(null);
      }
    }
  }, [open, initialApp, initialThreadId]);

  useEffect(() => {
    if (app === "banking") {
      fetch(`/api/ledger?key=${encodeURIComponent(state.saveKey)}`)
        .then((r) => r.json())
        .then((d) => { if (d.ok && Array.isArray(d.entries)) setLedger(d.entries); })
        .catch(() => {});
    }
  }, [app, state.revision, state.saveKey]);

  useEffect(() => {
    if (!open) return;
    return pushBackHandler(() => {
      if (threadId) setThreadId(null);
      else if (emailId) setEmailId(null);
      else if (app !== "home") setApp("home");
      else onClose();
    });
  }, [open, app, threadId, emailId, onClose]);

  if (!open) return null;

  const phone = ELECTRONICS.find((e) => e.id === state.equippedPhone);
  const isApple = phone?.brand === "Apple";
  const isSamsung = phone?.brand === "Samsung";
  const isCheap = state.equippedPhone === "redmi-basic";
  const nw = computeNetWorth(state);
  const stage = computeStageNumber(state);
  const unreadThreads = state.threads.reduce((s, t) => s + t.unread, 0);
  const unreadNotifs = state.notifications.filter((n) => !n.read).length;
  const unreadEmails = state.emails.filter((e) => !e.read).length;
  const living = dailyLivingCostEstimate(state);
  const job = JOB_ROLES.find((j) => j.id === state.jobId);

  const appLocked = (target?: string) => {
    const f = tabFeature(target === "markets-portfolio" ? "markets" : target);
    return !!f && !isUnlocked(state, f);
  };

  const handleApp = (a: (typeof APPS)[number]) => {
    if (a.mode === "nav" && a.target) {
      onClose();
      if (a.target === "markets-portfolio") onNavigate("mystocks");
      else onNavigate(a.target);
    } else {
      setApp(a.id);
      if (a.id === "messages") setThreadId(null);
    }
  };

  const isGoogle = phone?.brand === "Google";
  const osName = isApple ? "iOS 18" : isSamsung ? "One UI 7" : isGoogle ? "Pixel UI • Android 15" : "HyperOS";
  const osWallpaper = isApple
    ? "bg-gradient-to-b from-[#1a2238] via-[#0c1222] to-[#070b12]"
    : isSamsung
      ? "bg-gradient-to-b from-[#0c2348] via-[#09162e] to-[#050b16]"
      : isGoogle
        ? "bg-gradient-to-b from-[#2b2233] via-[#171622] to-[#0a0b10]"
        : "bg-gradient-to-b from-amber-950/35 via-[#0b1322] to-[#070b12]";
  const osAccent = isApple ? "text-sky-300" : isSamsung ? "text-blue-300" : isGoogle ? "text-amber-200" : "text-emerald-300";
  const osIconShape = isGoogle ? "rounded-full" : isSamsung ? "rounded-[20px]" : isApple ? "rounded-[14px]" : "rounded-2xl";
  const osWidget = isApple
    ? "rounded-[26px] bg-white/10 backdrop-blur-xl border border-white/20"
    : isSamsung
      ? "rounded-[28px] bg-[#102546]/90 border border-blue-400/20"
      : isGoogle
        ? "rounded-[24px] bg-[#262030]/90 border border-amber-200/15"
        : "rounded-3xl bg-gradient-to-br from-slate-900/95 to-emerald-950/50 border border-white/10";
  const activeEmail = state.emails.find((e) => e.id === emailId);

  return (
    <div className="fixed inset-0 z-[95] bg-black/80 backdrop-blur-md flex items-center justify-center p-0 sm:p-3" onMouseDown={onClose}>
      <div
        className={`w-full h-full sm:h-[91dvh] sm:max-w-[408px] sm:rounded-[44px] overflow-hidden flex flex-col relative bg-[#070b12] ${isApple ? "sm:border-[10px] sm:border-[#2b2e35] shadow-[0_30px_90px_rgba(0,0,0,0.8)]" : isSamsung ? "sm:border-[8px] sm:border-[#1a2433] shadow-[0_30px_90px_rgba(0,0,0,0.8)]" : isCheap ? "sm:border-[11px] sm:border-[#181818] shadow-[0_30px_90px_rgba(0,0,0,0.8)]" : "sm:border-[9px] sm:border-[#1d2633]"}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Status bar + island/notch */}
        <div className="relative px-5 pt-2.5 pb-1.5 flex items-center justify-between text-[12px] text-white bg-black/50 z-20 shrink-0">
          <span className="font-semibold font-mono-num">{formatClock(state.minuteOfDay)}</span>
          {isApple && <div className="absolute left-1/2 -translate-x-1/2 top-1.5 w-24 h-6 bg-black rounded-full border border-white/10 flex items-center justify-end pr-2"><span className="w-2 h-2 rounded-full bg-indigo-950 ring-1 ring-white/15" /></div>}
          {(isSamsung || isGoogle) && <div className="absolute left-1/2 -translate-x-1/2 top-2 w-3 h-3 bg-black rounded-full ring-1 ring-white/15" />}
          {isCheap && <div className="absolute left-1/2 -translate-x-1/2 top-0 w-16 h-3 bg-black rounded-b-xl" />}
          <div className="flex items-center gap-1.5">
            <SignalHigh size={12} /><span className="text-[11px]">{isApple ? "5G+" : "5G"}</span><Wifi size={12} /><BatteryFull size={16} className={isApple ? "text-white" : "text-emerald-300"} />
            <button onClick={() => setApp(app === "notifications" ? "home" : "notifications")} className="relative ml-0.5 p-0.5">
              <Bell size={13} />
              {unreadNotifs > 0 && <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-rose-500 text-white text-[10px] rounded-full flex items-center justify-center">{unreadNotifs > 9 ? "9+" : unreadNotifs}</span>}
            </button>
          </div>
        </div>

        {/* App screen */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden relative">
          {app === "home" ? (
            <div className={`flex-1 overflow-y-auto no-scrollbar p-4 ${osWallpaper}`}>
              {/* Device OS Hero Widget */}
              <div className={`${osWidget} p-4 mb-4 shadow-lg`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`text-[11px] font-semibold uppercase tracking-wider ${osAccent}`}>{osName} • {phone?.name?.split(" ").slice(0, 3).join(" ") || "Redmi"}</p>
                    <p className="text-lg font-bold text-white mt-0.5">{isGoogle ? `${getDateString(state)}` : `Hey, ${state.playerName.split(" ")[0]}`}</p>
                    <p className="text-[12px] text-slate-400">{isGoogle ? `${state.currentCity} • ${getWeather(state).tempC}°C ${getWeather(state).label}` : getDateString(state)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-black text-white leading-none">{formatClock(state.minuteOfDay).split(" ")[0]}</p>
                    <p className="text-[11px] text-slate-400 mt-1">{getWeather(state).tempC}°C • {getWeather(state).label}</p>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-slate-400">Net Worth • {STAGES[stage - 1].name}</p>
                    <p className={`text-base font-extrabold font-mono-num ${osAccent}`}>{formatINR(nw)}</p>
                  </div>
                  <button onClick={onClose} className="px-2.5 py-1.5 rounded-lg bg-white/10 text-[11px] text-slate-200 font-semibold">Back to World</button>
                </div>
              </div>

              {/* App Grid */}
              <div className="grid grid-cols-4 gap-y-4 gap-x-2">
                {APPS.filter((a) => !appLocked(a.target)).map((a) => {
                  const Icon = a.icon;
                  const badge = a.id === "messages" ? unreadThreads : a.id === "pulse" ? state.threads.filter((t) => t.category === "ROMANCE_SOCIAL").reduce((s, t) => s + t.unread, 0) : a.id === "email" ? unreadEmails : 0;
                  return (
                    <button key={a.id} onClick={() => handleApp(a)} className="flex flex-col items-center gap-1.5 group">
                      <div className={`w-14 h-14 ${osIconShape} bg-gradient-to-br ${a.bg} flex items-center justify-center shadow-lg relative active:scale-90 transition`}>
                        <Icon size={25} className="text-white" />
                        {badge > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 border-2 border-[#0b1322] text-white text-[11px] font-bold flex items-center justify-center">{badge}</span>}
                      </div>
                      <span className="text-[11px] text-slate-200 font-medium">{a.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-h-0 bg-[#0b1320]">
              {app !== "messages" && (
                <div className="px-3 py-2.5 border-b border-white/10 flex items-center justify-between bg-[#111c2e] shrink-0">
                  <button onClick={() => {
                    if (app === "email" && emailId) setEmailId(null);
                    else setApp("home");
                  }} className="flex items-center gap-1 text-[13px] font-bold text-sky-300">
                    <ChevronLeft size={16} /> {app === "email" && emailId ? "Mailboxes" : "Home"}
                  </button>
                  <span className="text-[13px] font-bold text-white">
                    {app === "notifications" ? "Notifications" : APPS.find((a) => a.id === app)?.label || "App"}
                  </span>
                  <div className="w-10" />
                </div>
              )}
              {app === "messages" && (
                <div className="px-3 pt-2 pb-1 border-b border-white/10 flex items-center justify-between bg-[#111c2e] shrink-0">
                  <button onClick={() => { if (threadId) setThreadId(null); else setApp("home"); }} className="text-[13px] font-bold text-emerald-300 flex items-center gap-1"><ChevronLeft size={15} /> {threadId ? "Messages" : "Phone Home"}</button>
                  <span className="text-[13px] font-bold text-white">{threadId ? "Conversation" : "Messages"}</span>
                  <div className="w-12" />
                </div>
              )}

              <div className={`flex-1 min-h-0 ${app === "messages" || app === "notifications" ? "p-3" : "p-3 overflow-y-auto thin-scroll"}`}>
                {app === "messages" && (
                  <div className="h-full overflow-y-auto thin-scroll">
                    <MessagesPanel state={state} onAction={onAction} threadId={threadId} onSelectThread={setThreadId} />
                  </div>
                )}

                {app === "notifications" && (
                  <div className="space-y-2">
                    <button onClick={() => onAction("MARK_ALL_READ")} className="text-[12px] text-emerald-300 font-bold mb-1">Clear all unread badges</button>
                    {state.notifications.length === 0 && <p className="text-[13px] text-slate-500 text-center py-6">No notifications yet.</p>}
                    {state.notifications.slice(0, 50).map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          onAction("MARK_THREAD_READ", { threadId: n.refId || "", notificationId: n.id });
                          if (n.app === "Tax & CA") { setApp("tax"); return; }
                          if (n.app === "Thrills" || n.app === "Arena") { setApp("arena"); return; }
                          if (n.app === "Shakti Bank" || n.targetTab === "banking") { setApp("banking"); return; }
                          onClose();
                          if (n.targetTab) onNavigate(n.targetTab, n.refId);
                        }}
                        className={`w-full text-left p-3 rounded-2xl border transition ${n.read ? "bg-white/4 border-white/5" : "bg-white/10 border-emerald-400/25"}`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-bold text-emerald-300">{n.app}</span>
                          <span className="text-[11px] text-slate-500">Day {n.day} • {formatClock(n.minute)}</span>
                        </div>
                        <p className="text-[13px] font-bold text-white leading-snug">{n.title}</p>
                        <p className="text-[12px] text-slate-300 mt-1 leading-relaxed">{n.body}</p>
                      </button>
                    ))}
                  </div>
                )}

                {app === "banking" && (
                  <div className="space-y-3">
                    <div className="rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-slate-900 p-4 text-white shadow-xl">
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-bold">Shakti Universal Bank (Simulated)</span>
                        <Landmark size={18} />
                      </div>
                      <p className="text-[11px] opacity-80 mt-2">Bank balance, earns 4% a year</p>
                      <p className="text-2xl font-extrabold font-mono-num mt-0.5">{formatINR(state.bank)}</p>
                      <p className="text-[13px] mt-1">Cash in hand {formatINR(state.cash)}</p>
                      <div className="mt-3 pt-3 border-t border-white/20 flex justify-between text-[11px] opacity-90 font-mono-num">
                        <span>4532 •••• •••• 8842</span>
                        <span>UPI: {state.playerName.toLowerCase().replace(/[^a-z]/g, "").slice(0, 10) || "player"}@shakti</span>
                      </div>
                      <div className="mt-2 flex justify-between text-[12px]">
                        <span>CIBIL: <b>{state.creditScore}</b>/850 ({getCreditBreakdown(state).tier})</span>
                        <span>Inflation: <b>{getInflationMultiplier(state).toFixed(2)}×</b></span>
                      </div>
                    </div>

                    <SectionCard className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <h4 className="text-[13px] font-bold text-white">CIBIL Score Breakdown</h4>
                        <span className="text-[11px] font-bold text-emerald-300">{getCreditBreakdown(state).tier}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-[11px] bg-white/5 rounded-xl p-2 text-center">
                        <div><span className="text-slate-400 block">Payments</span><b className="text-white">{getCreditBreakdown(state).paymentHistory}</b></div>
                        <div><span className="text-slate-400 block">Card Used</span><b className="text-white">{getCreditBreakdown(state).utilizationPct}%</b></div>
                        <div><span className="text-slate-400 block">Tax Status</span><b className="text-white">{getCreditBreakdown(state).taxStatus}</b></div>
                      </div>
                      <p className="text-[11px] text-slate-400">{getCreditBreakdown(state).tip}</p>
                    </SectionCard>

                    <SectionCard className="space-y-2">
                      <h4 className="text-sm font-bold text-white">Move money</h4>
                      <div className="flex items-center gap-2">
                        <span className="flex-1 flex items-center gap-1 bg-slate-900 border border-white/15 rounded-lg px-3 py-2.5 text-white">₹<input aria-label="Amount to move" inputMode="numeric" value={moveAmt} onChange={(e) => setMoveAmt(e.target.value.replace(/\D/g, ""))} placeholder="Amount" className="w-full bg-transparent text-sm font-mono-num outline-none" /></span>
                        <button onClick={() => setMoveAmt(String(Math.floor(Math.max(state.cash, 0))))} className="px-3 py-2.5 rounded-lg bg-white/10 text-[13px] text-white">All cash</button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button onClick={() => onAction("TRANSFER", { from: "cash", to: "bank", amount: Number(moveAmt) })} className="py-2.5 rounded-xl bg-emerald-400 text-slate-950 text-sm font-bold">Put in bank</button>
                        <button onClick={() => onAction("TRANSFER", { from: "bank", to: "cash", amount: Number(moveAmt) })} className="py-2.5 rounded-xl bg-white/10 text-white text-sm font-bold">Take out</button>
                      </div>
                      <p className="text-[12px] text-slate-400">Local spots, gym & daily living use cash. Online orders, subscriptions, travel & taxes use your bank account.</p>
                    </SectionCard>

                    <FilteredBankStatement state={state} />

                    <SectionCard className="text-[12px] text-slate-300 space-y-1">
                      <p className="font-bold text-white">Account Snapshot</p>
                      <p>• Entry job: {job?.title} ({job && job.salaryMonthly > 0 ? formatINR(job.salaryMonthly, true) + "/mo if shifts worked" : "Freelance"})</p>
                      <p>• Home: {state.homePropertyId === "rented-room" ? "Rented Room in Ghatlodia (₹4,500/mo)" : "See Property Portfolio"}</p>
                      <p>• Bank loans outstanding: {state.bankLoans.length} • Fixed Deposits: {state.fixedDeposits.length}</p>
                    </SectionCard>

                    <SectionCard className="space-y-2">
                      <h4 className="text-[13px] font-bold text-white">Fixed Deposits (Safe Savings)</h4>
                      <div className="flex gap-2">
                        <input value={fdAmt} onChange={(e) => setFdAmt(e.target.value.replace(/[^0-9]/g, ""))} className="flex-1 bg-slate-900 border border-white/15 rounded-lg px-2.5 py-2 text-[13px] text-white" />
                        <select value={fdMonths} onChange={(e) => setFdMonths(Number(e.target.value))} className="bg-slate-900 border border-white/15 rounded-lg px-2 text-[13px] text-white">
                          <option value={3}>3 mo (6.2%)</option>
                          <option value={6}>6 mo (6.8%)</option>
                          <option value={12}>1 yr (7.2%)</option>
                          <option value={24}>2 yr (7.6%)</option>
                        </select>
                      </div>
                      <button onClick={() => onAction("OPEN_FD", { amount: Number(fdAmt), months: fdMonths })} className="w-full py-2 rounded-xl bg-blue-500 text-white text-[13px] font-bold">Open Fixed Deposit (Min ₹10k)</button>
                      {state.fixedDeposits.map((fd) => (
                        <div key={fd.id} className="flex items-center justify-between bg-white/5 p-2 rounded-lg text-[12px]">
                          <span className="text-slate-200">{formatINR(fd.principal)} @ {(fd.rate * 100).toFixed(1)}% (Day {fd.maturityDay})</span>
                          <button onClick={() => onAction("BREAK_FD", { id: fd.id })} className="text-amber-300 text-[11px] font-semibold">Redeem</button>
                        </div>
                      ))}
                    </SectionCard>

                    <SectionCard className="space-y-2">
                      <h4 className="text-[13px] font-bold text-white">Personal Credit Line</h4>
                      <p className="text-[11px] text-slate-400">Limits depend on monthly salary, net worth and credit score. Unsecured rates 11.5%–15% p.a., 24 months EMI.</p>
                      <input value={loanAmt} onChange={(e) => setLoanAmt(e.target.value.replace(/[^0-9]/g, ""))} className="w-full bg-slate-900 border border-white/15 rounded-lg px-2.5 py-2 text-[13px] text-white font-mono-num" />
                      <button onClick={() => onAction("TAKE_LOAN", { principal: Number(loanAmt) })} className="w-full py-2 rounded-xl bg-emerald-400 text-slate-950 text-[13px] font-bold">Apply for Instant Loan</button>
                      {state.bankLoans.map((l) => (
                        <div key={l.id} className="bg-white/5 rounded-lg p-2 text-[11px] text-slate-300">Remaining principal {formatINR(l.principal, true)} • EMI {formatINR(l.emiMonthly, true)}/mo ({l.remainingMonths} months left)</div>
                      ))}
                    </SectionCard>

                    <BankingExtras state={state} onAction={onAction} />
                  </div>
                )}

                {app === "tax" && (
                  <div className="space-y-3">
                    {(() => {
                      const tax = estimateTaxSummary(state);
                      const alreadyFiled = state.ca.taxHistory.some((f) => f.year === tax.year);
                      return (
                        <SectionCard className="space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="text-[13px] font-bold text-white">CA & Tax Filing (ITR)</h4>
                            <span className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${state.ca.hired ? "bg-emerald-400/20 text-emerald-300" : "bg-white/10 text-slate-300"}`}>
                              {state.ca.hired ? "CA Active" : "Self Filing"}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400">
                            {state.ca.hired
                              ? `${CA_NAME} optimizes deductions (~22% legal tax savings + 80G charity).`
                              : `Hire ${CA_NAME} (${formatINR(CA_ANNUAL_FEE)}/yr from bank) to save ~22% on annual ITR and boost credit score.`}
                          </p>
                          <div className="grid grid-cols-2 gap-2 text-[12px] bg-white/5 rounded-xl p-2.5">
                            <div><span className="text-slate-400 block text-[11px]">Est. Income (Y{tax.year})</span><span className="text-white font-bold font-mono-num">{formatINR(tax.estimatedIncome, true)}</span></div>
                            <div><span className="text-slate-400 block text-[11px]">Tax Payable</span><span className={`font-bold font-mono-num ${tax.taxPayable > 0 ? "text-amber-300" : "text-emerald-300"}`}>{formatINR(tax.taxPayable)}</span></div>
                            {tax.deductionSaved > 0 && <div className="col-span-2 text-[11px] text-emerald-300">CA + 80G savings: {formatINR(tax.deductionSaved)}</div>}
                          </div>
                          <div className="flex gap-2">
                            {state.ca.hired ? (
                              <button onClick={() => onAction("CA_FIRE")} className="px-3 py-2 rounded-xl bg-white/10 text-slate-200 text-[12px] font-bold">End CA</button>
                            ) : (
                              <button onClick={() => onAction("CA_HIRE")} className="px-3 py-2 rounded-xl bg-amber-400 text-slate-950 text-[12px] font-bold">Hire CA ({formatINR(CA_ANNUAL_FEE, true)})</button>
                            )}
                            <button disabled={alreadyFiled} onClick={() => onAction("CA_FILE_TAX")} className="flex-1 py-2 rounded-xl bg-emerald-400 disabled:bg-white/10 disabled:text-slate-400 text-slate-950 text-[12px] font-bold">
                              {alreadyFiled ? `Year ${tax.year} Filed` : `File ITR (Year ${tax.year})`}
                            </button>
                          </div>
                          {state.ca.taxHistory.slice(0, 5).map((f) => (
                            <div key={f.year} className="flex justify-between text-[11px] text-slate-300 bg-white/5 rounded-lg px-2.5 py-1.5">
                              <span>Year {f.year} • Day {f.day}{f.withCa ? " • CA" : ""}</span>
                              <span className="font-mono-num font-bold text-white">{formatINR(f.taxPaid)}</span>
                            </div>
                          ))}
                        </SectionCard>
                      );
                    })()}
                    <SectionCard className="space-y-2">
                      <h4 className="text-[13px] font-bold text-white">80G Charity & Compliance</h4>
                      <button onClick={() => onAction("CHARITY_DONATE", { amount: 5000 })} className="w-full py-2 rounded-xl bg-emerald-400/20 border border-emerald-400/35 text-emerald-100 text-[12px] font-bold">Donate ₹5,000 to Charity (80G Tax Break)</button>
                      <p className="text-[11px] text-slate-400">Total 80G donated: {formatINR(state.thrills.charityTotal)}</p>
                      {state.businesses.length > 0 && (
                        <button onClick={() => onAction("GST_FILE")} className="w-full py-2 rounded-xl bg-sky-400 text-slate-950 text-[12px] font-bold">File Business GST Return (from Bank)</button>
                      )}
                      {state.extras.taxNotice && (
                        <button onClick={() => onAction("TAX_NOTICE_SETTLE")} className="w-full py-2 rounded-xl bg-rose-400 text-slate-950 text-[12px] font-bold">
                          Settle Tax Notice ({formatINR(state.ca.hired ? Math.round(state.extras.taxNotice.amount * 0.6) : state.extras.taxNotice.amount)})
                        </button>
                      )}
                    </SectionCard>
                  </div>
                )}

                {app === "arena" && (
                  <div className="space-y-3">
                    <FlexCard state={state} />
                    <ThrillsCard state={state} onAction={onAction} />

                    <SectionCard>
                      <h4 className="text-[13px] font-bold text-white mb-2">Transaction Ledger</h4>
                      <p className="text-[11px] text-slate-500 mb-2">Trades and investments recorded in your save:</p>
                      <div className="space-y-1 max-h-52 overflow-y-auto thin-scroll">
                        {ledger.length === 0 && <p className="text-[11px] text-slate-500">Make trades or startup investments to write ledger entries.</p>}
                        {ledger.map((l) => (
                          <div key={l.id} className="bg-black/25 rounded px-2 py-1.5 text-[11px] flex justify-between gap-2">
                            <span className="text-slate-300 line-clamp-1 flex-1">D{l.day} • {l.description}</span>
                            {l.amount !== 0 && <span className={l.amount < 0 ? "text-rose-300" : "text-emerald-300"}>{formatINR(l.amount, true)}</span>}
                          </div>
                        ))}
                      </div>
                    </SectionCard>
                  </div>
                )}

                {app === "email" && !activeEmail && (
                  <div className="space-y-2">
                    {state.emails.map((e) => (
                      <button key={e.id} onClick={() => { setEmailId(e.id); if (!e.read) onAction("MARK_ALL_READ"); }} className={`w-full text-left p-3 rounded-2xl border ${e.read ? "bg-white/5 border-white/5" : "bg-sky-500/10 border-sky-400/30"}`}>
                        <div className="flex justify-between text-[11px] mb-1"><span className="text-sky-300 font-bold">{e.from}</span><span className="text-slate-500">Day {e.day}</span></div>
                        <p className="text-[13px] font-bold text-white">{e.subject}</p>
                      </button>
                    ))}
                  </div>
                )}

                {app === "email" && activeEmail && (
                  <SectionCard className="space-y-3">
                    <Badge tone="blue">{activeEmail.tag}</Badge>
                    <h3 className="text-sm font-bold text-white leading-snug">{activeEmail.subject}</h3>
                    <p className="text-[12px] text-slate-400">From: {activeEmail.from} • Day {activeEmail.day}</p>
                    <div className="text-[13px] text-slate-200 leading-relaxed whitespace-pre-wrap border-t border-white/10 pt-3 font-mono-num text-[12px]">{activeEmail.body}</div>
                  </SectionCard>
                )}

                {app === "calendar" && (
                  <div className="space-y-2">
                    <p className="text-[12px] text-slate-400">Today is Day {state.day} — {getDateString(state)}</p>
                    {[...state.calendar].filter((c) => c.day >= state.day - 1).sort((a, b) => a.day - b.day).slice(0, 50).map((c) => (
                      <div key={c.id} className="flex items-start gap-2.5 bg-white/5 rounded-xl p-2.5">
                        <div className={`w-10 rounded-lg py-1 text-center shrink-0 font-bold ${c.category === "EARNINGS" ? "bg-amber-400/20 text-amber-300" : c.category === "HOLIDAY" ? "bg-rose-400/20 text-rose-300" : c.category === "EVENT" ? "bg-purple-400/20 text-purple-300" : "bg-sky-400/20 text-sky-300"}`}>
                          <p className="text-[10px]">DAY</p><p className="text-[13px]">{c.day}</p>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-white leading-snug">{c.title}</p>
                          <p className="text-[11px] text-slate-400">{c.category}{c.location ? ` • ${c.location}` : ""}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {app === "news" && (
                  <div className="space-y-2.5">
                    <p className="text-[11px] text-amber-200 bg-amber-400/10 rounded-lg px-2 py-1.5">Simulated financial news generated by the economy model. Not real-world news.</p>
                    {state.news.slice(0, 30).map((n) => (
                      <SectionCard key={n.id} className="!p-2.5">
                        <div className="flex justify-between text-[11px] mb-1"><span className="text-slate-400">{n.source}</span><Badge tone={n.sentiment === "POSITIVE" ? "green" : n.sentiment === "NEGATIVE" ? "red" : "slate"}>{n.sentiment}</Badge></div>
                        <p className="text-[13px] font-bold text-white leading-snug">{n.title}</p>
                        <p className="text-[12px] text-slate-400 mt-1 leading-relaxed">{n.summary}</p>
                        {n.tickers.length > 0 && (
                          <div className="flex gap-1 mt-1.5 flex-wrap">
                            {n.tickers.map((t) => <button key={t} onClick={() => { onClose(); onNavigate("markets", t); }} className="text-[11px] px-2 py-0.5 rounded bg-emerald-400/15 text-emerald-300 font-bold">{t} →</button>)}
                          </div>
                        )}
                      </SectionCard>
                    ))}
                  </div>
                )}

                {app === "pulse" && (
                  <div className="space-y-2">
                    <p className="text-[12px] text-slate-400 pb-1">Latest posts from your circle & network</p>
                    {state.socialPosts.slice(0, 10).map((p) => (
                      <div key={p.id} className="bg-white/5 rounded-xl p-2.5 text-[13px]">
                        <p className="font-bold text-white mb-1">{p.authorId === "player" ? `${state.playerName} (You)` : p.authorId.charAt(0).toUpperCase() + p.authorId.slice(1)} • Day {p.day}</p>
                        <p className="text-slate-300 text-[12px] leading-relaxed">{p.text}</p>
                        <p className="text-[11px] text-rose-300 mt-1.5">♥ {p.likes} likes</p>
                      </div>
                    ))}
                    <button onClick={() => { onClose(); onNavigate("social"); }} className="w-full py-2.5 rounded-xl bg-rose-400 text-slate-950 text-[13px] font-bold">Open Full Pulse Feed & Profiles</button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Device-accurate Navigation Bar */}
        {isSamsung || isCheap ? (
          <div className="h-9 bg-black flex items-center justify-around text-slate-400 shrink-0 z-20 text-[13px]">
            <button onClick={() => setApp("home")} className="px-4 py-1 hover:text-white" title="Recents">|||</button>
            <button onClick={onClose} className="px-4 py-1 hover:text-white" title="Home">○</button>
            <button onClick={() => (app === "home" ? onClose() : setApp("home"))} className="px-4 py-1 hover:text-white" title="Back">◁</button>
          </div>
        ) : (
          <div className="h-7 bg-black flex items-center justify-center shrink-0 z-20" onClick={() => (app === "home" ? onClose() : setApp("home"))}>
            <div className={`${isApple ? "w-32 h-1.5 bg-white/80" : "w-24 h-1 bg-white/50"} rounded-full cursor-pointer hover:bg-white transition`} title="Back / Home" />
          </div>
        )}
      </div>
    </div>
  );
}

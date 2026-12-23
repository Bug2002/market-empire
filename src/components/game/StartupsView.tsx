"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Rocket, Lock, CheckCircle2, TrendingUp, AlertTriangle, FileText, Users, Coins, MapPin, Briefcase, Building2, Scale, MessageSquare, ArrowRight } from "lucide-react";
import type { GameState } from "@/game/types";
import { STARTUPS, STARTUP_MAP, StartupDef } from "@/game/data/ventures";
import { computeNetWorth, computeStageNumber, formatINR, formatIndianINR } from "@/game/utils";
import { runStartupFundraisingAnalysis } from "@/game/engine/venturesStartupAi";
import { Badge, Meter, Modal, SectionCard } from "./ui";

type ActionFn = (type: string, extra?: Record<string, any>) => void;

export default function StartupsView({
  state,
  onAction,
  focusStartupId,
  onOpenMessages,
}: {
  state: GameState;
  onAction: ActionFn;
  focusStartupId?: string | null;
  onOpenMessages: (threadId?: string) => void;
}) {
  const [cat, setCat] = useState("All");
  const [selected, setSelected] = useState<StartupDef | null>(null);
  const [pitchTab, setPitchTab] = useState<"deck" | "founder" | "financials" | "market" | "negotiate" | "agreement">("deck");
  const [amountStr, setAmountStr] = useState("100000");
  const [preMoneyStr, setPreMoneyStr] = useState("");
  const [followOnAmt, setFollowOnAmt] = useState("");
  const [showAgreementModal, setShowAgreementModal] = useState<string | null>(null);

  const stage = computeStageNumber(state);
  const categories = ["All", ...Array.from(new Set(STARTUPS.map((s) => s.category)))];
  // Deals the player can join now come first, cheapest at the top
  const list = STARTUPS.filter((s) => cat === "All" || s.category === cat).sort((a, b) => Number(stage < a.unlockStage) - Number(stage < b.unlockStage) || a.minInvestment - b.minInvestment);
  const portfolio = Object.values(state.startupInvestments);
  const activePort = portfolio.filter((p) => p.status === "ACTIVE");
  const investedTotal = activePort.reduce((s, p) => s + p.investedTotal, 0);
  const currentValue = activePort.reduce((s, p) => s + (p.equityPct / 100) * p.currentValuation, 0);

  useEffect(() => {
    if (focusStartupId && STARTUP_MAP[focusStartupId]) {
      const def = STARTUP_MAP[focusStartupId];
      setSelected(def);
      setPitchTab("deck");
      initOffer(def);
    }
  }, [focusStartupId]);

  const initOffer = (def: StartupDef) => {
    const ask = state.startupInvestments[def.id]?.status === "ACTIVE" ? state.startupInvestments[def.id].currentValuation : def.valuation;
    setAmountStr(String(def.minInvestment));
    setPreMoneyStr(String(Math.round(ask)));
  };

  const openStartup = (def: StartupDef, tab: typeof pitchTab = "deck") => {
    setSelected(def);
    setPitchTab(tab);
    initOffer(def);
  };

  const askVal = selected ? (state.startupInvestments[selected.id]?.status === "ACTIVE" ? state.startupInvestments[selected.id].currentValuation : selected.valuation) : 0;
  const offerVal = Number(preMoneyStr) || askVal;
  const offerAmt = Number(amountStr) || 0;
  const equityPreview = (offerAmt / Math.max(1, offerVal + offerAmt)) * 100;
  const discountPct = askVal > 0 ? ((askVal - offerVal) / askVal) * 100 : 0;
  const analytics = selected ? runStartupFundraisingAnalysis(state, selected.id) : null;

  const openOffersForSelected = selected ? state.startupOffers.filter((o) => o.startupId === selected.id && (o.status === "TERMS_READY" || o.status === "COUNTERED")) : [];
  const selectedInv = selected ? state.startupInvestments[selected.id] : undefined;

  return (
    <div className="space-y-3 pb-4">
      {portfolio.length > 0 && (
        <SectionCard>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[13px] font-bold text-white">My Private Portfolio ({portfolio.length})</h3>
            <div className="text-right">
              <span className="text-[11px] text-slate-400">Stake value </span>
              <span className="text-[13px] font-bold text-emerald-300 font-mono-num">{formatINR(currentValue, true)}</span>
            </div>
          </div>
          <div className="text-[11px] text-slate-400 mb-2">Invested {formatINR(investedTotal, true)} • Private holdings are illiquid except in exit windows or discounted secondary sales.</div>
          <div className="space-y-2.5">
            {portfolio.map((inv) => {
              const def = STARTUP_MAP[inv.startupId];
              if (!def) return null;
              const stakeVal = inv.status === "ACTIVE" ? (inv.equityPct / 100) * inv.currentValuation : 0;
              const pnl = inv.status === "ACTIVE" ? stakeVal - inv.investedTotal : inv.exitProceeds - inv.investedTotal;
              const daysLeftExit = inv.exitDeadlineDay ? inv.exitDeadlineDay - state.day : 0;
              return (
                <div key={inv.startupId} className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${def.logoBg} flex items-center justify-center text-[13px] font-extrabold text-white`}>{def.initials}</div>
                      <div>
                        <p className="text-[13px] font-bold text-white">{def.name}</p>
                        <p className="text-[11px] text-slate-400">Invested {formatINR(inv.investedTotal, true)} • {inv.equityPct.toFixed(4)}% equity</p>
                      </div>
                    </div>
                    <Badge tone={inv.status === "ACTIVE" ? "green" : inv.status === "ACQUIRED" ? "gold" : inv.status === "IPO" ? "purple" : "red"}>{inv.status}</Badge>
                  </div>

                  {inv.status === "ACTIVE" && (
                    <>
                      <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                        <div className="bg-black/20 rounded p-1.5"><p className="text-slate-500">Stake Value</p><p className="font-bold text-white font-mono-num">{formatINR(stakeVal, true)}</p></div>
                        <div className="bg-black/20 rounded p-1.5"><p className="text-slate-500">Unrealised P&L</p><p className={`font-bold font-mono-num ${pnl >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{pnl >= 0 ? "+" : ""}{formatINR(pnl, true)}</p></div>
                        <div className="bg-black/20 rounded p-1.5"><p className="text-slate-500">MRR</p><p className="font-bold text-sky-300 font-mono-num">{formatINR(inv.revenueMonthly, true)}</p></div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] mb-1"><span className="text-slate-400">Company Cash Runway</span><span className={inv.runwayMonths < 6 ? "text-rose-300 font-bold" : "text-slate-200"}>{Math.max(0, inv.runwayMonths).toFixed(1)} months</span></div>
                        <Meter value={inv.runwayMonths} max={30} color={inv.runwayMonths < 6 ? "#ff5a72" : inv.runwayMonths < 12 ? "#f4b844" : "#12d992"} />
                      </div>
                      {inv.exitOfferValue && daysLeftExit >= 0 && (
                        <div className="rounded-xl bg-emerald-400/12 border border-emerald-400/35 p-2.5 space-y-2">
                          <div className="flex items-center justify-between text-[13px]">
                            <span className="font-bold text-emerald-200">Strategic Buyout Offer</span>
                            <span className="font-mono-num font-extrabold text-emerald-300">{formatINR(inv.exitOfferValue, true)}</span>
                          </div>
                          <p className="text-[11px] text-slate-300">Exit window closes in {daysLeftExit} days (invested {formatINR(inv.investedTotal, true)}).</p>
                          <button onClick={() => onAction("EXIT_STARTUP", { startupId: inv.startupId, mode: "WINDOW" })} className="w-full py-2 rounded-lg bg-emerald-400 text-slate-950 text-[13px] font-bold">Accept Acquisition / Sell Stake</button>
                        </div>
                      )}
                      <div className="flex gap-1.5 pt-1 flex-wrap">
                        <button onClick={() => openStartup(def, "financials")} className="px-2.5 py-1.5 rounded-lg bg-white/10 text-[11px] text-slate-200 font-semibold">View Pitch & Metrics</button>
                        <button
                          onClick={() => {
                            const defaultAmt = def.minInvestment;
                            const a = followOnAmt ? Number(followOnAmt) : defaultAmt;
                            onAction("FOLLOW_ON_STARTUP", { startupId: inv.startupId, amount: a });
                            setFollowOnAmt("");
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-sky-400/15 text-sky-300 text-[11px] font-semibold"
                        >
                          Follow-On ({formatINR(followOnAmt ? Number(followOnAmt) : def.minInvestment, true)})
                        </button>
                        <input value={followOnAmt} onChange={(e) => setFollowOnAmt(e.target.value.replace(/[^0-9]/g, ""))} placeholder="Custom ₹" className="w-20 bg-slate-900 border border-white/15 rounded px-1.5 py-1 text-[11px] text-white" />
                        <button
                          onClick={() => onAction("EXIT_STARTUP", { startupId: inv.startupId, mode: "SECONDARY" })}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-400/15 text-amber-200 text-[11px] font-semibold"
                        >
                          Sell Secondary (~28% discount)
                        </button>
                      </div>
                    </>
                  )}

                  {inv.status !== "ACTIVE" && (
                    <div className="text-[12px] text-slate-300 bg-black/20 rounded-lg p-2">
                      {inv.status === "FAILED" ? `Startup failed — stake wiped out. Capital lost: ${formatINR(inv.investedTotal)}.` : `Exit proceeds received: ${formatINR(inv.exitProceeds, true)}.`} Total dividends: {formatINR(inv.dividendsReceived, true)}.
                    </div>
                  )}
                  {inv.notes.length > 0 && (
                    <div className="text-[11px] text-slate-500 line-clamp-2">{inv.notes[0]}</div>
                  )}
                </div>
              );
            })}
          </div>
        </SectionCard>
      )}

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {categories.map((c) => (
          <button key={c} onClick={() => setCat(c)} className={`shrink-0 px-2.5 py-1.5 rounded-full text-[11px] font-semibold border ${cat === c ? "bg-violet-400 text-slate-950 border-violet-400" : "bg-white/5 text-slate-300 border-white/10"}`}>
            {c}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {list.map((def) => {
          const locked = stage < def.unlockStage;
          const mine = state.startupInvestments[def.id]?.status === "ACTIVE";
          return (
            <div key={def.id} onClick={() => openStartup(def)} className={`rounded-2xl bg-[#101a2a] border ${mine ? "border-emerald-400/40" : "border-white/10"} p-3.5 cursor-pointer hover:border-violet-400/40 transition`}>
              <div className="flex items-start gap-3">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${def.logoBg} flex items-center justify-center font-extrabold text-base text-white shrink-0 shadow-lg`}>{def.initials}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="text-sm font-bold text-white">{def.name}</h3>
                    <Badge tone="purple">{def.stageRound}</Badge>
                    {mine && <Badge tone="green">Invested</Badge>}
                  </div>
                  <p className="text-[12px] text-slate-300 mt-0.5 leading-snug">{def.tagline}</p>
                  <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-2 flex-wrap">
                    <span>Val {formatINR(def.valuation, true)}</span>
                    <span>MRR {formatINR(def.revenueMonthly, true)}</span>
                    <span>Min {formatINR(def.minInvestment, true)}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-white/5 text-[11px]">
                <span className="text-slate-400 flex items-center gap-1"><MapPin size={11} /> {def.city} • {def.category}</span>
                {locked ? <span className="flex items-center gap-1 text-amber-300 font-semibold"><Lock size={11} /> Invest at Stage {def.unlockStage} • Deck free</span> : <span className="text-emerald-300 font-bold flex items-center gap-1">Open Pitch Deck <ArrowRight size={11} /></span>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pitch Deck Modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected ? `${selected.name} — Pitch Desk` : ""} subtitle={selected ? `${selected.category} • ${selected.stageRound} • Fictional Simulated Startup (not a real security)` : ""}>
        {selected && (
          <div className="space-y-3">
            <div className={`rounded-2xl bg-gradient-to-br ${selected.logoBg} p-4 text-white relative overflow-hidden`}>
              <div className="text-[11px] uppercase tracking-widest opacity-80 font-semibold">{selected.stageRound} Investment Memorandum</div>
              <h2 className="text-xl font-extrabold mt-1">{selected.name}</h2>
              <p className="text-[13px] mt-1 opacity-95 leading-snug">{selected.tagline}</p>
              <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-white/20 text-center">
                <div><p className="text-[11px] opacity-80">Pre-Money</p><p className="text-[13px] font-bold">{formatINR(askVal, true)}</p></div>
                <div><p className="text-[11px] opacity-80">Min Ticket</p><p className="text-[13px] font-bold">{formatINR(selected.minInvestment, true)}</p></div>
                <div><p className="text-[11px] opacity-80">MRR</p><p className="text-[13px] font-bold">{formatINR(selected.revenueMonthly, true)}</p></div>
              </div>
            </div>

            <div className="flex gap-1 overflow-x-auto no-scrollbar bg-white/5 p-1 rounded-xl">
              {([
                ["deck", "Pitch Deck"], ["founder", "Founder"], ["financials", "Financials"], ["market", "Risks"], ["negotiate", "Negotiate"], ["agreement", selectedInv || openOffersForSelected.length > 0 ? "Agreement ●" : "Agreement"],
              ] as const).map(([id, label]) => (
                <button key={id} onClick={() => setPitchTab(id)} className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${pitchTab === id ? "bg-violet-400 text-slate-950" : "text-slate-300"}`}>{label}</button>
              ))}
            </div>

            {pitchTab === "deck" && (
              <div className="space-y-3">
                <SectionCard className="!bg-violet-500/8 !border-violet-400/25">
                  <p className="text-[11px] font-bold text-violet-300 uppercase">Product & Solution</p>
                  <p className="text-[13px] text-slate-200 mt-1 leading-relaxed">{selected.product}</p>
                  <p className="text-[11px] font-bold text-violet-300 uppercase mt-3">Business Model</p>
                  <p className="text-[13px] text-slate-200 mt-1 leading-relaxed">{selected.businessModel}</p>
                </SectionCard>
                {selected.pitchSlides.map((s, i) => (
                  <div key={i} className="rounded-2xl bg-[#152238] border border-white/10 p-3.5">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-6 h-6 rounded-full bg-violet-400 text-slate-950 text-[13px] font-extrabold flex items-center justify-center">{i + 1}</span>
                      <h4 className="text-[13px] font-bold text-white">Slide {i + 1}: {s.title}</h4>
                    </div>
                    <ul className="space-y-1.5">
                      {s.bullets.map((b, bi) => (
                        <li key={bi} className="text-[13px] text-slate-300 flex items-start gap-2"><span className="text-violet-300 mt-1">•</span><span className="flex-1">{b}</span></li>
                      ))}
                    </ul>
                  </div>
                ))}
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => { if (selected.npcCeoId) onOpenMessages(selected.npcCeoId); else openStartup(selected, "negotiate"); }} className="flex-1 py-2.5 rounded-xl bg-violet-400 text-slate-950 text-[13px] font-bold">
                    {selected.npcCeoId ? "Message Isabella / Open Offer" : "Proceed to Negotiation"}
                  </button>
                </div>
              </div>
            )}

            {pitchTab === "founder" && (
              <div className="space-y-3">
                <SectionCard className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-700 flex items-center justify-center text-xl font-extrabold text-slate-950 shadow-lg">
                      {selected.founderName.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">{selected.founderName}</h3>
                      <p className="text-[13px] text-slate-300">Founder & CEO • Age {selected.founderAge}</p>
                      <p className="text-[12px] text-slate-400 flex items-center gap-1 mt-0.5"><MapPin size={11} /> {selected.city} • Fictional character</p>
                    </div>
                  </div>
                  <div className="space-y-2 text-[13px] text-slate-300">
                    <p><b className="text-white">Background:</b> {selected.founderBio}</p>
                    <p><b className="text-white">CEO Track Record:</b> {selected.ceoTrackRecord}</p>
                  </div>
                </SectionCard>
                {selectedInv && selectedInv.status === "ACTIVE" ? (
                  <button onClick={() => onOpenMessages(selected.npcCeoId || `ceo-${selected.id}`)} className="w-full py-2.5 rounded-xl bg-emerald-400 text-slate-950 font-bold text-[13px] flex items-center justify-center gap-2">
                    <MessageSquare size={14} /> Chat with {selected.founderName} (Investor Thread)
                  </button>
                ) : (
                  <p className="text-[12px] text-slate-400 text-center px-3">Investors get direct founder messaging & private meeting invitations after funding. Review financials and make an offer to start diligence discussions.</p>
                )}
              </div>
            )}

            {pitchTab === "financials" && analytics && (
              <div className="space-y-3">
                <SectionCard>
                  <h4 className="text-[13px] font-bold text-white mb-2">Unit Economics & Cash Health</h4>
                  <div className="grid grid-cols-2 gap-2 text-[13px]">
                    <KV label="Current Valuation" value={formatINR(analytics.currentVal, true)} />
                    <KV label="Revenue Multiple (P/S)" value={`${analytics.psRatio}× ARR`} />
                    <KV label="Monthly Revenue" value={formatINR(selected.revenueMonthly, true)} />
                    <KV label="Monthly Expenditure" value={formatINR(selected.burnMonthly, true)} />
                    <KV label="Net Burn / Surplus" value={analytics.netBurnMonthly > 0 ? `${formatINR(analytics.netBurnMonthly, true)} burn` : `+${formatINR(Math.abs(analytics.netBurnMonthly), true)} surplus`} />
                    <KV label="Runway Estimate" value={`${analytics.runwayMonths} months`} />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">Company burns {formatINR(selected.burnMonthly, true)} on payroll, rent and R&D each month against {formatINR(selected.revenueMonthly, true)} revenue. Expected revenue growth ~{(selected.growthRateMonthly * 100).toFixed(1)}%/month scenario assumption.</p>
                </SectionCard>
                <SectionCard>
                  <h4 className="text-[13px] font-bold text-white mb-2">Management Financial Projections (Simulated ₹ Cr)</h4>
                  <div className="space-y-1.5 text-[13px]">
                    <div className="grid grid-cols-3 text-[11px] text-slate-500 font-bold pb-1 border-b border-white/10"><span>Fiscal Year</span><span className="text-right">Revenue</span><span className="text-right">EBITDA</span></div>
                    {selected.projections.map((p) => (
                      <div key={p.year} className="grid grid-cols-3 py-1"><span className="text-slate-300">{p.year}</span><span className="text-right font-mono-num text-white">₹{p.revenueCr} Cr</span><span className={`text-right font-mono-num ${p.ebitdaCr >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{p.ebitdaCr >= 0 ? "" : "−"}₹{Math.abs(p.ebitdaCr)} Cr</span></div>
                    ))}
                  </div>
                </SectionCard>
                <SectionCard>
                  <h4 className="text-[13px] font-bold text-emerald-300 text-[13px] mb-1">Growth Scenario</h4>
                  <p className="text-[13px] text-slate-300 leading-relaxed">{selected.successScenario}</p>
                </SectionCard>
              </div>
            )}

            {pitchTab === "market" && (
              <div className="space-y-3">
                <SectionCard>
                  <h4 className="text-[13px] font-bold text-rose-300 mb-2 flex items-center gap-1.5"><AlertTriangle size={14} /> Business & Execution Risks</h4>
                  <ul className="space-y-2">
                    {selected.risks.map((r, i) => (
                      <li key={i} className="text-[13px] text-slate-300 bg-rose-500/8 border border-rose-500/15 rounded-xl p-2.5 flex items-start gap-2"><span className="text-rose-400 font-bold shrink-0">{i + 1}.</span><span>{r}</span></li>
                    ))}
                    <li className="text-[12px] text-amber-200 bg-amber-400/10 rounded-xl p-2.5">Liquidity & dilution risk: private shares cannot be sold like NSE stocks. Future funding rounds dilute non-participating shareholders.</li>
                  </ul>
                </SectionCard>
                <SectionCard>
                  <h4 className="text-[13px] font-bold text-white mb-2">Competitor Analysis (Simulated Scenarios)</h4>
                  <div className="space-y-2">
                    {selected.competitors.map((c) => (
                      <div key={c.name} className="rounded-xl bg-white/5 p-2.5">
                        <p className="text-[13px] font-bold text-white flex items-center gap-1.5"><Briefcase size={12} className="text-sky-300" /> {c.name}</p>
                        <p className="text-[12px] text-slate-400 mt-0.5">{c.note}</p>
                      </div>
                    ))}
                  </div>
                </SectionCard>
              </div>
            )}

            {pitchTab === "negotiate" && (
              <div className="space-y-3">
                {stage < selected.unlockStage && (
                  <div className="rounded-xl bg-amber-400/12 border border-amber-400/30 p-3 text-[13px] text-amber-200 flex gap-2">
                    <Lock size={16} className="shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Investor standing locked until Stage {selected.unlockStage}</p>
                      <p className="mt-1 text-[12px] leading-relaxed">You can read this pitch deck freely and build skills. Investing in this {selected.stageRound} round unlocks at Stage {selected.unlockStage}.</p>
                    </div>
                  </div>
                )}

                {openOffersForSelected.map((o) => (
                  <SectionCard key={o.id} className="!bg-emerald-400/10 !border-emerald-400/40 space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge tone="green">{o.status === "COUNTERED" ? "Founder Counter-Offer Ready" : "Term Sheet Ready to Sign"}</Badge>
                      <span className="text-[11px] text-slate-300">Day {o.day}</span>
                    </div>
                    <p className="text-[13px] font-bold text-white">{formatINR(o.amount, true)} for {o.equityPct.toFixed(3)}% equity</p>
                    <p className="text-[12px] text-slate-300">Agreed Pre-Money: <b className="text-emerald-300">{formatINR(o.preMoney, true)}</b> • Post-Money: {formatINR(o.preMoney + o.amount, true)}</p>
                    <p className="text-[11px] text-slate-400">{o.note}</p>
                    <button onClick={() => { onAction("SIGN_STARTUP_DEAL", { offerId: o.id }); }} className="w-full py-2.5 rounded-xl bg-emerald-400 text-slate-950 font-bold text-[13px]">
                      Sign Agreement & Invest {formatINR(o.amount, true)}
                    </button>
                  </SectionCard>
                ))}

                <SectionCard className="space-y-3">
                  <h4 className="text-[13px] font-bold text-white flex items-center gap-1.5"><Scale size={14} className="text-violet-300" /> Structure Your Offer</h4>
                  <div>
                    <div className="flex justify-between text-[13px] mb-1"><span className="text-slate-300">Investment Ticket (₹)</span><span className="text-slate-400 text-[11px]">Min {formatINR(selected.minInvestment, true)}</span></div>
                    <input value={amountStr} onChange={(e) => setAmountStr(e.target.value.replace(/[^0-9]/g, ""))} inputMode="numeric" className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2.5 text-white font-bold font-mono-num text-sm" />
                    <div className="flex gap-1.5 mt-2 flex-wrap">
                      {[1, 2, 5].map((mult) => (
                        <button key={mult} onClick={() => setAmountStr(String(Math.round(selected.minInvestment * mult)))} className="px-2 py-1 rounded bg-white/5 text-[11px] text-slate-300 font-semibold">
                          {formatINR(selected.minInvestment * mult, true)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[13px] mb-1"><span className="text-slate-300">Your Pre-Money Valuation Offer</span><span className={discountPct > 0 ? "text-emerald-300 font-bold" : "text-slate-400"}>{discountPct >= 0 ? `${discountPct.toFixed(1)}% discount` : `${Math.abs(discountPct).toFixed(1)}% premium`}</span></div>
                    <input
                      type="range"
                      min={Math.round(askVal * 0.6)}
                      max={Math.round(askVal * 1.35)}
                      step={Math.max(100000, Math.round(askVal * 0.01))}
                      value={Math.max(askVal * 0.6, Math.min(askVal * 1.35, offerVal))}
                      onChange={(e) => setPreMoneyStr(e.target.value)}
                      className="w-full accent-violet-400"
                    />
                    <input value={preMoneyStr} onChange={(e) => setPreMoneyStr(e.target.value.replace(/[^0-9]/g, ""))} inputMode="numeric" className="mt-2 w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-white font-mono-num text-sm" />
                    <div className="flex justify-between text-[11px] text-slate-500 mt-1"><span>−40% valuation</span><span>Market ask: {formatINR(askVal, true)}</span><span>+35%</span></div>
                  </div>

                  <div className="rounded-xl bg-black/25 p-3 space-y-1.5 text-[13px]">
                    <div className="flex justify-between"><span className="text-slate-400">Implied Equity (Subscription)</span><span className="font-bold text-violet-300">{equityPreview.toFixed(3)}%</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">Post-Money Valuation</span><span className="font-mono-num text-white">{formatINR(offerVal + offerAmt, true)}</span></div>
                    <div className="flex justify-between"><span className="text-slate-400">Your Liquid Cash</span><span className={`font-mono-num ${state.cash >= offerAmt ? "text-emerald-300" : "text-rose-300"}`}>{formatINR(state.cash, true)}</span></div>
                    <p className="text-[11px] text-slate-500">Negotiation skill ({state.skills.negotiation.toFixed(0)}) and larger deal sizes improve founder flexibility on discounts.</p>
                  </div>

                  <button
                    onClick={() => onAction("NEGOTIATE_STARTUP", { startupId: selected.id, amount: offerAmt, preMoney: offerVal })}
                    className="w-full py-3 rounded-xl bg-violet-400 text-slate-950 font-extrabold text-[13px]"
                  >
                    Submit Investment Offer to {selected.founderName}
                  </button>
                  <p className="text-[11px] text-slate-500 leading-relaxed">Founders may accept, counter-offer with a revised pre-money valuation, or decline unfair terms. Check Messages and the open term sheets above.</p>
                </SectionCard>
              </div>
            )}

            {pitchTab === "agreement" && (
              <div className="space-y-3">
                {openOffersForSelected.map((o) => (
                  <SectionCard key={o.id} className="!bg-violet-500/10 !border-violet-400/30 space-y-2">
                    <h4 className="text-[13px] font-bold text-white">Draft Agreement Ready — {formatINR(o.amount, true)}</h4>
                    <p className="text-[13px] text-slate-300">Pre-money {formatINR(o.preMoney, true)} • {o.equityPct.toFixed(3)}% initial subscription equity</p>
                    <button onClick={() => onAction("SIGN_STARTUP_DEAL", { offerId: o.id })} className="w-full py-2 rounded-xl bg-emerald-400 text-slate-950 text-[13px] font-bold">Sign & Transfer Funds</button>
                  </SectionCard>
                ))}
                {selected.terms.map((t, i) => (
                  <div key={i} className="flex items-start gap-2 text-[13px] text-slate-300 bg-white/5 rounded-xl p-2.5"><CheckCircle2 size={15} className="text-emerald-400 shrink-0 mt-0.5" /><span>{t}</span></div>
                ))}
                <p className="text-[12px] text-amber-200 bg-amber-400/10 rounded-xl p-3 leading-relaxed">
                  SIMULATED AGREEMENT NOTICE: This investment agreement governs a fictional private company inside Market Empire. It does not purchase real equity in any actual company and carries simulated capital loss, dilution and illiquidity risk.
                </p>
                {state.agreements.filter((a) => a.startupId === selected.id).length > 0 && (
                  <div>
                    <h4 className="text-[13px] font-bold text-white mb-2">Signed Agreements in This Company</h4>
                    {state.agreements.filter((a) => a.startupId === selected.id).map((a, idx) => (
                      <div key={idx} className="bg-white/5 rounded-xl p-3 mb-2 text-[13px] space-y-1">
                        <div className="flex justify-between font-bold text-white"><span>Signed Day {a.day}</span><span className="text-emerald-300">{formatINR(a.amount, true)}</span></div>
                        <p className="text-slate-400">Investor: {state.playerName} • {a.round} • Pre-money {formatINR(a.preMoneyValuation, true)}</p>
                        <button onClick={() => setShowAgreementModal(selected.id)} className="text-[12px] text-sky-300 font-semibold flex items-center gap-1"><FileText size={12} /> View full contract text</button>
                      </div>
                    ))}
                  </div>
                )}
                {state.emails.filter((e) => e.tag === "CONTRACT" && e.subject.includes(selected.name)).map((e) => (
                  <button key={e.id} onClick={() => { setShowAgreementModal(selected.id); }} className="w-full text-left text-[12px] text-sky-300 underline">Open signed agreement document in your records</button>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={!!showAgreementModal} onClose={() => setShowAgreementModal(null)} title="Simulated Investment Agreement" subtitle="Share Subscription & Shareholders' Agreement — In-game simulation only">
        {showAgreementModal && (() => {
          const ag = state.agreements.find((a) => a.startupId === showAgreementModal);
          const eml = state.emails.find((e) => e.tag === "CONTRACT" && e.subject.includes(STARTUP_MAP[showAgreementModal]?.name || "___"));
          return (
            <div className="space-y-3 text-[13px] text-slate-300 leading-relaxed">
              <div className="p-4 rounded-xl bg-white/5 font-mono-num whitespace-pre-wrap text-[12px] text-slate-200 border border-white/10">
                {eml ? eml.body : ag ? `Investor: ${state.playerName}\nCompany: ${STARTUP_MAP[showAgreementModal]?.name}\nAmount: ${formatINR(ag.amount)}\nPre-money: ${formatINR(ag.preMoneyValuation)}\nRound: ${ag.round}` : "Agreement details loading"}
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}

function KV({ label, value }: { label: string; value: string }) {
  return (<div className="bg-white/5 rounded-xl px-2.5 py-2"><p className="text-[11px] text-slate-400 uppercase">{label}</p><p className="text-[13px] font-bold text-white font-mono-num mt-0.5">{value}</p></div>);
}

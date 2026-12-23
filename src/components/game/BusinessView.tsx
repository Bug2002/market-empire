"use client";

import React, { useMemo, useState } from "react";
import { Building2, Plus, Users, TrendingUp, Landmark, Award, Briefcase, Coins, CheckCircle2, Circle, UserPlus, Star } from "lucide-react";
import type { GameState, BusinessCompany } from "@/game/types";
import { COMPANY_INDUSTRIES, STAFF_ROLES } from "@/game/data/ventures";
import { getHiringPool, roleFitFactor } from "@/game/engine/miningBusiness";
import { computeStageNumber, formatINR } from "@/game/utils";
import { Badge, Meter, Modal, SectionCard } from "./ui";

type ActionFn = (type: string, extra?: Record<string, any>) => void;

export default function BusinessView({ state, onAction }: { state: GameState; onAction: ActionFn }) {
  const [showRegister, setShowRegister] = useState(false);
  const [activeBizId, setActiveBizId] = useState<string | null>(state.businesses[0]?.id || null);
  const [tab, setTab] = useState<"overview" | "hire" | "people" | "finance">("overview");

  const activeBiz: BusinessCompany | undefined = state.businesses.find((b) => b.id === activeBizId) || state.businesses[0];
  const stage = computeStageNumber(state);

  return (
    <div className="space-y-3 pb-4">
      <div>
        <button onClick={() => setShowRegister(true)} className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-[13px] flex items-center justify-center gap-1.5">
          <Plus size={15} /> Start a company
        </button>
      </div>

      {state.businesses.length === 0 ? (
        <SectionCard className="space-y-3 text-center py-6">
          <Briefcase size={34} className="text-amber-300 mx-auto" />
          <h3 className="text-sm font-bold text-white">You do not own a company yet</h3>
          <p className="text-[13px] text-slate-400 leading-relaxed">You need about ₹24.5 lakh to start the smallest company. Hire good people and it earns money every month.</p>
        </SectionCard>
      ) : (
        <>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {state.businesses.map((b) => (
              <button key={b.id} onClick={() => setActiveBizId(b.id)} className={`shrink-0 px-3 py-2 rounded-xl text-[13px] font-bold border ${activeBiz?.id === b.id ? "bg-amber-400 text-slate-950 border-amber-400" : "bg-white/5 text-slate-300 border-white/10"}`}>
                {b.name.length > 22 ? `${b.name.slice(0, 22)}…` : b.name}
              </button>
            ))}
          </div>

          {activeBiz && (
            <>
              <div className="grid grid-cols-4 gap-1 bg-[#0c1422] p-1 rounded-2xl border border-white/10">
                {[
                  { id: "overview", label: "HQ View" },
                  { id: "hire", label: "Recruit" },
                  { id: "people", label: `Team (${activeBiz.employees.length})` },
                  { id: "finance", label: "P&L & IPO" },
                ].map((t) => (
                  <button key={t.id} onClick={() => setTab(t.id as any)} className={`py-2.5 rounded-xl text-[12px] font-bold ${tab === t.id ? "bg-amber-400 text-slate-950" : "text-slate-300"}`}>{t.label}</button>
                ))}
              </div>

              {tab === "overview" && <OverviewTab b={activeBiz} state={state} onAction={onAction} />}
              {tab === "hire" && <HireTab b={activeBiz} state={state} onAction={onAction} />}
              {tab === "people" && <PeopleTab b={activeBiz} onAction={onAction} />}
              {tab === "finance" && <FinanceTab b={activeBiz} state={state} onAction={onAction} />}
            </>
          )}
        </>
      )}

      <RegisterModal state={state} stage={stage} open={showRegister} onClose={() => setShowRegister(false)} onAction={onAction} />
    </div>
  );
}

function OverviewTab({ b, state, onAction }: { b: BusinessCompany; state: GameState; onAction: ActionFn }) {
  const ind = COMPANY_INDUSTRIES.find((i) => i.name === b.industry);
  const payroll = b.employees.reduce((s, e) => s + e.salaryMonthly, 0);
  const avgSkill = b.employees.length ? b.employees.reduce((s, e) => s + e.skill, 0) / b.employees.length : 0;
  const avgSat = b.employees.length ? b.employees.reduce((s, e) => s + e.satisfaction, 0) / b.employees.length : 0;

  return (
    <div className="space-y-3 animate-in-up">
      <div className="rounded-2xl bg-gradient-to-r from-slate-800 to-slate-900 border border-white/10 p-4 space-y-2">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-base font-extrabold text-white">{b.name}</h3>
            <p className="text-[13px] text-amber-300 font-semibold">{b.industry} {b.listed ? "• PUBLIC (SIM IPO)" : "• Private Limited"}</p>
          </div>
          <Badge tone="amber">Registered Day {b.registeredDay}</Badge>
        </div>
        <p className="text-[12px] text-slate-400">Office: {b.officeName} • Owner stake: {b.playerEquityPct.toFixed(1)}% • Company reputation: {Math.round(b.reputation)}/1000</p>
        <div className="grid grid-cols-2 gap-2 mt-3 text-[13px]">
          <div className="rounded-xl bg-black/30 p-2.5"><p className="text-[11px] text-slate-400">Business Bank Balance</p><p className={`text-sm font-extrabold font-mono-num ${b.cash >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{formatINR(b.cash, true)}</p></div>
          <div className="rounded-xl bg-black/30 p-2.5"><p className="text-[11px] text-slate-400">Valuation (Your Share)</p><p className="text-sm font-extrabold font-mono-num text-amber-300">{formatINR(b.valuation * (b.playerEquityPct / 100), true)}</p><p className="text-[11px] text-slate-500">Total company val {formatINR(b.valuation, true)}</p></div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Kpi label="Last Month Revenue" value={formatINR(b.monthlyRevenue, true)} tone="text-emerald-300" />
        <Kpi label="Last Month Expenses" value={formatINR(b.monthlyExpenses, true)} tone="text-rose-300" />
        <Kpi label="Last Month Net Profit" value={formatINR(b.lastMonthProfit, true)} tone={b.lastMonthProfit >= 0 ? "text-emerald-300" : "text-rose-300"} />
        <Kpi label="Monthly Payroll" value={formatINR(payroll, true)} tone="text-white" />
      </div>

      {b.cash < 0 && (
        <div className="rounded-xl bg-rose-500/15 border border-rose-500/35 p-3 text-[13px] text-rose-200">
          Business account is overdrawn ({formatINR(b.cash, true)}). Employee satisfaction is dropping — inject capital below!
        </div>
      )}

      <SectionCard className="space-y-3">
        <div className="flex justify-between text-[13px]"><span className="text-slate-300 flex items-center gap-1"><Users size={13} /> Staff</span><span className="font-bold text-white">{b.employees.length} ({avgSkill.toFixed(0)} avg skill)</span></div>
        <div className="flex justify-between text-[13px]"><span className="text-slate-300">Employee Satisfaction</span><span className={`font-bold ${avgSat >= 60 ? "text-emerald-300" : "text-rose-300"}`}>{avgSat.toFixed(0)}%</span></div>
        <Meter value={avgSat} color={avgSat >= 60 ? "#12d992" : "#ff5a72"} />
        <div className="flex justify-between text-[13px] pt-1"><span className="text-slate-300">Industry Margin Profile</span><span className="text-slate-200 font-semibold">{ind ? `${Math.round(ind.margin * 100)}% benchmark margin` : "—"}</span></div>
      </SectionCard>

      <SectionCard className="space-y-2.5">
        <h4 className="text-[13px] font-bold text-white">Strategic Direction (next monthly cycle)</h4>
        <div className="grid grid-cols-2 gap-2">
          {[
            { id: "BALANCED", label: "Balanced Operations", d: "Steady growth & happy teams" },
            { id: "SALES", label: "Aggressive Sales", d: "+Revenue push, higher marketing spend" },
            { id: "R&D", label: "R&D & Product Bet", d: "Higher cloud/R&D opex, stronger product" },
            { id: "COST", label: "Cost Cutting", d: "Lower overhead, morale pressure" },
          ].map((f) => (
            <button key={f.id} onClick={() => onAction("BUSINESS_STRATEGY", { businessId: b.id, kind: "FOCUS", focus: f.id })} className={`text-left p-2.5 rounded-xl border ${b.strategyFocus === f.id ? "bg-amber-400/15 border-amber-400" : "bg-white/5 border-white/10"}`}>
              <p className="text-[12px] font-bold text-white">{f.label}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">{f.d}</p>
            </button>
          ))}
        </div>
      </SectionCard>

      <QuickCapitalBox b={b} onAction={onAction} />

      <SectionCard>
        <h4 className="text-[13px] font-bold text-white mb-2">Company Milestones & Timeline</h4>
        <div className="space-y-1.5">
          {b.milestones.slice(0, 10).map((m, i) => <p key={i} className="text-[12px] text-slate-300 flex items-start gap-1.5"><span className="text-amber-300 mt-1">•</span>{m}</p>)}
        </div>
      </SectionCard>
    </div>
  );
}

function QuickCapitalBox({ b, onAction }: { b: BusinessCompany; onAction: ActionFn }) {
  const [amt, setAmt] = useState("500000");
  return (
    <SectionCard className="space-y-2">
      <h4 className="text-[13px] font-bold text-white flex items-center gap-1.5"><Coins size={14} className="text-emerald-300" /> Capital Transfers</h4>
      <input value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^0-9]/g, ""))} className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-[13px] text-white font-mono-num" />
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => onAction("BUSINESS_STRATEGY", { businessId: b.id, kind: "INJECT", amount: Number(amt) })} className="py-2 rounded-xl bg-emerald-400 text-slate-950 text-[13px] font-bold">Inject into Business</button>
        <button onClick={() => onAction("BUSINESS_STRATEGY", { businessId: b.id, kind: "DIVIDEND", amount: Number(amt) })} className="py-2 rounded-xl bg-amber-400/20 text-amber-200 text-[13px] font-bold">Owner Dividend (15% tax)</button>
      </div>
      <p className="text-[11px] text-slate-500">Salary, office rent and expenses are paid from the business's own bank account — not your personal cash.</p>
    </SectionCard>
  );
}

function HireTab({ b, state, onAction }: { b: BusinessCompany; state: GameState; onAction: ActionFn }) {
  const [roleFilter, setRoleFilter] = useState("ALL");
  const pool = useMemo(() => getHiringPool(state.day).filter((c) => roleFilter === "ALL" || c.role === roleFilter), [state.day, roleFilter]);

  return (
    <div className="space-y-3 animate-in-up">
      <SectionCard>
        <p className="text-[13px] font-bold text-white">Talent Pool (Refreshes weekly)</p>
        <p className="text-[12px] text-slate-400 mt-1">Hiring pays a one-time onboarding/recruitment fee of 50% of monthly salary from the <b>business account</b> ({formatINR(b.cash, true)} available). Salaries are paid monthly from business revenue/cash.</p>
      </SectionCard>
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        <button onClick={() => setRoleFilter("ALL")} className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold ${roleFilter === "ALL" ? "bg-amber-400 text-slate-950" : "bg-white/5 text-slate-300"}`}>All Roles</button>
        {STAFF_ROLES.map((r) => (
          <button key={r.role} onClick={() => setRoleFilter(r.role)} className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold ${roleFilter === r.role ? "bg-amber-400 text-slate-950" : "bg-white/5 text-slate-300"}`}>{r.role}</button>
        ))}
      </div>
      {pool.map((c) => {
        const fit = roleFitFactor(b.industry, c.role, c.department);
        return (
          <SectionCard key={c.uid} className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-600 to-slate-800 flex items-center justify-center font-bold text-sm text-amber-300">{c.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</div>
                <div>
                  <p className="text-[13px] font-bold text-white">{c.name}</p>
                  <p className="text-[12px] text-slate-300">{c.role} • <span className="text-slate-500">{c.department}</span></p>
                </div>
              </div>
              <Badge tone={fit >= 1.2 ? "green" : fit < 0.8 ? "slate" : "blue"}>{fit >= 1.2 ? "Top Fit" : fit < 0.8 ? "Generalist" : "Good Fit"}</Badge>
            </div>
            <div className="grid grid-cols-3 text-center gap-1.5 text-[11px]">
              <div className="bg-white/5 rounded p-1.5"><p className="text-slate-500">Skill Level</p><p className="font-bold text-amber-300">{c.skill}/100</p></div>
              <div className="bg-white/5 rounded p-1.5"><p className="text-slate-500">Monthly Salary</p><p className="font-bold text-white font-mono-num">{formatINR(c.salaryMonthly, true)}</p></div>
              <div className="bg-white/5 rounded p-1.5"><p className="text-slate-500">Strength</p><p className="font-bold text-sky-200 text-[11px]">{c.trait}</p></div>
            </div>
            <button onClick={() => onAction("HIRE_EMPLOYEE", { businessId: b.id, candidateUid: c.uid })} className="w-full py-2 rounded-xl bg-amber-400 text-slate-950 text-[13px] font-bold flex items-center justify-center gap-1.5">
              <UserPlus size={13} /> Hire ({formatINR(c.salaryMonthly * 0.5, true)} onboarding fee)
            </button>
          </SectionCard>
        );
      })}
    </div>
  );
}

function PeopleTab({ b, onAction }: { b: BusinessCompany; onAction: ActionFn }) {
  const departments = useMemo(() => {
    const map: Record<string, { count: number; skills: number }> = {};
    for (const e of b.employees) {
      map[e.department] ??= { count: 0, skills: 0 };
      map[e.department].count += 1;
      map[e.department].skills += e.skill;
    }
    return Object.entries(map);
  }, [b.employees]);

  if (b.employees.length === 0) {
    return <SectionCard className="text-center py-8"><Users size={32} className="mx-auto text-slate-500 mb-2" /><p className="text-[13px] text-slate-400">No employees hired yet. Go to Recruit to build departments — companies with strong teams generate real monthly revenue.</p></SectionCard>;
  }

  return (
    <div className="space-y-3 animate-in-up">
      <SectionCard>
        <h3 className="text-[13px] font-bold text-white mb-2">Departments & Executive Structure</h3>
        <div className="grid grid-cols-2 gap-2">
          {departments.map(([d, info]) => (
            <div key={d} className="bg-white/5 rounded-xl p-2.5 text-[12px]">
              <p className="font-bold text-white">{d}</p>
              <p className="text-slate-400 text-[11px] mt-0.5">{info.count} staff • Avg skill {(info.skills / info.count).toFixed(0)}</p>
            </div>
          ))}
        </div>
      </SectionCard>
      {b.employees.map((e) => (
        <SectionCard key={e.uid} className="space-y-2">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[13px] font-bold text-white">{e.name}</p>
              <p className="text-[11px] text-slate-400">{e.role} • {e.department} • Salary {formatINR(e.salaryMonthly, true)}/mo</p>
            </div>
            <Badge tone={e.satisfaction >= 65 ? "green" : e.satisfaction >= 40 ? "amber" : "red"}>{e.satisfaction >= 65 ? "Engaged" : e.satisfaction >= 40 ? "Stressed" : "Flight Risk"}</Badge>
          </div>
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <div><p className="text-slate-500 mb-1">Skill {e.skill}</p><Meter value={e.skill} color="#38bdf8" /></div>
            <div><p className="text-slate-500 mb-1">Performance {e.performance}</p><Meter value={e.performance} color="#12d992" /></div>
            <div><p className="text-slate-500 mb-1">Mood {e.satisfaction}</p><Meter value={e.satisfaction} color="#f4b844" /></div>
          </div>
          <div className="grid grid-cols-3 gap-1.5 pt-1">
            <button onClick={() => onAction("EMPLOYEE_ACTION", { businessId: b.id, employeeUid: e.uid, actionKind: "BONUS" })} className="py-1.5 rounded-lg bg-emerald-400/15 text-emerald-300 text-[11px] font-bold">Bonus</button>
            <button onClick={() => onAction("EMPLOYEE_ACTION", { businessId: b.id, employeeUid: e.uid, actionKind: "RAISE" })} className="py-1.5 rounded-lg bg-sky-400/15 text-sky-300 text-[11px] font-bold">+12% Raise</button>
            <button onClick={() => onAction("EMPLOYEE_ACTION", { businessId: b.id, employeeUid: e.uid, actionKind: "FIRE" })} className="py-1.5 rounded-lg bg-rose-500/15 text-rose-300 text-[11px] font-bold">Exit (Severance)</button>
          </div>
        </SectionCard>
      ))}
    </div>
  );
}

function FinanceTab({ b, onAction }: { b: BusinessCompany; state: GameState; onAction: ActionFn }) {
  const payroll = b.employees.reduce((s, e) => s + e.salaryMonthly, 0);
  const revenueMax = Math.max(1000000, ...b.revenueHistory.map((r) => r));
  const ipoChecks = [
    { label: `Valuation ≥ ₹10 Cr (current ${formatINR(b.valuation, true)})`, ok: b.valuation >= 100000000 },
    { label: `Monthly Revenue ≥ ₹20 Lakh (current ${formatINR(b.monthlyRevenue, true)})`, ok: b.monthlyRevenue >= 2000000 },
    { label: `Team size ≥ 12 employees (current ${b.employees.length})`, ok: b.employees.length >= 12 },
  ];
  return (
    <div className="space-y-3 animate-in-up">
      <SectionCard>
        <h3 className="text-[13px] font-bold text-white mb-2.5">Monthly Profit & Loss (Simulated)</h3>
        <div className="space-y-2 text-[13px]">
          <Row label="Operating Revenue (estimated/mo)" val={formatINR(b.monthlyRevenue, true)} color="text-emerald-300" />
          <Row label="Staff Salaries" val={`−${formatINR(payroll, true)}`} />
          <Row label="Office Lease & Rent" val={`−${formatINR(b.officeMonthlyCost, true)}`} />
          <Row label="Cloud, Marketing, Overheads & Interest" val={`−${formatINR(Math.max(0, b.monthlyExpenses - payroll - b.officeMonthlyCost), true)}`} />
          <div className="border-t border-white/10 pt-2"><Row label="Last Month Net Profit (after 25.17% corporate tax)" val={formatINR(b.lastMonthProfit, true)} color={b.lastMonthProfit >= 0 ? "text-emerald-300 font-bold" : "text-rose-300 font-bold"} /></div>
          <Row label="Total Corporate Taxes Paid to Date" val={formatINR(b.taxPaidTotal, true)} />
        </div>
      </SectionCard>

      <SectionCard>
        <h3 className="text-[13px] font-bold text-white mb-2">Revenue Trend (Last {b.revenueHistory.length} Months)</h3>
        <div className="flex items-end gap-1 h-28">
          {b.revenueHistory.map((v, i) => (
            <div key={i} className="flex-1 flex flex-col justify-end h-full">
              <div className="w-full bg-emerald-400/70 rounded-t" style={{ height: `${Math.max(3, (v / revenueMax) * 100)}%` }} title={`₹${v}`} />
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[13px] font-bold text-white flex items-center gap-1.5"><Landmark size={14} className="text-amber-300" /> Initial Public Offering (Simulated IPO)</h3>
          <Badge tone={b.listed ? "green" : "slate"}>{b.listed ? "LISTED" : "PRIVATE"}</Badge>
        </div>
        {b.listed ? (
          <p className="text-[13px] text-emerald-200 bg-emerald-400/10 p-2.5 rounded-xl">Publicly listed in the game! Company valuation fluctuates with monthly earnings. Your equity stake: {b.playerEquityPct.toFixed(1)}% (worth {formatINR(b.valuation * (b.playerEquityPct / 100), true)}).</p>
        ) : (
          <>
            <div className="space-y-1.5">
              {ipoChecks.map((c) => (
                <div key={c.label} className={`flex items-center gap-2 text-[12px] ${c.ok ? "text-emerald-300" : "text-slate-400"}`}>
                  {c.ok ? <CheckCircle2 size={14} /> : <Circle size={14} />}<span>{c.label}</span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">IPO raises fresh primary capital of 15% valuation into the business and runs a founder secondary share sale that pays you cash directly (net tax & fees estimated in simulation). You retain ~68% of your prior ownership after primary dilution & ESOP pool.</p>
            <button onClick={() => onAction("BUSINESS_STRATEGY", { businessId: b.id, kind: "IPO" })} className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 text-[13px] font-bold flex items-center justify-center gap-1.5"><Star size={13} /> Ring the Bell — Take Company Public</button>
          </>
        )}
      </SectionCard>
      <QuickCapitalBox b={b} onAction={onAction} />
    </div>
  );
}

function RegisterModal({ state, stage, open, onClose, onAction }: { state: GameState; stage: number; open: boolean; onClose: () => void; onAction: ActionFn }) {
  const [industryId, setIndustryId] = useState("software");
  const ind = COMPANY_INDUSTRIES.find((i) => i.id === industryId) || COMPANY_INDUSTRIES[0];
  const [name, setName] = useState(`${state.playerName.split(" ")[0]} Software Labs`);
  const [capital, setCapital] = useState(String(ind.minCapital));
  const [office, setOffice] = useState("");

  const pick = (id: string) => {
    setIndustryId(id);
    const i = COMPANY_INDUSTRIES.find((x) => x.id === id)!;
    setCapital(String(i.minCapital));
    const word = i.name.split(" ")[0];
    setName(`${state.playerName.split(" ")[0]} ${word} Group`);
  };

  return (
    <Modal open={open} onClose={onClose} title="Company Registration Desk" subtitle="MCA-style simulated incorporation — choose sector, capital & office">
      <div className="space-y-3">
        <div>
          <label className="text-[13px] font-bold text-white block mb-1.5">Industry (10 Sectors)</label>
          <div className="grid grid-cols-2 gap-1.5">
            {COMPANY_INDUSTRIES.map((i) => {
              const locked = stage < i.minStage;
              return (
                <button key={i.id} onClick={() => pick(i.id)} className={`text-left p-2.5 rounded-xl border ${industryId === i.id ? "bg-amber-400/15 border-amber-400" : "bg-white/5 border-white/10"}`}>
                  <div className="flex justify-between items-center">
                    <span className="text-[12px] font-bold text-white leading-tight">{i.name}</span>
                    {locked && <span className="text-[11px] text-amber-300 ml-1 shrink-0">S{i.minStage}</span>}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">Min cap {formatINR(i.minCapital, true)}</p>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-400 mt-2 bg-white/5 p-2 rounded-lg">{ind.desc}</p>
          {stage < ind.minStage && <p className="text-[11px] text-amber-300 mt-1">Note: Stage {ind.minStage} normal unlock — can bypass by proving net worth ≥ {formatINR(ind.minCapital * 5, true)}.</p>}
        </div>

        <div>
          <label className="text-[13px] font-bold text-white block mb-1">Company Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-[13px] text-white" />
        </div>
        <div>
          <label className="text-[13px] font-bold text-white block mb-1">Office Address / Location Name</label>
          <input value={office} onChange={(e) => setOffice(e.target.value)} placeholder={`Default: ${ind.name} Corporate Park`} className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-[13px] text-white" />
        </div>
        <div>
          <div className="flex justify-between text-[13px] mb-1"><span className="font-bold text-white">Initial Capital into Business Bank</span><span className="text-amber-300">Min {formatINR(ind.minCapital, true)}</span></div>
          <input value={capital} onChange={(e) => setCapital(e.target.value.replace(/[^0-9]/g, ""))} className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-sm text-white font-bold font-mono-num" />
        </div>
        <div className="rounded-xl bg-white/5 p-3 text-[13px] space-y-1 font-mono-num">
          <div className="flex justify-between text-slate-300"><span>MCA Registration & Legal Setup Fee</span><span className="text-rose-300">{formatINR(ind.regFee, true)}</span></div>
          <div className="flex justify-between text-slate-300"><span>Capital Deposited (Belongs to Company)</span><span className="text-white">{formatINR(Number(capital || 0), true)}</span></div>
          <div className="flex justify-between font-bold border-t border-white/10 pt-1"><span className="font-sans text-white">Total Personal Cash Needed</span><span className="text-amber-300">{formatINR(Number(capital || 0) + ind.regFee, true)}</span></div>
          <p className="font-sans text-[11px] text-slate-400">Monthly office lease ~{formatINR(ind.officeMonthly, true)}/mo paid by the business.</p>
        </div>
        <button onClick={() => { onAction("REGISTER_BUSINESS", { industryId, name, capital: Number(capital), officeName: office }); onClose(); }} className="w-full py-3 rounded-2xl bg-amber-400 text-slate-950 font-extrabold text-[13px]">
          Incorporate Company
        </button>
      </div>
    </Modal>
  );
}

function Kpi({ label, value, tone }: { label: string; value: string; tone: string }) {
  return <div className="rounded-2xl bg-[#101a2a] border border-white/10 p-3"><p className="text-[11px] text-slate-400">{label}</p><p className={`text-sm font-extrabold font-mono-num mt-1 ${tone}`}>{value}</p></div>;
}

function Row({ label, val, color = "text-white" }: { label: string; val: string; color?: string }) {
  return <div className="flex justify-between items-center"><span className="text-slate-400 text-[12px]">{label}</span><span className={`font-mono-num font-semibold ${color}`}>{val}</span></div>;
}

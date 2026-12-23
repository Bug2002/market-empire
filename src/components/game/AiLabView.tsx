"use client";

import React, { useMemo, useState } from "react";
import { BrainCircuit, Cpu, FlaskConical, Play, Pause, Square, AlertOctagon, Plus, Zap, Lock, ShieldCheck, RotateCcw, Coins, AlertTriangle } from "lucide-react";
import type { GameState, AiAgent } from "@/game/types";
import { LAB_LEVELS, AI_ARCHITECTURES, AI_DATASETS, AI_TARGETS, AGENT_TYPES } from "@/game/data/ventures";
import { COMPANY_MAP, CRYPTO_MAP } from "@/game/data/market";
import { estimateTrainingCost } from "@/game/engine/venturesStartupAi";
import { formatINR, getAgentEquity, getQuoteInr } from "@/game/utils";
import { LineAreaChart } from "./charts";
import { Badge, Fold, Meter, Modal, SectionCard } from "./ui";

type ActionFn = (type: string, extra?: Record<string, any>) => void;

export default function AiLabView({ state, onAction }: { state: GameState; onAction: ActionFn }) {
  const [tab, setTab] = useState<"train" | "models" | "agents">("train");
  const [showCreateAgent, setShowCreateAgent] = useState(false);

  // Training form state
  const [mName, setMName] = useState("");
  const [arch, setArch] = useState("linear");
  const [dataset, setDataset] = useState("price-volume");
  const [target, setTarget] = useState("direction-1d");
  const [epochs, setEpochs] = useState(40);
  const [lr, setLr] = useState("0.003");
  const [split, setSplit] = useState(0.8);
  const [computePct, setComputePct] = useState(75);

  const curLab = LAB_LEVELS[state.labLevel - 1] || LAB_LEVELS[0];
  const nextLab = state.labLevel < 5 ? LAB_LEVELS[state.labLevel] : null;
  const est = estimateTrainingCost(state.labLevel, arch, dataset, epochs, computePct, Number(lr) || 0.003);
  const trainingModel = state.models.find((m) => m.status === "TRAINING");

  return (
    <div className="space-y-3 pb-4">
      <div className="grid grid-cols-3 gap-1 bg-[#0c1422] p-1 rounded-2xl border border-white/10">
        {[
          { id: "train", label: "Train" },
          { id: "models", label: `Models (${state.models.length})` },
          { id: "agents", label: `Agents (${state.agents.length})` },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id as any)} className={`py-2.5 rounded-xl text-[13px] font-bold ${tab === t.id ? "bg-cyan-400 text-slate-950" : "text-slate-300"}`}>{t.label}</button>
        ))}
      </div>

      {tab === "train" && (
        <div className="space-y-3 animate-in-up">
          {trainingModel && (
            <SectionCard className="!border-cyan-400/40 !bg-cyan-400/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-bold text-cyan-200">Training Running: {trainingModel.name}</span>
                <Badge tone="blue">{Math.round(((trainingModel.totalTicks - trainingModel.remainingTicks) / trainingModel.totalTicks) * 100)}%</Badge>
              </div>
              <Meter value={trainingModel.totalTicks - trainingModel.remainingTicks} max={trainingModel.totalTicks} color="#4cc9f0" />
              <div className="flex items-center justify-between">
                <p className="text-[11px] text-slate-300">~{((trainingModel.remainingTicks * 15) / 60).toFixed(1)} game hours left</p>
                <button onClick={() => onAction("FINISH_TRAINING", { modelId: trainingModel.id })} className="px-3 py-2 rounded-xl bg-cyan-400 text-slate-950 text-[13px] font-bold flex items-center gap-1">
                  <Zap size={12} /> Fast-Forward Training
                </button>
              </div>
              <p className="text-[11px] text-slate-400">Fast-forward advances the shared game clock so markets, mining and relationships also progress naturally.</p>
            </SectionCard>
          )}

          <SectionCard className="space-y-4">
            <div>
              <label className="text-[13px] font-bold text-white block mb-1.5">Model name</label>
              <input value={mName} onChange={(e) => setMName(e.target.value)} placeholder="e.g. Ahmedabad Alpha v1" className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-[13px] text-white outline-none" />
            </div>

            <Fold title="Change model settings">
            <div>
              <label className="text-[13px] font-bold text-white block mb-2">2. Choose Architecture</label>
              <div className="space-y-2">
                {AI_ARCHITECTURES.map((a) => {
                  const locked = state.labLevel < a.minLevel;
                  return (
                    <button
                      key={a.id}
                      disabled={locked}
                      onClick={() => setArch(a.id)}
                      className={`w-full text-left rounded-xl p-3 border transition ${arch === a.id && !locked ? "bg-cyan-400/15 border-cyan-400" : "bg-white/5 border-white/10"} ${locked ? "opacity-50 cursor-not-allowed" : ""}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-bold text-white">{a.name}</span>
                        {locked ? <span className="text-[11px] text-amber-300 flex items-center gap-1"><Lock size={10} /> Lab Lv {a.minLevel}</span> : <Badge tone="blue">Skill {a.baseSkill > 0.56 ? "High" : a.baseSkill > 0.54 ? "Med" : "Base"}</Badge>}
                      </div>
                      <p className="text-[12px] text-slate-400 mt-1 leading-snug">{a.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-[13px] font-bold text-white block mb-2">3. Training Dataset</label>
              <div className="space-y-1.5">
                {AI_DATASETS.map((d) => {
                  const locked = state.labLevel < d.minLevel;
                  return (
                    <button key={d.id} disabled={locked} onClick={() => setDataset(d.id)} className={`w-full text-left px-3 py-2 rounded-xl border ${dataset === d.id && !locked ? "bg-cyan-400/15 border-cyan-400/60" : "bg-white/5 border-white/10"} ${locked ? "opacity-45" : ""}`}>
                      <div className="flex justify-between text-[13px] font-bold text-white"><span>{d.name}</span>{locked && <span className="text-[11px] text-amber-300">Lab Lv {d.minLevel}</span>}</div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{d.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-[13px] font-bold text-white block mb-2">4. Prediction Target</label>
              <select value={target} onChange={(e) => setTarget(e.target.value)} className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-[13px] text-white">
                {AI_TARGETS.map((t) => <option key={t.id} value={t.id}>{t.name} — {t.desc}</option>)}
              </select>
            </div>

            <div className="space-y-3 pt-2 border-t border-white/10">
              <p className="text-[13px] font-bold text-white">5. Hyperparameters & Compute</p>
              <div>
                <div className="flex justify-between text-[13px] text-slate-300 mb-1"><span>Epochs (training passes)</span><span className="font-bold text-white">{epochs}</span></div>
                <input type="range" min={5} max={250} step={5} value={epochs} onChange={(e) => setEpochs(Number(e.target.value))} className="w-full accent-cyan-400" />
                <p className="text-[11px] text-slate-500">Too few epochs underfit; pushing far beyond ~50–80 epochs can sharply raise overfitting risk.</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-slate-900 rounded-xl p-2.5 border border-white/10">
                  <label className="text-[11px] text-slate-400 block">Learning Rate</label>
                  <input value={lr} onChange={(e) => setLr(e.target.value)} type="number" step="0.0005" className="w-full bg-transparent text-[13px] text-white font-bold font-mono-num mt-1 outline-none" />
                </div>
                <div className="bg-slate-900 rounded-xl p-2.5 border border-white/10">
                  <label className="text-[11px] text-slate-400 block">Train / Validation Split</label>
                  <p className="text-[13px] text-white font-bold font-mono-num mt-1">{Math.round(split * 100)}% / {Math.round((1 - split) * 100)}%</p>
                  <input type="range" min={60} max={92} value={Math.round(split * 100)} onChange={(e) => setSplit(Number(e.target.value) / 100)} className="w-full accent-cyan-400" />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[13px] text-slate-300 mb-1"><span>Allocated Compute Resources</span><span className="font-bold text-cyan-300">{computePct}%</span></div>
                <input type="range" min={10} max={100} value={computePct} onChange={(e) => setComputePct(Number(e.target.value))} className="w-full accent-cyan-400" />
              </div>
            </div>

            </Fold>

            <div className="rounded-xl bg-slate-900/80 p-3 text-[13px] space-y-1.5 font-mono-num">
              <div className="flex justify-between text-slate-300"><span>Electricity / Cloud Fee</span><span className="text-amber-300 font-bold">{formatINR(est.cost)}</span></div>
              <div className="flex justify-between text-slate-300"><span>Estimated Training Time</span><span className="text-white">{(est.ticks * 15 / 60).toFixed(1)} game hours</span></div>
              <p className="font-sans text-[11px] text-slate-500">Powered by {curLab.hardware}. Higher training costs are simulated electricity & cloud compute expenses.</p>
            </div>

            <button
              data-tour="train"
              disabled={!!trainingModel}
              onClick={() => onAction("TRAIN_MODEL", { name: mName, architecture: arch, dataset, target, epochs, learningRate: Number(lr), trainSplit: split, computePct })}
              className={`w-full py-3 rounded-2xl font-extrabold text-[13px] flex items-center justify-center gap-2 ${trainingModel ? "bg-white/10 text-slate-500" : "bg-cyan-400 text-slate-950"}`}
            >
              <FlaskConical size={15} /> Start Training
            </button>
          </SectionCard>
        </div>
      )}

      {tab === "models" && (
        <div className="space-y-3 animate-in-up">
          {state.models.length === 0 && <SectionCard><p className="text-[13px] text-slate-400 text-center py-4">No models trained yet. Train a basic model in the Train tab — Level 1 runs cost just a few thousand rupees on electricity.</p></SectionCard>}
          {state.models.map((m) => {
            const a = AI_ARCHITECTURES.find((x) => x.id === m.architecture);
            const d = AI_DATASETS.find((x) => x.id === m.dataset);
            return (
              <SectionCard key={m.id} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">{m.name}</h3>
                  <Badge tone={m.status === "READY" ? "green" : "blue"}>{m.status}</Badge>
                </div>
                <p className="text-[11px] text-slate-400">{a?.name} • {d?.name} • {m.epochs} epochs • lr {m.learningRate}</p>
                {m.status === "READY" ? (
                  <>
                    <div className="space-y-2 text-[13px]">
                      <div>
                        <div className="flex justify-between text-[12px] mb-1"><span className="text-slate-400">Training Accuracy</span><span className="font-bold text-white">{(m.trainAccuracy * 100).toFixed(1)}%</span></div>
                        <Meter value={m.trainAccuracy * 100} color="#38bdf8" />
                      </div>
                      <div>
                        <div className="flex justify-between text-[12px] mb-1"><span className="text-slate-400">Unseen Validation Accuracy</span><span className="font-bold text-emerald-300">{(m.valAccuracy * 100).toFixed(1)}%</span></div>
                        <Meter value={m.valAccuracy * 100} color="#12d992" />
                      </div>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 text-center text-[11px]">
                      <div className="bg-white/5 rounded-lg p-2"><p className="text-slate-500">Overfit Risk</p><p className={`font-bold ${m.overfitScore > 0.3 ? "text-rose-300" : "text-emerald-300"}`}>{Math.round(m.overfitScore * 100)}%</p></div>
                      <div className="bg-white/5 rounded-lg p-2"><p className="text-slate-500">Backtest</p><p className={`font-bold ${m.backtestReturnPct >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{m.backtestReturnPct}%</p></div>
                      <div className="bg-white/5 rounded-lg p-2"><p className="text-slate-500">Sharpe</p><p className="font-bold text-white">{m.sharpe}</p></div>
                      <div className="bg-white/5 rounded-lg p-2"><p className="text-slate-500">Max DD</p><p className="font-bold text-rose-300">{m.maxDrawdownPct}%</p></div>
                    </div>
                    {m.overfitScore > 0.28 && (
                      <p className="text-[11px] text-rose-200 bg-rose-500/10 p-2 rounded-lg">Warning: train accuracy exceeds validation accuracy noticeably — signs of overfitting to historical noise. Retrain with fewer epochs or more diverse data.</p>
                    )}
                  </>
                ) : (
                  <p className="text-[13px] text-cyan-300">Currently training on cluster...</p>
                )}
              </SectionCard>
            );
          })}
        </div>
      )}

      {tab === "agents" && (
        <div className="space-y-3 animate-in-up">
          <button onClick={() => setShowCreateAgent(true)} className="w-full py-3 rounded-2xl bg-cyan-400 text-slate-950 font-extrabold text-[13px] flex items-center justify-center gap-2">
            <Plus size={15} /> Build & Deploy a Trading AI Agent
          </button>
          {state.agents.length === 0 && (
            <SectionCard className="space-y-2 text-[13px] text-slate-300">
              <h3 className="font-bold text-white">How Autonomous Trading Works Here</h3>
              <p className="leading-relaxed">• Agents trade with <b>ring-fenced capital</b> deposited from your bank — never unlimited money.</p>
              <p className="leading-relaxed">• Every agent has Max Position Size, Stop-Loss % and Daily Loss Circuit-Breaker limits that cannot be bypassed.</p>
              <p className="leading-relaxed">• Six agent archetypes unlock across AI Lab Levels 1–3. Link your trained models to influence confidence.</p>
            </SectionCard>
          )}
          {state.agents.map((a) => (
            <AgentCard key={a.id} state={state} agent={a} onAction={onAction} />
          ))}
        </div>
      )}

      <Fold title={`Your lab: level ${state.labLevel} of 5`}>
      
      <div className="rounded-2xl bg-gradient-to-br from-cyan-500/20 via-[#102032] to-[#0c1322] border border-cyan-400/30 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-2xl bg-cyan-400/20 border border-cyan-300/30 flex items-center justify-center"><BrainCircuit className="text-cyan-300" size={24} /></div>
            <div>
              <p className="text-[11px] font-bold text-cyan-300 tracking-wider uppercase">AI Research Lab • Level {state.labLevel}</p>
              <h2 className="text-base font-extrabold text-white">{curLab.name}</h2>
            </div>
          </div>
          <Badge tone="blue">Compute {curLab.computePower}</Badge>
        </div>

        {nextLab && (
          <div className="mt-3 rounded-xl bg-slate-950/50 border border-white/10 p-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-white">Upgrade to Lv {nextLab.level}: {nextLab.name}</p>
              <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{nextLab.desc}</p>
              <p className="text-[13px] font-mono-num text-amber-300 font-bold mt-1">{formatINR(nextLab.cost)}</p>
            </div>
            <button onClick={() => onAction("UPGRADE_LAB")} className="px-3 py-2.5 rounded-xl bg-cyan-400 text-slate-950 text-[13px] font-bold shrink-0">Upgrade</button>
          </div>
        )}
      </div>

      </Fold>

      <CreateAgentModal state={state} open={showCreateAgent} onClose={() => setShowCreateAgent(false)} onAction={onAction} />
    </div>
  );
}

function AgentCard({ state, agent, onAction }: { state: GameState; agent: AiAgent; onAction: ActionFn }) {
  const [expandedLog, setExpandedLog] = useState(false);
  const [fundAmt, setFundAmt] = useState("");
  const [confirmStop, setConfirmStop] = useState<string | null>(null);
  const equity = getAgentEquity(state, agent);
  const netPnl = equity - agent.allocatedCapital;
  const dayLossPct = agent.startOfDayEquity > 0 ? Math.max(0, ((agent.startOfDayEquity - equity) / agent.startOfDayEquity) * 100) : 0;
  const lossLimitPct = agent.dailyLossLimitPct * 100;
  const typeDef = AGENT_TYPES.find((t) => t.id === agent.type);
  const model = agent.modelId ? state.models.find((m) => m.id === agent.modelId) : undefined;

  return (
    <SectionCard className={`space-y-3 ${agent.status === "RUNNING" ? "!border-emerald-400/40" : agent.status === "SHUTDOWN" ? "!border-rose-500/50" : "!border-white/10"}`}>
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-white">{agent.name}</h3>
          <p className="text-[11px] text-slate-400">{typeDef?.name || agent.type}{model ? ` • Uses "${model.name}"` : ""}</p>
        </div>
        <Badge tone={agent.status === "RUNNING" ? "green" : agent.status === "SHUTDOWN" ? "red" : "slate"}>{agent.status}</Badge>
      </div>

      <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
        <div className="bg-white/5 rounded-xl p-2"><p className="text-slate-500">Agent Equity</p><p className="font-bold text-white font-mono-num">{formatINR(equity, true)}</p></div>
        <div className="bg-white/5 rounded-xl p-2"><p className="text-slate-500">Net P&L</p><p className={`font-bold font-mono-num ${netPnl >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{netPnl >= 0 ? "+" : ""}{formatINR(netPnl, true)}</p></div>
        <div className="bg-white/5 rounded-xl p-2"><p className="text-slate-500">Agent Cash</p><p className="font-bold text-amber-300 font-mono-num">{formatINR(agent.cash, true)}</p></div>
      </div>

      <div>
        <div className="flex justify-between text-[11px] mb-1"><span className="text-slate-400">Daily Loss Limit Guardrail</span><span className={dayLossPct > lossLimitPct * 0.7 ? "text-rose-300 font-bold" : "text-slate-300"}>{dayLossPct.toFixed(2)}% / {lossLimitPct.toFixed(1)}%</span></div>
        <Meter value={dayLossPct} max={Math.max(0.1, lossLimitPct)} color={dayLossPct > lossLimitPct * 0.6 ? "#ff5a72" : "#12d992"} />
      </div>

      {agent.equityCurve.length > 1 && <LineAreaChart values={agent.equityCurve} height={80} color={netPnl >= 0 ? "#12d992" : "#ff5a72"} />}

      <div className="text-[11px] text-slate-400 bg-slate-950/50 rounded-xl p-2.5 space-y-1">
        <p>Risk settings: Max position <b className="text-white">{(agent.maxPositionPct * 100).toFixed(0)}%</b> • Stop-loss <b className="text-white">{(agent.stopLossPct * 100).toFixed(1)}%</b> • Daily loss limit <b className="text-white">{lossLimitPct.toFixed(1)}%</b> • Max trades/day <b className="text-white">{agent.tradesPerDayLimit}</b></p>
        <p>Trades executed: {agent.tradesCount} • Realised P&L: <span className={agent.realizedPnl >= 0 ? "text-emerald-300" : "text-rose-300"}>{formatINR(agent.realizedPnl, true)}</span></p>
      </div>

      {Object.keys(agent.holdings).length > 0 && (
        <div className="space-y-1">
          <p className="text-[11px] font-bold text-slate-400">Live Positions</p>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(agent.holdings).map(([sym, h]) => {
              const px = getQuoteInr(state, agent.type === "crypto" ? "CRYPTO" : "STOCK", sym);
              const pnlPct = ((px - h.avgCost) / h.avgCost) * 100;
              return (
                <span key={sym} className="text-[11px] px-2 py-1 rounded-lg bg-white/5 text-slate-200 font-mono-num">
                  {sym}: {formatINR(h.qty * px, true)} <span className={pnlPct >= 0 ? "text-emerald-300" : "text-rose-300"}>({pnlPct >= 0 ? "+" : ""}{pnlPct.toFixed(1)}%)</span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {agent.backtest && (
        <p className="text-[11px] text-slate-400 bg-white/5 rounded-lg p-2">Backtest record: return <b className={agent.backtest.returnPct >= 0 ? "text-emerald-300" : "text-rose-300"}>{agent.backtest.returnPct}%</b> • Win rate {agent.backtest.winRate}% • Max DD {agent.backtest.maxDrawdownPct}% ({agent.backtest.trades} backtest trades)</p>
      )}

      {/* Controls */}
      <div className="grid grid-cols-4 gap-1.5">
        <button onClick={() => onAction("AGENT_CONTROL", { agentId: agent.id, command: "START" })} className="py-2 rounded-xl bg-emerald-400/20 text-emerald-300 text-[11px] font-bold flex items-center justify-center gap-1"><Play size={11} /> Start</button>
        <button onClick={() => onAction("AGENT_CONTROL", { agentId: agent.id, command: "PAUSE" })} className="py-2 rounded-xl bg-amber-400/15 text-amber-300 text-[11px] font-bold flex items-center justify-center gap-1"><Pause size={11} /> Pause</button>
        <button onClick={() => setConfirmStop("STOP")} className="py-2 rounded-xl bg-white/10 text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1"><Square size={11} /> Stop</button>
        <button onClick={() => setConfirmStop("SHUTDOWN")} className="py-2 rounded-xl bg-rose-500/20 text-rose-300 text-[11px] font-bold flex items-center justify-center gap-1"><AlertOctagon size={11} /> E-Stop</button>
      </div>
      <p className="text-[11px] text-slate-500">Stop liquidates & returns cash to your bank. Pause halts new buys. E-Stop kills engine immediately with emergency slippage.</p>

      {agent.status === "SHUTDOWN" && (
        <button onClick={() => onAction("AGENT_RESET_WITHDRAW", { agentId: agent.id })} className="w-full py-2 rounded-xl bg-rose-500 text-white text-[13px] font-bold flex items-center justify-center gap-1.5"><RotateCcw size={12} /> Reset Lock & Withdraw Funds ({formatINR(equity, true)})</button>
      )}

      {agent.status !== "STOPPED" && agent.status !== "SHUTDOWN" && (
        <div className="flex gap-2">
          <input value={fundAmt} onChange={(e) => setFundAmt(e.target.value.replace(/[^0-9]/g, ""))} placeholder="Add capital ₹ (min 10k)" className="flex-1 bg-slate-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-[13px] text-white" />
          <button onClick={() => { onAction("FUND_AGENT", { agentId: agent.id, amount: Number(fundAmt) }); setFundAmt(""); }} className="px-3 py-1.5 rounded-lg bg-cyan-400/20 text-cyan-200 text-[13px] font-bold">Add Funds</button>
        </div>
      )}

      <button onClick={() => setExpandedLog(!expandedLog)} className="text-[11px] text-sky-300 font-semibold">Error & Risk Log ({agent.errorLog.length}) {expandedLog ? "▲" : "▼"}</button>
      {expandedLog && (
        <div className="bg-black/40 rounded-xl p-2 max-h-32 overflow-y-auto space-y-1 text-[11px] font-mono-num text-slate-300">
          {agent.errorLog.map((l, i) => <p key={i}>• {l}</p>)}
        </div>
      )}

      <Modal open={!!confirmStop} onClose={() => setConfirmStop(null)} title={confirmStop === "SHUTDOWN" ? "Engage Emergency Kill Switch?" : "Stop Agent & Withdraw Funds?"} subtitle={`${agent.name} — ${formatINR(equity, true)} current value`}>
        <p className="text-[13px] text-slate-300 leading-relaxed mb-4">
          {confirmStop === "SHUTDOWN"
            ? "All open agent positions will be liquidated immediately at market (with emergency slippage) and locked in SHUTDOWN mode. Ring-fenced cash stays in the agent wallet until you press 'Reset & Withdraw'."
            : "All open positions will be closed and the agent's entire cash balance transferred back to your personal bank account. The agent will be marked STOPPED."}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setConfirmStop(null)} className="py-2.5 rounded-xl bg-white/10 text-white text-[13px] font-bold">Cancel</button>
          <button onClick={() => { onAction("AGENT_CONTROL", { agentId: agent.id, command: confirmStop || "STOP" }); setConfirmStop(null); }} className={`py-2.5 rounded-xl text-white text-[13px] font-bold ${confirmStop === "SHUTDOWN" ? "bg-rose-500" : "bg-slate-600"}`}>Confirm</button>
        </div>
      </Modal>
    </SectionCard>
  );
}

function CreateAgentModal({ state, open, onClose, onAction }: { state: GameState; open: boolean; onClose: () => void; onAction: ActionFn }) {
  const [type, setType] = useState("conservative");
  const [capital, setCapital] = useState("50000");
  const [risk, setRisk] = useState(0.2);
  const [maxPos, setMaxPos] = useState(0.12);
  const [sl, setSl] = useState(0.1);
  const [dailyLoss, setDailyLoss] = useState(0.015);
  const [tpd, setTpd] = useState(1);
  const [modelId, setModelId] = useState("");
  const [name, setName] = useState("");

  const selectType = (id: string) => {
    const d = AGENT_TYPES.find((x) => x.id === id);
    setType(id);
    if (d) {
      setRisk(d.defaultRisk);
      setMaxPos(d.defaultMaxPos);
      setSl(d.stopLoss);
      setDailyLoss(d.dailyLoss);
      setTpd(d.tradesPerDay);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Build a Trading AI Agent" subtitle="Choose strategy & strict risk controls. Starts in PAUSED mode — press START to activate.">
      <div className="space-y-3">
        <div className="space-y-2">
          {AGENT_TYPES.map((t) => {
            const locked = state.labLevel < t.minLab;
            return (
              <button key={t.id} disabled={locked} onClick={() => selectType(t.id)} className={`w-full text-left rounded-xl p-3 border ${type === t.id && !locked ? "bg-cyan-400/15 border-cyan-400" : "bg-white/5 border-white/10"} ${locked ? "opacity-45" : ""}`}>
                <div className="flex justify-between items-center">
                  <span className="text-[13px] font-bold text-white">{t.name}</span>
                  {locked ? <span className="text-[11px] text-amber-300">Lab Lv {t.minLab}</span> : <Badge tone="blue">{t.category.split(" ")[0]}</Badge>}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{t.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="bg-slate-900 rounded-xl p-2.5 border border-white/10">
            <label className="text-[11px] text-slate-400 block">Agent Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Optional nickname" className="bg-transparent text-[13px] text-white mt-1 w-full outline-none" />
          </div>
          <div className="bg-slate-900 rounded-xl p-2.5 border border-white/10">
            <label className="text-[11px] text-slate-400 block">Starting Capital (₹)</label>
            <input value={capital} onChange={(e) => setCapital(e.target.value.replace(/[^0-9]/g, ""))} className="bg-transparent text-[13px] text-amber-300 font-bold font-mono-num mt-1 w-full outline-none" />
          </div>
        </div>

        <div className="space-y-2.5 bg-white/5 rounded-xl p-3 text-[13px]">
          <p className="font-bold text-white flex items-center gap-1.5"><ShieldCheck size={14} className="text-emerald-300" /> Mandatory Risk Guardrails</p>
          <div>
            <div className="flex justify-between text-[12px]"><span className="text-slate-300">Risk Tolerance</span><span className="text-white font-bold">{Math.round(risk * 100)}%</span></div>
            <input type="range" min={0.1} max={1} step={0.05} value={risk} onChange={(e) => setRisk(Number(e.target.value))} className="w-full accent-cyan-400" />
          </div>
          <div>
            <div className="flex justify-between text-[12px]"><span className="text-slate-300">Max Position Size (% of agent equity)</span><span className="text-emerald-300 font-bold">{Math.round(maxPos * 100)}%</span></div>
            <input type="range" min={0.03} max={0.35} step={0.01} value={maxPos} onChange={(e) => setMaxPos(Number(e.target.value))} className="w-full accent-emerald-400" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] text-slate-400 block">Stop-Loss %</label>
              <input type="number" value={(sl * 100).toFixed(1)} onChange={(e) => setSl(Math.min(25, Math.max(1, Number(e.target.value))) / 100)} className="w-full bg-slate-900 rounded p-1.5 text-[13px] text-white mt-1" />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block">Daily Loss Limit %</label>
              <input type="number" value={(dailyLoss * 100).toFixed(1)} onChange={(e) => setDailyLoss(Math.min(10, Math.max(0.5, Number(e.target.value))) / 100)} className="w-full bg-slate-900 rounded p-1.5 text-[13px] text-white mt-1" />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[12px]"><span className="text-slate-300">Max Trading Frequency</span><span className="text-white">{tpd} trades/day</span></div>
            <input type="range" min={1} max={15} value={tpd} onChange={(e) => setTpd(Number(e.target.value))} className="w-full accent-cyan-400" />
          </div>
        </div>

        <div>
          <label className="text-[13px] font-bold text-white block mb-1">Link Trained Model (Optional)</label>
          <select value={modelId} onChange={(e) => setModelId(e.target.value)} className="w-full bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-[13px] text-white">
            <option value="">Built-in strategy signals (no model)</option>
            {state.models.filter((m) => m.status === "READY").map((m) => (
              <option key={m.id} value={m.id}>{m.name} — Val {(m.valAccuracy * 100).toFixed(1)}%, Overfit {Math.round(m.overfitScore * 100)}%</option>
            ))}
          </select>
        </div>

        <button
          onClick={() => {
            onAction("CREATE_AGENT", { name, agentType: type, modelId: modelId || undefined, capital: Number(capital), riskTolerance: risk, maxPositionPct: maxPos, stopLossPct: sl, dailyLossLimitPct: dailyLoss, tradesPerDayLimit: tpd });
            onClose();
          }}
          className="w-full py-3 rounded-2xl bg-cyan-400 text-slate-950 font-extrabold text-[13px]"
        >
          Create Agent with Ring-Fenced Capital
        </button>
      </div>
    </Modal>
  );
}

void COMPANY_MAP; void CRYPTO_MAP; void Coins;

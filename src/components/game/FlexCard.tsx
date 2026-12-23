"use client";

import React from "react";
import type { GameState } from "@/game/types";
import { computeNetWorth, computeStageNumber, formatINR, STAGES } from "@/game/utils";
import { getTrophies } from "@/game/engine/extras";
import { SectionCard } from "./ui";

export function FlexCard({ state }: { state: GameState }) {
  const nw = computeNetWorth(state);
  const stage = computeStageNumber(state);
  const stageName = STAGES.find((x) => x.stage === stage)?.name || "Entrepreneur";
  const trophiesDone = getTrophies(state).filter((t) => t.done).length;
  const board = [
    ...state.thrills.rivals.map((r) => r.netWorth),
    nw,
  ].sort((a, b) => b - a);
  const rank = board.indexOf(nw) + 1;

  const downloadPng = () => {
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 620;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const grad = ctx.createLinearGradient(0, 0, 1080, 620);
    grad.addColorStop(0, "#070b12");
    grad.addColorStop(0.55, "#0f172a");
    grad.addColorStop(1, "#064e3b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 620);
    ctx.strokeStyle = "rgba(52, 211, 153, 0.35)";
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 1032, 572);
    ctx.fillStyle = "#34d399";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("MARKET EMPIRE • FLEX CARD", 64, 96);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 54px sans-serif";
    ctx.fillText(state.playerName, 64, 174);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 28px sans-serif";
    ctx.fillText(`Stage ${stage}: ${stageName}  •  Day ${state.day}  •  Rank #${rank}`, 64, 224);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "900 84px monospace";
    ctx.fillText(formatINR(nw, true), 64, 346);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 24px sans-serif";
    ctx.fillText("NET WORTH", 64, 386);
    const stats = [
      `Properties: ${state.ownedProperties.filter((p) => p.mode === "BUY").length}`,
      `Vehicles: ${state.ownedVehicles.length}`,
      `Companies: ${state.businesses.length}`,
      `Trophies: ${trophiesDone}`,
    ];
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText(stats.join("   •   "), 64, 480);
    ctx.fillStyle = "#64748b";
    ctx.font = "500 20px sans-serif";
    ctx.fillText("github.com/Bug2002/market-empire", 64, 548);
    const url = c.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `market-empire-flex-day-${state.day}.png`;
    a.click();
  };

  return (
    <SectionCard className="space-y-2.5 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/70 border-emerald-400/30">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-extrabold tracking-widest uppercase text-emerald-300">Flex Card</span>
        <span className="text-[11px] font-bold text-amber-300">Rank #{rank}</span>
      </div>
      <div>
        <p className="text-lg font-black text-white">{state.playerName}</p>
        <p className="text-[11px] text-slate-300">Stage {stage} • {stageName} • Day {state.day}</p>
        <p className="text-2xl font-black font-mono-num text-amber-300 mt-1">{formatINR(nw, true)}</p>
      </div>
      <div className="grid grid-cols-3 gap-1.5 text-center text-[11px] bg-white/5 rounded-lg p-2 text-slate-300">
        <div><b className="text-white block">{state.ownedProperties.filter((p) => p.mode === "BUY").length}</b>Homes</div>
        <div><b className="text-white block">{state.ownedVehicles.length}</b>Cars</div>
        <div><b className="text-white block">{trophiesDone}</b>Trophies</div>
      </div>
      <button onClick={downloadPng} className="w-full py-2 rounded-xl bg-emerald-400 text-slate-950 text-[12px] font-extrabold">
        Download Flex Card (PNG)
      </button>
    </SectionCard>
  );
}

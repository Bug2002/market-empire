"use client";

import React, { useEffect, useRef, useState } from "react";
import type { GameState, TradeRecord } from "@/game/types";
import { formatINR } from "@/game/utils";
import { signed, tone } from "./SignalsView";
import { Modal } from "./ui";

/** Shows what a sale earned or lost. Sales made by the signals app show a short banner instead. */
export function TradeResult({ state, onAction }: { state: GameState; onAction: (type: string, extra?: Record<string, unknown>) => void }) {
  const seen = useRef<string | null | undefined>(undefined);
  const [auto, setAuto] = useState<{ id: string; profit: number; symbols: string[] } | null>(null);
  const [sale, setSale] = useState<TradeRecord | null>(null);
  const history = state.tradeHistory;
  const last = history[0];
  const lastId = last?.id ?? null;
  useEffect(() => {
    const before = seen.current;
    seen.current = lastId;
    if (before === undefined || before === lastId || !last) return;
    const at = history.findIndex((t) => t.id === before);
    const fresh = (at < 0 ? history.slice(0, 1) : history.slice(0, at)).filter((t) => t.realizedPnl !== 0);
    const byApp = fresh.filter((t) => t.note?.startsWith("Auto"));
    if (byApp.length) setAuto({ id: lastId ?? "", profit: byApp.reduce((t, x) => t + x.realizedPnl, 0), symbols: byApp.map((x) => x.symbol) });
    if (last.realizedPnl !== 0 && !last.note?.startsWith("Auto")) setSale(last);
  }, [lastId, last, history]);
  useEffect(() => {
    if (!auto) return;
    const timer = setTimeout(() => setAuto(null), 2600);
    return () => clearTimeout(timer);
  }, [auto]);
  if (!sale) {
    return auto && (
      <div key={auto.id} role="status" className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[80] pointer-events-none">
        <p className={`animate-in-up whitespace-nowrap rounded-full px-5 py-2.5 text-base font-black text-slate-950 ${auto.profit >= 0 ? "bg-emerald-400" : "bg-rose-400"}`}>{signed(auto.profit)} <span className="font-bold text-sm">{auto.symbols.slice(0, 2).join(", ")}</span></p>
      </div>
    );
  }
  const p = sale.realizedPnl;
  const loan = sale.repaid ?? 0;
  const short = sale.side === "COVER";
  const paid = sale.gross - p - sale.fees - sale.tax; // includes the fees paid when buying
  const close = () => setSale(null);
  const rows: [string, number][] = [["Sold for", sale.gross], ["You paid", -paid], ["Selling fees", -sale.fees], ["Tax", -sale.tax]];
  return (
    <Modal open onClose={close} title={p >= 0 ? "You made a profit" : "You made a loss"} subtitle={`${short ? "Closed" : "Sold"} ${sale.qty} ${sale.symbol}`}>
      <p className="text-center text-[13px] text-slate-400">{p >= 0 ? "Pure profit" : "Total loss"}</p>
      <p className={`text-center text-4xl font-black font-mono-num ${tone(p)}`}>{signed(p)}</p>
      {!short && (
        <dl className="mt-4 rounded-xl bg-white/5 p-3 space-y-1.5 text-sm">
          {rows.filter(([, v]) => v !== 0).map(([label, v]) => (
            <div key={label} className="flex justify-between"><dt className="text-slate-300">{label}</dt><dd className="font-mono-num text-white">{v < 0 ? "−" : ""}{formatINR(Math.abs(v))}</dd></div>
          ))}
          {loan > 0 && <div className="flex justify-between border-t border-white/10 pt-1.5"><dt className="text-slate-300">Loan paid back</dt><dd className="font-mono-num text-white">{formatINR(loan)}</dd></div>}
          <div className="flex justify-between border-t border-white/10 pt-1.5 font-bold"><dt className="text-slate-200">Added to your cash</dt><dd className="font-mono-num text-white">{formatINR(Math.max(0, sale.gross - sale.fees - sale.tax - loan))}</dd></div>
        </dl>
      )}
      <div className="mt-4 flex gap-2">
        {p > 0 && <button onClick={() => { onAction("TRANSFER", { from: "cash", to: "bank", amount: Math.min(p, state.cash) }); close(); }} className="flex-1 py-3 rounded-xl bg-white/10 text-white text-sm font-bold">Put profit in bank</button>}
        <button onClick={close} className="flex-1 py-3 rounded-xl bg-emerald-400 text-slate-950 text-sm font-extrabold">{p > 0 ? "Keep in cash" : "Continue"}</button>
      </div>
    </Modal>
  );
}

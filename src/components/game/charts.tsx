"use client";

import React, { useMemo, useState } from "react";
import type { Candle } from "@/game/types";

export function CandlestickChart({
  candles,
  height = 250,
  showSma = true,
  showEma = false,
  showRsi = false,
  showVolume = true,
  currencyLabel = "₹",
}: {
  candles: Candle[];
  height?: number;
  showSma?: boolean;
  showEma?: boolean;
  showRsi?: boolean;
  showVolume?: boolean;
  currencyLabel?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const data = candles.slice(-90);
  const W = 760;
  const mainH = showRsi ? 230 : height - 40;
  const volH = showVolume ? 42 : 0;
  const rsiH = showRsi ? 54 : 0;
  const padL = 8;
  const padR = 78;
  const totalH = mainH + volH + rsiH + 34;

  const { minP, maxP, points } = useMemo(() => {
    if (data.length === 0) return { minP: 0, maxP: 1, points: [] as (Candle & { sma20?: number; ema12?: number; rsi?: number })[] };
    const pts: (Candle & { sma20?: number; ema12?: number; rsi?: number })[] = [];
    let ema: number | undefined;
    let gains = 0;
    let losses = 0;
    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      if (i > 0) {
        const ch = data[i].c - data[i - 1].c;
        if (ch >= 0) gains += ch;
        else losses -= ch;
      }
      if (i >= 20) {
        const slice = data.slice(i - 19, i + 1);
        const avg = slice.reduce((s, x) => s + x.c, 0) / 20;
        pts.push({ ...d, sma20: avg });
      } else pts.push({ ...d });
      const k = 2 / (12 + 1);
      ema = ema === undefined ? d.c : d.c * k + ema * (1 - k);
      pts[i].ema12 = ema;
      if (i >= 14) {
        // Wilder-lite RSI approximation over 14 periods
        let g = 0;
        let l = 0;
        for (let j = i - 13; j <= i; j++) {
          const diff = data[j].c - data[j - 1].c;
          if (diff >= 0) g += diff;
          else l -= diff;
        }
        pts[i].rsi = l === 0 ? 100 : 100 - 100 / (1 + g / l);
      }
    }
    let lo = Math.min(...pts.map((p) => p.l));
    let hi = Math.max(...pts.map((p) => p.h));
    if (showSma) {
      for (const p of pts) if (p.sma20) { lo = Math.min(lo, p.sma20); hi = Math.max(hi, p.sma20); }
    }
    const pad = (hi - lo) * 0.08 || hi * 0.01 || 1;
    return { minP: lo - pad, maxP: hi + pad, points: pts };
  }, [data, showSma]);

  const stepX = (W - padL - padR) / Math.max(1, points.length);
  const bw = Math.max(2, Math.min(14, stepX * 0.65));
  const yPrice = (p: number) => mainH - ((p - minP) / Math.max(1e-9, maxP - minP)) * (mainH - 18) - 6;
  const maxVol = Math.max(1, ...points.map((p) => p.v));
  const last = points[points.length - 1];
  const active = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : last;

  const smaPath = points.map((p, i) => (p.sma20 ? `${i === 0 || !points[i - 1]?.sma20 ? "M" : "L"}${(padL + i * stepX + stepX / 2).toFixed(1)},${yPrice(p.sma20).toFixed(1)}` : "")).filter(Boolean).join(" ");
  const emaPath = points.map((p, i) => `${i === 0 ? "M" : "L"}${(padL + i * stepX + stepX / 2).toFixed(1)},${yPrice(p.ema12 || p.c).toFixed(1)}`).join(" ");
  const rsiPath = points.map((p, i) => (p.rsi !== undefined ? `${i === 14 ? "M" : "L"}${(padL + i * stepX + stepX / 2).toFixed(1)},${(mainH + volH + 8 + (100 - p.rsi) / 100 * (rsiH - 14)).toFixed(1)}` : "")).filter(Boolean).join(" ");

  const fmtAxis = (v: number) => {
    if (v >= 100000) return `${(v / 1000).toFixed(0)}k`;
    if (v >= 1000) return v.toFixed(0);
    return v.toFixed(v < 20 ? 2 : 1);
  };

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => minP + (maxP - minP) * f);
  const trendUp = last && points[0] ? last.c >= points[0].o : true;

  const handleMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const idx = Math.floor((x - padL) / stepX);
    if (idx >= 0 && idx < points.length) setHoverIdx(idx);
  };

  if (points.length === 0) return <div className="h-48 flex items-center justify-center text-xs text-slate-500">No candle data yet</div>;

  return (
    <div className="w-full select-none">
      {active && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-2 pb-1 text-[10px] font-mono-num text-slate-400">
          <span>O <b className="text-slate-200">{currencyLabel}{active.o.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</b></span>
          <span>H <b className="text-emerald-400">{active.h.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</b></span>
          <span>L <b className="text-rose-400">{active.l.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</b></span>
          <span>C <b className="text-white">{active.c.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</b></span>
          <span>V <b className="text-slate-200">{(active.v / 1000).toFixed(1)}K</b></span>
          {showSma && <span className="text-amber-300">SMA20</span>}
          {showEma && <span className="text-cyan-300">EMA12</span>}
        </div>
      )}
      <svg
        viewBox={`0 0 ${W} ${totalH}`}
        className="w-full touch-pan-y"
        style={{ height }}
        onPointerMove={handleMove}
        onPointerLeave={() => setHoverIdx(null)}
      >
        {ticks.map((t, i) => {
          const y = yPrice(t);
          return (
            <g key={i}>
              <line x1={padL} x2={W - padR} y1={y} y2={y} stroke="rgba(148,163,184,0.09)" strokeDasharray="3 4" />
              <text x={W - padR + 5} y={y + 6} fontSize="18" fill="#94a3b8" className="font-mono-num">{fmtAxis(t)}</text>
            </g>
          );
        })}
        {/* Current price line */}
        {last && (
          <g>
            <line x1={padL} x2={W - padR} y1={yPrice(last.c)} y2={yPrice(last.c)} stroke={trendUp ? "#12d992" : "#ff5a72"} strokeOpacity={0.45} strokeDasharray="4 3" />
          </g>
        )}
        {points.map((p, i) => {
          const x = padL + i * stepX + stepX / 2;
          const up = p.c >= p.o;
          const color = up ? "#12d992" : "#ff5a72";
          const topY = yPrice(Math.max(p.o, p.c));
          const botY = yPrice(Math.min(p.o, p.c));
          const vH = (p.v / maxVol) * (volH - 6);
          return (
            <g key={i}>
              <line x1={x} x2={x} y1={yPrice(p.h)} y2={yPrice(p.l)} stroke={color} strokeWidth={1.2} />
              <rect x={x - bw / 2} y={topY} width={bw} height={Math.max(1.5, botY - topY)} fill={up ? "#12d992" : "#ff5a72"} rx={0.5} opacity={hoverIdx === null || hoverIdx === i ? 1 : 0.75} />
              {showVolume && <rect x={x - bw / 2} y={mainH + volH - vH} width={bw} height={vH} fill={color} opacity={0.28} />}
            </g>
          );
        })}
        {showSma && smaPath && <path d={smaPath} fill="none" stroke="#f4b844" strokeWidth={1.8} />}
        {showEma && <path d={emaPath} fill="none" stroke="#38bdf8" strokeWidth={1.5} />}
        {showRsi && (
          <g>
            <rect x={padL} y={mainH + volH} width={W - padL - padR} height={rsiH} fill="rgba(15,23,42,0.5)" />
            <line x1={padL} x2={W - padR} y1={mainH + volH + 8 + 0.3 * (rsiH - 14)} y2={mainH + volH + 8 + 0.3 * (rsiH - 14)} stroke="rgba(244,184,68,0.3)" strokeDasharray="3 3" />
            <line x1={padL} x2={W - padR} y1={mainH + volH + 8 + 0.7 * (rsiH - 14)} y2={mainH + volH + 8 + 0.7 * (rsiH - 14)} stroke="rgba(244,184,68,0.3)" strokeDasharray="3 3" />
            <path d={rsiPath} fill="none" stroke="#a78bfa" strokeWidth={1.6} />
            <text x={padL + 4} y={mainH + volH + 16} fontSize="10" fill="#a78bfa">RSI(14) • {(last.rsi || 50).toFixed(0)}</text>
          </g>
        )}
        {hoverIdx !== null && points[hoverIdx] && (
          <line x1={padL + hoverIdx * stepX + stepX / 2} x2={padL + hoverIdx * stepX + stepX / 2} y1={0} y2={mainH + volH + rsiH} stroke="rgba(255,255,255,0.35)" strokeDasharray="2 2" />
        )}
      </svg>
    </div>
  );
}

export function LineAreaChart({
  values,
  height = 110,
  color = "#12d992",
  labels,
}: {
  values: number[];
  height?: number;
  color?: string;
  labels?: string[];
}) {
  const [hi, setHi] = useState<number | null>(null);
  const data = values.length > 1 ? values : [values[0] || 0, values[0] || 0];
  const W = 600;
  const H = 120;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || Math.max(1, max * 0.05);
  const pts = data.map((v, i) => {
    const x = (i / Math.max(1, data.length - 1)) * (W - 12) + 6;
    const y = H - 14 - ((v - min) / range) * (H - 28);
    return [x, y] as const;
  });
  const path = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${path} L${pts[pts.length - 1][0].toFixed(1)},${H - 6} L${pts[0][0].toFixed(1)},${H - 6} Z`;
  const id = useMemo(() => `grad-${Math.random().toString(36).slice(2, 8)}`, []);
  const up = data[data.length - 1] >= data[0];
  const c = color || (up ? "#12d992" : "#ff5a72");
  const curIdx = hi !== null && data[hi] !== undefined ? hi : data.length - 1;

  return (
    <div className="w-full">
      <div className="flex justify-between items-center text-[10px] text-slate-400 px-1 pb-1 font-mono-num">
        <span>{hi !== null ? `Point ${curIdx + 1}/${data.length}` : "Performance curve"}</span>
        <span style={{ color: c }} className="font-semibold">{values[curIdx]?.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ height }}
        className="w-full touch-pan-y"
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * W;
          const idx = Math.round((x / W) * (data.length - 1));
          setHi(Math.max(0, Math.min(data.length - 1, idx)));
        }}
        onPointerLeave={() => setHi(null)}
      >
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c} stopOpacity="0.35" />
            <stop offset="100%" stopColor={c} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#${id})`} />
        <path d={path} fill="none" stroke={c} strokeWidth="2.4" strokeLinejoin="round" />
        {hi !== null && <circle cx={pts[curIdx][0]} cy={pts[curIdx][1]} r={4.5} fill={c} stroke="#0e1622" strokeWidth={2} />}
      </svg>
      {labels && labels.length > 1 && (
        <div className="flex justify-between text-[9px] text-slate-500 px-1"><span>{labels[0]}</span><span>{labels[labels.length - 1]}</span></div>
      )}
    </div>
  );
}

export function DonutChart({ segments }: { segments: { label: string; value: number; color: string }[] }) {
  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0);
  const positive = segments.filter((s) => s.value > 0);
  const R = 56;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 150 150" className="w-28 h-28 shrink-0">
        <circle cx="75" cy="75" r={R} fill="none" stroke="rgba(148,163,184,0.1)" strokeWidth="18" />
        {total > 0 && positive.map((s, i) => {
          const frac = s.value / total;
          const len = C * frac;
          const el = (
            <circle
              key={i}
              cx="75"
              cy="75"
              r={R}
              fill="none"
              stroke={s.color}
              strokeWidth="18"
              strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 75 75)"
            />
          );
          offset += len;
          return el;
        })}
        <text x="75" y="72" textAnchor="middle" fontSize="11" fill="#94a3b8">Assets</text>
        <text x="75" y="88" textAnchor="middle" fontSize="12" fontWeight="700" fill="#f8fafc">{positive.length}</text>
      </svg>
      <div className="flex-1 space-y-1.5 min-w-0">
        {segments.map((s) => (
          <div key={s.label} className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1.5 text-slate-300 truncate"><span className="w-2 h-2 rounded-full shrink-0" style={{ background: s.color }} />{s.label}</span>
            <span className="font-mono-num text-slate-300 ml-2">{total > 0 ? `${((s.value / total) * 100).toFixed(0)}%` : "0%"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MiniSparkline({ values, positive }: { values: number[]; positive: boolean }) {
  const d = values.slice(-24);
  const min = Math.min(...d);
  const max = Math.max(...d);
  const r = max - min || 1;
  const pts = d.map((v, i) => `${(i / Math.max(1, d.length - 1)) * 86 + 2},${28 - ((v - min) / r) * 24}`).join(" ");
  return (
    <svg viewBox="0 0 90 32" className="w-16 h-7">
      <polyline points={pts} fill="none" stroke={positive ? "#12d992" : "#ff5a72"} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

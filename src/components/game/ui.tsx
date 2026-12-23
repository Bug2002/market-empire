"use client";

import React, { useEffect, useRef } from "react";
import { ChevronDown, X } from "lucide-react";
import { pushBackHandler } from "@/lib/native";

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  wide = false,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  wide?: boolean;
  footer?: React.ReactNode;
}) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });
  useEffect(() => (open ? pushBackHandler(() => closeRef.current()) : undefined), [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center" onMouseDown={onClose}>
      <div
        className={`sheet-enter w-full ${wide ? "max-w-xl" : "max-w-[450px]"} max-h-[92dvh] rounded-t-3xl sm:rounded-3xl bg-[#0d1624] border border-white/12 shadow-2xl flex flex-col overflow-hidden`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-white/10 flex items-start justify-between gap-3 bg-[#101c2d]">
          <div className="min-w-0">
            <h3 className="text-[15px] font-bold text-white leading-snug">{title}</h3>
            {subtitle && <p className="text-[12px] text-slate-400 mt-0.5 leading-snug">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full bg-white/5 hover:bg-white/15 text-slate-300 shrink-0" aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <div className="p-4 pt-3 overflow-y-auto thin-scroll flex-1">{children}</div>
        {footer && <div className="p-3 border-t border-white/10 bg-[#101c2d]">{footer}</div>}
      </div>
    </div>
  );
}

export function Badge({
  children,
  tone = "slate",
  className = "",
}: {
  children: React.ReactNode;
  tone?: "green" | "red" | "amber" | "blue" | "purple" | "slate" | "gold";
  className?: string;
}) {
  const tones: Record<string, string> = {
    green: "bg-emerald-400/12 text-emerald-300 border-emerald-400/25",
    red: "bg-rose-500/12 text-rose-300 border-rose-500/25",
    amber: "bg-amber-400/12 text-amber-300 border-amber-400/25",
    blue: "bg-sky-400/12 text-sky-300 border-sky-400/25",
    purple: "bg-violet-400/12 text-violet-300 border-violet-400/25",
    slate: "bg-white/5 text-slate-300 border-white/10",
    gold: "bg-yellow-400/15 text-yellow-200 border-yellow-400/35",
  };
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${tones[tone]} ${className}`}>{children}</span>;
}

export function Meter({ value, max = 100, color = "#12d992", height = "h-1.5" }: { value: number; max?: number; color?: string; height?: string }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className={`w-full rounded-full bg-white/8 overflow-hidden ${height}`}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
    </div>
  );
}

export function CompanyLogo({ symbol, color, size = 40 }: { symbol: string; color: string; size?: number }) {
  const short = /^[A-Z]{3}INR$/.test(symbol) ? symbol.slice(0, 3) : symbol.length > 6 ? symbol.slice(0, 4) : symbol;
  return (
    <div
      className="rounded-xl flex items-center justify-center font-extrabold tracking-tight shrink-0 shadow-inner border border-white/15"
      style={{
        width: size,
        height: size,
        fontSize: size > 40 ? 15 : short.length > 3 ? 10 : 12,
        color: "#ffffff",
        background: `linear-gradient(135deg, ${color}dd, #0f172a)`,
      }}
    >
      {short}
    </div>
  );
}

export function SectionCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-[#101a2a] border border-white/10 p-3.5 ${className}`}>{children}</div>;
}

/** Collapsed by default, so extra detail stays out of the way until it is wanted. */
export function Fold({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="fold rounded-2xl bg-[#101a2a] border border-white/10">
      <summary className="px-4 py-3 flex items-center justify-between cursor-pointer text-sm font-bold text-white">
        {title}
        <ChevronDown size={17} className="fold-arrow text-slate-400 transition-transform" />
      </summary>
      <div className="px-3 pb-3 space-y-3">{children}</div>
    </details>
  );
}

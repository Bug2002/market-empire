"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Search, Star, ArrowLeft, Bell, Briefcase, LineChart, Layers, Clock, BookOpen, FlaskConical,
  TrendingUp, TrendingDown, ShieldAlert, Plus, Trash2, X, Info, Award, ChevronRight, AlertTriangle,
} from "lucide-react";
import type { AssetType, Candle, GameState } from "@/game/types";
import { COINS, COMPANIES, COMPANY_MAP, CRYPTOS, CRYPTO_MAP, isForex, SECTORS } from "@/game/data/market";
import { isForexOpen, LOAN_RATE, POWERS, runBacktest } from "@/game/engine/market";
import {
  estimateOrderCharges, formatINR, formatIndianINR, formatNative, formatPct, getPortfolioStats,
  getPositionKey, getSessionInfo, getDateString, computeNetWorth,
} from "@/game/utils";
import { CandlestickChart, DonutChart, LineAreaChart, MiniSparkline } from "./charts";
import SignalsView, { signed, tone } from "./SignalsView";
import { isUnlocked, playerLevel } from "@/game/progression";
import { Gate } from "./Missions";
import { Badge, Fold, CompanyLogo, Meter, Modal, SectionCard } from "./ui";

type ActionFn = (type: string, extra?: Record<string, any>) => void;

export default function MarketTerminal({
  state,
  onAction,
  focusSymbol,
  initialMode,
  openTab,
}: {
  state: GameState;
  onAction: ActionFn;
  focusSymbol?: string | null;
  initialMode?: AssetType;
  openTab?: string;
}) {
  const [assetTab, setAssetTab] = useState<AssetType>(initialMode || "STOCK");
  const [subTab, setSubTab] = useState<"explore" | "signals" | "portfolio" | "orders" | "backtest">("explore");
  const [selected, setSelected] = useState<string | null>(focusSymbol || null);
  const [detailTab, setDetailTab] = useState<"overview" | "financials" | "news" | "analyst">("overview");
  const [sector, setSector] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"change" | "volume" | "price" | "name">("change");
  const [onlyWatch, setOnlyWatch] = useState(false);
  const [timeframe, setTimeframe] = useState<"1D" | "1W" | "1M" | "3M">("1M");
  const [showSma, setShowSma] = useState(true);
  const [showEma, setShowEma] = useState(false);
  const [showRsi, setShowRsi] = useState(false);
  const [forex, setForex] = useState(false);
  const [ticket, setTicket] = useState<{ assetType: AssetType; symbol: string; side: "BUY" | "SELL" } | null>(null);
  const [alertModal, setAlertModal] = useState<{ assetType: AssetType; symbol: string } | null>(null);

  useEffect(() => {
    if (focusSymbol) {
      if (COMPANY_MAP[focusSymbol]) setAssetTab("STOCK");
      else if (CRYPTO_MAP[focusSymbol]) setAssetTab("CRYPTO");
      setSelected(focusSymbol);
      setSubTab("explore");
      setDetailTab("overview");
    }
  }, [focusSymbol]);

  useEffect(() => {
    if (openTab !== "signals" && openTab !== "mystocks") return;
    setSelected(null);
    setSubTab(openTab === "signals" ? "signals" : "portfolio");
  }, [openTab]);

  useEffect(() => {
    if (initialMode) setAssetTab(initialMode);
  }, [initialMode]);

  // Advanced tools appear once the player has some experience
  const pro = !!state.progress.allOpen || playerLevel(state) >= 8;
  const pstats = useMemo(() => getPortfolioStats(state), [state]);

  // Simulated benchmark indices calculated from live stock prices in universe
  const indices = useMemo(() => {
    const avgChg = (list: typeof COMPANIES) => {
      if (!list.length) return 0;
      return list.reduce((s, d) => {
        const st = state.stocks[d.symbol];
        return s + (st ? ((st.price - st.prevClose) / st.prevClose) * 100 : 0);
      }, 0) / list.length;
    };
    return [
      { name: "BSE Sensex Ref", label: "IN 10 Index", chg: avgChg(COMPANIES.filter((c) => c.exchange === "NSE")), base: 78450.2 },
      { name: "Nasdaq Tech", label: "NDQ Tech 9", chg: avgChg(COMPANIES.filter((c) => c.sector === "Technology" && c.currency === "USD")), base: 21940.5 },
      { name: "Global EV", label: "EV Mobility", chg: avgChg(COMPANIES.filter((c) => c.sector === "Automotive & EV")), base: 4321.8 },
      { name: "Crypto 4", label: "MCAP Crypto", chg: COINS.reduce((s, c) => s + ((state.cryptos[c.symbol].price - state.cryptos[c.symbol].prevClose) / state.cryptos[c.symbol].prevClose) * 100, 0) / COINS.length, base: 1942.4 },
    ];
  }, [state.stocks, state.cryptos]);

  const allSectors = useMemo(() => ["All", ...SECTORS, "Shortable"], []);

  const stockRows = useMemo(() => {
    let list = COMPANIES.filter((c) => {
      if (assetTab !== "STOCK") return false;
      if (onlyWatch && !state.watchlist.includes(c.symbol)) return false;
      if (sector === "Shortable") return true;
      if (sector !== "All" && c.sector !== sector) return false;
      if (query && !(`${c.symbol} ${c.name}`.toLowerCase().includes(query.toLowerCase()))) return false;
      return true;
    });
    list = [...list].sort((a, b) => {
      const sa = state.stocks[a.symbol];
      const sb = state.stocks[b.symbol];
      if (sortBy === "change") return ((sb.price - sb.prevClose) / sb.prevClose) - ((sa.price - sa.prevClose) / sa.prevClose);
      if (sortBy === "volume") return sb.volume - sa.volume;
      if (sortBy === "price") return sb.price - sa.price;
      return a.name.localeCompare(b.name);
    });
    return list;
  }, [assetTab, onlyWatch, sector, query, sortBy, state.stocks, state.watchlist]);

  const cryptoRows = useMemo(() => {
    return CRYPTOS.filter((c) => (c.kind === "FOREX") === forex).filter((c) => !query || `${c.symbol} ${c.name}`.toLowerCase().includes(query.toLowerCase()));
  }, [query, forex]);

  const advancers = COMPANIES.filter((c) => state.stocks[c.symbol].price >= state.stocks[c.symbol].prevClose).length;
  const decliners = COMPANIES.length - advancers;

  return (
    <div className="space-y-3 pb-4">
      {/* Main sub nav */}
      <div className="flex gap-1 bg-[#0c1422] p-1 rounded-2xl border border-white/10">
        {[
          { id: "explore", label: "Buy" },
          { id: "signals", label: "Signals" },
          { id: "portfolio", label: "My stocks" },
          { id: "orders", label: "Orders" },
          { id: "backtest", label: "Backtest" },
        ].filter((t) => t.id !== "signals" || isUnlocked(state, "signals")).filter((t) => pro || t.id === "signals" || t.id === "explore" || t.id === "portfolio" || (t.id === "orders" && state.pendingOrders.length > 0)).map((t) => {
          return (
            <button
              key={t.id}
              onClick={() => { setSubTab(t.id as any); if (t.id !== "explore") setSelected(null); }}
              className={`flex-1 whitespace-nowrap py-2.5 rounded-xl text-[13px] font-semibold flex items-center justify-center gap-1.5 transition ${subTab === t.id ? "bg-emerald-400 text-slate-950 shadow" : "text-slate-300 hover:bg-white/5"}`}
            >
              {t.label}
              {t.id === "orders" && state.pendingOrders.length > 0 && <span className="text-[11px] bg-amber-400 text-black rounded-full px-1.5">{state.pendingOrders.length}</span>}
            </button>
          );
        })}
      </div>

      {/* EXPLORE / DETAIL */}
      {subTab === "explore" && !selected && (
        <div className="space-y-2.5 animate-in-up">
          {isUnlocked(state, "crypto") && <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white/5">
            <button onClick={() => { setAssetTab("STOCK"); setSector("All"); }} className={`py-2 rounded-lg text-[13px] font-bold ${assetTab === "STOCK" ? "bg-slate-700 text-white" : "text-slate-400"}`}>Stocks</button>
            {([[false, "Crypto"], [true, "Forex"]] as const).map(([fx, label]) => (
              <button key={label} onClick={() => { setAssetTab("CRYPTO"); setForex(fx); setSector("All"); }} className={`py-2 rounded-lg text-[13px] font-bold ${assetTab === "CRYPTO" && forex === fx ? "bg-slate-700 text-white" : "text-slate-400"}`}>{label}</button>
            ))}
          </div>}

          <div className="flex gap-2">
            <div className="flex-1 flex items-center gap-2 bg-[#101a2a] border border-white/10 rounded-xl px-3 py-2">
              <Search size={14} className="text-slate-500" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={assetTab === "STOCK" ? "Search companies" : forex ? "Search currencies" : "Search coins"} className="bg-transparent text-[13px] text-white outline-none w-full placeholder:text-slate-500" />
            </div>
            {assetTab === "STOCK" && (
              <button onClick={() => setOnlyWatch((v) => !v)} className={`px-3 rounded-xl border text-[13px] flex items-center gap-1 ${onlyWatch ? "bg-amber-400/20 text-amber-300 border-amber-400/40" : "bg-[#101a2a] text-slate-300 border-white/10"}`}>
                <Star size={14} fill={onlyWatch ? "currentColor" : "none"} />
              </button>
            )}
          </div>

          {pro && assetTab === "STOCK" && (
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {allSectors.map((s) => (
                <button key={s} onClick={() => setSector(s)} className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${sector === s ? "bg-emerald-400 text-slate-950 border-emerald-400" : "bg-white/5 text-slate-300 border-white/10"}`}>
                  {s === "Shortable" ? "Short Margin" : s}
                </button>
              ))}
            </div>
          )}

          {pro && <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
            <span>{assetTab === "STOCK" ? `${stockRows.length} listed companies • Simulated prices` : forex ? "Open day and night on weekdays" : "Open day and night, every day"}</span>
            {assetTab === "STOCK" && (
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="bg-[#101a2a] border border-white/10 rounded px-1.5 py-0.5 text-[11px] text-slate-300">
                <option value="change">Sort: % Change</option>
                <option value="volume">Sort: Volume</option>
                <option value="price">Sort: Price</option>
                <option value="name">Sort: A–Z</option>
              </select>
            )}
          </div>}

          <div className="space-y-1.5">
            {assetTab === "STOCK" ? stockRows.map((c) => {
              const s = state.stocks[c.symbol];
              const chg = ((s.price - s.prevClose) / s.prevClose) * 100;
              const watched = state.watchlist.includes(c.symbol);
              const sess = getSessionInfo(state, c.exchange);
              const held = state.positions[getPositionKey("STOCK", c.symbol)];
              return (
                <div key={c.symbol} data-tour={`stock-${c.symbol}`} className="rounded-xl bg-[#101a2a] border border-white/10 p-2.5 flex items-center gap-2.5 hover:border-emerald-400/30 transition">
                  <div onClick={() => { setSelected(c.symbol); setDetailTab("overview"); }} role="button" className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
                    <CompanyLogo symbol={c.symbol} color={c.color} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-[13px] text-white">{c.symbol}</span>
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-white/5 text-slate-400 font-medium">{c.exchange}</span>
                        {held && <span className="text-[11px] px-1 rounded bg-emerald-400/15 text-emerald-300">{held.qty > 0 ? `${held.qty} sh` : `${Math.abs(held.qty)} short`}</span>}
                      </div>
                      <p className="text-[12px] text-slate-400 truncate mt-0.5">{c.name}</p>
                    </div>
                  </div>
                  <div className="hidden xs:block sm:block"><MiniSparkline values={s.history.slice(-24).map((x) => x.c)} positive={chg >= 0} /></div>
                  <div onClick={() => { setSelected(c.symbol); setDetailTab("overview"); }} className="text-right cursor-pointer min-w-[82px]">
                    <p className="font-mono-num text-[13px] font-bold text-white">{formatNative(s.price, c.currency)}</p>
                    <p className={`font-mono-num text-[12px] font-semibold ${chg >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{formatPct(chg)}</p>
                  </div>
                  <button onClick={() => onAction("TOGGLE_WATCHLIST", { symbol: c.symbol })} className={`p-1.5 ${watched ? "text-amber-400" : "text-slate-600 hover:text-slate-400"}`} aria-label="Watchlist">
                    <Star size={15} fill={watched ? "currentColor" : "none"} />
                  </button>
                </div>
              );
            }) : !isUnlocked(state, "crypto") ? <Gate feature="crypto" state={state}>{null}</Gate> : cryptoRows.map((c) => {
              const cs = state.cryptos[c.symbol];
              const chg = ((cs.price - cs.prevClose) / cs.prevClose) * 100;
              const held = state.positions[getPositionKey("CRYPTO", c.symbol)];
              return (
                <div key={c.symbol} className="rounded-xl bg-[#101a2a] border border-white/10 p-3 flex items-center gap-2.5">
                  <div onClick={() => { setSelected(c.symbol); setDetailTab("overview"); }} className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">
                    <CompanyLogo symbol={c.symbol} color={c.color} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-[13px] text-white">{c.symbol}</span>
                        {c.kind !== "FOREX" && <Badge tone={c.consensus === "Proof of Work" ? "amber" : "purple"}>{c.consensus}</Badge>}
                      </div>
                      <p className="text-[12px] text-slate-400 mt-0.5">{c.name} {held ? `• You hold ${held.qty.toFixed(4)}` : ""}</p>
                    </div>
                    <MiniSparkline values={cs.history.slice(-24).map((x) => x.c)} positive={chg >= 0} />
                  </div>
                  <div onClick={() => { setSelected(c.symbol); setDetailTab("overview"); }} className="text-right cursor-pointer">
                    <p className="font-mono-num text-[13px] font-bold text-white">{formatNative(cs.price, "INR")}</p>
                    <p className={`font-mono-num text-[12px] font-semibold ${chg >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{formatPct(chg)}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-500 px-1">Prices are simulated, not live.</p>
          {pro && <Fold title="Market overview">
      {/* Market Indices & Macro strip */}
      <div className="grid grid-cols-2 gap-2">
        {indices.map((idx) => (
          <div key={idx.label} className="rounded-xl bg-[#101a2a] border border-white/10 px-2.5 py-2 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-300">{idx.label}</p>
              <p className="text-[13px] font-mono-num text-slate-400">{idx.base.toFixed(0)}</p>
            </div>
            <div className={`text-[13px] font-mono-num font-bold flex items-center gap-0.5 ${idx.chg >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
              {idx.chg >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              {formatPct(idx.chg, 2)}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
        <span className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 live-dot" /> Market Breadth: <b className="text-emerald-300">{advancers} Adv</b> / <b className="text-rose-300">{decliners} Dec</b>
        </span>
        <span>Repo {state.interestRateIndia.toFixed(2)}% • US {state.interestRateUs.toFixed(2)}%</span>
      </div>

          </Fold>}
        </div>
      )}

      {/* STOCK / CRYPTO DETAIL */}
      {selected && subTab === "explore" && (assetTab === "STOCK" ? COMPANY_MAP[selected] : CRYPTO_MAP[selected]) && (
        <DetailView
          state={state}
          assetType={assetTab}
          symbol={selected}
          onBack={() => setSelected(null)}
          onAction={onAction}
          timeframe={timeframe}
          setTimeframe={setTimeframe}
          showSma={showSma} setShowSma={setShowSma}
          showEma={showEma} setShowEma={setShowEma}
          showRsi={showRsi} setShowRsi={setShowRsi}
          detailTab={detailTab} setDetailTab={setDetailTab}
          onOpenTicket={(side: "BUY" | "SELL") => setTicket({ assetType: assetTab, symbol: selected, side })}
          onOpenAlert={() => setAlertModal({ assetType: assetTab, symbol: selected })}
        />
      )}

      {subTab === "signals" && (
        <Gate feature="signals" state={state} title={false}>
          <SignalsView state={state} onAction={onAction} />
        </Gate>
      )}

      {/* PORTFOLIO TAB */}
      {subTab === "portfolio" && (
        <PortfolioDashboard state={state} pstats={pstats} onAction={onAction} onInspect={(at, sym) => { setAssetTab(at); setSelected(sym); setSubTab("explore"); }} />
      )}

      {/* ORDERS, ALERTS, HISTORY */}
      {subTab === "orders" && (
        <div className="space-y-3 animate-in-up">
          <SectionCard>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[13px] font-bold text-white">Open Pending Orders ({state.pendingOrders.length})</h3>
              {state.pendingOrders.length > 0 && <button onClick={() => onAction("CANCEL_ORDER", { orderId: "ALL" })} className="text-[11px] text-rose-300 font-semibold">Cancel All</button>}
            </div>
            {state.pendingOrders.length === 0 ? (
              <p className="text-[12px] text-slate-500 py-2">No limit or stop orders waiting. Use Limit / Stop order types in any stock ticket.</p>
            ) : (
              <div className="space-y-2">
                {state.pendingOrders.map((o) => (
                  <div key={o.id} className="flex items-center justify-between bg-white/5 rounded-xl p-2.5 text-[13px]">
                    <div>
                      <p className="font-bold text-white"><span className={o.side === "BUY" ? "text-emerald-400" : "text-rose-400"}>{o.side}</span> {o.qty} {o.symbol} <span className="text-slate-400 font-normal">({o.type})</span></p>
                      <p className="text-[11px] text-slate-400">Trigger/Limit {o.limitPrice} • Expires Day {o.expiresDay}</p>
                    </div>
                    <button onClick={() => onAction("CANCEL_ORDER", { orderId: o.id })} className="p-1.5 text-rose-300 bg-rose-500/10 rounded-lg"><X size={14} /></button>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[13px] font-bold text-white">Price Alerts ({state.alerts.filter((a) => a.active).length} active)</h3>
              <button onClick={() => setAlertModal({ assetType: "STOCK", symbol: state.watchlist[0] || "NVDA" })} className="text-[11px] flex items-center gap-1 text-emerald-300 font-semibold"><Plus size={12} /> New Alert</button>
            </div>
            <div className="space-y-1.5">
              {state.alerts.length === 0 && <p className="text-[12px] text-slate-500">Set alerts on any stock — get a phone push notification the moment price crosses your level.</p>}
              {state.alerts.map((a) => (
                <div key={a.id} className="flex items-center justify-between bg-white/5 rounded-lg px-2.5 py-2 text-[13px]">
                  <span className="font-semibold text-slate-200">{a.symbol} <span className={a.condition === "ABOVE" ? "text-emerald-300" : "text-rose-300"}>{a.condition}</span> {a.price}</span>
                  <div className="flex items-center gap-2">
                    <Badge tone={a.active ? "green" : "slate"}>{a.active ? "Active" : "Triggered"}</Badge>
                    <button onClick={() => onAction("DELETE_ALERT", { id: a.id })} className="text-slate-500 hover:text-rose-400"><Trash2 size={13} /></button>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard>
            <h3 className="text-[13px] font-bold text-white mb-2">Trade Execution History ({state.tradeHistory.length})</h3>
            <div className="space-y-1.5 max-h-96 overflow-y-auto thin-scroll">
              {state.tradeHistory.length === 0 && <p className="text-[12px] text-slate-500">Your executed trades will appear here with fees, taxes and realised P&L.</p>}
              {state.tradeHistory.slice(0, 80).map((t) => (
                <div key={t.id} className="bg-white/5 rounded-lg px-2.5 py-2 text-[12px]">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white"><span className={t.side === "BUY" || t.side === "COVER" ? "text-emerald-400" : "text-rose-400"}>{t.side}</span> {t.qty} {t.symbol}</span>
                    <span className="text-slate-400 font-mono-num">Day {t.day}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400 text-[11px] mt-0.5 font-mono-num">
                    <span>Gross {formatINR(t.gross, true)} • Fee {formatINR(t.fees, true)}{t.tax > 0 ? ` • Tax ${formatINR(t.tax, true)}` : ""}</span>
                    {t.realizedPnl !== 0 && <span className={t.realizedPnl > 0 ? "text-emerald-300 font-bold" : "text-rose-300 font-bold"}>P&L {formatINR(t.realizedPnl, true)}</span>}
                  </div>
                  {t.note && <p className="text-[11px] text-amber-300/80 mt-0.5">{t.note}</p>}
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      )}

      {/* BACKTEST & JOURNAL */}
      {subTab === "backtest" && <BacktestAndJournal state={state} onAction={onAction} />}

      <OrderTicketModal state={state} ticket={ticket} onClose={() => setTicket(null)} onAction={onAction} />
      <PriceAlertModal state={state} data={alertModal} onClose={() => setAlertModal(null)} onAction={onAction} />
    </div>
  );
}

function DetailView({
  state, assetType, symbol, onBack, onAction, timeframe, setTimeframe, showSma, setShowSma, showEma, setShowEma, showRsi, setShowRsi, detailTab, setDetailTab, onOpenTicket, onOpenAlert,
}: any) {
  const topRef = React.useRef<HTMLDivElement>(null);
  useEffect(() => { topRef.current?.scrollIntoView({ block: "start" }); }, [symbol]);
  const isStock = assetType === "STOCK";
  const def: any = isStock ? COMPANY_MAP[symbol] : CRYPTO_MAP[symbol];
  const s: any = isStock ? state.stocks[symbol] : state.cryptos[symbol];
  if (!def || !s) return null;
  const currency = isStock ? def.currency : "INR";
  const fxInr = isStock ? (currency === "INR" ? 1 : currency === "USD" ? state.fxRates.USD : state.fxRates.HKD) : 1;
  const currencySym = currency === "USD" ? "$" : currency === "HKD" ? "HK$" : "₹";
  const chg = ((s.price - s.prevClose) / s.prevClose) * 100;
  const chgInr = (s.price - s.prevClose) * (isStock ? (currency === "USD" ? state.fxRates.USD : currency === "HKD" ? state.fxRates.HKD : 1) : 1);
  const candles: Candle[] = timeframe === "1D" ? s.intraday : s.history.slice(timeframe === "1W" ? -7 : timeframe === "1M" ? -30 : -90);
  const watched = state.watchlist.includes(symbol);
  const fx = !isStock && isForex(symbol);
  const sess: any = isStock ? getSessionInfo(state, def.exchange) : fx ? { isOpen: isForexOpen(state), label: "Open day and night on weekdays", holiday: null } : { isOpen: true, label: "Open day and night, every day", holiday: null };
  const pos = state.positions[getPositionKey(assetType, symbol)];
  const dayRangeFrac = s.dayHigh > s.dayLow ? ((s.price - s.dayLow) / (s.dayHigh - s.dayLow)) * 100 : 50;
  const reports = isStock ? state.earningsReports.filter((r: any) => r.symbol === symbol).slice(0, 6) : [];
  const relatedNews = state.news.filter((n: any) => n.tickers.includes(symbol) || (!n.tickers.length && isStock && n.sector === def.sector)).slice(0, 25);
  const relatedCal = isStock ? state.calendar.filter((c: any) => c.refId === symbol || c.category === "HOLIDAY" || c.category === "MACRO").sort((a: any, b: any) => a.day - b.day).slice(0, 8) : state.calendar.filter((c: any) => c.category === "MACRO").slice(0, 4);
  const sentimentScore = Math.max(-1, Math.min(1, (isStock ? s.sentiment * 0.25 + s.impulse * 20 : s.impulse * 20) + (isStock ? def.analystUpside * 1.5 : 0)));
  const bullishPct = Math.round(Math.max(15, Math.min(85, 50 + sentimentScore * 35)));

  // RSI simple compute
  const closes = s.history.slice(-15).map((c: Candle) => c.c);
  let gain = 0, loss = 0;
  for (let i = 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    if (d >= 0) gain += d; else loss -= d;
  }
  const rsiVal = loss === 0 ? 100 : Math.round(100 - 100 / (1 + gain / Math.max(0.01, loss)));

  return (
    <div ref={topRef} className="space-y-2.5 animate-in-up">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="flex items-center gap-1 text-[13px] text-slate-300 font-semibold py-1 pr-2"><ArrowLeft size={16} /> All Markets</button>
        <div className="flex items-center gap-1.5">
          {isStock && (
            <button onClick={() => onAction("TOGGLE_WATCHLIST", { symbol })} className={`px-2.5 py-1.5 rounded-lg border text-[12px] flex items-center gap-1 ${watched ? "bg-amber-400/15 text-amber-300 border-amber-400/30" : "bg-white/5 text-slate-300 border-white/10"}`}>
              <Star size={12} fill={watched ? "currentColor" : "none"} /> Watch
            </button>
          )}
          <button onClick={onOpenAlert} className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[12px] flex items-center gap-1 text-slate-200"><Bell size={12} /> Alert</button>
        </div>
      </div>

      <SectionCard className="!p-3">
        <div className="flex items-start gap-3">
          <CompanyLogo symbol={symbol} color={def.color} size={46} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-base font-extrabold text-white">{symbol}</h2>
              <Badge tone="blue">{isStock ? def.exchange : fx ? "Forex" : "Crypto"}</Badge>
              <span className={`text-[11px] flex items-center gap-1 ${sess.isOpen ? "text-emerald-300" : "text-amber-300"}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${sess.isOpen ? "bg-emerald-400" : "bg-amber-400"}`} />{sess.isOpen ? "Open" : "Extended"}
              </span>
            </div>
            <p className="text-[13px] text-slate-300 font-medium truncate">{def.name}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">{isStock ? `${def.sector} • Simulated quote` : fx ? "Currency • Simulated quote" : `${def.consensus}${def.algorithm ? ` • ${def.algorithm}` : ""}`}</p>
          </div>
        </div>
        <div className="mt-3 flex items-end justify-between">
          <div>
            <p className="text-2xl font-extrabold font-mono-num text-white">{formatNative(s.price, currency)}</p>
            {isStock && currency !== "INR" && <p className="text-[11px] text-slate-400 font-mono-num">≈ {formatINR(s.price * (currency === "USD" ? state.fxRates.USD : state.fxRates.HKD))} per share</p>}
          </div>
          <div className={`text-right ${chg >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
            <p className="text-sm font-bold font-mono-num">{chg >= 0 ? "+" : ""}{(isStock ? (s.price - s.prevClose) : (s.price - s.prevClose)).toLocaleString("en-IN", { maximumFractionDigits: 2 })} ({formatPct(chg)})</p>
            <p className="text-[11px] text-slate-400">Today • simulated</p>
          </div>
        </div>
      </SectionCard>

      {/* Chart card */}
      <SectionCard className="!p-2">
        <div className="flex items-center justify-between px-1 pt-1 pb-2">
          <div className="flex gap-1">
            {(["1D", "1W", "1M", "3M"] as const).map((tf) => (
              <button key={tf} onClick={() => setTimeframe(tf)} className={`px-2.5 py-1 rounded-md text-[12px] font-bold ${timeframe === tf ? "bg-emerald-400 text-slate-950" : "text-slate-400 hover:text-white"}`}>{tf}</button>
            ))}
          </div>
          <div className="flex gap-1">
            {isStock && <button onClick={() => setShowSma(!showSma)} className={`px-1.5 py-1 rounded text-[11px] font-bold ${showSma ? "bg-amber-400/20 text-amber-300" : "bg-white/5 text-slate-500"}`}>SMA</button>}
            {isStock && <button onClick={() => setShowEma(!showEma)} className={`px-1.5 py-1 rounded text-[11px] font-bold ${showEma ? "bg-cyan-400/20 text-cyan-300" : "bg-white/5 text-slate-500"}`}>EMA</button>}
            {isStock && <button onClick={() => setShowRsi(!showRsi)} className={`px-1.5 py-1 rounded text-[11px] font-bold ${showRsi ? "bg-violet-400/20 text-violet-300" : "bg-white/5 text-slate-500"}`}>RSI</button>}
          </div>
        </div>
        <CandlestickChart candles={candles} showSma={isStock && showSma} showEma={isStock && showEma} showRsi={isStock && showRsi} currencyLabel={currencySym} height={showRsi ? 270 : 220} />
        <div className="px-2 pt-2 pb-1">
          <div className="flex justify-between text-[11px] text-slate-400 mb-1 font-mono-num">
            <span>L {formatNative(s.dayLow, currency)}</span>
            <span className="text-slate-500">Today's Range</span>
            <span>H {formatNative(s.dayHigh, currency)}</span>
          </div>
          <Meter value={dayRangeFrac} color="#4cc9f0" height="h-1" />
        </div>
      </SectionCard>

      {/* Buy / Sell */}
      <div className="flex gap-2">
        <button data-tour="buy" onClick={() => onOpenTicket("BUY")} className="flex-1 py-3.5 rounded-2xl bg-emerald-400 text-slate-950 font-extrabold text-base">{pos && pos.qty < 0 ? "Buy back" : "Buy"}</button>
        {(pos || (isStock && (state.progress.allOpen || playerLevel(state) >= 8))) && (
          <button onClick={() => onOpenTicket("SELL")} className="flex-1 py-3.5 rounded-2xl bg-rose-500 text-white font-extrabold text-base">{pos && pos.qty > 0 ? "Sell" : "Short sell"}</button>
        )}
      </div>

      {pos && (
        <div className="rounded-xl bg-emerald-400/8 border border-emerald-400/25 px-3 py-2 flex items-center justify-between text-[12px]">
          <span className="text-slate-300">Position: <b className="text-white">{pos.qty > 0 ? `${pos.qty} long` : `${Math.abs(pos.qty)} SHORT`}</b> @ avg {formatNative(pos.avgCost / fxInr, currency)}</span>
          <span className={`font-mono-num font-bold ${(pos.qty > 0 ? (s.price * fxInr - pos.avgCost) * pos.qty : (pos.avgCost - s.price * fxInr) * Math.abs(pos.qty)) >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
            {formatINR(pos.qty > 0 ? (s.price * fxInr - pos.avgCost) * pos.qty : (pos.avgCost - s.price * fxInr) * Math.abs(pos.qty))}
          </span>
        </div>
      )}

      <div className="grid grid-cols-4 gap-1 bg-white/5 p-1 rounded-xl">
        {([["overview", "Overview"], ["financials", isStock ? "Financials" : "Network"], ["news", `News (${relatedNews.length})`], ["analyst", isStock ? "Analyst" : "Sentiment"]] as const).filter(([id]) => !fx || id === "overview" || id === "news").map(([id, label]) => (
          <button key={id} onClick={() => setDetailTab(id)} className={`py-2 rounded-lg text-[11px] font-bold ${detailTab === id ? "bg-slate-700 text-white" : "text-slate-400"}`}>{label}</button>
        ))}
      </div>

      {detailTab === "overview" && (
        <SectionCard className="space-y-3 text-[13px]">
          <p className="text-slate-300 leading-relaxed">{def.about}</p>
          {isStock && def.note && (
            <div className="p-2.5 rounded-xl bg-amber-400/10 border border-amber-400/20 text-[12px] text-amber-200 leading-relaxed flex gap-2">
              <Info size={14} className="shrink-0 mt-0.5" /> <span>{def.note}</span>
            </div>
          )}
          {isStock ? (
            <div className="grid grid-cols-3 gap-2 text-center">
              <MiniStat label="Market Cap" val={formatIndianINR((def.sharesM * 1e6 * s.price * (currency === "INR" ? 1 : currency === "USD" ? state.fxRates.USD : state.fxRates.HKD)))} />
              <MiniStat label="Volume Today" val={`${(s.volume / 1e6).toFixed(2)}M`} />
              <MiniStat label="Exchange" val={def.exchange.replace(" (ADR)", "")} />
            </div>
          ) : (
            <div className={fx ? "hidden" : "grid grid-cols-3 gap-2 text-center"}>
              <MiniStat label="Consensus" val={def.consensus} />
              <MiniStat label="Algorithm" val={def.algorithm || "PoS"} />
              <MiniStat label="Can Mine?" val={def.mineable ? "Yes (ASIC)" : "No (PoS)"} />
            </div>
          )}
          {!isStock && !fx && (
            <div className={`p-2.5 rounded-xl border text-[12px] leading-relaxed ${def.mineable ? "bg-amber-400/10 border-amber-400/25 text-amber-200" : "bg-purple-400/10 border-purple-400/25 text-purple-200"}`}>
              {def.mineable
                ? `${symbol} uses Proof of Work (${def.algorithm}). It is secured by ASIC mining hardware — manage your mining operation in the Crypto Mining tab.`
                : `${symbol} uses Proof of Stake — you CANNOT mine it with GPUs or ASICs! Stake ${symbol} on the network to earn protocol staking rewards (managed in Crypto Mining → Staking).`}
            </div>
          )}
          <div className="pt-1 border-t border-white/10 text-[12px] text-slate-400 space-y-1.5">
            <p className="text-slate-200 font-semibold">Session & Market Status</p>
            <p>{sess.label}{isStock && !sess.isOpen && !sess.holiday ? " — orders still execute off-hours with 3× wider simulated spread." : ""}</p>
            <p>FX Rate: 1 USD = ₹{state.fxRates.USD.toFixed(2)} • Market Regime: <b className="text-slate-200">{state.regime}</b></p>
          </div>
        </SectionCard>
      )}

      {detailTab === "financials" && isStock && (
        <div className="space-y-2.5">
          <SectionCard>
            <h3 className="text-[13px] font-bold text-white mb-2.5">Fundamentals (Annual Reference Scale)</h3>
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Revenue (INR)" val={formatIndianINR(def.revenueCr * 1e7)} />
              <MiniStat label="Net Profit (INR)" val={formatIndianINR(def.profitCr * 1e7)} accent={def.profitCr > 0 ? "green" : "red"} />
              <MiniStat label="P/E Ratio (Live)" val={`${s.pe.toFixed(1)}×`} />
              <MiniStat label="Profit Margin" val={`${((def.profitCr / def.revenueCr) * 100).toFixed(1)}%`} />
              <MiniStat label="Dividend Yield" val={`${def.dividendYield.toFixed(2)}%`} />
              <MiniStat label="Annual EPS (INR)" val={formatINR((def.profitCr * 10) / def.sharesM)} />
            </div>
            <div className="mt-3 pt-2 border-t border-white/10 grid grid-cols-2 gap-2 text-[12px]">
              <div><span className="text-slate-500">Revenue Growth Est.</span><p className={`font-bold ${s.revenueGrowth >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{formatPct(s.revenueGrowth * 100, 1)}</p></div>
              <div><span className="text-slate-500">Profit Growth Est.</span><p className={`font-bold ${s.profitGrowth >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{formatPct(s.profitGrowth * 100, 1)}</p></div>
            </div>
          </SectionCard>
          <SectionCard>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[13px] font-bold text-white">Upcoming Earnings Announcement</h3>
              <Badge tone="amber">In {Math.max(0, s.nextEarningsDay - state.day)} days</Badge>
            </div>
            <p className="text-[13px] text-slate-300">Scheduled on Day {s.nextEarningsDay} ({getDateString({ day: s.nextEarningsDay })})</p>
            <p className="text-[11px] text-slate-500 mt-1">Earnings surprises drive sharp price gaps — an important simulated catalyst. Earnings reports are fictional simulations.</p>
            <h4 className="text-[12px] font-bold text-slate-300 mt-3 mb-1.5">Financial Calendar (Relevant)</h4>
            <div className="space-y-1">
              {relatedCal.map((c: any) => (
                <div key={c.id} className="flex justify-between text-[12px] bg-white/5 px-2.5 py-1.5 rounded-lg">
                  <span className="text-slate-300 truncate pr-2">{c.title}</span><span className="text-amber-300 shrink-0">Day {c.day}</span>
                </div>
              ))}
            </div>
          </SectionCard>
          <SectionCard>
            <h3 className="text-[13px] font-bold text-white mb-2">Past Simulated Earnings Reports ({reports.length})</h3>
            {reports.length === 0 ? <p className="text-[12px] text-slate-500">No earnings reports released yet in your timeline. Fast-forward time or watch for Day {s.nextEarningsDay}.</p> : (
              <div className="space-y-2">
                {reports.map((r: any, i: number) => (
                  <div key={i} className="rounded-xl bg-white/5 p-2.5 text-[12px]">
                    <div className="flex justify-between font-bold text-white"><span>{r.quarter}</span><span className={r.priceReactionPct >= 0 ? "text-emerald-300" : "text-rose-300"}>Reaction {formatPct(r.priceReactionPct, 1)}</span></div>
                    <p className="text-slate-300 mt-1">Revenue surprise {formatPct(r.revenueSurprisePct, 1)} • Profit surprise {formatPct(r.profitSurprisePct, 1)}</p>
                    <p className="text-slate-400 text-[11px] mt-0.5">{r.commentary}</p>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {detailTab === "financials" && !isStock && !fx && (
        <SectionCard className="space-y-3 text-[13px] text-slate-300">
          <h3 className="font-bold text-white text-sm">{def.name} Protocol & Economics</h3>
          <p className="leading-relaxed">{def.about}</p>
          <div className="grid grid-cols-2 gap-2">
            <MiniStat label="Protocol" val={def.consensus} />
            <MiniStat label="Mining" val={def.mineable ? `${def.algorithm} ASIC` : "Not mineable (PoS)"} />
            <MiniStat label="Staking APY" val={def.stakable ? `${(def.stakingApy * 100).toFixed(1)}%` : "None (Native)"} />
            <MiniStat label="Crypto Tax Rule" val="30% gains + 1% TDS" />
          </div>
          <div className="rounded-xl bg-white/5 p-2.5 text-[12px] text-slate-400">
            Simulated Indian tax treatment on crypto disposals: 30% tax on positive gains per sale (losses not offset) plus 1% TDS on sell value, alongside 0.2% simulated exchange fee. All simulated.
          </div>
        </SectionCard>
      )}

      {detailTab === "news" && (
        <div className="space-y-2">
          {relatedNews.length === 0 && <SectionCard><p className="text-[13px] text-slate-400">No recent news tagged for {symbol}. Advance time or follow sector news in the News app.</p></SectionCard>}
          {relatedNews.map((n: any) => (
            <SectionCard key={n.id} className="!p-3">
              <div className="flex items-center justify-between mb-1">
                <Badge tone={n.sentiment === "POSITIVE" ? "green" : n.sentiment === "NEGATIVE" ? "red" : "slate"}>{n.sentiment}</Badge>
                <span className="text-[11px] text-slate-500">Day {n.day} • {n.category}</span>
              </div>
              <p className="text-[13px] font-bold text-white leading-snug">{n.title}</p>
              <p className="text-[12px] text-slate-400 mt-1 leading-relaxed">{n.summary}</p>
              <p className="text-[11px] text-slate-600 mt-1.5">{n.source}</p>
            </SectionCard>
          ))}
        </div>
      )}

      {detailTab === "analyst" && !fx && (
        <SectionCard className="space-y-3 text-[13px]">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white text-sm">Simulated Analyst Sentiment</h3>
            <Badge tone={sentimentScore > 0.1 ? "green" : sentimentScore < -0.1 ? "red" : "slate"}>{sentimentScore > 0.1 ? "Bullish Tilt" : sentimentScore < -0.1 ? "Cautious" : "Mixed"}</Badge>
          </div>
          <div className="h-3 rounded-full overflow-hidden flex bg-rose-500/30">
            <div className="h-full bg-emerald-400" style={{ width: `${bullishPct}%` }} />
          </div>
          <div className="flex justify-between text-[12px] font-semibold"><span className="text-emerald-300">Positive {bullishPct}%</span><span className="text-rose-300">Negative {100 - bullishPct}%</span></div>
          <div className="grid grid-cols-2 gap-2">
            <MiniStat label="Risk Level (1–5)" val={isStock ? `${"▮".repeat(def.risk)}${"▯".repeat(5 - def.risk)}` : `${"▮".repeat(5)} High`} />
            <MiniStat label="Daily Volatility Est." val={`~${(def.vol * 100).toFixed(1)}%`} />
            <MiniStat label="Beta vs Market" val={isStock ? def.beta.toFixed(2) : "Crypto"} />
            <MiniStat label="RSI (14d)" val={isStock ? `${rsiVal} ${rsiVal > 70 ? "(Overbought)" : rsiVal < 30 ? "(Oversold)" : "(Neutral)"}` : "—"} />
          </div>
          {isStock && (
            <div className="p-3 rounded-xl bg-white/5">
              <p className="text-[11px] text-slate-400">Simulated Consensus Target (12m horizon model)</p>
              <p className="text-lg font-bold text-emerald-300 font-mono-num mt-0.5">{formatNative(s.price * (1 + def.analystUpside * 0.5 + sentimentScore * 0.08), currency)}</p>
              <p className="text-[12px] text-slate-300 mt-1.5 italic">"{def.sentiment}." — Simulated Street Research Summary</p>
            </div>
          )}
          <p className="text-[11px] text-slate-500 leading-relaxed">Analyst sentiment, targets and RSI are computed from simulated price & sentiment models, not endorsements from real analysts. Nothing in this game is financial advice.</p>
        </SectionCard>
      )}
      <div className="text-center text-[11px] text-slate-500 py-1">{formatPct(chg)} session • {getDateString(state)}</div>
    </div>
  );
}

function MiniStat({ label, val, accent }: { label: string; val: string; accent?: string }) {
  return (
    <div className="rounded-xl bg-white/5 border border-white/5 px-2.5 py-2 text-left">
      <p className="text-[11px] text-slate-400 uppercase tracking-wider">{label}</p>
      <p className={`text-[13px] font-bold font-mono-num mt-0.5 break-words ${accent === "green" ? "text-emerald-300" : accent === "red" ? "text-rose-300" : "text-slate-100"}`}>{val}</p>
    </div>
  );
}

function PortfolioDashboard({ state, pstats, onAction, onInspect }: { state: GameState; pstats: ReturnType<typeof getPortfolioStats>; onAction: ActionFn; onInspect: (at: AssetType, sym: string) => void }) {
  const [bracketKey, setBracketKey] = useState<string | null>(null);
  const [sl, setSl] = useState("");
  const [tp, setTp] = useState("");
  const [filter, setFilter] = useState<"ALL" | "STOCK" | "CRYPTO">("ALL");
  const loans = Object.values(state.positions).reduce((t, p) => t + (p.borrowed ?? 0), 0);
  const posList = pstats.positions.filter((p) => filter === "ALL" || p.assetType === filter);

  return (
    <div className="space-y-3 animate-in-up">
      <div className="rounded-2xl bg-[#101a2a] border border-white/10 p-4">
        <p className="text-sm text-slate-300">{pstats.unrealised >= 0 ? "Profit" : "Loss"} on what you hold now</p>
        <p className={`text-4xl font-black font-mono-num mt-1 ${tone(pstats.unrealised)}`}>{signed(pstats.unrealised)}</p>
        <p className={`text-sm font-bold ${tone(pstats.unrealised)}`}>{formatPct(pstats.unrealisedPct, 1)}</p>
        <div className="grid grid-cols-2 gap-3 mt-3 pt-3 border-t border-white/10 text-sm">
          <div><p className="text-slate-400">You paid</p><p className="font-bold text-white font-mono-num">{formatINR(pstats.investedCapital)}</p></div>
          <div><p className="text-slate-400">Worth now</p><p className="font-bold text-white font-mono-num">{formatINR(pstats.longValue)}</p></div>
          {loans > 0 && <div><p className="text-slate-400">Loan to pay back</p><p className="font-bold text-amber-200 font-mono-num">{formatINR(loans)}</p></div>}
          {loans > 0 && <div><p className="text-slate-400">Yours after the loan</p><p className="font-bold text-white font-mono-num">{formatINR(pstats.longValue - loans)}</p></div>}
          <div><p className="text-slate-400">Earned from sales</p><p className={`font-bold font-mono-num ${tone(state.realizedPnl)}`}>{signed(state.realizedPnl)}</p></div>
          <div><p className="text-slate-400">Dividends</p><p className="font-bold text-white font-mono-num">{formatINR(state.dividendsReceivedTotal)}</p></div>
        </div>
      </div>


      {pstats.shortValue > 0 && (
        <div className="rounded-xl bg-amber-400/10 border border-amber-400/30 p-3 text-[12px] text-amber-200 flex gap-2">
          <ShieldAlert size={16} className="shrink-0 mt-0.5" />
          <span>You have <b>{formatINR(pstats.shortValue, true)}</b> in short positions. Shorts pay ~9% annual borrow interest daily, owe dividends on ex-dates and face margin calls if equity drops below maintenance margin.</span>
        </div>
      )}

      <SectionCard>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-[13px] font-bold text-white">What you own ({posList.length})</h3>
          <div className="flex gap-1">
            {(["ALL", "STOCK", "CRYPTO"] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={`px-2 py-1 rounded text-[11px] font-bold ${filter === f ? "bg-white/15 text-white" : "text-slate-500"}`}>{f === "ALL" ? "All" : f === "STOCK" ? "Stocks" : "Crypto"}</button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          {posList.length === 0 && <p className="text-[13px] text-slate-500 py-3 text-center">No open {filter === "STOCK" ? "stock" : filter === "CRYPTO" ? "crypto" : ""} positions yet. Open Explore & place your first trade!</p>}
          {posList.map((p) => {
            const openBracket = bracketKey === p.key;
            const nativeAvg = p.avgCost;
            return (
              <div key={p.key} className="rounded-xl bg-white/5 border border-white/8 p-2.5">
                <div className="flex items-center justify-between">
                  <div onClick={() => onInspect(p.assetType, p.symbol)} className="cursor-pointer">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[13px] text-white">{p.symbol}</span>
                      <Badge tone={p.qty > 0 ? "green" : "red"}>{p.qty > 0 ? `${p.qty} LONG` : `${Math.abs(p.qty)} SHORT`}</Badge>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">Avg cost ₹{nativeAvg.toLocaleString("en-IN", { maximumFractionDigits: 2 })} • Value {formatINR(Math.abs(p.valueInr), true)}</p>
                  </div>
                  <div className="text-right">
                    <p className={`font-mono-num font-black text-lg ${p.pnlInr >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{signed(p.pnlInr)}</p>
                    <p className={`font-mono-num text-[11px] ${p.pnlInr >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{formatPct(p.pnlPct)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-white/5">
                  {(p.stopLoss || p.takeProfit) && <span className="text-[11px] text-amber-300 mr-auto">SL {p.stopLoss || "—"} / TP {p.takeProfit || "—"}</span>}
                  <button onClick={() => { setBracketKey(openBracket ? null : p.key); setSl(p.stopLoss ? String(p.stopLoss) : ""); setTp(p.takeProfit ? String(p.takeProfit) : ""); }} className="text-[11px] px-2 py-1 rounded bg-white/10 text-slate-200 ml-auto">SL / TP</button>
                  <button onClick={() => onAction("CLOSE_POSITION", { assetType: p.assetType, symbol: p.symbol })} className="text-[11px] px-2.5 py-1 rounded bg-rose-500/20 text-rose-200 font-semibold">Sell</button>
                </div>
                {openBracket && (
                  <div className="mt-2 pt-2 border-t border-white/10 space-y-2">
                    <p className="text-[11px] text-slate-400">Set protective exits in {p.currency === "INR" ? "₹ INR" : p.currency} {p.qty > 0 ? "(SL below price, TP above)" : "(SL above price, TP below)"}. Current native: {p.priceNative.toFixed(2)}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <input value={sl} onChange={(e) => setSl(e.target.value)} type="number" placeholder="Stop-loss price" className="bg-slate-900 border border-white/15 rounded-lg px-2 py-1.5 text-[13px] text-white" />
                      <input value={tp} onChange={(e) => setTp(e.target.value)} type="number" placeholder="Take-profit price" className="bg-slate-900 border border-white/15 rounded-lg px-2 py-1.5 text-[13px] text-white" />
                    </div>
                    <button onClick={() => { onAction("SET_BRACKETS", { assetType: p.assetType, symbol: p.symbol, stopLoss: sl || null, takeProfit: tp || null }); setBracketKey(null); }} className="w-full py-1.5 rounded-lg bg-emerald-400 text-slate-950 text-[13px] font-bold">Save Protective Orders</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </SectionCard>

      <Fold title="Charts and details">
        <div className="grid grid-cols-2 gap-2">
          <MiniStat label="Best sale" val={signed(state.bestTradePnl)} accent="green" />
          <MiniStat label="Worst sale" val={signed(state.worstTradePnl)} accent="red" />
        </div>
      <SectionCard>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-[13px] font-bold text-white">Asset Allocation</h3>
          <span className={`text-[11px] font-semibold ${pstats.exposurePct > 120 ? "text-rose-300" : "text-emerald-300"}`}>Market Exposure {pstats.exposurePct.toFixed(0)}%</span>
        </div>
        <DonutChart segments={pstats.allocation} />
      </SectionCard>
      <SectionCard>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-[13px] font-bold text-white">Net Worth Journey</h3>
          <span className="text-[11px] text-slate-400">Day 1 → Day {state.day}</span>
        </div>
        <LineAreaChart values={state.netWorthHistory.map((n) => n.value)} color="#12d992" height={105} />
        <div className="flex flex-wrap gap-2 mt-2 text-[11px] text-slate-400 font-mono-num">
          <span>Fees paid: {formatINR(state.feesPaidTotal, true)}</span> • <span>Taxes/TDS: {formatINR(state.taxesPaidTotal, true)}</span> • <span>Dividends: {formatINR(state.dividendsReceivedTotal, true)}</span>
        </div>
      </SectionCard>
      </Fold>
    </div>
  );
}

function BacktestAndJournal({ state, onAction }: { state: GameState; onAction: ActionFn }) {
  const [sym, setSym] = useState("NVDA");
  const [assetType, setAssetType] = useState<AssetType>("STOCK");
  const [strategy, setStrategy] = useState<"sma" | "rsi" | "momentum" | "buyhold">("sma");
  const [capital, setCapital] = useState("100000");
  const [posPct, setPosPct] = useState(50);
  const [result, setResult] = useState<ReturnType<typeof runBacktest> | null>(null);
  const [note, setNote] = useState("");
  const [mood, setMood] = useState("Disciplined");

  const candles = assetType === "STOCK" ? state.stocks[sym]?.history || [] : state.cryptos[sym]?.history || [];

  const runIt = () => {
    const r = runBacktest(candles, strategy, Math.max(1000, Number(capital) || 100000), posPct, assetType === "CRYPTO" ? 0.003 : 0.001);
    setResult(r);
  };

  return (
    <div className="space-y-3 animate-in-up">
      <SectionCard>
        <div className="flex items-center gap-2 mb-2">
          <FlaskConical size={16} className="text-amber-300" />
          <h3 className="text-sm font-bold text-white">Historical Strategy Backtester</h3>
        </div>
        <p className="text-[12px] text-slate-400 mb-3 leading-relaxed">Tests deterministic trading rules on {candles.length} daily candles from the simulation's own historical database — with transaction fees & position sizing included.</p>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <select value={assetType} onChange={(e) => { const at = e.target.value as AssetType; setAssetType(at); setSym(at === "STOCK" ? "NVDA" : "BTC"); }} className="bg-slate-900 border border-white/15 rounded-xl px-2.5 py-2 text-[13px] text-white">
            <option value="STOCK">Stocks (Daily)</option>
            <option value="CRYPTO">Crypto (Daily)</option>
          </select>
          <select value={sym} onChange={(e) => setSym(e.target.value)} className="bg-slate-900 border border-white/15 rounded-xl px-2.5 py-2 text-[13px] text-white">
            {(assetType === "STOCK" ? COMPANIES : CRYPTOS).map((c) => <option key={c.symbol} value={c.symbol}>{c.symbol}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-3">
          {[
            { id: "sma", name: "SMA 5/20 Crossover", d: "Trend following" },
            { id: "rsi", name: "RSI Mean Reversion", d: "Buy RSI<34, sell >62" },
            { id: "momentum", name: "Momentum Breakout", d: "20-day return > 4.5%" },
            { id: "buyhold", name: "Buy & Hold", d: "Benchmark strategy" },
          ].map((s) => (
            <button key={s.id} onClick={() => setStrategy(s.id as any)} className={`text-left p-2.5 rounded-xl border ${strategy === s.id ? "bg-emerald-400/15 border-emerald-400/40" : "bg-white/5 border-white/10"}`}>
              <p className="text-[12px] font-bold text-white">{s.name}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">{s.d}</p>
            </button>
          ))}
        </div>
        <div className="space-y-2 mb-3">
          <div className="flex items-center justify-between bg-white/5 rounded-xl px-3 py-2">
            <span className="text-[13px] text-slate-300">Test Capital (₹)</span>
            <input type="number" value={capital} onChange={(e) => setCapital(e.target.value)} className="bg-slate-900 rounded-lg px-2 py-1 text-[13px] text-white w-32 text-right font-mono-num" />
          </div>
          <div className="bg-white/5 rounded-xl px-3 py-2">
            <div className="flex justify-between text-[13px] text-slate-300 mb-1"><span>Position Size per Trade</span><span className="font-bold text-white">{posPct}%</span></div>
            <input type="range" min={10} max={100} value={posPct} onChange={(e) => setPosPct(Number(e.target.value))} className="w-full accent-emerald-400" />
          </div>
        </div>
        <button onClick={runIt} className="w-full py-2.5 rounded-xl bg-emerald-400 text-slate-950 font-bold text-[13px]">Run Backtest on {sym}</button>

        {result && !("error" in result) && (
          <div className="mt-3 pt-3 border-t border-white/10 animate-in-up space-y-2">
            <div className="flex justify-between items-end">
              <div><p className="text-[11px] text-slate-400">Strategy Return</p><p className={`text-xl font-extrabold font-mono-num ${result.returnPct >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{formatPct(result.returnPct)}</p></div>
              <div className="text-right"><p className="text-[11px] text-slate-400">Buy & Hold Benchmark</p><p className={`text-sm font-bold font-mono-num ${result.benchmarkPct >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{formatPct(result.benchmarkPct)}</p></div>
            </div>
            <LineAreaChart values={result.curve.map((c) => c.equity)} height={95} />
            <div className="grid grid-cols-4 gap-1.5 text-center text-[11px]">
              <div className="bg-white/5 p-1.5 rounded-lg"><p className="text-slate-500">Trades</p><p className="font-bold text-white">{result.trades}</p></div>
              <div className="bg-white/5 p-1.5 rounded-lg"><p className="text-slate-500">Win Rate</p><p className="font-bold text-white">{result.winRate}%</p></div>
              <div className="bg-white/5 p-1.5 rounded-lg"><p className="text-slate-500">Max DD</p><p className="font-bold text-rose-300">{result.maxDrawdownPct}%</p></div>
              <div className="bg-white/5 p-1.5 rounded-lg"><p className="text-slate-500">Sharpe</p><p className="font-bold text-sky-300">{result.sharpe}</p></div>
            </div>
            <p className="text-[11px] text-amber-200/80 leading-relaxed">{result.note}</p>
            <button onClick={() => onAction("ADD_JOURNAL", { text: `Backtest ${sym} ${strategy.toUpperCase()}: returned ${result.returnPct}% vs benchmark ${result.benchmarkPct}%, ${result.trades} trades, max DD ${result.maxDrawdownPct}%.`, mood: "Research-backed", symbol: sym })} className="text-[12px] text-sky-300 font-semibold">Save result to Trading Journal →</button>
          </div>
        )}
      </SectionCard>

      <SectionCard>
        <div className="flex items-center gap-2 mb-2">
          <BookOpen size={16} className="text-sky-300" />
          <h3 className="text-sm font-bold text-white">Trading Journal</h3>
        </div>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was your thesis? What did you feel? What would you do differently?" rows={3} className="w-full bg-slate-900/90 border border-white/10 rounded-xl p-2.5 text-[13px] text-white placeholder:text-slate-600 outline-none" />
        <div className="flex gap-2 mt-2">
          <select value={mood} onChange={(e) => setMood(e.target.value)} className="bg-slate-900 border border-white/15 rounded-xl px-2 py-2 text-[13px] text-slate-200">
            {["Disciplined", "Calm", "Research-backed", "FOMO", "Revenge", "Greedy", "Fearful"].map((m) => <option key={m}>{m}</option>)}
          </select>
          <button onClick={() => { if (note.trim()) { onAction("ADD_JOURNAL", { text: note, mood }); setNote(""); } }} className="flex-1 py-2 rounded-xl bg-sky-400 text-slate-950 font-bold text-[13px]">Log Entry</button>
        </div>
        <div className="mt-3 space-y-2">
          {state.journal.slice(0, 20).map((j) => (
            <div key={j.id} className="rounded-xl bg-white/5 p-2.5">
              <div className="flex justify-between text-[11px] mb-1"><Badge tone={j.mood === "FOMO" || j.mood === "Revenge" || j.mood === "Greedy" ? "amber" : "green"}>{j.mood}</Badge><span className="text-slate-500">Day {j.day}</span></div>
              <p className="text-[12px] text-slate-200 leading-relaxed">{j.text}</p>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

function OrderTicketModal({ state, ticket, onClose, onAction }: { state: GameState; ticket: { assetType: AssetType; symbol: string; side: "BUY" | "SELL" } | null; onClose: () => void; onAction: ActionFn }) {
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [orderType, setOrderType] = useState<"MARKET" | "LIMIT" | "STOP">("MARKET");
  const [qtyMode, setQtyMode] = useState<"QTY" | "AMOUNT">("QTY");
  const [qtyStr, setQtyStr] = useState("1");
  const [limitStr, setLimitStr] = useState("");
  const [slStr, setSlStr] = useState("");
  const [tpStr, setTpStr] = useState("");
  const [duration, setDuration] = useState<"DAY" | "GTC">("GTC");
  const [advanced, setAdvanced] = useState(false);
  const [power, setPower] = useState(1);

  useEffect(() => {
    if (ticket) {
      setSide(ticket.side);
      setAdvanced(false);
      setPower(1);
      setOrderType("MARKET");
      setLimitStr("");
      setSlStr("");
      setTpStr("");
      setQtyMode("QTY");
      const s = state.stocks[ticket.symbol] || state.cryptos[ticket.symbol];
      const priceInr = ticket.assetType === "STOCK" ? (s?.price || 100) * (COMPANY_MAP[ticket.symbol].currency === "USD" ? state.fxRates.USD : COMPANY_MAP[ticket.symbol].currency === "HKD" ? state.fxRates.HKD : 1) : (s?.price || 1000);
      setQtyStr(ticket.assetType === "CRYPTO" ? "10000" : priceInr > 10000 ? "1" : "1");
      if (ticket.assetType === "CRYPTO") setQtyMode("AMOUNT");
    }
  }, [ticket]);

  if (!ticket) return null;
  const isStock = ticket.assetType === "STOCK";
  const def: any = isStock ? COMPANY_MAP[ticket.symbol] : CRYPTO_MAP[ticket.symbol];
  const s: any = isStock ? state.stocks[ticket.symbol] : state.cryptos[ticket.symbol];
  const curNative = s.price;
  const currency = isStock ? def.currency : "INR";
  const fxInr = isStock ? (currency === "INR" ? 1 : currency === "USD" ? state.fxRates.USD : state.fxRates.HKD) : 1;
  const fx = currency === "INR" ? 1 : currency === "USD" ? state.fxRates.USD : state.fxRates.HKD;
  const limitNative = orderType === "MARKET" || !limitStr ? curNative : Number(limitStr) || curNative;
  const refInrPerUnit = (isStock ? limitNative * fx : limitNative);

  let rawQty = Number(qtyStr) || 0;
  let estQty = qtyMode === "QTY" ? rawQty : (ticket.assetType === "CRYPTO" ? rawQty / refInrPerUnit : Math.floor(rawQty / refInrPerUnit));
  estQty = isStock ? Math.floor(estQty) : Number(estQty.toFixed(6));
  const grossInr = estQty * (isStock ? curNative * fx : curNative);
  const exchShort = isStock ? (def.exchange.startsWith("NYSE") ? "NYSE" : def.exchange) : isForex(ticket.symbol) ? "FOREX" : "CRYPTO";
  const sess: any = isStock ? getSessionInfo(state, exchShort) : { isOpen: true, extended: false, holiday: null, label: "24×7" };
  const ch = estimateOrderCharges(grossInr, ticket.assetType, exchShort, isStock && !sess.isOpen);
  const pos = state.positions[getPositionKey(ticket.assetType, ticket.symbol)];
  const sideEff = side; // BUY or SELL

  // Borrowing works for buying shares at the market price
  const canBorrow = isStock && side === "BUY" && orderType === "MARKET" && !(pos && pos.qty < 0);
  const usedPower = canBorrow ? power : 1;
  const ownMoney = grossInr / usedPower;

  const setPctOfCash = (pct: number) => {
    setQtyMode("AMOUNT");
    if (ticket.assetType === "STOCK") {
      const budget = (state.cash * pct * usedPower) / (1 + 0.004 * usedPower);
      setQtyStr(String(Math.max(0, Math.floor(budget / (curNative * fx)))));
      setQtyMode("QTY");
    } else {
      setQtyStr(String(Math.round(state.cash * pct)));
    }
  };

  return (
    <Modal open={!!ticket} onClose={onClose} title={`${side === "BUY" ? "Buy" : pos && pos.qty > 0 ? "Sell" : "Short sell"} ${def?.name}`} subtitle={`Price ${formatNative(curNative, currency)}${currency !== "INR" ? ` (${formatINR(curNative * fx)})` : ""} each`}>
      <div className="space-y-3">
        {advanced && isStock && !sess.isOpen && !sess.holiday && (
          <div className="rounded-xl bg-amber-400/10 border border-amber-400/25 px-3 py-2 text-[11px] text-amber-200 flex items-center gap-2">
            <Clock size={13} /> {sess.label} — wider spread applied.
          </div>
        )}
        {side === "SELL" && isStock && (!pos || pos.qty <= 0) && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 px-3 py-2 text-[11px] text-rose-200 leading-relaxed flex gap-2">
            <AlertTriangle size={15} className="shrink-0 mt-0.5" />
            <span><b>Short Selling:</b> You borrow & sell shares, profiting if price falls. Shorts have theoretically unlimited loss risk and require Finance Skill Lv 4 & ₹50k net worth.</span>
          </div>
        )}

        <div className="bg-slate-900 rounded-xl p-3 border border-white/10 space-y-2">
          <div className="flex items-center justify-between text-[13px]">
            <span className="text-slate-400">Quantity</span>
            <div className="flex items-center gap-1 bg-white/5 rounded-lg p-0.5">
              <button onClick={() => setQtyMode("QTY")} className={`px-2 py-1 rounded text-[11px] font-bold ${qtyMode === "QTY" ? "bg-slate-700 text-white" : "text-slate-400"}`}>{isStock ? "Shares" : currency}</button>
              <button onClick={() => { setQtyMode("AMOUNT"); setQtyStr(String(Math.round(state.cash * 0.25))); }} className={`px-2 py-1 rounded text-[11px] font-bold ${qtyMode === "AMOUNT" ? "bg-slate-700 text-white" : "text-slate-400"}`}>₹ Amount</button>
            </div>
          </div>
          {qtyMode === "QTY" ? (
            <div className="flex items-center gap-2">
              <button onClick={() => setQtyStr(String(Math.max(isStock ? 1 : 0.001, (isStock ? Math.floor(Number(qtyStr) || 1) - 1 : Number(qtyStr || 0) - 0.01))))} className="w-10 h-10 rounded-lg bg-white/10 text-white font-bold">−</button>
              <input type="number" value={qtyStr} onChange={(e) => setQtyStr(e.target.value)} className="flex-1 bg-[#0d1624] border border-white/15 rounded-lg py-2 text-center font-bold font-mono-num text-white" />
              <button onClick={() => setQtyStr(String(isStock ? (Math.floor(Number(qtyStr) || 0) + 1) : Number(((Number(qtyStr) || 0) + 0.05).toFixed(6))))} className="w-10 h-10 rounded-lg bg-white/10 text-white font-bold">+</button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">₹</span>
              <input type="number" value={qtyStr} onChange={(e) => setQtyStr(e.target.value)} className="bg-[#0d1624] rounded-lg px-2 py-1.5 text-right font-bold text-white w-40 font-mono-num" />
            </div>
          )}
          <div className="grid grid-cols-4 gap-1.5 pt-1">
            {[0.1, 0.25, 0.5, 1].map((f) => (
              <button key={f} onClick={() => setPctOfCash(f)} className="py-1 rounded bg-white/5 text-[11px] text-slate-300 font-semibold hover:bg-white/10">{f === 1 ? "Max Cash" : `${f * 100}%`}</button>
            ))}
          </div>
          <p className="text-[11px] text-slate-400 font-mono-num">Est. order size: {isStock ? estQty.toFixed(0) : estQty.toFixed(5)} units ≈ {formatINR(grossInr, true)}</p>
        </div>

        <button onClick={() => setAdvanced(!advanced)} className="text-[13px] text-sky-300 py-1">{advanced ? "Hide advanced options" : "Advanced options"}</button>
        {advanced && <div className="space-y-3">
        <div className="flex gap-1 bg-white/5 p-1 rounded-xl">
          {(["MARKET", "LIMIT", "STOP"] as const).map((t) => (
            <button key={t} onClick={() => { setOrderType(t); if (t !== "MARKET" && !limitStr) setLimitStr(curNative.toFixed(2)); }} className={`flex-1 py-1.5 rounded-lg text-[13px] font-bold ${orderType === t ? "bg-slate-700 text-white" : "text-slate-400"}`}>{t === "MARKET" ? "Market" : t === "LIMIT" ? "Limit" : "Stop"}</button>
          ))}
        </div>

        <div className="flex items-center justify-between text-[13px] bg-slate-900 rounded-xl px-3 py-2.5 border border-white/10">
          <span className="text-slate-400">{orderType === "MARKET" ? "Estimated Market Price" : "Limit / Trigger Price"}</span>
          {orderType === "MARKET" ? <span className="font-mono-num font-bold text-white">{formatNative(curNative, currency)}</span> : <input type="number" value={limitStr} onChange={(e) => setLimitStr(e.target.value)} className="w-28 bg-[#0d1624] rounded px-2 py-1 text-right text-white font-mono-num border border-white/15" />}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="bg-slate-900 rounded-xl px-2.5 py-2 border border-white/10">
            <label className="text-[11px] text-slate-400 block">Sell if price falls to</label>
            <input type="number" value={slStr} onChange={(e) => setSlStr(e.target.value)} placeholder={side === "BUY" ? (curNative * 0.95).toFixed(1) : (curNative * 1.05).toFixed(1)} className="w-full bg-transparent text-[13px] text-white font-mono-num mt-1 outline-none" />
          </div>
          <div className="bg-slate-900 rounded-xl px-2.5 py-2 border border-white/10">
            <label className="text-[11px] text-slate-400 block">Sell if price rises to</label>
            <input type="number" value={tpStr} onChange={(e) => setTpStr(e.target.value)} placeholder={side === "BUY" ? (curNative * 1.1).toFixed(1) : (curNative * 0.9).toFixed(1)} className="w-full bg-transparent text-[13px] text-white font-mono-num mt-1 outline-none" />
          </div>
        </div>
        <p className="text-[11px] text-slate-500 -mt-1">Bracket prices in {isStock ? currency : "INR"}. Attached to position after fill and trigger automatically.</p>

        {orderType !== "MARKET" && (
          <div className="flex items-center gap-2 text-[13px]">
            <span className="text-slate-400">Validity:</span>
            {(["DAY", "GTC"] as const).map((d) => (
              <button key={d} onClick={() => setDuration(d)} className={`px-3 py-1 rounded-lg font-bold text-[12px] ${duration === d ? "bg-emerald-400 text-slate-950" : "bg-white/5 text-slate-300"}`}>{d === "DAY" ? "Day Only" : "Good Till Cancelled"}</button>
            ))}
          </div>
        )}

        </div>}

        {canBorrow && (
          <div>
            <p className="text-[13px] text-slate-300 mb-1.5">Power</p>
            <div className="flex gap-2">
              {POWERS.map((p) => (
                <button key={p} aria-pressed={power === p} onClick={() => setPower(p)} className={`flex-1 py-2.5 rounded-lg text-base font-black ${power === p ? "bg-amber-400 text-slate-950" : "bg-white/8 text-slate-200"}`}>{p}x</button>
              ))}
            </div>
            {power > 1 && <p className="text-[12px] text-amber-200 mt-1.5">You pay {formatINR(ownMoney)} and the broker lends {formatINR(grossInr - ownMoney)} at {LOAN_RATE * 100}% a year. A big fall makes the broker sell your shares.</p>}
          </div>
        )}

        {side === "BUY" && estQty > 0 && (
          <div className="rounded-xl border border-white/10 p-3">
            <p className="text-[13px] text-slate-300 mb-2">What this could earn or lose</p>
            <div className="grid grid-cols-2 gap-2 text-center">
              {[[tpStr, 1.05], [slStr, 0.95]].map(([exit, move]) => {
                const to = Number(exit) || curNative * Number(move);
                const change = grossInr * (to / curNative - 1) - ch.totalFee * 2;
                return (
                  <div key={String(move)} className="rounded-lg bg-white/5 py-2">
                    <p className="text-[12px] text-slate-400">If it {to >= curNative ? "rises" : "falls"} {Math.abs((to / curNative - 1) * 100).toFixed(1)}%</p>
                    <p className={`text-lg font-black font-mono-num ${tone(change)}`}>{signed(change)}</p>
                    <p className="text-[12px] text-slate-400">{change >= 0 ? "+" : "−"}{Math.abs((change / ownMoney) * 100).toFixed(0)}% of your money</p>
                  </div>
                );
              })}
            </div>
            <p className="text-[12px] text-slate-400 mt-2">{slStr && tpStr ? "It sells by itself at either price. Tax on profit is extra." : "Buying more shares makes both numbers bigger. Tax on profit is extra."}</p>
          </div>
        )}

        <div className="rounded-xl bg-white/5 p-3 space-y-1 text-[12px] font-mono-num">
          <div className="flex justify-between text-slate-300"><span>Your cash</span><span>{formatINR(state.cash)}</span></div>
          <div className="flex justify-between text-slate-400"><span>Fees</span><span>{formatINR(ch.totalFee)}</span></div>
          <div className="flex justify-between text-slate-400"><span>{side === "BUY" ? "Total to pay" : "You receive before tax"}</span><span className="text-white font-bold">{formatINR(side === "BUY" ? ownMoney + ch.totalFee : Math.max(0, grossInr - ch.totalFee))}</span></div>
          {side === "SELL" && <p className="font-sans text-[11px] text-amber-200/80 pt-1">{isStock ? "Realised gains tax: STCG 20% (<1yr), LTCG 12.5% above ₹1.25L annual exemption (simulated)." : isForex(ticket.symbol) ? "Tax on profit is 20%." : "Crypto VDA tax: 30% on positive gain per disposal + 1% TDS on sell value (simulated)."}</p>}
        </div>

        <button
          data-tour="confirm-order"
          onClick={() => {
            onAction("PLACE_ORDER", {
              assetType: ticket.assetType,
              symbol: ticket.symbol,
              side: sideEff,
              qty: estQty,
              orderType,
              limitPrice: orderType === "MARKET" ? undefined : Number(limitStr),
              stopLoss: slStr ? Number(slStr) : undefined,
              takeProfit: tpStr ? Number(tpStr) : undefined,
              duration,
              power: usedPower,
            });
            onClose();
          }}
          className={`w-full py-3 rounded-2xl font-extrabold text-sm ${side === "BUY" ? "bg-emerald-400 text-slate-950" : "bg-rose-500 text-white"}`}
        >
          {orderType === "MARKET" ? `${side === "BUY" ? "Buy" : "Sell"} ${isStock ? `${estQty} ${estQty === 1 ? "share" : "shares"}` : formatINR(grossInr)}` : `Place ${orderType.toLowerCase()} order`}
        </button>
      </div>
    </Modal>
  );
}

function PriceAlertModal({ state, data, onClose, onAction }: { state: GameState; data: { assetType: AssetType; symbol: string } | null; onClose: () => void; onAction: ActionFn }) {
  const [sym, setSym] = useState("NVDA");
  const [at, setAt] = useState<AssetType>("STOCK");
  const [cond, setCond] = useState<"ABOVE" | "BELOW">("ABOVE");
  const [price, setPrice] = useState("");
  useEffect(() => {
    if (data) {
      setSym(data.symbol); setAt(data.assetType); setCond("ABOVE");
      setPrice(getSessionNative(state, data.assetType, data.symbol).toFixed(2));
    }
  }, [data]);
  if (!data) return null;
  return (
    <Modal open={!!data} onClose={onClose} title="Create Price Alert" subtitle="Phone push notification triggers immediately when simulated price crosses your target.">
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <select value={at} onChange={(e) => { const v = e.target.value as AssetType; setAt(v); setSym(v === "STOCK" ? "NVDA" : "BTC"); }} className="bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-[13px] text-white">
            <option value="STOCK">Stock</option><option value="CRYPTO">Crypto</option>
          </select>
          <select value={sym} onChange={(e) => { setSym(e.target.value); setPrice(getSessionNative(state, at, e.target.value).toFixed(2)); }} className="bg-slate-900 border border-white/15 rounded-xl px-3 py-2 text-[13px] text-white">
            {(at === "STOCK" ? COMPANIES : CRYPTOS).map((c) => <option key={c.symbol} value={c.symbol}>{c.symbol}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setCond("ABOVE")} className={`py-2 rounded-xl text-[13px] font-bold ${cond === "ABOVE" ? "bg-emerald-400 text-slate-950" : "bg-white/5 text-slate-300"}`}>Rises Above</button>
          <button onClick={() => setCond("BELOW")} className={`py-2 rounded-xl text-[13px] font-bold ${cond === "BELOW" ? "bg-rose-500 text-white" : "bg-white/5 text-slate-300"}`}>Drops Below</button>
        </div>
        <div className="bg-slate-900 rounded-xl px-3 py-2.5 flex items-center justify-between">
          <span className="text-[13px] text-slate-400">Target Price ({at === "STOCK" ? COMPANY_MAP[sym].currency : "INR"})</span>
          <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="bg-transparent text-right text-white font-mono-num font-bold w-32 outline-none" />
        </div>
        <button onClick={() => { onAction("ADD_ALERT", { assetType: at, symbol: sym, condition: cond, price: Number(price) }); onClose(); }} className="w-full py-2.5 rounded-xl bg-emerald-400 text-slate-950 font-bold text-[13px]">Activate Alert</button>
      </div>
    </Modal>
  );
}

function getSessionNative(state: GameState, at: AssetType, sym: string): number {
  return at === "STOCK" ? (state.stocks[sym]?.price || 0) : (state.cryptos[sym]?.price || 0);
}

void Award; void ChevronRight; void computeNetWorth;

import type { GameState, AssetType, MarketRegime } from "./types";
import { COMPANY_MAP, CRYPTO_MAP, INITIAL_USD_INR } from "./data/market";
import { PROPERTY_MAP, FASHION_ITEMS, ELECTRONICS, VEHICLE_MAP, PROPERTIES } from "./data/lifestyle";
import { MINING_RIG_MAP, STARTUP_MAP } from "./data/ventures";

export function fxToInr(currency: "INR" | "USD" | "HKD", state: Pick<GameState, "fxRates">): number {
  if (currency === "INR") return 1;
  return currency === "USD" ? state.fxRates.USD : state.fxRates.HKD;
}

export function getQuoteInr(state: GameState, assetType: AssetType, symbol: string): number {
  if (assetType === "STOCK") {
    const def = COMPANY_MAP[symbol];
    const s = state.stocks[symbol];
    if (!def || !s) return 0;
    return s.price * fxToInr(def.currency, state);
  }
  return state.cryptos[symbol]?.price ?? 0;
}

export function getQuoteNative(state: GameState, assetType: AssetType, symbol: string): number {
  if (assetType === "STOCK") return state.stocks[symbol]?.price ?? 0;
  return state.cryptos[symbol]?.price ?? 0;
}

export function getPositionKey(assetType: AssetType, symbol: string): string {
  return `${assetType}:${symbol}`;
}

export interface PositionView {
  key: string;
  symbol: string;
  name: string;
  assetType: AssetType;
  qty: number;
  avgCost: number;
  priceInr: number;
  priceNative: number;
  valueInr: number; // signed for shorts
  pnlInr: number;
  pnlPct: number;
  dayChangePct: number;
  currency: string;
  stopLoss?: number;
  takeProfit?: number;
  openedDay: number;
}

export function getPositionsList(state: GameState): PositionView[] {
  return Object.values(state.positions)
    .filter((p) => Math.abs(p.qty) > 1e-9)
    .map((p) => {
      const priceNative = getQuoteNative(state, p.assetType, p.symbol);
      const priceInr = getQuoteInr(state, p.assetType, p.symbol);
      const isShort = p.qty < 0;
      const valueInr = p.qty * priceInr;
      const pnlInr = isShort ? (p.avgCost - priceInr) * Math.abs(p.qty) : (priceInr - p.avgCost) * p.qty;
      const costBasis = p.avgCost * Math.abs(p.qty);
      const def = p.assetType === "STOCK" ? COMPANY_MAP[p.symbol] : CRYPTO_MAP[p.symbol];
      const quoteState = p.assetType === "STOCK" ? state.stocks[p.symbol] : state.cryptos[p.symbol];
      return {
        key: getPositionKey(p.assetType, p.symbol),
        symbol: p.symbol,
        name: def?.name ?? p.symbol,
        assetType: p.assetType,
        qty: p.qty,
        avgCost: p.avgCost,
        priceInr,
        priceNative,
        valueInr,
        pnlInr,
        pnlPct: costBasis > 0 ? (pnlInr / costBasis) * 100 : 0,
        dayChangePct: quoteState && quoteState.prevClose > 0 ? ((priceNative - quoteState.prevClose) / quoteState.prevClose) * 100 : 0,
        currency: p.assetType === "STOCK" ? COMPANY_MAP[p.symbol]?.currency ?? "INR" : "INR",
        stopLoss: p.stopLoss,
        takeProfit: p.takeProfit,
        openedDay: p.openedDay,
      };
    });
}

export function getAgentEquity(state: GameState, agent: GameState["agents"][number]): number {
  let total = agent.cash;
  for (const [sym, h] of Object.entries(agent.holdings)) {
    const isCrypto = agent.type === "crypto";
    const at: AssetType = isCrypto ? "CRYPTO" : "STOCK";
    total += h.qty * getQuoteInr(state, at, sym);
  }
  return total;
}

export function getVehicleResale(pricePaid: number, condition: number, ageDays: number): number {
  return Math.max(0, pricePaid * (0.55 + 0.35 * (condition / 100)) * Math.max(0.35, 1 - ageDays * 0.00025));
}

export function getRigResale(costPaid: number, condition: number, ageDays: number): number {
  return Math.max(0, costPaid * (0.18 + 0.62 * (condition / 100)) * Math.max(0.25, 1 - ageDays * 0.00045));
}

export function computeNetWorth(state: GameState): number {
  const positions = getPositionsList(state);
  const posNet = positions.reduce((s, p) => s + p.valueInr, 0);
  const fd = state.fixedDeposits.reduce((s, f) => s + f.principal, 0);
  const prop = state.ownedProperties.reduce((s, op) => {
    if (op.mode !== "BUY") return s;
    const def = PROPERTY_MAP[op.id];
    if (!def) return s;
    const appreciation = 1 + Math.min(1.2, (state.day - op.acquiredDay) * 0.00032);
    return s + def.buyPrice * appreciation;
  }, 0);
  const cars = state.ownedVehicles.reduce((s, v) => s + getVehicleResale(v.pricePaid, v.condition, state.day - v.boughtDay), 0);
  const startups = Object.values(state.startupInvestments).reduce((s, inv) => {
    if (inv.status !== "ACTIVE") return s;
    return s + (inv.equityPct / 100) * inv.currentValuation;
  }, 0);
  const businesses = state.businesses.reduce((s, b) => s + b.valuation * (b.playerEquityPct / 100), 0);
  const rigs = state.mining.rigs.reduce((s, r) => s + getRigResale(r.costPaid, r.condition, r.ageDays), 0);
  const agents = state.agents.reduce((s, a) => s + getAgentEquity(state, a), 0);
  const landVal = state.mining.landValue || 0;
  const staked =
    state.mining.stakedEth * (state.cryptos.ETH?.price ?? 0) +
    state.mining.stakedSol * (state.cryptos.SOL?.price ?? 0);
  const loans = state.bankLoans.reduce((s, l) => s + l.principal, 0);
  const collectibles = (state.thrills?.ownedCollectibles || []).reduce((s, c) => s + c.value, 0);
  const propLoans = state.ownedProperties.reduce((s, p) => s + (p.loanPrincipal || 0), 0);
  return Math.round(
    state.cash + state.bank + state.signals.wallet + state.hack.wallet + collectibles + posNet + fd + prop + cars + startups + businesses + rigs + agents + landVal + staked + (state.privateJetOwned ? 4420000000 : 0) - loans - propLoans - Object.values(state.positions).reduce((s, p) => s + (p.borrowed ?? 0), 0)
  );
}

export function getPortfolioStats(state: GameState) {
  const list = getPositionsList(state);
  const longValue = list.filter((p) => p.qty > 0).reduce((s, p) => s + p.valueInr, 0);
  const shortValue = list.filter((p) => p.qty < 0).reduce((s, p) => s + Math.abs(p.valueInr), 0);
  const investedCapital = list
    .filter((p) => p.qty > 0)
    .reduce((s, p) => s + p.qty * p.avgCost, 0);
  const shortCollateral = list
    .filter((p) => p.qty < 0)
    .reduce((s, p) => s + Math.abs(p.qty) * p.avgCost, 0);
  const unrealised = list.reduce((s, p) => s + p.pnlInr, 0);
  const netStockCrypto = longValue - shortValue;
  const nw = computeNetWorth(state);
  const investedAssets = longValue - shortValue + Object.values(state.startupInvestments).reduce((s, i) => (i.status === "ACTIVE" ? s + (i.equityPct / 100) * i.currentValuation : 0), 0);
  const allocation = [
    { label: "Cash", value: Math.max(0, state.cash), color: "#f4b844" },
    { label: "Stocks", value: longValue, color: "#12d992" },
    { label: "Crypto", value: list.filter((p) => p.assetType === "CRYPTO").reduce((s, p) => s + p.valueInr, 0), color: "#f7931a" },
    { label: "Startups", value: Object.values(state.startupInvestments).reduce((s, i) => (i.status === "ACTIVE" ? s + (i.equityPct / 100) * i.currentValuation : 0), 0), color: "#a78bfa" },
    { label: "Real Estate", value: state.ownedProperties.reduce((s, op) => (op.mode === "BUY" ? s + (PROPERTY_MAP[op.id]?.buyPrice ?? 0) : 0), 0), color: "#38bdf8" },
    { label: "Companies & AI", value: state.businesses.reduce((s, b) => s + b.valuation * (b.playerEquityPct / 100), 0) + state.agents.reduce((s, a) => (a.status === "STOPPED" ? 0 : getAgentEquity(state, a)), 0), color: "#4cc9f0" },
    { label: "Cars, Rigs & Other", value: Math.max(0, nw - state.cash - investedAssets - state.ownedProperties.reduce((s, op) => (op.mode === "BUY" ? s + (PROPERTY_MAP[op.id]?.buyPrice ?? 0) : 0), 0) - state.agents.reduce((s, a) => (a.status === "STOPPED" ? 0 : getAgentEquity(state, a)), 0)) + state.fixedDeposits.reduce((s, f) => s + f.principal, 0) - state.ownedVehicles.length * 0, color: "#94a3b8" },
  ];
  // Rebuild clean non-overlapping allocation
  const businessVal = state.businesses.reduce((s, b) => s + b.valuation * (b.playerEquityPct / 100), 0);
  const agentVal = state.agents.reduce((s, a) => s + getAgentEquity(state, a), 0);
  const startupVal = Object.values(state.startupInvestments).reduce((s, i) => (i.status === "ACTIVE" ? s + (i.equityPct / 100) * i.currentValuation : 0), 0);
  const realEstateVal = state.ownedProperties.reduce((s, op) => (op.mode === "BUY" ? s + (PROPERTY_MAP[op.id]?.buyPrice ?? 0) * (1 + Math.min(1.2, (state.day - op.acquiredDay) * 0.00032)) : 0), 0);
  const carRigVal = state.ownedVehicles.reduce((s, v) => s + getVehicleResale(v.pricePaid, v.condition, state.day - v.boughtDay), 0) + state.mining.rigs.reduce((s, r) => s + getRigResale(r.costPaid, r.condition, r.ageDays), 0) + state.mining.stakedEth * (state.cryptos.ETH?.price ?? 0) + state.mining.stakedSol * (state.cryptos.SOL?.price ?? 0);
  const fdVal = state.fixedDeposits.reduce((s, f) => s + f.principal, 0);
  const cleanAllocation = [
    { label: "Cash, bank, wallets", value: Math.max(0, state.cash + state.bank + state.signals.wallet + state.hack.wallet), color: "#f4b844" },
    { label: "Equities", value: Math.max(0, longValue - list.filter((p) => p.assetType === "STOCK" && p.qty < 0).reduce((s, p) => s + Math.abs(p.valueInr), 0)), color: "#12d992" },
    { label: "Crypto", value: Math.max(0, list.filter((p) => p.assetType === "CRYPTO").reduce((s, p) => s + p.valueInr, 0)), color: "#f7931a" },
    { label: "Startups", value: startupVal, color: "#a78bfa" },
    { label: "Real Estate", value: realEstateVal, color: "#38bdf8" },
    { label: "Businesses & AI", value: businessVal + agentVal, color: "#4cc9f0" },
    { label: "Cars, Mining & FD", value: carRigVal + fdVal, color: "#94a3b8" },
  ];
  void allocation;
  void netStockCrypto;
  void shortCollateral;

  const todayStartNw = state.netWorthHistory.length > 1 ? state.netWorthHistory[state.netWorthHistory.length - 1].value : state.startingCapital;
  const dayRetPct = todayStartNw > 0 ? ((nw - todayStartNw) / Math.max(1, todayStartNw)) * 100 : 0;
  const monthRetPct = state.monthStartNetWorth > 0 ? ((nw - state.monthStartNetWorth) / state.monthStartNetWorth) * 100 : 0;
  const annRetPct = state.lastYearNetWorth > 0 ? ((nw - state.lastYearNetWorth) / state.lastYearNetWorth) * 100 : 0;
  const exposurePct = nw > 0 ? ((longValue + shortValue) / nw) * 100 : 0;

  return {
    positions: list,
    longValue,
    shortValue,
    securitiesValue: netStockCrypto,
    investedCapital,
    unrealised,
    unrealisedPct: investedCapital > 0 ? (unrealised / investedCapital) * 100 : 0,
    realizedPnl: state.realizedPnl,
    netWorth: nw,
    dayReturnPct: Math.max(-99, Math.min(999, dayRetPct)),
    monthReturnPct: monthRetPct,
    annualReturnPct: annRetPct,
    allocation: cleanAllocation,
    exposurePct,
  };
}

export const STAGES = [
  { stage: 1, name: "The Beginner", title: "Stage 1 — The Beginner", minNetWorth: 0, color: "#94a3b8", tagline: "A rented room in Ahmedabad, a second-hand laptop and ₹38,000 in savings.", nextHint: "Reach ₹5 lakh net worth to step into Stage 2. Trade, freelance, learn risk and build savings." },
  { stage: 2, name: "The Growing Trader", title: "Stage 2 — The Growing Trader", minNetWorth: 500000, color: "#12d992", tagline: "Multi-monitor desk ideas, syndicate startup tickets and local finance invitations.", nextHint: "Reach ₹50 lakh net worth for Stage 3. Diversify and avoid over-leverage." },
  { stage: 3, name: "The Professional Investor", title: "Stage 3 — The Professional Investor", minNetWorth: 5000000, color: "#4cc9f0", tagline: "Startup deal flow, private founder meetings, international travel and media recognition.", nextHint: "Build reputation, run companies and reach ₹10 crore net worth (or found a company with ₹5 Cr net worth) for Stage 4." },
  { stage: 4, name: "The Entrepreneur", title: "Stage 4 — The Entrepreneur", minNetWorth: 100000000, color: "#a78bfa", tagline: "Registered group companies, AI labs, business teams, villas and global deal flow.", nextHint: "Scale businesses, exits and AI infrastructure toward ₹100 crore — ₹1 billion in rupees." },
  { stage: 5, name: "The Billionaire", title: "Stage 5 — The Billionaire (₹100+ Crore)", minNetWorth: 1000000000, color: "#f4b844", tagline: "₹1 billion INR net worth. Private estates, aviation, global funds and exclusive summits.", nextHint: "Ultimate stretch goal: ₹8,500 crore (approximately US$1 billion at ~₹85/USD)." },
];

export function computeStageNumber(state: GameState): number {
  const nw = computeNetWorth(state);
  let s = 1;
  if (nw >= 500000) s = 2;
  if (nw >= 5000000) s = 3;
  if (nw >= 100000000 || (state.businesses.length > 0 && nw >= 50000000)) s = 4;
  if (nw >= 1000000000) s = 5;
  const milestoneStages = state.milestonesHit
    .filter((m) => m.startsWith("stage-"))
    .map((m) => Number(m.split("-")[1]))
    .filter((n) => !Number.isNaN(n));
  if (milestoneStages.length > 0) s = Math.max(s, ...milestoneStages);
  return Math.min(5, Math.max(1, s));
}

export function formatINR(value: number, compact = false): string {
  if (!Number.isFinite(value)) return "₹0";
  const sign = value < 0 ? "−" : "";
  const v = Math.abs(value);
  if (compact) {
    if (v >= 1e7) return `${sign}₹${(v / 1e7).toLocaleString("en-IN", { maximumFractionDigits: v >= 1e9 ? 0 : 2 })} Cr`;
    if (v >= 1e5) return `${sign}₹${(v / 1e5).toFixed(v >= 1e7 ? 0 : 2)} L`;
    if (v >= 1e3) return `${sign}₹${(v / 1e3).toFixed(v >= 1e5 ? 0 : 1)}K`;
    return `${sign}₹${Math.round(v).toLocaleString("en-IN")}`;
  }
  return `${sign}₹${v >= 1000 ? v.toLocaleString("en-IN", { maximumFractionDigits: 0 }) : v.toFixed(v < 100 ? 2 : 0)}`;
}

export function formatIndianINR(value: number): string {
  if (!Number.isFinite(value)) return "₹0";
  const sign = value < 0 ? "−" : "";
  const v = Math.abs(value);
  if (v >= 1e7) return `${sign}₹${(v / 1e7).toLocaleString("en-IN", { maximumFractionDigits: v >= 1e10 ? 0 : 2 })} Cr`;
  if (v >= 1e5) return `${sign}₹${(v / 1e5).toFixed(2)} Lakh`;
  return `${sign}₹${Math.round(v).toLocaleString("en-IN")}`;
}

export function formatNative(value: number, currency: string): string {
  const sym = currency === "USD" ? "$" : currency === "HKD" ? "HK$" : "₹";
  return `${sym}${value >= 10000 ? value.toLocaleString("en-US", { maximumFractionDigits: 0 }) : value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatPct(value: number, digits = 2): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(digits)}%`;
}

export function formatClock(minuteOfDay: number): string {
  const m = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mm.toString().padStart(2, "0")} ${ampm}`;
}

export const START_DATE_UTC = Date.UTC(2026, 3, 6); // Monday, 6 April 2026

export function getGameDate(state: Pick<GameState, "day">): Date {
  return new Date(START_DATE_UTC + (state.day - 1) * 86400000);
}

export function getDayOfWeek(state: Pick<GameState, "day">): number {
  return getGameDate(state).getUTCDay(); // 0 Sun .. 6 Sat
}

export function getDateString(state: Pick<GameState, "day">): string {
  return getGameDate(state).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function getDayName(state: Pick<GameState, "day">): string {
  return getGameDate(state).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
}

export function isMarketHoliday(state: Pick<GameState, "day">, exchange: string): string | null {
  const d = getGameDate(state);
  const md = `${(d.getUTCMonth() + 1).toString().padStart(2, "0")}-${d.getUTCDate().toString().padStart(2, "0")}`;
  if (md === "01-01" || md === "04-03" || md === "12-25") return "Global Market Holiday";
  if (exchange === "NSE" && (md === "01-26" || md === "03-04" || md === "08-15" || md === "11-08")) return "NSE Trading Holiday";
  if ((exchange === "NYSE" || exchange.startsWith("NYSE") || exchange === "NASDAQ") && md === "05-25") return "US Memorial Day";
  return null;
}

export interface SessionInfo {
  isOpen: boolean;
  extended: boolean;
  label: string;
  holiday: string | null;
}

export function getSessionInfo(state: Pick<GameState, "day" | "minuteOfDay">, exchange: string): SessionInfo {
  const holiday = isMarketHoliday(state, exchange);
  if (holiday) return { isOpen: false, extended: false, label: holiday, holiday };
  const dow = getDayOfWeek(state);
  const weekend = dow === 0 || dow === 6;
  const m = state.minuteOfDay;
  if (exchange === "NSE") {
    if (weekend) return { isOpen: false, extended: true, label: "Weekend • Off-market simulated hours", holiday: null };
    const open = m >= 555 && m <= 930; // 9:15–15:30 IST
    return { isOpen: open, extended: !open, label: open ? "NSE Regular Session" : "NSE Extended / Off-Hours (wider spread)", holiday: null };
  }
  if (exchange === "HKEX") {
    const open = !weekend && ((m >= 555 && m <= 720) || (m >= 780 && m <= 960)); // approx local overlap simplified
    return { isOpen: open, extended: !weekend, label: open ? "HKEX Regular Session" : "HKEX Off-Hours (simulated trading with spread)", holiday: null };
  }
  // US exchanges — displayed in IST local market hours 19:00 to 01:30 (evening wrap past midnight)
  const usOpen = (!weekend && m >= 1140) || (dow >= 2 && dow <= 6 && m <= 90);
  return { isOpen: usOpen, extended: true, label: usOpen ? "US Regular Session (IST)" : "US Pre/Post-Market (wider spread)", holiday: null };
}

export function getPlayerStyleScore(state: GameState): { score: number; tags: string[]; dressLabel: string } {
  const itemMap = Object.fromEntries(FASHION_ITEMS.map((i) => [i.id, i]));
  let score = 10;
  const styleCounts: Record<string, number> = {};
  for (const id of Object.values(state.equipped)) {
    const item = itemMap[id];
    if (!item) continue;
    if (!state.wardrobe.some((w) => w.itemId === item.id && w.delivered)) continue;
    score += item.prestige * 0.32;
    for (const s of item.styles) styleCounts[s] = (styleCounts[s] || 0) + item.prestige / 20;
  }
  const tags = Object.entries(styleCounts).sort((a, b) => b[1] - a[1]).map(([k]) => k).slice(0, 3);
  const dressLabel = tags.includes("Luxury") ? "Luxury / Black Tie" : tags.includes("Formal") ? "Formal / Business" : tags.includes("Business") ? "Business Smart" : "Casual / Street";
  return { score: Math.min(100, Math.round(score)), tags, dressLabel };
}

export function computeMaxGarageSlots(state: GameState): number {
  const current = PROPERTIES.find((p) => p.id === state.homePropertyId)?.parking ?? 0;
  const bonus = state.homeUpgrades.some((u) => u.id === "up-garage-studio") ? 4 : 0;
  return Math.max(1, current + state.garageExpansion + bonus + (state.ownedProperties.filter((p) => p.mode === "BUY").length * 1));
}

export function estimateOrderCharges(grossInr: number, assetType: AssetType, exchange: string, extended: boolean): { totalFee: number; brokerage: number; taxesAndCharges: number; spreadNote: string } {
  if (exchange === "FOREX") {
    const totalFee = grossInr * 0.0002;
    return { totalFee, brokerage: totalFee, taxesAndCharges: 0, spreadNote: "Small currency spread" };
  }
  const baseFeeRate = assetType === "CRYPTO" ? 0.002 : exchange === "NSE" ? 0.0005 : 0.0009;
  const brokerage = Math.min(assetType === "CRYPTO" ? grossInr * baseFeeRate : 20, grossInr * 0.0003) + grossInr * (assetType === "CRYPTO" ? baseFeeRate - 0.0002 : 0);
  const taxesAndCharges = assetType === "CRYPTO" ? grossInr * 0.0005 : grossInr * (exchange === "NSE" ? 0.00042 : 0.0002); // STT, exchange txn, GST, stamp
  const slippageSpreadPct = assetType === "CRYPTO" ? 0.0008 : exchange === "NSE" ? 0.0006 : 0.0009;
  const spreadCost = grossInr * (extended ? slippageSpreadPct * 3 : slippageSpreadPct);
  const totalFee = brokerage + taxesAndCharges + spreadCost;
  return {
    totalFee,
    brokerage,
    taxesAndCharges,
    spreadNote: extended ? "Extended-hours spread + slippage included (3× normal)" : "Includes exchange charges, taxes & simulated spread",
  };
}

export const REGIME_COLORS: Record<MarketRegime, string> = {
  "Bull Market": "#12d992",
  "Sideways Market": "#94a3b8",
  "Bear Market": "#ff5a72",
  "High Volatility": "#f4b844",
  "Market Crash": "#ef4444",
};

export const REFERENCE_USD = INITIAL_USD_INR;

/** Everything trading has earned or lost: sales, dividends and what is still held. */
export function getTradeIncome(state: GameState): number {
  const open = getPositionsList(state).reduce((t, p) => t + p.pnlInr, 0);
  return state.realizedPnl + state.dividendsReceivedTotal + open;
}

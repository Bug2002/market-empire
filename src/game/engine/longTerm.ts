import type { AssetType, GameState } from "../types";
import { formatINR, getPositionKey, getQuoteInr } from "../utils";
import { pushNotification } from "./core";
import { executeTrade } from "./market";

type Res = { ok: boolean; message: string };
export const MIN_LONG_TERM = 5000;

/** Steady companies, the two largest coins and the dollar. */
const BASKET: { assetType: AssetType; symbol: string; share: number }[] = [
  { assetType: "STOCK", symbol: "HDFCBANK", share: 0.2 },
  { assetType: "STOCK", symbol: "RELIANCE", share: 0.2 },
  { assetType: "STOCK", symbol: "ITC", share: 0.15 },
  { assetType: "CRYPTO", symbol: "USDINR", share: 0.15 },
  { assetType: "CRYPTO", symbol: "ETH", share: 0.1 },
  { assetType: "CRYPTO", symbol: "BTC", share: 0.2 },
];

export function longTermStats(s: GameState) {
  const cost = s.longTerm.holdings.reduce((t, h) => t + h.cost, 0);
  const value = s.longTerm.holdings.reduce((t, h) => t + h.qty * getQuoteInr(s, h.assetType, h.symbol), 0);
  return { cost, value, profit: value - cost };
}

export function investLongTerm(s: GameState, amount: number): Res {
  if (!Number.isFinite(amount) || amount < MIN_LONG_TERM) return { ok: false, message: `Invest at least ${formatINR(MIN_LONG_TERM)}.` };
  if (amount > s.cash) return { ok: false, message: "You do not have that much cash." };
  const start = s.cash;
  let left = 0; // money a share could not use moves on to the next item
  for (const item of BASKET) {
    const budget = amount * item.share + left;
    const price = getQuoteInr(s, item.assetType, item.symbol);
    const units = budget / (price * 1.004);
    const qty = item.assetType === "STOCK" ? Math.floor(units) : Math.floor(units * 1e6) / 1e6;
    const before = s.cash;
    const bought = qty > 0 && executeTrade(s, { assetType: item.assetType, symbol: item.symbol, side: "BUY", qty, reason: "Long-term" }).ok;
    left = budget - (before - s.cash);
    if (!bought) continue;
    const held = s.longTerm.holdings.find((h) => h.symbol === item.symbol);
    if (held) {
      held.qty += qty;
      held.cost += before - s.cash;
    } else s.longTerm.holdings.push({ assetType: item.assetType, symbol: item.symbol, qty, cost: before - s.cash });
  }
  if (s.cash === start) return { ok: false, message: "Nothing could be bought right now. Try again later." };
  s.longTerm.startedDay ||= s.day;
  return { ok: true, message: `Invested ${formatINR(start - s.cash)} for the long term.` };
}

export function setMonthly(s: GameState, amount: number): Res {
  if (amount !== 0 && (!Number.isFinite(amount) || amount < MIN_LONG_TERM)) return { ok: false, message: `Use at least ${formatINR(MIN_LONG_TERM)} a month.` };
  s.longTerm.monthly = amount;
  s.longTerm.nextDay = s.day + 30;
  return { ok: true, message: amount ? `${formatINR(amount)} will be invested every 30 days.` : "Monthly investing is off." };
}

export function sellLongTerm(s: GameState): Res {
  const kept: typeof s.longTerm.holdings = [];
  const start = s.cash;
  let profit = 0;
  for (const h of s.longTerm.holdings) {
    const owned = Math.max(0, s.positions[getPositionKey(h.assetType, h.symbol)]?.qty ?? 0);
    const qty = Math.min(h.qty, owned);
    if (qty <= 0) continue;
    const before = s.cash;
    if (executeTrade(s, { assetType: h.assetType, symbol: h.symbol, side: "SELL", qty, reason: "Auto: long-term sale" }).ok) profit += s.cash - before - h.cost * (qty / h.qty);
    else kept.push(h);
  }
  s.longTerm.holdings = kept;
  s.longTerm.earned += profit;
  if (!kept.length) s.longTerm.startedDay = 0;
  if (s.cash === start) return { ok: false, message: "Nothing could be sold right now." };
  return { ok: true, message: `${profit >= 0 ? "Pure profit" : "Loss"} ${formatINR(Math.abs(profit))}. ${kept.length ? "Some markets are closed, so part of it is still held." : "Everything was sold."}` };
}

/** If the player sold some of these from My stocks, the plan follows. */
export function reconcileLongTerm(s: GameState) {
  s.longTerm.holdings = s.longTerm.holdings.filter((h) => {
    const owned = Math.max(0, s.positions[getPositionKey(h.assetType, h.symbol)]?.qty ?? 0);
    if (owned >= h.qty - 1e-6) return true;
    h.cost *= owned / h.qty;
    h.qty = owned;
    return owned > 0;
  });
}

export function dailyLongTerm(s: GameState) {
  const { monthly, nextDay } = s.longTerm;
  if (!monthly || s.day < nextDay) return;
  s.longTerm.nextDay = s.day + 30;
  const r = investLongTerm(s, monthly);
  pushNotification(s, { title: r.ok ? "Monthly investment made" : "Monthly investment skipped", body: r.message, app: "BullMitra", kind: "STOCK", targetTab: "signals" });
}

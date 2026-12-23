import type { AssetType, GameState, TradeRecord, TradeSignal } from "../types";
import { COINS, COMPANIES, CRYPTOS } from "../data/market";
import { formatClock, formatINR, getPositionKey, getQuoteInr, getSessionInfo, getDayOfWeek } from "../utils";
import { moveBank } from "./bank";
import { pushNotification, rand, uid } from "./core";
import { executeTrade, POWERS } from "./market";

export type PlanId = "basic" | "pro" | "elite";
export type Market = "stock" | "forex" | "crypto";
export interface SignalPlan {
  id: PlanId;
  name: string;
  price: number; // INR per 30 days
  daily: Record<Market, number>;
  weekend: number; // crypto signals on Saturday and Sunday
  auto: boolean;
  maxMoney: number; // most of the player's own money the app may use
  maxPower: number;
  edge: number; // chance the researched move happens; not a promise shown to the player
}

export const SIGNAL_APP = "BullMitra";
export const TRIAL_DAYS = 5;
export const SIGNAL_PLANS: SignalPlan[] = [
  { id: "basic", name: "Basic", price: 499, daily: { stock: 2, forex: 0, crypto: 2 }, weekend: 2, auto: false, maxMoney: 100000, maxPower: 2, edge: 0.7 },
  { id: "pro", name: "Pro", price: 1999, daily: { stock: 8, forex: 4, crypto: 4 }, weekend: 4, auto: true, maxMoney: 500000, maxPower: 5, edge: 0.74 },
  { id: "elite", name: "Elite", price: 14999, daily: { stock: 12, forex: 8, crypto: 8 }, weekend: 8, auto: true, maxMoney: 3000000, maxPower: 10, edge: 0.78 },
];
export const planOf = (s: GameState) => SIGNAL_PLANS.find((p) => p.id === s.signals.plan);

const POOL: Record<Market, string[]> = {
  stock: COMPANIES.filter((c) => c.exchange === "NSE").map((c) => c.symbol),
  forex: CRYPTOS.filter((c) => c.kind === "FOREX").map((c) => c.symbol),
  crypto: COINS.map((c) => c.symbol),
};
/** Trades that can run together. Each uses an equal part of the wallet. */
export const MAX_TRADES = 4;
/** Steps shown on the profit ladder. */
export const LADDER = [1000, 5000, 10000, 50000, 100000, 500000];
export const MIN_MONEY = 5000;
/** How each market is traded. `size` turns the player's money into trade size: currencies move little, so they use more. */
export const MARKETS: Record<Market, { gain: number; stop: number; size: number; first: number; step: number }> = {
  stock: { gain: 0.045, stop: 0.02, size: 1, first: 555, step: 135 }, // from the 9:15 AM opening
  forex: { gain: 0.009, stop: 0.004, size: 5, first: 960, step: 80 }, // from 4 PM
  crypto: { gain: 0.08, stop: 0.03, size: 0.7, first: 1140, step: 110 }, // from 7 PM
};
export const STOP_PCT = MARKETS.stock.stop;
export const TYPICAL_GAIN = MARKETS.stock.gain;
export const marketOf = (x: TradeSignal): Market => (x.assetType !== "CRYPTO" ? "stock" : COINS.some((c) => c.symbol === x.symbol) ? "crypto" : "forex");
export const signalPrice = (s: GameState, x: TradeSignal) => getQuoteInr(s, x.assetType ?? "STOCK", x.symbol);
const keyOf = (x: TradeSignal) => getPositionKey(x.assetType ?? "STOCK", x.symbol);
const HOLD_MINUTES = 60;
/** The first trades of the day aim higher and get more time. */
const OPENING = { gain: 0.07, stop: 0.025, hold: 240, minutes: 110 };
const DAY_END = 915; // 3:15 PM: shares are never held overnight
/** The app stops itself after losing this share of the money it was given. */
export const SAFETY_STOP = 0.3;

type Res = { ok: boolean; message: string };
const now = (s: GameState) => (s.day - 1) * 1440 + s.minuteOfDay;
const notify = (s: GameState, title: string, body: string) =>
  pushNotification(s, { title, body, app: SIGNAL_APP, kind: "STOCK", targetTab: "signals" });

/** Value of one running trade after repaying what the app lent. */
export const tradeProfit = (s: GameState, x: TradeSignal) =>
  (x.autoQty ?? 0) * signalPrice(s, x) - (x.borrowed ?? 0) - (x.autoCost ?? 0);

export function signalMoney(s: GameState) {
  const g = s.signals;
  const open = g.list.filter((x) => x.autoQty);
  const running = open.reduce((t, x) => t + tradeProfit(s, x), 0);
  const inUse = open.reduce((t, x) => t + (x.autoCost ?? 0), 0);
  const today = g.list.filter((x) => x.day === s.day && x.autoProfit !== undefined);
  return { open, inUse, running, value: g.wallet + inUse + running, income: g.autoProfit + running, todayProfit: today.reduce((t, x) => t + (x.autoProfit ?? 0), 0) + running };
}

/** Wallet money for the next trade. Income stays in the wallet, so trades grow by themselves. */
export function nextStake(s: GameState): number {
  const plan = planOf(s);
  if (!plan) return 0;
  const pot = Math.min(plan.maxMoney, s.signals.wallet + signalMoney(s).inUse);
  return Math.min(pot / MAX_TRADES, s.signals.wallet * 0.98);
}

/** Runs an order with wallet money instead of cash. */
function withWallet<T>(s: GameState, order: () => T): T {
  const cash = s.cash;
  s.cash = s.signals.wallet;
  const result = order();
  s.signals.wallet = s.cash;
  s.cash = cash;
  return result;
}

export function subscribe(s: GameState, planId: string, trial: boolean): Res {
  const plan = SIGNAL_PLANS.find((p) => p.id === planId);
  if (!plan) return { ok: false, message: "Choose a plan." };
  if (trial && (s.signals.trialUsed || plan.id !== "pro")) return { ok: false, message: "The free trial has already been used." };
  if (!trial && s.signals.plan === plan.id && !s.signals.trial) return { ok: false, message: `You already have ${plan.name}.` };
  if (!trial && s.bank < plan.price) return { ok: false, message: `${plan.name} costs ${formatINR(plan.price)}. You have ${formatINR(s.bank)} in your bank account — deposit money in your bank first.` };
  if (trial) s.signals.trialUsed = true;
  else moveBank(s, -plan.price, `${SIGNAL_APP} ${plan.name} subscription (30 days)`);
  s.signals.plan = plan.id;
  s.signals.trial = trial;
  s.signals.renews = !trial;
  s.signals.paidUntil = s.day + (trial ? TRIAL_DAYS : 30);
  s.signals.power = Math.min(s.signals.power, plan.maxPower);
  if (!plan.auto) s.signals.auto = false;
  issueSignals(s);
  return { ok: true, message: trial ? `Free trial started. It ends by itself on Day ${s.signals.paidUntil}.` : `${plan.name} is active until Day ${s.signals.paidUntil}. ${formatINR(plan.price)} deducted from your bank account.` };
}

export function cancelRenewal(s: GameState): Res {
  s.signals.renews = !s.signals.renews;
  return { ok: true, message: s.signals.renews ? "Your plan will renew." : `Cancelled. Your plan works until Day ${s.signals.paidUntil}.` };
}

function setPower(s: GameState, power: number): string | null {
  const plan = planOf(s);
  if (!plan) return "Choose a plan first.";
  if (!POWERS.includes(power) || power > plan.maxPower) return `${plan.name} allows up to ${plan.maxPower}x.`;
  s.signals.power = power;
  return null;
}

export function setAuto(s: GameState, on: boolean, power: number): Res {
  if (!on) {
    s.signals.auto = false;
    return { ok: true, message: "Auto trading is off. Running trades will still be sold by the app." };
  }
  if (!planOf(s)?.auto) return { ok: false, message: "Auto trading needs the Pro or Elite plan." };
  const error = setPower(s, power);
  if (error) return { ok: false, message: error };
  const { value } = signalMoney(s);
  if (value < MIN_MONEY) return { ok: false, message: `Add at least ${formatINR(MIN_MONEY)} to your trading wallet first.` };
  s.signals.budget = value;
  s.signals.autoStart = s.signals.autoProfit;
  s.signals.auto = true;
  for (const x of s.signals.list) if (x.status === "OPEN" && !x.autoQty) openTrade(s, x);
  return { ok: true, message: `Auto trading is on at ${power}x with ${formatINR(value)}.` };
}

export function changePower(s: GameState, power: number): Res {
  const error = setPower(s, power);
  return error ? { ok: false, message: error } : { ok: true, message: `Next trades use ${power}x.` };
}

export function setMarkets(s: GameState, market: string): Res {
  if (market !== "stock" && market !== "forex" && market !== "crypto") return { ok: false, message: "Unknown market." };
  const next = { ...s.signals.markets, [market]: !s.signals.markets[market] };
  if (!next.stock && !next.forex && !next.crypto) return { ok: false, message: "Keep at least one market on." };
  s.signals.markets = next;
  return { ok: true, message: `${market === "stock" ? "Shares" : market === "forex" ? "Forex" : "Crypto"} trading is ${next[market] ? "on" : "off"}.` };
}

export function setPayout(s: GameState, payout: string): Res {
  if (payout !== "wallet" && payout !== "bank") return { ok: false, message: "Choose where profits go." };
  s.signals.payout = payout;
  if (payout === "bank") s.signals.banked = Math.max(s.signals.banked, s.signals.autoProfit);
  return { ok: true, message: payout === "wallet" ? "Profits stay in the wallet, so trades get bigger." : "Profits will be sent to your bank." };
}

export function buySignal(s: GameState, id: string, power: number): Res {
  const x = s.signals.list.find((y) => y.id === id && y.status === "OPEN" && !y.autoQty);
  if (!x) return { ok: false, message: "This signal has ended." };
  const failed = setPower(s, power) ?? openTrade(s, x);
  return failed ? { ok: false, message: failed } : { ok: true, message: `Bought ${x.symbol}. The app will sell it for you by ${formatClock(x.endAt % 1440)}.` };
}

export function sellAllAuto(s: GameState): Res {
  s.signals.auto = false;
  const open = signalMoney(s).open;
  for (const x of open) closeTrade(s, x, "Auto: sold by you");
  return signalMoney(s).open.length
    ? { ok: false, message: "A market is closed right now. Try again when it opens." }
    : { ok: true, message: open.length ? "All trades sold into your wallet. Auto trading is off." : "Auto trading is off." };
}

/** The market that is due a new idea right now, if any. */
function dueMarket(s: GameState, plan: SignalPlan): Market | null {
  const weekend = getDayOfWeek(s) % 6 === 0;
  for (const m of ["stock", "forex", "crypto"] as const) {
    const wanted = weekend ? (m === "crypto" ? plan.weekend : 0) : plan.daily[m];
    if (!s.signals.markets[m] || !wanted) continue;
    if (m === "stock" && !getSessionInfo(s, "NSE").isOpen) continue;
    const done = s.signals.list.filter((x) => x.day === s.day && marketOf(x) === m).length;
    const { first, step } = weekend ? { first: 660, step: 210 } : MARKETS[m];
    // Ideas come in groups, so several trades run together
    const group = Math.floor(done / MAX_TRADES);
    const last = first + step * (Math.ceil(wanted / MAX_TRADES) - 1) + 45;
    if (done < wanted && s.minuteOfDay >= first + step * group && s.minuteOfDay <= last) return m;
  }
  return null;
}

function issueSignals(s: GameState) {
  for (let i = 0; i < MAX_TRADES; i++) if (!issueSignal(s)) return;
}

function issueSignal(s: GameState): boolean {
  const plan = planOf(s);
  const market = plan && dueMarket(s, plan);
  if (!plan || !market) return false;
  const assetType: AssetType = market === "stock" ? "STOCK" : "CRYPTO";
  const used = new Set(s.signals.list.filter((x) => x.day === s.day).map((x) => x.symbol));
  const free = POOL[market].filter((c) => !s.positions[getPositionKey(assetType, c)]);
  const running = new Set(s.signals.list.filter((x) => x.status === "OPEN").map((x) => x.symbol));
  const idle = free.filter((c) => !running.has(c));
  const pool = idle.some((c) => !used.has(c)) ? idle.filter((c) => !used.has(c)) : idle;
  if (!pool.length) return false;
  const symbol = pool[Math.floor(rand(s) * pool.length)];
  const opening = market === "stock" && s.minuteOfDay < 600;
  const rule = opening ? { ...MARKETS.stock, ...OPENING } : { ...MARKETS[market], hold: HOLD_MINUTES, minutes: 45 };
  const entry = getQuoteInr(s, assetType, symbol);
  const gain = rule.gain * (0.78 + rand(s) * 0.44);
  const round = (n: number) => (market === "stock" ? Math.round(n * 100) / 100 : Math.round(n * 10000) / 10000);
  // The market model adds this drift (per day) while the signal is open, so the research spotted a real move
  const perDay = (move: number) => (move / rule.minutes) * 1440;
  const x: TradeSignal = {
    id: uid("sig"), symbol, assetType, day: s.day, entry,
    target: round(entry * (1 + gain)), stop: round(entry * (1 - rule.stop)),
    endAt: Math.min(now(s) + rule.hold, market === "stock" ? (s.day - 1) * 1440 + DAY_END : Infinity),
    status: "OPEN", drift: perDay(rand(s) < plan.edge ? gain : -rule.stop),
  };
  s.signals.list.unshift(x);
  s.signals.list = s.signals.list.filter((y, i) => y.status === "OPEN" || i < 80);
  if (s.signals.auto) openTrade(s, x);
  else notify(s, `New signal: buy ${symbol}`, `Open ${SIGNAL_APP} before ${formatClock(x.endAt % 1440)} to use it.`);
  return true;
}

/** Buys with the player's stake plus what the app lends at 2x or 3x. Returns a reason when it cannot. */
function openTrade(s: GameState, x: TradeSignal): string | null {
  if (signalMoney(s).open.length >= MAX_TRADES) return `${MAX_TRADES} trades are already running. Wait for one to finish.`;
  if (s.positions[keyOf(x)]) return "You already own this share. Sell it first.";
  const price = signalPrice(s, x);
  if (price >= x.target || price <= x.stop) return "The price has already moved. Wait for the next signal.";
  const stake = nextStake(s);
  const power = s.signals.power;
  const size = stake * power * MARKETS[marketOf(x)].size;
  const lend = Math.max(1, size / stake); // the app lends whatever goes beyond the player's money
  const units = size / (price * (marketOf(x) === "crypto" ? 1.004 : 1.002));
  const qty = marketOf(x) === "stock" ? Math.floor(units) : Math.floor(units * 1e6) / 1e6;
  if (!Number.isFinite(units) || units * price < 500 || qty <= 0) return "Not enough money in your trading wallet for this trade.";
  const before = s.signals.wallet;
  const r = withWallet(s, () => executeTrade(s, { assetType: x.assetType ?? "STOCK", symbol: x.symbol, side: "BUY", qty, power: lend, fromApp: true, reason: `Auto: signal at ${power}x` }));
  if (!r.ok) return r.message;
  Object.assign(x, { autoQty: qty, borrowed: s.positions[keyOf(x)].borrowed ?? 0, power, autoCost: before - s.signals.wallet });
  return null;
}

function closeTrade(s: GameState, x: TradeSignal, reason: string): boolean {
  const before = s.signals.wallet;
  const r = withWallet(s, () => executeTrade(s, { assetType: x.assetType ?? "STOCK", symbol: x.symbol, side: "SELL", qty: x.autoQty ?? 0, reason }));
  if (!r.ok) return false;
  settle(s, x, s.signals.wallet - before);
  return true;
}

/** Records the result. `received` is what reached the player after fees, tax and the loan. */
function settle(s: GameState, x: TradeSignal, received: number) {
  const profit = received - (x.autoCost ?? 0);
  Object.assign(x, { autoProfit: profit, autoQty: 0, borrowed: 0 });
  s.signals.autoProfit += profit;
  const step = LADDER.filter((l) => l <= profit).pop() ?? 0;
  if (step > s.signals.best) notify(s, `First ${formatINR(step, true)} trade`, `You made ${formatINR(profit)} pure profit from one trade.`);
  s.signals.best = Math.max(s.signals.best, profit);
  if (s.signals.auto && s.signals.autoStart - s.signals.autoProfit > s.signals.budget * SAFETY_STOP) {
    s.signals.auto = false;
    notify(s, "Auto trading paused", `It lost more than ${SAFETY_STOP * 100}% of the money you gave it, so the safety stop turned it off.`);
  }
}

/** Notices when the player sold signal shares from My stocks. */
export function reconcileSignals(s: GameState) {
  for (const x of s.signals.list) {
    if (!x.autoQty) continue;
    const held = s.positions[keyOf(x)]?.qty ?? 0;
    if (held >= x.autoQty) continue;
    if (held > 0 && closeTradeRemainder(s, x, held)) continue;
    const sold = s.tradeHistory.find((t) => t.symbol === x.symbol && t.side === "SELL");
    settle(s, x, sold ? reached(sold) : 0);
  }
}

const reached = (t: TradeRecord) => t.gross - t.fees - t.tax - (t.repaid ?? 0);

function closeTradeRemainder(s: GameState, x: TradeSignal, held: number): boolean {
  const first = s.tradeHistory.find((t) => t.symbol === x.symbol && t.side === "SELL" && t.day >= x.day);
  const before = s.signals.wallet;
  if (!withWallet(s, () => executeTrade(s, { assetType: x.assetType ?? "STOCK", symbol: x.symbol, side: "SELL", qty: held, reason: "Auto: sold with the rest" })).ok) return true;
  settle(s, x, s.signals.wallet - before + (first ? reached(first) : 0));
  return true;
}

/** Runs with every market step. */
export function tickSignals(s: GameState) {
  for (const x of s.signals.list) {
    if (x.status !== "OPEN") continue;
    const price = signalPrice(s, x);
    const hit = price >= x.target ? "WON" : price <= x.stop ? "LOST" : now(s) >= x.endAt ? "ENDED" : null;
    if (!hit) continue;
    if (x.autoQty && !closeTrade(s, x, `Auto: ${hit === "WON" ? "target reached" : hit === "LOST" ? "stop price hit" : "time ended"}`)) continue;
    x.status = hit;
    x.resultPct = (price / x.entry - 1) * 100;
    // Quick moves fade afterwards, so signals do not push prices up for good
    s.signals.fade[x.symbol] = (s.signals.fade[x.symbol] ?? 0) + Math.log(price / x.entry);
  }
  issueSignals(s);
}

/** Extra price drift per day caused by a running signal, or by a finished one fading. */
export function signalDrift(s: GameState, symbol: string, dayFraction: number): number {
  const running = s.signals.list.find((x) => x.symbol === symbol && x.status === "OPEN");
  if (running) return running.drift;
  const fade = s.signals.fade[symbol];
  if (!fade) return 0;
  const back = fade * Math.min(1, 1.2 * dayFraction);
  s.signals.fade[symbol] = Math.abs(fade - back) < 0.0005 ? 0 : fade - back;
  return -back / dayFraction;
}

export function billSignals(s: GameState) {
  // Once a day. Only pure profit goes to the bank: after a loss, later wins refill the wallet first
  const due = Math.min(s.signals.autoProfit - s.signals.banked, s.signals.wallet);
  if (s.signals.payout === "bank" && due >= 1) {
    s.signals.wallet -= due;
    moveBank(s, due, `Profit from ${SIGNAL_APP}`);
    s.signals.banked += due;
  }
  const today = s.signals.list.filter((x) => x.day === s.day - 1 && x.autoProfit !== undefined);
  if (today.length) {
    const total = today.reduce((t, x) => t + (x.autoProfit ?? 0), 0);
    const won = today.filter((x) => (x.autoProfit ?? 0) > 0).length;
    notify(s, `Yesterday: ${total >= 0 ? "profit" : "loss"} ${formatINR(Math.abs(total))}`, `${won} of ${today.length} signal trades made money.`);
  }
  const plan = planOf(s);
  if (!plan || s.day < s.signals.paidUntil) return;
  if (s.signals.renews && s.bank >= plan.price) {
    moveBank(s, -plan.price, `${SIGNAL_APP} ${plan.name} renewal (30 days)`);
    s.signals.paidUntil = s.day + 30;
    notify(s, `${SIGNAL_APP} renewed`, `${formatINR(plan.price)} deducted from your bank account for 30 days of ${plan.name}.`);
    return;
  }
  notify(s, `${SIGNAL_APP} plan ended`, s.signals.trial ? "Your free trial is over. Choose a plan to keep getting signals." : "Choose a plan to keep getting signals.");
  s.signals.plan = null;
  s.signals.trial = false;
  s.signals.auto = false;
}

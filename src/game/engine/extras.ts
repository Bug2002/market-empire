import type { ExtrasState, GameState, SipPosition } from "../types";
import { computeNetWorth, formatINR } from "../utils";
import { moveBank, spendBank } from "./bank";
import { pushNotification, rand, uid } from "./core";
import { CA_ANNUAL_FEE, CA_NAME } from "./ca";
import { INTERNET_PLANS, PROPERTY_MAP, SOFTWARE_PLANS } from "../data/lifestyle";
import { planOf } from "./signals";

export const HEALTH_INS_MONTHLY = 1500;
export const CAR_INS_MONTHLY = 2500;
export const GST_QUARTERLY_MIN = 5000;

export function defaultExtras(): ExtrasState {
  return {
    cardUsed: 0,
    cardCashback: 0,
    healthInsurance: false,
    carInsurance: false,
    lastGstDay: 0,
    taxNotice: null,
    lastBillMonth: 0,
    challenge: {
      id: "ch-init",
      title: "Deposit ₹5,000 into Shakti Bank",
      goal: 5000,
      reward: 1500,
      startDay: 1,
      kind: "BANK_DEPOSIT",
      baseline: 0,
      claimed: false,
    },
    sips: [
      { id: "nifty", name: "Nifty 50 Index Fund", units: 0, invested: 0, nav: 100, monthly: 0 },
      { id: "midcap", name: "India Midcap Growth", units: 0, invested: 0, nav: 100, monthly: 0 },
      { id: "gold", name: "Sovereign Gold ETF", units: 0, invested: 0, nav: 100, monthly: 0 },
    ],
  };
}

// ==================== CREDIT CARD ====================

export function cardLimit(s: GameState): number {
  const nw = computeNetWorth(s);
  const base = 25000 + Math.max(0, s.creditScore - 600) * 400 + Math.max(0, nw * 0.15);
  return Math.round(Math.min(5000000, base) / 1000) * 1000;
}

export function spendCreditCard(s: GameState, amount: number, label: string): { ok: boolean; message: string } {
  const amt = Math.round(Number(amount));
  if (!Number.isFinite(amt) || amt <= 0) return { ok: false, message: "Enter a valid amount." };
  const limit = cardLimit(s);
  if (s.extras.cardUsed + amt > limit) {
    return { ok: false, message: `Credit limit exceeded (${formatINR(limit - s.extras.cardUsed)} available of ${formatINR(limit)}).` };
  }
  const cb = Math.round(amt * 0.015);
  s.extras.cardUsed += amt;
  s.extras.cardCashback += cb;
  moveBank(s, cb, `Card cashback (1.5%): ${label}`);
  return { ok: true, message: `Paid ${formatINR(amt)} on card. Earned ${formatINR(cb)} cashback into bank!` };
}

export function payCreditCardBill(s: GameState, amount: number): { ok: boolean; message: string } {
  const used = Math.round(s.extras.cardUsed);
  if (used <= 0) return { ok: false, message: "Your credit card bill is ₹0." };
  const pay = Math.min(used, Math.round(Number(amount) || used));
  if (pay <= 0) return { ok: false, message: "Enter a valid payment amount." };
  const err = spendBank(s, pay, "Shakti Credit Card bill payment");
  if (err) return { ok: false, message: err };
  s.extras.cardUsed = Math.max(0, s.extras.cardUsed - pay);
  if (s.extras.cardUsed === 0) s.creditScore = Math.min(850, s.creditScore + 5);
  return { ok: true, message: `Paid ${formatINR(pay)} credit card bill from bank.${s.extras.cardUsed === 0 ? " Credit score boosted!" : ""}` };
}

// ==================== SIP & MUTUAL FUNDS ====================

export function investFund(s: GameState, fundId: string, amount: number, isSip = false): { ok: boolean; message: string } {
  const fund = s.extras.sips.find((f) => f.id === fundId);
  if (!fund) return { ok: false, message: "Fund not found." };
  const amt = Math.round(Number(amount));
  if (!Number.isFinite(amt) || amt < 500) return { ok: false, message: "Minimum mutual fund investment is ₹500." };
  const err = spendBank(s, amt, `${isSip ? "SIP" : "Mutual Fund"}: ${fund.name}`);
  if (err) return { ok: false, message: err };
  fund.units += amt / fund.nav;
  fund.invested += amt;
  return { ok: true, message: `Invested ${formatINR(amt)} in ${fund.name} from bank (NAV ₹${fund.nav.toFixed(2)}).` };
}

export function setSip(s: GameState, fundId: string, monthly: number): { ok: boolean; message: string } {
  const fund = s.extras.sips.find((f) => f.id === fundId);
  if (!fund) return { ok: false, message: "Fund not found." };
  const amt = Math.round(Number(monthly) || 0);
  if (amt !== 0 && amt < 500) return { ok: false, message: "Minimum monthly SIP is ₹500 (or 0 to stop)." };
  fund.monthly = amt;
  return { ok: true, message: amt > 0 ? `SIP set: ${formatINR(amt)}/month in ${fund.name} (auto-debited from bank).` : `Stopped SIP for ${fund.name}.` };
}

export function redeemFund(s: GameState, fundId: string): { ok: boolean; message: string } {
  const fund = s.extras.sips.find((f) => f.id === fundId);
  if (!fund || fund.units <= 0.0001) return { ok: false, message: "No units to redeem in this fund." };
  const val = Math.round(fund.units * fund.nav);
  const gain = val - fund.invested;
  fund.units = 0;
  fund.invested = 0;
  moveBank(s, val, `Redeemed ${fund.name}`);
  return { ok: true, message: `Redeemed ${formatINR(val)} to Shakti Bank (${gain >= 0 ? "profit" : "loss"} ${formatINR(Math.abs(gain))}).` };
}

// ==================== INSURANCE ====================

export function toggleInsurance(s: GameState, kind: "health" | "car"): { ok: boolean; message: string } {
  if (kind === "health") {
    if (!s.extras.healthInsurance) {
      const err = spendBank(s, HEALTH_INS_MONTHLY, "Health insurance first month");
      if (err) return { ok: false, message: err };
      s.extras.healthInsurance = true;
      return { ok: true, message: `Health insurance active (${formatINR(HEALTH_INS_MONTHLY)}/mo from bank).` };
    }
    s.extras.healthInsurance = false;
    return { ok: true, message: "Health insurance cancelled." };
  }
  if (!s.extras.carInsurance) {
    const err = spendBank(s, CAR_INS_MONTHLY, "Car insurance first month");
    if (err) return { ok: false, message: err };
    s.extras.carInsurance = true;
    return { ok: true, message: `Car insurance active (${formatINR(CAR_INS_MONTHLY)}/mo from bank).` };
  }
  s.extras.carInsurance = false;
  return { ok: true, message: "Car insurance cancelled." };
}

// ==================== GST & TAX NOTICES ====================

export function fileBusinessGst(s: GameState): { ok: boolean; message: string } {
  if (s.businesses.length === 0) return { ok: false, message: "Register a company first to file GST." };
  const rev = s.businesses.reduce((t, b) => t + Math.max(0, b.monthlyRevenue), 0);
  const rawGst = Math.max(GST_QUARTERLY_MIN, Math.round(rev * 0.08));
  const gst = s.ca.hired ? Math.round(rawGst * 0.85) : rawGst;
  const err = spendBank(s, gst, `Business GST return filing${s.ca.hired ? " (via CA)" : ""}`);
  if (err) return { ok: false, message: err };
  s.extras.lastGstDay = s.day;
  s.reputation = Math.min(1000, s.reputation + 6);
  s.creditScore = Math.min(850, s.creditScore + 3);
  return { ok: true, message: `GST filed! Paid ${formatINR(gst)} from bank${s.ca.hired ? " (CA saved 15%)" : ""}.` };
}

export function settleTaxNotice(s: GameState): { ok: boolean; message: string } {
  const notice = s.extras.taxNotice;
  if (!notice || notice.paid) return { ok: false, message: "No active tax notice to settle." };
  const payable = s.ca.hired ? Math.round(notice.amount * 0.6) : notice.amount;
  const err = spendBank(s, payable, `Income Tax Notice settlement${s.ca.hired ? " (CA negotiated)" : ""}`);
  if (err) return { ok: false, message: err };
  notice.paid = true;
  s.extras.taxNotice = null;
  s.creditScore = Math.min(850, s.creditScore + 6);
  return { ok: true, message: `Tax notice cleared! Paid ${formatINR(payable)} from bank${s.ca.hired ? ` (CA saved ${formatINR(notice.amount - payable)})` : ""}.` };
}

// ==================== MENTOR WEEKLY CHALLENGE ====================

export function challengeProgress(s: GameState): { value: number; goal: number; done: boolean } {
  const ch = s.extras.challenge;
  if (!ch) return { value: 0, goal: 1, done: false };
  let value = 0;
  if (ch.kind === "BANK_DEPOSIT") value = Math.max(0, s.bank - ch.baseline);
  else if (ch.kind === "WORK_COUNT") value = Math.max(0, (s.progress.counts.WORK_SHIFT ?? 0) - ch.baseline);
  else if (ch.kind === "TRADE_COUNT") value = Math.max(0, s.tradeHistory.length - ch.baseline);
  else value = computeNetWorth(s);
  return { value, goal: ch.goal, done: value >= ch.goal };
}

export function claimChallenge(s: GameState): { ok: boolean; message: string } {
  const ch = s.extras.challenge;
  if (!ch || ch.claimed) return { ok: false, message: "No active challenge to claim." };
  const prog = challengeProgress(s);
  if (!prog.done) return { ok: false, message: "Complete the challenge goal first!" };
  moveBank(s, ch.reward, `Mentor challenge reward: ${ch.title}`);
  s.reputation = Math.min(1000, s.reputation + 5);
  // Rotate to next weekly challenge
  const pool: { title: string; kind: typeof ch.kind; goal: number; reward: number; baseline: number }[] = [
    { title: "Work 2 shifts", kind: "WORK_COUNT", goal: 2, reward: 2000, baseline: s.progress.counts.WORK_SHIFT ?? 0 },
    { title: "Complete 2 market trades", kind: "TRADE_COUNT", goal: 2, reward: 3000, baseline: s.tradeHistory.length },
    { title: "Add ₹10,000 more to Shakti Bank", kind: "BANK_DEPOSIT", goal: 10000, reward: 2500, baseline: s.bank },
  ];
  const pick = pool[s.day % pool.length];
  s.extras.challenge = { id: uid("ch"), startDay: s.day, claimed: false, ...pick };
  return { ok: true, message: `Claimed ${formatINR(ch.reward)} into Shakti Bank! New mentor challenge unlocked.` };
}

// ==================== SUBSCRIPTION MANAGER & ACHIEVEMENTS ====================

export interface RecurringBill {
  label: string;
  monthly: number;
  source: "Bank" | "Cash";
  cancelAction?: { type: string; extra?: Record<string, unknown> };
}

export function getRecurringBills(s: GameState): { totalMonthly: number; bills: RecurringBill[] } {
  const bills: RecurringBill[] = [];
  const p = planOf(s);
  if (p) bills.push({ label: `BullMitra ${p.name}`, monthly: p.price, source: "Bank", cancelAction: { type: "SIGNALS_RENEWAL" } });
  const inet = INTERNET_PLANS.find((x) => x.id === s.internetPlan);
  if (inet) bills.push({ label: `Internet: ${inet.name}`, monthly: inet.monthly, source: "Cash" });
  const soft = SOFTWARE_PLANS.find((x) => x.id === s.tradingSoftware);
  if (soft && soft.monthly > 0) bills.push({ label: `Software: ${soft.name}`, monthly: soft.monthly, source: "Cash" });
  if (s.ca.hired) bills.push({ label: CA_NAME, monthly: Math.round(CA_ANNUAL_FEE / 12), source: "Bank", cancelAction: { type: "CA_FIRE" } });
  if (s.extras.healthInsurance) bills.push({ label: "Health Insurance", monthly: HEALTH_INS_MONTHLY, source: "Bank", cancelAction: { type: "INSURANCE_TOGGLE", extra: { kind: "health" } } });
  if (s.extras.carInsurance) bills.push({ label: "Car Insurance", monthly: CAR_INS_MONTHLY, source: "Bank", cancelAction: { type: "INSURANCE_TOGGLE", extra: { kind: "car" } } });
  for (const sip of s.extras.sips) {
    if (sip.monthly > 0) bills.push({ label: `SIP: ${sip.name}`, monthly: sip.monthly, source: "Bank", cancelAction: { type: "SIP_STOP", extra: { fundId: sip.id } } });
  }
  const home = PROPERTY_MAP[s.homePropertyId];
  const ownHome = s.ownedProperties.some((x) => x.id === s.homePropertyId && x.mode === "BUY");
  if (home && !ownHome && home.rentMonthly > 0) bills.push({ label: `Rent: ${home.name}`, monthly: home.rentMonthly, source: "Cash" });
  for (const l of s.bankLoans) bills.push({ label: "Personal Loan EMI", monthly: l.emiMonthly, source: "Bank" });
  for (const op of s.ownedProperties) {
    if (op.loanPrincipal > 0 && op.emiMonthly > 0) bills.push({ label: `Home Loan EMI (${PROPERTY_MAP[op.id]?.name || op.id})`, monthly: op.emiMonthly, source: "Bank" });
  }
  return { totalMonthly: bills.reduce((t, b) => t + b.monthly, 0), bills };
}

export function getTrophies(s: GameState) {
  const nw = computeNetWorth(s);
  return [
    { id: "first-lakh", title: "First Lakh", desc: "Reach ₹1L net worth", done: nw >= 100000 },
    { id: "tax-clean", title: "Clean Taxpayer", desc: "File your first ITR", done: s.ca.taxHistory.length > 0 },
    { id: "insured", title: "Protected", desc: "Activate health or car insurance", done: s.extras.healthInsurance || s.extras.carInsurance },
    { id: "sip-starter", title: "Long-Term Saver", desc: "Start any monthly SIP", done: s.extras.sips.some((f) => f.monthly > 0 || f.invested > 0) },
    { id: "debt-free-home", title: "Homeowner", desc: "Own any property outright", done: s.ownedProperties.some((p) => p.mode === "BUY" && p.loanPrincipal === 0) },
    { id: "founder", title: "Company Founder", desc: "Register your own company", done: s.businesses.length > 0 },
    { id: "crore", title: "Crorepati", desc: "Reach ₹1 Cr net worth", done: nw >= 10000000 },
    { id: "billion", title: "₹100 Cr Club", desc: "Reach ₹100 Cr net worth", done: nw >= 1000000000 },
  ];
}

// ==================== DAILY TICK ====================

export function dailyExtrasTick(s: GameState) {
  // Update mutual fund NAVs daily
  const regMult = s.regime === "Bull Market" ? 0.0009 : s.regime === "Bear Market" ? -0.0005 : s.regime === "Market Crash" ? -0.004 : 0.00035;
  for (const f of s.extras.sips as SipPosition[]) {
    const vol = f.id === "midcap" ? 0.011 : f.id === "nifty" ? 0.007 : 0.005;
    const drift = f.id === "gold" ? 0.0003 : regMult * (f.id === "midcap" ? 1.3 : 1);
    const move = drift + (rand(s) - 0.49) * vol;
    f.nav = Math.max(20, Math.round(f.nav * (1 + move) * 100) / 100);
  }

  // Monthly cycle (every 30 days)
  const month = Math.floor(s.day / 30);
  if (month > s.extras.lastBillMonth) {
    s.extras.lastBillMonth = month;
    if (s.extras.healthInsurance && s.bank >= HEALTH_INS_MONTHLY) {
      moveBank(s, -HEALTH_INS_MONTHLY, "Health insurance premium");
    }
    if (s.extras.carInsurance && s.bank >= CAR_INS_MONTHLY) {
      moveBank(s, -CAR_INS_MONTHLY, "Car insurance premium");
    }
    for (const f of s.extras.sips) {
      if (f.monthly > 0 && s.bank >= f.monthly) {
        moveBank(s, -f.monthly, `Monthly SIP: ${f.name}`);
        f.units += f.monthly / f.nav;
        f.invested += f.monthly;
      }
    }
  }

  // Rare surprise medical bill (prevented by health insurance!)
  if (s.day > 15 && rand(s) < 0.008) {
    const bill = 4500 + Math.round(rand(s) * 8000);
    if (s.extras.healthInsurance) {
      pushNotification(s, { title: "Health Claim Covered", body: `Insurance covered a ${formatINR(bill)} clinic bill — you paid ₹0!`, app: "Shakti Bank", kind: "BANKING", targetTab: "banking" });
    } else if (s.cash >= bill) {
      s.cash -= bill;
      pushNotification(s, { title: "Unexpected Clinic Bill", body: `Paid ${formatINR(bill)} cash for medical care. Health insurance in Banking prevents this.`, app: "Shakti Bank", kind: "BANKING", targetTab: "banking" });
    }
  }

  // Tax notice if high net worth & overdue ITR
  if (!s.extras.taxNotice && s.day - s.ca.lastFiledDay > 365 && computeNetWorth(s) > 300000 && rand(s) < 0.03) {
    const amt = Math.round(Math.max(8000, (s.realizedPnl + s.dividendsReceivedTotal) * 0.08));
    s.extras.taxNotice = { id: uid("taxn"), day: s.day, amount: amt, reason: "Unfiled annual ITR scrutiny", paid: false };
    pushNotification(s, { title: "Income Tax Notice", body: `Demand of ${formatINR(amt)} issued. Open Banking → CA & Tax to settle (CA cuts it by 40%).`, app: "Tax & CA", kind: "BANKING", targetTab: "banking" });
  }
}

import type { GameState } from "../types";
import { computeNetWorth, formatINR } from "../utils";
import { moveBank } from "./bank";
import { pushNotification } from "./core";

export const CA_NAME = "CA Mehta & Associates";
export const CA_ANNUAL_FEE = 12000;
export const TAX_FILING_CYCLE_DAYS = 365;

export interface TaxSummary {
  year: number;
  estimatedIncome: number;
  baseTax: number;
  deductionSaved: number;
  taxPayable: number;
  caFee: number;
  totalDue: number;
  overdue: boolean;
  daysSinceLastFiling: number;
}

export function estimateTaxSummary(s: GameState): TaxSummary {
  const year = Math.max(1, Math.floor((s.day - 1) / TAX_FILING_CYCLE_DAYS) + 1);
  const daysSince = s.day - (s.ca.lastFiledDay || 0);
  const businessIncome = s.businesses.reduce((sum, b) => sum + Math.max(0, b.lastMonthProfit * 6), 0);
  const rawIncome = Math.max(0, s.realizedPnl + s.dividendsReceivedTotal + businessIncome);
  // Simplified Indian-style progressive estimate above ₹3L exemption
  const taxable = Math.max(0, rawIncome - 300000);
  let baseTax = 0;
  if (taxable > 1200000) baseTax = (taxable - 1200000) * 0.25 + 150000;
  else if (taxable > 600000) baseTax = (taxable - 600000) * 0.15 + 60000;
  else baseTax = taxable * 0.1;

  // Subtract already-deducted TDS/capital gains taxes so player isn't double taxed heavily
  const netBase = Math.max(0, Math.round(baseTax - s.taxesPaidTotal * 0.5));
  const charityBreak = Math.round((s.thrills?.charityTotal ?? 0) * 0.15);
  const deductionSaved = Math.min(netBase, (s.ca.hired ? Math.round(netBase * 0.22) : 0) + charityBreak);
  const taxPayable = Math.max(0, netBase - deductionSaved);
  const caFee = s.ca.hired ? 0 : 0; // annual retainer paid separately when hiring
  return {
    year,
    estimatedIncome: Math.round(rawIncome),
    baseTax: netBase,
    deductionSaved,
    taxPayable,
    caFee,
    totalDue: taxPayable + caFee,
    overdue: daysSince >= TAX_FILING_CYCLE_DAYS,
    daysSinceLastFiling: daysSince,
  };
}

export function hireCa(s: GameState): { ok: boolean; message: string } {
  if (s.ca.hired) return { ok: false, message: `${s.ca.name} is already hired.` };
  if (s.bank < CA_ANNUAL_FEE) {
    return {
      ok: false,
      message: `Annual CA retainer is ${formatINR(CA_ANNUAL_FEE)}. You have ${formatINR(s.bank)} in your bank account — deposit money first.`,
    };
  }
  moveBank(s, -CA_ANNUAL_FEE, `${CA_NAME} annual retainer`);
  s.ca.hired = true;
  s.ca.feeAnnual = CA_ANNUAL_FEE;
  s.creditScore = Math.min(850, s.creditScore + 5);
  pushNotification(s, {
    title: "CA Hired",
    body: `${CA_NAME} is now managing your tax filings and deductions (~22% legal tax savings on ITR).`,
    app: "Shakti Bank",
    kind: "BANKING",
    targetTab: "banking",
  });
  return {
    ok: true,
    message: `Hired ${CA_NAME} (${formatINR(CA_ANNUAL_FEE)}/year deducted from bank). Tax deductions are now active.`,
  };
}

export function fireCa(s: GameState): { ok: boolean; message: string } {
  if (!s.ca.hired) return { ok: false, message: "No CA is currently hired." };
  s.ca.hired = false;
  return { ok: true, message: `Ended your retainer with ${s.ca.name}. You can still file taxes manually.` };
}

export function fileTaxReturn(s: GameState): { ok: boolean; message: string } {
  const summary = estimateTaxSummary(s);
  if (s.ca.taxHistory.some((f) => f.year === summary.year)) {
    return { ok: false, message: `ITR for Year ${summary.year} is already filed.` };
  }
  if (summary.totalDue > 0 && s.bank < summary.totalDue) {
    return {
      ok: false,
      message: `Tax payable is ${formatINR(summary.totalDue)}. You have ${formatINR(s.bank)} in your bank account — deposit funds in your bank first.`,
    };
  }
  if (summary.totalDue > 0) {
    moveBank(s, -summary.totalDue, `Income Tax Return (ITR Year ${summary.year})${s.ca.hired ? " via CA" : ""}`);
  }
  s.ca.lastFiledDay = s.day;
  s.ca.taxHistory.unshift({
    year: summary.year,
    day: s.day,
    income: summary.estimatedIncome,
    taxPaid: summary.taxPayable,
    caFee: s.ca.hired ? s.ca.feeAnnual : 0,
    deductionSaved: summary.deductionSaved,
    withCa: s.ca.hired,
  });
  s.ca.taxHistory = s.ca.taxHistory.slice(0, 20);
  s.creditScore = Math.min(850, s.creditScore + (s.ca.hired ? 10 : 6));
  s.reputation = Math.min(1000, s.reputation + (s.ca.hired ? 5 : 2));
  pushNotification(s, {
    title: `ITR Year ${summary.year} Filed`,
    body: summary.taxPayable > 0
      ? `Paid ${formatINR(summary.taxPayable)} from bank${summary.deductionSaved > 0 ? ` (CA saved ${formatINR(summary.deductionSaved)})` : ""}. Credit score boosted.`
      : "Nil return filed successfully. Compliance record clean.",
    app: "Tax & CA",
    kind: "BANKING",
    targetTab: "banking",
  });
  return {
    ok: true,
    message: summary.taxPayable > 0
      ? `ITR Year ${summary.year} filed! Paid ${formatINR(summary.taxPayable)} from bank${summary.deductionSaved > 0 ? ` (saved ${formatINR(summary.deductionSaved)} via CA)` : ""}.`
      : `ITR Year ${summary.year} filed (₹0 tax due). Clean compliance record!`,
  };
}

export function dailyCaCheck(s: GameState) {
  const daysSince = s.day - (s.ca.lastFiledDay || 0);
  if (daysSince > 0 && daysSince % TAX_FILING_CYCLE_DAYS === 0) {
    const nw = computeNetWorth(s);
    if (nw >= 50000) {
      pushNotification(s, {
        title: "Annual Tax Filing (ITR) Due",
        body: s.ca.hired
          ? `${CA_NAME} has prepared your annual ITR. Open Banking to review and file from your bank account.`
          : "Your annual Income Tax Return is due. Open Banking to file manually or hire a CA to save on taxes.",
        app: "Tax & CA",
        kind: "BANKING",
        targetTab: "banking",
      });
    }
  }
}

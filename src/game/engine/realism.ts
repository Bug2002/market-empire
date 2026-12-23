import type { GameState } from "../types";
import { computeNetWorth, formatINR, getGameDate } from "../utils";
import { cardLimit } from "./extras";
import { moveBank } from "./bank";
import { pushNotification, uid } from "./core";
import { JOB_ROLES } from "../data/lifestyle";

export interface WeatherInfo {
  tempC: number;
  label: string;
  season: "Summer" | "Monsoon" | "Winter" | "Spring";
}

export function getWeather(s: GameState): WeatherInfo {
  const month = getGameDate(s).getUTCMonth(); // 0=Jan .. 11=Dec
  const hour = s.minuteOfDay / 60;
  const diurnal = Math.round(Math.sin(((hour - 8) / 24) * Math.PI * 2) * 4);
  if (month >= 3 && month <= 5) return { tempC: 37 + diurnal, label: "Summer Heat", season: "Summer" };
  if (month >= 6 && month <= 8) return { tempC: 28 + diurnal, label: "Monsoon Rain", season: "Monsoon" };
  if (month >= 10 || month <= 1) return { tempC: 21 + diurnal, label: "Pleasant Winter", season: "Winter" };
  return { tempC: 31 + diurnal, label: "Mild Spring", season: "Spring" };
}

export function getInflationMultiplier(s: GameState): number {
  const years = Math.max(0, (s.day - 1) / 365);
  return Number(Math.pow(1.05, years).toFixed(3));
}

export interface CreditBreakdown {
  score: number;
  tier: "Excellent" | "Good" | "Fair" | "Building";
  utilizationPct: number;
  paymentHistory: string;
  taxStatus: string;
  tip: string;
}

export function getCreditBreakdown(s: GameState): CreditBreakdown {
  const limit = Math.max(1, cardLimit(s));
  const used = s.extras?.cardUsed ?? 0;
  const utilizationPct = Math.round((used / limit) * 100);
  const taxFiled = (s.ca?.taxHistory?.length ?? 0) > 0;
  const score = s.creditScore;
  const tier = score >= 780 ? "Excellent" : score >= 720 ? "Good" : score >= 650 ? "Fair" : "Building";
  const tip =
    utilizationPct > 30
      ? "Pay down your Shakti Credit Card below 30% utilization to boost your score."
      : !taxFiled
        ? "File your annual ITR in Tax & CA to raise your credit profile."
        : score < 800
          ? "Keep paying EMIs on time and keep card usage low to hit 800+."
          : "Top-tier credit! You qualify for the lowest loan interest rates.";
  return {
    score,
    tier,
    utilizationPct,
    paymentHistory: s.bankLoans.length === 0 ? "100% On-time" : "Active EMIs",
    taxStatus: taxFiled ? "Compliant" : "Pending ITR",
    tip,
  };
}

export function dailyRealismTick(s: GameState) {
  // Subtle seasonal weather comfort effect
  const w = getWeather(s);
  const hasAcUpgrade = s.homeUpgrades.some((u) => u.propertyId === s.homePropertyId);
  if (w.season === "Summer" && w.tempC >= 40 && !hasAcUpgrade) {
    s.energy = Math.max(5, s.energy - 2);
  }

  // Monthly itemized Salary Slip in Mail + small performance bonus to Shakti Bank
  if (s.day > 1 && s.day % 30 === 0) {
    const job = JOB_ROLES.find((j) => j.id === s.jobId);
    if (job && job.salaryMonthly > 0) {
      const gross = job.salaryMonthly;
      const basic = Math.round(gross * 0.5);
      const hra = Math.round(gross * 0.3);
      const epf = Math.round(basic * 0.12);
      const tds = Math.round(gross * 0.05);
      const bonus = Math.round(gross * 0.1);
      const net = gross - epf - tds + bonus;
      moveBank(s, bonus, `Monthly job bonus (${job.title})`);
      s.emails.unshift({
        id: uid("eml"),
        day: s.day,
        from: "Payroll • Employer HR",
        subject: `Salary Slip — Month ${Math.floor(s.day / 30)} (${job.title})`,
        tag: "BANK",
        read: false,
        body: `Monthly Earnings Statement (Simulated)\n\n• Basic Salary: ${formatINR(basic)}\n• HRA: ${formatINR(hra)}\n• Other Allowance: ${formatINR(gross - basic - hra)}\n• Performance Bonus (credited to Shakti Bank): ${formatINR(bonus)}\n• EPF Deduction: −${formatINR(epf)}\n• TDS Deduction: −${formatINR(tds)}\n\nNet Monthly Reference: ${formatINR(net)}\nInflation Index: ${getInflationMultiplier(s).toFixed(2)}×`,
      });
      pushNotification(s, {
        title: `Salary Slip & Bonus`,
        body: `Bonus ${formatINR(bonus)} credited to Shakti Bank. Check Mail for your monthly slip.`,
        app: "Mail",
        kind: "BANKING",
        targetTab: "banking",
      });
    }
  }

  // Keep calendar festival marker fresh once a year
  if (s.day % 365 === 1 && s.day > 1) {
    const nw = computeNetWorth(s);
    pushNotification(s, {
      title: `New Financial Year Started`,
      body: `Inflation index now ${getInflationMultiplier(s).toFixed(2)}×. Net worth: ${formatINR(nw, true)}.`,
      app: "Market Empire",
      kind: "SYSTEM",
      targetTab: "banking",
    });
  }
}

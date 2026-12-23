import type { GameState, StolenFile } from "../types";
import { formatINR } from "../utils";
import { transfer } from "./bank";
import { pushNotification, rand, uid } from "./core";

/**
 * A crime story line. Every target is invented and "hacking" is a number puzzle:
 * nothing here describes how real systems are attacked.
 */
export interface Target {
  id: string;
  name: string;
  kind: "Phone" | "Computer" | "Server";
  about: string;
  level: number;
  range: number; // the code is between 1 and this number
  tries: number;
  heat: number;
  money: [number, number]; // coins taken straight away
  files: { name: string; power: [number, number] }[];
}

export const TARGETS: Target[] = [
  { id: "scammer", name: "Loan scammer's phone", kind: "Phone", about: "He cheats old people. Nobody will miss his money.", level: 1, range: 30, tries: 5, heat: 5, money: [2000, 8000], files: [{ name: "Contact list", power: [5, 15] }] },
  { id: "broker", name: "Crooked broker's laptop", kind: "Computer", about: "He sells fake share tips.", level: 1, range: 60, tries: 6, heat: 8, money: [5000, 20000], files: [{ name: "Secret stock report", power: [15, 30] }] },
  { id: "zentra", name: "Zentra Foods server", kind: "Server", about: "A snack company with a famous secret recipe.", level: 2, range: 100, tries: 7, heat: 12, money: [10000, 40000], files: [{ name: "Secret recipe", power: [25, 45] }, { name: "Sales report", power: [15, 30] }] },
  { id: "whale", name: "Crypto trader's computer", kind: "Computer", about: "He shows off his coins online every day.", level: 3, range: 150, tries: 7, heat: 14, money: [80000, 300000], files: [{ name: "Wallet address list", power: [35, 55] }] },
  { id: "orbix", name: "Orbix Motors design server", kind: "Server", about: "Plans for an electric car nobody has seen.", level: 4, range: 250, tries: 8, heat: 18, money: [50000, 150000], files: [{ name: "Battery formula", power: [50, 72] }, { name: "Car design plans", power: [40, 60] }] },
  { id: "vault", name: "Vaultline crypto exchange", kind: "Server", about: "Millions of coins behind one bad lock.", level: 5, range: 400, tries: 8, heat: 24, money: [500000, 2500000], files: [{ name: "Wallet address list", power: [60, 80] }] },
  { id: "helio", name: "Helio Pharma lab", kind: "Server", about: "A medicine formula worth a fortune.", level: 6, range: 600, tries: 9, heat: 28, money: [200000, 800000], files: [{ name: "Medicine formula", power: [80, 100] }, { name: "Unreleased results", power: [55, 75] }] },
];

export const DARK_FEE = 0.05;
const TOOL_PRICES = [15000, 60000, 250000, 1000000];
export const MAX_TOOLS = TOOL_PRICES.length;
export const LAWYER_PRICE = 25000;

type Res = { ok: boolean; message: string };
export const hackLevel = (s: GameState) => 1 + Math.min(5, Math.floor(s.hack.wins / 3));
export const toolPrice = (s: GameState) => TOOL_PRICES[s.hack.tools];
/** What buyers think a file is worth: strong documents are worth far more than weak ones. */
export const fairPrice = (power: number) => Math.round((Math.pow(power, 2.6) * 7) / 100) * 100;
/** Chance per hour that a listed file sells. */
export const saleChance = (f: StolenFile, price: number) => {
  const ratio = price / fairPrice(f.power);
  return ratio > 3 ? 0 : Math.min(0.6, 0.3 / Math.pow(Math.max(0.3, ratio), 2.5));
};
const addHeat = (s: GameState, by: number) => { s.hack.heat = Math.max(0, Math.min(100, s.hack.heat + by)); };
const note = (s: GameState, title: string, body: string) => pushNotification(s, { title, body, app: "Dark Web", kind: "SYSTEM", targetTab: "hacking" });

export function startHack(s: GameState, id: string): Res {
  const t = TARGETS.find((x) => x.id === id);
  if (!t) return { ok: false, message: "Target not found." };
  if (s.hack.job) return { ok: false, message: "Finish the job you started first." };
  if (hackLevel(s) < t.level) return { ok: false, message: `You need hacker level ${t.level}.` };
  if (s.energy < 10) return { ok: false, message: "You are too tired. Sleep first." };
  if ((s.hack.ready[id] ?? 0) > s.day) return { ok: false, message: `They are watching closely. Try again on Day ${s.hack.ready[id]}.` };
  s.energy -= 10;
  s.hack.job = { target: id, code: 1 + Math.floor(rand(s) * t.range), low: 1, high: t.range, tries: t.tries + s.hack.tools };
  return { ok: true, message: "" };
}

export function guessCode(s: GameState, guess: number): Res {
  const job = s.hack.job;
  const t = TARGETS.find((x) => x.id === job?.target);
  if (!job || !t) return { ok: false, message: "No job is running." };
  if (!Number.isInteger(guess) || guess < job.low || guess > job.high) return { ok: false, message: `Enter a number from ${job.low} to ${job.high}.` };
  job.tries -= 1;
  if (guess !== job.code) {
    if (guess < job.code) job.low = guess + 1;
    else job.high = guess - 1;
    if (job.tries > 0) return { ok: true, message: "" };
    s.hack.job = null;
    s.hack.last = { target: t.name, won: false, coins: 0, files: [] };
    s.hack.ready[t.id] = s.day + 2;
    addHeat(s, t.heat * 1.5);
    return { ok: false, message: "" };
  }
  const between = ([a, b]: [number, number]) => a + rand(s) * (b - a);
  const coins = Math.round(between(t.money) / 100) * 100;
  const files: StolenFile[] = t.files.map((f) => ({ id: uid("file"), name: f.name, from: t.name, power: Math.round(between(f.power)), price: 0 }));
  s.hack.job = null;
  s.hack.wins += 1;
  s.hack.wallet += coins;
  s.hack.files.unshift(...files);
  s.hack.ready[t.id] = s.day + 1;
  s.hack.last = { target: t.name, won: true, coins, files: files.map((f) => f.name) };
  s.skills.coding = Math.min(100, s.skills.coding + 0.5);
  addHeat(s, t.heat);
  return { ok: true, message: "" };
}

export function quitHack(s: GameState): Res {
  if (s.hack.job) addHeat(s, 3);
  s.hack.job = null;
  return { ok: true, message: "You left without a trace. Almost." };
}

export function listFile(s: GameState, id: string, price: number): Res {
  const f = s.hack.files.find((x) => x.id === id);
  if (!f) return { ok: false, message: "File not found." };
  if (price !== 0 && (!Number.isFinite(price) || price < 100)) return { ok: false, message: "Set a price of at least ₹100." };
  f.price = Math.round(price);
  if (!f.price) return { ok: true, message: `${f.name} was taken off sale.` };
  return { ok: true, message: saleChance(f, f.price) ? `${f.name} is on sale for ${formatINR(f.price)}.` : "Listed, but nobody will pay that much." };
}

export function buyTools(s: GameState): Res {
  const price = toolPrice(s);
  if (!price) return { ok: false, message: "You already have the best tools." };
  if (s.cash < price) return { ok: false, message: `Better tools cost ${formatINR(price)} in cash.` };
  s.cash -= price;
  s.hack.tools += 1;
  return { ok: true, message: "Better tools bought. You get one more try on every job." };
}

export function hireLawyer(s: GameState): Res {
  if (s.hack.heat < 5) return { ok: false, message: "The police are not looking for you." };
  if (s.cash < LAWYER_PRICE) return { ok: false, message: `The lawyer wants ${formatINR(LAWYER_PRICE)} in cash.` };
  s.cash -= LAWYER_PRICE;
  addHeat(s, -30);
  return { ok: true, message: "Your lawyer made some calls. Police attention went down." };
}

export function withdrawDark(s: GameState, to: "cash" | "bank" | "wallet", amount: number): Res {
  const r = transfer(s, "dark", to, amount, DARK_FEE);
  // Big sums arriving in a bank make people ask questions
  if (r.ok && to === "bank" && amount >= 500000) addHeat(s, 8);
  return r;
}

/** Runs once per game hour. */
export function tickDarkWeb(s: GameState) {
  for (const f of [...s.hack.files]) {
    if (!f.price || rand(s) >= saleChance(f, f.price)) continue;
    s.hack.files = s.hack.files.filter((x) => x !== f);
    s.hack.wallet += f.price;
    s.hack.sold += f.price;
    addHeat(s, 2);
    note(s, `Sold: ${f.name}`, `${formatINR(f.price)} arrived in your crypto wallet.`);
  }
}

export function dailyHeat(s: GameState) {
  const { heat } = s.hack;
  if (heat > 50 && rand(s) < (heat - 45) / 130) {
    const seized = s.hack.wallet;
    const fine = Math.min(s.cash, 10000 + (s.cash + s.bank) * 0.1);
    s.cash -= fine;
    s.hack.wallet = 0;
    s.hack.files = [];
    s.hack.job = null;
    s.hack.heat = 10;
    s.reputation = Math.max(0, s.reputation - 20);
    s.stress = Math.min(100, s.stress + 30);
    note(s, "The police caught you", `They took ${formatINR(seized)} from your crypto wallet, all stolen files and a ${formatINR(fine)} fine.`);
    return;
  }
  addHeat(s, -5);
  if (s.hack.heat > 50) note(s, "Police are close", "Lie low for a few days or call your lawyer.");
}

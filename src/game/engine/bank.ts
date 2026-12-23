import type { GameState } from "../types";
import { formatINR } from "../utils";
import { pushNotification } from "./core";

export type Purse = "cash" | "bank" | "wallet" | "dark";
export const PURSE_NAMES: Record<Purse, string> = { cash: "cash", bank: "bank", wallet: "trading wallet", dark: "crypto wallet" };

/** Every bank movement leaves a statement line and a phone alert. */
export function moveBank(s: GameState, amount: number, label: string) {
  s.bank += amount;
  s.bankLog.unshift({ day: s.day, minute: s.minuteOfDay, label, amount, balance: s.bank });
  s.bankLog.length = Math.min(s.bankLog.length, 60);
  pushNotification(s, {
    title: amount >= 0 ? `${formatINR(amount)} deposited` : `${formatINR(-amount)} withdrawn`,
    body: `${label}. Your bank balance is ${formatINR(s.bank)}.`,
    app: "Shakti Bank", kind: "BANKING", targetTab: "banking",
  });
}

/** Strict bank debit for online/formal payments (records bank statement line). */
export function spendBank(s: GameState, amount: number, label: string): string | null {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  if (s.bank < amount - 0.01) {
    return `Need ${formatINR(amount)} in your bank account (you have ${formatINR(s.bank)}). Deposit cash into Shakti Bank first.`;
  }
  moveBank(s, -amount, label);
  return null;
}

const balance = (s: GameState, p: Purse) => (p === "cash" ? s.cash : p === "bank" ? s.bank : p === "wallet" ? s.signals.wallet : s.hack.wallet);
const change = (s: GameState, p: Purse, by: number, label: string) => {
  if (p === "bank") moveBank(s, by, label);
  else if (p === "cash") s.cash += by;
  else if (p === "wallet") s.signals.wallet += by;
  else s.hack.wallet += by;
};

/** Moves money between the player's own accounts. `fee` is a share of the amount. */
export function transfer(s: GameState, from: Purse, to: Purse, raw: number, fee = 0): { ok: boolean; message: string } {
  const amount = Math.floor(raw * 100) / 100;
  if (from === to || !Number.isFinite(amount) || amount <= 0) return { ok: false, message: "Enter an amount." };
  if (amount > balance(s, from) + 0.001) return { ok: false, message: `You do not have that much in your ${PURSE_NAMES[from]}.` };
  change(s, from, -amount, `Sent to your ${PURSE_NAMES[to]}`);
  change(s, to, amount * (1 - fee), `Received from your ${PURSE_NAMES[from]}`);
  return { ok: true, message: `${formatINR(amount * (1 - fee))} moved to your ${PURSE_NAMES[to]}.` };
}

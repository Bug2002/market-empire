import { createRoot } from "react-dom/client";
import GameClient from "@/components/game/GameClient";
import { applyAction, createInitialState, DEFAULT_SAVE_KEY, hydrateState } from "@/game/engine";
import type { GameState } from "@/game/types";
import { handleBack } from "@/lib/native";

/** On-device replacement for the web server: same engine, multi-slot saves in IndexedDB. */
type Ledger = { id: number; day: number; category: string; description: string; amount: number };

const dbp = new Promise<IDBDatabase>((resolve, reject) => {
  const r = indexedDB.open("market-empire", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("kv");
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});
async function read<T>(key: string): Promise<T | undefined> {
  const db = await dbp;
  return new Promise((resolve, reject) => {
    const q = db.transaction("kv").objectStore("kv").get(key);
    q.onsuccess = () => resolve(q.result as T | undefined);
    q.onerror = () => reject(q.error);
  });
}
async function write(entries: Record<string, unknown>): Promise<void> {
  const db = await dbp;
  return new Promise((resolve, reject) => {
    const tx = db.transaction("kv", "readwrite");
    for (const [k, v] of Object.entries(entries)) tx.objectStore("kv").put(v, k);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

const slotKey = (saveKey: string) => (saveKey === DEFAULT_SAVE_KEY ? "save" : `save:${saveKey}`);
const ledgerKey = (saveKey: string) => (saveKey === DEFAULT_SAVE_KEY ? "ledger" : `ledger:${saveKey}`);

const games = new Map<string, GameState>();
const ledgers = new Map<string, Ledger[]>();

async function load(saveKey = DEFAULT_SAVE_KEY): Promise<GameState> {
  const k = saveKey || DEFAULT_SAVE_KEY;
  if (games.has(k)) return games.get(k)!;
  const saved = await read<GameState>(slotKey(k));
  const led = (await read<Ledger[]>(ledgerKey(k))) ?? [];
  const game = saved ? hydrateState({ ...saved, saveKey: k }) : createInitialState("Aarav Patel", k);
  games.set(k, game);
  ledgers.set(k, led);
  return game;
}

const realFetch = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (url.startsWith("/api/ledger")) {
    const u = new URL(url, location.origin);
    const k = u.searchParams.get("key") || DEFAULT_SAVE_KEY;
    await load(k);
    return Response.json({ ok: true, entries: ledgers.get(k) ?? [] });
  }
  if (url.startsWith("/api/game")) {
    if (init?.method !== "POST") {
      const u = new URL(url, location.origin);
      const k = u.searchParams.get("key") || DEFAULT_SAVE_KEY;
      const current = await load(k);
      return Response.json({ ok: true, state: current });
    }
    const body = JSON.parse(String(init.body));
    const k = body.saveKey || DEFAULT_SAVE_KEY;
    const current = await load(k);
    const result = applyAction(current, body.action);
    const curLedger = ledgers.get(k) ?? [];
    let nextLedger = body.action.type === "RESET_GAME" ? [] : curLedger;
    if (result.ok && result.ledger) {
      nextLedger = [{ id: (nextLedger[0]?.id ?? 0) + 1, day: result.state.day, ...result.ledger }, ...nextLedger].slice(0, 150);
    }
    await write({ [slotKey(k)]: result.state, [ledgerKey(k)]: nextLedger });
    games.set(k, result.state);
    ledgers.set(k, nextLedger);
    return Response.json({ ok: result.ok, message: result.message, state: result.state });
  }
  return realFetch(input, init);
};

(window as unknown as { meBack: () => boolean }).meBack = handleBack;
createRoot(document.getElementById("root")!).render(<GameClient />);

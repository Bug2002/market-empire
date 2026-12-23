import { createRoot } from "react-dom/client";
import GameClient from "@/components/game/GameClient";
import { applyAction, createInitialState, DEFAULT_SAVE_KEY, hydrateState } from "@/game/engine";
import type { GameState } from "@/game/types";
import { handleBack } from "@/lib/native";

/** On-device replacement for the web server: same engine, saves in IndexedDB. */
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

let game: GameState | null = null;
let ledger: Ledger[] = [];
async function load(): Promise<GameState> {
  if (game) return game;
  const saved = await read<GameState>("save");
  ledger = (await read<Ledger[]>("ledger")) ?? [];
  game = saved ? hydrateState(saved) : createInitialState("Aarav Patel", DEFAULT_SAVE_KEY);
  return game;
}

const realFetch = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (url.startsWith("/api/ledger")) {
    await load();
    return Response.json({ ok: true, entries: ledger });
  }
  if (url.startsWith("/api/game")) {
    const current = await load();
    if (init?.method !== "POST") return Response.json({ ok: true, state: current });
    const { action } = JSON.parse(String(init.body));
    const result = applyAction(current, action);
    let nextLedger = action.type === "RESET_GAME" ? [] : ledger;
    if (result.ok && result.ledger) {
      nextLedger = [{ id: (nextLedger[0]?.id ?? 0) + 1, day: result.state.day, ...result.ledger }, ...nextLedger].slice(0, 150);
    }
    await write({ save: result.state, ledger: nextLedger });
    game = result.state;
    ledger = nextLedger;
    return Response.json({ ok: result.ok, message: result.message, state: result.state });
  }
  return realFetch(input, init);
};

(window as unknown as { meBack: () => boolean }).meBack = handleBack;
createRoot(document.getElementById("root")!).render(<GameClient />);

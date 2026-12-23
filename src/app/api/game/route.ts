import { db } from "@/db";
import { gameSaves, gameLedger } from "@/db/schema";
import { applyAction, createInitialState, DEFAULT_SAVE_KEY, hydrateState } from "@/game/engine";
import { computeNetWorth } from "@/game/utils";
import type { GameAction, GameState } from "@/game/types";
import { eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function getOrCreateSave(saveKey: string, playerName?: string) {
  const existing = await db.select().from(gameSaves).where(eq(gameSaves.saveKey, saveKey)).limit(1);
  if (existing.length > 0) {
    return existing[0];
  }
  const st = createInitialState(playerName || "Aarav Patel", saveKey);
  const inserted = await db
    .insert(gameSaves)
    .values({
      saveKey,
      playerName: st.playerName,
      day: st.day,
      netWorth: computeNetWorth(st),
      revision: 1,
      state: st as unknown as Record<string, unknown>,
    })
    .onConflictDoNothing()
    .returning();
  if (inserted.length > 0) return inserted[0];
  const again = await db.select().from(gameSaves).where(eq(gameSaves.saveKey, saveKey)).limit(1);
  return again[0];
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const saveKey = (url.searchParams.get("key") || DEFAULT_SAVE_KEY).slice(0, 80);
    const row = await getOrCreateSave(saveKey);
    if (!row) throw new Error("Save record could not be loaded");
    const state = hydrateState(row.state as unknown as GameState);
    return Response.json({ ok: true, state, savedAt: row.updatedAt.toISOString() });
  } catch (err) {
    console.error("Game GET error", err);
    return Response.json({ ok: false, error: "Could not load game save from database." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { saveKey?: string; action?: GameAction; playerName?: string };
    const saveKey = String(body.saveKey || DEFAULT_SAVE_KEY).slice(0, 80);
    const action = body.action;
    if (!action || typeof action.type !== "string") {
      return Response.json({ ok: false, error: "Missing valid action." }, { status: 400 });
    }

    await getOrCreateSave(saveKey, body.playerName);

    const outcome = await db.transaction(async (tx) => {
      const locked = await tx
        .select()
        .from(gameSaves)
        .where(eq(gameSaves.saveKey, saveKey))
        .for("update")
        .limit(1);
      const row = locked[0];
      const currentState = hydrateState(row.state as unknown as GameState);
      const result = applyAction(currentState, action);
      const next = result.state;
      const nw = computeNetWorth(next);

      await tx
        .update(gameSaves)
        .set({
          state: next as unknown as Record<string, unknown>,
          playerName: next.playerName,
          day: next.day,
          netWorth: nw,
          revision: next.revision,
          updatedAt: new Date(),
        })
        .where(eq(gameSaves.saveKey, saveKey));

      if (result.ledger) {
        await tx.insert(gameLedger).values({
          saveKey,
          day: next.day,
          minuteOfDay: next.minuteOfDay,
          category: result.ledger.category,
          description: result.ledger.description,
          amount: result.ledger.amount,
        });
      } else if (action.type === "PLACE_ORDER" && result.ok) {
        await tx.insert(gameLedger).values({
          saveKey,
          day: next.day,
          minuteOfDay: next.minuteOfDay,
          category: "TRADE",
          description: result.message,
          amount: 0,
        });
      }

      return result;
    });

    return Response.json({
      ok: outcome.ok,
      message: outcome.message,
      state: outcome.state,
    });
  } catch (err) {
    console.error("Game POST error", err);
    return Response.json({ ok: false, message: "Server could not process this action. Your last saved state is safe.", error: String(err) }, { status: 500 });
  }
}

// Helper endpoint for migrating/updating client offline snapshot explicitly (not overwriting newer DB revision)
export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as { saveKey?: string; state?: GameState };
    if (!body.state || !body.saveKey) return Response.json({ ok: false }, { status: 400 });
    const row = await getOrCreateSave(body.saveKey, body.state.playerName);
    const dbState = row.state as unknown as GameState;
    // Only accept client snapshot if DB is still at brand-new initial state and client has offline progress
    if (computeNetWorth(dbState) === 38000 && dbState.day === 1 && body.state.day >= 1 && body.state.revision > 5) {
      await db.update(gameSaves).set({ state: body.state as unknown as Record<string, unknown>, updatedAt: sql`now()` }).where(eq(gameSaves.saveKey, body.saveKey));
    }
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}

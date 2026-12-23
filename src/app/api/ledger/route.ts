import { db } from "@/db";
import { gameLedger } from "@/db/schema";
import { DEFAULT_SAVE_KEY } from "@/game/engine";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const saveKey = (url.searchParams.get("key") || DEFAULT_SAVE_KEY).slice(0, 80);
    const rows = await db
      .select()
      .from(gameLedger)
      .where(eq(gameLedger.saveKey, saveKey))
      .orderBy(desc(gameLedger.id))
      .limit(150);
    return Response.json({ ok: true, entries: rows });
  } catch (err) {
    return Response.json({ ok: false, error: String(err) }, { status: 500 });
  }
}

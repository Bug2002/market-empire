"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Send, Sparkles, CheckCheck } from "lucide-react";
import type { GameState, Message, Thread } from "@/game/types";
import { CHARACTER_MAP } from "@/game/data/characters";
import { Badge } from "./ui";
import { formatClock } from "@/game/utils";

/** New answers show up after a short "typing" pause, longer for longer messages. */
function usePacedMessages(thread: Thread | undefined): { visible: Message[]; typing: boolean } {
  const all = thread?.messages ?? [];
  const id = thread?.id;
  const [shown, setShown] = useState<{ id?: string; last?: string }>({});
  const at = shown.id === id ? all.findIndex((m) => m.id === shown.last) : -1;
  // Opening a chat shows everything; only messages after that are paced
  const known = at < 0 ? all.length : at + 1;
  let count = known;
  while (count < all.length && all[count].isPlayer) count++;
  const next = all[count];
  const lastShown = all[count - 1]?.id;
  useEffect(() => {
    if (shown.id !== id || shown.last !== lastShown) setShown({ id, last: lastShown });
  }, [id, lastShown, shown]);
  useEffect(() => {
    if (!next) return;
    const timer = setTimeout(() => setShown({ id, last: next.id }), 700 + Math.min(1600, next.body.length * 22));
    return () => clearTimeout(timer);
  }, [id, next]);
  return { visible: all.slice(0, count), typing: !!next };
}

export default function MessagesPanel({
  state,
  onAction,
  threadId,
  onSelectThread,
}: {
  state: GameState;
  onAction: (type: string, extra?: Record<string, any>) => void;
  threadId?: string | null;
  onSelectThread?: (id: string | null) => void;
}) {
  const [internalId, setInternalId] = useState<string | null>(threadId || null);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState<"ALL" | "SOCIAL" | "BUSINESS">("ALL");

  useEffect(() => {
    if (threadId !== undefined) setInternalId(threadId || null);
  }, [threadId]);

  const select = (id: string | null) => {
    setInternalId(id);
    onSelectThread?.(id);
    if (id) onAction("MARK_THREAD_READ", { threadId: id });
  };

  const threads = useMemo(() => {
    const sorted = [...state.threads].sort((a, b) => {
      const am = a.messages[a.messages.length - 1];
      const bm = b.messages[b.messages.length - 1];
      const av = am ? am.day * 1440 + am.minute : 0;
      const bv = bm ? bm.day * 1440 + bm.minute : 0;
      return bv - av;
    });
    return sorted.filter((t) => {
      if (filter === "SOCIAL") return t.category === "ROMANCE_SOCIAL" || t.category === "FAMILY";
      if (filter === "BUSINESS") return t.category === "BUSINESS" || t.category === "BANKING" || t.category === "CORPORATE_SIM";
      return true;
    });
  }, [state.threads, filter]);

  const active = state.threads.find((t) => t.id === internalId);
  const { visible, typing } = usePacedMessages(active);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [visible.length, typing, active?.id]);

  if (active) {
    const isNpc = !!CHARACTER_MAP[active.id];
    return (
      <div className="flex flex-col h-full min-h-0">
        <div className="flex items-center gap-2 pb-2.5 mb-2 border-b border-white/10 shrink-0">
          <button onClick={() => select(null)} className="p-1.5 rounded-lg bg-white/5 text-slate-300"><ArrowLeft size={15} /></button>
          {active.avatar ? (
            <img src={active.avatar} alt={active.senderName} className="w-9 h-9 rounded-full object-cover object-top border border-white/15" />
          ) : (
            <div className="w-9 h-9 rounded-full bg-emerald-400/20 text-emerald-300 font-bold flex items-center justify-center text-[13px]">{active.senderName.slice(0, 2)}</div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-bold text-white truncate">{active.senderName}</p>
            <p className="text-[11px] text-slate-400 truncate">{active.role}</p>
          </div>
        </div>

        {active.category === "CORPORATE_SIM" && (
          <p className="text-[11px] text-amber-200/80 bg-amber-400/10 rounded-lg px-2 py-1 mb-2 leading-snug shrink-0">Automated simulated investor-relations bulletin — real executives never send personal messages from this game.</p>
        )}

        <div className="flex-1 overflow-y-auto thin-scroll space-y-2 pr-0.5 pb-2 min-h-[230px]" style={{ maxHeight: "calc(100dvh - 360px)" }}>
          {visible.map((m) => (
            <div key={m.id} className={`flex ${m.isPlayer ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[84%] rounded-2xl px-3 py-2 text-[13px] leading-relaxed whitespace-pre-wrap ${m.isPlayer ? "bg-emerald-400 text-slate-950 rounded-br-md font-medium" : "bg-white/10 text-slate-100 rounded-bl-md"}`}>
                {m.body}
                <p className={`text-[10px] mt-1 text-right ${m.isPlayer ? "text-slate-700" : "text-slate-500"}`}>Day {m.day} • {formatClock(m.minute)}</p>
              </div>
            </div>
          ))}
          {typing && <div className="flex justify-start"><p className="rounded-2xl rounded-bl-md bg-white/10 px-3 py-2 text-[13px] text-slate-300 animate-pulse" aria-live="polite">{active.senderName.split(" ")[0]} is typing…</p></div>}
          <div ref={endRef} />
        </div>

        {active.choices && active.choices.length > 0 && (
          <div className="space-y-1.5 pb-2 shrink-0">
            {active.choices.map((c) => (
              <button
                key={c.id}
                onClick={() => onAction("THREAD_CHOICE", { choiceId: c.id })}
                className="w-full text-left px-3 py-2 rounded-xl bg-violet-400/15 border border-violet-400/30 text-[13px] text-violet-100 font-semibold hover:bg-violet-400/25 transition"
              >
                <span className="flex items-center gap-1.5"><Sparkles size={11} className="text-violet-300 shrink-0" />{c.label}</span>
              </button>
            ))}
          </div>
        )}

        {isNpc && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-2 shrink-0">
            {[
              { id: "curious", label: "Ask something" },
              { id: "thoughtful", label: "Be warm" },
              { id: "witty", label: "Joke around" },
              { id: "business", label: "Talk business" },
            ].map((q) => (
              <button key={q.id} onClick={() => onAction("SEND_DIALOGUE", { npcId: active.id, optionId: q.id })} className="shrink-0 px-2.5 py-1 rounded-full bg-white/8 border border-white/10 text-[11px] text-slate-200">
                {q.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2 pt-2 border-t border-white/10 shrink-0">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && text.trim()) {
                if (isNpc) onAction("SEND_NPC_MESSAGE", { npcId: active.id, text });
                else onAction("SEND_GENERAL_MESSAGE", { threadId: active.id, text });
                setText("");
              }
            }}
            placeholder={isNpc ? `Message ${active.senderName.split(" ")[0]}...` : "Write a reply..."}
            className="flex-1 bg-slate-900 border border-white/15 rounded-full px-3.5 py-2.5 text-[13px] text-white outline-none"
          />
          <button
            onClick={() => {
              if (!text.trim()) return;
              if (isNpc) onAction("SEND_NPC_MESSAGE", { npcId: active.id, text });
              else onAction("SEND_GENERAL_MESSAGE", { threadId: active.id, text });
              setText("");
            }}
            className="w-10 h-10 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shrink-0"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between pb-1">
        <div className="flex gap-1">
          {([["ALL", "All"], ["SOCIAL", "Personal"], ["BUSINESS", "Work"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${filter === k ? "bg-emerald-400 text-slate-950" : "bg-white/8 text-slate-300"}`}>{l}</button>
          ))}
        </div>
        <button onClick={() => onAction("MARK_ALL_READ")} className="text-[11px] text-emerald-300 font-semibold flex items-center gap-1"><CheckCheck size={12} /> Mark read</button>
      </div>
      {threads.length === 0 && <p className="text-[13px] text-slate-500 text-center py-8">No messages in this category yet.</p>}
      {threads.map((t) => {
        const last = t.messages[t.messages.length - 1];
        return (
          <button key={t.id} onClick={() => select(t.id)} className="w-full flex items-center gap-2.5 p-2.5 rounded-2xl bg-white/5 hover:bg-white/10 text-left border border-white/5 transition">
            {t.avatar ? (
              <img src={t.avatar} alt={t.senderName} className="w-11 h-11 rounded-full object-cover object-top shrink-0 border border-white/10" />
            ) : (
              <div className="w-11 h-11 rounded-full bg-emerald-400/20 text-emerald-300 font-bold flex items-center justify-center text-[13px] shrink-0">{t.senderName.slice(0, 2)}</div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <p className={`text-[13px] truncate ${t.unread > 0 ? "font-extrabold text-white" : "font-semibold text-slate-200"}`}>{t.senderName}</p>
                <span className="text-[11px] text-slate-500 shrink-0">{last ? `Day ${last.day}` : ""}</span>
              </div>
              <div className="flex items-center justify-between gap-2 mt-0.5">
                <p className={`text-[12px] truncate ${t.unread > 0 ? "text-emerald-200 font-medium" : "text-slate-400"}`}>{last ? `${last.isPlayer ? "You: " : ""}${last.body}` : "Start a conversation"}</p>
                {t.unread > 0 && <span className="w-4.5 h-4.5 min-w-[18px] h-[18px] rounded-full bg-emerald-400 text-slate-950 text-[11px] font-bold flex items-center justify-center shrink-0">{t.unread}</span>}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

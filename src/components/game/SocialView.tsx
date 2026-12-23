"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Heart, MessageCircle, UserPlus, Sparkles, CalendarHeart, Gift, Users, MapPin, Briefcase, Brain, ShieldCheck, Coffee, HeartHandshake, Gem } from "lucide-react";
import type { GameState, RelationshipStage } from "@/game/types";
import { CHARACTERS, CHARACTER_MAP, DATE_ACTIVITIES, STAGE_LABELS } from "@/game/data/characters";
import { SOCIAL_EVENTS } from "@/game/data/ventures";
import { FASHION_ITEMS } from "@/game/data/lifestyle";
import { computeCompatibility, isNpcFreeNow, getDressFit } from "@/game/engine/life";
import { formatINR, getDateString } from "@/game/utils";
import { isUnlocked } from "@/game/progression";
import { Gate } from "./Missions";
import { Badge, Meter, Modal, SectionCard } from "./ui";

type ActionFn = (type: string, extra?: Record<string, any>) => void;

export default function SocialView({
  state,
  onAction,
  onOpenMessages,
  focusSub,
}: {
  state: GameState;
  onAction: ActionFn;
  onOpenMessages: (threadId?: string) => void;
  focusSub?: string;
}) {
  const [tab, setTab] = useState<"pulse" | "people" | "events">("people");
  const [profileId, setProfileId] = useState<string | null>(null);
  const [postText, setPostText] = useState("");
  const [postTag, setPostTag] = useState("PHOTOGRAPHY");
  const [proposalBudget, setProposalBudget] = useState<string | null>(null);
  const [weddingStyle, setWeddingStyle] = useState<string | null>(null);

  useEffect(() => {
    if (focusSub === "pulse") setTab("pulse");
    else if (focusSub === "events") setTab("events");
    else if (focusSub === "people") setTab("people");
  }, [focusSub]);

  const metList = CHARACTERS.filter((c) => state.npcs[c.id]?.met);
  const stories = [...metList, ...CHARACTERS.filter((c) => !state.npcs[c.id]?.met)].slice(0, 10);
  const profileDef = profileId ? CHARACTER_MAP[profileId] : null;
  const profileNpc = profileId ? state.npcs[profileId] : null;

  return (
    <div className="space-y-3 pb-4">
      {/* Stories */}
      <div className="flex gap-3 overflow-x-auto no-scrollbar py-1">
        {stories.map((c) => {
          const met = state.npcs[c.id]?.met;
          return (
            <button key={c.id} onClick={() => setProfileId(c.id)} className="shrink-0 w-16 flex flex-col items-center gap-1">
              <div className={`p-0.5 rounded-full ${met ? "bg-gradient-to-tr from-amber-400 via-rose-500 to-violet-500" : "bg-white/15"}`}>
                <img src={c.avatar} alt={c.name} className="w-14 h-14 rounded-full object-cover object-top border-2 border-[#070b12]" />
              </div>
              <span className="text-[11px] text-slate-300 truncate w-full text-center">{c.name.split(" ")[0]}</span>
            </button>
          );
        })}
      </div>

      <div className="flex gap-1 bg-[#0c1422] p-1 rounded-2xl border border-white/10">
        {[
          { id: "people", label: "People" },
          { id: "pulse", label: "Feed" },
          { id: "events", label: `Events (${state.invitations.filter((i) => i.status === "PENDING" || i.status === "ACCEPTED").length})` },
        ].filter((t) => t.id !== "events" || isUnlocked(state, "events")).map((t) => (
          <button key={t.id} onClick={() => setTab(t.id as any)} className={`flex-1 py-2.5 rounded-xl text-[13px] font-bold ${tab === t.id ? "bg-rose-400 text-slate-950" : "text-slate-300"}`}>{t.label}</button>
        ))}
      </div>

      {tab === "people" && (
        <div className="space-y-3 animate-in-up">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-300">I am open to dating</span>
            <button onClick={() => onAction("TOGGLE_OPEN_ROMANCE")} aria-pressed={state.openToRomance} className={`px-4 py-1.5 rounded-full text-[13px] font-bold ${state.openToRomance ? "bg-rose-400 text-slate-950" : "bg-white/10 text-slate-300"}`}>{state.openToRomance ? "Yes" : "No"}</button>
          </div>
          <div className="grid grid-cols-1 gap-2.5">
            {[...CHARACTERS].sort((a, b) => Number(state.npcs[b.id].met) - Number(state.npcs[a.id].met)).map((c) => {
              const n = state.npcs[c.id];
              const unlocked = (state.reputation >= c.minReputation || n.met) && computeStageNumberOr(state) >= Math.min(c.unlockStage, n.met ? 1 : c.unlockStage);
              return (
                <div key={c.id} className={`rounded-2xl bg-[#101a2a] border ${n.met ? "border-rose-400/25" : "border-white/10"} p-3 flex gap-3 cursor-pointer hover:border-rose-400/40 transition`} onClick={() => setProfileId(c.id)}>
                  <img src={c.avatar} alt={c.name} className={`w-20 h-24 rounded-xl object-cover object-top shrink-0 ${!n.met && !unlocked ? "grayscale opacity-70" : ""}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h3 className="text-[13px] font-bold text-white">{c.name}, {c.age}</h3>
                      {n.met ? <Badge tone="green">Met</Badge> : <Badge tone="slate">{c.city}</Badge>}
                    </div>
                    <p className="text-[12px] text-slate-300 font-medium mt-0.5">{c.profession}</p>
                    <p className="text-[11px] text-slate-400 truncate">{c.company}</p>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {c.personality.slice(0, 2).map((p) => <span key={p} className="text-[11px] px-1.5 py-0.5 rounded bg-white/5 text-slate-300">{p}</span>)}
                    </div>
                    <div className="flex items-center justify-between mt-2 text-[11px]">
                      {n.met ? (
                        <span className="text-rose-200 font-semibold">{STAGE_LABELS[n.stage]}</span>
                      ) : (
                        <span className="text-sky-300 font-semibold">{c.romanceCapable ? "Friendship / Romance open" : "Friendship & Business only"}</span>
                      )}
                      {n.met && state.threads.find((t) => t.id === c.id)?.unread ? <Badge tone="red">New DM</Badge> : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "pulse" && (
        <div className="space-y-3 animate-in-up">
          <SectionCard className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-bold text-white">Post on Pulse</p>
              <Badge tone="purple">{state.followers.toLocaleString("en-IN")} followers</Badge>
            </div>
            <textarea value={postText} onChange={(e) => setPostText(e.target.value)} rows={2} placeholder="Share a real milestone, photo thought, market view or life update..." className="w-full bg-slate-900 border border-white/10 rounded-xl p-2.5 text-[13px] text-white outline-none" />
            <div className="flex gap-2">
              <select value={postTag} onChange={(e) => setPostTag(e.target.value)} className="bg-slate-900 border border-white/15 rounded-lg px-2 text-[12px] text-slate-300">
                {["PHOTOGRAPHY", "MARKETS", "LIFESTYLE", "TECH", "ART"].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <button onClick={() => { onAction("CREATE_POST", { text: postText, imageTag: postTag }); setPostText(""); }} className="flex-1 whitespace-nowrap py-2.5 rounded-xl bg-rose-400 text-slate-950 text-[13px] font-bold">Publish Post</button>
            </div>
          </SectionCard>

          {state.socialPosts.map((p) => {
            const isPlayer = p.authorId === "player";
            const def = isPlayer ? null : CHARACTER_MAP[p.authorId];
            const authorName = isPlayer ? `${state.playerName} (You)` : def?.name || "Pulse User";
            const avatar = isPlayer ? null : def?.avatar;
            return (
              <SectionCard key={p.id} className="space-y-2 !p-3">
                <div className="flex items-center gap-2.5">
                  {avatar ? (
                    <img src={avatar} alt={authorName} className="w-10 h-10 rounded-full object-cover object-top" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-rose-400 to-violet-600 text-white font-bold flex items-center justify-center text-[13px]">{authorName.slice(0, 2)}</div>
                  )}
                  <div>
                    <p className="text-[13px] font-bold text-white">{authorName}</p>
                    <p className="text-[11px] text-slate-400">{isPlayer ? `Reputation ${Math.round(state.reputation)}` : def?.profession} • Day {p.day}</p>
                  </div>
                </div>
                <p className="text-[13px] text-slate-200 leading-relaxed">{p.text}</p>
                {p.imageTag && <PostVisual tag={p.imageTag} city={state.currentCity} />}
                <div className="flex items-center gap-4 pt-1 text-[12px]">
                  <button onClick={() => onAction("LIKE_POST", { postId: p.id })} className={`flex items-center gap-1 font-semibold ${p.likedByPlayer ? "text-rose-400" : "text-slate-300"}`}>
                    <Heart size={14} fill={p.likedByPlayer ? "currentColor" : "none"} /> {p.likes}
                  </button>
                  <span className="flex items-center gap-1 text-slate-400"><MessageCircle size={14} /> {p.comments.length}</span>
                </div>
                {p.comments.length > 0 && (
                  <div className="space-y-1 bg-black/25 rounded-xl p-2 text-[11px]">
                    {p.comments.slice(0, 4).map((c, i) => (
                      <p key={i} className="text-slate-300"><b className="text-white">{c.author}:</b> {c.text}</p>
                    ))}
                  </div>
                )}
              </SectionCard>
            );
          })}
        </div>
      )}

      {tab === "events" && (
        <Gate feature="events" state={state}>
        <div className="space-y-3 animate-in-up">
          {state.invitations.filter((i) => i.status === "PENDING" || i.status === "ACCEPTED").length === 0 && (
            <SectionCard><p className="text-[13px] text-slate-400 text-center">No pending invitations right now. Advance a day — new event invitations are generated based on your net worth, reputation, city and stage.</p></SectionCard>
          )}
          {state.invitations.filter((i) => i.status === "PENDING" || i.status === "ACCEPTED" || i.status === "ATTENDED").slice(0, 12).map((inv) => {
            const ev = SOCIAL_EVENTS.find((e) => e.id === inv.eventId);
            const fit = getDressFit(state, inv.dressCode);
            return (
              <SectionCard key={inv.id} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <Badge tone={ev?.minNetWorth === 0 ? "green" : "purple"}>{ev?.category || "Event"}</Badge>
                  <span className="text-[11px] text-slate-400">Date: Day {inv.day} ({getDateString({ day: inv.day })})</span>
                </div>
                <h3 className="text-sm font-bold text-white leading-snug">{inv.title}</h3>
                <p className="text-[12px] text-slate-400 leading-relaxed">{inv.description}</p>
                <div className="flex flex-wrap gap-2 text-[11px] text-slate-300">
                  <span className="flex items-center gap-1"><MapPin size={11} /> {inv.location}</span>
                  <span>• Ticket {inv.cost === 0 ? "Free" : formatINR(inv.cost, true)}</span>
                </div>
                <div className={`p-2 rounded-lg text-[11px] ${fit.fit >= 0.9 ? "bg-emerald-400/10 text-emerald-200" : fit.fit >= 0.7 ? "bg-amber-400/10 text-amber-200" : "bg-rose-500/10 text-rose-200"}`}>
                  Your outfit: <b>{fit.fit >= 0.9 ? "Matches dress code" : fit.fit >= 0.7 ? "Mostly fits" : "Dress mismatch"}</b> — {inv.dressCode} expected. Buy outfits in Lifestyle → Fashion!
                </div>
                {inv.status !== "ATTENDED" && (
                  <div className="flex gap-1.5">
                    {inv.status === "PENDING" && (
                      <>
                        <button onClick={() => onAction("RESPOND_INVITATION", { invitationId: inv.id, accept: true })} className="px-2.5 py-2 rounded-xl bg-emerald-400/20 text-emerald-300 text-[13px] font-bold">Accept</button>
                        <button onClick={() => onAction("RESPOND_INVITATION", { invitationId: inv.id, accept: false })} className="px-2 py-2 rounded-xl bg-white/10 text-slate-300 text-[13px]">Decline</button>
                      </>
                    )}
                    <button data-tour="attend" onClick={() => onAction("ATTEND_EVENT", { eventId: inv.eventId, invitationId: inv.id })} className="flex-1 py-2 rounded-xl bg-rose-400 text-slate-950 text-[13px] font-bold">
                      Attend Now{state.currentCity !== (ev?.city || state.currentCity) ? ` (Fly & Go)` : ""}
                    </button>
                  </div>
                )}
                {inv.status === "ATTENDED" && <p className="text-[13px] text-emerald-300 font-bold">✓ Attended — reputation & network boosted!</p>}
              </SectionCard>
            );
          })}
        </div>
        </Gate>
      )}

      {/* NPC Profile Modal */}
      <Modal
        open={!!profileDef && !!profileNpc}
        onClose={() => { setProfileId(null); setProposalBudget(null); setWeddingStyle(null); }}
        title={profileDef ? `${profileDef.name}, ${profileDef.age}` : ""}
        subtitle={profileDef ? `${profileDef.profession} at ${profileDef.company} • ${profileDef.city} (Adult, 18+)` : ""}
      >
        {profileDef && profileNpc && (
          <NpcProfileContent
            state={state}
            def={profileDef}
            onAction={onAction}
            onOpenMessages={onOpenMessages}
            proposalBudget={proposalBudget}
            setProposalBudget={setProposalBudget}
            weddingStyle={weddingStyle}
            setWeddingStyle={setWeddingStyle}
          />
        )}
      </Modal>
    </div>
  );
}

function computeStageNumberOr(state: GameState): number {
  return Math.max(1, state.milestonesHit.filter((m) => m.startsWith("stage-")).map((m) => Number(m.split("-")[1])).reduce((a, b) => Math.max(a, b), 1), state.netWorthHistory.length ? (state.netWorthHistory[state.netWorthHistory.length - 1].value >= 5e6 ? 3 : state.netWorthHistory[state.netWorthHistory.length - 1].value >= 5e5 ? 2 : 1) : 1);
}

function NpcProfileContent({
  state, def, onAction, onOpenMessages, proposalBudget, setProposalBudget, weddingStyle, setWeddingStyle,
}: {
  state: GameState;
  def: (typeof CHARACTERS)[number];
  onAction: ActionFn;
  onOpenMessages: (id?: string) => void;
  proposalBudget: string | null;
  setProposalBudget: (v: string | null) => void;
  weddingStyle: string | null;
  setWeddingStyle: (v: string | null) => void;
}) {
  const n = state.npcs[def.id];
  const [tab, setTab] = useState<"bio" | "dates" | "gifts" | "memories">("bio");
  const compat = computeCompatibility(def.id, state);
  const avail = isNpcFreeNow(def.id, state);
  const [subMode, setSubMode] = useState<"NOW" | "EVENING">("NOW");

  useEffect(() => {
    setTab("bio");
    setProposalBudget(null);
    setWeddingStyle(null);
  }, [def.id]);

  if (!n.met) {
    const canColdRequest = true;
    return (
      <div className="space-y-3">
        <div className="flex gap-3">
          <img src={def.avatar} alt={def.name} className="w-24 h-32 rounded-2xl object-cover object-top border border-white/10" />
          <div className="flex-1 space-y-1.5 text-[13px]">
            <Badge tone={def.romanceCapable ? "purple" : "blue"}>{def.romanceCapable ? "Open to friendship (and possibly romance)" : "Friendship & professional circles only"}</Badge>
            <p className="text-slate-300 leading-relaxed">{def.lifestyle}</p>
            <p className="text-slate-400 text-[12px]">Usually: {def.schedule.label} ({def.schedule.days})</p>
          </div>
        </div>
        <SectionCard className="space-y-2 text-[13px] text-slate-300">
          <p><b className="text-white">Interests:</b> {def.interests.join(", ")}</p>
          <p><b className="text-white">Ambition:</b> {def.goals}</p>
          <p><b className="text-white">Relationship outlook:</b> {def.relationshipGoal}</p>
        </SectionCard>
        <div className="rounded-xl bg-amber-400/10 border border-amber-400/25 p-3 text-[12px] text-amber-200 leading-relaxed">
          You haven't met {def.name.split(" ")[0]} yet. Best ways: visit matching places in {def.city} (Home → City Map) or attend social/industry events! Cold connection requests depend on shared circles and reputation.
        </div>
        <button onClick={() => onAction("SEND_FRIEND_REQUEST", { npcId: def.id })} className="w-full py-2.5 rounded-xl bg-rose-400 text-slate-950 font-bold text-[13px] flex items-center justify-center gap-1.5">
          <UserPlus size={14} /> Send Pulse Connection Request
        </button>
      </div>
    );
  }

  const partnerStages = n.stage >= 4 && !n.ended;
  const dateList = DATE_ACTIVITIES;

  return (
    <div className="space-y-3">
      {/* Photo + identity */}
      <div className="flex gap-3">
        <img src={def.avatar} alt={def.name} className="w-24 h-32 rounded-2xl object-cover object-top border border-white/10 shrink-0" />
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge tone="purple">{STAGE_LABELS[n.stage]}</Badge>
            {n.married && <Badge tone="gold">Spouse</Badge>}
          </div>
          <p className="text-[12px] text-slate-300 flex items-center gap-1"><Briefcase size={11} /> {def.profession}</p>
          <p className={`text-[11px] ${avail.free ? "text-emerald-300" : "text-amber-300"}`}>{avail.reason}</p>
          <div className="flex flex-wrap gap-1 pt-1">
            {def.personality.map((p) => <span key={p} className="text-[11px] px-1.5 py-0.5 rounded bg-white/8 text-slate-200">{p}</span>)}
          </div>
        </div>
      </div>

      {/* Stats bars */}
      <SectionCard className="space-y-2 text-[12px]">
        <StatLine label="Affection" value={n.affection} color="#fb7185" />
        <StatLine label="Trust" value={n.trust} color="#38bdf8" />
        <StatLine label="Respect" value={n.respect} color="#f4b844" />
        <StatLine label="Compatibility" value={compat} color="#a78bfa" />
        {n.tension > 5 && <StatLine label="Tension" value={n.tension} color="#ff5a72" />}
      </SectionCard>

      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => onOpenMessages(def.id)} className="py-2.5 rounded-xl bg-emerald-400 text-slate-950 text-[13px] font-bold flex items-center justify-center gap-1.5">
          <MessageCircle size={14} /> Message {def.name.split(" ")[0]}
        </button>
        <button onClick={() => onAction("SEND_DIALOGUE", { npcId: def.id, optionId: "thoughtful" })} className="py-2.5 rounded-xl bg-white/10 text-white text-[13px] font-bold flex items-center justify-center gap-1.5">
          <Sparkles size={13} /> Heartfelt Text
        </button>
      </div>

      <div className="grid grid-cols-4 gap-1 bg-white/5 p-1 rounded-xl">
        {([["bio", "Bio"], ["dates", "Dates"], ["gifts", "Gifts"], ["memories", "Memory"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`py-2 rounded-lg text-[12px] font-bold ${tab === k ? "bg-rose-400 text-slate-950" : "text-slate-300"}`}>{l}</button>
        ))}
      </div>

      {tab === "bio" && (
        <div className="space-y-2.5 text-[13px] text-slate-300">
          <SectionCard className="space-y-2">
            <p><b className="text-white">Ambition:</b> {def.goals}</p>
            <p><b className="text-white">Relationship goal:</b> {def.relationshipGoal}</p>
            <p><b className="text-white">Lifestyle:</b> {def.lifestyle}</p>
            <p><b className="text-white">Interests:</b> {def.interests.join(", ")}</p>
            <p><b className="text-white">Values in a person:</b> {def.values.join(", ")}</p>
          </SectionCard>
          <SectionCard className="space-y-2 text-[12px]">
            <p><b className="text-slate-100">Family background:</b> {def.familyBackground}</p>
            <p><b className="text-slate-100">Financial background:</b> {def.financialBackground}</p>
            <p><b className="text-slate-100">Social circle:</b> {def.socialCircle}</p>
            <p><b className="text-slate-100">Relationship history:</b> {def.history}</p>
            <p className="text-emerald-200/90"><b>About wealth:</b> {def.wealthAffinity <= 0.05 ? "Wealth hardly matters to them compared to sincerity & time." : def.wealthAffinity <= 0.12 ? "Enjoys nice experiences, but judges character over status." : "Appreciates refined luxury & ambition, not vulgar show-offs."}</p>
          </SectionCard>

          {!n.ended && (
            <SectionCard className="space-y-2">
              <p className="font-bold text-white text-[13px]">Relationship Milestones (consensual)</p>
              <p className="text-[11px] text-slate-400">Stages advance through shared dates, honest talks and trust — not spending alone.</p>
              <div className="space-y-1.5">
                {n.stage < 4 && def.romanceCapable && (
                  <button onClick={() => onAction("RELATIONSHIP_STEP", { npcId: def.id, step: "ASK_OUT" })} disabled={!state.openToRomance} className={`w-full py-2 rounded-xl text-[13px] font-bold ${state.openToRomance ? "bg-rose-400 text-slate-950" : "bg-white/10 text-slate-500"}`}>
                    💌 Ask on a Proper Date (Friendship stage+)
                  </button>
                )}
                {n.stage >= 5 && <StayNight state={state} name={def.name.split(" ")[0]} onAsk={() => onAction("RELATIONSHIP_STEP", { npcId: def.id, step: "STAY_NIGHT" })} />}
                {n.stage === 4 && (
                  <button onClick={() => onAction("RELATIONSHIP_STEP", { npcId: def.id, step: "OFFICIAL" })} className="w-full py-2 rounded-xl bg-rose-400 text-slate-950 text-[13px] font-bold">💖 Make Relationship Official</button>
                )}
                {n.stage === 5 && (
                  <button onClick={() => onAction("RELATIONSHIP_STEP", { npcId: def.id, step: "SERIOUS" })} className="w-full py-2 rounded-xl bg-rose-400 text-slate-950 text-[13px] font-bold">💍 Build a Serious Relationship</button>
                )}
                {n.stage === 6 && (
                  <button onClick={() => setProposalBudget("classic")} className="w-full py-2 rounded-xl bg-gradient-to-r from-rose-400 to-amber-300 text-slate-950 text-[13px] font-bold flex items-center justify-center gap-1.5"><Gem size={14} /> Propose Marriage</button>
                )}
                {n.stage === 7 && (
                  <button onClick={() => setWeddingStyle("intimate")} className="w-full py-2 rounded-xl bg-amber-300 text-slate-950 text-[13px] font-bold">💒 Plan Wedding Ceremony</button>
                )}
                <button onClick={() => onAction("RELATIONSHIP_STEP", { npcId: def.id, step: "PROMISE_OUTING" })} className="w-full py-2 rounded-xl bg-sky-400/15 text-sky-200 text-[13px] font-bold flex items-center justify-center gap-1.5">
                  <CalendarHeart size={13} /> Promise an Outing in 2 Days (Calendar)
                </button>
                {partnerStages && (
                  <button onClick={() => onAction("RELATIONSHIP_STEP", { npcId: def.id, step: "END" })} className="w-full py-1.5 text-[11px] text-slate-500 font-semibold">End relationship respectfully</button>
                )}
              </div>

              {!def.romanceCapable && (
                <p className="text-[12px] text-sky-200 bg-sky-400/10 p-2.5 rounded-xl leading-relaxed flex gap-2">
                  <ShieldCheck size={15} className="shrink-0 mt-0.5" />
                  {def.name.split(" ")[0]} prefers strictly platonic friendship & professional collaboration (or keeps personal boundaries with investors). You can always build trust and do business with her.
                </p>
              )}
            </SectionCard>
          )}

          {proposalBudget && (
            <Modal open={!!proposalBudget} onClose={() => setProposalBudget(null)} title={`Propose to ${def.name}`} subtitle="Choose ring budget — sincerity matters more than price">
              <div className="space-y-2">
                {[
                  { id: "simple", label: "Simple Meaningful Ring", price: 50000, note: "Minimal elegance — great for grounded, low-materialism characters." },
                  { id: "classic", label: "Classic Solitaire Ring", price: 250000, note: "Timeless and refined." },
                  { id: "diamond", label: "Rare Designer Diamond Ring", price: 1250000, note: "Extravagant luxury statement." },
                ].map((r) => (
                  <button key={r.id} onClick={() => { onAction("RELATIONSHIP_STEP", { npcId: def.id, step: "PROPOSE", option: r.id }); setProposalBudget(null); }} className="w-full text-left p-3 rounded-xl bg-white/5 border border-white/10 hover:border-rose-400/50">
                    <div className="flex justify-between text-[13px] font-bold text-white"><span>{r.label}</span><span className="text-amber-300">{formatINR(r.price, true)}</span></div>
                    <p className="text-[12px] text-slate-400 mt-1">{r.note}</p>
                  </button>
                ))}
              </div>
            </Modal>
          )}

          {weddingStyle && (
            <Modal open={!!weddingStyle} onClose={() => setWeddingStyle(null)} title="Plan Your Wedding" subtitle={`Marriage is optional — a lifelong consensual milestone`}>
              <div className="space-y-2">
                {[
                  { id: "intimate", label: "Warm Heritage Courtyard Wedding", price: 300000, note: "Close family & friends, authentic Gujarati warmth." },
                  { id: "grand", label: "Grand Royal Palace Destination Wedding", price: 15000000, note: "3-day celebration fit for business royalty." },
                ].map((w) => (
                  <button key={w.id} onClick={() => { onAction("RELATIONSHIP_STEP", { npcId: def.id, step: "MARRY", option: w.id }); setWeddingStyle(null); }} className="w-full text-left p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex justify-between text-[13px] font-bold text-white"><span>{w.label}</span><span className="text-amber-300">{formatINR(w.price, true)}</span></div>
                    <p className="text-[12px] text-slate-400 mt-1">{w.note}</p>
                  </button>
                ))}
              </div>
            </Modal>
          )}
        </div>
      )}

      {tab === "dates" && (
        <div className="space-y-2.5">
          <div className="rounded-xl bg-white/5 p-2.5 flex items-center justify-between text-[12px]">
            <span className="text-slate-300">{avail.free ? <span className="text-emerald-300 font-semibold">She's free right now</span> : avail.reason}</span>
            <div className="flex gap-1 bg-slate-900 rounded-lg p-0.5">
              <button onClick={() => setSubMode("NOW")} className={`px-2 py-1 rounded ${subMode === "NOW" ? "bg-white/15 text-white" : "text-slate-400"}`}>Now</button>
              <button onClick={() => setSubMode("EVENING")} className={`px-2 py-1 rounded ${subMode === "EVENING" ? "bg-white/15 text-white" : "text-slate-400"}`}>Free Time</button>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 px-1">One shared outing per game day keeps time meaningful. Simple affordable dates build trust just as much as expensive ones!</p>
          {dateList.map((d) => {
            const bestMatch = def.idealDateTags.includes(d.tag);
            const lockedStage = n.stage < d.minStage;
            return (
              <div key={d.id} className={`rounded-xl bg-white/5 border ${bestMatch ? "border-rose-400/35" : "border-white/10"} p-3 space-y-1.5 ${lockedStage ? "opacity-65" : ""}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-bold text-white">{d.name}</p>
                  <Badge tone={d.category === "simple" ? "green" : d.category === "luxury" ? "gold" : "blue"}>{d.category}</Badge>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{d.desc}</p>
                <div className="flex justify-between text-[11px] text-slate-300 font-mono-num">
                  <span>{formatINR(d.cost)} • {d.hours}h • {d.dressCode}</span>
                  {bestMatch && <span className="text-rose-300 font-sans font-bold">♥ Her favourite style</span>}
                </div>
                <button
                  disabled={lockedStage}
                  onClick={() => onAction("PLAN_DATE", { npcId: def.id, dateId: d.id, mode: subMode, withRomanticIntent: true })}
                  className={`w-full py-2 rounded-lg text-[13px] font-bold ${lockedStage ? "bg-white/5 text-slate-500" : "bg-rose-400/20 text-rose-200 border border-rose-400/30"}`}
                >
                  {lockedStage ? `Unlocks at ${STAGE_LABELS[d.minStage]}` : `Go Together (${formatINR(d.cost)})`}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === "gifts" && (
        <div className="space-y-3">
          <SectionCard>
            <h4 className="text-[13px] font-bold text-white mb-2 flex items-center gap-1.5"><Gift size={14} className="text-rose-300" /> Thoughtful Gifts</h4>
            <div className="grid grid-cols-3 gap-2">
              {[
                { mode: "FLOWERS", label: "Fresh Flowers", cost: 850 },
                { mode: "BOOK", label: "Curated Book", cost: 1100 },
                { mode: "CHOCOLATE", label: "Fine Chocolates", cost: 650 },
              ].map((g) => (
                <button key={g.mode} onClick={() => onAction("GIVE_GIFT", { npcId: def.id, mode: g.mode })} className="py-2.5 rounded-xl bg-white/5 border border-white/10 text-center">
                  <p className="text-[11px] font-bold text-white">{g.label}</p>
                  <p className="text-[11px] text-emerald-300 font-mono-num mt-1">{formatINR(g.cost)}</p>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">Wait ~2 days between gifts. Giving too frequently or too expensively early on can be declined — especially by grounded characters.</p>
          </SectionCard>
          <SectionCard>
            <h4 className="text-[13px] font-bold text-white mb-2">Gift From Your Wardrobe (Delivers Item Permanently)</h4>
            <div className="space-y-1.5 max-h-64 overflow-y-auto thin-scroll">
              {state.wardrobe.filter((w) => w.delivered).length === 0 && <p className="text-[12px] text-slate-500">No wardrobe items delivered yet.</p>}
              {state.wardrobe.filter((w) => w.delivered).map((w, i) => {
                const it = FASHION_ITEMS.find((f) => f.id === w.itemId);
                if (!it) return null;
                return (
                  <div key={`${w.itemId}-${i}`} className="flex items-center justify-between bg-white/5 rounded-lg px-2.5 py-2 text-[13px]">
                    <div><p className="text-white font-semibold">{it.brand} {it.name}</p><p className="text-[11px] text-slate-400">{it.category} • {formatINR(it.price)}</p></div>
                    <button onClick={() => onAction("GIVE_GIFT", { npcId: def.id, mode: "ITEM", itemId: it.id })} className="px-2.5 py-1.5 rounded-lg bg-rose-400/20 text-rose-200 text-[11px] font-bold">Give</button>
                  </div>
                );
              })}
            </div>
          </SectionCard>
          {n.giftsGiven.length > 0 && (
            <SectionCard className="text-[12px] text-slate-300">
              <p className="font-bold text-white mb-1">Gifts She Has Kept From You</p>
              {n.giftsGiven.slice(-8).map((g, i) => <p key={i}>• {g}</p>)}
            </SectionCard>
          )}
        </div>
      )}

      {tab === "memories" && (
        <div className="space-y-3">
          <SectionCard className="space-y-2">
            <h4 className="text-[13px] font-bold text-white">What {def.name.split(" ")[0]} Remembers</h4>
            {n.memories.length === 0 && <p className="text-[12px] text-slate-400">Your shared history is just beginning.</p>}
            {n.memories.map((m, i) => (
              <div key={i} className="flex items-start gap-2 text-[12px] bg-white/5 rounded-lg p-2.5">
                <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded shrink-0 ${m.type === "BROKEN_PROMISE" || m.type === "CONFLICT" ? "bg-rose-500/20 text-rose-300" : m.type === "DATE" || m.type === "MILESTONE" ? "bg-rose-400/15 text-rose-200" : "bg-emerald-400/15 text-emerald-300"}`}>{m.type}</span>
                <div className="flex-1"><p className="text-slate-200">{m.text}</p><p className="text-[11px] text-slate-500 mt-0.5">Day {m.day}</p></div>
              </div>
            ))}
          </SectionCard>
          <SectionCard className="text-[13px] space-y-1">
            <p className="font-bold text-white">Your Personal Goal Together (Her Ambition)</p>
            <Meter value={n.goalProgress} color="#f4b844" />
            <p className="text-[11px] text-slate-400">{def.goals} (career progress {Math.round(n.goalProgress)}%)</p>
          </SectionCard>
        </div>
      )}
    </div>
  );
}

function StatLine({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-[12px] mb-1"><span className="text-slate-300">{label}</span><span className="font-bold font-mono-num text-white">{Math.round(value)}/100</span></div>
      <Meter value={value} color={color} height="h-1.5" />
    </div>
  );
}

function PostVisual({ tag, city }: { tag: string; city: string }) {
  const palettes: Record<string, [string, string]> = {
    PHOTOGRAPHY: ["#f59e0b", "#1e1b4b"],
    MARKETS: ["#12d992", "#0f172a"],
    TECH: ["#38bdf8", "#1e1b4b"],
    ART: ["#fb7185", "#7c3aed"],
    LIFESTYLE: ["#f4b844", "#1e293b"],
  };
  const [c1, c2] = palettes[tag] || palettes.LIFESTYLE;
  return (
    <div className="rounded-xl h-36 relative overflow-hidden border border-white/10 flex items-end p-3" style={{ background: `linear-gradient(135deg, ${c1}bb, ${c2})` }}>
      <svg viewBox="0 0 400 120" className="absolute inset-0 w-full h-full opacity-65" preserveAspectRatio="none">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => <rect key={i} x={i * 43} y={70 - (i * 13 % 50)} width="28" height="120" fill="#090d18" opacity="0.65" />)}
        {tag === "MARKETS" && <polyline points="20,95 80,70 130,80 195,35 250,50 320,15 385,25" fill="none" stroke="#12d992" strokeWidth="4" />}
        {tag === "PHOTOGRAPHY" && <circle cx="290" cy="42" r="26" fill="#fde68a" opacity="0.8" />}
        {tag === "ART" && <circle cx="140" cy="55" r="36" fill="#fde047" opacity="0.4" />}
      </svg>
      <div className="relative z-10 text-[11px] font-bold text-white bg-black/45 backdrop-blur rounded-full px-2.5 py-1">{tag} • {city}</div>
    </div>
  );
}

/** Private moments stay private: the screen goes dark and it is morning. */
function StayNight({ state, name, onAsk }: { state: GameState; name: string; onAsk: () => void }) {
  const [dark, setDark] = useState(false);
  const askedOn = React.useRef<number | null>(null);
  useEffect(() => {
    if (askedOn.current === null || state.day === askedOn.current) return;
    askedOn.current = null;
    setDark(true);
  }, [state.day]);
  useEffect(() => {
    if (!dark) return;
    const timer = setTimeout(() => setDark(false), 3200);
    return () => clearTimeout(timer);
  }, [dark]);
  const evening = state.minuteOfDay >= 1140 || state.minuteOfDay <= 120;
  return (
    <>
      <button disabled={!evening} onClick={() => { askedOn.current = state.day; onAsk(); }} className="w-full py-2.5 rounded-xl bg-rose-400/20 text-rose-100 text-[13px] font-bold disabled:opacity-50">{evening ? "Ask her to stay the night" : "Ask her to stay the night (after 7 PM)"}</button>
      {dark && (
        <div className="fixed inset-0 z-[115] bg-black flex items-center justify-center p-8 text-center animate-in-up" role="status">
          <p className="text-lg text-slate-200 leading-relaxed">You turn off the lights. The rest of the night belongs to you and {name}.</p>
        </div>
      )}
    </>
  );
}

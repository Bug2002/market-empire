"use client";

import React, { useState } from "react";
import { MapPin, Moon, Dumbbell, Footprints, BookOpen, Briefcase, GraduationCap, Plane, Sparkles, Compass, Home as HomeIcon, Trophy } from "lucide-react";
import type { GameState } from "@/game/types";
import { PROPERTY_MAP, HOME_UPGRADES, JOB_ROLES, FREELANCE_GIGS, COURSES, CITIES, ELECTRONICS } from "@/game/data/lifestyle";
import { CITY_SPOTS, dailyLivingCostEstimate, getWorkShiftPay } from "@/game/engine/life";
import { STAGES, computeNetWorth, computeStageNumber, formatINR, getPlayerStyleScore } from "@/game/utils";
import { cityPhoto, photoUrl } from "@/game/data/photos";
import { isUnlocked } from "@/game/progression";
import { AssetPhoto } from "./AssetPhoto";
import { Gate } from "./Missions";
import { PropertyScene } from "./PropertyScene";
import { Badge, Fold, Meter, Modal, SectionCard } from "./ui";

type ActionFn = (type: string, extra?: Record<string, any>) => void;

export default function LifeWorldView({
  state,
  onAction,
  onNavigate,
  onOpenMessages,
  focusSub,
}: {
  state: GameState;
  onAction: ActionFn;
  onNavigate: (target: string, refId?: string) => void;
  onOpenMessages: (threadId?: string) => void;
  focusSub?: string;
}) {
  const [tab, setTab] = useState<"home" | "city" | "career">("home");
  const [showUpgrades, setShowUpgrades] = useState(false);
  const [showRooms, setShowRooms] = useState(false);
  const [showRoadmap, setShowRoadmap] = useState(false);
  const [travelMode, setTravelMode] = useState<"ECONOMY" | "BUSINESS" | "JET">("ECONOMY");

  React.useEffect(() => {
    if (focusSub === "city") setTab("city");
    else if (focusSub === "career") setTab("career");
    else if (focusSub === "home") setTab("home");
  }, [focusSub]);

  const nw = computeNetWorth(state);
  const stage = computeStageNumber(state);
  const st = STAGES[stage - 1];
  const nextStage = STAGES[stage]; // undefined at 5
  const progressPct = nextStage ? Math.min(100, ((nw - st.minNetWorth) / Math.max(1, nextStage.minNetWorth - st.minNetWorth)) * 100) : 100;
  const home = PROPERTY_MAP[state.homePropertyId] || PROPERTY_MAP["rented-room"];
  const living = dailyLivingCostEstimate(state);
  const shiftPay = getWorkShiftPay(state);
  const style = getPlayerStyleScore(state);
  const job = JOB_ROLES.find((j) => j.id === state.jobId) || JOB_ROLES[0];

  const handleHotspot = (id: string) => {
    setShowRooms(false);
    switch (id) {
      case "sleep": onAction("SLEEP"); break;
      case "work": onAction("WORK_SHIFT"); break;
      case "gym": onAction("WELLNESS", { kind: "GYM" }); break;
      case "walk": onAction("WELLNESS", { kind: "WALK" }); break;
      case "read": onAction("WELLNESS", { kind: "READ" }); break;
      case "markets": onNavigate("markets"); break;
      case "wardrobe": onNavigate("wardrobe"); break;
      case "vehicles":
      case "garage-cars": onNavigate("vehicles"); break;
      case "ailab": onNavigate("ailab"); break;
      case "business": onNavigate("business"); break;
      case "startup": onNavigate("startups"); break;
      case "social":
      case "date": onNavigate("social"); break;
      case "study": setTab("career"); break;
      case "upgrades": setShowUpgrades(true); break;
      case "chat-maa": onOpenMessages("maa"); break;
      default: break;
    }
  };

  return (
    <div className="space-y-3 pb-4">
      <div className="flex gap-1 bg-[#0c1422] p-1 rounded-2xl border border-white/10">
        {[
          { id: "home", label: "Home", icon: HomeIcon },
          { id: "city", label: "City", icon: Compass },
          { id: "career", label: "Work", icon: GraduationCap },
        ].filter((t) => t.id !== "city" || isUnlocked(state, "city")).map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} onClick={() => setTab(t.id as any)} className={`flex-1 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 ${tab === t.id ? "bg-emerald-400 text-slate-950" : "text-slate-300"}`}>
              <Icon size={15} />{t.label}
            </button>
          );
        })}
      </div>

      {tab === "home" && (
        <div className="space-y-3 animate-in-up">
          <div className="relative rounded-2xl overflow-hidden border border-white/10">
            <AssetPhoto id={home.id} alt={home.name} className="w-full h-48 block" />
            <div className="absolute inset-x-0 bottom-0 p-3 pt-10 bg-gradient-to-t from-black/90 to-transparent flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="text-base font-bold text-white">{home.name.replace(" (Starter)", "")}</p>
                <p className="text-[13px] text-slate-300">{home.location}</p>
              </div>
              <button onClick={() => setShowRooms(true)} className="px-3 py-2 rounded-lg bg-white/15 text-white text-[13px] font-bold shrink-0">Look inside</button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <ActionTile icon={Briefcase} label="Work" sub={shiftPay > 0 ? `Earn ${formatINR(shiftPay)}` : "Find a job first"} color="text-emerald-300" onClick={() => (shiftPay > 0 ? onAction("WORK_SHIFT") : setTab("career"))} />
            <ActionTile icon={Moon} label="Sleep" sub="More energy" color="text-indigo-300" onClick={() => onAction("SLEEP")} />
            <ActionTile icon={Footprints} label="Walk" sub="Less stress" color="text-sky-300" onClick={() => onAction("WELLNESS", { kind: "WALK" })} />
            <ActionTile icon={Dumbbell} label="Workout" sub="₹350, relaxes more" color="text-orange-300" onClick={() => onAction("WELLNESS", { kind: "GYM" })} />
          </div>

          <SectionCard className="space-y-2.5">
            <div className="flex justify-between items-center text-[13px]">
              <span className="font-bold text-white">How you feel</span>
              <span className="text-slate-400">Living costs {formatINR(living.total)} a day</span>
            </div>
            <Bar label="Energy" val={state.energy} color="#f4b844" />
            <Bar label="Stress" val={state.stress} color={state.stress > 70 ? "#ff5a72" : "#38bdf8"} invertText />
            <Bar label="Happiness" val={state.happiness} color="#12d992" />
          </SectionCard>

          <Fold title="Skills, style and home">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[13px] font-bold text-white">Skills</h3>
              <span className="text-[11px] text-emerald-300 font-semibold">Finance Lv 4 unlocks Shorts</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[13px]">
              <SkillBox label="Finance & Trading" val={state.skills.finance} note={state.skills.finance >= 4 ? "Margin shorts unlocked" : `${(4 - state.skills.finance).toFixed(0)} Lv to Shorting`} />
              <SkillBox label="Coding & Tech" val={state.skills.coding} note="Boosts freelance & AI" />
              <SkillBox label="Negotiation" val={state.skills.negotiation} note="Startup valuations" />
              <SkillBox label="Discipline" val={state.skills.discipline} note="Risk consistency" />
            </div>
          </div>

          {isUnlocked(state, "shopping") && <div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[13px] font-bold text-white">Current Outfit Impression</h3>
                <p className="text-[12px] text-slate-400 mt-0.5">{style.dressLabel} • Style score {style.score}/100</p>
              </div>
              <button onClick={() => onNavigate("wardrobe")} className="px-3 py-2 rounded-xl bg-rose-400/15 text-rose-200 text-[13px] font-bold">Wardrobe</button>
            </div>
            <button onClick={() => setShowUpgrades(true)} className="mt-2.5 w-full py-2 rounded-xl bg-white/5 border border-white/10 text-[13px] font-semibold text-slate-200">View & Install Home Amenities ({state.homeUpgrades.length})</button>
          </div>}
            <button onClick={() => setShowRoadmap(true)} className="w-full py-2.5 rounded-xl bg-white/5 text-[13px] font-semibold text-slate-200">See the five stages of wealth</button>
          </Fold>
        </div>
      )}

      {tab === "city" && (
        <Gate feature="city" state={state}>
        <div className="space-y-3 animate-in-up">
          {/* Stylised open-world city card */}
          <div className="rounded-2xl overflow-hidden border border-white/10 bg-[#0d1828] relative">
            <AssetPhoto src={cityPhoto(["Gandhinagar", "Goa"].includes(state.currentCity) ? "Ahmedabad" : state.currentCity)} alt={state.currentCity} className="w-full h-44" />
            <div className="absolute top-3 left-3 bg-slate-950/80 rounded-xl px-3 py-1.5 border border-white/10">
              <p className="text-[11px] text-emerald-300 uppercase font-bold">Current City</p>
              <p className="text-sm font-extrabold text-white">{state.currentCity}</p>
            </div>
            <div className="absolute bottom-3 right-3 bg-slate-950/80 rounded-xl px-3 py-1.5 border border-white/10 text-[11px] text-slate-300">
              Home: {home.location}
            </div>
          </div>

          {state.currentCity === "Ahmedabad" || state.currentCity === "Gandhinagar" ? (
            <SectionCard>
              <h3 className="text-[13px] font-bold text-white mb-1">Places to visit</h3>
              <div className="space-y-2">
                {CITY_SPOTS.map((s) => (
                  <div key={s.id} className="rounded-xl bg-white/5 border border-white/10 p-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-white">{s.name}</p>
                      <p className="text-[11px] text-slate-400 leading-snug mt-0.5">{s.desc}</p>
                      <p className="text-[11px] text-emerald-300 mt-1">{s.cost === 0 ? "Free" : formatINR(s.cost)} • {s.hours}h • Stress {s.stress}</p>
                    </div>
                    <button data-tour="visit" onClick={() => onAction("VISIT_SPOT", { spotId: s.id })} className="px-3 py-2 rounded-xl bg-emerald-400 text-slate-950 text-[13px] font-bold shrink-0">Visit</button>
                  </div>
                ))}
              </div>
            </SectionCard>
          ) : (
            <SectionCard className="space-y-2">
              <p className="text-[13px] font-bold text-white">You are currently travelling in {state.currentCity}</p>
              <p className="text-[13px] text-slate-400">Attend exclusive summits in Social → Events or fly back to Ahmedabad to visit your local spots.</p>
              <button onClick={() => onAction("TRAVEL_CITY", { cityId: "Ahmedabad", mode: "ECONOMY" })} className="w-full py-2.5 rounded-xl bg-emerald-400 text-slate-950 text-[13px] font-bold">Fly Back to Ahmedabad</button>
            </SectionCard>
          )}

          {isUnlocked(state, "travel") && <Gate feature="travel" state={state}>
          <SectionCard className="space-y-2">
            <h3 className="text-[13px] font-bold text-white flex items-center gap-1.5"><Plane size={14} className="text-sky-300" /> International & Domestic Travel</h3>
            <div className="flex gap-1 bg-white/5 rounded-lg p-1">
              {(["ECONOMY", "BUSINESS", "JET"] as const).map((m) => (
                <button key={m} onClick={() => setTravelMode(m)} className={`flex-1 py-1.5 rounded-md text-[11px] font-bold ${travelMode === m ? "bg-sky-400 text-slate-950" : "text-slate-300"}`}>{m === "JET" ? "Private Jet" : m}</button>
              ))}
            </div>
            {CITIES.map((c) => {
              const isHere = state.currentCity === c.id;
              const locked = stage < c.unlockStage;
              const cost = travelMode === "ECONOMY" ? c.ticketCost : travelMode === "BUSINESS" ? Math.round(c.ticketCost * 3.2) : state.privateJetOwned ? 450000 : Math.max(180000, Math.round(c.ticketCost * 18));
              return (
                <div key={c.id} className={`rounded-xl p-2.5 border overflow-hidden ${isHere ? "bg-emerald-400/10 border-emerald-400/30" : "bg-white/5 border-white/10"}`}>
                  <AssetPhoto src={cityPhoto(c.id)} alt={c.name} className="w-full h-28 rounded-lg mb-2" />
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-[13px] font-bold text-white">{c.name}</p>
                      <p className="text-[11px] text-slate-400">{c.region}</p>
                    </div>
                    {isHere ? <Badge tone="green">Here</Badge> : locked ? <Badge tone="amber">Stage {c.unlockStage}</Badge> : null}
                  </div>
                  <p className="text-[12px] text-slate-300 mt-1">{c.desc}</p>
                  {!isHere && (
                    <div className="flex items-center justify-between mt-2 text-[12px]">
                      <span className="font-mono-num text-slate-200">{c.ticketCost === 0 && travelMode !== "JET" ? "Home" : formatINR(cost, true)} • {travelMode === "JET" ? Math.max(1.5, Math.round(c.travelHours * 0.55)) : c.travelHours}h</span>
                      <button onClick={() => onAction("TRAVEL_CITY", { cityId: c.id, mode: travelMode })} className="px-3 py-1.5 rounded-lg bg-sky-400 text-slate-950 font-bold text-[13px]">Fly</button>
                    </div>
                  )}
                </div>
              );
            })}
          </SectionCard>
          </Gate>}

          {isUnlocked(state, "aviation") && <Gate feature="aviation" state={state}>
          <SectionCard className="space-y-2.5">
            <h3 className="text-[13px] font-bold text-white flex items-center gap-1.5"><Sparkles size={14} className="text-amber-300" /> Private Aviation</h3>
            <div className="rounded-xl bg-white/5 p-2.5">
              <div className="flex justify-between text-[13px] font-bold text-white"><span>Executive Jet Membership</span><span className="text-amber-300">₹18 Cr</span></div>
              <p className="text-[11px] text-slate-400 mt-1">Unlocks fast JET travel hops on all routes with huge time savings and prestige.</p>
              <button disabled={state.jetMembership} onClick={() => onAction("BUY_AVIATION", { kind: "JET_CARD" })} className={`mt-2 w-full py-1.5 rounded-lg text-[13px] font-bold ${state.jetMembership ? "bg-emerald-400/15 text-emerald-300" : "bg-white/10 text-white"}`}>{state.jetMembership ? "Owned • Membership Active" : "Buy Jet Membership"}</button>
            </div>
            <div className="rounded-xl bg-white/5 p-2.5">
              <AssetPhoto src={photoUrl("jet")} alt="Gulfstream private jet" className="w-full h-36 rounded-lg mb-2" />
              <div className="flex justify-between text-[13px] font-bold text-white"><span>Gulfstream G700 Private Jet</span><span className="text-amber-300">₹520 Cr</span></div>
              <p className="text-[11px] text-slate-400 mt-1">Stage 5 asset. Reduces JET hop cost to just ₹4.5 lakh fuel & crew, travel times cut by 45%.</p>
              <button disabled={state.privateJetOwned} onClick={() => onAction("BUY_AVIATION", { kind: "PRIVATE_JET" })} className={`mt-2 w-full py-1.5 rounded-lg text-[13px] font-bold ${state.privateJetOwned ? "bg-emerald-400/15 text-emerald-300" : "bg-amber-400 text-slate-950"}`}>{state.privateJetOwned ? "G700 Parked at Private Terminal" : "Buy Gulfstream G700"}</button>
            </div>
          </SectionCard>
          </Gate>}
        </div>
        </Gate>
      )}

      {tab === "career" && (
        <div className="space-y-3 animate-in-up">
          <SectionCard className="space-y-2.5">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[11px] text-emerald-300 uppercase font-bold">Current Occupation</p>
                <h3 className="text-sm font-bold text-white">{job.title}</h3>
              </div>
              <Badge tone="green">{job.salaryMonthly > 0 ? `${formatINR(job.salaryMonthly, true)}/mo` : "Self-employed"}</Badge>
            </div>
            <p className="text-[12px] text-slate-400">{job.desc}</p>
            <div className="flex justify-between text-[13px] bg-slate-950/50 rounded-lg p-2.5">
              <span className="text-slate-300">Worked today: {state.workedTodayHours.toFixed(1)}h / 10h</span>
              <span className="text-amber-300">Energy {Math.round(state.energy)}%</span>
            </div>
            <Meter value={state.workedTodayHours} max={10} color="#12d992" />
            {shiftPay > 0 && <button data-tour="work" onClick={() => onAction("WORK_SHIFT")} className="w-full py-3 rounded-xl bg-emerald-400 text-slate-950 font-extrabold text-[13px]">Work a shift, earn {formatINR(shiftPay)}</button>}
          </SectionCard>

          <SectionCard>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[13px] font-bold text-white flex items-center gap-1.5"><BookOpen size={14} className="text-amber-300" /> Courses</h3>
              <button onClick={() => onAction("WELLNESS", { kind: "READ" })} className="text-[11px] text-emerald-300 font-semibold">Read for free</button>
            </div>
            <div className="space-y-2">
              {COURSES.map((c) => (
                <div key={c.id} className="bg-white/5 rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-bold text-white">{c.name}</p>
                    <p className="text-[11px] text-slate-400">{c.desc}</p>
                    <p className="text-[11px] text-amber-300 mt-1">{formatINR(c.cost)} • {c.hours}h • +{c.gain} {c.skill}</p>
                  </div>
                  <button data-tour="learn" onClick={() => onAction("STUDY", { courseId: c.id })} className="px-2.5 py-2 rounded-xl bg-amber-400 text-slate-950 text-[13px] font-bold shrink-0">Learn</button>
                </div>
              ))}
            </div>
          </SectionCard>

          <Fold title="Freelance jobs"><div>
            
            <p className="text-[11px] text-slate-400 mb-2">Rates scale with your Coding skill and laptop power. Better laptops = higher client rates!</p>
            <div className="space-y-2">
              {FREELANCE_GIGS.map((g) => {
                const locked = state.skills.coding < g.req && state.skills.finance < g.req;
                const laptop = ELECTRONICS.find((e) => e.id === state.equippedLaptop)?.compute || 8;
                const inet = state.internetPlan === "leased-1g" ? 1.08 : state.internetPlan === "fiber-300" ? 0.92 : 0.75;
                const estPay = Math.round(g.pay * (1 + laptop / 220) * (1 + (g.financeGain > 0 ? state.skills.finance : state.skills.coding) / 350) * inet);
                return (
                  <div key={g.id} className={`rounded-xl p-2.5 border ${locked ? "bg-white/3 border-white/5 opacity-60" : "bg-white/5 border-white/10"}`}>
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-[13px] font-bold text-white">{g.title}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{g.desc}</p>
                      </div>
                      <p className="text-[13px] font-bold font-mono-num text-emerald-300 shrink-0 ml-2">{formatINR(estPay)}</p>
                    </div>
                    <div className="flex items-center justify-between mt-2 text-[11px]">
                      <span className="text-slate-400">{g.hours}h • +{g.skillGain} {g.skill === "coding" ? "Coding" : "Finance"} {locked ? `• Needs Lv ${g.req}` : ""}</span>
                      <button disabled={locked} onClick={() => onAction("DO_GIG", { gigId: g.id })} className={`px-2.5 py-1 rounded-lg font-bold ${locked ? "bg-white/5 text-slate-500" : "bg-emerald-400/20 text-emerald-200"}`}>Do Gig</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div></Fold>

          <Fold title="Better full-time jobs"><div>
            
            <div className="space-y-2">
              {JOB_ROLES.filter((j) => j.id !== "unemployed").map((j) => {
                const can = state.skills.finance >= j.financeReq && state.skills.coding >= j.codingReq;
                return (
                  <div key={j.id} className="bg-white/5 rounded-xl p-2.5 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[13px] font-bold text-white">{j.title}</p>
                      <p className="text-[11px] text-emerald-300 font-semibold">{formatINR(j.salaryMonthly, true)}/month</p>
                      <p className="text-[11px] text-slate-400">Needs Finance {j.financeReq} • Coding {j.codingReq}</p>
                    </div>
                    {state.jobId === j.id ? <Badge tone="green">Current</Badge> : <button onClick={() => onAction("APPLY_JOB", { jobId: j.id })} className={`px-2.5 py-1.5 rounded-lg text-[12px] font-bold ${can ? "bg-sky-400 text-slate-950" : "bg-white/10 text-slate-400"}`}>Apply</button>}
                  </div>
                );
              })}
            </div>
          </div></Fold>




        </div>
      )}

      <Modal open={showRooms} onClose={() => setShowRooms(false)} title="Your home" subtitle="Choose a room, then tap a label.">
        <PropertyScene state={state} onHotspot={handleHotspot} />
      </Modal>

      {/* Home Upgrades Modal */}
      <Modal open={showUpgrades} onClose={() => setShowUpgrades(false)} title="Home Renovation & Amenities" subtitle="Install upgrades in properties you OWN to customise rooms and unlock luxury experiences">
        <div className="space-y-2">
          {HOME_UPGRADES.map((u) => {
            const owned = state.homeUpgrades.some((h) => h.id === u.id && (h.propertyId === state.homePropertyId || !h.propertyId));
            return (
              <div key={u.id} className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1.5">
                <div className="flex justify-between items-center">
                  <p className="text-[13px] font-bold text-white">{u.name}</p>
                  <Badge tone={owned ? "green" : "slate"}>{owned ? "Installed" : `${u.room}`}</Badge>
                </div>
                <p className="text-[12px] text-slate-400">{u.effect}</p>
                <div className="flex justify-between items-center pt-1">
                  <span className="text-[13px] font-mono-num font-bold text-amber-300">{formatINR(u.cost, true)} • Comfort +{u.comfort}</span>
                  {!owned && <button onClick={() => onAction("BUY_HOME_UPGRADE", { upgradeId: u.id })} className="px-3 py-1.5 rounded-lg bg-emerald-400 text-slate-950 text-[13px] font-bold">Install</button>}
                </div>
              </div>
            );
          })}
        </div>
      </Modal>

      {/* 5 Stage Roadmap */}
      <Modal open={showRoadmap} onClose={() => setShowRoadmap(false)} title="Market Empire — 5-Stage Journey" subtitle="Progression is earned through trading, business, startups, property & lifestyle milestones">
        <div className="space-y-2.5">
          {STAGES.map((s) => {
            const reached = stage >= s.stage;
            return (
              <div key={s.stage} className={`rounded-2xl p-3.5 border ${reached ? "bg-emerald-400/10 border-emerald-400/35" : "bg-white/5 border-white/10"}`}>
                <div className="flex justify-between items-center">
                  <span className="text-[13px] font-extrabold" style={{ color: reached ? s.color : "#cbd5e1" }}>{s.title}</span>
                  <Badge tone={reached ? "green" : "slate"}>{reached ? "Unlocked" : `≥ ${formatINR(s.minNetWorth, true)}`}</Badge>
                </div>
                <p className="text-[13px] text-slate-200 mt-1.5">{s.tagline}</p>
                <p className="text-[12px] text-slate-400 mt-1">{s.nextHint}</p>
              </div>
            );
          })}
          <div className="rounded-2xl bg-amber-400/10 border border-amber-400/30 p-3 text-[12px] text-amber-100 space-y-1">
            <p className="font-bold flex items-center gap-1.5"><Trophy size={14} /> Billionaire & Ultra-Billionaire Math</p>
            <p>₹100 crore = ₹1,00,00,00,000 = 1 billion Indian rupees (Stage 5 milestone!). Ultimate stretch goal: ₹8,500+ crore ≈ US$1 billion.</p>
          </div>
          {state.achievements.length > 0 && (
            <div className="text-[12px] text-slate-400">Achievements unlocked: <b className="text-emerald-300">{state.achievements.length}</b></div>
          )}
        </div>
      </Modal>
    </div>
  );
}

function ActionTile({ icon: Icon, label, sub, color, onClick }: any) {
  return (
    <button onClick={onClick} className="rounded-2xl bg-[#101a2a] border border-white/10 p-3 flex items-center gap-3 text-left active:scale-95 transition">
      <Icon size={24} className={`${color} shrink-0`} />
      <span className="min-w-0">
        <span className="block text-sm font-bold text-white">{label}</span>
        <span className="block text-[13px] text-slate-400">{sub}</span>
      </span>
    </button>
  );
}

function Bar({ label, val, color, invertText }: { label: string; val: number; color: string; invertText?: boolean }) {
  return (
    <div>
      <div className="flex justify-between text-[12px] mb-1"><span className="text-slate-300">{label}</span><span className={`font-bold font-mono-num ${invertText && val > 75 ? "text-rose-300" : "text-white"}`}>{Math.round(val)}%</span></div>
      <Meter value={val} color={color} />
    </div>
  );
}

function SkillBox({ label, val, note }: { label: string; val: number; note: string }) {
  return (
    <div className="rounded-xl bg-white/5 p-2.5">
      <p className="text-[11px] text-slate-400">{label}</p>
      <p className="text-base font-extrabold text-white font-mono-num">Lv {val.toFixed(1)}</p>
      <p className="text-[11px] text-emerald-300">{note}</p>
    </div>
  );
}

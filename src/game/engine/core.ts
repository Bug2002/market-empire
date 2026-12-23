import type { GameState, NotificationItem, Thread, GameAction } from "../types";
import { isUnlocked, tabFeature } from "../progression";
import { CHARACTER_MAP } from "../data/characters";
import { computeNetWorth, computeStageNumber, formatINR, getDayOfWeek } from "../utils";

export function rand(state: GameState): number {
  // Mulberry32 PRNG with persisted seed
  let t = (state.rngSeed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randNormal(state: GameState): number {
  const u1 = Math.max(1e-9, rand(state));
  const u2 = rand(state);
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function uid(prefix = "id"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function pushNotification(
  state: GameState,
  input: { title: string; body: string; app?: string; kind?: NotificationItem["kind"]; targetTab?: string; refId?: string }
) {
  // Stay quiet about parts of the game the player has not reached yet
  const feature = tabFeature(input.targetTab);
  if (feature && !isUnlocked(state, feature)) return;
  const notif: NotificationItem = {
    id: uid("ntf"),
    day: state.day,
    minute: state.minuteOfDay,
    title: input.title,
    body: input.body,
    app: input.app || "Notifications",
    kind: input.kind || "SYSTEM",
    read: false,
    targetTab: input.targetTab,
    refId: input.refId,
  };
  state.notifications.unshift(notif);
  if (state.notifications.length > 120) state.notifications.length = 120;
}

export function getThreads(state: GameState): Thread[] {
  return state.threads || [];
}

export function ensureThread(
  state: GameState,
  opts: { id: string; senderName: string; role: string; category: Thread["category"]; avatar?: string }
): Thread {
  let th = state.threads.find((t) => t.id === opts.id);
  if (!th) {
    th = {
      id: opts.id,
      senderName: opts.senderName,
      role: opts.role,
      category: opts.category,
      avatar: opts.avatar,
      unread: 0,
      messages: [],
      choices: [],
    };
    state.threads.push(th);
  }
  return th;
}

export function addMessageToThread(
  state: GameState,
  threadId: string,
  body: string,
  isPlayer = false,
  meta?: { senderName?: string; role?: string; category?: Thread["category"]; avatar?: string; choices?: { id: string; label: string }[]; live?: boolean }
) {
  const npc = CHARACTER_MAP[threadId];
  const th = ensureThread(state, {
    id: threadId,
    senderName: meta?.senderName || npc?.name || (threadId === "maa" ? "Maa (Kiranben)" : threadId === "rajesh" ? "Rajeshbhai Patel" : threadId === "bank" ? "Shakti Bank Notifications" : threadId === "corp" ? "Investor Relations (Simulated)" : threadId),
    role: meta?.role || npc?.profession || (threadId === "maa" ? "Family • Ahmedabad" : threadId === "rajesh" ? "Neighbour & Retired Trader" : "Simulated Corporate Desk"),
    category: meta?.category || (npc ? "ROMANCE_SOCIAL" : threadId === "maa" ? "FAMILY" : threadId === "bank" ? "BANKING" : "BUSINESS"),
    avatar: meta?.avatar || npc?.avatar,
  });
  th.messages.push({
    id: uid("msg"),
    day: state.day,
    minute: state.minuteOfDay,
    from: isPlayer ? state.playerName : th.senderName,
    body,
    isPlayer,
  });
  if (th.messages.length > 80) th.messages.splice(0, th.messages.length - 80);
  // Answers in an open chat are already being read
  if (!isPlayer && !meta?.live) {
    th.unread += 1;
    pushNotification(state, {
      title: isPlayer ? "Sent" : th.senderName,
      body: body.length > 130 ? `${body.slice(0, 127)}...` : body,
      app: "Messages",
      kind: th.category === "ROMANCE_SOCIAL" ? "MESSAGE" : "CEO",
      targetTab: "messages",
      refId: threadId,
    });
  }
  if (meta?.choices) th.choices = meta.choices;
}

export function addMemory(state: GameState, npcId: string, text: string, type: NonNullable<GameState["npcs"][string]["memories"]>[number]["type"]) {
  const npc = state.npcs[npcId];
  if (!npc) return;
  npc.memories.unshift({ day: state.day, text, type });
  if (npc.memories.length > 60) npc.memories.length = 60;
}

export function addCalendarItem(
  state: GameState,
  item: Omit<GameState["calendar"][number], "id">
) {
  state.calendar.push({ ...item, id: uid("cal") });
  state.calendar = state.calendar.filter((c) => c.day >= state.day - 2).slice(-240);
}

export function addThreadChoices(
  state: GameState,
  threadId: string,
  choices: { id: string; label: string }[]
) {
  const th = state.threads.find((t) => t.id === threadId);
  if (th) th.choices = choices;
}

export function meetNpc(state: GameState, npcId: string, reason?: string): boolean {
  const def = CHARACTER_MAP[npcId];
  const npc = state.npcs[npcId];
  if (!def || !npc || npc.met) return false;
  npc.met = true;
  npc.connectionAccepted = true;
  npc.lastInteractionDay = state.day;
  npc.memories.push({ day: state.day, text: `First met${reason ? ` — ${reason}` : ` in ${def.city}`}`, type: "MILESTONE" });
  addMessageToThread(state, npcId, def.introMessage);
  pushNotification(state, {
    title: `New connection: ${def.name}`,
    body: `${def.profession} • ${def.age} yrs. ${reason || "Met through your social circle"}.`,
    app: "Pulse",
    kind: "MESSAGE",
    targetTab: "social",
    refId: npcId,
  });
  return true;
}

export function checkMilestonesAndSocialTriggers(state: GameState) {
  const nw = computeNetWorth(state);
  const hit = (key: string) => state.milestonesHit.includes(key);
  const mark = (key: string) => {
    if (!state.milestonesHit.includes(key)) state.milestonesHit.push(key);
  };
  const addAchievement = (title: string, body: string, key: string) => {
    if (state.achievements.includes(key)) return;
    state.achievements.push(key);
    pushNotification(state, { title, body, app: "Achievements", kind: "ACHIEVEMENT", targetTab: "home" });
  };

  const nwMilestones = [
    { key: "nw-1l", value: 100000, label: "₹1 lakh", text: "Your net worth crossed ₹1,00,000 — your first lakh from a small rented room in Ahmedabad." },
    { key: "nw-10l", value: 1000000, label: "₹10 lakh", text: "Congratulations! Net worth crossed ₹10 lakh (₹10,00,000). Founders and local business circles are beginning to notice." },
    { key: "nw-1cr", value: 10000000, label: "₹1 crore", text: "Milestone unlocked: your net worth has crossed ₹1 crore! Private investor meetings and premium property listings are now open." },
    { key: "nw-10cr", value: 100000000, label: "₹10 crore", text: "Congratulations! Your portfolio and holdings have crossed ₹10 crore — financial media desks are requesting commentary." },
    { key: "nw-100cr", value: 1000000000, label: "₹100 crore (₹1 Billion)", text: "Billionaire in rupees: net worth crossed ₹100 crore (₹1,00,00,00,000)! Global summits and private estates await." },
  ];
  for (const m of nwMilestones) {
    if (nw >= m.value && !hit(m.key)) {
      mark(m.key);
      addAchievement(`${m.label} Net Worth`, m.text, m.key);
      state.reputation += m.value >= 10000000 ? 12 : 3;
      state.followers += m.value >= 10000000 ? 4800 : 650;
    }
  }

  const stage = computeStageNumber(state);
  for (let s = 2; s <= stage; s++) {
    if (!hit(`stage-${s}`)) {
      mark(`stage-${s}`);
      addAchievement(`Stage ${s} Unlocked`, `Welcome to ${["", "", "The Growing Trader", "The Professional Investor", "The Entrepreneur", "The Billionaire"][s]}.`, `stage-${s}`);
      state.reputation += s * 5;
      if (s === 3) {
        addMessageToThread(state, "corp", "Simulated Financial Weekly Bulletin: Net worth of emerging Ahmedabad investor crosses ₹50 lakh; invites now open for regional investor forums.", false, {
          senderName: "Finance Chronicle (Simulated Feed)",
          role: "Simulated Financial Media",
          category: "CORPORATE_SIM",
        });
        meetNpc(state, "isabella", "Invited you to an enterprise AI dinner after noticing your investment research");
        state.invitations.push({
          id: uid("inv"),
          eventId: "bengaluru-ai-summit",
          title: "Personal Invite: India AI & DeepTech Founders Summit",
          day: state.day + 3,
          deadlineDay: state.day + 20,
          location: "Koramangala Tech Forum, Bengaluru",
          dressCode: "Smart Casual",
          cost: 36000,
          description: "You have been shortlisted for a founder and investor table at the Bengaluru AI summit based on your portfolio growth.",
          status: "PENDING",
        });
        pushNotification(state, { title: "Business Invitation", body: "You have been shortlisted for an exclusive founders and investors networking event in Bengaluru.", app: "Events", kind: "INVITATION", targetTab: "events" });
      }
    }
  }

  // Contextual character milestone messages
  const triggerMap: Record<string, string> = {
    "nw-10l": "networth-10l",
    "stage-3": "stage-3",
    "ai-lab-2": "ai-lab-2",
    "stage-5": "stage-5",
    "company-registered": "company-registered",
  };
  for (const [mKey, trig] of Object.entries(triggerMap)) {
    const usedKey = `msgtrig-${mKey}`;
    if (hit(mKey) && !hit(usedKey)) {
      mark(usedKey);
      for (const [npcId, npc] of Object.entries(state.npcs)) {
        if (!npc.met) continue;
        const def = CHARACTER_MAP[npcId];
        const msg = def?.milestoneMessages.find((mm) => mm.trigger === trig);
        if (msg) addMessageToThread(state, npcId, msg.text);
      }
    }
  }

  // Organic meeting opportunities unlocked by real stage/reputation and location
  for (const [npcId, npc] of Object.entries(state.npcs)) {
    const def = CHARACTER_MAP[npcId];
    if (!def || npc.met) continue;
    // Initial accessible local connections slowly reach out as player studies/meets locally
    if (def.unlockStage <= 1 && state.skills.finance + state.skills.coding >= 8 && state.day >= 3 && rand(state) < 0.05) {
      meetNpc(state, npcId, `Connected through ${def.city} ${def.profession === "Doctor (Cardiologist)" ? "community wellness circle" : "local community network"}`);
    }
  }

  // Sunday Maa call/message
  if (getDayOfWeek(state) === 0 && state.minuteOfDay >= 1080 && !hit(`maa-${state.day}`)) {
    mark(`maa-${state.day}`);
    const nwText = nw < 200000 ? "Beta, take care of your savings. Job ki tension na le, ghar ka khayal rakh." : nw < 10000000 ? "Your neighbour told me you're doing shares and laptops! So proud of you. Eat properly, not only instant noodles." : "We saw the nice house photos you sent. Wealth is good — keep your heart kind and come home for Gujarati thali soon.";
    addMessageToThread(state, "maa", nwText);
  }

  // Gentle mentor support during crash
  if (state.regime === "Market Crash" && !hit(`crash-tip-${Math.floor(state.day / 30)}`)) {
    mark(`crash-tip-${Math.floor(state.day / 30)}`);
    addMessageToThread(state, "rajesh", `Markets look scary today (${state.regime}). Rajeshbhai advice: don't use borrowed money to catch falling knives. Liquidity is king in Ahmedabad and everywhere.`);
    if (state.npcs.meera?.met) addMessageToThread(state, "meera", `Crash regimes aren't the time for ego. Check your unrealised losses and margin risk.`);
  }
  void formatINR;
}

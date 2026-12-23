import type { GameAction, GameState } from "./types";
import { PROPERTY_MAP } from "./data/lifestyle";
import { computeNetWorth } from "./utils";

export type Feature =
  | "city" | "markets" | "social" | "shopping" | "hacking" | "events" | "signals" | "crypto" | "property"
  | "ailab" | "startups" | "travel" | "mining" | "business" | "vehicles" | "aviation";

export const FEATURE_NAMES: Record<Feature, string> = {
  city: "City Map", markets: "Stock Market", social: "Social Life", shopping: "Fashion & Electronics",
  events: "Events", hacking: "Dark Web", signals: "Trading Signals", crypto: "Crypto Trading", property: "Real Estate", ailab: "AI Lab",
  startups: "Startup Investing", travel: "Travel", mining: "Crypto Mining", business: "Your Own Company",
  vehicles: "Car Showrooms", aviation: "Private Aviation",
};

export interface Mission {
  id: string;
  title: string;
  how: string;
  /** Where the Go button takes the player. */
  target: string;
  reward: number;
  unlocks: Feature[];
  progress: (s: GameState) => { value: number; goal: number; money?: boolean };
}

const count = (s: GameState, ...types: string[]) => types.reduce((n, t) => n + (s.progress.counts[t] ?? 0), 0);
const worth = (goal: number): Mission["progress"] => (s) => ({ value: computeNetWorth(s), goal, money: true });
const ownsHome = (s: GameState, min: number) =>
  s.ownedProperties.some((p) => p.mode === "BUY" && (PROPERTY_MAP[p.id]?.buyPrice ?? 0) >= min);

/** Completed strictly in order: finishing one raises the level and opens the next part of the game. */
export const MISSIONS: Mission[] = [
  { id: "shift", title: "Earn your first pay", how: "Work one shift at your data entry job.", target: "career", reward: 1000, unlocks: ["city"], progress: (s) => ({ value: count(s, "WORK_SHIFT"), goal: 1 }) },
  { id: "explore", title: "Step outside", how: "Visit any place on the Ahmedabad city map.", target: "travel", reward: 1000, unlocks: ["social"], progress: (s) => ({ value: count(s, "VISIT_SPOT"), goal: 1 }) },
  { id: "study", title: "Learn before you trade", how: "Finish one course in Job & Study.", target: "career", reward: 1500, unlocks: ["markets"], progress: (s) => ({ value: count(s, "STUDY"), goal: 1 }) },
  { id: "stock", title: "Buy your first share", how: "Buy at least one share of any company.", target: "markets", reward: 2000, unlocks: ["shopping", "signals"], progress: (s) => ({ value: s.tradeHistory.some((t) => t.assetType === "STOCK") ? 1 : 0, goal: 1 }) },
  { id: "shop", title: "Treat yourself", how: "Order any clothing or gadget.", target: "fashion", reward: 2000, unlocks: ["events"], progress: (s) => ({ value: count(s, "BUY_FASHION", "BUY_ELECTRONIC"), goal: 1 }) },
  { id: "event", title: "Meet the right people", how: "Attend any event.", target: "events", reward: 3000, unlocks: ["crypto"], progress: (s) => ({ value: s.attendedEventIds.length, goal: 1 }) },
  { id: "nw50k", title: "Build a safety net", how: "Reach ₹50,000 net worth by working, freelancing and investing.", target: "career", reward: 5000, unlocks: ["property"], progress: worth(50000) },
  { id: "move", title: "Leave the small room", how: "Rent or buy a studio apartment or better.", target: "properties", reward: 10000, unlocks: ["ailab", "hacking"], progress: (s) => ({ value: (PROPERTY_MAP[s.homePropertyId]?.tier ?? 0) >= 3 ? 1 : 0, goal: 1 }) },
  { id: "model", title: "Train your first AI model", how: "Start a training run and let it finish.", target: "ailab", reward: 10000, unlocks: ["startups"], progress: (s) => ({ value: s.models.filter((m) => m.status === "READY").length, goal: 1 }) },
  { id: "startup", title: "Back a founder", how: "Agree terms with a startup and sign the investment.", target: "startups", reward: 15000, unlocks: ["travel"], progress: (s) => ({ value: Object.keys(s.startupInvestments).length, goal: 1 }) },
  { id: "travel", title: "See another city", how: "Fly to any city outside Ahmedabad.", target: "travel", reward: 20000, unlocks: ["mining"], progress: (s) => ({ value: s.unlockedLocations.some((c) => c !== "Ahmedabad") ? 1 : 0, goal: 1 }) },
  { id: "nw5l", title: "Become a growing trader", how: "Reach ₹5 lakh net worth.", target: "markets", reward: 25000, unlocks: ["business"], progress: worth(500000) },
  { id: "company", title: "Start your own company", how: "Register a company in any industry.", target: "business", reward: 100000, unlocks: ["vehicles"], progress: (s) => ({ value: s.businesses.length, goal: 1 }) },
  { id: "car", title: "Buy your first luxury car", how: "Buy any car from a showroom.", target: "vehicles", reward: 100000, unlocks: [], progress: (s) => ({ value: count(s, "BUY_VEHICLE") || s.ownedVehicles.length, goal: 1 }) },
  { id: "nw1cr", title: "Join the crorepati club", how: "Reach ₹1 crore net worth.", target: "markets", reward: 200000, unlocks: [], progress: worth(1e7) },
  { id: "own", title: "Own your home", how: "Buy any property.", target: "properties", reward: 300000, unlocks: [], progress: (s) => ({ value: ownsHome(s, 1) ? 1 : 0, goal: 1 }) },
  { id: "nw10cr", title: "Think bigger", how: "Reach ₹10 crore net worth.", target: "business", reward: 1000000, unlocks: ["aviation"], progress: worth(1e8) },
  { id: "villa", title: "Live like a tycoon", how: "Buy a penthouse, villa or mansion worth ₹25 crore or more.", target: "properties", reward: 2500000, unlocks: [], progress: (s) => ({ value: ownsHome(s, 2.5e8) ? 1 : 0, goal: 1 }) },
  { id: "nw100cr", title: "Billionaire", how: "Reach ₹100 crore net worth.", target: "markets", reward: 10000000, unlocks: [], progress: worth(1e9) },
];

export const playerLevel = (s: GameState) => s.progress.done.length + 1;
export const currentMission = (s: GameState): Mission | undefined => MISSIONS[s.progress.done.length];
/** Level at which a feature opens. */
export const unlockLevel = (f: Feature) => MISSIONS.findIndex((m) => m.unlocks.includes(f)) + 2;
export const isUnlocked = (s: GameState, f: Feature) => s.progress.allOpen || playerLevel(s) >= unlockLevel(f);

const ACTION_FEATURE: Record<string, Feature> = {
  VISIT_SPOT: "city",
  SEND_FRIEND_REQUEST: "social", CREATE_POST: "social", PLAN_DATE: "social", GIVE_GIFT: "social", RELATIONSHIP_STEP: "social",
  ATTEND_EVENT: "events",
  HACK_START: "hacking", HACK_TOOLS: "hacking",
  SIGNALS_SUBSCRIBE: "signals", SIGNALS_AUTO: "signals", SIGNALS_BUY: "signals", LONG_INVEST: "signals",
  BUY_FASHION: "shopping", BUY_ELECTRONIC: "shopping", BUY_INTERNET: "shopping", BUY_SOFTWARE: "shopping",
  RENT_PROPERTY: "property", BUY_PROPERTY: "property", BUY_HOME_UPGRADE: "property",
  UPGRADE_LAB: "ailab", TRAIN_MODEL: "ailab", CREATE_AGENT: "ailab",
  NEGOTIATE_STARTUP: "startups", SIGN_STARTUP_DEAL: "startups", FOLLOW_ON_STARTUP: "startups",
  TRAVEL_CITY: "travel", BUY_AVIATION: "aviation",
  BUY_RIG: "mining", UPGRADE_MINING_FACILITY: "mining", EXPAND_POWER_COOLING: "mining", CHANGE_TARIFF: "mining", MINING_LAND_TECH: "mining", STAKE_CRYPTO: "mining",
  REGISTER_BUSINESS: "business", BUY_VEHICLE: "vehicles",
};

export function lockedFeature(s: GameState, a: GameAction): Feature | null {
  // An event can take the player to another city, so flying home is always allowed
  if (a.type === "TRAVEL_CITY" && a.cityId === "Ahmedabad") return null;
  const f = a.type === "PLACE_ORDER" ? (a.assetType === "CRYPTO" ? "crypto" : "markets") : ACTION_FEATURE[a.type];
  return f && !isUnlocked(s, f) ? f : null;
}

const TAB_FEATURE: Record<string, Feature> = {
  hacking: "hacking", markets: "markets", mystocks: "markets", signals: "signals", events: "events", startups: "startups", ailab: "ailab", mining: "mining",
  business: "business", properties: "property", vehicles: "vehicles", fashion: "shopping", wardrobe: "shopping", tech: "shopping",
};
export const tabFeature = (tab?: string): Feature | undefined => (tab ? TAB_FEATURE[tab] : undefined);

export function recordAction(s: GameState, type: string) {
  s.progress.counts[type] = (s.progress.counts[type] ?? 0) + 1;
}

/** Completes every mission whose goal is met, in order, and pays the rewards. */
export function advanceMissions(s: GameState): Mission[] {
  const finished: Mission[] = [];
  for (let m = currentMission(s); m; m = currentMission(s)) {
    const p = m.progress(s);
    if (p.value < p.goal) break;
    s.progress.done.push(m.id);
    s.cash += m.reward;
    finished.push(m);
  }
  return finished;
}

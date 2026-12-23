import type { GameState, OwnedProperty, OwnedVehicle, RelationshipStage } from "../types";
import {
  FASHION_ITEMS,
  ELECTRONICS,
  INTERNET_PLANS,
  SOFTWARE_PLANS,
  VEHICLES,
  VEHICLE_MAP,
  PROPERTIES,
  PROPERTY_MAP,
  HOME_UPGRADES,
  JOB_ROLES,
  FREELANCE_GIGS,
  COURSES,
  CITIES,
  PAINT_COLORS,
} from "../data/lifestyle";
import { CHARACTER_MAP, CHARACTERS, DATE_MAP, DIALOGUE_OPTIONS, STAGE_LABELS } from "../data/characters";
import { SOCIAL_EVENTS, STARTUPS } from "../data/ventures";
import {
  computeNetWorth,
  computeStageNumber,
  formatINR,
  getDayOfWeek,
  getPlayerStyleScore,
  computeMaxGarageSlots,
  getVehicleResale,
} from "../utils";
import { moveBank } from "./bank";
import { isAsleep, replyTo, spontaneousText } from "./chat";
import {
  addCalendarItem,
  addMemory,
  addMessageToThread,
  addThreadChoices,
  meetNpc,
  pushNotification,
  rand,
  randNormal,
  uid,
} from "./core";

export type AdvanceFn = (minutes: number) => void;
type Res = { ok: boolean; message: string };

export const CITY_SPOTS = [
  { id: "riverfront", name: "Sabarmati Riverfront", city: "Ahmedabad", cost: 0, hours: 2, interest: "art", stress: -12, happiness: 8, desc: "Walk along the promenade with a camera. Artists and photographers frequent sunrise and sunset.", npcIds: ["kavita", "aisha"] },
  { id: "navrangpura-cafe", name: "Navrangpura Book Café", city: "Ahmedabad", cost: 380, hours: 2, interest: "tech", stress: -10, happiness: 7, desc: "Filter coffee, fiction shelves and freelance developers working on laptops.", npcIds: ["kavita", "ananya"] },
  { id: "finance-hub", name: "GIFT City Fintech Promenade", city: "Ahmedabad", cost: 1500, hours: 3, interest: "finance", stress: -4, happiness: 6, desc: "Visit India's financial services district, grab coffee and network with analysts.", npcIds: ["meera", "ananya"] },
  { id: "art-quarter", name: "Khadia Heritage & Art Lane", city: "Ahmedabad", cost: 250, hours: 3, interest: "art", stress: -14, happiness: 10, desc: "Pol house architecture, small galleries and craft studios in the old walled city.", npcIds: ["aisha", "kavita"] },
  { id: "health-park", name: "Sabarmati Park Morning Run", city: "Ahmedabad", cost: 0, hours: 1.5, interest: "fitness", stress: -16, happiness: 10, desc: "Fresh air and runners. Doctors and fitness enthusiasts jog here at dawn.", npcIds: ["neha"] },
  { id: "gir-couture", name: "Law Garden & Designer Boutiques", city: "Ahmedabad", cost: 900, hours: 3, interest: "fashion", stress: -8, happiness: 9, desc: "Browse handloom textiles, contemporary designers and style pop-ups.", npcIds: ["riya", "kavita"] },
];

export function markInterest(state: GameState, tag: string) {
  const key = `interest-${tag}`;
  if (!state.milestonesHit.includes(key)) state.milestonesHit.push(key);
}

// ==================== SHOPPING & WARDROBE ====================

export function buyFashion(state: GameState, args: { itemId: string; express?: boolean }): Res {
  const item = FASHION_ITEMS.find((f) => f.id === args.itemId);
  if (!item) return { ok: false, message: "Item not found." };
  const fee = item.price >= 5000 ? 0 : 79;
  const expressFee = args.express ? (item.price >= 50000 ? 4999 : 399) : 0;
  const total = item.price + fee + expressFee;
  if (state.cash < total) return { ok: false, message: `Need ${formatINR(total)} for ${item.brand} ${item.name}${args.express ? " (express delivery)" : ""}.` };
  state.cash -= total;
  const hours = args.express ? Math.max(2, Math.round(item.deliveryHours * 0.3)) : item.deliveryHours;
  const absMin = (state.day - 1) * 1440 + state.minuteOfDay + hours * 60;
  state.deliveries.push({ id: uid("del"), kind: "FASHION", itemId: item.id, label: `${item.brand} ${item.name}`, arriveAtAbsMin: absMin, cost: total });
  return { ok: true, message: `Ordered ${item.brand} ${item.name} (${formatINR(total)}). Estimated delivery in ${hours}h — track it and receive a phone notification.` };
}

export function buyElectronic(state: GameState, args: { itemId: string; express?: boolean }): Res {
  const item = ELECTRONICS.find((e) => e.id === args.itemId);
  if (!item) return { ok: false, message: "Electronics item not found." };
  const shipFee = item.price > 50000 ? 0 : 199;
  const expressFee = args.express ? Math.round(item.price * 0.04) : 0;
  const total = item.price + shipFee + expressFee;
  if (state.cash < total) return { ok: false, message: `Insufficient funds (${formatINR(total)} required).` };
  state.cash -= total;
  const hours = args.express ? Math.max(3, Math.round(item.deliveryHours * 0.35)) : item.deliveryHours;
  const absMin = (state.day - 1) * 1440 + state.minuteOfDay + hours * 60;
  state.deliveries.push({ id: uid("del"), kind: "ELECTRONIC", itemId: item.id, label: `${item.brand} ${item.name}`, arriveAtAbsMin: absMin, cost: total });
  return { ok: true, message: `${item.name} dispatched from store! Arrives in ~${hours} game hours (${formatINR(total)} paid).` };
}

export function tickDeliveries(state: GameState) {
  const absNow = (state.day - 1) * 1440 + state.minuteOfDay;
  const remaining = [];
  for (const d of state.deliveries) {
    if (absNow >= d.arriveAtAbsMin) {
      if (d.kind === "FASHION") {
        state.wardrobe.push({ itemId: d.itemId, boughtDay: state.day, deliveredDay: state.day, delivered: true });
        const it = FASHION_ITEMS.find((f) => f.id === d.itemId);
        if (it && (!state.equipped[it.slot] || it.prestige > (FASHION_ITEMS.find((f) => f.id === state.equipped[it.slot])?.prestige || 0))) {
          // Auto-equip only everyday essentials (top/bottom/shoes), leave luxury accessories to player choice
          if (["top", "bottom", "shoes"].includes(it.slot)) state.equipped[it.slot] = it.id;
        }
      } else {
        if (!state.ownedElectronics.includes(d.itemId)) state.ownedElectronics.push(d.itemId);
        const el = ELECTRONICS.find((e) => e.id === d.itemId);
        if (el?.type === "PHONE" && el.price > (ELECTRONICS.find((e) => e.id === state.equippedPhone)?.price || 0)) {
          state.equippedPhone = el.id;
        }
        if (el?.type === "LAPTOP" && el.compute > (ELECTRONICS.find((e) => e.id === state.equippedLaptop)?.compute || 0)) {
          state.equippedLaptop = el.id;
        }
      }
      pushNotification(state, { title: `Package Delivered 📦`, body: `${d.label} has been delivered to your residence in ${state.currentCity}. Added to your ${d.kind === "FASHION" ? "wardrobe" : "device collection"}.`, app: "Shopping", kind: "PROPERTY", targetTab: d.kind === "FASHION" ? "wardrobe" : "tech" });
    } else {
      remaining.push(d);
    }
  }
  state.deliveries = remaining;
}

export function equipFashion(state: GameState, args: { itemId?: string; slot?: string }): Res {
  if (args.slot && !args.itemId) {
    if (["top", "bottom", "shoes"].includes(args.slot)) return { ok: false, message: "You must wear clothes in this slot — choose an item to swap!" };
    delete state.equipped[args.slot];
    return { ok: true, message: `Removed ${args.slot} accessory from your outfit.` };
  }
  const item = FASHION_ITEMS.find((f) => f.id === args.itemId);
  if (!item) return { ok: false, message: "Item not found." };
  if (!state.wardrobe.some((w) => w.itemId === item.id && w.delivered)) return { ok: false, message: "You don't own this item yet (or it is still in delivery)." };
  // Formal suit / outerwear: Formal Suit category occupies outerwear slot
  state.equipped[item.slot] = item.id;
  return { ok: true, message: `Equipped ${item.brand} ${item.name}.` };
}

export function saveOutfit(state: GameState, args: { name: string }): Res {
  const name = (args.name || "").trim().slice(0, 32);
  if (!name) return { ok: false, message: "Give your outfit preset a name." };
  state.savedOutfits = state.savedOutfits.filter((o) => o.name !== name);
  state.savedOutfits.unshift({ name, slots: { ...state.equipped } });
  state.savedOutfits = state.savedOutfits.slice(0, 8);
  return { ok: true, message: `Saved outfit preset "${name}" to your wardrobe.` };
}

export function applyOutfit(state: GameState, args: { name: string }): Res {
  const o = state.savedOutfits.find((x) => x.name === args.name);
  if (!o) return { ok: false, message: "Saved outfit not found." };
  for (const id of Object.values(o.slots)) {
    if (!state.wardrobe.some((w) => w.itemId === id && w.delivered)) return { ok: false, message: "One or more pieces from this saved outfit are no longer in your wardrobe." };
  }
  state.equipped = { ...o.slots };
  return { ok: true, message: `Changed into "${o.name}".` };
}

export function equipElectronic(state: GameState, args: { itemId: string }): Res {
  const item = ELECTRONICS.find((e) => e.id === args.itemId);
  if (!item) return { ok: false, message: "Device not found." };
  if (!state.ownedElectronics.includes(item.id)) return { ok: false, message: "You do not own this device." };
  if (item.type === "PHONE") {
    state.equippedPhone = item.id;
    return { ok: true, message: `Switched active smartphone to ${item.brand} ${item.name}. Your phone interface updates its look and badge.` };
  }
  if (item.type === "LAPTOP") {
    state.equippedLaptop = item.id;
    return { ok: true, message: `Switched primary laptop to ${item.name} (+${item.compute} compute productivity score).` };
  }
  return { ok: true, message: `${item.name} connected to your home setup.` };
}

export function buyInternetOrSoftware(state: GameState, args: { kind: "INTERNET" | "SOFTWARE"; id: string }): Res {
  const list = args.kind === "INTERNET" ? INTERNET_PLANS : SOFTWARE_PLANS;
  const plan = list.find((p) => p.id === args.id);
  if (!plan) return { ok: false, message: "Plan not found." };
  if (state.bank < plan.price) return { ok: false, message: `Setup fee is ${formatINR(plan.price)}. You have ${formatINR(state.bank)} in your bank account — deposit money in your bank first.` };
  moveBank(state, -plan.price, `${args.kind === "INTERNET" ? "Internet plan" : "Trading software"}: ${plan.name}`);
  if (args.kind === "INTERNET") state.internetPlan = plan.id;
  else state.tradingSoftware = plan.id;
  return { ok: true, message: `Activated ${plan.name} (${formatINR(plan.price)} deducted from your bank account; ₹${plan.monthly.toLocaleString("en-IN")}/month billed daily pro-rata).` };
}

// ==================== REAL ESTATE & UPGRADES ====================

export function buyHomeUpgrade(state: GameState, args: { upgradeId: string }): Res {
  const up = HOME_UPGRADES.find((u) => u.id === args.upgradeId);
  if (!up) return { ok: false, message: "Upgrade not found." };
  const currentOwned = state.ownedProperties.find((p) => p.id === state.homePropertyId && p.mode === "BUY");
  if (!currentOwned) return { ok: false, message: "You can renovate and add permanent amenities to properties you OWN, not your rented room." };
  if (state.homeUpgrades.some((u) => u.id === up.id && (u.propertyId === state.homePropertyId || !u.propertyId))) {
    return { ok: false, message: "You already installed this amenity here." };
  }
  const style = PROPERTY_MAP[state.homePropertyId]?.style;
  if (up.id === "up-pool" && !["house", "villa", "mansion", "estate", "penthouse"].includes(style || "")) {
    return { ok: false, message: "Swimming pool requires a house, villa, penthouse, mansion or estate with terrace/ground space." };
  }
  if (state.cash < up.cost) return { ok: false, message: `Renovation & installation cost is ${formatINR(up.cost, true)}.` };
  state.cash -= up.cost;
  state.homeUpgrades.push({ id: up.id, room: up.room, boughtDay: state.day, propertyId: state.homePropertyId });
  state.happiness = Math.min(100, state.happiness + Math.min(10, up.comfort / 3));
  pushNotification(state, { title: `Home Upgraded: ${up.name}`, body: `Installed in your ${PROPERTY_MAP[state.homePropertyId]?.name}. Walk through your rooms to explore!`, app: "Property", kind: "PROPERTY", targetTab: "home" });
  return { ok: true, message: `Installed ${up.name}! Walk through your home to see it in your rooms.` };
}

export function rentProperty(state: GameState, args: { id: string }): Res {
  const def = PROPERTY_MAP[args.id];
  if (!def || def.rentMonthly <= 0) return { ok: false, message: "This property cannot be rented." };
  const alreadyOwnedHere = state.ownedProperties.some((p) => p.id === def.id && p.mode === "BUY");
  if (alreadyOwnedHere) return { ok: false, message: "You already own this property — move in for free without paying rent." };
  if (state.homePropertyId === def.id && state.ownedProperties.some((p) => p.id === def.id && p.mode === "RENT")) {
    return { ok: true, message: "You are already living here on rent." };
  }
  const deposit = def.rentMonthly * 2;
  if (state.cash < deposit) return { ok: false, message: `Landlord requires a refundable security deposit of ${formatINR(deposit)} (2 months rent).` };
  // Refund previous rental deposit
  const prevRentals = state.ownedProperties.filter((p) => p.mode === "RENT");
  for (const pr of prevRentals) {
    const refund = pr.depositPaid || (PROPERTY_MAP[pr.id]?.rentMonthly || 0) * 2;
    state.cash += refund;
  }
  state.ownedProperties = state.ownedProperties.filter((p) => p.mode !== "RENT");
  state.cash -= deposit;
  const tenancy: OwnedProperty = { id: def.id, acquiredDay: state.day, mode: "RENT", loanPrincipal: 0, emiMonthly: 0, monthlyRent: def.rentMonthly, depositPaid: deposit };
  state.ownedProperties.push(tenancy);
  state.homePropertyId = def.id;
  if (!state.unlockedLocations.includes(def.city)) state.unlockedLocations.push(def.city);
  state.currentCity = def.city === "Goa" || def.city === "Gandhinagar" ? def.city : def.city;
  return { ok: true, message: `Moved into ${def.name} in ${def.city}! Paid ${formatINR(deposit)} refundable deposit. Monthly rent ${formatINR(def.rentMonthly, true)} (debited daily pro-rata).` };
}

export function estimateHomeLoan(buyPrice: number, downPct: number): { downPayment: number; closingCosts: number; principal: number; emi: number; rate: number } {
  const downPayment = Math.round(buyPrice * (downPct / 100));
  const closingCosts = Math.round(buyPrice * 0.055); // stamp duty, registration & legal
  const principal = Math.max(0, buyPrice - downPayment);
  const r = 0.0875 / 12; // 8.75% p.a. home loan
  const n = 240; // 20 years
  const emi = principal > 0 ? Math.round(principal * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1)) : 0;
  return { downPayment, closingCosts, principal, emi, rate: 8.75 };
}

export function buyProperty(state: GameState, args: { id: string; finance?: boolean; downPct?: number }): Res {
  const def = PROPERTY_MAP[args.id];
  if (!def || def.buyPrice <= 0) return { ok: false, message: "This residence is rental-only and not for sale." };
  if (state.ownedProperties.some((p) => p.id === def.id && p.mode === "BUY")) return { ok: false, message: "You already own this property!" };
  const finance = !!args.finance && def.loanMaxLtv > 0;
  const downPct = finance ? Math.max(100 * (1 - def.loanMaxLtv), Math.min(85, Number(args.downPct) || (1 - def.loanMaxLtv) * 100)) : 100;
  const loan = estimateHomeLoan(def.buyPrice, downPct);
  const cashNeeded = finance ? loan.downPayment + loan.closingCosts : def.buyPrice + loan.closingCosts;
  if (state.cash < cashNeeded) return { ok: false, message: `Need ${formatINR(cashNeeded, true)} in liquid cash (${finance ? `down payment ${formatINR(loan.downPayment, true)} + stamp duty/registration ${formatINR(loan.closingCosts, true)}` : "full payment + stamp duty/registration"}).` };

  if (finance && loan.principal > 0) {
    const salaryMap: Record<string, number> = { "data-entry": 28000, "retail-associate": 19000, "junior-analyst": 68000, "software-dev": 85000, "ib-analyst": 195000, "quant-researcher": 420000 };
    const salary = salaryMap[state.jobId] || 0;
    const passiveMonthly = Math.max(0, state.businesses.reduce((s, b) => s + Math.max(0, b.lastMonthProfit) * (b.playerEquityPct / 100) * 0.2, 0));
    const monthlyCapacity = salary + passiveMonthly + computeNetWorth(state) * 0.004;
    if (state.creditScore < 600 || monthlyCapacity * 0.55 < loan.emi) {
      return { ok: false, message: `Home loan rejected (8.75% p.a., 20 yrs EMI ${formatINR(loan.emi, true)}). Bank requires income/asset cash flow supporting EMI (max ~${formatINR(monthlyCapacity * 0.55, true)}). Choose higher down payment or pay cash.` };
    }
  }

  state.cash -= cashNeeded;
  // Refund any rental deposit
  for (const pr of state.ownedProperties.filter((p) => p.mode === "RENT")) {
    state.cash += pr.depositPaid || (PROPERTY_MAP[pr.id]?.rentMonthly || 0) * 2;
  }
  state.ownedProperties = state.ownedProperties.filter((p) => p.mode !== "RENT");
  state.ownedProperties.push({
    id: def.id,
    acquiredDay: state.day,
    mode: "BUY",
    loanPrincipal: finance ? loan.principal : 0,
    emiMonthly: finance ? loan.emi : 0,
    monthlyRent: 0,
  });
  state.homePropertyId = def.id;
  state.unlockedLocations = Array.from(new Set([...state.unlockedLocations, def.city]));
  state.currentCity = def.city === "Gandhinagar" || def.city === "Goa" ? def.city : def.city;
  state.reputation = Math.min(1000, state.reputation + (def.tier >= 5 ? 18 : def.tier >= 4 ? 6 : 3));
  state.happiness = Math.min(100, state.happiness + 14);
  if (def.tier >= 5 && !state.milestonesHit.includes("luxury-property")) state.milestonesHit.push("luxury-property");
  pushNotification(state, {
    title: `Keys Handed Over: ${def.name}`,
    body: `${def.location} • ${def.bedrooms} BHK • ${def.areaSqFt.toLocaleString("en-IN")} sq.ft. Now your primary home! Walk through every room to explore.`,
    app: "Property",
    kind: "PROPERTY",
    targetTab: "home",
  });
  return { ok: true, message: `Bought ${def.name} for ${formatINR(def.buyPrice, true)}! You are now moving in.${finance ? ` Home loan EMI ${formatINR(loan.emi, true)}/month.` : ""}` };
}

export function moveInOwnedProperty(state: GameState, args: { id: string }): Res {
  const owned = state.ownedProperties.find((p) => p.id === args.id && p.mode === "BUY");
  const def = PROPERTY_MAP[args.id];
  if (!owned || !def) return { ok: false, message: "You do not own this property." };
  for (const pr of state.ownedProperties.filter((p) => p.mode === "RENT")) {
    state.cash += pr.depositPaid || (PROPERTY_MAP[pr.id]?.rentMonthly || 0) * 2;
  }
  state.ownedProperties = state.ownedProperties.filter((p) => p.mode !== "RENT");
  state.homePropertyId = def.id;
  owned.monthlyRent = 0; // stop leasing out this property so you can live in it
  state.currentCity = def.city;
  if (!state.unlockedLocations.includes(def.city)) state.unlockedLocations.push(def.city);
  return { ok: true, message: `Moved into your property at ${def.name}, ${def.city}.` };
}

export function toggleLeaseProperty(state: GameState, args: { id: string }): Res {
  const owned = state.ownedProperties.find((p) => p.id === args.id && p.mode === "BUY");
  const def = PROPERTY_MAP[args.id];
  if (!owned || !def) return { ok: false, message: "You do not own this property." };
  if (state.homePropertyId === def.id) return { ok: false, message: "You live here! Move into another property before leasing this one out." };
  if ((owned.monthlyRent || 0) > 0) {
    owned.monthlyRent = 0;
    return { ok: true, message: `Ended rental listing on ${def.name}. It is now vacant for your own use.` };
  }
  owned.monthlyRent = def.rentMonthly;
  return { ok: true, message: `Leased out ${def.name}! Expected gross rent ${formatINR(def.rentMonthly, true)}/mo (credited daily net of 10% TDS; maintenance still paid).` };
}

export function sellProperty(state: GameState, args: { id: string }): Res {
  const idx = state.ownedProperties.findIndex((p) => p.id === args.id && p.mode === "BUY");
  if (idx < 0) return { ok: false, message: "You do not own this property." };
  const op = state.ownedProperties[idx];
  const def = PROPERTY_MAP[op.id];
  const marketVal = Math.round(def.buyPrice * (1 + Math.min(1.2, (state.day - op.acquiredDay) * 0.00032)));
  const brokerageCost = Math.round(marketVal * 0.02);
  const netCash = Math.round(marketVal - op.loanPrincipal - brokerageCost);
  state.cash += netCash;
  state.ownedProperties.splice(idx, 1);
  if (state.homePropertyId === def.id) {
    state.homeUpgrades = state.homeUpgrades.filter((u) => u.propertyId !== def.id);
    state.homePropertyId = "rented-room";
    const oldRoom = PROPERTY_MAP["rented-room"];
    const deposit = oldRoom.rentMonthly * 2;
    if (state.cash >= deposit) {
      state.cash -= deposit;
      state.ownedProperties.push({ id: "rented-room", acquiredDay: state.day, mode: "RENT", loanPrincipal: 0, emiMonthly: 0, monthlyRent: oldRoom.rentMonthly, depositPaid: deposit });
      state.currentCity = "Ahmedabad";
    }
  }
  return { ok: true, message: `Sold ${def.name} for ${formatINR(marketVal, true)}. After loan payoff (${formatINR(op.loanPrincipal, true)}) and 2% brokerage, net ${formatINR(netCash)} credited.` };
}

// ==================== VEHICLES ====================

export function buyVehicle(state: GameState, args: { modelId: string; paint?: string }): Res {
  const m = VEHICLE_MAP[args.modelId];
  if (!m) return { ok: false, message: "Vehicle model not found." };
  const stage = computeStageNumber(state);
  if (stage < m.stageReq) return { ok: false, message: `${m.brand} flagship allocations are offered to Stage ${m.stageReq} buyers (relationships with dealerships & high-net-worth circles). Keep building.` };
  const slots = computeMaxGarageSlots(state);
  if (state.ownedVehicles.length >= slots) return { ok: false, message: `Garage full (${state.ownedVehicles.length}/${slots} spaces)! Move to a property with more parking or buy a Collector Garage upgrade.` };
  if (state.cash < m.price) return { ok: false, message: `${m.brand} ${m.model} costs ${formatINR(m.price, true)} on-road (price includes RTO registration & first-year insurance provision).` };
  state.cash -= m.price;
  const car: OwnedVehicle = {
    uid: uid("car"),
    modelId: m.id,
    boughtDay: state.day,
    pricePaid: m.price,
    paint: args.paint || m.color,
    interior: m.interior,
    mileageKm: 18,
    condition: 100,
    history: [`Purchased brand-new from ${m.brand} authorised dealership on Day ${state.day} for ${formatINR(m.price, true)} on-road.`],
  };
  state.ownedVehicles.unshift(car);
  state.reputation = Math.min(1000, state.reputation + (m.prestige >= 80 ? 12 : 3));
  state.happiness = Math.min(100, state.happiness + 12);
  pushNotification(state, {
    title: `New Car Delivered to Your Garage!`,
    body: `${m.brand} ${m.model} (${m.body}) is parked in your garage (${state.ownedVehicles.length}/${slots} bays). Walk to your Garage room to see it.`,
    app: "Vehicles",
    kind: "PROPERTY",
    targetTab: "vehicles",
  });
  if (m.prestige >= 60) {
    for (const [npcId, n] of Object.entries(state.npcs)) {
      if (n.met && n.stage >= 3) {
        const def = CHARACTER_MAP[npcId];
        if (def.interests.some((i) => i.toLowerCase().includes("architect")) && m.prestige > 80) {
          addMessageToThread(state, npcId, `Heard you got a ${m.brand} ${m.model}! Nice machine — take it somewhere scenic this weekend rather than just keeping it for photos.`);
          break;
        }
      }
    }
  }
  return { ok: true, message: `Congratulations on your ${m.brand} ${m.model}! Delivered to your garage.` };
}

export function customizeVehicle(state: GameState, args: { uid: string; paint: string }): Res {
  const car = state.ownedVehicles.find((c) => c.uid === args.uid);
  if (!car) return { ok: false, message: "Vehicle not found in your garage." };
  const cost = 185000;
  if (state.cash < cost) return { ok: false, message: `Bespoke paint & ceramic detailing costs ${formatINR(cost)}.` };
  state.cash -= cost;
  car.paint = args.paint;
  car.condition = Math.min(100, car.condition + 6);
  car.history.push(`Custom colour change to ${args.paint} paint protection wrap + detailing on Day ${state.day} (${formatINR(cost)}).`);
  return { ok: true, message: `Repainted your car in ${args.paint}. Ownership history updated.` };
}

export function driveVehicle(state: GameState, args: { uid: string }, advance: AdvanceFn): Res {
  const car = state.ownedVehicles.find((c) => c.uid === args.uid);
  if (!car) return { ok: false, message: "Vehicle not found." };
  const m = VEHICLE_MAP[car.modelId];
  const tripFuelCost = Math.round(m.fuelMonthly / 25);
  if (state.cash < tripFuelCost) return { ok: false, message: `Need ${formatINR(tripFuelCost)} for fuel/charging and highway tolls.` };
  state.cash -= tripFuelCost;
  advance(90);
  car.mileageKm += 75 + Math.floor(rand(state) * 60);
  car.condition = Math.max(35, Number((car.condition - 0.18).toFixed(1)));
  state.stress = Math.max(0, state.stress - (m.hp >= 500 ? 14 : 10));
  state.happiness = Math.min(100, state.happiness + 8);
  return { ok: true, message: `Took your ${m.brand} ${m.model} out for a scenic drive. Stress down, mood refreshed. (Odometer ${car.mileageKm.toLocaleString("en-IN")} km)` };
}

export function sellVehicle(state: GameState, args: { uid: string }): Res {
  const idx = state.ownedVehicles.findIndex((c) => c.uid === args.uid);
  if (idx < 0) return { ok: false, message: "Vehicle not found." };
  const car = state.ownedVehicles[idx];
  const m = VEHICLE_MAP[car.modelId];
  const val = Math.round(getVehicleResale(car.pricePaid, car.condition, state.day - car.boughtDay));
  state.cash += val;
  state.ownedVehicles.splice(idx, 1);
  return { ok: true, message: `Sold your ${m.brand} ${m.model} for ${formatINR(val, true)} (used luxury cars depreciate).` };
}

// ==================== CAREER, WORK & WELLBEING ====================

export function applyJob(state: GameState, args: { jobId: string }): Res {
  const job = JOB_ROLES.find((j) => j.id === args.jobId);
  if (!job) return { ok: false, message: "Role not found." };
  if (state.skills.finance < job.financeReq || state.skills.coding < job.codingReq) {
    return { ok: false, message: `Requires Finance Lv ${job.financeReq} and Coding Lv ${job.codingReq}. Complete courses or gigs to skill up.` };
  }
  const prev = state.jobId;
  state.jobId = job.id;
  if (prev !== job.id) {
    pushNotification(state, { title: job.id === "unemployed" ? "Now Self-Employed" : `Hired as ${job.title}`, body: job.id === "unemployed" ? "Quit full-time job. Freelance gigs are now your main active income." : `Salary ₹${job.salaryMonthly.toLocaleString("en-IN")}/month paid per completed weekday work shift (₹${Math.round(job.salaryMonthly / 22).toLocaleString("en-IN")}/shift).`, app: "Career", kind: "BUSINESS", targetTab: "career" });
  }
  return { ok: true, message: job.id === "unemployed" ? "Left full-time job to freelance full-time." : `Signed offer letter for ${job.title}! Work shifts from your Home or Career tab to earn your salary.` };
}

export function getWorkShiftPay(state: GameState): number {
  const job = JOB_ROLES.find((j) => j.id === state.jobId);
  if (!job || job.salaryMonthly === 0) return 0;
  return Math.round(job.salaryMonthly / 22);
}

export function workShift(state: GameState, advance: AdvanceFn): Res {
  const pay = getWorkShiftPay(state);
  if (pay <= 0) return { ok: false, message: "You are currently freelancing without a salaried job. Pick a freelance gig or apply for a job." };
  if (state.workedTodayHours >= 10) return { ok: false, message: "You have already worked 10+ hours today. Rest or sleep to avoid burnout." };
  if (state.energy < 15) return { ok: false, message: "Too exhausted to do quality work. Sleep or rest first." };
  state.cash += pay;
  state.workedTodayHours += 6;
  const stressMod = state.stress > 80 ? 0.7 : 1;
  state.skills.finance = Math.min(100, state.skills.finance + (state.jobId.includes("analyst") || state.jobId.includes("quant") ? 1.4 : 0.4) * stressMod);
  state.skills.coding = Math.min(100, state.skills.coding + (state.jobId.includes("dev") || state.jobId.includes("quant") ? 1.4 : 0.25));
  state.skills.discipline = Math.min(100, state.skills.discipline + 0.8);
  advance(6 * 60);
  state.energy = Math.max(0, state.energy - 20);
  state.stress = Math.min(100, state.stress + 9);
  return { ok: true, message: `Completed 6-hour work shift. Salary credited: ${formatINR(pay)} (paid daily per shift to reflect take-home after TDS).` };
}

export function doGig(state: GameState, args: { gigId: string }, advance: AdvanceFn): Res {
  const gig = FREELANCE_GIGS.find((g) => g.id === args.gigId);
  if (!gig) return { ok: false, message: "Gig not found." };
  if (state.skills.coding < gig.req && state.skills.finance < gig.req) {
    return { ok: false, message: `Requires Coding or Finance skill level ${gig.req}. Study or do smaller gigs first.` };
  }
  if (state.workedTodayHours + gig.hours > 14) return { ok: false, message: "Daily workload limit (14h) reached. Sleep to start a fresh day." };
  if (state.energy < 12) return { ok: false, message: "Energy too low for focused freelance work. Take a break or sleep." };
  const laptopCompute = ELECTRONICS.find((e) => e.id === state.equippedLaptop)?.compute || 8;
  const inet = INTERNET_PLANS.find((p) => p.id === state.internetPlan)?.quality || 0.8;
  const equipBonus = 1 + laptopCompute / 220;
  const skillBonus = 1 + (gig.financeGain > 0 ? state.skills.finance : state.skills.coding) / 350;
  const pay = Math.round(gig.pay * equipBonus * skillBonus * inet);
  state.cash += pay;
  state.workedTodayHours += gig.hours;
  state.skills.coding = Math.min(100, state.skills.coding + gig.skillGain);
  state.skills.finance = Math.min(100, state.skills.finance + gig.financeGain);
  advance(gig.hours * 60);
  state.energy = Math.max(0, state.energy - gig.hours * 4);
  state.stress = Math.min(100, state.stress + gig.hours * 2.2);
  return { ok: true, message: `Delivered "${gig.title}"! Client paid ${formatINR(pay)} (${gig.hours}h). Laptop & fibre upgrades boost your gig rates.` };
}

export function studyCourse(state: GameState, args: { courseId: string }, advance: AdvanceFn): Res {
  const c = COURSES.find((x) => x.id === args.courseId);
  if (!c) return { ok: false, message: "Course not found." };
  if (state.cash < c.cost) return { ok: false, message: `Course fee is ${formatINR(c.cost)}.` };
  if (state.energy < 10) return { ok: false, message: "Too tired to absorb study material. Sleep first." };
  state.cash -= c.cost;
  advance(c.hours * 60);
  state.skills[c.skill as "finance" | "coding" | "negotiation"] += c.gain;
  state.skills.finance += c.id === "python" ? 0 : 0;
  state.energy = Math.max(0, state.energy - 10);
  state.stress = Math.min(100, state.stress + 4);
  state.valuesProfile["discipline"] = (state.valuesProfile["discipline"] || 0) + 2;
  markInterest(state, c.skill === "finance" ? "finance" : "tech");
  const shortUnlock = state.skills.finance >= 4 ? " Short selling on margin is now unlocked!" : " Study again to unlock margin shorting at Finance Lv 4.";
  return { ok: true, message: `Completed ${c.name}! +${c.gain} ${c.skill === "finance" ? "Finance" : c.skill === "coding" ? "Coding" : "Negotiation"} skill.${c.skill === "finance" ? shortUnlock : ""}` };
}

export function sleep(state: GameState, advance: AdvanceFn): Res {
  const targetHour = 7 * 60 + 30; // 7:30 AM
  const absNow = (state.day - 1) * 1440 + state.minuteOfDay;
  let targetAbs = Math.floor(absNow / 1440) * 1440 + targetHour;
  if (targetAbs <= absNow + 60) targetAbs += 1440;
  const mins = targetAbs - absNow;
  const hasGym = state.homeUpgrades.some((u) => u.id === "up-gym" && (u.propertyId === state.homePropertyId || !u.propertyId));
  advance(mins);
  state.energy = hasGym ? 100 : 96;
  state.stress = Math.max(0, state.stress - (state.milestonesHit.includes("luxury-property") ? 28 : 22));
  state.happiness = Math.min(100, state.happiness + 5);
  return { ok: true, message: `Woke up refreshed at 7:30 AM in ${PROPERTY_MAP[state.homePropertyId]?.name || "home"}. Energy restored!` };
}

export function wellness(state: GameState, args: { kind: "GYM" | "WALK" | "READ" }, advance: AdvanceFn): Res {
  if (args.kind === "GYM") {
    const homeGym = state.homeUpgrades.some((u) => u.id === "up-gym" && (u.propertyId === state.homePropertyId || !u.propertyId));
    const cost = homeGym ? 0 : 350;
    if (state.cash < cost) return { ok: false, message: `Gym day pass costs ₹${cost}.` };
    state.cash -= cost;
    advance(90);
    state.stress = Math.max(0, state.stress - 20);
    state.happiness = Math.min(100, state.happiness + 10);
    state.energy = Math.max(10, state.energy - 5);
    state.valuesProfile["discipline"] = (state.valuesProfile["discipline"] || 0) + 1;
    markInterest(state, "fitness");
    return { ok: true, message: `Great workout${homeGym ? " in your private home gym" : ""}! Stress -20.` };
  }
  if (args.kind === "READ") {
    advance(120);
    state.skills.finance = Math.min(100, state.skills.finance + 1.5);
    state.stress = Math.max(0, state.stress - 8);
    state.energy = Math.max(5, state.energy - 7);
    markInterest(state, "finance");
    return { ok: true, message: "Spent 2 focused hours reading shareholder letters and financial statements. +1.5 Finance skill." };
  }
  advance(90);
  state.stress = Math.max(0, state.stress - 13);
  state.happiness = Math.min(100, state.happiness + 7);
  state.energy = Math.min(100, state.energy + 6);
  markInterest(state, "art");
  return { ok: true, message: "Took a calm walk along Sabarmati Riverfront watching the city go by. Energy slightly restored." };
}

export function visitCitySpot(state: GameState, args: { spotId: string }, advance: AdvanceFn): Res {
  const spot = CITY_SPOTS.find((s) => s.id === args.spotId);
  if (!spot) return { ok: false, message: "Location not found." };
  const inCity = state.currentCity === spot.city || (spot.city === "Ahmedabad" && state.currentCity === "Gandhinagar");
  if (!inCity) return { ok: false, message: `${spot.name} is in ${spot.city}. You are currently in ${state.currentCity} — travel back via the City Map.` };
  if (state.cash < spot.cost) return { ok: false, message: `Visiting here costs ~${formatINR(spot.cost)} (coffee/tickets/transport).` };
  state.cash -= spot.cost;
  advance(Math.round(spot.hours * 60));
  state.stress = Math.max(0, state.stress + spot.stress);
  state.happiness = Math.min(100, state.happiness + spot.happiness);
  markInterest(state, spot.interest);

  // Meet someone plausible at this place (not everyone shows up every time)
  const present = spot.npcIds.filter((id) => !state.npcs[id].met);
  const meetChance = 0.75;
  if (present.length > 0 && rand(state) < meetChance) {
    const chosen = present[Math.floor(rand(state) * present.length)];
    meetNpc(state, chosen, `Ran into you at ${spot.name} (${spot.city})`);
    const def = CHARACTER_MAP[chosen];
    const n = state.npcs[chosen];
    n.affection = Math.min(100, n.affection + 3);
    n.trust = Math.min(100, n.trust + 2);
    return { ok: true, message: `Spent time at ${spot.name} and struck up a conversation with ${def.name} (${def.profession})! Check Messages.` };
  }
  // Existing met friends at spot -> friendly bump-in
  const friends = spot.npcIds.filter((id) => state.npcs[id]?.met);
  if (friends.length > 0 && rand(state) < 0.5) {
    const fid = friends[Math.floor(rand(state) * friends.length)];
    const n = state.npcs[fid];
    if (n.lastInteractionDay < state.day - 1) {
      n.lastInteractionDay = state.day;
      n.affection = Math.min(100, n.affection + 2);
      n.trust = Math.min(100, n.trust + 1);
      addMessageToThread(state, fid, `Fancy running into you at ${spot.name}! Always nice seeing familiar faces here.`);
      return { ok: true, message: `Relaxed at ${spot.name} and bumped into ${CHARACTER_MAP[fid].name}!` };
    }
  }
  return { ok: true, message: `Enjoyed ${spot.hours}h at ${spot.name}. Stress -${Math.abs(spot.stress)}, new life memories made.` };
}

// ==================== TRAVEL & AVIATION ====================

export function travelCity(state: GameState, args: { cityId: string; mode?: "ECONOMY" | "BUSINESS" | "JET" }, advance: AdvanceFn): Res {
  const c = CITIES.find((x) => x.id === args.cityId);
  if (!c) return { ok: false, message: "Destination not found." };
  if (state.currentCity === c.id) return { ok: true, message: `You are already in ${c.name}.` };
  const stage = computeStageNumber(state);
  if (stage < c.unlockStage) return { ok: false, message: `${c.name} unlocks in Stage ${c.unlockStage}. Build your net worth and reputation first.` };
  const mode = args.mode || "ECONOMY";
  let cost = c.ticketCost;
  let hours = c.travelHours;
  if (mode === "BUSINESS") { cost = Math.round(c.ticketCost * 3.2); hours = Math.max(2, hours); }
  if (mode === "JET") {
    if (!state.jetMembership && !state.privateJetOwned) return { ok: false, message: "Buy a Jet Membership or private jet in Aviation to unlock private air travel." };
    cost = state.privateJetOwned ? 450000 : Math.max(180000, Math.round(c.ticketCost * 18));
    hours = Math.max(1.5, Math.round(c.travelHours * 0.55));
  }
  if (state.cash < cost) return { ok: false, message: `Flight/travel cost is ${formatINR(cost)}.` };
  state.cash -= cost;
  advance(Math.round(hours * 60));
  state.currentCity = c.id;
  state.unlockedLocations = Array.from(new Set([...state.unlockedLocations, c.id]));
  if (mode === "JET") state.reputation = Math.min(1000, state.reputation + 3);
  state.stress = Math.min(100, state.stress + (mode === "ECONOMY" ? 8 : -8));
  return { ok: true, message: `Arrived in ${c.name} (${c.region}) via ${mode === "JET" ? "private aviation" : mode.toLowerCase() + " class"} after ${hours}h.` };
}

export function buyAviation(state: GameState, args: { kind: "JET_CARD" | "PRIVATE_JET" }): Res {
  const nw = computeNetWorth(state);
  if (args.kind === "JET_CARD") {
    if (state.jetMembership) return { ok: false, message: "You already hold an active private aviation membership." };
    if (state.labLevel < 2 && nw < 500000000) return { ok: false, message: "Jet Card membership is curated for established high-net-worth members (net worth ₹50 Cr+ recommended)." };
    const cost = 1800000000; // ₹180 Cr? Let's price at realistic ₹18 Cr
    const price = 180000000;
    void cost;
    if (state.cash < price) return { ok: false, message: `Private Jet Membership costs ${formatINR(price, true)} upfront.` };
    state.cash -= price;
    state.jetMembership = true;
    state.reputation = Math.min(1000, state.reputation + 25);
    return { ok: true, message: `Joined Private Jet Club (${formatINR(price, true)}). Unlock JET option on City Travel for fast, low-stress international hops!` };
  }
  const jetPrice = 52000000000; // ₹520 crore? Let's use ₹520 crore = 5.2e9
  const realJetPrice = 5200000000; // ₹520 Cr = 5,200,000,000
  void jetPrice;
  if (state.privateJetOwned) return { ok: false, message: "You already own a Gulfstream G700 private jet." };
  if (computeStageNumber(state) < 5) return { ok: false, message: "Private jet ownership unlocks in Stage 5 — The Billionaire." };
  if (state.cash < realJetPrice) return { ok: false, message: `Gulfstream G700 costs ${formatINR(realJetPrice, true)} (net worth asset).` };
  state.cash -= realJetPrice;
  state.privateJetOwned = true;
  state.reputation = Math.min(1000, state.reputation + 90);
  pushNotification(state, { title: "Gulfstream G700 Delivered", body: "Your private jet is parked at the private terminal. Travel worldwide via Private Aviation (just ₹4.5L fuel & crew per hop)!", app: "Travel", kind: "ACHIEVEMENT", targetTab: "travel" });
  return { ok: true, message: `Bought your Gulfstream G700 (${formatINR(realJetPrice, true)})! Unmatched private aviation unlocked.` };
}

// ==================== SOCIAL EVENTS & INVITATIONS ====================

export function respondInvitation(state: GameState, args: { invitationId: string; accept: boolean }): Res {
  const inv = state.invitations.find((i) => i.id === args.invitationId);
  if (!inv) return { ok: false, message: "Invitation not found." };
  inv.status = args.accept ? "ACCEPTED" : "DECLINED";
  if (args.accept) {
    addCalendarItem(state, { day: Math.max(state.day, inv.day), minute: 1080, title: inv.title, category: "EVENT", location: inv.location, refId: inv.eventId });
  }
  return { ok: true, message: args.accept ? `Accepted invitation — added to your smartphone Calendar for Day ${inv.day}!` : `Declined invitation politely.` };
}

export function getDressFit(state: GameState, dressCode: string): { fit: number; note: string } {
  const s = getPlayerStyleScore(state);
  const tags = s.tags;
  const wantFormal = dressCode.toLowerCase().includes("formal") || dressCode.toLowerCase().includes("black tie");
  const wantBusiness = dressCode.toLowerCase().includes("business");
  const wantLuxury = dressCode.toLowerCase().includes("luxury");
  if (dressCode.toLowerCase() === "casual") return { fit: 1, note: "Relaxed casual dress code — everyone feels at ease." };
  let fit = 0.55;
  if (wantLuxury) fit = tags.includes("Luxury") ? 1 : tags.includes("Formal") || tags.includes("Business") ? 0.78 : 0.35;
  else if (wantFormal) fit = tags.includes("Formal") || tags.includes("Luxury") ? 1 : tags.includes("Business") ? 0.78 : 0.35;
  else if (wantBusiness) fit = tags.includes("Business") || tags.includes("Formal") || tags.includes("Luxury") ? 1 : 0.6;
  else fit = tags.includes("Business") || tags.includes("Casual") ? 0.95 : 0.8;
  return {
    fit,
    note: fit >= 0.9 ? `Dress code match (${s.dressLabel}) — confident entrance.` : fit >= 0.7 ? `Acceptable attire (${s.dressLabel}), slightly under/over-dressed.` : `Dress code mismatch (${s.dressLabel} vs ${dressCode}) — guests notice you didn't dress for the occasion.`,
  };
}

export function attendSocialEvent(state: GameState, args: { eventId: string; invitationId?: string }, advance: AdvanceFn): Res {
  const ev = SOCIAL_EVENTS.find((e) => e.id === args.eventId);
  if (!ev) return { ok: false, message: "Event not found." };
  const nw = computeNetWorth(state);
  const stage = computeStageNumber(state);
  if (stage < ev.minStage && nw < ev.minNetWorth * 1.5) return { ok: false, message: `Eligibility: Stage ${ev.minStage} & net worth ${formatINR(ev.minNetWorth, true)}.` };
  if (nw < ev.minNetWorth) return { ok: false, message: `Invite list checks net worth eligibility of ${formatINR(ev.minNetWorth, true)}.` };
  if (state.reputation < ev.minReputation) return { ok: false, message: `Requires public reputation of ${ev.minReputation}. Attend smaller local events or post/share credible milestones.` };
  const dress = getDressFit(state, ev.dressCode);

  // Travel to event city if needed
  let extraTravelCost = 0;
  let extraTravelMins = 0;
  if (state.currentCity !== ev.city && !(ev.city === "Gandhinagar" && state.currentCity === "Ahmedabad")) {
    const cityDef = CITIES.find((c) => c.id === ev.city || ev.city === "Gandhinagar" && c.id === "Ahmedabad");
    const baseTicket = cityDef?.ticketCost || (ev.city === "Dubai" ? 28000 : ev.city === "Singapore" ? 52000 : ev.city === "London" ? 78000 : 115000);
    extraTravelCost = state.privateJetOwned ? 450000 : baseTicket;
    extraTravelMins = Math.round((cityDef?.travelHours || 8) * 60);
  }
  const totalCost = ev.cost + extraTravelCost;
  if (state.cash < totalCost) return { ok: false, message: `Need ${formatINR(totalCost)} (ticket + ${extraTravelCost > 0 ? "travel to " + ev.city : "0 travel"}).` };
  state.cash -= totalCost;
  if (extraTravelMins > 0) {
    advance(extraTravelMins);
    state.currentCity = ev.city === "Gandhinagar" ? "Ahmedabad" : ev.city;
    state.unlockedLocations = Array.from(new Set([...state.unlockedLocations, state.currentCity]));
  }
  advance(ev.durationHours * 60);

  const effectiveRepGain = Math.round(ev.repGain * dress.fit);
  state.reputation = Math.min(1000, state.reputation + effectiveRepGain);
  state.followers += Math.round(effectiveRepGain * 140);
  state.skills.negotiation = Math.min(100, state.skills.negotiation + 1.2);
  if (!state.attendedEventIds.includes(ev.id)) state.attendedEventIds.push(ev.id);
  if (args.invitationId) {
    const inv = state.invitations.find((i) => i.id === args.invitationId);
    if (inv) inv.status = "ATTENDED";
  } else {
    const inv = state.invitations.find((i) => i.eventId === ev.id && (i.status === "ACCEPTED" || i.status === "PENDING"));
    if (inv) inv.status = "ATTENDED";
  }

  // Meet plausible adult characters present at event (based on city & profile fit)
  const candidates = CHARACTERS.filter((def) => {
    if (state.npcs[def.id].met) return false;
    if (def.minReputation > state.reputation + 30) return false;
    if (ev.city === "Ahmedabad" || ev.city === "Gandhinagar") return def.city === "Ahmedabad" || (ev.id === "giftcity-fintech-demo" && ["meera", "zoya", "isabella"].includes(def.id));
    if (ev.city === "Mumbai") return ["Mumbai", "Ahmedabad"].includes(def.city) || def.id === "zoya" || def.id === "isabella";
    if (ev.id === "dubai-global-summit" || ev.id === "charity-gala") return true;
    return def.city === ev.city || ["isabella", "meera", "zoya"].includes(def.id);
  });
  const shuffled = candidates.sort(() => rand(state) - 0.5);
  const toMeet = shuffled.slice(0, ev.contactChance ? (dress.fit >= 0.9 ? 2 : 1) : 0);
  for (const def of toMeet) {
    meetNpc(state, def.id, `Met at ${ev.title} (${ev.city})`);
    const ns = state.npcs[def.id];
    ns.trust = Math.min(100, ns.trust + (dress.fit >= 0.9 ? 3 : 0));
    addMemory(state, def.id, `First conversation at ${ev.title}`, "MILESTONE");
  }

  // Business deal flow for Stage 2+
  if (stage >= 2 && rand(state) < 0.75) {
    const startupPool = STARTUPS.filter((s) => s.unlockStage <= Math.max(stage, 2));
    const st = startupPool[Math.floor(rand(state) * startupPool.length)];
    pushNotification(state, { title: `Deal Flow: ${st.name} ${st.stageRound} Deck Available`, body: `You met ${st.founderName}'s network at ${ev.title}. The ${st.category} pitch deck is ready to review in Startups.`, app: "Startups", kind: "INVITATION", targetTab: "startups" });
  }

  // Boost owned business leads at industry events
  for (const b of state.businesses) {
    b.reputation = Math.min(1000, b.reputation + 5);
  }

  pushNotification(state, {
    title: `Attended: ${ev.title}`,
    body: `+${effectiveRepGain} reputation • ${toMeet.length > 0 ? `Met ${toMeet.map((d) => d.name).join(", ")}` : "Reconnected with business circles"}. ${dress.note}`,
    app: "Events",
    kind: "INVITATION",
    targetTab: "social",
  });
  return { ok: true, message: `Attended ${ev.title}! Reputation +${effectiveRepGain}. ${toMeet.length > 0 ? `New connections: ${toMeet.map((d) => d.name).join(", ")}.` : "Strong conversations and business contacts added."}` };
}

// ==================== RELATIONSHIPS, MEMORY & PULSE ====================

export function computeCompatibility(defId: string, state: GameState): number {
  const def = CHARACTER_MAP[defId];
  if (!def) return 50;
  let score = 50;
  for (const v of def.values) score += Math.min(10, (state.valuesProfile[v] || 0) * 0.7);
  for (const bad of def.dealbreakers) score -= Math.min(12, (state.valuesProfile[bad] || 0) * 0.9);
  // Shared interests unlocked by real activities in game world
  const interestMap: Record<string, string[]> = {
    "Analog photography": ["art"], "Architecture walks": ["art"], "Old city heritage": ["art"], "Indie cafés": ["art"],
    "Open-source coding": ["tech"], "Street photography": ["tech", "art"], "Filter coffee": ["tech"],
    "Macroeconomics": ["finance"], "Chess": ["finance"], "Reading 10-Ks": ["finance"],
    "AI research": ["tech"], "Product strategy": ["tech"], "International travel": ["finance"],
    "Sustainable fashion": ["fashion"], "Vintage markets": ["fashion"], "Street food": ["fashion"],
    "Marathon running": ["fitness"], "Trekking": ["fitness"],
    "Contemporary painting": ["art"], "Poetry readings": ["art"],
  };
  for (const intr of def.interests) {
    const tags = interestMap[intr] || [];
    if (tags.some((t) => state.milestonesHit.includes(`interest-${t}`))) score += 3;
  }
  return Math.max(28, Math.min(96, Math.round(score)));
}

export function isNpcFreeNow(defId: string, state: GameState): { free: boolean; reason: string; suggestedMinute: number } {
  const def = CHARACTER_MAP[defId];
  const dow = getDayOfWeek(state);
  const isWeekend = dow === 0 || dow === 6;
  const sched = def.schedule;
  const hour = state.minuteOfDay / 60;
  const worksToday = !(isWeekend && defId !== "neha") || defId === "kavita" || defId === "aisha";
  if (!worksToday) return { free: true, reason: "Free today (off duty)" , suggestedMinute: state.minuteOfDay };
  if (hour >= sched.startHour && hour < sched.endHour - 1) {
    return { free: false, reason: `${sched.label} until ${sched.endHour}:00`, suggestedMinute: sched.endHour * 60 + 30 };
  }
  return { free: true, reason: "Free now (outside work hours)", suggestedMinute: state.minuteOfDay };
}

export function sendFriendRequest(state: GameState, args: { npcId: string }): Res {
  const def = CHARACTER_MAP[args.npcId];
  const npc = state.npcs[args.npcId];
  if (!def || !npc) return { ok: false, message: "Person not found." };
  if (npc.met) return { ok: true, message: `You are already connected with ${def.name}.` };
  const stage = computeStageNumber(state);
  if (stage < def.unlockStage) return { ok: false, message: `${def.name}'s private circle is mostly met through ${def.city} / Stage ${def.unlockStage} events. Attend events in her industry or city.` };
  // Some people aren't available for cold DMs (professional boundaries, small circles)
  const acceptScore = 40 + state.reputation * 0.25 + Math.min(15, state.skills.negotiation * 0.3) + (state.currentCity === def.city ? 18 : 0) - def.minReputation * 0.3;
  if (acceptScore < 48) {
    npc.friendRequestPending = true;
    return { ok: false, message: `Request sent. ${def.name} receives many requests and may accept later after you meet at a shared event or build local reputation.` };
  }
  meetNpc(state, def.id, `Accepted your connection request on Pulse`);
  return { ok: true, message: `${def.name} accepted your Pulse request and sent a hello message!` };
}

function appendValues(state: GameState, traits: Record<string, number | undefined>, mult = 1) {
  for (const [k, v] of Object.entries(traits)) {
    if (typeof v !== "number") continue;
    state.valuesProfile[k] = (state.valuesProfile[k] || 0) + v * mult;
  }
}

export function sendNpcMessage(state: GameState, args: { npcId: string; text: string }): Res {
  const def = CHARACTER_MAP[args.npcId];
  const npc = state.npcs[args.npcId];
  if (!def || !npc || !npc.met) return { ok: false, message: "You haven't connected with this person yet." };
  if (npc.ended) return { ok: false, message: `You are no longer in touch with ${def.name}.` };
  const text = (args.text || "").trim();
  if (!text) return { ok: false, message: "Type a message to send." };
  addMessageToThread(state, args.npcId, text, true);

  return answerPlayer(state, args.npcId, text);
}

/** They answer now, or in the morning when it is the middle of the night. */
function answerPlayer(state: GameState, npcId: string, text: string): Res {
  const def = CHARACTER_MAP[npcId];
  const npc = state.npcs[npcId];
  const r = replyTo(state, npcId, text);
  // Many messages in one day still count, but less and less
  const today = npc.chatDay === state.day ? (npc.chatCount ?? 0) + 1 : 1;
  npc.chatDay = state.day;
  npc.chatCount = today;
  const weight = today > 12 ? 0.05 : today > 5 ? 0.35 : 1;
  const add = (v: number, by: number) => Math.max(0, Math.min(100, v + (by > 0 ? by * weight : by)));
  npc.affection = add(npc.affection, r.affection);
  npc.trust = add(npc.trust, r.trust);
  npc.respect = add(npc.respect, r.respect);
  npc.tension = Math.max(0, Math.min(100, npc.tension + r.tension));
  npc.lastInteractionDay = state.day;
  if (npc.stage === 0) npc.stage = 1;
  if (isAsleep(state)) {
    npc.pending = r.bubbles.slice(0, 2);
    return { ok: true, message: `${def.name.split(" ")[0]} is asleep and will answer in the morning.` };
  }
  for (const b of r.bubbles) addMessageToThread(state, npcId, b, false, { live: true });
  return { ok: true, message: "" };
}

/** Morning answers, and people who write first. */
export function tickPeople(state: GameState) {
  if (state.minuteOfDay >= 450) {
    for (const [id, n] of Object.entries(state.npcs)) {
      if (!n.pending?.length) continue;
      addMessageToThread(state, id, ["Morning! Just saw this.", "Sorry, I was asleep.", "Woke up to your message."][state.day % 3]);
      for (const b of n.pending) addMessageToThread(state, id, b);
      n.pending = undefined;
    }
  }
  if (state.minuteOfDay >= 1140 && state.wroteFirstDay !== state.day) {
    state.wroteFirstDay = state.day;
    const t = spontaneousText(state);
    if (t) addMessageToThread(state, t.id, t.text);
  }
}

export function sendDialogueChoice(state: GameState, args: { npcId: string; optionId: string }): Res {
  const def = CHARACTER_MAP[args.npcId];
  const npc = state.npcs[args.npcId];
  const opt = DIALOGUE_OPTIONS.find((o) => o.id === args.optionId);
  if (!def || !npc || !npc.met) return { ok: false, message: "Not connected yet." };
  if (!opt) return { ok: false, message: "Choose a valid way to respond." };
  const lines: Record<string, string[]> = {
    curious: ["How's your work going these days?", "What's your dream, honestly?", "What are you doing right now?", "What's your family like? Tell me about your family", "What do you do on a free weekend?"],
    thoughtful: ["How was your day? The real version", "I was thinking about you today. How are you?", "Thanks for always listening to me", "How are you? You sounded tired last time"],
    witty: ["Important question: is chai a drink or a personality? 😂", "I tried to cook today. The kitchen is fine, my pride is not, haha", "What's the worst movie you secretly love?", "Tell me a joke, my day needs one"],
    business: ["What do you think about the market right now?", "I'm looking at a startup. How would you judge the business?", "Is it smarter to invest slowly or all at once?"],
    boastful: ["My net worth is going to blow your mind", "I'm rich now, you know. My car costs more than most houses"],
  };
  const options = lines[opt.id] ?? [opt.label];
  const line = options[Math.floor(rand(state) * options.length)];
  addMessageToThread(state, args.npcId, line, true);
  appendValues(state, opt.traits || {}, 1);
  return answerPlayer(state, args.npcId, line);
}

export function planDate(state: GameState, args: { npcId: string; dateId: string; mode?: "NOW" | "EVENING"; withRomanticIntent?: boolean }, advance: AdvanceFn): Res {
  const def = CHARACTER_MAP[args.npcId];
  const npc = state.npcs[args.npcId];
  const d = DATE_MAP[args.dateId];
  if (!def || !npc || !npc.met) return { ok: false, message: "Connect with this person first." };
  if (!d) return { ok: false, message: "Activity not found." };
  if (npc.ended) return { ok: false, message: "This person is not in contact with you right now." };
  const romanticContext = npc.stage >= 4 || (args.withRomanticIntent && npc.stage >= 3 && def.romanceCapable && state.openToRomance);
  if (npc.stage < d.minStage && !romanticContext) return { ok: false, message: `You are at ${STAGE_LABELS[npc.stage]} stage. Get to know each other better first (${STAGE_LABELS[d.minStage]} unlocks this).` };
  if (npc.stage < d.minStage) return { ok: false, message: `Relationship level too early for "${d.name}" — reach ${STAGE_LABELS[d.minStage]} stage first (trust & shared time).` };
  if (d.requiresUpgrade && !state.homeUpgrades.some((u) => u.id === "up-pool")) return { ok: false, message: "Terrace dining requires an installed Infinity Pool & Cabana in your owned penthouse/villa." };
  if (state.cash < d.cost) return { ok: false, message: `${d.name} costs ${formatINR(d.cost)}. Affordable dates like riverfront coffee (₹380) build just as much genuine connection!` };
  if (npc.lastDateDay === state.day) {
    return { ok: false, message: `You already spent time with ${def.name} today. She has her own career and friends too — plan your next outing on another day.` };
  }

  const avail = isNpcFreeNow(args.npcId, state);
  const mode = args.mode || "NOW";
  if (mode === "NOW" && !avail.free) {
    addMessageToThread(state, args.npcId, `I'd love to go for ${d.name}! Only thing — I'm at ${def.schedule.label.toLowerCase()} until around ${Math.floor(avail.suggestedMinute / 60)}:${(avail.suggestedMinute % 60).toString().padStart(2, "0")}. Can we meet then or tomorrow morning?`, false);
    return { ok: false, message: `${def.name} is busy (${avail.reason}). Choose "Go at free time (${formatHour(avail.suggestedMinute)})" or plan on a weekend.` };
  }

  state.cash -= d.cost;
  if (mode === "EVENING" || !avail.free) {
    const absNow = (state.day - 1) * 1440 + state.minuteOfDay;
    let targetMin = Math.floor(absNow / 1440) * 1440 + avail.suggestedMinute;
    if (targetMin <= absNow) targetMin += 1440;
    advance(targetMin - absNow);
  }
  advance(d.hours * 60);

  // Outcome — affection driven by personality fit, shared interests, thoughtfulness & trust; wealth only small multiplier
  const idealMatch = def.idealDateTags.includes(d.tag);
  const compat = computeCompatibility(args.npcId, state);
  const style = getDressFit(state, d.dressCode);
  const lavishMismatch = d.cost >= 100000 && def.wealthAffinity <= 0.05;
  const wantsLuxury = def.wealthAffinity >= 0.1 && (d.category === "premium" || d.category === "luxury");
  const randNoise = rand(state) * 4 - 1.5;
  let score = d.affection + (idealMatch ? 5 : 0) + (compat - 55) * 0.09 + randNoise - (state.stress > 80 ? 3 : 0);
  if (style.fit < 0.5) score -= 3;
  if (lavishMismatch) score = Math.max(3, score - 5); // modest gain, she feels money is being overused

  let trustGain = d.trust + (romanticContext ? 0 : 1) + (idealMatch ? 2 : 0) + (state.skills.discipline > 10 ? 1 : 0);
  if (lavishMismatch) trustGain += 1; // she appreciates you made time, even if overdid cost
  let respectGain = d.respect + (style.fit >= 0.9 ? 2 : style.fit < 0.5 ? -2 : 0);
  const affectionGain = npc.stage < 2 ? score * 0.75 : score;

  npc.affection = Math.min(100, npc.affection + affectionGain);
  npc.trust = Math.min(100, npc.trust + trustGain);
  npc.respect = Math.max(0, Math.min(100, npc.respect + respectGain));
  npc.tension = Math.max(0, npc.tension - 5);
  npc.lastDateDay = state.day;
  npc.datesCount += 1;
  npc.lastInteractionDay = state.day;
  state.happiness = Math.min(100, state.happiness + (lavishMismatch ? 5 : 9));
  state.stress = Math.max(0, state.stress - 16);

  addMemory(state, args.npcId, `Shared ${d.name} together at ${d.location}`, "DATE");
  for (const tag of ["art", "coffee", "walk", "concert", "tech", "dinner", "shopping", "travel"]) {
    if (d.tag === tag) markInterest(state, tag === "coffee" || tag === "walk" ? "art" : tag === "dinner" ? "fashion" : tag);
  }

  // Clear overdue promises for outings with this person (kept promise bonus!)
  const overduePromises = state.calendar.filter((c) => c.category === "PERSONAL" && c.refId === args.npcId && c.day <= state.day);
  if (overduePromises.length > 0) {
    state.calendar = state.calendar.filter((c) => !(c.category === "PERSONAL" && c.refId === args.npcId));
    npc.trust = Math.min(100, npc.trust + 7);
    addMemory(state, args.npcId, "Kept a planned promise to spend time together", "PROMISE");
  }

  if (npc.stage === 0) npc.stage = 1;
  else if (npc.stage === 1) npc.stage = 2;

  const reply = lavishMismatch
    ? `Thank you for today, ${state.playerName}. It was gorgeous, though honestly... I'd have enjoyed a tiny street-food lane with you just as much. Promise me next time we keep it simple?`
    : idealMatch
      ? `I had such a lovely time today at ${d.name.split(" ").slice(0, 3).join(" ")}. You remembered what I actually enjoy — that means a lot. Let's not wait too long before next time? 💫`
      : `Thanks for taking me out today, ${state.playerName}. I enjoyed spending the afternoon with you and hearing your stories.`;
  addMessageToThread(state, args.npcId, reply);
  markInterest(state, def.interests[0]?.toLowerCase().includes("coffee") ? "tech" : "art");
  return { ok: true, message: `${d.name} with ${def.name}: Affection +${affectionGain.toFixed(0)}, Trust +${trustGain.toFixed(0)}. ${idealMatch ? "It matched her interests perfectly!" : ""}` };
}

function formatHour(m: number) {
  const h = Math.floor(m / 60) % 24;
  const mm = m % 60;
  return `${h.toString().padStart(2, "0")}:${mm.toString().padStart(2, "0")}`;
}

export function giveGift(state: GameState, args: { npcId: string; mode: "ITEM" | "FLOWERS" | "BOOK" | "CHOCOLATE"; itemId?: string }): Res {
  const def = CHARACTER_MAP[args.npcId];
  const npc = state.npcs[args.npcId];
  if (!def || !npc || !npc.met) return { ok: false, message: "You haven't met this person yet." };
  if (npc.stage < 2) return { ok: false, message: `Reach Acquaintance stage before giving gifts to ${def.name} (right now you're Stranger/First Conversation).` };

  let label = "";
  let value = 0;
  let liked = false;
  let itemObj = null as (typeof FASHION_ITEMS)[number] | null;
  if (args.mode === "ITEM") {
    const idx = state.wardrobe.findIndex((w) => w.itemId === args.itemId && w.delivered);
    if (idx < 0) return { ok: false, message: "You do not own that delivered item in your wardrobe." };
    itemObj = FASHION_ITEMS.find((f) => f.id === args.itemId) || null;
    label = `${itemObj?.brand || "Fashion"} ${itemObj?.name || args.itemId}`;
    value = itemObj?.price || 0;
    liked = def.likesGiftCategories.includes(itemObj?.category || "");
    if (value >= 80000 && npc.stage < 4 && def.wealthAffinity <= 0.08) {
      addMessageToThread(state, args.npcId, `${state.playerName}... a ${itemObj?.brand} gift worth ${formatINR(value, true)} is way too much this early. I can't accept it — just bring yourself, okay?`);
      return { ok: false, message: `${def.name} kindly declined such an expensive gift at your current stage (money does not buy affection). Gift stayed safely in your wardrobe.` };
    }
  } else {
    label = args.mode === "FLOWERS" ? "Hand-tied seasonal flowers" : args.mode === "BOOK" ? "A signed contemporary fiction book" : "Artisan dark-chocolate box";
    value = args.mode === "FLOWERS" ? 850 : args.mode === "BOOK" ? 1100 : 650;
    liked = args.mode === "BOOK" && (def.interests.includes("Poetry readings") || def.interests.includes("Sketching") || def.interests.includes("Contemporary painting") || def.id === "aisha" || def.id === "ananya");
    if (state.cash < value) return { ok: false, message: `${label} costs ${formatINR(value)}.` };
  }

  // Gift spam guard
  const recentGift = npc.giftsGiven.length > 0 && state.day - (npc as unknown as { lastGiftDay?: number }).lastGiftDay! < 2;
  if (recentGift) {
    npc.tension = Math.min(100, npc.tension + 4);
    addMessageToThread(state, args.npcId, `Hey, you don't need to keep buying me things every other day. I just like talking to you — please relax about gifts 😊`);
    return { ok: false, message: `${def.name} gently declined a second gift so soon — frequent lavish gifts don't build trust.` };
  }

  if (args.mode === "ITEM") {
    state.wardrobe = state.wardrobe.filter((w) => !(w.itemId === args.itemId && w.delivered));
    for (const [slot, id] of Object.entries(state.equipped)) {
      if (id === args.itemId) delete state.equipped[slot];
    }
  } else {
    state.cash -= value;
  }

  const gain = liked ? 7 : value >= 10000 ? 4 : 4.5;
  npc.affection = Math.min(100, npc.affection + gain);
  npc.trust = Math.min(100, npc.trust + (liked ? 4 : 2.5));
  npc.giftsGiven.push(`${label} (Day ${state.day})`);
  (npc as unknown as { lastGiftDay: number }).lastGiftDay = state.day;
  addMemory(state, args.npcId, `Received ${label} from you`, "GIFT");
  state.valuesProfile["kindness"] = (state.valuesProfile["kindness"] || 0) + 1.5;
  addMessageToThread(state, args.npcId, liked ? `Oh... ${label}? How did you know I love things like this?! Thank you, ${state.playerName} — I'm keeping this for sure. That was really thoughtful.` : `Thank you for ${label}, ${state.playerName}! That was sweet of you — made me smile today.`);
  return { ok: true, message: `${def.name} loved receiving ${label}!` };
}

export function relationshipStep(state: GameState, args: { npcId: string; step: string; option?: string }, advance: AdvanceFn): Res {
  const def = CHARACTER_MAP[args.npcId];
  const npc = state.npcs[args.npcId];
  if (!def || !npc || !npc.met) return { ok: false, message: "Not connected with this person." };
  const compat = computeCompatibility(args.npcId, state);

  if (args.step === "PROMISE_OUTING") {
    const targetDay = state.day + 2;
    addCalendarItem(state, { day: targetDay, minute: 19 * 60, title: `Promise: Spend time with ${def.name}`, category: "PERSONAL", refId: args.npcId });
    npc.trust = Math.min(100, npc.trust + 4);
    addMemory(state, args.npcId, `Promised an outing together on Day ${targetDay}`, "PROMISE");
    addMessageToThread(state, args.npcId, `Perfect — it's on my calendar! Let's meet for coffee on Day ${targetDay}. Keep me posted!`);
    return { ok: true, message: `Promise scheduled on your Calendar for Day ${targetDay}. Honour it! Broken promises damage trust.` };
  }

  if (args.step === "STAY_NIGHT") {
    const first = def.name.split(" ")[0];
    if (!def.romanceCapable || !state.openToRomance || npc.stage < 5) return { ok: false, message: "This is only for a romantic relationship." };
    if (npc.lastNight === state.day) return { ok: false, message: "You already spent last night together." };
    if (state.minuteOfDay < 1140 && state.minuteOfDay > 120) return { ok: false, message: "Ask in the evening, after 7 PM." };
    const wants = npc.affection >= 60 && npc.trust >= 60 && npc.tension < 30;
    if (!wants || rand(state) < 0.15) {
      npc.lastNight = state.day;
      addMessageToThread(state, args.npcId, wants ? "Not tonight, I have an early start. Rain check? ❤️" : "I'm not ready for that yet. I hope that's okay with you");
      return { ok: false, message: wants ? `${first} would rather go home tonight, and that's fine.` : `${first} isn't ready yet. Trust takes time.` };
    }
    npc.lastNight = state.day + (state.minuteOfDay >= 1140 ? 1 : 0);
    const wake = 480;
    advance(state.minuteOfDay >= 1140 ? 1440 - state.minuteOfDay + wake : wake - state.minuteOfDay);
    npc.affection = Math.min(100, npc.affection + 5);
    npc.trust = Math.min(100, npc.trust + 4);
    npc.tension = Math.max(0, npc.tension - 10);
    npc.lastInteractionDay = state.day;
    state.energy = 92;
    state.stress = Math.max(0, state.stress - 25);
    state.happiness = Math.min(100, state.happiness + 12);
    addMemory(state, args.npcId, "Spent the night together", "MILESTONE");
    addMessageToThread(state, args.npcId, ["I stole your hoodie. It's mine now", "You talk in your sleep, did you know that?", "That was a good morning. Let's have more of them"][state.day % 3]);
    return { ok: true, message: `You and ${first} spent the night together.` };
  }

  if (args.step === "END") {
    const wasRomantic = npc.stage >= 4;
    npc.ended = true;
    npc.stage = (wasRomantic ? 3 : npc.stage) as RelationshipStage;
    addMemory(state, args.npcId, `Ended ${wasRomantic ? "romantic relationship" : "close contact"} by mutual difficult decision`, "CONFLICT");
    addMessageToThread(state, args.npcId, `I respect you being honest with me, ${state.playerName}. It's sad, and I need space — but thank you for not dragging it out. Take care.`);
    return { ok: true, message: `You ended things respectfully with ${def.name}.` };
  }

  if (!def.romanceCapable) {
    return { ok: false, message: `${def.name} has made it clear she wants a strictly platonic/professional relationship. Romance is not available with her.` };
  }
  if (!state.openToRomance && npc.stage < 4) {
    return { ok: false, message: `You have turned OFF "Open to romance" in Social settings. Enable it if you personally wish to pursue dating.` };
  }

  if (args.step === "ASK_OUT") {
    if (npc.stage >= 4) return { ok: false, message: `You are already ${STAGE_LABELS[npc.stage]} with ${def.name}.` };
    if (npc.stage < 2 || npc.affection < 24 || npc.trust < 18 || npc.datesCount < 1) {
      return { ok: false, message: `Not ready yet — build to Acquaintance+, Affection ≥ 24, Trust ≥ 18 and share at least 1 outing together. Currently: ${STAGE_LABELS[npc.stage]}, Aff ${Math.round(npc.affection)}, Trust ${Math.round(npc.trust)}, Outings ${npc.datesCount}.` };
    }
    const willingness = npc.affection * 0.5 + npc.trust * 0.5 + (compat - 50) * 0.5 - npc.tension;
    if (willingness < 24) {
      npc.tension += 4;
      addMessageToThread(state, args.npcId, `You're sweet, ${state.playerName}, and I enjoy our talks — I just don't feel that spark right now. I hope we can still be good friends.`);
      return { ok: false, message: `${def.name} gently declined a romantic date ("she doesn't feel a spark right now") and wants friendship.` };
    }
    npc.stage = 4;
    npc.tension = Math.max(0, npc.tension - 8);
    addMemory(state, args.npcId, "Went on our first official romantic date — started Dating", "MILESTONE");
    addMessageToThread(state, args.npcId, `Yes, I'd love to go on a proper date with you! Somewhere we can talk and laugh — not overly fancy, just genuinely us.`);
    return { ok: true, message: `💖 ${def.name} said YES! Relationship stage: Dating.` };
  }

  if (args.step === "OFFICIAL" || args.step === "SERIOUS") {
    const req = args.step === "OFFICIAL"
      ? { minStage: 4, target: 5 as RelationshipStage, aff: 50, trust: 48, dates: 3, label: "Romantic Relationship" }
      : { minStage: 5, target: 6 as RelationshipStage, aff: 68, trust: 66, dates: 6, label: "Serious Relationship" };
    if (npc.stage !== req.minStage) return { ok: false, message: `Available from ${STAGE_LABELS[req.minStage]} stage.` };
    if (npc.affection < req.aff || npc.trust < req.trust || npc.datesCount < req.dates) {
      return { ok: false, message: `Needs Affection ${req.aff}, Trust ${req.trust} and ${req.dates} shared dates/outings (now Aff ${Math.round(npc.affection)}, Trust ${Math.round(npc.trust)}, Dates ${npc.datesCount}).` };
    }
    npc.stage = req.target;
    npc.affection = Math.min(100, npc.affection + 4);
    npc.trust = Math.min(100, npc.trust + 4);
    addMemory(state, args.npcId, `Relationship milestone: ${STAGE_LABELS[req.target]}`, "MILESTONE");
    addMessageToThread(state, args.npcId, args.step === "OFFICIAL"
      ? `So... we're official? 💛 Honestly, I've been hoping you'd ask. I'm really happy, ${state.playerName}.`
      : `Being this close to you feels right. I love how we support each other's dreams. I'm serious about building a life together.`);
    state.reputation = Math.min(1000, state.reputation + 2);
    return { ok: true, message: `Milestone reached with ${def.name}: ${STAGE_LABELS[req.target]}!` };
  }

  if (args.step === "PROPOSE") {
    if (npc.stage !== 6) return { ok: false, message: "Proposal unlocks in Serious Relationship stage." };
    if (npc.affection < 82 || npc.trust < 80 || npc.respect < 72) {
      return { ok: false, message: `Marriage requires deep trust — Affection ≥ 82, Trust ≥ 80, Respect ≥ 72 (now Aff ${Math.round(npc.affection)}, Trust ${Math.round(npc.trust)}, Respect ${Math.round(npc.respect)}).` };
    }
    const ringChoice = args.option || "classic";
    const ringCost = ringChoice === "simple" ? 50000 : ringChoice === "diamond" ? 1250000 : 250000;
    if (state.cash < ringCost) return { ok: false, message: `Your chosen ring budget costs ${formatINR(ringCost, true)}.` };
    state.cash -= ringCost;
    npc.stage = 7;
    addMemory(state, args.npcId, `Engaged! Proposal ring budget ${formatINR(ringCost, true)}`, "MILESTONE");
    addMessageToThread(state, args.npcId, `YES!! 💍 A million times yes! ${ringChoice === "simple" ? "I love that you chose something simple and meaningful instead of showing off." : "It's beautiful!"} Let's do life together, ${state.playerName}.`);
    pushNotification(state, { title: `Engaged to ${def.name}! 💍`, body: `Celebration unlocked — you can plan your wedding ceremony or keep celebrating privately.`, app: "Pulse", kind: "ACHIEVEMENT", targetTab: "social" });
    return { ok: true, message: `Engaged! ${def.name} said yes!` };
  }

  if (args.step === "MARRY") {
    if (npc.stage !== 7) return { ok: false, message: "You must be engaged first." };
    const style = args.option || "intimate";
    const cost = style === "grand" ? 15000000 : 300000;
    if (state.cash < cost) return { ok: false, message: `${style === "grand" ? "Grand destination palace wedding" : "Intimate heritage courtyard wedding"} costs ${formatINR(cost, true)}.` };
    state.cash -= cost;
    npc.stage = 8;
    npc.married = true;
    addMemory(state, args.npcId, `Married in a ${style === "grand" ? "grand palace celebration" : "warm intimate ceremony with close family"}`, "MILESTONE");
    addMessageToThread(state, args.npcId, `Forever starts today. 🤍 Thank you for choosing kindness, patience and me — through every bull and bear market of life.`);
    state.happiness = 100;
    state.reputation = Math.min(1000, state.reputation + 30);
    pushNotification(state, { title: `Congratulations on Your Wedding!`, body: `You married ${def.name} in a ${style === "grand" ? "grand celebration" : "warm intimate ceremony"}.`, app: "Family & Life", kind: "ACHIEVEMENT", targetTab: "social" });
    return { ok: true, message: `💍 Married to ${def.name}! Chapter complete — enjoy building your empire and life together.` };
  }
  return { ok: false, message: "Unknown relationship action." };
}

export function createSocialPost(state: GameState, args: { text: string; imageTag?: string }): Res {
  const text = (args.text || "").trim().slice(0, 280);
  if (!text) return { ok: false, message: "Write something to share on Pulse." };
  const tag = args.imageTag || "LIFESTYLE";
  state.socialPosts.unshift({ id: uid("post"), authorId: "player", day: state.day, text, imageTag: tag, likes: 0, comments: [] });
  const followersGain = Math.round(20 + state.reputation * 1.8 + rand(state) * 40);
  state.followers += followersGain;
  const isBoast = /rich|billionaire|money|crores|lambo|broke|flex/i.test(text);
  if (isBoast) state.valuesProfile["boastful"] = (state.valuesProfile["boastful"] || 0) + 1.5;
  else state.valuesProfile["authenticity"] = (state.valuesProfile["authenticity"] || 0) + 1.5;

  // NPC reactions match their actual personalities
  for (const [npcId, n] of Object.entries(state.npcs)) {
    if (!n.met || rand(state) > 0.38) continue;
    const def = CHARACTER_MAP[npcId];
    if (isBoast && def.wealthAffinity < 0.08) continue; // doesn't impress them
    const likeBoost = tag === "PHOTOGRAPHY" && def.interests.some((i) => /photo/i.test(i));
    const p = state.socialPosts[0];
    p.likes += likeBoost ? 2 : 1;
    if (rand(state) < 0.45) {
      const comments = likeBoost
        ? [`That light in your shot is beautiful! Where was this?`, `Okay, ${state.playerName}, nice framing on this one 👏`]
        : tag === "MARKETS"
          ? [`Solid discipline! Position sizing over prediction.`, `What conviction size are you holding on that thesis?`]
          : [`Love seeing you enjoy life!`, `Congrats ${state.playerName}! Well deserved.`];
      p.comments.push({ author: def.name, text: comments[Math.floor(rand(state) * comments.length)] });
    }
  }
  pushNotification(state, { title: "Posted on Pulse", body: `Your post is live! +${followersGain} new followers. Friends and followers are reacting in the feed.`, app: "Pulse", kind: "MESSAGE", targetTab: "social" });
  return { ok: true, message: `Shared on Pulse! +${followersGain} followers.` };
}

export function likeSocialPost(state: GameState, args: { postId: string }): Res {
  const post = state.socialPosts.find((p) => p.id === args.postId);
  if (!post) return { ok: false, message: "Post not found." };
  if (post.likedByPlayer) {
    post.likedByPlayer = false;
    post.likes = Math.max(0, post.likes - 1);
  } else {
    post.likedByPlayer = true;
    post.likes += 1;
    if (post.authorId !== "player" && state.npcs[post.authorId]) {
      const npc = state.npcs[post.authorId];
      if (npc.met) npc.affection = Math.min(100, npc.affection + 0.5);
    }
  }
  return { ok: true, message: post.likedByPlayer ? "Liked!" : "Removed like" };
}

export function handleLifeThreadChoice(state: GameState, choiceId: string, advance: AdvanceFn): Res {
  if (choiceId.startsWith("sign-offer-")) {
    const offerId = choiceId.replace("sign-offer-", "");
    // Dispatch via global custom event handled in index dispatcher (signal back with special prefix is messy — handle here via returned instruction?)
    return { ok: true, message: `REDIRECT_STARTUP:${offerId}` };
  }
  if (choiceId.startsWith("visit-founder-")) {
    const startupId = choiceId.replace("visit-founder-", "");
    const def = (awaitlessStartup(startupId));
    if (!def) return { ok: false, message: "Startup not found." };
    if (state.cash < 15000) return { ok: false, message: "Travel & meeting expenses for a private HQ visit cost ₹15,000 (unless in same city)." };
    const inCity = state.currentCity === def.city;
    state.cash -= inCity ? 1500 : 15000;
    advance(inCity ? 180 : 420);
    const nwBefore = computeNetWorth(state);
    void nwBefore;
    state.reputation = Math.min(1000, state.reputation + 6);
    state.skills.negotiation = Math.min(100, state.skills.negotiation + 3);
    const inv = state.startupInvestments[startupId];
    const newsText = `Private HQ meeting completed at ${def.name}, ${def.city}! You reviewed product demos and pipeline metrics with ${def.ceoName}. ${inv ? `Company revenue currently ~${formatINR(inv.revenueMonthly, true)}/mo.` : ""}`;
    addMessageToThread(state, def.npcCeoId || `ceo-${startupId}`, `It was wonderful hosting you at our ${def.city} headquarters today! You asked sharp questions about our burn rate and roadmap. Hope to catch up again soon — personally and professionally.`);
    state.happiness = Math.min(100, state.happiness + 10);
    return { ok: true, message: newsText };
  }
  if (choiceId.startsWith("conflict-")) {
    const [, action, npcId] = choiceId.split("-");
    const npc = state.npcs[npcId];
    const def = CHARACTER_MAP[npcId];
    if (!npc || !def) return { ok: false, message: "Not found." };
    const th = state.threads.find((t) => t.id === npcId);
    if (th) th.choices = [];
    if (action === "honest") {
      npc.trust = Math.min(100, npc.trust + 6);
      npc.tension = Math.max(0, npc.tension - 18);
      npc.affection = Math.min(100, npc.affection + 3);
      state.valuesProfile["honesty"] = (state.valuesProfile["honesty"] || 0) + 3;
      addMemory(state, npcId, "Had an honest heart-to-heart conversation during tension instead of avoiding it", "KINDNESS");
      addMessageToThread(state, npcId, `Thank you for not getting defensive and talking to me honestly. That's rare. Let's make time this weekend — just us, no laptops.`);
      return { ok: true, message: `Honest conversation resolved tension with ${def.name}. Trust +6.` };
    }
    if (action === "apologize") {
      npc.tension = Math.max(0, npc.tension - 22);
      npc.trust = Math.min(100, npc.trust + 4);
      state.valuesProfile["kindness"] = (state.valuesProfile["kindness"] || 0) + 2;
      addMessageToThread(state, npcId, `I appreciate you apologising. It matters to me that you noticed. Let's do better at making time for each other, okay?`);
      return { ok: true, message: `Apologised sincerely — ${def.name} softened.` };
    }
    npc.trust = Math.max(0, npc.trust - 14);
    npc.affection = Math.max(0, npc.affection - 12);
    npc.tension = Math.min(100, npc.tension + 20);
    addMemory(state, npcId, "Dismissed relationship concerns because of work/stocks", "CONFLICT");
    addMessageToThread(state, npcId, `Wow. Okay. I'll leave you to your screens then.`);
    return { ok: false, message: `${def.name} felt dismissed and hurt (Trust -14).` };
  }
  return { ok: false, message: "Choice expired or unavailable." };
}

function awaitlessStartup(id: string) {
  return STARTUPS.find((s) => s.id === id);
}

// ==================== DAILY LIFESTYLE SIMULATION ====================

export function dailyLivingCostEstimate(state: GameState): { total: number; items: { label: string; amount: number }[] } {
  const home = PROPERTY_MAP[state.homePropertyId] || PROPERTY_MAP["rented-room"];
  const isOwnHome = state.ownedProperties.some((p) => p.id === home.id && p.mode === "BUY");
  const rent = !isOwnHome ? home.rentMonthly / 30 : 0;
  const foodBase = home.tier <= 1 ? 210 : home.tier <= 3 ? 420 : home.tier === 4 ? 680 : home.tier <= 7 ? 1800 : 6500;
  const items: { label: string; amount: number }[] = [{ label: "Rent (pro-rata)", amount: rent }, { label: "Food & household essentials", amount: foodBase }];
  if (isOwnHome) {
    items.push({ label: "Home maintenance", amount: home.maintenanceMonthly / 30 });
    items.push({ label: "Property tax", amount: (home.buyPrice * home.taxAnnualPct) / 100 / 365 });
  }
  // All other owned homes not lived in
  for (const op of state.ownedProperties) {
    if (op.mode !== "BUY" || op.id === home.id) continue;
    const d = PROPERTY_MAP[op.id];
    if (!d) continue;
    items.push({ label: `Maint. ${d.name}`, amount: d.maintenanceMonthly / 30 });
    items.push({ label: `Tax ${d.name}`, amount: (d.buyPrice * d.taxAnnualPct) / 100 / 365 });
  }
  // Vehicles
  for (const v of state.ownedVehicles) {
    const m = VEHICLE_MAP[v.modelId];
    if (!m) continue;
    items.push({ label: `${m.brand} upkeep, fuel & insurance`, amount: m.maintenanceMonthly / 30 + m.fuelMonthly / 30 + (v.pricePaid * m.insuranceAnnualPct) / 100 / 365 });
  }
  // Internet & trading software
  const inet = INTERNET_PLANS.find((p) => p.id === state.internetPlan);
  const soft = SOFTWARE_PLANS.find((p) => p.id === state.tradingSoftware);
  if (inet) items.push({ label: "Internet plan", amount: inet.monthly / 30 });
  if (soft) items.push({ label: "Trading software", amount: soft.monthly / 30 });
  // Personal staff upgrade
  if (state.homeUpgrades.some((u) => u.id === "up-staff-suite" && (u.propertyId === state.homePropertyId || !u.propertyId))) {
    items.push({ label: "Personal staff & chef payroll", amount: 65000 / 30 });
  }
  return { total: Math.round(items.reduce((s, i) => s + i.amount, 0)), items };
}

export function processDailyLife(state: GameState) {
  const burn = dailyLivingCostEstimate(state);
  state.cash -= burn.total;
  if (state.cash < 0 && state.bank > 0) {
    // Savings cover the bills before any overdraft
    const used = Math.min(state.bank, -state.cash);
    moveBank(state, -used, "Daily bills");
    state.cash += used;
  }
  if (state.cash < 0) {
    // Overdraft emergency — credit card / overdraft line with penalty, credit score drop, never hard-lock player
    state.bankLoans.push({ id: uid("od"), principal: Math.abs(state.cash) * 1.02, rate: 0.24, emiMonthly: Math.max(1000, Math.round(Math.abs(state.cash) / 6)), remainingMonths: 6 });
    pushNotification(state, { title: "Overdraft Triggered", body: `Daily living & upkeep costs (${formatINR(burn.total)}) exceeded your balance. Bank activated an emergency overdraft — work shifts or freelance to clear it.`, app: "Banking", kind: "BANKING" });
    state.cash = 0;
    state.creditScore = Math.max(300, state.creditScore - 12);
  }

  // Passive rental income from owned properties leased out (not your current home)
  for (const op of state.ownedProperties) {
    if (op.mode === "BUY" && (op.monthlyRent || 0) > 0 && op.id !== state.homePropertyId) {
      const income = ((op.monthlyRent || 0) * 0.9) / 30;
      state.cash += income;
    }
    // Monthly home loan EMI on 1st of 30-day cycle
    if (op.mode === "BUY" && op.loanPrincipal > 0 && state.day % 30 === 1) {
      const interest = op.loanPrincipal * (0.0875 / 12);
      const pay = op.emiMonthly;
      if (state.cash < pay && state.bank > 0) {
        const pull = Math.min(state.bank, pay - state.cash);
        moveBank(state, -pull, `Home loan EMI • ${PROPERTY_MAP[op.id]?.name || op.id}`);
        state.cash += pull;
      }
      if (state.cash >= pay) {
        state.cash -= pay;
        op.loanPrincipal = Math.max(0, op.loanPrincipal - Math.max(0, pay - interest));
      } else {
        op.loanPrincipal += Math.round(pay * 0.2);
        state.creditScore = Math.max(300, state.creditScore - 15);
        pushNotification(state, { title: "Home Loan EMI Missed", body: `Could not debit full EMI on ${PROPERTY_MAP[op.id]?.name}. Credit score reduced.`, app: "Banking", kind: "BANKING" });
      }
      if (op.loanPrincipal < 1) op.loanPrincipal = 0;
    }
  }

  if (state.day % 365 === 0) state.ltcgExemptionUsed = 0;
  state.workedTodayHours = 0;
  state.energy = Math.min(100, state.energy + 12);
  state.stress = Math.max(0, state.stress - 4);

  // Natural NPC goal progression, birthdays & relationship dynamics
  for (const [npcId, npc] of Object.entries(state.npcs)) {
    const def = CHARACTER_MAP[npcId];
    if (!def || !npc.met) continue;
    npc.goalProgress = Math.min(100, npc.goalProgress + 0.35 + rand(state) * 0.7);
    if (npc.lastInteractionDay > 0 && state.day - npc.lastInteractionDay > 12 && npc.stage >= 3 && npc.stage <= 7) {
      npc.affection = Math.max(0, npc.affection - 1.5);
      if (rand(state) < 0.25) addMessageToThread(state, npcId, `Hey stranger — been ${state.day - npc.lastInteractionDay} days since we properly spoke! Are you buried in screens again?`);
    }
    // Birthday event
    if (state.day === npc.birthdayDay || (state.day > 365 && (state.day % 365) === (npc.birthdayDay % 365))) {
      pushNotification(state, { title: `It's ${def.name}'s Birthday! 🎂`, body: `Today is ${def.name}'s birthday. Wish her warmly or plan something special — remembered gestures build trust.`, app: "Calendar", kind: "MESSAGE", targetTab: "social" });
      addCalendarItem(state, { day: state.day, title: `${def.name}'s Birthday`, category: "PERSONAL", refId: npcId });
    }
  }

  // Broken promises from overdue personal promises (not birthdays)
  const overdue = state.calendar.filter((c) => c.category === "PERSONAL" && c.title.startsWith("Promise:") && c.day < state.day);
  for (const p of overdue) {
    if (p.refId && state.npcs[p.refId]) {
      const n = state.npcs[p.refId];
      n.trust = Math.max(0, n.trust - 14);
      n.affection = Math.max(0, n.affection - 10);
      n.tension = Math.min(100, n.tension + 16);
      addMemory(state, p.refId, `You broke your promise for Day ${p.day} ("${p.title}")`, "BROKEN_PROMISE");
      addMessageToThread(state, p.refId, `You promised we would do something together on Day ${p.day}, and then you never showed up or even messaged. I rearranged my schedule for you.`);
      pushNotification(state, { title: "Broken Promise Remembered", body: `${CHARACTER_MAP[p.refId]?.name} is hurt you missed your planned outing (Trust -14).`, app: "Messages", kind: "MESSAGE", targetTab: "social", refId: p.refId });
    }
  }
  state.calendar = state.calendar.filter((c) => !(c.category === "PERSONAL" && c.title.startsWith("Promise:") && c.day < state.day - 1));

  // Relationship tension from overwork (dynamic relationship event with meaningful dialogue options)
  for (const [npcId, npc] of Object.entries(state.npcs)) {
    if (!npc.met || npc.stage < 4 || npc.stage > 6 || npc.ended) continue;
    if (state.stress >= 80 || state.workedTodayHours >= 12) {
      const flagKey = `work-stress-${npcId}-${Math.floor(state.day / 21)}`;
      if (!state.milestonesHit.includes(flagKey)) {
        state.milestonesHit.push(flagKey);
        addMessageToThread(state, npcId, `${CHARACTER_MAP[npcId].name} noticed you barely look up from your screens anymore. You work 12-hour days and sleep late... I care about your ambition, but I miss you.`);
        addThreadChoices(state, npcId, [
          { id: `conflict-honest-${npcId}`, label: "Open up honestly & make real time together" },
          { id: `conflict-apologize-${npcId}`, label: "Apologise sincerely & reschedule time this week" },
          { id: `conflict-dismissive-${npcId}`, label: "\"My career comes first, don't be dramatic.\"" },
        ]);
        break; // max one relationship pressure event per day
      }
    }
    // Jealousy / boundaries if dating multiple people exclusively
    const seriousPartners = Object.entries(state.npcs).filter(([id, x]) => x.met && !x.ended && x.stage >= 5 && CHARACTER_MAP[id]?.romanceCapable);
    if (seriousPartners.length > 1 && npc.stage >= 5 && !state.milestonesHit.includes(`multi-partner-${npcId}-${Math.floor(state.day / 60)}`)) {
      state.milestonesHit.push(`multi-partner-${npcId}-${Math.floor(state.day / 60)}`);
      addMessageToThread(state, npcId, `Someone from my circle mentioned seeing you getting close to another founder. ${state.playerName}, I thought we were building something exclusive... I need honesty from you.`);
      addThreadChoices(state, npcId, [
        { id: `conflict-honest-${npcId}`, label: "Be transparent about your intentions & listen" },
        { id: `conflict-apologize-${npcId}`, label: "Apologise & clarify commitment" },
        { id: `conflict-dismissive-${npcId}`, label: "\"You don't get to tell me who I see.\"" },
      ]);
    }
  }

  // Context-aware invitations (only if eligible)
  const nw = computeNetWorth(state);
  const stage = computeStageNumber(state);
  const eligibleEvents = SOCIAL_EVENTS.filter((ev) => stage >= ev.minStage && nw >= ev.minNetWorth && state.reputation >= ev.minReputation);
  const sorted = eligibleEvents.sort((a, b) => {
    const aLocal = a.city === state.currentCity || (state.currentCity === "Ahmedabad" && a.city === "Gandhinagar") ? 1 : 0;
    const bLocal = b.city === state.currentCity || (state.currentCity === "Ahmedabad" && b.city === "Gandhinagar") ? 1 : 0;
    return bLocal - aLocal || a.minNetWorth - b.minNetWorth;
  });
  let createdInvites = 0;
  for (const ev of sorted) {
    if (createdInvites >= (state.day <= 2 ? 2 : 1)) break;
    const hasOpen = state.invitations.some((i) => i.eventId === ev.id && (i.status === "PENDING" || i.status === "ACCEPTED") && i.deadlineDay >= state.day);
    if (hasOpen) continue;
    if (ev.cost > state.cash * 0.6 && ev.cost > 10000) continue; // don't invite to ₹6.5L summits when player has ₹40k unless free pass
    const eventDay = state.day + 2 + ((state.day + ev.title.length) % 7);
    state.invitations.unshift({
      id: uid("inv"),
      eventId: ev.id,
      title: ev.title,
      day: eventDay,
      deadlineDay: eventDay + 5,
      location: `${ev.location}, ${ev.city}`,
      dressCode: ev.dressCode,
      cost: ev.cost,
      description: ev.description,
      status: "PENDING",
    });
    createdInvites += 1;
    pushNotification(state, {
      title: `Invitation: ${ev.title}`,
      body: `You are invited to ${ev.city} (${ev.dressCode} dress code). Ticket ${ev.cost === 0 ? "Free" : formatINR(ev.cost, true)} — RSVP in your Events & Calendar app.`,
      app: "Events",
      kind: "INVITATION",
      targetTab: "events",
      refId: ev.id,
    });
  }

  // Startup funding opportunity context-driven notifications
  if (stage >= 2 && state.day % 12 === 0) {
    const st = STARTUPS.filter((s) => s.unlockStage <= stage && s.unlockStage >= 2);
    if (st.length > 0) {
      const pick = st[state.day % st.length];
      pushNotification(state, { title: `New Investment Opportunity: ${pick.category}`, body: `A ${pick.category.toLowerCase()} startup (${pick.name}, fictional) is opening its ${pick.stageRound} round. Review the pitch deck & founder track record.`, app: "Startups", kind: "INVITATION", targetTab: "startups", refId: pick.id });
    }
  }
  if (nw >= 25000000 && !state.milestonesHit.includes("villa-listing-alert")) {
    state.milestonesHit.push("villa-listing-alert");
    pushNotification(state, { title: "New Property Listing: Private Villa with Pool", body: "A premium villa with private swimming pool, garden and panoramic city views is now available in your marketplace.", app: "Property", kind: "PROPERTY", targetTab: "properties" });
  }
  void HOME_UPGRADES;
  void PROPERTIES;
  void VEHICLES;
  void PAINT_COLORS;
}

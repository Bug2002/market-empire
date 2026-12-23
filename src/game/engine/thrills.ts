import type { AuctionItem, FlashEvent, GameState, IpoListing, OptionBet, RivalTrader, ThrillsState } from "../types";
import { computeNetWorth, formatINR } from "../utils";
import { moveBank, spendBank } from "./bank";
import { pushNotification, rand, uid } from "./core";
import { addNews } from "./market";

const IPO_NAMES = [
  { name: "NexaGrid Energy", sector: "Power", lot: 15000 },
  { name: "Vayu Drones", sector: "Defence", lot: 18000 },
  { name: "DesiPay Fintech", sector: "Fintech", lot: 14000 },
  { name: "Kaveri BioLabs", sector: "Pharma", lot: 20000 },
  { name: "Surya Chips", sector: "Semiconductors", lot: 22000 },
];

const AUCTION_POOL = [
  { name: "Vintage Steel Chronograph", category: "Watch", start: 45000 },
  { name: "Limited Signed Modern Art", category: "Art", start: 65000 },
  { name: "Classic Restored Coupe", category: "Car", start: 180000 },
  { name: "Rare Blue Sapphire Ring", category: "Jewellery", start: 110000 },
];

const DEFAULT_RIVALS: RivalTrader[] = [
  { id: "r1", name: "Rohan Desai", city: "Surat", netWorth: 48000, dailyRate: 0.008 },
  { id: "r2", name: "Sneha Iyer", city: "Chennai", netWorth: 165000, dailyRate: 0.011 },
  { id: "r3", name: "Vikram Malhotra", city: "Delhi", netWorth: 780000, dailyRate: 0.012 },
  { id: "r4", name: "Priya Nair", city: "Kochi", netWorth: 2800000, dailyRate: 0.013 },
  { id: "r5", name: "Kabir Singhania", city: "Mumbai", netWorth: 14000000, dailyRate: 0.014 },
  { id: "r6", name: "Anjali Mehta", city: "Bengaluru", netWorth: 65000000, dailyRate: 0.014 },
  { id: "r7", name: "Dev Kapoor", city: "Dubai", netWorth: 280000000, dailyRate: 0.012 },
  { id: "r8", name: "Aryan Oberoi", city: "London", netWorth: 980000000, dailyRate: 0.01 },
];

function makeIpo(s: GameState): IpoListing {
  const pick = IPO_NAMES[Math.floor(rand(s) * IPO_NAMES.length)];
  return {
    id: uid("ipo"),
    name: pick.name,
    sector: pick.sector,
    lotPrice: pick.lot,
    lotsApplied: 0,
    listDay: s.day + 3,
    status: "OPEN",
  };
}

function makeAuction(s: GameState): AuctionItem {
  const pick = AUCTION_POOL[Math.floor(rand(s) * AUCTION_POOL.length)];
  return {
    id: uid("auc"),
    name: pick.name,
    category: pick.category,
    currentBid: pick.start,
    playerBid: 0,
    endDay: s.day + 2,
    status: "OPEN",
  };
}

export function defaultThrills(s?: GameState): ThrillsState {
  const day = s?.day ?? 1;
  return {
    activeEvent: null,
    lastEventDay: 0,
    ipos: [
      { id: "ipo-init", name: "NexaGrid Energy", sector: "Power", lotPrice: 15000, lotsApplied: 0, listDay: day + 3, status: "OPEN" },
    ],
    options: [],
    auction: { id: "auc-init", name: "Vintage Steel Chronograph", category: "Watch", currentBid: 45000, playerBid: 0, endDay: day + 3, status: "OPEN" },
    ownedCollectibles: [],
    rivals: DEFAULT_RIVALS.map((r) => ({ ...r })),
    maaSentTotal: 0,
    charityTotal: 0,
  };
}

// ==================== LIVE FLASH CHOICE EVENTS ====================

function maybeSpawnFlashEvent(s: GameState) {
  if (s.thrills.activeEvent || s.day - s.thrills.lastEventDay < 3) return;
  if (rand(s) > 0.35) return;
  const templates: Omit<FlashEvent, "id" | "day">[] = [
    {
      kind: "INSIDER",
      title: "Hot Tip Before Closing Bell",
      body: "A friend claims a major announcement is coming after 3:15 PM. Big upside, or a steep SEBI penalty if caught.",
      amount: 10000,
      optionA: { label: "Bet ₹10,000 (from Bank)", effectText: "Risk/Reward" },
      optionB: { label: "Play it safe & ignore", effectText: "+3 Discipline / Safe" },
    },
    {
      kind: "STARTUP_FRIEND",
      title: "Friend's Food Cart Pitch",
      body: "Your college friend wants ₹15,000 from your bank to launch an evening food cart at Sabarmati Riverfront.",
      amount: 15000,
      optionA: { label: "Back friend (₹15,000)", effectText: "Up to 4× return or loss" },
      optionB: { label: "Wish them luck", effectText: "No risk" },
    },
    {
      kind: "CRYPTO_DIP",
      title: "Flash Crypto Dip!",
      body: "A sudden whale sell-off dropped prices for a few minutes. Jump in with ₹8,000 from bank or sit out?",
      amount: 8000,
      optionA: { label: "Buy the dip (₹8,000)", effectText: "High volatility bounce" },
      optionB: { label: "Hold cash", effectText: "Safe" },
    },
    {
      kind: "MEDIA",
      title: "Local Business Podcast Invite",
      body: "A Gujarati finance channel wants to interview you about your investing journey.",
      amount: 0,
      optionA: { label: "Accept interview", effectText: "+Reputation & followers" },
      optionB: { label: "Stay low-key", effectText: "-Stress" },
    },
  ];
  const pick = templates[Math.floor(rand(s) * templates.length)];
  s.thrills.activeEvent = { ...pick, id: uid("ev"), day: s.day };
  s.thrills.lastEventDay = s.day;
  pushNotification(s, {
    title: `Flash Event: ${pick.title}`,
    body: "Open the Thrills tab in your Phone to choose before it passes!",
    app: "Market Empire",
    kind: "INVITATION",
    targetTab: "banking",
  });
}

export function resolveFlashEvent(s: GameState, choice: "A" | "B"): { ok: boolean; message: string } {
  const ev = s.thrills.activeEvent;
  if (!ev) return { ok: false, message: "No active flash event." };
  if (choice === "B") {
    s.thrills.activeEvent = null;
    if (ev.kind === "INSIDER") s.skills.discipline = Math.min(100, s.skills.discipline + 2);
    if (ev.kind === "MEDIA") s.stress = Math.max(0, s.stress - 8);
    return { ok: true, message: "Played it safe and moved on." };
  }
  if (ev.amount > 0) {
    const err = spendBank(s, ev.amount, `Flash event: ${ev.title}`);
    if (err) return { ok: false, message: err };
  }
  s.thrills.activeEvent = null;

  if (ev.kind === "INSIDER") {
    if (rand(s) < 0.58) {
      const win = Math.round(ev.amount * 2.4);
      moveBank(s, win, "Flash tip trade profit");
      return { ok: true, message: `Jackpot! The tip paid off — ${formatINR(win)} credited to bank!` };
    }
    const fine = 5000;
    if (s.bank >= fine) moveBank(s, -fine, "SEBI compliance penalty");
    s.reputation = Math.max(0, s.reputation - 4);
    return { ok: true, message: "Bad tip! Lost the trade and paid a ₹5,000 compliance fine." };
  }
  if (ev.kind === "STARTUP_FRIEND") {
    if (rand(s) < 0.52) {
      const win = Math.round(ev.amount * (2 + rand(s) * 2));
      moveBank(s, win, "Food cart startup payout");
      s.happiness = Math.min(100, s.happiness + 10);
      addNews(s, { title: `${s.playerName}'s angel bet on Ahmedabad food cart booms!`, summary: `Early backing turned ₹15,000 into ${formatINR(win)}.`, impact: 0.05, sentiment: "POSITIVE", category: "STARTUP" });
      return { ok: true, message: `The food cart exploded in popularity! Received ${formatINR(win)} in bank!` };
    }
    return { ok: true, message: "The food cart shut down after monsoon season. Tough break, but your friend appreciated you." };
  }
  if (ev.kind === "CRYPTO_DIP") {
    if (rand(s) < 0.6) {
      const win = Math.round(ev.amount * 1.85);
      moveBank(s, win, "Crypto dip bounce profit");
      return { ok: true, message: `Nice timing! The rebound paid ${formatINR(win)} to your bank!` };
    }
    const back = Math.round(ev.amount * 0.6);
    moveBank(s, back, "Crypto dip exit");
    return { ok: true, message: `Dipped further! Salvaged ${formatINR(back)} back to bank.` };
  }
  // MEDIA
  s.reputation = Math.min(1000, s.reputation + 15);
  s.followers += 1200;
  addNews(s, { title: `Spotlight: ${s.playerName} shares investing lessons on local podcast`, summary: `The young Ahmedabad trader draws attention from retail investors.`, impact: 0.03, sentiment: "POSITIVE", category: "MARKET" });
  return { ok: true, message: "Great interview! +15 Reputation and +1,200 followers!" };
}

// ==================== IPO LOTTERY ====================

export function applyIpo(s: GameState, ipoId: string, lots = 1): { ok: boolean; message: string } {
  const ipo = s.thrills.ipos.find((x) => x.id === ipoId && x.status === "OPEN");
  if (!ipo) return { ok: false, message: "IPO is no longer open." };
  const n = Math.max(1, Math.min(5, Math.floor(lots)));
  if (ipo.lotsApplied + n > 5) return { ok: false, message: "Maximum 5 lots per IPO." };
  const cost = ipo.lotPrice * n;
  const err = spendBank(s, cost, `IPO Application: ${ipo.name} (${n} lot${n > 1 ? "s" : ""})`);
  if (err) return { ok: false, message: err };
  ipo.lotsApplied += n;
  return { ok: true, message: `Applied for ${n} lot(s) of ${ipo.name}. Listing on Day ${ipo.listDay}!` };
}

// ==================== OPTIONS (CALLS & PUTS) ====================

export function buyOptionBet(s: GameState, symbol: string, side: "CALL" | "PUT", premium: number): { ok: boolean; message: string } {
  const amt = Math.round(Number(premium));
  if (!Number.isFinite(amt) || amt < 1000) return { ok: false, message: "Minimum option premium is ₹1,000." };
  const price = s.stocks[symbol]?.price ?? s.cryptos[symbol]?.price ?? 0;
  if (price <= 0) return { ok: false, message: "Invalid symbol." };
  const err = spendBank(s, amt, `${side} Option: ${symbol}`);
  if (err) return { ok: false, message: err };
  const bet: OptionBet = {
    id: uid("opt"),
    symbol,
    side,
    premium: amt,
    entryPrice: price,
    expireDay: s.day + 2,
    status: "OPEN",
  };
  s.thrills.options.unshift(bet);
  s.thrills.options = s.thrills.options.slice(0, 20);
  return { ok: true, message: `Bought ${symbol} ${side} for ${formatINR(amt)} (expires Day ${bet.expireDay}).` };
}

// ==================== STREET AUCTION WARS ====================

export function placeAuctionBid(s: GameState, bidAmount: number): { ok: boolean; message: string } {
  const auc = s.thrills.auction;
  if (!auc || auc.status !== "OPEN") return { ok: false, message: "No active auction right now." };
  const minBid = Math.round(auc.currentBid * 1.1);
  const bid = Math.max(minBid, Math.round(Number(bidAmount) || minBid));
  const extra = bid - auc.playerBid;
  const err = spendBank(s, extra, `Auction bid: ${auc.name}`);
  if (err) return { ok: false, message: err };
  auc.currentBid = bid;
  auc.playerBid = bid;
  return { ok: true, message: `You lead the bid for ${auc.name} at ${formatINR(bid)}! Ends Day ${auc.endDay}.` };
}

// ==================== FAMILY (MAA) & CHARITY (80G) ====================

export function sendMoneyToMaa(s: GameState, amount: number): { ok: boolean; message: string } {
  const amt = Math.round(Number(amount));
  if (!Number.isFinite(amt) || amt < 500) return { ok: false, message: "Minimum transfer to Maa is ₹500." };
  const err = spendBank(s, amt, "Family transfer: Sent to Maa");
  if (err) return { ok: false, message: err };
  s.thrills.maaSentTotal += amt;
  s.happiness = Math.min(100, s.happiness + Math.min(20, Math.max(4, Math.round(amt / 2500))));
  s.reputation = Math.min(1000, s.reputation + 2);
  pushNotification(s, { title: "Maa received your transfer", body: `"God bless you beta, received ${formatINR(amt)}. Eat properly!"`, app: "Messages", kind: "MESSAGE", targetTab: "messages" });
  return { ok: true, message: `Sent ${formatINR(amt)} to Maa from Shakti Bank! Happiness boosted.` };
}

export function donateCharity(s: GameState, amount: number): { ok: boolean; message: string } {
  const amt = Math.round(Number(amount));
  if (!Number.isFinite(amt) || amt < 1000) return { ok: false, message: "Minimum charity donation is ₹1,000." };
  const err = spendBank(s, amt, "Charity donation (80G tax deductible)");
  if (err) return { ok: false, message: err };
  s.thrills.charityTotal += amt;
  const rep = Math.min(60, Math.max(3, Math.round(amt / 5000)));
  s.reputation = Math.min(1000, s.reputation + rep);
  s.happiness = Math.min(100, s.happiness + 8);
  if (amt >= 25000) {
    addNews(s, { title: `${s.playerName} donates ${formatINR(amt, true)} to Ahmedabad education & health drive`, summary: `Eligible for 80G tax deduction on annual ITR filing.`, impact: 0.04, sentiment: "POSITIVE", category: "MARKET" });
  }
  return { ok: true, message: `Donated ${formatINR(amt)} from bank! +${rep} Reputation & 80G tax deduction added.` };
}

// ==================== BOARDROOM DECISIONS ====================

export function runBoardroomDecision(s: GameState, choice: "SERIES_A" | "DUBAI" | "PRODUCT" | "COST"): { ok: boolean; message: string } {
  const biz = s.businesses[0];
  if (!biz) return { ok: false, message: "Register a company first to hold a board meeting." };
  if (choice === "SERIES_A") {
    const raise = Math.max(500000, Math.round(biz.valuation * 0.2));
    biz.cash += raise;
    biz.valuation = Math.round(biz.valuation * 1.18);
    biz.playerEquityPct = Number((biz.playerEquityPct * 0.88).toFixed(2));
    addNews(s, { title: `${biz.name} closes Series A round of ${formatINR(raise, true)}!`, summary: `Valuation jumps to ${formatINR(biz.valuation, true)}.`, impact: 0.06, sentiment: "POSITIVE", category: "STARTUP" });
    return { ok: true, message: `Series A closed! ${formatINR(raise, true)} added to ${biz.name} cash (valuation ${formatINR(biz.valuation, true)}).` };
  }
  if (choice === "DUBAI") {
    const cost = 250000;
    const err = spendBank(s, cost, `${biz.name} Dubai expansion`);
    if (err) return { ok: false, message: err };
    biz.monthlyRevenue = Math.round(biz.monthlyRevenue * 1.25 + 150000);
    biz.reputation = Math.min(1000, biz.reputation + 15);
    s.reputation = Math.min(1000, s.reputation + 8);
    return { ok: true, message: `${biz.name} expanded to Dubai! Revenue & reputation boosted.` };
  }
  if (choice === "PRODUCT") {
    const cost = 150000;
    const err = spendBank(s, cost, `${biz.name} new product launch`);
    if (err) return { ok: false, message: err };
    biz.valuation = Math.round(biz.valuation * 1.15);
    biz.monthlyRevenue = Math.round(biz.monthlyRevenue * 1.18 + 80000);
    return { ok: true, message: `New product launched for ${biz.name}! Valuation +15%.` };
  }
  // COST
  biz.officeMonthlyCost = Math.max(15000, Math.round(biz.officeMonthlyCost * 0.85));
  biz.cash += 50000;
  return { ok: true, message: `Burn rate trimmed at ${biz.name}. Saved ₹50,000 & lowered monthly overhead.` };
}

// ==================== LUXURY CONCIERGE SERVICES ====================

export const LUXURY_SERVICES = [
  { id: "chef", name: "Private Chef & Gourmet Meal", cost: 18000, desc: "+30 Energy, +14 Happiness, −12 Stress" },
  { id: "chauffeur", name: "Personal Chauffeur for the Week", cost: 35000, desc: "−25 Stress, +10 Happiness, +6 Rep" },
  { id: "spa", name: "5-Star Spa & Wellness Retreat", cost: 45000, desc: "Full 100% Energy, 0 Stress, +18 Happiness" },
  { id: "jet", name: "Private Jet Weekend Escape", cost: 250000, desc: "+25 Happiness, +25 Rep, +3K Followers" },
  { id: "yacht", name: "VIP Yacht Party (Goa / Dubai)", cost: 500000, desc: "+45 Rep, +8K Followers, Headline!" },
] as const;

export function buyLuxuryService(s: GameState, serviceId: string): { ok: boolean; message: string } {
  const svc = LUXURY_SERVICES.find((x) => x.id === serviceId);
  if (!svc) return { ok: false, message: "Luxury service not found." };
  const err = spendBank(s, svc.cost, `Luxury Concierge: ${svc.name}`);
  if (err) return { ok: false, message: err };

  if (svc.id === "chef") {
    s.energy = Math.min(100, s.energy + 30);
    s.happiness = Math.min(100, s.happiness + 14);
    s.stress = Math.max(0, s.stress - 12);
  } else if (svc.id === "chauffeur") {
    s.stress = Math.max(0, s.stress - 25);
    s.happiness = Math.min(100, s.happiness + 10);
    s.reputation = Math.min(1000, s.reputation + 6);
  } else if (svc.id === "spa") {
    s.energy = 100;
    s.stress = 0;
    s.happiness = Math.min(100, s.happiness + 18);
    s.reputation = Math.min(1000, s.reputation + 4);
  } else if (svc.id === "jet") {
    s.happiness = Math.min(100, s.happiness + 25);
    s.reputation = Math.min(1000, s.reputation + 25);
    s.followers += 3000;
    addNews(s, { title: `${s.playerName} spotted boarding a private jet for a weekend getaway`, summary: `Luxury lifestyle sparks buzz across social feeds.`, impact: 0.03, sentiment: "POSITIVE", category: "MARKET" });
  } else if (svc.id === "yacht") {
    s.happiness = Math.min(100, s.happiness + 25);
    s.reputation = Math.min(1000, s.reputation + 45);
    s.followers += 8000;
    addNews(s, { title: `${s.playerName} hosts exclusive VIP Yacht Party for founders & investors`, summary: `Big names attend as net worth climbs.`, impact: 0.05, sentiment: "POSITIVE", category: "MARKET" });
  }
  pushNotification(s, { title: svc.name, body: `${svc.desc}. Paid ${formatINR(svc.cost)} from Shakti Bank.`, app: "Arena", kind: "ACHIEVEMENT", targetTab: "banking" });
  return { ok: true, message: `Enjoyed ${svc.name}! (${svc.desc})` };
}

// ==================== DAILY TICK ====================

export function dailyThrillsTick(s: GameState) {
  maybeSpawnFlashEvent(s);

  // Settle IPO listings
  for (const ipo of s.thrills.ipos) {
    if (ipo.status !== "OPEN" || s.day < ipo.listDay) continue;
    ipo.status = "LISTED";
    if (ipo.lotsApplied > 0) {
      const invested = ipo.lotsApplied * ipo.lotPrice;
      const allotted = rand(s) < 0.72;
      if (!allotted) {
        moveBank(s, invested, `IPO refund (not allotted): ${ipo.name}`);
        ipo.resultPct = 0;
        ipo.payout = invested;
        pushNotification(s, { title: `IPO Refund: ${ipo.name}`, body: `Not allotted — ${formatINR(invested)} refunded to Shakti Bank.`, app: "Thrills", kind: "STOCK", targetTab: "banking" });
      } else {
        const popPct = -0.18 + rand(s) * 0.92; // -18% to +74%!
        const payout = Math.round(invested * (1 + popPct));
        moveBank(s, payout, `IPO listing settlement: ${ipo.name}`);
        ipo.resultPct = Math.round(popPct * 100);
        ipo.payout = payout;
        pushNotification(s, {
          title: `IPO Listed: ${ipo.name} ${popPct >= 0 ? "+" : ""}${ipo.resultPct}%!`,
          body: `Received ${formatINR(payout)} into Shakti Bank (invested ${formatINR(invested)}).`,
          app: "Thrills",
          kind: "ACHIEVEMENT",
          targetTab: "banking",
        });
      }
    }
  }
  if (!s.thrills.ipos.some((x) => x.status === "OPEN")) {
    s.thrills.ipos.unshift(makeIpo(s));
    s.thrills.ipos = s.thrills.ipos.slice(0, 6);
  }

  // Settle expired options
  for (const opt of s.thrills.options) {
    if (opt.status !== "OPEN" || s.day < opt.expireDay) continue;
    opt.status = "SETTLED";
    const cur = s.stocks[opt.symbol]?.price ?? s.cryptos[opt.symbol]?.price ?? opt.entryPrice;
    const move = (cur - opt.entryPrice) / opt.entryPrice;
    const dirMove = opt.side === "CALL" ? move : -move;
    const payout = dirMove > 0 ? Math.min(Math.round(opt.premium * 3.5), Math.round(opt.premium * (1 + dirMove * 18))) : 0;
    opt.payout = payout;
    if (payout > 0) {
      moveBank(s, payout, `Option payout: ${opt.symbol} ${opt.side}`);
      pushNotification(s, { title: `Option WON: ${opt.symbol} ${opt.side}`, body: `Paid ${formatINR(payout)} into Shakti Bank!`, app: "Thrills", kind: "STOCK", targetTab: "banking" });
    } else {
      pushNotification(s, { title: `Option Expired: ${opt.symbol} ${opt.side}`, body: `${opt.symbol} moved against your bet. Premium forfeited.`, app: "Thrills", kind: "STOCK", targetTab: "banking" });
    }
  }

  // Resolve auction
  const auc = s.thrills.auction;
  if (auc && auc.status === "OPEN") {
    if (s.day < auc.endDay && auc.playerBid > 0 && rand(s) < 0.35) {
      // Rival outbids! Refund old player bid? No, keep playerBid recorded so player pays only the difference
      auc.currentBid = Math.round(auc.currentBid * 1.12);
    }
    if (s.day >= auc.endDay) {
      if (auc.playerBid >= auc.currentBid && auc.playerBid > 0) {
        auc.status = "WON";
        s.thrills.ownedCollectibles.unshift({ name: auc.name, value: Math.round(auc.playerBid * 1.15), day: s.day });
        s.reputation = Math.min(1000, s.reputation + 10);
        addNews(s, { title: `${s.playerName} wins ${auc.name} at auction for ${formatINR(auc.playerBid, true)}!`, summary: `Collectors take notice as the rare piece joins a private collection.`, impact: 0.02, sentiment: "POSITIVE", category: "MARKET" });
        pushNotification(s, { title: `Auction WON: ${auc.name}`, body: `Added to your collection (+10 Reputation)!`, app: "Thrills", kind: "ACHIEVEMENT", targetTab: "banking" });
      } else {
        auc.status = "LOST";
        if (auc.playerBid > 0) moveBank(s, auc.playerBid, `Auction refund: ${auc.name}`);
      }
      s.thrills.auction = makeAuction(s);
    }
  } else if (!auc) {
    s.thrills.auction = makeAuction(s);
  }

  // Advance rivals & fire news when player overtakes one!
  const playerNw = computeNetWorth(s);
  for (const r of s.thrills.rivals) {
    r.netWorth = Math.round(r.netWorth * (1 + r.dailyRate * (0.4 + rand(s) * 1.2)));
    if (!r.passed && playerNw > r.netWorth) {
      r.passed = true;
      addNews(s, { title: `${s.playerName} overtakes ${r.name} (${r.city}) on the Wealth Leaderboard!`, summary: `Net worth crossed ${formatINR(playerNw, true)}.`, impact: 0.04, sentiment: "POSITIVE", category: "MARKET" });
      pushNotification(s, { title: `Rival Overtaken!`, body: `You passed ${r.name} (${r.city}) on the Billionaire Leaderboard!`, app: "Thrills", kind: "ACHIEVEMENT", targetTab: "banking" });
    }
  }

  // Seasonal events: Diwali bonus, Union Budget Day, Year-End Gala
  const doy = s.day % 365;
  if (doy === 210) {
    moveBank(s, 5000, "Diwali festive bonus");
    s.happiness = Math.min(100, s.happiness + 12);
    addNews(s, { title: "Happy Diwali! Markets glow as festive bonus hits Shakti Bank", summary: "₹5,000 festive bonus credited to your bank account.", impact: 0.08, sentiment: "POSITIVE", category: "MARKET" });
    pushNotification(s, { title: "Happy Diwali!", body: "₹5,000 festive bonus credited to Shakti Bank. +12 Happiness!", app: "Market Empire", kind: "ACHIEVEMENT", targetTab: "banking" });
  } else if (doy === 300) {
    addNews(s, { title: "Union Budget Day! High market volatility expected", summary: "Traders brace for tax & sector swings across NSE and Crypto.", impact: 0.14, sentiment: "NEUTRAL", category: "MACRO" });
    pushNotification(s, { title: "Union Budget Day", body: "Big market swings ahead — check your Arena options & holdings!", app: "Trading", kind: "STOCK", targetTab: "markets" });
  } else if (doy === 0 && s.day >= 365) {
    s.reputation = Math.min(1000, s.reputation + 20);
    s.followers += 2000;
    addNews(s, { title: `Year-End Gala: ${s.playerName} completes another year in Market Empire!`, summary: `Net worth stands at ${formatINR(playerNw, true)}.`, impact: 0.05, sentiment: "POSITIVE", category: "MARKET" });
    pushNotification(s, { title: "Year-End Award Gala", body: "+20 Reputation & +2,000 followers for completing another year!", app: "Market Empire", kind: "ACHIEVEMENT", targetTab: "banking" });
  }
}

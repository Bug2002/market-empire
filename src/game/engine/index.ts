import type { GameState, GameAction, Position, AssetType } from "../types";
import { COMPANIES, SECTORS, INITIAL_USD_INR, INITIAL_HKD_INR } from "../data/market";
import { STARTER_FASHION_IDS } from "../data/lifestyle";
import { CHARACTERS } from "../data/characters";
import {
  computeNetWorth,
  formatINR,
  formatPct,
  getPositionKey,
  getQuoteInr,
  getQuoteNative,
  getDateString,
  getSessionInfo,
} from "../utils";
import {
  buildInitialMarkets,
  stepMarkets,
  runEarningsAndDividends,
  randomMarketNewsTick,
  processDailyMarketState,
  ensureCalendarHorizon,
  addNews,
  placeOrExecuteOrder,
  executeTrade as execTrade,
} from "./market";
import {
  pushNotification,
  addMessageToThread,
  addCalendarItem,
  meetNpc,
  checkMilestonesAndSocialTriggers,
  rand,
} from "./core";
import {
  negotiateStartup,
  signStartupDeal,
  followOnStartup,
  exitStartup,
  tickStartupsWeekly,
  upgradeLab,
  trainModel,
  createAgent,
  controlAgent,
  resetAndWithdrawAgent,
  fundAgent,
  tickAgents,
  tickTrainingProgress,
  runStartupFundraisingAnalysis,
} from "./venturesStartupAi";
import {
  buyRig,
  toggleRig,
  maintainRigs,
  sellRig,
  upgradeMiningFacility,
  expandPowerOrCooling,
  changeElectricityTariff,
  buyMiningLandOrHireTech,
  stakeCrypto,
  unstakeCrypto,
  tickMining,
  dailyMiningUpkeep,
  registerBusiness,
  hireEmployee,
  employeeAction,
  manageBusinessStrategy,
  tickBusinessesMonthly,
  openFixedDeposit,
  breakFixedDeposit,
  takePersonalLoan,
  processDailyFinance,
} from "./miningBusiness";
import {
  buyFashion,
  buyElectronic,
  tickDeliveries,
  equipFashion,
  saveOutfit,
  applyOutfit,
  equipElectronic,
  buyInternetOrSoftware,
  buyHomeUpgrade,
  rentProperty,
  buyProperty,
  moveInOwnedProperty,
  toggleLeaseProperty,
  sellProperty,
  buyVehicle,
  customizeVehicle,
  driveVehicle,
  sellVehicle,
  applyJob,
  workShift,
  doGig,
  studyCourse,
  sleep,
  wellness,
  visitCitySpot,
  travelCity,
  buyAviation,
  respondInvitation,
  attendSocialEvent,
  sendFriendRequest,
  sendNpcMessage,
  sendDialogueChoice,
  planDate,
  giveGift,
  relationshipStep,
  createSocialPost,
  likeSocialPost,
  handleLifeThreadChoice,
  processDailyLife,
  tickPeople,
  type AdvanceFn,
} from "./life";

import { dailyLongTerm, investLongTerm, reconcileLongTerm, sellLongTerm, setMonthly } from "./longTerm";
import { transfer, type Purse } from "./bank";
import { CA_ANNUAL_FEE, CA_NAME, dailyCaCheck, fileTaxReturn, fireCa, hireCa } from "./ca";
import {
  claimChallenge,
  dailyExtrasTick,
  defaultExtras,
  fileBusinessGst,
  investFund,
  payCreditCardBill,
  redeemFund,
  setSip,
  settleTaxNotice,
  spendCreditCard,
  toggleInsurance,
} from "./extras";
import {
  applyIpo,
  buyLuxuryService,
  buyOptionBet,
  dailyThrillsTick,
  defaultThrills,
  donateCharity,
  placeAuctionBid,
  resolveFlashEvent,
  runBoardroomDecision,
  sendMoneyToMaa,
} from "./thrills";
import { dailyRealismTick } from "./realism";
import { buyTools, dailyHeat, guessCode, hireLawyer, listFile, quitHack, startHack, tickDarkWeb, withdrawDark } from "./hacking";
import { billSignals, buySignal, changePower, cancelRenewal, reconcileSignals, sellAllAuto, setAuto, setMarkets, setPayout, subscribe, tickSignals } from "./signals";
import { advanceMissions, FEATURE_NAMES, lockedFeature, recordAction, unlockLevel } from "../progression";

export { runBacktest } from "./market";
export { getHiringPool } from "./miningBusiness";
export { runStartupFundraisingAnalysis } from "./venturesStartupAi";
export { estimateTrainingCost, computeAgentBacktest } from "./venturesStartupAi";

/** Yearly interest on the bank account. */
export const BANK_RATE = 0.04;

export const DEFAULT_SAVE_KEY = "empire-default-save";

export function createInitialState(playerName = "Aarav Patel", saveKey = DEFAULT_SAVE_KEY): GameState {
  const { stocks, cryptos } = buildInitialMarkets();
  const sectorMomentum: Record<string, number> = {};
  for (const s of SECTORS) sectorMomentum[s] = (rand({ rngSeed: s.length * 99 } as GameState) - 0.5) * 0.5;
  sectorMomentum["Crypto"] = 0.1;

  const npcs: GameState["npcs"] = {};
  CHARACTERS.forEach((c, i) => {
    npcs[c.id] = {
      id: c.id,
      met: false,
      connectionAccepted: false,
      romanceEligibleKnown: false,
      stage: 0,
      affection: 0,
      trust: 0,
      respect: 0,
      tension: 0,
      datesCount: 0,
      giftsGiven: [],
      lastInteractionDay: 0,
      lastDateDay: 0,
      birthdayDay: 9 + ((i * 23) % 290),
      goalProgress: 5 + ((i * 7) % 25),
      memories: [],
    };
  });

  const state: GameState = {
    progress: { done: [], counts: {} },
    signals: { plan: null, trial: false, trialUsed: false, renews: false, paidUntil: 0, power: 1, markets: { stock: true, forex: true, crypto: true }, wallet: 0, payout: "wallet", best: 0, banked: 0, fade: {}, auto: false, budget: 0, autoStart: 0, autoProfit: 0, list: [] },
    version: 3,
    playerName: playerName.trim() || "Aarav Patel",
    saveKey,
    revision: 1,
    day: 1,
    minuteOfDay: 495, // 08:15 AM IST
    totalMinutes: 495,
    speed: 1,
    cash: 12000,
    bank: 26000,
    bankLog: [],
    ca: { hired: false, name: CA_NAME, feeAnnual: CA_ANNUAL_FEE, lastFiledDay: 0, taxHistory: [] },
    extras: defaultExtras(),
    thrills: defaultThrills(),
    hack: { wins: 0, tools: 0, heat: 0, wallet: 0, sold: 0, files: [], ready: {}, job: null, last: null },
    longTerm: { monthly: 0, nextDay: 0, earned: 0, startedDay: 0, holdings: [] },
    startingCapital: 38000,
    netWorthHistory: [{ day: 1, value: 38000 }],
    positions: {},
    notifications: [],
    emails: [],
    pendingOrders: [],
    tradeHistory: [],
    watchlist: ["NVDA", "TCS", "RELIANCE", "AAPL"],
    alerts: [],
    realizedPnl: 0,
    realizedStockPnl: 0,
    realizedCryptoPnl: 0,
    feesPaidTotal: 0,
    taxesPaidTotal: 0,
    dividendsReceivedTotal: 0,
    bestTradePnl: 0,
    worstTradePnl: 0,
    monthlyReturns: [],
    monthStartNetWorth: 38000,
    lastYearNetWorth: 38000,
    ltcgExemptionUsed: 0,
    fixedDeposits: [],
    journal: [{ id: "j-init", day: 1, text: "Started my journey in a small rented room in Ghatlodia, Ahmedabad. Savings ₹38,000. Goal: learn markets properly before risking big money.", mood: "Determined" }],
    stocks,
    cryptos,
    sectorMomentum,
    interestRateIndia: 6.5,
    interestRateUs: 4.5,
    inflation: 4.8,
    gdpGrowth: 6.7,
    regime: "Sideways Market",
    regimeDaysLeft: 16,
    riskSentiment: 0.05,
    fxRates: { USD: INITIAL_USD_INR, HKD: INITIAL_HKD_INR },
    news: [],
    earningsReports: [],
    calendar: [],
    jobId: "data-entry",
    workedTodayHours: 0,
    skills: { finance: 3, coding: 6, negotiation: 2, discipline: 4 },
    energy: 86,
    stress: 14,
    happiness: 58,
    reputation: 0,
    followers: 142,
    creditScore: 685,
    unlockedLocations: ["Ahmedabad"],
    currentCity: "Ahmedabad",
    homePropertyId: "rented-room",
    ownedProperties: [{ id: "rented-room", acquiredDay: 1, mode: "RENT", loanPrincipal: 0, emiMonthly: 0, monthlyRent: 4500, depositPaid: 9000 }],
    homeUpgrades: [],
    wardrobe: STARTER_FASHION_IDS.map((id) => ({ itemId: id, boughtDay: 0, deliveredDay: 0, delivered: true })),
    equipped: { top: "hnm-tee-white", bottom: "hnm-jeans-black" },
    ownedElectronics: ["used-ideapad", "redmi-basic"],
    deliveries: [],
    jetMembership: false,
    privateJetOwned: false,
    equippedPhone: "redmi-basic",
    equippedLaptop: "used-ideapad",
    internetPlan: "basic-50",
    tradingSoftware: "basic-terminal",
    ownedVehicles: [],
    garageExpansion: 0,
    savedOutfits: [{ name: "Everyday Basics", slots: { top: "hnm-tee-white", bottom: "hnm-jeans-black" } }],
    openToRomance: true,
    valuesProfile: { curiosity: 3, discipline: 3, honesty: 2 },
    npcs,
    threads: [],
    socialPosts: [
      { id: "post-seed-1", authorId: "player", day: 0, text: "Slow Sunday before starting another week of spreadsheet shifts. Caught this calm evening sky at Sabarmati Riverfront on my budget phone. Small room, big sky. 📷", imageTag: "PHOTOGRAPHY", likes: 38, comments: [{ author: "Kavita Rao", text: "The sky reflection on the water is lovely 💙" }] },
      { id: "post-seed-2", authorId: "isabella", day: 0, text: "We just crossed 38 manufacturing plants using LumenStack's planning engine. Good software isn't loud — it quietly saves people weeks of chaos. Excited for what this year looks like.", imageTag: "TECH", likes: 2140, comments: [{ author: "Devika Menon", text: "Inspiring building, Isabella!" }] },
      { id: "post-seed-3", authorId: "ananya", day: 1, text: "Spent Saturday refactoring a messy ETL pipeline and found a bug older than my niece. Tiny fix, huge peace. Anyone else love boring reliable systems?", imageTag: "TECH", likes: 94, comments: [{ author: "Hannah Brooks", text: "Boring and reliable is elite engineering." }] },
      { id: "post-seed-4", authorId: "meera", day: 1, text: "Hot take: if your thesis only works when the Fed cuts rates twice and nothing goes wrong, it isn't a thesis — it's a wish. Valuations still matter.", imageTag: "MARKETS", likes: 312, comments: [{ author: "Meera's reader", text: "Bookmarking this for earnings week." }] },
      { id: "post-seed-5", authorId: "aisha", day: 1, text: "Opening a tiny group show in Khadia on Saturday. Four young artists painting stories of old pol houses before they disappear. Come say hi — chai is on us.", imageTag: "ART", likes: 176, comments: [{ author: "Kavita Rao", text: "Already on my calendar, Aisha!" }] },
    ],
    invitations: [],
    attendedEventIds: [],
    businessContacts: [],
    startupInvestments: {},
    agreements: [],
    startupOffers: [],
    labLevel: 1,
    models: [],
    agents: [],
    mining: {
      facilityLevel: 0,
      rentedSpace: false,
      ownsLand: false,
      powerKwCap: 7,
      coolingKwCap: 6,
      electricityRate: 8.5,
      tariffPlan: "Residential Grid Tariff",
      technicians: 0,
      rigs: [],
      networkDifficultyBtc: 1,
      btcHalvingProgress: 0.52,
      btcBlockReward: 3.125,
      landValue: 0,
      totalBtcMined: 0,
      totalLtcMined: 0,
      revenueTotal: 0,
      electricityTotal: 0,
      poolFeeTotal: 0,
      maintenanceTotal: 0,
      downtimeTicks: 0,
      autoSellBtc: true,
      stakedEth: 0,
      stakedSol: 0,
    },
    businesses: [],
    bankLoans: [],
    achievements: [],
    milestonesHit: ["seen-intro"],
    rngSeed: 20260406,
  };

  // Initial authentic social touchpoints
  meetNpc(state, "kavita", "Saw your Sabarmati photography post on Pulse"); // sends her photography DM naturally
  if (state.threads[0]) state.threads[0].unread = 1;
  addMessageToThread(state, "maa", "Beta, Aai/mummy's blessings. Your room is small now, but we are proud you are working honestly. Keep some savings aside for emergencies, never gamble with borrowed money. ❤️", false, {
    senderName: "Maa (Kiranben)",
    role: "Family • Ghatlodia, Ahmedabad",
    category: "FAMILY",
  });
  addMessageToThread(state, "rajesh", "Kem cho beta! Heard you're starting to learn about shares. Whenever you're free this Saturday, come home for dinner — Dad will share what he learned over the years, no tips, only wisdom.", false, {
    senderName: "Mom and Dad",
    role: "Family • Home",
    category: "FAMILY",
  });

  // Starter notifications & emails (all context-backed)
  pushNotification(state, { title: "Welcome to Market Empire", body: "Your story begins in a ₹4,500/month rented room in Ahmedabad with ₹38,000 savings and a ₹28,000/month Data Entry job.", app: "System", kind: "SYSTEM", targetTab: "home" });
  state.emails.push({
    id: "eml-welcome-broker",
    day: 1,
    from: "BullionX Demat & Trading (Simulated Broker)",
    subject: "Your simulated retail brokerage account is active",
    tag: "BROKERAGE",
    read: false,
    body: "Welcome to BullionX (fictional brokerage).\n\n• Market, Limit, Stop and bracket Stop-Loss/Take-Profit orders are enabled.\n• Short selling on margin unlocks after Finance Knowledge Level 4 (take our Basics course twice).\n• Indian equity charges (brokerage, STT, stamp duty, transaction charges & spread) are deducted per trade.\n• Simulated taxes on realised gains: STCG 20% (<1 year), LTCG 12.5% after ₹1.25L annual exemption, Crypto VDA gains 30% plus 1% sell TDS.\n\nReminder: This game uses simulated money and prices. Nothing here is real investment advice.",
  });
  state.emails.push({
    id: "eml-landlord",
    day: 1,
    from: "Mahendra Desai — Room Landlord",
    subject: "Room rent reminder — Ghatlodia Room #3",
    tag: "BANK",
    read: true,
    body: "Beta, monthly rent for your small room is ₹4,500. I deduct daily pro-rata (₹150/day) from your auto-pay account along with household bills so you never forget. — Desai Kaka",
  });

  // Starter accessible invitations
  state.invitations.push({
    id: "inv-starter-meetup",
    eventId: "ahmedabad-finance-meetup",
    title: "Ahmedabad Young Investors Saturday Circle",
    day: 2,
    deadlineDay: 9,
    location: "Heritage Library Hall, Old City, Ahmedabad",
    dressCode: "Casual",
    cost: 0,
    description: "Free community meet-up of retail investors, accountants and local builders discussing earnings and risk management.",
    status: "PENDING",
  });
  state.invitations.push({
    id: "inv-starter-social",
    eventId: "sg-highway-cafe-openmic",
    title: "Sabarmati Creatives & Founders Friday Evening",
    day: 3,
    deadlineDay: 10,
    location: "Riverfront Café Courtyard, Ahmedabad",
    dressCode: "Smart Casual",
    cost: 850,
    description: "Casual local gathering of designers, architects and early founders. Simple conversations over coffee.",
    status: "PENDING",
  });

  // Initial news feed & calendar
  addNews(state, { title: "Dalal Street consolidates in narrow range as investors await quarterly guidance", summary: "Banking and IT stocks trade mixed in opening session while global chip stocks remain sensitive to US export commentary.", sector: "Financials", impact: 0.04, sentiment: "NEUTRAL", category: "MARKET" });
  addNews(state, { title: "Global AI capex race keeps accelerator demand firm", summary: "Cloud hyperscalers signal continued investment in next-generation data centres, though analysts debate sustainability of margins.", tickers: ["NVDA", "AMD", "TSM"], impact: 0.18, sentiment: "POSITIVE", category: "COMPANY" });
  addNews(state, { title: "Bitcoin steady above ₹86 lakh as institutional flows rebalance", summary: "Crypto volatility stays elevated; traders monitor liquidity and ETF flows. Ethereum staking yields near 3.2% APY.", tickers: ["BTC", "ETH", "SOL"], impact: 0.08, sentiment: "POSITIVE", category: "CRYPTO" });
  addNews(state, { title: "Commercial vehicle orders steady on highway construction", summary: "Fleet operators replace ageing trucks gradually; input metal costs remain on watch for margins.", tickers: ["TMCV", "M&M"], sector: "Automotive & EV", impact: 0.12, sentiment: "POSITIVE", category: "COMPANY" });

  state.calendar.push(
    { id: "cal-rbi-1", day: 14, title: "RBI Monetary Policy Committee Meeting (simulated)", category: "MACRO" },
    { id: "cal-jobs", day: 10, minute: 1080, title: "Weekend Freelance Sprint Window", category: "PERSONAL" },
  );
  ensureCalendarHorizon(state);
  return state;
}

export function hydrateState(raw: GameState): GameState {
  const def = createInitialState(raw?.playerName || "Aarav Patel", raw?.saveKey || DEFAULT_SAVE_KEY);
  // Only fill missing keys (keep player progress untouched)
  const merged = { ...def, ...raw } as GameState;
  if (raw && !raw.progress) {
    // Saves from before missions existed keep access to everything they were already using
    merged.progress = { done: [], counts: {}, allOpen: raw.day > 2 || (raw.tradeHistory?.length ?? 0) > 0 };
  }
  merged.notifications = Array.isArray(raw?.notifications) ? raw.notifications : def.notifications;
  merged.emails = Array.isArray(raw?.emails) ? raw.emails : def.emails;
  merged.deliveries = Array.isArray(raw?.deliveries) ? raw.deliveries : [];
  merged.homeUpgrades = Array.isArray(raw?.homeUpgrades) ? raw.homeUpgrades : [];
  // Older signal trades had no end time: they close at the next market step
  merged.signals = { ...def.signals, ...(raw?.signals || {}) };
  if (raw?.signals && raw.signals.wallet === undefined) {
    // Before the wallet existed, the app used the player's cash directly
    const moved = raw.signals.budget > 0 ? Math.max(0, Math.min(merged.cash, raw.signals.budget)) : 0;
    merged.cash -= moved;
    merged.signals.wallet = moved;
    merged.signals.payout = (raw.signals.payout as string) === "bank" ? "bank" : "wallet";
  }
  if (raw?.signals && raw.signals.best === undefined) merged.signals.best = Math.max(0, ...merged.signals.list.map((x) => x.autoProfit ?? 0));
  for (const x of merged.signals.list) {
    x.endAt ??= 0;
    // Version 1.4 kept signal loans on the signal instead of on the shares
    const held = merged.positions[getPositionKey("STOCK", x.symbol)];
    if (x.autoQty && x.borrowed && held && held.borrowed === undefined) held.borrowed = x.borrowed;
  }
  merged.mining = { ...def.mining, ...(raw?.mining || {}) };
  merged.ca = { ...def.ca, ...(raw?.ca || {}), taxHistory: Array.isArray(raw?.ca?.taxHistory) ? raw.ca.taxHistory : [] };
  merged.extras = { ...defaultExtras(), ...(raw?.extras || {}), sips: Array.isArray(raw?.extras?.sips) && raw.extras.sips.length ? raw.extras.sips : defaultExtras().sips };
  merged.thrills = { ...defaultThrills(merged), ...(raw?.thrills || {}), ipos: Array.isArray(raw?.thrills?.ipos) ? raw.thrills.ipos : defaultThrills(merged).ipos, options: Array.isArray(raw?.thrills?.options) ? raw.thrills.options : [], ownedCollectibles: Array.isArray(raw?.thrills?.ownedCollectibles) ? raw.thrills.ownedCollectibles : [], rivals: Array.isArray(raw?.thrills?.rivals) && raw.thrills.rivals.length ? raw.thrills.rivals : defaultThrills(merged).rivals };
  merged.mining.landValue = merged.mining.landValue || 0;
  merged.mining.btcBlockReward = merged.mining.btcBlockReward || 3.125;
  merged.threads = Array.isArray(merged.threads)
    ? merged.threads.map((t) =>
        t.id === "rajesh"
          ? { ...t, senderName: "Mom and Dad", role: "Family • Home", category: "FAMILY" }
          : t
      )
    : [];
  merged.valuesProfile = raw?.valuesProfile || def.valuesProfile;
  merged.equipped = { ...def.equipped, ...(raw?.equipped || {}) };
  merged.skills = { ...def.skills, ...(raw?.skills || {}) };
  merged.stocks = { ...def.stocks, ...(raw?.stocks || {}) };
  merged.cryptos = { ...def.cryptos, ...(raw?.cryptos || {}) };
  return merged;
}

function onNewDay(state: GameState) {
  // Closing alert for holdings / watchlist names that moved sharply today
  const movers = Object.values(state.stocks)
    .map((q) => ({ symbol: q.symbol, chg: (q.price / q.prevClose - 1) * 100, held: !!state.positions[getPositionKey("STOCK", q.symbol)] }))
    .filter((q) => Math.abs(q.chg) >= 4 && (q.held || state.watchlist.includes(q.symbol)))
    .sort((a, b) => Math.abs(b.chg) - Math.abs(a.chg));
  if (movers[0]) {
    const q = movers[0];
    pushNotification(state, { title: `${q.symbol} ${q.chg < 0 ? "Down" : "Up"} ${Math.abs(q.chg).toFixed(1)}%`, body: `${q.symbol} closed ${q.chg < 0 ? "down" : "up"} ${Math.abs(q.chg).toFixed(1)}% in simulated trading. ${q.held ? "You hold a position in it." : "It is on your watchlist."}`, app: "Trading", kind: "STOCK", targetTab: "markets", refId: q.symbol });
  }
  processDailyMarketState(state);
  runEarningsAndDividends(state);
  processDailyFinance(state);
  state.bank *= 1 + BANK_RATE / 365;
  billSignals(state);
  dailyLongTerm(state);
  dailyHeat(state);
  dailyCaCheck(state);
  dailyExtrasTick(state);
  dailyThrillsTick(state);
  dailyRealismTick(state);
  dailyMiningUpkeep(state);
  if (state.day % 7 === 0) tickStartupsWeekly(state);
  if (state.day % 30 === 0) {
    const before = computeNetWorth(state);
    tickBusinessesMonthly(state);
    const after = computeNetWorth(state);
    const pct = state.monthStartNetWorth > 0 ? ((after - state.monthStartNetWorth) / state.monthStartNetWorth) * 100 : 0;
    state.monthlyReturns.push({ month: getDateString({ day: state.day }).split(" ").slice(1).join(" "), pct: Number(pct.toFixed(2)) });
    state.monthlyReturns = state.monthlyReturns.slice(-18);
    state.monthStartNetWorth = after;
    void before;
  }
  processDailyLife(state);
  state.invitations = state.invitations.filter((i) => i.status !== "PENDING" || i.deadlineDay >= state.day);
  for (const inv of state.invitations) {
    if (inv.status === "PENDING" && inv.deadlineDay < state.day) inv.status = "EXPIRED";
  }
  ensureCalendarHorizon(state);
  checkMilestonesAndSocialTriggers(state);
  const nw = computeNetWorth(state);
  state.netWorthHistory.push({ day: state.day, value: nw });
  if (state.netWorthHistory.length > 520) state.netWorthHistory.shift();
  if (state.day % 365 === 1 && state.day > 1) {
    state.lastYearNetWorth = nw;
  }
}

export function advanceGameMinutes(state: GameState, minutes: number) {
  const clamped = Math.max(0, Math.min(43200, Number(minutes) || 0)); // cap 30 game days per single jump
  const targetTotal = state.totalMinutes + clamped;
  while (state.totalMinutes < targetTotal - 1e-6) {
    const remaining = targetTotal - state.totalMinutes;
    const toMidnight = 1440 - state.minuteOfDay;
    const step = Math.min(15, remaining, toMidnight);
    const prevTotal = state.totalMinutes;
    state.minuteOfDay += step;
    state.totalMinutes += step;

    stepMarkets(state, step);
    tickSignals(state);
    tickPeople(state);
    if (Math.floor(prevTotal / 60) !== Math.floor(state.totalMinutes / 60)) tickDarkWeb(state);
    tickMining(state, step);
    randomMarketNewsTick(state);
    tickDeliveries(state);

    // Training ticks in 15-min blocks
    if (Math.floor(prevTotal / 15) !== Math.floor(state.totalMinutes / 15)) {
      tickTrainingProgress(state, Math.floor(state.totalMinutes / 15) - Math.floor(prevTotal / 15));
    }
    // Agents trade every 90 game minutes
    if (Math.floor(prevTotal / 90) !== Math.floor(state.totalMinutes / 90)) {
      tickAgents(state);
    }

    if (state.minuteOfDay >= 1440) {
      const carry = state.minuteOfDay - 1440;
      state.day += 1;
      state.minuteOfDay = carry;
      onNewDay(state);
    }
  }
  state.totalMinutes = (state.day - 1) * 1440 + state.minuteOfDay;
  checkMilestonesAndSocialTriggers(state);
}

export interface DispatchResponse {
  ok: boolean;
  message: string;
  state: GameState;
  ledger?: { category: string; description: string; amount: number };
}

export function applyAction(inputState: GameState, action: GameAction): DispatchResponse {
  const result = runAction(inputState, action);
  if (result.ok) recordAction(result.state, action.type);
  reconcileSignals(result.state);
  reconcileLongTerm(result.state);
  for (const m of advanceMissions(result.state)) {
    pushNotification(result.state, {
      title: `Mission complete: ${m.title}`,
      body: `You earned ${formatINR(m.reward)}.${m.unlocks.length ? ` Unlocked: ${m.unlocks.map((f) => FEATURE_NAMES[f]).join(", ")}.` : ""}`,
      app: "Missions",
      kind: "ACHIEVEMENT",
      targetTab: "home",
    });
  }
  return result;
}

function runAction(inputState: GameState, action: GameAction): DispatchResponse {
  const state = hydrateState(structuredClone(inputState));
  state.revision = (state.revision || 0) + 1;
  const advance: AdvanceFn = (mins) => advanceGameMinutes(state, mins);
  const wrap = (r: { ok: boolean; message: string; ledger?: { category: string; description: string; amount: number } }): DispatchResponse => ({
    ok: r.ok,
    message: r.message,
    state,
    ...(r.ledger ? { ledger: r.ledger } : {}),
  });

  const locked = lockedFeature(state, action);
  if (locked) return wrap({ ok: false, message: `${FEATURE_NAMES[locked]} unlocks at Level ${unlockLevel(locked)}. Complete your current mission to get there.` });

  switch (action.type) {
    case "SET_SPEED": {
      const s = Number(action.speed);
      state.speed = (s === 0 || s === 1 || s === 4 ? s : 0) as 0 | 1 | 4;
      return wrap({ ok: true, message: state.speed === 0 ? "Simulation clock paused." : `Simulation speed set to ${state.speed}×.` });
    }
    case "ADVANCE_TIME": {
      const mins = Math.max(15, Math.min(43200, Number(action.minutes) || 60));
      advance(mins);
      return wrap({ ok: true, message: `Advanced simulation time by ${mins >= 1440 ? `${(mins / 1440).toFixed(1)} days` : `${(mins / 60).toFixed(1)} hours`} to ${formatClockLocal(state.minuteOfDay)} on Day ${state.day}.` });
    }
    case "RESET_GAME": {
      const fresh = createInitialState(action.playerName || state.playerName, state.saveKey);
      fresh.revision = state.revision;
      return { ok: true, message: "Started a brand-new life story in Ahmedabad.", state: fresh };
    }
    case "START_GAME": {
      const name = String(action.name || "").trim().slice(0, 40);
      if (name) state.playerName = name;
      state.progress.started = true;
      state.progress.skipTour = !!action.skipTour;
      return wrap({ ok: true, message: `Welcome to Ahmedabad, ${state.playerName}!` });
    }
    case "RENAME_PLAYER": {
      const name = String(action.name || "").trim().slice(0, 40);
      if (name.length < 2) return wrap({ ok: false, message: "Name must be at least 2 characters." });
      state.playerName = name;
      return wrap({ ok: true, message: `Player name updated to ${name}.` });
    }

    // Markets
    case "PLACE_ORDER": {
      const res = placeOrExecuteOrder(state, {
        assetType: (action.assetType || "STOCK") as AssetType,
        symbol: String(action.symbol),
        side: action.side === "SELL" ? "SELL" : "BUY",
        qty: Number(action.qty),
        orderType: action.orderType || "MARKET",
        limitPrice: action.limitPrice !== undefined ? Number(action.limitPrice) : undefined,
        stopLoss: action.stopLoss !== undefined && action.stopLoss !== "" ? Number(action.stopLoss) : undefined,
        takeProfit: action.takeProfit !== undefined && action.takeProfit !== "" ? Number(action.takeProfit) : undefined,
        duration: action.duration === "DAY" ? "DAY" : "GTC",
        reason: action.reason ? String(action.reason) : undefined,
        power: action.power ? Number(action.power) : undefined,
      });
      return wrap({ ...res, ...(res.ok ? { ledger: { category: "TRADE", description: res.message, amount: 0 } } : {}) });
    }
    case "SIGNALS_SUBSCRIBE": return wrap(subscribe(state, String(action.plan), !!action.trial));
    case "SIGNALS_RENEWAL": return wrap(cancelRenewal(state));
    case "SIGNALS_AUTO": return wrap(setAuto(state, !!action.on, Number(action.power)));
    case "SIGNALS_MARKET": return wrap(setMarkets(state, String(action.market)));
    case "LONG_INVEST": return wrap(investLongTerm(state, Math.floor(Number(action.amount))));
    case "LONG_MONTHLY": return wrap(setMonthly(state, Math.floor(Number(action.amount))));
    case "LONG_SELL": return wrap(sellLongTerm(state));
    case "SIGNALS_PAYOUT": return wrap(setPayout(state, String(action.payout)));
    case "SIGNALS_POWER": return wrap(changePower(state, Number(action.power)));
    case "TRANSFER": {
      const purses: Purse[] = ["cash", "bank", "wallet"];
      const from = action.from as Purse;
      const to = action.to as Purse;
      if (!purses.includes(from) || !purses.includes(to)) return wrap({ ok: false, message: "Choose an account." });
      return wrap(transfer(state, from, to, Number(action.amount)));
    }
    case "HACK_START": return wrap(startHack(state, String(action.target)));
    case "HACK_GUESS": return wrap(guessCode(state, Number(action.guess)));
    case "HACK_QUIT": return wrap(quitHack(state));
    case "HACK_TOOLS": return wrap(buyTools(state));
    case "HACK_LAWYER": return wrap(hireLawyer(state));
    case "HACK_CLEAR": state.hack.last = null; return wrap({ ok: true, message: "" });
    case "DARK_LIST": return wrap(listFile(state, String(action.id), Number(action.price)));
    case "DARK_WITHDRAW": return wrap(withdrawDark(state, action.to === "cash" ? "cash" : action.to === "wallet" ? "wallet" : "bank", Number(action.amount)));
    case "SIGNALS_BUY": return wrap(buySignal(state, String(action.id), Number(action.power)));
    case "SIGNALS_SELL_ALL": return wrap(sellAllAuto(state));
    case "CLOSE_POSITION": {
      const at = (action.assetType || "STOCK") as AssetType;
      const sym = String(action.symbol);
      const p = state.positions[getPositionKey(at, sym)];
      if (!p) return wrap({ ok: false, message: "Position not found." });
      const res = execTrade(state, {
        assetType: at,
        symbol: sym,
        side: p.qty > 0 ? "SELL" : "BUY",
        qty: Math.abs(p.qty),
        reason: "Closed position manually",
      });
      return wrap(res);
    }
    case "SET_BRACKETS": {
      const at = (action.assetType || "STOCK") as AssetType;
      const sym = String(action.symbol);
      const p: Position | undefined = state.positions[getPositionKey(at, sym)];
      if (!p) return wrap({ ok: false, message: "Position not found." });
      const sl = action.stopLoss !== undefined && action.stopLoss !== null && action.stopLoss !== "" ? Number(action.stopLoss) : undefined;
      const tp = action.takeProfit !== undefined && action.takeProfit !== null && action.takeProfit !== "" ? Number(action.takeProfit) : undefined;
      const cur = getQuoteNative(state, at, sym);
      if (sl !== undefined && ((p.qty > 0 && sl >= cur) || (p.qty < 0 && sl <= cur))) return wrap({ ok: false, message: p.qty > 0 ? `Long stop-loss must be BELOW current price ${cur.toFixed(2)}.` : `Short stop-loss must be ABOVE current price ${cur.toFixed(2)}.` });
      if (tp !== undefined && ((p.qty > 0 && tp <= cur) || (p.qty < 0 && tp >= cur))) return wrap({ ok: false, message: p.qty > 0 ? `Long take-profit must be ABOVE current price ${cur.toFixed(2)}.` : `Short take-profit must be BELOW current price ${cur.toFixed(2)}.` });
      p.stopLoss = sl;
      p.takeProfit = tp;
      return wrap({ ok: true, message: `Updated protective exits for ${sym} (SL ${sl || "off"}, TP ${tp || "off"}).` });
    }
    case "CANCEL_ORDER": {
      const before = state.pendingOrders.length;
      state.pendingOrders = action.orderId === "ALL" ? [] : state.pendingOrders.filter((o) => o.id !== action.orderId);
      return wrap({ ok: true, message: `Cancelled ${before - state.pendingOrders.length} pending order(s).` });
    }
    case "TOGGLE_WATCHLIST": {
      const sym = String(action.symbol);
      if (state.watchlist.includes(sym)) state.watchlist = state.watchlist.filter((s) => s !== sym);
      else state.watchlist.push(sym);
      return wrap({ ok: true, message: state.watchlist.includes(sym) ? `Added ${sym} to watchlist.` : `Removed ${sym} from watchlist.` });
    }
    case "ADD_ALERT": {
      const price = Number(action.price);
      if (!Number.isFinite(price) || price <= 0) return wrap({ ok: false, message: "Enter a valid alert price." });
      const at = (action.assetType || "STOCK") as AssetType;
      if (state.alerts.length >= 40) return wrap({ ok: false, message: "Maximum 40 price alerts." });
      state.alerts.push({ id: `al-${Date.now()}-${Math.floor(rand(state) * 9999)}`, symbol: String(action.symbol), assetType: at, condition: action.condition === "BELOW" ? "BELOW" : "ABOVE", price, active: true });
      return wrap({ ok: true, message: `Alert set for ${action.symbol} ${action.condition === "BELOW" ? "below" : "above"} ${price}.` });
    }
    case "DELETE_ALERT": {
      state.alerts = state.alerts.filter((a) => a.id !== action.id);
      return wrap({ ok: true, message: "Alert deleted." });
    }
    case "ADD_JOURNAL": {
      const text = String(action.text || "").trim();
      if (!text) return wrap({ ok: false, message: "Write a journal note." });
      state.journal.unshift({ id: `j-${Date.now()}`, day: state.day, text, mood: String(action.mood || "Focused"), symbol: action.symbol ? String(action.symbol) : undefined, pnl: action.pnl !== undefined ? Number(action.pnl) : undefined });
      return wrap({ ok: true, message: "Saved entry to your trading journal." });
    }

    // Banking & CA
    case "OPEN_FD": return wrap(openFixedDeposit(state, { amount: Number(action.amount), months: Number(action.months) }));
    case "BREAK_FD": return wrap(breakFixedDeposit(state, { id: String(action.id) }));
    case "TAKE_LOAN": return wrap(takePersonalLoan(state, { principal: Number(action.principal) }));
    case "CA_HIRE": return wrap(hireCa(state));
    case "CA_FIRE": return wrap(fireCa(state));
    case "CA_FILE_TAX": return wrap(fileTaxReturn(state));
    case "CARD_SPEND": return wrap(spendCreditCard(state, Number(action.amount), String(action.label || "Card purchase")));
    case "CARD_PAY_BILL": return wrap(payCreditCardBill(state, Number(action.amount)));
    case "SIP_INVEST": return wrap(investFund(state, String(action.fundId), Number(action.amount)));
    case "SIP_SET": return wrap(setSip(state, String(action.fundId), Number(action.monthly)));
    case "SIP_STOP": return wrap(setSip(state, String(action.fundId), 0));
    case "SIP_REDEEM": return wrap(redeemFund(state, String(action.fundId)));
    case "INSURANCE_TOGGLE": return wrap(toggleInsurance(state, action.kind === "car" ? "car" : "health"));
    case "GST_FILE": return wrap(fileBusinessGst(state));
    case "TAX_NOTICE_SETTLE": return wrap(settleTaxNotice(state));
    case "CHALLENGE_CLAIM": return wrap(claimChallenge(state));
    case "FLASH_CHOICE": return wrap(resolveFlashEvent(state, action.choice === "B" ? "B" : "A"));
    case "IPO_APPLY": return wrap(applyIpo(state, String(action.ipoId), Number(action.lots || 1)));
    case "OPTION_BUY": return wrap(buyOptionBet(state, String(action.symbol), action.side === "PUT" ? "PUT" : "CALL", Number(action.premium)));
    case "AUCTION_BID": return wrap(placeAuctionBid(state, Number(action.bid)));
    case "SEND_MAA": return wrap(sendMoneyToMaa(state, Number(action.amount)));
    case "CHARITY_DONATE": return wrap(donateCharity(state, Number(action.amount)));
    case "BOARDROOM_DECISION": {
      const c = String(action.choice || "COST");
      const valid = c === "SERIES_A" || c === "DUBAI" || c === "PRODUCT" ? c : "COST";
      return wrap(runBoardroomDecision(state, valid));
    }
    case "LUXURY_SERVICE": return wrap(buyLuxuryService(state, String(action.serviceId)));
    case "IMPORT_STATE": {
      const incoming = action.save as GameState | undefined;
      if (!incoming || typeof incoming.day !== "number") return wrap({ ok: false, message: "Invalid save file." });
      const next = hydrateState(incoming);
      next.saveKey = state.saveKey;
      next.revision = state.revision + 1;
      return { ok: true, message: `Imported save (Day ${next.day}, ${next.playerName}).`, state: next };
    }

    // Lifestyle shopping
    case "BUY_FASHION": return wrap(buyFashion(state, { itemId: String(action.itemId), express: !!action.express }));
    case "BUY_ELECTRONIC": return wrap(buyElectronic(state, { itemId: String(action.itemId), express: !!action.express }));
    case "EQUIP_FASHION": return wrap(equipFashion(state, { itemId: action.itemId ? String(action.itemId) : undefined, slot: action.slot ? String(action.slot) : undefined }));
    case "SAVE_OUTFIT": return wrap(saveOutfit(state, { name: String(action.name || "") }));
    case "APPLY_OUTFIT": return wrap(applyOutfit(state, { name: String(action.name) }));
    case "EQUIP_ELECTRONIC": return wrap(equipElectronic(state, { itemId: String(action.itemId) }));
    case "BUY_INTERNET": return wrap(buyInternetOrSoftware(state, { kind: "INTERNET", id: String(action.id) }));
    case "BUY_SOFTWARE": return wrap(buyInternetOrSoftware(state, { kind: "SOFTWARE", id: String(action.id) }));
    case "BUY_HOME_UPGRADE": return wrap(buyHomeUpgrade(state, { upgradeId: String(action.upgradeId) }));
    case "RENT_PROPERTY": return wrap(rentProperty(state, { id: String(action.id) }));
    case "BUY_PROPERTY": return wrap(buyProperty(state, { id: String(action.id), finance: !!action.finance, downPct: Number(action.downPct) }));
    case "MOVE_IN_OWNED": return wrap(moveInOwnedProperty(state, { id: String(action.id) }));
    case "TOGGLE_LEASE_PROPERTY": return wrap(toggleLeaseProperty(state, { id: String(action.id) }));
    case "SELL_PROPERTY": return wrap(sellProperty(state, { id: String(action.id) }));

    // Vehicles
    case "BUY_VEHICLE": return wrap(buyVehicle(state, { modelId: String(action.modelId), paint: action.paint ? String(action.paint) : undefined }));
    case "CUSTOMIZE_VEHICLE": return wrap(customizeVehicle(state, { uid: String(action.uid), paint: String(action.paint) }));
    case "DRIVE_VEHICLE": return wrap(driveVehicle(state, { uid: String(action.uid) }, advance));
    case "SELL_VEHICLE": return wrap(sellVehicle(state, { uid: String(action.uid) }));

    // Career & daily wellbeing
    case "APPLY_JOB": return wrap(applyJob(state, { jobId: String(action.jobId) }));
    case "WORK_SHIFT": return wrap(workShift(state, advance));
    case "DO_GIG": return wrap(doGig(state, { gigId: String(action.gigId) }, advance));
    case "STUDY": return wrap(studyCourse(state, { courseId: String(action.courseId) }, advance));
    case "SLEEP": return wrap(sleep(state, advance));
    case "WELLNESS": return wrap(wellness(state, { kind: action.kind || "WALK" }, advance));
    case "VISIT_SPOT": return wrap(visitCitySpot(state, { spotId: String(action.spotId) }, advance));

    // Travel & aviation
    case "TRAVEL_CITY": return wrap(travelCity(state, { cityId: String(action.cityId), mode: action.mode || "ECONOMY" }, advance));
    case "BUY_AVIATION": return wrap(buyAviation(state, { kind: action.kind }));

    // Startups
    case "NEGOTIATE_STARTUP": return wrap(negotiateStartup(state, { startupId: String(action.startupId), amount: Number(action.amount), preMoney: Number(action.preMoney) }));
    case "SIGN_STARTUP_DEAL": return wrap(signStartupDeal(state, { offerId: String(action.offerId) }));
    case "FOLLOW_ON_STARTUP": return wrap(followOnStartup(state, { startupId: String(action.startupId), amount: Number(action.amount) }));
    case "EXIT_STARTUP": return wrap(exitStartup(state, { startupId: String(action.startupId), mode: action.mode || "WINDOW" }));

    // AI Lab
    case "UPGRADE_LAB": return wrap(upgradeLab(state));
    case "TRAIN_MODEL": return wrap(trainModel(state, {
      name: action.name ? String(action.name) : undefined,
      architecture: String(action.architecture),
      dataset: String(action.dataset),
      target: String(action.target),
      epochs: Number(action.epochs),
      learningRate: Number(action.learningRate),
      trainSplit: Number(action.trainSplit),
      computePct: Number(action.computePct),
    }));
    case "FINISH_TRAINING": {
      const m = state.models.find((x) => x.id === action.modelId && x.status === "TRAINING");
      if (!m) return wrap({ ok: false, message: "No active training job found for that model." });
      advance(m.remainingTicks * 15);
      return wrap({ ok: true, message: `Cluster fast-forwarded — "${m.name}" training run complete! Review validation & overfit stats.` });
    }
    case "CREATE_AGENT": return wrap(createAgent(state, {
      name: action.name ? String(action.name) : undefined,
      type: String(action.agentType || action.strategyType || "swing"),
      modelId: action.modelId ? String(action.modelId) : undefined,
      capital: Number(action.capital),
      riskTolerance: Number(action.riskTolerance),
      maxPositionPct: Number(action.maxPositionPct),
      stopLossPct: Number(action.stopLossPct),
      dailyLossLimitPct: Number(action.dailyLossLimitPct),
      tradesPerDayLimit: Number(action.tradesPerDayLimit),
    }));
    case "AGENT_CONTROL": return wrap(controlAgent(state, { agentId: String(action.agentId), command: action.command }));
    case "AGENT_RESET_WITHDRAW": return wrap(resetAndWithdrawAgent(state, { agentId: String(action.agentId) }));
    case "FUND_AGENT": return wrap(fundAgent(state, { agentId: String(action.agentId), amount: Number(action.amount) }));

    // Mining & staking
    case "BUY_RIG": return wrap(buyRig(state, { modelId: String(action.modelId), qty: Number(action.qty || 1) }));
    case "TOGGLE_RIG": return wrap(toggleRig(state, { uid: action.uid ? String(action.uid) : undefined, all: !!action.all, turnOn: !!action.turnOn }));
    case "MAINTAIN_RIGS": return wrap(maintainRigs(state, { uid: action.uid ? String(action.uid) : undefined, all: !!action.all }));
    case "SELL_RIG": return wrap(sellRig(state, { uid: String(action.uid) }));
    case "UPGRADE_MINING_FACILITY": return wrap(upgradeMiningFacility(state, { mode: action.mode === "BUY" ? "BUY" : "RENT" }));
    case "EXPAND_POWER_COOLING": return wrap(expandPowerOrCooling(state, { kind: action.kind === "POWER" ? "POWER" : "COOLING", kw: Number(action.kw) }));
    case "CHANGE_TARIFF": return wrap(changeElectricityTariff(state, { plan: String(action.plan) }));
    case "MINING_LAND_TECH": return wrap(buyMiningLandOrHireTech(state, { actionKind: action.actionKind === "LAND" ? "LAND" : "TECH" }));
    case "STAKE_CRYPTO": return wrap(stakeCrypto(state, { symbol: String(action.symbol), amount: Number(action.amount) }));
    case "UNSTAKE_CRYPTO": return wrap(unstakeCrypto(state, { symbol: String(action.symbol), amount: Number(action.amount) }));
    case "TOGGLE_AUTO_SELL_BTC": {
      state.mining.autoSellBtc = !state.mining.autoSellBtc;
      return wrap({ ok: true, message: state.mining.autoSellBtc ? "Pool auto-sell ON: BTC mining rewards are converted to INR cash daily/tick by pool." : "Pool auto-sell OFF: BTC rewards accumulate in your crypto wallet." });
    }

    // Companies
    case "REGISTER_BUSINESS": return wrap(registerBusiness(state, { industryId: String(action.industryId), name: String(action.name || ""), capital: Number(action.capital), officeName: action.officeName ? String(action.officeName) : undefined }));
    case "HIRE_EMPLOYEE": return wrap(hireEmployee(state, { businessId: String(action.businessId), candidateUid: String(action.candidateUid) }));
    case "EMPLOYEE_ACTION": return wrap(employeeAction(state, { businessId: String(action.businessId), employeeUid: String(action.employeeUid), actionKind: action.actionKind }));
    case "BUSINESS_STRATEGY": return wrap(manageBusinessStrategy(state, { businessId: String(action.businessId), kind: String(action.kind), amount: Number(action.amount), focus: action.focus }));

    // Social, dates & events
    case "SEND_FRIEND_REQUEST": return wrap(sendFriendRequest(state, { npcId: String(action.npcId) }));
    case "SEND_NPC_MESSAGE": return wrap(sendNpcMessage(state, { npcId: String(action.npcId), text: String(action.text || "") }));
    case "SEND_DIALOGUE": return wrap(sendDialogueChoice(state, { npcId: String(action.npcId), optionId: String(action.optionId) }));
    case "PLAN_DATE": return wrap(planDate(state, { npcId: String(action.npcId), dateId: String(action.dateId), mode: action.mode || "NOW", withRomanticIntent: !!action.withRomanticIntent }, advance));
    case "GIVE_GIFT": return wrap(giveGift(state, { npcId: String(action.npcId), mode: action.mode || "FLOWERS", itemId: action.itemId ? String(action.itemId) : undefined }));
    case "RELATIONSHIP_STEP": return wrap(relationshipStep(state, { npcId: String(action.npcId), step: String(action.step), option: action.option ? String(action.option) : undefined }, advance));
    case "TOGGLE_OPEN_ROMANCE": {
      state.openToRomance = !state.openToRomance;
      return wrap({ ok: true, message: state.openToRomance ? "You are open to romance when natural." : "Romance paused — you can focus on friendships, family and business freely." });
    }
    case "CREATE_POST": return wrap(createSocialPost(state, { text: String(action.text || ""), imageTag: String(action.imageTag || "LIFESTYLE") }));
    case "LIKE_POST": return wrap(likeSocialPost(state, { postId: String(action.postId) }));
    case "RESPOND_INVITATION": return wrap(respondInvitation(state, { invitationId: String(action.invitationId), accept: !!action.accept }));
    case "ATTEND_EVENT": return wrap(attendSocialEvent(state, { eventId: String(action.eventId), invitationId: action.invitationId ? String(action.invitationId) : undefined }, advance));

    case "SEND_GENERAL_MESSAGE": {
      const tid = String(action.threadId || "");
      const txt = String(action.text || "").trim();
      if (!txt) return wrap({ ok: false, message: "Write a message first." });
      const th = state.threads.find((t) => t.id === tid);
      if (!th) return wrap({ ok: false, message: "Thread not found." });
      addMessageToThread(state, tid, txt, true);
      const lower = txt.toLowerCase();
      const poor = state.cash < 25000;
      const maa: string[] =
        /sad|tired|sick|stress|not (good|ok|well)/.test(lower) ? ["Beta, come home this Sunday. I will make your favourite dal", "Rest first, work later. Did you take medicine?", "Call me tonight. I don't like reading this, I want to hear your voice"]
        : /miss|love/.test(lower) ? ["I miss you too beta. Your room is just as you left it", "Then come home! Why only messages?"]
        : /eat|food|hungry|khana/.test(lower) ? ["What did you eat? And don't say noodles", "I am sending thepla with Bharatbhai's son on Friday"]
        : /marry|girlfriend|wedding|girl/.test(lower) ? ["Who is she? Tell me her name first, then everything else", "I am not asking anything. But I am asking"]
        : poor ? ["Money comes and goes beta. Is your rent paid? Tell me honestly", "Your father also started with nothing. Eat on time, that's all I ask"]
        : ["Good, good. But are you sleeping properly?", "Mrs Shah next door asked about you today. I told her everything, sorry", "I showed your message to your father. He pretended not to smile", "Don't forget to wear something warm at night"];
      const parents: string[] =
        /profit|won|up|gain/.test(lower) ? ["Proud of you beta! Put some profit safely in the bank.", "Profit is only real when it is in the bank, beta — Dad agrees!"]
        : /loss|lost|down|crash|fell/.test(lower) ? ["Don't worry beta, ups and downs happen. Tell us what you learned.", "Rest first, eat well, and keep your savings safe. We are always with you."]
        : /buy|sell|tip|which|stock|crypto/.test(lower) ? ["No tips from us! Only invest what you truly understand.", "If you cannot explain it simply at the dinner table, skip it."]
        : ["Come home this Saturday, Mom is making your favourite bhajiya!", "Dad was reading the morning paper and asking how your work is going.", "Are you still staring at that screen? Go for a walk and sleep on time!"];
      const business: string[] = /thank/.test(lower) ? ["Always. Your support made a real difference to the team"] : /how|update|going|news/.test(lower) ? ["Busy, in a good way. Two new customers this week, and one problem I'd rather not have", "Honestly, hiring is harder than building. But we're moving"] : /meet|call|visit/.test(lower) ? ["Yes, let's do it. Thursday afternoon works on my side"] : ["Good point. Let me talk to the team and come back to you", "Fair. I'll be straight with you about it on our next call", "Noted, and thank you for being direct"];
      const pool = tid === "maa" ? maa : tid === "rajesh" ? parents : th.category === "BUSINESS" ? business : ["This is an automatic message service. Replies are not read."];
      const recent = th.messages.slice(-10).map((m) => m.body);
      const fresh = pool.filter((l) => !recent.includes(l));
      const from = fresh.length ? fresh : pool;
      addMessageToThread(state, tid, from[Math.floor(rand(state) * from.length)], false, { live: true });
      return wrap({ ok: true, message: "" });
    }

    // Smartphone housekeeping
    case "MARK_THREAD_READ": {
      const t = state.threads.find((x) => x.id === action.threadId);
      if (t) t.unread = 0;
      const n = state.notifications.find((x) => x.id === action.notificationId);
      if (n) n.read = true;
      return wrap({ ok: true, message: "Read" });
    }
    case "MARK_ALL_READ": {
      state.notifications.forEach((n) => { n.read = true; });
      state.threads.forEach((t) => { t.unread = 0; });
      state.emails.forEach((e) => { e.read = true; });
      return wrap({ ok: true, message: "Cleared unread badges." });
    }
    case "THREAD_CHOICE": {
      const r = handleLifeThreadChoice(state, String(action.choiceId), advance);
      if (r.message.startsWith("REDIRECT_STARTUP:")) {
        return wrap(signStartupDeal(state, { offerId: r.message.replace("REDIRECT_STARTUP:", "") }));
      }
      // Clear choices only if not already cleared
      const th = state.threads.find((t) => t.choices?.some((c) => c.id === action.choiceId));
      if (th && !r.message.includes("expired")) th.choices = [];
      return wrap(r);
    }

    default:
      return wrap({ ok: false, message: `Unknown action: ${action.type}` });
  }
}

function formatClockLocal(m: number) {
  const h = Math.floor(m / 60) % 24;
  const mm = Math.floor(m % 60);
  return `${h.toString().padStart(2, "0")}:${mm.toString().padStart(2, "0")}`;
}


void runStartupFundraisingAnalysis;
void getSessionInfo;
void getQuoteInr;

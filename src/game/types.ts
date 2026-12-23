export type AssetType = "STOCK" | "CRYPTO";
export type MarketRegime = "Bull Market" | "Sideways Market" | "Bear Market" | "High Volatility" | "Market Crash";
export type RelationshipStage = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface Candle {
  t: number; // game absolute minutes
  o: number;
  h: number;
  l: number;
  c: number;
  v: number; // volume in shares/coins
}

export interface CompanyDef {
  symbol: string;
  name: string;
  exchange: string;
  currency: "INR" | "USD" | "HKD";
  sector: string;
  price0: number; // native currency
  sharesM: number; // shares outstanding in millions
  revenueCr: number; // annual revenue in INR crore (reference scale)
  profitCr: number; // annual profit in INR crore (reference scale)
  pe0: number;
  dividendYield: number; // annual %
  vol: number; // daily volatility decimal e.g. 0.016
  beta: number;
  risk: 1 | 2 | 3 | 4 | 5;
  growth: number; // expected long-run annual revenue growth decimal
  analystUpside: number; // -0.2 to 0.4
  sentiment: string;
  color: string;
  about: string;
  note?: string;
}

export interface StockState {
  symbol: string;
  price: number; // native currency
  prevClose: number;
  open: number;
  dayHigh: number;
  dayLow: number;
  volume: number;
  pe: number;
  sentiment: number; // -1..1 momentum of sentiment
  impulse: number; // temporary news pressure
  orderFlow: number; // persistent player flow impact
  revenueGrowth: number;
  profitGrowth: number;
  nextEarningsDay: number;
  lastDividendDay: number;
  history: Candle[]; // daily candles
  intraday: Candle[]; // 15-min candles for current day
}

export interface CryptoDef {
  kind?: "FOREX"; // currencies trade day and night on weekdays; everything else here is crypto
  symbol: string;
  name: string;
  consensus: "Proof of Work" | "Proof of Stake";
  algorithm?: string;
  mineable: boolean;
  stakable: boolean;
  price0Inr: number;
  vol: number;
  color: string;
  stakingApy: number;
  about: string;
  blockReward?: number;
  blockMinutes?: number;
  poolFeePct?: number;
}

export interface CryptoState {
  symbol: string;
  price: number; // INR
  prevClose: number;
  open: number;
  dayHigh: number;
  dayLow: number;
  volume: number;
  impulse: number;
  history: Candle[];
  intraday: Candle[];
}

export interface Position {
  symbol: string;
  assetType: AssetType;
  qty: number; // negative = short
  avgCost: number; // INR per unit
  openedDay: number;
  stopLoss?: number; // native price for stocks, INR for crypto
  takeProfit?: number;
  borrowed?: number; // loan used to buy at 2x or more, in INR
}

export interface PendingOrder {
  id: string;
  assetType: AssetType;
  symbol: string;
  side: "BUY" | "SELL";
  qty: number;
  type: "LIMIT" | "STOP" | "TAKE_PROFIT";
  limitPrice: number; // native stock or INR crypto
  stopLoss?: number;
  takeProfit?: number;
  createdDay: number;
  expiresDay: number;
}

export interface TradeRecord {
  id: string;
  day: number;
  minute: number;
  assetType: AssetType;
  symbol: string;
  side: string;
  qty: number;
  price: number; // native/INR execution price
  priceInr: number;
  gross: number;
  fees: number;
  tax: number;
  realizedPnl: number;
  repaid?: number; // loan paid back from this sale
  note?: string;
}

export interface PriceAlert {
  id: string;
  symbol: string;
  assetType: AssetType;
  condition: "ABOVE" | "BELOW";
  price: number;
  active: boolean;
}

export interface NewsItem {
  id: string;
  day: number;
  minute: number;
  title: string;
  summary: string;
  source: string;
  tickers: string[];
  sector?: string;
  impact: number; // -1..1 sentiment driver
  sentiment: "POSITIVE" | "NEGATIVE" | "NEUTRAL";
  category: "EARNINGS" | "MACRO" | "COMPANY" | "CRYPTO" | "STARTUP" | "MARKET";
}

export interface EarningsReport {
  symbol: string;
  day: number;
  quarter: string;
  revenueCr: number;
  revenueSurprisePct: number;
  profitCr: number;
  profitSurprisePct: number;
  eps: number;
  priceReactionPct: number;
  commentary: string;
}

export interface CalendarItem {
  id: string;
  day: number;
  minute?: number;
  title: string;
  category: "EARNINGS" | "MACRO" | "HOLIDAY" | "EVENT" | "PERSONAL" | "DIVIDEND";
  location?: string;
  refId?: string;
}

export interface NotificationItem {
  id: string;
  day: number;
  minute: number;
  title: string;
  body: string;
  app: string;
  kind: "STOCK" | "ACHIEVEMENT" | "CEO" | "MESSAGE" | "INVITATION" | "PROPERTY" | "BUSINESS" | "BANKING" | "SYSTEM";
  read: boolean;
  targetTab?: string;
  refId?: string;
}

export interface Message {
  id: string;
  day: number;
  minute: number;
  from: string;
  body: string;
  isPlayer: boolean;
  kind?: "TEXT" | "SYSTEM" | "CHOICE";
}

export interface Thread {
  id: string; // npc id, startup id, or special key
  senderName: string;
  avatar?: string;
  role: string;
  category: "ROMANCE_SOCIAL" | "BUSINESS" | "FAMILY" | "BANKING" | "CORPORATE_SIM";
  unread: number;
  messages: Message[];
  choices?: { id: string; label: string }[];
  inviteEventId?: string;
}

export interface MemoryItem {
  day: number;
  text: string;
  type: "GIFT" | "DATE" | "PROMISE" | "BROKEN_PROMISE" | "BUSINESS" | "MILESTONE" | "CONFLICT" | "KINDNESS";
}

export interface NpcState {
  id: string;
  met: boolean;
  connectionAccepted: boolean;
  friendRequestPending?: boolean;
  romanceEligibleKnown: boolean;
  stage: RelationshipStage;
  affection: number;
  trust: number;
  respect: number;
  tension: number;
  datesCount: number;
  giftsGiven: string[];
  lastInteractionDay: number;
  lastDateDay: number;
  birthdayDay: number;
  goalProgress: number;
  married?: boolean;
  ended?: boolean;
  memories: MemoryItem[];
  said?: string[]; // recent lines, so they do not repeat themselves
  asked?: string; // what they last asked the player
  facts?: { key: string; note: string; ask: string; day: number; asked: boolean }[];
  pending?: string[]; // answers waiting until they wake up
  chatDay?: number;
  chatCount?: number;
  lastNight?: number; // last day a night was spent together
}

export interface SocialPost {
  id: string;
  authorId: string; // "player" or npc id
  day: number;
  text: string;
  imageTag?: string;
  likes: number;
  comments: { author: string; text: string }[];
  likedByPlayer?: boolean;
}

export interface WardrobeItemOwned {
  itemId: string;
  boughtDay: number;
  deliveredDay: number;
  delivered: boolean;
  customColor?: string;
}

export interface OwnedVehicle {
  uid: string;
  modelId: string;
  boughtDay: number;
  pricePaid: number;
  paint: string;
  interior: string;
  mileageKm: number;
  condition: number;
  history: string[];
}

export interface OwnedProperty {
  id: string; // property def id
  acquiredDay: number;
  mode: "BUY" | "RENT";
  loanPrincipal: number;
  emiMonthly: number;
  monthlyRent?: number;
  depositPaid?: number;
}

export interface HomeUpgrade {
  id: string;
  room: string;
  boughtDay: number;
  propertyId?: string;
}

export interface StartupInvestment {
  startupId: string;
  investedTotal: number;
  equityPct: number;
  entryValuation: number;
  currentValuation: number;
  revenueMonthly: number;
  burnMonthly: number;
  runwayMonths: number;
  investedDay: number;
  lastUpdateDay: number;
  boardSeat: boolean;
  status: "ACTIVE" | "ACQUIRED" | "IPO" | "FAILED";
  dividendsReceived: number;
  exitProceeds: number;
  roundCount: number;
  notes: string[];
  exitOfferValue?: number;
  exitDeadlineDay?: number;
}

export interface EmailItem {
  id: string;
  day: number;
  from: string;
  subject: string;
  body: string;
  read: boolean;
  tag: "BROKERAGE" | "BANK" | "CONTRACT" | "GOVERNMENT" | "EVENTS";
}

export interface InvestmentAgreement {
  startupId: string;
  day: number;
  amount: number;
  preMoneyValuation: number;
  equityPct: number;
  round: string;
  terms: string[];
}

export interface TrainedModel {
  id: string;
  name: string;
  architecture: string;
  dataset: string;
  target: string;
  epochs: number;
  learningRate: number;
  trainSplit: number;
  computePct: number;
  createdDay: number;
  status: "TRAINING" | "READY";
  remainingTicks: number;
  totalTicks: number;
  trainAccuracy: number;
  valAccuracy: number;
  overfitScore: number;
  backtestReturnPct: number;
  sharpe: number;
  maxDrawdownPct: number;
  costPaid: number;
}

export interface AiAgent {
  id: string;
  name: string;
  type: string;
  modelId?: string;
  allocatedCapital: number;
  cash: number;
  holdings: Record<string, { qty: number; avgCost: number; assetType: AssetType }>;
  riskTolerance: number; // 0.1..1
  maxPositionPct: number;
  stopLossPct: number;
  dailyLossLimitPct: number;
  tradesPerDayLimit: number;
  status: "RUNNING" | "PAUSED" | "STOPPED" | "SHUTDOWN";
  startDay: number;
  startOfDayEquity: number;
  lastDay: number;
  realizedPnl: number;
  tradesCount: number;
  tradesToday: number;
  equityCurve: number[];
  errorLog: string[];
  backtest: { returnPct: number; winRate: number; maxDrawdownPct: number; trades: number } | null;
}

export interface MiningRig {
  uid: string;
  modelId: string;
  boughtDay: number;
  costPaid: number;
  condition: number; // 0..100
  tempC: number;
  running: boolean;
  ageDays: number;
  hashrateTh: number; // TH/s BTC or TH-equivalent for LTC normalized display
}

export interface MiningState {
  facilityLevel: number; // 0..4
  rentedSpace: boolean;
  ownsLand: boolean;
  powerKwCap: number;
  coolingKwCap: number;
  electricityRate: number; // INR/kWh
  tariffPlan: string;
  technicians: number;
  rigs: MiningRig[];
  networkDifficultyBtc: number; // relative index 1.0
  btcHalvingProgress: number; // 0..1 toward next halving
  btcBlockReward: number; // current subsidy per block, starts 3.125
  landValue: number; // owned industrial land asset value INR
  totalBtcMined: number;
  totalLtcMined: number;
  revenueTotal: number;
  electricityTotal: number;
  poolFeeTotal: number;
  maintenanceTotal: number;
  downtimeTicks: number;
  autoSellBtc: boolean;
  stakedEth: number;
  stakedSol: number;
}

export interface Employee {
  uid: string;
  name: string;
  role: string;
  skill: number;
  salaryMonthly: number;
  performance: number;
  satisfaction: number;
  hiredDay: number;
  department: string;
}

export interface BusinessCompany {
  id: string;
  name: string;
  industry: string;
  registeredDay: number;
  initialCapital: number;
  cash: number;
  officeName: string;
  officeMonthlyCost: number;
  valuation: number;
  monthlyRevenue: number;
  monthlyExpenses: number;
  lastMonthProfit: number;
  revenueHistory: number[];
  profitHistory: number[];
  reputation: number;
  taxPaidTotal: number;
  employees: Employee[];
  strategyFocus: "BALANCED" | "R&D" | "SALES" | "COST";
  listed: boolean;
  playerEquityPct: number;
  lastSimMonth: number;
  milestones: string[];
}

export interface Invitation {
  id: string;
  eventId: string;
  title: string;
  day: number;
  deadlineDay: number;
  location: string;
  dressCode: string;
  cost: number;
  description: string;
  status: "PENDING" | "ACCEPTED" | "ATTENDED" | "DECLINED" | "EXPIRED";
}

export interface FixedDeposit {
  id: string;
  principal: number;
  rate: number;
  openedDay: number;
  maturityDay: number;
}

export interface JournalEntry {
  id: string;
  day: number;
  text: string;
  mood: string;
  symbol?: string;
  pnl?: number;
}

export interface NetWorthPoint {
  day: number;
  value: number;
}

export interface TradeSignal {
  id: string;
  symbol: string;
  day: number;
  entry: number;
  target: number;
  stop: number;
  endAt: number; // absolute game minute when it is sold at the latest
  status: "OPEN" | "WON" | "LOST" | "ENDED";
  resultPct?: number;
  drift: number;
  assetType?: AssetType; // shares when missing
  autoQty?: number;
  autoCost?: number;
  autoProfit?: number;
  borrowed?: number; // lent by the app at 2x or 3x
  power?: number;
}

export interface SignalsState {
  plan: "basic" | "pro" | "elite" | null;
  trial: boolean;
  trialUsed: boolean;
  renews: boolean;
  paidUntil: number;
  power: number;
  markets: { stock: boolean; forex: boolean; crypto: boolean };
  wallet: number; // money inside the trading app
  payout: "wallet" | "bank"; // where profits go
  best: number; // biggest pure profit from one trade
  banked: number; // total profit level already moved to the bank
  fade: Record<string, number>;
  auto: boolean;
  budget: number;
  autoStart: number; // auto profit when it was last switched on
  autoProfit: number; // closed auto trades, after fees and tax
  list: TradeSignal[];
}

/** Slow investing: a basket that is bought and held. */
export interface LongTermState {
  monthly: number; // added every 30 days, 0 = off
  nextDay: number;
  earned: number; // profit from baskets already sold
  startedDay: number;
  holdings: { assetType: AssetType; symbol: string; qty: number; cost: number }[];
}

export interface StolenFile {
  id: string;
  name: string;
  from: string;
  power: number; // 1 to 100
  price: number; // 0 = not on sale
}

export interface HackState {
  wins: number;
  tools: number;
  heat: number; // police attention, 0 to 100
  wallet: number; // dark web coins, in INR
  sold: number;
  files: StolenFile[];
  ready: Record<string, number>; // day a target can be tried again
  job: { target: string; code: number; low: number; high: number; tries: number } | null;
  last: { target: string; won: boolean; coins: number; files: string[] } | null;
}

export interface TaxFiling {
  year: number;
  day: number;
  income: number;
  taxPaid: number;
  caFee: number;
  deductionSaved: number;
  withCa: boolean;
}

export interface CaState {
  hired: boolean;
  name: string;
  feeAnnual: number;
  lastFiledDay: number;
  taxHistory: TaxFiling[];
}

export interface SipPosition {
  id: "nifty" | "midcap" | "gold";
  name: string;
  units: number;
  invested: number;
  nav: number;
  monthly: number; // 0 = SIP off
}

export interface TaxNotice {
  id: string;
  day: number;
  amount: number;
  reason: string;
  paid: boolean;
}

export interface MentorChallenge {
  id: string;
  title: string;
  goal: number;
  reward: number;
  startDay: number;
  kind: "BANK_DEPOSIT" | "WORK_COUNT" | "TRADE_COUNT" | "NET_WORTH";
  baseline: number;
  claimed: boolean;
}

export interface ExtrasState {
  cardUsed: number;
  cardCashback: number;
  healthInsurance: boolean;
  carInsurance: boolean;
  lastGstDay: number;
  taxNotice: TaxNotice | null;
  sips: SipPosition[];
  challenge: MentorChallenge | null;
  lastBillMonth: number;
}

export interface FlashEvent {
  id: string;
  title: string;
  body: string;
  optionA: { label: string; effectText: string };
  optionB: { label: string; effectText: string };
  kind: "INSIDER" | "STARTUP_FRIEND" | "CRYPTO_DIP" | "MEDIA" | "FAMILY" | "CHARITY" | "RAID";
  amount: number;
  day: number;
}

export interface IpoListing {
  id: string;
  name: string;
  sector: string;
  lotPrice: number;
  lotsApplied: number;
  listDay: number;
  status: "OPEN" | "LISTED";
  resultPct?: number;
  payout?: number;
}

export interface OptionBet {
  id: string;
  symbol: string;
  side: "CALL" | "PUT";
  premium: number;
  entryPrice: number;
  expireDay: number;
  status: "OPEN" | "SETTLED";
  payout?: number;
}

export interface AuctionItem {
  id: string;
  name: string;
  category: string;
  currentBid: number;
  playerBid: number;
  endDay: number;
  status: "OPEN" | "WON" | "LOST";
}

export interface RivalTrader {
  id: string;
  name: string;
  city: string;
  netWorth: number;
  dailyRate: number;
  passed?: boolean;
}

export interface ThrillsState {
  activeEvent: FlashEvent | null;
  lastEventDay: number;
  ipos: IpoListing[];
  options: OptionBet[];
  auction: AuctionItem | null;
  ownedCollectibles: { name: string; value: number; day: number }[];
  rivals: RivalTrader[];
  maaSentTotal: number;
  charityTotal: number;
}

export interface GameState {
  thrills: ThrillsState;
  extras: ExtrasState;
  ca: CaState;
  hack: HackState;
  bankLog: { day: number; minute: number; label: string; amount: number; balance: number }[];
  wroteFirstDay?: number;
  longTerm: LongTermState;
  bank: number; // savings account, separate from cash
  signals: SignalsState;
  progress: { done: string[]; counts: Record<string, number>; allOpen?: boolean; started?: boolean; skipTour?: boolean };
  version: number;
  playerName: string;
  saveKey: string;
  revision: number;
  day: number;
  minuteOfDay: number; // 0..1439
  totalMinutes: number;
  speed: 0 | 1 | 4; // 0 paused
  cash: number;
  startingCapital: number;
  netWorthHistory: NetWorthPoint[];
  positions: Record<string, Position>; // key STOCK:AAPL or CRYPTO:BTC (positive = long, negative = short)
  notifications: NotificationItem[];
  emails: EmailItem[];
  pendingOrders: PendingOrder[];
  tradeHistory: TradeRecord[];
  watchlist: string[];
  alerts: PriceAlert[];
  realizedPnl: number;
  realizedStockPnl: number;
  realizedCryptoPnl: number;
  feesPaidTotal: number;
  taxesPaidTotal: number;
  dividendsReceivedTotal: number;
  bestTradePnl: number;
  worstTradePnl: number;
  monthlyReturns: { month: string; pct: number }[];
  monthStartNetWorth: number;
  lastYearNetWorth: number;
  ltcgExemptionUsed: number;
  fixedDeposits: FixedDeposit[];
  journal: JournalEntry[];
  stocks: Record<string, StockState>;
  cryptos: Record<string, CryptoState>;
  sectorMomentum: Record<string, number>;
  interestRateIndia: number; // e.g. 6.5%
  interestRateUs: number;
  inflation: number;
  gdpGrowth: number;
  regime: MarketRegime;
  regimeDaysLeft: number;
  riskSentiment: number; // -1..1
  fxRates: { USD: number; HKD: number };
  news: NewsItem[];
  earningsReports: EarningsReport[];
  calendar: CalendarItem[];
  jobId: string;
  workedTodayHours: number;
  skills: { finance: number; coding: number; negotiation: number; discipline: number };
  energy: number; // 0..100
  stress: number; // 0..100
  happiness: number; // 0..100
  reputation: number; // 0..1000
  followers: number;
  creditScore: number; // 300..850
  unlockedLocations: string[];
  currentCity: string;
  homePropertyId: string; // "rented-room" or property def id
  ownedProperties: OwnedProperty[];
  homeUpgrades: HomeUpgrade[];
  wardrobe: WardrobeItemOwned[];
  equipped: Record<string, string>; // slot -> itemId
  ownedElectronics: string[];
  deliveries: { id: string; kind: "FASHION" | "ELECTRONIC"; itemId: string; label: string; arriveAtAbsMin: number; cost: number }[];
  jetMembership: boolean;
  privateJetOwned: boolean;
  equippedPhone: string;
  equippedLaptop: string;
  internetPlan: string;
  tradingSoftware: string;
  ownedVehicles: OwnedVehicle[];
  garageExpansion: number;
  savedOutfits: { name: string; slots: Record<string, string> }[];
  openToRomance: boolean;
  valuesProfile: Record<string, number>;
  npcs: Record<string, NpcState>;
  threads: Thread[];
  socialPosts: SocialPost[];
  invitations: Invitation[];
  attendedEventIds: string[];
  businessContacts: string[];
  startupInvestments: Record<string, StartupInvestment>;
  agreements: InvestmentAgreement[];
  startupOffers: { id: string; startupId: string; amount: number; preMoney: number; equityPct: number; status: "TERMS_READY" | "COUNTERED" | "SIGNED" | "REJECTED"; day: number; note?: string }[];
  labLevel: number; // 1..5
  models: TrainedModel[];
  agents: AiAgent[];
  mining: MiningState;
  businesses: BusinessCompany[];
  bankLoans: { id: string; principal: number; rate: number; emiMonthly: number; remainingMonths: number }[];
  achievements: string[];
  milestonesHit: string[];
  rngSeed: number;
  lastDailySummary?: string;
}

export interface GameAction {
  type: string;
  [key: string]: any;
}

export interface ActionResult {
  ok: boolean;
  message: string;
  notify?: {
    title: string;
    body: string;
    app?: string;
    kind?: NotificationItem["kind"];
    targetTab?: string;
    refId?: string;
  };
  ledger?: { category: string; description: string; amount: number };
}

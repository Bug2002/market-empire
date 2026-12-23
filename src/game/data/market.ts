import type { CompanyDef, CryptoDef } from "../types";

export const INITIAL_USD_INR = 86.4;
export const INITIAL_HKD_INR = 11.12;

export const COMPANIES: CompanyDef[] = [
  // Technology — US
  {
    symbol: "AAPL", name: "Apple Inc.", exchange: "NASDAQ", currency: "USD", sector: "Technology",
    price0: 232.5, sharesM: 15100, revenueCr: 3320000, profitCr: 810000, pe0: 36, dividendYield: 0.44, vol: 0.014, beta: 1.15, risk: 2, growth: 0.08, analystUpside: 0.09, sentiment: "Broad ecosystem demand; premium valuation", color: "#a3b8cc",
    about: "Designs, manufactures and markets smartphones, personal computers, wearables and services worldwide. Simulated reference fundamentals.",
  },
  {
    symbol: "MSFT", name: "Microsoft Corporation", exchange: "NASDAQ", currency: "USD", sector: "Technology",
    price0: 428, sharesM: 7430, revenueCr: 2280000, profitCr: 760000, pe0: 36, dividendYield: 0.78, vol: 0.016, beta: 1.05, risk: 2, growth: 0.14, analystUpside: 0.13, sentiment: "Cloud and enterprise AI demand strong", color: "#38bdf8",
    about: "Enterprise software, Azure cloud infrastructure, productivity suites, gaming and AI infrastructure. Simulated fundamentals.",
  },
  {
    symbol: "NVDA", name: "NVIDIA Corporation", exchange: "NASDAQ", currency: "USD", sector: "Technology",
    price0: 142, sharesM: 24400, revenueCr: 1120000, profitCr: 560000, pe0: 49, dividendYield: 0.03, vol: 0.031, beta: 1.75, risk: 4, growth: 0.3, analystUpside: 0.16, sentiment: "Data-center GPU momentum; high expectations", color: "#76b900",
    about: "Designs GPUs and accelerated computing platforms for AI data centers, gaming, automotive and robotics. High multiple sensitivity.",
  },
  {
    symbol: "GOOGL", name: "Alphabet Inc. (Class A)", exchange: "NASDAQ", currency: "USD", sector: "Technology",
    price0: 186, sharesM: 12200, revenueCr: 2950000, profitCr: 890000, pe0: 20.8, dividendYield: 0.43, vol: 0.018, beta: 1.1, risk: 2, growth: 0.12, analystUpside: 0.14, sentiment: "Search cash flows vs AI search transition", color: "#60a5fa",
    about: "Parent of Google, YouTube, Google Cloud and DeepMind. Advertising cash generation funds heavy AI capital expenditure.",
  },
  {
    symbol: "AMZN", name: "Amazon.com, Inc.", exchange: "NASDAQ", currency: "USD", sector: "Technology",
    price0: 218, sharesM: 10600, revenueCr: 5200000, profitCr: 510000, pe0: 36.9, dividendYield: 0, vol: 0.021, beta: 1.3, risk: 3, growth: 0.11, analystUpside: 0.15, sentiment: "AWS growth and retail margin expansion", color: "#f59e0b",
    about: "E-commerce logistics, Amazon Web Services cloud computing, advertising, streaming and devices. Reinvests heavily in infrastructure.",
  },
  {
    symbol: "META", name: "Meta Platforms, Inc.", exchange: "NASDAQ", currency: "USD", sector: "Technology",
    price0: 590, sharesM: 2520, revenueCr: 1380000, profitCr: 460000, pe0: 25.2, dividendYield: 0.35, vol: 0.024, beta: 1.25, risk: 3, growth: 0.15, analystUpside: 0.12, sentiment: "Ad pricing strong; capex scrutinised", color: "#3b82f6",
    about: "Operates Facebook, Instagram, WhatsApp and Threads, plus Reality Labs and open-weight AI models.",
  },
  {
    symbol: "AMD", name: "Advanced Micro Devices, Inc.", exchange: "NASDAQ", currency: "USD", sector: "Technology",
    price0: 118, sharesM: 1620, revenueCr: 220000, profitCr: 27000, pe0: 37.7, dividendYield: 0, vol: 0.033, beta: 1.65, risk: 4, growth: 0.2, analystUpside: 0.18, sentiment: "MI-series accelerator share gains debated", color: "#ef4444",
    about: "Designs CPUs, GPUs and adaptive computing chips competing in data centers, PCs and gaming consoles.",
  },
  {
    symbol: "INTC", name: "Intel Corporation", exchange: "NASDAQ", currency: "USD", sector: "Technology",
    price0: 23, sharesM: 4300, revenueCr: 450000, profitCr: 6500, pe0: 151.8, dividendYield: 0, vol: 0.03, beta: 1.15, risk: 4, growth: 0.03, analystUpside: -0.04, sentiment: "Turnaround execution and foundry losses weigh", color: "#38bdf8",
    about: "Designs and manufactures PC and server processors and operates a semiconductor foundry division. Turnaround risk is elevated.",
  },
  {
    symbol: "TSM", name: "Taiwan Semiconductor Manufacturing Co.", exchange: "NYSE (ADR)", currency: "USD", sector: "Technology",
    price0: 195, sharesM: 5186, revenueCr: 770000, profitCr: 295000, pe0: 29.7, dividendYield: 1.4, vol: 0.024, beta: 1.35, risk: 3, growth: 0.19, analystUpside: 0.15, sentiment: "Leading-edge AI foundry demand; geopolitics risk", color: "#ef4444",
    about: "World's leading pure-play semiconductor foundry manufacturing advanced nodes for chip designers.",
    note: "NYSE ADR: 1 ADS = 5 common shares on TWSE (local code 2330). Shares shown in ADS-equivalent units.",
  },
  // Automotive & EV
  {
    symbol: "TSLA", name: "Tesla, Inc.", exchange: "NASDAQ", currency: "USD", sector: "Automotive & EV",
    price0: 348, sharesM: 3220, revenueCr: 840000, profitCr: 78000, pe0: 385.5, dividendYield: 0, vol: 0.042, beta: 2.05, risk: 5, growth: 0.12, analystUpside: 0.04, sentiment: "Robotaxi narrative vs margin compression", color: "#ef4444",
    about: "Electric vehicles, energy storage, charging infrastructure and autonomy software. Sentiment-driven with extreme valuation dispersion.",
  },
  {
    symbol: "TM", name: "Toyota Motor Corporation", exchange: "NYSE (ADR)", currency: "USD", sector: "Automotive & EV",
    price0: 205, sharesM: 1330, revenueCr: 3800000, profitCr: 275000, pe0: 9.9, dividendYield: 2.3, vol: 0.016, beta: 0.85, risk: 2, growth: 0.04, analystUpside: 0.1, sentiment: "Hybrid demand strong; FX and tariffs monitored", color: "#dc2626",
    about: "Global automotive manufacturer spanning hybrids, fuel-cell vehicles, commercial vehicles and financial services.",
    note: "NYSE ADR TM: 1 ADS = 10 ordinary shares (BNY Mellon ratio since Oct 2021). Local listing: 7203 on TSE.",
  },
  {
    symbol: "TMPV", name: "Tata Motors Passenger Vehicles Ltd.", exchange: "NSE", currency: "INR", sector: "Automotive & EV",
    price0: 405, sharesM: 3682, revenueCr: 415000, profitCr: 13800, pe0: 10.8, dividendYield: 0.6, vol: 0.022, beta: 1.2, risk: 3, growth: 0.08, analystUpside: 0.11, sentiment: "JLR mix and India EV demand in focus", color: "#2563eb",
    about: "Passenger vehicles business including Tata passenger cars/EVs and Jaguar Land Rover following the October 2025 demerger.",
    note: "Ticker TMPV since 24 Oct 2025 after Tata Motors demerger; renamed from TATAMOTORS per NSE circular.",
  },
  {
    symbol: "TMCV", name: "Tata Motors Limited (Commercial Vehicles)", exchange: "NSE", currency: "INR", sector: "Automotive & EV",
    price0: 285, sharesM: 3682, revenueCr: 89500, profitCr: 5400, pe0: 19.4, dividendYield: 0.8, vol: 0.025, beta: 1.25, risk: 3, growth: 0.07, analystUpside: 0.08, sentiment: "Fleet replacement cycle and infrastructure capex", color: "#1d4ed8",
    about: "Trucks, buses, tippers and commercial mobility solutions; listed separately after the 2025 Tata Motors restructuring.",
    note: "Symbol TMCV on NSE/BSE (listed 12 Nov 2025); formerly TML Commercial Vehicles Ltd.",
  },
  {
    symbol: "M&M", name: "Mahindra & Mahindra Ltd.", exchange: "NSE", currency: "INR", sector: "Automotive & EV",
    price0: 3120, sharesM: 1245, revenueCr: 152000, profitCr: 12500, pe0: 31, dividendYield: 0.7, vol: 0.019, beta: 1.05, risk: 2, growth: 0.14, analystUpside: 0.13, sentiment: "SUV order book and rural demand supportive", color: "#e11d48",
    about: "Leading Indian SUVs and utility vehicles manufacturer with major tractor, farm equipment and electric SUV operations.",
  },
  {
    symbol: "1211", name: "BYD Company Limited (H Shares)", exchange: "HKEX", currency: "HKD", sector: "Automotive & EV",
    price0: 108, sharesM: 8400, revenueCr: 685000, profitCr: 50000, pe0: 13.9, dividendYield: 1.1, vol: 0.026, beta: 1.3, risk: 3, growth: 0.18, analystUpside: 0.15, sentiment: "Overseas EV expansion offsets China price war", color: "#ef4444",
    about: "Vertically integrated new energy vehicle, battery and electronics manufacturer listed in Hong Kong.",
    note: "HKEX stock code 01211 (HKD counter 1211; RMB counter 81211). Modelled post 2025 bonus & capitalisation adjustment.",
  },
  // Indian Blue Chips
  {
    symbol: "RELIANCE", name: "Reliance Industries Limited", exchange: "NSE", currency: "INR", sector: "Energy & Telecom",
    price0: 1285, sharesM: 6760, revenueCr: 965000, profitCr: 81000, pe0: 21.4, dividendYield: 0.4, vol: 0.015, beta: 1.0, risk: 2, growth: 0.11, analystUpside: 0.14, sentiment: "Retail and telecom steady; new energy capex watched", color: "#0ea5e9",
    about: "Diversified Indian group spanning oil-to-chemicals, Jio telecom/digital services, Reliance Retail and new energy.",
  },
  {
    symbol: "HDFCBANK", name: "HDFC Bank Limited", exchange: "NSE", currency: "INR", sector: "Financials",
    price0: 980, sharesM: 15300, revenueCr: 296000, profitCr: 67500, pe0: 22.2, dividendYield: 1.1, vol: 0.013, beta: 0.95, risk: 2, growth: 0.12, analystUpside: 0.14, sentiment: "Deposit growth and margin normalisation", color: "#1e40af",
    about: "India's largest private-sector bank by assets offering retail banking, corporate lending, payments and treasury services.",
    note: "Simulated quote basis reflects adjusted per-share units; verify live broker corporate actions outside game.",
  },
  {
    symbol: "ICICIBANK", name: "ICICI Bank Limited", exchange: "NSE", currency: "INR", sector: "Financials",
    price0: 1420, sharesM: 7090, revenueCr: 214000, profitCr: 47500, pe0: 21.2, dividendYield: 0.8, vol: 0.014, beta: 0.95, risk: 2, growth: 0.13, analystUpside: 0.12, sentiment: "Healthy asset quality and return ratios", color: "#b91c1c",
    about: "Leading Indian private bank with retail, wholesale, insurance and wealth management franchises.",
  },
  {
    symbol: "INFY", name: "Infosys Limited", exchange: "NSE", currency: "INR", sector: "IT Services",
    price0: 1580, sharesM: 4150, revenueCr: 162000, profitCr: 27200, pe0: 24.1, dividendYield: 2.4, vol: 0.017, beta: 0.85, risk: 2, growth: 0.08, analystUpside: 0.1, sentiment: "US discretionary tech spend gradually recovering", color: "#2563eb",
    about: "Global consulting, technology, outsourcing and digital transformation services company headquartered in Bengaluru.",
  },
  {
    symbol: "TCS", name: "Tata Consultancy Services Limited", exchange: "NSE", currency: "INR", sector: "IT Services",
    price0: 3250, sharesM: 3615, revenueCr: 256000, profitCr: 49500, pe0: 23.8, dividendYield: 2.7, vol: 0.015, beta: 0.8, risk: 2, growth: 0.07, analystUpside: 0.11, sentiment: "Defensive cash flows; deal conversions steady", color: "#1d4ed8",
    about: "India's largest IT services and consulting company serving banking, retail, manufacturing and public-sector clients worldwide.",
  },
  {
    symbol: "BHARTIARTL", name: "Bharti Airtel Limited", exchange: "NSE", currency: "INR", sector: "Energy & Telecom",
    price0: 1860, sharesM: 6030, revenueCr: 178000, profitCr: 38500, pe0: 29.1, dividendYield: 0.6, vol: 0.016, beta: 0.75, risk: 2, growth: 0.12, analystUpside: 0.1, sentiment: "ARPU tariff hikes and enterprise growth", color: "#ef4444",
    about: "Telecommunications operator with mobile, broadband, enterprise connectivity and African operations.",
  },
  {
    symbol: "ITC", name: "ITC Limited", exchange: "NSE", currency: "INR", sector: "Consumer",
    price0: 425, sharesM: 12500, revenueCr: 76500, profitCr: 21500, pe0: 24.7, dividendYield: 3.2, vol: 0.013, beta: 0.6, risk: 1, growth: 0.07, analystUpside: 0.12, sentiment: "FMCG margins and high dividend payout", color: "#16a34a",
    about: "Indian diversified conglomerate spanning FMCG, cigarettes, agri-business, paperboards and packaging (post hotel demerger).",
  },
  {
    symbol: "LT", name: "Larsen & Toubro Limited", exchange: "NSE", currency: "INR", sector: "Industrials",
    price0: 3480, sharesM: 1370, revenueCr: 252000, profitCr: 16500, pe0: 28.9, dividendYield: 0.9, vol: 0.018, beta: 1.1, risk: 2, growth: 0.15, analystUpside: 0.14, sentiment: "Strong domestic and Middle East order inflows", color: "#0284c7",
    about: "Engineering, construction, infrastructure, defence manufacturing, hydrocarbon and hi-tech manufacturing conglomerate.",
  },
  // Global Finance
  {
    symbol: "JPM", name: "JPMorgan Chase & Co.", exchange: "NYSE", currency: "USD", sector: "Financials",
    price0: 245, sharesM: 2800, revenueCr: 1520000, profitCr: 473000, pe0: 12.5, dividendYield: 2.2, vol: 0.015, beta: 1.1, risk: 2, growth: 0.07, analystUpside: 0.08, sentiment: "Net interest income and IB pipeline resilient", color: "#1e3a8a",
    about: "Global financial services firm spanning consumer banking, commercial banking, investment banking, asset and wealth management.",
  },
  {
    symbol: "GS", name: "The Goldman Sachs Group, Inc.", exchange: "NYSE", currency: "USD", sector: "Financials",
    price0: 610, sharesM: 305, revenueCr: 500000, profitCr: 120400, pe0: 15.4, dividendYield: 2.0, vol: 0.022, beta: 1.35, risk: 3, growth: 0.06, analystUpside: 0.07, sentiment: "Capital markets activity tied to deal cycle", color: "#2563eb",
    about: "Investment banking, securities, asset and wealth management firm sensitive to M&A, IPO and capital markets cycles.",
  },
  {
    symbol: "V", name: "Visa Inc.", exchange: "NYSE", currency: "USD", sector: "Financials",
    price0: 345, sharesM: 1950, revenueCr: 325000, profitCr: 172000, pe0: 35.8, dividendYield: 0.75, vol: 0.013, beta: 0.9, risk: 1, growth: 0.11, analystUpside: 0.11, sentiment: "Cross-border payment volumes compounding", color: "#1e40af",
    about: "Global digital payments network facilitating transactions between consumers, merchants, financial institutions and governments.",
  },
  {
    symbol: "MA", name: "Mastercard Incorporated", exchange: "NYSE", currency: "USD", sector: "Financials",
    price0: 515, sharesM: 915, revenueCr: 242000, profitCr: 111800, pe0: 35.3, dividendYield: 0.6, vol: 0.014, beta: 1.0, risk: 1, growth: 0.12, analystUpside: 0.11, sentiment: "Value-added services support high margins", color: "#f97316",
    about: "Global payments technology company processing debit, credit, prepaid and commercial transactions across markets.",
  },
  {
    symbol: "BRK-B", name: "Berkshire Hathaway Inc. (Class B)", exchange: "NYSE", currency: "USD", sector: "Financials",
    price0: 495, sharesM: 4300, revenueCr: 3200000, profitCr: 516000, pe0: 41.3, dividendYield: 0, vol: 0.012, beta: 0.8, risk: 1, growth: 0.06, analystUpside: 0.06, sentiment: "Insurance float and treasury cash pile", color: "#64748b",
    about: "Diversified holding company with insurance (GEICO, General Re), railroads, energy utilities and a large equity portfolio.",
    note: "Class B shares; earnings include investment gains/losses which make headline P/E unusually volatile.",
  },
];

export const COMPANY_MAP: Record<string, CompanyDef> = Object.fromEntries(COMPANIES.map((c) => [c.symbol, c]));

export const SECTORS = Array.from(new Set(COMPANIES.map((c) => c.sector)));

export const CRYPTOS: CryptoDef[] = [
  {
    symbol: "BTC", name: "Bitcoin", consensus: "Proof of Work", algorithm: "SHA-256", mineable: true, stakable: false,
    price0Inr: 8650000, vol: 0.038, color: "#f7931a", stakingApy: 0,
    about: "Capped-supply digital asset secured by SHA-256 proof-of-work miners. Issuance halves roughly every 210,000 blocks. Native protocol yield does not exist.",
    blockReward: 3.125, blockMinutes: 10, poolFeePct: 0.015,
  },
  {
    symbol: "ETH", name: "Ethereum", consensus: "Proof of Stake", mineable: false, stakable: true,
    price0Inr: 315000, vol: 0.044, color: "#8b9cf9", stakingApy: 0.032,
    about: "Smart-contract network using Proof of Stake since The Merge (Sept 2022). ETH cannot be mined with ASICs; simulated staking earns protocol rewards (~3.2% APY) with market lock-up risk.",
  },
  {
    symbol: "SOL", name: "Solana", consensus: "Proof of Stake", mineable: false, stakable: true,
    price0Inr: 17400, vol: 0.062, color: "#14f195", stakingApy: 0.064,
    about: "High-throughput Proof of Stake network. Validators secure the network via staked SOL (simulated staking APY ~6.4%, subject to validator commission and price volatility).",
  },
  {
    symbol: "LTC", name: "Litecoin", consensus: "Proof of Work", algorithm: "Scrypt", mineable: true, stakable: false,
    price0Inr: 9900, vol: 0.045, color: "#94a3b8", stakingApy: 0,
    about: "Long-running proof-of-work network using Scrypt, incompatible with Bitcoin SHA-256 ASICs without a Scrypt ASIC. Block reward 6.25 LTC after Aug 2023 halving.",
    blockReward: 6.25, blockMinutes: 2.5, poolFeePct: 0.01,
  },
  // Currencies, priced in rupees. They share the 24-hour market model but move far less than crypto.
  { kind: "FOREX", symbol: "USDINR", name: "US Dollar", consensus: "Proof of Stake", mineable: false, stakable: false, price0Inr: INITIAL_USD_INR, vol: 0.0035, color: "#22c55e", stakingApy: 0, about: "Price of 1 US dollar in rupees. Your US shares also become worth more when the dollar rises." },
  { kind: "FOREX", symbol: "EURINR", name: "Euro", consensus: "Proof of Stake", mineable: false, stakable: false, price0Inr: 98.5, vol: 0.0045, color: "#3b82f6", stakingApy: 0, about: "Price of 1 euro in rupees." },
  { kind: "FOREX", symbol: "GBPINR", name: "British Pound", consensus: "Proof of Stake", mineable: false, stakable: false, price0Inr: 114.2, vol: 0.005, color: "#a855f7", stakingApy: 0, about: "Price of 1 British pound in rupees." },
  { kind: "FOREX", symbol: "JPYINR", name: "Japanese Yen (100)", consensus: "Proof of Stake", mineable: false, stakable: false, price0Inr: 57.8, vol: 0.005, color: "#ef4444", stakingApy: 0, about: "Price of 100 Japanese yen in rupees." },
];

/** Coins only, without currencies. */
export const COINS = CRYPTOS.filter((c) => c.kind !== "FOREX");
export const isForex = (symbol: string) => CRYPTO_MAP[symbol]?.kind === "FOREX";

export const CRYPTO_MAP: Record<string, CryptoDef> = Object.fromEntries(CRYPTOS.map((c) => [c.symbol, c]));

export const MARKET_HOLIDAYS: { name: string; monthDay: string; markets: string }[] = [
  { name: "New Year Holiday", monthDay: "01-01", markets: "Global / NSE / NYSE" },
  { name: "Republic Day", monthDay: "01-26", markets: "NSE (Indian equities)" },
  { name: "Holi", monthDay: "03-04", markets: "NSE (Indian equities)" },
  { name: "Good Friday", monthDay: "04-03", markets: "Global / NSE / NYSE" },
  { name: "Memorial Day (US)", monthDay: "05-25", markets: "NYSE / NASDAQ" },
  { name: "Independence Day", monthDay: "08-15", markets: "NSE (Indian equities)" },
  { name: "Diwali Balipratipada", monthDay: "11-08", markets: "NSE (Indian equities)" },
  { name: "Christmas Day", monthDay: "12-25", markets: "Global / NSE / NYSE" },
];

export const MACRO_NEWS_TEMPLATES = [
  { title: "RBI monetary policy committee keeps policy repo rate unchanged", summary: "MPC cites resilient domestic demand and keeps liquidity stance calibrated. Banking and rate-sensitive indices watch bond yields.", sector: "Financials", impact: 0.08, cat: "MACRO" as const },
  { title: "US Federal Reserve signals data-dependent path on interest rates", summary: "Higher-for-longer rate expectations pressure high-multiple technology valuations while easing supports growth stocks.", sector: "Technology", impact: 0.1, cat: "MACRO" as const },
  { title: "India CPI inflation cools below market consensus", summary: "Lower food and fuel contributions lift expectations of easier financial conditions.", sector: "Consumer", impact: 0.14, cat: "MACRO" as const },
  { title: "Crude oil rally raises input cost concerns for manufacturers", summary: "Higher energy costs pressure automotive margins and import-heavy sectors.", sector: "Automotive & EV", impact: -0.14, cat: "MACRO" as const },
  { title: "Global chip export rules tightened in sudden policy briefing", summary: "Advanced accelerator shipments to restricted markets face new compliance hurdles.", sector: "Technology", impact: -0.32, cat: "MACRO" as const },
  { title: "Domestic institutional investors step up dip buying", summary: "Fund inflows absorb foreign selling in Indian blue chips.", sector: "Financials", impact: 0.18, cat: "MARKET" as const },
  { title: "Quarterly GDP growth beats economist estimates", summary: "Capex and services momentum surprise to the upside, supporting cyclicals and banks.", sector: "Industrials", impact: 0.2, cat: "MACRO" as const },
  { title: "Global risk-off wave hits emerging markets", summary: "Bond yields and dollar strengthen simultaneously; volatility rises across equities.", impact: -0.25, cat: "MARKET" as const },
  { title: "India infrastructure capex allocation exceeds street expectations", summary: "Order books at engineering and construction majors get a sentiment lift.", sector: "Industrials", impact: 0.24, cat: "MACRO" as const },
  { title: "Telecom ARPU upgrade cycle gains momentum", summary: "Analysts model stronger prepaid upgrades and enterprise connectivity demand.", sector: "Energy & Telecom", impact: 0.2, cat: "MACRO" as const },
];

export const COMPANY_NEWS_POS = [
  "secures multi-year enterprise order and raises forward guidance",
  "reports margin expansion ahead of consensus estimates",
  "announces next-generation product platform to strong early demand",
  "expands international distribution into three new regions",
  "completes strategic restructuring that simplifies capital allocation",
];

export const COMPANY_NEWS_NEG = [
  "warns of softer near-term demand and delayed enterprise renewals",
  "reports higher-than-expected input and logistics costs",
  "discloses regulatory review that could delay product rollout",
  "guides capital expenditure above street expectations",
  "faces supply-chain bottleneck affecting quarterly deliveries",
];

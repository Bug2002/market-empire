export interface StartupDef {
  id: string;
  name: string;
  category: string;
  logoBg: string;
  initials: string;
  tagline: string;
  product: string;
  businessModel: string;
  founderName: string;
  founderAge: number;
  founderBio: string;
  ceoName: string; // often same as founder
  ceoTrackRecord: string;
  city: string;
  valuation: number; // pre-money INR
  revenueMonthly: number; // current MRR in INR
  burnMonthly: number; // net monthly cash burn INR
  cashInBank: number;
  stageRound: string;
  fundingTarget: number;
  minInvestment: number;
  equityBaseline: number; // offered at target (%) for math display
  growthRateMonthly: number; // expected revenue growth
  successScenario: string;
  risks: string[];
  competitors: { name: string; note: string }[];
  pitchSlides: { title: string; bullets: string[] }[];
  projections: { year: string; revenueCr: number; ebitdaCr: number }[];
  unlockStage: number; // Stage 2 syndicate access or Stage 3 direct
  syndicate?: boolean;
  terms: string[];
  npcCeoId?: string; // if linked to Isabella Mehta
}

export const STARTUPS: StartupDef[] = [
  {
    id: "novamind", name: "NovaMind AI", category: "Artificial Intelligence", logoBg: "from-violet-600 to-indigo-900", initials: "NM",
    tagline: "Multilingual reasoning copilots for Indian enterprises",
    product: "Fine-tuned multilingual small language models that run securely inside Indian bank and hospital servers, summarising vernacular documents and automating compliance checks.",
    businessModel: "Annual enterprise software contracts (₹12L–₹80L per deployment) plus usage-based inference credits.",
    founderName: "Arjun Mehta", founderAge: 36,
    founderBio: "Former Bengaluru ML infrastructure lead with 11 years building low-latency recommendation systems. Known for frugal engineering and shipping fast.",
    ceoName: "Arjun Mehta", ceoTrackRecord: "Scaled previous computer-vision API team from 4 to 62 engineers; prior exit (acqui-hire) in 2021.",
    city: "Bengaluru", valuation: 820000000, revenueMonthly: 4200000, burnMonthly: 6100000, cashInBank: 280000000, stageRound: "Series A", fundingTarget: 120000000, minInvestment: 500000, equityBaseline: 12.7, growthRateMonthly: 0.085,
    successScenario: "Base case: ₹65 Cr ARR by Year 3 at 24% EBITDA margin; strong case: strategic buyout by a global cloud provider at 12–18× ARR.",
    risks: ["Foundation-model commoditisation could compress pricing.", "High GPU inference costs and cloud credits dependence.", "Long enterprise procurement cycles in banking and healthcare."],
    competitors: [{ name: "Sarvam-style domestic LLM labs", note: "Deeper funding, competing for the same Indic talent pool." }, { name: "Open-weight models from global labs", note: "Free to fine-tune, raising bar for proprietary accuracy." }, { name: "Global SaaS copilots", note: "Bundled with existing enterprise suites." }],
    pitchSlides: [
      { title: "The Problem", bullets: ["67% of internal enterprise documents in India are in mixed regional languages.", "Global copilots struggle with Indian compliance context and data-residency rules.", "Enterprises cannot send sensitive customer records to public LLM APIs."] },
      { title: "Our Product", bullets: ["On-premise 7B/14B reasoning models fine-tuned on Indic legal & financial corpora.", "Response latency < 180ms per token batch on a single L40S GPU.", "Audit trails mapped to RBI and DPDP compliance checklists."] },
      { title: "Traction", bullets: ["₹4.2 Cr MRR contracted across 14 paying enterprise logos.", "Net revenue retention of 131% over last four quarters.", "Two large private banks in paid pilot converting this quarter."] },
      { title: "Go-to-Market", bullets: ["Direct sales to Top-200 NBFCs, insurers and hospital chains.", "Partner channel with system integrators serving mid-market manufacturers.", "Land with compliance summarisation, expand to underwriting support."] },
    ],
    projections: [{ year: "FY27 (Current)", revenueCr: 6.2, ebitdaCr: -5.4 }, { year: "FY28", revenueCr: 24, ebitdaCr: -2.8 }, { year: "FY29", revenueCr: 72, ebitdaCr: 14.4 }, { year: "FY30", revenueCr: 165, ebitdaCr: 41 }],
    unlockStage: 2, syndicate: true,
    terms: ["1× non-participating liquidation preference", "Pro-rata rights in future rounds (subject to minimum cheque)", "Annual financial reporting rights", "Board observer rights above ₹2 Cr investment"],
  },
  {
    id: "lumenstack", name: "LumenStack AI", category: "Artificial Intelligence", logoBg: "from-fuchsia-500 to-purple-900", initials: "LS",
    tagline: "Autonomous supply-chain planning intelligence",
    product: "AI digital twin that forecasts demand shocks and re-plans procurement and factory schedules in real time for mid-sized manufacturers.",
    businessModel: "SaaS platform subscription plus implementation services and per-plant licensing.",
    founderName: "Isabella Mehta", founderAge: 31,
    founderBio: "Studied industrial engineering and econometrics, built optimisation engines for cross-border logistics before founding LumenStack AI at age 26.",
    ceoName: "Isabella Mehta", ceoTrackRecord: "Led LumenStack from bootstrapped prototype to 38 enterprise factories and ₹68 Cr ARR run-rate without external hype cycles.",
    city: "Mumbai", valuation: 2400000000, revenueMonthly: 52000000, burnMonthly: 38000000, cashInBank: 620000000, stageRound: "Series B", fundingTarget: 420000000, minInvestment: 2500000, equityBaseline: 14.9, growthRateMonthly: 0.065,
    successScenario: "Scale to global mid-market manufacturing hubs (Germany, Vietnam, US); target Series D IPO path at ₹3,000+ Cr enterprise value.",
    risks: ["ERP integration cycles can take 9–12 months.", "Relies on clean factory sensor data; poor deployments churn.", "Competes with global supply-chain giants moving downmarket."],
    competitors: [{ name: "SAP IBP / Oracle SCM", note: "Incumbent suites with deep ERP integration." }, { name: "Blue Yonder", note: "Established planning leader in retail & manufacturing." }, { name: "o9 Solutions", note: "Well-capitalised direct AI planning rival." }],
    pitchSlides: [
      { title: "Why Now", bullets: ["Manufacturers hold 22% excess working capital due to static spreadsheets.", "Geopolitical supply shocks demand daily schedule re-planning.", "Modern ML forecasting is cheap enough for mid-market factories."] },
      { title: "Technology", bullets: ["Hybrid graph neural network + constraint solver.", "Integrates with SAP, Oracle and Tally in 6 weeks.", "Explainable planner overrides improve planner adoption to 81%."] },
      { title: "Unit Economics", bullets: ["Average contract value ₹18L ARR per plant group.", "Gross margin 78%, CAC payback 14 months.", "Logo churn below 3.5% annually."] },
      { title: "Use of Funds", bullets: ["Open Munich sales office and Singapore APAC hub.", "Double core optimisation research team from 22 to 50.", "Fund 24 months of runway to profitability crossover."] },
    ],
    projections: [{ year: "FY27", revenueCr: 68, ebitdaCr: -4.5 }, { year: "FY28", revenueCr: 135, ebitdaCr: 8 }, { year: "FY29", revenueCr: 270, ebitdaCr: 46 }, { year: "FY30", revenueCr: 540, ebitdaCr: 122 }],
    unlockStage: 3, npcCeoId: "isabella",
    terms: ["1× non-participating liquidation preference", "Quarterly KPI & board reporting", "Pro-rata participation rights in future rounds", "Founder lock-in of 36 months from investment"],
  },
  {
    id: "aegisbyte", name: "AegisByte Security", category: "Cybersecurity", logoBg: "from-emerald-500 to-teal-950", initials: "AB",
    tagline: "Cloud-native threat detection for Indian mid-market banks",
    product: "Lightweight behavioural detection agents for APIs and payment microservices that flag account-takeover anomalies within milliseconds.",
    businessModel: "Per-transaction protected volume pricing with minimum annual platform fee.",
    founderName: "Rohan Deshmukh", founderAge: 34,
    founderBio: "Ex-CERT incident responder and application-security architect who led fraud-engineering teams at two payment processors.",
    ceoName: "Rohan Deshmukh", ceoTrackRecord: "Built and sold fraud-detection module to a payments processor; deep SOC customer network.",
    city: "Pune", valuation: 560000000, revenueMonthly: 3100000, burnMonthly: 5200000, cashInBank: 95000000, stageRound: "Seed+", fundingTarget: 85000000, minInvestment: 200000, equityBaseline: 13.1, growthRateMonthly: 0.09,
    successScenario: "UPI transaction growth and tighter banking security norms drive 8× revenue over four years.",
    risks: ["False positives can block legitimate customer payments.", "Security incidents at vendor reputationally catastrophic.", "Heavy reliance on two early banking design partners."],
    competitors: [{ name: "Global SIEM vendors", note: "Expensive and noisy for mid-sized firms." }, { name: "Cloud-native WAF suites", note: "Bundled with cloud contracts." }, { name: "Internal bank fraud teams", note: "Banks often prefer in-house rules engines." }],
    pitchSlides: [
      { title: "Threat Landscape", bullets: ["Account-takeover and mule-account fraud are moving from SMS phishing to API abuse.", "Legacy rule engines miss low-and-slow anomalies.", "DPDP penalties raise cost of breaches."] },
      { title: "Detection Edge", bullets: ["Streaming graph models score sessions in under 14ms.", "Self-hosted inference inside customer's VPC.", "Explainable reason codes reduce analyst alert fatigue by 61%."] },
      { title: "Commercial Proof", bullets: ["7 production bank/NBFC deployments.", "Pilot-to-paid conversion rate 78%.", "Certification audit (SOC2 simulation) completed."] },
    ],
    projections: [{ year: "FY27", revenueCr: 4.4, ebitdaCr: -4.1 }, { year: "FY28", revenueCr: 15, ebitdaCr: -3 }, { year: "FY29", revenueCr: 46, ebitdaCr: 7.5 }],
    unlockStage: 2, syndicate: true,
    terms: ["1× liquidation preference", "Information rights quarterly", "Standard founder vesting 4 years with 1-year cliff"],
  },
  {
    id: "stratusgrid", name: "StratusGrid Cloud", category: "Cloud Computing", logoBg: "from-sky-400 to-blue-900", initials: "SG",
    tagline: "Cost-efficient GPU inference cloud in Tier-2 India",
    product: "Orchestrated cluster of rented and owned GPUs offering sovereign low-latency inference endpoints at lower cost than hyperscalers.",
    businessModel: "Pay-per-token API and reserved GPU cluster leases (1–12 months).",
    founderName: "Kabir Nair", founderAge: 32, founderBio: "Ex-cloud infrastructure SRE who managed 40,000 servers for a streaming company.",
    ceoName: "Kabir Nair", ceoTrackRecord: "Scaled infra teams in two unicorn startups; strong vendor negotiation skills.",
    city: "Noida", valuation: 1450000000, revenueMonthly: 18500000, burnMonthly: 26000000, cashInBank: 180000000, stageRound: "Series A", fundingTarget: 300000000, minInvestment: 1000000, equityBaseline: 14.5, growthRateMonthly: 0.11,
    successScenario: "Inference demand boom drives cluster utilisation above 82%, turning unit economics positive within 24 months.",
    risks: ["GPU hardware depreciates rapidly as new generations arrive.", "Severe electricity and cooling capex.", "Price wars with AWS, Azure and global GPU neoclouds."],
    competitors: [{ name: "Hyperscale cloud regions", note: "Capital-rich, global footprint." }, { name: "Dedicated GPU neoclouds", note: "Aggressive pricing on H100/B200 capacity." }],
    pitchSlides: [
      { title: "Supply Gap", bullets: ["Sovereign inference demand growing faster than local GPU capacity.", "Small AI teams cannot commit to three-year cloud reservations.", "Tier-2 industrial power tariffs lower than metro data centres."] },
      { title: "Economics", bullets: ["Current cluster utilisation 58%.", "Break-even utilisation target 69%.", "Reserved contracts improve cash visibility."] },
    ],
    projections: [{ year: "FY27", revenueCr: 24, ebitdaCr: -18 }, { year: "FY28", revenueCr: 72, ebitdaCr: -8 }, { year: "FY29", revenueCr: 185, ebitdaCr: 32 }],
    unlockStage: 2, syndicate: true,
    terms: ["1× participating cap 2× liquidation preference", "No guaranteed GPU resale value", "Quarterly capex disclosures"],
  },
  {
    id: "kinetix", name: "Kinetix Robotics", category: "Robotics", logoBg: "from-orange-400 to-red-900", initials: "KR",
    tagline: "Warehouse picking robots-as-a-service",
    product: "Vision-guided autonomous mobile manipulators that pick mixed SKUs in existing e-commerce warehouses without expensive building retrofits.",
    businessModel: "Robots-as-a-Service monthly lease (₹2.8L/robot/month) on 36-month contracts.",
    founderName: "Vivek Raghavan", founderAge: 39, founderBio: "Robotics PhD, 14 patents in grasping manipulation, formerly led automation engineering at an automotive supplier.",
    ceoName: "Vivek Raghavan", ceoTrackRecord: "Delivered 140 pilot robots on time with 93% uptime.",
    city: "Bengaluru", valuation: 980000000, revenueMonthly: 6400000, burnMonthly: 11800000, cashInBank: 135000000, stageRound: "Pre-Series A", fundingTarget: 140000000, minInvestment: 500000, equityBaseline: 12.5, growthRateMonthly: 0.07,
    successScenario: "Hardware margins improve from 18% to 44% at 500-unit annual production volume.",
    risks: ["Hardware manufacturing working-capital heavy.", "Long customer ROI proof periods.", "Mechanical maintenance costs in dusty warehouses."],
    competitors: [{ name: "Global AMR leaders", note: "Higher brand trust but pricier." }, { name: "Fixed conveyor automation", note: "Cheaper at very high, predictable volumes." }],
    pitchSlides: [
      { title: "Warehouse Pain", bullets: ["Labour turnover in fulfilment centres exceeds 65% annually.", "Fixed automation takes 9 months to install.", "Brownfield warehouses cannot remodel floors."] },
      { title: "Robot Platform", bullets: ["Autonomous navigation with zero floor markers.", "Handles 92% of polybag and carton SKUs.", "Deploys 30 robots in a weekend."] },
    ],
    projections: [{ year: "FY27", revenueCr: 8.5, ebitdaCr: -11 }, { year: "FY28", revenueCr: 28, ebitdaCr: -12 }, { year: "FY29", revenueCr: 82, ebitdaCr: 6 }],
    unlockStage: 2, syndicate: true, terms: ["1× non-participating preference", "Hardware warranty reserve 4% of revenue", "Board seat reserved for lead investor above ₹5 Cr"],
  },
  {
    id: "voltline", name: "Voltline Mobility", category: "Electric Vehicles", logoBg: "from-lime-400 to-green-950", initials: "VM",
    tagline: "Electric 3-wheeler fleet with battery-swapping subscription",
    product: "Purpose-built electric cargo three-wheelers leased to last-mile delivery fleets with 3-minute swappable batteries.",
    businessModel: "Vehicle lease + battery-as-a-service per-kilometre tariff.",
    founderName: "Sanjay Kadam", founderAge: 41, founderBio: "Former commercial vehicle manufacturing head with 18 years on assembly lines and dealer networks.",
    ceoName: "Sanjay Kadam", ceoTrackRecord: "Knows homologation, supplier tooling and fleet financing inside out.",
    city: "Ahmedabad", valuation: 420000000, revenueMonthly: 9500000, burnMonthly: 14200000, cashInBank: 74000000, stageRound: "Seed", fundingTarget: 90000000, minInvestment: 150000, equityBaseline: 17.6, growthRateMonthly: 0.075,
    successScenario: "Fleet density in Ahmedabad, Pune and Indore reaches 12,000 vehicles; positive unit contribution per swap station.",
    risks: ["Intense capital intensity (batteries owned on balance sheet).", "Commodity financing cost sensitive to RBI repo rate.", "Competes with large auto OEMs entering electric 3Ws."],
    competitors: [{ name: "Mahindra & Bajaj electric 3W", note: "Established service networks and brand trust." }, { name: "Other battery-swap startups", note: "Fragmented battery standards risk lock-out." }],
    pitchSlides: [
      { title: "Unit Economics", bullets: ["Drivers save 31% on monthly energy + maintenance cost.", "Swap takes 180 seconds versus 3-hour charging.", "Payback per vehicle 4.2 years at current tariff."] },
      { title: "Fleet Traction", bullets: ["610 vehicles deployed with 92% fleet retention.", "Three major hyperlocal delivery fleets signed 1,000-vehicle LOIs."] },
    ],
    projections: [{ year: "FY27", revenueCr: 12, ebitdaCr: -14 }, { year: "FY28", revenueCr: 46, ebitdaCr: -19 }, { year: "FY29", revenueCr: 130, ebitdaCr: -2 }, { year: "FY30", revenueCr: 310, ebitdaCr: 38 }],
    unlockStage: 2, syndicate: true, terms: ["1× liquidation preference", "Asset-backed financing ring-fenced SPV", "Related-party transaction protections"],
  },
  {
    id: "helixcure", name: "HelixCure Bio", category: "Biotechnology", logoBg: "from-teal-300 to-cyan-900", initials: "HC",
    tagline: "AI-discovered molecules for metabolic liver disease",
    product: "Computational target-discovery platform plus pre-clinical pipeline of three small-molecule candidates for metabolic liver conditions.",
    businessModel: "Pharma partnership upfront milestones + downstream royalties on out-licensed molecules.",
    founderName: "Dr. Prerna Bhatt", founderAge: 38, founderBio: "PhD computational biology, 12 peer-reviewed papers, former medicinal chemistry programme lead.",
    ceoName: "Dr. Prerna Bhatt", ceoTrackRecord: "Two previous pre-clinical assets licensed to mid-cap pharma at milestone-based deals.",
    city: "Hyderabad", valuation: 1100000000, revenueMonthly: 450000, burnMonthly: 8900000, cashInBank: 160000000, stageRound: "Pre-Series A", fundingTarget: 160000000, minInvestment: 1000000, equityBaseline: 12.7, growthRateMonthly: 0.03,
    successScenario: "Lead candidate clears IND-enabling trials; pharma licensing upfront of ₹80–250 Cr with long-term royalty upside.",
    risks: ["Clinical failure risk exceeds 85% historically in pre-clinical biotech.", "10+ year timelines to commercial drug approval.", "Near-zero revenue until licensing milestones hit."],
    competitors: [{ name: "Global AI drug-discovery public firms", note: "Well funded, own large compute pipelines." }, { name: "Large pharma internal discovery", note: "In-house discovery and CRO networks." }],
    pitchSlides: [
      { title: "Science", bullets: ["Proprietary metabolic pathway graph trained on 2.4M research datasets.", "Two lead candidates reduce lipid accumulation in simulated assays.", "Freedom-to-operate opinions completed."] },
      { title: "Milestone Plan", bullets: ["IND-enabling toxicology in 18 months.", "Two pharma co-development term discussions in progress.", "Extend runway to 28 months with this round."] },
    ],
    projections: [{ year: "FY27", revenueCr: 0.6, ebitdaCr: -10 }, { year: "FY28", revenueCr: 4, ebitdaCr: -16 }, { year: "FY29", revenueCr: 85, ebitdaCr: 58 }],
    unlockStage: 3, terms: ["Binary biotech milestone risk — capital can be lost entirely", "1× senior liquidation preference", "IP held in Indian parent entity"],
  },
  {
    id: "paynest", name: "PayNest Financial", category: "Fintech", logoBg: "from-indigo-400 to-blue-950", initials: "PN",
    tagline: "Embedded working-capital credit rails for neighbourhood merchants",
    product: "API-first invoice financing and short-term inventory credit underwritten on GST and bank statement cash flows for small retailers.",
    businessModel: "2.2% origination fee + interest spread share with partner NBFCs.",
    founderName: "Manav Shah", founderAge: 30, founderBio: "Built payments checkout stack at a unicorn before launching merchant credit tooling.",
    ceoName: "Manav Shah", ceoTrackRecord: "Scaled merchant onboarding from 2,000 to 90,000 merchants in previous role.",
    city: "Mumbai", valuation: 690000000, revenueMonthly: 11200000, burnMonthly: 13400000, cashInBank: 110000000, stageRound: "Series A", fundingTarget: 150000000, minInvestment: 350000, equityBaseline: 13.2, growthRateMonthly: 0.095,
    successScenario: "₹2,500 Cr annual disbursal with 30% take-rate partner economics and credit loss below 2%.",
    risks: ["Macro downturn raises retail loan default rates sharply.", "RBI digital lending regulations tighten eligibility.", "NBFC funding partners can freeze limits overnight."],
    competitors: [{ name: "Large NBFCs with digital apps", note: "Cheaper cost of funds." }, { name: "Bank MSME lending units", note: "Lower interest rates for prime borrowers." }],
    pitchSlides: [
      { title: "Underwriting", bullets: ["Real-time GST invoice velocity plus cash-flow anomaly scoring.", "Average loan ₹1.8L for 90 days — short duration limits tail loss.", "First-loss guarantee capped at 5% portfolio value."] },
      { title: "Portfolio", bullets: ["₹38 Cr monthly disbursals across 11,000 active merchants.", "30+ DPD delinquency at 3.4% (target < 2.5%)."] },
    ],
    projections: [{ year: "FY27", revenueCr: 14, ebitdaCr: -16 }, { year: "FY28", revenueCr: 44, ebitdaCr: -9 }, { year: "FY29", revenueCr: 112, ebitdaCr: 14 }],
    unlockStage: 2, syndicate: true, terms: ["1× liquidation preference", "Covenanted credit-loss reserve", "Annual RBI compliance audit report"],
  },
  {
    id: "solaragrid", name: "SolaraGrid Energy", category: "Renewable Energy", logoBg: "from-amber-300 to-orange-900", initials: "SR",
    tagline: "Rooftop solar-as-a-service for SME factories",
    product: "Financed rooftop solar installations plus AI predictive cleaning and maintenance for industrial MSMEs.",
    businessModel: "15–20 year power purchase agreements (PPA) at 18–26% discount to grid tariffs.",
    founderName: "Devika Menon", founderAge: 37, founderBio: "Ex-renewable energy project-finance lead who closed 320 MW of commercial solar debt.",
    ceoName: "Devika Menon", ceoTrackRecord: "Strong banking relationships for non-recourse project finance.",
    city: "Surat", valuation: 760000000, revenueMonthly: 12800000, burnMonthly: 7400000, cashInBank: 95000000, stageRound: "Growth Debt-Equity", fundingTarget: 180000000, minInvestment: 800000, equityBaseline: 10.9, growthRateMonthly: 0.055,
    successScenario: "128 MW contracted rooftop pipeline adds recurring cash yield; REIT refinancing unlocks equity value.",
    risks: ["Monsoon generation seasonality.", "Factory rooftop lease defaults.", "Interest rates on project debt."],
    competitors: [{ name: "National utility solar arms", note: "Larger balance sheets." }, { name: "Local EPC contractors", note: "Compete on upfront capex sales, not long-term PPA service." }],
    pitchSlides: [
      { title: "Contracted Yield", bullets: ["Signed PPAs average 17.5 years tenor.", "Utility tariff escalation of 4% YoY assumed in stress test.", "31 industrial customers with diversified credit profiles."] },
      { title: "Capital Plan", bullets: ["Equity round bridges down payments on 18 MW industrial rooftops.", "Debt 72% non-recourse project finance from infrastructure lender."] },
    ],
    projections: [{ year: "FY27", revenueCr: 16, ebitdaCr: 6 }, { year: "FY28", revenueCr: 36, ebitdaCr: 15 }, { year: "FY29", revenueCr: 78, ebitdaCr: 35 }],
    unlockStage: 2, syndicate: true, terms: ["Dividend distributions from operating SPVs after debt service", "1× liquidation preference", "Project SPV governance veto on new debt"],
  },
  {
    id: "pixelforge", name: "PixelForge Studios", category: "Gaming", logoBg: "from-rose-500 to-purple-950", initials: "PF",
    tagline: "Cross-platform indie action RPGs from India",
    product: "Original mythology-inspired action adventure IP built in a proprietary stylised engine for PC, PlayStation, Xbox and cloud gaming.",
    businessModel: "Premium game sales (₹1,499–₹2,499) + soundtrack/artbook DLC and IP licensing.",
    founderName: "Neeraj Bhasin", founderAge: 29, founderBio: "Art director and gameplay programmer with two successful indie releases.",
    ceoName: "Neeraj Bhasin", ceoTrackRecord: "First game sold 480,000 copies across Steam and console with 88% positive reviews.",
    city: "Pune", valuation: 310000000, revenueMonthly: 2800000, burnMonthly: 4900000, cashInBank: 28000000, stageRound: "Seed", fundingTarget: 45000000, minInvestment: 75000, equityBaseline: 12.6, growthRateMonthly: 0.06,
    successScenario: "Second title sells 1.5M copies in 18 months; franchise valuation reprices to ₹250–₹600 Cr acquisition by global publisher.",
    risks: ["Hit-driven industry — most indie titles recoup less than budget.", "Two to three-year development cycles with no early revenue.", "Key-person creative bottleneck."],
    competitors: [{ name: "AA indie studios worldwide", note: "Crowded discovery storefronts like Steam." }, { name: "Global AAA publishers", note: "Massive marketing budgets." }],
    pitchSlides: [
      { title: "Proven Creative Hook", bullets: ["First title earned ₹21 Cr gross lifetime revenue on ₹3.2 Cr budget.", "Steam wishlists for next title already at 240,000.", "Trailer viral views 14M organically."] },
      { title: "Runway Plan", bullets: ["18 months runway to vertical slice.", "Console porting partner signed.", "Publisher advance discussions planned at vertical slice milestone."] },
    ],
    projections: [{ year: "FY27", revenueCr: 3.6, ebitdaCr: -4.8 }, { year: "FY28", revenueCr: 3, ebitdaCr: -7 }, { year: "FY29", revenueCr: 92, ebitdaCr: 44 }],
    unlockStage: 1, syndicate: true, terms: ["1× non-participating preference", "Royalty share: 5% of gross game receipts until 1.5× invested repaid (simulated game term)", "IP ownership remains in studio"],
  },
  {
    id: "orbitarc", name: "OrbitArc Aerospace", category: "Space Technology", logoBg: "from-slate-300 to-slate-900", initials: "OA",
    tagline: "Small-satellite hyperspectral imaging and analytics",
    product: "Low-cost hyperspectral micro-satellites and subscription crop-soil and mineral intelligence reports for insurers and agri-businesses.",
    businessModel: "Annual geospatial data subscriptions and government/analytics contracts.",
    founderName: "Lt. Col. (Dr.) Arnav Kaul (Retd.)", founderAge: 44, founderBio: "Former aerospace mission systems engineer with satellite payload integration expertise.",
    ceoName: "Dr. Anjali Kaul", ceoTrackRecord: "Worked on two national remote-sensing mission payloads; PhD remote sensing.",
    city: "Bengaluru", valuation: 1850000000, revenueMonthly: 3800000, burnMonthly: 18500000, cashInBank: 290000000, stageRound: "Series A", fundingTarget: 400000000, minInvestment: 3000000, equityBaseline: 14.3, growthRateMonthly: 0.08,
    successScenario: "First two payloads launched and calibrated; anchor agri-insurance contract of ₹120 Cr multi-year value.",
    risks: ["Launch failure or deployment anomaly can destroy years of capex.", "Heavy capital expenditure before data revenue ramps.", "Regulatory spectrum and remote-sensing licences."],
    competitors: [{ name: "Global earth-observation constellations", note: "Already have satellites in orbit." }, { name: "Public satellite open data", note: "Free Sentinel/Landsat data at lower resolution." }],
    pitchSlides: [
      { title: "Payload Cost", bullets: ["In-house optical bench reduces payload BOM by 44%.", "CubeSat-class bus lowers launch ride-share cost.", "First flight spare covers launch mishap at reduced capex."] },
      { title: "Commercial Pipeline", bullets: ["3 paid feasibility contracts with agri-insurers.", "Letter of intent from state agriculture board."] },
    ],
    projections: [{ year: "FY27", revenueCr: 5, ebitdaCr: -18 }, { year: "FY28", revenueCr: 28, ebitdaCr: -32 }, { year: "FY29", revenueCr: 96, ebitdaCr: -8 }, { year: "FY30", revenueCr: 240, ebitdaCr: 58 }],
    unlockStage: 3, terms: ["1× liquidation preference", "Milestone tranche release on payload delivery", "Insurance proceeds returned to round pool first"],
  },
  {
    id: "flowpilot", name: "FlowPilot SaaS", category: "Software as a Service", logoBg: "from-cyan-400 to-sky-950", initials: "FP",
    tagline: "Workflow automation micro-SaaS for export logistics",
    product: "Browser-based documentation and customs-chasing workflow for small freight forwarders and export houses.",
    businessModel: "Self-serve ₹14,999–₹49,999 monthly subscriptions billed annually.",
    founderName: "Diya Bhatt", founderAge: 28, founderBio: "Product designer turned solo developer who built first MVP while working at a logistics SaaS company.",
    ceoName: "Diya Bhatt", ceoTrackRecord: "Bootstrapped first product to 320 paying customers profitably before raising institutional capital.",
    city: "Surat", valuation: 185000000, revenueMonthly: 2650000, burnMonthly: 1900000, cashInBank: 18000000, stageRound: "Pre-Seed Syndicate", fundingTarget: 30000000, minInvestment: 75000, equityBaseline: 14.1, growthRateMonthly: 0.075,
    successScenario: "Capital-efficient SaaS reaching ₹40 Cr ARR in 4 years; realistic acquisition by logistics ERP company at 6–10× ARR.",
    risks: ["Lower moat than deep-tech startups; features can be copied.", "Small customer budgets cause higher SMB churn.", "Founder bandwidth limited by small team of 19."],
    competitors: [{ name: "Freight forwarding ERPs", note: "Bundled workflow modules." }, { name: "Spreadsheets & WhatsApp", note: "Free status quo used by tiny exporters." }],
    pitchSlides: [
      { title: "Simple ROI", bullets: ["Saves export documentation clerks 11 hours per week.", "Reduces vessel cut-off documentation errors by 47%.", "14-day onboarding via CSV import, no consultants needed."] },
      { title: "Metrics", bullets: ["MRR ₹26.5L growing 7.8% month-on-month.", "Monthly logo churn 2.8%, gross margin 86%.", "CAC payback 5.5 months via freight associations."] },
    ],
    projections: [{ year: "FY27", revenueCr: 3.4, ebitdaCr: -0.5 }, { year: "FY28", revenueCr: 8.2, ebitdaCr: 1.6 }, { year: "FY29", revenueCr: 19, ebitdaCr: 5.7 }, { year: "FY30", revenueCr: 41, ebitdaCr: 14 }],
    unlockStage: 1, syndicate: true,
    terms: ["Small-ticket angel syndicate SPV (simulated)", "1× non-participating preference", "Quarterly MRR & burn updates to syndicate members"],
  },
];

export const STARTUP_MAP: Record<string, StartupDef> = Object.fromEntries(STARTUPS.map((s) => [s.id, s]));

export const LAB_LEVELS = [
  { level: 1, name: "Basic Research Desk", cost: 0, computePower: 10, maxArch: 1, desc: "Second-hand laptop, small historical dataset, simple statistical prediction models and manual analysis.", hardware: "Laptop CPU • 8GB RAM" },
  { level: 2, name: "AI Workstation Studio", cost: 1200000, computePower: 38, maxArch: 3, desc: "Dedicated GPU tower with 24GB VRAM, cleaner multi-factor datasets, pattern recognition and backtesting automation.", hardware: "RTX-class GPU • 128GB RAM • NVMe array" },
  { level: 3, name: "Private AI Research Lab", cost: 8500000, computePower: 110, maxArch: 4, desc: "Multi-GPU servers, cloud burst credits, automated feature pipelines, walk-forward backtesting and formal model evaluation.", hardware: "8× Data-Center GPUs • Liquid cooling • 25Gbps fabric" },
  { level: 4, name: "Advanced Trading AI Institute", cost: 48000000, computePower: 360, maxArch: 5, desc: "Specialist models for news sentiment, fundamentals, technicals, portfolio optimisation and tail-risk prediction.", hardware: "Private compute cluster • Tick-level lakehouse" },
  { level: 5, name: "Autonomous Global Trading Infrastructure", cost: 240000000, computePower: 1200, maxArch: 6, desc: "Institutional-grade low-latency execution orchestration, real-time risk engine, automated rebalancing and kill-switch governance.", hardware: "Colocated clusters • Global fibre redundancy" },
];

export const AI_ARCHITECTURES = [
  { id: "linear", name: "Regularised Logistic Ridge", minLevel: 1, complexity: 1, baseSkill: 0.515, overfitFactor: 0.02, desc: "Transparent linear classifier. Harder to overfit, lower ceiling." },
  { id: "trees", name: "Gradient Boosted Trees (XGB-style)", minLevel: 2, complexity: 2, baseSkill: 0.535, overfitFactor: 0.045, desc: "Tabular fundamentals + technical features. Strong baseline for markets." },
  { id: "lstm", name: "Sequence LSTM Network", minLevel: 2, complexity: 3, baseSkill: 0.545, overfitFactor: 0.075, desc: "Recurrent memory over price sequences; sensitive to non-stationarity." },
  { id: "transformer", name: "Temporal Transformer", minLevel: 3, complexity: 4, baseSkill: 0.56, overfitFactor: 0.095, desc: "Attention over multi-asset time windows and regime embeddings." },
  { id: "moe", name: "Mixture-of-Experts Multi-Agent Model", minLevel: 4, complexity: 5, baseSkill: 0.575, overfitFactor: 0.115, desc: "Specialist sub-models for momentum, mean reversion, news and macro regimes with a gating network." },
];

export const AI_DATASETS = [
  { id: "price-volume", name: "OHLCV Price & Volume (5 yrs synthetic)", minLevel: 1, quality: 0.94, noise: 0.85, costMult: 1, desc: "Clean historical bars, volume profiles and volatility regimes." },
  { id: "technical", name: "Multi-Timeframe Technical Indicators", minLevel: 1, quality: 0.98, noise: 0.9, costMult: 1.2, desc: "RSI, MACD, ATR, Bollinger breadth and cross-sectional momentum." },
  { id: "fundamental", name: "Fundamentals, Earnings & Macro", minLevel: 2, quality: 1.06, noise: 0.95, costMult: 2.2, desc: "Quarterly growth, P/E re-rating, rates, inflation and earnings surprise history." },
  { id: "news-sentiment", name: "News Sentiment & Order-Flow Streams", minLevel: 3, quality: 1.12, noise: 1.1, costMult: 4.5, desc: "Simulated NLP event embeddings, headlines sentiment and order-flow imbalance." },
  { id: "alt-data", name: "Alternative Data Fusion (Shipping, Satellite Sim)", minLevel: 4, quality: 1.18, noise: 1.25, costMult: 8, desc: "Synthetic supply-chain shipping, web traffic and commodity inventory proxies." },
];

export const AI_TARGETS = [
  { id: "direction-1d", name: "Next-Session Direction (Up/Down)", difficulty: 1.0, desc: "Predict binary direction over next trading session." },
  { id: "return-5d", name: "5-Day Forward Return Rank", difficulty: 1.08, desc: "Cross-sectional ranking of 5-day returns." },
  { id: "volatility", name: "Volatility & Drawdown Regime", difficulty: 0.88, desc: "Predict realised volatility spikes for position sizing." },
  { id: "crypto-regime", name: "Crypto Momentum Regime", difficulty: 1.16, desc: "High-noise crypto trend regime classification." },
];

export const AGENT_TYPES = [
  { id: "conservative", name: "Conservative Portfolio AI", category: "Balanced ETF-style large-cap rotation", defaultRisk: 0.2, defaultMaxPos: 0.12, stopLoss: 0.1, dailyLoss: 0.015, tradesPerDay: 1, minLab: 1, desc: "Low turnover, large-cap quality tilt, tiny position sizes and strict drawdown budget." },
  { id: "swing", name: "Swing Trading AI", category: "Multi-day momentum + fundamentals", defaultRisk: 0.45, defaultMaxPos: 0.2, stopLoss: 0.07, dailyLoss: 0.03, tradesPerDay: 3, minLab: 2, desc: "Holds positions 5–25 days using momentum and fundamental trend signals." },
  { id: "intraday", name: "Intraday Execution AI", category: "Opening range and intraday mean reversion", defaultRisk: 0.6, defaultMaxPos: 0.15, stopLoss: 0.025, dailyLoss: 0.035, tradesPerDay: 8, minLab: 2, desc: "Frequent trades inside market hours; transaction fees eat weak edges fast." },
  { id: "longterm", name: "Long-Term Wealth AI", category: "Fundamental compounding & dividend blend", defaultRisk: 0.3, defaultMaxPos: 0.25, stopLoss: 0.18, dailyLoss: 0.025, tradesPerDay: 1, minLab: 2, desc: "Favours profitable companies with sustainable growth; ignores daily noise." },
  { id: "news", name: "News-Sentiment AI", category: "Earnings surprise & headline reaction", defaultRisk: 0.65, defaultMaxPos: 0.16, stopLoss: 0.05, dailyLoss: 0.04, tradesPerDay: 6, minLab: 3, desc: "Trades around news impulses and earnings beats/misses. Vulnerable to reversals." },
  { id: "crypto", name: "Crypto Regime AI", category: "Bitcoin & major crypto trend-following", defaultRisk: 0.7, defaultMaxPos: 0.2, stopLoss: 0.09, dailyLoss: 0.06, tradesPerDay: 5, minLab: 3, desc: "24/7 crypto momentum and volatility filters with strict kill-switch loss limits." },
];

export interface MiningRigModel {
  id: string;
  brand: string;
  name: string;
  coin: "BTC" | "LTC";
  algorithm: string;
  tier: "Beginner" | "Intermediate" | "Professional" | "Enterprise";
  price: number;
  hashrateTh: number; // TH/s for BTC; for LTC Scrypt GH/s is represented here as Scrypt GHS labelled in unit field
  unit: string;
  powerW: number;
  coolingNeedKw: number;
  lifespanDays: number; // simulated days at proper temp
  noiseDb: number;
  heatBtuh: number;
}

export const MINING_RIGS: MiningRigModel[] = [
  { id: "s19k", brand: "Bitmain Antminer", name: "Antminer S19k Pro", coin: "BTC", algorithm: "SHA-256", tier: "Beginner", price: 195000, hashrateTh: 120, unit: "TH/s", powerW: 2760, coolingNeedKw: 2.8, lifespanDays: 900, noiseDb: 75, heatBtuh: 9415 },
  { id: "m30s", brand: "MicroBT Whatsminer", name: "Whatsminer M30S++", coin: "BTC", algorithm: "SHA-256", tier: "Beginner", price: 165000, hashrateTh: 112, unit: "TH/s", powerW: 3472, coolingNeedKw: 3.6, lifespanDays: 780, noiseDb: 76, heatBtuh: 11840 },
  { id: "s21", brand: "Bitmain Antminer", name: "Antminer S21", coin: "BTC", algorithm: "SHA-256", tier: "Intermediate", price: 465000, hashrateTh: 200, unit: "TH/s", powerW: 3500, coolingNeedKw: 3.6, lifespanDays: 1200, noiseDb: 76, heatBtuh: 11940 },
  { id: "s21pro", brand: "Bitmain Antminer", name: "Antminer S21 Pro", coin: "BTC", algorithm: "SHA-256", tier: "Professional", price: 640000, hashrateTh: 234, unit: "TH/s", powerW: 3531, coolingNeedKw: 3.7, lifespanDays: 1350, noiseDb: 76, heatBtuh: 12050 },
  { id: "m60s", brand: "MicroBT Whatsminer", name: "Whatsminer M60S", coin: "BTC", algorithm: "SHA-256", tier: "Professional", price: 540000, hashrateTh: 186, unit: "TH/s", powerW: 3444, coolingNeedKw: 3.5, lifespanDays: 1250, noiseDb: 75, heatBtuh: 11750 },
  { id: "m66s", brand: "MicroBT Whatsminer", name: "Whatsminer M66S Hydro (immersion/cooling loop)", coin: "BTC", algorithm: "SHA-256", tier: "Enterprise", price: 1180000, hashrateTh: 298, unit: "TH/s", powerW: 5513, coolingNeedKw: 6.2, lifespanDays: 1500, noiseDb: 50, heatBtuh: 18800 },
  { id: "l7", brand: "Bitmain Antminer", name: "Antminer L7 (Scrypt ASIC)", coin: "LTC", algorithm: "Scrypt", tier: "Intermediate", price: 880000, hashrateTh: 9.5, unit: "GH/s", powerW: 3425, coolingNeedKw: 3.6, lifespanDays: 1100, noiseDb: 75, heatBtuh: 11680 },
];

export const MINING_RIG_MAP: Record<string, MiningRigModel> = Object.fromEntries(MINING_RIGS.map((r) => [r.id, r]));

export const MINING_FACILITIES = [
  { level: 0, name: "Home Corner Setup", cost: 0, rentMonthly: 0, maxRigs: 2, powerKwCap: 7, coolingKwCap: 6, maxTariffDiscount: 0, desc: "In your room or small balcony. Hot, noisy, one household circuit." },
  { level: 1, name: "Dedicated Ventilated Mining Room", cost: 450000, rentMonthly: 12000, maxRigs: 10, powerKwCap: 36, coolingKwCap: 32, maxTariffDiscount: 0.5, desc: "Industrial exhaust fans, dedicated electrical distribution board and dust filters." },
  { level: 2, name: "Warehouse Mining Operation", cost: 3200000, rentMonthly: 85000, maxRigs: 60, powerKwCap: 230, coolingKwCap: 210, maxTariffDiscount: 1.4, desc: "Warehouse floor space, three-phase power transformer and ducted hot-air extraction." },
  { level: 3, name: "Industrial Container Farm", cost: 28000000, rentMonthly: 340000, maxRigs: 320, powerKwCap: 1250, coolingKwCap: 1180, maxTariffDiscount: 2.4, desc: "Multiple high-density containers, industrial transformers, automated thermal monitoring." },
  { level: 4, name: "Enterprise Renewable-Powered Campus", cost: 190000000, rentMonthly: 0, maxRigs: 2000, powerKwCap: 7800, coolingKwCap: 7500, maxTariffDiscount: 3.8, desc: "Owned industrial campus with dedicated substation and solar/hydro power purchase agreement." },
];

export const COMPANY_INDUSTRIES = [
  { id: "investment", name: "Investment Management", regFee: 1500000, minCapital: 5000000, officeMonthly: 280000, baseRevPerSkillCr: 0.00042, margin: 0.55, minStage: 3, desc: "Manage pooled capital and research mandates. Revenue rises with reputation and analyst quality." },
  { id: "ai", name: "Artificial Intelligence", regFee: 1200000, minCapital: 8000000, officeMonthly: 420000, baseRevPerSkillCr: 0.00055, margin: 0.45, minStage: 4, desc: "Enterprise AI products, research contracts and model licensing. Heavy engineering salary load." },
  { id: "technology", name: "Technology & Software", regFee: 600000, minCapital: 3000000, officeMonthly: 180000, baseRevPerSkillCr: 0.00038, margin: 0.5, minStage: 3, desc: "Custom enterprise software, cloud applications and product subscriptions." },
  { id: "cybersecurity", name: "Cybersecurity", regFee: 1800000, minCapital: 6000000, officeMonthly: 300000, baseRevPerSkillCr: 0.00048, margin: 0.52, minStage: 3, desc: "Managed security services and compliance audits for financial institutions." },
  { id: "software", name: "Software Development", regFee: 450000, minCapital: 2000000, officeMonthly: 150000, baseRevPerSkillCr: 0.00034, margin: 0.42, minStage: 2, desc: "Outsourced product engineering and SaaS development agency." },
  { id: "cloud", name: "Cloud Computing", regFee: 4500000, minCapital: 25000000, officeMonthly: 650000, baseRevPerSkillCr: 0.0007, margin: 0.38, minStage: 4, desc: "Managed infrastructure, Kubernetes hosting and enterprise cloud migration." },
  { id: "crypto-infra", name: "Cryptocurrency Infrastructure", regFee: 3800000, minCapital: 18000000, officeMonthly: 520000, baseRevPerSkillCr: 0.00065, margin: 0.44, minStage: 4, desc: "Custody tooling, node infrastructure and blockchain compliance software (simulated)." },
  { id: "mining-biz", name: "Mining Operations Company", regFee: 2500000, minCapital: 12000000, officeMonthly: 350000, baseRevPerSkillCr: 0.00046, margin: 0.36, minStage: 3, desc: "Contract mining hosting and industrial facility management services." },
  { id: "real-estate", name: "Real Estate Development", regFee: 5000000, minCapital: 30000000, officeMonthly: 420000, baseRevPerSkillCr: 0.00085, margin: 0.33, minStage: 4, desc: "Residential and commercial development management, high working capital, lumpy completions." },
  { id: "venture-capital", name: "Venture Capital Fund Management", regFee: 6000000, minCapital: 40000000, officeMonthly: 600000, baseRevPerSkillCr: 0.00078, margin: 0.58, minStage: 4, desc: "Management fees and performance fees on capital deployed into simulated startups." },
];

export const STAFF_ROLES = [
  { role: "CEO", department: "Executive", baseSalary: 450000, impact: "Strategy & deal flow", idealIndustry: "all" },
  { role: "CFO", department: "Finance", baseSalary: 360000, impact: "Capital discipline & tax efficiency", idealIndustry: "all" },
  { role: "CTO", department: "Engineering", baseSalary: 390000, impact: "Architecture & product reliability", idealIndustry: "Technology" },
  { role: "Investment Analyst", department: "Research", baseSalary: 145000, impact: "Market & startup research", idealIndustry: "Investment Management" },
  { role: "Software Developer", department: "Engineering", baseSalary: 135000, impact: "Product shipping velocity", idealIndustry: "Technology" },
  { role: "AI Engineer", department: "AI Research", baseSalary: 210000, impact: "Model performance & IP", idealIndustry: "Artificial Intelligence" },
  { role: "Cybersecurity Specialist", department: "Security", baseSalary: 175000, impact: "Breach prevention & client trust", idealIndustry: "Cybersecurity" },
  { role: "Trader", department: "Markets", baseSalary: 185000, impact: "Execution & liquidity", idealIndustry: "Investment Management" },
  { role: "Accountant", department: "Finance", baseSalary: 68000, impact: "Compliance & accurate books", idealIndustry: "all" },
  { role: "Marketing Lead", department: "Growth", baseSalary: 125000, impact: "Pipeline & brand demand", idealIndustry: "all" },
  { role: "Administrative Staff", department: "Operations", baseSalary: 48000, impact: "Office operations efficiency", idealIndustry: "all" },
];

export interface SocialEventDef {
  id: string;
  title: string;
  category: string;
  city: string;
  location: string;
  cost: number;
  durationHours: number;
  dressCode: string;
  minNetWorth: number;
  minReputation: number;
  minStage: number;
  repGain: number;
  contactChance: boolean;
  description: string;
  recurringEveryDays?: number;
}

export const SOCIAL_EVENTS: SocialEventDef[] = [
  { id: "ahmedabad-finance-meetup", title: "Ahmedabad Young Investors Saturday Circle", category: "Local Networking", city: "Ahmedabad", location: "Heritage Library Hall, Old City", cost: 0, durationHours: 3, dressCode: "Casual", minNetWorth: 0, minReputation: 0, minStage: 1, repGain: 2, contactChance: true, description: "Free community meet-up of retail investors, accountants and local entrepreneurs discussing earnings, mistakes and risk management.", recurringEveryDays: 14 },
  { id: "sg-highway-cafe-openmic", title: "Sabarmati Creatives & Founders Friday Evening", category: "Social Mixer", city: "Ahmedabad", location: "Riverfront Café Courtyard", cost: 850, durationHours: 3, dressCode: "Smart Casual", minNetWorth: 0, minReputation: 0, minStage: 1, repGain: 2, contactChance: true, description: "Low-pressure local gathering of designers, architects, writers and early builders. Simple conversations over coffee.", recurringEveryDays: 21 },
  { id: "giftcity-fintech-demo", title: "GIFT City Fintech & Capital Markets Demo Day", category: "Demo Day", city: "Gandhinagar", location: "GIFT City Convention Centre", cost: 4500, durationHours: 5, dressCode: "Business", minNetWorth: 300000, minReputation: 2, minStage: 1, repGain: 6, contactChance: true, description: "Fintech demos, brokerage product launches and seed-stage founders pitching to angel investors.", recurringEveryDays: 25 },
  { id: "mumbai-investor-conference", title: "Mumbai Wealth & Capital Markets Conclave", category: "Investor Conference", city: "Mumbai", location: "Bandra Kurla Complex", cost: 48000, durationHours: 8, dressCode: "Business", minNetWorth: 5000000, minReputation: 8, minStage: 2, repGain: 14, contactChance: true, description: "Portfolio managers, family offices and chief economists discuss valuations, rates and portfolio construction.", recurringEveryDays: 35 },
  { id: "bengaluru-ai-summit", title: "India AI & DeepTech Founders Summit", category: "Technology Conference", city: "Bengaluru", location: "Koramangala Tech Forum", cost: 36000, durationHours: 8, dressCode: "Smart Casual", minNetWorth: 2500000, minReputation: 5, minStage: 2, repGain: 12, contactChance: true, description: "Meet AI founders, GPU cloud providers and venture capitalists. Founders value genuine technical curiosity.", recurringEveryDays: 32 },
  { id: "luxury-watch-launch", title: "Private Haute Horlogerie & Couture Preview", category: "Luxury Launch", city: "Mumbai", location: "Altamount Road Private Salon", cost: 250000, durationHours: 4, dressCode: "Luxury", minNetWorth: 50000000, minReputation: 25, minStage: 3, repGain: 22, contactChance: true, description: "Champagne reception unveiling limited-edition Swiss watches and bespoke tailoring. Fashion brands love the exposure.", recurringEveryDays: 48 },
  { id: "charity-gala", title: "Healthcare Philanthropy Black-Tie Gala", category: "Charity Event", city: "Mumbai", location: "Taj Heritage Ballroom", cost: 850000, durationHours: 5, dressCode: "Formal", minNetWorth: 60000000, minReputation: 30, minStage: 3, repGain: 35, contactChance: true, description: "Black-tie fundraising dinner supporting paediatric healthcare. Guests notice grace and generosity more than brand logos.", recurringEveryDays: 60 },
  { id: "dubai-global-summit", title: "Global Technology & Investment Summit — Dubai", category: "Global Summit", city: "Dubai", location: "Museum of the Future Conference Wing", cost: 650000, durationHours: 12, dressCode: "Formal", minNetWorth: 300000000, minReputation: 60, minStage: 4, repGain: 60, contactChance: true, description: "Invite-only sovereign fund executives, global AI labs, family offices and technology CEOs meeting for three days in Dubai." },
  { id: "singapore-family-office", title: "Private Asia Family Office & Venture Council", category: "Exclusive Club", city: "Singapore", location: "Marina Bay Private Club (By Invitation)", cost: 950000, durationHours: 6, dressCode: "Business", minNetWorth: 700000000, minReputation: 120, minStage: 4, repGain: 75, contactChance: true, description: "Closed-door LP/GP discussions on venture capital, AI infrastructure and succession planning across Asia." },
  { id: "billionaires-ball", title: "Monaco-to-Manhattan Global Billionaire Yacht Gala", category: "Exclusive Global Event", city: "New York", location: "Private Superyacht anchored off Manhattan", cost: 8500000, durationHours: 10, dressCode: "Black Tie / Formal", minNetWorth: 2000000000, minReputation: 250, minStage: 5, repGain: 140, contactChance: true, description: "One of the world's most exclusive gatherings. Security is discreet, gowns and tuxedos are bespoke, conversations shape industries." },
];

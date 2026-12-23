export interface CharacterDef {
  id: string;
  name: string;
  age: number; // all adults 24+
  profession: string;
  company: string;
  category: "adult_romance_or_friendship" | "platonic_professional";
  romanceCapable: boolean; // explicit personal boundary/goal; never forced
  city: string;
  unlockStage: number;
  minReputation: number;
  avatar: string;
  accent: string;
  heightNote: string;
  appearance: string;
  personality: string[];
  interests: string[];
  values: string[]; // traits valued
  dealbreakers: string[]; // e.g. boastful, broken_promise, materialistic, flaking
  wealthAffinity: number; // 0..0.25 — how much wealth matters vs personality
  lifestyle: string;
  familyBackground: string;
  financialBackground: string;
  goals: string;
  relationshipGoal: string;
  socialCircle: string;
  history: string;
  schedule: { label: string; startHour: number; endHour: number; days: string };
  introMessage: string; // context-appropriate first contact when unlocked or met
  milestoneMessages: { trigger: string; text: string }[];
  likesGiftCategories: string[];
  idealDateTags: string[];
}

export const CHARACTERS: CharacterDef[] = [
  {
    id: "kavita", name: "Kavita Rao", age: 30, profession: "Architect", company: "Studio Courtyard Architects",
    category: "adult_romance_or_friendship", romanceCapable: true, city: "Ahmedabad", unlockStage: 1, minReputation: 0,
    avatar: "/portraits/npc-05.jpg", accent: "#f59e0b",
    heightNote: "Warm smile, linen kurtas and vintage cameras",
    appearance: "Expressive brown eyes, shoulder-length dark wavy hair, usually in earthy linen tones, carrying a sketchbook and rangefinder camera.",
    personality: ["Observant", "Witty", "Grounded", "Empathetic"],
    interests: ["Architecture walks", "Analog photography", "Indie cafés", "Old city heritage", "Sketching"],
    values: ["curiosity", "honesty", "kindness", "creativity"], dealbreakers: ["materialistic", "boastful", "flaking"],
    wealthAffinity: 0.03,
    lifestyle: "Lives in a sunlit flat above a Navrangpura bookshop. Rides a vintage scooter, sketches at Sabarmati Riverfront on Sunday mornings.",
    familyBackground: "Mother is a Gujarati schoolteacher, father restores wooden furniture. Grew up around books, crafts and polite debates.",
    financialBackground: "Comfortable middle-class income from client projects; values financial independence, not flashy spending.",
    goals: "Restore and document 50 heritage pol houses of old Ahmedabad through her non-profit design studio.",
    relationshipGoal: "Wants genuine companionship with someone curious about life — money means little if conversation feels fake.",
    socialCircle: "Artists, heritage conservationists, photographers and small business owners in Navrangpura and Khadia.",
    history: "Had a long-distance relationship in her mid-20s that ended over mismatched priorities. Cautious about people who overpromise.",
    schedule: { label: "Studio work & site visits", startHour: 9, endHour: 18, days: "Mon–Sat" },
    introMessage: "Hey! I noticed your photography post from Sabarmati. That light on the riverfront looks lovely — where exactly was that picture taken?",
    milestoneMessages: [
      { trigger: "networth-10l", text: "Heard from common friends you're doing really well in trading. Proud of you — just promise me you still take breaks by the river!" },
      { trigger: "big-loss", text: "Saw your quiet post today. Money ups and downs are stressful — want to walk around old Khadia with no market talk? My treat for coffee." },
    ],
    likesGiftCategories: ["Bag"], idealDateTags: ["coffee", "art", "walk", "simple"],
  },
  {
    id: "ananya", name: "Ananya Iyer", age: 27, profession: "Software Engineer", company: "KernelCraft Systems",
    category: "adult_romance_or_friendship", romanceCapable: true, city: "Ahmedabad", unlockStage: 1, minReputation: 0,
    avatar: "/portraits/npc-01.jpg", accent: "#38bdf8",
    heightNote: "Minimalist navy blazer, bright curious eyes",
    appearance: "Straight dark hair tucked behind ear, neat blazers over plain tees, silver-rimmed glasses she only uses for coding.",
    personality: ["Thoughtful", "Dry humour", "Analytical", "Loyal"],
    interests: ["Open-source coding", "Street photography", "Filter coffee", "Sci-fi novels", "Trekking"],
    values: ["curiosity", "intellect", "honesty", "reliability"], dealbreakers: ["flaking", "boastful"],
    wealthAffinity: 0.06,
    lifestyle: "Lives near Prahladnagar tech corridor. Weekend treks around Polo Forest, Wednesday hack-night regular.",
    familyBackground: "Parents are engineers in Coimbatore. Encourages her independence without pressuring her about marriage.",
    financialBackground: "Solid salaried tech professional investing small SIPs in index funds; unimpressed by leverage bravado.",
    goals: "Build a developer tool company solving data-pipeline reliability for small engineering teams.",
    relationshipGoal: "Values a partner she can build ideas with; open to friendship first or romance if trust develops naturally.",
    socialCircle: "Software engineers, open-source maintainers and indie hackers.",
    history: "Prefers slow trust. Once dated someone who constantly namedropped net worths and found it exhausting.",
    schedule: { label: "Engineering sprints", startHour: 10, endHour: 19, days: "Mon–Fri" },
    introMessage: "Hey, saw your post about starting to track markets from Ahmedabad. Curious — are you more into fundamentals or trying to automate the research with code?",
    milestoneMessages: [
      { trigger: "ai-lab-2", text: "You set up a real GPU workstation?! Okay that's genuinely cool. What model architecture are you experimenting with?" },
      { trigger: "stage-3", text: "Congrats on reaching Professional Investor. Reminder: being good at capital allocation doesn't mean you can skip sleep forever 😄" },
    ],
    likesGiftCategories: ["Sneakers", "Shirt"], idealDateTags: ["coffee", "tech", "concert", "simple"],
  },
  {
    id: "meera", name: "Meera Krishnan", age: 29, profession: "Investment Analyst", company: "Sankhya Equity Research (simulated)",
    category: "adult_romance_or_friendship", romanceCapable: true, city: "Ahmedabad", unlockStage: 1, minReputation: 2,
    avatar: "/portraits/npc-03.jpg", accent: "#a78bfa",
    heightNote: "Crisp glasses, tailored suits, calm expression",
    appearance: "Neat shoulder-length hair, framed glasses, understated blazers and fountain-pen notebooks.",
    personality: ["Sharp", "Cautious", "Dry wit", "Principled"],
    interests: ["Macroeconomics", "Chess", "Classical jazz", "Reading 10-Ks", "Badminton"],
    values: ["intellect", "discipline", "honesty", "risk-awareness"], dealbreakers: ["boastful", "reckless", "insider-tips"],
    wealthAffinity: 0.05,
    lifestyle: "Lives in a quiet Navrangpura apartment with a home chess set and a shelf full of annotated annual reports.",
    familyBackground: "Father was a bank manager in Chennai; raised to respect steady saving and scepticism.",
    financialBackground: "Financially disciplined professional with diversified index and bond holdings; never trades on tips.",
    goals: "Publish an independent valuation research letter known for integrity and institutional-grade models.",
    relationshipGoal: "Needs intellectual respect and emotional steadiness. Gambling behaviour is a hard turn-off.",
    socialCircle: "Chartered accountants, equity analysts, economists and chess club regulars.",
    history: "Keeps work and dating separate unless someone shows consistent character outside markets.",
    schedule: { label: "Earnings season research", startHour: 8, endHour: 20, days: "Mon–Fri" },
    introMessage: "Hi, we crossed paths at the investor meetup. Your question about valuation discipline stood out. Would you like to exchange notes over coffee sometime?",
    milestoneMessages: [
      { trigger: "stage-3", text: "Saw your portfolio milestone mentioned in the newsletter. Impressive compounding. How are you managing concentration risk?" },
      { trigger: "crash", text: "Volatile sessions like today expose risk systems, not IQ. Hope your position sizing kept you calm." },
    ],
    likesGiftCategories: ["Watch"], idealDateTags: ["coffee", "business", "art"],
  },
  {
    id: "isabella", name: "Isabella Mehta", age: 31, profession: "Technology CEO", company: "LumenStack AI (fictional company)",
    category: "adult_romance_or_friendship", romanceCapable: true, city: "Mumbai", unlockStage: 3, minReputation: 8,
    avatar: "/portraits/npc-02.jpg", accent: "#e879f9",
    heightNote: "Commanding presence, tailored power suits, warm when relaxed",
    appearance: "Polished dark shoulder-length hair, impeccably cut tailored jackets, confident direct eye contact, minimal gold jewellery.",
    personality: ["Confident", "Ambitious", "Strategic", "Playfully sarcastic", "Private"],
    interests: ["AI research", "Product strategy", "International travel", "Fine dining", "Contemporary architecture", "Classical piano"],
    values: ["ambition", "intellect", "honesty", "discretion"], dealbreakers: ["materialistic", "boastful", "jealous"],
    wealthAffinity: 0.08,
    lifestyle: "Owns a luxury apartment in Worli, drives a German executive sedan and travels monthly between Mumbai, Singapore and San Francisco.",
    familyBackground: "Father was a textile exporter, mother an economist. Supportive but fiercely independent about carving her own name.",
    financialBackground: "Self-made high-earning founder with significant equity in LumenStack AI. Money is already hers — she looks for substance.",
    goals: "Take LumenStack AI from India's leading manufacturing planning platform to a global category leader.",
    relationshipGoal: "Wants an equal she respects intellectually who isn't intimidated by her ambition or scheduling travel.",
    socialCircle: "Founders, deep-tech investors, global executives and designers.",
    history: "Dated within the startup circuit; dislikes investors who confuse deal access with personal intimacy.",
    schedule: { label: "CEO board meetings & travel", startHour: 9, endHour: 21, days: "Mon–Sat" },
    introMessage: "Hello! I'm Isabella — founder of LumenStack AI. I've noticed your research posts and recent investment activity. I'm hosting a small dinner for people thinking seriously about enterprise AI. Would you like to join and talk shop? No pitches, just sharp conversation.",
    milestoneMessages: [
      { trigger: "invested-lumenstack", text: "I wanted to thank you personally for backing LumenStack. Your investment gives us room to accelerate the Munich and Singapore expansions. I'd love to host you at our headquarters for a private strategy session — and perhaps dinner afterwards, if you're free?" },
      { trigger: "stage-5", text: "₹100 crore net worth. From that tiny room in Ahmedabad to this. I remember how seriously you took risk even before anyone knew your name. Dinner to celebrate?" },
    ],
    likesGiftCategories: ["Watch", "Bag"], idealDateTags: ["dinner", "business", "luxury-dinner", "travel"],
  },
  {
    id: "riya", name: "Riya Kapoor", age: 25, profession: "Fashion Model", company: "Independent / Atelier Muslin Studio",
    category: "adult_romance_or_friendship", romanceCapable: true, city: "Mumbai", unlockStage: 2, minReputation: 4,
    avatar: "/portraits/npc-04.jpg", accent: "#fb7185",
    heightNote: "Editorial poise, bright laugh off-camera",
    appearance: "Sculpted features, long dark hair often styled in loose waves, eclectic vintage jackets paired with designer boots.",
    personality: ["Creative", "Warm", "Self-deprecating", "Spontaneous"],
    interests: ["Sustainable fashion", "Vintage markets", "Live indie music", "Dance workshops", "Street food"],
    values: ["creativity", "kindness", "playfulness", "authenticity"], dealbreakers: ["materialistic", "jealous", "boastful"],
    wealthAffinity: 0.04,
    lifestyle: "Splits time between Bandra apartments and shoots in Jaipur, Milan and Goa. Cares more about good music than VIP tables.",
    familyBackground: "Raised in Jaipur by an art-restorer mother and film-editor father; unconventional, artistic household.",
    financialBackground: "Irregular modelling income that she budgets carefully; launching a small sustainable clothing label.",
    goals: "Launch an ethical slow-fashion label that employs traditional Indian handloom weavers at fair wages.",
    relationshipGoal: "Drawn to humour, creativity and kindness. Uncomfortable when treated like a trophy.",
    socialCircle: "Designers, photographers, musicians and theatre actors in Bandra.",
    history: "Very cautious about people who treat her career as decoration on their own success.",
    schedule: { label: "Photoshoots & fittings", startHour: 10, endHour: 19, days: "Variable (Tue–Sun)" },
    introMessage: "Hey! Saw your photo from the city lights. Is photography your hobby or your secret second career? Also, are you into thrift markets or shiny malls? This is a serious personality test 😄",
    milestoneMessages: [
      { trigger: "luxury-property", text: "That penthouse view is insane, not gonna lie! Save a sunset coffee spot for me sometime — and tell me if you actually relax there or still check charts." },
    ],
    likesGiftCategories: ["Sunglasses", "Bag"], idealDateTags: ["concert", "shopping", "art", "walk"],
  },
  {
    id: "neha", name: "Dr. Neha Kulkarni", age: 33, profession: "Doctor (Cardiologist)", company: "Riverfront Heart Institute",
    category: "adult_romance_or_friendship", romanceCapable: true, city: "Ahmedabad", unlockStage: 1, minReputation: 3,
    avatar: "/portraits/npc-06.jpg", accent: "#2dd4bf",
    heightNote: "Calm poise, kind smile, crisp teal blouse",
    appearance: "Dark hair neatly tied back, composed posture, minimal jewellery, reassuring attentive gaze.",
    personality: ["Compassionate", "Busy", "Direct", "Dry sense of humour"],
    interests: ["Marathon running", "Classical music", "Medical research", "Home-cooked Gujarati food", "Trekking"],
    values: ["kindness", "presence", "honesty", "humility"], dealbreakers: ["flaking", "boastful", "materialistic"],
    wealthAffinity: 0.02,
    lifestyle: "Lives in a quiet satellite-town apartment near the hospital. Runs 10 km along the Sabarmati at dawn.",
    familyBackground: "Parents are government doctors in Pune. Believes service and empathy matter more than status.",
    financialBackground: "Well-paid specialist who donates to free-clinic camps and avoids speculative leverage.",
    goals: "Establish a rural cardiac screening programme across Gujarat's district hospitals.",
    relationshipGoal: "Wants someone who respects her demanding vocation and shows up on time for small simple moments.",
    socialCircle: "Doctors, public-health volunteers and running club friends.",
    history: "Previous relationship suffered when her partner resented night shifts and emergency calls.",
    schedule: { label: "Hospital OPD and surgeries", startHour: 8, endHour: 19, days: "Mon–Sat (occasional Sundays)" },
    introMessage: "Hi! Meera shared your name after the health & wealth community panel. You mentioned wanting to build long-term discipline — your resting heart rate thanks you already 😉 Do you actually sleep properly during market weeks?",
    milestoneMessages: [
      { trigger: "high-stress", text: "You haven't taken a proper rest day in weeks. Money can compound later; arteries don't forgive forever. Walk by the river tonight, doctor's orders." },
    ],
    likesGiftCategories: [], idealDateTags: ["coffee", "walk", "simple", "concert"],
  },
  {
    id: "zoya", name: "Zoya Khan", age: 34, profession: "Investment Banker", company: "Meridian Capital Advisors (fictional)",
    category: "adult_romance_or_friendship", romanceCapable: true, city: "Mumbai", unlockStage: 3, minReputation: 12,
    avatar: "/portraits/npc-07.jpg", accent: "#60a5fa",
    heightNote: "Sculpted tailoring, composed gaze",
    appearance: "Sharp shoulder-length haircut, deep navy or charcoal structured suits, understated heels.",
    personality: ["Decisive", "Composed", "Ambitious", "Observant"],
    interests: ["M&A strategy", "Contemporary theatre", "Single-origin coffee", "Sailing", "Non-fiction biographies"],
    values: ["discipline", "intellect", "reliability", "directness"], dealbreakers: ["reckless", "jealous", "flaking"],
    wealthAffinity: 0.06,
    lifestyle: "Lives in a high-floor Cuffe Parade apartment overlooking the harbour. Sails on weekends when closing deals.",
    familyBackground: "Graduated from a top Delhi economics college on merit; built career through punishing analyst years.",
    financialBackground: "Very high compensation and strong personal savings discipline. Expects a partner with direction, not necessarily her salary.",
    goals: "Build Meridian Capital into India's most respected mid-market advisory house.",
    relationshipGoal: "Values clear communication and integrity. Appreciates ambition but dislikes gambling addiction disguised as trading.",
    socialCircle: "Investment bankers, PE partners, senior lawyers and corporate executives.",
    history: "Has declined wealthy suitors who could only talk about their cars.",
    schedule: { label: "Deals, pitchbooks & client meetings", startHour: 9, endHour: 22, days: "Mon–Sat" },
    introMessage: "Good to connect. I noticed your position sizing discipline in that market discussion — most people talk about returns, few talk about survival. Would you be up for dinner at a quiet place in BKC to talk markets and life?",
    milestoneMessages: [
      { trigger: "company-registered", text: "Congratulations on incorporating. Registration is step one — governance and capital discipline are what keep you alive." },
    ],
    likesGiftCategories: ["Watch"], idealDateTags: ["dinner", "business", "luxury-dinner"],
  },
  {
    id: "aisha", name: "Aisha Siddiqui", age: 28, profession: "Artist & Curator", company: "Karkhana Contemporary Gallery",
    category: "adult_romance_or_friendship", romanceCapable: true, city: "Ahmedabad", unlockStage: 1, minReputation: 1,
    avatar: "/portraits/npc-08.jpg", accent: "#c084fc",
    heightNote: "Expressive eyes, hand-painted scarves",
    appearance: "Curly dark hair, oversized linen shirts, ink-stained sketchbook covers, silver oxidised earrings.",
    personality: ["Intuitive", "Playful", "Deeply curious", "Honest to a fault"],
    interests: ["Contemporary painting", "Poetry readings", "Old Ahmedabad pols", "Indie cinema", "Pottery"],
    values: ["authenticity", "creativity", "kindness", "curiosity"], dealbreakers: ["materialistic", "boastful"],
    wealthAffinity: 0.01,
    lifestyle: "Lives above her studio in old Ahmedabad's Khadia quarter surrounded by canvases and plants.",
    familyBackground: "Close-knit family of Urdu poets and schoolteachers from Bhopal; encourages creative independence.",
    financialBackground: "Variable income from commissions and gallery stipends; rich in art, deliberately frugal in lifestyle.",
    goals: "Curate an international biennale spotlighting lesser-known folk and tribal contemporary artists.",
    relationshipGoal: "Open to love, not in a hurry. Needs someone who does not measure experiences by their price tag.",
    socialCircle: "Painters, curators, poets, independent filmmakers and craftspeople.",
    history: "Once found an extravagant gift uncomfortable when the person barely asked what she loved.",
    schedule: { label: "Studio hours & exhibitions", startHour: 11, endHour: 20, days: "Tue–Sun" },
    introMessage: "Kavita showed me your riverfront photo — I liked how you framed the shadows rather than the buildings. That's rarer. Are you drawn to photography when travelling or around home?",
    milestoneMessages: [
      { trigger: "art-patron", text: "You came to the small gallery opening and actually stayed to ask the artists questions — thank you. Most people just pose for photos." },
    ],
    likesGiftCategories: [], idealDateTags: ["art", "walk", "coffee", "simple"],
  },
  {
    id: "valentina", name: "Valentina Rossi", age: 32, profession: "Luxury Corporate Executive", company: "Maison Meridian Hospitality Group",
    category: "adult_romance_or_friendship", romanceCapable: true, city: "Dubai", unlockStage: 3, minReputation: 20,
    avatar: "/portraits/npc-09.jpg", accent: "#fbbf24",
    heightNote: "Polished Italian elegance, poised confidence",
    appearance: "Dark espresso hair, tailored cream and black ensembles, silk scarves and sculptural earrings.",
    personality: ["Sophisticated", "Witty", "Direct", "Selective"],
    interests: ["Modern architecture", "Italian cinema", "Yacht design", "Wine regions", "Mediterranean sailing"],
    values: ["culture", "ambition", "discretion", "honesty"], dealbreakers: ["boastful", "jealous"],
    wealthAffinity: 0.14,
    lifestyle: "Lives in a serviced residence in Dubai Marina and oversees flagship hotel openings across Singapore, Milan and Monaco.",
    familyBackground: "Italian-Milanese family with boutique hospitality heritage; financially independent since her late twenties.",
    financialBackground: "Executive compensation plus inherited real estate. Impressed by vision, not by how loudly luxury is flaunted.",
    goals: "Lead a global collection of architecturally significant boutique hotels.",
    relationshipGoal: "Enjoys exceptional experiences with someone genuinely curious about art, culture and places.",
    socialCircle: "Architects, hoteliers, art collectors, diplomats and global executives.",
    history: "Surrounded by status-seeking circles, so she tests sincerity through low-key shared moments.",
    schedule: { label: "Hotel operations & travel", startHour: 9, endHour: 20, days: "Rotating international schedule" },
    introMessage: "Buonasera — we were introduced at the investor reception. You were surprisingly modest about your investments. I am hosting a small architectural dinner in Dubai next week; I'd be delighted if you came.",
    milestoneMessages: [
      { trigger: "villa", text: "The pool architecture at your villa is gorgeous. Next time I am in town, I'd love to see how you chose the stone and lighting." },
    ],
    likesGiftCategories: ["Sunglasses", "Bag"], idealDateTags: ["luxury-dinner", "travel", "yacht", "shopping"],
  },
  {
    id: "hannah", name: "Hannah Brooks", age: 29, profession: "Cybersecurity Entrepreneur", company: "NorthLock Labs (fictional)",
    category: "adult_romance_or_friendship", romanceCapable: true, city: "London", unlockStage: 3, minReputation: 18,
    avatar: "/portraits/npc-10.jpg", accent: "#34d399",
    heightNote: "Relaxed smart-casual layers, sharp observant gaze",
    appearance: "Dark hair in a loose low bun, structured casual jackets, straight-talking smile.",
    personality: ["Analytical", "Private", "Sardonic", "Deeply loyal once trust is earned"],
    interests: ["Cryptography history", "Capture-the-flag security contests", "Jazz vinyl", "Hiking Lake District", "Woodworking"],
    values: ["reliability", "intellect", "honesty", "discretion"], dealbreakers: ["boastful", "flaking", "reckless"],
    wealthAffinity: 0.02,
    lifestyle: "Lives in a converted Shoreditch warehouse loft with server racks she also uses as bookshelves.",
    familyBackground: "Parents are university lecturers in Bristol; curious, irreverent family dinners.",
    financialBackground: "Founder salary modest relative to company equity; owns seed investments in two security startups.",
    goals: "Make zero-trust identity protection accessible to small hospitals and schools worldwide.",
    relationshipGoal: "Slow-burn trust. Needs someone who keeps private matters private and does what they say.",
    socialCircle: "Security researchers, hardware tinkerers, indie founders and jazz club regulars.",
    history: "Keeps her dating life deliberately offline; values discretion over public flexing.",
    schedule: { label: "Security research & customer incidents", startHour: 10, endHour: 19, days: "Mon–Fri (on-call rotations)" },
    introMessage: "Hi. You came up in conversation after the fintech security panel. I appreciated that you didn't try to sell me anything in the first five minutes. Fancy coffee and a nerdy debate next week?",
    milestoneMessages: [
      { trigger: "ai-lab-3", text: "A real multi-GPU lab? Nice. Just please tell me you've air-gapped or isolated your trading research network from the rest of your home Wi-Fi." },
    ],
    likesGiftCategories: ["Sneakers"], idealDateTags: ["coffee", "tech", "art"],
  },
  {
    id: "elena", name: "Elena Petrova", age: 30, profession: "Climate-Tech Entrepreneur", company: "ReVolt Materials",
    category: "platonic_professional", romanceCapable: false, city: "Singapore", unlockStage: 3, minReputation: 12,
    avatar: "/portraits/npc-11.jpg", accent: "#4ade80",
    heightNote: "Outdoorsy calm, understated eco-tailored jackets",
    appearance: "Light brown hair tied simply, practical tailored jackets, solar-design lapel pin.",
    personality: ["Pragmatic", "Idealistic", "Collaborative", "Clear on boundaries"],
    interests: ["Battery chemistry", "Regenerative agriculture", "Cycling", "Policy economics", "Marine conservation"],
    values: ["integrity", "intellect", "long-term-vision"], dealbreakers: ["greenwashing"],
    wealthAffinity: 0.0,
    lifestyle: "Travels between Singapore, Jakarta and Bengaluru visiting pilot recycling and battery-materials plants.",
    familyBackground: "Grew up in Eastern Europe, moved to Singapore for university on scholarship.",
    financialBackground: "Puts most personal capital into climate ventures and index funds.",
    goals: "Scale low-carbon battery recycling infrastructure across South and Southeast Asia.",
    relationshipGoal: "Explicitly prefers professional collaboration and friendship with business peers; not seeking romantic connections with investors.",
    socialCircle: "Climate scientists, impact investors, industrial engineers and policy researchers.",
    history: "Has navigated awkward investor crushes and is clear and kind about professional boundaries.",
    schedule: { label: "Factory pilots & investor diligence", startHour: 8, endHour: 18, days: "Mon–Fri" },
    introMessage: "Hi! Great meeting you at the sustainability roundtable. Always glad to meet investors who read technical diligence properly. Let's stay connected — I'd value your perspective as a potential syndicate partner on climate tech.",
    milestoneMessages: [
      { trigger: "stage-4", text: "Congratulations on building an institutional-level group. Our team would love to invite you to tour our pilot materials facility when you're in Singapore." },
    ],
    likesGiftCategories: [], idealDateTags: ["business", "tech"],
  },
  {
    id: "farah", name: "Farah Al Mansoori", age: 35, profession: "Venture Capital Partner", company: "Dune Horizon Ventures (fictional)",
    category: "platonic_professional", romanceCapable: false, city: "Dubai", unlockStage: 3, minReputation: 35,
    avatar: "/portraits/npc-12.jpg", accent: "#a7f3d0",
    heightNote: "Graceful, composed, crisp emerald blazer over abaya-style tailoring",
    appearance: "Elegant hijab framing a calm confident face, immaculate tailoring and minimal pearl jewellery.",
    personality: ["Wise", "Measured", "High standards", "Mentoring"],
    interests: ["Emerging-market fintech", "Museum collecting", "Arabic calligraphy", "Macro policy", "Horse riding"],
    values: ["ethics", "long-term-vision", "discipline", "humility"], dealbreakers: ["ethics-breach", "hype"],
    wealthAffinity: 0.0,
    lifestyle: "Based in Dubai International Financial Centre, frequently in London and Riyadh for fund meetings.",
    familyBackground: "Prominent Emirati business family; built her own venture track record independently.",
    financialBackground: "Manages institutional capital alongside personal holdings diversified across real assets and equities.",
    goals: "Back the next generation of credible deep-tech founders bridging South Asia and the Gulf.",
    relationshipGoal: "Strictly professional mentor and investor relationship; maintains a firm policy never to mix romantic and fund capital relationships.",
    socialCircle: "Sovereign fund allocators, family offices, academic researchers and regional founders.",
    history: "Known for mentoring founders with candour and zero tolerance for financial misrepresentation.",
    schedule: { label: "IC meetings & LP reviews", startHour: 9, endHour: 18, days: "Mon–Fri" },
    introMessage: "Assalamu alaikum, and congratulations on the research note circulating in our circle. At Dune Horizon we back disciplined operators for the long term. If you're ever in DIFC, I'd be glad to walk you through how institutional diligence works.",
    milestoneMessages: [
      { trigger: "exit", text: "Well structured exit. Institutional capital respects founders and investors who know how to return cash, not just chase paper valuations." },
    ],
    likesGiftCategories: [], idealDateTags: ["business"],
  },
];

export const CHARACTER_MAP: Record<string, CharacterDef> = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));

export interface DateActivityDef {
  id: string;
  name: string;
  tag: string;
  category: "simple" | "standard" | "premium" | "luxury";
  cost: number;
  hours: number;
  affection: number;
  trust: number;
  respect: number;
  dressCode: string;
  location: string;
  minStage: number;
  requiresCity?: string;
  requiresUpgrade?: string;
  desc: string;
}

export const DATE_ACTIVITIES: DateActivityDef[] = [
  { id: "coffee-walk", name: "Riverfront Coffee & Evening Walk", tag: "coffee", category: "simple", cost: 380, hours: 2, affection: 5, trust: 4, respect: 3, dressCode: "Casual", location: "Sabarmati Riverfront Café", minStage: 1, desc: "Simple, unhurried conversation by the river. Ideal early on — authentic beats expensive." },
  { id: "old-city-food", name: "Heritage Pol Walk & Street Food", tag: "walk", category: "simple", cost: 650, hours: 3, affection: 6, trust: 4, respect: 2, dressCode: "Casual", location: "Old City Khadia & Pols, Ahmedabad", minStage: 2, desc: "Share khaman, fafda and stories among 500-year-old pol lanes." },
  { id: "art-gallery", name: "Contemporary Art Gallery Visit", tag: "art", category: "simple", cost: 1200, hours: 3, affection: 5, trust: 3, respect: 4, dressCode: "Smart Casual", location: "City Contemporary Art Space", minStage: 2, desc: "Walk through exhibitions and talk honestly about what moves you." },
  { id: "bookstore-coffee", name: "Bookstore Browse & Specialty Coffee", tag: "coffee", category: "simple", cost: 900, hours: 2, affection: 4, trust: 4, respect: 4, dressCode: "Casual", location: "Crossword Lane Café, Navrangpura", minStage: 1, desc: "Trade book recommendations and quiet conversation." },
  { id: "cafe-dinner", name: "Neighbourhood Bistro Dinner", tag: "dinner", category: "standard", cost: 4200, hours: 3, affection: 6, trust: 4, respect: 3, dressCode: "Smart Casual", location: "Warm local bistro", minStage: 2, desc: "A lovely candlelit dinner at a thoughtful independent restaurant." },
  { id: "tech-meetup-together", name: "Tech Talk & Late-Night Filter Coffee", tag: "tech", category: "standard", cost: 1800, hours: 4, affection: 6, trust: 5, respect: 6, dressCode: "Smart Casual", location: "Tech Park Auditorium", minStage: 2, desc: "Nerdy shared curiosity — for minds that light up on ideas." },
  { id: "indie-concert", name: "Live Indie Music Concert", tag: "concert", category: "standard", cost: 12000, hours: 4, affection: 8, trust: 3, respect: 3, dressCode: "Casual", location: "City Amphitheatre", minStage: 2, desc: "Sing along badly together at an intimate open-air show." },
  { id: "fine-dining", name: "Tasting Menu at Acclaimed Restaurant", tag: "dinner", category: "premium", cost: 28000, hours: 3, affection: 7, trust: 3, respect: 4, dressCode: "Business", location: "Fine-dining chef's counter", minStage: 3, desc: "Seven-course modern Indian tasting menu with impeccable service." },
  { id: "luxury-dinner", name: "Skyline Rooftop Fine-Dining Evening", tag: "luxury-dinner", category: "luxury", cost: 145000, hours: 4, affection: 8, trust: 2, respect: 4, dressCode: "Formal", location: "Five-star rooftop restaurant", minStage: 3, desc: "Breathtaking city views and exceptional cuisine. Still judged by how you treat people." },
  { id: "designer-shopping", name: "Designer Shopping & Styling Afternoon", tag: "shopping", category: "luxury", cost: 450000, hours: 4, affection: 8, trust: 1, respect: 2, dressCode: "Smart Casual", location: "Luxury Mall Boutiques", minStage: 3, desc: "Fun for someone who loves fashion — some characters may see lavish gifts as impersonal." },
  { id: "private-cinema", name: "Private Screening Cinema Experience", tag: "luxury", category: "luxury", cost: 180000, hours: 4, affection: 8, trust: 4, respect: 3, dressCode: "Smart Casual", location: "Private Screening Suite", minStage: 4, desc: "Your own cinema lounge, favourite films and chef-prepared snacks." },
  { id: "goa-weekend", name: "Goa Coastal Weekend Escape", tag: "travel", category: "premium", cost: 185000, hours: 36, affection: 14, trust: 10, respect: 6, dressCode: "Smart Casual", location: "Boutique Coastal Resort, Goa", minStage: 3, desc: "Two slow days by the sea, beach shacks and sunset talks. Deepens shared memories." },
  { id: "luxury-resort-holiday", name: "Maldives Overwater Villa Holiday", tag: "travel", category: "luxury", cost: 4800000, hours: 72, affection: 18, trust: 14, respect: 8, dressCode: "Luxury", location: "Private Island Resort, Maldives", minStage: 4, desc: "Three unforgettable days in a secluded overwater villa. Requires an established bond to feel natural." },
  { id: "penthouse-date", name: "Home-Cooked Dinner on Your Penthouse Terrace", tag: "luxury-dinner", category: "premium", cost: 32000, hours: 4, affection: 11, trust: 8, respect: 7, dressCode: "Formal", location: "Your private penthouse terrace", minStage: 4, requiresUpgrade: "home-luxury", desc: "Personal and intimate in your own beautiful home. Only when she feels truly comfortable with you." },
  { id: "private-yacht", name: "Private Sunset Yacht Experience", tag: "yacht", category: "luxury", cost: 3200000, hours: 6, affection: 14, trust: 5, respect: 6, dressCode: "Luxury", location: "Private Yacht Charter, Arabian Sea", minStage: 4, desc: "Charter a crewed yacht for golden-hour sailing and dinner on deck." },
];

export const DATE_MAP: Record<string, DateActivityDef> = Object.fromEntries(DATE_ACTIVITIES.map((d) => [d.id, d]));

export const STAGE_LABELS = [
  "Stranger",
  "First Conversation",
  "Acquaintance",
  "Friendship",
  "Dating",
  "Romantic Relationship",
  "Serious Relationship",
  "Engagement",
  "Marriage",
];

export const DIALOGUE_OPTIONS = [
  {
    id: "curious",
    label: "Ask about their work, dreams and what's exciting them lately",
    style: "curiosity",
    traits: { curiosity: 3, intellect: 2, kindness: 1 },
  },
  {
    id: "thoughtful",
    label: "Share a personal story honestly and remember a detail they told you",
    style: "warmth",
    traits: { honesty: 3, kindness: 3, authenticity: 2 },
  },
  {
    id: "witty",
    label: "Make a playful joke and invite a light-hearted debate",
    style: "humour",
    traits: { playfulness: 3, curiosity: 2, culture: 1 },
  },
  {
    id: "business",
    label: "Discuss market trends, startups and long-term business ideas",
    style: "business",
    traits: { intellect: 3, ambition: 2, "long-term-vision": 2 },
  },
  {
    id: "boastful",
    label: "Talk about your bank balance, luxury plans and how you are richer than most",
    style: "boast",
    traits: { boastful: 4, materialistic: 2 },
  },
];

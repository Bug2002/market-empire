import type { GameState, Candle, Position, PendingOrder, AssetType, EarningsReport } from "../types";
import {
  COMPANIES,
  COMPANY_MAP,
  CRYPTOS,
  COINS,
  isForex,
  CRYPTO_MAP,
  MACRO_NEWS_TEMPLATES,
  COMPANY_NEWS_POS,
  COMPANY_NEWS_NEG,
  MARKET_HOLIDAYS,
} from "../data/market";
import {
  estimateOrderCharges,
  formatINR,
  formatNative,
  formatPct,
  fxToInr,
  getDateString,
  getDayOfWeek,
  getGameDate,
  getPositionKey,
  getQuoteInr,
  getQuoteNative,
  getSessionInfo,
  computeNetWorth,
  START_DATE_UTC,
} from "../utils";
import { signalDrift } from "./signals";
import { addCalendarItem, addMessageToThread, addThreadChoices, pushNotification, rand, randNormal, uid } from "./core";

function mkRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    let t = (s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mkNormal(r: () => number) {
  return () => {
    const u1 = Math.max(1e-9, r());
    const u2 = r();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };
}

export function buildInitialMarkets() {
  const r = mkRng(904211);
  const n = mkNormal(r);
  const stocks: GameState["stocks"] = {};
  COMPANIES.forEach((def, idx) => {
    const days = 130;
    const closes: number[] = [];
    let p = def.price0 * (0.82 + r() * 0.32);
    const dailyDrift = Math.log(def.price0 / p) / days;
    for (let i = 0; i < days; i++) {
      const shock = r() < 0.018 ? (r() - 0.45) * def.vol * 14 : 0;
      p = Math.max(def.price0 * 0.25, p * Math.exp(dailyDrift + n() * def.vol * 0.9 + shock));
      closes.push(p);
    }
    // gentle normalisation so today sits near reference simulated anchor without making history synthetic
    const scale = def.price0 / closes[closes.length - 1];
    const history: Candle[] = [];
    let prev = closes[0] * scale;
    for (let i = 0; i < days; i++) {
      const c = i === days - 1 ? def.price0 : closes[i] * scale;
      const o = prev * (1 + (closes[i] / (closes[Math.max(0, i - 1)] || closes[i]) - 1) * 0.45);
      const hi = Math.max(o, c) * (1 + r() * def.vol * 0.65);
      const lo = Math.min(o, c) * (1 - r() * def.vol * 0.65);
      const volBase = (def.sharesM * 1e6) / 260;
      const volume = Math.round(volBase * (0.45 + r() * 1.2) * (1 + Math.abs(c / o - 1) * 40));
      history.push({ t: START_DATE_UTC / 60000 - (days - 1 - i) * 1440, o: roundP(o), h: roundP(hi), l: roundP(lo), c: roundP(c), v: volume });
      prev = c;
    }
    const intraday: Candle[] = [{ t: 1440 + 495, o: def.price0, h: def.price0 * 1.001, l: def.price0 * 0.999, c: def.price0, v: Math.round(def.sharesM * 600) }];
    const earningsOffset = 8 + ((idx * 11) % 68);
    stocks[def.symbol] = {
      symbol: def.symbol,
      price: def.price0,
      prevClose: history[history.length - 2].c,
      open: def.price0,
      dayHigh: def.price0,
      dayLow: def.price0,
      volume: intraday[0].v,
      pe: def.pe0,
      sentiment: 0,
      impulse: 0,
      orderFlow: 0,
      revenueGrowth: def.growth + (r() - 0.5) * 0.08,
      profitGrowth: def.growth * 1.15 + (r() - 0.5) * 0.12,
      nextEarningsDay: earningsOffset,
      lastDividendDay: 0,
      history,
      intraday,
    };
  });

  const cryptos: GameState["cryptos"] = {};
  CRYPTOS.forEach((def, idx) => {
    const days = 150;
    let p = def.price0Inr * (def.kind === "FOREX" ? 0.97 + r() * 0.04 : 0.68 + r() * 0.5);
    const drift = Math.log(def.price0Inr / p) / days;
    const raw: number[] = [];
    for (let i = 0; i < days; i++) {
      const cyc = Math.sin(i / 18 + idx) * 0.018 * (def.kind === "FOREX" ? 0.05 : 1);
      p = Math.max(def.price0Inr * 0.2, p * Math.exp(drift + n() * def.vol * 0.9 + cyc));
      raw.push(p);
    }
    const scale = def.price0Inr / raw[raw.length - 1];
    const history: Candle[] = [];
    let prev = raw[0] * scale;
    for (let i = 0; i < days; i++) {
      const c = i === days - 1 ? def.price0Inr : raw[i] * scale;
      const o = prev;
      const hi = Math.max(o, c) * (1 + r() * def.vol * 0.8);
      const lo = Math.min(o, c) * (1 - r() * def.vol * 0.8);
      history.push({
        t: START_DATE_UTC / 60000 - (days - 1 - i) * 1440,
        o: roundP(o),
        h: roundP(hi),
        l: roundP(lo),
        c: roundP(c),
        v: Math.round(15000 / (def.price0Inr / 100000) * (0.4 + r())),
      });
      prev = c;
    }
    cryptos[def.symbol] = {
      symbol: def.symbol,
      price: def.price0Inr,
      prevClose: history[history.length - 2].c,
      open: def.price0Inr,
      dayHigh: def.price0Inr,
      dayLow: def.price0Inr,
      volume: 8400 + idx * 2200,
      impulse: 0,
      history,
      intraday: [{ t: 1440 + 480, o: def.price0Inr, h: def.price0Inr * 1.003, l: def.price0Inr * 0.997, c: def.price0Inr, v: 1200 }],
    };
  });
  return { stocks, cryptos };
}

function roundP(v: number): number {
  return v >= 1000 ? Math.round(v * 100) / 100 : v >= 10 ? Math.round(v * 100) / 100 : Math.round(v * 10000) / 10000;
}

export function updateCandle(candles: Candle[], absMinute: number, price: number, volumeAdded: number, bucketMins: number) {
  const bucket = Math.floor(absMinute / bucketMins) * bucketMins;
  const last = candles[candles.length - 1];
  if (last && last.t === bucket) {
    last.h = Math.max(last.h, price);
    last.l = Math.min(last.l, price);
    last.c = price;
    last.v += volumeAdded;
  } else {
    candles.push({ t: bucket, o: last ? last.c : price, h: price, l: price, c: price, v: volumeAdded });
    if (bucketMins >= 1440 && candles.length > 420) candles.splice(0, candles.length - 420);
  }
}

export function stepMarkets(state: GameState, dtMinutes: number) {
  const absMin = (state.day - 1) * 1440 + state.minuteOfDay;
  const regimeDailyDrift: Record<string, number> = {
    "Bull Market": 0.0016,
    "Sideways Market": 0.00012,
    "Bear Market": -0.0015,
    "High Volatility": 0.00005,
    "Market Crash": -0.009,
  };
  const regDrift = regimeDailyDrift[state.regime] ?? 0;
  const macroDrift = ((state.interestRateIndia - 6.5) * -0.00005 + (state.inflation - 5) * -0.00004 + (state.gdpGrowth - 6.5) * 0.00004);
  const dtFracDay = dtMinutes / 1440;

  for (const def of COMPANIES) {
    const s = state.stocks[def.symbol];
    if (!s) continue;
    const sess = getSessionInfo(state, def.exchange);
    const dow = getDayOfWeek(state);
    const isWeekend = dow === 0 || dow === 6;
    const liquidFactor = sess.isOpen ? 1 : isWeekend ? 0.25 : 0.42;
    const secMom = Math.max(-2.5, Math.min(2.5, state.sectorMomentum[def.sector] ?? 0));
    const volMult = state.regime === "High Volatility" ? 1.6 : state.regime === "Market Crash" ? 2.2 : state.regime === "Sideways Market" ? 0.85 : 1;
    const vol = def.vol * volMult * Math.sqrt(dtFracDay) * (sess.isOpen ? 1.6 : 0.6);
    // Fundamental value compounds with company growth; price is pulled gently back towards it
    const fairValue = def.price0 * Math.exp(((s.revenueGrowth * 0.8 + 0.07) * state.day) / 365);
    const reversion = -0.012 * Math.log(s.price / fairValue);
    // All drift terms are expressed as return per day
    const dailyDrift = regDrift * def.beta + macroDrift + secMom * 0.0012 + reversion + signalDrift(state, def.symbol, dtFracDay);
    const ret = dailyDrift * dtFracDay + randNormal(state) * vol + s.impulse * (dtMinutes / 60) * 0.012 + s.orderFlow * (dtMinutes / 60) * 0.08;

    const newPrice = Math.max(def.price0 * 0.05, s.price * Math.exp(Math.max(-0.18, Math.min(0.2, ret))));
    const dailyValInr = s.price * fxToInr(def.currency, state) * (def.sharesM * 1e6) * 0.008; // ~0.8% daily turnover value
    const orderImpact = ret;
    s.orderFlow *= Math.pow(0.985, dtMinutes / 15);
    s.impulse *= Math.pow(0.93, dtMinutes / 15);
    s.sentiment = s.sentiment * 0.96 + orderImpact * 35;
    s.price = roundP(newPrice);
    s.pe = roundP((s.price * fxToInr(def.currency, state)) / Math.max(0.01, (def.profitCr * 10) / def.sharesM) || s.pe);
    s.dayHigh = Math.max(s.dayHigh, s.price);
    s.dayLow = Math.min(s.dayLow, s.price);
    const addedVol = Math.max(1, Math.round(((def.sharesM * 1e6) / (96 * 260)) * liquidFactor * (0.5 + rand(state) * 1.4) * (volMult * 0.8)));
    s.volume += addedVol;
    void dailyValInr;
    updateCandle(s.intraday, absMin, s.price, addedVol, 15);
    if (s.intraday.length > 120) s.intraday.splice(0, s.intraday.length - 120);
  }

  for (const def of CRYPTOS) {
    const c = state.cryptos[def.symbol];
    if (def.kind === "FOREX") {
      const fair = def.price0Inr * Math.exp((0.035 * state.day) / 365);
      const move = isForexOpen(state)
        ? (-0.02 * Math.log(c.price / fair) + signalDrift(state, def.symbol, dtFracDay)) * dtFracDay + randNormal(state) * def.vol * Math.sqrt(dtFracDay)
        : 0;
      c.price = Math.round(c.price * Math.exp(move) * 10000) / 10000;
      c.dayHigh = Math.max(c.dayHigh, c.price);
      c.dayLow = Math.min(c.dayLow, c.price);
      c.volume += move ? 5000 : 0;
      updateCandle(c.intraday, absMin, c.price, 5000, 15);
      if (c.intraday.length > 160) c.intraday.splice(0, c.intraday.length - 160);
      if (def.symbol === "USDINR") {
        state.fxRates.USD = c.price;
        state.fxRates.HKD = c.price / 7.78;
      }
      continue;
    }
    const btc = state.cryptos.BTC;
    const secMom = Math.max(-2.5, Math.min(2.5, state.sectorMomentum["Crypto"] || 0));
    const cryptoDrift = state.regime === "Bull Market" ? 0.0022 : state.regime === "Bear Market" ? -0.0022 : state.regime === "Market Crash" ? -0.012 : 0;
    const betaBtc = def.symbol === "BTC" ? 0 : def.symbol === "LTC" ? 0.6 : 0.9;
    const btcToday = Math.log(btc.price / btc.prevClose);
    const fairValue = def.price0Inr * Math.exp((0.3 * state.day) / 365);
    const reversion = -0.006 * Math.log(c.price / fairValue);
    const shock = randNormal(state) * def.vol * Math.sqrt(dtFracDay) * (def.symbol === "BTC" ? 0.85 : 0.7);
    const ret = (cryptoDrift + secMom * 0.002 + reversion + betaBtc * btcToday * 0.35 + signalDrift(state, def.symbol, dtFracDay)) * dtFracDay + shock + c.impulse * (dtMinutes / 60) * 0.012;
    const np = Math.max(def.price0Inr * 0.05, c.price * Math.exp(Math.max(-0.25, Math.min(0.25, ret))));
    c.impulse *= Math.pow(0.92, dtMinutes / 15);
    c.price = roundP(np);
    c.dayHigh = Math.max(c.dayHigh, c.price);
    c.dayLow = Math.min(c.dayLow, c.price);
    const addedVol = Math.max(1, Math.round(25000 * dtFracDay * (0.4 + rand(state))));
    c.volume += addedVol;
    updateCandle(c.intraday, absMin, c.price, addedVol, 15);
    if (c.intraday.length > 160) c.intraday.splice(0, c.intraday.length - 160);
  }

  // Sector rotation noise
  for (const sector of Object.keys(state.sectorMomentum)) {
    state.sectorMomentum[sector] *= 0.992;
  }

  checkBracketsAndOrders(state);
  checkAlerts(state);
}

export function runEarningsAndDividends(state: GameState) {
  // Dividends roughly every 90 game days per stock schedule
  for (const def of COMPANIES) {
    if (def.dividendYield <= 0.05) continue;
    const s = state.stocks[def.symbol];
    const cycleOffset = (Math.abs(def.symbol.charCodeAt(0)) * 13) % 90;
    if ((state.day + cycleOffset) % 90 === 0) {
      const divNativeTotalYear = (s.price * def.dividendYield) / 100 / 4; // one quarterly payment
      const divPerShareInr = divNativeTotalYear * fxToInr(def.currency, state);
      const key = getPositionKey("STOCK", def.symbol);
      const pos = state.positions[key];
      let netCash = 0;
      if (pos && pos.qty > 0) {
        const gross = pos.qty * divPerShareInr;
        const tds = gross * 0.1;
        netCash = gross - tds;
        state.cash += netCash;
        state.dividendsReceivedTotal += netCash;
        pushNotification(state, {
          title: `Dividend credited • ${def.symbol}`,
          body: `${formatINR(netCash)} after 10% TDS for ${pos.qty} shares @ ${formatNative(divNativeTotalYear, def.currency)}.`,
          app: "Banking",
          kind: "BANKING",
          targetTab: "markets",
        });
      }
      if (pos && pos.qty < 0) {
        const owed = Math.abs(pos.qty) * divPerShareInr;
        state.cash -= owed;
        pushNotification(state, { title: `Short dividend owed • ${def.symbol}`, body: `Short positions pay dividends to lenders: ${formatINR(owed)} debited.`, app: "Trading", kind: "BANKING", targetTab: "markets" });
      }
      s.lastDividendDay = state.day;
      addCalendarItem(state, { day: state.day, title: `${def.symbol} ex-dividend (yield ${def.dividendYield}%)`, category: "DIVIDEND", refId: def.symbol });
      void netCash;
      addMessageToThread(state, "corp", `${def.symbol} (Simulated Corporate Action Bulletin): Dividend ex-date processed for investors. Public companies do not send personal messages to retail players — this is a simulated investor-relations feed.`, false, {
        senderName: "Simulated Corporate Actions Desk",
        role: "Automated Corporate Bulletin",
        category: "CORPORATE_SIM",
      });
    }

    if (s.nextEarningsDay <= state.day) {
      // Earnings surprise driven by execution variance
      const revSurp = (rand(state) - 0.46) * 18 + def.growth * 18;
      const profSurp = (rand(state) - 0.47) * 34 + def.growth * 26;
      const valStretch = Math.max(-6, (s.pe - def.pe0) * -0.12);
      const reactionPct = (profSurp * 0.36 + revSurp * 0.28 + valStretch + randNormal(state) * 3.2);
      const clampedReaction = Math.max(-22, Math.min(24, reactionPct));
      s.revenueGrowth = def.growth + revSurp / 160;
      s.profitGrowth = def.growth * 1.1 + profSurp / 110;
      s.price = roundP(s.price * (1 + clampedReaction / 100));
      s.prevClose = s.price / (1 + clampedReaction / 100);
      s.impulse += clampedReaction * 0.0025;
      s.pe = Math.max(3, roundP(s.pe * (1 + clampedReaction / 120)));
      const quarterNum = ((Math.floor(state.day / 90) % 4) + 1);
      const quarter = `Q${quarterNum} FY${getGameDate(state).getUTCFullYear()}`;
      const rep: EarningsReport = {
        symbol: def.symbol,
        day: state.day,
        quarter,
        revenueCr: def.revenueCr / 4 * (1 + s.revenueGrowth),
        revenueSurprisePct: roundP(revSurp),
        profitCr: def.profitCr / 4 * (1 + s.profitGrowth),
        profitSurprisePct: roundP(profSurp),
        eps: roundP((def.profitCr * 10) / def.sharesM / 4 * (1 + s.profitGrowth)),
        priceReactionPct: roundP(clampedReaction),
        commentary:
          clampedReaction > 3
            ? "Street reacts positively to stronger-than-expected earnings execution and guidance tone (simulated)."
            : clampedReaction < -3
              ? "Disappointment on margins or guidance triggers broad selling pressure (simulated)."
              : "Results largely in line with muted expectations; analysts mixed (simulated).",
      };
      state.earningsReports.unshift(rep);
      if (state.earningsReports.length > 90) state.earningsReports.length = 90;
      addNews(state, {
        title: `${def.name} ${quarter}: ${profSurp >= 0 ? "beats" : "misses"} profit estimates by ${Math.abs(profSurp).toFixed(1)}%`,
        summary: `Revenue surprise ${revSurp >= 0 ? "+" : ""}${revSurp.toFixed(1)}%, net profit surprise ${profSurp >= 0 ? "+" : ""}${profSurp.toFixed(1)}%. Simulated share reaction ${clampedReaction >= 0 ? "+" : ""}${clampedReaction.toFixed(2)}%.`,
        tickers: [def.symbol],
        sector: def.sector,
        impact: clampedReaction / 25,
        sentiment: clampedReaction > 1 ? "POSITIVE" : clampedReaction < -1 ? "NEGATIVE" : "NEUTRAL",
        category: "EARNINGS",
      });
      const pos = state.positions[getPositionKey("STOCK", def.symbol)];
      if (pos || state.watchlist.includes(def.symbol)) {
        pushNotification(state, {
          title: `Earnings ${clampedReaction >= 0 ? "Beat" : "Miss"}: ${def.symbol} ${clampedReaction >= 0 ? "+" : ""}${clampedReaction.toFixed(1)}%`,
          body: pos ? `Your ${pos.qty > 0 ? "long" : "short"} position is exposed to this earnings release. Tap to open dashboard.` : "A stock on your watchlist just reported simulated quarterly results.",
          app: "Trading",
          kind: "STOCK",
          targetTab: "markets",
          refId: def.symbol,
        });
      }
      s.nextEarningsDay = state.day + 82 + Math.floor(rand(state) * 20);
      addCalendarItem(state, { day: s.nextEarningsDay, title: `${def.symbol} Upcoming Quarterly Earnings (simulated)`, category: "EARNINGS", refId: def.symbol });
    }
  }
}

type NewsSentiment = "POSITIVE" | "NEGATIVE" | "NEUTRAL";

export function addNews(
  state: GameState,
  n: { title: string; summary: string; tickers?: string[]; sector?: string; impact: number; sentiment: NewsSentiment; category: GameState["news"][number]["category"] }
) {
  state.news.unshift({
    id: uid("news"),
    day: state.day,
    minute: state.minuteOfDay,
    title: n.title,
    summary: n.summary,
    source: n.category === "MACRO" ? "Global Macro Wire (Simulated)" : n.category === "CRYPTO" ? "ChainPulse News (Simulated)" : "MarketDesk Newsroom (Simulated)",
    tickers: n.tickers || [],
    sector: n.sector,
    impact: n.impact,
    sentiment: n.sentiment,
    category: n.category,
  });
  if (state.news.length > 140) state.news.length = 140;
}

export function randomMarketNewsTick(state: GameState) {
  const chance = state.regime === "High Volatility" || state.regime === "Market Crash" ? 0.09 : 0.035;
  if (rand(state) > chance) return;
  const roll = rand(state);
  if (roll < 0.45) {
    const tpl = MACRO_NEWS_TEMPLATES[Math.floor(rand(state) * MACRO_NEWS_TEMPLATES.length)];
    const signFlip = rand(state) < 0.22 ? -1 : 1;
    const impact = tpl.impact * signFlip;
    if (tpl.sector) state.sectorMomentum[tpl.sector] = (state.sectorMomentum[tpl.sector] || 0) + impact * 0.45;
    state.riskSentiment = Math.max(-1, Math.min(1, state.riskSentiment + impact * 0.4));
    if (impact > 0.1) state.sectorMomentum["Crypto"] = (state.sectorMomentum["Crypto"] || 0) + 0.2;
    if (impact < -0.15) state.sectorMomentum["Crypto"] = (state.sectorMomentum["Crypto"] || 0) - 0.2;
    addNews(state, {
      title: impact < 0 && tpl.impact > 0 ? tpl.title.replace("beats", "falls short of").replace("keeps policy repo rate unchanged", "signals hawkish caution").replace("cools below market consensus", "runs hotter than expected") : tpl.title,
      summary: tpl.summary,
      sector: tpl.sector,
      impact,
      sentiment: impact > 0.04 ? "POSITIVE" : impact < -0.04 ? "NEGATIVE" : "NEUTRAL",
      category: tpl.cat,
    });
  } else if (roll < 0.8) {
    const def = COMPANIES[Math.floor(rand(state) * COMPANIES.length)];
    const positive = rand(state) > 0.48;
    const body = positive ? COMPANY_NEWS_POS[Math.floor(rand(state) * COMPANY_NEWS_POS.length)] : COMPANY_NEWS_NEG[Math.floor(rand(state) * COMPANY_NEWS_NEG.length)];
    const s = state.stocks[def.symbol];
    const mag = (positive ? 0.012 : -0.014) * (0.6 + rand(state) * 1.3);
    s.impulse += mag * 2.2;
    s.price = roundP(s.price * (1 + mag * 0.6));
    s.dayHigh = Math.max(s.dayHigh, s.price);
    s.dayLow = Math.min(s.dayLow, s.price);
    state.sectorMomentum[def.sector] = (state.sectorMomentum[def.sector] || 0) + mag * 8;
    addNews(state, {
      title: `${def.symbol} ${body} (simulated corporate headline)`,
      summary: `${def.name} — ${positive ? "shares find buying support" : "traders re-price risk following announcement"}. This headline is generated inside the game's economy model.`,
      tickers: [def.symbol],
      sector: def.sector,
      impact: positive ? 0.3 : -0.3,
      sentiment: positive ? "POSITIVE" : "NEGATIVE",
      category: "COMPANY",
    });
  } else {
    const pos = rand(state) > 0.48;
    const c = state.cryptos[COINS[Math.floor(rand(state) * COINS.length)].symbol];
    const mag = pos ? 0.025 + rand(state) * 0.04 : -0.028 - rand(state) * 0.04;
    c.impulse += mag * 1.5;
    c.price = roundP(c.price * (1 + mag * 0.5));
    c.dayHigh = Math.max(c.dayHigh, c.price);
    c.dayLow = Math.min(c.dayLow, c.price);
    state.sectorMomentum["Crypto"] = (state.sectorMomentum["Crypto"] || 0) + mag * 12;
    const headlines = pos
      ? ["Institutional crypto fund inflows hit simulated monthly high", "Network upgrade reduces fee spikes, boosting on-chain activity", "Sovereign wealth fund reportedly explores digital-asset allocation (simulated)"]
      : ["Crypto exchange liquidation cascade sparks sharp volatility", "Regulators propose tighter stablecoin reserve reporting (simulated)", "Large wallet outflows from exchanges spook short-term traders"];
    addNews(state, {
      title: headlines[Math.floor(rand(state) * headlines.length)],
      summary: `Digital assets swing in thin liquidity. BTC and correlated tokens move with elevated volume. Simulated crypto market feed.`,
      tickers: [c.symbol],
      sector: "Crypto",
      impact: pos ? 0.32 : -0.32,
      sentiment: pos ? "POSITIVE" : "NEGATIVE",
      category: "CRYPTO",
    });
  }
}

export function processDailyMarketState(state: GameState) {
  for (const def of COMPANIES) {
    const s = state.stocks[def.symbol];
    s.history.push({ t: START_DATE_UTC / 60000 + (state.day - 2) * 1440, o: s.open, h: s.dayHigh, l: s.dayLow, c: s.price, v: s.volume });
    if (s.history.length > 260) s.history.shift();
    s.prevClose = s.price;
    s.open = s.price;
    s.dayHigh = s.price;
    s.dayLow = s.price;
    s.volume = 0;
    s.intraday = [{ t: state.day * 1440 + state.minuteOfDay, o: s.price, h: s.price, l: s.price, c: s.price, v: 0 }];
  }
  for (const c of Object.values(state.cryptos)) {
    c.history.push({ t: START_DATE_UTC / 60000 + (state.day - 2) * 1440, o: c.open, h: c.dayHigh, l: c.dayLow, c: c.price, v: c.volume });
    if (c.history.length > 260) c.history.shift();
    c.prevClose = c.price;
    c.open = c.price;
    c.dayHigh = c.price;
    c.dayLow = c.price;
    c.volume = 0;
    c.intraday = [{ t: state.day * 1440 + state.minuteOfDay, o: c.price, h: c.price, l: c.price, c: c.price, v: 0 }];
  }

  state.regimeDaysLeft -= 1;
  if (state.regimeDaysLeft <= 0) {
    const r = rand(state);
    state.regime = r < 0.34 ? "Bull Market" : r < 0.66 ? "Sideways Market" : r < 0.86 ? "Bear Market" : "High Volatility";
    state.regimeDaysLeft = 10 + Math.floor(rand(state) * 24);
    state.riskSentiment = state.regime === "Bull Market" ? 0.4 : state.regime === "Bear Market" ? -0.4 : 0;
    addNews(state, {
      title: `Market Regime Shift: ${state.regime}`,
      summary: `Our simulated regime model detects ${state.regime.toLowerCase()} conditions driven by rates (${state.interestRateIndia.toFixed(2)}% repo), inflation (${state.inflation.toFixed(1)}%) and investor risk sentiment.`,
      impact: state.regime === "Bull Market" ? 0.4 : state.regime === "Bear Market" ? -0.4 : 0,
      sentiment: state.regime === "Bull Market" ? "POSITIVE" : state.regime === "Bear Market" ? "NEGATIVE" : "NEUTRAL",
      category: "MARKET",
    });
  }

  // Crash tail risk — small, not manufactured to punish endlessly
  const crashProb = state.regime === "Bear Market" ? 0.012 : state.regime === "High Volatility" ? 0.009 : 0.0025;
  if (rand(state) < crashProb && state.regime !== "Market Crash") {
    state.regime = "Market Crash";
    state.regimeDaysLeft = 3 + Math.floor(rand(state) * 5);
    for (const def of COMPANIES) {
      const drop = -(0.025 + rand(state) * 0.055) * Math.min(2, def.beta);
      state.stocks[def.symbol].price = roundP(state.stocks[def.symbol].price * (1 + drop));
      state.stocks[def.symbol].impulse -= 0.008;
    }
    for (const c of Object.values(state.cryptos)) {
      if (isForex(c.symbol)) continue;
      c.price = roundP(c.price * (0.82 + rand(state) * 0.1));
      c.impulse -= 0.02;
    }
    addNews(state, {
      title: "FLASH CRASH: Global sell-off wipes billions in hours as liquidity evaporates",
      summary: "Forced deleveraging and macro shock trigger circuit breakers. All markets sharply lower. Leveraged positions and shorts face extreme risk.",
      impact: -0.95,
      sentiment: "NEGATIVE",
      category: "MARKET",
    });
    pushNotification(state, { title: "Market Crash Alert", body: "Sudden global crash — check your stop-losses, shorts and margin exposure immediately.", app: "Trading", kind: "STOCK", targetTab: "markets" });
  }

  // Periodic macro data releases & rate decisions
  if (state.day % 28 === 0) {
    const hawkish = rand(state) < 0.48;
    state.interestRateIndia = Math.max(4.5, Math.min(10, state.interestRateIndia + (hawkish ? 0.25 : -0.25)));
    addCalendarItem(state, { day: state.day, title: `RBI Monetary Policy: Repo rate ${state.interestRateIndia.toFixed(2)}%`, category: "MACRO" });
    addNews(state, {
      title: `RBI ${hawkish ? "hikes" : "cuts"} repo rate by 25 bps to ${state.interestRateIndia.toFixed(2)}%`,
      summary: hawkish ? "Higher borrowing costs weigh on rate-sensitive valuations; banks with deposit franchises watch closely." : "Rate cut eases cost of capital and supports growth valuations.",
      sector: "Financials",
      impact: hawkish ? -0.25 : 0.25,
      sentiment: hawkish ? "NEGATIVE" : "POSITIVE",
      category: "MACRO",
    });
  }
  if (state.day % 32 === 5) {
    const hike = rand(state) < 0.42;
    state.interestRateUs = Math.max(2, Math.min(9, state.interestRateUs + (hike ? 0.25 : -0.25)));
    state.inflation = Math.max(1.8, Math.min(9, state.inflation + (rand(state) - 0.45) * 0.6));
    state.gdpGrowth = Math.max(1, Math.min(11, state.gdpGrowth + (rand(state) - 0.5) * 0.8));
    addNews(state, {
      title: `US Fed ${hike ? "raises" : "lowers"} target rate by 25 bps • inflation prints ${state.inflation.toFixed(1)}%`,
      summary: `Growth stocks with high P/E ratios are sensitive to discount rates. Analysts revise duration assumptions.`,
      impact: hike ? -0.22 : 0.2,
      sentiment: hike ? "NEGATIVE" : "POSITIVE",
      category: "MACRO",
    });
  }
  for (const sector of Object.keys(state.sectorMomentum)) {
    state.sectorMomentum[sector] = Math.max(-2.2, Math.min(2.2, state.sectorMomentum[sector] * 0.94 + randNormal(state) * 0.12));
  }

  // Purge expired pending orders (DAY orders expire at end of their trading day)
  state.pendingOrders = state.pendingOrders.filter((o) => o.expiresDay >= state.day);

  // Short borrowing cost daily ~9% p.a.
  let shortInterest = 0;
  for (const p of Object.values(state.positions)) {
    if (p.qty < 0) shortInterest += Math.abs(p.qty * getQuoteInr(state, p.assetType, p.symbol)) * 0.09 / 365;
  }
  for (const p of Object.values(state.positions)) shortInterest += ((p.borrowed ?? 0) * LOAN_RATE) / 365;
  if (shortInterest > 0) state.cash -= shortInterest;

  // Check margin calls on heavily losing shorts / low equity
  const nw = computeNetWorth(state);
  for (const p of Object.values(state.positions)) {
    if (p.qty < 0 && nw < Math.abs(p.qty * getQuoteInr(state, p.assetType, p.symbol)) * 0.3) {
      const res = executeTrade(state, { assetType: p.assetType, symbol: p.symbol, side: "BUY", qty: Math.abs(p.qty), reason: "Margin call auto-cover" });
      if (res.ok) {
        pushNotification(state, { title: "Margin Call Executed", body: `Broker force-covered short position in ${p.symbol} because account equity fell below maintenance margin.`, app: "Trading", kind: "STOCK", targetTab: "markets" });
      }
      break;
    }
  }
}

export function ensureCalendarHorizon(state: GameState) {
  for (const h of MARKET_HOLIDAYS) {
    const year = getGameDate(state).getUTCFullYear();
    const [mm, dd] = h.monthDay.split("-").map(Number);
    const utc = Date.UTC(year, mm - 1, dd);
    const gameDay = Math.round((utc - START_DATE_UTC) / 86400000) + 1;
    if (gameDay >= state.day && gameDay <= state.day + 120) {
      const exists = state.calendar.some((c) => c.category === "HOLIDAY" && c.day === gameDay && c.title.includes(h.name));
      if (!exists) addCalendarItem(state, { day: gameDay, title: `${h.name} (${h.markets})`, category: "HOLIDAY" });
    }
  }
  for (const def of COMPANIES) {
    const s = state.stocks[def.symbol];
    const exists = state.calendar.some((c) => c.category === "EARNINGS" && c.refId === def.symbol && c.day === s.nextEarningsDay);
    if (!exists && s.nextEarningsDay >= state.day) {
      addCalendarItem(state, { day: s.nextEarningsDay, title: `${def.symbol} Earnings Announcement (simulated)`, category: "EARNINGS", refId: def.symbol });
    }
  }
}

/** Currency markets close for the weekend. */
export const isForexOpen = (s: GameState) => getDayOfWeek(s) % 6 !== 0;

export const POWERS = [1, 2, 3, 5, 10];
/** Yearly interest on money borrowed for shares. */
export const LOAN_RATE = 0.12;
/** Borrowed shares are sold when this share of the player's own money is left. */
const LIQUIDATE_AT = 0.25;

function sellRiskyLoans(state: GameState) {
  for (const p of Object.values(state.positions)) {
    if (!p.borrowed || p.qty <= 0) continue;
    const own = p.qty * p.avgCost - p.borrowed;
    const left = p.qty * getQuoteInr(state, p.assetType, p.symbol) - p.borrowed;
    if (left > own * LIQUIDATE_AT) continue;
    const r = executeTrade(state, { assetType: p.assetType, symbol: p.symbol, side: "SELL", qty: p.qty, reason: "Sold to repay the loan" });
    if (r.ok) pushNotification(state, { title: `${p.symbol} sold to repay the loan`, body: "The price fell too far for the money you borrowed, so the broker sold these shares.", app: "Trading", kind: "STOCK", targetTab: "mystocks" });
  }
}

export function executeTrade(
  state: GameState,
  args: {
    assetType: AssetType;
    symbol: string;
    side: "BUY" | "SELL";
    qty: number;
    execPriceNative?: number;
    stopLoss?: number;
    takeProfit?: number;
    reason?: string;
    power?: number; // 2 = half the money is borrowed
    fromApp?: boolean; // the signals app lends for every market
  }
): { ok: boolean; message: string } {
  const { assetType, symbol, side } = args;
  const qty = assetType === "STOCK" ? Math.floor(Number(args.qty)) : Number(Number(args.qty).toFixed(6));
  if (!Number.isFinite(qty) || qty <= 0) return { ok: false, message: "Enter a valid quantity greater than zero." };

  let defExchange = "CRYPTO";
  let currency: "INR" | "USD" | "HKD" = "INR";
  if (assetType === "STOCK") {
    const def = COMPANY_MAP[symbol];
    if (!def) return { ok: false, message: "Company not found." };
    defExchange = def.exchange.startsWith("NYSE") ? "NYSE" : def.exchange;
    currency = def.currency;
    const sess = getSessionInfo(state, defExchange);
    if (sess.holiday) return { ok: false, message: `${sess.holiday} — stock exchange closed. Crypto markets remain open 24×7.` };
  } else if (!CRYPTO_MAP[symbol]) {
    return { ok: false, message: "Asset not found." };
  } else if (isForex(symbol)) {
    defExchange = "FOREX";
    if (!isForexOpen(state)) return { ok: false, message: "Currency markets are closed on weekends. Crypto is open." };
  }

  const priceNative = args.execPriceNative ?? getQuoteNative(state, assetType, symbol);
  const priceInr = currency !== "INR" ? priceNative * fxToInr(currency, state) : priceNative;
  const grossInr = qty * priceInr;
  const key = getPositionKey(assetType, symbol);
  const prev = state.positions[key];
  const prevQty = prev ? prev.qty : 0;
  const isClosingAllCrypto = assetType === "CRYPTO" && side === "SELL" && prevQty > 0 && qty >= prevQty - 1e-6;
  if (assetType === "CRYPTO" && grossInr < 500 && !isClosingAllCrypto) return { ok: false, message: "Minimum simulated crypto order is ₹500." };

  const sess = getSessionInfo(state, defExchange);
  const charges = estimateOrderCharges(grossInr, assetType, defExchange, assetType === "STOCK" && !sess.isOpen);
  const sideSign = side === "BUY" ? 1 : -1;

  // Short rules
  const willOpenOrAddShort = (side === "SELL" && prevQty <= 0) || (side === "SELL" && prevQty < qty);
  if (willOpenOrAddShort) {
    if (assetType === "CRYPTO") {
      return { ok: false, message: "Crypto spot exchange supports long positions and staking here; use stock margin for simulated short selling." };
    }
    if (state.skills.finance < 4) {
      return { ok: false, message: "Short selling unlocks at Finance Knowledge Lv 4 (take 'Markets, Order Types & Risk Basics' course twice)." };
    }
    if (computeNetWorth(state) < 50000 && prevQty >= 0) {
      return { ok: false, message: "Margin shorting requires at least ₹50,000 net worth." };
    }
    const shortAfter = Math.max(0, (prevQty - qty) * -1) * priceInr + Object.values(state.positions)
      .filter((p) => p.assetType === "STOCK" && p.symbol !== symbol && p.qty < 0)
      .reduce((s, p) => s + Math.abs(p.qty) * getQuoteInr(state, "STOCK", p.symbol), 0);
    const maxShortExposure = Math.max(150000, computeNetWorth(state) * 1.5);
    if (shortAfter > maxShortExposure) {
      return { ok: false, message: `Short margin limit exceeded (max exposure ${formatINR(maxShortExposure, true)}). Shorts carry unlimited theoretical risk.` };
    }
  }

  // Cash requirement: buying always pays gross + fee; selling long needs fee covered by proceeds (if proceeds cover fee fine)
  const proceeds = grossInr;
  // At 2x or more the broker lends part of the price. Selling pays the same share of the loan back.
  const power = args.power ?? 1;
  if (power !== 1 && !args.fromApp && (assetType !== "STOCK" || side !== "BUY" || prevQty < 0 || !POWERS.includes(power))) {
    return { ok: false, message: "This power can only be used when buying shares." };
  }
  const borrowed = grossInr * (1 - 1 / power);
  const oldLoan = prev?.borrowed ?? 0;
  const repaid = side === "SELL" && prevQty > 0 ? oldLoan * Math.min(1, qty / prevQty) : 0;
  const netCashDelta = sideSign === 1 ? borrowed - (grossInr + charges.totalFee) : proceeds - charges.totalFee - repaid;
  const requiredReserve = side === "BUY" ? grossInr - borrowed + charges.totalFee : Math.max(0, charges.totalFee - proceeds);
  if (state.cash < requiredReserve - 0.01) {
    return { ok: false, message: `Insufficient cash. Required ${formatINR(requiredReserve)} incl. charges, available ${formatINR(state.cash)}.` };
  }

  // Realized P&L on closing portion
  let closeQty = 0;
  let realizedGross = 0;
  let heldDays = state.day - (prev?.openedDay || state.day);
  if (prev && prevQty !== 0 && Math.sign(prevQty) !== sideSign) {
    closeQty = Math.min(Math.abs(prevQty), qty);
    realizedGross = prevQty > 0 ? (priceInr - prev.avgCost) * closeQty : (prev.avgCost - priceInr) * closeQty;
    if (qty <= Math.abs(prevQty)) heldDays = state.day - prev.openedDay;
  }

  // Compute taxes & fees
  let tax = 0;
  if (closeQty > 0 && realizedGross > 0) {
    if (assetType === "CRYPTO" && defExchange !== "FOREX") {
      tax = realizedGross * 0.3; // India VDA 30% flat on positive gain per disposal
    } else {
      if (heldDays < 365) {
        tax = realizedGross * 0.2; // STCG 20%
      } else {
        const exemptionLeft = Math.max(0, 125000 - state.ltcgExemptionUsed);
        const taxable = Math.max(0, realizedGross - exemptionLeft);
        state.ltcgExemptionUsed += Math.min(exemptionLeft, realizedGross);
        tax = taxable * 0.125; // LTCG 12.5% after ₹1.25L annual exemption
      }
    }
  }
  // 1% TDS on crypto sell value (VDA rule simulated)
  let tds = 0;
  if (assetType === "CRYPTO" && defExchange !== "FOREX" && side === "SELL") {
    // TDS is an advance payment, so it only adds tax when it is more than the tax due
    tds = Math.max(0, grossInr * 0.01 - tax);
  }
  const totalDeductionTax = tax + tds;
  const totalCashChange = netCashDelta - totalDeductionTax;

  // Re-check cash after tax (taxes deducted from available cash too; allow small fee/tax credit from proceeds)
  if (side === "SELL" && state.cash + totalCashChange < 0 && prevQty < 0) {
    // short opening margin reserve
  }
  if (state.cash + totalCashChange < -100 && side === "SELL" && !repaid) {
    return { ok: false, message: "Cash too low to cover taxes and fees on this trade." };
  }

  // Update position
  let newQty = prevQty + sideSign * qty;
  // Fees are part of what a position cost, so profit figures are what the player really made
  const unitCost = priceInr + (sideSign * charges.totalFee) / qty;
  let newAvg = prev?.avgCost || unitCost;
  if (prev && prevQty !== 0 && Math.sign(prevQty) === sideSign) {
    newAvg = (Math.abs(prevQty) * prev.avgCost + qty * unitCost) / Math.abs(newQty);
  } else if (Math.abs(newQty) < 1e-9) {
    newQty = 0;
  } else if (prev && prevQty !== 0 && Math.sign(prevQty) !== sideSign && qty > Math.abs(prevQty)) {
    newAvg = unitCost; // flip remainder
  }

  state.cash = Math.max(-0.01, state.cash + totalCashChange);
  if (state.cash < 0) state.cash = 0;
  if (newQty === 0 || Math.abs(newQty) < 1e-8) {
    delete state.positions[key];
  } else {
    const isClosingOnly = prev && prevQty !== 0 && Math.sign(prevQty) !== sideSign && qty <= Math.abs(prevQty);
    state.positions[key] = {
      symbol,
      assetType,
      qty: assetType === "STOCK" ? Math.round(newQty * 10000) / 10000 : Number(newQty.toFixed(6)),
      avgCost: isClosingOnly || newAvg === prev?.avgCost ? (newAvg || unitCost) : newAvg,
      openedDay: isClosingOnly ? prev!.openedDay : Math.abs(newQty) < Math.abs(prevQty || 0) && Math.sign(newQty) === Math.sign(prevQty || 0) ? prev!.openedDay : prev && Math.sign(prevQty) === sideSign ? Math.round((prev.openedDay * Math.abs(prevQty) + state.day * qty) / Math.abs(newQty)) : state.day,
      stopLoss: args.stopLoss && Math.abs(newQty) > 0 ? args.stopLoss : isClosingOnly ? prev?.stopLoss : undefined,
      takeProfit: args.takeProfit && Math.abs(newQty) > 0 ? args.takeProfit : isClosingOnly ? prev?.takeProfit : undefined,
      borrowed: oldLoan + borrowed - repaid || undefined,
    };
    // Validate brackets direction
    const p = state.positions[key];
    const sl = p.stopLoss;
    if (sl !== undefined && ((p.qty > 0 && sl >= priceNative) || (p.qty < 0 && sl <= priceNative))) {
      delete p.stopLoss;
    }
    const tp = p.takeProfit;
    if (tp !== undefined && ((p.qty > 0 && tp <= priceNative) || (p.qty < 0 && tp >= priceNative))) {
      delete p.takeProfit;
    }
  }

  // Order flow impact — player buying adds temporary demand pressure, selling adds selling pressure; larger relative to volume -> bigger impact
  if (assetType === "STOCK") {
    const def = COMPANY_MAP[symbol];
    const dailyTurnoverInr = (def.sharesM * 1e6) * priceInr * 0.008;
    const impactStrength = Math.min(0.05, (grossInr / Math.max(1, dailyTurnoverInr)) * 0.55);
    state.stocks[symbol].orderFlow += sideSign * impactStrength;
    state.stocks[symbol].price = roundP(state.stocks[symbol].price * (1 + sideSign * impactStrength * 0.3));
  }

  const realizedNet = realizedGross - (closeQty > 0 ? charges.totalFee * (closeQty / qty) + totalDeductionTax : 0);
  state.feesPaidTotal += charges.totalFee;
  state.taxesPaidTotal += totalDeductionTax;
  state.realizedPnl += realizedNet;
  if (assetType === "STOCK") state.realizedStockPnl += realizedNet;
  else state.realizedCryptoPnl += realizedNet;
  if (closeQty > 0) {
    state.bestTradePnl = Math.max(state.bestTradePnl, realizedNet);
    state.worstTradePnl = Math.min(state.worstTradePnl, realizedNet);
    // Reputation for disciplined profitable trading grows modestly, capped to prevent wash farming
    if (realizedNet > 0 && heldDays >= 1) {
      state.reputation = Math.min(1000, state.reputation + Math.min(1.5, Math.log10(realizedNet + 1) * 0.12));
    }
  }

  state.tradeHistory.unshift({
    id: uid("trd"),
    day: state.day,
    minute: state.minuteOfDay,
    assetType,
    symbol,
    side: prev && Math.sign(prevQty) !== sideSign && closeQty > 0 ? (prevQty < 0 ? "COVER" : "SELL") : side === "BUY" ? "BUY" : prevQty < qty ? "SHORT" : "SELL",
    qty,
    price: priceNative,
    priceInr,
    gross: grossInr,
    fees: charges.totalFee,
    tax: totalDeductionTax,
    realizedPnl: closeQty > 0 ? realizedNet : 0,
    repaid,
    note: args.reason,
  });
  if (state.tradeHistory.length > 500) state.tradeHistory.length = 500;

  const actionLabel = side === "BUY" ? (prevQty < 0 ? "Bought to cover" : "Bought") : prevQty > 0 ? "Sold" : "Short sold";
  return {
    ok: true,
    message: `${actionLabel} ${qty} ${symbol} @ ${assetType === "STOCK" ? formatNative(priceNative, currency) : formatINR(priceInr)}${closeQty > 0 ? ` • Realised P&L ${formatINR(realizedNet)}` : ""}`,
  };
}

export function placeOrExecuteOrder(state: GameState, action: {
  assetType: AssetType;
  symbol: string;
  side: "BUY" | "SELL";
  qty: number;
  orderType: "MARKET" | "LIMIT" | "STOP" | "TAKE_PROFIT";
  limitPrice?: number;
  stopLoss?: number;
  takeProfit?: number;
  duration?: "DAY" | "GTC";
  reason?: string;
  power?: number;
}): { ok: boolean; message: string } {
  const { assetType, symbol, side } = action;
  if (action.orderType === "MARKET" || !action.orderType) {
    return executeTrade(state, { assetType, symbol, side, qty: action.qty, stopLoss: action.stopLoss, takeProfit: action.takeProfit, reason: action.reason, power: action.power });
  }
  if (action.power && action.power !== 1) return { ok: false, message: "2x and more work with market orders only." };
  const price = Number(action.limitPrice);
  if (!Number.isFinite(price) || price <= 0) return { ok: false, message: "Enter a valid trigger / limit price." };
  const qty = assetType === "STOCK" ? Math.floor(action.qty) : Number(Number(action.qty).toFixed(6));
  if (!Number.isFinite(qty) || qty <= 0) return { ok: false, message: "Invalid quantity." };
  const estGross = qty * getQuoteInr(state, assetType, symbol);
  const currency = assetType === "STOCK" ? COMPANY_MAP[symbol]?.currency || "INR" : "INR";
  const limitInr = currency === "INR" ? price : price * fxToInr(currency, state);
  const estLimitGross = qty * limitInr;
  if (side === "BUY" && state.cash < Math.min(estGross, estLimitGross) * 0.5) {
    return { ok: false, message: `Insufficient cash cushion for ${formatINR(estLimitGross)} order.` };
  }
  if (state.pendingOrders.length >= 50) return { ok: false, message: "Maximum 50 open pending orders at once." };
  const cur = getQuoteNative(state, assetType, symbol);
  // Immediate trigger if already crossing for marketable limit/stop? Real limit buys above market execute immediately
  if ((action.orderType === "LIMIT" && ((side === "BUY" && price >= cur) || (side === "SELL" && price <= cur))) ||
      (action.orderType !== "LIMIT" && ((side === "BUY" && price <= cur) || (side === "SELL" && price >= cur)))) {
    const res = executeTrade(state, { assetType, symbol, side, qty, stopLoss: action.stopLoss, takeProfit: action.takeProfit, reason: action.reason });
    return res.ok ? { ok: true, message: `Order marketable immediately — ${res.message}` } : res;
  }
  const order: PendingOrder = {
    id: uid("ord"),
    assetType,
    symbol,
    side,
    qty,
    type: action.orderType,
    limitPrice: price,
    stopLoss: action.stopLoss,
    takeProfit: action.takeProfit,
    createdDay: state.day,
    expiresDay: action.duration === "DAY" ? state.day : state.day + 30,
  };
  state.pendingOrders.push(order);
  return { ok: true, message: `${action.orderType} ${side} order for ${qty} ${symbol} placed @ ${formatNative(price, currency)} (${action.duration === "DAY" ? "Day" : "GTC"})` };
}

function checkBracketsAndOrders(state: GameState) {
  sellRiskyLoans(state);
  // Attached SL / TP brackets on open positions
  for (const key of Object.keys(state.positions)) {
    const p = state.positions[key];
    if (!p || Math.abs(p.qty) < 1e-9) continue;
    const price = getQuoteNative(state, p.assetType, p.symbol);
    const slVal = p.stopLoss;
    const tpVal = p.takeProfit;
    const hitSL = slVal !== undefined && (p.qty > 0 ? price <= slVal : price >= slVal);
    const hitTP = tpVal !== undefined && (p.qty > 0 ? price >= tpVal : price <= tpVal);
    if (hitSL || hitTP) {
      const qtyAbs = Math.abs(p.qty);
      const side: "BUY" | "SELL" = p.qty > 0 ? "SELL" : "BUY";
      // Clear brackets before fill to avoid recursion, restore if order fails
      const oldSL = p.stopLoss;
      const oldTP = p.takeProfit;
      delete p.stopLoss;
      delete p.takeProfit;
      const res = executeTrade(state, { assetType: p.assetType, symbol: p.symbol, side, qty: qtyAbs, reason: hitSL ? "Stop-loss triggered" : "Take-profit triggered" });
      if (res.ok) {
        pushNotification(state, {
          title: `${hitSL ? "Stop-loss" : "Take-profit"} Executed • ${p.symbol}`,
          body: `${side === "SELL" ? "Closed long" : "Covered short"} ${qtyAbs} ${p.symbol} @ ${price}.`,
          app: "Trading",
          kind: "STOCK",
          targetTab: "markets",
        });
      } else if (state.positions[key]) {
        state.positions[key].stopLoss = oldSL;
        state.positions[key].takeProfit = oldTP;
      }
    }
  }

  // Pending orders
  if (state.pendingOrders.length === 0) return;
  const remaining: PendingOrder[] = [];
  for (const o of state.pendingOrders) {
    if (o.expiresDay < state.day) continue;
    const price = getQuoteNative(state, o.assetType, o.symbol);
    const fill =
      (o.type === "LIMIT" && ((o.side === "BUY" && price <= o.limitPrice) || (o.side === "SELL" && price >= o.limitPrice))) ||
      (o.type === "TAKE_PROFIT" && ((o.side === "BUY" && price <= o.limitPrice) || (o.side === "SELL" && price >= o.limitPrice))) ||
      ((o.type === "STOP" || o.type === "TAKE_PROFIT") && ((o.side === "BUY" && price >= o.limitPrice) || (o.side === "SELL" && price <= o.limitPrice)) && o.type === "STOP");
    if (fill) {
      const res = executeTrade(state, { assetType: o.assetType, symbol: o.symbol, side: o.side, qty: o.qty, execPriceNative: o.type === "LIMIT" ? o.limitPrice : undefined, stopLoss: o.stopLoss, takeProfit: o.takeProfit, reason: `${o.type} order filled` });
      pushNotification(state, {
        title: res.ok ? `Order Filled • ${o.symbol}` : `Order Could Not Fill • ${o.symbol}`,
        body: res.message,
        app: "Trading",
        kind: "STOCK",
        targetTab: "markets",
      });
    } else {
      remaining.push(o);
    }
  }
  state.pendingOrders = remaining;
}

function checkAlerts(state: GameState) {
  for (const a of state.alerts) {
    if (!a.active) continue;
    const p = getQuoteNative(state, a.assetType, a.symbol);
    const triggered = a.condition === "ABOVE" ? p >= a.price : p <= a.price;
    if (triggered) {
      a.active = false;
      const defName = a.assetType === "STOCK" ? COMPANY_MAP[a.symbol]?.name : CRYPTO_MAP[a.symbol]?.name;
      const dayChange = a.assetType === "STOCK"
        ? ((state.stocks[a.symbol].price - state.stocks[a.symbol].prevClose) / state.stocks[a.symbol].prevClose) * 100
        : ((state.cryptos[a.symbol].price - state.cryptos[a.symbol].prevClose) / state.cryptos[a.symbol].prevClose) * 100;
      pushNotification(state, {
        title: `Price Alert: ${a.symbol}`,
        body: `${defName} is ${dayChange <= 0 ? "down" : "up"} ${Math.abs(dayChange).toFixed(1)}% today (${formatPct(dayChange)}). Price crossed ${a.condition === "ABOVE" ? "above" : "below"} your target ${formatNative(a.price, a.assetType === "STOCK" ? COMPANY_MAP[a.symbol].currency : "INR")}. Open your trading dashboard.`,
        app: "Trading",
        kind: "STOCK",
        targetTab: "markets",
      });
    }
  }
}

export function runBacktest(
  candles: Candle[],
  strategy: "buyhold" | "sma" | "rsi" | "momentum",
  initialCapital: number,
  positionPct: number,
  feePct = 0.001
) {
  if (!candles || candles.length < 28) {
    return { error: "Not enough candles to backtest (minimum 28 daily candles required)." };
  }
  const closes = candles.map((c) => c.c);
  const curve: { day: number; equity: number }[] = [];
  let cash = initialCapital;
  let qty = 0;
  let entryCost = 0;
  let trades = 0;
  let wins = 0;
  let peak = initialCapital;
  let maxDd = 0;
  const dailyReturns: number[] = [];
  let prevEq = initialCapital;

  const sma = (idx: number, n: number) => {
    if (idx < n - 1) return closes[idx];
    let s = 0;
    for (let k = idx - n + 1; k <= idx; k++) s += closes[k];
    return s / n;
  };
  const rsi = (idx: number, period = 14) => {
    let gains = 0;
    let losses = 0;
    for (let k = idx - period + 1; k <= idx; k++) {
      const d = closes[k] - closes[k - 1];
      if (d >= 0) gains += d;
      else losses -= d;
    }
    if (losses === 0) return 100;
    return 100 - 100 / (1 + gains / losses);
  };

  for (let i = 0; i < candles.length; i++) {
    const price = closes[i];
    if (i >= 22) {
      let buySignal = false;
      let sellSignal = false;
      if (strategy === "buyhold" && qty === 0 && i === 22) buySignal = true;
      if (strategy === "sma") {
        const fastNow = sma(i, 5);
        const slowNow = sma(i, 20);
        const fastPrev = sma(i - 1, 5);
        const slowPrev = sma(i - 1, 20);
        buySignal = fastPrev <= slowPrev && fastNow > slowNow;
        sellSignal = fastPrev >= slowPrev && fastNow < slowNow;
      } else if (strategy === "rsi") {
        buySignal = rsi(i) < 34;
        sellSignal = rsi(i) > 62;
      } else if (strategy === "momentum") {
        const mom20 = price / closes[i - 20] - 1;
        const prevMom = closes[i - 1] / closes[i - 21] - 1;
        buySignal = mom20 > 0.045 && prevMom <= 0.045;
        sellSignal = mom20 < -0.02;
      }
      if (buySignal && qty === 0 && cash > 1) {
        const budget = Math.min(cash, initialCapital * Math.min(1, Math.max(0.05, positionPct / 100)));
        const fee = budget * feePct;
        qty = (budget - fee) / price;
        entryCost = qty * price + fee;
        cash -= qty * price + fee;
        trades += 1;
      } else if (sellSignal && qty > 0) {
        const proceeds = qty * price * (1 - feePct);
        cash += proceeds;
        if (proceeds - entryCost > 0) wins += 1;
        qty = 0;
      }
    }
    const equity = cash + qty * price;
    peak = Math.max(peak, equity);
    maxDd = Math.max(maxDd, peak > 0 ? ((peak - equity) / peak) * 100 : 0);
    if (curve.length > 0) dailyReturns.push((equity - prevEq) / Math.max(1, prevEq));
    prevEq = equity;
    curve.push({ day: i, equity: Math.round(equity) });
  }
  const finalEquity = cash + qty * closes[closes.length - 1];
  const returnPct = ((finalEquity - initialCapital) / initialCapital) * 100;
  const benchmarkPct = ((closes[closes.length - 1] - closes[0]) / closes[0]) * 100;
  const mean = dailyReturns.reduce((a, b) => a + b, 0) / Math.max(1, dailyReturns.length);
  const sd = Math.sqrt(dailyReturns.reduce((s, r) => s + (r - mean) ** 2, 0) / Math.max(1, dailyReturns.length)) || 0.001;
  const sharpe = (mean / sd) * Math.sqrt(252);
  return {
    initialCapital,
    finalEquity: Math.round(finalEquity),
    returnPct: Number(returnPct.toFixed(2)),
    benchmarkPct: Number(benchmarkPct.toFixed(2)),
    winRate: trades > 0 ? Number(((wins / Math.max(1, trades)) * 100).toFixed(1)) : 0,
    maxDrawdownPct: Number(maxDd.toFixed(2)),
    trades,
    sharpe: Number(sharpe.toFixed(2)),
    curve,
    note: "Historical backtest on simulated daily candles. Past performance — real or simulated — does not guarantee future returns.",
  };
}

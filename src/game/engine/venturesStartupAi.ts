import type { GameState, StartupInvestment, TrainedModel, AiAgent, AssetType } from "../types";
import {
  STARTUP_MAP,
  LAB_LEVELS,
  AI_ARCHITECTURES,
  AI_DATASETS,
  AI_TARGETS,
  AGENT_TYPES,
} from "../data/ventures";
import { COMPANY_MAP, COMPANIES, CRYPTO_MAP, COINS } from "../data/market";
import { computeNetWorth, computeStageNumber, formatINR, getAgentEquity, getQuoteInr, getQuoteNative } from "../utils";
import { addMessageToThread, addMemory, addThreadChoices, meetNpc, pushNotification, rand, randNormal, uid } from "./core";
import { addNews, runBacktest } from "./market";

function founderSender(defId: string) {
  const def = STARTUP_MAP[defId];
  if (!def) return { name: "Startup Founder", role: "Founder (Fictional)", id: `ceo-${defId}` };
  return {
    name: def.founderName,
    role: `Founder & CEO — ${def.name} (Simulated Startup)`,
    id: def.npcCeoId || `ceo-${def.id}`,
  };
}

export function sendFounderMessage(state: GameState, startupId: string, text: string, choices?: { id: string; label: string }[]) {
  const def = STARTUP_MAP[startupId];
  if (!def) return;
  const info = founderSender(startupId);
  addMessageToThread(state, info.id, text, false, {
    senderName: info.name,
    role: info.role,
    category: "BUSINESS",
  });
  if (choices) addThreadChoices(state, info.id, choices);
  void addMemory;
}


function currentValuationCheck(inv: StartupInvestment, def: typeof STARTUP_MAP[string]): boolean {
  return inv.currentValuation >= def.valuation * 1.8 || (inv.investedTotal > 0 && inv.equityPct > 0 && (inv.equityPct / 100) * inv.currentValuation > inv.investedTotal * 3);
}

export function negotiateStartup(
  state: GameState,
  args: { startupId: string; amount: number; preMoney: number }
): { ok: boolean; message: string } {
  const def = STARTUP_MAP[args.startupId];
  if (!def) return { ok: false, message: "Startup not found." };
  const stage = computeStageNumber(state);
  if (stage < def.unlockStage) {
    return {
      ok: false,
      message: `${def.stageRound} private round opens in Stage ${def.unlockStage} (${def.unlockStage === 2 ? "The Growing Trader" : "The Professional Investor"}). Review the pitch deck and build capital first.`,
    };
  }
  const amount = Math.round(Number(args.amount));
  const preMoney = Number(args.preMoney);
  if (!Number.isFinite(amount) || amount < def.minInvestment) {
    return { ok: false, message: `Minimum ticket size for this simulated ${def.syndicate ? "syndicate" : "institutional"} deal is ${formatINR(def.minInvestment, true)}.` };
  }
  const existing = state.startupInvestments[def.id];
  const marketAsk = existing && existing.status === "ACTIVE" ? existing.currentValuation : def.valuation;
  if (!Number.isFinite(preMoney) || preMoney < marketAsk * 0.6 || preMoney > marketAsk * 1.4) {
    return { ok: false, message: `Keep valuation offers realistic (between ${formatINR(marketAsk * 0.6, true)} and ${formatINR(marketAsk * 1.4, true)} pre-money).` };
  }
  const discountAsked = (marketAsk - preMoney) / marketAsk;
  const sizeClout = Math.min(0.07, (amount / Math.max(1, marketAsk)) * 0.45);
  const maxDiscount = 0.07 + Math.min(0.06, state.skills.negotiation * 0.0025) + Math.min(0.04, state.reputation / 5000) + sizeClout;

  // Mark older unsignable open offers superseded
  for (const o of state.startupOffers) {
    if (o.startupId === def.id && (o.status === "TERMS_READY" || o.status === "COUNTERED")) {
      o.status = "REJECTED";
      o.note = "Superseded by a revised offer.";
    }
  }

  const id = uid("offer");
  if (discountAsked <= maxDiscount) {
    const eq = (amount / (preMoney + amount)) * 100;
    state.startupOffers.unshift({
      id,
      startupId: def.id,
      amount,
      preMoney,
      equityPct: Number(eq.toFixed(5)),
      status: "TERMS_READY",
      day: state.day,
      note: `Founder accepted your pre-money valuation of ${formatINR(preMoney, true)}.`,
    });
    state.skills.negotiation = Math.min(100, state.skills.negotiation + 0.6);
    sendFounderMessage(
      state,
      def.id,
      `Hello ${state.playerName}, thank you for taking the time to review our ${def.stageRound} pitch properly. We can accept a ${formatINR(preMoney, true)} pre-money valuation for your ${formatINR(amount, true)} commitment. Our legal team has prepared the simulated investment term sheet for review and signature. Regards,\n${def.founderName}\nFounder & CEO — ${def.name}`,
      [{ id: `sign-offer-${id}`, label: "Review & Sign Investment Agreement" }]
    );
    if (def.npcCeoId) {
      meetNpc(state, def.npcCeoId, "Connected through direct startup investment discussions");
      const ns = state.npcs[def.npcCeoId];
      if (ns) {
        ns.respect = Math.min(100, ns.respect + 4);
        addMemory(state, def.npcCeoId, `Discussed investing ${formatINR(amount, true)} into ${def.name}`, "BUSINESS");
      }
    }
    return { ok: true, message: `Offer accepted by ${def.founderName}! Term sheet ready to review and sign in the Pitch Desk → Agreement tab.` };
  }

  // Founder counter-offer
  const concession = Math.max(0.15, Math.min(0.85, 0.45 + state.skills.negotiation * 0.008));
  const counterPre = Math.round(preMoney + (marketAsk - preMoney) * concession);
  const counterEq = (amount / (counterPre + amount)) * 100;
  state.startupOffers.unshift({
    id,
    startupId: def.id,
    amount,
    preMoney: counterPre,
    equityPct: Number(counterEq.toFixed(5)),
    status: "COUNTERED",
    day: state.day,
    note: `Counter-offer from ${def.founderName}: ${formatINR(counterPre, true)} pre-money.`,
  });
  state.skills.negotiation = Math.min(100, state.skills.negotiation + 1.1);
  sendFounderMessage(
    state,
    def.id,
    `Hello ${state.playerName},\n\nI appreciate your interest in ${def.name} and the thought behind your valuation analysis. However, we are not able to accept ${formatINR(preMoney, true)} pre-money — our traction (${formatINR(def.revenueMonthly, true)} MRR) and pipeline justify holding closer to ${formatINR(marketAsk, true)}.\n\nHere is our revised position: ${formatINR(counterPre, true)} pre-money, giving you approximately ${counterEq.toFixed(2)}% equity for ${formatINR(amount, true)}.\n\nYou can accept this counter-offer or come back with one final revised valuation.\n\nRegards,\n${def.founderName}\nFounder & CEO — ${def.name}`,
    [{ id: `sign-offer-${id}`, label: "Accept Counter & Review Agreement" }]
  );
  return {
    ok: true,
    message: `${def.founderName} sent a counter-offer: ${formatINR(counterPre, true)} pre-money (~${counterEq.toFixed(2)}% equity). Accept the counter or make one more revised offer.`,
  };
}

function infoId(startupId: string) {
  const def = STARTUP_MAP[startupId];
  return def?.npcCeoId || `ceo-${startupId}`;
}

export function signStartupDeal(state: GameState, args: { offerId: string }): { ok: boolean; message: string; ledger?: { category: string; description: string; amount: number } } {
  const offer = state.startupOffers.find((o) => o.id === args.offerId);
  if (!offer) return { ok: false, message: "Offer not found or expired." };
  if (offer.status !== "TERMS_READY" && offer.status !== "COUNTERED") {
    return { ok: false, message: "This term sheet is no longer open. Send a fresh investment offer." };
  }
  const def = STARTUP_MAP[offer.startupId];
  if (!def) return { ok: false, message: "Startup not found." };
  const stage = computeStageNumber(state);
  if (stage < def.unlockStage) return { ok: false, message: `Requires Stage ${def.unlockStage} investor standing.` };
  if (offer.amount < def.minInvestment) return { ok: false, message: "Below minimum ticket size." };
  if (state.cash < offer.amount) return { ok: false, message: `You need ${formatINR(offer.amount, true)} liquid cash in your bank account to sign and fund.` };

  state.cash -= offer.amount;
  offer.status = "SIGNED";
  offer.note = `${offer.note || ""} Signed on Day ${state.day}.`.trim();

  const postMoney = offer.preMoney + offer.amount;
  const roundTotalForDilution = Math.max(offer.amount, Math.min(def.fundingTarget, offer.preMoney * 0.22));
  const newSharesPct = (offer.amount / (offer.preMoney + roundTotalForDilution)) * 100;
  const existing = state.startupInvestments[def.id];
  let stake: StartupInvestment;

  if (existing && existing.status === "ACTIVE") {
    const dilutedOld = existing.equityPct * (offer.preMoney / (offer.preMoney + roundTotalForDilution));
    existing.investedTotal += offer.amount;
    existing.equityPct = Number((dilutedOld + newSharesPct).toFixed(4));
    existing.entryValuation = (existing.investedTotal / Math.max(0.0001, existing.equityPct / 100));
    existing.currentValuation = offer.preMoney;
    existing.runwayMonths += Math.max(6, Math.min(18, (offer.amount * 2.2) / Math.max(1, def.burnMonthly)));
    existing.lastUpdateDay = state.day;
    existing.boardSeat = existing.boardSeat || offer.amount >= 20000000;
    stake = existing;
  } else {
    stake = {
      startupId: def.id,
      investedTotal: offer.amount,
      equityPct: Number(((offer.amount / postMoney) * 100).toFixed(4)),
      entryValuation: offer.preMoney,
      currentValuation: offer.preMoney,
      revenueMonthly: def.revenueMonthly,
      burnMonthly: Math.round(def.burnMonthly * 1.75),
      runwayMonths: (() => { const pool = (def.burnMonthly - def.revenueMonthly * 0.5) * 6 + roundTotalForDilution; const netBurnPost = Math.max(300000, Math.round(def.burnMonthly * 1.75) - def.revenueMonthly * 0.65); return Math.round(Math.max(15, Math.min(34, pool / netBurnPost))); })(),
      investedDay: state.day,
      lastUpdateDay: state.day,
      boardSeat: offer.amount >= def.fundingTarget * 0.25,
      status: "ACTIVE",
      dividendsReceived: 0,
      exitProceeds: 0,
      roundCount: 0,
      notes: [`Funded ${def.stageRound} round at ${formatINR(offer.preMoney, true)} pre-money.`],
    };
    state.startupInvestments[def.id] = stake;
  }

  state.agreements.unshift({
    startupId: def.id,
    day: state.day,
    amount: offer.amount,
    preMoneyValuation: offer.preMoney,
    equityPct: stake.equityPct,
    round: def.stageRound,
    terms: def.terms,
  });

  state.emails.unshift({
    id: uid("eml"),
    day: state.day,
    from: "Shakti Legal Escrow — Simulated Investment Desk",
    subject: `Signed Share Subscription Agreement: ${def.name} (${formatINR(offer.amount, true)})`,
    tag: "CONTRACT",
    read: false,
    body: `SIMULATED INVESTMENT AGREEMENT — FOR IN-GAME ENTERTAINMENT ONLY (Private startups in this game are fictional and do not represent real securities).\n\nInvestor: ${state.playerName}\nCompany: ${def.name} (${def.city}) — fictional private entity\nFunding Round: ${def.stageRound}\nInvestment Amount: ${formatINR(offer.amount)}\nAgreed Pre-Money Valuation: ${formatINR(offer.preMoney)}\nPost-Money Valuation (your subscription basis): ${formatINR(postMoney)}\nInitial Subscription Equity: ${((offer.amount / postMoney) * 100).toFixed(3)}%\nCurrent Total Stake After Any Dilution: ${stake.equityPct.toFixed(3)}%\n\nKey Terms:\n${def.terms.map((t, i) => `${i + 1}. ${t}`).join("\n")}\n\nRisk Warning: Private investments are illiquid. You may lose up to 100% of invested capital through startup failure, dilution or adverse market conditions.`,
  });

  state.reputation = Math.min(1000, state.reputation + (def.unlockStage >= 3 ? 8 : 3));
  state.businessContacts.push(def.founderName);
  pushNotification(state, {
    title: `Investment Signed • ${def.name}`,
    body: `You invested ${formatINR(offer.amount, true)} for ${stake.equityPct.toFixed(2)}% equity (pre-money ${formatINR(offer.preMoney, true)}). ${def.founderName} has sent a personal note.`,
    app: "Messages",
    kind: "CEO",
    targetTab: "startups",
    refId: def.id,
  });
  sendFounderMessage(
    state,
    def.id,
    `Hello,\n\nI wanted to personally thank you for believing in our company. Your investment of ${formatINR(offer.amount, true)} gives us the opportunity to accelerate our development and expand our team.\n\nWe would love to invite you to our headquarters in ${def.city} for a private investor meeting. Your updated stake is approximately ${stake.equityPct.toFixed(2)}%.\n\nRegards,\n${def.founderName}\nFounder & CEO — ${def.name}\n\n(Note: ${def.name} and this message are fictional in-game characters and scenarios.)`,
    def.npcCeoId ? [{ id: `visit-founder-${def.id}`, label: "Accept Private HQ Meeting Invite" }] : undefined
  );
  return {
    ok: true,
    message: `Invested ${formatINR(offer.amount, true)} in ${def.name}! You now hold ${stake.equityPct.toFixed(2)}% equity.`,
    ledger: { category: "STARTUP", description: `Startup investment in ${def.name} (${def.stageRound})`, amount: -offer.amount },
  };
}

export function followOnStartup(state: GameState, args: { startupId: string; amount: number }): { ok: boolean; message: string } {
  const inv = state.startupInvestments[args.startupId];
  const def = STARTUP_MAP[args.startupId];
  if (!inv || !def || inv.status !== "ACTIVE") return { ok: false, message: "No active position in this startup." };
  const amount = Math.max(def.minInvestment * 0.5, Number(args.amount) || 0);
  if (state.cash < amount) return { ok: false, message: `Insufficient cash (need ${formatINR(amount, true)}).` };
  // Pro-rata participation price based on current fair value valuation with small premium for next round
  const roundPre = inv.currentValuation;
  const roundTotal = Math.max(amount, def.fundingTarget * 0.7);
  state.cash -= amount;
  inv.equityPct = inv.equityPct * (roundPre / (roundPre + roundTotal)) + (amount / (roundPre + roundTotal)) * 100;
  inv.equityPct = Number(inv.equityPct.toFixed(5));
  inv.investedTotal += amount;
  inv.currentValuation = roundPre * 1.12;
  inv.runwayMonths += Math.max(10, (amount / Math.max(1, def.burnMonthly)) * 0.8 + 10);
  inv.lastUpdateDay = state.day;
  inv.notes.unshift(`Participated in follow-on round on Day ${state.day} with ${formatINR(amount, true)}.`);
  sendFounderMessage(state, def.id, `Thank you for backing us again in this follow-on round, ${state.playerName}. Your additional ${formatINR(amount, true)} extends our runway to roughly ${Math.round(inv.runwayMonths)} months and strengthens our balance sheet for the next milestone.`);
  return { ok: true, message: `Follow-on investment of ${formatINR(amount, true)} complete. Updated equity: ${inv.equityPct.toFixed(2)}%.` };
}

export function exitStartup(state: GameState, args: { startupId: string; mode?: "WINDOW" | "SECONDARY" }): { ok: boolean; message: string } {
  const inv = state.startupInvestments[args.startupId];
  const def = STARTUP_MAP[args.startupId];
  if (!inv || !def || inv.status !== "ACTIVE") return { ok: false, message: "No active stake available to sell." };
  let proceeds = 0;
  if (args.mode === "SECONDARY") {
    if (state.day - inv.investedDay < 25) return { ok: false, message: "Private shares are locked up; secondary buyers are available after holding 25+ game days." };
    const buyerDiscount = 0.28; // 28% liquidity discount in private secondary market
    const stakeVal = (inv.equityPct / 100) * inv.currentValuation;
    proceeds = Math.round(stakeVal * (1 - buyerDiscount));
  } else {
    if (!inv.exitOfferValue || !inv.exitDeadlineDay || state.day > inv.exitDeadlineDay) {
      return { ok: false, message: "No active acquisition or tender exit window right now. Hold for growth, dividends or seek a discounted secondary sale." };
    }
    proceeds = Math.round(inv.exitOfferValue);
  }
  state.cash += proceeds;
  inv.exitProceeds += proceeds;
  inv.status = inv.exitOfferValue && args.mode !== "SECONDARY" ? "ACQUIRED" : inv.status;
  inv.notes.unshift(`Exited stake on Day ${state.day} for ${formatINR(proceeds, true)}.`);
  const netPnl = proceeds - inv.investedTotal;
  if (args.mode === "SECONDARY") {
    // Partial/full secondary sells full stake for simplicity of clear ownership ledger
    inv.equityPct = 0;
    inv.status = "ACQUIRED";
  } else {
    inv.equityPct = 0;
    inv.currentValuation = 0;
  }
  inv.exitOfferValue = undefined;
  inv.exitDeadlineDay = undefined;
  state.reputation = Math.min(1000, state.reputation + (netPnl > 0 ? 12 : 2));
  state.followers += netPnl > 0 ? 1200 : 150;
  pushNotification(state, {
    title: netPnl >= 0 ? `Startup Exit Profit: +${formatINR(netPnl, true)}` : `Startup Exit at Loss: ${formatINR(netPnl, true)}`,
    body: `${def.name} exit completed for ${formatINR(proceeds, true)} vs invested ${formatINR(inv.investedTotal, true)}. Proceeds credited to bank.`,
    app: "Portfolio",
    kind: "ACHIEVEMENT",
    targetTab: "startups",
  });
  sendFounderMessage(
    state,
    def.id,
    netPnl >= 0
      ? `It has been a pleasure building alongside you, ${state.playerName}. Thank you for your conviction from the early days of ${def.name}. The settlement of ${formatINR(proceeds, true)} for your ${def.name} shares has been processed through the simulated escrow agent.`
      : `Thank you for being part of the ${def.name} journey. The simulated secondary settlement of ${formatINR(proceeds, true)} has cleared to your bank account. I appreciate your professionalism.`
  );
  return { ok: true, message: `Stake exit completed: ${formatINR(proceeds)} received (P&L ${formatINR(netPnl)}).` };
}

export function tickStartupsWeekly(state: GameState) {
  const regimeVentureMult = state.regime === "Bull Market" ? 1.35 : state.regime === "Bear Market" ? 0.55 : state.regime === "Market Crash" ? 0.2 : 0.95;
  for (const inv of Object.values(state.startupInvestments)) {
    if (inv.status !== "ACTIVE") continue;
    const def = STARTUP_MAP[inv.startupId];
    if (!def) continue;
    // Revenue execution driven by growth stage, macro and stochastic execution
    const executionShock = randNormal(state) * 0.045; // weekly stdev 4.5%
    const weeklyGrowth = (def.growthRateMonthly / 4.33) * regimeVentureMult * (0.5 + rand(state) * 1.2) + executionShock;
    inv.revenueMonthly = Math.max(0, inv.revenueMonthly * Math.max(0.7, 1 + Math.max(-0.16, Math.min(0.22, weeklyGrowth))));
    inv.burnMonthly *= 1.0025; // salary inflation & modest team growth

    // Runway burn — scales with net burn vs original burn ratio
    const baseBurnGap = Math.max(100000, def.burnMonthly - def.revenueMonthly * 0.5);
    const netBurnNow = Math.max(0, inv.burnMonthly - inv.revenueMonthly * 0.85);
    const burnIntensity = Math.max(0.2, Math.min(3.5, (inv.burnMonthly - inv.revenueMonthly * 0.8) / Math.max(100000, inv.burnMonthly * 0.38)));
    inv.runwayMonths -= (7 / 30) * burnIntensity;

    // Private valuation reprices quarterly/steps around revenue momentum, not straight up
    const multipleSentiment = (state.regime === "Bull Market" ? 0.012 : state.regime === "Bear Market" ? -0.018 : 0) + randNormal(state) * 0.022;
    inv.currentValuation = Math.max(1000000, inv.currentValuation * (1 + weeklyGrowth * 0.35 + multipleSentiment));

    // Follow-on funding rounds & dilution
    const heldDays = state.day - inv.investedDay;
    if (heldDays > 55 && state.day - inv.lastUpdateDay >= 135 && (inv.runwayMonths < 12 || inv.revenueMonthly > def.revenueMonthly * 1.5) && rand(state) < 0.16 * regimeVentureMult) {
      const goodRound = inv.revenueMonthly >= def.revenueMonthly * 0.9 && rand(state) > 0.2;
      const pre = goodRound ? inv.currentValuation * (1.05 + rand(state) * 0.3) : inv.currentValuation * (0.55 + rand(state) * 0.25);
      const roundSize = def.fundingTarget * (0.7 + rand(state) * 0.6);
      const oldPct = inv.equityPct;
      inv.equityPct = Number((inv.equityPct * (pre / (pre + roundSize))).toFixed(5));
      inv.currentValuation = Math.round(pre);
      inv.runwayMonths += 20 + Math.round(rand(state) * 16);
      inv.lastUpdateDay = state.day;
      inv.roundCount += 1;
      inv.notes.unshift(`${goodRound ? "Up" : "Down"} round closed on Day ${state.day}: ${formatINR(pre, true)} pre-money; stake diluted ${oldPct.toFixed(2)}% → ${inv.equityPct.toFixed(2)}%.`);
      pushNotification(state, {
        title: `${def.name} ${goodRound ? "Raises New Round" : "Raises Down Round"}`,
        body: `New funding closed at ${formatINR(pre, true)} pre-money. Non-participating stakes diluted from ${oldPct.toFixed(4)}% to ${inv.equityPct.toFixed(4)}%.`,
        app: "Ventures",
        kind: "CEO",
        targetTab: "startups",
      });
      sendFounderMessage(
        state,
        def.id,
        `Business update for our shareholders: we have just closed a new ${goodRound ? "funding" : "bridge funding"} round of ${formatINR(roundSize, true)} at ${formatINR(pre, true)} pre-money valuation. It extends our runway to ~${Math.round(inv.runwayMonths)} months. Your non-participating equity moved from ${oldPct.toFixed(2)}% to ${inv.equityPct.toFixed(4)}% due to new-share dilution. We would love to discuss strategy with you.`
      );
    }

    // Runway emergency / bridge failure risk
    if (inv.runwayMonths < 3 && rand(state) < 0.28) {
      inv.notes.unshift(`Runway warning on Day ${state.day}: less than 3 months of cash runway.`);
      if (inv.runwayMonths < 0.4 || rand(state) < 0.3) {
        inv.status = "FAILED";
        inv.currentValuation = 0;
        const lost = inv.investedTotal;
        inv.equityPct = 0;
        pushNotification(state, {
          title: `Startup Shut Down • ${def.name}`,
          body: `Your investment in ${def.name} (${formatINR(lost, true)} invested) failed after running out of runway. Capital loss 100% of stake value.`,
          app: "Ventures",
          kind: "BANKING",
          targetTab: "startups",
        });
        sendFounderMessage(state, def.id, `${state.playerName}, I am deeply sorry to write with terrible news. Despite our team's efforts, ${def.name} could not close a bridge round and our cash runway reached zero. After settling creditors and payroll, there is nothing left for equity holders. We have had to wind down operations. Thank you for believing in us — I take full responsibility.`);
        state.reputation = Math.max(0, state.reputation - 1);
        continue;
      }
    }

    // Catastrophic biotech/clinical/launch failure chance tied to sector risk
    const catRisk = def.category === "Biotechnology" ? 0.0035 : def.category === "Space Technology" ? 0.003 : 0.0012;
    if (heldDays > 30 && rand(state) < catRisk * (state.regime === "Bear Market" ? 2 : 1)) {
      inv.status = "FAILED";
      inv.currentValuation = 0;
      inv.equityPct = 0;
      pushNotification(state, {
        title: `Critical Failure • ${def.name}`,
        body: `${def.category === "Biotechnology" ? "Lead trial failed safety endpoints" : def.category === "Space Technology" ? "Primary launch and payload deployment failed" : "Major product failure and key customer loss"} forced ${def.name} to liquidate.`,
        app: "Ventures",
        kind: "BANKING",
        targetTab: "startups",
      });
      sendFounderMessage(state, def.id, `With heavy heart, I must share that ${def.name} suffered a fundamental, unrecoverable technical milestone failure. Liquidation proceeds go to senior creditors first. As common/preferred equity holders, we are recording a full write-off.`);
      continue;
    }

    // Dividends for cash-generative companies
    if ((inv.revenueMonthly > inv.burnMonthly * 1.15 || def.id === "solaragrid") && heldDays > 120 && state.day % 90 < 7) {
      const divGross = inv.revenueMonthly * 0.9 * (inv.equityPct / 100) * 0.2;
      if (divGross > 1000) {
        const net = Math.round(divGross * 0.9);
        state.cash += net;
        inv.dividendsReceived += net;
        pushNotification(state, { title: `Startup Dividend: ${formatINR(net)}`, body: `${def.name} distributed quarterly shareholder dividend (${formatINR(net)} net of TDS).`, app: "Banking", kind: "BANKING", targetTab: "startups" });
      }
    }

    // Full-company strategic acquisition with shareholder buyout proceeds (simulated vote completed)
    if (heldDays >= 130 && currentValuationCheck(inv, def) && rand(state) < 0.0055 * regimeVentureMult) {
      const grossProceeds = Math.round((inv.equityPct / 100) * inv.currentValuation * 1.45);
      const tax = grossProceeds > inv.investedTotal ? Math.round((grossProceeds - inv.investedTotal) * 0.125) : 0;
      const netProceeds = grossProceeds - tax;
      state.cash += netProceeds;
      inv.exitProceeds += netProceeds;
      inv.status = "ACQUIRED";
      inv.currentValuation = 0;
      inv.equityPct = 0;
      inv.exitOfferValue = undefined;
      inv.exitDeadlineDay = undefined;
      inv.notes.unshift(`Company acquired in strategic buyout on Day ${state.day}. Net proceeds ${formatINR(netProceeds, true)} paid out.`);
      pushNotification(state, {
        title: `Acquisition Exit: ${def.name}`,
        body: `${def.name} was acquired! Your net proceeds ${formatINR(netProceeds, true)} (vs ${formatINR(inv.investedTotal, true)} invested) have been wired to your bank.`,
        app: "Ventures",
        kind: "ACHIEVEMENT",
        targetTab: "startups",
      });
      sendFounderMessage(state, def.id, `${state.playerName}, I am thrilled to share that ${def.name} has been acquired! It is a remarkable milestone for our team and our shareholders. Your share of acquisition proceeds (${formatINR(netProceeds, true)} after simulated capital-gains tax) has cleared to your account. Thank you for believing in me from the early days!`);
      state.reputation = Math.min(1000, state.reputation + 16);
      continue;
    }

    // Strategic acquisition or tender exit window generation
    const currentStakeVal = (inv.equityPct / 100) * inv.currentValuation;
    if (heldDays >= 85 && !inv.exitOfferValue && rand(state) < (inv.currentValuation > inv.entryValuation * 1.5 ? 0.032 : 0.012)) {
      const offerValue = Math.round(currentStakeVal * (1.35 + rand(state) * 2.4));
      inv.exitOfferValue = offerValue;
      inv.exitDeadlineDay = state.day + 21;
      const acquiringFirm = ["Helios Global Partners", "Titan Summit Holdings", "Pacific Crest Capital", "AstraNova Strategic Group", "Meridian Industrial Fund"][Math.floor(rand(state) * 5)];
      pushNotification(state, {
        title: `Acquisition / Tender Offer: ${def.name}`,
        body: `Simulated strategic buyer ${acquiringFirm} offered ${formatINR(offerValue, true)} for your stake (you invested ${formatINR(inv.investedTotal, true)}). Offer valid 21 game days.`,
        app: "Ventures",
        kind: "CEO",
        targetTab: "startups",
      });
      sendFounderMessage(state, def.id, `Strategic update (simulated): we have received a formal acquisition and minority-shareholder buyout proposal from ${acquiringFirm}. Under our shareholder agreement, investors have 21 days to participate on equal pro-rata terms. Your exit payout would be ${formatINR(offerValue, true)}. Open your Startup Portfolio to review and accept or keep holding.`);
      void computeNetWorth;
    }
    if (inv.exitDeadlineDay && state.day > inv.exitDeadlineDay) {
      inv.exitOfferValue = undefined;
      inv.exitDeadlineDay = undefined;
      inv.notes.unshift(`Exit tender window expired on Day ${inv.exitDeadlineDay || state.day} without participation.`);
    }
  }
}

// ==================== AI LAB ====================

export function upgradeLab(state: GameState): { ok: boolean; message: string } {
  if (state.labLevel >= 5) return { ok: false, message: "Your AI infrastructure is already at Level 5 (maximum)." };
  const next = LAB_LEVELS[state.labLevel]; // index labLevel = next level (level 1 index 0)
  if (!next) return { ok: false, message: "Invalid lab tier." };
  if (state.cash < next.cost) return { ok: false, message: `Need ${formatINR(next.cost, true)} liquid cash to build ${next.name}.` };
  state.cash -= next.cost;
  state.labLevel = next.level;
  state.reputation = Math.min(1000, state.reputation + next.level * 6);
  state.skills.coding = Math.min(100, state.skills.coding + 5);
  if (next.level === 2 && !state.milestonesHit.includes("ai-lab-2")) state.milestonesHit.push("ai-lab-2");
  pushNotification(state, {
    title: `AI Lab Upgraded to Level ${next.level}`,
    body: `${next.name} commissioned. Hardware: ${next.hardware}. New model architectures unlocked.`,
    app: "AI Lab",
    kind: "ACHIEVEMENT",
    targetTab: "ailab",
  });
  return { ok: true, message: `Commissioned ${next.name} for ${formatINR(next.cost, true)}!` };
}

export function estimateTrainingCost(level: number, archId: string, datasetId: string, epochs: number, computePct: number, learningRate: number): { cost: number; ticks: number } {
  const arch = AI_ARCHITECTURES.find((a) => a.id === archId) || AI_ARCHITECTURES[0];
  const ds = AI_DATASETS.find((d) => d.id === datasetId) || AI_DATASETS[0];
  const baseByLevel = [0, 3200, 36000, 210000, 1150000, 4200000];
  const cost = Math.round((baseByLevel[level] || 5000) * (epochs / 45) * (0.45 + computePct / 100) * ds.costMult * (0.85 + arch.complexity * 0.1));
  const hwPower = LAB_LEVELS[level - 1]?.computePower || 10;
  const effPower = hwPower * (computePct / 100) * (learningRate <= 0 || learningRate > 0.5 ? 0.8 : 1);
  const rawTicks = Math.round((10 + epochs * 0.45 * arch.complexity) / Math.max(0.3, effPower / 12));
  const ticks = Math.max(4, Math.min(72, rawTicks));
  return { cost, ticks };
}

export function trainModel(
  state: GameState,
  args: { name?: string; architecture: string; dataset: string; target: string; epochs: number; learningRate: number; trainSplit: number; computePct: number }
): { ok: boolean; message: string } {
  const arch = AI_ARCHITECTURES.find((a) => a.id === args.architecture);
  const ds = AI_DATASETS.find((d) => d.id === args.dataset);
  const tgt = AI_TARGETS.find((t) => t.id === args.target);
  if (!arch || !ds || !tgt) return { ok: false, message: "Choose a valid architecture, dataset and target." };
  const lab = LAB_LEVELS[state.labLevel - 1];
  if (arch.minLevel > state.labLevel || arch.minLevel > lab.maxArch) {
    return { ok: false, message: `${arch.name} requires AI Lab Level ${arch.minLevel}. Upgrade your lab hardware first.` };
  }
  if (ds.minLevel > state.labLevel) {
    return { ok: false, message: `${ds.name} requires AI Lab Level ${ds.minLevel} data pipelines.` };
  }
  const epochs = Math.max(5, Math.min(250, Math.round(Number(args.epochs) || 40)));
  const lr = Math.max(0.00001, Math.min(1, Number(args.learningRate) || 0.005));
  const trainSplit = Math.max(0.5, Math.min(0.92, Number(args.trainSplit) || 0.8));
  const computePct = Math.max(10, Math.min(100, Number(args.computePct) || 70));
  const { cost, ticks } = estimateTrainingCost(state.labLevel, arch.id, ds.id, epochs, computePct, lr);
  if (state.cash < cost) return { ok: false, message: `Need ${formatINR(cost)} to pay electricity / simulated cloud training costs.` };
  if (state.models.some((m) => m.status === "TRAINING")) return { ok: false, message: "One model is already training on your compute cluster. Fast-forward time or let it finish." };
  state.cash -= cost;
  const model: TrainedModel = {
    id: uid("mdl"),
    name: (args.name || "").trim() || `${arch.name.split(" ")[0]}-${state.models.length + 1}`,
    architecture: arch.id,
    dataset: ds.id,
    target: tgt.id,
    epochs,
    learningRate: lr,
    trainSplit,
    computePct,
    createdDay: state.day,
    status: "TRAINING",
    remainingTicks: ticks,
    totalTicks: ticks,
    trainAccuracy: 0,
    valAccuracy: 0,
    overfitScore: 0,
    backtestReturnPct: 0,
    sharpe: 0,
    maxDrawdownPct: 0,
    costPaid: cost,
  };
  state.models.unshift(model);
  return { ok: true, message: `Started training "${model.name}" for ${formatINR(cost)} compute/power cost. Time required: ${(ticks * 15 / 60).toFixed(1)} game hours.` };
}

export function tickTrainingProgress(state: GameState, ticksAdvanced: number) {
  for (const m of state.models) {
    if (m.status !== "TRAINING") continue;
    m.remainingTicks = Math.max(0, m.remainingTicks - ticksAdvanced);
    if (m.remainingTicks <= 0) finishTrainingModel(state, m);
  }
}

function finishTrainingModel(state: GameState, m: TrainedModel) {
  m.status = "READY";
  const arch = AI_ARCHITECTURES.find((a) => a.id === m.architecture) || AI_ARCHITECTURES[0];
  const ds = AI_DATASETS.find((d) => d.id === m.dataset) || AI_DATASETS[0];
  const tgt = AI_TARGETS.find((t) => t.id === m.target) || AI_TARGETS[0];
  const lab = LAB_LEVELS[state.labLevel - 1];

  // Sweet spot for epochs depends on dataset noise and complexity
  const sweetEpochs = Math.max(18, 70 - arch.complexity * 8 + ds.noise * 5);
  const epochDiff = (m.epochs - sweetEpochs) / sweetEpochs;
  const overfitFromEpochs = epochDiff > 0 ? Math.min(0.75, epochDiff * arch.overfitFactor * 4.5) : Math.min(0, epochDiff * 0.2);
  const overfitFromSplit = Math.max(0, m.trainSplit - 0.82) * 1.8 + Math.max(0, 0.65 - m.trainSplit) * 0.9;
  const overfitScore = Math.max(0.01, Math.min(0.98, overfitFromEpochs + overfitFromSplit + arch.overfitFactor * (rand(state) * 2.5)));

  // Learning rate sweet spot differs for trees vs neural nets
  let lrQuality = 1;
  if (m.architecture === "linear" || m.architecture === "trees") {
    lrQuality = m.learningRate >= 0.01 && m.learningRate <= 0.25 ? 1.03 : m.learningRate < 0.001 ? 0.85 : 0.92;
  } else {
    lrQuality = m.learningRate >= 0.0003 && m.learningRate <= 0.006 ? 1.06 : m.learningRate > 0.03 ? 0.75 : 0.88;
  }
  const computeAdequacy = Math.min(1.15, (lab.computePower * (m.computePct / 100)) / (20 + arch.complexity * 16));
  const computeBonus = (computeAdequacy - 0.8) * 0.035;
  const codingSkillBonus = Math.min(0.025, state.skills.coding * 0.00035);

  const baseEdge = (arch.baseSkill - 0.5) * (ds.quality * 0.85) + computeBonus + codingSkillBonus;
  const underfitPenalty = m.epochs < 15 ? 0.025 : 0;
  let valAcc = 0.5 + baseEdge * lrQuality / tgt.difficulty - overfitScore * 0.14 - underfitPenalty + randNormal(state) * 0.012;
  const maxRealisticVal = tgt.id === "volatility" ? 0.73 : tgt.id === "crypto-regime" ? 0.62 : 0.645;
  m.valAccuracy = Number(Math.max(0.455, Math.min(maxRealisticVal, valAcc)).toFixed(4));
  m.trainAccuracy = Number(Math.min(0.985, m.valAccuracy + overfitScore * 0.32).toFixed(4));
  m.overfitScore = Number(overfitScore.toFixed(3));

  // Backtest return on historical market windows: derived from edge vs noise, fees, overfit penalty
  const edgeAnnual = (m.valAccuracy - 0.5) * 1.65 * (1 - overfitScore * 1.4) - 0.045; // 4.5% estimated annual friction
  m.backtestReturnPct = Number(((edgeAnnual + randNormal(state) * 0.06) * 100).toFixed(2));
  m.sharpe = Number(Math.max(-2.2, ((m.valAccuracy - 0.5) * 9 - overfitScore * 1.5 + randNormal(state) * 0.35)).toFixed(2));
  m.maxDrawdownPct = Number(Math.max(3, (0.18 - (m.valAccuracy - 0.5) * 1.3) * 100 + overfitScore * 22).toFixed(1));

  state.skills.coding = Math.min(100, state.skills.coding + 1.5);
  state.skills.finance = Math.min(100, state.skills.finance + 1.2);
  pushNotification(state, {
    title: `Model Ready: ${m.name}`,
    body: `Validation accuracy ${(m.valAccuracy * 100).toFixed(1)}% • Backtest ${m.backtestReturnPct >= 0 ? "+" : ""}${m.backtestReturnPct.toFixed(1)}% • Overfit risk ${(m.overfitScore * 100).toFixed(0)}%. High past accuracy ≠ guaranteed future profit.`,
    app: "AI Lab",
    kind: "ACHIEVEMENT",
    targetTab: "ailab",
  });
}

export function computeAgentBacktest(state: GameState, type: string, risk: number) {
  const candles = type === "crypto" ? state.cryptos.BTC.history : state.stocks.NVDA.history.slice(-110);
  const strat = type === "longterm" || type === "conservative" ? "buyhold" : type === "swing" ? "momentum" : type === "news" ? "rsi" : "sma";
  const res = runBacktest(candles, strat, 100000, Math.max(10, Math.min(80, risk * 70)), 0.002);
  if ("error" in res) return { returnPct: 0, winRate: 0, maxDrawdownPct: 0, trades: 0 };
  return { returnPct: res.returnPct, winRate: res.winRate, maxDrawdownPct: res.maxDrawdownPct, trades: res.trades };
}

export function createAgent(
  state: GameState,
  args: { name?: string; type: string; modelId?: string; capital: number; riskTolerance: number; maxPositionPct: number; stopLossPct: number; dailyLossLimitPct: number; tradesPerDayLimit: number }
): { ok: boolean; message: string } {
  const def = AGENT_TYPES.find((a) => a.id === args.type);
  if (!def) return { ok: false, message: "Choose a valid agent strategy." };
  if (state.labLevel < def.minLab) return { ok: false, message: `${def.name} requires AI Lab Level ${def.minLab}.` };
  const capital = Math.round(Number(args.capital));
  if (!Number.isFinite(capital) || capital < 20000) return { ok: false, message: "Minimum starting capital per agent is ₹20,000." };
  if (state.cash < capital) return { ok: false, message: `Insufficient liquid cash (need ${formatINR(capital)}).` };
  const risk = Math.max(0.1, Math.min(1, Number(args.riskTolerance) || def.defaultRisk));
  const maxPos = Math.max(0.03, Math.min(0.35, Number(args.maxPositionPct) || def.defaultMaxPos));
  const sl = Math.max(0.01, Math.min(0.25, Number(args.stopLossPct) || def.stopLoss));
  const dailyLoss = Math.max(0.005, Math.min(0.1, Number(args.dailyLossLimitPct) || def.dailyLoss));
  const tpd = Math.max(1, Math.min(15, Math.round(Number(args.tradesPerDayLimit) || def.tradesPerDay)));
  if (maxPos > 0.35) return { ok: false, message: "Max position size cannot exceed 35% of agent equity (safety guardrail)." };

  state.cash -= capital;
  const agent: AiAgent = {
    id: uid("agt"),
    name: (args.name || "").trim() || `${def.name.split(" ")[0]}-${state.agents.length + 1}`,
    type: def.id,
    modelId: args.modelId || undefined,
    allocatedCapital: capital,
    cash: capital,
    holdings: {},
    riskTolerance: risk,
    maxPositionPct: maxPos,
    stopLossPct: sl,
    dailyLossLimitPct: dailyLoss,
    tradesPerDayLimit: tpd,
    status: "PAUSED",
    startDay: state.day,
    startOfDayEquity: capital,
    lastDay: state.day,
    realizedPnl: 0,
    tradesCount: 0,
    tradesToday: 0,
    equityCurve: [capital],
    errorLog: ["Agent initialized in PAUSED mode with strict position & daily-loss limits. Press START to deploy."],
    backtest: computeAgentBacktest(state, def.id, risk),
  };
  if (args.modelId) {
    const m = state.models.find((x) => x.id === args.modelId && x.status === "READY");
    if (m) agent.backtest = { returnPct: m.backtestReturnPct, winRate: Math.round(m.valAccuracy * 100), maxDrawdownPct: m.maxDrawdownPct, trades: m.epochs };
  }
  state.agents.unshift(agent);
  return { ok: true, message: `Created agent "${agent.name}" with ₹${capital.toLocaleString("en-IN")} ring-fenced capital (currently PAUSED).` };
}

export function controlAgent(state: GameState, args: { agentId: string; command: "START" | "PAUSE" | "STOP" | "SHUTDOWN" }): { ok: boolean; message: string } {
  const a = state.agents.find((x) => x.id === args.agentId);
  if (!a) return { ok: false, message: "Agent not found." };
  if (args.command === "START") {
    if (a.status === "STOPPED" && a.cash <= 0) {
      return { ok: false, message: "This agent was closed out with zero capital. Create a new agent or use a different agent wallet." };
    }
    a.status = "RUNNING";
    if (a.startOfDayEquity <= 0) a.startOfDayEquity = getAgentEquity(state, a);
    a.errorLog.unshift(`Started by ${state.playerName} on Day ${state.day}. Risk guardrails active.`);
  } else if (args.command === "PAUSE") {
    a.status = "PAUSED";
    a.errorLog.unshift("Paused new order placement. Existing positions remain monitored by stop-loss rules.");
  } else if (args.command === "STOP") {
    // Liquidate agent holdings and sweep cash back to player account
    let liquidated = 0;
    for (const [sym, h] of Object.entries(a.holdings)) {
      const at: AssetType = a.type === "crypto" ? "CRYPTO" : "STOCK";
      const price = getQuoteInr(state, at, sym);
      const proceeds = h.qty * price * 0.9985;
      liquidated += (price - h.avgCost) * h.qty;
      a.cash += proceeds;
    }
    a.holdings = {};
    a.realizedPnl += liquidated;
    const returned = Math.round(a.cash);
    state.cash += returned;
    a.cash = 0;
    a.status = "STOPPED";
    a.errorLog.unshift(`STOP command: liquidated positions and returned ${formatINR(returned, true)} to main bank account.`);
    pushNotification(state, { title: `Agent Stopped • ${a.name}`, body: `${formatINR(returned, true)} returned to your bank account after closing all agent positions.`, app: "AI Lab", kind: "BUSINESS", targetTab: "ailab" });
    return { ok: true, message: `Agent stopped and ${formatINR(returned, true)} swept back to your cash balance.` };
  } else if (args.command === "SHUTDOWN") {
    // Emergency kill-switch: close positions immediately, lock in SHUTDOWN until manually reset; keep funds in ring-fenced wallet until reset
    let liquidated = 0;
    for (const [sym, h] of Object.entries(a.holdings)) {
      const at: AssetType = a.type === "crypto" ? "CRYPTO" : "STOCK";
      const price = getQuoteInr(state, at, sym);
      a.cash += h.qty * price * 0.997; // extra emergency slippage
      liquidated += (price - h.avgCost) * h.qty;
    }
    a.holdings = {};
    a.realizedPnl += liquidated;
    a.status = "SHUTDOWN";
    a.errorLog.unshift(`🚨 EMERGENCY SHUTDOWN engaged: all positions liquidated immediately, execution engine locked. Withdrawal/resets required before restart.`);
    pushNotification(state, {
      title: `EMERGENCY SHUTDOWN: ${a.name}`,
      body: `Kill-switch liquidated all agent positions and halted trading. Ring-fenced cash retained safely inside agent wallet. Use "Reset & Withdraw" to move funds back.`,
      app: "AI Lab",
      kind: "SYSTEM",
      targetTab: "ailab",
    });
    return { ok: true, message: `Emergency shutdown executed! All ${a.name} positions liquidated and engine locked.` };
  }
  a.errorLog = a.errorLog.slice(0, 40);
  return { ok: true, message: `${a.name} is now ${a.status}.` };
}

export function resetAndWithdrawAgent(state: GameState, args: { agentId: string }): { ok: boolean; message: string } {
  const a = state.agents.find((x) => x.id === args.agentId);
  if (!a) return { ok: false, message: "Agent not found." };
  for (const [sym, h] of Object.entries(a.holdings)) {
    const at: AssetType = a.type === "crypto" ? "CRYPTO" : "STOCK";
    a.cash += h.qty * getQuoteInr(state, at, sym) * 0.9985;
  }
  a.holdings = {};
  const amt = Math.round(a.cash);
  state.cash += amt;
  a.cash = 0;
  a.status = "STOPPED";
  a.startOfDayEquity = 0;
  a.errorLog.unshift(`Funds withdrawn to bank (${formatINR(amt, true)}) and risk lock cleared. Fund to start a fresh run.`);
  return { ok: true, message: `Withdrawn ${formatINR(amt, true)} from ${a.name} back to your bank account.` };
}

export function fundAgent(state: GameState, args: { agentId: string; amount: number }): { ok: boolean; message: string } {
  const a = state.agents.find((x) => x.id === args.agentId);
  if (!a) return { ok: false, message: "Agent not found." };
  const amt = Math.round(Number(args.amount));
  if (!Number.isFinite(amt) || amt < 10000) return { ok: false, message: "Minimum transfer amount is ₹10,000." };
  if (state.cash < amt) return { ok: false, message: "Insufficient personal cash balance." };
  if (a.status === "SHUTDOWN") return { ok: false, message: "Agent is under emergency shutdown lock. Reset & withdraw first." };
  if (a.status === "STOPPED") a.status = "PAUSED";
  state.cash -= amt;
  a.cash += amt;
  a.allocatedCapital += amt;
  a.startOfDayEquity += amt;
  a.equityCurve.push(getAgentEquity(state, a));
  return { ok: true, message: `Transferred ${formatINR(amt)} into ${a.name}'s ring-fenced wallet.` };
}

export function tickAgents(state: GameState) {
  // Runs every 90 game minutes
  for (const a of state.agents) {
    if (a.status !== "RUNNING" && a.status !== "PAUSED") continue;
    const isCrypto = a.type === "crypto";
    const equityNow = getAgentEquity(state, a);
    if (a.lastDay !== state.day) {
      a.lastDay = state.day;
      a.startOfDayEquity = equityNow;
      a.tradesToday = 0;
      a.equityCurve.push(Math.round(equityNow));
      if (a.equityCurve.length > 160) a.equityCurve.shift();
    }
    // Hard daily loss limit check — always active while running or paused with open holdings
    const dayLossPct = a.startOfDayEquity > 0 ? (a.startOfDayEquity - equityNow) / a.startOfDayEquity : 0;
    if (dayLossPct >= a.dailyLossLimitPct && a.status === "RUNNING") {
      a.status = "PAUSED";
      a.errorLog.unshift(`DAILY LOSS LIMIT BREACHED (-${(dayLossPct * 100).toFixed(2)}% vs limit -${(a.dailyLossLimitPct * 100).toFixed(2)}%). Automatic circuit-breaker paused agent for today.`);
      pushNotification(state, {
        title: `AI Risk Brake: ${a.name} Paused`,
        body: `Daily loss limit (-${(a.dailyLossLimitPct * 100).toFixed(1)}%) breached. Agent paused automatically; review risk settings before restarting.`,
        app: "AI Lab",
        kind: "SYSTEM",
        targetTab: "ailab",
      });
    }

    const posSymbols = Object.keys(a.holdings);
    // Exit rules apply even when paused for risk reduction; in STOPPED/SHUTDOWN no holdings exist anyway
    for (const sym of posSymbols) {
      const h = a.holdings[sym];
      const priceInr = getQuoteInr(state, isCrypto ? "CRYPTO" : "STOCK", sym);
      const pnlPct = (priceInr - h.avgCost) / h.avgCost;
      const takeProfitLevel = a.type === "intraday" ? 0.022 : a.type === "swing" ? 0.11 : a.type === "longterm" ? 0.4 : 0.2;
      const shouldStop = pnlPct <= -a.stopLossPct;
      const shouldTake = pnlPct >= takeProfitLevel && rand(state) < 0.22;
      if (shouldStop || shouldTake) {
        const proceeds = h.qty * priceInr * (isCrypto ? 0.994 : 0.999); // fees + TDS on crypto
        a.cash += proceeds;
        const pnl = proceeds - h.qty * h.avgCost;
        a.realizedPnl += pnl;
        a.tradesCount += 1;
        delete a.holdings[sym];
        if (shouldStop) a.errorLog.unshift(`Stop-loss sold ${sym} at ${(pnlPct * 100).toFixed(1)}% loss (limit -${(a.stopLossPct * 100).toFixed(1)}%).`);
      }
    }

    if (a.status !== "RUNNING") continue;
    if (state.regime === "Market Crash" && a.riskTolerance < 0.5) continue; // risk-averse models sit out crashes
    if (a.tradesToday >= a.tradesPerDayLimit) continue;

    const equity = getAgentEquity(state, a);
    const currentInvested = equity - a.cash;
    const maxGrossInvest = equity * 0.88 * (0.45 + a.riskTolerance * 0.55);
    if (currentInvested >= maxGrossInvest) continue;

    // Frequency per 90-min cycle
    const freqBase = a.type === "intraday" ? 0.45 : a.type === "crypto" ? 0.32 : a.type === "swing" ? 0.2 : a.type === "news" ? 0.28 : a.type === "conservative" ? 0.07 : 0.09;
    if (rand(state) > freqBase * (0.5 + a.riskTolerance)) continue;

    // Candidate selection driven by strategy
    const universe = isCrypto ? COINS.map((c) => c.symbol) : COMPANIES.filter((c) => (a.type === "conservative" ? c.risk <= 2 : a.type === "longterm" ? c.dividendYield > 0 || c.risk <= 2 : true)).map((c) => c.symbol);
    let bestSym = "";
    let bestScore = -999;
    for (const sym of universe) {
      const s = isCrypto ? state.cryptos[sym] : state.stocks[sym];
      if (!s) continue;
      const hist = s.history;
      const refIdx = Math.max(0, hist.length - (a.type === "intraday" ? 2 : a.type === "swing" ? 6 : 18));
      const mom = s.price / hist[refIdx].c - 1;
      const model = a.modelId ? state.models.find((m) => m.id === a.modelId && m.status === "READY") : undefined;
      let score = mom * (a.type === "intraday" ? 2.5 : 4);
      if (a.type === "intraday" || a.type === "conservative") score = (s.price / s.open - 1) * 6 - mom * 0.5; // mean reversion bias intraday
      if (a.type === "longterm") {
        const def = COMPANY_MAP[sym];
        score = (def?.growth || 0.1) * 3 - (((state.stocks[sym]?.pe || 25) / (def?.pe0 || 25)) - 1) * 0.4;
      }
      if (a.type === "news") {
        const recentNews = state.news.filter((n) => n.day >= state.day - 1 && (n.tickers.includes(sym) || n.sector === COMPANY_MAP[sym]?.sector)).slice(0, 4);
        score = recentNews.reduce((acc, n) => acc + n.impact, 0) * 0.4 + mom * 2;
      }
      if (model) {
        // Overfitted models perform worse live than their backtest!
        const liveEdge = (model.valAccuracy - 0.5) * 3 - model.overfitScore * 0.15;
        score += liveEdge + randNormal(state) * model.overfitScore * 0.6;
      } else {
        score += randNormal(state) * 0.03;
      }
      if (score > bestScore) {
        bestScore = score;
        bestSym = sym;
      }
    }
    const threshold = 0.004 + (1 - a.riskTolerance) * 0.012;
    if (!bestSym || bestScore < threshold) continue;
    const posValueInr = a.holdings[bestSym] ? a.holdings[bestSym].qty * getQuoteInr(state, isCrypto ? "CRYPTO" : "STOCK", bestSym) : 0;
    const maxSinglePosInr = equity * a.maxPositionPct;
    if (posValueInr >= maxSinglePosInr * 0.85) continue;
    const buyBudget = Math.min(a.cash * 0.92, maxSinglePosInr - posValueInr, (maxGrossInvest - currentInvested));
    const priceInr = getQuoteInr(state, isCrypto ? "CRYPTO" : "STOCK", bestSym);
    if (buyBudget < 500 || priceInr <= 0) continue;
    const qty = buyBudget / priceInr;
    a.cash -= buyBudget;
    const prev = a.holdings[bestSym];
    const totalQty = (prev?.qty || 0) + qty;
    const avgCost = prev ? (prev.qty * prev.avgCost + buyBudget) / totalQty : priceInr;
    a.holdings[bestSym] = { qty: totalQty, avgCost, assetType: isCrypto ? "CRYPTO" : "STOCK" };
    a.tradesToday += 1;
    a.tradesCount += 1;
  }
}

// Handle startup portfolio actions triggered from thread choices or detail panel
export function runStartupFundraisingAnalysis(state: GameState, startupId: string) {
  const def = STARTUP_MAP[startupId];
  if (!def) return null;
  const inv = state.startupInvestments[startupId];
  const currentVal = inv?.status === "ACTIVE" ? inv.currentValuation : def.valuation;
  const revMultiple = (inv?.revenueMonthly || def.revenueMonthly) * 12;
  const psRatio = currentVal / Math.max(100000, revMultiple);
  const burnMultiple = (inv?.burnMonthly || def.burnMonthly) / Math.max(1, (inv?.revenueMonthly || def.revenueMonthly));
  const monthlyBurnNet = (inv?.burnMonthly || def.burnMonthly) - (inv?.revenueMonthly || def.revenueMonthly) * 0.85;
  const runway = inv?.status === "ACTIVE" ? inv.runwayMonths : Math.max(3, (def.cashInBank > 0 ? Math.min(def.cashInBank, (def.burnMonthly - def.revenueMonthly * 0.5) * 6.5) : 0) / Math.max(300000, def.burnMonthly - def.revenueMonthly * 0.5));
  const fairPreMoney = Math.round(currentVal * (psRatio > 24 ? 0.88 : psRatio < 10 ? 1.12 : 1.0));
  return { currentVal, psRatio: Number(psRatio.toFixed(1)), burnMultiple: Number(burnMultiple.toFixed(2)), runwayMonths: Math.round(runway), fairPreMoney, netBurnMonthly: Math.round(Math.max(0, monthlyBurnNet)) };
}

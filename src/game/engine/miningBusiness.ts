import type { GameState, MiningRig, BusinessCompany, Employee, Position } from "../types";
import { MINING_RIGS, MINING_RIG_MAP, MINING_FACILITIES, COMPANY_INDUSTRIES, STAFF_ROLES } from "../data/ventures";
import { CRYPTO_MAP } from "../data/market";
import { computeNetWorth, computeStageNumber, formatINR, getPositionKey, getQuoteInr, getQuoteNative, getRigResale } from "../utils";
import { moveBank } from "./bank";
import { addMessageToThread, pushNotification, rand, randNormal, uid } from "./core";

export const LTC_NETWORK_GHS = 780000; // 780 TH/s Scrypt network scale (simulated difficulty index 1.0)
export const DOGE_NETWORK_GHS = 1400000; // merged-mining network scale
export const DOGE_DAILY_SUBSIDY = 1440 * 10000; // 10,000 DOGE per 1-minute block subsidy
export const BTC_NETWORK_THS = 680000000; // 680 EH/s baseline network hashrate

export function getDOGEPriceInr(state: GameState): number {
  const btcMove = state.cryptos.BTC.price / 8650000;
  return Math.max(1.5, 15.8 * btcMove * (1 + (state.sectorMomentum["Crypto"] || 0) * 0.06));
}

export function getMiningRates(state: GameState) {
  const fac = MINING_FACILITIES[state.mining.facilityLevel];
  const powerCostPerKwh = state.mining.electricityRate;
  const rates = state.mining.rigs.map((r) => {
    const def = MINING_RIG_MAP[r.modelId];
    const effectiveTh = r.running && r.condition > 1 ? def.hashrateTh * (r.tempC > 80 ? Math.max(0.4, 1 - (r.tempC - 80) * 0.04) : 1) : 0;
    const powerKw = r.running ? (def.powerW / 1000) * (r.tempC > 88 ? 0.82 : 1) : 0;
    const coolingKw = r.running ? def.coolingNeedKw : def.coolingNeedKw * 0.25;
    const upkeepPerDay = (def.price * 0.00025) / Math.max(0.4, state.mining.technicians > 0 ? 0.65 : 1);
    return { rig: r, def, effectiveTh, powerKw, coolingKw, upkeepPerDay };
  });
  return { fac, powerCostPerKwh, rates };
}

export function estimateDailyMiningEconomics(state: GameState) {
  const { fac, powerCostPerKwh, rates } = getMiningRates(state);
  const runningRates = rates.filter((r) => r.rig.running && r.rig.condition > 1);
  let btcEffectiveHash = 0;
  let ltcEffectiveHash = 0;
  let powerKw = 0;
  let coolingKw = 0;
  let maintenanceDaily = 0;
  for (const r of runningRates) {
    powerKw += r.powerKw;
    coolingKw += r.coolingKw;
    maintenanceDaily += r.upkeepPerDay;
    if (r.def.coin === "BTC") btcEffectiveHash += r.effectiveTh;
    else ltcEffectiveHash += r.effectiveTh;
  }
  // Facility circuit / cooling cap causes throttling if maxed out
  const powerCapFactor = powerKw > fac.powerKwCap ? fac.powerKwCap / Math.max(1, powerKw) : 1;
  const coolingRatio = coolingKw > 0 ? Math.min(1, (state.mining.coolingKwCap * (state.mining.technicians > 0 ? 1.12 : 1)) / coolingKw) : 1;
  const coolingThrottleFactor = coolingRatio < 0.75 ? Math.max(0.25, coolingRatio) : 1;
  const thermalFactor = powerCapFactor * coolingThrottleFactor;

  const difficultyScale = state.mining.networkDifficultyBtc;
  const subsidyDailyBtc = 144 * state.mining.btcBlockReward;
  const feesDailyBtc = 144 * 0.32; // simulated average transaction fees earned per block
  const btcRewardDaily = ((btcEffectiveHash * thermalFactor) / (BTC_NETWORK_THS * difficultyScale)) * (subsidyDailyBtc + feesDailyBtc);
  const poolFeeBtcPct = 0.015; // 1.5% mining pool fee
  const netBtcDaily = btcRewardDaily * (1 - poolFeeBtcPct);
  const btcPriceInr = state.cryptos.BTC.price;
  const btcGrossRevenueInr = netBtcDaily * btcPriceInr;

  // LTC Scrypt rigs mine LTC PoW (2.5-min blocks, 6.25 LTC subsidy) PLUS Dogecoin via merged mining AuxPoW auto-settled by pool
  const ltcPoolHash = LTC_NETWORK_GHS * difficultyScale;
  const ltcDailyCoins = ltcEffectiveHash > 0 ? ((ltcEffectiveHash * thermalFactor) / ltcPoolHash) * (576 * 6.25) : 0;
  const ltcPriceInr = state.cryptos.LTC.price;
  const ltcRewardInr = ltcDailyCoins * ltcPriceInr;
  const dogeDailyCoins = ltcEffectiveHash > 0 ? ((ltcEffectiveHash * thermalFactor) / (DOGE_NETWORK_GHS * difficultyScale)) * DOGE_DAILY_SUBSIDY : 0;
  const dogePriceInr = getDOGEPriceInr(state);
  const dogeRewardInr = dogeDailyCoins * dogePriceInr;
  const ltcPoolFeePct = 0.01;
  const ltcGrossRevenueInr = (ltcRewardInr + dogeRewardInr) * (1 - ltcPoolFeePct);

  const electricityDailyInr = powerKw * thermalFactor * 24 * powerCostPerKwh;
  const technicianSalaryDaily = state.mining.technicians * 52000 / 30;
  const facilityRentDaily = state.mining.ownsLand || state.mining.facilityLevel === 4 ? 0 : state.mining.rentedSpace || state.mining.facilityLevel > 0 ? fac.rentMonthly / 30 : 0;
  const otherOpsDaily = technicianSalaryDaily + facilityRentDaily + (runningRates.length > 0 ? 450 : 0); // monitoring/facility overhead ₹450/day
  const revenueDailyInr = btcGrossRevenueInr + ltcGrossRevenueInr;
  const profitDailyInr = revenueDailyInr - electricityDailyInr - maintenanceDaily - otherOpsDaily;
  const totalHashRateLabel = `${(runningRates.reduce((s, r) => s + r.effectiveTh * thermalFactor, 0)).toFixed(1)} TH/s combined`;
  return {
    fac,
    btcRewardDaily: netBtcDaily,
    btcGrossRevenueInr,
    ltcDailyCoins: ltcDailyCoins * (1 - ltcPoolFeePct),
    ltcRewardInr,
    dogeDailyCoins,
    dogeRewardInr: dogeRewardInr * (1 - ltcPoolFeePct),
    ltcGrossRevenueInr,
    powerKw: powerKw * thermalFactor,
    coolingKw,
    coolingRatio,
    thermalFactor,
    powerCapKw: fac.powerKwCap,
    coolingCapKw: state.mining.coolingKwCap,
    electricityDailyInr,
    maintenanceDaily,
    otherOpsDaily,
    technicianSalaryDaily,
    facilityRentDaily,
    revenueDailyInr,
    profitDailyInr,
    profitMonthlyInr: profitDailyInr * 30,
    totalHashRateLabel,
  };
}

export function creditCryptoReward(state: GameState, symbol: string, coins: number) {
  if (coins <= 0) return;
  const price = state.cryptos[symbol].price;
  const key = getPositionKey("CRYPTO", symbol);
  const pos: Position | undefined = state.positions[key];
  if (pos && pos.qty >= 0) {
    const totQty = pos.qty + coins;
    pos.avgCost = (pos.qty * pos.avgCost + coins * price) / totQty;
    pos.qty = Number(totQty.toFixed(8));
  } else {
    state.positions[key] = { symbol, assetType: "CRYPTO", qty: Number(coins.toFixed(8)), avgCost: price, openedDay: state.day };
  }
}

export function tickMining(state: GameState, dtMinutes: number) {
  const m = state.mining;
  const dtHours = dtMinutes / 60;
  const { rates, fac } = getMiningRates(state);
  if (m.rigs.length === 0) {
    m.powerKwCap = Math.max(m.powerKwCap, fac.powerKwCap);
    m.coolingKwCap = Math.max(m.coolingKwCap, fac.coolingKwCap);
    return;
  }
  // Ambient temp cycles by hour & season (Ahmedabad summer heat in April-June, monsoon humidity later)
  const hour = state.minuteOfDay / 60;
  const seasonal = 6 * Math.sin(((state.day % 365) - 40) / 365 * Math.PI * 2);
  const ambient = 29 + seasonal * 0.5 + Math.sin(((hour - 9) / 24) * Math.PI * 2) * 5.5;

  const econ = estimateDailyMiningEconomics(state);
  const coolingScale = econ.coolingKw > econ.coolingCapKw ? econ.coolingCapKw / Math.max(0.1, econ.coolingKw) : 1;
  const powerShutdown = state.cash < econ.electricityDailyInr * (dtMinutes / 1440);

  for (const r of m.rigs) {
    const def = MINING_RIG_MAP[r.modelId];
    if (r.running && (r.condition <= 0.5 || powerShutdown)) {
      r.running = false;
      if (powerShutdown) {
        m.downtimeTicks += 1;
        if (state.minuteOfDay < 30) pushNotification(state, { title: "Mining Power Cut Off", body: "Not enough liquid cash to pay electricity bills. Deposit funds or sell crypto to restart miners.", app: "Mining", kind: "SYSTEM", targetTab: "mining" });
      } else {
        pushNotification(state, { title: `Miner Offline: ${def.name}`, body: "Hardware failure shut down a rig. Run maintenance to restore condition.", app: "Mining", kind: "SYSTEM", targetTab: "mining" });
      }
    }
    if (r.running) {
      let totalRunningKw = 0;
      for (const rr of m.rigs) if (rr.running) totalRunningKw += MINING_RIG_MAP[rr.modelId].powerW / 1000;
      const roomHeatLoad = Math.min(28, totalRunningKw * (m.facilityLevel === 0 ? 2.2 : 1.1));
      const coolingEffect = coolingScale * (m.technicians > 0 ? 1.15 : 1);
      const targetTemp = Math.min(108, ambient + 21 + roomHeatLoad + (def.powerW / 1000) * 3.2 * (1.55 - Math.min(1.15, coolingEffect)));
      r.tempC = Number((r.tempC + (targetTemp - r.tempC) * 0.22).toFixed(1));
      const wearBase = (100 / def.lifespanDays) * (dtMinutes / 1440) * 2.2; // ~0.24%/day wear at 900 days lifespan normalized
      const heatWearMult = r.tempC > 85 ? 3.4 : r.tempC > 78 ? 1.8 : 1;
      r.condition = Math.max(0, Number((r.condition - wearBase * heatWearMult).toFixed(3)));
      r.ageDays += dtHours / 24;
      // Random PSU / fan failure chance rises with heat & bad condition
      const failChance = (r.tempC > 90 ? 0.012 : r.tempC > 82 ? 0.0025 : 0.00035) * (r.condition < 40 ? 4 : 1) / Math.max(0.5, m.technicians > 0 ? 0.6 : 1);
      if (rand(state) < failChance * dtHours) {
        r.running = false;
        r.condition = Math.max(5, r.condition - 12);
        m.downtimeTicks += 1;
        pushNotification(state, {
          title: `Rig Hardware Fault • #${r.uid.slice(-4)}`,
          body: `${def.name} shut down at ${r.tempC.toFixed(0)}°C. Inspect temperature, cooling and run maintenance.`,
          app: "Mining",
          kind: "SYSTEM",
          targetTab: "mining",
        });
      }
    } else {
      const coolDownTarget = ambient + 3;
      r.tempC = Number((r.tempC + (coolDownTarget - r.tempC) * 0.3).toFixed(1));
    }
  }

  if (powerShutdown) return;

  const payoutScale = econ.thermalFactor * (dtMinutes / 1440);
  // Revenue = Rewards + transaction fees; pool fees & electricity & maintenance paid
  const btcReward = econ.btcRewardDaily / Math.max(0.85, 1 - 0.015) * payoutScale * (1 - 0.015); // net after 1.5% pool fee
  const ltcReward = econ.ltcDailyCoins * payoutScale;
  if (btcReward > 0) {
    m.revenueTotal += btcReward * state.cryptos.BTC.price;
    m.poolFeeTotal += btcReward * (0.015 / 0.985) * state.cryptos.BTC.price;
    m.totalBtcMined += btcReward;
    if (m.autoSellBtc) {
      state.cash += btcReward * state.cryptos.BTC.price * 0.998;
    } else {
      creditCryptoReward(state, "BTC", btcReward);
    }
  }
  if (ltcReward > 0) {
    // LTC+DOGE merged pool auto-payout into LTC-equivalent quantity at prevailing value so both Scrypt rewards are visible cleanly
    const ltcEqCoins = (econ.ltcGrossRevenueInr * payoutScale) / state.cryptos.LTC.price;
    m.revenueTotal += econ.ltcGrossRevenueInr * payoutScale;
    m.totalLtcMined += ltcEqCoins;
    creditCryptoReward(state, "LTC", ltcEqCoins);
  }

  const elecCost = econ.powerKw * 24 * (dtMinutes / 1440) * state.mining.electricityRate;
  const maintCost = econ.maintenanceDaily * (dtMinutes / 1440);
  const otherCost = econ.otherOpsDaily * (dtMinutes / 1440);
  state.cash = Math.max(0, state.cash - (elecCost + maintCost + otherCost));
  m.electricityTotal += elecCost;
  m.maintenanceTotal += maintCost + otherCost;
  m.powerKwCap = Math.max(fac.powerKwCap, m.powerKwCap);
  m.coolingKwCap = Math.max(fac.coolingKwCap, m.coolingKwCap);
}

export function dailyMiningUpkeep(state: GameState) {
  const m = state.mining;
  // Difficulty rises slightly as more miners join globally, faster in bull crypto markets
  const diffGrowth = (0.00022 + (state.regime === "Bull Market" ? 0.00032 : 0)) * (1 + rand(state));
  m.networkDifficultyBtc = Math.min(12, m.networkDifficultyBtc * (1 + diffGrowth));
  // Halving progress ~1458 days per 210,000 block cycle
  m.btcHalvingProgress += 1 / 1458;
  if (m.btcHalvingProgress >= 1) {
    m.btcHalvingProgress = 0;
    const oldReward = m.btcBlockReward;
    m.btcBlockReward = Number((m.btcBlockReward / 2).toFixed(6));
    pushNotification(state, { title: "Bitcoin Halving Executed", body: `Block subsidy cut from ${oldReward} BTC to ${m.btcBlockReward} BTC! Miner revenue per hash halves overnight unless price rises.`, app: "Mining", kind: "STOCK", targetTab: "mining" });
    addMessageToThread(state, "corp", `ChainPulse Macro Desk (Simulated): Bitcoin halving event completed on schedule. Block reward drops to ${m.btcBlockReward} BTC. ASIC efficiency and power tariffs now decide survival.`);
  }
  // Proof-of-Stake rewards on staked ETH & SOL (not mined!)
  if (m.stakedEth > 0) {
    const apy = CRYPTO_MAP.ETH.stakingApy * (0.88 + rand(state) * 0.24);
    m.stakedEth = Number((m.stakedEth * (1 + apy / 365)).toFixed(8));
  }
  if (m.stakedSol > 0) {
    const apy = CRYPTO_MAP.SOL.stakingApy * (0.85 + rand(state) * 0.3);
    m.stakedSol = Number((m.stakedSol * (1 + apy / 365)).toFixed(8));
  }
}

export function buyRig(state: GameState, args: { modelId: string; qty?: number }): { ok: boolean; message: string } {
  const def = MINING_RIG_MAP[args.modelId];
  if (!def) return { ok: false, message: "Unknown mining hardware." };
  const qty = Math.max(1, Math.min(100, Math.floor(args.qty || 1)));
  const fac = MINING_FACILITIES[state.mining.facilityLevel];
  const totalCost = def.price * qty;
  if (state.mining.rigs.length + qty > fac.maxRigs) {
    return { ok: false, message: `Facility space limit is ${fac.maxRigs} rigs at ${fac.name}. Expand facility before buying more.` };
  }
  let currentPowerKw = 0;
  for (const r of state.mining.rigs) currentPowerKw += MINING_RIG_MAP[r.modelId].powerW / 1000;
  const addedKw = (def.powerW / 1000) * qty;
  if (currentPowerKw + addedKw > state.mining.powerKwCap) {
    return { ok: false, message: `Insufficient electrical capacity (${currentPowerKw.toFixed(1)} kW used of ${state.mining.powerKwCap.toFixed(0)} kW cap). Expand power capacity first.` };
  }
  if (state.cash < totalCost) return { ok: false, message: `Need ${formatINR(totalCost, true)} cash to order ${qty}× ${def.name}.` };
  state.cash -= totalCost;
  for (let i = 0; i < qty; i++) {
    state.mining.rigs.push({
      uid: uid("rig"),
      modelId: def.id,
      boughtDay: state.day,
      costPaid: def.price,
      condition: 100,
      tempC: 32,
      running: true,
      ageDays: 0,
      hashrateTh: def.hashrateTh,
    } as MiningRig);
  }
  return { ok: true, message: `Purchased and installed ${qty}× ${def.name} (${def.algorithm} → mines ${def.coin}). Check cooling load & power bill!` };
}

export function toggleRig(state: GameState, args: { uid?: string; all?: boolean; turnOn: boolean }): { ok: boolean; message: string } {
  let count = 0;
  for (const r of state.mining.rigs) {
    if (!args.all && r.uid !== args.uid) continue;
    if (args.turnOn && r.condition <= 1) continue;
    r.running = args.turnOn;
    count++;
  }
  return { ok: count > 0, message: count > 0 ? `${count} mining rig${count > 1 ? "s" : ""} ${args.turnOn ? "switched ON" : "shut down"}.` : "No eligible rigs found (broken rigs need maintenance first)." };
}

export function maintainRigs(state: GameState, args: { uid?: string; all?: boolean }): { ok: boolean; message: string } {
  const techDiscount = state.mining.technicians > 0 ? 0.65 : 1;
  const targets = state.mining.rigs.filter((r) => (args.all ? true : r.uid === args.uid));
  if (targets.length === 0) return { ok: false, message: "No rigs selected for maintenance." };
  const costPer = Math.round(14500 * techDiscount);
  const totalCost = costPer * targets.length;
  if (state.cash < totalCost) return { ok: false, message: `Maintenance service costs ${formatINR(totalCost)}.` };
  state.cash -= totalCost;
  for (const r of targets) {
    r.condition = Math.min(99, r.condition + 42);
    r.tempC = Math.min(r.tempC, 36);
  }
  state.mining.maintenanceTotal += totalCost;
  return { ok: true, message: `Serviced ${targets.length} rig(s) (replaced fans/thermal paste & cleaned dust) for ${formatINR(totalCost)}.` };
}

export function sellRig(state: GameState, args: { uid: string }): { ok: boolean; message: string } {
  const idx = state.mining.rigs.findIndex((r) => r.uid === args.uid);
  if (idx < 0) return { ok: false, message: "Rig not found." };
  const r = state.mining.rigs[idx];
  const resale = Math.round(getRigResale(r.costPaid, r.condition, r.ageDays));
  state.mining.rigs.splice(idx, 1);
  state.cash += resale;
  return { ok: true, message: `Sold used ASIC miner for ${formatINR(resale)} (hardware depreciates with age, heat and wear).` };
}

export function upgradeMiningFacility(state: GameState, args: { mode: "BUY" | "RENT" }): { ok: boolean; message: string } {
  const m = state.mining;
  if (m.facilityLevel >= 4) return { ok: false, message: "Already at maximum Enterprise mining campus level." };
  const next = MINING_FACILITIES[m.facilityLevel + 1];
  const pay = args.mode === "RENT" ? Math.round(next.cost * 0.18) : next.cost;
  if (state.cash < pay) return { ok: false, message: `Need ${formatINR(pay, true)} ${args.mode === "RENT" ? "deposit & setup payment (monthly rent applies)" : "to buy & set up"}.` };
  state.cash -= pay;
  m.facilityLevel = next.level;
  m.rentedSpace = args.mode === "RENT";
  m.powerKwCap = next.powerKwCap;
  m.coolingKwCap = next.coolingKwCap;
  return { ok: true, message: `Upgraded to ${next.name} (${args.mode === "RENT" ? `leased • rent ${formatINR(next.rentMonthly, true)}/mo` : "owned outright"}). Capacity: ${next.maxRigs} rigs.` };
}

export function expandPowerOrCooling(state: GameState, args: { kind: "POWER" | "COOLING"; kw: number }): { ok: boolean; message: string } {
  const kw = Math.max(1, Math.min(5000, Number(args.kw) || 10));
  const cost = Math.round(kw * (args.kind === "POWER" ? 18500 : 26000));
  if (state.cash < cost) return { ok: false, message: `Need ${formatINR(cost)} to expand ${args.kind.toLowerCase()} by ${kw} kW.` };
  state.cash -= cost;
  if (args.kind === "POWER") state.mining.powerKwCap += kw;
  else state.mining.coolingKwCap += kw;
  return { ok: true, message: `Expanded ${args.kind === "POWER" ? "power capacity" : "cooling capacity"} by ${kw} kW for ${formatINR(cost)}.` };
}

export function changeElectricityTariff(state: GameState, args: { plan: string }): { ok: boolean; message: string } {
  const plans: Record<string, { name: string; rate: number; fee: number; minLevel: number; requiresLand?: boolean }> = {
    residential: { name: "Residential Grid Tariff", rate: 8.5, fee: 0, minLevel: 0 },
    commercial: { name: "Commercial Industrial Tariff", rate: 6.9, fee: 25000, minLevel: 1 },
    solar: { name: "Solar Rooftop PPA Plan", rate: 5.2, fee: 250000, minLevel: 1 },
    bulk: { name: "Bulk Renewable Hydro/Solar PPA", rate: 4.15, fee: 850000, minLevel: 3 },
  };
  const p = plans[args.plan];
  if (!p) return { ok: false, message: "Unknown electricity plan." };
  if (state.mining.facilityLevel < p.minLevel && !state.mining.ownsLand) {
    return { ok: false, message: `Requires Mining Facility Level ${p.minLevel} (or owned mining land for industrial PPA access).` };
  }
  if (state.cash < p.fee) return { ok: false, message: `Tariff connection/PPA setup costs ${formatINR(p.fee)}.` };
  state.cash -= p.fee;
  const facDisc = MINING_FACILITIES[state.mining.facilityLevel].maxTariffDiscount;
  state.mining.electricityRate = Math.max(2.95, p.rate - facDisc * 0.3);
  state.mining.tariffPlan = p.name;
  return { ok: true, message: `Switched to ${p.name} at ₹${state.mining.electricityRate.toFixed(2)}/kWh.` };
}

export function buyMiningLandOrHireTech(state: GameState, args: { actionKind: "LAND" | "TECH" }): { ok: boolean; message: string } {
  if (args.actionKind === "LAND") {
    if (state.mining.ownsLand) return { ok: false, message: "You already own the industrial land." };
    const cost = 4500000;
    if (state.cash < cost) return { ok: false, message: `Industrial mining plot costs ${formatINR(cost)}.` };
    state.cash -= cost;
    state.mining.ownsLand = true;
    state.mining.landValue = cost;
    state.mining.rentedSpace = false;
    return { ok: true, message: `Purchased industrial mining land in GIDC belt (${formatINR(cost)}). All facility rent waived permanently.` };
  }
  if (state.mining.technicians >= 20) return { ok: false, message: "Maximum 20 maintenance technicians on payroll." };
  const fee = 35000;
  if (state.cash < fee) return { ok: false, message: `Recruitment fee is ${formatINR(fee)}.` };
  state.cash -= fee;
  state.mining.technicians += 1;
  return { ok: true, message: `Hired a mining hardware technician (₹52,000/mo salary). Better cooling efficiency, fewer failures & cheaper repairs.` };
}

export function stakeCrypto(state: GameState, args: { symbol: string; amount: number }): { ok: boolean; message: string } {
  const def = CRYPTO_MAP[args.symbol];
  if (!def || !def.stakable) {
    return { ok: false, message: `${args.symbol} is ${def?.consensus || "not"} network — ${args.symbol === "BTC" ? "Bitcoin uses Proof of Work, not Proof of Stake. It cannot be staked or earned via PoS." : "this asset is not stakeable in the protocol."}` };
  }
  const amt = Number(args.amount);
  if (!Number.isFinite(amt) || amt <= 0) return { ok: false, message: "Enter valid staking amount." };
  const pos = state.positions[getPositionKey("CRYPTO", args.symbol)];
  if (!pos || pos.qty < amt - 1e-8) return { ok: false, message: `Not enough ${args.symbol} in your crypto portfolio to stake.` };
  pos.qty = Number((pos.qty - amt).toFixed(8));
  if (pos.qty <= 0) delete state.positions[getPositionKey("CRYPTO", args.symbol)];
  if (args.symbol === "ETH") state.mining.stakedEth = Number((state.mining.stakedEth + amt).toFixed(8));
  if (args.symbol === "SOL") state.mining.stakedSol = Number((state.mining.stakedSol + amt).toFixed(8));
  return { ok: true, message: `Staked ${amt} ${args.symbol} on simulated Proof-of-Stake network (~${(def.stakingApy * 100).toFixed(1)}% APY).` };
}

export function unstakeCrypto(state: GameState, args: { symbol: string; amount: number }): { ok: boolean; message: string } {
  const amt = Number(args.amount);
  if (args.symbol !== "ETH" && args.symbol !== "SOL") return { ok: false, message: "Only ETH and SOL are stakeable here." };
  const field = args.symbol === "ETH" ? "stakedEth" : "stakedSol";
  if (!Number.isFinite(amt) || amt <= 0 || state.mining[field] < amt - 1e-8) return { ok: false, message: `You only have ${state.mining[field].toFixed(4)} ${args.symbol} staked.` };
  const net = amt * 0.995; // 0.5% simulated instant unbonding / liquidity fee
  state.mining[field] = Number((state.mining[field] - amt).toFixed(8));
  creditCryptoReward(state, args.symbol, net);
  return { ok: true, message: `Unstaked ${amt} ${args.symbol} (${net.toFixed(5)} returned after 0.5% simulated instant-unbond fee).` };
}

// ==================== COMPANY & BUSINESS EMPIRE ====================

export interface CandidateSeed {
  uid: string;
  name: string;
  role: string;
  department: string;
  skill: number;
  salaryMonthly: number;
  trait: string;
}

const CANDIDATE_NAMES = [
  "Aditya Verma", "Sneha Nambiar", "Rohan Malhotra", "Pooja Kulkarni", "Vikram Rao", "Nisha Chatterjee", "Arvind Swamy", "Kritika Joshi",
  "Siddharth Menon", "Neelam Reddy", "Tanmay Bhatt", "Zara Hussain", "Harsh Vardhan", "Mitali Shah", "Farhan Qureshi", "Ritika Saxena",
  "Abhinav Dutta", "Sonalika Das", "Yash Thakur", "Meenal Desai", "Karan Bedi", "Ayesha Mirza", "Pranav Pillai", "Shruti Ghosh",
];

export function getHiringPool(day: number): CandidateSeed[] {
  let s = (Math.floor(day / 7) * 7919 + 1301) >>> 0;
  const r = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const pool: CandidateSeed[] = [];
  STAFF_ROLES.forEach((roleDef, idx) => {
    for (let k = 0; k < 2; k++) {
      const skill = Math.round(42 + r() * 52);
      const salary = Math.round(roleDef.baseSalary * (0.62 + (skill - 40) * 0.015) * (0.92 + r() * 0.2) / 1000) * 1000;
      const traits = ["Detail-oriented", "High ownership", "Analytical", "Fast learner", "Visionary", "Consistent", "Collaborative", "Resilient"];
      pool.push({
        uid: `cand-${Math.floor(day / 7)}-${idx}-${k}`,
        name: CANDIDATE_NAMES[(idx * 2 + k * 7 + Math.floor(day / 7)) % CANDIDATE_NAMES.length],
        role: roleDef.role,
        department: roleDef.department,
        skill,
        salaryMonthly: salary,
        trait: traits[Math.floor(r() * traits.length)],
      });
    }
  });
  return pool;
}

export function registerBusiness(state: GameState, args: { industryId: string; name: string; capital: number; officeName?: string }): { ok: boolean; message: string } {
  const ind = COMPANY_INDUSTRIES.find((i) => i.id === args.industryId);
  if (!ind) return { ok: false, message: "Choose a valid industry." };
  const stage = computeStageNumber(state);
  const nw = computeNetWorth(state);
  if (stage < ind.minStage && nw < ind.minCapital * 5) {
    return { ok: false, message: `Registering a ${ind.name} company requires Stage ${ind.minStage} (or net worth ≥ ${formatINR(ind.minCapital * 5, true)}).` };
  }
  const cap = Math.round(Number(args.capital));
  if (!Number.isFinite(cap) || cap < ind.minCapital) {
    return { ok: false, message: `Minimum initial business capital for ${ind.name} is ${formatINR(ind.minCapital, true)}.` };
  }
  const name = (args.name || "").trim().slice(0, 60);
  if (name.length < 3) return { ok: false, message: "Enter a company name of at least 3 characters." };
  const totalPay = cap + ind.regFee;
  if (state.cash < totalPay) return { ok: false, message: `Need ${formatINR(totalPay, true)} (₹${(cap).toLocaleString("en-IN")} initial capital deposited into business + ${formatINR(ind.regFee, true)} MCA/registration setup fee).` };

  state.cash -= totalPay;
  const company: BusinessCompany = {
    id: uid("biz"),
    name,
    industry: ind.name,
    registeredDay: state.day,
    initialCapital: cap,
    cash: cap,
    officeName: (args.officeName || "").trim() || `${ind.name === "Investment Management" ? "GIFT City Business Centre" : "Ahmedabad Prime Corporate Park"}`,
    officeMonthlyCost: ind.officeMonthly,
    valuation: Math.round(cap * 1.05),
    monthlyRevenue: 0,
    monthlyExpenses: 0,
    lastMonthProfit: 0,
    revenueHistory: [0],
    profitHistory: [0],
    reputation: 20 + Math.round(state.reputation * 0.2),
    taxPaidTotal: 0,
    employees: [],
    strategyFocus: "BALANCED",
    listed: false,
    playerEquityPct: 100,
    lastSimMonth: Math.floor(state.day / 30),
    milestones: [`Registered ${name} in ${ind.name} on Day ${state.day}`],
  };
  state.businesses.unshift(company);
  if (!state.milestonesHit.includes("company-registered")) state.milestonesHit.push("company-registered");
  state.reputation = Math.min(1000, state.reputation + 14);
  pushNotification(state, {
    title: `Company Incorporated: ${name}`,
    body: `Registered in ${ind.name}. Business bank account funded with ${formatINR(cap, true)}; registration & incorporation fees ${formatINR(ind.regFee, true)} paid.`,
    app: "Business",
    kind: "BUSINESS",
    targetTab: "business",
  });
  return { ok: true, message: `Congratulations! "${name}" is officially registered in ${ind.name}. Hire staff, fund operations and track monthly P&L.` };
}

export function roleFitFactor(industryName: string, roleName: string, department: string): number {
  const roleInfo = STAFF_ROLES.find((r) => r.role === roleName);
  if (roleInfo?.idealIndustry === "all") return 1.08;
  if (industryName.includes("Investment") || industryName.includes("Venture")) {
    return ["Research", "Finance", "Markets", "Executive"].includes(department) ? 1.18 : 0.75;
  }
  if (industryName.includes("Artificial Intelligence")) {
    return department === "AI Research" ? 1.45 : department === "Engineering" ? 1.2 : department === "Growth" ? 1.05 : 0.85;
  }
  if (industryName.includes("Cybersecurity")) {
    return department === "Security" ? 1.45 : department === "Engineering" ? 1.2 : 0.85;
  }
  if (industryName.includes("Real Estate")) {
    return ["Operations", "Finance", "Growth"].includes(department) ? 1.15 : department === "Engineering" ? 0.85 : 0.95;
  }
  if (department === "Engineering" || department === "AI Research") return 1.25;
  return 1.0;
}

export function simulateCompanyMonth(state: GameState, b: BusinessCompany, injectExpenseShock = false) {
  const ind = COMPANY_INDUSTRIES.find((i) => i.name === b.industry) || COMPANY_INDUSTRIES[0];
  const salaries = b.employees.reduce((s, e) => s + e.salaryMonthly, 0);
  const focus = b.strategyFocus;
  const focusMultiplier = focus === "SALES" ? 1.2 : focus === "R&D" ? 1.08 : focus === "COST" ? 0.92 : 1.05;
  const overheadBase = salaries * (focus === "COST" ? 0.1 : focus === "R&D" ? 0.32 : 0.19) + (focus === "SALES" ? 220000 : 0);

  // Employee productivity = skill, salary cost value, performance, satisfaction, industry fit, exec synergy
  let weightedProductivity = 0;
  const rolesPresent = new Set(b.employees.map((e) => e.role));
  const execCount = ["CEO", "CFO", "CTO"].filter((r) => rolesPresent.has(r)).length;
  const synergy = 1 + execCount * 0.06 + (rolesPresent.has("Marketing Lead") ? 0.08 : 0) + (rolesPresent.has("Accountant") ? 0.04 : 0);
  for (const e of b.employees) {
    const fit = roleFitFactor(b.industry, e.role, e.department);
    const effSkill = e.skill / 62;
    const perfFactor = Math.max(0.3, e.performance / 82);
    const moodFactor = Math.max(0.35, e.satisfaction / 78);
    weightedProductivity += e.salaryMonthly * (1.85 + ind.margin * 2.3) * effSkill * perfFactor * moodFactor * fit;
  }
  const regimeFactor = state.regime === "Bull Market" ? 1.15 : state.regime === "Bear Market" ? 0.82 : state.regime === "Market Crash" ? 0.62 : 1.0;
  const repFactor = 0.85 + Math.min(1.2, b.reputation / 100);
  const targetRevenue = weightedProductivity * synergy * focusMultiplier * regimeFactor * repFactor * (1 + randNormal(state) * 0.12) * (b.industry.includes("Real Estate") ? (rand(state) < 0.3 ? 1.5 : 0.72) : 1);
  b.monthlyRevenue = Math.round(b.monthlyRevenue === 0 ? targetRevenue * 0.85 : b.monthlyRevenue * 0.45 + targetRevenue * 0.55);
  const interestBurn = (injectExpenseShock ? 1.2 : 1) * (b.cash < 0 ? Math.abs(b.cash) * 0.015 : 0);
  b.monthlyExpenses = Math.round(salaries + b.officeMonthlyCost + overheadBase + interestBurn);
  const profitBeforeTax = b.monthlyRevenue - b.monthlyExpenses;
  const tax = profitBeforeTax > 0 ? profitBeforeTax * 0.2517 : 0;
  const netProfit = Math.round(profitBeforeTax - tax);

  // Business cash pays operating P&L — player not automatically billed unless company account goes short
  b.cash += netProfit;
  b.taxPaidTotal += Math.round(tax);
  b.lastMonthProfit = netProfit;
  b.revenueHistory.push(b.monthlyRevenue);
  b.profitHistory.push(netProfit);
  if (b.revenueHistory.length > 24) b.revenueHistory.shift();
  if (b.profitHistory.length > 24) b.profitHistory.shift();

  // Payroll & cash stress affects employee satisfaction and performance
  const payrollStress = b.cash < 0 ? 24 : b.cash < b.monthlyExpenses ? 12 : 0;
  const staying: Employee[] = [];
  for (const e of b.employees) {
    const benchmark = STAFF_ROLES.find((r) => r.role === e.role)?.baseSalary || 100000;
    const salarySat = (e.salaryMonthly - benchmark) / benchmark * 28;
    const workloadStress = focus === "SALES" ? -3 : focus === "COST" ? -8 : 2;
    const targetSat = 74 + salarySat + workloadStress - payrollStress;
    e.satisfaction = Math.round(Math.max(5, Math.min(100, e.satisfaction * 0.65 + targetSat * 0.35)));
    e.performance = Math.round(Math.max(20, Math.min(100, e.performance * 0.7 + e.skill * 0.3 + randNormal(state) * 3)));
    if (e.satisfaction < 28 && rand(state) < 0.35) {
      b.milestones.unshift(`${e.name} (${e.role}) resigned on Day ${state.day} due to low job satisfaction (${e.satisfaction}%).`);
      pushNotification(state, { title: `${e.role} Resigned from ${b.name}`, body: `${e.name} left the company citing low satisfaction (${e.satisfaction}/100).`, app: "Business", kind: "BUSINESS", targetTab: "business" });
      continue;
    }
    staying.push(e);
  }
  b.employees = staying;

  if (b.cash < 0) {
    pushNotification(state, {
      title: `Business Cash Shortfall • ${b.name}`,
      body: `Company account is ${formatINR(b.cash, true)} in deficit after monthly salaries and expenses. Inject capital before morale collapses.`,
      app: "Business",
      kind: "BUSINESS",
      targetTab: "business",
    });
  }

  // Valuation driven by revenue scale and sustainable earnings
  const annualProfit = netProfit * 12;
  const annualRevenue = b.monthlyRevenue * 12;
  const peMultiple = b.industry.includes("Investment") || b.industry.includes("Venture") ? 12 : b.industry.includes("Artificial") || b.industry.includes("Technology") ? 24 : 16;
  const targetVal = Math.max(b.initialCapital * 0.45, annualRevenue * 2.1 + Math.max(0, annualProfit) * peMultiple * 0.65 + Math.max(0, b.cash) * 0.5);
  b.valuation = Math.round(b.valuation * 0.6 + Math.min(targetVal, b.valuation * 1.45) * 0.4);
  b.reputation = Math.min(1000, Math.max(5, b.reputation + (netProfit > 0 ? 3 : -3)));
  b.lastSimMonth = Math.floor(state.day / 30);
  b.milestones.unshift(`Month ${Math.floor(state.day / 30)} results: revenue ${formatINR(b.monthlyRevenue, true)}, net profit ${formatINR(netProfit, true)}.`);
}

export function hireEmployee(state: GameState, args: { businessId: string; candidateUid: string }): { ok: boolean; message: string } {
  const b = state.businesses.find((x) => x.id === args.businessId);
  if (!b) return { ok: false, message: "Business not found." };
  const pool = [...getHiringPool(state.day), ...getHiringPool(state.day - 6)];
  const cand = pool.find((c) => c.uid === args.candidateUid);
  if (!cand) return { ok: false, message: "Candidate no longer in this hiring cycle. Refresh candidate list." };
  if (b.employees.length >= 80) return { ok: false, message: "Maximum 80 employees per simulated company." };
  const signingFee = Math.round(cand.salaryMonthly * 0.5);
  if (b.cash < signingFee) {
    return { ok: false, message: `${b.name} business account needs ${formatINR(signingFee, true)} for half-month signing/recruitment cost. Inject company capital first.` };
  }
  b.cash -= signingFee;
  b.employees.push({
    uid: uid("emp"),
    name: cand.name,
    role: cand.role,
    skill: cand.skill,
    salaryMonthly: cand.salaryMonthly,
    performance: Math.round(cand.skill * 0.92),
    satisfaction: 78,
    hiredDay: state.day,
    department: cand.department,
  });
  return { ok: true, message: `Hired ${cand.name} as ${cand.role} (Skill ${cand.skill}, ${formatINR(cand.salaryMonthly, true)}/mo). Paid ${formatINR(signingFee)} onboarding from company account.` };
}

export function employeeAction(state: GameState, args: { businessId: string; employeeUid?: string; actionKind: "FIRE" | "BONUS" | "RAISE" }): { ok: boolean; message: string } {
  const b = state.businesses.find((x) => x.id === args.businessId);
  if (!b) return { ok: false, message: "Business not found." };
  const emp = b.employees.find((e) => e.uid === args.employeeUid);
  if (!emp) return { ok: false, message: "Employee not found." };
  if (args.actionKind === "FIRE") {
    const severance = emp.salaryMonthly;
    b.cash -= severance;
    b.employees = b.employees.filter((e) => e.uid !== emp.uid);
    return { ok: true, message: `Terminated ${emp.name}. Paid one month severance (${formatINR(severance, true)}) from business cash.` };
  }
  if (args.actionKind === "BONUS") {
    const bonus = Math.round(emp.salaryMonthly * 0.5);
    if (b.cash < bonus) return { ok: false, message: `Insufficient company cash to pay ${formatINR(bonus, true)} bonus.` };
    b.cash -= bonus;
    emp.satisfaction = Math.min(100, emp.satisfaction + 16);
    emp.performance = Math.min(100, emp.performance + 5);
    return { ok: true, message: `Awarded ${formatINR(bonus, true)} performance bonus to ${emp.name}. Satisfaction now ${emp.satisfaction}%.` };
  }
  // Raise salary by 12%
  const inc = Math.round(emp.salaryMonthly * 0.12);
  emp.salaryMonthly += inc;
  emp.satisfaction = Math.min(100, emp.satisfaction + 10);
  return { ok: true, message: `Increased ${emp.name}'s salary by 12% (+${formatINR(inc, true)}/mo).` };
}

export function manageBusinessStrategy(state: GameState, args: { businessId: string; kind: string; amount?: number; focus?: GameState["businesses"][number]["strategyFocus"] }): { ok: boolean; message: string } {
  const b = state.businesses.find((x) => x.id === args.businessId);
  if (!b) return { ok: false, message: "Business not found." };
  if (args.kind === "FOCUS") {
    b.strategyFocus = args.focus || "BALANCED";
    return { ok: true, message: `${b.name} strategic focus set to ${b.strategyFocus}. Takes effect next monthly close.` };
  }
  if (args.kind === "INJECT") {
    const amt = Math.round(Number(args.amount));
    if (!Number.isFinite(amt) || amt < 50000) return { ok: false, message: "Minimum capital injection is ₹50,000." };
    if (state.cash < amt) return { ok: false, message: "Insufficient personal cash to inject into business." };
    state.cash -= amt;
    b.cash += amt;
    b.valuation += Math.round(amt * 0.7);
    b.milestones.unshift(`Owner injected ${formatINR(amt, true)} additional working capital on Day ${state.day}.`);
    return { ok: true, message: `Injected ${formatINR(amt, true)} from your personal bank into ${b.name}.` };
  }
  if (args.kind === "DIVIDEND") {
    const amt = Math.min(Math.max(0, Math.floor(b.cash)), Math.round(Number(args.amount) || 0));
    if (amt < 10000) return { ok: false, message: `Business account has insufficient distributable cash (min ₹10,000).` };
    const afterTax = Math.round(amt * 0.85);
    b.cash -= amt;
    state.cash += afterTax;
    b.valuation = Math.max(1000000, b.valuation - amt);
    pushNotification(state, { title: "Business Dividend Received", body: `${b.name} paid you ${formatINR(afterTax)} after 15% simulated dividend tax.`, app: "Banking", kind: "BANKING", targetTab: "business" });
    return { ok: true, message: `Received ${formatINR(afterTax)} personal dividend from ${b.name} (15% tax paid).` };
  }
  if (args.kind === "IPO") {
    if (b.listed) return { ok: false, message: "This company is already publicly listed." };
    if (b.valuation < 100000000 || b.monthlyRevenue < 2000000 || b.employees.length < 12) {
      return { ok: false, message: `IPO eligibility (simulated): valuation ≥ ₹10 Cr, monthly revenue ≥ ₹20 lakh, and at least 12 employees. Current valuation ${formatINR(b.valuation, true)}, MRR ${formatINR(b.monthlyRevenue, true)}, team ${b.employees.length}.` };
    }
    b.listed = true;
    const primaryRaise = b.valuation * 0.15;
    b.cash += Math.round(primaryRaise);
    b.valuation = Math.round(b.valuation + primaryRaise);
    const secondaryCashToPlayer = Math.round(b.valuation * 0.12 * (b.playerEquityPct / 100));
    b.playerEquityPct = Number((b.playerEquityPct * 0.68).toFixed(2)); // 15% primary dilution + 12% founder secondary sale + ESOP 5%
    state.cash += secondaryCashToPlayer;
    state.reputation = Math.min(1000, state.reputation + 65);
    state.followers += 25000;
    b.milestones.unshift(`IPO listed on simulated exchange on Day ${state.day} at ${formatINR(b.valuation, true)} market cap.`);
    pushNotification(state, {
      title: `IPO Bell Rung! ${b.name} is Public`,
      body: `Raised ${formatINR(primaryRaise, true)} fresh capital into the company and founder share sale paid you ${formatINR(secondaryCashToPlayer, true)} after taxes/fees.`,
      app: "Business",
      kind: "ACHIEVEMENT",
      targetTab: "business",
    });
    return { ok: true, message: `IPO SUCCESS! Founder secondary proceeds ${formatINR(secondaryCashToPlayer, true)} credited to your bank. Your ownership is now ${b.playerEquityPct}%.` };
  }
  return { ok: false, message: "Unknown business action." };
}

export function tickBusinessesMonthly(state: GameState) {
  for (const b of state.businesses) simulateCompanyMonth(state, b);
}

// ==================== BANKING: FD, LOANS ====================

export function openFixedDeposit(state: GameState, args: { amount: number; months: number }): { ok: boolean; message: string } {
  const amt = Math.round(Number(args.amount));
  const months = [3, 6, 12, 24].includes(Number(args.months)) ? Number(args.months) : 6;
  if (!Number.isFinite(amt) || amt < 10000) return { ok: false, message: "Minimum Fixed Deposit is ₹10,000." };
  if (state.cash < amt) return { ok: false, message: "Insufficient liquid cash for this Fixed Deposit." };
  const rateMap: Record<number, number> = { 3: 0.062, 6: 0.068, 12: 0.072, 24: 0.076 };
  state.cash -= amt;
  state.fixedDeposits.push({ id: uid("fd"), principal: amt, rate: rateMap[months], openedDay: state.day, maturityDay: state.day + months * 30 });
  return { ok: true, message: `Opened ${months}-month Fixed Deposit of ${formatINR(amt)} at ${(rateMap[months] * 100).toFixed(1)}% p.a.` };
}

export function breakFixedDeposit(state: GameState, args: { id: string }): { ok: boolean; message: string } {
  const fd = state.fixedDeposits.find((f) => f.id === args.id);
  if (!fd) return { ok: false, message: "Fixed Deposit not found." };
  state.fixedDeposits = state.fixedDeposits.filter((f) => f.id !== args.id);
  state.cash += fd.principal;
  return { ok: true, message: `Redeemed ${formatINR(fd.principal)} principal from Fixed Deposit (interest forfeited on premature withdrawal).` };
}

export function takePersonalLoan(state: GameState, args: { principal: number }): { ok: boolean; message: string } {
  const principal = Math.round(Number(args.principal));
  const salary = (state.jobId ? (jobSalaryMonthly(state.jobId)) : 0);
  const nw = computeNetWorth(state);
  const maxLimit = Math.max(50000, Math.min(50000000, salary * 10 + nw * 0.18)) * ((state.creditScore - 300) / 500);
  if (!Number.isFinite(principal) || principal < 10000) return { ok: false, message: "Minimum loan is ₹10,000." };
  if (principal > maxLimit) return { ok: false, message: `Loan declined by simulated risk engine. Your credit limit is ${formatINR(maxLimit, true)} based on income, net worth and CIBIL-style score (${state.creditScore}).` };
  const existingDebt = state.bankLoans.reduce((s, l) => s + l.principal, 0);
  if (existingDebt > maxLimit * 1.5) return { ok: false, message: "Too much existing unsecured debt on your profile." };
  const annualRate = state.creditScore >= 740 ? 0.115 : state.creditScore >= 690 ? 0.13 : 0.15;
  const months = 24;
  const r = annualRate / 12;
  const emi = Math.round(principal * r * Math.pow(1 + r, months) / (Math.pow(1 + r, months) - 1));
  state.cash += principal;
  state.bankLoans.push({ id: uid("loan"), principal, rate: annualRate, emiMonthly: emi, remainingMonths: months });
  state.creditScore = Math.max(300, state.creditScore - 4);
  pushNotification(state, { title: "Personal Loan Disbursed", body: `${formatINR(principal)} credited at ${(annualRate * 100).toFixed(1)}% p.a. EMI ${formatINR(emi, true)}/mo for ${months} months.`, app: "Banking", kind: "BANKING", targetTab: "banking" });
  return { ok: true, message: `Loan of ${formatINR(principal)} approved! EMI ${formatINR(emi, true)} debited monthly from your balance.` };
}

function jobSalaryMonthly(jobId: string): number {
  const map: Record<string, number> = { "data-entry": 28000, "retail-associate": 19000, "junior-analyst": 68000, "software-dev": 85000, "ib-analyst": 195000, "quant-researcher": 420000 };
  return map[jobId] || 0;
}

export function processDailyFinance(state: GameState) {
  // Mature FDs
  const matured = state.fixedDeposits.filter((fd) => fd.maturityDay <= state.day);
  for (const fd of matured) {
    const interest = fd.principal * fd.rate * ((fd.maturityDay - fd.openedDay) / 365);
    const tds = interest > 40000 ? interest * 0.1 : 0;
    state.cash += fd.principal + interest - tds;
    pushNotification(state, { title: "Fixed Deposit Matured", body: `${formatINR(fd.principal)} principal + ${formatINR(interest - tds)} interest credited to your bank account.`, app: "Banking", kind: "BANKING" });
  }
  if (matured.length > 0) state.fixedDeposits = state.fixedDeposits.filter((fd) => fd.maturityDay > state.day);

  // Loan EMIs on 1st of each 30-day cycle
  if (state.day % 30 === 1 && state.bankLoans.length > 0) {
    const kept: GameState["bankLoans"] = [];
    for (const l of state.bankLoans) {
      if (state.cash < l.emiMonthly && state.bank > 0) {
        const pull = Math.min(state.bank, l.emiMonthly - state.cash);
        moveBank(state, -pull, "Personal loan EMI payment");
        state.cash += pull;
      }
      const pay = Math.min(state.cash, l.emiMonthly);
      state.cash -= pay;
      const interestPart = l.principal * (l.rate / 12);
      l.principal = Math.max(0, l.principal - Math.max(0, pay - interestPart));
      l.remainingMonths -= 1;
      if (pay < l.emiMonthly * 0.5) state.creditScore = Math.max(300, state.creditScore - 18);
      else state.creditScore = Math.min(850, state.creditScore + 2);
      if (l.principal > 100 && l.remainingMonths > 0) kept.push(l);
      else state.creditScore = Math.min(850, state.creditScore + 6);
    }
    state.bankLoans = kept;
  }
  void getQuoteInr;
  void getQuoteNative;
}

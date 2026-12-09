export const SAVE_KEY = "astarteBierClickerSave_v1";
export const MUTE_KEY = "astarteBierClickerMuted";
export const MAX_OFFLINE_SECONDS = 86400;
export const CARNIVAL_INTERVAL_SEC = 300; // Elke 5 minuten
export const CARNIVAL_DURATION_SEC = 30;  // 30 seconden 3x inkomsten
export const WHIP_INTERVAL_SEC = 28;      // Elke 28 seconden motivatie met zweep
export const WHIP_DURATION_SEC = 9;       // 9 seconden zweep-sprint

export const GENERATORS = [
  {
    id: "groupie",
    name: "Lopende Groupie",
    roleLabel: "Haalt losse pils",
    description: "Loopt losse pilsjes voor de zaal (tot je het zwart-rode bierblad vrijspeelt).",
    baseCost: 75,
    costGrowth: 1.18,
    baseBps: 1
  },
  {
    id: "lid",
    name: "Dorstig Lid",
    roleLabel: "Klikt mee",
    description: "Staat rond jouw pilsglas en tikt zelf extra biertjes binnen.",
    baseCost: 555,
    costGrowth: 1.18,
    baseBps: 5
  },
  {
    id: "bouwvalTap",
    name: "Bouwval Tap",
    roleLabel: "Zwart-rode tap",
    description: "De iconische zwart-rode dispuutstap. Uit te breiden tot 3 kranen.",
    baseCost: 4350,
    costGrowth: 1.2,
    baseBps: 32
  },
  {
    id: "dispuutshuis",
    name: "Dispuutshuis",
    roleLabel: "Bierhalende foeten",
    description: "Dispuutshuis vol met bierhalende foeten die kratten blijven aanslepen.",
    baseCost: 31500,
    costGrowth: 1.2,
    baseBps: 185
  },
  {
    id: "soos",
    name: "De Soos",
    roleLabel: "Soos vol tappers",
    description: "Het beroemde witte gebouw aan de binnenstad: elke bar staat vol tappers.",
    baseCost: 204000,
    costGrowth: 1.2,
    baseBps: 980
  },
  {
    id: "peppers",
    name: "Café Sgt. Peppers",
    roleLabel: "Stratumseind 49",
    description: "De vaste Astarte-kroeg met de rode EIN-DHO-VEN pui. Nodig voordat je Heel Stratum koopt!",
    baseCost: 1260000,
    costGrowth: 1.21,
    baseBps: 4200
  },
  {
    id: "stratum",
    name: "Heel Stratum",
    roleLabel: "Stratumseind",
    description: "Heel Stratumseind tapt mee op het ritme van Het Goddelijke Dispuut Astarte.",
    baseCost: 7200000,
    costGrowth: 1.21,
    baseBps: 18500,
    requiresGenerator: "peppers",
    requiresLabel: "Koop eerst 1x Café Sgt. Peppers"
  },
  {
    id: "bierfabriek",
    name: "De Bierfabriek",
    roleLabel: "Industriële tap",
    description: "Volautomatische brouwketels en pijpleidingen rechtstreeks naar de GroupieBar.",
    baseCost: 49500000,
    costGrowth: 1.22,
    baseBps: 88000
  },
  {
    id: "grolsch",
    name: "Grolsch",
    category: "brand",
    roleLabel: "Biermerk",
    description: "Het vertrouwde Astarte-pils rechtstreeks van de Grolsch-brouwerij.",
    baseCost: 345000000,
    costGrowth: 1.22,
    baseBps: 420000,
    requiresGenerator: "bierfabriek",
    requiresLabel: "Koop eerst 1x De Bierfabriek"
  },
  {
    id: "hertogJan",
    name: "Hertog Jan",
    category: "brand",
    roleLabel: "Biermerk",
    description: "Gouden fusten en kruiken uit Arcen voor de echte speciaalbierliefhebber.",
    baseCost: 2460000000,
    costGrowth: 1.23,
    baseBps: 2100000,
    requiresGenerator: "grolsch",
    requiresLabel: "Koop eerst 1x Grolsch"
  },
  {
    id: "laChouffe",
    name: "La Chouffe",
    category: "brand",
    roleLabel: "Biermerk",
    description: "Kabouterbier op de tap: vrolijke speciaalbier-raket voor recordhoogtes.",
    baseCost: 18600000000,
    costGrowth: 1.24,
    baseBps: 11500000,
    requiresGenerator: "hertogJan",
    requiresLabel: "Koop eerst 1x Hertog Jan"
  }
];

export const UPGRADES = [
  {
    id: "glass_prio",
    target: "click",
    name: "Prio Glas (Astarte Kelk)",
    badge: "Glas-upgrade",
    description: "Upgrade van het Grolsch A-glas naar het Astarte Prio-glas: elke klik telt 2x zo zwaar.",
    cost: 5550,
    clickMultiplier: 2,
    isUnlocked: (state) => state.totalBeers >= 750 || state.totalClicks >= 35
  },
  {
    id: "groupie_shoes",
    target: "groupie",
    name: "Hardloopschoenen",
    badge: "Groupie",
    description: "Lopende Groupies sprinten over de vloer: 2x sneller en 2x zoveel bier.",
    cost: 960,
    multiplier: 2,
    isUnlocked: (state) => state.counts.groupie >= 1
  },
  {
    id: "groupie_tray",
    target: "groupie",
    name: "Zwart-Rood Bierblad",
    badge: "Groupie",
    description: "Elke Groupie krijgt het iconische zwart-rode hartjesbierblad: 3x zoveel bier tegelijk.",
    cost: 10200,
    multiplier: 3,
    requires: "groupie_shoes",
    isUnlocked: (state) => state.counts.groupie >= 5 && Boolean(state.upgrades.groupie_shoes)
  },
  {
    id: "groupie_whip",
    target: "groupie",
    name: "Lid met Zweep",
    badge: "Groupie",
    description: "Eens in de zoveel tijd motiveert een Lid met zweep de Groupies (2,5x basis + zweep-sprint!).",
    cost: 84000,
    multiplier: 2.5,
    requires: "groupie_tray",
    isUnlocked: (state) => state.counts.groupie >= 12 && Boolean(state.upgrades.groupie_tray)
  },
  {
    id: "lid_thirst_1",
    target: "lid",
    name: "Dorstigere Leden I",
    badge: "Lid",
    description: "Leden klikken 2x sneller om het glas heen en jouw klik geeft +1 biertje.",
    cost: 2040,
    multiplier: 2,
    clickBonus: 1,
    isUnlocked: (state) => state.counts.lid >= 1
  },
  {
    id: "lid_thirst_2",
    target: "lid",
    name: "Dorstigere Leden II",
    badge: "Lid",
    description: "Dubbele borreldorst: Leden produceren 2x meer en jouw klik krijgt +2 erbij.",
    cost: 15600,
    multiplier: 2,
    clickBonus: 2,
    requires: "lid_thirst_1",
    isUnlocked: (state) => state.counts.lid >= 5 && Boolean(state.upgrades.lid_thirst_1)
  },
  {
    id: "lid_thirst_3",
    target: "lid",
    name: "Dorstigere Leden III",
    badge: "Lid",
    description: "Volle dispuutsdrukte! Leden 2,5x sterker en elke muisklik krijgt +5 extra.",
    cost: 96000,
    multiplier: 2.5,
    clickBonus: 5,
    requires: "lid_thirst_2",
    isUnlocked: (state) => state.counts.lid >= 12 && Boolean(state.upgrades.lid_thirst_2)
  },
  {
    id: "tap_2",
    target: "bouwvalTap",
    name: "Bouwval Tap: 2 Taps",
    badge: "Bouwval Tap",
    description: "Bouwt de zwart-rode tap uit van 1 naar 2 kranen tegelijk (2x productie).",
    cost: 21600,
    multiplier: 2,
    tapStage: 2,
    isUnlocked: (state) => state.counts.bouwvalTap >= 1
  },
  {
    id: "tap_3",
    target: "bouwvalTap",
    name: "Bouwval Tap: 3 Taps",
    badge: "Bouwval Tap",
    description: "Volle zwart-rode tapzuil met 3 kranen tegelijk (2,5x extra productie).",
    cost: 144000,
    multiplier: 2.5,
    tapStage: 3,
    requires: "tap_2",
    isUnlocked: (state) => state.counts.bouwvalTap >= 3 && Boolean(state.upgrades.tap_2)
  },
  {
    id: "dispuutshuis_foeten",
    target: "dispuutshuis",
    name: "Extra Foetenploeg",
    badge: "Dispuutshuis",
    description: "De foeten rennen in estafette naar de kelder: Dispuutshuis 2x sneller.",
    cost: 255000,
    multiplier: 2,
    isUnlocked: (state) => state.counts.dispuutshuis >= 1
  },
  {
    id: "soos_tappers",
    target: "soos",
    name: "Volle Tapploeg in de Soos",
    badge: "De Soos",
    description: "Extra fusten aangeslagen in het witte pand: De Soos produceert 2x zoveel bier.",
    cost: 1560000,
    multiplier: 2,
    isUnlocked: (state) => state.counts.soos >= 1
  },
  {
    id: "peppers_kroeg",
    target: "peppers",
    name: "EIN-DHO-VEN Happy Hour",
    badge: "De Peppers",
    description: "De ruitjesdeuren van Café Sgt. Peppers vliegen open: dubbele tapkracht (2x).",
    cost: 9600000,
    multiplier: 2,
    isUnlocked: (state) => state.counts.peppers >= 1
  },
  {
    id: "stratum_kroegentocht",
    target: "stratum",
    name: "Stratumseind Open Bar",
    badge: "Heel Stratum",
    description: "Elke kroeg op Stratumseind tapt tegelijk voor Astarte: 2x productie.",
    cost: 55500000,
    multiplier: 2,
    isUnlocked: (state) => state.counts.stratum >= 1
  },
  {
    id: "bierfabriek_ketels",
    target: "bierfabriek",
    name: "Turbo Brouwketels",
    badge: "De Bierfabriek",
    description: "Hogedruk-brouwleidingen: De Bierfabriek knalt 2,5x harder.",
    cost: 375000000,
    multiplier: 2.5,
    isUnlocked: (state) => state.counts.bierfabriek >= 1
  },
  {
    id: "grolsch_beugel",
    target: "grolsch",
    name: "Grolsch Beugelparade",
    badge: "Biermerk",
    description: "Honderden Grolsch-beugelflessen ploppen tegelijk open: 2x productie.",
    cost: 2700000000,
    multiplier: 2,
    isUnlocked: (state) => state.counts.grolsch >= 1
  },
  {
    id: "hertog_jan_vat",
    target: "hertogJan",
    name: "Hertog Jan Grand Prestige",
    badge: "Biermerk",
    description: "Gerijpte vaten uit de Arcense kelders: Hertog Jan produceert 2x harder.",
    cost: 19500000000,
    multiplier: 2,
    isUnlocked: (state) => state.counts.hertogJan >= 1
  },
  {
    id: "la_chouffe_kabouter",
    target: "laChouffe",
    name: "Chouffe Kabouterfeest",
    badge: "Biermerk",
    description: "De kabouters schenken non-stop gouden bokalen: La Chouffe 2,5x sneller.",
    cost: 144000000000,
    multiplier: 2.5,
    isUnlocked: (state) => state.counts.laChouffe >= 1
  }
];

export function createInitialState() {
  const counts = {};
  GENERATORS.forEach((gen) => {
    counts[gen.id] = 0;
  });
  return {
    beers: 0,
    totalBeers: 0,
    totalClicks: 0,
    counts,
    upgrades: {},
    highest89Power: -1,
    carnivalElapsedSec: 0,
    carnivalRemainingSec: 0,
    goldenKegsClicked: 0,
    lastSavedAt: Date.now()
  };
}

export function isGeneratorUnlocked(state, generatorOrId) {
  const gen = typeof generatorOrId === "string"
    ? GENERATORS.find((item) => item.id === generatorOrId)
    : generatorOrId;
  if (!gen) return false;
  if (!gen.requiresGenerator) return true;
  return (state.counts?.[gen.requiresGenerator] ?? 0) >= 1;
}

export function getGeneratorCost(generatorId, ownedCount) {
  const gen = GENERATORS.find((item) => item.id === generatorId);
  if (!gen) return Infinity;
  return Math.ceil(gen.baseCost * Math.pow(gen.costGrowth, Math.max(0, ownedCount)));
}

export function getGeneratorBulkCost(generatorId, ownedCount, quantity = 1) {
  const gen = GENERATORS.find((item) => item.id === generatorId);
  if (!gen) return Infinity;
  const qty = Math.max(1, Math.floor(Number(quantity) || 1));
  let total = 0;
  for (let i = 0; i < qty; i += 1) {
    total += Math.ceil(gen.baseCost * Math.pow(gen.costGrowth, Math.max(0, ownedCount + i)));
  }
  return total;
}

export function getGeneratorMultiplier(state, generatorId, whipActive = false) {
  let mult = 1;
  UPGRADES.forEach((upgrade) => {
    if (upgrade.target === generatorId && state.upgrades?.[upgrade.id]) {
      mult *= upgrade.multiplier ?? 1;
    }
  });
  if (generatorId === "groupie" && whipActive && state.upgrades?.groupie_whip) {
    mult *= 2; // Extra zweep-motivatie tijdens de zweepslag!
  }
  return mult;
}

export function getGroupieTier(state) {
  if (state.upgrades?.groupie_whip) return "whip";
  if (state.upgrades?.groupie_tray) return "tray";
  if (state.upgrades?.groupie_shoes) return "shoes";
  return "base";
}

export function getLidThirstLevel(state) {
  let level = 0;
  if (state.upgrades?.lid_thirst_1) level = 1;
  if (state.upgrades?.lid_thirst_2) level = 2;
  if (state.upgrades?.lid_thirst_3) level = 3;
  return level;
}

export function getBouwvalTapCount(state) {
  if (state.upgrades?.tap_3) return 3;
  if (state.upgrades?.tap_2) return 2;
  return 1;
}

export function getGlassTier(state) {
  return state.upgrades?.glass_prio ? "prio" : "grolsch";
}

export function getComboMultiplier(combo = 0) {
  if (combo >= 50) return 2.2;
  if (combo >= 25) return 1.6;
  if (combo >= 10) return 1.25;
  return 1;
}

export function getClickPower(state) {
  let bonus = 0;
  let mult = 1;
  UPGRADES.forEach((upgrade) => {
    if (state.upgrades?.[upgrade.id]) {
      if (upgrade.clickBonus) bonus += upgrade.clickBonus;
      if (upgrade.clickMultiplier) mult *= upgrade.clickMultiplier;
    }
  });
  const lidSynergy = state.upgrades?.lid_thirst_1 ? Math.floor((state.counts?.lid ?? 0) * 0.5) : 0;
  return (1 + bonus + lidSynergy) * mult;
}

export function getGeneratorBps(
  state,
  generatorId,
  { whipActive = false, carnivalActive = false, feverActive = false } = {}
) {
  const gen = GENERATORS.find((item) => item.id === generatorId);
  if (!gen) return 0;
  const count = state.counts?.[generatorId] ?? 0;
  const carnivalMult = carnivalActive ? 3 : 1;
  const feverMult = feverActive ? 2 : 1;
  return count * gen.baseBps * getGeneratorMultiplier(state, generatorId, whipActive) * carnivalMult * feverMult;
}

export function getTotalBps(state, options = {}) {
  return GENERATORS.reduce((sum, gen) => sum + getGeneratorBps(state, gen.id, options), 0);
}

export function computeHighest89Power(totalBeers) {
  const val = Math.max(0, Number(totalBeers) || 0);
  if (val < 89) return -1;
  let power = 0;
  let threshold = 89;
  while (threshold * 10 <= val && power < 24) {
    threshold *= 10;
    power += 1;
  }
  return power;
}

export function sanitizeState(raw) {
  const base = createInitialState();
  if (!raw || typeof raw !== "object") return base;
  base.beers = Math.max(0, Number(raw.beers) || 0);
  base.totalBeers = Math.max(base.beers, Number(raw.totalBeers) || 0);
  base.totalClicks = Math.max(0, Math.floor(Number(raw.totalClicks) || 0));
  GENERATORS.forEach((gen) => {
    base.counts[gen.id] = Math.max(0, Math.floor(Number(raw.counts?.[gen.id]) || 0));
  });
  UPGRADES.forEach((up) => {
    if (raw.upgrades?.[up.id]) base.upgrades[up.id] = true;
  });
  // Migreer oude Robot Groupie saves netjes naar het nieuwe Zwart-Rode Bierblad
  if (raw.upgrades?.groupie_robot) {
    base.upgrades.groupie_tray = true;
    base.upgrades.groupie_shoes = true;
  }
  if (base.upgrades.groupie_whip) {
    base.upgrades.groupie_tray = true;
    base.upgrades.groupie_shoes = true;
  } else if (base.upgrades.groupie_tray && !base.upgrades.groupie_shoes) {
    base.upgrades.groupie_shoes = true;
  }
  if (base.upgrades.lid_thirst_3) {
    base.upgrades.lid_thirst_1 = true;
    base.upgrades.lid_thirst_2 = true;
  } else if (base.upgrades.lid_thirst_2) {
    base.upgrades.lid_thirst_1 = true;
  }
  if (base.upgrades.tap_3 && !base.upgrades.tap_2) base.upgrades.tap_2 = true;

  const saved89 = Number.isFinite(Number(raw.highest89Power)) ? Math.floor(Number(raw.highest89Power)) : null;
  base.highest89Power = saved89 !== null ? Math.max(-1, saved89) : computeHighest89Power(base.totalBeers);
  base.carnivalElapsedSec = Math.min(CARNIVAL_INTERVAL_SEC, Math.max(0, Number(raw.carnivalElapsedSec) || 0));
  base.carnivalRemainingSec = Math.min(CARNIVAL_DURATION_SEC, Math.max(0, Number(raw.carnivalRemainingSec) || 0));
  base.goldenKegsClicked = Math.max(0, Math.floor(Number(raw.goldenKegsClicked) || 0));
  base.lastSavedAt = Number(raw.lastSavedAt) > 0 ? Number(raw.lastSavedAt) : Date.now();
  return base;
}

export function loadSavedState(now = Date.now()) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { state: createInitialState(), offlineEarned: 0, offlineSeconds: 0 };
    const parsed = JSON.parse(raw);
    const state = sanitizeState(parsed);
    state.lastSavedAt = now;
    return { state, offlineEarned: 0, offlineSeconds: 0 };
  } catch {
    return { state: createInitialState(), offlineEarned: 0, offlineSeconds: 0 };
  }
}

export function persistState(state, now = Date.now()) {
  state.lastSavedAt = now;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch { /* negeer opslagfouten in privémodus */ }
}

export function clearSavedState() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch { /* negeer */ }
}

export function isSoundMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setSoundMuted(muted) {
  try {
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch { /* negeer */ }
}

export function formatBeers(amount, allowDecimal = false) {
  const n = Math.max(0, Number(amount) || 0);
  if (n >= 1_000_000_000_000) return `${(n / 1_000_000_000_000).toFixed(2)} bln`;
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)} mld`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)} mln`;
  if (allowDecimal && n > 0 && n < 100) {
    const fixed = n.toFixed(1);
    return fixed.endsWith(".0") ? fixed.slice(0, -2) : fixed.replace(".", ",");
  }
  return Math.floor(n).toLocaleString("nl-NL");
}

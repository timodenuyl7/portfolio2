export const SAVE_KEY = "astarteBierClickerSave_v1";
export const MUTE_KEY = "astarteBierClickerMuted";
export const MAX_OFFLINE_SECONDS = 86400; // 24 uur maximale offline productie

export const GENERATORS = [
  {
    id: "groupie",
    name: "Lopende Groupie",
    roleLabel: "Haalt bier",
    description: "Loopt met het zwart-rode hartjesblad rondjes voor de zaal.",
    baseCost: 15,
    costGrowth: 1.15,
    baseBps: 1
  },
  {
    id: "lid",
    name: "Dorstig Lid",
    roleLabel: "Klikt mee",
    description: "Staat rond jouw pilsglas en tikt zelf extra biertjes binnen.",
    baseCost: 100,
    costGrowth: 1.15,
    baseBps: 5
  },
  {
    id: "bouwvalTap",
    name: "Bouwval Tap",
    roleLabel: "Zwart-rode tap",
    description: "De iconische zwart-rode dispuutstap. Uit te breiden tot 3 kranen.",
    baseCost: 650,
    costGrowth: 1.18,
    baseBps: 32
  },
  {
    id: "dispuutshuis",
    name: "Dispuutshuis",
    roleLabel: "Bierhalende foeten",
    description: "Dispuutshuis vol met bierhalende foeten die kratten blijven aanslepen.",
    baseCost: 4200,
    costGrowth: 1.18,
    baseBps: 185
  },
  {
    id: "soos",
    name: "De Soos",
    roleLabel: "Soos vol tappers",
    description: "Het beroemde witte gebouw aan de binnenstad: elke bar staat vol tappers.",
    baseCost: 26000,
    costGrowth: 1.18,
    baseBps: 980
  },
  {
    id: "stratum",
    name: "Heel Stratum",
    roleLabel: "Stratumseind",
    description: "Heel Stratumseind tapt mee op het ritme van Het Goddelijke Dispuut Astarte.",
    baseCost: 165000,
    costGrowth: 1.19,
    baseBps: 5200
  },
  {
    id: "bierfabriek",
    name: "De Bierfabriek",
    roleLabel: "Industriële tap",
    description: "Volautomatische brouwketels en pijpleidingen rechtstreeks naar de GroupieBar.",
    baseCost: 1100000,
    costGrowth: 1.2,
    baseBps: 28000
  }
];

export const UPGRADES = [
  {
    id: "glass_prio",
    target: "click",
    name: "Prio Glas (Astarte Kelk)",
    badge: "Glas-upgrade",
    description: "Upgrade van het Grolsch A-glas naar het Astarte Prio-glas: elke klik telt 2x zo zwaar.",
    cost: 750,
    clickMultiplier: 2,
    isUnlocked: (state) => state.totalBeers >= 120 || state.totalClicks >= 25
  },
  {
    id: "groupie_shoes",
    target: "groupie",
    name: "Hardloopschoenen",
    badge: "Groupie",
    description: "Lopende Groupies sprinten over de vloer: 2x sneller en 2x zoveel bier.",
    cost: 120,
    multiplier: 2,
    isUnlocked: (state) => state.counts.groupie >= 1
  },
  {
    id: "groupie_robot",
    target: "groupie",
    name: "Robot Groupie",
    badge: "Groupie",
    description: "Mechanische Astarte-versterking: verhoogt alle Groupies nog eens met 3x.",
    cost: 1200,
    multiplier: 3,
    requires: "groupie_shoes",
    isUnlocked: (state) => state.counts.groupie >= 5 && Boolean(state.upgrades.groupie_shoes)
  },
  {
    id: "lid_thirst_1",
    target: "lid",
    name: "Dorstigere Leden I",
    badge: "Lid",
    description: "Leden klikken 2x sneller om het glas heen en jouw klik geeft +1 biertje.",
    cost: 250,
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
    cost: 1800,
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
    cost: 9500,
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
    cost: 2400,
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
    cost: 14000,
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
    cost: 28000,
    multiplier: 2,
    isUnlocked: (state) => state.counts.dispuutshuis >= 1
  },
  {
    id: "soos_tappers",
    target: "soos",
    name: "Volle Tapploeg in de Soos",
    badge: "De Soos",
    description: "Extra fusten aangeslagen in het witte pand: De Soos produceert 2x zoveel bier.",
    cost: 180000,
    multiplier: 2,
    isUnlocked: (state) => state.counts.soos >= 1
  },
  {
    id: "stratum_kroegentocht",
    target: "stratum",
    name: "Stratumseind Open Bar",
    badge: "Heel Stratum",
    description: "Elke kroeg op Stratumseind tapt tegelijk voor Astarte: 2x productie.",
    cost: 1200000,
    multiplier: 2,
    isUnlocked: (state) => state.counts.stratum >= 1
  },
  {
    id: "bierfabriek_ketels",
    target: "bierfabriek",
    name: "Turbo Brouwketels",
    badge: "De Bierfabriek",
    description: "Hogedruk-brouwleidingen: De Bierfabriek knalt 2,5x harder.",
    cost: 7500000,
    multiplier: 2.5,
    isUnlocked: (state) => state.counts.bierfabriek >= 1
  }
];

export function createInitialState() {
  return {
    beers: 0,
    totalBeers: 0,
    totalClicks: 0,
    counts: {
      groupie: 0,
      lid: 0,
      bouwvalTap: 0
    },
    upgrades: {},
    lastSavedAt: Date.now()
  };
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

export function getGeneratorMultiplier(state, generatorId) {
  let mult = 1;
  UPGRADES.forEach((upgrade) => {
    if (upgrade.target === generatorId && state.upgrades?.[upgrade.id]) {
      mult *= upgrade.multiplier ?? 1;
    }
  });
  return mult;
}

export function getGroupieTier(state) {
  if (state.upgrades?.groupie_robot) return "robot";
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

export function getGeneratorBps(state, generatorId) {
  const gen = GENERATORS.find((item) => item.id === generatorId);
  if (!gen) return 0;
  const count = state.counts?.[generatorId] ?? 0;
  return count * gen.baseBps * getGeneratorMultiplier(state, generatorId);
}

export function getTotalBps(state) {
  return GENERATORS.reduce((sum, gen) => sum + getGeneratorBps(state, gen.id), 0);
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
  // Zorg dat opeenvolgende upgrades consistent blijven
  if (base.upgrades.groupie_robot && !base.upgrades.groupie_shoes) base.upgrades.groupie_shoes = true;
  if (base.upgrades.lid_thirst_3) {
    base.upgrades.lid_thirst_1 = true;
    base.upgrades.lid_thirst_2 = true;
  } else if (base.upgrades.lid_thirst_2) {
    base.upgrades.lid_thirst_1 = true;
  }
  if (base.upgrades.tap_3 && !base.upgrades.tap_2) base.upgrades.tap_2 = true;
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
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)} mld`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)} mln`;
  if (allowDecimal && n > 0 && n < 100) {
    const fixed = n.toFixed(1);
    return fixed.endsWith(".0") ? fixed.slice(0, -2) : fixed.replace(".", ",");
  }
  return Math.floor(n).toLocaleString("nl-NL");
}

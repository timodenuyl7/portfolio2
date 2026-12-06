const BANK_KEY = "groupieCookedPuzzleBank";
const UPGRADES_KEY = "groupieCookedUpgrades";
const MUTE_KEY = "groupieCookedMuted";

export const UPGRADE_CATALOG = [
  {
    id: "tapSpeed",
    name: "Snellere tap",
    description: "Tapt en schenkt sneller vol",
    maxLevel: 3,
    costs: [10, 18, 28],
    values: [0.72, 0.56, 0.42, 0.3],
    formatValue: (level) => `${[0.72, 0.56, 0.42, 0.3][level].toFixed(2)}s`
  },
  {
    id: "moveSpeed",
    name: "Hardloopschoenen",
    description: "Loop sneller door de GroupieBar",
    maxLevel: 3,
    costs: [10, 18, 28],
    values: [2.8, 3.25, 3.7, 4.15],
    formatValue: (level) => `${Math.round(([2.8, 3.25, 3.7, 4.15][level] / 2.8) * 100)}%`
  },
  {
    id: "traySize",
    name: "Groter bierblad",
    description: "Meer glazen tegelijk op het blad",
    maxLevel: 2,
    costs: [12, 22],
    values: [12, 16, 20],
    formatValue: (level) => `${[12, 16, 20][level]} glazen`
  },
  {
    id: "spoilTime",
    name: "Koelhouder",
    description: "Bier blijft langer vers voor het bederft",
    maxLevel: 2,
    costs: [12, 22],
    values: [20, 26, 32],
    formatValue: (level) => `${[20, 26, 32][level]}s`
  }
];

export function getPuzzleBank() {
  try {
    return Math.max(0, Math.floor(Number(localStorage.getItem(BANK_KEY) || 0)));
  } catch {
    return 0;
  }
}

export function addPuzzlePieces(amount) {
  const next = Math.max(0, getPuzzleBank() + Math.max(0, Math.floor(amount)));
  try {
    localStorage.setItem(BANK_KEY, String(next));
  } catch { /* ignore storage errors */ }
  return next;
}

export function getUpgradeLevels() {
  const defaults = { tapSpeed: 0, moveSpeed: 0, traySize: 0, spoilTime: 0 };
  try {
    const raw = localStorage.getItem(UPGRADES_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    const result = { ...defaults };
    UPGRADE_CATALOG.forEach((item) => {
      const val = Number(parsed?.[item.id] ?? 0);
      result[item.id] = Number.isInteger(val) ? Math.max(0, Math.min(item.maxLevel, val)) : 0;
    });
    return result;
  } catch {
    return defaults;
  }
}

export function getGameStats() {
  const levels = getUpgradeLevels();
  const findVal = (id) => {
    const item = UPGRADE_CATALOG.find((entry) => entry.id === id);
    return item.values[levels[id] ?? 0];
  };
  return {
    pourDuration: findVal("tapSpeed"),
    moveSpeed: findVal("moveSpeed"),
    trayCapacity: findVal("traySize"),
    spoilSeconds: findVal("spoilTime")
  };
}

export function buyUpgrade(id) {
  const item = UPGRADE_CATALOG.find((entry) => entry.id === id);
  if (!item) return { ok: false, reason: "Onbekende upgrade." };
  const levels = getUpgradeLevels();
  const current = levels[id] ?? 0;
  if (current >= item.maxLevel) return { ok: false, reason: "Al maximaal verbeterd." };
  const cost = item.costs[current];
  const bank = getPuzzleBank();
  if (bank < cost) return { ok: false, reason: `Je hebt ${cost} puzzelstukjes nodig.` };
  levels[id] = current + 1;
  try {
    localStorage.setItem(BANK_KEY, String(bank - cost));
    localStorage.setItem(UPGRADES_KEY, JSON.stringify(levels));
  } catch {
    return { ok: false, reason: "Opslaan mislukt." };
  }
  return { ok: true, bank: bank - cost, levels };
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
  } catch { /* ignore */ }
}

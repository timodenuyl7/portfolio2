const BANK_KEY = "groupieCookedPuzzleBank";
const UPGRADES_KEY = "groupieCookedUpgrades";
const GROUPIE_UPGRADES_KEY = "groupieCookedGroupieUpgrades";
const STARS_KEY = "groupieCookedStars";
const MUTE_KEY = "groupieCookedMuted";
const UNLOCKED_KEY = "groupieCookedUnlocked";
const SJAARS_UNLOCKED_KEY = "groupieCookedSjaarsUnlocked";
const PLAYER_ROLE_KEY = "groupieCookedPlayerRole";
const TUTORIAL_KEY = "groupieCookedTutorialComplete";
const DEV_RETURN_KEY = "groupieCookedDevReturn";

export function isDevReturnActive() {
  try {
    return sessionStorage.getItem(DEV_RETURN_KEY) === "1";
  } catch {
    return false;
  }
}

export function setDevReturnActive(active) {
  try {
    if (active) sessionStorage.setItem(DEV_RETURN_KEY, "1");
    else sessionStorage.removeItem(DEV_RETURN_KEY);
  } catch { /* ignore */ }
}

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
    name: "Betere stapelkunsten",
    description: "Stapel meer biertjes bovenop de 12 gaten",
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
  },
  {
    id: "sprint",
    name: "Sprintknop",
    description: "Krijg een sprintknop met steeds kortere cooldown",
    maxLevel: 3,
    costs: [50, 75, 105],
    values: [0, 8.9, 5.5, 2.5],
    formatValue: (level) => (level === 0 ? "Geen knop" : `${[0, 8.9, 5.5, 2.5][level].toFixed(1)}s cooldown`)
  },
  {
    id: "twoHands",
    name: "Twee handen",
    description: "Til 2 glazen, biertjes of snacks tegelijk",
    maxLevel: 1,
    costs: [50],
    values: [1, 2],
    formatValue: (level) => (level === 0 ? "1 hand" : "2 handen")
  }
];

export const GROUPIE_UPGRADE_CATALOG = [
  {
    id: "serviceSpeed",
    name: "Snellere service",
    description: "Groupie schakelt sneller tussen bonnen en tafels",
    maxLevel: 3,
    costs: [10, 18, 28],
    values: [0.25, 0.14, 0.06, 0],
    formatValue: (level) => (level === 0 ? "Normaal" : `${["", "+35%", "+70%", "+100%"][level]} sneller`)
  },
  {
    id: "moveSpeed",
    name: "Hardloopschoenen",
    description: "Groupie loopt sneller door de zaal",
    maxLevel: 3,
    costs: [10, 18, 28],
    values: [2.8, 3.25, 3.7, 4.15],
    formatValue: (level) => `${Math.round(([2.8, 3.25, 3.7, 4.15][level] / 2.8) * 100)}%`
  },
  {
    id: "traySize",
    name: "Betere stapelkunsten",
    description: "Groupie stapelt meer biertjes op het blad",
    maxLevel: 2,
    costs: [12, 22],
    values: [12, 16, 20],
    formatValue: (level) => `${[12, 16, 20][level]} glazen`
  },
  {
    id: "spoilTime",
    name: "Koelhouder",
    description: "Bier op het Groupie-blad blijft langer vers",
    maxLevel: 2,
    costs: [12, 22],
    values: [20, 26, 32],
    formatValue: (level) => `${[20, 26, 32][level]}s`
  },
  {
    id: "sprint",
    name: "Sprintknop",
    description: "Groupie sprint met steeds kortere cooldown",
    maxLevel: 3,
    costs: [50, 75, 105],
    values: [0, 8.9, 5.5, 2.5],
    formatValue: (level) => (level === 0 ? "Geen sprint" : `${[0, 8.9, 5.5, 2.5][level].toFixed(1)}s cooldown`)
  },
  {
    id: "twoHands",
    name: "Twee handen",
    description: "Groupie tilt 2 snacks tegelijk",
    maxLevel: 1,
    costs: [50],
    values: [1, 2],
    formatValue: (level) => (level === 0 ? "1 hand" : "2 handen")
  },
  {
    id: "extraGroupie",
    name: "Extra Groupie",
    description: "Huur een tweede automatische Groupie in voor de zaal",
    maxLevel: 1,
    costs: [200],
    values: [1, 2],
    formatValue: (level) => (level === 0 ? "1 Groupie" : "2 Groupies")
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

function readCatalogLevels(storageKey, catalog) {
  const defaults = {};
  catalog.forEach((item) => { defaults[item.id] = 0; });
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    const result = { ...defaults };
    catalog.forEach((item) => {
      const val = Number(parsed?.[item.id] ?? 0);
      result[item.id] = Number.isInteger(val) ? Math.max(0, Math.min(item.maxLevel, val)) : 0;
    });
    return result;
  } catch {
    return defaults;
  }
}

export function getUpgradeLevels() {
  return readCatalogLevels(UPGRADES_KEY, UPGRADE_CATALOG);
}

export function getGroupieUpgradeLevels() {
  return readCatalogLevels(GROUPIE_UPGRADES_KEY, GROUPIE_UPGRADE_CATALOG);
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
    spoilSeconds: findVal("spoilTime"),
    sprintUnlocked: (levels.sprint ?? 0) > 0,
    sprintCooldown: findVal("sprint") || 8.9,
    handCapacity: findVal("twoHands")
  };
}

export function getGroupieStats() {
  const levels = getGroupieUpgradeLevels();
  const findVal = (id) => {
    const item = GROUPIE_UPGRADE_CATALOG.find((entry) => entry.id === id);
    return item.values[levels[id] ?? 0];
  };
  return {
    actionCooldown: findVal("serviceSpeed"),
    moveSpeed: findVal("moveSpeed"),
    trayCapacity: findVal("traySize"),
    spoilSeconds: findVal("spoilTime"),
    sprintUnlocked: (levels.sprint ?? 0) > 0,
    sprintCooldown: findVal("sprint") || 8.9,
    handCapacity: findVal("twoHands"),
    groupieCount: findVal("extraGroupie")
  };
}

function purchaseCatalogUpgrade(storageKey, catalog, id) {
  const item = catalog.find((entry) => entry.id === id);
  if (!item) return { ok: false, reason: "Onbekende upgrade." };
  const levels = readCatalogLevels(storageKey, catalog);
  const current = levels[id] ?? 0;
  if (current >= item.maxLevel) return { ok: false, reason: "Al maximaal verbeterd." };
  const cost = item.costs[current];
  const bank = getPuzzleBank();
  if (bank < cost) return { ok: false, reason: `Je hebt ${cost} puzzelstukjes nodig.` };
  levels[id] = current + 1;
  try {
    localStorage.setItem(BANK_KEY, String(bank - cost));
    localStorage.setItem(storageKey, JSON.stringify(levels));
  } catch {
    return { ok: false, reason: "Opslaan mislukt." };
  }
  return { ok: true, bank: bank - cost, levels };
}

export function buyUpgrade(id) {
  return purchaseCatalogUpgrade(UPGRADES_KEY, UPGRADE_CATALOG, id);
}

export function buyGroupieUpgrade(id) {
  return purchaseCatalogUpgrade(GROUPIE_UPGRADES_KEY, GROUPIE_UPGRADE_CATALOG, id);
}

export function getLevelStars() {
  try {
    const raw = localStorage.getItem(STARS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const cleaned = {};
    Object.entries(parsed || {}).forEach(([k, v]) => {
      const n = Number(v);
      if (Number.isInteger(n) && n >= 0 && n <= 3) cleaned[k] = n;
    });
    return cleaned;
  } catch {
    return {};
  }
}

export function getStarsForLevel(levelIndex) {
  return getLevelStars()[String(levelIndex)] ?? 0;
}

export function saveLevelStars(levelIndex, stars) {
  const clamped = Math.max(1, Math.min(3, Math.round(stars)));
  const all = getLevelStars();
  const prev = all[String(levelIndex)] ?? 0;
  const best = Math.max(prev, clamped);
  all[String(levelIndex)] = best;
  try {
    localStorage.setItem(STARS_KEY, JSON.stringify(all));
  } catch { /* ignore */ }
  return { earned: clamped, best, isNewBest: clamped > prev };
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

export function getUnlockedLevelIndex(maxLevel = 6) {
  try {
    return Math.max(0, Math.min(maxLevel, Number(localStorage.getItem(UNLOCKED_KEY) || 0)));
  } catch {
    return 0;
  }
}

export function isTutorialComplete() {
  try {
    return localStorage.getItem(TUTORIAL_KEY) === "1";
  } catch {
    return false;
  }
}

export function setTutorialComplete(done = true) {
  try {
    if (done) localStorage.setItem(TUTORIAL_KEY, "1");
    else localStorage.removeItem(TUTORIAL_KEY);
  } catch { /* ignore */ }
}

export function isSjaarsUnlocked() {
  try {
    return localStorage.getItem(SJAARS_UNLOCKED_KEY) === "1";
  } catch {
    return false;
  }
}

export function unlockSjaarsMode(maxLevel = 6) {
  const wasUnlocked = isSjaarsUnlocked();
  try {
    localStorage.setItem(SJAARS_UNLOCKED_KEY, "1");
    localStorage.setItem(UNLOCKED_KEY, String(maxLevel));
  } catch { /* ignore */ }
  return !wasUnlocked;
}

export function getPlayerRole() {
  if (!isSjaarsUnlocked()) return "groupie";
  try {
    return localStorage.getItem(PLAYER_ROLE_KEY) === "sjaars" ? "sjaars" : "groupie";
  } catch {
    return "groupie";
  }
}

export function setPlayerRole(role) {
  const normalized = role === "sjaars" && isSjaarsUnlocked() ? "sjaars" : "groupie";
  try {
    localStorage.setItem(PLAYER_ROLE_KEY, normalized);
  } catch { /* ignore */ }
  return normalized;
}

export function unlockAllForDev(maxLevel = 6) {
  try {
    localStorage.setItem(UNLOCKED_KEY, String(maxLevel));
    localStorage.setItem(SJAARS_UNLOCKED_KEY, "1");
  } catch { /* ignore */ }
}

export function resetUpgradesOnly() {
  try {
    localStorage.removeItem(UPGRADES_KEY);
    localStorage.removeItem(GROUPIE_UPGRADES_KEY);
  } catch { /* ignore */ }
}

export function resetAllProgress() {
  try {
    [
      BANK_KEY,
      UPGRADES_KEY,
      GROUPIE_UPGRADES_KEY,
      STARS_KEY,
      UNLOCKED_KEY,
      SJAARS_UNLOCKED_KEY,
      PLAYER_ROLE_KEY,
      TUTORIAL_KEY
    ].forEach((key) => localStorage.removeItem(key));
  } catch { /* ignore */ }
}

export function syncDocumentTitle(role = getPlayerRole()) {
  if (typeof document === "undefined") return;
  const isSjaars = role === "sjaars";
  document.title = isSjaars
    ? "Sjaars Cooked (SjaarsCooked) – De SjaarsBar"
    : "Groupie Cooked (GroupieCooked) – Het Goddelijke Dispuut Astarte (Eindhoven)";
  const brandEl = document.querySelector(".game-topline .brand");
  const noteEl = document.querySelector(".game-topline .topline-note");
  if (brandEl) {
    brandEl.innerHTML = isSjaars ? "SJAARS<span>COOKED</span>" : "GROUPIE<span>COOKED</span>";
    brandEl.setAttribute("aria-label", isSjaars ? "Sjaars Cooked" : "Groupie Cooked");
  }
  if (noteEl) {
    noteEl.textContent = isSjaars ? "DE SJAARSBAR" : "DE GROUPIEBAR";
  }
}


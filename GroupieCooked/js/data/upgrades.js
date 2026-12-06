const BANK_KEY = "groupieCookedPuzzleBank";
const UPGRADES_KEY = "groupieCookedUpgrades";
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

export function getUnlockedLevelIndex(maxLevel = 6) {
  try {
    return Math.max(0, Math.min(maxLevel, Number(localStorage.getItem(UNLOCKED_KEY) || 0)));
  } catch {
    return 0;
  }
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
  } catch { /* ignore */ }
}

export function resetAllProgress() {
  try {
    [
      BANK_KEY,
      UPGRADES_KEY,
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
  document.title = isSjaars ? "SjaarsCooked - De SjaarsBar" : "GroupieCooked - De GroupieBar";
  const brandEl = document.querySelector(".game-topline .brand");
  const noteEl = document.querySelector(".game-topline .topline-note");
  if (brandEl) {
    brandEl.innerHTML = isSjaars ? "SJAARS<span>COOKED</span>" : "GROUPIE<span>COOKED</span>";
    brandEl.setAttribute("aria-label", isSjaars ? "SjaarsCooked" : "GroupieCooked");
  }
  if (noteEl) {
    noteEl.textContent = isSjaars ? "DE SJAARSBAR" : "DE GROUPIEBAR";
  }
}


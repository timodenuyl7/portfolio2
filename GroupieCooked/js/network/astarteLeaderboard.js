import {
  getLevelStars,
  getPuzzleBank,
  getUnlockedLevelIndex,
  isSjaarsUnlocked
} from "../data/upgrades.js";
import { soundEffects } from "../audio/soundEffects.js";

const ACTIVE_ROLES = new Set(["groupie", "lid", "prioraat", "beheerder"]);
const MONTHLY_KEY = "groupieCookedMonthly_v1";
const NL_MONTHS_SHORT = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const COMMON_TOKEN_KEYS = [
  "token",
  "auth_token",
  "authToken",
  "jwt",
  "access_token",
  "accessToken",
  "astarte_token",
  "members_token",
  "astarteToken"
];

let memoryToken = null;
let tokenFromExternalSession = false;
let currentMember = null;
let apiSupported = null;
let authoritativePeriodKey = null;
let lastSubmittedSignature = "";
let submitInFlight = false;
let modalBound = false;

function getAmsterdamParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Amsterdam",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  });
  const map = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") map[part.type] = Number(part.value);
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour,
    minute: map.minute,
    second: map.second
  };
}

function firstMondayOfMonth(year, month) {
  const weekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return 1 + ((1 - weekday + 7) % 7);
}

export function getCurrentLuchtalarmPeriod(now = new Date()) {
  const nl = getAmsterdamParts(now);
  const firstMon = firstMondayOfMonth(nl.year, nl.month);
  const pastSiren = nl.day > firstMon || (nl.day === firstMon && nl.hour >= 12);

  let activeYear = nl.year;
  let activeMonth = nl.month;
  let nextYear = nl.year;
  let nextMonth = nl.month;

  if (pastSiren) {
    nextMonth += 1;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
  } else {
    activeMonth -= 1;
    if (activeMonth < 1) {
      activeMonth = 12;
      activeYear -= 1;
    }
  }

  const nextDay = firstMondayOfMonth(nextYear, nextMonth);
  const periodKey = `${activeYear}-${String(activeMonth).padStart(2, "0")}`;
  const nextResetLabel = `ma ${nextDay} ${NL_MONTHS_SHORT[nextMonth - 1]} 12:00`;
  return { periodKey, nextResetLabel };
}

function readMonthlyTracker() {
  const periodKey = authoritativePeriodKey || getCurrentLuchtalarmPeriod().periodKey;
  let tracker = null;
  try {
    const raw = window.localStorage?.getItem(MONTHLY_KEY);
    if (raw) tracker = JSON.parse(raw);
  } catch {
    tracker = null;
  }

  if (!tracker || typeof tracker !== "object" || !tracker.periodKey) {
    tracker = {
      periodKey,
      starsByLevel: getLevelStars(),
      puzzleEarned: getPuzzleBank(),
      sjaarsUnlocked: isSjaarsUnlocked()
    };
  } else if (tracker.periodKey !== periodKey) {
    tracker = {
      periodKey,
      starsByLevel: {},
      puzzleEarned: 0,
      sjaarsUnlocked: false
    };
  }

  try {
    window.localStorage?.setItem(MONTHLY_KEY, JSON.stringify(tracker));
  } catch {
    // Ignore storage quota errors
  }

  return tracker;
}

export function recordGroupieMonthlyLevelWin(levelIndex, stars, piecesEarned, sjaarsUnlocked) {
  const tracker = readMonthlyTracker();
  const key = String(levelIndex);
  const prevStars = Number(tracker.starsByLevel?.[key] ?? 0);
  tracker.starsByLevel = { ...(tracker.starsByLevel || {}), [key]: Math.max(prevStars, Math.min(3, Math.round(stars))) };
  tracker.puzzleEarned = Math.max(0, Math.floor((Number(tracker.puzzleEarned) || 0) + Math.max(0, Math.round(piecesEarned))));
  tracker.sjaarsUnlocked = Boolean(tracker.sjaarsUnlocked || sjaarsUnlocked);
  try {
    window.localStorage?.setItem(MONTHLY_KEY, JSON.stringify(tracker));
  } catch {
    // Ignore storage errors
  }
  return tracker;
}

function looksLikeJwt(value) {
  return typeof value === "string" && /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value.trim());
}

function readExternalAppToken() {
  for (const store of [window.localStorage, window.sessionStorage]) {
    if (!store) continue;
    try {
      for (const key of COMMON_TOKEN_KEYS) {
        const val = store.getItem(key);
        if (looksLikeJwt(val)) return val.trim();
        if (val && val.startsWith("{")) {
          const parsed = JSON.parse(val);
          const nested = parsed?.token ?? parsed?.accessToken ?? parsed?.jwt;
          if (looksLikeJwt(nested)) return nested.trim();
        }
      }
      for (let i = 0; i < store.length; i += 1) {
        const key = store.key(i);
        if (!key || key.startsWith("astarteBierClicker") || key.startsWith("groupieCooked")) continue;
        const val = store.getItem(key);
        if (looksLikeJwt(val)) return val.trim();
      }
    } catch {
      // Ignore storage access errors
    }
  }
  return null;
}

function getActiveToken() {
  if (memoryToken) return memoryToken;
  const external = readExternalAppToken();
  if (external) {
    tokenFromExternalSession = true;
    return external;
  }
  return null;
}

async function apiFetch(path, options = {}) {
  const token = getActiveToken();
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const response = await fetch(path, { ...options, headers });
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    const err = new Error("NO_API");
    err.code = "NO_API";
    throw err;
  }
  const data = await response.json();
  if (!response.ok) {
    const err = new Error(data?.error || data?.message || `HTTP ${response.status}`);
    err.status = response.status;
    throw err;
  }
  return data;
}

export function getGroupieScoreSnapshot() {
  const tracker = readMonthlyTracker();
  const totalStars = Object.values(tracker.starsByLevel || {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
  const puzzleBank = Math.max(0, Math.min(50000, Math.floor(Number(tracker.puzzleEarned) || 0)));
  const unlockedLevel = getUnlockedLevelIndex(6);
  const sjaarsUnlocked = Boolean(tracker.sjaarsUnlocked);
  const score = totalStars * 1000 + puzzleBank + (sjaarsUnlocked ? 2500 : 0);
  return { periodKey: tracker.periodKey, totalStars, puzzleBank, unlockedLevel, sjaarsUnlocked, score };
}

export async function resolveGroupieMemberSession() {
  if (apiSupported === null) {
    try {
      const data = await apiFetch("/api/v1/health", { method: "GET" });
      apiSupported = Boolean(data && (data.status === "ok" || data.db !== undefined));
    } catch {
      apiSupported = false;
    }
  }
  if (!apiSupported) {
    currentMember = null;
    return { available: false, member: null };
  }

  let token = getActiveToken();
  if (!token) {
    try {
      const autheliaRes = await apiFetch("/api/v1/auth/authelia", { method: "GET" });
      if (autheliaRes?.token) {
        memoryToken = autheliaRes.token;
        tokenFromExternalSession = false;
        token = memoryToken;
      }
    } catch {
      // Authelia header not active; fall back to manual login
    }
  }

  if (!token) {
    currentMember = null;
    return { available: true, member: null };
  }

  try {
    const me = await apiFetch("/api/v1/auth/me", { method: "GET" });
    const user = me?.user ?? me;
    const profile = me?.profile ?? user?.profile ?? {};
    const displayName = user?.display_name || profile?.display_name || profile?.nickname || user?.first_name || "Lid";
    currentMember = {
      id: user?.id,
      displayName,
      lichting: user?.lichting ?? "",
      role: user?.role ?? ""
    };
    return { available: true, member: currentMember };
  } catch (err) {
    if (err.status === 401 || err.status === 403) {
      memoryToken = null;
      currentMember = null;
    }
    return { available: true, member: null };
  }
}

export function isActiveAstarteMember(member = currentMember) {
  return Boolean(member && ACTIVE_ROLES.has(member.role));
}

export async function syncGroupieLeaderboardProgress(force = false) {
  if (submitInFlight) return null;
  if (!currentMember) {
    const res = await resolveGroupieMemberSession();
    if (!res.available || !isActiveAstarteMember(res.member)) return null;
  } else if (!isActiveAstarteMember(currentMember)) {
    return null;
  }

  const snap = getGroupieScoreSnapshot();
  const signature = `${snap.periodKey}|${snap.totalStars}|${snap.puzzleBank}|${snap.unlockedLevel}|${snap.sjaarsUnlocked ? 1 : 0}`;
  if (!force && signature === lastSubmittedSignature) return null;
  if (!force && snap.score <= 0) return null;

  submitInFlight = true;
  try {
    const res = await apiFetch("/api/v1/scores/groupiecooked", {
      method: "POST",
      body: JSON.stringify(snap)
    });
    if (res?.periodKey) authoritativePeriodKey = res.periodKey;
    lastSubmittedSignature = signature;
    return res;
  } catch {
    return null;
  } finally {
    submitInFlight = false;
  }
}

function getModalElements() {
  return {
    modal: document.getElementById("gc-leaderboard-modal"),
    resetInfo: document.getElementById("gc-lb-reset-info"),
    closeBtn: document.getElementById("gc-lb-close-btn"),
    memberBar: document.getElementById("gc-lb-member-bar"),
    memberName: document.getElementById("gc-lb-member-name"),
    syncStatus: document.getElementById("gc-lb-sync-status"),
    syncBtn: document.getElementById("gc-lb-sync-btn"),
    logoutBtn: document.getElementById("gc-lb-logout-btn"),
    nameForm: document.getElementById("gc-lb-name-form"),
    nameInput: document.getElementById("gc-lb-name-input"),
    nameSaveBtn: document.getElementById("gc-lb-name-save"),
    loginForm: document.getElementById("gc-lb-login-form"),
    emailInput: document.getElementById("gc-lb-email"),
    passwordInput: document.getElementById("gc-lb-password"),
    loginSubmitBtn: document.getElementById("gc-lb-login-submit"),
    loginError: document.getElementById("gc-lb-login-error"),
    notice: document.getElementById("gc-lb-notice"),
    tableWrap: document.getElementById("gc-lb-table-wrap"),
    tbody: document.getElementById("gc-lb-tbody")
  };
}

function renderGroupieLeaderboardRows(tbody, entries) {
  tbody.textContent = "";
  if (!entries?.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 5;
    td.className = "gc-lb-empty";
    td.textContent = "Nog geen Astarte-leden op het maandscorebord. Speel een dienst uit en sla je voortgang op!";
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  entries.forEach((entry) => {
    const tr = document.createElement("tr");
    if (entry.isMe) tr.className = "is-me";

    const rankTd = document.createElement("td");
    rankTd.className = "gc-lb-rank";
    rankTd.textContent = `#${entry.rank}`;

    const nameTd = document.createElement("td");
    nameTd.textContent = entry.displayName || entry.fullName || "Lid";

    const lichtingTd = document.createElement("td");
    lichtingTd.className = "gc-lb-lichting";
    lichtingTd.textContent = entry.lichting ? `'${String(entry.lichting).slice(-2)}` : "—";

    const progressTd = document.createElement("td");
    progressTd.className = "gc-lb-progress";
    const stars = Number(entry.stats?.totalStars ?? 0);
    const puzzleBank = Number(entry.stats?.puzzleBank ?? 0);
    const roleLabel = entry.stats?.sjaarsUnlocked ? "Sjaars" : "Groupie";
    progressTd.textContent = `${stars}/21 ★ · ${roleLabel} · ${puzzleBank} st.`;

    const scoreTd = document.createElement("td");
    scoreTd.className = "gc-lb-score";
    scoreTd.textContent = Number(entry.score ?? 0).toLocaleString("nl-NL");

    tr.append(rankTd, nameTd, lichtingTd, progressTd, scoreTd);
    tbody.appendChild(tr);
  });
}

async function refreshModalContent(syncFirst = false) {
  const els = getModalElements();
  if (!els.modal) return;
  els.loginError.hidden = true;
  els.notice.hidden = true;
  els.memberBar.hidden = true;
  els.loginForm.hidden = true;
  els.tableWrap.hidden = true;

  const fallbackReset = getCurrentLuchtalarmPeriod();
  if (els.resetInfo) {
    els.resetInfo.textContent = `Maandscorebord · Reset bij luchtalarm (${fallbackReset.nextResetLabel})`;
  }

  const { available, member } = await resolveGroupieMemberSession();
  if (!available) {
    els.notice.textContent =
      "Het Astarte-scorebord werkt via hgdastarte.nl/GroupieCooked voor actieve dispuutsleden. Jouw voortgang blijft in deze browser wel gewoon bewaard.";
    els.notice.hidden = false;
    return;
  }

  if (!member) {
    els.loginForm.hidden = false;
    return;
  }

  if (!isActiveAstarteMember(member)) {
    els.notice.textContent =
      `Ingelogd als ${member.displayName} (${member.role}). Het dispuutsscorebord is alleen toegankelijk voor actieve Astarte-leden.`;
    els.notice.hidden = false;
    return;
  }

  els.memberBar.hidden = false;
  const lichtingTag = member.lichting ? ` · Lichting '${String(member.lichting).slice(-2)}` : "";
  els.memberName.textContent = `${member.displayName}${lichtingTag}`;
  els.logoutBtn.hidden = !(memoryToken && !tokenFromExternalSession);

  const snap = getGroupieScoreSnapshot();
  if (syncFirst) {
    els.syncStatus.textContent = "Maandvoortgang opslaan...";
    const saved = await syncGroupieLeaderboardProgress(true);
    els.syncStatus.textContent = saved
      ? `Maandscore opgeslagen: ${saved.score.toLocaleString("nl-NL")} (${snap.totalStars}/21 ★)`
      : `Deze maand: ${snap.score.toLocaleString("nl-NL")} (${snap.totalStars}/21 ★)`;
  } else {
    els.syncStatus.textContent = `Deze maand: ${snap.totalStars}/21 ★ · ${snap.puzzleBank} puzzelstukjes`;
  }

  try {
    const data = await apiFetch("/api/v1/scores/groupiecooked", { method: "GET" });
    if (data?.periodKey) authoritativePeriodKey = data.periodKey;
    if (data?.nextResetLabel && els.resetInfo) {
      els.resetInfo.textContent =
        `Maandscorebord (${data.periodKey}) · Reset bij luchtalarm (${data.nextResetLabel})`;
    }
    if (els.nameInput && document.activeElement !== els.nameInput) {
      els.nameInput.value = data?.myCustomName ?? "";
    }
    renderGroupieLeaderboardRows(els.tbody, data?.entries ?? []);
    els.tableWrap.hidden = false;
  } catch (err) {
    els.notice.textContent = err.message || "Scorebord laden mislukt.";
    els.notice.hidden = false;
  }
}

export function bindGroupieLeaderboardModal() {
  if (modalBound) return;
  const els = getModalElements();
  if (!els.modal) return;
  modalBound = true;

  els.modal.querySelectorAll("input").forEach((input) => {
    input.addEventListener("keydown", (event) => event.stopPropagation());
    input.addEventListener("keyup", (event) => event.stopPropagation());
  });

  els.closeBtn?.addEventListener("click", () => {
    soundEffects.playPop();
    els.modal.hidden = true;
  });

  els.modal.addEventListener("click", (event) => {
    if (event.target === els.modal) {
      els.modal.hidden = true;
    }
  });

  window.addEventListener("keydown", (event) => {
    if (event.code === "Escape" && !els.modal.hidden) {
      els.modal.hidden = true;
    }
  });

  els.syncBtn?.addEventListener("click", async () => {
    soundEffects.playPop();
    els.syncBtn.disabled = true;
    await refreshModalContent(true);
    els.syncBtn.disabled = false;
  });

  els.logoutBtn?.addEventListener("click", () => {
    soundEffects.playPop();
    memoryToken = null;
    if (!tokenFromExternalSession) currentMember = null;
    refreshModalContent(false);
  });

  els.nameForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!els.nameSaveBtn) return;
    soundEffects.playPop();
    els.nameSaveBtn.disabled = true;
    try {
      await apiFetch("/api/v1/scores/profile/name", {
        method: "PATCH",
        body: JSON.stringify({ customName: els.nameInput?.value ?? "" })
      });
      await refreshModalContent(false);
      els.syncStatus.textContent = "Scorebordnaam bijgewerkt!";
    } catch (err) {
      els.syncStatus.textContent = err.message || "Naam opslaan mislukt.";
    } finally {
      els.nameSaveBtn.disabled = false;
    }
  });

  els.loginForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    els.loginError.hidden = true;
    els.loginSubmitBtn.disabled = true;
    try {
      const res = await apiFetch("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: els.emailInput.value.trim(),
          password: els.passwordInput.value
        })
      });
      if (!res?.token) throw new Error("Geen token ontvangen.");
      memoryToken = res.token;
      tokenFromExternalSession = false;
      els.passwordInput.value = "";
      await refreshModalContent(true);
    } catch (err) {
      els.loginError.textContent = err.message || "Onjuist e-mailadres of wachtwoord.";
      els.loginError.hidden = false;
    } finally {
      els.loginSubmitBtn.disabled = false;
    }
  });
}

export async function openGroupieLeaderboardModal() {
  bindGroupieLeaderboardModal();
  const { modal } = getModalElements();
  if (!modal) return;
  modal.hidden = false;
  await refreshModalContent(true);
}

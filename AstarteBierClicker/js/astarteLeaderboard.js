import { formatBeers } from "./gameData.js";

const ACTIVE_ROLES = new Set(["groupie", "lid", "prioraat", "beheerder"]);
const MONTHLY_KEY = "astarteBierClickerMonthly_v1";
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
let lastSubmittedBeers = -1;
let lastSubmittedPeriod = null;
let submitInFlight = false;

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

export function syncMonthlyBierProgress(totalBeers) {
  const safeTotal = Math.max(0, Number(totalBeers) || 0);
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
      beersThisMonth: Math.floor(safeTotal),
      lastSeenTotalBeers: safeTotal
    };
  } else if (tracker.periodKey !== periodKey) {
    tracker = {
      periodKey,
      beersThisMonth: 0,
      lastSeenTotalBeers: safeTotal
    };
  } else {
    const lastSeen = Math.max(0, Number(tracker.lastSeenTotalBeers) || 0);
    const currentEarned = Math.max(0, Number(tracker.beersThisMonth) || 0);
    if (safeTotal > lastSeen) {
      tracker.beersThisMonth = currentEarned + (safeTotal - lastSeen);
    }
    tracker.lastSeenTotalBeers = safeTotal;
  }

  try {
    window.localStorage?.setItem(MONTHLY_KEY, JSON.stringify(tracker));
  } catch {
    // Ignore storage quota errors
  }

  return {
    periodKey,
    beersThisMonth: Math.max(0, Math.floor(Number(tracker.beersThisMonth) || 0))
  };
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

export async function checkApiAvailability() {
  if (apiSupported !== null) return apiSupported;
  try {
    const data = await apiFetch("/api/v1/health", { method: "GET" });
    apiSupported = Boolean(data && (data.status === "ok" || data.db !== undefined));
  } catch {
    apiSupported = false;
  }
  return apiSupported;
}

export async function resolveMemberSession() {
  const available = await checkApiAvailability();
  if (!available) {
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
      // Authelia not active for this session; fall back to manual login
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

export async function loginAstarteMember(email, password) {
  const res = await apiFetch("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: email.trim(), password })
  });
  if (!res?.token) {
    throw new Error("Inloggen mislukt: geen token ontvangen.");
  }
  memoryToken = res.token;
  tokenFromExternalSession = false;
  return resolveMemberSession();
}

export function logoutGameSession() {
  memoryToken = null;
  if (!tokenFromExternalSession) {
    currentMember = null;
  }
}

export function getCachedMember() {
  return currentMember;
}

export function isActiveAstarteMember(member = currentMember) {
  return Boolean(member && ACTIVE_ROLES.has(member.role));
}

export async function fetchBierClickerLeaderboard() {
  const data = await apiFetch("/api/v1/scores/bierclicker", { method: "GET" });
  if (data?.periodKey) authoritativePeriodKey = data.periodKey;
  return data;
}

export async function updateScoreboardDisplayName(customName) {
  return apiFetch("/api/v1/scores/profile/name", {
    method: "PATCH",
    body: JSON.stringify({ customName })
  });
}

export async function submitBierClickerScore(snapshot, force = false) {
  if (submitInFlight || !isActiveAstarteMember(currentMember)) return null;
  const monthly = syncMonthlyBierProgress(snapshot?.totalBeers ?? 0);
  const totalBeers = monthly.beersThisMonth;
  const bps = Math.max(0, Math.floor(Number(snapshot?.bps ?? 0)));
  const highest89Power = Math.max(-1, Math.min(25, Math.floor(Number(snapshot?.highest89Power ?? -1))));

  if (!force && monthly.periodKey === lastSubmittedPeriod && totalBeers <= lastSubmittedBeers) return null;
  if (!force && totalBeers <= 0) return null;

  submitInFlight = true;
  try {
    const res = await apiFetch("/api/v1/scores/bierclicker", {
      method: "POST",
      body: JSON.stringify({ totalBeers, bps, highest89Power })
    });
    if (res?.periodKey) authoritativePeriodKey = res.periodKey;
    lastSubmittedPeriod = res?.periodKey || monthly.periodKey;
    lastSubmittedBeers = Math.max(lastSubmittedBeers, totalBeers);
    return res;
  } catch {
    return null;
  } finally {
    submitInFlight = false;
  }
}

export function renderLeaderboardRows(tbody, entries) {
  tbody.textContent = "";
  if (!entries?.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 4;
    td.className = "lb-empty";
    td.textContent = "Nog geen Astarte-leden op het maandscorebord. Tap de eerste biertjes en sla je score op!";
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  entries.forEach((entry) => {
    const tr = document.createElement("tr");
    if (entry.isMe) tr.className = "is-me";

    const rankCell = document.createElement("td");
    rankCell.className = "lb-rank tabular";
    rankCell.textContent = `#${entry.rank}`;

    const nameCell = document.createElement("td");
    nameCell.className = "lb-name";
    nameCell.textContent = entry.displayName || entry.fullName || "Lid";

    const lichtingCell = document.createElement("td");
    lichtingCell.className = "lb-lichting tabular";
    lichtingCell.textContent = entry.lichting ? `'${String(entry.lichting).slice(-2)}` : "—";

    const scoreCell = document.createElement("td");
    scoreCell.className = "lb-score tabular";
    const totalBeers = Number(entry.stats?.totalBeers ?? entry.score ?? 0);
    const bps = Number(entry.stats?.bps ?? 0);
    scoreCell.textContent = `${formatBeers(totalBeers)} (${formatBeers(bps)}/s)`;

    tr.append(rankCell, nameCell, lichtingCell, scoreCell);
    tbody.appendChild(tr);
  });
}

export function canLogoutFromGame() {
  return Boolean(memoryToken && !tokenFromExternalSession);
}

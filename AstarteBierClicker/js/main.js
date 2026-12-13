import {
  CARNIVAL_DURATION_SEC,
  CARNIVAL_INTERVAL_SEC,
  GENERATORS,
  UPGRADES,
  WHIP_DURATION_SEC,
  WHIP_INTERVAL_SEC,
  clearSavedState,
  computeHighest89Power,
  createInitialState,
  formatBeers,
  getBouwvalTapCount,
  getClickPower,
  getComboMultiplier,
  getGeneratorBps,
  getGeneratorBulkCost,
  getGlassTier,
  getGroupieTier,
  getLidThirstLevel,
  getTotalBps,
  isGeneratorUnlocked,
  isSoundMuted,
  loadSavedState,
  persistState,
  setSoundMuted
} from "./gameData.js";
import { clickerSound } from "./sound.js";
import {
  renderBeerBrandsSvg,
  renderBeerFlowBackdropSvg,
  renderBierfabriekSvg,
  renderBouwvalTapSvg,
  renderDispuutshuisSvg,
  renderGoldenKegSvg,
  renderGroupieSpriteSvg,
  renderLidSpriteSvg,
  renderMainBeerGlassSvg,
  renderPeppersCartoonSvg,
  renderSoosCartoonSvg,
  renderStratumSvg,
  renderUnitIconSvg,
  renderUpgradeIconSvg,
  renderWhipLidSvg
} from "./visuals.js";
import {
  canLogoutFromGame,
  fetchBierClickerLeaderboard,
  getCachedMember,
  getCurrentLuchtalarmPeriod,
  isActiveAstarteMember,
  loginAstarteMember,
  logoutGameSession,
  renderLeaderboardRows,
  resolveMemberSession,
  submitBierClickerScore,
  syncMonthlyBierProgress,
  updateScoreboardDisplayName
} from "./astarteLeaderboard.js";

const els = {
  clickerPanel: document.getElementById("clicker-panel"),
  beerFlowBackdrop: document.getElementById("beer-flow-backdrop"),
  goldenKegLayer: document.getElementById("golden-keg-layer"),
  celebration1989: document.getElementById("celebration-1989"),
  celebration1989Sub: document.getElementById("celebration-1989-sub"),
  confettiLayer: document.getElementById("confetti-layer"),
  beerCounterLine: document.querySelector(".beer-counter-line"),
  beerCount: document.getElementById("beer-count"),
  bpsCount: document.getElementById("bps-count"),
  cpcCount: document.getElementById("cpc-count"),
  totalCount: document.getElementById("total-count"),
  feverLabel: document.getElementById("fever-label"),
  comboLabel: document.getElementById("combo-label"),
  feverTrack: document.querySelector(".fever-track"),
  feverFill: document.getElementById("fever-fill"),
  carnivalLabel: document.getElementById("carnival-label"),
  carnivalTimer: document.getElementById("carnival-timer"),
  carnivalFill: document.getElementById("carnival-fill"),
  beerStage: document.getElementById("beer-stage"),
  beerSunburst: document.querySelector(".beer-sunburst"),
  orbitLeden: document.getElementById("orbit-leden"),
  beerBtn: document.getElementById("beer-btn"),
  floatLayer: document.getElementById("float-layer"),
  milestoneToast: document.getElementById("milestone-toast"),
  barStatusNote: document.getElementById("bar-status-note"),
  groupieMeta: document.getElementById("groupie-meta"),
  groupieLane: document.getElementById("groupie-lane"),
  lidMeta: document.getElementById("lid-meta"),
  lidLane: document.getElementById("lid-lane"),
  tapMeta: document.getElementById("tap-meta"),
  bouwvalVisual: document.getElementById("bouwval-visual"),
  dispuutshuisMeta: document.getElementById("dispuutshuis-meta"),
  dispuutshuisVisual: document.getElementById("dispuutshuis-visual"),
  soosMeta: document.getElementById("soos-meta"),
  soosVisual: document.getElementById("soos-visual"),
  peppersMeta: document.getElementById("peppers-meta"),
  peppersVisual: document.getElementById("peppers-visual"),
  stratumMeta: document.getElementById("stratum-meta"),
  stratumVisual: document.getElementById("stratum-visual"),
  bierfabriekMeta: document.getElementById("bierfabriek-meta"),
  bierfabriekVisual: document.getElementById("bierfabriek-visual"),
  brandsMeta: document.getElementById("brands-meta"),
  brandsVisual: document.getElementById("brands-visual"),
  shopUpgradesLeft: document.getElementById("shop-upgrades-left"),
  upgradesList: document.getElementById("upgrades-list"),
  generatorsList: document.getElementById("generators-list"),
  soundToggle: document.getElementById("sound-toggle"),
  resetOpenBtn: document.getElementById("reset-open-btn"),
  resetModal: document.getElementById("reset-modal"),
  resetCancel: document.getElementById("reset-cancel"),
  resetConfirm: document.getElementById("reset-confirm"),
  leaderboardOpenBtn: document.getElementById("leaderboard-open-btn"),
  leaderboardModal: document.getElementById("leaderboard-modal"),
  leaderboardCloseBtn: document.getElementById("leaderboard-close-btn"),
  leaderboardMemberBar: document.getElementById("leaderboard-member-bar"),
  leaderboardMemberName: document.getElementById("leaderboard-member-name"),
  leaderboardSyncStatus: document.getElementById("leaderboard-sync-status"),
  leaderboardSyncBtn: document.getElementById("leaderboard-sync-btn"),
  leaderboardLogoutBtn: document.getElementById("leaderboard-logout-btn"),
  leaderboardLoginForm: document.getElementById("leaderboard-login-form"),
  leaderboardEmail: document.getElementById("leaderboard-email"),
  leaderboardPassword: document.getElementById("leaderboard-password"),
  leaderboardLoginSubmit: document.getElementById("leaderboard-login-submit"),
  leaderboardLoginError: document.getElementById("leaderboard-login-error"),
  leaderboardNotice: document.getElementById("leaderboard-notice"),
  leaderboardTableWrap: document.getElementById("leaderboard-table-wrap"),
  leaderboardTbody: document.getElementById("leaderboard-tbody"),
  leaderboardResetInfo: document.getElementById("leaderboard-reset-info"),
  leaderboardNameForm: document.getElementById("leaderboard-name-form"),
  leaderboardNameInput: document.getElementById("leaderboard-name-input"),
  leaderboardNameSave: document.getElementById("leaderboard-name-save")
};

let { state } = loadSavedState();
let lastFrameTime = performance.now();
let lastPersistTime = Date.now();
let lastScoreSyncTime = Date.now();
let lastShopStateKey = "";
let lastDioramaKey = "";
let lastGlassTier = "";
let buyQuantity = 1;
let lidPulseAccum = 0;
let orbitAngleOffset = 0;

// Dopamine combo, Tap-Koorts, Lid-met-zweep & Vallend Gouden Fustje state
let feverCharge = 0; // 0..100
let feverRemainingSec = 0; // >0 betekent 2x klikkracht actief
let clickCombo = 0;
let lastClickMs = 0;
let toastTimer = null;
let celebrationTimer = null;
let whipCooldownSec = 10;
let whipBoostSec = 0;
let lastWhipActive = false;
let lastCarnivalActive = false;
let nextGoldenKegSec = 28 + Math.random() * 18;

const BASE_COST_BY_ID = Object.fromEntries(GENERATORS.map((g) => [g.id, g.baseCost]));

function isFeverActive() {
  return feverRemainingSec > 0;
}

function isCarnivalActive() {
  return (state.carnivalRemainingSec ?? 0) > 0;
}

function isWhipActive() {
  return Boolean(state.upgrades?.groupie_whip) && whipBoostSec > 0;
}

function getEffectiveClickPower() {
  const base = getClickPower(state);
  const comboMult = getComboMultiplier(clickCombo);
  const feverMult = isFeverActive() ? 2 : 1;
  const carnivalMult = isCarnivalActive() ? 3 : 1;
  return Math.round(base * comboMult * feverMult * carnivalMult);
}

function getCurrentTotalBps() {
  return getTotalBps(state, {
    whipActive: isWhipActive(),
    carnivalActive: isCarnivalActive(),
    feverActive: isFeverActive()
  });
}

function syncGlassVisual(force = false) {
  const tier = getGlassTier(state);
  const carnivalActive = isCarnivalActive();
  const glassKey = `${tier}|${carnivalActive ? 1 : 0}`;
  if (!force && glassKey === lastGlassTier) return;
  lastGlassTier = glassKey;
  els.beerBtn.innerHTML = renderMainBeerGlassSvg(tier, carnivalActive);
  els.beerBtn.setAttribute(
    "aria-label",
    tier === "prio"
      ? "Klik op het Astarte Prio-glas om extra bier te tappen"
      : "Klik op het Grolsch glas met Astarte A om bier te tappen"
  );
}

function showMilestoneToast(text) {
  if (!els.milestoneToast) return;
  els.milestoneToast.textContent = text;
  els.milestoneToast.hidden = false;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    els.milestoneToast.hidden = true;
  }, 3400);
}

function formatClockMmSs(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const min = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(min).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function getGroupieTierLabel(tier) {
  if (tier === "whip") return isWhipActive() ? "Zweep-sprint! (2x)" : "Bierblad + Zweep";
  if (tier === "tray") return "Zwart-Rood Bierblad";
  if (tier === "shoes") return "Hardloopschoenen";
  return "Losse pilsjes";
}

function getLidThirstLabel(level) {
  if (level === 3) return "Volle dispuutsdrukte";
  if (level === 2) return "Dorstiger II";
  if (level === 1) return "Dorstiger I";
  return "Normale dorst";
}

function trigger1989Celebration(milestoneValue) {
  if (!els.celebration1989 || !els.confettiLayer) return;
  els.celebration1989Sub.textContent = `${formatBeers(milestoneValue)} biertjes bereikt · Feest bij Astarte!`;

  const palette = ["#ff4733", "#ffda63", "#fff7e6", "#d92b24", "#ff9f1c", "#45c4f0", "#76e06b"];
  els.confettiLayer.innerHTML = "";
  for (let i = 0; i < 42; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = `${(Math.random() * 96 + 2).toFixed(1)}%`;
    piece.style.backgroundColor = palette[i % palette.length];
    piece.style.setProperty("--drift", `${((Math.random() - 0.5) * 140).toFixed(0)}px`);
    piece.style.setProperty("--rot", `${((Math.random() - 0.5) * 720).toFixed(0)}deg`);
    piece.style.animationDelay = `${(Math.random() * 0.45).toFixed(2)}s`;
    piece.style.animationDuration = `${(2.3 + Math.random() * 1.1).toFixed(2)}s`;
    els.confettiLayer.appendChild(piece);
  }

  els.celebration1989.hidden = false;
  clickerSound.playCelebrate1989();
  showMilestoneToast(`'VO 1989! (${formatBeers(milestoneValue)} biertjes!)`);

  if (celebrationTimer) window.clearTimeout(celebrationTimer);
  celebrationTimer = window.setTimeout(() => {
    els.celebration1989.hidden = true;
    els.confettiLayer.innerHTML = "";
  }, 3600);
}

function check89Milestones() {
  const nextPower = computeHighest89Power(state.totalBeers);
  if (nextPower > (state.highest89Power ?? -1)) {
    state.highest89Power = nextPower;
    const milestoneValue = 89 * Math.pow(10, nextPower);
    trigger1989Celebration(milestoneValue);
  }
}

function spawnClickJuice(amount, clientX = null, clientY = null) {
  const rect = els.floatLayer.getBoundingClientRect();
  let x = rect.width * (0.44 + Math.random() * 0.12);
  let y = rect.height * 0.42;

  if (clientX !== null && clientY !== null && rect.width > 0) {
    x = Math.min(Math.max(32, clientX - rect.left), rect.width - 32);
    y = Math.min(Math.max(28, clientY - rect.top), rect.height - 28);
  }

  const ring = document.createElement("span");
  ring.className = "click-ring";
  ring.style.left = `${x}px`;
  ring.style.top = `${y}px`;
  els.floatLayer.appendChild(ring);
  window.setTimeout(() => ring.remove(), 500);

  const dropletCount = isFeverActive() || isCarnivalActive() ? 8 : 5;
  for (let i = 0; i < dropletCount; i += 1) {
    const drop = document.createElement("span");
    drop.className = i % 3 === 0 ? "beer-droplet is-foam" : "beer-droplet";
    const angle = (-Math.PI * 0.95) + (i / (dropletCount - 1)) * (Math.PI * 0.9) + (Math.random() - 0.5) * 0.35;
    const dist = 34 + Math.random() * 48;
    drop.style.left = `${x}px`;
    drop.style.top = `${y}px`;
    drop.style.setProperty("--dx", `${(Math.cos(angle) * dist).toFixed(1)}px`);
    drop.style.setProperty("--dy", `${(Math.sin(angle) * dist - 14).toFixed(1)}px`);
    els.floatLayer.appendChild(drop);
    window.setTimeout(() => drop.remove(), 580);
  }

  const pop = document.createElement("span");
  pop.className = isFeverActive() || isCarnivalActive() ? "float-pop is-fever" : "float-pop";
  pop.textContent = `+${formatBeers(amount, amount < 10)}`;
  pop.style.left = `${x}px`;
  pop.style.top = `${y - 8}px`;
  pop.style.setProperty("--tilt", `${((Math.random() - 0.5) * 14).toFixed(1)}deg`);
  els.floatLayer.appendChild(pop);

  if (els.floatLayer.childElementCount > 44) {
    for (let k = 0; k < 6; k += 1) {
      els.floatLayer.firstElementChild?.remove();
    }
  }
  window.setTimeout(() => pop.remove(), 750);
}

function updateFeverUi() {
  const active = isFeverActive();
  els.clickerPanel.classList.toggle("is-fever", active);
  const pct = active ? Math.min(100, (feverRemainingSec / 8) * 100) : Math.min(100, feverCharge);
  els.feverFill.style.width = `${pct.toFixed(1)}%`;
  els.feverTrack?.setAttribute("aria-valuenow", String(Math.round(pct)));

  const swell = active || isCarnivalActive() ? 22 : Math.round(feverCharge * 0.16);
  els.beerFlowBackdrop.style.setProperty("--beer-swell", `${swell}%`);

  if (active) {
    els.feverLabel.textContent = `Gouden Tap-Koorts! 2x ALLES (${feverRemainingSec.toFixed(1)}s)`;
  } else if (feverCharge > 0) {
    els.feverLabel.textContent = "Tap-Koorts laadt op...";
  } else {
    els.feverLabel.textContent = "Tap-Koorts · Klik snel door voor 2x ALLES";
  }

  const comboMult = getComboMultiplier(clickCombo);
  if (comboMult > 1) {
    els.comboLabel.textContent = `Reeks x${clickCombo} · ${String(comboMult).replace(".", ",")}x klik`;
    els.comboLabel.classList.add("has-bonus");
  } else {
    els.comboLabel.textContent = clickCombo > 1 ? `Reeks x${clickCombo}` : "Reeks x0";
    els.comboLabel.classList.remove("has-bonus");
  }
}

function updateCarnivalUi() {
  const active = isCarnivalActive();
  document.body.classList.toggle("is-carnival", active);
  if (!els.carnivalLabel || !els.carnivalTimer || !els.carnivalFill) return;

  if (active) {
    const pct = Math.min(100, ((state.carnivalRemainingSec ?? 0) / CARNIVAL_DURATION_SEC) * 100);
    els.carnivalLabel.textContent = "CARNAVALS-BOOST! 3x ALLES";
    els.carnivalTimer.textContent = `${Math.ceil(state.carnivalRemainingSec)}s`;
    els.carnivalFill.style.width = `${pct.toFixed(1)}%`;
  } else {
    const remaining = Math.max(0, CARNIVAL_INTERVAL_SEC - (state.carnivalElapsedSec ?? 0));
    const pct = Math.min(100, ((state.carnivalElapsedSec ?? 0) / CARNIVAL_INTERVAL_SEC) * 100);
    els.carnivalLabel.textContent = "Volgende Carnaval 3x Boost";
    els.carnivalTimer.textContent = formatClockMmSs(remaining);
    els.carnivalFill.style.width = `${pct.toFixed(1)}%`;
  }
}

function spawnGoldenKeg() {
  if (!els.goldenKegLayer) return;
  if (els.goldenKegLayer.childElementCount >= 2) return;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "golden-keg-btn";
  btn.setAttribute("aria-label", "Grijp het vallend gouden fustje voor bonusbier!");
  btn.style.left = `${(14 + Math.random() * 70).toFixed(1)}%`;
  btn.innerHTML = renderGoldenKegSvg();

  let collected = false;
  const collect = (e) => {
    if (collected) return;
    collected = true;
    e.stopPropagation();

    const bps = getCurrentTotalBps();
    const clickPwr = getEffectiveClickPower();
    const bonus = Math.max(89, Math.round(bps * 25 + clickPwr * 45));
    state.beers += bonus;
    state.totalBeers += bonus;
    state.goldenKegsClicked = (state.goldenKegsClicked ?? 0) + 1;

    if (!isFeverActive()) {
      feverRemainingSec = 8;
      feverCharge = 0;
    }

    clickerSound.playGoldenKeg();
    spawnClickJuice(bonus, e.clientX || null, e.clientY || null);
    showMilestoneToast(`Gouden Fustje gepakt! +${formatBeers(bonus)} biertjes & Tap-Koorts!`);
    check89Milestones();
    btn.remove();
    renderCounters();
    renderShopStructure(false);
  };

  btn.addEventListener("pointerdown", collect);
  btn.addEventListener("click", collect);
  els.goldenKegLayer.appendChild(btn);

  window.setTimeout(() => {
    if (!collected) btn.remove();
  }, 7600);
}

function performManualClick(clientX = null, clientY = null) {
  const now = performance.now();
  if (now - lastClickMs <= 950) {
    clickCombo += 1;
  } else {
    clickCombo = 1;
  }
  lastClickMs = now;

  if (!isFeverActive()) {
    feverCharge = Math.min(100, feverCharge + 5.5);
    if (feverCharge >= 100) {
      feverRemainingSec = 8;
      feverCharge = 0;
      clickerSound.playFeverStart();
      showMilestoneToast("Gouden Tap-Koorts actief! 8 seconden lang 2x op ALLES!");
    }
  }

  const power = getEffectiveClickPower();
  state.beers += power;
  state.totalBeers += power;
  state.totalClicks += 1;

  clickerSound.playBeerClick(clickCombo, isFeverActive() || isCarnivalActive());
  spawnClickJuice(power, clientX, clientY);
  check89Milestones();

  els.beerBtn.classList.add("is-pressed");
  els.beerSunburst?.classList.add("is-pulsing");
  els.beerCounterLine?.classList.add("is-bumping");
  window.setTimeout(() => {
    els.beerBtn.classList.remove("is-pressed");
    els.beerSunburst?.classList.remove("is-pulsing");
    els.beerCounterLine?.classList.remove("is-bumping");
  }, 85);

  updateFeverUi();
  renderCounters();
  renderShopStructure(false);
}

function buyGenerator(generatorId) {
  const gen = GENERATORS.find((item) => item.id === generatorId);
  if (!gen) return;
  if (!isGeneratorUnlocked(state, gen)) {
    clickerSound.playError();
    showMilestoneToast(gen.requiresLabel || "Nog vergrendeld!");
    return;
  }

  const owned = state.counts[generatorId] ?? 0;
  const cost = getGeneratorBulkCost(generatorId, owned, buyQuantity);
  if (state.beers < cost) {
    clickerSound.playError();
    return;
  }

  state.beers -= cost;
  state.counts[generatorId] = owned + buyQuantity;
  clickerSound.playBuyUnit();

  if (owned === 0) {
    showMilestoneToast(`Eerste ${gen.name} in de zaal!`);
  } else if (buyQuantity >= 10) {
    showMilestoneToast(`+${buyQuantity} ${gen.name} gekocht!`);
  }

  persistState(state);
  syncAll(true);
}

function buyUpgrade(upgradeId) {
  const upgrade = UPGRADES.find((item) => item.id === upgradeId);
  if (!upgrade || state.upgrades[upgradeId]) return;
  if (state.beers < upgrade.cost) {
    clickerSound.playError();
    return;
  }

  state.beers -= upgrade.cost;
  state.upgrades[upgradeId] = true;
  if (upgradeId === "groupie_whip") {
    whipCooldownSec = 6; // Eerste zweep-motivatie snel na aankoop laten zien
  }
  clickerSound.playUpgrade(
    upgradeId === "groupie_tray" ||
    upgradeId === "groupie_whip" ||
    upgradeId === "tap_3" ||
    upgradeId === "glass_prio"
  );
  showMilestoneToast(
    upgradeId === "glass_prio"
      ? "Prio-glas ontgrendeld! Je klikt nu met 2x kracht!"
      : `Upgrade gehaald: ${upgrade.name}!`
  );
  persistState(state);
  syncAll(true);
}

function updateSoundUi() {
  const muted = isSoundMuted();
  els.soundToggle.textContent = muted ? "Geluid: Uit" : "Geluid: Aan";
  els.soundToggle.setAttribute("aria-pressed", muted ? "true" : "false");
  els.soundToggle.classList.toggle("is-muted", muted);
}

function renderCounters() {
  const bps = getCurrentTotalBps();
  const cpc = getEffectiveClickPower();
  els.beerCount.textContent = formatBeers(state.beers);
  els.bpsCount.textContent = formatBeers(bps, bps < 100);
  els.cpcCount.textContent = formatBeers(cpc);
  els.totalCount.textContent = formatBeers(state.totalBeers);
}

function renderOrbitLeden(deltaSec) {
  const lidCount = state.counts.lid ?? 0;
  const thirst = getLidThirstLevel(state);
  const visibleCount = Math.min(18, lidCount);

  if (visibleCount === 0) {
    if (els.orbitLeden.childElementCount > 0) els.orbitLeden.innerHTML = "";
    return;
  }

  const speed = 0.28 + thirst * 0.24 + (isFeverActive() ? 0.35 : 0) + (isCarnivalActive() ? 0.25 : 0);
  orbitAngleOffset = (orbitAngleOffset + deltaSec * speed) % (Math.PI * 2);
  const carnivalFlag = isCarnivalActive() ? "1" : "0";

  if (
    Number(els.orbitLeden.dataset.renderedCount) !== visibleCount ||
    Number(els.orbitLeden.dataset.renderedThirst) !== thirst ||
    els.orbitLeden.dataset.renderedCarnival !== carnivalFlag
  ) {
    els.orbitLeden.dataset.renderedCount = String(visibleCount);
    els.orbitLeden.dataset.renderedThirst = String(thirst);
    els.orbitLeden.dataset.renderedCarnival = carnivalFlag;
    els.orbitLeden.innerHTML = Array.from({ length: visibleCount }, (_, idx) => {
      return `<div class="orbit-lid">${renderLidSpriteSvg(thirst, idx, true, carnivalFlag === "1")}</div>`;
    }).join("");
  }

  const stageRect = els.beerStage.getBoundingClientRect();
  const radius = Math.min(stageRect.width || 300, stageRect.height || 300) * 0.41;

  const pulseInterval = Math.max(0.28, 1.0 - thirst * 0.22);
  lidPulseAccum += deltaSec;
  let pulseOffset = 0;
  if (lidPulseAccum >= pulseInterval) {
    lidPulseAccum %= pulseInterval;
  }
  const pulsing = lidPulseAccum < 0.14;
  if (pulsing) pulseOffset = -8;

  const nodes = els.orbitLeden.children;
  for (let i = 0; i < nodes.length; i += 1) {
    const angle = orbitAngleOffset + (i / nodes.length) * Math.PI * 2 - Math.PI / 2;
    const r = radius + (i % 2 === 0 && pulsing ? pulseOffset : 0);
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    const el = nodes[i];
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    el.classList.toggle("is-tapping", pulsing && i % 2 === 0);
  }
}

function renderDiorama(force = false) {
  const groupieCount = state.counts.groupie ?? 0;
  const lidCount = state.counts.lid ?? 0;
  const tapCountOwned = state.counts.bouwvalTap ?? 0;
  const dispuutshuisCount = state.counts.dispuutshuis ?? 0;
  const soosCount = state.counts.soos ?? 0;
  const peppersCount = state.counts.peppers ?? 0;
  const stratumCount = state.counts.stratum ?? 0;
  const bierfabriekCount = state.counts.bierfabriek ?? 0;
  const brandsTotal = (state.counts.grolsch ?? 0) + (state.counts.hertogJan ?? 0) + (state.counts.laChouffe ?? 0);
  const groupieTier = getGroupieTier(state);
  const lidThirst = getLidThirstLevel(state);
  const tapStage = getBouwvalTapCount(state);
  const whipActive = isWhipActive();
  const carnivalActive = isCarnivalActive();

  const key = [
    groupieCount,
    lidCount,
    tapCountOwned,
    dispuutshuisCount,
    soosCount,
    peppersCount,
    stratumCount,
    bierfabriekCount,
    state.counts.grolsch ?? 0,
    state.counts.hertogJan ?? 0,
    state.counts.laChouffe ?? 0,
    groupieTier,
    lidThirst,
    tapStage,
    whipActive ? 1 : 0,
    carnivalActive ? 1 : 0
  ].join("|");
  if (!force && key === lastDioramaKey) return;
  lastDioramaKey = key;

  const totalUnits =
    groupieCount +
    lidCount +
    tapCountOwned +
    dispuutshuisCount +
    soosCount +
    peppersCount +
    stratumCount +
    bierfabriekCount +
    brandsTotal;
  els.barStatusNote.textContent = totalUnits === 0 ? "Lege bar" : `${totalUnits} actief in de zaal`;

  // 1. Lopende Groupies (+ optioneel Lid met Zweep!)
  els.groupieMeta.textContent = `${groupieCount} actief · ${getGroupieTierLabel(groupieTier)}`;
  els.groupieLane.classList.toggle("is-whipped", whipActive);
  if (groupieCount === 0) {
    els.groupieLane.innerHTML = `<p class="lane-empty">Koop een Lopende Groupie om rondjes te lopen.</p>`;
  } else {
    const shown = Math.min(6, groupieCount);
    const walkers = Array.from({ length: shown }, (_, i) => {
      const delay = (i * 0.24).toFixed(2);
      return `<div class="groupie-walker tier-${groupieTier}" style="animation-delay:-${delay}s">${renderGroupieSpriteSvg(groupieTier, i, carnivalActive)}</div>`;
    }).join("");
    const whipMarkup = whipActive
      ? `<div class="whip-lid-badge" title="Lid met Zweep motiveert de Groupies!">${renderWhipLidSvg(carnivalActive)}</div>`
      : "";
    els.groupieLane.innerHTML = `${walkers}${whipMarkup}`;
  }

  // 2. Dorstige Leden
  els.lidMeta.textContent = `${lidCount} aan de bar · ${getLidThirstLabel(lidThirst)}`;
  if (lidCount === 0) {
    els.lidLane.innerHTML = `<p class="lane-empty">Koop een Dorstig Lid dat rond het glas meeklikt.</p>`;
  } else {
    const shown = Math.min(8, lidCount);
    els.lidLane.innerHTML = Array.from({ length: shown }, (_, i) => {
      const delay = (i * 0.19).toFixed(2);
      return `<div class="lid-cheer thirst-${lidThirst}" style="animation-delay:-${delay}s">${renderLidSpriteSvg(lidThirst, i, false, carnivalActive)}</div>`;
    }).join("");
  }

  // 3. Bouwval Tap
  els.tapMeta.textContent = `${tapCountOwned} geplaatst · ${tapStage} ${tapStage === 1 ? "tap" : "taps"} per zuil`;
  els.bouwvalVisual.classList.toggle("is-unowned", tapCountOwned === 0);
  els.bouwvalVisual.innerHTML = `
    ${renderBouwvalTapSvg(tapStage, tapCountOwned > 0, carnivalActive)}
    <p class="tap-caption">${
      tapCountOwned === 0
        ? `Nog geen Bouwval Tap gekocht — plaats de zwart-rode tap vanaf ${formatBeers(BASE_COST_BY_ID.bouwvalTap)} biertjes`
        : `Zwart-rode Bouwval Tap stroomt voluit met ${tapStage} ${tapStage === 1 ? "kraan" : "kranen"}`
    }</p>
  `;

  // 4. Dispuutshuis
  els.dispuutshuisMeta.textContent = `${dispuutshuisCount} actief`;
  els.dispuutshuisVisual.classList.toggle("is-unowned", dispuutshuisCount === 0);
  els.dispuutshuisVisual.innerHTML = `
    ${renderDispuutshuisSvg(carnivalActive)}
    <p class="tap-caption">${
      dispuutshuisCount === 0 ? `Vanaf ${formatBeers(BASE_COST_BY_ID.dispuutshuis)} biertjes` : "Foeten slepen kratten pils!"
    }</p>
  `;

  // 5. De Soos
  els.soosMeta.textContent = `${soosCount} actief`;
  els.soosVisual.classList.toggle("is-unowned", soosCount === 0);
  els.soosVisual.innerHTML = `
    ${renderSoosCartoonSvg(soosCount > 0, carnivalActive)}
    <p class="tap-caption">${
      soosCount === 0 ? `Vanaf ${formatBeers(BASE_COST_BY_ID.soos)} biertjes` : "Witte Soos vol tappers!"
    }</p>
  `;

  // 6. Café Sgt. Peppers
  els.peppersMeta.textContent = `${peppersCount} actief`;
  els.peppersVisual.classList.toggle("is-unowned", peppersCount === 0);
  els.peppersVisual.innerHTML = `
    ${renderPeppersCartoonSvg(peppersCount > 0, carnivalActive)}
    <p class="tap-caption">${
      peppersCount === 0 ? "Stratumseind 49 · Nodig voor Stratum" : "EIN-DHO-VEN kroeg draait op volle toeren!"
    }</p>
  `;

  // 7. Heel Stratum
  els.stratumMeta.textContent = `${stratumCount} actief`;
  els.stratumVisual.classList.toggle("is-unowned", stratumCount === 0);
  els.stratumVisual.innerHTML = `
    ${renderStratumSvg(carnivalActive)}
    <p class="tap-caption">${
      stratumCount === 0
        ? peppersCount === 0
          ? "Koop eerst Café Sgt. Peppers"
          : `Vanaf ${formatBeers(BASE_COST_BY_ID.stratum)} biertjes`
        : "Heel Stratum tapt Astarte!"
    }</p>
  `;

  // 8. De Bierfabriek
  els.bierfabriekMeta.textContent = `${bierfabriekCount} actief`;
  els.bierfabriekVisual.classList.toggle("is-unowned", bierfabriekCount === 0);
  els.bierfabriekVisual.innerHTML = `
    ${renderBierfabriekSvg(carnivalActive)}
    <p class="tap-caption">${
      bierfabriekCount === 0 ? `Vanaf ${formatBeers(BASE_COST_BY_ID.bierfabriek)} biertjes` : "Fabriek brouwt voluit!"
    }</p>
  `;

  // 9. Biermerken (Grolsch, Hertog Jan, La Chouffe)
  els.brandsMeta.textContent = `${brandsTotal} actief`;
  els.brandsVisual.classList.toggle("is-unowned", brandsTotal === 0);
  els.brandsVisual.innerHTML = `
    ${renderBeerBrandsSvg(state, carnivalActive)}
    <p class="tap-caption">${
      brandsTotal === 0
        ? bierfabriekCount === 0
          ? "Speelt vrij na De Bierfabriek"
          : "Tijd voor je eigen biermerken!"
        : "Grolsch, Hertog Jan & La Chouffe stromen!"
    }</p>
  `;
}

function renderShopStructure(force = false) {
  const unlockedUpgrades = UPGRADES.filter((up) => !state.upgrades[up.id] && up.isUnlocked(state));
  const boughtCount = Object.keys(state.upgrades).filter((k) => state.upgrades[k]).length;
  const countsSig = GENERATORS.map((g) => state.counts[g.id] ?? 0).join(",");
  const shopKey = [
    unlockedUpgrades.map((u) => u.id).join(","),
    boughtCount,
    buyQuantity,
    countsSig,
    getGroupieTier(state),
    getLidThirstLevel(state),
    getBouwvalTapCount(state),
    getGlassTier(state),
    isCarnivalActive() ? 1 : 0,
    isWhipActive() ? 1 : 0,
    isFeverActive() ? 1 : 0
  ].join("|");

  if (!force && shopKey === lastShopStateKey) {
    updateAffordability();
    return;
  }
  lastShopStateKey = shopKey;

  els.shopUpgradesLeft.textContent = `${unlockedUpgrades.length} ${unlockedUpgrades.length === 1 ? "upgrade" : "upgrades"} klaar`;

  if (unlockedUpgrades.length === 0) {
    const remaining = UPGRADES.length - boughtCount;
    els.upgradesList.innerHTML = `<p class="shop-empty">${
      remaining === 0
        ? "Alle upgrades voor Glas, Groupies, Leden, Kroegen en Biermerken zijn gehaald!"
        : "Klik en breid je zaal verder uit om de volgende upgrade vrij te spelen."
    }</p>`;
  } else {
    els.upgradesList.innerHTML = unlockedUpgrades.map((up) => `
      <button type="button" class="shop-item upgrade-item" data-upgrade-id="${up.id}">
        <span class="shop-icon">${renderUpgradeIconSvg(up.id)}</span>
        <span class="shop-info">
          <span class="upgrade-tag">${up.badge}</span>
          <span class="shop-name">${up.name}</span>
          <span class="shop-desc">${up.description}</span>
        </span>
        <span class="shop-right">
          <span class="shop-cost tabular">${formatBeers(up.cost)}</span>
          <span class="shop-stats">biertjes</span>
        </span>
      </button>
    `).join("");

    els.upgradesList.querySelectorAll("[data-upgrade-id]").forEach((btn) => {
      btn.addEventListener("click", () => buyUpgrade(btn.dataset.upgradeId));
    });
  }

  const carnivalActive = isCarnivalActive();
  const whipActive = isWhipActive();
  const feverActive = isFeverActive();

  els.generatorsList.innerHTML = GENERATORS.map((gen) => {
    const owned = state.counts[gen.id] ?? 0;
    const unlocked = isGeneratorUnlocked(state, gen);
    const cost = getGeneratorBulkCost(gen.id, owned, buyQuantity);
    const totalUnitBps = getGeneratorBps(state, gen.id, { whipActive, carnivalActive, feverActive });
    const eachBps = owned > 0
      ? totalUnitBps / owned
      : gen.baseBps * (carnivalActive ? 3 : 1) * (feverActive ? 2 : 1);

    return `
      <button type="button" class="shop-item generator-item ${unlocked ? "" : "is-locked"}" data-generator-id="${gen.id}">
        <span class="shop-icon">${renderUnitIconSvg(gen.id, state, carnivalActive)}</span>
        <span class="shop-info">
          <span class="shop-name">${gen.name}</span>
          <span class="shop-desc">${unlocked ? gen.description : (gen.requiresLabel || gen.description)}</span>
          <span class="shop-stats tabular">
            ${unlocked
              ? `${formatBeers(eachBps, eachBps < 100)} / sec elk${owned > 0 ? ` · ${formatBeers(totalUnitBps, totalUnitBps < 100)} / sec totaal` : ""}`
              : "Vergrendeld"
            }
          </span>
        </span>
        <span class="shop-right">
          <span class="shop-owned tabular">${owned}</span>
          <span class="shop-cost tabular">${buyQuantity > 1 ? `${buyQuantity}x · ` : ""}${formatBeers(cost)}</span>
        </span>
      </button>
    `;
  }).join("");

  els.generatorsList.querySelectorAll("[data-generator-id]").forEach((btn) => {
    btn.addEventListener("click", () => buyGenerator(btn.dataset.generatorId));
  });

  updateAffordability();
}

function updateAffordability() {
  els.upgradesList.querySelectorAll("[data-upgrade-id]").forEach((btn) => {
    const up = UPGRADES.find((item) => item.id === btn.dataset.upgradeId);
    if (!up) return;
    const canBuy = state.beers >= up.cost;
    const progress = Math.min(100, (state.beers / up.cost) * 100);
    btn.style.setProperty("--buy-progress", `${progress.toFixed(1)}%`);
    btn.disabled = !canBuy;
    btn.classList.toggle("is-affordable", canBuy);
  });

  els.generatorsList.querySelectorAll("[data-generator-id]").forEach((btn) => {
    const id = btn.dataset.generatorId;
    const unlocked = isGeneratorUnlocked(state, id);
    const cost = getGeneratorBulkCost(id, state.counts[id] ?? 0, buyQuantity);
    const canBuy = unlocked && state.beers >= cost;
    const progress = unlocked ? Math.min(100, (state.beers / cost) * 100) : 0;
    btn.style.setProperty("--buy-progress", `${progress.toFixed(1)}%`);
    btn.disabled = !canBuy;
    btn.classList.toggle("is-affordable", canBuy);
    btn.classList.toggle("is-locked", !unlocked);
  });
}

function syncAll(force = false) {
  syncGlassVisual(force);
  renderCounters();
  renderDiorama(force);
  renderShopStructure(force);
  updateFeverUi();
  updateCarnivalUi();
}

function tick(now) {
  // Begrens frame-stap op max 0.25s zodat wegklikken/offline geen productie oplevert
  const deltaSec = Math.min(0.25, Math.max(0, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  // Fever & combo decay
  if (feverRemainingSec > 0) {
    feverRemainingSec = Math.max(0, feverRemainingSec - deltaSec);
  } else if (feverCharge > 0 && now - lastClickMs > 1100) {
    feverCharge = Math.max(0, feverCharge - deltaSec * 14);
  }
  if (clickCombo > 0 && now - lastClickMs > 1100) {
    clickCombo = 0;
  }

  // 5-minuten Carnavals-boost (30s 3x op ALLES)
  if ((state.carnivalRemainingSec ?? 0) > 0) {
    state.carnivalRemainingSec = Math.max(0, state.carnivalRemainingSec - deltaSec);
    if (state.carnivalRemainingSec === 0) {
      showMilestoneToast("Carnaval voorbij! Volgende feest over 5 minuten.");
      renderShopStructure(true);
    }
  } else {
    state.carnivalElapsedSec = (state.carnivalElapsedSec ?? 0) + deltaSec;
    if (state.carnivalElapsedSec >= CARNIVAL_INTERVAL_SEC) {
      state.carnivalElapsedSec = 0;
      state.carnivalRemainingSec = CARNIVAL_DURATION_SEC;
      clickerSound.playCarnivalStart();
      showMilestoneToast("CARNAVAL IN DE BAR! 30 seconden lang 3x inkomsten op ALLES!");
      renderShopStructure(true);
    }
  }

  // Lid met Zweep periodieke motivatie voor Groupies
  if (state.upgrades?.groupie_whip && (state.counts?.groupie ?? 0) > 0) {
    if (whipBoostSec > 0) {
      whipBoostSec = Math.max(0, whipBoostSec - deltaSec);
    } else {
      whipCooldownSec -= deltaSec;
      if (whipCooldownSec <= 0) {
        whipBoostSec = WHIP_DURATION_SEC;
        whipCooldownSec = WHIP_INTERVAL_SEC;
        clickerSound.playWhip();
        showMilestoneToast("Lid met zweep motiveert de Groupies! (2x Groupie-tempo)");
      }
    }
  } else {
    whipBoostSec = 0;
  }

  const whipActiveNow = isWhipActive();
  if (whipActiveNow !== lastWhipActive) {
    lastWhipActive = whipActiveNow;
    renderDiorama(true);
    renderShopStructure(true);
  }

  const carnivalActiveNow = isCarnivalActive();
  if (carnivalActiveNow !== lastCarnivalActive) {
    lastCarnivalActive = carnivalActiveNow;
    syncGlassVisual(true);
    renderDiorama(true);
    renderShopStructure(true);
  }

  // Vallend Gouden Fustje spawner
  nextGoldenKegSec -= deltaSec;
  if (nextGoldenKegSec <= 0) {
    nextGoldenKegSec = 32 + Math.random() * 20;
    spawnGoldenKeg();
  }

  const bps = getCurrentTotalBps();
  if (bps > 0 && deltaSec > 0) {
    const gained = bps * deltaSec;
    state.beers += gained;
    state.totalBeers += gained;
    check89Milestones();
  }

  renderCounters();
  renderOrbitLeden(deltaSec);
  updateFeverUi();
  updateCarnivalUi();
  renderShopStructure(false);

  const wallNow = Date.now();
  if (wallNow - lastPersistTime >= 5000) {
    lastPersistTime = wallNow;
    persistState(state, wallNow);
    syncMonthlyBierProgress(state.totalBeers);
  }
  if (wallNow - lastScoreSyncTime >= 30000) {
    lastScoreSyncTime = wallNow;
    submitBierClickerScore({
      totalBeers: state.totalBeers,
      bps: getCurrentTotalBps(),
      highest89Power: state.highest89Power
    });
  }

  requestAnimationFrame(tick);
}

function getScoreSnapshot() {
  return {
    totalBeers: state.totalBeers,
    bps: getCurrentTotalBps(),
    highest89Power: state.highest89Power
  };
}

async function refreshLeaderboardModal(syncFirst = false) {
  els.leaderboardLoginError.hidden = true;
  els.leaderboardNotice.hidden = true;
  els.leaderboardMemberBar.hidden = true;
  els.leaderboardLoginForm.hidden = true;
  els.leaderboardTableWrap.hidden = true;

  const fallbackReset = getCurrentLuchtalarmPeriod();
  if (els.leaderboardResetInfo) {
    els.leaderboardResetInfo.textContent =
      `Maandscorebord · Reset bij luchtalarm (${fallbackReset.nextResetLabel})`;
  }

  const { available, member } = await resolveMemberSession();
  if (!available) {
    els.leaderboardNotice.textContent =
      "Het Astarte-scorebord werkt via hgdastarte.nl/AstarteBierClicker voor actieve dispuutsleden. Jouw lokale voortgang op deze browser blijft wel gewoon bewaard.";
    els.leaderboardNotice.hidden = false;
    return;
  }

  if (!member) {
    els.leaderboardLoginForm.hidden = false;
    return;
  }

  if (!isActiveAstarteMember(member)) {
    els.leaderboardNotice.textContent =
      `Ingelogd als ${member.displayName} (${member.role}). Het dispuutsscorebord is alleen toegankelijk voor actieve Astarte-leden.`;
    els.leaderboardNotice.hidden = false;
    return;
  }

  els.leaderboardMemberBar.hidden = false;
  const lichtingTag = member.lichting ? ` · Lichting '${String(member.lichting).slice(-2)}` : "";
  els.leaderboardMemberName.textContent = `${member.displayName}${lichtingTag}`;
  els.leaderboardLogoutBtn.hidden = !canLogoutFromGame();

  const monthlyBefore = syncMonthlyBierProgress(state.totalBeers);
  if (syncFirst) {
    els.leaderboardSyncStatus.textContent = "Maandscore bijwerken...";
    const saved = await submitBierClickerScore(getScoreSnapshot(), true);
    els.leaderboardSyncStatus.textContent = saved
      ? `Maandscore gesynchroniseerd (${formatBeers(saved.score)} biertjes)`
      : `Deze maand: ${formatBeers(monthlyBefore.beersThisMonth)} biertjes`;
  } else {
    els.leaderboardSyncStatus.textContent = `Deze maand: ${formatBeers(monthlyBefore.beersThisMonth)} biertjes`;
  }

  try {
    const data = await fetchBierClickerLeaderboard();
    if (data?.nextResetLabel && els.leaderboardResetInfo) {
      els.leaderboardResetInfo.textContent =
        `Maandscorebord (${data.periodKey}) · Reset bij luchtalarm (${data.nextResetLabel})`;
    }
    if (els.leaderboardNameInput && document.activeElement !== els.leaderboardNameInput) {
      els.leaderboardNameInput.value = data?.myCustomName ?? "";
    }
    renderLeaderboardRows(els.leaderboardTbody, data?.entries ?? []);
    els.leaderboardTableWrap.hidden = false;
  } catch (err) {
    els.leaderboardNotice.textContent = err.message || "Scorebord laden mislukt.";
    els.leaderboardNotice.hidden = false;
  }
}

function init() {
  els.beerFlowBackdrop.innerHTML = renderBeerFlowBackdropSvg();
  syncGlassVisual(true);
  updateSoundUi();

  document.querySelectorAll("[data-qty]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextQty = Number(btn.dataset.qty) || 1;
      if (nextQty === buyQuantity) return;
      buyQuantity = nextQty;
      document.querySelectorAll("[data-qty]").forEach((b) => {
        const active = Number(b.dataset.qty) === buyQuantity;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", active ? "true" : "false");
      });
      renderShopStructure(true);
    });
  });

  els.beerBtn.addEventListener("pointerdown", (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    performManualClick(e.clientX, e.clientY);
  });

  els.beerBtn.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "Enter") {
      e.preventDefault();
      if (!e.repeat) performManualClick();
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.code === "Escape") {
      if (!els.leaderboardModal.hidden) {
        els.leaderboardModal.hidden = true;
        els.leaderboardOpenBtn.focus();
      } else if (!els.resetModal.hidden) {
        els.resetModal.hidden = true;
        els.resetOpenBtn.focus();
      }
      return;
    }
    if (e.code !== "Space" || e.repeat) return;
    const activeTag = document.activeElement?.tagName;
    if (activeTag === "BUTTON" || activeTag === "INPUT" || !els.resetModal.hidden || !els.leaderboardModal.hidden) return;
    e.preventDefault();
    performManualClick();
  });

  els.leaderboardOpenBtn?.addEventListener("click", () => {
    els.leaderboardModal.hidden = false;
    refreshLeaderboardModal(true);
  });

  els.leaderboardCloseBtn?.addEventListener("click", () => {
    els.leaderboardModal.hidden = true;
    els.leaderboardOpenBtn?.focus();
  });

  els.leaderboardModal?.addEventListener("click", (e) => {
    if (e.target === els.leaderboardModal) {
      els.leaderboardModal.hidden = true;
    }
  });

  els.leaderboardSyncBtn?.addEventListener("click", async () => {
    els.leaderboardSyncBtn.disabled = true;
    await refreshLeaderboardModal(true);
    els.leaderboardSyncBtn.disabled = false;
  });

  els.leaderboardLogoutBtn?.addEventListener("click", () => {
    logoutGameSession();
    refreshLeaderboardModal(false);
  });

  els.leaderboardNameForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!els.leaderboardNameSave) return;
    els.leaderboardNameSave.disabled = true;
    try {
      await updateScoreboardDisplayName(els.leaderboardNameInput?.value ?? "");
      await refreshLeaderboardModal(false);
      els.leaderboardSyncStatus.textContent = "Scorebordnaam bijgewerkt!";
    } catch (err) {
      els.leaderboardSyncStatus.textContent = err.message || "Naam opslaan mislukt.";
    } finally {
      els.leaderboardNameSave.disabled = false;
    }
  });

  els.leaderboardLoginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    els.leaderboardLoginError.hidden = true;
    els.leaderboardLoginSubmit.disabled = true;
    try {
      await loginAstarteMember(els.leaderboardEmail.value, els.leaderboardPassword.value);
      els.leaderboardPassword.value = "";
      await refreshLeaderboardModal(true);
    } catch (err) {
      els.leaderboardLoginError.textContent = err.message || "Onjuist e-mailadres of wachtwoord.";
      els.leaderboardLoginError.hidden = false;
    } finally {
      els.leaderboardLoginSubmit.disabled = false;
    }
  });

  els.soundToggle.addEventListener("click", () => {
    const nextMuted = !isSoundMuted();
    setSoundMuted(nextMuted);
    updateSoundUi();
    if (!nextMuted) clickerSound.playBuyUnit();
  });

  els.resetOpenBtn.addEventListener("click", () => {
    els.resetModal.hidden = false;
    els.resetCancel.focus();
  });

  els.resetCancel.addEventListener("click", () => {
    els.resetModal.hidden = true;
    els.resetOpenBtn.focus();
  });

  els.resetModal.addEventListener("click", (e) => {
    if (e.target === els.resetModal) {
      els.resetModal.hidden = true;
    }
  });

  els.resetConfirm.addEventListener("click", () => {
    clearSavedState();
    state = createInitialState();
    feverCharge = 0;
    feverRemainingSec = 0;
    clickCombo = 0;
    whipBoostSec = 0;
    whipCooldownSec = WHIP_INTERVAL_SEC;
    nextGoldenKegSec = 28 + Math.random() * 18;
    els.goldenKegLayer.innerHTML = "";
    els.celebration1989.hidden = true;
    els.resetModal.hidden = true;
    clickerSound.playBuyUnit();
    syncAll(true);
  });

  window.addEventListener("pagehide", () => {
    persistState(state);
    if (getCachedMember()) submitBierClickerScore(getScoreSnapshot());
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      persistState(state);
      if (getCachedMember()) submitBierClickerScore(getScoreSnapshot());
    } else {
      lastFrameTime = performance.now();
    }
  });

  syncAll(true);
  resolveMemberSession().then(({ available, member }) => {
    if (available && isActiveAstarteMember(member)) {
      submitBierClickerScore(getScoreSnapshot());
    }
  });
  requestAnimationFrame(tick);
}

init();

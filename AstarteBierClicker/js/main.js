import {
  GENERATORS,
  UPGRADES,
  clearSavedState,
  createInitialState,
  formatBeers,
  getBouwvalTapCount,
  getClickPower,
  getGeneratorBps,
  getGeneratorBulkCost,
  getGlassTier,
  getGroupieTier,
  getLidThirstLevel,
  getTotalBps,
  isSoundMuted,
  loadSavedState,
  persistState,
  setSoundMuted
} from "./gameData.js";
import { clickerSound } from "./sound.js";
import {
  renderBeerFlowBackdropSvg,
  renderBierfabriekSvg,
  renderBouwvalTapSvg,
  renderDispuutshuisSvg,
  renderGroupieSpriteSvg,
  renderLidSpriteSvg,
  renderMainBeerGlassSvg,
  renderStratumSvg,
  renderUnitIconSvg,
  renderUpgradeIconSvg
} from "./visuals.js";

const els = {
  clickerPanel: document.getElementById("clicker-panel"),
  beerFlowBackdrop: document.getElementById("beer-flow-backdrop"),
  beerCounterLine: document.querySelector(".beer-counter-line"),
  beerCount: document.getElementById("beer-count"),
  bpsCount: document.getElementById("bps-count"),
  cpcCount: document.getElementById("cpc-count"),
  totalCount: document.getElementById("total-count"),
  feverLabel: document.getElementById("fever-label"),
  comboLabel: document.getElementById("combo-label"),
  feverTrack: document.querySelector(".fever-track"),
  feverFill: document.getElementById("fever-fill"),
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
  stratumMeta: document.getElementById("stratum-meta"),
  stratumVisual: document.getElementById("stratum-visual"),
  bierfabriekMeta: document.getElementById("bierfabriek-meta"),
  bierfabriekVisual: document.getElementById("bierfabriek-visual"),
  shopUpgradesLeft: document.getElementById("shop-upgrades-left"),
  upgradesList: document.getElementById("upgrades-list"),
  generatorsList: document.getElementById("generators-list"),
  soundToggle: document.getElementById("sound-toggle"),
  resetOpenBtn: document.getElementById("reset-open-btn"),
  resetModal: document.getElementById("reset-modal"),
  resetCancel: document.getElementById("reset-cancel"),
  resetConfirm: document.getElementById("reset-confirm")
};

let { state } = loadSavedState();
let lastFrameTime = performance.now();
let lastPersistTime = Date.now();
let lastShopStateKey = "";
let lastDioramaKey = "";
let lastGlassTier = "";
let buyQuantity = 1;
let lidPulseAccum = 0;
let orbitAngleOffset = 0;

function syncGlassVisual(force = false) {
  const tier = getGlassTier(state);
  if (!force && tier === lastGlassTier) return;
  lastGlassTier = tier;
  els.beerBtn.innerHTML = renderMainBeerGlassSvg(tier);
  els.beerBtn.setAttribute(
    "aria-label",
    tier === "prio"
      ? "Klik op het Astarte Prio-glas om extra bier te tappen"
      : "Klik op het Grolsch glas met Astarte A om bier te tappen"
  );
}

// Dopamine combo & Tap-Koorts state
let feverCharge = 0; // 0..100
let feverRemainingSec = 0; // >0 betekent 2x klikkracht actief
let clickCombo = 0;
let lastClickMs = 0;
let toastTimer = null;

function isFeverActive() {
  return feverRemainingSec > 0;
}

function getEffectiveClickPower() {
  const base = getClickPower(state);
  return isFeverActive() ? base * 2 : base;
}

function showMilestoneToast(text) {
  if (!els.milestoneToast) return;
  els.milestoneToast.textContent = text;
  els.milestoneToast.hidden = false;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    els.milestoneToast.hidden = true;
  }, 3200);
}

function formatDurationNl(seconds) {
  const s = Math.max(1, Math.floor(seconds));
  if (s < 60) return `${s} seconden`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} ${m === 1 ? "minuut" : "minuten"}`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return remM > 0 ? `${h} uur en ${remM} min` : `${h} uur`;
}

function getGroupieTierLabel(tier) {
  if (tier === "robot") return "Robot Groupie";
  if (tier === "shoes") return "Hardloopschoenen";
  return "Standaard";
}

function getLidThirstLabel(level) {
  if (level === 3) return "Volle dispuutsdrukte";
  if (level === 2) return "Dorstiger II";
  if (level === 1) return "Dorstiger I";
  return "Normale dorst";
}

function spawnClickJuice(amount, clientX = null, clientY = null) {
  const rect = els.floatLayer.getBoundingClientRect();
  let x = rect.width * (0.44 + Math.random() * 0.12);
  let y = rect.height * 0.42;

  if (clientX !== null && clientY !== null && rect.width > 0) {
    x = Math.min(Math.max(32, clientX - rect.left), rect.width - 32);
    y = Math.min(Math.max(28, clientY - rect.top), rect.height - 28);
  }

  // 1. Expanding click ring
  const ring = document.createElement("span");
  ring.className = "click-ring";
  ring.style.left = `${x}px`;
  ring.style.top = `${y}px`;
  els.floatLayer.appendChild(ring);
  window.setTimeout(() => ring.remove(), 500);

  // 2. Splash droplets
  const dropletCount = isFeverActive() ? 8 : 5;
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

  // 3. Floating +X text
  const pop = document.createElement("span");
  pop.className = isFeverActive() ? "float-pop is-fever" : "float-pop";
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

  const swell = active ? 22 : Math.round(feverCharge * 0.16);
  els.beerFlowBackdrop.style.setProperty("--beer-swell", `${swell}%`);

  if (active) {
    els.feverLabel.textContent = `Gouden Tap-Koorts! 2x Klik (${feverRemainingSec.toFixed(1)}s)`;
  } else if (feverCharge > 0) {
    els.feverLabel.textContent = "Tap-Koorts laadt op...";
  } else {
    els.feverLabel.textContent = "Tap-Koorts · Klik snel door voor 2x";
  }

  els.comboLabel.textContent = clickCombo > 1 ? `Reeks x${clickCombo}` : "Reeks x0";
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
      showMilestoneToast("Tap-Koorts actief! 8 seconden lang 2x bier per klik!");
    }
  }

  const power = getEffectiveClickPower();
  state.beers += power;
  state.totalBeers += power;
  state.totalClicks += 1;

  clickerSound.playBeerClick(clickCombo, isFeverActive());
  spawnClickJuice(power, clientX, clientY);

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
    const gen = GENERATORS.find((item) => item.id === generatorId);
    if (gen) showMilestoneToast(`Eerste ${gen.name} in de zaal!`);
  } else if (buyQuantity >= 10) {
    const gen = GENERATORS.find((item) => item.id === generatorId);
    if (gen) showMilestoneToast(`+${buyQuantity} ${gen.name} gekocht!`);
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
  clickerSound.playUpgrade(upgradeId === "groupie_robot" || upgradeId === "tap_3" || upgradeId === "glass_prio");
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
  const bps = getTotalBps(state);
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

  const speed = 0.28 + thirst * 0.24 + (isFeverActive() ? 0.35 : 0);
  orbitAngleOffset = (orbitAngleOffset + deltaSec * speed) % (Math.PI * 2);

  if (Number(els.orbitLeden.dataset.renderedCount) !== visibleCount || Number(els.orbitLeden.dataset.renderedThirst) !== thirst) {
    els.orbitLeden.dataset.renderedCount = String(visibleCount);
    els.orbitLeden.dataset.renderedThirst = String(thirst);
    els.orbitLeden.innerHTML = Array.from({ length: visibleCount }, (_, idx) => {
      return `<div class="orbit-lid">${renderLidSpriteSvg(thirst, idx, true)}</div>`;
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
  const stratumCount = state.counts.stratum ?? 0;
  const bierfabriekCount = state.counts.bierfabriek ?? 0;
  const groupieTier = getGroupieTier(state);
  const lidThirst = getLidThirstLevel(state);
  const tapStage = getBouwvalTapCount(state);

  const key = [
    groupieCount,
    lidCount,
    tapCountOwned,
    dispuutshuisCount,
    soosCount,
    stratumCount,
    bierfabriekCount,
    groupieTier,
    lidThirst,
    tapStage
  ].join("|");
  if (!force && key === lastDioramaKey) return;
  lastDioramaKey = key;

  const totalUnits = groupieCount + lidCount + tapCountOwned + dispuutshuisCount + soosCount + stratumCount + bierfabriekCount;
  els.barStatusNote.textContent = totalUnits === 0 ? "Lege bar" : `${totalUnits} actief in de zaal`;

  // 1. Lopende Groupies
  els.groupieMeta.textContent = `${groupieCount} actief · ${getGroupieTierLabel(groupieTier)}`;
  if (groupieCount === 0) {
    els.groupieLane.innerHTML = `<p class="lane-empty">Koop een Lopende Groupie om rondjes te lopen met het hartjesblad.</p>`;
  } else {
    const shown = Math.min(7, groupieCount);
    els.groupieLane.innerHTML = Array.from({ length: shown }, (_, i) => {
      const delay = (i * 0.28).toFixed(2);
      return `<div class="groupie-walker tier-${groupieTier}" style="animation-delay:-${delay}s">${renderGroupieSpriteSvg(groupieTier, i)}</div>`;
    }).join("");
  }

  // 2. Dorstige Leden
  els.lidMeta.textContent = `${lidCount} aan de bar · ${getLidThirstLabel(lidThirst)}`;
  if (lidCount === 0) {
    els.lidLane.innerHTML = `<p class="lane-empty">Koop een Dorstig Lid dat rond het glas meeklikt.</p>`;
  } else {
    const shown = Math.min(8, lidCount);
    els.lidLane.innerHTML = Array.from({ length: shown }, (_, i) => {
      const delay = (i * 0.19).toFixed(2);
      return `<div class="lid-cheer thirst-${lidThirst}" style="animation-delay:-${delay}s">${renderLidSpriteSvg(lidThirst, i, false)}</div>`;
    }).join("");
  }

  // 3. Bouwval Tap (1, 2 of 3 taps)
  els.tapMeta.textContent = `${tapCountOwned} geplaatst · ${tapStage} ${tapStage === 1 ? "tap" : "taps"} per zuil`;
  els.bouwvalVisual.classList.toggle("is-unowned", tapCountOwned === 0);
  els.bouwvalVisual.innerHTML = `
    ${renderBouwvalTapSvg(tapStage, tapCountOwned > 0)}
    <p class="tap-caption">${
      tapCountOwned === 0
        ? "Nog geen Bouwval Tap gekocht — plaats de zwart-rode tap vanaf 650 biertjes"
        : `Zwart-rode Bouwval Tap stroomt voluit met ${tapStage} ${tapStage === 1 ? "kraan" : "kranen"}`
    }</p>
  `;

  // 4. Dispuutshuis vol met bierhalende foeten
  els.dispuutshuisMeta.textContent = `${dispuutshuisCount} actief · Bierhalende foeten`;
  els.dispuutshuisVisual.classList.toggle("is-unowned", dispuutshuisCount === 0);
  els.dispuutshuisVisual.innerHTML = `
    ${renderDispuutshuisSvg()}
    <p class="tap-caption">${
      dispuutshuisCount === 0
        ? "Ontgrendel het Dispuutshuis vol met bierhalende foeten (4.200 biertjes)"
        : "De foeten slepen non-stop kratten pils het Dispuutshuis binnen!"
    }</p>
  `;

  // 5. De Soos (het witte gebouw vol tappers)
  els.soosMeta.textContent = `${soosCount} actief · Soos vol tappers`;
  els.soosVisual.classList.toggle("is-unowned", soosCount === 0);
  const tappersCount = soosCount > 0 ? Math.min(5, 2 + soosCount) : 0;
  const tappersOverlay = tappersCount > 0
    ? `<div class="soos-tappers-overlay">${Array.from({ length: tappersCount }, (_, i) => renderLidSpriteSvg(2, i, true)).join("")}</div>`
    : "";
  els.soosVisual.innerHTML = `
    <div class="soos-photo-wrap">
      <img class="soos-photo" src="./assets/soos.png" alt="De Soos — het witte gebouw" />
      ${tappersOverlay}
    </div>
    <p class="tap-caption">${
      soosCount === 0
        ? "Het witte Soos-gebouw wacht op tappers (vanaf 26.000 biertjes)"
        : "Alle bars in het witte Soos-pand staan ramvol tappers!"
    }</p>
  `;

  // 6. Heel Stratum
  els.stratumMeta.textContent = `${stratumCount} actief · Stratumseind`;
  els.stratumVisual.classList.toggle("is-unowned", stratumCount === 0);
  els.stratumVisual.innerHTML = `
    ${renderStratumSvg()}
    <p class="tap-caption">${
      stratumCount === 0
        ? "Neem heel Stratumseind over (vanaf 165.000 biertjes)"
        : "Alle kroegen van heel Stratum schenken Astarte-pils!"
    }</p>
  `;

  // 7. De Bierfabriek
  els.bierfabriekMeta.textContent = `${bierfabriekCount} actief · Industriële tap`;
  els.bierfabriekVisual.classList.toggle("is-unowned", bierfabriekCount === 0);
  els.bierfabriekVisual.innerHTML = `
    ${renderBierfabriekSvg()}
    <p class="tap-caption">${
      bierfabriekCount === 0
        ? "Bouw je eigen Bierfabriek (vanaf 1,10 mln biertjes)"
        : "De Astarte Bierfabriek pompt non-stop goud pils de stad door!"
    }</p>
  `;
}

function renderShopStructure(force = false) {
  const unlockedUpgrades = UPGRADES.filter((up) => !state.upgrades[up.id] && up.isUnlocked(state));
  const boughtCount = Object.keys(state.upgrades).filter((k) => state.upgrades[k]).length;
  const shopKey = [
    unlockedUpgrades.map((u) => u.id).join(","),
    boughtCount,
    buyQuantity,
    state.counts.groupie,
    state.counts.lid,
    state.counts.bouwvalTap,
    state.counts.dispuutshuis,
    state.counts.soos,
    state.counts.stratum,
    state.counts.bierfabriek,
    getGroupieTier(state),
    getLidThirstLevel(state),
    getBouwvalTapCount(state),
    getGlassTier(state)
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
        ? "Alle beschikbare upgrades voor Glas, Groupies, Leden en de Bouwval Tap zijn gehaald."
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

  els.generatorsList.innerHTML = GENERATORS.map((gen) => {
    const owned = state.counts[gen.id] ?? 0;
    const cost = getGeneratorBulkCost(gen.id, owned, buyQuantity);
    const totalUnitBps = getGeneratorBps(state, gen.id);
    const eachBps = owned > 0 ? totalUnitBps / owned : gen.baseBps;

    return `
      <button type="button" class="shop-item generator-item" data-generator-id="${gen.id}">
        <span class="shop-icon">${renderUnitIconSvg(gen.id, state)}</span>
        <span class="shop-info">
          <span class="shop-name">${gen.name}</span>
          <span class="shop-desc">${gen.description}</span>
          <span class="shop-stats tabular">
            ${formatBeers(eachBps, eachBps < 100)} / sec elk${owned > 0 ? ` · ${formatBeers(totalUnitBps, totalUnitBps < 100)} / sec totaal` : ""}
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
    const cost = getGeneratorBulkCost(id, state.counts[id] ?? 0, buyQuantity);
    const canBuy = state.beers >= cost;
    const progress = Math.min(100, (state.beers / cost) * 100);
    btn.style.setProperty("--buy-progress", `${progress.toFixed(1)}%`);
    btn.disabled = !canBuy;
    btn.classList.toggle("is-affordable", canBuy);
  });
}

function syncAll(force = false) {
  syncGlassVisual(force);
  renderCounters();
  renderDiorama(force);
  renderShopStructure(force);
  updateFeverUi();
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

  const bps = getTotalBps(state);
  if (bps > 0 && deltaSec > 0) {
    const gained = bps * deltaSec;
    state.beers += gained;
    state.totalBeers += gained;
  }

  renderCounters();
  renderOrbitLeden(deltaSec);
  updateFeverUi();
  renderShopStructure(false);

  const wallNow = Date.now();
  if (wallNow - lastPersistTime >= 5000) {
    lastPersistTime = wallNow;
    persistState(state, wallNow);
  }

  requestAnimationFrame(tick);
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
    if (e.code !== "Space" || e.repeat) return;
    const activeTag = document.activeElement?.tagName;
    if (activeTag === "BUTTON" || activeTag === "INPUT" || !els.resetModal.hidden) return;
    e.preventDefault();
    performManualClick();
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
    els.resetModal.hidden = true;
    clickerSound.playBuyUnit();
    syncAll(true);
  });

  window.addEventListener("pagehide", () => persistState(state));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      persistState(state);
    } else {
      lastFrameTime = performance.now();
    }
  });

  syncAll(true);
  requestAnimationFrame(tick);
}

init();

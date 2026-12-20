import { Character } from "../entities/Character.js";
import { soundEffects } from "../audio/soundEffects.js";
import { drawBarTile } from "./barCounterGraphics.js";
import { LEVELS, PRODUCTS, PUZZLE_GOAL } from "../data/products.js";
import { loadBarLayout } from "../data/barLayout.js";
import {
  addPuzzlePieces,
  getGameStats,
  getGroupieStats,
  getGroupieUpgradeLevels,
  getPlayerRole,
  getPuzzleBank,
  getUpgradeLevels,
  isDevReturnActive,
  isSjaarsUnlocked,
  isSoundMuted,
  saveLevelStars,
  setPlayerRole,
  setSoundMuted,
  syncDocumentTitle,
  unlockSjaarsMode
} from "../data/upgrades.js";
import {
  openGroupieLeaderboardModal,
  recordGroupieMonthlyLevelWin,
  syncGroupieLeaderboardProgress
} from "../network/astarteLeaderboard.js";

const GRID = { columns: 14, rows: 9, tileWidth: 64, tileHeight: 50, originX: 144, originY: 134 };
const TEXT_RES = typeof window !== "undefined" ? Math.min(Math.max(window.devicePixelRatio || 2, 2), 3) : 2;
const UI_FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const CUSTOMER_SPOTS = [
  { col: 0.5, row: 6.7 }, { col: 2.3, row: 5.2 }, { col: 4.1, row: 6.7 },
  { col: 6.4, row: 7.6 }, { col: 8.8, row: 5.3 }, { col: 10.9, row: 6.5 },
  { col: 11.2, row: 4.0 }, { col: 9.3, row: 7.5 }, { col: 4.5, row: 4.2 },
  { col: 6.4, row: 5.0 }, { col: 3.0, row: 4.5 }, { col: 0.5, row: 8.3 }
];
const ENTRY_SPOT = { col: 13.1, row: 4.15 };
const CUSTOMER_LOOKS = [
  { hair: 0x38241e, skin: 0xe2a47d }, { hair: 0x181b1a, skin: 0xf1c6a0 },
  { hair: 0x684a35, skin: 0xb97555 }, { hair: 0xb77b3f, skin: 0xe6bc96 }
];
const ANGER_LINES = [
  "Groupie schiet op", "2 woorden 9 letters", "Waar zijn je hardloopschoenen?", "DORST!"
];
const PUSH_ANGER_LINES = [
  "Hé, niet duwen!", "Rustig aan!", "Pas op man!", "Wie duwt daar?!"
];
const CHAT_LINES = ["Proost!", "Wat een avond.", "Lekker biertje!", "Zing je mee?"];
const TRAY_ERROR_MSG = "Kut Groupie je mag het blad alleen achter de bar op de originele plek leggen";

export class PubScene extends Phaser.Scene {
  constructor() { super("pub"); }

  get aiGroupie() {
    return this.aiGroupies?.[0] ?? null;
  }

  get currentPlayerState() {
    return this.players?.[this.activePlayerIndex] ?? null;
  }

  get player() {
    return this.currentPlayerState?.character ?? null;
  }

  get playerGrid() {
    return this.currentPlayerState?.grid ?? null;
  }

  set playerGrid(grid) {
    if (this.currentPlayerState) this.currentPlayerState.grid = grid;
  }

  get handItems() {
    return this.currentPlayerState?.handItems ?? [];
  }

  get handItem() {
    return this.currentPlayerState?.handItems?.[0] ?? null;
  }

  set handItem(item) {
    if (!this.currentPlayerState) return;
    if (!item) this.currentPlayerState.handItems = [];
    else this.currentPlayerState.handItems = [item];
  }

  getEffectiveMaxHands(playerIndex = this.activePlayerIndex) {
    return this.trayOwnerIndex === playerIndex ? 1 : (this.handCapacity ?? 1);
  }

  get activeCustomer() {
    return this.currentPlayerState?.activeCustomer ?? null;
  }

  set activeCustomer(customer) {
    if (this.currentPlayerState) this.currentPlayerState.activeCustomer = customer;
  }

  get trayEquipped() {
    return this.trayOwnerIndex === this.activePlayerIndex;
  }

  set trayEquipped(equipped) {
    if (equipped && this.trayOwnerIndex === null) this.trayOwnerIndex = this.activePlayerIndex;
    else if (!equipped && this.trayEquipped) this.trayOwnerIndex = null;
  }

  get heldItemGraphic() {
    return this.currentPlayerState?.heldItemGraphic ?? null;
  }

  getDifficultyLevel(baseLevel, playerCount) {
    if (playerCount === 2) {
      const customers = baseLevel.customers === 1 ? 1 : Math.min(12, baseLevel.customers + 2);
      return {
        ...baseLevel,
        customers,
        startingOrders: Math.min(customers, baseLevel.startingOrders + 1),
        maxActiveOrders: Math.min(12, baseLevel.maxActiveOrders + 2),
        orderDelay: [
          Math.max(3, Math.round(baseLevel.orderDelay[0] * 0.6)),
          Math.max(5, Math.round(baseLevel.orderDelay[1] * 0.6))
        ],
        orderMin: baseLevel.orderMin ?? 1,
        orderSize: baseLevel.theme === "happy_hour" ? 4 : Math.min(4, baseLevel.orderSize + 1),
        angerThreshold: 26,
        moodThreshold: 44,
        fastBonusCutoff: 15,
        midBonusCutoff: 26
      };
    }
    return {
      ...baseLevel,
      orderDelay: [
        Math.round(baseLevel.orderDelay[0] * 1.15),
        Math.round(baseLevel.orderDelay[1] * 1.15)
      ],
      orderMin: baseLevel.orderMin ?? 1,
      angerThreshold: 40,
      moodThreshold: 62,
      fastBonusCutoff: 22,
      midBonusCutoff: 38
    };
  }

  init(data) {
    this.levelIndex = data.level ?? 0;
    this.deviceMode = data.deviceMode ?? "laptop";
    this.isPhoneHud = this.deviceMode === "phone";
    this.playerCount = data.playerCount === 2 && this.deviceMode === "laptop" ? 2 : 1;
    this.role = (data.role === "sjaars" || data.role === "groupie") ? data.role : getPlayerRole();
    this.isSjaars = this.role === "sjaars";
    this.baseLevel = LEVELS[this.levelIndex];
    this.level = this.getDifficultyLevel(this.baseLevel, this.playerCount);
    const stats = getGameStats();
    this.groupieStats = getGroupieStats();
    this.pourDuration = stats.pourDuration;
    this.moveSpeed = stats.moveSpeed;
    this.trayCapacity = stats.trayCapacity;
    this.spoilSeconds = stats.spoilSeconds;
    this.sprintUnlocked = Boolean(stats.sprintUnlocked);
    this.handCapacity = stats.handCapacity ?? 1;
    this.sprintDuration = 1.1;
    this.sprintCooldown = stats.sprintCooldown ?? 8.9;
    this.sprintMultiplier = 1.72;
    this.pieces = 0;
    this.pendingPieces = 0;
    this.ordersServed = 0;
    this.fastOrdersCount = 0;
    this.onTimeOrdersCount = 0;
    this.elapsed = 0;
    this.trayItems = [];
    this.trayOwnerIndex = null;
    this.barStocks = [];
    this.players = [];
    this.aiGroupies = [];
    this.activePlayerIndex = 0;
    this.fryer = null;
    this.paused = false;
    this.completed = false;
    this.layout = loadBarLayout(this.levelIndex, this.baseLevel);
    this.feedback = this.isSjaars
      ? (this.deviceMode === "phone"
        ? "Jij bent Sjaars! Tap drankjes en zet ze op de bar; je Groupie haalt en serveert."
        : "Jij bent Sjaars! Tap en bak achter de bar en zet alles klaar voor je automatische Groupie.")
      : this.deviceMode === "phone"
        ? "Loop naar een Lid en druk op BEDIEN om de bestelling op te nemen."
        : this.playerCount === 2
          ? "Loop naar een Lid en gebruik spatie (P1) of Enter (P2) om de bestelling op te nemen."
          : "Loop naar een Lid en druk op spatie om de bestelling op te nemen.";
    this.feedbackTone = "neutral";
    this.feedbackTime = 5;
    this.tutorialEnabled = data.tutorialEnabled === true;
    this.tutorialActive = false;
    this.tutorialStep = 0;
    this.phoneTutorialMessage = "";
    this.phonePromptLabel = "BEDIEN";
    this.phoneCache = {};
    this.cheersCooldown = Phaser.Math.FloatBetween(12, 20);
    this.cheersCount = 0;
    this.activeCheers = null;
    this.snackCycleIndex = -1;
    this.lastPhoneCallAt = -10;
    this.solid = new Set();
    this.solidObstacles = new Map();
    this.effects = [];
    this.hasAcceptedMultipleSimultaneous = false;
    this.hasUsedTray = false;
    this.hasUsedPhone = false;
    this.hasPushedCustomer = false;
    this.hasDanced = false;
    this.hasSelectedOrderMat = false;
    this.bumpedCustomerCount = 0;
    this.lastBumpedCustomer = null;
    this.barBlockadeStarted = false;
    this.firstSnackOrderGiven = false;
    this.phoneIntroShown = false;
    this.phoneRemindShown = false;
    this.reactiveTipsShown = {
      acceptFirst: false,
      arrowSide: false,
      multiOrder: false,
      tray: false,
      barBlockade: false,
      bumpPush: false,
      glassMatch: false,
      snacksIntro: false,
      fryerWarn: false,
      dance: false,
      orderMat: false,
      afvalbak: false
    };
    this.activeTipUntil = 0;
    this.firstConsequenceExplained = false;
    this.latePenaltiesCount = 0;
    this.spoiledBeersCount = 0;
    this.sjaarsIntroDismissTimer = null;
    this.introActive = false;
    this.introClosing = false;
    this.introShade = null;
    this.introContainer = null;
    this.introData = null;
    this.feedbackSpotlightTime = 0;
    this.phoneDanceHeld = false;
    this.dancePointerId = null;
  }

  create() {
    delete document.body.dataset.activeScene;
    syncDocumentTitle(this.role);
    if (this.isPhoneHud) {
      document.body.dataset.phonePub = "active";
      this.scale.setGameSize(932, 506);
      this.cameras.main.setScroll(94, 86);
      this.scale.refresh();
    } else {
      delete document.body.dataset.phonePub;
      if (this.scale.width !== 1120 || this.scale.height !== 720) {
        this.scale.setGameSize(1120, 720);
        this.scale.refresh();
      }
    }
    this.drawPub();
    this.createStations();
    this.createBarStock();
    this.createFurniture();
    this.createPlayer();
    if (this.isSjaars) this.createAiGroupies();
    this.createCustomers();
    this.createHud();
    this.keys = this.input.keyboard.addKeys("W,A,S,D,E,Q,SPACE,ESC");
    this.cursors = this.input.keyboard.createCursorKeys();
    this.spaceKey = this.keys.SPACE;
    this.enterKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.pushKeyP1 = this.keys.E;
    this.pushKeyP2 = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.FORWARD_SLASH);
    this.danceKeyP1 = this.keys.Q;
    this.danceKeyP2 = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.PERIOD);
    this.shiftHeld = { left: false, right: false };
    this.shiftJustPressed = { left: false, right: false };
    this.input.addPointer(1);
    this.virtualMove = { up: false, down: false, left: false, right: false };
    this.virtualStick = { x: 0, y: 0 };
    this.createTouchControls();
    this.keyDownHandler = (event) => {
      if (this.introActive) {
        if (event.key === "Escape") {
          event.preventDefault();
          this.dismissLevelIntro(true);
        } else if (event.code === "Space" || event.code === "Enter") {
          event.preventDefault();
          this.dismissLevelIntro(false);
        }
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        this.togglePause();
        return;
      }
      if (this.paused || this.completed) return;
      if (event.key === "/") event.preventDefault();
      if (event.code === "ShiftLeft") {
        if (!this.shiftHeld.left) this.shiftJustPressed.left = true;
        this.shiftHeld.left = true;
      } else if (event.code === "ShiftRight") {
        if (!this.shiftHeld.right) this.shiftJustPressed.right = true;
        this.shiftHeld.right = true;
      }
    };
    this.keyUpHandler = (event) => {
      if (event.code === "ShiftLeft") this.shiftHeld.left = false;
      else if (event.code === "ShiftRight") this.shiftHeld.right = false;
    };
    document.addEventListener("keydown", this.keyDownHandler);
    document.addEventListener("keyup", this.keyUpHandler);
    this.events.once("shutdown", () => {
      document.removeEventListener("keydown", this.keyDownHandler);
      document.removeEventListener("keyup", this.keyUpHandler);
      this.introShade?.destroy();
      this.introContainer?.destroy();
      this.introShade = null;
      this.introContainer = null;
      this.introActive = false;
      this.introClosing = false;
      this.phoneDom?.feedback?.classList.remove("is-spotlight");
      delete document.body.dataset.phonePub;
      delete document.body.dataset.phoneControls;
    });
    this.interactionGraphic = this.add.graphics().setDepth(900);
    this.fryerGraphic = this.add.graphics().setDepth(900);
    this.effectsGraphic = this.add.graphics().setDepth(920);
    this.scene.bringToTop();
    this.maybeShowLevelIntro();
  }

  createTouchControls() {
    const touchMode = this.deviceMode === "phone";
    if (!touchMode) {
      delete document.body.dataset.phoneControls;
      return;
    }
    const controlsEl = document.getElementById("phone-controls");
    const joystickEl = document.getElementById("phone-joystick");
    const thumbEl = document.getElementById("phone-joystick-thumb");
    const actionBtn = document.getElementById("phone-action-btn");
    const pushBtn = document.getElementById("phone-push-btn");
    const danceBtn = document.getElementById("phone-dance-btn");
    const sprintBtn = document.getElementById("phone-sprint-btn");
    const soundBtn = document.getElementById("phone-sound-btn");
    const pauseBtn = document.getElementById("phone-pause-btn");
    const tutorialSkipBtn = document.getElementById("phone-tutorial-skip");
    const puzzleGridEl = document.getElementById("phone-puzzle-grid");
    if (!controlsEl || !joystickEl || !thumbEl || !actionBtn) return;

    this.phoneControlsEl = controlsEl;
    this.joystickEl = joystickEl;
    this.joystickThumbEl = thumbEl;
    this.actionBtnEl = actionBtn;
    this.phoneDom = {
      level: document.getElementById("phone-level-label"),
      clock: document.getElementById("phone-clock-label"),
      mood: document.getElementById("phone-mood-label"),
      hand: document.getElementById("phone-hand-label"),
      ordersPanel: document.getElementById("phone-orders-panel"),
      ordersList: document.getElementById("phone-orders-list"),
      pushBtn,
      danceBtn,
      sprintBtn,
      soundBtn,
      pauseBtn,
      puzzleCount: document.getElementById("phone-puzzle-count"),
      puzzleGrid: puzzleGridEl,
      saldo: document.getElementById("phone-saldo-label"),
      feedback: document.getElementById("phone-feedback-chip"),
      tutorialCard: document.getElementById("phone-tutorial-card"),
      tutorialText: document.getElementById("phone-tutorial-text"),
      promptChip: document.getElementById("phone-prompt-chip")
    };
    if (sprintBtn) sprintBtn.hidden = !this.sprintUnlocked;
    if (puzzleGridEl && puzzleGridEl.childElementCount !== PUZZLE_GOAL) {
      puzzleGridEl.innerHTML = "";
      for (let i = 0; i < PUZZLE_GOAL; i += 1) {
        const cell = document.createElement("div");
        cell.className = "phone-puzzle-cell";
        puzzleGridEl.appendChild(cell);
      }
    }
    document.body.dataset.phoneControls = "active";
    this.scale.refresh();

    const updateStickFromEvent = (event) => {
      const rect = joystickEl.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const maxRadius = Math.max(16, rect.width * 0.42);
      let dx = event.clientX - centerX;
      let dy = event.clientY - centerY;
      const distance = Math.hypot(dx, dy);
      if (distance > maxRadius) {
        dx = dx / distance * maxRadius;
        dy = dy / distance * maxRadius;
      }
      thumbEl.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      this.virtualStick = { x: dx / maxRadius, y: dy / maxRadius };
    };

    const onJoystickDown = (event) => {
      if (this.paused || this.completed) return;
      event.preventDefault();
      this.stickPointerId = event.pointerId;
      joystickEl.setPointerCapture?.(event.pointerId);
      updateStickFromEvent(event);
    };
    const onJoystickMove = (event) => {
      if (this.stickPointerId !== event.pointerId) return;
      event.preventDefault();
      updateStickFromEvent(event);
    };
    const onJoystickUp = (event) => {
      if (this.stickPointerId !== event.pointerId) return;
      event.preventDefault();
      this.releaseVirtualMove();
    };
    const onActionDown = (event) => {
      if (this.paused || this.completed) return;
      event.preventDefault();
      this.activePlayerIndex = 0;
      this.interact();
    };
    const onPushDown = (event) => {
      if (this.paused || this.completed) return;
      event.preventDefault();
      this.pushNearbyCustomers(0);
    };
    const onDanceDown = (event) => {
      if (this.paused || this.completed) return;
      event.preventDefault();
      this.dancePointerId = event.pointerId;
      danceBtn?.setPointerCapture?.(event.pointerId);
      this.phoneDanceHeld = true;
    };
    const onDanceUp = (event) => {
      if (this.dancePointerId !== null && event.pointerId !== undefined && this.dancePointerId !== event.pointerId) return;
      this.phoneDanceHeld = false;
      this.dancePointerId = null;
    };
    const onWindowBlur = () => {
      this.phoneDanceHeld = false;
      this.dancePointerId = null;
    };
    const onSprintDown = (event) => {
      if (this.paused || this.completed || !this.sprintUnlocked) return;
      event.preventDefault();
      this.triggerSprint(0);
    };
    const onSoundClick = (event) => {
      event.preventDefault();
      const nextMuted = !isSoundMuted();
      setSoundMuted(nextMuted);
      if (!nextMuted) soundEffects.playPop();
      this.syncPhoneHud(true);
    };
    const onPauseClick = (event) => {
      event.preventDefault();
      this.togglePause();
    };
    const onTutorialSkip = (event) => {
      event.preventDefault();
      if (this.tutorialActive) this.finishTutorial(false);
      else this.dismissSjaarsIntro();
    };
    const onResize = () => this.updatePhoneControlLayout();

    joystickEl.addEventListener("pointerdown", onJoystickDown);
    joystickEl.addEventListener("pointermove", onJoystickMove);
    joystickEl.addEventListener("pointerup", onJoystickUp);
    joystickEl.addEventListener("pointercancel", onJoystickUp);
    actionBtn.addEventListener("pointerdown", onActionDown);
    pushBtn?.addEventListener("pointerdown", onPushDown);
    danceBtn?.addEventListener("pointerdown", onDanceDown);
    danceBtn?.addEventListener("pointerup", onDanceUp);
    danceBtn?.addEventListener("pointercancel", onDanceUp);
    danceBtn?.addEventListener("pointerleave", onDanceUp);
    sprintBtn?.addEventListener("pointerdown", onSprintDown);
    soundBtn?.addEventListener("pointerdown", onSoundClick);
    pauseBtn?.addEventListener("pointerdown", onPauseClick);
    tutorialSkipBtn?.addEventListener("pointerdown", onTutorialSkip);
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("resize", onResize);
    this.scale.on("resize", onResize);

    this.updatePhoneControlLayout();
    requestAnimationFrame(() => this.updatePhoneControlLayout());
    this.syncPhoneHud(true);

    this.events.once("shutdown", () => {
      delete document.body.dataset.phoneControls;
      joystickEl.removeEventListener("pointerdown", onJoystickDown);
      joystickEl.removeEventListener("pointermove", onJoystickMove);
      joystickEl.removeEventListener("pointerup", onJoystickUp);
      joystickEl.removeEventListener("pointercancel", onJoystickUp);
      actionBtn.removeEventListener("pointerdown", onActionDown);
      pushBtn?.removeEventListener("pointerdown", onPushDown);
      danceBtn?.removeEventListener("pointerdown", onDanceDown);
      danceBtn?.removeEventListener("pointerup", onDanceUp);
      danceBtn?.removeEventListener("pointercancel", onDanceUp);
      danceBtn?.removeEventListener("pointerleave", onDanceUp);
      sprintBtn?.removeEventListener("pointerdown", onSprintDown);
      soundBtn?.removeEventListener("pointerdown", onSoundClick);
      pauseBtn?.removeEventListener("pointerdown", onPauseClick);
      tutorialSkipBtn?.removeEventListener("pointerdown", onTutorialSkip);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("resize", onResize);
      this.scale.off("resize", onResize);
    });
  }

  updatePhoneControlLayout() {
    if (this.deviceMode !== "phone" || !this.phoneControlsEl) return;
    const canvasRect = this.game.canvas?.getBoundingClientRect();
    if (!canvasRect || !canvasRect.width) return;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const leftGap = Math.max(82, Math.floor(canvasRect.left));
    const rightGap = Math.max(82, Math.floor(viewportWidth - canvasRect.right));
    const minGap = Math.min(leftGap, rightGap);
    const size = Math.round(Phaser.Math.Clamp(Math.min(minGap * 0.72, viewportHeight * 0.24), 52, 92));
    this.phoneControlsEl.style.setProperty("--phone-control-size", `${size}px`);
    this.phoneControlsEl.style.setProperty("--phone-left-width", `${leftGap}px`);
    this.phoneControlsEl.style.setProperty("--phone-right-width", `${rightGap}px`);
  }

  releaseVirtualMove() {
    this.virtualMove.up = false;
    this.virtualMove.down = false;
    this.virtualMove.left = false;
    this.virtualMove.right = false;
    this.virtualStick = { x: 0, y: 0 };
    this.stickPointerId = null;
    this.phoneDanceHeld = false;
    this.dancePointerId = null;
    if (this.joystickThumbEl) {
      this.joystickThumbEl.style.transform = "translate(-50%, -50%)";
    }
  }

  project(col, row) {
    return {
      x: GRID.originX + col * GRID.tileWidth,
      y: GRID.originY + row * GRID.tileHeight
    };
  }

  drawDiamond(g, x, y, fill, stroke = 0x6a664a) {
    g.fillStyle(fill, 1);
    g.fillRect(x - GRID.tileWidth / 2, y - GRID.tileHeight / 2, GRID.tileWidth, GRID.tileHeight);
    g.lineStyle(1, stroke, 0.3);
    g.strokeRect(x - GRID.tileWidth / 2, y - GRID.tileHeight / 2, GRID.tileWidth, GRID.tileHeight);
  }

  drawPub() {
    const g = this.add.graphics();
    g.fillStyle(0x0d0b0a);
    g.fillRect(0, 0, 1120, 720);
    this.drawStreet(g);
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.columns; col += 1) {
        const { x, y } = this.project(col, row);
        const tone = (col + row) % 2 ? 0x5c4028 : 0x704f34;
        this.drawDiamond(g, x, y, tone, 0x3b281a);
      }
    }
    this.drawWallDecor(g);
    this.drawSideEntry(g);
    this.drawCounter();
  }

  drawStreet(g) {
    const bandColor = this.isSjaars ? 0x8f1a16 : 0x761714;
    const bandTop = 175;
    const bandHeight = 290;

    // Crimson side wings matching outer backdrop
    g.fillStyle(bandColor, 0.92);
    g.fillRect(0, bandTop, 100, bandHeight);
    g.fillRect(1020, bandTop, 100, bandHeight);
    g.fillGradientStyle(0x0d0b0a, 0x0d0b0a, 0x0d0b0a, 0x0d0b0a, 0.9, 0.9, 0, 0);
    g.fillRect(0, bandTop, 100, 34);
    g.fillRect(1020, bandTop, 100, 34);
    g.fillGradientStyle(0x0d0b0a, 0x0d0b0a, 0x0d0b0a, 0x0d0b0a, 0, 0, 0.9, 0.9);
    g.fillRect(0, bandTop + bandHeight - 34, 100, 34);
    g.fillRect(1020, bandTop + bandHeight - 34, 100, 34);

    // Top & bottom dark street strips
    g.fillStyle(0x141110);
    g.fillRect(0, 0, 1120, 76);
    g.fillRect(0, 604, 1120, 76);
    g.fillStyle(0x2d2621);
    g.fillRect(0, 76, 1120, 20);
    g.fillRect(0, 584, 1120, 20);
    g.fillRect(82, 96, 30, 488);
    g.fillRect(1008, 96, 30, 488);
    g.lineStyle(2, 0x8a6d4b, 0.55);
    g.lineBetween(0, 76, 1120, 76);
    g.lineBetween(0, 96, 1120, 96);
    g.lineBetween(0, 584, 1120, 584);
    g.lineBetween(0, 604, 1120, 604);
    g.lineBetween(82, 96, 82, 584);
    g.lineBetween(112, 96, 112, 584);
    g.lineBetween(1008, 96, 1008, 584);
    g.lineBetween(1038, 96, 1038, 584);
    g.fillStyle(0xd6a64c, 0.3);
    for (let x = 70; x < 1120; x += 125) {
      g.fillRect(x, 38, 54, 2);
      g.fillRect(x, 640, 54, 2);
    }
    for (const x of [70, 1050]) {
      g.fillStyle(0x6e5b49);
      g.fillRect(x - 2, 76, 4, 20);
      g.fillRect(x - 2, 584, 4, 20);
      g.fillStyle(0xf4c655, 0.2);
      g.fillCircle(x, 81, 20);
      g.fillCircle(x, 589, 20);
      g.fillStyle(0xffdf9a);
      g.fillCircle(x, 80, 4);
      g.fillCircle(x, 588, 4);
      g.fillStyle(0x2c221b);
      g.fillCircle(x - 20, 91, 8);
      g.fillCircle(x - 10, 87, 9);
      g.fillCircle(x, 92, 8);
      g.fillCircle(x + 15, 91, 8);
      g.fillCircle(x + 25, 87, 9);
      g.fillCircle(x + 35, 92, 8);
    }

    // Outer celebratory pennant garlands framing the top corners & eaves
    this.drawPennantChain(g, 8, 54, 152, 86, 6);
    this.drawPennantChain(g, 968, 86, 1112, 54, 6);
  }

  drawPennantChain(g, x1, y1, x2, y2, count) {
    g.lineStyle(1.4, 0x3b2a22, 0.9);
    g.lineBetween(x1, y1, x2, y2);
    const palette = [0xe84f3b, 0x1a1412, 0xf4c655];
    for (let i = 0; i < count; i += 1) {
      const t0 = (i + 0.12) / count;
      const t1 = (i + 0.88) / count;
      const tm = (t0 + t1) / 2;
      const ax = Phaser.Math.Linear(x1, x2, t0);
      const ay = Phaser.Math.Linear(y1, y2, t0);
      const bx = Phaser.Math.Linear(x1, x2, t1);
      const by = Phaser.Math.Linear(y1, y2, t1);
      const sag = Math.sin(tm * Math.PI) * 5;
      const fill = palette[i % palette.length];
      g.fillStyle(fill, 0.95);
      g.fillTriangle(ax, ay + sag * 0.4, bx, by + sag * 0.4, (ax + bx) / 2, (ay + by) / 2 + 15 + sag);
      g.lineStyle(1, 0xd6a64c, 0.35);
      g.strokeTriangle(ax, ay + sag * 0.4, bx, by + sag * 0.4, (ax + bx) / 2, (ay + by) / 2 + 15 + sag);
    }
  }

  drawStringLights(g, points, offsetX = 0, offsetY = 0) {
    g.lineStyle(1.5, 0x1a120f, 0.92);
    for (let i = 0; i < points.length - 1; i += 1) {
      g.lineBetween(points[i].x, points[i].y, points[i + 1].x, points[i + 1].y);
    }
    points.forEach((pt, index) => {
      const isWarm = index % 2 === 0;
      const haloColor = isWarm ? 0xf4c655 : 0xe84f3b;
      const bulbColor = isWarm ? 0xffe49e : 0xff705c;
      const bx = pt.x + offsetX;
      const by = pt.y + offsetY;
      g.fillStyle(haloColor, 0.16);
      g.fillCircle(bx, by, 12);
      g.fillStyle(haloColor, 0.32);
      g.fillCircle(bx, by, 6.5);
      g.fillStyle(bulbColor, 0.98);
      g.fillCircle(bx, by, 2.8);
    });
  }

  drawWallDecor(g) {
    // Warm bar spotlight + subtle crimson tavern floor glow
    g.fillStyle(0xf4c655, 0.055);
    g.fillEllipse(560, 281, 560, 195);
    g.fillStyle(0xe84f3b, 0.04);
    g.fillEllipse(560, 398, 470, 170);

    // Rich mahogany pub outer walls
    g.fillStyle(0x281b15);
    g.fillRect(100, 91, 920, 30);
    g.fillRect(100, 559, 920, 28);
    g.fillRect(100, 121, 18, 438);
    g.fillRect(1002, 121, 18, 438);
    g.fillStyle(0x8b6744);
    g.fillRect(112, 116, 896, 6);
    g.fillRect(112, 558, 896, 6);
    g.fillStyle(0xd6a64c);
    g.fillRect(112, 116, 896, 2);
    g.fillRect(112, 562, 896, 2);

    // Ceiling & perimeter festive lights
    const topLights = [];
    for (let x = 136; x <= 984; x += 40) {
      const wave = Math.sin(((x - 136) / 160) * Math.PI) * 5;
      topLights.push({ x, y: 121 + Math.abs(wave) });
    }
    this.drawStringLights(g, topLights, 0, 3);

    const leftLights = [];
    const rightLights = [];
    for (let y = 148; y <= 536; y += 44) {
      const sway = Math.sin(((y - 148) / 88) * Math.PI) * 4;
      leftLights.push({ x: 118 + Math.abs(sway), y });
      rightLights.push({ x: 1002 - Math.abs(sway), y });
    }
    this.drawStringLights(g, leftLights, 2, 0);
    this.drawStringLights(g, rightLights, -2, 0);

    // Neon-crimson framed pub sign
    g.fillStyle(0xe84f3b, 0.16);
    g.fillRoundedRect(198, 91, 200, 31, 6);
    g.fillStyle(0x110c0b);
    g.fillRoundedRect(204, 95, 188, 23, 4);
    g.lineStyle(2, 0xe84f3b, 0.95);
    g.strokeRoundedRect(204, 95, 188, 23, 4);
    this.add.text(298, 106, this.isSjaars ? "SJAARSBAR" : "GROUPIEBAR", {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "12px", fontStyle: "bold",
      color: "#fff2dc", letterSpacing: 2, resolution: TEXT_RES
    }).setOrigin(0.5);

    this.drawWallPoster(g, 132, 224, "PROOST!");
    this.drawWallPoster(g, 930, 193, "LIVE");
    g.fillStyle(0xd6ac60, 0.65);
    g.fillCircle(246, 145, 4);
    g.fillCircle(874, 145, 4);
    g.fillStyle(0xf4c655, 0.14);
    g.fillCircle(246, 145, 22);
    g.fillCircle(874, 145, 22);
  }

  drawWallPoster(g, x, y, title) {
    g.fillStyle(0x211512);
    g.fillRoundedRect(x, y, 52, 64, 3);
    g.fillStyle(0xb58946);
    g.fillRoundedRect(x + 4, y + 4, 44, 56, 2);
    g.fillStyle(0x3a1815);
    g.fillRoundedRect(x + 8, y + 8, 36, 48, 2);
    g.fillStyle(0xf4c655, 0.92);
    g.fillCircle(x + 26, y + 25, 8);
    g.fillStyle(0xe84f3b, 0.95);
    g.fillTriangle(x + 18, y + 43, x + 34, y + 43, x + 26, y + 32);
    this.add.text(x + 26, y + 51, title, {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "6px", fontStyle: "bold",
      color: "#fff0d4", letterSpacing: 1
    }).setOrigin(0.5);
  }

  drawCounter() {
    const counterCells = new Set(this.layout.counters.map(({ col, row }) => `${col},${row}`));
    this.layout.counters.forEach(({ col, row }) => {
      const p = this.project(col, row);
      const graphics = this.add.graphics().setDepth(500 + p.y + 30);
      drawBarTile(graphics, p.x, p.y, {
        north: counterCells.has(`${col},${row - 1}`),
        east: counterCells.has(`${col + 1},${row}`),
        south: counterCells.has(`${col},${row + 1}`),
        west: counterCells.has(`${col - 1},${row}`)
      });
      this.addSolidObstacle(col, row, true);
    });
  }

  getBarLayout() {
    const tileCount = Math.min(GRID.columns - 2, this.level.drinks.length * 2 + 2);
    const startCol = Math.floor((GRID.columns - tileCount) / 2);
    return { startCol, endCol: startCol + tileCount - 1 };
  }

  drawSideEntry(g) {
    const point = this.project(ENTRY_SPOT.col, ENTRY_SPOT.row);
    const x = 1004;
    const y = point.y;
    g.fillStyle(0x160f0e, 0.96);
    g.fillRoundedRect(x - 15, y - 32, 30, 64, 4);
    g.lineStyle(3, 0xd6a64c, 1);
    g.strokeRoundedRect(x - 15, y - 32, 30, 64, 4);
    g.fillStyle(0xf4c655);
    g.fillCircle(x + 8, y, 2.5);
    this.add.text(x, y - 43, "IN", { fontSize: "9px", fontStyle: "bold", color: "#f4c655" }).setOrigin(0.5);
  }

  createStations() {
    this.stations = [];
    this.layout.stations.forEach((station) => this.stations.push({ ...station }));
    this.stations.forEach((station) => this.drawStation(station));
  }

  createBarStock() {
    this.barStocks = this.layout.counters
      .filter((tile) => !this.stations.some((station) =>
        station.col === tile.col && station.row === tile.row && !["tap", "glass", "bottle"].includes(station.type)
      ))
      .map((tile) => {
        const position = this.project(tile.col, tile.row);
        const hasStation = this.stations.some((station) => station.col === tile.col && station.row === tile.row);
        return {
          ...tile,
          item: null,
          position: { ...position, x: position.x + (hasStation ? 18 : 0) },
          graphic: this.add.graphics().setDepth(500 + position.y + 32)
        };
      });
    this.updateBarStockVisuals();
  }

  updateBarStockVisuals() {
    this.barStocks?.forEach((stock) => {
      const { x, y } = stock.position;
      const g = stock.graphic;
      g.clear();
      if (stock.item) {
        if (stock.item.kind === "snack") {
          this.drawSnackShape(g, x, y - 16, stock.item.productId, "snack");
        } else {
          this.drawGlass(g, x, y - 18, stock.item.productId, 1, 1.05);
          this.drawFreshnessBar(g, x - 11, y - 38, 22, stock.item);
        }
      } else {
        g.fillStyle(0xf4c655, 0.78);
        g.fillCircle(x, y - 11, 2);
      }
    });
  }

  drawFreshnessBar(g, x, y, width, item) {
    if (!item) return;
    const ratio = item.stale ? 0 : Phaser.Math.Clamp(1 - (item.age ?? 0) / this.spoilSeconds, 0, 1);
    const barColor = item.stale || ratio <= 0.25 ? 0xe84f3b : ratio <= 0.55 ? 0xf4c655 : 0x7cb875;
    g.fillStyle(0x140e0d, 0.92);
    g.fillRoundedRect(x - 1, y - 1, width + 2, 5, 2);
    if (ratio > 0) {
      g.fillStyle(barColor, 1);
      g.fillRoundedRect(x, y, Math.max(2, width * ratio), 3, 1.5);
    } else {
      g.fillStyle(0xe84f3b, 1);
      g.fillCircle(x + width / 2, y + 1.5, 3);
    }
  }

  drawStation(station) {
    const { x, y } = this.project(station.col, station.row);
    const onCounter = this.layout.counters.some((counter) => counter.col === station.col && counter.row === station.row);
    const stationDepth = 500 + y + (onCounter ? 31 : 20);
    const g = this.add.graphics().setDepth(stationDepth);
    if (!onCounter) {
      if (station.type === "phone") {
        g.fillStyle(0x120c0a, 0.38);
        g.fillEllipse(x, y + 14, 44, 14);
        g.fillStyle(0x493122);
        g.fillEllipse(x, y + 8, 26, 9);
        g.fillStyle(0x805a39);
        g.fillRoundedRect(x - 3.5, y - 6, 7, 15, 2);
        g.fillStyle(0x65452e);
        g.fillEllipse(x, y - 7, 46, 16);
        g.fillStyle(0x9a6841);
        g.fillEllipse(x, y - 13, 46, 16);
        g.lineStyle(2, 0xc18a4d, 0.9);
        g.strokeEllipse(x, y - 13, 46, 16);
      } else {
        g.fillStyle(0x563925);
        g.fillRoundedRect(x - 24, y - 8, 48, 29, 4);
        g.fillStyle(0x956b42);
        g.fillRoundedRect(x - 28, y - 15, 56, 13, 3);
        g.lineStyle(2, 0xc2955a, 0.9);
        g.strokeRoundedRect(x - 28, y - 15, 56, 13, 3);
        g.lineStyle(1, 0xd2a76b, 0.7);
        g.lineBetween(x - 21, y - 12, x + 21, y - 12);
      }
    }
    if (station.type === "glass") {
      this.drawGlass(g, x, y - 14, station.productId, 0, 1);
    } else if (station.type === "tap") {
      g.fillStyle(0xc3b99e);
      g.fillRoundedRect(x - 6, y - 31, 12, 17, 3);
      g.lineStyle(2, 0xd8c9a7, 1);
      g.lineBetween(x, y - 31, x, y - 38);
      g.lineBetween(x, y - 38, x + 8, y - 38);
      g.lineBetween(x + 8, y - 38, x + 8, y - 32);
      g.fillStyle(PRODUCTS[station.productId].color);
      g.fillCircle(x - 10, y - 22, 2.5);
    } else if (station.type === "bottle") {
      g.fillStyle(0x956335);
      g.fillRoundedRect(x - 6, y - 31, 12, 17, 3);
      g.fillRect(x - 3, y - 35, 6, 5);
      g.fillStyle(0xf4c655);
      g.fillRect(x - 5, y - 24, 10, 5);
    } else if (station.type === "tray") {
      this.trayStationPosition = { x, y: y - 18 };
    } else if (station.type === "snacks") {
      g.fillStyle(0xd7b36a);
      g.fillEllipse(x, y - 15, 24, 10);
      g.fillStyle(0xba6138);
      g.fillRoundedRect(x - 8, y - 21, 16, 7, 3);
    } else if (station.type === "fryer") {
      g.fillStyle(0x303a36);
      g.fillRoundedRect(x - 17, y - 29, 34, 20, 4);
      g.lineStyle(2, 0xd7a849, 1);
      g.strokeRoundedRect(x - 13, y - 25, 26, 12, 3);
      g.lineBetween(x - 9, y - 22, x + 9, y - 22);
    } else if (station.type === "plate") {
      g.fillStyle(0xe6ded0);
      g.fillEllipse(x, y - 16, 24, 8);
      g.lineStyle(1, 0x8e8779, 1);
      g.strokeEllipse(x, y - 16, 20, 6);
    } else if (station.type === "phone") {
      g.fillStyle(0x1b1f1e);
      g.fillRoundedRect(x - 10, y - 27, 20, 12, 3);
      g.fillStyle(0x2d3331);
      g.fillRoundedRect(x - 12, y - 31, 24, 6, 3);
      g.fillStyle(0xf4c655);
      g.fillCircle(x, y - 21, 3.8);
      g.fillStyle(0xe84f3b);
      g.fillCircle(x + 6, y - 24, 1.5);
    } else {
      g.fillStyle(0x3a2a23);
      g.fillRoundedRect(x - 11, y - 27, 22, 18, 3);
      g.lineStyle(2, 0xd6a64c, 1);
      g.lineBetween(x - 8, y - 24, x + 8, y - 24);
    }
    this.add.text(x, y + 23, station.name, {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "8px", fontStyle: "bold", color: "#fff2d6", backgroundColor: "#241715", padding: { x: 3, y: 2 }
    }).setOrigin(0.5).setDepth(stationDepth + 1);
    if (station.type === "tray") {
      this.trayStationPosition = { x, y: y - 18 };
      this.trayStationGraphics = this.add.graphics().setDepth(500 + y + (onCounter ? 32 : 24));
      this.updateTrayVisuals();
    }
    this.addSolidObstacle(station.col, station.row, false);
  }

  drawGlass(g, x, y, productId, fillAmount = 0, scale = 1, outlineColor = 0xe8edda) {
    const shape = {
      pils: {
        height: 16, top: 4.8, bowlBottom: 0, noFoam: false,
        outline: [[-4.8, -16], [4.8, -16], [3.4, 0], [-3.4, 0]]
      },
      tulip: {
        height: 16, top: 5.5, bowlBottom: -4.2, noFoam: false,
        outline: [
          [-5.5, -16], [5.5, -16], [6.8, -10], [4.4, -5], [1.6, -4], [1.6, -1.5], [4.8, 0],
          [-4.8, 0], [-1.6, -1.5], [-1.6, -4], [-4.4, -5], [-6.8, -10]
        ]
      },
      weizen: {
        height: 21, top: 6.2, bowlBottom: 0, noFoam: false,
        outline: [[-6.2, -21], [6.2, -21], [5.6, -14], [3.5, -6], [4.8, 0], [-4.8, 0], [-3.5, -6], [-5.6, -14]]
      },
      chalice: {
        height: 15, top: 7.8, bowlBottom: -5.5, noFoam: false,
        outline: [
          [-7.8, -15], [7.8, -15], [6.6, -8], [2.2, -5.5], [1.6, -5.5], [1.6, -1.5], [5.4, 0],
          [-5.4, 0], [-1.6, -1.5], [-1.6, -5.5], [-2.2, -5.5], [-6.6, -8]
        ]
      },
      shot: {
        height: 9.5, top: 5.6, bowlBottom: 0, noFoam: true,
        outline: [[-5.6, -9.5], [5.6, -9.5], [4.2, 0], [-4.2, 0]]
      }
    }[PRODUCTS[productId].glassShape];
    const points = shape.outline.map(([dx, dy]) => ({ x: x + dx * scale, y: y + dy * scale }));
    const isDarkOutline = outlineColor !== 0xe8edda;
    g.fillStyle(isDarkOutline ? 0xd9e4d5 : 0xe4eee0, isDarkOutline ? 0.45 : 0.22);
    g.fillPoints(points, true);
    if (fillAmount > 0) {
      const amount = Phaser.Math.Clamp(fillAmount, 0, 1);
      const bowlBottomY = y + shape.bowlBottom * scale;
      const liquidTopY = bowlBottomY + (y - shape.height * scale - bowlBottomY) * amount;
      const liquidPoly = this.clipHeartBand(points, liquidTopY, bowlBottomY);
      if (liquidPoly.length >= 3) {
        g.fillStyle(PRODUCTS[productId].color, 0.98);
        g.fillPoints(liquidPoly, true);
      }
      if (amount > 0.93 && !shape.noFoam) {
        g.fillStyle(0xfff6df, 0.98);
        g.fillEllipse(x, liquidTopY, shape.top * 1.65 * scale, 4 * scale);
        if (isDarkOutline) {
          g.lineStyle(1 * scale, 0xc7b18a, 0.75);
          g.strokeEllipse(x, liquidTopY, shape.top * 1.65 * scale, 4 * scale);
        }
      }
    }
    g.lineStyle(1.4 * scale, outlineColor, 0.95);
    g.strokePoints(points, true);
  }

  heartPoints(x, y, width, height) {
    const points = [];
    for (let index = 0; index <= 48; index += 1) {
      const angle = index / 48 * Math.PI * 2;
      const sin = Math.sin(angle);
      const heartX = 16 * sin * sin * sin;
      const heartY = 13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle);
      points.push({ x: x + heartX / 32 * width, y: y - heartY / 30 * height });
    }
    return points;
  }

  clipHeartBand(points, minY, maxY) {
    const clip = (polygon, boundary, keepGreater) => {
      const result = [];
      for (let index = 0; index < polygon.length; index += 1) {
        const current = polygon[index];
        const previous = polygon[(index + polygon.length - 1) % polygon.length];
        const currentInside = keepGreater ? current.y >= boundary : current.y <= boundary;
        const previousInside = keepGreater ? previous.y >= boundary : previous.y <= boundary;
        if (currentInside !== previousInside) {
          const ratio = (boundary - previous.y) / (current.y - previous.y);
          result.push({ x: previous.x + (current.x - previous.x) * ratio, y: boundary });
        }
        if (currentInside) result.push(current);
      }
      return result;
    };
    return clip(clip(points, minY, true), maxY, false);
  }

  drawBeerTray(g, x, y, items = [], scale = 1, spoilSeconds = this.spoilSeconds) {
    const width = 70 * scale;
    const height = 48 * scale;
    const top = this.heartPoints(x, y, width, height);
    const lower = this.heartPoints(x, y + 7 * scale, width * 0.94, height * 0.92);
    g.fillStyle(0x513824, 1);
    g.fillPoints(lower, true);
    g.lineStyle(2 * scale, 0x291e17, 1);
    g.strokePoints(lower, true);
    [-0.27, -0.08, 0.15, 0.34].forEach((offset, index) => {
      const postX = x + offset * width;
      const postY = y + (index % 2 ? 2 : 1) * scale;
      g.fillStyle(index === 1 || index === 2 ? 0xd90000 : 0x171719, 1);
      g.fillRoundedRect(postX - 2.2 * scale, postY, 4.4 * scale, 7 * scale, 1.2 * scale);
    });
    g.fillStyle(0x151517, 1);
    g.fillPoints(top, true);
    const minY = y - height * 0.53;
    const maxY = y + height * 0.53;
    const redBand = this.clipHeartBand(top, minY + (maxY - minY) / 3, minY + 2 * (maxY - minY) / 3);
    g.fillStyle(0xd90000, 1);
    g.fillPoints(redBand, true);
    g.lineStyle(2 * scale, 0x6a462d, 1);
    g.strokePoints(top, true);

    const holes = [
      [-0.18, -0.27], [0.18, -0.27],
      [-0.37, -0.08], [-0.12, -0.08], [0.12, -0.08], [0.37, -0.08],
      [-0.37, 0.16], [-0.12, 0.16], [0.12, 0.16], [0.37, 0.16],
      [-0.18, 0.39], [0.18, 0.39]
    ];

    holes.forEach(([offsetX, offsetY], slot) => {
      const holeX = x + offsetX * width;
      const holeY = y + offsetY * height;
      g.fillStyle(0x100f10, 0.95);
      g.fillEllipse(holeX, holeY, 7.5 * scale, 5.5 * scale);
      g.lineStyle(1 * scale, 0xc9a477, 0.95);
      g.strokeEllipse(holeX, holeY, 7.5 * scale, 5.5 * scale);
      if (items[slot]) {
        const ratio = items[slot].stale ? 0 : 1 - (items[slot].age ?? 0) / spoilSeconds;
        const fill = items[slot].stale ? 0xe84f3b : ratio <= 0.3 ? 0xff9f43 : 0xf4c655;
        g.fillStyle(fill, 1);
        g.fillCircle(holeX, holeY, 2.7 * scale);
      }
    });

    for (let slot = holes.length; slot < items.length; slot += 1) {
      const baseIndex = (slot - holes.length) % holes.length;
      const layer = Math.floor(slot / holes.length);
      const [offsetX, offsetY] = holes[baseIndex];
      const stackX = x + offsetX * width;
      const stackY = y + offsetY * height - layer * 4.2 * scale;
      const entry = items[slot];
      const ratio = entry.stale ? 0 : 1 - (entry.age ?? 0) / spoilSeconds;
      const fill = entry.stale ? 0xe84f3b : ratio <= 0.3 ? 0xff9f43 : 0xf4c655;
      g.fillStyle(fill, 1);
      g.fillCircle(stackX, stackY, 2.8 * scale);
      g.lineStyle(1 * scale, 0xfff7df, 0.95);
      g.strokeCircle(stackX, stackY, 2.8 * scale);
    }
  }

  updateTrayVisuals() {
    if (this.trayStationGraphics && this.trayStationPosition) {
      this.trayStationGraphics.clear();
      if (this.trayOwnerIndex === null) {
        this.drawBeerTray(this.trayStationGraphics, this.trayStationPosition.x, this.trayStationPosition.y, this.trayItems, 0.64);
      }
    }
    this.trayCountText?.setText(`${this.trayItems.length}/${this.trayCapacity} BIER`);
    this.trayCountText?.setVisible(this.trayOwnerIndex === null);
  }

  createFurniture() {
    this.layout.furniture.forEach(({ col, row }, index) => {
      const { x, y } = this.project(col, row);
      const g = this.add.graphics().setDepth(500 + y + 16);
      g.fillStyle(0x120c0a, 0.38);
      g.fillEllipse(x, y + 16, 55, 16);
      g.fillStyle(0x493122);
      g.fillEllipse(x, y + 9, 30, 10);
      g.fillStyle(0x805a39);
      g.fillRoundedRect(x - 4, y - 5, 8, 15, 2);
      g.fillStyle(0x65452e);
      g.fillEllipse(x, y - 7, 54, 18);
      g.fillStyle(index % 2 ? 0x9a6841 : 0x7d5236);
      g.fillEllipse(x, y - 13, 54, 18);
      g.lineStyle(2, 0xc18a4d, 0.9);
      g.strokeEllipse(x, y - 13, 54, 18);
      g.lineStyle(1, 0xd4a96b, 0.7);
      g.lineBetween(x - 15, y - 17, x + 15, y - 17);
      this.drawGlass(g, x, y - 15, "pils", 1, 0.8);
      this.addSolidObstacle(col, row, false);
    });
  }

  findFreePlayerSpot(preferred, used = []) {
    const isTaken = (col, row) => this.getBlocked(col, row)
      || used.some((spot) => Math.round(spot.col) === Math.round(col) && Math.round(spot.row) === Math.round(row));
    if (preferred.col >= 0 && preferred.col < GRID.columns && preferred.row >= 0 && preferred.row < GRID.rows
      && !isTaken(preferred.col, preferred.row)) {
      return preferred;
    }
    const candidates = [];
    const accessVectors = {
      north: { col: 0, row: -1 },
      east: { col: 1, row: 0 },
      south: { col: 0, row: 1 },
      west: { col: -1, row: 0 }
    };
    this.stations.forEach((station) => {
      const vec = accessVectors[station.accessSide ?? "north"] ?? accessVectors.north;
      candidates.push({ col: station.col + vec.col, row: station.row + vec.row });
    });
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.columns; col += 1) {
        candidates.push({ col, row });
      }
    }
    return candidates.find(({ col, row }) =>
      col >= 0 && col < GRID.columns && row >= 0 && row < GRID.rows && !isTaken(col, row)
    ) ?? preferred;
  }

  createPlayer() {
    const { startCol, endCol } = this.getBarLayout();
    const spawned = [];
    for (let index = 0; index < this.playerCount; index += 1) {
      const rawCol = this.playerCount === 2
        ? (index === 0 ? startCol - 1 : endCol + 1)
        : endCol + 1;
      const preferred = {
        col: Phaser.Math.Clamp(rawCol, 0, GRID.columns - 1),
        row: 1.5
      };
      const grid = this.findFreePlayerSpot(preferred, spawned);
      spawned.push(grid);
      const playerUpgradeLevels = getUpgradeLevels();
      const character = new Character(this, {
        isPlayer: true,
        outfit: this.isSjaars ? "sjaars" : "groupie",
        gender: index === 0 ? "man" : "vrouw",
        seed: index + 1,
        shoeLevel: !this.isSjaars ? (playerUpgradeLevels.moveSpeed ?? 0) : 0
      });
      const player = {
        character,
        grid,
        handItems: [],
        activeCustomer: null,
        heldItemGraphic: this.add.graphics().setDepth(501),
        pushCooldown: 0,
        sprintRemaining: 0,
        sprintCooldownRemaining: 0,
        dancing: false,
        danceTimer: 0,
        dancePhase: 0,
        danceSparkleTimer: 0
      };
      this.players.push(player);
      this.placeCharacter(character, grid);
    }
  }

  createAiGroupies() {
    this.trayOwnerIndex = "ai";
    this.updateTrayVisuals();
    this.aiGroupies = [];
    const baseSpot = this.layout.groupieSpot ?? { col: 7, row: 4 };
    const count = Math.max(1, this.groupieStats?.groupieCount ?? 1);
    const used = this.players.map((player) => ({ ...player.grid }));

    for (let aiIndex = 0; aiIndex < count; aiIndex += 1) {
      const preferred = aiIndex === 0
        ? baseSpot
        : {
          col: Phaser.Math.Clamp(baseSpot.col - 2, 1, GRID.columns - 2),
          row: Phaser.Math.Clamp(baseSpot.row, 2, GRID.rows - 2)
        };
      const grid = this.findFreePlayerSpot(preferred, used);
      used.push({ ...grid });

      const matPos = this.project(grid.col, grid.row);
      const mat = this.add.graphics().setDepth(4);
      mat.fillStyle(0x4b1817, 0.42);
      mat.fillRoundedRect(matPos.x - 24, matPos.y - 10, 48, 22, 6);
      mat.lineStyle(1.5, 0xf4c655, 0.55);
      mat.strokeRoundedRect(matPos.x - 24, matPos.y - 10, 48, 22, 6);

      const groupieUpgradeLevels = getGroupieUpgradeLevels();
      const character = new Character(this, {
        isPlayer: false,
        outfit: "groupie",
        gender: aiIndex === 0 ? "man" : "vrouw",
        seed: 7 + aiIndex * 5,
        shoeLevel: groupieUpgradeLevels.moveSpeed ?? 0
      });
      const heldGraphic = this.add.graphics().setDepth(501);
      const labelText = count > 1 ? `GROUPIE ${aiIndex + 1}` : "GROUPIE";
      const label = this.add.text(0, 0, labelText, {
        fontFamily: UI_FONT, fontSize: "9px", fontStyle: "bold",
        color: "#fff0d4", backgroundColor: "#8a221d", padding: { x: 4, y: 2 },
        resolution: TEXT_RES
      }).setOrigin(0.5).setDepth(850);
      const bubble = this.add.text(0, 0, "", {
        fontFamily: UI_FONT, fontSize: "10px", fontStyle: "bold",
        color: "#223026", backgroundColor: "#fff1d2",
        padding: { x: 7, y: 4 },
        align: "center",
        wordWrap: { width: 195 },
        resolution: TEXT_RES
      }).setOrigin(0.5, 1).setDepth(852).setVisible(false);

      const ai = {
        index: aiIndex,
        character,
        grid: { ...grid },
        homeGrid: { ...grid },
        heldGraphic,
        label,
        bubble,
        trayItems: [],
        handSnacks: [],
        walkPath: [],
        task: null,
        cooldown: 0.15 + aiIndex * 0.12,
        sprintRemaining: 0,
        sprintCooldownRemaining: 0,
        sprintDustTimer: 0,
        introBubbleUntil: this.isSjaars && this.levelIndex === 0 && aiIndex === 0 && this.tutorialEnabled ? 8.5 : 0
      };
      this.aiGroupies.push(ai);
      this.placeCharacter(character, grid);
      this.drawAiGroupieVisuals(ai);
    }
  }

  getTapAccessTiles() {
    const tiles = new Set();
    const vectors = {
      north: { col: 0, row: -1 },
      east: { col: 1, row: 0 },
      south: { col: 0, row: 1 },
      west: { col: -1, row: 0 }
    };
    this.stations.forEach((station) => {
      if (!["tap", "glass", "bottle"].includes(station.type)) return;
      const vec = vectors[station.accessSide ?? "north"] ?? vectors.north;
      const col = station.col + vec.col;
      const row = station.row + vec.row;
      if (col >= 0 && col < GRID.columns && row >= 0 && row < GRID.rows && !this.getBlocked(col, row)) {
        tiles.add(`${col},${row}`);
      }
    });
    this.stations.forEach((station) => {
      if (!["tray", "fryer", "snacks", "plate", "bin"].includes(station.type)) return;
      Object.values(vectors).forEach((vec) => {
        const col = station.col + vec.col;
        const row = station.row + vec.row;
        if (col >= 0 && col < GRID.columns && row >= 0 && row < GRID.rows && !this.getBlocked(col, row)) {
          tiles.add(`${col},${row}`);
        }
      });
    });
    (this.aiGroupies ?? []).forEach((ai) => {
      if (ai?.homeGrid) {
        tiles.delete(`${Math.round(ai.homeGrid.col)},${Math.round(ai.homeGrid.row)}`);
      }
    });
    return tiles;
  }

  getBartenderTiles() {
    const tiles = this.getTapAccessTiles();
    const vectors = {
      north: { col: 0, row: -1 },
      east: { col: 1, row: 0 },
      south: { col: 0, row: 1 },
      west: { col: -1, row: 0 }
    };
    this.stations.forEach((station) => {
      if (!["tap", "glass", "bottle"].includes(station.type)) return;
      const vec = vectors[station.accessSide ?? "north"] ?? vectors.north;
      for (let step = 1; step <= 2; step += 1) {
        const col = station.col + vec.col * step;
        const row = station.row + vec.row * step;
        if (col < 0 || col >= GRID.columns || row < 0 || row >= GRID.rows) break;
        if (this.getBlocked(col, row)) break;
        tiles.add(`${col},${row}`);
      }
    });
    (this.aiGroupies ?? []).forEach((ai) => {
      if (ai?.homeGrid) {
        tiles.delete(`${Math.round(ai.homeGrid.col)},${Math.round(ai.homeGrid.row)}`);
      }
    });
    return tiles;
  }

  drawAiGroupieVisuals(ai = this.aiGroupie) {
    if (!ai) return;
    const g = ai.heldGraphic;
    g.clear();
    const trayX = ai.character.container.x + (ai.character.direction === "left" ? -5 : 5);
    const aiSpoil = this.groupieStats?.spoilSeconds ?? 20;
    this.drawBeerTray(g, trayX, ai.character.container.y - 28, ai.trayItems ?? [], 0.88, aiSpoil);
    const snacks = ai.handSnacks ?? [];
    snacks.forEach((snack, idx) => {
      const offset = snacks.length > 1
        ? (idx === 0 ? -24 : 24)
        : (ai.character.direction === "left" ? 28 : -28);
      this.drawSnackShape(g, ai.character.container.x + offset, ai.character.container.y - 18, snack.productId, "snack");
    });
    g.setDepth(ai.character.container.depth + 1);
    ai.label.setPosition(ai.character.container.x, ai.character.container.y - 72)
      .setDepth(ai.character.container.depth + 2);
    if (ai.bubble) {
      const bubbleX = Phaser.Math.Clamp(
        ai.character.container.x,
        this.isPhoneHud ? 205 : 120,
        this.isPhoneHud ? 915 : 1000
      );
      const bubbleY = Math.max(this.isPhoneHud ? 132 : 76, ai.character.container.y - 84);
      ai.bubble.setPosition(bubbleX, bubbleY)
        .setDepth(ai.character.container.depth + 3);
    }
  }

  findAiPath(start, destination, avoidTiles = null) {
    const startNode = { col: Math.round(start.col), row: Math.round(start.row) };
    const destNode = { col: Math.round(destination.col), row: Math.round(destination.row) };
    const keyOf = (pt) => `${pt.col},${pt.row}`;
    const startKey = keyOf(startNode);
    const destKey = keyOf(destNode);
    if (startKey === destKey) return [];
    const queue = [startNode];
    const previous = new Map([[startKey, null]]);
    for (let i = 0; i < queue.length; i += 1) {
      const current = queue[i];
      if (keyOf(current) === destKey) break;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const next = { col: current.col + dc, row: current.row + dr };
        const key = keyOf(next);
        if (next.col < 0 || next.col >= GRID.columns || next.row < 0 || next.row >= GRID.rows) continue;
        if (this.getBlocked(next.col, next.row) || previous.has(key)) continue;
        if (avoidTiles && key !== startKey && key !== destKey && avoidTiles.has(key)) continue;
        previous.set(key, keyOf(current));
        queue.push(next);
      }
    }
    if (!previous.has(destKey)) return null;
    const path = [];
    let key = destKey;
    while (key !== startKey) {
      const [col, row] = key.split(",").map(Number);
      path.unshift({ col, row });
      key = previous.get(key);
    }
    return path;
  }

  findAiStandSpot(targetCol, targetRow, aiPos, preferOutsideBar = true) {
    const start = { col: Math.round(aiPos.col), row: Math.round(aiPos.row) };
    const bartenderTiles = this.getBartenderTiles();
    const offsets = [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 0]];
    const candidates = [];
    for (const [dc, dr] of offsets) {
      const col = Phaser.Math.Clamp(Math.round(targetCol + dc), 0, GRID.columns - 1);
      const row = Phaser.Math.Clamp(Math.round(targetRow + dr), 0, GRID.rows - 1);
      if (this.getBlocked(col, row)) continue;
      if (candidates.some((item) => item.col === col && item.row === row)) continue;
      const inBarWorkspace = bartenderTiles.has(`${col},${row}`);
      const dist = Math.abs(col - start.col) + Math.abs(row - start.row)
        + (dc === 0 && dr === 0 ? 1.5 : 0)
        + (preferOutsideBar && dr > 0 ? -0.4 : 0);
      candidates.push({ col, row, dist, inBarWorkspace });
    }
    candidates.sort((a, b) => {
      if (preferOutsideBar && a.inBarWorkspace !== b.inBarWorkspace) {
        return Number(a.inBarWorkspace) - Number(b.inBarWorkspace);
      }
      return a.dist - b.dist;
    });
    for (const spot of candidates) {
      if (spot.inBarWorkspace) continue;
      const safePath = this.findAiPath(start, spot, bartenderTiles);
      if (safePath !== null) return { spot, path: safePath };
    }
    for (const spot of candidates) {
      const path = this.findAiPath(start, spot, spot.inBarWorkspace ? null : bartenderTiles)
        ?? this.findAiPath(start, spot);
      if (path !== null) return { spot, path };
    }
    return null;
  }

  aiHasNeededMatchFor(ai, customer) {
    if (!ai || !customer?.arrived || !customer.order || !customer.accepted) return false;
    const aiSpoil = this.groupieStats?.spoilSeconds ?? 20;
    return customer.order.items.some((item) => {
      if (item.delivered) return false;
      if (PRODUCTS[item.productId].kind === "snack") {
        return ai.handSnacks.some((snack) => snack.productId === item.productId);
      }
      return ai.trayItems.some((entry) => entry.productId === item.productId && !entry.stale && (entry.age ?? 0) < aiSpoil);
    });
  }

  getAiMissingItems(ai, customer) {
    if (!ai || !customer?.arrived || !customer.order || !customer.accepted) return [];
    const aiSpoil = this.groupieStats?.spoilSeconds ?? 20;
    const remainingDrinks = new Map();
    ai.trayItems.forEach((entry) => {
      if (!entry.stale && (entry.age ?? 0) < aiSpoil) {
        remainingDrinks.set(entry.productId, (remainingDrinks.get(entry.productId) ?? 0) + 1);
      }
    });
    const remainingSnacks = new Map();
    ai.handSnacks.forEach((snack) => {
      remainingSnacks.set(snack.productId, (remainingSnacks.get(snack.productId) ?? 0) + 1);
    });
    const missing = [];
    customer.order.items.forEach((item) => {
      if (item.delivered) return;
      if (PRODUCTS[item.productId].kind === "snack") {
        const leftSnack = remainingSnacks.get(item.productId) ?? 0;
        if (leftSnack > 0) {
          remainingSnacks.set(item.productId, leftSnack - 1);
        } else {
          missing.push(item.productId);
        }
        return;
      }
      const left = remainingDrinks.get(item.productId) ?? 0;
      if (left > 0) {
        remainingDrinks.set(item.productId, left - 1);
      } else {
        missing.push(item.productId);
      }
    });
    return missing;
  }

  aiCanCompleteOrder(ai, customer) {
    if (!ai || !customer?.arrived || !customer.order || !customer.accepted) return false;
    const undelivered = customer.order.items.filter((item) => !item.delivered);
    return undelivered.length > 0 && this.getAiMissingItems(ai, customer).length === 0;
  }

  formatAiItemName(productId) {
    const names = {
      pils: "Pilsje",
      blond: "Blond",
      weizen: "Weizen",
      tripel: "Tripel",
      stroh: "Stroh 80",
      frikandel: "frikandel",
      kroket: "kroket",
      kaassouffle: "kaassoufflé"
    };
    return names[productId] ?? PRODUCTS[productId]?.short ?? productId;
  }

  updateAiRequestBubbles(acceptedCustomers = null) {
    const list = acceptedCustomers ?? this.customers
      .filter((customer) => customer.arrived && customer.order && customer.accepted)
      .sort((a, b) => b.wait - a.wait);

    const barStockCounts = new Map();
    this.barStocks.forEach((stock) => {
      const item = stock.item;
      if (!item) return;
      if (item.kind === "drink" && (item.stale || (item.age ?? 0) >= this.spoilSeconds)) return;
      barStockCounts.set(item.productId, (barStockCounts.get(item.productId) ?? 0) + 1);
    });

    const claimedCustomers = new Set();
    (this.aiGroupies ?? []).forEach((ai) => {
      if (!ai?.bubble) return;
      if (this.completed) {
        ai.bubble.setVisible(false);
        return;
      }

      const simBar = new Map(barStockCounts);
      const partialCandidates = list
        .filter((customer) => !claimedCustomers.has(customer))
        .map((customer) => {
          const undelivered = customer.order.items.filter((item) => !item.delivered);
          const missing = this.getAiMissingItems(ai, customer);
          const heldMatches = undelivered.length - missing.length;
          const stillNeededOffBar = missing.filter((productId) => {
            const onBar = simBar.get(productId) ?? 0;
            if (onBar > 0) {
              simBar.set(productId, onBar - 1);
              return false;
            }
            return true;
          });
          return { customer, missing, heldMatches, stillNeededOffBar };
        })
        .filter((entry) => entry.heldMatches > 0 && entry.stillNeededOffBar.length > 0)
        .sort((a, b) => (a.stillNeededOffBar.length - b.stillNeededOffBar.length) || (b.customer.wait - a.customer.wait));

      const target = partialCandidates[0];
      if (!target) {
        if (ai.index === 0 && (ai.introBubbleUntil ?? 0) > this.elapsed) {
          ai.bubble.setText("Jij tapt & bakt achter de bar Sjaars — ik neem de bonnen op en ren door de zaal!");
          ai.bubble.setVisible(true);
          this.drawAiGroupieVisuals(ai);
          return;
        }
        ai.bubble.setVisible(false);
        return;
      }
      claimedCustomers.add(target.customer);
      const counts = new Map();
      target.stillNeededOffBar.forEach((productId) => {
        counts.set(productId, (counts.get(productId) ?? 0) + 1);
      });
      const parts = Array.from(counts.entries()).map(([productId, qty]) => {
        const label = this.formatAiItemName(productId);
        return qty > 1 ? `${qty}x ${label}` : `een ${label}`;
      });
      const listText = parts.length <= 2
        ? parts.join(" & ")
        : `${parts[0]} +${target.stillNeededOffBar.length - 1}`;
      ai.bubble.setText(`Mag ik nog ${listText} voor Lid ${target.customer.index + 1}?`);
      ai.bubble.setVisible(true);
      this.drawAiGroupieVisuals(ai);
    });
  }

  pickAiGroupieTask(ai) {
    if (!ai) return null;
    const aiSpoil = this.groupieStats?.spoilSeconds ?? 20;
    const aiTrayCap = this.groupieStats?.trayCapacity ?? 12;
    const aiHandCap = this.groupieStats?.handCapacity ?? 1;

    const others = (this.aiGroupies ?? []).filter((other) => other !== ai && other.task);
    const claimedStocks = new Set(others.filter((o) => o.task.type === "pickupBar").map((o) => o.task.stock));
    const claimedAccepts = new Set(others.filter((o) => o.task.type === "acceptOrder").map((o) => o.task.customer));
    const claimedServes = new Set(others.filter((o) => o.task.type === "serveCustomer").map((o) => o.task.customer));

    const hasSpoiled = ai.trayItems.some((entry) => entry.stale || (entry.age ?? 0) >= aiSpoil);
    if (hasSpoiled) {
      const bin = this.stations.find((station) => station.type === "bin");
      if (bin) {
        const reach = this.findAiStandSpot(bin.col, bin.row, ai.grid);
        if (reach) return { type: "discardSpoiled", station: bin, ...reach };
      }
    }

    const acceptedCustomers = this.customers
      .filter((customer) => customer.arrived && customer.order && customer.accepted)
      .sort((a, b) => b.wait - a.wait);

    const urgentComplete = acceptedCustomers.find((customer) =>
      !claimedServes.has(customer)
      && customer.wait >= this.level.angerThreshold * 0.68
      && this.aiCanCompleteOrder(ai, customer)
    );
    if (urgentComplete) {
      const reach = this.findAiStandSpot(urgentComplete.grid.col, urgentComplete.grid.row, ai.grid);
      if (reach) return { type: "serveCustomer", customer: urgentComplete, ...reach };
    }

    const neededCounts = new Map();
    const minMissingByProduct = new Map();
    acceptedCustomers.forEach((customer) => {
      const missing = this.getAiMissingItems(ai, customer);
      missing.forEach((productId) => {
        const prev = minMissingByProduct.get(productId);
        if (prev === undefined || missing.length < prev) minMissingByProduct.set(productId, missing.length);
      });
      customer.order.items.forEach((item) => {
        if (!item.delivered) neededCounts.set(item.productId, (neededCounts.get(item.productId) ?? 0) + 1);
      });
    });

    const carriedDrinkCounts = new Map();
    ai.trayItems.forEach((entry) => {
      if (!entry.stale && (entry.age ?? 0) < aiSpoil) {
        carriedDrinkCounts.set(entry.productId, (carriedDrinkCounts.get(entry.productId) ?? 0) + 1);
      }
    });
    const carriedSnackCounts = new Map();
    ai.handSnacks.forEach((snack) => {
      carriedSnackCounts.set(snack.productId, (carriedSnackCounts.get(snack.productId) ?? 0) + 1);
    });

    const barChoices = this.barStocks
      .filter((stock) => {
        if (claimedStocks.has(stock)) return false;
        const item = stock.item;
        if (!item) return false;
        if (item.kind === "snack") {
          if (ai.handSnacks.length >= aiHandCap) return false;
          const needed = neededCounts.get(item.productId) ?? 0;
          const carried = carriedSnackCounts.get(item.productId) ?? 0;
          return needed > carried;
        }
        if (item.stale || (item.age ?? 0) >= this.spoilSeconds) return false;
        if (ai.trayItems.length >= aiTrayCap) return false;
        const needed = neededCounts.get(item.productId) ?? 0;
        const carried = carriedDrinkCounts.get(item.productId) ?? 0;
        return needed > carried;
      })
      .sort((a, b) => {
        const aNeed = minMissingByProduct.get(a.item.productId) ?? 99;
        const bNeed = minMissingByProduct.get(b.item.productId) ?? 99;
        if (aNeed !== bNeed) return aNeed - bNeed;
        return (Math.abs(a.col - ai.grid.col) + Math.abs(a.row - ai.grid.row))
          - (Math.abs(b.col - ai.grid.col) + Math.abs(b.row - ai.grid.row));
      });

    for (const stock of barChoices) {
      const reach = this.findAiStandSpot(stock.col, stock.row, ai.grid);
      if (reach) return { type: "pickupBar", stock, ...reach };
    }

    const completeCustomer = acceptedCustomers.find((customer) =>
      !claimedServes.has(customer) && this.aiCanCompleteOrder(ai, customer)
    );
    if (completeCustomer) {
      const reach = this.findAiStandSpot(completeCustomer.grid.col, completeCustomer.grid.row, ai.grid);
      if (reach) return { type: "serveCustomer", customer: completeCustomer, ...reach };
    }

    const trayFull = ai.trayItems.length >= aiTrayCap;
    const nearSpoil = ai.trayItems.some((entry) => !entry.stale && (entry.age ?? 0) >= aiSpoil * 0.85);
    const partialFallbackCustomer = acceptedCustomers.find((customer) => {
      if (claimedServes.has(customer) || !this.aiHasNeededMatchFor(ai, customer)) return false;
      const missing = this.getAiMissingItems(ai, customer);
      const blockedBySnacks = Boolean(
        ai.handSnacks.length >= aiHandCap
        && customer.order.items.some((item) => !item.delivered && ai.handSnacks.some((s) => s.productId === item.productId))
        && missing.some((productId) => PRODUCTS[productId].kind === "snack")
      );
      return blockedBySnacks || trayFull || nearSpoil;
    });
    if (partialFallbackCustomer) {
      const reach = this.findAiStandSpot(partialFallbackCustomer.grid.col, partialFallbackCustomer.grid.row, ai.grid);
      if (reach) return { type: "serveCustomer", customer: partialFallbackCustomer, ...reach };
    }

    const unaccepted = this.customers
      .filter((customer) => customer.arrived && customer.order && !customer.accepted && !claimedAccepts.has(customer))
      .sort((a, b) => (Math.abs(a.grid.col - ai.grid.col) + Math.abs(a.grid.row - ai.grid.row))
        - (Math.abs(b.grid.col - ai.grid.col) + Math.abs(b.grid.row - ai.grid.row)));

    for (const customer of unaccepted) {
      const reach = this.findAiStandSpot(customer.grid.col, customer.grid.row, ai.grid);
      if (reach) return { type: "acceptOrder", customer, ...reach };
    }

    const homeDist = Math.abs(ai.homeGrid.col - ai.grid.col) + Math.abs(ai.homeGrid.row - ai.grid.row);
    if (homeDist > 1.2) {
      const bartenderTiles = this.getBartenderTiles();
      const path = this.findAiPath(ai.grid, ai.homeGrid, bartenderTiles) ?? this.findAiPath(ai.grid, ai.homeGrid);
      if (path && path.length) return { type: "standby", spot: ai.homeGrid, path };
    }
    return null;
  }

  isAiTaskStillValid(ai, task) {
    if (!ai || !task) return false;
    const aiSpoil = this.groupieStats?.spoilSeconds ?? 20;
    const aiTrayCap = this.groupieStats?.trayCapacity ?? 12;
    const aiHandCap = this.groupieStats?.handCapacity ?? 1;
    if (task.type === "discardSpoiled") {
      return ai.trayItems.some((entry) => entry.stale || (entry.age ?? 0) >= aiSpoil);
    }
    if (task.type === "pickupBar") {
      const item = task.stock?.item;
      if (!item) return false;
      if (item.kind === "snack") return ai.handSnacks.length < aiHandCap;
      return !item.stale && (item.age ?? 0) < this.spoilSeconds && ai.trayItems.length < aiTrayCap;
    }
    if (task.type === "acceptOrder") {
      return Boolean(task.customer?.arrived && task.customer.order && !task.customer.accepted);
    }
    if (task.type === "serveCustomer") {
      return this.aiHasNeededMatchFor(ai, task.customer);
    }
    if (task.type === "standby") return true;
    return false;
  }

  executeAiTask(ai, task) {
    if (!ai || !task) return;
    const aiSpoil = this.groupieStats?.spoilSeconds ?? 20;
    const aiTrayCap = this.groupieStats?.trayCapacity ?? 12;
    const aiHandCap = this.groupieStats?.handCapacity ?? 1;
    const aiLabel = (this.aiGroupies?.length ?? 1) > 1 ? `Groupie ${ai.index + 1}` : "Groupie";

    if (task.type === "discardSpoiled") {
      const before = ai.trayItems.length;
      ai.trayItems = ai.trayItems.filter((item) => !item.stale && (item.age ?? 0) < aiSpoil);
      if (ai.trayItems.length !== before) {
        soundEffects.playBin();
        this.say(`${aiLabel} heeft bedorven bier in de prullenbak gegooid.`);
      }
    } else if (task.type === "pickupBar") {
      const stock = task.stock;
      const item = stock?.item;
      if (item) {
        if (item.kind === "snack" && ai.handSnacks.length < aiHandCap) {
          ai.handSnacks.push(item);
          stock.item = null;
          soundEffects.playPop();
          this.updateBarStockVisuals();
        } else if (item.kind === "drink" && !item.stale && (item.age ?? 0) < this.spoilSeconds && ai.trayItems.length < aiTrayCap) {
          ai.trayItems.push(item);
          stock.item = null;
          soundEffects.playPop();
          this.updateBarStockVisuals();
        }
      }
    } else if (task.type === "acceptOrder") {
      const customer = task.customer;
      if (customer?.arrived && customer.order && !customer.accepted) {
        customer.accepted = true;
        customer.wait = 0;
        soundEffects.playOrderBell();
        this.refreshBubble(customer);
        this.say(`${aiLabel} nam de bon van Lid ${customer.index + 1} op.`, "success");
      }
    } else if (task.type === "serveCustomer") {
      const customer = task.customer;
      if (customer?.arrived && customer.order && customer.accepted) {
        let servedCount = 0;
        for (const item of customer.order.items) {
          if (item.delivered) continue;
          if (PRODUCTS[item.productId].kind === "snack") {
            const snackIdx = ai.handSnacks.findIndex((snack) => snack.productId === item.productId);
            if (snackIdx !== -1) {
              ai.handSnacks.splice(snackIdx, 1);
              item.prepared = true;
              item.delivered = true;
              servedCount += 1;
            }
            continue;
          }
          const idx = ai.trayItems.findIndex((entry) =>
            entry.productId === item.productId && !entry.stale && (entry.age ?? 0) < aiSpoil
          );
          if (idx !== -1) {
            ai.trayItems.splice(idx, 1);
            item.prepared = true;
            item.delivered = true;
            customer.drinksServed += 1;
            customer.drinkQueue.push({
              productId: item.productId,
              elapsed: 0,
              duration: Phaser.Math.FloatBetween(16, 25),
              fill: 1
            });
            if (customer.drinksServed >= 2 && !customer.dancing) customer.dancing = true;
            servedCount += 1;
          }
        }
        if (servedCount > 0) {
          soundEffects.playServe();
          this.spawnSparkles(customer.character.container.x, customer.character.container.y - 44, 5, 0xa8d58a);
          if (customer.order.items.every((item) => item.delivered)) {
            this.finishOrder(customer);
          } else {
            this.refreshBubble(customer);
            this.say(`${aiLabel} serveerde ${servedCount}x bij Lid ${customer.index + 1}.`, "success");
          }
        }
      }
    }
    ai.task = null;
    ai.walkPath = [];
    ai.cooldown = Math.max(0.02, (this.groupieStats?.actionCooldown ?? 0.25) * 0.4);
    this.drawAiGroupieVisuals(ai);
  }

  updateAiGroupies(seconds) {
    (this.aiGroupies ?? []).forEach((ai) => {
      this.updateAiGroupie(ai, seconds);
    });
    this.updateAiRequestBubbles();
  }

  updateAiGroupie(ai, seconds) {
    if (!ai) return;
    if (ai.sprintRemaining > 0) {
      ai.sprintRemaining = Math.max(0, ai.sprintRemaining - seconds);
    } else {
      ai.sprintCooldownRemaining = Math.max(0, (ai.sprintCooldownRemaining ?? 0) - seconds);
    }

    if (ai.task && !this.isAiTaskStillValid(ai, ai.task)) {
      ai.task = null;
      ai.walkPath = [];
    }
    ai.cooldown = Math.max(0, ai.cooldown - seconds);
    const taskPause = this.groupieStats?.actionCooldown ?? 0.25;
    if (!ai.task && ai.cooldown <= 0) {
      ai.task = this.pickAiGroupieTask(ai);
      ai.walkPath = ai.task?.path ? [...ai.task.path] : [];
      ai.cooldown = ai.task ? 0 : Math.max(0.08, taskPause);
    } else if (ai.task?.type === "standby" && ai.cooldown <= 0) {
      const realTask = this.pickAiGroupieTask(ai);
      if (realTask && realTask.type !== "standby") {
        ai.task = realTask;
        ai.walkPath = [...realTask.path];
      } else {
        ai.cooldown = Math.max(0.1, taskPause + 0.1);
      }
    }

    if (ai.task && ai.walkPath.length > 0) {
      if (this.groupieStats?.sprintUnlocked
        && ai.task.type !== "standby"
        && ai.walkPath.length >= 3
        && ai.sprintRemaining <= 0
        && ai.sprintCooldownRemaining <= 0) {
        ai.sprintRemaining = this.sprintDuration;
        ai.sprintCooldownRemaining = this.groupieStats.sprintCooldown ?? 8.9;
        ai.sprintDustTimer = 0;
        this.spawnSparkles(ai.character.container.x, ai.character.container.y + 8, 4, 0xf4c655);
      }
      const target = ai.walkPath[0];
      const dc = target.col - ai.grid.col;
      const dr = target.row - ai.grid.row;
      if (Math.abs(dc) > Math.abs(dr) && Math.abs(dc) > 0.04) {
        ai.character.setDirection(dc < 0 ? "left" : "right");
      } else if (Math.abs(dr) > 0.04) {
        ai.character.setDirection(dr < 0 ? "back" : "front");
      }
      const distance = Math.hypot(dc, dr);
      const baseSpeed = Math.max(2.6, (this.groupieStats?.moveSpeed ?? 2.8) * 0.95);
      const speed = baseSpeed * (ai.sprintRemaining > 0 ? this.sprintMultiplier : 1);
      const step = speed * seconds;
      if (distance <= step) {
        ai.grid.col = target.col;
        ai.grid.row = target.row;
        ai.walkPath.shift();
      } else {
        ai.grid.col += (dc / distance) * step;
        ai.grid.row += (dr / distance) * step;
      }
      this.placeCharacter(ai.character, ai.grid);
      ai.character.container.y += Math.sin(this.elapsed * (ai.sprintRemaining > 0 ? 26 : 16)) * 1.4;
      ai.character.container.setDepth(500 + ai.character.container.y);
      if (ai.sprintRemaining > 0) {
        ai.sprintDustTimer = (ai.sprintDustTimer ?? 0) + seconds;
        if (ai.sprintDustTimer >= 0.07) {
          ai.sprintDustTimer = 0;
          this.spawnParticle(
            ai.character.container.x + Phaser.Math.FloatBetween(-6, 6),
            ai.character.container.y + 8,
            0,
            -8,
            0xf4c655,
            2.4,
            0.25
          );
        }
      }
      this.drawAiGroupieVisuals(ai);
      return;
    }

    if (ai.task && ai.walkPath.length === 0) {
      this.executeAiTask(ai, ai.task);
      return;
    }

    ai.character.setDirection("front");
    this.placeCharacter(ai.character, ai.grid);
    this.drawAiGroupieVisuals(ai);
  }

  findAvailableCustomerSpot(preferredSpot, usedCells) {
    const tapAccessTiles = this.getTapAccessTiles();
    const bartenderTiles = this.getBartenderTiles();
    const roundedKey = `${Math.round(preferredSpot.col)},${Math.round(preferredSpot.row)}`;
    if (!this.getBlocked(preferredSpot.col, preferredSpot.row)
      && !bartenderTiles.has(roundedKey)
      && !usedCells.has(roundedKey)) {
      usedCells.add(roundedKey);
      return { ...preferredSpot };
    }
    const candidates = [];
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.columns; col += 1) {
        const key = `${col},${row}`;
        if (this.solid.has(key) || tapAccessTiles.has(key) || usedCells.has(key)) continue;
        const openNeighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]]
          .filter(([dc, dr]) => {
            const nc = col + dc;
            const nr = row + dr;
            return nc >= 0 && nc < GRID.columns && nr >= 0 && nr < GRID.rows && !this.solid.has(`${nc},${nr}`);
          }).length;
        const distance = Math.hypot(col - preferredSpot.col, row - preferredSpot.row);
        const isEntry = col === Math.round(ENTRY_SPOT.col) && row === Math.round(ENTRY_SPOT.row);
        const inBartenderZone = bartenderTiles.has(key);
        candidates.push({ col, row, key, openNeighbors, distance, isEntry, inBartenderZone });
      }
    }
    candidates.sort((a, b) => {
      if (a.inBartenderZone !== b.inBartenderZone) return Number(a.inBartenderZone) - Number(b.inBartenderZone);
      if (a.isEntry !== b.isEntry) return Number(a.isEntry) - Number(b.isEntry);
      if ((a.openNeighbors === 0) !== (b.openNeighbors === 0)) return Number(a.openNeighbors === 0) - Number(b.openNeighbors === 0);
      return a.distance - b.distance;
    });
    const chosen = candidates[0];
    if (!chosen) return { ...preferredSpot };
    usedCells.add(chosen.key);
    return { col: chosen.col, row: chosen.row };
  }

  createCustomers() {
    this.customers = [];
    const usedCells = new Set();
    for (let i = 0; i < this.level.customers; i += 1) {
      this.createCustomerInstance(i, usedCells, i * 180, false);
    }
  }

  createCustomerInstance(index, usedCells, delayMs = 0, withImmediateOrder = false) {
    const preferredSpot = CUSTOMER_SPOTS[index] ?? {
      col: Phaser.Math.Clamp((index * 5 + 2) % GRID.columns, 0, GRID.columns - 1),
      row: Phaser.Math.Clamp(4 + (index % 5), 0, GRID.rows - 1)
    };
    const spot = this.findAvailableCustomerSpot(preferredSpot, usedCells);
    const look = CUSTOMER_LOOKS[index % CUSTOMER_LOOKS.length];
    const character = new Character(this, {
      ...look,
      seed: index + 1,
      gender: index % 2 === 0 ? "man" : "vrouw"
    });
    character.container.setDepth(500);
    const startWithOrder = withImmediateOrder || index < this.level.startingOrders;
    const customer = {
      character,
      grid: { ...spot },
      index,
      arrived: false,
      arriving: false,
      accepted: false,
      wait: 0,
      angryLine: ANGER_LINES[index % ANGER_LINES.length],
      angerSpoken: false,
      penaltyApplied: false,
      pushedAngryTime: 0,
      chatLine: "",
      chatRemaining: 0,
      isTipChat: false,
      isPenaltyChat: false,
      chatCooldown: Phaser.Math.FloatBetween(9, 18),
      orderAtBar: false,
      barApproach: false,
      drinksServed: 0,
      dancing: false,
      danceTimer: 0,
      dancePhase: 0,
      danceNoteTimer: Phaser.Math.FloatBetween(0, 0.5),
      cheersInProgress: false,
      cheersMeeting: false,
      cheersPartner: null,
      cheersSide: null,
      drinkQueue: [],
      currentDrink: null,
      walkPath: [],
      wanderCooldown: Phaser.Math.FloatBetween(12, 24),
      drinkGraphic: this.add.graphics().setDepth(491),
      order: startWithOrder ? this.makeOrder() : null,
      nextOrderIn: startWithOrder
        ? 0
        : Phaser.Math.FloatBetween(this.level.orderDelay[0], this.level.orderDelay[1]),
      iconBubble: this.add.graphics().setDepth(849),
      bubble: this.add.text(0, 0, "", {
        fontFamily: UI_FONT, fontSize: "12px", fontStyle: "bold", color: "#263126",
        backgroundColor: "#fff1d2", padding: { x: 9, y: 6 }, align: "center", wordWrap: { width: 210 },
        resolution: TEXT_RES
      }).setOrigin(0.5).setDepth(850),
      idLabel: this.add.text(0, 0, `LID ${index + 1}`, {
        fontFamily: UI_FONT, fontSize: "10px", fontStyle: "bold",
        color: "#fff0d4", backgroundColor: "#26352d", padding: { x: 4, y: 2 },
        resolution: TEXT_RES
      }).setOrigin(0.5).setDepth(850)
    };
    this.placeCharacter(character, ENTRY_SPOT);
    character.container.setVisible(false);
    this.customers.push(customer);
    this.refreshBubble(customer);
    this.time.delayedCall(delayMs, () => {
      const start = this.project(ENTRY_SPOT.col, ENTRY_SPOT.row);
      const destination = this.project(spot.col, spot.row);
      customer.arriving = true;
      character.container.setVisible(true);
      character.container.setPosition(start.x, start.y);
      this.tweens.add({
        targets: character.container,
        x: destination.x,
        y: destination.y,
        duration: 900 + (index % 3) * 170,
        ease: "Sine.easeInOut",
        onComplete: () => {
          customer.arriving = false;
          customer.arrived = true;
          this.refreshBubble(customer);
          if (this.levelIndex === 3 && this.baseLevel.customers === 1 && index === 0 && !this.hasUsedPhone && !this.phoneIntroShown) {
            this.phoneIntroShown = true;
            this.time.delayedCall(900, () => {
              if (!this.completed && !this.hasUsedPhone) {
                this.showMemberTip("Hé, waar is de rest van de Leden? Kun je ze even bellen met de telefoon achter de bar?", customer, true);
              }
            });
          }
        }
      });
    });
    return customer;
  }

  makeOrder() {
    const min = Math.min(this.level.orderMin ?? 1, this.level.orderSize);
    const count = Phaser.Math.Between(min, this.level.orderSize);
    const items = Array.from({ length: count }, () => ({ productId: Phaser.Utils.Array.GetRandom(this.level.drinks), prepared: false, delivered: false }));
    if (this.level.snacks?.length) {
      if (this.levelIndex === 4 && !this.firstSnackOrderGiven) {
        this.firstSnackOrderGiven = true;
        items[items.length - 1].productId = this.level.snacks.includes("frikandel") ? "frikandel" : this.level.snacks[0];
      } else {
        const snackChance = this.levelIndex <= 4 ? 0.24 : 0.26;
        if (Phaser.Math.FloatBetween(0, 1) < snackChance) {
          const slot = Phaser.Math.Between(0, items.length - 1);
          items[slot].productId = Phaser.Utils.Array.GetRandom(this.level.snacks);
        }
      }
    }
    return { items };
  }

  refreshBubble(customer) {
    const position = this.project(customer.grid.col, customer.grid.row);
    customer.idLabel.setPosition(position.x, position.y - 72)
      .setDepth(customer.character.container.depth + 1)
      .setVisible(customer.arrived);
    const hasCustomChat = customer.chatRemaining > 0 && Boolean(customer.chatLine);
    if (!customer.arrived || (!customer.order && !hasCustomChat)) {
      customer.bubble.setVisible(false);
      customer.iconBubble.setVisible(false);
      customer.iconSignature = null;
      return;
    }
    const { x, y } = position;
    const outward = customer.cheersSide === "left"
      ? -1
      : customer.cheersSide === "right"
        ? 1
        : (x < GRID.originX ? -1 : 1);
    const bubbleDepth = Math.max(853, customer.character.container.depth + 6);
    const iconDepth = Math.max(851, customer.character.container.depth + 4);
    if (!customer.order && hasCustomChat) {
      const angryNoOrder = (customer.pushedAngryTime ?? 0) > 0 || Boolean(customer.isPenaltyChat);
      const isTip = Boolean(customer.isTipChat) && !angryNoOrder;
      customer.iconBubble.setVisible(false);
      customer.iconSignature = null;
      customer.bubble.setText(customer.chatLine);
      customer.bubble.setColor(angryNoOrder ? "#fff3e0" : isTip ? "#1a110e" : "#263126");
      customer.bubble.setBackgroundColor(angryNoOrder ? "#8a3028" : isTip ? "#f4c655" : "#fff1d2");
      customer.bubble.setDepth(bubbleDepth).setVisible(true);
      customer.bubble.setPosition(
        Phaser.Math.Clamp(x + outward * 82, this.isPhoneHud ? 156 : 128, this.isPhoneHud ? 964 : 992),
        Phaser.Math.Clamp(y - 52, this.isPhoneHud ? 120 : 108, this.isPhoneHud ? 556 : 580)
      );
      return;
    }
    const pendingIds = customer.order.items
      .filter((item) => !item.delivered)
      .map((item) => item.productId)
      .join("+");
    const waitRatio = Phaser.Math.Clamp(customer.wait / Math.max(1, this.level.angerThreshold), 0, 1);
    const waitBucket = Math.round(waitRatio * 20);
    const signature = `${customer.accepted ? "acc" : "req"}:${pendingIds}:${waitBucket}`;
    if (customer.iconSignature !== signature) {
      this.drawThoughtIcons(customer);
      customer.iconSignature = signature;
    }
    const angry = customer.wait >= this.level.angerThreshold || (customer.pushedAngryTime ?? 0) > 0 || Boolean(customer.isPenaltyChat);
    const isTip = Boolean(customer.isTipChat) && !angry && hasCustomChat;
    const speaking = angry || hasCustomChat;
    customer.bubble.setText(hasCustomChat ? customer.chatLine : (angry ? customer.angryLine : ""));
    customer.bubble.setColor(angry ? "#fff3e0" : isTip ? "#1a110e" : "#263126");
    customer.bubble.setBackgroundColor(angry ? "#8a3028" : isTip ? "#f4c655" : "#fff1d2");
    customer.bubble.setDepth(bubbleDepth).setVisible(speaking);
    customer.iconBubble.setDepth(iconDepth).setVisible(Boolean(customer.arrived && customer.order));
    customer.bubble.setPosition(
      Phaser.Math.Clamp(x + outward * 86, this.isPhoneHud ? 156 : 128, this.isPhoneHud ? 964 : 992),
      Phaser.Math.Clamp(y - 46, this.isPhoneHud ? 120 : 108, this.isPhoneHud ? 556 : 580)
    );
    customer.iconBubble.setPosition(x, Math.max(y - 112, this.isPhoneHud ? 124 : 120));
  }

  drawThoughtIcons(customer) {
    const g = customer.iconBubble;
    g.clear();
    if (!customer.order?.items?.length) return;
    const waitRatio = Phaser.Math.Clamp(customer.wait / Math.max(1, this.level.angerThreshold), 0, 1);
    const barColor = waitRatio >= 0.85 ? 0xe84f3b : waitRatio >= 0.55 ? 0xf4c655 : 0x7cb875;
    const bgColor = customer.accepted ? 0xfff3d9 : 0xfaf0dc;
    const borderColor = waitRatio >= 0.85 ? 0xe84f3b : (customer.accepted ? 0xd6a64c : 0x574b3a);

    if (!customer.accepted) {
      const boxTop = -22;
      const boxHeight = 38;
      const width = 46;
      g.fillStyle(0x120c0a, 0.28);
      g.fillRoundedRect(-width / 2 + 2, boxTop + 3, width, boxHeight, 9);
      g.fillStyle(bgColor, 1);
      g.fillRoundedRect(-width / 2, boxTop, width, boxHeight, 9);
      g.lineStyle(1.6, borderColor, 0.95);
      g.strokeRoundedRect(-width / 2, boxTop, width, boxHeight, 9);
      g.fillStyle(bgColor, 1);
      g.fillCircle(-width / 2 + 8, boxTop + boxHeight + 3, 3.6);
      g.fillCircle(-width / 2 + 3, boxTop + boxHeight + 9, 2.2);

      // Show a crisp "wants to order" exclamation badge without revealing items yet
      const markColor = waitRatio >= 0.85 ? 0xe84f3b : 0xb3261e;
      g.fillStyle(markColor, 1);
      g.fillRoundedRect(-3, -17, 6, 12, 2.5);
      g.fillCircle(0, -1, 3.1);
      g.fillStyle(0xd6a64c, 0.95);
      g.fillCircle(-12, -8, 2);
      g.fillCircle(12, -8, 2);

      const barWidth = width - 12;
      const barX = -barWidth / 2;
      const barY = 7;
      g.fillStyle(0x281e1a, 0.92);
      g.fillRoundedRect(barX, barY, barWidth, 5, 2);
      const fillRatio = 1 - waitRatio;
      if (fillRatio > 0) {
        g.fillStyle(barColor, 1);
        g.fillRoundedRect(barX, barY, Math.max(3, barWidth * fillRatio), 5, 2);
      }
      return;
    }

    const boxTop = -31;
    const boxHeight = 47;
    const pendingItems = customer.order.items.filter((item) => !item.delivered);
    const items = pendingItems.length ? pendingItems : customer.order.items;
    const itemStep = 28;
    const width = Math.max(items.length * itemStep + 18, 48);

    g.fillStyle(0x120c0a, 0.28);
    g.fillRoundedRect(-width / 2 + 2, boxTop + 3, width, boxHeight, 9);
    g.fillStyle(bgColor, 1);
    g.fillRoundedRect(-width / 2, boxTop, width, boxHeight, 9);
    g.lineStyle(1.8, borderColor, 0.95);
    g.strokeRoundedRect(-width / 2, boxTop, width, boxHeight, 9);
    g.fillStyle(bgColor, 1);
    g.fillCircle(-width / 2 + 8, boxTop + boxHeight + 3, 3.6);
    g.fillCircle(-width / 2 + 3, boxTop + boxHeight + 9, 2.2);

    items.forEach((item, index) => {
      const x = -((items.length - 1) * itemStep) / 2 + index * itemStep;
      const product = PRODUCTS[item.productId];
      if (product.kind === "snack") {
        this.drawSnackShape(g, x, -7, item.productId, "snack", 0.82);
        return;
      }
      this.drawGlass(g, x, 2, item.productId, 1, 1.12, 0x3b2d26);
    });

    const barWidth = width - 12;
    const barX = -barWidth / 2;
    const barY = 8;
    g.fillStyle(0x281e1a, 0.92);
    g.fillRoundedRect(barX, barY, barWidth, 5, 2);
    const fillRatio = 1 - waitRatio;
    if (fillRatio > 0) {
      g.fillStyle(barColor, 1);
      g.fillRoundedRect(barX, barY, Math.max(3, barWidth * fillRatio), 5, 2);
    }
  }

  placeCharacter(character, grid) {
    const { x, y } = this.project(grid.col, grid.row);
    character.container.setPosition(x, y).setDepth(500 + y);
  }

  createHud() {
    this.orderSelectionGraphic = this.add.graphics().setDepth(852);
    this.orderMatLabels = [];
    this.orderMatCards = [];
    if (this.isPhoneHud) {
      this.syncPhoneHud(true);
      return;
    }

    const g = this.add.graphics().setDepth(1000);
    g.fillStyle(0x120d0c, 0.96);
    g.fillRoundedRect(10, 4, 1100, 50, 9);
    g.lineStyle(4, 0xe84f3b, 0.2);
    g.strokeRoundedRect(10, 4, 1100, 50, 9);
    g.lineStyle(1.8, 0xe84f3b, 0.92);
    g.strokeRoundedRect(10, 4, 1100, 50, 9);

    // Subtle HUD sub-pill frames matching the crimson-obsidian bar
    g.fillStyle(0x1b1312, 0.92);
    g.fillRoundedRect(382, 11, 118, 34, 6);
    g.fillRoundedRect(510, 11, 146, 34, 6);
    if (this.playerCount === 2 || this.isSjaars) {
      g.fillRoundedRect(664, 11, 154, 34, 6);
    }
    g.fillRoundedRect(824, 11, 134, 34, 6);
    g.lineStyle(1, 0xe84f3b, 0.55);
    g.strokeRoundedRect(382, 11, 118, 34, 6);
    g.strokeRoundedRect(510, 11, 146, 34, 6);
    if (this.playerCount === 2 || this.isSjaars) {
      g.strokeRoundedRect(664, 11, 154, 34, 6);
    }
    g.strokeRoundedRect(824, 11, 134, 34, 6);

    this.hudLevel = this.add.text(24, 10, `${this.isSjaars ? "SJAARS · " : ""}LEVEL ${this.levelIndex + 1} (${this.playerCount}P)  ·  ${this.level.title.toUpperCase()}`, {
      fontFamily: UI_FONT, fontSize: "12px", fontStyle: "bold", color: "#f5d477", letterSpacing: 0.8, resolution: TEXT_RES
    }).setDepth(1001);
    this.hudPieces = this.add.text(24, 31, `PUZZEL  0 / ${this.level.goal}  ·  SALDO: ${getPuzzleBank()}`, {
      fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold", color: "#fff5e4", resolution: TEXT_RES
    }).setDepth(1001);
    this.hudClock = this.add.text(441, 28, "DIENST  00:00", {
      fontFamily: UI_FONT, fontSize: "11.5px", fontStyle: "bold", color: "#fff5e4", resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1001);
    this.hudHand = this.add.text(583, 28, "", {
      fontFamily: UI_FONT, fontSize: "10px", fontStyle: "bold", color: "#e6d8ca", resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1001);
    this.hudHand2 = this.playerCount === 2 || this.isSjaars
      ? this.add.text(741, 28, "", { fontFamily: UI_FONT, fontSize: "10px", fontStyle: "bold", color: "#e6d8ca", resolution: TEXT_RES }).setOrigin(0.5).setDepth(1001)
      : null;
    this.hudMood = this.add.text(891, 28, "SFEER: GEZELLIG", {
      fontFamily: UI_FONT, fontSize: "10.5px", fontStyle: "bold", color: "#d7e6a3", resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1001);

    this.soundToggle = this.add.text(1050, 28, isSoundMuted() ? "GELUID UIT" : "GELUID AAN", {
      fontFamily: UI_FONT, fontSize: "10px", fontStyle: "bold", color: "#fff5e4", backgroundColor: "#261412", padding: { x: 8, y: 6 }, resolution: TEXT_RES
    }).setOrigin(1, 0.5).setDepth(1001).setInteractive({ useHandCursor: true });
    this.soundToggle.on("pointerdown", () => {
      const nextMuted = !isSoundMuted();
      setSoundMuted(nextMuted);
      this.soundToggle.setText(nextMuted ? "GELUID UIT" : "GELUID AAN");
      if (!nextMuted) soundEffects.playPop();
    });
    this.pauseButton = this.add.text(1098, 28, "II", {
      fontFamily: UI_FONT, fontSize: "14px", fontStyle: "bold", color: "#f4c655", backgroundColor: "#261412", padding: { x: 10, y: 5 }, resolution: TEXT_RES
    }).setOrigin(1, 0.5).setDepth(1001).setInteractive({ useHandCursor: true });
    this.pauseButton.on("pointerdown", () => this.togglePause());

    this.orderMatsGraphic = this.add.graphics().setDepth(1002);
    this.orderMatsTitle = this.add.text(18, 60, "BONNEN:", {
      fontFamily: UI_FONT, fontSize: "10px", fontStyle: "bold", color: "#f4c655", resolution: TEXT_RES
    }).setDepth(1002);
    this.puzzleGraphics = this.add.graphics().setDepth(1001);
    this.puzzleTitle = this.add.text(1010, 72, this.isSjaars ? "SJAARS PUZZEL" : "GROUPIE PUZZEL", {
      fontFamily: UI_FONT, fontSize: "10px", fontStyle: "bold", color: "#f4c655", letterSpacing: 1, resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1002);
    this.promptBoxGraphic = this.add.graphics().setDepth(1000);
    this.prompt = this.add.text(560, 678, "", {
      fontFamily: UI_FONT, fontSize: this.playerCount === 2 ? "12px" : "14px",
      fontStyle: "bold", color: "#fff6dc", backgroundColor: "#160f0e", padding: { x: 14, y: 8 }, resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1001);
    this.feedbackBoxGraphic = this.add.graphics().setDepth(1000);
    this.feedbackText = this.add.text(560, 634, "", {
      fontFamily: UI_FONT, fontSize: "13px", fontStyle: "bold", color: "#f5d477", backgroundColor: "#160f0e", padding: { x: 12, y: 6 }, resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1001).setVisible(false);

    this.sprintHudButtons = [];
    if (this.sprintUnlocked) {
      if (this.playerCount === 2) {
        [
          { index: 0, x: 102, keyLabel: "L-SHIFT" },
          { index: 1, x: 1018, keyLabel: "R-SHIFT" }
        ].forEach(({ index, x, keyLabel }) => {
          const btn = this.add.text(x, 678, `P${index + 1} SPRINT [${keyLabel}]`, {
            fontFamily: UI_FONT, fontSize: "10.5px", fontStyle: "bold", color: "#f4c655",
            backgroundColor: "#1b1411", padding: { x: 10, y: 7 }, resolution: TEXT_RES
          }).setOrigin(0.5).setDepth(1002).setInteractive({ useHandCursor: true });
          btn.on("pointerdown", () => {
            if (!this.paused && !this.completed) this.triggerSprint(index);
          });
          this.sprintHudButtons[index] = { btn, keyLabel, prefix: `P${index + 1} ` };
        });
      } else {
        const btn = this.add.text(1018, 678, "SPRINT [SHIFT]", {
          fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold", color: "#f4c655",
          backgroundColor: "#1b1411", padding: { x: 12, y: 7 }, resolution: TEXT_RES
        }).setOrigin(0.5).setDepth(1002).setInteractive({ useHandCursor: true });
        btn.on("pointerdown", () => {
          if (!this.paused && !this.completed) this.triggerSprint(0);
        });
        this.sprintHudButtons[0] = { btn, keyLabel: "SHIFT", prefix: "" };
      }
    }

    this.drawPuzzle();
  }

  syncFloatingBannerFrame(graphic, textObj, borderColor = 0xe84f3b, spotlight = false) {
    if (!graphic) return;
    graphic.clear();
    if (!textObj || !textObj.visible || !textObj.text) return;
    const b = textObj.getBounds();
    if (b.width <= 0 || b.height <= 0) return;
    if (spotlight) {
      const pulse = 0.24 + Math.sin(performance.now() / 110) * 0.12;
      graphic.fillStyle(0xf4c655, pulse);
      graphic.fillRoundedRect(b.x - 8, b.y - 8, b.width + 16, b.height + 16, 12);
    }
    graphic.fillStyle(spotlight ? 0xf4c655 : borderColor, spotlight ? 0.28 : 0.16);
    graphic.fillRoundedRect(b.x - 4, b.y - 4, b.width + 8, b.height + 8, 9);
    graphic.fillStyle(0x160f0e, 0.96);
    graphic.fillRoundedRect(b.x - 1, b.y - 1, b.width + 2, b.height + 2, 7);
    graphic.lineStyle(spotlight ? 2.4 : 1.5, spotlight ? 0xf4c655 : borderColor, 0.96);
    graphic.strokeRoundedRect(b.x - 1, b.y - 1, b.width + 2, b.height + 2, 7);
  }

  formatPuzzleCount(value) {
    const rounded = Math.round(value * 2) / 2;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace(".", ",");
  }

  drawPuzzle() {
    if (this.isPhoneHud) {
      this.syncPhoneHud();
      return;
    }
    const g = this.puzzleGraphics;
    if (!g) return;
    g.clear();
    g.fillStyle(0xe84f3b, 0.14);
    g.fillRoundedRect(912, 57, 196, 122, 10);
    g.fillStyle(0x120d0c, 0.96);
    g.fillRoundedRect(916, 61, 188, 114, 8);
    g.lineStyle(2, 0xe84f3b, 0.92);
    g.strokeRoundedRect(916, 61, 188, 114, 8);
    g.fillStyle(0x1c1513, 0.96);
    g.fillRoundedRect(928, 83, 164, 84, 5);
    g.lineStyle(1, 0x705144, 0.75);
    g.strokeRoundedRect(928, 83, 164, 84, 5);
    for (let i = 0; i < PUZZLE_GOAL; i += 1) {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const { x, y } = this.getPuzzleSlot(i);
      const full = this.pieces >= i + 1;
      const half = !full && this.pieces > i;
      const isRed = (col + row) % 2 === 1;
      const pieceColor = isRed ? 0xd92b24 : 0x16181a;
      if (full) {
        this.drawJigsawPiece(g, x, y, pieceColor, 1, col, row, 0.94);
      } else {
        this.drawJigsawPiece(g, x, y, 0x2b201d, 0.78, col, row, 0.94);
        if (half) this.drawHalfJigsawPiece(g, x, y, pieceColor, col, row, 0.94);
      }
    }
    const pending = this.pendingPieces ? ` (+${this.formatPuzzleCount(this.pendingPieces)})` : "";
    this.hudPieces?.setText(`PUZZEL  ${this.formatPuzzleCount(this.pieces)}${pending} / ${this.level.goal}  ·  SALDO: ${getPuzzleBank()}`);
  }

  dismissSjaarsIntro() {
    this.phoneTutorialMessage = "";
  }

  finishTutorial() {
    this.tutorialActive = false;
    this.phoneTutorialMessage = "";
  }

  getLevelIntroData() {
    if (!this.tutorialEnabled || this.levelIndex > 2) return null;
    const actionKey = this.isPhoneHud ? "BEDIEN" : this.playerCount === 2 ? "Spatie / Enter" : "Spatie";
    const pushKey = this.isPhoneHud ? "DUW" : this.playerCount === 2 ? "E / /" : "E";
    const goal = this.level.goal;
    const whereTips = this.isPhoneHud
      ? "Tips verschijnen tijdens het spelen rechts in het meldingsvak."
      : "Tijdens het spelen zie je onderin steeds wat je volgende stap is.";

    if (this.levelIndex === 0) {
      if (this.isSjaars) {
        return {
          eyebrow: "LEVEL 1 · BASIS & DOEL",
          title: "Pils & praat",
          lines: [
            `Doel: vul de puzzel rechtsboven tot ${goal} stukken — dan is het level gehaald!`,
            `Basis: pak een pilsenerglas, tap pils en zet het op de bar voor je Groupie.`,
            whereTips
          ],
          primaryLabel: "BEGREPEN",
          landingTip: `TIP: Tap pils en zet het klaar voor je Groupie · ${goal} puzzelstukken = level gehaald!`
        };
      }
      return {
        eyebrow: "LEVEL 1 · BASIS & DOEL",
        title: "Pils & praat",
        lines: [
          `Doel: vul de puzzel rechtsboven tot ${goal} stukken — dan is het level gehaald!`,
          `Basis: bestelling opnemen → glas pakken → pils tappen → serveren (${actionKey}).`,
          whereTips
        ],
        primaryLabel: "BEGREPEN",
        landingTip: `TIP: Loop naar een Lid en druk op ${actionKey} · ${goal} puzzelstukken = level gehaald!`
      };
    }

    if (this.levelIndex === 1) {
      if (this.isSjaars) {
        return {
          eyebrow: "LEVEL 2 · HAPPY HOUR TIPS",
          title: "Grote ronden & tempo",
          lines: [
            `Doel: opnieuw ${goal} puzzelstukken halen (te laat of dood bier kost -0,5 stukje).`,
            `Tip 1: Leden bestellen grote ronden — tap vast extra pils klaar op de bar!`,
            `Tip 2: Gooi dood bier op tijd in de afvalbak. ${whereTips}`
          ],
          primaryLabel: "STARTEN",
          landingTip: `TIP: Tap vast extra pils vooruit op de bar · ${goal} puzzelstukken = gehaald!`
        };
      }
      return {
        eyebrow: "LEVEL 2 · HAPPY HOUR TIPS",
        title: "Grote ronden & het bierblad",
        lines: [
          `Doel: opnieuw ${goal} puzzelstukken halen (te laat of dood bier kost -0,5 stukje).`,
          `Tip 1: Leden vragen 3–4 biertjes tegelijk. Pak het bierblad achter de bar!`,
          `Tip 2: Neem eerst meerdere bonnen op voordat je gaat tappen. ${whereTips}`
        ],
        primaryLabel: "STARTEN",
        landingTip: `TIP: Pak het bierblad achter de bar (3–4 pilsjes tegelijk) · ${goal} stukken = gehaald!`
      };
    }

    return {
      eyebrow: "LEVEL 3 · SPECIAALBIER TIPS",
      title: "Vier glazen & drukte aan de bar",
      lines: [
        `Doel: ${goal} puzzelstukken halen. Let op het glas boven het hoofd van elk Lid.`,
        `Tip 1: Elke tap hoort bij zijn eigen glas (pils, blond, weizen of tripel).`,
        `Tip 2: Staat een Lid in de weg voor de bar? Duw opzij met ${pushKey}!`
      ],
      primaryLabel: "STARTEN",
      landingTip: `TIP: Let op het glas boven elk hoofd · duw Leden bij de bar opzij met ${pushKey}!`
    };
  }

  maybeShowLevelIntro() {
    const data = this.getLevelIntroData();
    if (!data) return;
    this.introData = data;
    this.introActive = true;
    this.introClosing = false;
    this.paused = true;

    const cardX = 560;
    const cardY = this.isPhoneHud ? 336 : 332;
    const cardW = this.isPhoneHud ? 580 : 620;
    const cardH = this.isPhoneHud ? 286 : 318;

    this.introShade = this.add.rectangle(560, 360, 1120, 720, 0x0b0807, 0.72)
      .setDepth(1150)
      .setInteractive();

    const container = this.add.container(cardX, cardY).setDepth(1151);
    this.introContainer = container;

    const bg = this.add.graphics();
    bg.fillStyle(0xe84f3b, 0.16);
    bg.fillRoundedRect(-cardW / 2 - 5, -cardH / 2 - 5, cardW + 10, cardH + 10, 14);
    bg.fillStyle(0x160f0e, 0.98);
    bg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 11);
    bg.lineStyle(2, 0xe84f3b, 0.95);
    bg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 11);
    bg.lineStyle(1, 0xf4c655, 0.42);
    bg.strokeRoundedRect(-cardW / 2 + 8, -cardH / 2 + 8, cardW - 16, cardH - 16, 7);
    container.add(bg);

    const eyebrow = this.add.text(0, -cardH / 2 + 34, data.eyebrow, {
      fontFamily: UI_FONT, fontSize: this.isPhoneHud ? "11px" : "12px", fontStyle: "bold",
      color: "#f4c655", letterSpacing: 2, resolution: TEXT_RES
    }).setOrigin(0.5);
    container.add(eyebrow);

    const title = this.add.text(0, -cardH / 2 + 68, data.title, {
      fontFamily: "Georgia, serif", fontSize: this.isPhoneHud ? "25px" : "29px",
      color: "#fff5e4", resolution: TEXT_RES
    }).setOrigin(0.5);
    container.add(title);

    const boxW = cardW - 56;
    const boxY = -cardH / 2 + 98;
    const boxH = this.isPhoneHud ? 108 : 124;
    const listBg = this.add.graphics();
    listBg.fillStyle(0x231715, 0.95);
    listBg.fillRoundedRect(-boxW / 2, boxY, boxW, boxH, 8);
    listBg.lineStyle(1, 0xd6a64c, 0.55);
    listBg.strokeRoundedRect(-boxW / 2, boxY, boxW, boxH, 8);
    container.add(listBg);

    const bodyText = data.lines.map((line) => `• ${line}`).join("\n");
    const body = this.add.text(0, boxY + boxH / 2, bodyText, {
      fontFamily: UI_FONT,
      fontSize: this.isPhoneHud ? "12.5px" : "13.5px",
      fontStyle: "bold",
      color: "#f5eadb",
      align: "center",
      lineSpacing: this.isPhoneHud ? 6 : 8,
      wordWrap: { width: boxW - 36 },
      resolution: TEXT_RES
    }).setOrigin(0.5);
    container.add(body);

    const btnY = cardH / 2 - (this.isPhoneHud ? 40 : 44);
    const skipBtn = this.add.rectangle(-108, btnY, 174, 40, 0x241715)
      .setStrokeStyle(1.4, 0xd6a64c, 0.85)
      .setInteractive({ useHandCursor: true });
    const skipLabel = this.add.text(-108, btnY, "OVERSLAAN", {
      fontFamily: UI_FONT, fontSize: "12px", fontStyle: "bold", color: "#e6d8ca", letterSpacing: 1, resolution: TEXT_RES
    }).setOrigin(0.5);
    skipBtn.on("pointerdown", () => this.dismissLevelIntro(true));

    const startBtn = this.add.rectangle(108, btnY, 196, 40, 0x8e1916)
      .setStrokeStyle(1.8, 0xf4c655)
      .setInteractive({ useHandCursor: true });
    const startLabel = this.add.text(108, btnY, data.primaryLabel, {
      fontFamily: UI_FONT, fontSize: "12.5px", fontStyle: "bold", color: "#fff5df", letterSpacing: 1, resolution: TEXT_RES
    }).setOrigin(0.5);
    startBtn.on("pointerdown", () => this.dismissLevelIntro(false));

    container.add([skipBtn, skipLabel, startBtn, startLabel]);

    if (!this.isPhoneHud) {
      const hintFoot = this.add.text(0, cardH / 2 - 14, "SPATIE / ENTER = DOORGAAN  ·  ESC = OVERSLAAN", {
        fontFamily: UI_FONT, fontSize: "9.5px", fontStyle: "bold", color: "#a8988a", letterSpacing: 0.8, resolution: TEXT_RES
      }).setOrigin(0.5);
      container.add(hintFoot);
    }

    container.setScale(0.94).setAlpha(0);
    this.tweens.add({
      targets: container,
      scale: 1,
      alpha: 1,
      duration: 240,
      ease: "Back.easeOut"
    });
  }

  dismissLevelIntro(skipped = false) {
    if (!this.introActive || this.introClosing) return;
    this.introClosing = true;
    const landingTip = this.introData?.landingTip || this.feedback;

    this.feedback = landingTip;
    this.feedbackTone = "neutral";
    this.feedbackTime = 9.0;
    this.feedbackSpotlightTime = 2.6;

    if (!this.isPhoneHud && this.feedbackText) {
      this.feedbackText.setColor("#ffe6a3");
      this.feedbackText.setText(landingTip);
      this.feedbackText.setVisible(true);
      this.syncFloatingBannerFrame(this.feedbackBoxGraphic, this.feedbackText, 0xf4c655, true);
    } else if (this.isPhoneHud) {
      this.syncPhoneHud(true);
      const chip = this.phoneDom?.feedback;
      if (chip) {
        chip.classList.remove("is-spotlight");
        void chip.offsetWidth;
        chip.classList.add("is-spotlight");
        window.setTimeout(() => chip.classList.remove("is-spotlight"), 2300);
      }
    }

    soundEffects.playPop();

    const targetX = this.isPhoneHud ? 948 : 560;
    const targetY = this.isPhoneHud ? 268 : 634;

    if (this.introShade) {
      this.tweens.add({
        targets: this.introShade,
        alpha: 0,
        duration: 460,
        ease: "Cubic.easeOut"
      });
    }

    if (this.introContainer) {
      this.tweens.add({
        targets: this.introContainer,
        x: targetX,
        y: targetY,
        scaleX: 0.24,
        scaleY: 0.08,
        alpha: 0.12,
        duration: skipped ? 420 : 540,
        ease: "Cubic.easeInOut",
        onComplete: () => {
          this.introShade?.destroy();
          this.introContainer?.destroy();
          this.introShade = null;
          this.introContainer = null;
          this.introActive = false;
          this.introClosing = false;
          this.paused = false;
          if (!this.isPhoneHud && this.feedbackText) {
            this.tweens.killTweensOf(this.feedbackText);
            this.feedbackText.setScale(1.14);
            this.tweens.add({
              targets: this.feedbackText,
              scale: 1,
              duration: 280,
              ease: "Back.easeOut"
            });
          }
        }
      });
    } else {
      this.introActive = false;
      this.introClosing = false;
      this.paused = false;
    }
  }

  drawSelectedOrderHighlight() {
    const g = this.orderSelectionGraphic;
    g.clear();
    const customer = this.selectedOrderCustomer;
    if (!customer?.order || this.elapsed >= this.orderHighlightUntil) return;
    const p = this.project(customer.grid.col, customer.grid.row);
    const pulse = 34 + Math.sin(this.elapsed * 10) * 3;
    g.lineStyle(4, 0xf4c655, 0.95);
    g.strokeCircle(p.x, p.y - 14, pulse);
  }

  getPuzzleEdges(col, row) {
    const rightOf = (c, r) => (c === 4 ? 0 : ((c + r) % 2 === 0 ? 1 : -1));
    const bottomOf = (c, r) => (r === 3 ? 0 : ((c + r) % 2 === 0 ? -1 : 1));
    return {
      top: row === 0 ? 0 : -bottomOf(col, row - 1),
      right: rightOf(col, row),
      bottom: bottomOf(col, row),
      left: col === 0 ? 0 : -rightOf(col - 1, row)
    };
  }

  appendJigsawEdge(points, x0, y0, x1, y1, nx, ny, dir, tabDepth) {
    if (dir === 0) {
      points.push({ x: x1, y: y1 });
      return;
    }
    const dx = x1 - x0;
    const dy = y1 - y0;
    const d = dir * tabDepth;
    const profile = [
      [0.33, 0],
      [0.39, 0.14],
      [0.34, 0.56],
      [0.41, 0.92],
      [0.50, 1.04],
      [0.59, 0.92],
      [0.66, 0.56],
      [0.61, 0.14],
      [0.67, 0],
      [1, 0]
    ];
    profile.forEach(([t, amp]) => {
      points.push({
        x: x0 + dx * t + nx * d * amp,
        y: y0 + dy * t + ny * d * amp
      });
    });
  }

  drawJigsawPiece(g, x, y, color, alpha = 1, col = 0, row = 0, scale = 1) {
    const w = 31 * scale;
    const h = 20 * scale;
    const tabDepth = 5.4 * scale;
    const edges = this.getPuzzleEdges(col, row);
    const hw = w / 2;
    const hh = h / 2;
    const points = [{ x: x - hw, y: y - hh }];
    this.appendJigsawEdge(points, x - hw, y - hh, x + hw, y - hh, 0, -1, edges.top, tabDepth);
    this.appendJigsawEdge(points, x + hw, y - hh, x + hw, y + hh, 1, 0, edges.right, tabDepth);
    this.appendJigsawEdge(points, x + hw, y + hh, x - hw, y + hh, 0, 1, edges.bottom, tabDepth);
    this.appendJigsawEdge(points, x - hw, y + hh, x - hw, y - hh, -1, 0, edges.left, tabDepth);

    g.fillStyle(color, alpha);
    g.fillPoints(points, true);
    if (alpha > 0.85) {
      const isRed = (col + row) % 2 === 1;
      g.fillStyle(isRed ? 0xf25b4f : 0x2e3236, 0.45);
      g.fillEllipse(x - 2 * scale, y - 3 * scale, 12 * scale, 5 * scale);
      g.lineStyle(1.3 * scale, isRed ? 0xf7e7c6 : 0xdfd0b2, 0.95);
    } else {
      g.lineStyle(1 * scale, 0x5f7664, 0.72);
    }
    g.strokePoints(points, true);
  }

  drawHalfJigsawPiece(g, x, y, color, col = 0, row = 0, scale = 1) {
    const w = 31 * scale;
    const h = 20 * scale;
    const hw = w / 2;
    const hh = h / 2;
    const tabDepth = 5.4 * scale;
    const edges = this.getPuzzleEdges(col, row);
    const points = [{ x: x - hw, y: y - hh }];
    this.appendJigsawEdge(points, x - hw, y - hh, x + hw, y - hh, 0, -1, edges.top, tabDepth);
    this.appendJigsawEdge(points, x + hw, y - hh, x + hw, y + hh, 1, 0, edges.right, tabDepth);
    this.appendJigsawEdge(points, x + hw, y + hh, x - hw, y + hh, 0, 1, edges.bottom, tabDepth);
    this.appendJigsawEdge(points, x - hw, y + hh, x - hw, y - hh, -1, 0, edges.left, tabDepth);

    // Clip polygon to x <= center x so exactly the left half of the puzzle piece is filled
    const clipped = [];
    for (let i = 0; i < points.length; i += 1) {
      const curr = points[i];
      const prev = points[(i + points.length - 1) % points.length];
      const currIn = curr.x <= x;
      const prevIn = prev.x <= x;
      if (currIn !== prevIn) {
        const t = (x - prev.x) / (curr.x - prev.x);
        clipped.push({ x, y: prev.y + (curr.y - prev.y) * t });
      }
      if (currIn) clipped.push(curr);
    }
    if (clipped.length >= 3) {
      const isRed = (col + row) % 2 === 1;
      g.fillStyle(color, 1);
      g.fillPoints(clipped, true);
      g.lineStyle(1.3 * scale, isRed ? 0xf7e7c6 : 0xdfd0b2, 0.95);
      g.strokePoints(clipped, true);
      g.lineStyle(1.4 * scale, 0xf4c655, 0.95);
      g.lineBetween(x, y - hh, x, y + hh);
    }
  }

  getPuzzleSlot(index) {
    const col = index % 5;
    const row = Math.floor(index / 5);
    return { x: 936 + col * 29.2 + 14.5, y: 88 + row * 18.8 + 9.4 };
  }

  launchPuzzlePieces(customer, amount) {
    let remaining = Math.round(amount * 2) / 2;
    let launchIdx = 0;
    while (remaining > 0) {
      const step = remaining >= 1 ? 1 : 0.5;
      remaining = Math.round((remaining - step) * 2) / 2;
      const slotIndex = Math.min(PUZZLE_GOAL - 1, Math.floor(this.pieces + this.pendingPieces));
      const col = slotIndex % 5;
      const row = Math.floor(slotIndex / 5);
      const isRed = (col + row) % 2 === 1;
      const destination = this.isPhoneHud ? { x: 1012, y: 155 } : this.getPuzzleSlot(slotIndex);
      const source = { x: customer.character.container.x, y: customer.character.container.y - 48 };
      const token = this.add.graphics().setPosition(source.x, source.y).setDepth(1300);
      if (step < 1) {
        this.drawHalfJigsawPiece(token, 0, 0, isRed ? 0xd92b24 : 0x16181a, col, row, 1.15);
      } else {
        this.drawJigsawPiece(token, 0, 0, isRed ? 0xd92b24 : 0x16181a, 1, col, row, 1.15);
      }
      this.pendingPieces = Math.round((this.pendingPieces + step) * 2) / 2;
      this.tweens.add({
        targets: token,
        x: destination.x,
        y: destination.y,
        scaleX: 0.82,
        scaleY: 0.82,
        rotation: Math.PI * 2,
        alpha: 0.9,
        duration: 700,
        delay: launchIdx * 140,
        ease: "Cubic.easeInOut",
        onComplete: () => {
          token.destroy();
          this.pieces = Math.min(this.level.goal, Math.round((this.pieces + step) * 2) / 2);
          this.pendingPieces = Math.max(0, Math.round((this.pendingPieces - step) * 2) / 2);
          soundEffects.playPuzzlePiece();
          this.drawPuzzle();
          this.checkMemberTips();
          if (this.pieces >= this.level.goal && this.pendingPieces === 0) this.completeLevel();
        }
      });
      launchIdx += 1;
    }
  }

  updatePuzzleFlights() {
    this.drawPuzzle();
  }

  addSolidObstacle(col, row, isCounter = false) {
    const key = `${col},${row}`;
    this.solid.add(key);
    const existing = this.solidObstacles.get(key);
    const counterBox = isCounter || Boolean(existing?.isCounter);
    this.solidObstacles.set(key, {
      col,
      row,
      isCounter: counterBox,
      minCol: col - 0.64,
      maxCol: col + 0.64,
      minRow: row - 0.50,
      maxRow: row + (counterBox ? 0.62 : 0.50)
    });
  }

  getBlocked(col, row) {
    for (const box of this.solidObstacles.values()) {
      if (col > box.minCol && col < box.maxCol && row > box.minRow && row < box.maxRow) {
        return true;
      }
    }
    return false;
  }

  findNearestEdgeCol(fromCol, toCol, row) {
    let best = null;
    for (const box of this.solidObstacles.values()) {
      if (row <= box.minRow || row >= box.maxRow) continue;
      if (toCol > box.minCol && toCol < box.maxCol) {
        const edge = fromCol <= box.minCol ? box.minCol : fromCol >= box.maxCol ? box.maxCol : null;
        if (edge !== null && (best === null || Math.abs(edge - fromCol) < Math.abs(best - fromCol))) best = edge;
      }
    }
    return best;
  }

  findNearestEdgeRow(col, fromRow, toRow) {
    let best = null;
    for (const box of this.solidObstacles.values()) {
      if (col <= box.minCol || col >= box.maxCol) continue;
      if (toRow > box.minRow && toRow < box.maxRow) {
        const edge = fromRow <= box.minRow ? box.minRow : fromRow >= box.maxRow ? box.maxRow : null;
        if (edge !== null && (best === null || Math.abs(edge - fromRow) < Math.abs(best - fromRow))) best = edge;
      }
    }
    return best;
  }

  getCustomerBlocked(col, row, fromCol, fromRow, hitOut = null) {
    const radius = 0.38;
    for (const customer of this.customers) {
      if (!customer.arrived) continue;
      const nextDist = Math.hypot(col - customer.grid.col, row - customer.grid.row);
      if (nextDist < radius) {
        const currentDist = Math.hypot(fromCol - customer.grid.col, fromRow - customer.grid.row);
        if (currentDist < radius && nextDist >= currentDist - 0.001) continue;
        if (hitOut) hitOut.customer = customer;
        return true;
      }
    }
    return false;
  }

  triggerSprint(playerIndex) {
    if (!this.sprintUnlocked) return false;
    const playerState = this.players[playerIndex];
    if (!playerState || playerState.sprintRemaining > 0 || playerState.sprintCooldownRemaining > 0) return false;
    playerState.sprintRemaining = this.sprintDuration;
    playerState.sprintCooldownRemaining = this.sprintCooldown;
    playerState.sprintDustTimer = 0;
    soundEffects.playSprint();
    this.spawnSparkles(playerState.character.container.x, playerState.character.container.y + 8, 5, 0xf4c655);
    return true;
  }

  cancelCustomerCheers(customer) {
    if (!customer.cheersMeeting && !customer.cheersInProgress) return;
    const members = this.activeCheers?.members?.includes(customer)
      ? this.activeCheers.members
      : [customer, customer.cheersPartner].filter(Boolean);
    members.forEach((member) => {
      member.cheersInProgress = false;
      member.cheersMeeting = false;
      member.cheersPartner = null;
      member.cheersSide = null;
      member.walkPath = [];
      member.character.setCheering(false, null);
      member.character.setDirection("front");
      this.refreshBubble(member);
    });
    if (this.activeCheers?.members?.includes(customer)) this.activeCheers = null;
  }

  pushNearbyCustomers(playerIndex) {
    const playerState = this.players[playerIndex];
    if (!playerState || playerState.pushCooldown > 0) return;
    if (playerState.dancing) {
      this.say("Je bent aan het dansen! Laat de dansknop los om te duwen.");
      return;
    }
    playerState.pushCooldown = 0.28;
    const candidates = this.customers
      .filter((customer) => customer.arrived)
      .map((customer) => ({
        customer,
        dist: Math.hypot(customer.grid.col - playerState.grid.col, customer.grid.row - playerState.grid.row)
      }))
      .filter(({ dist }) => dist <= 1.65)
      .sort((a, b) => a.dist - b.dist);
    if (!candidates.length) {
      this.say("Geen Lid dichtbij genoeg om weg te duwen.");
      return;
    }

    const bartenderTiles = this.getBartenderTiles();
    const facingVec = {
      left: { col: -1, row: 0 },
      right: { col: 1, row: 0 },
      back: { col: 0, row: -1 },
      front: { col: 0, row: 1 }
    }[playerState.character.direction] ?? { col: 0, row: 1 };

    const targets = candidates.filter(({ dist }, idx) => idx === 0 || dist <= 1.25).slice(0, 2);
    let movedCount = 0;
    targets.forEach(({ customer }) => {
      const oldPos = this.project(customer.grid.col, customer.grid.row);
      let dx = customer.grid.col - playerState.grid.col;
      let dy = customer.grid.row - playerState.grid.row;
      const len = Math.hypot(dx, dy);
      if (len < 0.08) {
        dx = facingVec.col;
        dy = facingVec.row;
      } else {
        dx /= len;
        dy /= len;
      }

      const startCol = Math.round(customer.grid.col);
      const startRow = Math.round(customer.grid.row);
      const stepOptions = [];
      for (let row = 0; row < GRID.rows; row += 1) {
        for (let col = 0; col < GRID.columns; col += 1) {
          if (col === startCol && row === startRow) continue;
          const stepDist = Math.hypot(col - customer.grid.col, row - customer.grid.row);
          if (stepDist > 2.25) continue;
          const key = `${col},${row}`;
          if (this.getBlocked(col, row) || bartenderTiles.has(key) || this.isCustomerCellOccupied(col, row, customer)) continue;
          const moveX = (col - customer.grid.col) / Math.max(stepDist, 0.01);
          const moveY = (row - customer.grid.row) / Math.max(stepDist, 0.01);
          const alignment = moveX * dx + moveY * dy;
          const awayFromPlayer = Math.hypot(col - playerState.grid.col, row - playerState.grid.row);
          const score = alignment * 2.4 + (awayFromPlayer > 1.1 ? 0.6 : -0.8) - Math.abs(stepDist - 1.1) * 0.65;
          stepOptions.push({ col, row, score });
        }
      }
      stepOptions.sort((a, b) => b.score - a.score);
      const dest = stepOptions.find((opt) => opt.score > -0.2);

      this.cancelCustomerCheers(customer);
      customer.walkPath = [];
      customer.barApproach = false;

      if (dest) {
        customer.grid.col = dest.col;
        customer.grid.row = dest.row;
        const newPos = this.project(dest.col, dest.row);
        this.placeCharacter(customer.character, customer.grid);
        customer.character.container.x = oldPos.x;
        this.tweens.add({
          targets: customer.character.container,
          x: newPos.x,
          duration: 140,
          ease: "Cubic.easeOut"
        });
        movedCount += 1;
      }

      customer.pushedAngryTime = Math.max(customer.pushedAngryTime ?? 0, 5.5);
      customer.angerSpoken = true;
      customer.chatLine = Phaser.Utils.Array.GetRandom(PUSH_ANGER_LINES);
      customer.chatRemaining = 4.2;
      if (customer.order) {
        customer.wait = Math.min(this.level.moodThreshold + 12, customer.wait + 8);
      }
      this.refreshBubble(customer);
      const popPos = this.project(customer.grid.col, customer.grid.row);
      this.spawnSparkles(popPos.x, popPos.y - 26, 4, 0xff8b79);
      this.spawnFloatingText(popPos.x, popPos.y - 62, "HEE!", "#ff8b79");
    });

    this.hasPushedCustomer = true;
    soundEffects.playPush();
    this.say(
      movedCount > 0
        ? "Je hebt een Lid aan de kant geduwd! Pas op, ze worden boos."
        : "Geen ruimte om opzij te duwen, maar het Lid is wel boos!",
      "error"
    );
  }

  setPlayerDancing(playerIndex = 0, active = true) {
    const playerState = this.players[playerIndex];
    if (!playerState || Boolean(playerState.dancing) === Boolean(active)) return;
    playerState.dancing = Boolean(active);
    playerState.danceTimer = 0;
    playerState.dancePhase = 0;
    playerState.danceSparkleTimer = 0;
    playerState.danceNoteTimer = 0;
    playerState.character.setDancing(playerState.dancing, 0);
    if (playerState.dancing) {
      this.hasDanced = true;
      soundEffects.playDance();
      const { x, y } = playerState.character.container;
      this.spawnSparkles(x, y - 30, 6, 0xf4c655);
      this.spawnMusicNote(x, y - 48);
      this.spawnFloatingText(x, y - 50, "DANSEN!", "#f4c655");
    } else {
      playerState.character.container.setRotation(0);
      this.placeCharacter(playerState.character, playerState.grid);
    }
    if (this.isPhoneHud) this.syncPhoneHud(true);
  }

  update(_time, delta) {
    if (this.completed) return;
    const seconds = delta / 1000;
    if (!this.paused) {
      this.elapsed += seconds;
      this.players.forEach((player, index) => {
        player.pushCooldown = Math.max(0, (player.pushCooldown ?? 0) - seconds);
        if ((player.sprintRemaining ?? 0) > 0) {
          player.sprintRemaining = Math.max(0, player.sprintRemaining - seconds);
        } else {
          player.sprintCooldownRemaining = Math.max(0, (player.sprintCooldownRemaining ?? 0) - seconds);
        }
        if (this.sprintUnlocked) {
          const wantsSprint = this.playerCount === 1
            ? (this.shiftJustPressed.left || this.shiftJustPressed.right || this.shiftHeld.left || this.shiftHeld.right)
            : index === 0
              ? (this.shiftJustPressed.left || this.shiftHeld.left)
              : (this.shiftJustPressed.right || this.shiftHeld.right);
          if (wantsSprint) this.triggerSprint(index);
        }
        const wantsDance = index === 0
          ? (Boolean(this.danceKeyP1?.isDown) || this.phoneDanceHeld)
          : Boolean(this.danceKeyP2?.isDown);
        if (wantsDance !== Boolean(player.dancing)) {
          this.setPlayerDancing(index, wantsDance);
        }
        this.activePlayerIndex = index;
        this.updateMovement(seconds, index);
        if (player.dancing) {
          player.danceTimer = (player.danceTimer ?? 0) + seconds;
          player.danceSparkleTimer = (player.danceSparkleTimer ?? 0) + seconds;
          player.danceNoteTimer = (player.danceNoteTimer ?? 0) + seconds;
          if (player.danceTimer >= 0.2) {
            player.danceTimer = 0;
            player.dancePhase = (player.dancePhase + 1) % 2;
            player.character.setDancing(true, player.dancePhase);
          }
          this.placeCharacter(player.character, player.grid);
          const groove = Math.sin(this.elapsed * 14 + index);
          player.character.container.y -= Math.abs(groove) * 3.8;
          player.character.container.setRotation(Math.sin(this.elapsed * 9 + index) * 0.08);
          player.character.container.setDepth(500 + player.character.container.y);
          if (player.danceSparkleTimer >= 0.45) {
            player.danceSparkleTimer = 0;
            this.spawnSparkles(player.character.container.x, player.character.container.y - 34, 2, 0xf4c655);
          }
          if (player.danceNoteTimer >= 0.56) {
            player.danceNoteTimer = 0;
            this.spawnMusicNote(player.character.container.x, player.character.container.y - 46);
          }
        }
      });
      this.shiftJustPressed.left = false;
      this.shiftJustPressed.right = false;
      this.updateTrayFreshness(seconds);
      this.updateBarFreshness(seconds);
      this.updateOrders(seconds);
      this.checkMemberTips();
      if (this.isSjaars) this.updateAiGroupies(seconds);
      this.players.forEach((_player, index) => {
        this.activePlayerIndex = index;
        this.updatePour(seconds);
      });
      this.updateWorldDepths();
      this.updateCheers(seconds);
      this.updateFryer(seconds);
      this.updateEffects(seconds);
      this.updatePuzzleFlights();
      this.updateHud(seconds);
      this.players.forEach((_player, index) => {
        this.activePlayerIndex = index;
        if (Phaser.Input.Keyboard.JustDown(index === 0 ? this.spaceKey : this.enterKey)) this.interact();
        if (Phaser.Input.Keyboard.JustDown(index === 0 ? this.pushKeyP1 : this.pushKeyP2)) this.pushNearbyCustomers(index);
        this.drawHeldItem();
      });
    }
    this.activePlayerIndex = 0;
    this.updatePrompt();
  }

  updateMovement(seconds, playerIndex) {
    const playerState = this.players[playerIndex];
    const useWasd = playerIndex === 0;
    const useCursors = this.playerCount === 1 || playerIndex === 1;
    let screenX = playerIndex === 0 ? this.virtualStick.x : 0;
    let screenY = playerIndex === 0 ? this.virtualStick.y : 0;
    if ((useWasd && this.keys.A.isDown) || (useCursors && this.cursors.left.isDown)
      || (playerIndex === 0 && this.virtualMove.left)) screenX -= 1;
    if ((useWasd && this.keys.D.isDown) || (useCursors && this.cursors.right.isDown)
      || (playerIndex === 0 && this.virtualMove.right)) screenX += 1;
    if ((useWasd && this.keys.W.isDown) || (useCursors && this.cursors.up.isDown)
      || (playerIndex === 0 && this.virtualMove.up)) screenY -= 1;
    if ((useWasd && this.keys.S.isDown) || (useCursors && this.cursors.down.isDown)
      || (playerIndex === 0 && this.virtualMove.down)) screenY += 1;
    let dc = screenX;
    let dr = screenY;
    if (!dc && !dr) return;
    const magnitude = Math.hypot(dc, dr);
    const speedMult = playerState.sprintRemaining > 0 ? this.sprintMultiplier : 1;
    dc = dc / magnitude * this.moveSpeed * speedMult * seconds;
    dr = dr / magnitude * this.moveSpeed * speedMult * seconds;
    const nextCol = Phaser.Math.Clamp(this.playerGrid.col + dc, -0.08, GRID.columns - 0.92);
    const nextRow = Phaser.Math.Clamp(this.playerGrid.row + dr, 0.15, GRID.rows - 0.62);
    const hitOut = { customer: null };
    if (!this.getBlocked(nextCol, this.playerGrid.row) && !this.getCustomerBlocked(nextCol, this.playerGrid.row, this.playerGrid.col, this.playerGrid.row, hitOut)) {
      this.playerGrid.col = nextCol;
    } else if (dc !== 0) {
      const snappedCol = this.findNearestEdgeCol(this.playerGrid.col, nextCol, this.playerGrid.row);
      if (snappedCol !== null && !this.getBlocked(snappedCol, this.playerGrid.row)
        && !this.getCustomerBlocked(snappedCol, this.playerGrid.row, this.playerGrid.col, this.playerGrid.row)) {
        this.playerGrid.col = snappedCol;
      }
    }
    if (!this.getBlocked(this.playerGrid.col, nextRow) && !this.getCustomerBlocked(this.playerGrid.col, nextRow, this.playerGrid.col, this.playerGrid.row, hitOut)) {
      this.playerGrid.row = nextRow;
    } else if (dr !== 0) {
      const snappedRow = this.findNearestEdgeRow(this.playerGrid.col, this.playerGrid.row, nextRow);
      if (snappedRow !== null && !this.getBlocked(this.playerGrid.col, snappedRow)
        && !this.getCustomerBlocked(this.playerGrid.col, snappedRow, this.playerGrid.col, this.playerGrid.row)) {
        this.playerGrid.row = snappedRow;
      }
    }
    if (hitOut.customer) {
      if (this.lastBumpedCustomer === hitOut.customer) this.bumpedCustomerCount += 1;
      else {
        this.lastBumpedCustomer = hitOut.customer;
        this.bumpedCustomerCount = 1;
      }
      if (this.bumpedCustomerCount >= 8 && !this.hasPushedCustomer && this.tutorialEnabled && !this.reactiveTipsShown.bumpPush) {
        this.reactiveTipsShown.bumpPush = true;
        const pushHint = this.isPhoneHud ? "DUW" : this.playerCount === 2 ? "E (P1) of / (P2)" : "E";
        this.showMemberTip(`Sta ik in de weg? Druk op ${pushHint} om me opzij te zetten — pas op, ik word wel boos!`, hitOut.customer);
      }
    } else if (this.bumpedCustomerCount > 0) {
      this.bumpedCustomerCount = Math.max(0, this.bumpedCustomerCount - 1);
    }
    if (Math.abs(screenX) > Math.abs(screenY)) this.player.setDirection(screenX < 0 ? "left" : "right");
    else this.player.setDirection(screenY < 0 ? "back" : "front");
    this.placeCharacter(this.player, this.playerGrid);
    this.player.container.y += Math.sin(this.elapsed * (playerState.sprintRemaining > 0 ? 26 : 16)) * 1.4;
    this.player.container.setDepth(500 + this.player.container.y);
    if (playerState.sprintRemaining > 0) {
      playerState.sprintDustTimer = (playerState.sprintDustTimer ?? 0) + seconds;
      if (playerState.sprintDustTimer >= 0.07) {
        playerState.sprintDustTimer = 0;
        this.spawnParticle(
          this.player.container.x + Phaser.Math.FloatBetween(-7, 7),
          this.player.container.y + 8,
          -screenX * 16,
          -screenY * 10 - 6,
          0xf4c655,
          2.6,
          0.26
        );
      }
    }
  }

  updateWorldDepths() {
    this.players.forEach((player) => {
      player.character.container.setDepth(500 + player.character.container.y);
    });
    (this.aiGroupies ?? []).forEach((ai) => {
      const depth = 500 + ai.character.container.y;
      ai.character.container.setDepth(depth);
      ai.heldGraphic.setDepth(depth + 1);
      ai.label.setDepth(depth + 2);
      ai.bubble?.setDepth(depth + 3);
    });
    this.customers.forEach((customer) => {
      if (!customer.arrived && !customer.arriving) return;
      const depth = 500 + customer.character.container.y;
      customer.character.container.setDepth(depth);
      customer.idLabel.setDepth(depth + 1);
      customer.drinkGraphic.setDepth(depth + 1);
    });
  }

  triggerSmallExplosion(x, y) {
    soundEffects.playExplosion();
    this.cameras.main?.shake(210, 0.0085);
    const ring = this.add.graphics().setPosition(x, y).setDepth(1150);
    ring.lineStyle(4, 0xff9f43, 0.95);
    ring.strokeCircle(0, 0, 10);
    ring.fillStyle(0xe84f3b, 0.55);
    ring.fillCircle(0, 0, 8);
    this.tweens.add({
      targets: ring,
      scaleX: 4.2,
      scaleY: 4.2,
      alpha: 0,
      duration: 360,
      ease: "Cubic.easeOut",
      onComplete: () => ring.destroy()
    });
    const blastColors = [0xe84f3b, 0xff9f43, 0xf4c655, 0x3b2a22];
    for (let i = 0; i < 16; i += 1) {
      const angle = (Math.PI * 2 * i) / 16 + Phaser.Math.FloatBetween(-0.2, 0.2);
      const speed = Phaser.Math.FloatBetween(45, 130);
      this.spawnParticle(
        x + Phaser.Math.FloatBetween(-5, 5),
        y + Phaser.Math.FloatBetween(-5, 5),
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 22,
        blastColors[i % blastColors.length],
        Phaser.Math.FloatBetween(3.2, 5.8),
        Phaser.Math.FloatBetween(0.35, 0.65)
      );
    }
  }

  applyHalfPiecePenalty(x, y, reason = "spoil", targetCustomer = null) {
    if (this.completed) return;
    if (reason === "late") this.latePenaltiesCount += 1;
    else this.spoiledBeersCount += 1;

    this.pieces = Math.max(0, Math.round((this.pieces - 0.5) * 2) / 2);
    this.triggerSmallExplosion(x, y);
    this.spawnFloatingText(x, y - 24, "-0,5 PUZZELSTUKJE!", "#ff7866");
    this.drawPuzzle();

    if (!this.firstConsequenceExplained) {
      this.firstConsequenceExplained = true;
      const arrived = this.customers.filter((c) => c.arrived);
      let speaker = targetCustomer;
      if (!speaker && arrived.length) {
        speaker = arrived
          .map((c) => ({
            c,
            d: Math.hypot(c.character.container.x - x, c.character.container.y - y)
          }))
          .sort((a, b) => a.d - b.d)[0].c;
      }
      if (speaker) {
        speaker.chatLine = reason === "late"
          ? "Te laat! Dat kost -0,5 puzzelstukje — werk lopende bonnen sneller weg!"
          : "Dood bier! Dat kost -0,5 puzzelstukje — gooi oude glazen op tijd in de afvalbak!";
        speaker.chatRemaining = 6.2;
        speaker.isPenaltyChat = true;
        speaker.isTipChat = false;
        this.activeTipUntil = Math.max(this.activeTipUntil, this.elapsed + 5.8);
        this.refreshBubble(speaker);
      }
    }
  }

  showMemberTip(text, preferredCustomer = null, forceShow = false) {
    if (!forceShow && !this.tutorialEnabled) return false;
    const arrived = this.customers.filter((c) => c.arrived);
    if (!arrived.length) return false;
    const speaker = preferredCustomer
      ?? arrived.find((c) => !c.isPenaltyChat && c.chatRemaining <= 0 && (!c.order || c.wait < this.level.angerThreshold * 0.7))
      ?? arrived.find((c) => c.chatRemaining <= 0)
      ?? arrived[0];
    if (!speaker) return false;
    speaker.chatLine = text;
    speaker.chatRemaining = 6.4;
    speaker.isTipChat = true;
    speaker.isPenaltyChat = false;
    this.activeTipUntil = this.elapsed + 6.8;
    soundEffects.playPop();
    this.spawnSparkles(speaker.character.container.x, speaker.character.container.y - 54, 5, 0xf4c655);
    this.refreshBubble(speaker);
    return true;
  }

  startBarBlockade() {
    if (this.barBlockadeStarted) return;
    const arrived = this.customers.filter((c) => c.arrived && !c.cheersMeeting && !c.cheersInProgress && !c.barApproach);
    if (arrived.length < 2) return;
    this.barBlockadeStarted = true;
    const bartenderTiles = this.getBartenderTiles();
    const counters = this.layout.counters.length ? this.layout.counters : this.stations;
    const spotMap = new Map();
    counters.forEach(({ col, row }) => {
      [[0, 1], [1, 0], [-1, 0]].forEach(([dc, dr]) => {
        const nextCol = col + dc;
        const nextRow = row + dr;
        const key = `${nextCol},${nextRow}`;
        if (nextCol < 0 || nextCol >= GRID.columns || nextRow < 0 || nextRow >= GRID.rows) return;
        if (this.getBlocked(nextCol, nextRow) || bartenderTiles.has(key) || spotMap.has(key)) return;
        spotMap.set(key, { col: nextCol, row: nextRow, frontScore: dr === 1 ? 0 : 1 });
      });
    });
    const barSpots = [...spotMap.values()].sort((a, b) =>
      a.frontScore - b.frontScore || Math.abs(a.col - 6.5) - Math.abs(b.col - 6.5)
    );
    const movers = [];
    for (const spot of barSpots) {
      if (movers.length >= 2) break;
      if (this.isCustomerCellOccupied(spot.col, spot.row, null)) continue;
      const candidate = arrived
        .filter((c) => !movers.includes(c))
        .sort((a, b) => (Math.abs(a.grid.col - spot.col) + Math.abs(a.grid.row - spot.row))
          - (Math.abs(b.grid.col - spot.col) + Math.abs(b.grid.row - spot.row)))[0];
      if (!candidate) continue;
      const path = this.findCustomerPath({ col: Math.round(candidate.grid.col), row: Math.round(candidate.grid.row) }, spot, candidate);
      if (path.length) {
        candidate.walkPath = path;
        movers.push(candidate);
      }
    }
    if (movers.length && this.tutorialEnabled && !this.reactiveTipsShown.barBlockade && !this.hasPushedCustomer) {
      this.reactiveTipsShown.barBlockade = true;
      const pushHint = this.isPhoneHud ? "DUW" : this.playerCount === 2 ? "E (P1) of / (P2)" : "E";
      this.time.delayedCall(1500, () => {
        if (!this.completed && !this.hasPushedCustomer) {
          this.showMemberTip(`Krap hier voor de bar... Duw me opzij met ${pushHint} als ik in de weg sta!`, movers[0]);
        }
      });
    }
  }

  checkMemberTips() {
    if (this.paused || this.completed || this.elapsed < this.activeTipUntil) return;
    if (this.levelIndex === 3 && this.baseLevel.customers === 1 && !this.hasUsedPhone && this.customers.length <= 2
      && !this.phoneRemindShown && this.elapsed >= 22) {
      this.phoneRemindShown = true;
      if (this.showMemberTip("Best rustig zo in m'n eentje... Bel wat Leden op via de telefoon op de bar!", this.customers[0], true)) {
        return;
      }
    }
    if (!this.tutorialEnabled) return;

    const arrived = this.customers.filter((c) => c.arrived);
    const unaccepted = arrived.filter((c) => c.order && !c.accepted);
    const accepted = arrived.filter((c) => c.order && c.accepted);

    if (this.levelIndex === 0 && this.pieces >= 4 && !this.hasAcceptedMultipleSimultaneous
      && !this.reactiveTipsShown.multiOrder && unaccepted.length >= 2) {
      this.reactiveTipsShown.multiOrder = true;
      if (this.showMemberTip("Je hoeft niet één voor één te lopen — neem al onze bonnen tegelijk op!", unaccepted[0])) return;
    }

    if (!this.hasUsedTray && !this.isSjaars && !this.reactiveTipsShown.tray) {
      const largeOrderCustomer = accepted.find((c) => c.order.items.filter((i) => PRODUCTS[i.productId].kind === "drink").length >= 3);
      if (this.levelIndex === 1 && largeOrderCustomer) {
        this.reactiveTipsShown.tray = true;
        if (this.showMemberTip("3–4 biertjes met één hand lopen? Pak het bierblad achter de bar!", largeOrderCustomer)) return;
      }
      if (this.levelIndex === 0 && this.pieces >= 10) {
        this.reactiveTipsShown.tray = true;
        if (this.showMemberTip(`Tip: Pak het bierblad achter de bar! Daar passen tot ${this.trayCapacity} biertjes tegelijk op.`)) return;
      }
    }

    if (!this.hasDanced && !this.reactiveTipsShown.dance) {
      const dancer = arrived.find((c) => c.dancing);
      if (dancer) {
        this.reactiveTipsShown.dance = true;
        const danceHint = this.isPhoneHud ? "DANS" : this.playerCount === 2 ? "Q (P1) of . (P2)" : "Q";
        if (this.showMemberTip(`Lekker nummertje! Houd ${danceHint} ingedrukt en dans mee!`, dancer)) return;
      }
    }

    if (!this.hasSelectedOrderMat && !this.reactiveTipsShown.orderMat && accepted.length >= 3) {
      this.reactiveTipsShown.orderMat = true;
      const matTip = this.isPhoneHud
        ? "Zoek je mij? Tik links op mijn bon om me op te lichten!"
        : "Zoek je mij? Klik bovenin op mijn bon om me op te lichten!";
      if (this.showMemberTip(matTip, accepted[0])) return;
    }

    if (this.levelIndex === 4 && this.isSjaars && !this.reactiveTipsShown.snacksIntro && this.elapsed >= 2.5) {
      const snackCustomer = arrived.find((c) => c.order?.items?.some((i) => PRODUCTS[i.productId].kind === "snack"));
      if (snackCustomer) {
        this.reactiveTipsShown.snacksIntro = true;
        this.showMemberTip("Trek in een frikandel! Pak bij Snackbak, bak 10s in de frituur en leg op een bordje!", snackCustomer);
      }
    }
  }

  updateTrayFreshness(seconds) {
    let newlySpoiled = false;
    const spoiledPositions = [];
    if (this.isSjaars) {
      const aiSpoil = this.groupieStats?.spoilSeconds ?? 20;
      (this.aiGroupies ?? []).forEach((ai) => {
        let aiChanged = false;
        ai.trayItems.forEach((item) => {
          if (item.stale) return;
          item.age = (item.age ?? 0) + seconds;
          if (item.age >= aiSpoil) {
            item.stale = true;
            aiChanged = true;
            newlySpoiled = true;
            spoiledPositions.push({ x: ai.character.container.x, y: ai.character.container.y - 28 });
          }
        });
        if (aiChanged || ai.trayItems.length) this.drawAiGroupieVisuals(ai);
      });
    } else {
      let changed = false;
      const trayPos = this.trayOwnerIndex !== null && this.players[this.trayOwnerIndex]
        ? {
          x: this.players[this.trayOwnerIndex].character.container.x,
          y: this.players[this.trayOwnerIndex].character.container.y - 28
        }
        : (this.trayStationPosition ?? { x: 560, y: 260 });
      this.trayItems.forEach((item) => {
        if (item.stale) return;
        item.age = (item.age ?? 0) + seconds;
        if (item.age >= this.spoilSeconds) {
          item.stale = true;
          changed = true;
          newlySpoiled = true;
          spoiledPositions.push({ ...trayPos });
        }
      });
      if (changed || this.trayItems.length) this.updateTrayVisuals();
    }
    spoiledPositions.forEach((pos) => this.applyHalfPiecePenalty(pos.x, pos.y, "spoil"));
    if (newlySpoiled) {
      soundEffects.playError();
      this.say(
        this.isSjaars
          ? "Er is een biertje op het Groupie-blad bedorven (-0,5 puzzelstukje)!"
          : "Er is een biertje op het blad bedorven (-0,5 puzzelstukje)! Gooi het in de prullenbak.",
        "error"
      );
    }
  }

  updateBarFreshness(seconds) {
    let visualChanged = false;
    let handSpoiledProduct = null;
    const spoiledPositions = [];
    this.barStocks.forEach((stock) => {
      const item = stock.item;
      if (!item || item.kind !== "drink" || item.stale) return;
      item.age = (item.age ?? 0) + seconds;
      if (item.age >= this.spoilSeconds) {
        item.stale = true;
        visualChanged = true;
        spoiledPositions.push({ x: stock.position.x, y: stock.position.y - 18 });
      }
    });
    this.players.forEach((player) => {
      player.handItems.forEach((item) => {
        if (!item || item.kind !== "drink" || item.stale) return;
        item.age = (item.age ?? 0) + seconds;
        if (item.age >= this.spoilSeconds) {
          item.stale = true;
          handSpoiledProduct = item.productId;
          spoiledPositions.push({ x: player.character.container.x, y: player.character.container.y - 24 });
        }
      });
    });
    if (visualChanged || this.barStocks.some((stock) => stock.item?.kind === "drink")) this.updateBarStockVisuals();
    spoiledPositions.forEach((pos) => this.applyHalfPiecePenalty(pos.x, pos.y, "spoil"));
    if (handSpoiledProduct) {
      soundEffects.playError();
      this.say(`${PRODUCTS[handSpoiledProduct].name} is dood (-0,5 puzzelstukje)! Gooi het in de prullenbak.`, "error");
    } else if (spoiledPositions.length) {
      soundEffects.playError();
      this.say("Een biertje op de bar is dood (-0,5 puzzelstukje)! Gooi het in de prullenbak.", "error");
    }
  }

  updateCustomerDance(customer, seconds, shouldDance) {
    const base = this.project(customer.grid.col, customer.grid.row);
    if (shouldDance) {
      customer.danceTimer = (customer.danceTimer ?? 0) + seconds;
      customer.danceNoteTimer = (customer.danceNoteTimer ?? 0) + seconds;
      if (customer.danceTimer >= 0.2) {
        customer.danceTimer = 0;
        customer.dancePhase = (customer.dancePhase + 1) % 2;
        customer.character.setDancing(true, customer.dancePhase);
      }
      const groove = Math.sin(this.elapsed * 14 + customer.index);
      customer.character.container.y = base.y - Math.abs(groove) * 3.8;
      customer.character.container.setRotation(Math.sin(this.elapsed * 9 + customer.index) * 0.08);
      customer.character.container.setDepth(500 + customer.character.container.y);
      if (customer.danceNoteTimer >= 0.68) {
        customer.danceNoteTimer = 0;
        this.spawnMusicNote(customer.character.container.x, customer.character.container.y - 46);
      }
    } else {
      customer.character.setDancing(false, 0);
      customer.character.container.y = base.y + Math.sin(this.elapsed * 3 + customer.index) * 1.2;
      customer.character.container.setRotation(0);
      customer.character.container.setDepth(500 + customer.character.container.y);
    }
  }

  updateOrders(seconds) {
    if (this.levelIndex === 2 && this.baseLevel.theme === "speciaalbier" && !this.barBlockadeStarted && this.elapsed >= 1.6) {
      this.startBarBlockade();
    }
    const anyPlayerDancing = this.players.some((p) => p.dancing);
    this.customers.forEach((customer) => {
      if (!customer.arrived) return;
      customer.pushedAngryTime = Math.max(0, (customer.pushedAngryTime ?? 0) - seconds);
      this.updateMemberDrink(customer, seconds);
      this.updateCustomerChatter(customer, seconds);
      if (!customer.order) {
        if (customer.cheersMeeting) {
          customer.character.setDancing(false, 0);
          customer.character.container.setRotation(0);
          if (customer.walkPath.length) {
            this.moveCustomerAlongPath(customer, seconds);
          } else if (customer.cheersInProgress) {
            const base = this.project(customer.grid.col, customer.grid.row);
            customer.character.container.y = base.y + Math.abs(Math.sin(this.elapsed * 14)) * -5;
            customer.character.container.setDepth(500 + customer.character.container.y);
          }
          this.refreshBubble(customer);
          return;
        }
        if (customer.currentDrink || customer.drinkQueue.length) {
          this.updateCustomerDance(customer, seconds, Boolean(customer.dancing || anyPlayerDancing));
          this.refreshBubble(customer);
          return;
        }
        if (customer.barApproach) {
          customer.character.setDancing(false, 0);
          customer.character.container.setRotation(0);
          this.moveCustomerAlongPath(customer, seconds);
          if (!customer.walkPath.length) {
            customer.barApproach = false;
            customer.orderAtBar = true;
            customer.order = this.makeOrder();
            customer.penaltyApplied = false;
            customer.nextOrderIn = 0;
          }
          this.refreshBubble(customer);
          return;
        }
        customer.wanderCooldown -= seconds;
        if (customer.wanderCooldown <= 0) {
          customer.wanderCooldown = Phaser.Math.FloatBetween(14, 28);
          if (Phaser.Math.Between(0, 2) === 0 && !anyPlayerDancing) this.startCustomerWander(customer);
        }
        if (customer.walkPath.length) {
          customer.character.setDancing(false, 0);
          customer.character.container.setRotation(0);
          this.moveCustomerAlongPath(customer, seconds);
        } else {
          this.updateCustomerDance(customer, seconds, Boolean(customer.dancing || anyPlayerDancing));
        }
        const activeOrders = this.customers.filter((member) => member.arrived && member.order).length;
        const extraCustomers = Math.max(0, this.customers.length - this.level.customers);
        const effectiveMaxActiveOrders = Math.min(14, this.level.maxActiveOrders + Math.floor((extraCustomers + 1) / 2));
        if (activeOrders >= effectiveMaxActiveOrders) {
          this.refreshBubble(customer);
          return;
        }
        customer.nextOrderIn -= seconds;
        if (customer.nextOrderIn <= 0) {
          if (Phaser.Math.Between(1, 100) <= 8 && this.startBarOrder(customer)) {
            this.refreshBubble(customer);
            return;
          }
          customer.order = this.makeOrder();
          customer.accepted = false;
          customer.wait = 0;
          customer.angerSpoken = false;
          customer.penaltyApplied = false;
          customer.orderAtBar = false;
          customer.walkPath = [];
          this.refreshBubble(customer);
        }
        this.refreshBubble(customer);
        return;
      }
      customer.wait += seconds;
      if (customer.wait >= this.level.angerThreshold) {
        if (!customer.penaltyApplied) {
          customer.penaltyApplied = true;
          this.applyHalfPiecePenalty(customer.character.container.x, customer.character.container.y - 28, "late", customer);
        }
        if (!customer.angerSpoken) {
          customer.angerSpoken = true;
          if (!customer.isPenaltyChat) {
            customer.chatLine = customer.angryLine;
            customer.chatRemaining = 4;
          }
        }
      }
      this.updateCustomerDance(customer, seconds, Boolean(customer.dancing));
      this.refreshBubble(customer);
    });
  }

  updateCustomerChatter(customer, seconds) {
    customer.chatRemaining = Math.max(0, customer.chatRemaining - seconds);
    if (customer.chatRemaining <= 0) {
      customer.isTipChat = false;
      customer.isPenaltyChat = false;
    }
    if (customer.order || customer.currentDrink || customer.chatRemaining > 0) return;
    customer.chatCooldown -= seconds;
    if (customer.chatCooldown > 0) return;
    customer.chatCooldown = Phaser.Math.FloatBetween(16, 28);
    const nearby = this.customers.some((other) => other !== customer && other.arrived && !other.order
      && Math.abs(other.grid.col - customer.grid.col) + Math.abs(other.grid.row - customer.grid.row) < 3.2);
    if (nearby && Phaser.Math.Between(1, 100) <= 30) {
      customer.chatLine = Phaser.Utils.Array.GetRandom(CHAT_LINES);
      customer.chatRemaining = 2.8;
      customer.isTipChat = false;
      customer.isPenaltyChat = false;
    }
  }

  startBarOrder(customer) {
    const start = { col: Math.round(customer.grid.col), row: Math.round(customer.grid.row) };
    const bartenderTiles = this.getBartenderTiles();
    const candidateMap = new Map();
    const counters = this.layout.counters.length ? this.layout.counters : this.stations;
    counters.forEach(({ col, row }) => {
      [[0, 1], [1, 0], [-1, 0], [0, -1]].forEach(([dc, dr]) => {
        const nextCol = col + dc;
        const nextRow = row + dr;
        const key = `${nextCol},${nextRow}`;
        if (nextCol < 0 || nextCol >= GRID.columns || nextRow < 0 || nextRow >= GRID.rows) return;
        if (this.getBlocked(nextCol, nextRow) || bartenderTiles.has(key) || candidateMap.has(key)) return;
        candidateMap.set(key, { col: nextCol, row: nextRow });
      });
    });
    const barSpots = [...candidateMap.values()];
    const destination = barSpots.sort((a, b) =>
      Math.abs(a.col - start.col) + Math.abs(a.row - start.row) - Math.abs(b.col - start.col) - Math.abs(b.row - start.row)
    ).find((spot) => !this.isCustomerCellOccupied(spot.col, spot.row, customer));
    if (!destination) return false;
    const path = this.findCustomerPath(start, destination, customer);
    if (!path.length) return false;
    customer.walkPath = path;
    customer.barApproach = true;
    customer.nextOrderIn = Phaser.Math.FloatBetween(10, 18);
    return true;
  }

  startCustomerWander(customer) {
    const start = { col: Math.round(customer.grid.col), row: Math.round(customer.grid.row) };
    const bartenderTiles = this.getBartenderTiles();
    const destinations = [];
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.columns; col += 1) {
        if (!this.getBlocked(col, row) && !bartenderTiles.has(`${col},${row}`) && !this.isCustomerCellOccupied(col, row, customer)
          && (col !== start.col || row !== start.row)) destinations.push({ col, row });
      }
    }
    Phaser.Utils.Array.Shuffle(destinations);
    for (const destination of destinations) {
      const path = this.findCustomerPath(start, destination, customer);
      if (path.length > 1 && path.length < 7) {
        customer.walkPath = path;
        return;
      }
    }
  }

  findCustomerPath(start, destination, movingCustomer = null) {
    const keyOf = (point) => `${point.col},${point.row}`;
    const startKey = keyOf(start);
    const destinationKey = keyOf(destination);
    const bartenderTiles = this.getBartenderTiles();
    if (bartenderTiles.has(destinationKey)) return [];
    const queue = [start];
    const previous = new Map([[startKey, null]]);
    for (let index = 0; index < queue.length; index += 1) {
      const current = queue[index];
      if (keyOf(current) === destinationKey) break;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const next = { col: current.col + dc, row: current.row + dr };
        const key = keyOf(next);
        if (next.col < 0 || next.col >= GRID.columns || next.row < 0 || next.row >= GRID.rows) continue;
        if (this.getBlocked(next.col, next.row) || (key !== startKey && bartenderTiles.has(key))
          || this.isCustomerCellOccupied(next.col, next.row, movingCustomer) || previous.has(key)) continue;
        previous.set(key, keyOf(current));
        queue.push(next);
      }
    }
    if (!previous.has(destinationKey)) return [];
    const path = [];
    let key = destinationKey;
    while (key !== startKey) {
      const [col, row] = key.split(",").map(Number);
      path.unshift({ col, row });
      key = previous.get(key);
    }
    return path;
  }

  isCustomerCellOccupied(col, row, exceptCustomer) {
    return this.customers.some((customer) => {
      if (customer === exceptCustomer || !customer.arrived) return false;
      const current = Math.round(customer.grid.col) === col && Math.round(customer.grid.row) === row;
      const destination = customer.walkPath.at(-1);
      return current || (destination?.col === col && destination?.row === row);
    });
  }

  moveCustomerAlongPath(customer, seconds) {
    const target = customer.walkPath[0];
    if (this.isCustomerCellOccupied(target.col, target.row, customer)) return;
    const dc = target.col - customer.grid.col;
    const dr = target.row - customer.grid.row;
    if (Math.abs(dc) > Math.abs(dr) && Math.abs(dc) > 0.05) {
      customer.character.setDirection(dc < 0 ? "left" : "right");
    } else if (Math.abs(dr) > 0.05) {
      customer.character.setDirection(dr < 0 ? "back" : "front");
    }
    const distance = Math.hypot(dc, dr);
    const step = (customer.cheersMeeting ? 1.85 : 1.25) * seconds;
    if (distance <= step) {
      customer.grid.col = target.col;
      customer.grid.row = target.row;
      customer.walkPath.shift();
    } else {
      customer.grid.col += dc / distance * step;
      customer.grid.row += dr / distance * step;
    }
    const point = this.project(customer.grid.col, customer.grid.row);
    customer.character.container.setPosition(point.x, point.y);
    customer.character.container.setDepth(500 + point.y);
  }

  updateMemberDrink(customer, seconds) {
    if (!customer.currentDrink && customer.drinkQueue.length) {
      customer.currentDrink = customer.drinkQueue.shift();
    }
    if (customer.currentDrink) {
      if (customer.cheersInProgress) {
        customer.cheersElapsed += seconds;
        const chugProgress = Math.max(0, (customer.cheersElapsed - 0.55) / 2.25);
        customer.currentDrink.fill = Math.max(0, 1 - chugProgress);
      } else if (!customer.cheersMeeting) {
        customer.currentDrink.elapsed += seconds;
        customer.currentDrink.fill = Math.max(0, 1 - customer.currentDrink.elapsed / customer.currentDrink.duration);
      }
      if (customer.currentDrink.fill <= 0 && !customer.cheersInProgress) {
        customer.currentDrink = null;
      }
    }
    const g = customer.drinkGraphic;
    g.clear();
    if (!customer.currentDrink) return;
    let x = customer.character.container.x + 17;
    let y = customer.character.container.y - 18;
    let scale = 0.9;
    if (customer.cheersInProgress) {
      const lift = Math.min(1, customer.cheersElapsed / 0.45);
      const toastPulse = Math.sin(customer.cheersElapsed * 10) * 2;
      const sideSign = customer.cheersSide === "right" ? -1 : 1;
      x = customer.character.container.x + sideSign * (17 + lift * 8);
      y = customer.character.container.y - 18 - lift * 31 + toastPulse;
      scale = 1.05;
    }
    this.drawGlass(g, x, y, customer.currentDrink.productId, customer.currentDrink.fill, scale);
    g.setDepth(customer.character.container.depth + 2);
  }

  findCheersMeetingSpots(first, second) {
    const firstStart = { col: Math.round(first.grid.col), row: Math.round(first.grid.row) };
    const secondStart = { col: Math.round(second.grid.col), row: Math.round(second.grid.row) };
    const bartenderTiles = this.getBartenderTiles();
    const pairs = [];
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.columns - 1; col += 1) {
        if (this.getBlocked(col, row) || this.getBlocked(col + 1, row)) continue;
        if (bartenderTiles.has(`${col},${row}`) || bartenderTiles.has(`${col + 1},${row}`)) continue;
        if (this.isCustomerCellOccupied(col, row, first) || this.isCustomerCellOccupied(col + 1, row, second)) continue;
        const dist = Math.hypot(col - firstStart.col, row - firstStart.row)
          + Math.hypot(col + 1 - secondStart.col, row - secondStart.row);
        pairs.push({ left: { col, row }, right: { col: col + 1, row }, dist });
      }
    }
    pairs.sort((a, b) => a.dist - b.dist);
    for (const pair of pairs.slice(0, 10)) {
      const pathA = this.findCustomerPath(firstStart, pair.left, first);
      const pathB = this.findCustomerPath(secondStart, pair.right, second);
      const aOk = (firstStart.col === pair.left.col && firstStart.row === pair.left.row) || pathA.length > 0;
      const bOk = (secondStart.col === pair.right.col && secondStart.row === pair.right.row) || pathB.length > 0;
      if (aOk && bOk) return { left: pair.left, right: pair.right, pathA, pathB };
    }
    return null;
  }

  updateCheers(seconds) {
    if (this.activeCheers) {
      const [first, second] = this.activeCheers.members;
      if (this.activeCheers.phase === "gathering") {
        this.activeCheers.gatherElapsed += seconds;
        const bothArrived = !first.walkPath.length && !second.walkPath.length;
        if (bothArrived || this.activeCheers.gatherElapsed >= 7) {
          first.walkPath = [];
          second.walkPath = [];
          this.activeCheers.phase = "toasting";
          this.activeCheers.remaining = 2.8;
          soundEffects.playCheers();
          first.character.setDirection("right");
          second.character.setDirection("left");
          this.activeCheers.members.forEach((customer) => {
            customer.cheersInProgress = true;
            customer.cheersElapsed = 0;
            customer.character.setCheering(true, customer.cheersSide);
            customer.chatLine = "ADTEN!! NIL NOBIS ABSURDUM, ERGO BIBAMUS!";
            customer.chatRemaining = 2.8;
            this.spawnSparkles(customer.character.container.x, customer.character.container.y - 54, 6, 0xf4c655);
            this.refreshBubble(customer);
          });
        }
        return;
      }
      this.activeCheers.remaining -= seconds;
      if (this.activeCheers.remaining <= 0) {
        this.activeCheers.members.forEach((customer) => {
          customer.currentDrink = null;
          customer.drinkQueue = [];
          customer.cheersInProgress = false;
          customer.cheersMeeting = false;
          customer.cheersPartner = null;
          customer.cheersSide = null;
          customer.chatRemaining = 0;
          customer.drinkGraphic.clear();
          customer.character.setCheering(false, null);
          customer.character.setDirection("front");
          this.refreshBubble(customer);
          if (!customer.order) customer.nextOrderIn = Phaser.Math.FloatBetween(this.level.orderDelay[0], this.level.orderDelay[1]);
        });
        this.activeCheers = null;
      }
      return;
    }
    this.cheersCooldown -= seconds;
    if (this.cheersCooldown > 0) return;
    const drinkers = Phaser.Utils.Array.Shuffle(this.customers.filter((customer) =>
      customer.arrived && !customer.order && customer.currentDrink && !customer.cheersInProgress && !customer.cheersMeeting && !customer.walkPath.length
    ));
    if (drinkers.length < 2) {
      this.cheersCooldown = Phaser.Math.FloatBetween(3, 5);
      return;
    }
    const triggerChance = this.cheersCount === 0 ? 100 : 85;
    if (Phaser.Math.Between(1, 100) > triggerChance) {
      this.cheersCooldown = Phaser.Math.FloatBetween(6, 10);
      return;
    }
    let chosenPair = null;
    let meeting = null;
    for (let i = 0; i < drinkers.length - 1 && !meeting; i += 1) {
      for (let j = i + 1; j < drinkers.length && !meeting; j += 1) {
        const result = this.findCheersMeetingSpots(drinkers[i], drinkers[j]);
        if (result) {
          chosenPair = [drinkers[i], drinkers[j]];
          meeting = result;
        }
      }
    }
    if (!chosenPair || !meeting) {
      this.cheersCooldown = Phaser.Math.FloatBetween(4, 7);
      return;
    }
    const [first, second] = chosenPair;
    first.cheersMeeting = true;
    second.cheersMeeting = true;
    first.cheersPartner = second;
    second.cheersPartner = first;
    first.cheersSide = "left";
    second.cheersSide = "right";
    first.walkPath = meeting.pathA;
    second.walkPath = meeting.pathB;
    first.currentDrink.fill = Math.max(0.85, first.currentDrink.fill);
    second.currentDrink.fill = Math.max(0.85, second.currentDrink.fill);
    this.cheersCount += 1;
    this.activeCheers = { phase: "gathering", members: [first, second], gatherElapsed: 0, remaining: 2.8 };
    this.cheersCooldown = Phaser.Math.FloatBetween(35, 52);
  }

  spawnParticle(x, y, vx, vy, color, radius, life) {
    this.effects.push({ x, y, vx, vy, color, radius, life, maxLife: life });
  }

  spawnSparkles(x, y, count = 6, color = 0xf4c655) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.25, 0.25);
      const speed = Phaser.Math.FloatBetween(24, 58);
      this.spawnParticle(
        x + Phaser.Math.FloatBetween(-6, 6),
        y + Phaser.Math.FloatBetween(-6, 6),
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 18,
        i % 2 === 0 ? color : 0xfff5df,
        Phaser.Math.FloatBetween(2.2, 4),
        Phaser.Math.FloatBetween(0.45, 0.75)
      );
    }
  }

  spawnFloatingText(x, y, label, color = "#f4c655") {
    const popup = this.add.text(x, y, label, {
      fontFamily: UI_FONT, fontSize: "12px", fontStyle: "bold", color,
      stroke: "#120d0c", strokeThickness: 3, resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1250);
    this.tweens.add({
      targets: popup,
      y: y - 34,
      alpha: 0,
      duration: 950,
      ease: "Cubic.easeOut",
      onComplete: () => popup.destroy()
    });
  }

  spawnMusicNote(x, y) {
    const glyph = Phaser.Math.Between(0, 1) === 0 ? "♪" : "♫";
    const color = Phaser.Utils.Array.GetRandom(["#f4c655", "#ff9f43", "#fff5df", "#ff8b79"]);
    const startX = x + Phaser.Math.FloatBetween(-12, 12);
    const startY = y + Phaser.Math.FloatBetween(-6, 4);
    const note = this.add.text(startX, startY, glyph, {
      fontFamily: UI_FONT,
      fontSize: `${Phaser.Math.Between(14, 18)}px`,
      fontStyle: "bold",
      color,
      stroke: "#120d0c",
      strokeThickness: 3,
      resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1250);
    this.tweens.add({
      targets: note,
      x: startX + Phaser.Math.FloatBetween(-16, 16),
      y: startY - Phaser.Math.FloatBetween(26, 40),
      angle: Phaser.Math.FloatBetween(-18, 18),
      alpha: 0,
      duration: 900,
      ease: "Sine.easeOut",
      onComplete: () => note.destroy()
    });
  }

  updateEffects(seconds) {
    const g = this.effectsGraphic;
    if (!g) return;
    g.clear();
    const next = [];
    for (const p of this.effects) {
      p.life -= seconds;
      if (p.life <= 0) continue;
      p.x += p.vx * seconds;
      p.y += p.vy * seconds;
      const alpha = Phaser.Math.Clamp(p.life / p.maxLife, 0, 1);
      g.fillStyle(p.color, alpha);
      g.fillCircle(p.x, p.y, p.radius * (0.65 + 0.35 * alpha));
      next.push(p);
    }
    this.effects = next;
  }

  getFryerPosition() {
    const fryerStation = this.stations.find((station) => station.type === "fryer");
    return fryerStation ? this.project(fryerStation.col, fryerStation.row) : this.project(5, 0);
  }

  updateFryer(seconds) {
    if (!this.fryer) return;
    this.fryer.elapsed += seconds;
    if (this.fryer.elapsed >= 20) {
      this.fryer.state = "burnt";
      if (!this.fryer.burntSoundPlayed) {
        this.fryer.burntSoundPlayed = true;
        soundEffects.playError();
      }
    } else if (this.fryer.elapsed >= 10) {
      this.fryer.state = "ready";
      if (!this.fryer.readySoundPlayed) {
        this.fryer.readySoundPlayed = true;
        soundEffects.playFryerReady();
      }
      if (this.fryer.elapsed >= 16 && !this.fryer.warnedReady) {
        this.fryer.warnedReady = true;
        if (this.tutorialEnabled && !this.reactiveTipsShown.fryerWarn) {
          this.reactiveTipsShown.fryerWarn = true;
          this.showMemberTip("Pas op! Haal die snack nu uit de frituur voordat hij aanbrandt!");
        }
      }
    }
    const p = this.getFryerPosition();
    const aboveClip = p.y - 66 < 104;
    const barY = aboveClip ? p.y + 18 : p.y - 54;
    const labelY = aboveClip ? p.y + 38 : p.y - 66;
    this.fryer.steamTimer = (this.fryer.steamTimer ?? 0) + seconds;
    if (this.fryer.steamTimer >= 0.22) {
      this.fryer.steamTimer = 0;
      const steamColor = this.fryer.state === "burnt" ? 0xe84f3b : this.fryer.state === "ready" ? 0xf7e199 : 0xf4eee0;
      this.spawnParticle(
        p.x + Phaser.Math.FloatBetween(-10, 10),
        p.y - 30,
        Phaser.Math.FloatBetween(-7, 7),
        Phaser.Math.FloatBetween(-26, -16),
        steamColor,
        this.fryer.state === "burnt" ? 4.2 : 3.1,
        0.55
      );
    }
    this.fryerGraphic.clear();
    this.fryerGraphic.fillStyle(0x140e0d, 0.95);
    this.fryerGraphic.fillRoundedRect(p.x - 29, barY, 58, 12, 4);
    const barColor = this.fryer.state === "burnt"
      ? 0xe84f3b
      : this.fryer.state === "ready"
        ? (this.fryer.elapsed >= 16 ? 0xf29f3d : 0x7cb875)
        : 0xf4c655;
    this.fryerGraphic.fillStyle(barColor);
    this.fryerGraphic.fillRoundedRect(p.x - 27, barY + 2, 54 * Math.min(this.fryer.elapsed / 20, 1), 8, 3);
    this.fryerLabel?.setPosition(p.x, labelY);
    this.fryerLabel?.setText(this.fryer.state === "burnt" ? "AANGEBAKKEN!" : this.fryer.state === "ready" ? "KLAAR!" : "FRITUREN");
  }

  updatePour(seconds) {
    const pouringIndex = this.handItems.findIndex((item) => item.kind === "pouring");
    if (pouringIndex === -1) return;
    const item = this.handItems[pouringIndex];
    if (this.players[this.activePlayerIndex]?.dancing) {
      const partialFill = Phaser.Math.Clamp(Math.max(0.15, item.fill), 0.15, 0.92);
      this.handItems[pouringIndex] = {
        kind: "partialDrink",
        productId: item.productId,
        fill: partialFill,
        onTray: item.onTray
      };
      soundEffects.playError();
      this.say("Je bent aan het dansen! Tap later verder of gooi het weg.", "error");
      return;
    }
    const station = item.station;
    if (station) {
      const distance = Math.abs(station.col - this.playerGrid.col) + Math.abs(station.row - this.playerGrid.row);
      if (distance >= 1.55 || !this.isStationAccessible(station)) {
        const partialFill = Phaser.Math.Clamp(Math.max(0.15, item.fill), 0.15, 0.92);
        this.handItems[pouringIndex] = {
          kind: "partialDrink",
          productId: item.productId,
          fill: partialFill,
          onTray: item.onTray
        };
        soundEffects.playError();
        this.say("Je bent weggelopen! Het glas is halfvol. Tap hem bij of gooi hem weg.", "error");
        return;
      }
    }
    item.elapsed += seconds;
    item.fill = Math.min(1, item.elapsed / this.pourDuration);
    soundEffects.playTapFizz(item.fill);
    item.foamTimer = (item.foamTimer ?? 0) + seconds;
    const offset = this.handItems.length > 1
      ? (pouringIndex === 0 ? -19 : 19)
      : this.trayEquipped
        ? (this.player.direction === "left" ? 28 : -28)
        : (this.player.direction === "left" ? -18 : 18);
    if (item.foamTimer >= 0.11) {
      item.foamTimer = 0;
      this.spawnParticle(
        this.player.container.x + offset + Phaser.Math.FloatBetween(-6, 6),
        this.player.container.y - 32,
        Phaser.Math.FloatBetween(-12, 12),
        Phaser.Math.FloatBetween(-24, -10),
        0xfff7df,
        Phaser.Math.FloatBetween(1.8, 3.2),
        0.38
      );
    }
    if (item.fill < 1) return;
    soundEffects.playTapComplete();
    const productId = item.productId;
    this.spawnSparkles(this.player.container.x + offset, this.player.container.y - 32, 5, 0xfff3d9);
    if (item.onTray) {
      this.trayItems.push({ productId, age: 0, stale: false });
      this.handItems.splice(pouringIndex, 1);
      this.updateTrayVisuals();
      this.say(`${PRODUCTS[productId].name} staat op het bierblad.`, "success");
      return;
    }
    this.handItems[pouringIndex] = { kind: "drink", productId, unassigned: true, age: 0, stale: false };
    this.say(`${PRODUCTS[productId].name} is vol. Serveer bij een Lid of zet op de bar.`, "success");
  }

  drawSnackShape(g, x, y, productId, kind, scale = 1) {
    const product = PRODUCTS[productId];
    if (kind === "burnt") {
      g.fillStyle(0x2d2420, 1);
      g.fillEllipse(x, y, 22 * scale, 11 * scale);
      g.lineStyle(1.5 * scale, 0xe84f3b, 0.9);
      g.strokeEllipse(x, y, 22 * scale, 11 * scale);
      return;
    }
    if (kind === "snack") {
      g.fillStyle(0xf2ece0, 1);
      g.fillEllipse(x, y + 2 * scale, 26 * scale, 13 * scale);
      g.lineStyle(1 * scale, 0xbab19f, 1);
      g.strokeEllipse(x, y + 2 * scale, 26 * scale, 13 * scale);
    }
    const baseColor = kind === "rawSnack" ? 0xd9b894 : (product?.color ?? 0xc98b43);
    if (productId === "frikandel") {
      g.fillStyle(baseColor, 1);
      g.fillRoundedRect(x - 10 * scale, y - 4 * scale, 20 * scale, 7 * scale, 3 * scale);
      if (kind === "snack") {
        g.fillStyle(0xd92b24, 1);
        g.fillRect(x - 8 * scale, y - 2 * scale, 16 * scale, 2 * scale);
      }
    } else if (productId === "kaassouffle") {
      g.fillStyle(baseColor, 1);
      g.fillRoundedRect(x - 9 * scale, y - 6 * scale, 18 * scale, 10 * scale, 2 * scale);
      g.lineStyle(1.2 * scale, 0xf6df93, 1);
      g.strokeRoundedRect(x - 9 * scale, y - 6 * scale, 18 * scale, 10 * scale, 2 * scale);
    } else {
      g.fillStyle(baseColor, 1);
      g.fillEllipse(x, y - 1 * scale, 18 * scale, 9 * scale);
    }
  }

  drawHeldItem() {
    const g = this.heldItemGraphic;
    g.clear();
    if (this.trayEquipped) {
      const trayX = this.player.container.x + (this.player.direction === "left" ? -5 : 5);
      this.drawBeerTray(g, trayX, this.player.container.y - 28, this.trayItems, 0.88);
    }
    if (!this.handItems.length) {
      g.setDepth(this.player.container.depth + 1);
      return;
    }
    const items = this.handItems;
    items.forEach((item, idx) => {
      const offset = items.length > 1
        ? (idx === 0 ? -19 : 19)
        : this.trayEquipped
          ? (this.player.direction === "left" ? 28 : -28)
          : (this.player.direction === "left" ? -18 : 18);
      const x = this.player.container.x + offset;
      const y = this.player.container.y - 18;
      if (["glass", "pouring", "partialDrink", "drink"].includes(item.kind)) {
        const fill = item.kind === "glass"
          ? 0
          : (item.kind === "pouring" || item.kind === "partialDrink")
            ? item.fill
            : 1;
        this.drawGlass(g, x, y, item.productId, fill, items.length > 1 ? 1.1 : 1.2);
        if (item.kind === "pouring" || item.kind === "partialDrink") {
          g.fillStyle(0x140e0d, 0.92);
          g.fillRoundedRect(x - 13, y - 35, 26, 6, 2);
          g.fillStyle(item.kind === "partialDrink" ? 0xff9f43 : 0xf4c655, 1);
          g.fillRoundedRect(x - 12, y - 34, Math.max(2, 24 * fill), 4, 1.5);
        } else if (item.kind === "drink") {
          this.drawFreshnessBar(g, x - 11, y - 35, 22, item);
        }
      } else {
        this.drawSnackShape(g, x, y, item.productId, item.kind);
      }
    });
    g.setDepth(this.player.container.depth + 1);
  }

  formatHandSummary(items = []) {
    return items.length ? items.map((item) => this.handLabel(item)).join(" + ") : "LEEG";
  }

  updateHud(deltaSeconds) {
    const total = Math.floor(this.elapsed);
    const minutes = String(Math.floor(total / 60)).padStart(2, "0");
    const seconds = String(total % 60).padStart(2, "0");
    this.hudClock?.setText(`DIENST  ${minutes}:${seconds}`);
    this.players.forEach((player, index) => {
      const carrying = this.formatHandSummary(player.handItems);
      const hand = this.trayOwnerIndex === index
        ? `BLAD ${this.trayItems.length}/${this.trayCapacity}${player.handItems.length ? ` + ${carrying}` : ""}`
        : `${this.isSjaars ? "SJAARS" : "HAND"}: ${carrying}`;
      const label = this.playerCount === 2 ? `P${index + 1} ${hand}` : hand;
      (index === 0 ? this.hudHand : this.hudHand2)?.setText(label);

      const sprintHud = this.sprintHudButtons?.[index];
      if (sprintHud) {
        if (player.sprintRemaining > 0) {
          sprintHud.btn.setText(`${sprintHud.prefix}SPRINT!`);
          sprintHud.btn.setColor("#140e0d").setBackgroundColor("#f4c655");
        } else if (player.sprintCooldownRemaining > 0) {
          sprintHud.btn.setText(`${sprintHud.prefix}WACHT ${player.sprintCooldownRemaining.toFixed(1)}s`);
          sprintHud.btn.setColor("#a7998c").setBackgroundColor("#191210");
        } else {
          sprintHud.btn.setText(`${sprintHud.prefix}SPRINT [${sprintHud.keyLabel}]`);
          sprintHud.btn.setColor("#f4c655").setBackgroundColor("#261412");
        }
      }
    });
    if (this.isSjaars && this.playerCount === 1) {
      const aiCap = this.groupieStats?.trayCapacity ?? 12;
      if ((this.aiGroupies?.length ?? 0) > 1) {
        const gText = this.aiGroupies.map((ai, i) => `G${i + 1}: ${ai.trayItems.length}/${aiCap}`).join(" · ");
        this.hudHand2?.setText(gText);
      } else {
        const ai = this.aiGroupie;
        const snackTag = ai?.handSnacks?.length
          ? ` + ${ai.handSnacks.map((s) => PRODUCTS[s.productId].short).join("+")}`
          : "";
        this.hudHand2?.setText(`GROUPIE BLAD: ${ai?.trayItems?.length ?? 0}/${aiCap}${snackTag}`);
      }
    }
    const anger = Math.max(...this.customers.filter((c) => c.order).map((c) => c.wait), 0);
    const angryMood = anger > this.level.moodThreshold || this.customers.some((c) => c.arrived && (c.pushedAngryTime ?? 0) > 0);
    this.hudMood?.setText(angryMood ? "SFEER: ONGEDULDIG" : "SFEER: GEZELLIG");
    this.hudMood?.setColor(angryMood ? "#ff8b79" : "#d7e6a3");
    this.drawOrderMats();
    this.drawSelectedOrderHighlight();
    this.feedbackTime = Math.max(0, this.feedbackTime - deltaSeconds);
    this.feedbackSpotlightTime = Math.max(0, (this.feedbackSpotlightTime ?? 0) - deltaSeconds);
    const isSpotlight = this.feedbackTime > 0 && this.feedbackSpotlightTime > 0;
    this.feedbackText?.setVisible(this.feedbackTime > 0);
    this.feedbackText?.setText(this.feedbackTime > 0 ? this.feedback : "");
    const feedbackBorder = isSpotlight
      ? 0xf4c655
      : this.feedbackTone === "error"
        ? 0xe84f3b
        : this.feedbackTone === "success"
          ? 0xf4c655
          : 0xe84f3b;
    this.syncFloatingBannerFrame(this.feedbackBoxGraphic, this.feedbackText, feedbackBorder, isSpotlight);
    this.drawPuzzle();
    if (this.isPhoneHud) this.syncPhoneHud();
  }

  syncPhoneHud(force = false) {
    const dom = this.phoneDom;
    if (!dom) return;

    const total = Math.floor(this.elapsed);
    const clock = `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
    const anger = Math.max(...this.customers.filter((c) => c.order).map((c) => c.wait), 0);
    const angryMood = anger > this.level.moodThreshold || this.customers.some((c) => c.arrived && (c.pushedAngryTime ?? 0) > 0);
    const playerOne = this.players[0];
    const carrying = this.formatHandSummary(playerOne?.handItems ?? []);
    const aiTotal = (this.aiGroupies ?? []).reduce((sum, ai) => sum + ai.trayItems.length, 0);
    const aiCap = (this.groupieStats?.trayCapacity ?? 12) * Math.max(1, this.aiGroupies?.length ?? 1);
    const handShort = this.isSjaars
      ? `${carrying} · G:${aiTotal}/${aiCap}`
      : this.trayOwnerIndex === 0
        ? `BLAD ${this.trayItems.length}/${this.trayCapacity}${playerOne?.handItems?.length ? ` + ${carrying}` : ""}`
        : carrying;
    const levelText = `${this.isSjaars ? "SJAARS · " : ""}L${this.levelIndex + 1} · ${this.level.title.toUpperCase()}`;
    const statsKey = `${levelText}|${clock}|${angryMood}|${handShort}`;
    if (force || this.phoneCache.statsKey !== statsKey) {
      this.phoneCache.statsKey = statsKey;
      if (dom.level) dom.level.textContent = levelText;
      if (dom.clock) dom.clock.textContent = clock;
      if (dom.mood) {
        dom.mood.textContent = angryMood ? "ONGEDULDIG" : "GEZELLIG";
        dom.mood.classList.toggle("is-angry", angryMood);
      }
      if (dom.hand) dom.hand.textContent = handShort;
    }

    if (dom.sprintBtn) {
      dom.sprintBtn.hidden = !this.sprintUnlocked;
      if (this.sprintUnlocked && playerOne) {
        const active = playerOne.sprintRemaining > 0;
        const cooling = !active && playerOne.sprintCooldownRemaining > 0;
        const sprintLabel = active ? "SPRINT!" : cooling ? `${playerOne.sprintCooldownRemaining.toFixed(1)}s` : "SPRINT";
        const sprintKey = `${active}|${cooling}|${sprintLabel}`;
        if (force || this.phoneCache.sprintKey !== sprintKey) {
          this.phoneCache.sprintKey = sprintKey;
          dom.sprintBtn.textContent = sprintLabel;
          dom.sprintBtn.classList.toggle("is-active", active);
          dom.sprintBtn.classList.toggle("is-cooldown", cooling);
        }
      }
    }

    if (dom.danceBtn && playerOne) {
      dom.danceBtn.classList.toggle("is-active", Boolean(playerOne.dancing));
    }

    const muted = isSoundMuted();
    if (force || this.phoneCache.muted !== muted) {
      this.phoneCache.muted = muted;
      if (dom.soundBtn) dom.soundBtn.textContent = muted ? "GELUID UIT" : "GELUID AAN";
    }

    const bank = getPuzzleBank();
    const pending = this.pendingPieces ? `+${this.formatPuzzleCount(this.pendingPieces)}` : "";
    const puzzleKey = `${this.pieces}|${pending}|${this.level.goal}|${bank}`;
    if (force || this.phoneCache.puzzleKey !== puzzleKey) {
      this.phoneCache.puzzleKey = puzzleKey;
      if (dom.puzzleCount) dom.puzzleCount.textContent = `${this.formatPuzzleCount(this.pieces)}${pending}/${this.level.goal}`;
      if (dom.saldo) dom.saldo.textContent = `SALDO: ${bank}`;
      if (dom.puzzleGrid) {
        const cells = dom.puzzleGrid.children;
        for (let i = 0; i < PUZZLE_GOAL && i < cells.length; i += 1) {
          const col = i % 5;
          const row = Math.floor(i / 5);
          const full = this.pieces >= i + 1;
          const half = !full && this.pieces > i;
          const isRed = (col + row) % 2 === 1;
          cells[i].className = full
            ? (isRed ? "phone-puzzle-cell is-filled-red" : "phone-puzzle-cell is-filled-black")
            : half
              ? (isRed ? "phone-puzzle-cell is-half-red" : "phone-puzzle-cell is-half-black")
              : "phone-puzzle-cell";
        }
      }
    }

    const feedbackText = this.feedbackTime > 0 ? this.feedback : "";
    const feedbackKey = `${feedbackText}|${this.feedbackTone}`;
    if (force || this.phoneCache.feedbackKey !== feedbackKey) {
      this.phoneCache.feedbackKey = feedbackKey;
      if (dom.feedback) {
        dom.feedback.hidden = !feedbackText;
        dom.feedback.textContent = feedbackText;
        dom.feedback.className = `phone-feedback-chip${this.feedbackTone === "success" ? " is-success" : this.feedbackTone === "error" ? " is-error" : ""}`;
      }
    }

    const tutText = this.phoneTutorialMessage || "";
    if (force || this.phoneCache.tutText !== tutText) {
      this.phoneCache.tutText = tutText;
      if (dom.tutorialCard && dom.tutorialText) {
        dom.tutorialCard.hidden = !tutText;
        dom.tutorialText.textContent = tutText;
      }
    }

    const promptText = this.phonePromptLabel || "BEDIEN";
    if (force || this.phoneCache.promptText !== promptText) {
      this.phoneCache.promptText = promptText;
      if (dom.promptChip) dom.promptChip.textContent = promptText;
    }

    const orders = this.customers.filter((customer) => customer.arrived && customer.order && customer.accepted);
    const ordersKey = orders.map((customer) => {
      const pendingItems = customer.order.items
        .filter((item) => !item.delivered)
        .map((item) => PRODUCTS[item.productId].short)
        .join("+");
      const selected = this.selectedOrderCustomer === customer ? "1" : "0";
      return `${customer.index}:${selected}:${pendingItems || "KLAAR"}`;
    }).join("|");
    if (force || this.phoneCache.ordersKey !== ordersKey) {
      this.phoneCache.ordersKey = ordersKey;
      if (dom.ordersPanel && dom.ordersList) {
        dom.ordersPanel.hidden = orders.length === 0;
        dom.ordersList.innerHTML = "";
        orders.forEach((customer) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `phone-order-btn${this.selectedOrderCustomer === customer ? " is-selected" : ""}`;
          btn.dataset.customerIndex = String(customer.index);
          const pendingNames = customer.order.items
            .filter((item) => !item.delivered)
            .map((item) => PRODUCTS[item.productId].short)
            .join("+") || "KLAAR";
          btn.innerHTML = `
            <div class="phone-order-head">
              <span>LID ${customer.index + 1}${this.selectedOrderCustomer === customer ? " ★" : ""}</span>
            </div>
            <div class="phone-order-items">${pendingNames}</div>
            <div class="phone-order-bar-track"><div class="phone-order-bar-fill"></div></div>
          `;
          btn.addEventListener("pointerdown", (event) => {
            event.preventDefault();
            this.selectOrder(customer);
            this.syncPhoneHud(true);
          });
          dom.ordersList.appendChild(btn);
        });
      }
    }
    if (dom.ordersList && orders.length) {
      orders.forEach((customer, idx) => {
        const btn = dom.ordersList.children[idx];
        const fillEl = btn?.querySelector(".phone-order-bar-fill");
        if (!fillEl) return;
        const waitRatio = Phaser.Math.Clamp(customer.wait / this.level.angerThreshold, 0, 1);
        const barColor = waitRatio > 0.85 ? "#e84f3b" : waitRatio > 0.55 ? "#f4c655" : "#7cb875";
        fillEl.style.width = `${Math.round((1 - waitRatio) * 100)}%`;
        fillEl.style.backgroundColor = barColor;
      });
    }
  }

  drawOrderMats() {
    if (this.isPhoneHud) return;
    const g = this.orderMatsGraphic;
    if (!g) return;
    g.clear();
    const orders = this.customers.filter((customer) => customer.arrived && customer.order && customer.accepted);
    const maxArea = 815;
    const cardWidth = orders.length > 6 ? Math.floor(maxArea / orders.length) - 6 : 110;
    const step = cardWidth + 6;
    orders.forEach((customer, index) => {
      const x = 76 + index * step;
      const y = 60;
      const selected = this.selectedOrderCustomer === customer;
      const waitRatio = Phaser.Math.Clamp(customer.wait / this.level.angerThreshold, 0, 1);
      const barColor = waitRatio > 0.85 ? 0xe84f3b : waitRatio > 0.55 ? 0xf4c655 : 0x7cb875;
      g.fillStyle(0x130e0c, 0.94);
      g.fillRoundedRect(x, y, cardWidth, 38, 6);
      g.lineStyle(selected ? 2.5 : 1.2, selected ? 0xe84f3b : 0xd6a64c, 0.95);
      g.strokeRoundedRect(x, y, cardWidth, 38, 6);
      g.fillStyle(0x2c1f1c, 0.9);
      g.fillRect(x + 4, y + 32, cardWidth - 8, 3);
      g.fillStyle(barColor, 1);
      g.fillRect(x + 4, y + 32, Math.max(2, (cardWidth - 8) * (1 - waitRatio)), 3);

      const items = customer.order.items;
      const iconStep = items.length > 3 ? 11 : 13;
      const iconStartX = x + cardWidth - 13 - Math.max(0, items.length - 1) * iconStep;
      items.forEach((item, itemIndex) => {
        const iconX = iconStartX + itemIndex * iconStep;
        const iconY = y + 14;
        const product = PRODUCTS[item.productId];
        if (product.kind === "snack") {
          this.drawSnackShape(g, iconX, iconY, item.productId, "snack", 0.44);
        } else {
          this.drawGlass(g, iconX, y + 22, item.productId, 1, 0.7, item.delivered ? 0x7cb875 : 0xe8edda);
        }
        if (item.delivered) {
          g.lineStyle(1.4, 0x7cb875, 0.95);
          g.strokeCircle(iconX, iconY, 5.5);
        }
      });

      if (!this.orderMatCards[index]) {
        const card = this.add.rectangle(0, 0, 110, 40, 0xffffff, 0.001)
          .setDepth(1004).setInteractive({ useHandCursor: true });
        card.on("pointerdown", () => {
          if (card.customer?.order) this.selectOrder(card.customer);
        });
        this.orderMatCards[index] = card;
      }
      this.orderMatCards[index].customer = customer;
      this.orderMatCards[index].setSize(cardWidth, 40).setPosition(x + cardWidth / 2, y + 19).setVisible(true);

      if (!this.orderMatLabels[index]) {
        this.orderMatLabels[index] = this.add.text(0, 0, "", {
          fontFamily: UI_FONT, fontSize: "10px", fontStyle: "bold", color: "#fff5df",
          align: "left", resolution: TEXT_RES
        }).setDepth(1005);
      }
      const pendingNames = customer.order.items
        .filter((item) => !item.delivered)
        .map((item) => PRODUCTS[item.productId].short)
        .join("+");
      const labelText = `L${customer.index + 1}${selected ? "★" : ""}\n${pendingNames || "KLAAR"}`;
      const label = this.orderMatLabels[index];
      if (label.text !== labelText) label.setText(labelText);
      label.setPosition(x + 6, y + 4).setOrigin(0, 0).setVisible(true);
    });
    this.orderMatCards.slice(orders.length).forEach((card) => card.setVisible(false));
    this.orderMatLabels.slice(orders.length).forEach((label) => label.setVisible(false));
    this.orderMatsTitle?.setVisible(orders.length > 0);
  }

  selectOrder(customer) {
    this.hasSelectedOrderMat = true;
    this.selectedOrderCustomer = customer;
    this.orderHighlightUntil = this.elapsed + 3;
    if (customer.accepted) {
      this.players.forEach((player) => { player.activeCustomer = customer; });
    }
    this.say(`Bon van Lid ${customer.index + 1} geselecteerd.`, "success");
  }

  handLabel(item) {
    if (item.kind === "glass") return `${PRODUCTS[item.productId].glass.toUpperCase()}`;
    if (item.kind === "pouring") return `${PRODUCTS[item.productId].short} LOOPT VOL`;
    if (item.kind === "partialDrink") return `HALFVOL ${PRODUCTS[item.productId].short}`;
    if (item.kind === "drink" && item.stale) return `BEDORVEN ${PRODUCTS[item.productId].short}`;
    if (item.kind === "rawSnack") return `RAUW ${PRODUCTS[item.productId].short}`;
    if (item.kind === "cookedSnack") return `GEFRITUURD ${PRODUCTS[item.productId].short}`;
    if (item.kind === "burnt") return `AANGEBAKKEN`;
    return PRODUCTS[item.productId]?.short ?? "ITEM";
  }

  updatePrompt() {
    this.interactionGraphic.clear();
    if (this.paused) {
      this.prompt?.setText("");
      this.syncFloatingBannerFrame(this.promptBoxGraphic, this.prompt, 0xe84f3b);
      this.phonePromptLabel = "GEPAUZEERD";
      this.activePlayerIndex = 0;
      return;
    }
    const prompts = [];
    this.players.forEach((player, index) => {
      this.activePlayerIndex = index;
      const isDancing = Boolean(player?.dancing);
      const target = isDancing ? null : this.getTarget();
      const prefix = this.playerCount === 2 ? `P${index + 1} ` : "";
      if (target) {
        const p = this.project(target.col, target.row);
        const color = index === 0 ? 0xf4c655 : 0x7cb875;
        this.interactionGraphic.lineStyle(2, color, 0.95);
        this.interactionGraphic.strokeCircle(p.x, p.y - 14, 27 + Math.sin(this.elapsed * 5) * 2);
      }
      const action = this.deviceMode === "phone" ? "BEDIEN" : index === 1 ? "ENTER" : "SPATIE";
      const pushHint = this.deviceMode === "phone" ? "DUW" : index === 1 ? "/" : "E";
      const danceHint = this.deviceMode === "phone" ? "DANS" : index === 1 ? "." : "Q";
      const isPouring = this.handItems.some((item) => item.kind === "pouring");
      const targetLabel = target ? this.getActionLabel(target) : null;
      if (index === 0) {
        this.phonePromptLabel = isDancing
          ? "DANSEN!"
          : isPouring
            ? "LOOPT VOL..."
            : targetLabel ?? "LOOP NAAR DOEL";
      }
      const prompt = isDancing
        ? `${prefix}DANSEN! Laat ${danceHint} los om te bedienen`
        : isPouring
          ? `${prefix}${action}  GLAS LOOPT VOL...`
          : target
            ? `${prefix}${action}  ${targetLabel}`
            : this.deviceMode === "phone"
              ? "LINKS: LOPEN  ·  BEDIEN  ·  DUW  ·  DANS (HOUD IN)"
              : this.playerCount === 2
                ? `P${index + 1}: ${index === 0 ? "WASD + SPATIE (E=DUW, Q=DANS)" : "PIJLTJES + ENTER (/=DUW, .=DANS)"}`
                : `WASD / PIJLTJES = LOPEN · ${pushHint} = DUW · HOUD Q IN = DANS`;
      prompts.push(prompt);
    });
    this.prompt?.setText(prompts.join("  ·  "));
    this.syncFloatingBannerFrame(this.promptBoxGraphic, this.prompt, 0xe84f3b);
    this.activePlayerIndex = 0;
  }

  hasHandSpace() {
    return this.handItems.length < this.getEffectiveMaxHands();
  }

  isStationUsable(station) {
    const items = this.handItems;
    const isPouring = items.some((i) => i.kind === "pouring");
    if (isPouring) return station.type === "bin";
    if (station.type === "bin") {
      return items.length > 0 || (this.trayEquipped && this.trayItems.some((i) => i.stale || i.age >= this.spoilSeconds));
    }
    if (station.type === "phone") return true;
    if (station.type === "glass" || station.type === "snacks") return this.hasHandSpace();
    if (station.type === "tap" || station.type === "bottle") {
      return items.some((i) => i.kind === "glass" || i.kind === "partialDrink");
    }
    if (station.type === "tray") {
      if (this.trayOwnerIndex !== null && !this.trayEquipped) return false;
      return items.length === 0 || items.some((i) => i.kind === "drink" || i.kind === "partialDrink");
    }
    if (station.type === "fryer") {
      return items.some((i) => i.kind === "rawSnack") || (Boolean(this.fryer) && this.hasHandSpace());
    }
    if (station.type === "plate") {
      return items.some((i) => i.kind === "cookedSnack");
    }
    return false;
  }

  getTarget() {
    const items = this.handItems;
    const hasCarryable = items.some((i) => i.kind === "drink" || i.kind === "snack");
    const canPickBar = this.hasHandSpace() || (this.trayEquipped && !items.length);
    const availableStations = this.stations.filter((station) => this.isStationUsable(station));
    const targets = [
      ...availableStations.map((station) => ({ ...station, targetType: "station" })),
      ...this.barStocks
        .filter((stock) => (stock.item ? canPickBar : hasCarryable))
        .map((stock) => ({ col: stock.col, row: stock.row, stock, targetType: "barStock" })),
      ...this.customers.filter((c) => c.arrived && c.order).map((customer) => ({
        col: customer.grid.col, row: customer.grid.row, targetType: "customer", customer
      }))
    ];
    return targets
      .map((target) => ({ ...target, distance: Math.abs(target.col - this.playerGrid.col) + Math.abs(target.row - this.playerGrid.row) }))
      .filter((target) => target.distance < 1.55)
      .sort((a, b) => {
        if (a.distance !== b.distance) return a.distance - b.distance;
        const aHasDrink = a.targetType === "barStock" && a.stock.item && !items.length;
        const bHasDrink = b.targetType === "barStock" && b.stock.item && !items.length;
        return Number(bHasDrink) - Number(aHasDrink);
      })[0] ?? null;
  }

  isStationAccessible(station) {
    const side = station.accessSide ?? "north";
    if (side === "north") return this.playerGrid.row < station.row;
    if (side === "east") return this.playerGrid.col > station.col;
    if (side === "south") return this.playerGrid.row > station.row;
    if (side === "west") return this.playerGrid.col < station.col;
    return false;
  }

  getActionLabel(target) {
    const items = this.handItems;
    if (target.targetType === "barStock") {
      if (this.trayEquipped && !items.length && target.stock.item) {
        if (target.stock.item.kind === "drink") return "BIER VAN BAR OP BLAD";
      }
      if (target.stock.item && this.hasHandSpace()) {
        if (target.stock.item.kind === "snack") return "SNACK VAN BAR PAKKEN";
        if (target.stock.item.stale || target.stock.item.age >= this.spoilSeconds) return "BEDORVEN BIER PAKKEN";
        return "BIER VAN BAR PAKKEN";
      }
      const carryItem = items.find((i) => i.kind === "drink" || i.kind === "snack");
      if (carryItem) {
        return target.stock.item
          ? "BARPLEK VOL - KIES EEN ANDERE"
          : (carryItem.kind === "snack" ? "SNACK OP BAR ZETTEN" : "BIER OP BAR ZETTEN");
      }
      return target.stock.item ? "HANDEN ZIJN VOL" : "BARPLEK LEEG";
    }
    if (target.targetType === "customer") {
      if (!target.customer.accepted) return `BESTELLING OPNEMEN - LID ${target.customer.index + 1}`;
      if (this.trayEquipped && !items.length && this.trayItems.some((item) => target.customer.order.items.some((orderItem) => !orderItem.delivered && orderItem.productId === item.productId))) {
        return `BIER VAN BLAD - LID ${target.customer.index + 1}`;
      }
      if (items.length) return `SERVEREN AAN LID ${target.customer.index + 1}`;
      return `BON BEKIJKEN - LID ${target.customer.index + 1}`;
    }
    if (["tap", "glass", "bottle"].includes(target.type) && !this.isStationAccessible(target)) {
      return "ALLEEN PAKKEN VANAF DE PIJL";
    }
    const partial = items.find((i) => i.kind === "partialDrink" && i.productId === target.productId)
      ?? items.find((i) => i.kind === "partialDrink");
    if (partial) {
      if (target.type === "tap" && target.productId === partial.productId) return `${target.name.toUpperCase()} - BIER BIJTAPPEN`;
      if (target.type === "bottle" && target.productId === partial.productId) return `${target.name.toUpperCase()} - BIJSCHENKEN`;
      if (target.type === "tray") return `${target.name.toUpperCase()} - HALFVOL KAN NIET OP BLAD`;
      if (target.type === "bin") return `${target.name.toUpperCase()} - HALFVOL BIER WEGGOOIEN`;
    }
    const hasDrink = items.some((i) => i.kind === "drink");
    const hasStaleOnTray = this.trayEquipped && this.trayItems.some((item) => item.stale || item.age >= this.spoilSeconds);
    const labels = {
      glass: "GLAS PAKKEN", tap: "BIER TAPPEN", bottle: "STROH INSCHENKEN",
      tray: hasDrink ? "BIER OP BLAD ZETTEN" : this.trayEquipped ? "BIERBLAD NEERZETTEN" : "BIERBLAD PAKKEN",
      snacks: "SNACK PAKKEN", fryer: this.fryer?.state === "ready" || this.fryer?.state === "burnt" ? "SNACK UIT DE FRITUUR HALEN" : "SNACK IN DE FRITUUR DOEN",
      plate: "SNACK OP BROODJE / BORDJE DOEN",
      phone: this.customers.length >= 60 ? "KROEG ZIT VOL (60/60)" : `MEER LEDEN BELLEN (${this.customers.length}/60)`,
      bin: hasStaleOnTray && !items.length ? "BEDORVEN BIER VAN BLAD WEGGOOIEN" : "ITEM WEGGOOIEN"
    };
    return `${target.name.toUpperCase()} - ${labels[target.type] ?? "GEBRUIKEN"}`;
  }

  interact() {
    if (this.players[this.activePlayerIndex]?.dancing) {
      this.say("Je bent aan het dansen! Laat de dansknop los om te bedienen.");
      return;
    }
    const target = this.getTarget();
    if (!target) {
      if (this.trayEquipped) {
        soundEffects.playError();
        return this.say(TRAY_ERROR_MSG, "error");
      }
      this.say("Ga dichter bij een Lid of werkplek staan.");
      return;
    }
    if (target.targetType === "customer") this.interactCustomer(target.customer);
    else if (target.targetType === "barStock") this.interactBarStock(target.stock);
    else this.interactStation(target);
  }

  interactBarStock(stock) {
    const items = this.handItems;
    if (this.trayEquipped && !items.length && !stock.item) {
      soundEffects.playError();
      return this.say(TRAY_ERROR_MSG, "error");
    }
    if (this.trayEquipped && !items.length && stock.item) {
      if (stock.item.kind === "snack") return this.say("Snacks passen niet op het bierblad.");
      if (this.trayItems.length >= this.trayCapacity) return this.say("Het bierblad zit vol. Serveer eerst een paar biertjes.");
      const item = stock.item;
      stock.item = null;
      this.trayItems.push(item);
      this.updateBarStockVisuals();
      this.updateTrayVisuals();
      if (item.stale || item.age >= this.spoilSeconds) {
        soundEffects.playError();
        return this.say("Bedorven biertje van de bar op het blad gezet. Gooi het in de prullenbak!", "error");
      }
      soundEffects.playPop();
      return this.say(`${PRODUCTS[item.productId].name} van de bar op het bierblad gezet.`, "success");
    }
    if (stock.item) {
      if (!this.hasHandSpace()) {
        if (items.some((i) => i.kind === "drink" || i.kind === "snack")) return this.say("Deze barplek is bezet. Kies een lege plek.");
        return this.say("Je handen zijn vol.");
      }
      const picked = stock.item;
      items.push(picked);
      stock.item = null;
      this.updateBarStockVisuals();
      this.updateTrayVisuals();
      if (picked.kind === "drink" && (picked.stale || picked.age >= this.spoilSeconds)) {
        soundEffects.playError();
        return this.say("Dit bier is bedorven! Gooi het in de prullenbak.", "error");
      }
      soundEffects.playPop();
      return this.say(`${PRODUCTS[picked.productId].name} van de bar gepakt.`);
    }
    const carryIdx = items.findIndex((i) => i.kind === "drink" || i.kind === "snack");
    if (carryIdx !== -1) {
      const [placed] = items.splice(carryIdx, 1);
      stock.item = placed;
      this.updateBarStockVisuals();
      this.updateTrayVisuals();
      if (placed.kind === "drink" && (placed.stale || placed.age >= this.spoilSeconds)) {
        soundEffects.playError();
        return this.say("Bedorven bier op de bar gezet. Vergeet niet het in de prullenbak te gooien!", "error");
      }
      soundEffects.playPop();
      return this.say(`${PRODUCTS[placed.productId].name} op deze barplek gezet.`);
    }
    if (items.length) return this.say("Alleen een klaar drankje of broodje kan op de barplek.");
    return this.say("Deze barplek is leeg.");
  }

  interactCustomer(customer) {
    const items = this.handItems;
    if (items.some((i) => i.kind === "pouring")) return this.say("Wacht tot het glas vol is.");
    if (!customer.accepted) {
      if (items.length && items.every((i) => i.kind === "partialDrink")) {
        const fillerWord = this.isSjaars ? "sjaars" : "Groupie";
        customer.chatLine = `Hey ${fillerWord} ik wil een vol biertje`;
        customer.chatRemaining = 4;
        soundEffects.playError();
        this.refreshBubble(customer);
        this.say(`Hey ${fillerWord} ik wil een vol biertje`, "error");
        return;
      }
      customer.accepted = true;
      customer.wait = 0;
      const acceptedCount = this.customers.filter((c) => c.arrived && c.order && c.accepted).length;
      if (acceptedCount >= 2) this.hasAcceptedMultipleSimultaneous = true;
      this.activeCustomer = customer;
      soundEffects.playOrderBell();
      this.say(`Bestelling opgenomen voor Lid ${customer.index + 1}: ${customer.order.items.map((item) => PRODUCTS[item.productId].name).join(" + ")}.`, "success");
      this.refreshBubble(customer);
      if (this.levelIndex === 1 && !this.hasUsedTray && !this.isSjaars && this.tutorialEnabled && !this.reactiveTipsShown.tray
        && customer.order.items.filter((i) => PRODUCTS[i.productId].kind === "drink").length >= 3) {
        this.reactiveTipsShown.tray = true;
        this.showMemberTip("3–4 biertjes met één hand lopen? Pak het bierblad achter de bar!", customer);
      } else if (this.levelIndex === 4 && this.tutorialEnabled && !this.reactiveTipsShown.snacksIntro
        && customer.order.items.some((i) => PRODUCTS[i.productId].kind === "snack")) {
        this.reactiveTipsShown.snacksIntro = true;
        this.showMemberTip("Trek in een frikandel! Pak bij Snackbak, bak 10s in de frituur en leg op een bordje!", customer);
      }
      return;
    }
    this.activeCustomer = customer;
    if (this.trayEquipped && !items.length) {
      const match = customer.order.items.find((item) => !item.delivered && this.trayItems.some((entry) =>
        entry.productId === item.productId
      ));
      if (!match) {
        this.say("Er staat geen passend biertje voor dit Lid op het blad.");
        return;
      }
      const matchingIndices = this.trayItems
        .map((entry, idx) => ({ entry, idx }))
        .filter(({ entry }) => entry.productId === match.productId);
      const chosen = matchingIndices.find(({ entry }) => !entry.stale && (entry.age ?? 0) < this.spoilSeconds) ?? matchingIndices[0];
      const trayItem = chosen.entry;
      if (trayItem.stale || trayItem.age >= this.spoilSeconds) {
        customer.chatLine = "Gast, dit bier is dood — gooi in de afvalbak!";
        customer.chatRemaining = 4.5;
        this.reactiveTipsShown.afvalbak = true;
        soundEffects.playError();
        this.refreshBubble(customer);
        this.updateTrayVisuals();
        this.say("Het Lid weigert het bedorven bier op je blad. Gooi het in de afvalbak!", "error");
        return;
      }
      this.trayItems.splice(chosen.idx, 1);
      match.prepared = true;
      match.delivered = true;
      this.updateTrayVisuals();
      soundEffects.playServe();
      this.spawnSparkles(customer.character.container.x, customer.character.container.y - 44, 5, 0xa8d58a);
      if (PRODUCTS[match.productId].kind === "drink") {
        customer.drinksServed += 1;
        customer.drinkQueue.push({ productId: match.productId, elapsed: 0, duration: Phaser.Math.FloatBetween(16, 25), fill: 1 });
        if (customer.drinksServed >= 2 && !customer.dancing) {
          customer.dancing = true;
          this.say(`Lid ${customer.index + 1} heeft er twee op en gaat dansen!`);
          if (this.tutorialEnabled && !this.hasDanced && !this.reactiveTipsShown.dance && this.elapsed >= this.activeTipUntil) {
            this.reactiveTipsShown.dance = true;
            const danceHint = this.isPhoneHud ? "DANS" : this.playerCount === 2 ? "Q (P1) of . (P2)" : "Q";
            this.showMemberTip(`Lekker nummertje! Houd ${danceHint} ingedrukt en dans mee!`, customer);
          }
        }
      }
      if (!customer.dancing) this.say(`${PRODUCTS[match.productId].name} geserveerd!`, "success");
      if (customer.order.items.every((item) => item.delivered)) this.finishOrder(customer);
      else this.refreshBubble(customer);
      return;
    }

    if (!items.length) {
      this.say(`Lid ${customer.index + 1} wacht op: ${customer.order.items.filter((i) => !i.delivered).map((i) => PRODUCTS[i.productId].short).join(" + ")}.`);
      return;
    }

    const servedProducts = [];
    for (let i = 0; i < items.length; i += 1) {
      const held = items[i];
      if (!["drink", "snack"].includes(held.kind)) continue;
      if (held.kind === "drink" && (held.stale || held.age >= this.spoilSeconds)) continue;
      const match = customer.order.items.find((item) => item.productId === held.productId && !item.delivered);
      if (!match) continue;
      match.prepared = true;
      match.delivered = true;
      servedProducts.push(match.productId);
      items.splice(i, 1);
      i -= 1;
    }

    if (!servedProducts.length) {
      if (items.some((i) => i.kind === "drink" && (i.stale || i.age >= this.spoilSeconds))) {
        customer.chatLine = "Gast, dit bier is dood — gooi in de afvalbak!";
        customer.chatRemaining = 4.5;
        this.reactiveTipsShown.afvalbak = true;
        soundEffects.playError();
        this.refreshBubble(customer);
        this.say("Het Lid weigert het bedorven bier. Gooi het in de afvalbak!", "error");
        return;
      }
      if (items.some((i) => i.kind === "partialDrink")) {
        const fillerWord = this.isSjaars ? "sjaars" : "Groupie";
        customer.chatLine = `Hey ${fillerWord} ik wil een vol biertje`;
        customer.chatRemaining = 4;
        soundEffects.playError();
        this.refreshBubble(customer);
        this.say(`Hey ${fillerWord} ik wil een vol biertje (of gooi in de afvalbak).`, "error");
        return;
      }
      if (!items.some((i) => ["drink", "snack"].includes(i.kind))) {
        soundEffects.playError();
        this.say("Maak dit eerst helemaal klaar achter de bar.", "error");
        return;
      }
      soundEffects.playError();
      this.say("Dat staat niet op de bon van dit Lid. Het blijft in je hand.", "error");
      return;
    }

    soundEffects.playServe();
    this.spawnSparkles(customer.character.container.x, customer.character.container.y - 44, 5, 0xa8d58a);
    servedProducts.forEach((productId) => {
      if (PRODUCTS[productId].kind === "drink") {
        customer.drinksServed += 1;
        customer.drinkQueue.push({ productId, elapsed: 0, duration: Phaser.Math.FloatBetween(16, 25), fill: 1 });
        if (customer.drinksServed >= 2 && !customer.dancing) {
          customer.dancing = true;
          this.say(`Lid ${customer.index + 1} heeft er twee op en gaat dansen!`);
          if (this.tutorialEnabled && !this.hasDanced && !this.reactiveTipsShown.dance && this.elapsed >= this.activeTipUntil) {
            this.reactiveTipsShown.dance = true;
            const danceHint = this.isPhoneHud ? "DANS" : this.playerCount === 2 ? "Q (P1) of . (P2)" : "Q";
            this.showMemberTip(`Lekker nummertje! Houd ${danceHint} ingedrukt en dans mee!`, customer);
          }
        }
      }
    });
    if (!customer.dancing) {
      this.say(`${servedProducts.map((id) => PRODUCTS[id].name).join(" + ")} geserveerd!`, "success");
    }
    if (customer.order.items.every((item) => item.delivered)) this.finishOrder(customer);
    else this.refreshBubble(customer);
  }

  interactStation(station) {
    if (station.type === "tray") return this.interactTray();
    if (station.type === "phone") return this.usePhone();
    if (["tap", "glass", "bottle"].includes(station.type) && !this.isStationAccessible(station)) {
      soundEffects.playError();
      if (this.tutorialEnabled && !this.reactiveTipsShown.arrowSide) {
        this.reactiveTipsShown.arrowSide = true;
        this.showMemberTip("Pak glazen en taps altijd aan de kant van de gele pijl!");
      }
      return this.say("Ga aan de kant van de pijl staan om deze werkplek te gebruiken.", "error");
    }
    if (station.type === "bin") return this.useBin();
    if (station.type === "glass") return this.takeGlass(station.productId);
    if (station.type === "tap") return this.useTap(station);
    if (station.type === "bottle") return this.useBottle(station);
    if (station.type === "snacks") return this.takeSnack();
    if (station.type === "fryer") return this.useFryer();
    if (station.type === "plate") return this.plateSnack();
  }

  usePhone() {
    if (this.elapsed - this.lastPhoneCallAt < 0.7) return;
    const maxCustomers = 60;
    if (this.customers.length >= maxCustomers) {
      soundEffects.playError();
      return this.say(`De kroeg zit stampvol! Maximaal ${maxCustomers} Leden bereikt.`, "error");
    }
    this.hasUsedPhone = true;
    this.lastPhoneCallAt = this.elapsed;
    soundEffects.playPhoneRing();
    const usedCells = new Set(this.customers.map((customer) => `${Math.round(customer.grid.col)},${Math.round(customer.grid.row)}`));
    const toSpawn = Math.min(3, maxCustomers - this.customers.length);
    const startIndex = this.customers.length;
    for (let offset = 0; offset < toSpawn; offset += 1) {
      this.createCustomerInstance(startIndex + offset, usedCells, offset * 240, true);
    }
    const phoneStation = this.stations.find((station) => station.type === "phone");
    if (phoneStation) {
      const p = this.project(phoneStation.col, phoneStation.row);
      this.spawnSparkles(p.x, p.y - 28, 7, 0xf4c655);
      this.spawnFloatingText(p.x, p.y - 38, `TRING! +${toSpawn} LEDEN (${this.customers.length}/${maxCustomers})`, "#f4c655");
    }
    this.say(`Tring! +${toSpawn} extra ${toSpawn === 1 ? "Lid" : "Leden"} onderweg naar binnen (${this.customers.length}/${maxCustomers}).`, "success");
  }

  useBin() {
    const items = this.handItems;
    const isBad = (item) => item.kind === "burnt"
      || item.kind === "partialDrink"
      || (item.kind === "drink" && (item.stale || item.age >= this.spoilSeconds));
    let discardedHand = 0;
    if (items.some(isBad)) {
      const kept = [];
      items.forEach((item) => {
        if (isBad(item)) discardedHand += 1;
        else kept.push(item);
      });
      this.currentPlayerState.handItems = kept;
    }
    let discardedTrayCount = 0;
    if (this.trayEquipped) {
      const freshItems = [];
      this.trayItems.forEach((item) => {
        if (item.stale || item.age >= this.spoilSeconds) {
          discardedTrayCount += 1;
        } else {
          freshItems.push(item);
        }
      });
      if (discardedTrayCount > 0) {
        this.trayItems = freshItems;
        this.updateTrayVisuals();
      }
    }
    if (!discardedHand && !discardedTrayCount && items.length > 0) {
      items.pop();
      discardedHand = 1;
    }
    if (discardedHand > 0 || discardedTrayCount > 0) soundEffects.playBin();
    if (discardedHand > 0 && discardedTrayCount > 0) {
      return this.say(`Item en ${discardedTrayCount} bedorven biertje${discardedTrayCount === 1 ? "" : "s"} van het blad weggegooid.`, "success");
    }
    if (discardedHand > 0) return this.say("Weggegooid in de prullenbak.", "success");
    if (discardedTrayCount > 0) {
      return this.say(`${discardedTrayCount} bedorven biertje${discardedTrayCount === 1 ? "" : "s"} van het blad in de prullenbak gegooid.`, "success");
    }
    if (this.trayEquipped && this.trayItems.length > 0) {
      return this.say("Er staan geen bedorven biertjes op je blad.");
    }
    return this.say("De afvalbak is leeg.");
  }

  interactTray() {
    const items = this.handItems;
    const drinkIdx = items.findIndex((i) => i.kind === "drink" && !i.stale && (i.age ?? 0) < this.spoilSeconds);
    const anyDrinkIdx = drinkIdx !== -1 ? drinkIdx : items.findIndex((i) => i.kind === "drink");
    if (anyDrinkIdx !== -1) {
      const drink = items[anyDrinkIdx];
      if (drink.stale || drink.age >= this.spoilSeconds) {
        soundEffects.playError();
        return this.say("Bedorven bier kan niet op het bierblad. Gooi het in de prullenbak!", "error");
      }
      if (this.trayOwnerIndex !== null && !this.trayEquipped) return this.say("Het bierblad is al in gebruik.");
      if (this.trayItems.length >= this.trayCapacity) return this.say("Het bierblad zit vol. Serveer eerst een paar biertjes.");
      this.hasUsedTray = true;
      items.splice(anyDrinkIdx, 1);
      this.trayItems.push(drink);
      this.updateTrayVisuals();
      soundEffects.playPop();
      return this.say(`${PRODUCTS[drink.productId].name} op het bierblad gezet.`, "success");
    }
    if (items.some((i) => i.kind === "partialDrink")) {
      soundEffects.playError();
      return this.say("Een halfvol biertje kan niet op het bierblad. Tap hem eerst vol.", "error");
    }
    if (items.length) return this.say("Zet eerst het item uit je hand weg voordat je het bierblad gebruikt.");
    if (this.trayOwnerIndex === "ai") return this.say("De Groupie heeft het bierblad mee om de zaal te bedienen.");
    if (this.trayOwnerIndex !== null && !this.trayEquipped) return this.say("Het bierblad is al in gebruik.");
    soundEffects.playPop();
    if (this.trayEquipped) {
      this.trayEquipped = false;
      this.say(`Het bierblad staat achter de bar (${this.trayItems.length}/${this.trayCapacity}).`);
    } else {
      this.hasUsedTray = true;
      this.trayEquipped = true;
      this.say(`Bierblad gepakt. Er passen ${this.trayCapacity} biertjes op.`);
    }
    this.updateTrayVisuals();
  }

  nextPendingSnack() {
    const fromActive = this.activeCustomer?.accepted
      ? this.activeCustomer.order?.items.find((item) => PRODUCTS[item.productId].kind === "snack" && !item.delivered)
      : null;
    if (fromActive) return fromActive.productId;
    for (const customer of this.customers) {
      if (!customer.arrived || !customer.accepted || !customer.order) continue;
      const pending = customer.order.items.find((item) => PRODUCTS[item.productId].kind === "snack" && !item.delivered);
      if (pending) return pending.productId;
    }
    if (this.level.snacks?.length) {
      this.snackCycleIndex = (this.snackCycleIndex + 1) % this.level.snacks.length;
      return this.level.snacks[this.snackCycleIndex];
    }
    return null;
  }

  takeGlass(productId) {
    if (!this.hasHandSpace()) return this.say("Je handen zijn vol.");
    if (this.trayEquipped && this.trayItems.length >= this.trayCapacity) return this.say("Het bierblad zit vol. Serveer eerst een paar biertjes.");
    this.handItems.push({ kind: "glass", productId, onTray: this.trayEquipped });
    soundEffects.playGlassPickup();
    this.say(`${PRODUCTS[productId].glass} gepakt. Zoek de tap voor ${PRODUCTS[productId].name}.`);
    const hasAcceptedOrder = this.customers.some((c) => c.arrived && c.order && c.accepted);
    const waitingCustomer = this.customers.find((c) => c.arrived && c.order && !c.accepted);
    if (!hasAcceptedOrder && waitingCustomer && !this.isSjaars && this.tutorialEnabled && !this.reactiveTipsShown.acceptFirst) {
      this.reactiveTipsShown.acceptFirst = true;
      const actionHint = this.isPhoneHud ? "BEDIEN" : this.playerCount === 2 ? "SPATIE/ENTER" : "SPATIE";
      this.showMemberTip(`Hé, kom eerst opnemen met ${actionHint}! Dan zeg ik pas wat ik wil.`, waitingCustomer);
    }
  }

  useTap(station) {
    const items = this.handItems;
    if (items.some((i) => i.kind === "pouring")) return this.say("Wacht tot het glas vol is.");
    const productId = station.productId;
    const matchingPartialIdx = items.findIndex((i) => i.kind === "partialDrink" && i.productId === productId);
    const anyPartial = items.find((i) => i.kind === "partialDrink");
    if (matchingPartialIdx !== -1) {
      const partial = items[matchingPartialIdx];
      items[matchingPartialIdx] = {
        kind: "pouring",
        productId,
        fill: partial.fill,
        elapsed: partial.fill * this.pourDuration,
        onTray: partial.onTray,
        station
      };
      soundEffects.playTapStart();
      return this.say(`${PRODUCTS[productId].name} wordt verder bijgetapt...`);
    }
    const matchingGlassIdx = items.findIndex((i) => i.kind === "glass" && i.productId === productId);
    if (matchingGlassIdx !== -1) {
      items[matchingGlassIdx] = {
        kind: "pouring",
        productId,
        fill: 0,
        elapsed: 0,
        onTray: this.trayEquipped,
        station
      };
      soundEffects.playTapStart();
      return this.say(`${PRODUCTS[productId].name} wordt getapt...`);
    }
    if (anyPartial) {
      if (anyPartial.productId === "stroh") {
        if (this.tutorialEnabled && !this.reactiveTipsShown.glassMatch) {
          this.reactiveTipsShown.glassMatch = true;
          this.showMemberTip("Let op het glas boven mijn hoofd! Elk bier heeft zijn eigen tap — en Stroh komt uit de fles!");
        }
        return this.say("Stroh 80 komt uit de fles, niet uit de biertap.", "error");
      }
      soundEffects.playError();
      return this.say(`Verkeerde tap. Tap bij bij ${PRODUCTS[anyPartial.productId].name}.`, "error");
    }
    const anyGlass = items.find((i) => i.kind === "glass");
    if (!anyGlass) return this.say("Pak eerst het juiste glas uit het glazenrek.");
    if (this.tutorialEnabled && !this.reactiveTipsShown.glassMatch && (this.level.drinks.length > 1 || anyGlass.productId === "stroh")) {
      this.reactiveTipsShown.glassMatch = true;
      this.showMemberTip("Let op het glas boven mijn hoofd! Elk bier heeft zijn eigen tap — en Stroh komt uit de fles!");
    }
    if (anyGlass.productId === "stroh") return this.say("Stroh 80 komt uit de fles, niet uit de biertap.", "error");
    soundEffects.playError();
    return this.say(`Verkeerd glas. Pak een ${PRODUCTS[productId].glass}.`, "error");
  }

  useBottle(station) {
    const items = this.handItems;
    if (items.some((i) => i.kind === "pouring")) return this.say("Wacht tot het glas vol is.");
    const productId = station.productId;
    if (productId !== "stroh") return this.say("Deze fles hoort niet bij dit drankje.", "error");
    const matchingPartialIdx = items.findIndex((i) => i.kind === "partialDrink" && i.productId === productId);
    if (matchingPartialIdx !== -1) {
      const partial = items[matchingPartialIdx];
      items[matchingPartialIdx] = {
        kind: "pouring",
        productId,
        fill: partial.fill,
        elapsed: partial.fill * this.pourDuration,
        onTray: partial.onTray,
        station
      };
      soundEffects.playTapStart();
      return this.say("Stroh 80 wordt verder bijgeschonken...");
    }
    const matchingGlassIdx = items.findIndex((i) => i.kind === "glass" && i.productId === productId);
    if (matchingGlassIdx !== -1) {
      items[matchingGlassIdx] = {
        kind: "pouring",
        productId,
        fill: 0,
        elapsed: 0,
        onTray: this.trayEquipped,
        station
      };
      soundEffects.playTapStart();
      return this.say("Stroh 80 wordt ingeschonken...");
    }
    soundEffects.playError();
    if (this.tutorialEnabled && !this.reactiveTipsShown.glassMatch) {
      this.reactiveTipsShown.glassMatch = true;
      this.showMemberTip("Let op het glas boven mijn hoofd! Voor Stroh pak je eerst een shotglas.");
    }
    return this.say(`Pak eerst het ${PRODUCTS[productId].glass}.`, "error");
  }

  takeSnack() {
    if (!this.hasHandSpace()) return this.say("Je handen zijn vol.");
    if (this.fryer) return this.say("De frituur is nog bezig. Houd de timer in de gaten.");
    const productId = this.nextPendingSnack();
    if (!productId) return this.say("Dit level heeft geen snacks.");
    this.handItems.push({ kind: "rawSnack", productId });
    soundEffects.playPop();
    this.say(`${PRODUCTS[productId].name} gepakt. Leg hem in de frituur.`);
  }

  useFryer() {
    const items = this.handItems;
    const rawIdx = items.findIndex((i) => i.kind === "rawSnack");
    if (rawIdx !== -1) {
      if (this.fryer) return this.say("De frituur is al bezet.");
      const p = this.getFryerPosition();
      const labelY = p.y - 66 < 104 ? p.y + 38 : p.y - 66;
      const [rawSnack] = items.splice(rawIdx, 1);
      this.fryer = { productId: rawSnack.productId, state: "cooking", elapsed: 0, readySoundPlayed: false, burntSoundPlayed: false };
      this.fryerLabel = this.add.text(p.x, labelY, "FRITUREN", {
        fontFamily: UI_FONT, fontSize: "9px", fontStyle: "bold", color: "#fff2d6", backgroundColor: "#27392e", padding: { x: 4, y: 2 }, resolution: TEXT_RES
      }).setOrigin(0.5).setDepth(901);
      soundEffects.playFryerStart();
      this.say("De snack zit in de frituur. Na 10 seconden klaar (brandt aan bij 20s)!");
      return;
    }
    if (!this.fryer) return this.say("Pak eerst een snack uit de voorraad.");
    if (this.fryer.state === "cooking") return this.say("Nog niet klaar. De timer loopt.");
    if (!this.hasHandSpace()) return this.say("Je handen zijn vol.");
    const fried = this.fryer;
    this.fryer = null;
    this.fryerGraphic.clear();
    this.fryerLabel?.destroy();
    this.fryerLabel = null;
    items.push({ kind: fried.state === "burnt" ? "burnt" : "cookedSnack", productId: fried.productId });
    if (fried.state === "burnt") {
      soundEffects.playError();
      this.say("Aangebrand! Gooi hem in de prullenbak en maak een nieuwe.", "error");
    } else {
      soundEffects.playPop();
      this.say("Mooi goudbruin! Leg hem op een broodje of bordje.", "success");
    }
  }

  plateSnack() {
    const cookedIdx = this.handItems.findIndex((i) => i.kind === "cookedSnack");
    if (cookedIdx === -1) return this.say("Haal eerst een gare snack uit de frituur.");
    const productId = this.handItems[cookedIdx].productId;
    this.handItems[cookedIdx] = { kind: "snack", productId, unassigned: true };
    soundEffects.playPop();
    this.say(`${PRODUCTS[productId].name} opgemaakt. Serveer hem bij een wachtend Lid!`, "success");
  }

  finishOrder(customer) {
    const size = customer.order.items.length;
    const basePieces = size >= 3 ? 2 : 1;
    const remainingGoal = Math.max(0, Math.round((this.level.goal - this.pieces - this.pendingPieces) * 2) / 2);
    const earned = Math.min(basePieces, remainingGoal);
    this.ordersServed += 1;
    if (customer.wait < this.level.fastBonusCutoff) this.fastOrdersCount += 1;
    if (customer.wait < this.level.angerThreshold) this.onTimeOrdersCount += 1;
    if (earned > 0) addPuzzlePieces(Math.ceil(earned));
    const cx = customer.character.container.x;
    const cy = customer.character.container.y - 54;
    this.spawnSparkles(cx, cy, 8, 0xf4c655);
    const earnedLabel = this.formatPuzzleCount(earned);
    this.spawnFloatingText(
      cx,
      cy,
      earned > 0 ? `+${earnedLabel} PUZZELSTUK${earned === 1 ? "" : "KEN"}!` : "BON COMPLEET!",
      "#f4c655"
    );
    customer.order = null;
    customer.accepted = false;
    customer.wait = 0;
    customer.penaltyApplied = false;
    customer.nextOrderIn = Phaser.Math.FloatBetween(this.level.orderDelay[0], this.level.orderDelay[1]);
    customer.orderAtBar = false;
    if (!customer.isTipChat && !customer.isPenaltyChat) customer.bubble.setVisible(false);
    customer.iconBubble.setVisible(false);
    customer.iconSignature = null;
    this.players.forEach((player) => {
      if (player.activeCustomer === customer) player.activeCustomer = null;
    });
    if (this.selectedOrderCustomer === customer) this.selectedOrderCustomer = null;
    if (earned > 0) this.launchPuzzlePieces(customer, earned);
    this.say(
      earned > 0
        ? `Bon compleet: +${earnedLabel} puzzelstuk${earned === 1 ? "" : "ken"} verdiend!`
        : "Bon compleet!",
      "success"
    );
  }

  getThreeStarTip({ calmRatio, fastRatio }) {
    if (this.spoiledBeersCount > 0) {
      return `Tip voor 3 sterren: Er ging ${this.spoiledBeersCount}x bier dood (-0,5 stukje). Tap voor wachtende Leden of upgrade de Koelhouder in de Puzzelwinkel!`;
    }
    if (this.latePenaltiesCount > 0 || calmRatio < 0.85) {
      const tipExtra = !this.hasUsedTray && !this.isSjaars
        ? "Gebruik het bierblad voor meerdere glazen tegelijk"
        : "Neem meerdere bonnen tegelijk op en upgrade je snelheid in de Puzzelwinkel";
      return `Tip voor 3 sterren: Leden moesten te lang wachten (houd >=85% op tijd). ${tipExtra}!`;
    }
    if (fastRatio < 0.5) {
      return `Tip voor 3 sterren: Serveer minstens 50% van de bonnen extra snel (${Math.round(fastRatio * 100)}%). Upgrade tap of Hardloopschoenen in de Puzzelwinkel!`;
    }
    return "Tip voor 3 sterren: Koop Hardloopschoenen of een snellere tap in de Puzzelwinkel voor extra snelheid!";
  }

  drawVictoryStar(g, cx, cy, outerR, innerR, filled) {
    const pts = [];
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? outerR : innerR;
      pts.push({ x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r });
    }
    g.fillStyle(filled ? 0xf4c655 : 0x2c201b, 1);
    g.fillPoints(pts, true);
    g.lineStyle(2, filled ? 0xfff5dc : 0x6f5742, 0.95);
    g.strokePoints(pts, true);
  }

  completeLevel() {
    this.completed = true;
    (this.aiGroupies ?? []).forEach((ai) => ai.bubble?.setVisible(false));
    delete document.body.dataset.phoneControls;
    this.releaseVirtualMove();
    soundEffects.playLevelComplete();
    const totalBank = getPuzzleBank();
    const served = Math.max(1, this.ordersServed);
    const fastRatio = this.fastOrdersCount / served;
    const calmRatio = this.onTimeOrdersCount / served;
    const stars = calmRatio >= 0.85 && fastRatio >= 0.5 ? 3
      : (calmRatio >= 0.55 || fastRatio >= 0.25 ? 2 : 1);
    const starResult = saveLevelStars(this.levelIndex, stars);

    const isFinalLevel = this.levelIndex === LEVELS.length - 1;
    const newlyUnlockedSjaars = isFinalLevel ? unlockSjaarsMode(LEVELS.length - 1) : false;
    if (newlyUnlockedSjaars) setPlayerRole("sjaars");
    const nextRole = newlyUnlockedSjaars ? "sjaars" : this.role;
    try {
      const unlocked = Math.max(this.levelIndex + 1, Number(localStorage.getItem("groupieCookedUnlocked") || 0));
      localStorage.setItem("groupieCookedUnlocked", String(Math.min(LEVELS.length - 1, unlocked)));
    } catch { /* Progress still works for this session if storage is unavailable. */ }
    recordGroupieMonthlyLevelWin(this.levelIndex, stars, this.pieces, isSjaarsUnlocked());
    syncGroupieLeaderboardProgress(true);
    const hasNext = this.levelIndex < LEVELS.length - 1;
    const prioritizeShop = this.levelIndex === 0 && hasNext;
    const needsTip = stars < 3;
    const cardHeight = (needsTip || newlyUnlockedSjaars ? 436 : 384) + (prioritizeShop ? 28 : 0);
    const cardTop = 360 - cardHeight / 2;
    const g = this.add.graphics().setDepth(1200);
    g.fillStyle(0x0c0908, 0.9);
    g.fillRect(0, 0, 1120, 720);
    g.fillStyle(0xd6a64c);
    g.fillRoundedRect(275, cardTop, 570, cardHeight, 12);
    g.fillStyle(0x181210);
    g.fillRoundedRect(283, cardTop + 8, 554, cardHeight - 16, 9);
    this.add.text(560, cardTop + 44, newlyUnlockedSjaars ? "GEÏNSTALLEERD ALS SJAARS!" : "DIENST GESLAAGD", {
      fontFamily: UI_FONT, fontSize: "15px", fontStyle: "bold", color: "#f4c655", letterSpacing: 3, resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1201);
    this.add.text(560, cardTop + 86, newlyUnlockedSjaars ? "Welkom bij SjaarsCooked!" : "De puzzel is compleet!", {
      fontFamily: "Georgia, serif", fontSize: "34px", color: "#fff5e4", resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1201);

    const starsG = this.add.graphics().setDepth(1202);
    for (let s = 0; s < 3; s += 1) {
      this.drawVictoryStar(starsG, 560 + (s - 1) * 52, cardTop + 138, 19, 8.5, s < stars);
    }
    const ratingTitle = stars === 3 ? "3/3 STERREN · TOPDIENST!" : stars === 2 ? "2/3 STERREN · STERKE DIENST!" : "1/3 STER · DIENST GEHAALD!";
    const bestSuffix = starResult.best > stars ? `  (BESTE: ${starResult.best}/3)` : "";
    this.add.text(560, cardTop + 174, `${ratingTitle}${bestSuffix}`, {
      fontFamily: UI_FONT, fontSize: "12.5px", fontStyle: "bold", color: "#f4c655", letterSpacing: 1, resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1201);

    const total = Math.floor(this.elapsed);
    const duration = `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
    this.add.text(560, cardTop + 202, `BONNEN ${this.ordersServed}  ·  SNEL ${this.fastOrdersCount}  ·  TIJD ${duration}`, {
      fontFamily: UI_FONT, fontSize: "13px", fontStyle: "bold", color: "#e6d8ca", resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1201);
    this.add.text(560, cardTop + 228, `PUZZEL SALDO: ${totalBank} STUKS (MAX ${this.level.goal} PER LEVEL)`, {
      fontFamily: UI_FONT, fontSize: "13.5px", fontStyle: "bold", color: "#a8d58a", resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1201);

    let extraY = cardTop + 266;
    if (needsTip) {
      const tipBox = this.add.graphics().setDepth(1201);
      tipBox.fillStyle(0x281714, 0.98);
      tipBox.fillRoundedRect(306, extraY - 22, 508, 46, 7);
      tipBox.lineStyle(1.4, 0xf4c655, 0.9);
      tipBox.strokeRoundedRect(306, extraY - 22, 508, 46, 7);
      this.add.text(560, extraY + 1, this.getThreeStarTip({ calmRatio, fastRatio }), {
        fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold", color: "#ffe7a8",
        align: "center", wordWrap: { width: 486 }, resolution: TEXT_RES
      }).setOrigin(0.5).setDepth(1202);
      extraY += 46;
    }
    if (newlyUnlockedSjaars) {
      this.add.text(560, extraY, "Je draagt nu het Lid-tenue en een eigen Groupie serveert de zaal. Wissel vrij in het menu!", {
        fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold", color: "#a8d58a", align: "center", wordWrap: { width: 500 }, resolution: TEXT_RES
      }).setOrigin(0.5).setDepth(1201);
    }

    const devReturn = isDevReturnActive();
    const btnY = cardTop + cardHeight - 74;

    if (prioritizeShop) {
      this.add.text(560, btnY - 38, "Tip: besteed je 20 puzzelstukjes aan upgrades in de Puzzelwinkel!", {
        fontFamily: UI_FONT, fontSize: "11.5px", fontStyle: "bold", color: "#f4c655", align: "center", resolution: TEXT_RES
      }).setOrigin(0.5).setDepth(1202);
    }

    const openShop = () => {
      soundEffects.playPop();
      this.scene.start("shop", {
        level: hasNext ? this.levelIndex + 1 : this.levelIndex,
        deviceMode: this.deviceMode,
        playerCount: this.playerCount,
        tutorialEnabled: this.tutorialEnabled,
        role: nextRole,
        returnTo: hasNext ? "nextLevel" : "menu"
      });
    };

    const goNext = () => {
      soundEffects.playPop();
      if (hasNext) {
        const nextIndex = this.levelIndex + 1;
        this.scene.start(nextIndex < 3 ? "pub" : "layout", {
          level: nextIndex,
          deviceMode: this.deviceMode,
          playerCount: this.playerCount,
          tutorialEnabled: this.tutorialEnabled,
          role: nextRole
        });
      } else if (devReturn) {
        window.location.href = "./dev.html";
      } else {
        this.scene.start("menu", { role: nextRole });
      }
    };

    const nextLabel = hasNext ? "VOLGEND LEVEL" : (devReturn ? "TERUG NAAR DEV" : "TERUG NAAR MENU");
    const shopLabel = prioritizeShop ? "PUZZELWINKEL →" : "PUZZELWINKEL";

    const leftConfig = prioritizeShop
      ? { label: nextLabel, fill: 0x261412, stroke: 0x8f7769, strokeW: 1.4, color: "#d8c8ba", onClick: goNext }
      : { label: shopLabel, fill: 0x261412, stroke: 0xd6a64c, strokeW: 1.5, color: "#f4c655", onClick: openShop };
    const rightConfig = prioritizeShop
      ? { label: shopLabel, fill: 0x8e1916, stroke: 0xf4c655, strokeW: 2, color: "#fff5df", onClick: openShop, glow: true }
      : { label: nextLabel, fill: 0x8e1916, stroke: 0xe84f3b, strokeW: 1.8, color: "#fff5df", onClick: goNext, glow: false };

    if (rightConfig.glow) {
      const glowRect = this.add.rectangle(675, btnY, 219, 56, 0xf4c655, 0.2).setDepth(1200);
      this.tweens.add({
        targets: glowRect,
        alpha: 0.45,
        scaleX: 1.03,
        scaleY: 1.08,
        duration: 750,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut"
      });
    }

    const leftBtn = this.add.rectangle(445, btnY, 205, 46, leftConfig.fill)
      .setStrokeStyle(leftConfig.strokeW, leftConfig.stroke).setDepth(1201).setInteractive({ useHandCursor: true });
    this.add.text(445, btnY, leftConfig.label, {
      fontFamily: UI_FONT, fontSize: "13px", fontStyle: "bold", color: leftConfig.color, letterSpacing: 1, resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1202);
    leftBtn.on("pointerdown", leftConfig.onClick);

    const rightBtn = this.add.rectangle(675, btnY, 205, 46, rightConfig.fill)
      .setStrokeStyle(rightConfig.strokeW, rightConfig.stroke).setDepth(1201).setInteractive({ useHandCursor: true });
    this.add.text(675, btnY, rightConfig.label, {
      fontFamily: UI_FONT, fontSize: "13px", fontStyle: "bold", color: rightConfig.color, letterSpacing: 1, resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1202);
    rightBtn.on("pointerdown", rightConfig.onClick);

    if (devReturn && hasNext) {
      const devBtn = this.add.text(560, btnY + 42, "TERUG NAAR DEV DASHBOARD", {
        fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold", color: "#f4c655",
        backgroundColor: "#140e0d", padding: { x: 10, y: 4 }, resolution: TEXT_RES
      }).setOrigin(0.5).setDepth(1202).setInteractive({ useHandCursor: true });
      devBtn.on("pointerdown", () => {
        soundEffects.playPop();
        window.location.href = "./dev.html";
      });
    } else {
      const lbBtn = this.add.text(560, btnY + 42, "ASTARTE SCOREBORD BEKIJKEN", {
        fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold", color: "#f4c655",
        backgroundColor: "#140e0d", padding: { x: 10, y: 4 }, resolution: TEXT_RES
      }).setOrigin(0.5).setDepth(1202).setInteractive({ useHandCursor: true });
      lbBtn.on("pointerdown", () => {
        soundEffects.playPop();
        openGroupieLeaderboardModal();
      });
    }
  }

  togglePause() {
    if (this.completed || this.introActive) return;
    this.paused = !this.paused;
    if (this.paused) {
      delete document.body.dataset.phoneControls;
      this.releaseVirtualMove();
      const devReturn = isDevReturnActive();
      this.pauseShade = this.add.rectangle(560, 360, 1120, 720, 0x0c0908, 0.86).setDepth(1100);
      this.pauseCard = this.add.rectangle(560, 344, 540, 304, 0x16100f, 0.98)
        .setStrokeStyle(2, 0xe84f3b)
        .setDepth(1100);
      this.pauseText = this.add.text(560, 232, "EVEN OP ADEM KOMEN", {
        fontFamily: "Georgia, serif", fontSize: "32px", color: "#fff5e4", resolution: TEXT_RES
      }).setOrigin(0.5).setDepth(1101);

      this.pauseControlsBox = this.add.rectangle(560, 314, 476, 94, 0x211614, 0.95)
        .setStrokeStyle(1, 0xd6a64c)
        .setDepth(1101);
      this.pauseControlsTitle = this.add.text(560, 282, "BESTURING", {
        fontFamily: UI_FONT, fontSize: "10px", fontStyle: "bold", color: "#f4c655", letterSpacing: 2, resolution: TEXT_RES
      }).setOrigin(0.5).setDepth(1102);
      const sprintNote = this.sprintUnlocked
        ? (this.isPhoneHud ? " · SPRINT = sprint" : this.playerCount === 2 ? " · L/R-Shift = sprint" : " · Shift = sprint")
        : "";
      const controlsCopy = this.isPhoneHud
        ? `Joystick links: lopen · BEDIEN · DUW = wegduwen · DANS ingedrukt = dansen${sprintNote}\nTik links op een bon om focus te wisselen`
        : this.playerCount === 2
          ? `Speler 1: WASD + Spatie · E = duwen · Q ingedrukt = dansen · Speler 2: Pijltjes + Enter · / = duwen · . ingedrukt = dansen${sprintNote}\nEsc = pauze`
          : `WASD of pijltjestoetsen = lopen · Spatie = bedienen · E = duwen · Q ingedrukt = dansen${sprintNote}\nKlik op een bon of druk Esc om te pauzeren`;
      this.pauseControlsBody = this.add.text(560, 318, controlsCopy, {
        fontFamily: UI_FONT, fontSize: "11.5px", fontStyle: "bold", color: "#f0e5d7",
        align: "center", lineSpacing: 6, wordWrap: { width: 452 }, resolution: TEXT_RES
      }).setOrigin(0.5).setDepth(1102);

      this.pauseHint = this.add.text(560, 404, this.isPhoneHud ? "TIK OM VERDER TE GAAN" : "VERDER SPELEN (ESC)", {
        fontFamily: UI_FONT, fontSize: "13px", fontStyle: "bold", color: "#fff5e4",
        backgroundColor: "#8e1916", padding: { x: 18, y: 9 }, resolution: TEXT_RES
      }).setOrigin(0.5).setDepth(1101).setInteractive({ useHandCursor: true });
      this.pauseHint.on("pointerdown", () => this.togglePause());

      this.pauseMenuBtn = this.add.text(560, 456, devReturn ? "TERUG NAAR DEV DASHBOARD" : "TERUG NAAR MENU", {
        fontFamily: UI_FONT, fontSize: "12px", fontStyle: "bold", color: devReturn ? "#f4c655" : "#d6c8bc", resolution: TEXT_RES
      }).setOrigin(0.5).setDepth(1101).setInteractive({ useHandCursor: true });
      this.pauseMenuBtn.on("pointerdown", () => {
        if (devReturn) window.location.href = "./dev.html";
        else this.scene.start("menu", { role: this.role });
      });
    } else {
      if (this.deviceMode === "phone") {
        document.body.dataset.phoneControls = "active";
        this.updatePhoneControlLayout();
      }
      this.pauseShade?.destroy();
      this.pauseCard?.destroy();
      this.pauseControlsBox?.destroy();
      this.pauseControlsTitle?.destroy();
      this.pauseControlsBody?.destroy();
      this.pauseText?.destroy();
      this.pauseHint?.destroy();
      this.pauseMenuBtn?.destroy();
      this.pauseCard = null;
      this.pauseControlsBox = null;
      this.pauseControlsTitle = null;
      this.pauseControlsBody = null;
      this.pauseMenuBtn = null;
    }
  }

  say(message, tone = "neutral") {
    this.feedback = message;
    this.feedbackTone = tone;
    this.feedbackTime = 3.2;
    const color = tone === "success" ? "#a8d58a" : tone === "error" ? "#ff8b79" : "#f5d477";
    this.feedbackText?.setColor(color);
    if (this.feedbackText) {
      this.tweens.killTweensOf(this.feedbackText);
      this.feedbackText.setScale(tone === "neutral" ? 1 : 1.12);
      this.tweens.add({
        targets: this.feedbackText,
        scale: 1,
        duration: tone === "neutral" ? 140 : 230,
        ease: "Back.easeOut"
      });
    }
    if (this.isPhoneHud) this.syncPhoneHud(true);
  }
}
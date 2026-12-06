import { Character } from "../entities/Character.js";
import { drawBarTile } from "./barCounterGraphics.js";
import { LEVELS, PRODUCTS, PUZZLE_GOAL } from "../data/products.js";
import { loadBarLayout } from "../data/barLayout.js";

const GRID = { columns: 14, rows: 9, tileWidth: 64, tileHeight: 50, originX: 144, originY: 134 };
const SPOIL_SECONDS = 20;
const POUR_DURATION = 0.72;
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
const CHAT_LINES = ["Proost!", "Wat een avond.", "Lekker biertje!", "Zing je mee?"];

export class PubScene extends Phaser.Scene {
  constructor() { super("pub"); }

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

  get handItem() {
    return this.currentPlayerState?.handItem ?? null;
  }

  set handItem(item) {
    if (this.currentPlayerState) this.currentPlayerState.handItem = item;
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
      const customers = Math.min(12, baseLevel.customers + 2);
      return {
        ...baseLevel,
        customers,
        startingOrders: Math.min(customers, baseLevel.startingOrders + 1),
        maxActiveOrders: Math.min(customers, baseLevel.maxActiveOrders + 2),
        orderDelay: [
          Math.max(3, Math.round(baseLevel.orderDelay[0] * 0.6)),
          Math.max(5, Math.round(baseLevel.orderDelay[1] * 0.6))
        ],
        orderSize: Math.min(4, baseLevel.orderSize + 1),
        angerThreshold: 26,
        moodThreshold: 44,
        tipFast: 15,
        tipMid: 26,
        tipSlow: 38
      };
    }
    return {
      ...baseLevel,
      orderDelay: [
        Math.round(baseLevel.orderDelay[0] * 1.15),
        Math.round(baseLevel.orderDelay[1] * 1.15)
      ],
      angerThreshold: 40,
      moodThreshold: 62,
      tipFast: 22,
      tipMid: 38,
      tipSlow: 54
    };
  }

  init(data) {
    this.levelIndex = data.level ?? 0;
    this.deviceMode = data.deviceMode ?? "laptop";
    this.playerCount = data.playerCount === 2 && this.deviceMode === "laptop" ? 2 : 1;
    this.baseLevel = LEVELS[this.levelIndex];
    this.level = this.getDifficultyLevel(this.baseLevel, this.playerCount);
    this.pieces = 0;
    this.pendingPieces = 0;
    this.tips = 0;
    this.ordersServed = 0;
    this.elapsed = 0;
    this.trayItems = [];
    this.trayOwnerIndex = null;
    this.barStocks = [];
    this.players = [];
    this.activePlayerIndex = 0;
    this.fryer = null;
    this.paused = false;
    this.completed = false;
    this.layout = loadBarLayout(this.levelIndex, this.baseLevel);
    this.feedback = this.deviceMode === "phone"
      ? "Loop naar een Lid en druk op BEDIEN om de bestelling op te nemen."
      : this.playerCount === 2
        ? "Loop naar een Lid en gebruik spatie (P1) of Enter (P2) om de bestelling op te nemen."
        : "Loop naar een Lid en druk op spatie om de bestelling op te nemen.";
    this.feedbackTime = 5;
    this.tutorialActive = data.tutorialEnabled === true;
    this.tutorialStep = 0;
    this.cheersCooldown = Phaser.Math.FloatBetween(12, 20);
    this.cheersCount = 0;
    this.activeCheers = null;
    this.solid = new Set();
  }

  create() {
    this.drawPub();
    this.createStations();
    this.createBarStock();
    this.createFurniture();
    this.createPlayer();
    this.createCustomers();
    this.createHud();
    this.keys = this.input.keyboard.addKeys("W,A,S,D,SPACE,ESC");
    this.cursors = this.input.keyboard.createCursorKeys();
    this.spaceKey = this.keys.SPACE;
    this.enterKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.input.addPointer(1);
    this.virtualMove = { up: false, down: false, left: false, right: false };
    this.virtualStick = { x: 0, y: 0 };
    this.createTouchControls();
    this.escapeHandler = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        this.togglePause();
      }
    };
    document.addEventListener("keydown", this.escapeHandler);
    this.events.once("shutdown", () => document.removeEventListener("keydown", this.escapeHandler));
    this.interactionGraphic = this.add.graphics().setDepth(900);
    this.fryerGraphic = this.add.graphics().setDepth(900);
    this.scene.bringToTop();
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
    if (!controlsEl || !joystickEl || !thumbEl || !actionBtn) return;

    this.phoneControlsEl = controlsEl;
    this.joystickEl = joystickEl;
    this.joystickThumbEl = thumbEl;
    this.actionBtnEl = actionBtn;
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
      this.interact();
    };
    const onResize = () => this.updatePhoneControlLayout();

    joystickEl.addEventListener("pointerdown", onJoystickDown);
    joystickEl.addEventListener("pointermove", onJoystickMove);
    joystickEl.addEventListener("pointerup", onJoystickUp);
    joystickEl.addEventListener("pointercancel", onJoystickUp);
    actionBtn.addEventListener("pointerdown", onActionDown);
    window.addEventListener("resize", onResize);
    this.scale.on("resize", onResize);

    this.updatePhoneControlLayout();
    requestAnimationFrame(() => this.updatePhoneControlLayout());

    this.events.once("shutdown", () => {
      delete document.body.dataset.phoneControls;
      joystickEl.removeEventListener("pointerdown", onJoystickDown);
      joystickEl.removeEventListener("pointermove", onJoystickMove);
      joystickEl.removeEventListener("pointerup", onJoystickUp);
      joystickEl.removeEventListener("pointercancel", onJoystickUp);
      actionBtn.removeEventListener("pointerdown", onActionDown);
      window.removeEventListener("resize", onResize);
      this.scale.off("resize", onResize);
    });
  }

  updatePhoneControlLayout() {
    if (this.deviceMode !== "phone" || !this.phoneControlsEl) return;
    const canvasRect = this.game.canvas?.getBoundingClientRect();
    if (!canvasRect || !canvasRect.width) return;
    const viewportWidth = window.innerWidth;
    const pubLeft = canvasRect.left + canvasRect.width * (100 / 1120);
    const pubRight = canvasRect.left + canvasRect.width * (1020 / 1120);
    const leftGap = Math.max(0, pubLeft);
    const rightGap = Math.max(0, viewportWidth - pubRight);
    const minGap = Math.min(leftGap, rightGap);
    const size = Math.round(Phaser.Math.Clamp(minGap * 0.68, 58, 108));
    const leftOffset = Math.round(Math.max(size / 2 + 8, leftGap / 2));
    const rightOffset = Math.round(Math.max(size / 2 + 8, rightGap / 2));
    this.phoneControlsEl.style.setProperty("--phone-control-size", `${size}px`);
    this.phoneControlsEl.style.setProperty("--phone-left-offset", `${leftOffset}px`);
    this.phoneControlsEl.style.setProperty("--phone-right-offset", `${rightOffset}px`);
  }

  releaseVirtualMove() {
    this.virtualMove.up = false;
    this.virtualMove.down = false;
    this.virtualMove.left = false;
    this.virtualMove.right = false;
    this.virtualStick = { x: 0, y: 0 };
    this.stickPointerId = null;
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
    g.fillStyle(0x151d1a);
    g.fillRect(0, 0, 1120, 720);
    this.drawStreet(g);
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.columns; col += 1) {
        const { x, y } = this.project(col, row);
        const tone = (col + row) % 2 ? 0x624a35 : 0x6a5139;
        this.drawDiamond(g, x, y, tone, 0x3d3024);
      }
    }
    this.drawWallDecor(g);
    this.drawSideEntry(g);
    this.drawCounter();
  }

  drawStreet(g) {
    g.fillStyle(0x242b26);
    g.fillRect(0, 0, 1120, 76);
    g.fillRect(0, 604, 1120, 76);
    g.fillStyle(0x505348);
    g.fillRect(0, 76, 1120, 20);
    g.fillRect(0, 584, 1120, 20);
    g.fillRect(82, 96, 30, 488);
    g.fillRect(1008, 96, 30, 488);
    g.lineStyle(2, 0x8c8a6e, 0.65);
    g.lineBetween(0, 76, 1120, 76);
    g.lineBetween(0, 96, 1120, 96);
    g.lineBetween(0, 584, 1120, 584);
    g.lineBetween(0, 604, 1120, 604);
    g.lineBetween(82, 96, 82, 584);
    g.lineBetween(112, 96, 112, 584);
    g.lineBetween(1008, 96, 1008, 584);
    g.lineBetween(1038, 96, 1038, 584);
    g.fillStyle(0xd0b870, 0.38);
    for (let x = 70; x < 1120; x += 125) {
      g.fillRect(x, 38, 54, 2);
      g.fillRect(x, 640, 54, 2);
    }
    for (const x of [70, 1050]) {
      g.fillStyle(0x777765);
      g.fillRect(x - 2, 76, 4, 20);
      g.fillRect(x - 2, 584, 4, 20);
      g.fillStyle(0xf4c655, 0.18);
      g.fillCircle(x, 81, 19);
      g.fillCircle(x, 589, 19);
      g.fillStyle(0xd7bd75);
      g.fillCircle(x, 80, 4);
      g.fillCircle(x, 588, 4);
      g.fillStyle(0x344c37);
      g.fillCircle(x - 20, 91, 8);
      g.fillCircle(x - 10, 87, 9);
      g.fillCircle(x, 92, 8);
      g.fillCircle(x + 15, 91, 8);
      g.fillCircle(x + 25, 87, 9);
      g.fillCircle(x + 35, 92, 8);
    }
  }

  drawWallDecor(g) {
    g.fillStyle(0xf4c655, 0.045);
    g.fillEllipse(560, 281, 540, 180);
    g.fillStyle(0xe84f3b, 0.035);
    g.fillEllipse(560, 398, 450, 160);
    g.fillStyle(0x30251e);
    g.fillRect(100, 91, 920, 30);
    g.fillRect(100, 559, 920, 28);
    g.fillRect(100, 121, 18, 438);
    g.fillRect(1002, 121, 18, 438);
    g.fillStyle(0x8b6744);
    g.fillRect(112, 116, 896, 6);
    g.fillRect(112, 558, 896, 6);
    g.fillStyle(0xc2955a);
    g.fillRect(112, 116, 896, 2);
    g.fillRect(112, 562, 896, 2);
    g.fillStyle(0x17221c);
    g.fillRoundedRect(204, 95, 188, 23, 4);
    g.lineStyle(2, 0xc2955a, 1);
    g.strokeRoundedRect(204, 95, 188, 23, 4);
    this.add.text(298, 106, "GROUPIEBAR", {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "12px", fontStyle: "bold",
      color: "#f4c655", letterSpacing: 2
    }).setOrigin(0.5);
    this.drawWallPoster(g, 132, 224, "PROOST!");
    this.drawWallPoster(g, 930, 193, "LIVE");
    g.fillStyle(0xd6ac60, 0.65);
    g.fillCircle(246, 145, 4);
    g.fillCircle(874, 145, 4);
    g.fillStyle(0xf4c655, 0.12);
    g.fillCircle(246, 145, 22);
    g.fillCircle(874, 145, 22);
  }

  drawWallPoster(g, x, y, title) {
    g.fillStyle(0x2a211b);
    g.fillRoundedRect(x, y, 52, 64, 3);
    g.fillStyle(0x966d42);
    g.fillRoundedRect(x + 4, y + 4, 44, 56, 2);
    g.fillStyle(0x344c3b);
    g.fillRoundedRect(x + 8, y + 8, 36, 48, 2);
    g.fillStyle(0xf4c655, 0.9);
    g.fillCircle(x + 26, y + 25, 8);
    g.fillStyle(0xe84f3b, 0.9);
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
      const graphics = this.add.graphics().setDepth(500 + p.y + 32);
      drawBarTile(graphics, p.x, p.y, {
        north: counterCells.has(`${col},${row - 1}`),
        east: counterCells.has(`${col + 1},${row}`),
        south: counterCells.has(`${col},${row + 1}`),
        west: counterCells.has(`${col - 1},${row}`)
      });
      this.solid.add(`${col},${row}`);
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
    g.fillStyle(0x102018, 0.96);
    g.fillRoundedRect(x - 15, y - 32, 30, 64, 4);
    g.lineStyle(3, 0xc28b46, 1);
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
          graphic: this.add.graphics().setDepth(500 + position.y + 36)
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
        this.drawGlass(g, x, y - 18, stock.item.productId, 1, 1.05);
        g.fillStyle(stock.item.stale ? 0xe84f3b : 0x7cb875, 1);
        g.fillCircle(x + 8, y - 33, 2.5);
      } else {
        g.fillStyle(0xf4c655, 0.78);
        g.fillCircle(x, y - 11, 2);
      }
    });
  }

  drawStation(station) {
    const { x, y } = this.project(station.col, station.row);
    const onCounter = this.layout.counters.some((counter) => counter.col === station.col && counter.row === station.row);
    const stationDepth = 500 + y + (onCounter ? 34 : 20);
    const g = this.add.graphics().setDepth(stationDepth);
    if (!onCounter) {
      g.fillStyle(0x563925);
      g.fillRoundedRect(x - 24, y - 8, 48, 29, 4);
      g.fillStyle(0x956b42);
      g.fillRoundedRect(x - 28, y - 15, 56, 13, 3);
      g.lineStyle(2, 0xc2955a, 0.9);
      g.strokeRoundedRect(x - 28, y - 15, 56, 13, 3);
      g.lineStyle(1, 0xd2a76b, 0.7);
      g.lineBetween(x - 21, y - 12, x + 21, y - 12);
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
    } else {
      g.fillStyle(0x405a4b);
      g.fillRoundedRect(x - 11, y - 27, 22, 18, 3);
      g.lineStyle(2, 0xacc09d, 1);
      g.lineBetween(x - 8, y - 24, x + 8, y - 24);
    }
    this.add.text(x, y + 23, station.name, {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "8px", fontStyle: "bold", color: "#f5ebd6", backgroundColor: "#24372c", padding: { x: 3, y: 2 }
    }).setOrigin(0.5).setDepth(stationDepth + 4);
    if (station.type === "tray") {
      this.trayStationPosition = { x, y: y - 18 };
      this.trayStationGraphics = this.add.graphics().setDepth(500 + y + (onCounter ? 36 : 24));
      this.updateTrayVisuals();
    }
    if (station.type !== "tray") this.solid.add(`${station.col},${station.row}`);
  }

  drawGlass(g, x, y, productId, fillAmount = 0, scale = 1) {
    const shape = {
      pils: { height: 15, top: 5, bottom: 4, outline: [[-5, -15], [5, -15], [4, 0], [-4, 0]] },
      tulip: { height: 15, top: 7, bottom: 4, outline: [[-6, -15], [6, -15], [5, -11], [3, -8], [5, 0], [-5, 0], [-3, -8], [-5, -11]] },
      weizen: { height: 21, top: 5, bottom: 8, outline: [[-5, -21], [5, -21], [8, 0], [-8, 0]] },
      chalice: { height: 14, top: 8, bottom: 3, outline: [[-8, -14], [8, -14], [5, -6], [3, -3], [3, 0], [-3, 0], [-3, -3], [-5, -6]] },
      shot: { height: 9, top: 5, bottom: 4, outline: [[-5, -9], [5, -9], [4, 0], [-4, 0]] }
    }[PRODUCTS[productId].glassShape];
    const points = shape.outline.map(([dx, dy]) => ({ x: x + dx * scale, y: y + dy * scale }));
    g.fillStyle(0xe4eee0, 0.22);
    g.fillPoints(points, true);
    if (fillAmount > 0) {
      const amount = Phaser.Math.Clamp(fillAmount, 0, 1);
      const liquidY = y - shape.height * amount * scale;
      const liquidHalf = (shape.bottom + (shape.top - shape.bottom) * amount) * scale;
      const baseHalf = shape.bottom * scale;
      g.fillStyle(PRODUCTS[productId].color, 0.98);
      g.fillPoints([
        { x: x - liquidHalf, y: liquidY }, { x: x + liquidHalf, y: liquidY },
        { x: x + baseHalf, y }, { x: x - baseHalf, y }
      ], true);
      if (amount > 0.93) {
        g.fillStyle(0xfff6df, 0.98);
        g.fillEllipse(x, liquidY, shape.top * 1.7 * scale, 4 * scale);
      }
    }
    g.lineStyle(1.5 * scale, 0xe8edda, 0.95);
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

  drawBeerTray(g, x, y, items = [], scale = 1) {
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
      g.fillEllipse(holeX, holeY, 8 * scale, 6 * scale);
      g.lineStyle(1 * scale, 0xc9a477, 0.95);
      g.strokeEllipse(holeX, holeY, 8 * scale, 6 * scale);
      if (items[slot]) {
        g.fillStyle(items[slot].stale ? 0xe84f3b : 0xf4c655, 1);
        g.fillCircle(holeX, holeY, 2.8 * scale);
      }
    });
  }

  updateTrayVisuals() {
    if (this.trayStationGraphics && this.trayStationPosition) {
      this.trayStationGraphics.clear();
      if (this.trayOwnerIndex === null) {
        this.drawBeerTray(this.trayStationGraphics, this.trayStationPosition.x, this.trayStationPosition.y, this.trayItems, 0.64);
      }
    }
    this.trayCountText?.setText(`${this.trayItems.length}/12 BIER`);
    this.trayCountText?.setVisible(this.trayOwnerIndex === null);
  }

  createFurniture() {
    this.layout.furniture.forEach(({ col, row }, index) => {
      const { x, y } = this.project(col, row);
      const g = this.add.graphics().setDepth(500 + y + 16);
      g.fillStyle(0x17231d, 0.35);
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
      this.solid.add(`${col},${row}`);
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
      const preferred = {
        col: Phaser.Math.Clamp(index === 0 ? endCol + 1 : startCol - 1, 0, GRID.columns - 1),
        row: 1.5
      };
      const grid = this.findFreePlayerSpot(preferred, spawned);
      spawned.push(grid);
      const character = new Character(this, {
        isPlayer: true,
        gender: index === 0 ? "man" : "vrouw",
        seed: index + 1
      });
      const player = {
        character,
        grid,
        handItem: null,
        activeCustomer: null,
        heldItemGraphic: this.add.graphics().setDepth(501)
      };
      this.players.push(player);
      this.placeCharacter(character, grid);
    }
  }

  findAvailableCustomerSpot(preferredSpot, usedCells) {
    const roundedKey = `${Math.round(preferredSpot.col)},${Math.round(preferredSpot.row)}`;
    if (!this.getBlocked(preferredSpot.col, preferredSpot.row) && !usedCells.has(roundedKey)) {
      usedCells.add(roundedKey);
      return { ...preferredSpot };
    }
    const candidates = [];
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.columns; col += 1) {
        const key = `${col},${row}`;
        if (this.solid.has(key) || usedCells.has(key)) continue;
        const openNeighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]]
          .filter(([dc, dr]) => {
            const nc = col + dc;
            const nr = row + dr;
            return nc >= 0 && nc < GRID.columns && nr >= 0 && nr < GRID.rows && !this.solid.has(`${nc},${nr}`);
          }).length;
        const distance = Math.hypot(col - preferredSpot.col, row - preferredSpot.row);
        const isEntry = col === Math.round(ENTRY_SPOT.col) && row === Math.round(ENTRY_SPOT.row);
        candidates.push({ col, row, key, openNeighbors, distance, isEntry });
      }
    }
    candidates.sort((a, b) => {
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
    const looks = CUSTOMER_LOOKS;
    const usedCells = new Set();
    for (let i = 0; i < this.level.customers; i += 1) {
      const spot = this.findAvailableCustomerSpot(CUSTOMER_SPOTS[i], usedCells);
      const look = looks[i % looks.length];
      const character = new Character(this, {
        ...look,
        seed: i + 1,
        gender: i % 2 === 0 ? "man" : "vrouw"
      });
      character.container.setDepth(500);
      const customer = {
        character,
        grid: { ...spot },
        index: i,
        arrived: false,
        arriving: false,
        accepted: false,
        wait: 0,
        angryLine: ANGER_LINES[i % ANGER_LINES.length],
        angerSpoken: false,
        chatLine: "",
        chatRemaining: 0,
        chatCooldown: Phaser.Math.FloatBetween(9, 18),
        orderAtBar: false,
        barApproach: false,
        drinksServed: 0,
        dancing: false,
        cheersInProgress: false,
        cheersMeeting: false,
        cheersPartner: null,
        cheersSide: null,
        drinkQueue: [],
        currentDrink: null,
        walkPath: [],
        wanderCooldown: Phaser.Math.FloatBetween(12, 24),
        drinkGraphic: this.add.graphics().setDepth(491),
        order: i < this.level.startingOrders ? this.makeOrder() : null,
        nextOrderIn: i < this.level.startingOrders
          ? 0
          : Phaser.Math.FloatBetween(this.level.orderDelay[0], this.level.orderDelay[1]),
        iconBubble: this.add.graphics().setDepth(849),
        bubble: this.add.text(0, 0, "", {
          fontFamily: UI_FONT, fontSize: "12px", fontStyle: "bold", color: "#263126",
          backgroundColor: "#fff1d2", padding: { x: 9, y: 6 }, align: "center", wordWrap: { width: 210 },
          resolution: TEXT_RES
        }).setOrigin(0.5).setDepth(850),
        idLabel: this.add.text(0, 0, `LID ${i + 1}`, {
          fontFamily: UI_FONT, fontSize: "10px", fontStyle: "bold",
          color: "#fff0d4", backgroundColor: "#26352d", padding: { x: 4, y: 2 },
          resolution: TEXT_RES
        }).setOrigin(0.5).setDepth(850)
      };
      this.placeCharacter(character, ENTRY_SPOT);
      character.container.setVisible(false);
      this.customers.push(customer);
      this.refreshBubble(customer);
      this.time.delayedCall(i * 180, () => {
        const start = this.project(ENTRY_SPOT.col, ENTRY_SPOT.row);
        const destination = this.project(spot.col, spot.row);
        customer.arriving = true;
        character.container.setVisible(true);
        character.container.setPosition(start.x, start.y);
        this.tweens.add({
          targets: character.container,
          x: destination.x,
          y: destination.y,
          duration: 900 + (i % 3) * 170,
          ease: "Sine.easeInOut",
          onComplete: () => {
            customer.arriving = false;
            customer.arrived = true;
            this.refreshBubble(customer);
          }
        });
      });
    }
  }

  makeOrder() {
    const pool = [...this.level.drinks, ...this.level.snacks];
    const count = Phaser.Math.Between(1, this.level.orderSize);
    return { items: Array.from({ length: count }, () => ({ productId: Phaser.Utils.Array.GetRandom(pool), prepared: false, delivered: false })) };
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
    if (!customer.order && hasCustomChat) {
      customer.iconBubble.setVisible(false);
      customer.iconSignature = null;
      customer.bubble.setText(customer.chatLine);
      customer.bubble.setColor("#263126");
      customer.bubble.setBackgroundColor("#fff1d2");
      customer.bubble.setVisible(true);
      customer.bubble.setPosition(Phaser.Math.Clamp(x + outward * 82, 115, 1005), Phaser.Math.Clamp(y - 48, 92, 580));
      return;
    }
    const names = customer.accepted ? customer.order.items.map((item) => PRODUCTS[item.productId].short).join(" + ") : "";
    const signature = `${customer.accepted ? names : "request"}:${customer.accepted}`;
    if (customer.iconSignature !== signature) {
      this.drawThoughtIcons(customer);
      customer.iconSignature = signature;
    }
    const angry = customer.wait > this.level.angerThreshold;
    const speaking = angry || hasCustomChat;
    customer.bubble.setText(hasCustomChat ? customer.chatLine : (angry ? customer.angryLine : ""));
    customer.bubble.setColor(angry && !hasCustomChat ? "#fff3e0" : "#263126");
    customer.bubble.setBackgroundColor(angry && !hasCustomChat ? "#8a3028" : "#fff1d2");
    customer.bubble.setVisible(speaking);
    customer.iconBubble.setVisible(!customer.accepted && !customer.currentDrink && !customer.drinkQueue.length);
    customer.bubble.setPosition(Phaser.Math.Clamp(x + outward * 82, 115, 1005), Phaser.Math.Clamp(y - 42, 92, 580));
    customer.iconBubble.setPosition(x, y - 112);
  }

  drawThoughtIcons(customer) {
    const g = customer.iconBubble;
    g.clear();
    if (!customer.accepted) {
      g.fillStyle(0x18251f, 0.22);
      g.fillRoundedRect(-17, -12, 36, 29, 10);
      g.fillStyle(0xfff3d9, 1);
      g.fillRoundedRect(-19, -15, 36, 28, 10);
      g.lineStyle(1.5, 0x574b3a, 0.9);
      g.strokeRoundedRect(-19, -15, 36, 28, 10);
      [-7, 0, 7].forEach((x) => {
        g.fillStyle(0x574b3a, 1);
        g.fillCircle(x, -1, 2);
      });
      g.fillStyle(0xfff3d9, 1);
      g.fillCircle(-11, 16, 4);
      g.fillCircle(-16, 23, 2.5);
      return;
    }
    const items = customer.order.items;
    const width = items.length * 25 + 14;
    g.fillStyle(0x18251f, 0.22);
    g.fillRoundedRect(-width / 2 + 2, -12, width, 29, 10);
    g.fillStyle(0xfff3d9, 1);
    g.fillRoundedRect(-width / 2, -15, width, 28, 10);
    g.lineStyle(1.5, 0x574b3a, 0.9);
    g.strokeRoundedRect(-width / 2, -15, width, 28, 10);
    g.fillStyle(0xfff3d9, 1);
    g.fillCircle(-width / 2 + 8, 16, 4);
    g.fillCircle(-width / 2 + 3, 23, 2.5);
    items.forEach((item, index) => {
      const x = -((items.length - 1) * 25) / 2 + index * 25;
      const y = -1;
      const product = PRODUCTS[item.productId];
      if (product.kind === "snack") {
        g.fillStyle(0xe4c078);
        g.fillEllipse(x, y + 2, 19, 11);
        g.fillStyle(product.color);
        g.fillRoundedRect(x - 7, y - 2, 14, 5, 3);
        g.fillStyle(0x7d4230);
        g.fillRect(x - 6, y + 1, 12, 2);
        return;
      }
      g.fillStyle(product.color);
      if (item.productId === "weizen") {
        g.fillPoints([{ x: x - 5, y: y - 8 }, { x: x + 5, y: y - 8 }, { x: x + 7, y: y + 7 }, { x: x - 7, y: y + 7 }], true);
      } else if (item.productId === "tripel") {
        g.fillPoints([{ x: x - 7, y: y - 7 }, { x: x + 7, y: y - 7 }, { x: x + 4, y: y + 2 }, { x: x + 2, y: y + 4 }, { x: x + 2, y: y + 7 }, { x: x - 2, y: y + 7 }, { x: x - 2, y: y + 4 }, { x: x - 4, y: y + 2 }], true);
      } else {
        g.fillRoundedRect(x - 5, y - 7, 10, 15, 2);
      }
      g.fillStyle(0xfff7df, 0.95);
      g.fillEllipse(x, y - 6, 9, 4);
      g.lineStyle(1, 0x7f725d, 0.9);
      g.strokeRect(x - 6, y - 8, 12, 17);
    });
  }

  placeCharacter(character, grid) {
    const { x, y } = this.project(grid.col, grid.row);
    character.container.setPosition(x, y).setDepth(500 + y);
  }

  createHud() {
    const g = this.add.graphics().setDepth(1000);
    g.fillStyle(0x1b2b23, 0.96);
    g.fillRect(0, 0, 1120, 72);
    g.lineStyle(2, 0xd5a64b, 0.85);
    g.lineBetween(0, 71, 1120, 71);
    this.hudLevel = this.add.text(22, 14, `LEVEL ${this.levelIndex + 1} (${this.playerCount}P)  /  ${this.level.title.toUpperCase()}`, {
      fontFamily: UI_FONT, fontSize: "13px", fontStyle: "bold", color: "#f5d477", letterSpacing: 1, resolution: TEXT_RES
    }).setDepth(1001);
    this.hudPieces = this.add.text(22, 42, "DOEL: VUL DE PUZZEL  0 / 20", { fontFamily: UI_FONT, fontSize: "12px", color: "#f7eedc", resolution: TEXT_RES }).setDepth(1001);
    this.hudClock = this.add.text(390, 25, "DIENST  00:00", { fontFamily: UI_FONT, fontSize: "13px", fontStyle: "bold", color: "#f7eedc", resolution: TEXT_RES }).setDepth(1001);
    this.hudTips = this.add.text(520, 25, "FOOI €0", { fontFamily: UI_FONT, fontSize: "12px", color: "#f4c655", resolution: TEXT_RES }).setDepth(1001);
    this.hudHand = this.add.text(625, 25, "", { fontFamily: UI_FONT, fontSize: "10px", color: "#cbd2c3", resolution: TEXT_RES }).setDepth(1001);
    this.hudHand2 = this.playerCount === 2
      ? this.add.text(745, 25, "", { fontFamily: UI_FONT, fontSize: "10px", color: "#cbd2c3", resolution: TEXT_RES }).setDepth(1001)
      : null;
    this.hudMood = this.add.text(850, 25, "GROUPIEBAR: GEZELLIG", { fontFamily: UI_FONT, fontSize: "11px", color: "#b7d28c", resolution: TEXT_RES }).setDepth(1001);
    this.pauseButton = this.add.text(1094, 25, "II", {
      fontFamily: UI_FONT, fontSize: "16px", fontStyle: "bold", color: "#f4c655", backgroundColor: "#304438", padding: { x: 9, y: 5 }, resolution: TEXT_RES
    }).setOrigin(1, 0.5).setDepth(1001).setInteractive({ useHandCursor: true });
    this.pauseButton.on("pointerdown", () => this.togglePause());
    this.orderMatsGraphic = this.add.graphics().setDepth(1002);
    this.orderMatLabels = [];
    this.orderMatCards = [];
    this.orderSelectionGraphic = this.add.graphics().setDepth(852);
    this.orderMatsTitle = this.add.text(24, 86, "BONNEN - KLIK OM HET LID TE VINDEN", {
      fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold", color: "#f4c655", letterSpacing: 0.5, resolution: TEXT_RES
    }).setDepth(1002);
    this.puzzleGraphics = this.add.graphics().setDepth(1001);
    this.puzzleTitle = this.add.text(1002, 93, "GROUPIE PUZZEL", {
      fontFamily: UI_FONT, fontSize: "10px", fontStyle: "bold", color: "#f4c655", letterSpacing: 1, resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1002);
    this.prompt = this.add.text(560, 678, "", {
      fontFamily: UI_FONT, fontSize: this.playerCount === 2 ? "12px" : "14px",
      fontStyle: "bold", color: "#fff6dc", backgroundColor: "#21352a", padding: { x: 14, y: 8 }, resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1001);
    this.feedbackText = this.add.text(560, 632, "", {
      fontFamily: UI_FONT, fontSize: "13px", fontStyle: "bold", color: "#f5d477", backgroundColor: "#203229", padding: { x: 10, y: 6 }, resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1001).setVisible(false);
    this.tutorialPanel = this.add.rectangle(560, 108, 520, 54, 0x1b2b23, 0.96)
      .setStrokeStyle(1, 0xf4c655).setDepth(1004).setVisible(this.tutorialActive);
    this.tutorialText = this.add.text(535, 108, "", {
      fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold", color: "#fff0d4", align: "center",
      wordWrap: { width: 430 }, resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1005).setVisible(this.tutorialActive);
    this.tutorialSkip = this.add.text(785, 108, "OVERSLAAN", {
      fontFamily: UI_FONT, fontSize: "9px", fontStyle: "bold", color: "#f4c655", resolution: TEXT_RES
    }).setOrigin(0.5).setDepth(1006).setInteractive({ useHandCursor: true }).setVisible(this.tutorialActive);
    this.tutorialSkip.on("pointerdown", () => this.finishTutorial(false));
    this.drawPuzzle();
    if (this.tutorialActive) this.setTutorialStep(0);
  }

  drawPuzzle() {
    const g = this.puzzleGraphics;
    g.clear();
    g.fillStyle(0x142019, 0.94);
    g.fillRoundedRect(904, 80, 196, 122, 8);
    g.lineStyle(2, 0xd3a74d, 0.9);
    g.strokeRoundedRect(904, 80, 196, 122, 8);
    g.fillStyle(0x1f3127, 0.96);
    g.fillRoundedRect(916, 104, 172, 90, 5);
    g.lineStyle(1, 0x5c715f, 0.75);
    g.strokeRoundedRect(916, 104, 172, 90, 5);
    for (let i = 0; i < PUZZLE_GOAL; i += 1) {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const { x, y } = this.getPuzzleSlot(i);
      const filled = i < this.pieces;
      const isRed = (col + row) % 2 === 1;
      const color = filled ? (isRed ? 0xd92b24 : 0x16181a) : 0x2a3b31;
      this.drawJigsawPiece(g, x, y, color, filled ? 1 : 0.72, col, row, 1);
    }
    const pending = this.pendingPieces ? ` (+${this.pendingPieces})` : "";
    this.hudPieces?.setText(`DOEL: VUL DE PUZZEL  ${this.pieces}${pending} / ${this.level.goal}`);
  }

  setTutorialStep(step) {
    this.tutorialStep = step;
    const action = this.deviceMode === "phone" ? "BEDIEN" : this.playerCount === 2 ? "SPATIE/ENTER" : "SPATIE";
    const instructions = [
      `1/3  Loop naar een Lid met een nieuwe bon en druk op ${action} om de bestelling op te nemen.`,
      `2/3  Lees de bon linksboven. Pak het juiste glas en gebruik ${action} bij de bijpassende tap.`,
      `3/3  Wacht tot het drankje vol is. Breng het naar hetzelfde Lid en druk op ${action} om te serveren.`
    ];
    this.tutorialText.setText(instructions[step]);
  }

  finishTutorial(showThanks) {
    if (!this.tutorialActive) return;
    this.tutorialActive = false;
    this.tutorialSkip.setVisible(false);
    try {
      localStorage.setItem("groupieCookedTutorialComplete", "1");
    } catch (error) {
      console.warn("Could not save GroupieCooked tutorial progress.", error);
    }
    if (!showThanks) {
      this.tutorialPanel.setVisible(false);
      this.tutorialText.setVisible(false);
      return;
    }
    this.tutorialText.setText("Goed gedaan! Maak bestellingen compleet om alle 20 puzzelstukken te verdienen.");
    this.time.delayedCall(5000, () => {
      this.tutorialPanel.setVisible(false);
      this.tutorialText.setVisible(false);
    });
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

  getPuzzleSlot(index) {
    const col = index % 5;
    const row = Math.floor(index / 5);
    return { x: 924 + col * 31 + 15.5, y: 109 + row * 20 + 10 };
  }

  launchPuzzlePieces(customer, amount) {
    for (let i = 0; i < amount; i += 1) {
      const index = this.pieces + this.pendingPieces;
      const col = index % 5;
      const row = Math.floor(index / 5);
      const isRed = (col + row) % 2 === 1;
      const destination = this.getPuzzleSlot(index);
      const source = { x: customer.character.container.x, y: customer.character.container.y - 48 };
      const token = this.add.graphics().setPosition(source.x, source.y).setDepth(1300);
      this.drawJigsawPiece(token, 0, 0, isRed ? 0xd92b24 : 0x16181a, 1, col, row, 1.15);
      this.pendingPieces += 1;
      this.tweens.add({
        targets: token,
        x: destination.x,
        y: destination.y,
        scaleX: 0.87,
        scaleY: 0.87,
        rotation: Math.PI * 2,
        alpha: 0.9,
        duration: 700,
        delay: i * 140,
        ease: "Cubic.easeInOut",
        onComplete: () => {
          token.destroy();
          this.pieces += 1;
          this.pendingPieces -= 1;
          this.drawPuzzle();
          if (this.pieces >= this.level.goal && this.pendingPieces === 0) this.completeLevel();
        }
      });
    }
  }

  updatePuzzleFlights() {
    this.drawPuzzle();
  }

  getBlocked(col, row) {
    return this.solid.has(`${Math.round(col)},${Math.round(row)}`);
  }

  update(_time, delta) {
    if (this.completed) return;
    const seconds = delta / 1000;
    if (!this.paused) {
      this.elapsed += seconds;
      this.players.forEach((_player, index) => {
        this.activePlayerIndex = index;
        this.updateMovement(seconds, index);
      });
      this.updateTrayFreshness(seconds);
      this.updateBarFreshness(seconds);
      this.updateOrders(seconds);
      this.players.forEach((_player, index) => {
        this.activePlayerIndex = index;
        this.updatePour(seconds);
      });
      this.updateWorldDepths();
      this.updateCheers(seconds);
      this.updateFryer(seconds);
      this.updatePuzzleFlights();
      this.updateHud(seconds);
      this.players.forEach((_player, index) => {
        this.activePlayerIndex = index;
        if (Phaser.Input.Keyboard.JustDown(index === 0 ? this.spaceKey : this.enterKey)) this.interact();
        this.drawHeldItem();
      });
    }
    this.activePlayerIndex = 0;
    this.updatePrompt();
  }

  updateMovement(seconds, playerIndex) {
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
    dc = dc / magnitude * 2.8 * seconds;
    dr = dr / magnitude * 2.8 * seconds;
    const nextCol = Phaser.Math.Clamp(this.playerGrid.col + dc, 0.45, GRID.columns - 0.45);
    const nextRow = Phaser.Math.Clamp(this.playerGrid.row + dr, 0.45, GRID.rows - 0.45);
    if (!this.getBlocked(nextCol, this.playerGrid.row)) this.playerGrid.col = nextCol;
    if (!this.getBlocked(this.playerGrid.col, nextRow)) this.playerGrid.row = nextRow;
    if (Math.abs(screenX) > Math.abs(screenY)) this.player.setDirection(screenX < 0 ? "left" : "right");
    else this.player.setDirection(screenY < 0 ? "back" : "front");
    this.placeCharacter(this.player, this.playerGrid);
    this.player.container.y += Math.sin(this.elapsed * 16) * 1.4;
    this.player.container.setDepth(500 + this.player.container.y);
  }

  updateWorldDepths() {
    this.players.forEach((player) => {
      player.character.container.setDepth(500 + player.character.container.y);
    });
    this.customers.forEach((customer) => {
      if (!customer.arrived && !customer.arriving) return;
      const depth = 500 + customer.character.container.y;
      customer.character.container.setDepth(depth);
      customer.idLabel.setDepth(depth + 1);
      customer.drinkGraphic.setDepth(depth + 1);
    });
  }

  updateTrayFreshness(seconds) {
    let changed = false;
    let newlySpoiled = false;
    this.trayItems.forEach((item) => {
      if (item.stale) return;
      item.age = (item.age ?? 0) + seconds;
      if (item.age >= SPOIL_SECONDS) {
        item.stale = true;
        changed = true;
        newlySpoiled = true;
      }
    });
    if (changed) this.updateTrayVisuals();
    if (newlySpoiled) this.say("Er is een biertje op het blad bedorven! Gooi het in de prullenbak.", "error");
  }

  updateBarFreshness(seconds) {
    let visualChanged = false;
    let handSpoiledProduct = null;
    const storedDrinks = this.barStocks.map((stock) => stock.item);
    const carriedDrinks = this.players.map((player) => player.handItem?.kind === "drink" ? player.handItem : null);
    [...storedDrinks, ...carriedDrinks].forEach((item) => {
      if (!item || item.stale) return;
      item.age = (item.age ?? 0) + seconds;
      if (item.age >= SPOIL_SECONDS) {
        item.stale = true;
        if (storedDrinks.includes(item)) visualChanged = true;
        if (carriedDrinks.includes(item)) handSpoiledProduct = item.productId;
      }
    });
    if (visualChanged) this.updateBarStockVisuals();
    if (handSpoiledProduct) {
      this.say(`${PRODUCTS[handSpoiledProduct].name} is bedorven! Gooi het in de prullenbak.`, "error");
    }
  }

  updateOrders(seconds) {
    this.customers.forEach((customer) => {
      if (!customer.arrived) return;
      this.updateMemberDrink(customer, seconds);
      this.updateCustomerChatter(customer, seconds);
      if (!customer.order) {
        if (customer.cheersMeeting) {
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
          this.refreshBubble(customer);
          return;
        }
        if (customer.barApproach) {
          this.moveCustomerAlongPath(customer, seconds);
          if (!customer.walkPath.length) {
            customer.barApproach = false;
            customer.orderAtBar = true;
            customer.order = this.makeOrder();
            customer.nextOrderIn = 0;
            customer.chatLine = "Ik bestel aan de bar.";
            customer.chatRemaining = 3;
          }
          this.refreshBubble(customer);
          return;
        }
        customer.wanderCooldown -= seconds;
        if (customer.wanderCooldown <= 0) {
          customer.wanderCooldown = Phaser.Math.FloatBetween(14, 28);
          if (Phaser.Math.Between(0, 2) === 0) this.startCustomerWander(customer);
        }
        if (customer.walkPath.length) this.moveCustomerAlongPath(customer, seconds);
        const activeOrders = this.customers.filter((member) => member.arrived && member.order).length;
        if (activeOrders >= this.level.maxActiveOrders) {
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
          customer.orderAtBar = false;
          customer.walkPath = [];
          this.refreshBubble(customer);
        }
        this.refreshBubble(customer);
        return;
      }
      customer.wait += seconds;
      if (customer.wait >= this.level.angerThreshold && !customer.angerSpoken) {
        customer.angerSpoken = true;
        customer.chatLine = customer.angryLine;
        customer.chatRemaining = 4;
      }
      const base = this.project(customer.grid.col, customer.grid.row);
      const dance = customer.dancing ? Math.sin(this.elapsed * 12 + customer.index) * 7 : Math.sin(this.elapsed * 3 + customer.index) * 1.2;
      customer.character.container.y = base.y + dance;
      customer.character.container.setRotation(customer.dancing ? Math.sin(this.elapsed * 9 + customer.index) * 0.13 : 0);
      customer.character.container.setDepth(500 + customer.character.container.y);
      this.refreshBubble(customer);
    });
  }

  updateCustomerChatter(customer, seconds) {
    customer.chatRemaining = Math.max(0, customer.chatRemaining - seconds);
    if (customer.order || customer.currentDrink || customer.chatRemaining > 0) return;
    customer.chatCooldown -= seconds;
    if (customer.chatCooldown > 0) return;
    customer.chatCooldown = Phaser.Math.FloatBetween(16, 28);
    const nearby = this.customers.some((other) => other !== customer && other.arrived && !other.order
      && Math.abs(other.grid.col - customer.grid.col) + Math.abs(other.grid.row - customer.grid.row) < 3.2);
    if (nearby && Phaser.Math.Between(1, 100) <= 30) {
      customer.chatLine = Phaser.Utils.Array.GetRandom(CHAT_LINES);
      customer.chatRemaining = 2.8;
    }
  }

  startBarOrder(customer) {
    const start = { col: Math.round(customer.grid.col), row: Math.round(customer.grid.row) };
    const candidateMap = new Map();
    const counters = this.layout.counters.length ? this.layout.counters : this.stations;
    counters.forEach(({ col, row }) => {
      [[0, 1], [1, 0], [-1, 0], [0, -1]].forEach(([dc, dr]) => {
        const nextCol = col + dc;
        const nextRow = row + dr;
        const key = `${nextCol},${nextRow}`;
        if (nextCol < 0 || nextCol >= GRID.columns || nextRow < 0 || nextRow >= GRID.rows) return;
        if (this.getBlocked(nextCol, nextRow) || candidateMap.has(key)) return;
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
    const destinations = [];
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.columns; col += 1) {
        if (!this.getBlocked(col, row) && !this.isCustomerCellOccupied(col, row, customer)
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
    const queue = [start];
    const previous = new Map([[startKey, null]]);
    for (let index = 0; index < queue.length; index += 1) {
      const current = queue[index];
      if (keyOf(current) === destinationKey) break;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const next = { col: current.col + dc, row: current.row + dr };
        const key = keyOf(next);
        if (next.col < 0 || next.col >= GRID.columns || next.row < 0 || next.row >= GRID.rows) continue;
        if (this.getBlocked(next.col, next.row) || this.isCustomerCellOccupied(next.col, next.row, movingCustomer) || previous.has(key)) continue;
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
    const pairs = [];
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.columns - 1; col += 1) {
        if (this.getBlocked(col, row) || this.getBlocked(col + 1, row)) continue;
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
          first.character.setDirection("right");
          second.character.setDirection("left");
          this.activeCheers.members.forEach((customer) => {
            customer.cheersInProgress = true;
            customer.cheersElapsed = 0;
            customer.character.setCheering(true, customer.cheersSide);
            customer.chatLine = "ADTEN!! NIL NOBIS ABSURDUM, ERGO BIBAMUS!";
            customer.chatRemaining = 2.8;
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

  updateFryer(seconds) {
    if (!this.fryer) return;
    this.fryer.elapsed += seconds;
    if (this.fryer.elapsed >= 7) this.fryer.state = "burnt";
    else if (this.fryer.elapsed >= 4) this.fryer.state = "ready";
    this.fryerGraphic.clear();
    const p = this.project(5, 1);
    this.fryerGraphic.fillStyle(0x18251f, 0.95);
    this.fryerGraphic.fillRoundedRect(p.x - 29, p.y - 72, 58, 12, 4);
    this.fryerGraphic.fillStyle(this.fryer.state === "burnt" ? 0xe84f3b : 0xf4c655);
    this.fryerGraphic.fillRoundedRect(p.x - 27, p.y - 70, 54 * Math.min(this.fryer.elapsed / 7, 1), 8, 3);
    this.fryerLabel?.setText(this.fryer.state === "burnt" ? "AANGEBAKKEN!" : this.fryer.state === "ready" ? "KLAAR!" : "FRITUREN");
  }

  updatePour(seconds) {
    if (this.handItem?.kind !== "pouring") return;
    const station = this.handItem.station;
    if (station) {
      const distance = Math.abs(station.col - this.playerGrid.col) + Math.abs(station.row - this.playerGrid.row);
      if (distance >= 1.55 || !this.isStationAccessible(station)) {
        const partialFill = Phaser.Math.Clamp(Math.max(0.15, this.handItem.fill), 0.15, 0.92);
        this.handItem = {
          kind: "partialDrink",
          productId: this.handItem.productId,
          fill: partialFill,
          customer: this.handItem.customer,
          orderItem: this.handItem.orderItem,
          onTray: this.handItem.onTray
        };
        this.say("Je bent weggelopen! Het glas is halfvol. Tap hem bij of gooi hem weg.", "error");
        return;
      }
    }
    this.handItem.elapsed += seconds;
    this.handItem.fill = Math.min(1, this.handItem.elapsed / POUR_DURATION);
    if (this.handItem.fill < 1) return;
    if (this.handItem.orderItem) this.handItem.orderItem.prepared = true;
    const productId = this.handItem.productId;
    const customer = this.handItem.customer;
    const orderItem = this.handItem.orderItem;
    if (this.handItem.onTray) {
      this.trayItems.push({ productId, customer, orderItem, age: 0, stale: false });
      this.handItem = null;
      this.updateTrayVisuals();
      this.say(orderItem ? `${PRODUCTS[productId].name} staat op het bierblad.` : `Vers ${PRODUCTS[productId].name} staat op het bierblad.`, "success");
      if (this.tutorialActive && this.tutorialStep === 1) this.setTutorialStep(2);
      return;
    }
    this.handItem = { kind: "drink", productId, customer, orderItem, unassigned: !orderItem, age: 0, stale: false };
    this.say(orderItem
      ? `${PRODUCTS[productId].name} is vol. Breng het naar het Lid.`
      : `${PRODUCTS[productId].name} is vol. Serveer het of zet het op de bar.`, "success");
    if (this.tutorialActive && this.tutorialStep === 1) this.setTutorialStep(2);
  }

  drawHeldItem() {
    const g = this.heldItemGraphic;
    g.clear();
    if (this.trayEquipped) {
      const trayX = this.player.container.x + (this.player.direction === "left" ? -5 : 5);
      this.drawBeerTray(g, trayX, this.player.container.y - 28, this.trayItems, 0.88);
    }
    if (!this.handItem) {
      g.setDepth(this.player.container.depth + 1);
      return;
    }
    const offset = this.trayEquipped ? (this.player.direction === "left" ? 28 : -28) : (this.player.direction === "left" ? -18 : 18);
    const x = this.player.container.x + offset;
    const y = this.player.container.y - 18;
    if (["glass", "pouring", "partialDrink", "drink"].includes(this.handItem.kind)) {
      const fill = this.handItem.kind === "glass"
        ? 0
        : (this.handItem.kind === "pouring" || this.handItem.kind === "partialDrink")
          ? this.handItem.fill
          : 1;
      this.drawGlass(g, x, y, this.handItem.productId, fill, 1.2);
      if (this.handItem.kind === "drink" && this.handItem.stale) {
        g.fillStyle(0xe84f3b, 1);
        g.fillCircle(x + 9, y - 19, 3.5);
      }
    } else {
      const product = PRODUCTS[this.handItem.productId];
      g.fillStyle(product?.color ?? 0xc98b43);
      g.fillEllipse(x, y, 23, 12);
      g.fillStyle(0xf0d899);
      g.fillEllipse(x, y - 4, 21, 8);
      g.lineStyle(1.5, 0xfff0cc, 1);
      g.strokeEllipse(x, y, 23, 12);
    }
    g.setDepth(this.player.container.depth + 1);
  }

  updateHud(deltaSeconds) {
    const total = Math.floor(this.elapsed);
    const minutes = String(Math.floor(total / 60)).padStart(2, "0");
    const seconds = String(total % 60).padStart(2, "0");
    this.hudClock.setText(`DIENST  ${minutes}:${seconds}`);
    this.hudTips.setText(`FOOI €${this.tips}`);
    this.players.forEach((player, index) => {
      const carrying = player.handItem ? this.handLabel(player.handItem) : "LEEG";
      const hand = this.trayOwnerIndex === index
        ? `BLAD ${this.trayItems.length}/12${player.handItem ? ` + ${carrying}` : ""}`
        : `HAND: ${carrying}`;
      const label = this.playerCount === 2 ? `P${index + 1} ${hand}` : hand;
      (index === 0 ? this.hudHand : this.hudHand2)?.setText(label);
    });
    const anger = Math.max(...this.customers.filter((c) => c.order).map((c) => c.wait), 0);
    this.hudMood.setText(anger > this.level.moodThreshold ? "GROUPIEBAR: ONGEDULDIG" : "GROUPIEBAR: GEZELLIG");
    this.hudMood.setColor(anger > this.level.moodThreshold ? "#f0785d" : "#b7d28c");
    this.drawOrderMats();
    this.drawSelectedOrderHighlight();
    this.feedbackTime = Math.max(0, this.feedbackTime - deltaSeconds);
    this.feedbackText.setVisible(this.feedbackTime > 0);
    this.feedbackText.setText(this.feedbackTime > 0 ? this.feedback : "");
    this.drawPuzzle();
  }

  drawOrderMats() {
    const g = this.orderMatsGraphic;
    g.clear();
    const orders = this.customers.filter((customer) => customer.arrived && customer.order && customer.accepted);
    const step = orders.length > 6 ? Math.floor(760 / orders.length) : 112;
    orders.forEach((customer, index) => {
      const x = 25 + index * step;
      const y = 114;
      const centerX = x + 46;
      const accepted = customer.accepted;
      const selected = this.selectedOrderCustomer === customer;
      g.fillStyle(0x101915, 0.3);
      g.fillCircle(centerX + 2, y + 38, 38);
      g.fillStyle(accepted ? 0x382a22 : 0x304438);
      g.fillCircle(centerX, y + 35, 36);
      g.lineStyle(selected ? 4 : 2, selected ? 0xffffff : accepted ? 0xe84f3b : 0xf4c655, 0.95);
      g.strokeCircle(centerX, y + 35, 33);
      g.fillStyle(accepted ? 0x9c3028 : 0x667847, 0.96);
      g.fillCircle(centerX, y + 35, 25);
      customer.order.items.forEach((item, itemIndex, items) => {
        const iconX = centerX + (itemIndex - (items.length - 1) / 2) * 16;
        const iconY = y + 35;
        const product = PRODUCTS[item.productId];
        g.fillStyle(item.delivered ? 0x7cb875 : product.color);
        if (product.kind === "snack") {
          g.fillEllipse(iconX, iconY, 14, 8);
        } else {
          g.fillRoundedRect(iconX - 4, iconY - 7, 8, 14, 2);
          g.fillStyle(0xfff3d9, 0.95);
          g.fillEllipse(iconX, iconY - 6, 7, 3);
        }
        g.lineStyle(1, item.prepared || item.delivered ? 0xfff3d9 : 0x583128, 1);
        g.strokeCircle(iconX, iconY, 6);
      });
      if (!this.orderMatCards[index]) {
        const card = this.add.rectangle(0, 0, 102, 148, 0xffffff, 0.001)
          .setDepth(1004).setInteractive({ useHandCursor: true });
        card.on("pointerdown", () => {
          if (card.customer?.order) this.selectOrder(card.customer);
        });
        this.orderMatCards[index] = card;
      }
      this.orderMatCards[index].customer = customer;
      this.orderMatCards[index].setPosition(centerX, y + 78).setVisible(true);
      if (!this.orderMatLabels[index]) {
        this.orderMatLabels[index] = this.add.text(0, 0, "", {
          fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold", color: "#fff5df", backgroundColor: "#213329",
          padding: { x: 6, y: 4 }, align: "center", lineSpacing: 2, wordWrap: { width: 102 },
          resolution: TEXT_RES
        }).setDepth(1005);
      }
      const items = customer.order.items.map((item) => PRODUCTS[item.productId].name).join(" + ");
      const label = this.orderMatLabels[index];
      const labelText = `LID ${customer.index + 1}${selected ? " ★" : ""}\n${items}`;
      if (label.text !== labelText) label.setText(labelText);
      label.setPosition(centerX, y + 76).setOrigin(0.5, 0).setVisible(true);
    });
    this.orderMatCards.slice(orders.length).forEach((card) => card.setVisible(false));
    this.orderMatLabels.slice(orders.length).forEach((label) => label.setVisible(false));
    this.orderMatsTitle.setVisible(orders.length > 0);
  }

  selectOrder(customer) {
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
      this.prompt.setText("");
      this.activePlayerIndex = 0;
      return;
    }
    const prompts = [];
    this.players.forEach((_player, index) => {
      this.activePlayerIndex = index;
      const target = this.getTarget();
      const prefix = this.playerCount === 2 ? `P${index + 1} ` : "";
      if (target) {
        const p = this.project(target.col, target.row);
        const color = index === 0 ? 0xf4c655 : 0x7cb875;
        this.interactionGraphic.lineStyle(2, color, 0.95);
        this.interactionGraphic.strokeCircle(p.x, p.y - 14, 27 + Math.sin(this.elapsed * 5) * 2);
      }
      const action = this.deviceMode === "phone" ? "BEDIEN" : index === 1 ? "ENTER" : "SPATIE";
      const prompt = this.handItem?.kind === "pouring"
        ? `${prefix}${action}  GLAS LOOPT VOL...`
        : target
          ? `${prefix}${action}  ${this.getActionLabel(target)}`
          : this.deviceMode === "phone"
            ? "LINKS: LOPEN  ·  RECHTS: BEDIEN"
            : this.playerCount === 2
              ? `P${index + 1}: ${index === 0 ? "WASD + SPATIE" : "PIJLTJES + ENTER"}`
              : "WASD / PIJLTJES = LOPEN";
      prompts.push(prompt);
    });
    this.prompt.setText(prompts.join("  ·  "));
    this.activePlayerIndex = 0;
  }

  getTarget() {
    const availableStations = this.handItem?.kind === "glass"
      ? this.stations.filter((station) => ["tap", "bottle", "bin"].includes(station.type))
      : this.handItem?.kind === "partialDrink"
        ? this.stations.filter((station) => ["tap", "bottle", "tray", "bin"].includes(station.type))
        : this.handItem?.kind === "drink"
          ? this.stations.filter((station) => ["tray", "bin"].includes(station.type))
          : this.handItem
            ? this.stations.filter((station) => station.type === "bin")
            : this.stations;
    const targets = [
      ...availableStations
        .filter((station) => station.type !== "tray" || this.trayOwnerIndex === null || this.trayEquipped)
        .map((station) => ({ ...station, targetType: "station" })),
      ...(!this.handItem || this.handItem.kind === "drink"
        ? this.barStocks.map((stock) => ({ col: stock.col, row: stock.row, stock, targetType: "barStock" }))
        : []),
      ...this.customers.filter((c) => c.arrived && c.order).map((customer) => ({
        col: customer.grid.col, row: customer.grid.row, targetType: "customer", customer
      }))
    ];
    return targets
      .map((target) => ({ ...target, distance: Math.abs(target.col - this.playerGrid.col) + Math.abs(target.row - this.playerGrid.row) }))
      .filter((target) => target.distance < 1.55)
      .sort((a, b) => {
        if (a.distance !== b.distance) return a.distance - b.distance;
        const aHasDrink = a.targetType === "barStock" && a.stock.item && !this.handItem;
        const bHasDrink = b.targetType === "barStock" && b.stock.item && !this.handItem;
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
    if (target.targetType === "barStock") {
      if (this.handItem?.kind === "drink") return target.stock.item ? "BARPLEK VOL - KIES EEN ANDERE" : "BIER OP BAR ZETTEN";
      if (this.trayEquipped && target.stock.item) return "BIER VAN BAR OP BLAD";
      if (target.stock.item && (target.stock.item.stale || target.stock.item.age >= SPOIL_SECONDS)) return "BEDORVEN BIER PAKKEN";
      return target.stock.item ? "BIER VAN BAR PAKKEN" : "BARPLEK LEEG";
    }
    if (target.targetType === "customer") {
      if (!target.customer.accepted) return `BESTELLING OPNEMEN - LID ${target.customer.index + 1}`;
      if (this.trayEquipped && this.trayItems.some((item) => item.customer === target.customer)) return `BIER VAN BLAD - LID ${target.customer.index + 1}`;
      if (this.handItem) return `SERVEREN AAN LID ${target.customer.index + 1}`;
      return `BON BEKIJKEN - LID ${target.customer.index + 1}`;
    }
    if (["tap", "glass", "bottle"].includes(target.type) && !this.isStationAccessible(target)) {
      return "ALLEEN PAKKEN VANAF DE PIJL";
    }
    if (this.handItem?.kind === "partialDrink") {
      if (target.type === "tap" && target.productId === this.handItem.productId) return `${target.name.toUpperCase()} - BIER BIJTAPPEN`;
      if (target.type === "bottle" && target.productId === this.handItem.productId) return `${target.name.toUpperCase()} - BIJSCHENKEN`;
      if (target.type === "tray") return `${target.name.toUpperCase()} - HALFVOL KAN NIET OP BLAD`;
      if (target.type === "bin") return `${target.name.toUpperCase()} - HALFVOL BIER WEGGOOIEN`;
    }
    const hasStaleOnTray = this.trayEquipped && this.trayItems.some((item) => item.stale || item.age >= SPOIL_SECONDS);
    const labels = {
      glass: "GLAS PAKKEN", tap: "BIER TAPPEN", bottle: "STROH INSCHENKEN",
      tray: this.handItem?.kind === "drink" ? "BIER OP BLAD ZETTEN" : this.trayEquipped ? "BIERBLAD NEERZETTEN" : "BIERBLAD PAKKEN",
      snacks: "SNACK PAKKEN", fryer: this.fryer?.state === "ready" || this.fryer?.state === "burnt" ? "SNACK UIT DE FRITUUR HALEN" : "SNACK IN DE FRITUUR DOEN",
      plate: "SNACK OP BROODJE / BORDJE DOEN",
      bin: hasStaleOnTray && !this.handItem ? "BEDORVEN BIER VAN BLAD WEGGOOIEN" : "ITEM WEGGOOIEN"
    };
    return `${target.name.toUpperCase()} - ${labels[target.type] ?? "GEBRUIKEN"}`;
  }

  interact() {
    const target = this.getTarget();
    if (!target) {
      if (this.trayEquipped) return this.say("Zet het bierblad terug bij de bar voordat je verdergaat.");
      this.say("Ga dichter bij een Lid of werkplek staan.");
      return;
    }
    if (target.targetType === "customer") this.interactCustomer(target.customer);
    else if (target.targetType === "barStock") this.interactBarStock(target.stock);
    else this.interactStation(target);
  }

  interactBarStock(stock) {
    if (this.trayEquipped && !this.handItem && stock.item) {
      if (this.trayItems.length >= 12) return this.say("Het bierblad zit vol. Serveer eerst een paar biertjes.");
      const item = stock.item;
      stock.item = null;
      this.trayItems.push(item);
      this.updateBarStockVisuals();
      this.updateTrayVisuals();
      if (item.stale || item.age >= SPOIL_SECONDS) {
        return this.say("Bedorven biertje van de bar op het blad gezet. Gooi het in de prullenbak!", "error");
      }
      return this.say(`${PRODUCTS[item.productId].name} van de bar op het bierblad gezet.`, "success");
    }
    if (this.handItem?.kind === "drink") {
      if (stock.item) return this.say("Deze barplek is bezet. Kies een lege plek.");
      stock.item = this.handItem;
      this.handItem = null;
      this.updateBarStockVisuals();
      this.updateTrayVisuals();
      if (stock.item.stale || stock.item.age >= SPOIL_SECONDS) {
        return this.say("Bedorven bier op de bar gezet. Vergeet niet het in de prullenbak te gooien!", "error");
      }
      return this.say(`${PRODUCTS[stock.item.productId].name} op deze barplek gezet.`);
    }
    if (this.handItem) return this.say("Alleen een vol biertje kan op de barplek.");
    if (!stock.item) return this.say("Deze barplek is leeg.");
    this.handItem = stock.item;
    stock.item = null;
    this.updateBarStockVisuals();
    this.updateTrayVisuals();
    if (this.handItem.stale || this.handItem.age >= SPOIL_SECONDS) {
      return this.say("Dit bier is bedorven! Gooi het in de prullenbak.", "error");
    }
    this.say(`${PRODUCTS[this.handItem.productId].name} van de bar gepakt.`);
  }

  interactCustomer(customer) {
    if (this.handItem?.kind === "pouring") return this.say("Wacht tot het glas vol is.");
    if (this.handItem?.kind === "partialDrink") {
      customer.chatLine = "Hey Groupie ik wil een vol biertje";
      customer.chatRemaining = 4;
      this.refreshBubble(customer);
      this.say("Hey Groupie ik wil een vol biertje", "error");
      return;
    }
    if (this.handItem?.customer && this.handItem.customer !== customer) return this.say("Maak eerst deze bestelling af.");
    if (!customer.accepted) {
      if (this.handItem && !this.trayEquipped && !(this.handItem.kind === "drink" && this.handItem.unassigned)) {
        this.say("Neem eerst de bestelling op.");
        return;
      }
      customer.accepted = true;
      customer.wait = 0;
      this.activeCustomer = customer;
      this.say(`Bestelling opgenomen voor Lid ${customer.index + 1}: ${customer.order.items.map((item) => PRODUCTS[item.productId].name).join(" + ")}.`, "success");
      this.refreshBubble(customer);
      if (this.tutorialActive && this.tutorialStep === 0) this.setTutorialStep(1);
      return;
    }
    this.activeCustomer = customer;
    if (this.handItem?.kind === "drink" && (this.handItem.stale || this.handItem.age >= SPOIL_SECONDS)) {
      if (this.handItem.orderItem) this.handItem.orderItem.prepared = false;
      customer.chatLine = "Gast, dit bier is dood ouwe";
      customer.chatRemaining = 4;
      this.refreshBubble(customer);
      this.say("Het Lid weigert het bedorven bier. Gooi het in de prullenbak!", "error");
      return;
    }
    let match;
    if (this.trayEquipped && !this.handItem) {
      match = customer.order.items.find((item) => !item.delivered && this.trayItems.some((entry) =>
        entry.productId === item.productId && (!entry.customer || entry.customer === customer)
        && (!entry.orderItem || entry.orderItem === item)
      ));
      if (!match) {
        this.say("Er staat geen biertje voor dit Lid op het blad.");
        return;
      }
      const matchingIndices = this.trayItems
        .map((entry, idx) => ({ entry, idx }))
        .filter(({ entry }) => entry.productId === match.productId
          && (!entry.customer || entry.customer === customer)
          && (!entry.orderItem || entry.orderItem === match));
      const chosen = matchingIndices.find(({ entry }) => !entry.stale && (entry.age ?? 0) < SPOIL_SECONDS) ?? matchingIndices[0];
      const trayItem = chosen.entry;
      if (trayItem.stale || trayItem.age >= SPOIL_SECONDS) {
        if (trayItem.orderItem) trayItem.orderItem.prepared = false;
        customer.chatLine = "Gast, dit bier is dood ouwe";
        customer.chatRemaining = 4;
        this.refreshBubble(customer);
        this.updateTrayVisuals();
        this.say("Het Lid weigert het bedorven bier op je blad. Gooi het in de prullenbak!", "error");
        return;
      }
      this.trayItems.splice(chosen.idx, 1);
      match.prepared = true;
      this.updateTrayVisuals();
    } else {
      if (!this.handItem) {
        this.say("Dit Lid wacht op de producten van de bon.");
        return;
      }
      const unassignedDrink = this.handItem.kind === "drink" && this.handItem.unassigned;
      match = customer.order.items.find((item) => item.productId === this.handItem.productId
        && (item.prepared || unassignedDrink) && !item.delivered);
      if (match && unassignedDrink) match.prepared = true;
    }
    if (!match) {
      this.say("Dat klopt niet met deze bestelling. Het item blijft in je hand.", "error");
      return;
    }
    match.delivered = true;
    if (PRODUCTS[match.productId].kind === "drink") {
      customer.drinksServed += 1;
      customer.drinkQueue.push({ productId: match.productId, elapsed: 0, duration: Phaser.Math.FloatBetween(16, 25), fill: 1 });
      customer.iconBubble.setVisible(false);
      if (customer.drinksServed >= 2 && !customer.dancing) {
        customer.dancing = true;
        this.say(`Lid ${customer.index + 1} heeft er twee op en gaat dansen!`);
      }
    }
    if (!this.trayEquipped || this.handItem) this.handItem = null;
    if (!customer.dancing) this.say(`${PRODUCTS[match.productId].name} geserveerd!`, "success");
    if (customer.order.items.every((item) => item.delivered)) this.finishOrder(customer);
  }

  interactStation(station) {
    if (station.type === "tray") return this.interactTray();
    if (["tap", "glass", "bottle"].includes(station.type) && !this.isStationAccessible(station)) {
      return this.say("Ga aan de kant van de pijl staan om deze werkplek te gebruiken.", "error");
    }
    if (station.type === "bin") {
      return this.useBin();
    }
    if (!this.activeCustomer?.order && !["glass", "tap", "bottle"].includes(station.type)) {
      return this.say("Neem eerst een bestelling op bij een Lid.");
    }
    if (station.type === "glass") return this.takeGlass(station.productId);
    if (station.type === "tap") return this.useTap(station);
    if (station.type === "bottle") return this.useBottle(station);
    if (station.type === "snacks") return this.takeSnack();
    if (station.type === "fryer") return this.useFryer();
    if (station.type === "plate") return this.plateSnack();
  }

  useBin() {
    let discardedHand = false;
    if (this.handItem) {
      if (this.handItem.orderItem) this.handItem.orderItem.prepared = false;
      this.handItem = null;
      discardedHand = true;
    }
    let discardedTrayCount = 0;
    if (this.trayEquipped) {
      const freshItems = [];
      this.trayItems.forEach((item) => {
        if (item.stale || item.age >= SPOIL_SECONDS) {
          if (item.orderItem) item.orderItem.prepared = false;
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
    if (discardedHand && discardedTrayCount > 0) {
      return this.say(`Item en ${discardedTrayCount} bedorven biertje${discardedTrayCount === 1 ? "" : "s"} van het blad weggegooid.`, "success");
    }
    if (discardedHand) return this.say("Weggegooid in de prullenbak.", "success");
    if (discardedTrayCount > 0) {
      return this.say(`${discardedTrayCount} bedorven biertje${discardedTrayCount === 1 ? "" : "s"} van het blad in de prullenbak gegooid.`, "success");
    }
    if (this.trayEquipped && this.trayItems.length > 0) {
      return this.say("Er staan geen bedorven biertjes op je blad.");
    }
    return this.say("De afvalbak is leeg.");
  }

  interactTray() {
    if (this.handItem?.kind === "partialDrink") {
      return this.say("Een halfvol biertje kan niet op het bierblad. Tap hem eerst vol.", "error");
    }
    if (this.handItem?.kind === "drink") {
      if (this.handItem.stale || this.handItem.age >= SPOIL_SECONDS) {
        return this.say("Bedorven bier kan niet op het bierblad. Gooi het in de prullenbak!", "error");
      }
      if (this.trayOwnerIndex !== null && !this.trayEquipped) return this.say("Het bierblad is al in gebruik.");
      if (this.trayItems.length >= 12) return this.say("Het bierblad zit vol. Serveer eerst een paar biertjes.");
      this.trayItems.push(this.handItem);
      const productName = PRODUCTS[this.handItem.productId].name;
      this.handItem = null;
      this.updateTrayVisuals();
      return this.say(`${productName} op het bierblad gezet.`, "success");
    }
    if (this.handItem) return this.say("Zet eerst het item uit je hand weg voordat je het bierblad gebruikt.");
    if (this.trayOwnerIndex !== null && !this.trayEquipped) return this.say("Het bierblad is al in gebruik.");
    if (this.trayEquipped) {
      this.trayEquipped = false;
      this.say(`Het bierblad staat achter de bar (${this.trayItems.length}/12).`);
    } else {
      this.trayEquipped = true;
      this.say("Bierblad gepakt. Er passen 12 biertjes op.");
    }
    this.updateTrayVisuals();
  }

  nextPending(kind) {
    return this.activeCustomer?.order?.items.find((item) => PRODUCTS[item.productId].kind === kind && !item.prepared && !item.delivered);
  }

  takeGlass(productId) {
    if (this.handItem) return this.say("Je handen zijn vol.");
    if (this.trayEquipped && this.trayItems.length >= 12) return this.say("Het bierblad zit vol. Serveer eerst een paar biertjes.");
    this.handItem = { kind: "glass", productId, customer: this.activeCustomer, onTray: this.trayEquipped };
    this.say(`${PRODUCTS[productId].glass} gepakt. Zoek de tap voor ${PRODUCTS[productId].name}.`);
  }

  useTap(station) {
    const productId = station.productId;
    if (this.handItem?.kind === "partialDrink") {
      if (this.handItem.productId === "stroh") return this.say("Stroh 80 komt uit de fles, niet uit de biertap.", "error");
      if (this.handItem.productId !== productId) {
        return this.say(`Verkeerde tap. Tap bij bij ${PRODUCTS[this.handItem.productId].name}.`, "error");
      }
      this.handItem = {
        kind: "pouring",
        productId,
        fill: this.handItem.fill,
        elapsed: this.handItem.fill * POUR_DURATION,
        orderItem: this.handItem.orderItem,
        customer: this.handItem.customer,
        onTray: this.handItem.onTray,
        station
      };
      return this.say(`${PRODUCTS[productId].name} wordt verder bijgetapt...`);
    }
    if (this.handItem?.kind !== "glass") return this.say("Pak eerst het juiste glas uit het glazenrek.");
    if (this.handItem.productId === "stroh") return this.say("Stroh 80 komt uit de fles, niet uit de biertap.", "error");
    if (this.handItem.productId !== productId) return this.say(`Verkeerd glas. Pak een ${PRODUCTS[productId].glass}.`, "error");
    const customer = this.handItem.customer ?? this.activeCustomer;
    const item = customer?.order?.items.find((entry) => entry.productId === productId && !entry.prepared && !entry.delivered) ?? null;
    this.handItem = {
      kind: "pouring",
      productId,
      fill: 0,
      elapsed: 0,
      orderItem: item,
      customer: item ? customer : null,
      onTray: this.trayEquipped,
      station
    };
    this.say(`${PRODUCTS[productId].name} wordt getapt...`);
  }

  useBottle(station) {
    const productId = station.productId;
    if (this.handItem?.kind === "partialDrink") {
      if (this.handItem.productId !== productId || productId !== "stroh") {
        return this.say("Deze fles hoort niet bij dit drankje.", "error");
      }
      this.handItem = {
        kind: "pouring",
        productId,
        fill: this.handItem.fill,
        elapsed: this.handItem.fill * POUR_DURATION,
        orderItem: this.handItem.orderItem,
        customer: this.handItem.customer,
        onTray: this.handItem.onTray,
        station
      };
      return this.say("Stroh 80 wordt verder bijgeschonken...");
    }
    if (this.handItem?.kind !== "glass" || this.handItem.productId !== productId) return this.say(`Pak eerst het ${PRODUCTS[productId].glass}.`, "error");
    if (productId !== "stroh") return this.say("Deze fles hoort niet bij dit drankje.", "error");
    const customer = this.handItem.customer ?? this.activeCustomer;
    const item = customer?.order?.items.find((entry) => entry.productId === "stroh" && !entry.prepared && !entry.delivered) ?? null;
    this.handItem = {
      kind: "pouring",
      productId,
      fill: 0,
      elapsed: 0,
      orderItem: item,
      customer: item ? customer : null,
      onTray: this.trayEquipped,
      station
    };
    this.say("Stroh 80 wordt ingeschonken...");
  }

  takeSnack() {
    if (this.handItem) return this.say("Je handen zijn vol.");
    if (this.fryer) return this.say("De frituur is nog bezig. Houd de timer in de gaten.");
    const item = this.nextPending("snack");
    if (!item) return this.say("Deze bon heeft geen snack meer nodig.");
    this.handItem = { kind: "rawSnack", productId: item.productId };
    this.say(`${PRODUCTS[item.productId].name} gepakt. Leg hem in de frituur.`);
  }

  useFryer() {
    if (this.handItem?.kind === "rawSnack") {
      if (this.fryer) return this.say("De frituur is al bezet.");
      this.fryer = { productId: this.handItem.productId, state: "cooking", elapsed: 0 };
      this.handItem = null;
      this.fryerLabel = this.add.text(this.project(5, 1).x, this.project(5, 1).y - 59, "FRITUREN", {
        fontSize: "9px", fontStyle: "bold", color: "#fff2d6", backgroundColor: "#27392e", padding: { x: 4, y: 2 }
      }).setOrigin(0.5).setDepth(901);
      this.say("De snack zit in de frituur. Haal hem er rond 4 seconden uit!");
      return;
    }
    if (!this.fryer) return this.say("Pak eerst een snack uit de voorraad.");
    if (this.fryer.state === "cooking") return this.say("Nog niet klaar. De timer loopt.");
    const fried = this.fryer;
    this.fryer = null;
    this.fryerGraphic.clear();
    this.fryerLabel?.destroy();
    this.fryerLabel = null;
    this.handItem = { kind: fried.state === "burnt" ? "burnt" : "cookedSnack", productId: fried.productId };
    this.say(fried.state === "burnt" ? "Aangebrand! Gooi hem weg en maak een nieuwe." : "Mooi goudbruin. Leg hem op een broodje of bordje.");
  }

  plateSnack() {
    if (this.handItem?.kind !== "cookedSnack") return this.say("Haal eerst een gare snack uit de frituur.");
    const item = this.activeCustomer.order.items.find((entry) => entry.productId === this.handItem.productId && !entry.prepared && !entry.delivered);
    if (!item) return this.say("Deze snack staat niet op de bon.");
    item.prepared = true;
    this.handItem = { kind: "snack", productId: item.productId };
    this.say(`${PRODUCTS[item.productId].name} opgemaakt. Serveer hem bij het juiste Lid.`);
  }

  finishOrder(customer) {
    const size = customer.order.items.length;
    const earned = Math.min(3, size, this.level.goal - this.pieces - this.pendingPieces);
    const tip = customer.wait < this.level.tipFast ? 3 : customer.wait < this.level.tipMid ? 2 : customer.wait < this.level.tipSlow ? 1 : 0;
    this.tips += tip;
    this.ordersServed += 1;
    customer.order = null;
    customer.accepted = false;
    customer.wait = 0;
    customer.nextOrderIn = Phaser.Math.FloatBetween(this.level.orderDelay[0], this.level.orderDelay[1]);
    customer.orderAtBar = false;
    customer.bubble.setVisible(false);
    this.players.forEach((player) => {
      if (player.activeCustomer === customer) player.activeCustomer = null;
    });
    if (this.selectedOrderCustomer === customer) this.selectedOrderCustomer = null;
    this.launchPuzzlePieces(customer, earned);
    this.say(`Bon compleet: ${earned} puzzelstuk${earned === 1 ? "" : "ken"} verdiend. Fooi +€${tip}!`, "success");
    if (this.tutorialActive && this.tutorialStep === 2) this.finishTutorial(true);
  }

  completeLevel() {
    this.completed = true;
    delete document.body.dataset.phoneControls;
    this.releaseVirtualMove();
    try {
      const unlocked = Math.max(this.levelIndex + 1, Number(localStorage.getItem("groupieCookedUnlocked") || 0));
      localStorage.setItem("groupieCookedUnlocked", String(Math.min(LEVELS.length - 1, unlocked)));
    } catch { /* Progress still works for this session if storage is unavailable. */ }
    const g = this.add.graphics().setDepth(1200);
    g.fillStyle(0x122019, 0.86);
    g.fillRect(0, 0, 1120, 720);
    g.fillStyle(0xf4c655);
    g.fillRoundedRect(320, 220, 480, 280, 12);
    g.fillStyle(0x213329);
    g.fillRoundedRect(328, 228, 464, 264, 9);
    this.add.text(560, 286, "DIENST GESLAAGD", { fontSize: "16px", fontStyle: "bold", color: "#f4c655", letterSpacing: 3 }).setOrigin(0.5).setDepth(1201);
    this.add.text(560, 337, "De puzzel is compleet!", { fontFamily: "Georgia, serif", fontSize: "36px", color: "#f7eedc" }).setOrigin(0.5).setDepth(1201);
    const total = Math.floor(this.elapsed);
    const duration = `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
    this.add.text(560, 382, `BONNEN ${this.ordersServed}  ·  FOOI €${this.tips}  ·  DIENST ${duration}`, {
      fontSize: "13px", fontStyle: "bold", color: "#d8dfce"
    }).setOrigin(0.5).setDepth(1201);
    const nextLabel = this.levelIndex < LEVELS.length - 1 ? "VOLGEND LEVEL" : "TERUG NAAR MENU";
    const button = this.add.rectangle(560, 427, 230, 52, 0xe84f3b).setDepth(1201).setInteractive({ useHandCursor: true });
    this.add.text(560, 427, nextLabel, { fontSize: "14px", fontStyle: "bold", color: "#fff5df", letterSpacing: 1 }).setOrigin(0.5).setDepth(1202);
    button.on("pointerdown", () => {
      if (this.levelIndex < LEVELS.length - 1) {
        this.scene.start("layout", {
          level: this.levelIndex + 1,
          deviceMode: this.deviceMode,
          playerCount: this.playerCount,
          tutorialEnabled: this.tutorialEnabled
        });
      }
      else this.scene.start("menu");
    });
  }

  togglePause() {
    if (this.completed) return;
    this.paused = !this.paused;
    if (this.paused) {
      delete document.body.dataset.phoneControls;
      this.releaseVirtualMove();
      this.pauseShade = this.add.rectangle(560, 360, 1120, 720, 0x101a15, 0.82).setDepth(1100);
      this.pauseText = this.add.text(560, 310, "EVEN OP ADEM KOMEN", {
        fontFamily: "Georgia, serif", fontSize: "38px", color: "#f7eedc"
      }).setOrigin(0.5).setDepth(1101);
      this.pauseHint = this.add.text(560, 376, "Druk op Esc om verder te gaan", {
        fontSize: "15px", color: "#f4c655"
      }).setOrigin(0.5).setDepth(1101);
      const menu = this.add.text(560, 440, "TERUG NAAR MENU", { fontSize: "13px", color: "#d8dfce" })
        .setOrigin(0.5).setDepth(1101).setInteractive({ useHandCursor: true });
      menu.on("pointerdown", () => this.scene.start("menu"));
    } else {
      if (this.deviceMode === "phone") {
        document.body.dataset.phoneControls = "active";
        this.updatePhoneControlLayout();
      }
      this.pauseShade?.destroy();
      this.pauseText?.destroy();
      this.pauseHint?.destroy();
      this.children.list.filter((child) => child.text === "TERUG NAAR MENU").forEach((child) => child.destroy());
    }
  }

  say(message, tone = "neutral") {
    this.feedback = message;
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
  }
}
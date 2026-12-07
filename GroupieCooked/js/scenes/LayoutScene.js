import { soundEffects } from "../audio/soundEffects.js";
import { LEVELS, PRODUCTS } from "../data/products.js";
import { getPlayerRole, isDevReturnActive, syncDocumentTitle } from "../data/upgrades.js";
import {
  createDefaultLayout,
  loadBarLayout,
  saveBarLayout,
  validateLayoutAccessibility
} from "../data/barLayout.js";
import { drawBarTile } from "./barCounterGraphics.js";

const GRID = { columns: 14, rows: 9, tileWidth: 64, tileHeight: 50, originX: 144, originY: 134 };
const ACCESS_SIDES = ["north", "east", "south", "west"];
const ACCESS_SIDE_VECTORS = {
  north: { x: 0, y: -1 },
  east: { x: 1, y: 0 },
  south: { x: 0, y: 1 },
  west: { x: -1, y: 0 }
};
const UI_FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const TEXT_RES = typeof window !== "undefined" ? Math.min(Math.max(window.devicePixelRatio || 2, 2), 3) : 2;

const BAR_ATTACHED_TYPES = new Set(["tap", "glass", "bottle", "tray", "bin", "phone"]);
const ON_COUNTER_STATION_TYPES = new Set(["tap", "glass", "bottle", "tray", "snacks", "fryer", "plate", "phone", "bin"]);

export class LayoutScene extends Phaser.Scene {
  constructor() {
    super("layout");
  }

  init(data) {
    this.levelIndex = data.level ?? 0;
    this.deviceMode = data.deviceMode ?? "laptop";
    this.playerCount = data.playerCount === 2 && this.deviceMode === "laptop" ? 2 : 1;
    this.tutorialEnabled = data.tutorialEnabled === true;
    this.role = data.role ?? getPlayerRole();
    this.isSjaars = this.role === "sjaars";
    this.level = LEVELS[this.levelIndex];
    this.layout = loadBarLayout(this.levelIndex, this.level);
  }

  create() {
    delete document.body.dataset.activeScene;
    delete document.body.dataset.phonePub;
    delete document.body.dataset.phoneControls;
    syncDocumentTitle(this.role);
    if (this.scale.width !== 1120 || this.scale.height !== 720) {
      this.scale.setGameSize(1120, 720);
    }
    this.scale.refresh();
    this.add.rectangle(560, 360, 1120, 720, 0x0e0c0b);
    this.input.dragDistanceThreshold = 5;
    this.input.dragTimeThreshold = 0;
    this.drawGrid();
    this.add.text(28, 18, `BAR INDELEN  /  LEVEL ${this.levelIndex + 1}: ${this.level.title.toUpperCase()}`, {
      fontFamily: UI_FONT, fontSize: "16px", fontStyle: "bold", color: "#f4c655", letterSpacing: 1.5, resolution: TEXT_RES
    });
    this.add.text(28, 45, "Sleep bardelen (incl. tap, glas, bierblad, afvalbak & telefoon), snacks en tafels vrij naar elke tegel.", {
      fontFamily: UI_FONT, fontSize: "12px", color: "#f7eedc", resolution: TEXT_RES
    });
    this.add.text(28, 65, this.isSjaars
      ? "Selecteer tap/glas/fles voor R / DRAAI PIJL · Sleep ook GROUPIE PLEK naar waar je Groupie moet wachten."
      : "Selecteer tap/glas/fles en draai de gele pakpijl met R of DRAAI PIJL.", {
      fontFamily: UI_FONT, fontSize: "11px", color: "#c7baad", resolution: TEXT_RES
    });

    this.validationOverlay = this.add.graphics().setDepth(500);
    this.selectionOverlay = this.add.graphics().setDepth(505);
    this.dragPreviewOverlay = this.add.graphics().setDepth(495);
    this.status = this.add.text(28, 646, "", {
      fontFamily: UI_FONT, fontSize: "12px", fontStyle: "bold", color: "#f4c655", resolution: TEXT_RES
    });
    this.warningText = this.add.text(28, 672, "", {
      fontFamily: UI_FONT, fontSize: "12px", fontStyle: "bold", color: "#ff8b79", resolution: TEXT_RES
    });

    this.drawPieces();
    const devReturn = isDevReturnActive();
    this.addButton(516, 622, 126, "DRAAI PIJL", () => this.rotateSelectedAccess(), 0x241715);
    this.addButton(682, 622, 182, "STANDAARD HERSTELLEN", () => {
      soundEffects.playPop();
      this.layout = createDefaultLayout(this.level);
      this.drawPieces();
      this.status.setText("Standaardindeling hersteld.");
    }, 0x241715);
    this.addButton(866, 622, devReturn ? 162 : 130, devReturn ? "TERUG NAAR DEV" : "TERUG", () => {
      soundEffects.playPop();
      if (devReturn) {
        window.location.href = "./dev.html";
      } else {
        this.scene.start("menu", { role: this.role });
      }
    }, 0x241715);
    this.addButton(1000, 676, 190, "OPSLAAN & SPELEN", () => this.saveAndPlay(), 0x8e1916);
    this.input.keyboard.on("keydown-R", () => this.rotateSelectedAccess());
  }

  drawGrid() {
    const g = this.add.graphics();
    g.fillStyle(0x1b1311);
    g.fillRect(112, 109, GRID.columns * GRID.tileWidth, GRID.rows * GRID.tileHeight);
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.columns; col += 1) {
        const { x, y } = this.project(col, row);
        const tone = (col + row) % 2 ? 0x5c4129 : 0x715236;
        this.drawDiamond(g, x, y, tone);
      }
    }
    g.fillStyle(0x30251e);
    g.fillRect(100, 91, 920, 30);
    g.fillRect(100, 559, 920, 28);
    g.fillRect(100, 121, 18, 438);
    g.fillRect(1002, 121, 18, 438);
    g.lineStyle(2, 0xc2955a, 0.9);
    g.strokeRect(100, 91, 920, 496);
    g.lineStyle(1, 0xd2a76b, 0.65);
    g.lineBetween(112, 116, 1008, 116);
    g.setDepth(1);
  }

  drawDiamond(g, x, y, color) {
    g.fillStyle(color);
    g.fillRect(x - GRID.tileWidth / 2, y - GRID.tileHeight / 2, GRID.tileWidth, GRID.tileHeight);
    g.lineStyle(1, 0x594a35, 0.35);
    g.strokeRect(x - GRID.tileWidth / 2, y - GRID.tileHeight / 2, GRID.tileWidth, GRID.tileHeight);
  }

  project(col, row) {
    return {
      x: GRID.originX + col * GRID.tileWidth,
      y: GRID.originY + row * GRID.tileHeight
    };
  }

  gridPosition(x, y) {
    return {
      col: Phaser.Math.Clamp(Math.round((x - GRID.originX) / GRID.tileWidth), 0, GRID.columns - 1),
      row: Phaser.Math.Clamp(Math.round((y - GRID.originY) / GRID.tileHeight), 0, GRID.rows - 1)
    };
  }

  drawPieces() {
    if (this.selectedItem && !this.layout.stations.includes(this.selectedItem)) this.selectedItem = null;
    this.pieces?.forEach((piece) => piece.container.destroy());
    this.pieces = [];

    const pairedStations = new Set();
    this.layout.counters.forEach((counter, index) => {
      const attachedStation = this.layout.stations.find((station) =>
        BAR_ATTACHED_TYPES.has(station.type)
        && station.col === counter.col
        && station.row === counter.row
      );
      if (attachedStation) {
        pairedStations.add(attachedStation);
        this.addPiece("barUnit", counter, index, attachedStation);
      } else {
        this.addPiece("counter", counter, index);
      }
    });

    this.layout.stations.forEach((item, index) => {
      if (pairedStations.has(item)) return;
      this.addPiece("station", item, index);
    });
    this.layout.furniture.forEach((item, index) => this.addPiece("furniture", item, index));
    if (this.isSjaars && this.layout.groupieSpot) {
      this.addPiece("groupieSpot", this.layout.groupieSpot, 0);
    }
    this.refreshValidation();
    this.updateSelectionOverlay();
  }

  updateSelectionOverlay() {
    this.selectionOverlay?.clear();
    if (!this.selectedItem || !this.layout.stations.includes(this.selectedItem)) return;
    const { x, y } = this.project(this.selectedItem.col, this.selectedItem.row);
    this.selectionOverlay.lineStyle(2.5, 0xf4c655, 0.95);
    this.selectionOverlay.strokeRoundedRect(x - 32, y - 25, 64, 50, 6);
  }

  refreshValidation() {
    const check = validateLayoutAccessibility(this.layout);
    this.validation = check;
    this.validationOverlay.clear();
    if (check.valid) {
      this.warningText.setText("Alle werkplekken en paden zijn goed bereikbaar.").setColor("#a8d58a");
      return;
    }
    check.blockedStations.forEach((station) => {
      const { x, y } = this.project(station.col, station.row);
      this.validationOverlay.lineStyle(3, 0xff5a4a, 0.95);
      this.validationOverlay.strokeRoundedRect(x - 30, y - 24, 60, 48, 6);
    });
    this.warningText.setText(`LET OP: ${check.issues[0]}`).setColor("#ff8b79");
  }

  drawStationFixture(g, station) {
    if (station.type === "glass") {
      this.drawGlassIcon(g, station.productId);
    } else if (station.type === "tap") {
      g.fillStyle(PRODUCTS[station.productId].color);
      g.fillRoundedRect(-5, -35, 10, 17, 3);
      g.lineStyle(2, 0xd8c9a7, 1);
      g.lineBetween(0, -35, 0, -43);
      g.lineBetween(0, -43, 8, -43);
      g.lineBetween(8, -43, 8, -37);
    } else if (station.type === "bottle") {
      g.fillStyle(0x956335);
      g.fillRoundedRect(-7, -34, 14, 17, 3);
      this.drawAccessArrow(g, station.accessSide ?? "north");
    } else if (station.type === "tray") {
      g.fillStyle(0x151517);
      g.fillRoundedRect(-15, -28, 30, 18, 6);
      g.lineStyle(2, 0xd90000, 1);
      g.strokeRoundedRect(-15, -28, 30, 18, 6);
    } else if (station.type === "snacks") {
      g.fillStyle(0xd7b36a);
      g.fillEllipse(0, -18, 24, 10);
      g.fillStyle(0xba6138);
      g.fillRoundedRect(-8, -24, 16, 7, 3);
    } else if (station.type === "fryer") {
      g.fillStyle(0x303a36);
      g.fillRoundedRect(-16, -30, 32, 18, 4);
      g.lineStyle(2, 0xd7a849, 1);
      g.strokeRoundedRect(-12, -26, 24, 10, 3);
    } else if (station.type === "plate") {
      g.fillStyle(0xe6ded0);
      g.fillEllipse(0, -18, 24, 8);
      g.lineStyle(1, 0x8e8779, 1);
      g.strokeEllipse(0, -18, 19, 6);
    } else if (station.type === "phone") {
      g.fillStyle(0x1b1f1e);
      g.fillRoundedRect(-10, -27, 20, 12, 3);
      g.fillStyle(0x2d3331);
      g.fillRoundedRect(-12, -31, 24, 6, 3);
      g.fillStyle(0xf4c655);
      g.fillCircle(0, -21, 3.8);
      g.fillStyle(0xe84f3b);
      g.fillCircle(6, -24, 1.5);
    } else {
      g.fillStyle(0x3a2a23);
      g.fillRoundedRect(-11, -30, 22, 18, 3);
      g.lineStyle(2, 0xd6a64c, 1);
      g.lineBetween(-8, -26, 8, -26);
    }
    if (station.type === "tap" || station.type === "glass") {
      this.drawAccessArrow(g, station.accessSide ?? "north");
    }
  }

  addPiece(kind, item, index, attachedStation = null) {
    const { x, y } = this.project(item.col, item.row);
    const onCounter = kind === "barUnit"
      || (kind === "station" && this.layout.counters.some((counter) => counter.col === item.col && counter.row === item.row));
    const container = this.add.container(x, y).setDepth(kind === "groupieSpot" ? 12 : 20 + y + (onCounter ? 10 : 0));
    const g = this.add.graphics();
    if (kind === "groupieSpot") {
      g.fillStyle(0x4b1817, 0.9);
      g.fillRoundedRect(-27, -20, 54, 40, 6);
      g.lineStyle(2, 0xf4c655, 0.95);
      g.strokeRoundedRect(-27, -20, 54, 40, 6);
      g.fillStyle(0xd92b24, 1);
      g.fillCircle(0, -6, 8);
      g.fillStyle(0xf4c655, 1);
      g.fillCircle(0, -6, 3);
      const badge = this.add.text(0, 13, "GROUPIE PLEK", {
        fontFamily: UI_FONT, fontSize: "6.5px", fontStyle: "bold", color: "#fff2d6",
        backgroundColor: "#631917", padding: { x: 2, y: 1 }, resolution: TEXT_RES
      }).setOrigin(0.5);
      container.add(badge);
    } else if (kind === "counter" || kind === "barUnit") {
      const hasNeighbor = (col, row) => this.layout.counters.some((counter) =>
        counter.col === item.col + col && counter.row === item.row + row
      );
      drawBarTile(g, 0, 0, {
        north: hasNeighbor(0, -1),
        east: hasNeighbor(1, 0),
        south: hasNeighbor(0, 1),
        west: hasNeighbor(-1, 0)
      });
      g.fillStyle(0x805a39);
      g.fillRect(-23, -3, 3, 14);
      g.fillRect(20, -3, 3, 14);
      if (attachedStation) {
        this.drawStationFixture(g, attachedStation);
        const badge = this.add.text(0, 17, attachedStation.name, {
          fontFamily: UI_FONT, fontSize: "7px", fontStyle: "bold", color: "#fff2d6",
          backgroundColor: "#241715", padding: { x: 2, y: 1 }, resolution: TEXT_RES
        }).setOrigin(0.5);
        container.add(badge);
      }
    } else if (kind === "furniture") {
      g.fillStyle(0x493122);
      g.fillEllipse(0, 16, 30, 10);
      g.fillStyle(0x805a39);
      g.fillRoundedRect(-4, -5, 8, 20, 2);
      g.fillStyle(0x65452e);
      g.fillEllipse(0, -7, 52, 18);
      g.fillStyle(0x9a6841);
      g.fillEllipse(0, -13, 52, 18);
      g.lineStyle(2, 0xc18a4d, 0.9);
      g.strokeEllipse(0, -13, 52, 18);
    } else {
      if (!onCounter) {
        if (item.type === "phone") {
          g.fillStyle(0x493122);
          g.fillEllipse(0, 14, 24, 8);
          g.fillStyle(0x805a39);
          g.fillRoundedRect(-3.5, -5, 7, 18, 2);
          g.fillStyle(0x65452e);
          g.fillEllipse(0, -7, 42, 15);
          g.fillStyle(0x9a6841);
          g.fillEllipse(0, -12, 42, 15);
          g.lineStyle(1.8, 0xc18a4d, 0.9);
          g.strokeEllipse(0, -12, 42, 15);
        } else {
          g.fillStyle(0x60432f);
          g.fillRoundedRect(-20, -10, 40, 18, 3);
          g.fillStyle(0x956b42);
          g.fillRoundedRect(-22, -14, 44, 6, 2);
        }
      }
      this.drawStationFixture(g, item);
      const badge = this.add.text(0, 17, item.name, {
        fontFamily: UI_FONT, fontSize: "7px", fontStyle: "bold", color: "#fff2d6",
        backgroundColor: "#241715", padding: { x: 2, y: 1 }, resolution: TEXT_RES
      }).setOrigin(0.5);
      container.add(badge);
    }
    container.addAt(g, 0);

    // Phaser Containers have displayOrigin = (width/2, height/2), so hitArea (0, 0, w, h)
    // aligns directly over the visual centered at local (0, 0).
    const sizeW = kind === "counter" || kind === "barUnit" || kind === "station" ? 64 : 60;
    const sizeH = kind === "groupieSpot" ? 48 : 50;
    container.setSize(sizeW, sizeH);
    const hitArea = (kind === "barUnit" || kind === "station")
      ? new Phaser.Geom.Rectangle(0, -18, sizeW, sizeH + 18)
      : new Phaser.Geom.Rectangle(0, 0, sizeW, sizeH);
    const piece = { kind, item, index, container, attachedStation };
    container.setInteractive({
      hitArea,
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      useHandCursor: true
    });
    this.input.setDraggable(container);
    const pieceLabel = kind === "barUnit"
      ? `bardeel (${attachedStation.name})`
      : kind === "counter"
        ? "barvak"
        : kind === "furniture"
          ? "tafel"
          : kind === "groupieSpot"
            ? "Groupie wachtplek"
            : item.name;
    container.on("dragstart", () => {
      this.dragging = piece;
      this.selectionOverlay?.clear();
      this.status.setText(`Geselecteerd: ${pieceLabel} (${item.col + 1},${item.row + 1}).`);
    });
    container.on("pointerdown", () => {
      const selectable = kind === "barUnit"
        ? attachedStation
        : kind === "station"
          ? item
          : null;
      if (!selectable || !["tap", "glass", "bottle"].includes(selectable.type)) return;
      this.selectedItem = selectable;
      this.updateSelectionOverlay();
      this.status.setText(`${selectable.name} geselecteerd. Draai de pakzijde met R of DRAAI PIJL.`);
    });
    container.on("drag", (_pointer, dragX, dragY) => {
      container.setPosition(dragX, dragY).setDepth(2000);
      const targetPos = this.gridPosition(dragX, dragY);
      const valid = (targetPos.col === item.col && targetPos.row === item.row)
        || Boolean(this.getSwappableBarPiece(piece, targetPos))
        || this.canPlace(piece, targetPos);
      const snap = this.project(targetPos.col, targetPos.row);
      this.dragPreviewOverlay.clear();
      this.dragPreviewOverlay.fillStyle(valid ? 0xf4c655 : 0xff5a4a, 0.22);
      this.dragPreviewOverlay.fillRoundedRect(snap.x - 31, snap.y - 24, 62, 48, 6);
      this.dragPreviewOverlay.lineStyle(2, valid ? 0xf4c655 : 0xff5a4a, 0.9);
      this.dragPreviewOverlay.strokeRoundedRect(snap.x - 31, snap.y - 24, 62, 48, 6);
    });
    container.on("dragend", () => {
      this.dragPreviewOverlay.clear();
      this.dropPiece(piece);
    });
    container.on("pointerover", () => {
      if (!this.dragging) {
        this.status.setText(kind === "barUnit" ? `${attachedStation.name} (bardeel)` : kind === "counter" ? "Barvak" : kind === "furniture" ? "Tafel" : kind === "groupieSpot" ? "Groupie wachtplek" : item.name);
      }
    });
    this.pieces.push(piece);
  }

  drawAccessArrow(g, side) {
    const vector = ACCESS_SIDE_VECTORS[side] ?? ACCESS_SIDE_VECTORS.north;
    const center = { x: vector.y === 0 ? vector.x * 12 : 18, y: vector.x === 0 ? vector.y * 12 : 10 };
    const start = { x: center.x - vector.x * 7, y: center.y - vector.y * 7 };
    const tip = { x: center.x + vector.x * 8, y: center.y + vector.y * 8 };
    const base = { x: tip.x - vector.x * 5, y: tip.y - vector.y * 5 };
    g.lineStyle(2.5, 0xffd166, 1);
    g.lineBetween(start.x, start.y, base.x, base.y);
    g.fillStyle(0xffd166, 1);
    g.fillTriangle(
      tip.x, tip.y,
      base.x - vector.y * 4, base.y + vector.x * 4,
      base.x + vector.y * 4, base.y - vector.x * 4
    );
  }

  rotateSelectedAccess() {
    if (!this.selectedItem || !["tap", "glass", "bottle"].includes(this.selectedItem.type)) {
      this.status.setText("Selecteer eerst een tap, glas of fles.");
      return;
    }
    soundEffects.playPop();
    const currentSide = this.selectedItem.accessSide ?? "north";
    const nextIndex = (ACCESS_SIDES.indexOf(currentSide) + 1) % ACCESS_SIDES.length;
    this.selectedItem.accessSide = ACCESS_SIDES[nextIndex];
    this.drawPieces();
    this.status.setText(`${this.selectedItem.name}: pakzijde naar ${this.selectedItem.accessSide}.`);
  }

  drawGlassIcon(g, productId) {
    const color = PRODUCTS[productId].color;
    g.fillStyle(0xe4eee0, 0.3);
    g.fillRoundedRect(-7, -43, 14, 24, 3);
    g.fillStyle(color, 1);
    g.fillRect(-5, -36, 10, 15);
    g.lineStyle(1.5, 0xe8edda, 1);
    g.strokeRoundedRect(-7, -43, 14, 24, 3);
  }

  getSwappableBarPiece(piece, position) {
    if (piece.kind !== "barUnit" && piece.kind !== "counter") return null;
    const { col, row } = position;
    if (col < 0 || col >= GRID.columns || row < 0 || row >= GRID.rows) return null;
    const sourceHasExtra = this.pieces.some((other) =>
      other !== piece && other.item.col === piece.item.col && other.item.row === piece.item.row
    );
    if (sourceHasExtra) return null;
    const atTarget = this.pieces.filter((other) =>
      other !== piece && other.item.col === col && other.item.row === row
    );
    if (atTarget.length !== 1) return null;
    const target = atTarget[0];
    return (target.kind === "barUnit" || target.kind === "counter") ? target : null;
  }

  dropPiece(piece) {
    this.dragging = null;
    const position = this.gridPosition(piece.container.x, piece.container.y);
    if (position.col === piece.item.col && position.row === piece.item.row) {
      const current = this.project(piece.item.col, piece.item.row);
      const onCounter = piece.kind === "barUnit"
        || (piece.kind === "station" && this.layout.counters.some((counter) => counter.col === piece.item.col && counter.row === piece.item.row));
      piece.container.setPosition(current.x, current.y).setDepth(piece.kind === "groupieSpot" ? 12 : 20 + current.y + (onCounter ? 10 : 0));
      this.updateSelectionOverlay();
      return;
    }

    const swapTarget = this.getSwappableBarPiece(piece, position);
    if (swapTarget) {
      soundEffects.playPop();
      const oldCol = piece.item.col;
      const oldRow = piece.item.row;
      piece.item.col = position.col;
      piece.item.row = position.row;
      if (piece.attachedStation) {
        piece.attachedStation.col = position.col;
        piece.attachedStation.row = position.row;
      }
      swapTarget.item.col = oldCol;
      swapTarget.item.row = oldRow;
      if (swapTarget.attachedStation) {
        swapTarget.attachedStation.col = oldCol;
        swapTarget.attachedStation.row = oldRow;
      }
      this.drawPieces();
      this.status.setText("Bardelen gewisseld. Sla op om te spelen.");
      return;
    }

    if (!this.canPlace(piece, position)) {
      soundEffects.playError();
      const current = this.project(piece.item.col, piece.item.row);
      const onCounter = piece.kind === "barUnit"
        || (piece.kind === "station" && this.layout.counters.some((counter) => counter.col === piece.item.col && counter.row === piece.item.row));
      piece.container.setPosition(current.x, current.y).setDepth(piece.kind === "groupieSpot" ? 12 : 20 + current.y + (onCounter ? 10 : 0));
      this.updateSelectionOverlay();
      const conflict = this.pieces.find((other) => other !== piece
        && other.item.col === position.col && other.item.row === position.row);
      const labelOf = (entry) => entry.kind === "groupieSpot"
        ? "Groupie plek"
        : entry.kind === "barUnit"
          ? entry.attachedStation.name
          : entry.kind;
      this.status.setText(conflict
        ? `${labelOf(piece)} geblokkeerd door ${labelOf(conflict)} (${position.col + 1},${position.row + 1}).`
        : `Tegel ${position.col + 1},${position.row + 1} is niet beschikbaar.`);
      return;
    }
    soundEffects.playPop();
    piece.item.col = position.col;
    piece.item.row = position.row;
    if (piece.attachedStation) {
      piece.attachedStation.col = position.col;
      piece.attachedStation.row = position.row;
    }
    this.drawPieces();
    this.status.setText("Indeling aangepast. Sla op om te spelen.");
  }

  canPlace(piece, position) {
    const { col, row } = position;
    if (col < 0 || col >= GRID.columns || row < 0 || row >= GRID.rows) return false;
    return !this.pieces.some((other) => {
      if (other === piece || other.item.col !== col || other.item.row !== row) return false;
      if (piece.kind === "barUnit" || other.kind === "barUnit") return true;
      if (piece.kind === "groupieSpot" || other.kind === "groupieSpot") return true;
      const stationType = piece.kind === "station" ? piece.item.type : other.item.type;
      const isStationCounterPair = (piece.kind === "station" && other.kind === "counter")
        || (piece.kind === "counter" && other.kind === "station");
      return !(isStationCounterPair && ON_COUNTER_STATION_TYPES.has(stationType));
    });
  }

  addButton(x, y, width, label, callback, color) {
    const button = this.add.rectangle(x, y, width, 40, color).setStrokeStyle(1, 0xffdf9a)
      .setInteractive({ useHandCursor: true }).setDepth(100);
    this.add.text(x, y, label, { fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold", color: "#fff8e9", resolution: TEXT_RES })
      .setOrigin(0.5).setDepth(101);
    button.on("pointerdown", callback);
  }

  saveAndPlay() {
    this.refreshValidation();
    if (!this.validation?.valid) {
      soundEffects.playError();
      this.status.setText("Los eerst de rode waarschuwing op voordat je start!");
      return;
    }
    try {
      soundEffects.playPop();
      saveBarLayout(this.levelIndex, this.layout);
      this.scene.start("pub", {
        level: this.levelIndex,
        deviceMode: this.deviceMode,
        playerCount: this.playerCount,
        tutorialEnabled: this.tutorialEnabled,
        role: this.role
      });
    } catch (error) {
      console.error("Could not save the GroupieCooked bar layout.", error);
      this.status.setText("Opslaan mislukt. Controleer of lokale opslag beschikbaar is.");
    }
  }
}

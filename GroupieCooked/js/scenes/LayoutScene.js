import { LEVELS, PRODUCTS } from "../data/products.js";
import { createDefaultLayout, loadBarLayout, saveBarLayout } from "../data/barLayout.js";

const GRID = { columns: 14, rows: 9, tileWidth: 76, tileHeight: 38, originX: 560, originY: 210 };
const CUSTOMER_CELLS = new Set(["1,7", "2,5", "4,7", "6,8", "9,5", "11,7", "11,4", "9,8", "5,4", "6,5", "3,5", "1,8"]);

export class LayoutScene extends Phaser.Scene {
  constructor() {
    super("layout");
  }

  init(data) {
    this.levelIndex = data.level ?? 0;
    this.level = LEVELS[this.levelIndex];
    this.layout = loadBarLayout(this.levelIndex, this.level);
  }

  create() {
    this.add.rectangle(560, 360, 1120, 720, 0x18251f);
    this.drawGrid();
    this.add.text(28, 22, `BAR INDELEN  /  LEVEL ${this.levelIndex + 1}`, {
      fontSize: "16px", fontStyle: "bold", color: "#f4c655", letterSpacing: 2
    });
    this.add.text(28, 50, "Sleep de barvakken, werkplekken en tafels naar een vrije tegel.", {
      fontSize: "12px", color: "#f7eedc"
    });
    this.add.text(28, 70, "Houd rij 3 links en rechts vrij als doorgang. Opslaan bewaart de indeling voor dit level.", {
      fontSize: "10px", color: "#b7c1ad"
    });
    this.status = this.add.text(28, 680, "", { fontSize: "12px", color: "#f4c655" });
    this.drawPieces();
    this.addButton(755, 675, 130, "RESET", () => {
      this.layout = createDefaultLayout(this.level);
      this.drawPieces();
      this.status.setText("Standaardindeling hersteld.");
    }, 0x405444);
    this.addButton(900, 675, 150, "TERUG", () => this.scene.start("menu"), 0x405444);
    this.addButton(1000, 624, 190, "OPSLAAN & SPELEN", () => this.saveAndPlay(), 0xe84f3b);
  }

  drawGrid() {
    const g = this.add.graphics();
    g.fillStyle(0x26392e);
    g.fillRect(0, 100, 1120, 580);
    for (let col = 0; col < GRID.columns; col += 1) {
      for (let row = 0; row < GRID.rows; row += 1) {
        const { x, y } = this.project(col, row);
        const tone = (col + row) % 2 ? 0x8c704a : 0x987b52;
        this.drawDiamond(g, x, y, tone);
      }
    }
    g.setDepth(1);
  }

  drawDiamond(g, x, y, color) {
    g.fillStyle(color);
    g.fillPoints([
      { x, y: y - GRID.tileHeight / 2 },
      { x: x + GRID.tileWidth / 2, y },
      { x, y: y + GRID.tileHeight / 2 },
      { x: x - GRID.tileWidth / 2, y }
    ], true);
    g.lineStyle(1, 0x594a35, 0.35);
    g.strokePoints([
      { x, y: y - GRID.tileHeight / 2 },
      { x: x + GRID.tileWidth / 2, y },
      { x, y: y + GRID.tileHeight / 2 },
      { x: x - GRID.tileWidth / 2, y }
    ], true);
  }

  project(col, row) {
    return {
      x: GRID.originX + (col - row) * GRID.tileWidth / 2,
      y: GRID.originY + (col + row) * GRID.tileHeight / 2
    };
  }

  gridPosition(x, y) {
    const horizontal = (x - GRID.originX) / (GRID.tileWidth / 2);
    const vertical = (y - GRID.originY) / (GRID.tileHeight / 2);
    return {
      col: Phaser.Math.Clamp(Math.round((horizontal + vertical) / 2), 0, GRID.columns - 1),
      row: Phaser.Math.Clamp(Math.round((vertical - horizontal) / 2), 0, GRID.rows - 1)
    };
  }

  drawPieces() {
    this.pieces?.forEach((piece) => piece.container.destroy());
    this.pieces = [];
    this.layout.counters.forEach((item, index) => this.addPiece("counter", item, index));
    this.layout.stations.forEach((item, index) => this.addPiece("station", item, index));
    this.layout.furniture.forEach((item, index) => this.addPiece("furniture", item, index));
  }

  addPiece(kind, item, index) {
    const { x, y } = this.project(item.col, item.row);
    const container = this.add.container(x, y).setDepth(20 + y);
    const g = this.add.graphics();
    if (kind === "counter") {
      g.fillStyle(0x523722);
      g.fillRoundedRect(-16, -8, 32, 16, 3);
      g.fillStyle(0x91683f);
      g.fillRoundedRect(-18, -13, 36, 7, 3);
      g.lineStyle(2, 0xc2955a, 1);
      g.strokeRoundedRect(-18, -13, 36, 7, 3);
    } else if (kind === "furniture") {
      g.fillStyle(0x533926);
      g.fillRect(-4, -2, 8, 18);
      g.fillStyle(0x9a6841);
      g.fillEllipse(0, -5, 48, 16);
      g.lineStyle(2, 0xc18a4d, 0.9);
      g.strokeEllipse(0, -5, 48, 16);
    } else {
      g.fillStyle(0x60432f);
      g.fillRoundedRect(-17, -10, 34, 16, 3);
      g.fillStyle(0x956b42);
      g.fillRoundedRect(-18, -14, 36, 6, 2);
      if (item.type === "glass") {
        this.drawGlassIcon(g, item.productId);
      } else if (item.type === "tap") {
        g.fillStyle(PRODUCTS[item.productId].color);
        g.fillRoundedRect(-5, -35, 10, 17, 3);
        g.lineStyle(2, 0xd8c9a7, 1);
        g.lineBetween(0, -35, 0, -43);
        g.lineBetween(0, -43, 8, -43);
        g.lineBetween(8, -43, 8, -37);
      } else if (item.type === "bottle") {
        g.fillStyle(0x956335);
        g.fillRoundedRect(-7, -34, 14, 17, 3);
      } else if (item.type === "tray") {
        g.fillStyle(0x151517);
        g.fillRoundedRect(-15, -28, 30, 18, 6);
        g.lineStyle(2, 0xd90000, 1);
        g.strokeRoundedRect(-15, -28, 30, 18, 6);
      } else {
        g.fillStyle(0x405a4b);
        g.fillRoundedRect(-10, -33, 20, 16, 3);
      }
    }
    container.add(g);
    container.setSize(32, 18);
    const piece = { kind, item, index, container };
    container.setInteractive(new Phaser.Geom.Rectangle(-16, -9, 32, 18), Phaser.Geom.Rectangle.Contains);
    this.input.setDraggable(container);
    container.on("dragstart", () => {
      this.dragging = piece;
      this.status.setText(`Geselecteerd: ${kind === "counter" ? "barvak" : kind === "furniture" ? "tafel" : item.name} (${item.col + 1},${item.row + 1}).`);
    });
    container.on("drag", (pointer, dragX, dragY) => {
      container.setPosition(dragX, dragY).setDepth(2000);
    });
    container.on("dragend", () => this.dropPiece(piece));
    container.on("pointerover", () => this.status.setText(kind === "counter" ? "Barvak" : kind === "furniture" ? "Tafel" : item.name));
    this.pieces.push(piece);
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

  dropPiece(piece) {
    this.dragging = null;
    const position = this.gridPosition(piece.container.x, piece.container.y);
    if (!this.canPlace(piece, position)) {
      const current = this.project(piece.item.col, piece.item.row);
      piece.container.setPosition(current.x, current.y).setDepth(20 + current.y);
      const conflict = this.pieces.find((other) => other.item !== piece.item
        && other.item.col === position.col && other.item.row === position.row);
      this.status.setText(conflict
        ? `${piece.kind} (${piece.item.col + 1},${piece.item.row + 1}) geblokkeerd door ${conflict.kind} (${position.col + 1},${position.row + 1}).`
        : `Tegel ${position.col + 1},${position.row + 1} is niet beschikbaar.`);
      return;
    }
    piece.item.col = position.col;
    piece.item.row = position.row;
    this.drawPieces();
    this.status.setText("Indeling aangepast. Sla op om deze te bewaren.");
  }

  canPlace(piece, position) {
    const { col, row } = position;
    if (piece.kind === "counter" && (row < 1 || row > 3 || col < 1 || col > 12)) return false;
    if (piece.kind === "station" && row > 3) return false;
    if (piece.kind === "furniture" && (row < 4 || CUSTOMER_CELLS.has(`${col},${row}`))) return false;
    return !this.pieces.some((other) =>
      other.item !== piece.item && other.item.col === col && other.item.row === row
    );
  }

  addButton(x, y, width, label, callback, color) {
    const button = this.add.rectangle(x, y, width, 42, color).setStrokeStyle(1, 0xffdf9a)
      .setInteractive({ useHandCursor: true }).setDepth(100);
    this.add.text(x, y, label, { fontSize: "11px", fontStyle: "bold", color: "#fff8e9" })
      .setOrigin(0.5).setDepth(101);
    button.on("pointerdown", callback);
  }

  saveAndPlay() {
    try {
      saveBarLayout(this.levelIndex, this.layout);
      this.scene.start("pub", { level: this.levelIndex });
    } catch (error) {
      console.error("Could not save the GroupieCooked bar layout.", error);
      this.status.setText("Opslaan mislukt. Controleer of lokale opslag beschikbaar is.");
    }
  }
}

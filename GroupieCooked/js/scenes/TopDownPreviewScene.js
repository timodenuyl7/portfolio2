import { Character } from "../entities/Character.js";

export class TopDownPreviewScene extends Phaser.Scene {
  constructor() {
    super("topdown-preview");
  }

  create() {
    const g = this.add.graphics();
    g.fillStyle(0x151d1a);
    g.fillRect(0, 0, 1120, 720);
    this.drawStreet(g);
    this.drawPub(g);

    this.add.text(560, 34, "CAMERA-VOORBEELD", {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "13px", fontStyle: "bold",
      color: "#f4c655", letterSpacing: 3
    }).setOrigin(0.5);
    this.add.text(560, 65, "Recht van boven · kroeg met straat rondom", {
      fontFamily: "Georgia, serif", fontSize: "24px", color: "#f7eedc"
    }).setOrigin(0.5);
    this.add.text(560, 625, "Voorbeeldweergave — de huidige game is nog niet aangepast", {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "13px", color: "#c1cbbd"
    }).setOrigin(0.5);

    const back = this.add.rectangle(560, 675, 170, 42, 0x405444)
      .setStrokeStyle(1, 0x9ca981).setInteractive({ useHandCursor: true });
    this.add.text(560, 675, "TERUG NAAR MENU", {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "11px", fontStyle: "bold",
      color: "#f7eedc", letterSpacing: 1
    }).setOrigin(0.5);
    back.on("pointerdown", () => this.scene.start("menu"));
  }

  drawStreet(g) {
    g.fillStyle(0x242b26);
    g.fillRect(0, 108, 1120, 44);
    g.fillRect(0, 560, 1120, 48);
    g.fillStyle(0x505348);
    g.fillRect(0, 152, 1120, 20);
    g.fillRect(0, 540, 1120, 20);
    g.lineStyle(2, 0x8c8a6e, 0.65);
    g.lineBetween(0, 152, 1120, 152);
    g.lineBetween(0, 172, 1120, 172);
    g.lineBetween(0, 540, 1120, 540);
    g.lineBetween(0, 560, 1120, 560);

    g.fillStyle(0xd0b870, 0.38);
    for (let x = 70; x < 1120; x += 125) {
      g.fillRect(x, 128, 54, 2);
      g.fillRect(x, 583, 54, 2);
    }

    for (const x of [115, 1005]) {
      g.fillStyle(0x30332b);
      g.fillRoundedRect(x - 9, 132, 18, 12, 4);
      g.fillStyle(0xf4c655, 0.16);
      g.fillCircle(x, 138, 29);
      g.fillStyle(0x777765);
      g.fillRect(x - 2, 138, 4, 28);
      g.fillStyle(0xd7bd75);
      g.fillCircle(x, 133, 5);
      g.fillStyle(0x344c37);
      g.fillCircle(x - 29, 160, 12);
      g.fillCircle(x - 18, 156, 13);
      g.fillCircle(x - 7, 161, 11);
      g.fillCircle(x + 24, 160, 12);
      g.fillCircle(x + 35, 156, 13);
      g.fillCircle(x + 46, 161, 11);
    }
  }

  drawPub(g) {
    const x = 155;
    const y = 174;
    const width = 810;
    const height = 366;

    g.fillStyle(0x0d110f, 0.7);
    g.fillRoundedRect(x - 8, y - 8, width + 16, height + 16, 8);
    g.fillStyle(0x503b2b);
    g.fillRect(x, y, width, height);

    for (let row = 0; row < 7; row += 1) {
      for (let col = 0; col < 15; col += 1) {
        const tileX = x + 7 + col * 53;
        const tileY = y + 7 + row * 50;
        g.fillStyle((row + col) % 2 ? 0x624a35 : 0x6a5139, 0.62);
        g.fillRect(tileX, tileY, 51, 48);
      }
    }

    g.fillStyle(0x30251e);
    g.fillRect(x, y, width, 18);
    g.fillRect(x, y + height - 18, width, 18);
    g.fillRect(x, y, 18, height);
    g.fillRect(x + width - 18, y, 18, height);
    g.fillStyle(0x8b6744);
    g.fillRect(x + 18, y + 18, width - 36, 7);
    g.fillRect(x + 18, y + height - 25, width - 36, 7);
    g.fillRect(x + 18, y + 18, 7, height - 36);
    g.fillRect(x + width - 25, y + 18, 7, height - 36);

    this.add.text(x + 32, y + 36, "GROUPIEBAR", {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "12px", fontStyle: "bold",
      color: "#f4c655", letterSpacing: 2
    });

    this.drawCounter(g, 317, 270, 7);
    this.drawCharacter(543, 421, { isPlayer: true, seed: 1 });
    this.drawCharacter(396, 370, { hair: 0x684a35, skin: 0xb97555, seed: 2 });
    this.drawTable(g, 755, 397);
    this.drawTable(g, 843, 309);

    g.fillStyle(0x324a37);
    g.fillRect(548, 515, 22, 25);
    g.fillStyle(0x8a6e43);
    g.fillRect(576, 511, 16, 29);
    this.add.text(560, 491, "UITGANG", {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "9px", fontStyle: "bold",
      color: "#f4c655"
    }).setOrigin(0.5);
  }

  drawCounter(g, startX, y, count) {
    for (let index = 0; index < count; index += 1) {
      const x = startX + index * 64;
      g.fillStyle(0x38271d);
      g.fillRoundedRect(x + 3, y + 11, 58, 43, 4);
      g.fillStyle(0x91683f);
      g.fillRoundedRect(x, y, 60, 19, 4);
      g.lineStyle(2, 0xc2955a, 1);
      g.strokeRoundedRect(x, y, 60, 19, 4);
      if (index % 2 === 0) this.drawBeer(g, x + 30, y - 10);
    }
    this.add.text(startX + count * 32, y + 67, "DEZELFDE BARDELEN — BIER OP ELK VAK", {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "9px", fontStyle: "bold",
      color: "#f7eedc", letterSpacing: 1
    }).setOrigin(0.5);
  }

  drawBeer(g, x, y) {
    g.fillStyle(0xe9e9d8, 0.72);
    g.fillRoundedRect(x - 7, y - 10, 14, 21, 3);
    g.fillStyle(0xe2a52c);
    g.fillRoundedRect(x - 5, y - 6, 10, 15, 2);
    g.fillStyle(0xf7eedc);
    g.fillEllipse(x, y - 7, 13, 7);
    g.lineStyle(1.5, 0xe9e9d8, 0.9);
    g.strokeRoundedRect(x - 7, y - 10, 14, 21, 3);
  }

  drawCharacter(x, y, options) {
    const character = new Character(this, options);
    character.container.setPosition(x, y).setDepth(y);
  }

  drawTable(g, x, y) {
    g.fillStyle(0x33251c);
    g.fillRoundedRect(x - 28, y - 7, 56, 35, 12);
    g.fillStyle(0xa27447);
    g.fillRoundedRect(x - 34, y - 17, 68, 23, 12);
    g.lineStyle(2, 0xc18a4d, 0.9);
    g.strokeRoundedRect(x - 34, y - 17, 68, 23, 12);
    this.drawBeer(g, x, y - 21);
  }
}

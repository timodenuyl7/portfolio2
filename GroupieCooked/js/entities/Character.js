export class Character {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.isPlayer = Boolean(options.isPlayer);
    this.outfit = options.outfit ?? (this.isPlayer ? "groupie" : "member");
    this.gender = options.gender ?? "man";
    this.hair = options.hair ?? 0x33231e;
    this.skin = options.skin ?? 0xe5ae83;
    this.seed = options.seed ?? 0;
    this.container = scene.add.container(0, 0);
    this.art = scene.add.graphics();
    this.container.add(this.art);
    this.direction = "front";
    this.cheering = false;
    this.cheersSide = null;
    this.draw();
  }

  setDirection(direction) {
    if (this.direction === direction) return;
    this.direction = direction;
    this.draw();
  }

  setCheering(active, side = null) {
    if (this.cheering === active && this.cheersSide === side) return;
    this.cheering = active;
    this.cheersSide = side;
    this.draw();
  }

  draw() {
    const g = this.art;
    g.clear();
    g.fillStyle(0x101b16, 0.28);
    g.fillEllipse(0, -2, 36, 12);
    g.fillStyle(0x272b27);
    g.fillRoundedRect(-10, -13, 8, 15, 3);
    g.fillRoundedRect(2, -13, 8, 15, 3);
    const raiseLeft = this.cheering && this.cheersSide === "right";
    const raiseRight = this.cheering && this.cheersSide !== "right";
    if (this.outfit === "groupie") {
      g.fillStyle(0x111312);
      g.fillRoundedRect(-15, -43, 30, 34, 7);
      g.fillRoundedRect(-21, -37, 7, 18, 3);
      g.fillRoundedRect(14, -37, 7, 18, 3);
      g.fillStyle(this.skin);
      g.fillCircle(-17.5, -18, 3);
      g.fillCircle(17.5, -18, 3);
      if (this.direction === "back") {
        g.fillStyle(0xd90000, 1);
        g.fillPoints([
          { x: -15, y: -9 }, { x: -7, y: -9 }, { x: 2, y: -43 }, { x: -2, y: -43 }
        ], true);
        g.fillPoints([
          { x: -2, y: -43 }, { x: 5, y: -43 }, { x: 15, y: -9 }, { x: 7, y: -9 }
        ], true);
        g.fillPoints([
          { x: -8, y: -27 }, { x: -4, y: -32 }, { x: 9, y: -17 }, { x: 12, y: -11 }, { x: 4, y: -16 }
        ], true);
      } else {
        g.fillStyle(0xe7493a);
        g.fillCircle(-6, -34, 3);
        g.fillCircle(-2, -34, 3);
        g.fillTriangle(-9, -33, 1, -33, -4, -26);
        this.drawStar(g, 7, -33, 5, 2.4, 0xe7493a);
      }
    } else {
      g.fillStyle(0x111312);
      g.fillRoundedRect(-15, -43, 30, 34, 6);
      g.fillStyle(0xd94037);
      g.fillRect(-14, -33, 28, 12);
      g.fillStyle(0xf3eddf);
      g.fillTriangle(-6, -43, 6, -43, 0, -36);
      g.fillStyle(0x111312);
      if (raiseLeft) {
        g.fillPoints([{ x: -14, y: -35 }, { x: -20, y: -32 }, { x: -27, y: -46 }, { x: -21, y: -49 }], true);
        g.fillStyle(this.skin);
        g.fillCircle(-24, -48, 3.2);
        g.fillStyle(0x111312);
      } else {
        g.fillRoundedRect(-21, -37, 7, 18, 3);
        g.fillStyle(this.skin);
        g.fillCircle(-17.5, -18, 3);
        g.fillStyle(0x111312);
      }
      if (raiseRight) {
        g.fillPoints([{ x: 14, y: -35 }, { x: 20, y: -32 }, { x: 27, y: -46 }, { x: 21, y: -49 }], true);
        g.fillStyle(this.skin);
        g.fillCircle(24, -48, 3.2);
      } else {
        g.fillRoundedRect(14, -37, 7, 18, 3);
        g.fillStyle(this.skin);
        g.fillCircle(17.5, -18, 3);
      }
    }
    if (this.gender === "vrouw") {
      g.fillStyle(this.hair);
      g.fillRoundedRect(-15, -58, 7, 30, 3);
      g.fillRoundedRect(8, -58, 7, 30, 3);
    }
    g.fillStyle(this.skin);
    g.fillCircle(0, -50, 12);
    g.fillStyle(this.hair);
    if (this.gender === "vrouw") {
      g.fillEllipse(0, -58, 27, 14);
      g.fillCircle(11, -53, 7);
    } else if (this.seed % 3 === 0) {
      g.fillEllipse(0, -57, 27, 13);
    } else if (this.seed % 3 === 1) {
      g.fillRoundedRect(-13, -62, 26, 10, 5);
      g.fillRect(-12, -57, 5, 12);
    } else {
      g.fillEllipse(-1, -59, 22, 14);
      g.fillCircle(9, -54, 6);
    }
    if (this.direction !== "back") {
      const faceOffset = this.direction === "left" ? -3 : this.direction === "right" ? 3 : 0;
      g.fillStyle(0x34251f);
      g.fillCircle(-4 + faceOffset, -50, 1.4);
      g.fillCircle(4 + faceOffset, -50, 1.4);
      if (this.cheering) {
        g.fillStyle(0x8a3028);
        g.fillCircle(faceOffset, -44, 3);
      } else {
        g.lineStyle(1.5, 0x9a5147, 1);
        g.lineBetween(-2 + faceOffset, -44, 2 + faceOffset, -44);
      }
    }
  }

  drawStar(g, cx, cy, outer, inner, color) {
    const points = [];
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? outer : inner;
      const angle = -Math.PI / 2 + i * Math.PI / 5;
      points.push({ x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius });
    }
    g.fillStyle(color);
    g.fillPoints(points, true);
  }
}
import { soundEffects } from "../audio/soundEffects.js";
import { PUZZLE_GOAL } from "../data/products.js";
import { UPGRADE_CATALOG, buyUpgrade, getPlayerRole, getPuzzleBank, getUpgradeLevels, isDevReturnActive, syncDocumentTitle } from "../data/upgrades.js";

const UI_FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const TEXT_RES = typeof window !== "undefined" ? Math.min(Math.max(window.devicePixelRatio || 2, 2), 3) : 2;

export class ShopScene extends Phaser.Scene {
  constructor() {
    super("shop");
  }

  init(data = {}) {
    this.level = data.level ?? 0;
    this.deviceMode = data.deviceMode ?? "laptop";
    this.playerCount = data.playerCount ?? 1;
    this.tutorialEnabled = data.tutorialEnabled === true;
    this.role = data.role ?? getPlayerRole();
    this.returnTo = data.returnTo ?? "menu";
  }

  create() {
    delete document.body.dataset.activeScene;
    delete document.body.dataset.phonePub;
    delete document.body.dataset.phoneControls;
    syncDocumentTitle(this.role);
    if (this.scale.width !== 1120 || this.scale.height !== 720) {
      this.scale.setGameSize(1120, 720);
    }
    const { width, height } = this.scale;
    this.scale.refresh();

    const g = this.add.graphics();
    g.fillGradientStyle(0x161110, 0x161110, 0x0d0b0a, 0x0d0b0a, 1);
    g.fillRect(0, 0, width, height);
    g.fillStyle(0x7d1714, 0.25);
    g.fillRect(0, 190, width, 340);

    this.add.text(width / 2, 52, "PUZZELWINKEL", {
      fontFamily: "Georgia, serif", fontSize: "42px", color: "#f7eedc", resolution: TEXT_RES
    }).setOrigin(0.5);
    this.add.text(width / 2, 92, "Besteed verdiende puzzelstukjes aan blijvende bar-upgrades", {
      fontFamily: UI_FONT, fontSize: "14px", color: "#c7baad", resolution: TEXT_RES
    }).setOrigin(0.5);

    this.balanceBadge = this.add.text(width / 2, 132, "", {
      fontFamily: UI_FONT, fontSize: "15px", fontStyle: "bold", color: "#f4c655",
      backgroundColor: "#0e0c0b", padding: { x: 16, y: 7 }, resolution: TEXT_RES
    }).setOrigin(0.5);

    this.feedbackText = this.add.text(width / 2, 580, "", {
      fontFamily: UI_FONT, fontSize: "13px", fontStyle: "bold", color: "#a8d58a", resolution: TEXT_RES
    }).setOrigin(0.5);

    this.cardsGroup = this.add.container(0, 0);
    this.renderShop();

    const backX = this.returnTo === "nextLevel" ? width / 2 - 140 : width / 2;
    const devReturn = isDevReturnActive();
    this.addButton(backX, 646, devReturn ? 220 : 210, devReturn ? "TERUG NAAR DEV" : "TERUG NAAR MENU", 0x1f1614, () => {
      soundEffects.playPop();
      if (devReturn) window.location.href = "./dev.html";
      else this.scene.start("menu", { role: this.role });
    });

    if (this.returnTo === "nextLevel") {
      this.addButton(width / 2 + 140, 646, 230, "VOLGEND LEVEL INDELEN", 0x8e1916, () => {
        soundEffects.playPop();
        this.scene.start("layout", {
          level: this.level,
          deviceMode: this.deviceMode,
          playerCount: this.playerCount,
          tutorialEnabled: this.tutorialEnabled,
          role: this.role
        });
      });
    }
  }

  renderShop() {
    this.cardsGroup.removeAll(true);
    const bank = getPuzzleBank();
    const levels = getUpgradeLevels();
    this.balanceBadge.setText(`PUZZELSTUKJES BESCHIKBAAR: ${bank} STUKS (1 PUZZEL = ${PUZZLE_GOAL})`);

    UPGRADE_CATALOG.forEach((upgrade, index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const cx = 315 + col * 490;
      const cy = 262 + row * 195;
      const currentLevel = levels[upgrade.id] ?? 0;
      const maxed = currentLevel >= upgrade.maxLevel;
      const cost = maxed ? null : upgrade.costs[currentLevel];
      const affordable = !maxed && bank >= cost;

      const card = this.add.rectangle(cx, cy, 450, 168, 0x161110)
        .setStrokeStyle(2, maxed ? 0xd6a64c : affordable ? 0xe84f3b : 0x523c33);
      this.cardsGroup.add(card);

      this.cardsGroup.add(this.add.text(cx - 200, cy - 62, upgrade.name.toUpperCase(), {
        fontFamily: UI_FONT, fontSize: "16px", fontStyle: "bold", color: "#f7eedc", resolution: TEXT_RES
      }));
      this.cardsGroup.add(this.add.text(cx - 200, cy - 35, upgrade.description, {
        fontFamily: UI_FONT, fontSize: "12px", color: "#c7baad", resolution: TEXT_RES
      }));

      const currentLabel = `Nu: ${upgrade.formatValue(currentLevel)}`;
      const nextLabel = maxed ? "Maximaal" : `Volgende: ${upgrade.formatValue(currentLevel + 1)}`;
      this.cardsGroup.add(this.add.text(cx - 200, cy - 4, `${currentLabel}  ·  ${nextLabel}`, {
        fontFamily: UI_FONT, fontSize: "12px", fontStyle: "bold", color: "#f4c655", resolution: TEXT_RES
      }));

      const dots = this.add.graphics();
      for (let i = 0; i < upgrade.maxLevel; i += 1) {
        dots.fillStyle(i < currentLevel ? 0xd92b24 : 0x2a1f1c, 1);
        dots.fillRoundedRect(cx - 200 + i * 26, cy + 30, 20, 14, 4);
        dots.lineStyle(1, 0xd6a64c, 0.75);
        dots.strokeRoundedRect(cx - 200 + i * 26, cy + 30, 20, 14, 4);
      }
      this.cardsGroup.add(dots);

      const btnColor = maxed ? 0x261d19 : affordable ? 0x8e1916 : 0x241a18;
      const btn = this.add.rectangle(cx + 125, cy + 34, 166, 42, btnColor)
        .setStrokeStyle(1.5, maxed ? 0xd6a64c : affordable ? 0xe84f3b : 0x5c473e)
        .setInteractive({ useHandCursor: !maxed });
      const btnText = this.add.text(cx + 125, cy + 34, maxed ? "MAX LEVEL" : `KOOP · ${cost} STUKS`, {
        fontFamily: UI_FONT, fontSize: "12px", fontStyle: "bold",
        color: maxed ? "#a8d58a" : affordable ? "#fff8e9" : "#9ba79a", resolution: TEXT_RES
      }).setOrigin(0.5);
      this.cardsGroup.add(btn);
      this.cardsGroup.add(btnText);

      if (!maxed) {
        btn.on("pointerdown", () => {
          const result = buyUpgrade(upgrade.id);
          if (result.ok) {
            soundEffects.playUpgrade();
            this.feedbackText.setColor("#a8d58a").setText(`${upgrade.name} verbeterd naar niveau ${result.levels[upgrade.id]}!`);
            this.renderShop();
          } else {
            soundEffects.playError();
            this.feedbackText.setColor("#ff8b79").setText(result.reason);
          }
        });
      }
    });
  }

  addButton(x, y, width, label, color, callback) {
    const button = this.add.rectangle(x, y, width, 46, color)
      .setStrokeStyle(1, 0xffdf9a)
      .setInteractive({ useHandCursor: true });
    this.add.text(x, y, label, {
      fontFamily: UI_FONT, fontSize: "12px", fontStyle: "bold", color: "#fff8e9", resolution: TEXT_RES
    }).setOrigin(0.5);
    button.on("pointerdown", callback);
  }
}

import { soundEffects } from "../audio/soundEffects.js";
import { PUZZLE_GOAL } from "../data/products.js";
import {
  GROUPIE_UPGRADE_CATALOG,
  UPGRADE_CATALOG,
  buyGroupieUpgrade,
  buyUpgrade,
  getGroupieUpgradeLevels,
  getPlayerRole,
  getPuzzleBank,
  getUpgradeLevels,
  isDevReturnActive,
  syncDocumentTitle
} from "../data/upgrades.js";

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
    this.activeTab = this.role === "sjaars" && data.tab === "groupie" ? "groupie" : "player";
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
    g.fillRect(0, 158, width, 418);

    this.add.text(width / 2, 34, "PUZZELWINKEL", {
      fontFamily: "Georgia, serif", fontSize: "36px", color: "#f7eedc", resolution: TEXT_RES
    }).setOrigin(0.5);
    this.add.text(width / 2, 66,
      this.role === "sjaars"
        ? "Besteed puzzelstukjes aan jouw Sjaars-upgrades of de opvoeding van je Groupie"
        : "Besteed verdiende puzzelstukjes aan blijvende bar-upgrades",
      { fontFamily: UI_FONT, fontSize: "13px", color: "#c7baad", resolution: TEXT_RES }
    ).setOrigin(0.5);

    this.balanceBadge = this.add.text(width / 2, 96, "", {
      fontFamily: UI_FONT, fontSize: "13.5px", fontStyle: "bold", color: "#f4c655",
      backgroundColor: "#0e0c0b", padding: { x: 16, y: 5 }, resolution: TEXT_RES
    }).setOrigin(0.5);

    this.tabsGroup = this.add.container(0, 0);
    if (this.role === "sjaars") {
      this.renderTabs(width);
    }

    this.feedbackText = this.add.text(width / 2, 594, "", {
      fontFamily: UI_FONT, fontSize: "13px", fontStyle: "bold", color: "#a8d58a", resolution: TEXT_RES
    }).setOrigin(0.5);

    this.cardsGroup = this.add.container(0, 0);
    this.renderShop();

    const backX = this.returnTo === "nextLevel" ? width / 2 - 140 : width / 2;
    const devReturn = isDevReturnActive();
    this.addButton(backX, 650, devReturn ? 220 : 210, devReturn ? "TERUG NAAR DEV" : "TERUG NAAR MENU", 0x1f1614, () => {
      soundEffects.playPop();
      if (devReturn) window.location.href = "./dev.html";
      else this.scene.start("menu", { role: this.role });
    });

    if (this.returnTo === "nextLevel") {
      const canCustomLayout = this.level >= 3;
      this.addButton(width / 2 + 140, 650, 230, canCustomLayout ? "VOLGEND LEVEL INDELEN" : "VOLGEND LEVEL SPELEN", 0x8e1916, () => {
        soundEffects.playPop();
        this.scene.start(canCustomLayout ? "layout" : "pub", {
          level: this.level,
          deviceMode: this.deviceMode,
          playerCount: this.playerCount,
          tutorialEnabled: this.tutorialEnabled,
          role: this.role
        });
      });
    }
  }

  renderTabs(width) {
    this.tabsGroup.removeAll(true);
    [
      { id: "player", label: "MIJN UPGRADES", x: width / 2 - 140 },
      { id: "groupie", label: "GROUPIE OPVOEDING", x: width / 2 + 140 }
    ].forEach((tab) => {
      const active = this.activeTab === tab.id;
      if (active) {
        this.tabsGroup.add(this.add.rectangle(tab.x, 132, 248, 38, 0xe84f3b, 0.22));
      }
      const btn = this.add.rectangle(tab.x, 132, 240, 32, active ? 0x0b0808 : 0x1b1514)
        .setStrokeStyle(active ? 2 : 1.2, active ? 0xe84f3b : 0xd6a64c)
        .setInteractive({ useHandCursor: true });
      const label = this.add.text(tab.x, 132, tab.label, {
        fontFamily: UI_FONT, fontSize: "11.5px", fontStyle: "bold",
        color: active ? "#f4c655" : "#e5d7c6", letterSpacing: 1.2, resolution: TEXT_RES
      }).setOrigin(0.5);
      btn.on("pointerdown", () => {
        if (this.activeTab === tab.id) return;
        soundEffects.playPop();
        this.activeTab = tab.id;
        this.feedbackText.setText("");
        this.renderTabs(width);
        this.renderShop();
      });
      this.tabsGroup.add(btn);
      this.tabsGroup.add(label);
    });
  }

  renderShop() {
    this.cardsGroup.removeAll(true);
    const bank = getPuzzleBank();
    const isGroupieTab = this.role === "sjaars" && this.activeTab === "groupie";
    const catalog = isGroupieTab ? GROUPIE_UPGRADE_CATALOG : UPGRADE_CATALOG;
    const levels = isGroupieTab ? getGroupieUpgradeLevels() : getUpgradeLevels();
    const buyFn = isGroupieTab ? buyGroupieUpgrade : buyUpgrade;

    this.balanceBadge.setText(`PUZZELSTUKJES BESCHIKBAAR: ${bank} STUKS (MAX ${PUZZLE_GOAL} PER LEVEL)`);

    catalog.forEach((upgrade, index) => {
      const currentLevel = levels[upgrade.id] ?? 0;
      const maxed = currentLevel >= upgrade.maxLevel;
      const cost = maxed ? null : upgrade.costs[currentLevel];
      const affordable = !maxed && bank >= cost;

      if (isGroupieTab && index === 6) {
        const cx = 560;
        const cy = 516;
        const card = this.add.rectangle(cx, cy, 680, 92, 0x1a1210)
          .setStrokeStyle(2, maxed ? 0xd6a64c : affordable ? 0xf4c655 : 0x5c473e);
        this.cardsGroup.add(card);

        this.cardsGroup.add(this.add.text(cx - 314, cy - 31, upgrade.name.toUpperCase(), {
          fontFamily: UI_FONT, fontSize: "15px", fontStyle: "bold", color: "#f4c655", resolution: TEXT_RES
        }));
        this.cardsGroup.add(this.add.text(cx - 314, cy - 9, upgrade.description, {
          fontFamily: UI_FONT, fontSize: "11.5px", color: "#dfd3c5", resolution: TEXT_RES
        }));

        const currentLabel = `Nu: ${upgrade.formatValue(currentLevel)}`;
        const nextLabel = maxed ? "Maximaal (1x gekocht)" : `Volgende: ${upgrade.formatValue(currentLevel + 1)}`;
        this.cardsGroup.add(this.add.text(cx - 314, cy + 15, `${currentLabel}  ·  ${nextLabel}`, {
          fontFamily: UI_FONT, fontSize: "11.5px", fontStyle: "bold", color: "#a8d58a", resolution: TEXT_RES
        }));

        const btnColor = maxed ? 0x261d19 : affordable ? 0x8e1916 : 0x241a18;
        const btn = this.add.rectangle(cx + 216, cy, 200, 42, btnColor)
          .setStrokeStyle(1.8, maxed ? 0xd6a64c : affordable ? 0xf4c655 : 0x5c473e)
          .setInteractive({ useHandCursor: !maxed });
        const btnText = this.add.text(cx + 216, cy, maxed ? "VRIJGESPEELD" : `KOOP · ${cost} STUKS`, {
          fontFamily: UI_FONT, fontSize: "12px", fontStyle: "bold",
          color: maxed ? "#a8d58a" : affordable ? "#fff8e9" : "#9ba79a", resolution: TEXT_RES
        }).setOrigin(0.5);
        this.cardsGroup.add(btn);
        this.cardsGroup.add(btnText);

        if (!maxed) {
          btn.on("pointerdown", () => {
            const result = buyFn(upgrade.id);
            if (result.ok) {
              soundEffects.playUpgrade();
              this.feedbackText.setColor("#a8d58a").setText(`${upgrade.name} vrijgespeeld! Je krijgt nu 2 Groupies in de zaal.`);
              this.renderShop();
            } else {
              soundEffects.playError();
              this.feedbackText.setColor("#ff8b79").setText(result.reason);
            }
          });
        }
        return;
      }

      const col = index % 2;
      const row = Math.floor(index / 2);
      const cx = 315 + col * 490;
      const cy = isGroupieTab
        ? 208 + row * 102
        : (this.role === "sjaars" ? 224 + row * 134 : 218 + row * 138);
      const cardHeight = isGroupieTab ? 92 : 120;

      const card = this.add.rectangle(cx, cy, 456, cardHeight, 0x161110)
        .setStrokeStyle(2, maxed ? 0xd6a64c : affordable ? 0xe84f3b : 0x523c33);
      this.cardsGroup.add(card);

      this.cardsGroup.add(this.add.text(cx - 204, cy - cardHeight / 2 + 13, upgrade.name.toUpperCase(), {
        fontFamily: UI_FONT, fontSize: isGroupieTab ? "14px" : "15px", fontStyle: "bold", color: "#f7eedc", resolution: TEXT_RES
      }));
      this.cardsGroup.add(this.add.text(cx - 204, cy - cardHeight / 2 + 33, upgrade.description, {
        fontFamily: UI_FONT, fontSize: isGroupieTab ? "11px" : "11.5px", color: "#c7baad", resolution: TEXT_RES
      }));

      const currentLabel = `Nu: ${upgrade.formatValue(currentLevel)}`;
      const nextLabel = maxed ? "Maximaal" : `Volgende: ${upgrade.formatValue(currentLevel + 1)}`;
      this.cardsGroup.add(this.add.text(cx - 204, isGroupieTab ? cy + 8 : cy + 2, `${currentLabel}  ·  ${nextLabel}`, {
        fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold", color: "#f4c655", resolution: TEXT_RES
      }));

      const dots = this.add.graphics();
      const dotsY = isGroupieTab ? cy + 26 : cy + 28;
      for (let i = 0; i < upgrade.maxLevel; i += 1) {
        dots.fillStyle(i < currentLevel ? 0xd92b24 : 0x2a1f1c, 1);
        dots.fillRoundedRect(cx - 204 + i * 24, dotsY, 18, 12, 3);
        dots.lineStyle(1, 0xd6a64c, 0.75);
        dots.strokeRoundedRect(cx - 204 + i * 24, dotsY, 18, 12, 3);
      }
      this.cardsGroup.add(dots);

      const btnColor = maxed ? 0x261d19 : affordable ? 0x8e1916 : 0x241a18;
      const btnY = isGroupieTab ? cy + 16 : cy + 22;
      const btn = this.add.rectangle(cx + 128, btnY, 166, isGroupieTab ? 34 : 38, btnColor)
        .setStrokeStyle(1.5, maxed ? 0xd6a64c : affordable ? 0xe84f3b : 0x5c473e)
        .setInteractive({ useHandCursor: !maxed });
      const btnText = this.add.text(cx + 128, btnY, maxed ? "VRIJGESPEELD" : `KOOP · ${cost} STUKS`, {
        fontFamily: UI_FONT, fontSize: "11.5px", fontStyle: "bold",
        color: maxed ? "#a8d58a" : affordable ? "#fff8e9" : "#9ba79a", resolution: TEXT_RES
      }).setOrigin(0.5);
      if (maxed && upgrade.maxLevel > 1) btnText.setText("MAX LEVEL");
      this.cardsGroup.add(btn);
      this.cardsGroup.add(btnText);

      if (!maxed) {
        btn.on("pointerdown", () => {
          const result = buyFn(upgrade.id);
          if (result.ok) {
            soundEffects.playUpgrade();
            const prefix = isGroupieTab ? "Groupie-upgrade: " : "";
            const msg = upgrade.maxLevel === 1
              ? `${prefix}${upgrade.name} vrijgespeeld!`
              : `${prefix}${upgrade.name} verbeterd naar niveau ${result.levels[upgrade.id]}!`;
            this.feedbackText.setColor("#a8d58a").setText(msg);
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

import { soundEffects } from "../audio/soundEffects.js";
import { LEVELS } from "../data/products.js";
import { getPuzzleBank, isSoundMuted, setSoundMuted } from "../data/upgrades.js";

const UI_FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const TEXT_RES = typeof window !== "undefined" ? Math.min(Math.max(window.devicePixelRatio || 2, 2), 3) : 2;

export class MenuScene extends Phaser.Scene {
  constructor() {
    super("menu");
    this.level = 0;
    this.deviceMode = null;
    this.playerCount = 1;
    this.tutorialEnabled = false;
  }

  create() {
    const { width, height } = this.scale;
    this.deviceMode ??= this.sys.game.device.input.touch || window.matchMedia("(pointer: coarse)").matches
      ? "phone"
      : "laptop";
    if (this.deviceMode === "phone") this.playerCount = 1;
    document.body.dataset.deviceMode = this.deviceMode;
    delete document.body.dataset.phoneControls;
    this.scale.refresh();

    const g = this.add.graphics();
    g.fillGradientStyle(0x263c32, 0x263c32, 0x17241e, 0x17241e, 1);
    g.fillRect(0, 0, width, height);
    for (let i = 0; i < 12; i += 1) {
      g.fillStyle(i % 2 ? 0x30463a : 0x2a4035, 0.65);
      g.fillRect(i * 96, 0, 3, height);
    }
    g.fillStyle(0xe84f3b);
    g.fillCircle(90, 82, 7);
    g.fillCircle(width - 90, 82, 7);

    this.add.text(width / 2, 78, "GROUPIEBAR", {
      fontFamily: UI_FONT, fontSize: "17px", fontStyle: "bold", color: "#f4c655", letterSpacing: 5, resolution: TEXT_RES
    }).setOrigin(0.5);
    this.add.text(width / 2, 146, "De GroupieBar", {
      fontFamily: "Georgia, serif", fontSize: "60px", color: "#f7eedc", resolution: TEXT_RES
    }).setOrigin(0.5);
    this.add.text(width / 2, 198, "Jij tapt. Jij bakt. Jij redt de avond.", {
      fontFamily: UI_FONT, fontSize: "16px", color: "#c1cbbd", resolution: TEXT_RES
    }).setOrigin(0.5);

    this.soundButton = this.add.rectangle(width - 102, 42, 150, 34, 0x293e33)
      .setStrokeStyle(1, 0x9ca981).setInteractive({ useHandCursor: true });
    this.soundLabel = this.add.text(width - 102, 42, "", {
      fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold", color: "#f7eedc", resolution: TEXT_RES
    }).setOrigin(0.5);
    this.soundButton.on("pointerdown", () => {
      setSoundMuted(!isSoundMuted());
      this.updateSoundButton();
      if (!isSoundMuted()) soundEffects.playPop();
    });
    this.updateSoundButton();

    this.add.text(94, 42, `PUZZELSTUKJES: ${getPuzzleBank()}`, {
      fontFamily: UI_FONT, fontSize: "12px", fontStyle: "bold", color: "#f4c655",
      backgroundColor: "#142019", padding: { x: 10, y: 6 }, resolution: TEXT_RES
    }).setOrigin(0.5);

    const unlocked = this.getUnlockedLevel();
    this.add.text(width / 2, 248, "KIES JE DIENST", {
      fontFamily: UI_FONT, fontSize: "12px", fontStyle: "bold", color: "#e9ad67", letterSpacing: 3, resolution: TEXT_RES
    }).setOrigin(0.5);
    const buttonWidth = 56;
    const gap = 14;
    const firstX = width / 2 - (LEVELS.length * buttonWidth + (LEVELS.length - 1) * gap) / 2;
    LEVELS.forEach((level, index) => {
      const x = firstX + index * (buttonWidth + gap);
      const y = 294;
      const available = index <= unlocked;
      const bg = this.add.rectangle(x + buttonWidth / 2, y, buttonWidth, 46, available ? 0x405444 : 0x28362e)
        .setStrokeStyle(1, available ? 0x87956a : 0x3a4940)
        .setInteractive({ useHandCursor: available });
      const number = this.add.text(x + buttonWidth / 2, y, String(index + 1), {
        fontFamily: UI_FONT, fontSize: "20px", fontStyle: "bold", color: available ? "#f7eedc" : "#647066", resolution: TEXT_RES
      }).setOrigin(0.5);
      if (index === this.level) bg.setStrokeStyle(2, 0xf4c655);
      if (available) {
        const selectLevel = () => {
          soundEffects.playPop();
          this.level = index;
          this.scene.restart();
        };
        bg.on("pointerdown", selectLevel);
        number.setInteractive({ useHandCursor: true }).on("pointerdown", selectLevel);
      }
    });

    const chosen = LEVELS[this.level];
    this.add.text(width / 2, 342, chosen.title, {
      fontFamily: "Georgia, serif", fontSize: "20px", fontStyle: "italic", color: "#f4c655", resolution: TEXT_RES
    }).setOrigin(0.5);
    this.add.text(width / 2, 367, chosen.subtitle ?? "", {
      fontFamily: UI_FONT, fontSize: "12px", color: "#cbd4c4", resolution: TEXT_RES
    }).setOrigin(0.5);

    this.add.text(width / 2, 400, "KIES JE APPARAAT", {
      fontFamily: UI_FONT, fontSize: "10px", fontStyle: "bold", color: "#e9ad67", letterSpacing: 2, resolution: TEXT_RES
    }).setOrigin(0.5);
    this.deviceModeButtons = {};
    [
      { mode: "laptop", label: "LAPTOP", x: width / 2 - 82 },
      { mode: "phone", label: "TELEFOON", x: width / 2 + 82 }
    ].forEach(({ mode, label, x }) => {
      const button = this.add.rectangle(x, 428, 148, 34, 0x405444)
        .setInteractive({ useHandCursor: true });
      this.add.text(x, 428, label, {
        fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold",
        color: "#f7eedc", letterSpacing: 1, resolution: TEXT_RES
      }).setOrigin(0.5);
      button.on("pointerdown", () => {
        soundEffects.playPop();
        this.setDeviceMode(mode);
      });
      this.deviceModeButtons[mode] = button;
    });
    this.updateDeviceModeButtons();

    this.playerCountTitle = this.add.text(width / 2, 463, "LAPTOP: AANTAL SPELERS", {
      fontFamily: UI_FONT, fontSize: "10px", fontStyle: "bold", color: "#e9ad67", letterSpacing: 2, resolution: TEXT_RES
    }).setOrigin(0.5);
    this.playerCountButtons = {};
    [
      { count: 1, label: "1 SPELER", x: width / 2 - 82 },
      { count: 2, label: "2 SPELERS", x: width / 2 + 82 }
    ].forEach(({ count, label, x }) => {
      const button = this.add.rectangle(x, 491, 148, 34, 0x405444)
        .setInteractive({ useHandCursor: true });
      const buttonLabel = this.add.text(x, 491, label, {
        fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold",
        color: "#f7eedc", letterSpacing: 1, resolution: TEXT_RES
      }).setOrigin(0.5);
      button.on("pointerdown", () => {
        soundEffects.playPop();
        this.setPlayerCount(count);
      });
      this.playerCountButtons[count] = { button, label: buttonLabel };
    });
    this.updatePlayerCountButtons();

    this.tutorialButton = this.add.rectangle(width / 2, 534, 250, 32, 0x405444)
      .setInteractive({ useHandCursor: true });
    this.tutorialLabel = this.add.text(width / 2, 534, "", {
      fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold",
      color: "#f7eedc", letterSpacing: 1, resolution: TEXT_RES
    }).setOrigin(0.5);
    this.tutorialButton.on("pointerdown", () => {
      soundEffects.playPop();
      this.tutorialEnabled = !this.tutorialEnabled;
      this.updateTutorialButton();
    });
    this.updateTutorialButton();

    const playX = width / 2 - 205;
    const shopX = width / 2 + 10;
    const helpX = width / 2 + 215;

    const play = this.add.rectangle(playX, 588, 210, 50, 0xe84f3b).setInteractive({ useHandCursor: true });
    this.add.text(playX, 588, "BAR INDELEN", {
      fontFamily: UI_FONT, fontSize: "14px", fontStyle: "bold", color: "#fff8e9", letterSpacing: 1.5, resolution: TEXT_RES
    }).setOrigin(0.5);
    play.on("pointerdown", () => {
      soundEffects.playPop();
      this.scene.start("layout", {
        level: this.level,
        deviceMode: this.deviceMode,
        playerCount: this.playerCount,
        tutorialEnabled: this.tutorialEnabled
      });
    });

    const shop = this.add.rectangle(shopX, 588, 190, 50, 0x355041)
      .setStrokeStyle(1.5, 0xf4c655).setInteractive({ useHandCursor: true });
    this.add.text(shopX, 588, "PUZZELWINKEL", {
      fontFamily: UI_FONT, fontSize: "13px", fontStyle: "bold", color: "#f4c655", letterSpacing: 1, resolution: TEXT_RES
    }).setOrigin(0.5);
    shop.on("pointerdown", () => {
      soundEffects.playPop();
      this.scene.start("shop", {
        level: this.level,
        deviceMode: this.deviceMode,
        playerCount: this.playerCount,
        tutorialEnabled: this.tutorialEnabled,
        returnTo: "menu"
      });
    });

    const help = this.add.rectangle(helpX, 588, 170, 50, 0x405444)
      .setStrokeStyle(1, 0x9ca981).setInteractive({ useHandCursor: true });
    this.add.text(helpX, 588, "UITLEG", {
      fontFamily: UI_FONT, fontSize: "13px", fontStyle: "bold", color: "#f7eedc", letterSpacing: 1.5, resolution: TEXT_RES
    }).setOrigin(0.5);
    help.on("pointerdown", () => {
      soundEffects.playPop();
      this.showHelp();
    });

    this.controlHint = this.add.text(width / 2, 636, "", {
      fontFamily: UI_FONT, fontSize: "11px", color: "#9ba99b", letterSpacing: 0.5, resolution: TEXT_RES
    }).setOrigin(0.5);
    this.updateControlHint();
    this.add.text(width / 2, height - 18, "Een studentenkroeg op een drukke avond", {
      fontFamily: "Georgia, serif", fontSize: "14px", fontStyle: "italic", color: "#7f9182", resolution: TEXT_RES
    }).setOrigin(0.5);
  }

  updateSoundButton() {
    const muted = isSoundMuted();
    this.soundLabel?.setText(muted ? "GELUID: UIT" : "GELUID: AAN");
    this.soundButton?.setStrokeStyle(1, muted ? 0x6b786d : 0xf4c655);
  }

  setDeviceMode(mode) {
    this.deviceMode = mode;
    if (mode === "phone") this.playerCount = 1;
    document.body.dataset.deviceMode = mode;
    this.updateDeviceModeButtons();
    this.updatePlayerCountButtons();
    this.updateControlHint();
    this.scale.refresh();
    if (mode === "phone" && window.screen.orientation?.lock) {
      window.screen.orientation.lock("landscape").catch((error) => {
        console.warn("Could not lock the phone orientation; rotate the device to landscape.", error);
      });
    }
  }

  setPlayerCount(count) {
    if (this.deviceMode !== "laptop") return;
    this.playerCount = count;
    this.updatePlayerCountButtons();
  }

  updatePlayerCountButtons() {
    const visible = this.deviceMode === "laptop";
    this.playerCountTitle?.setVisible(visible);
    Object.entries(this.playerCountButtons ?? {}).forEach(([count, entry]) => {
      entry.button.setVisible(visible)
        .setStrokeStyle(Number(count) === this.playerCount ? 2 : 1,
          Number(count) === this.playerCount ? 0xf4c655 : 0x9ca981);
      entry.label.setVisible(visible);
    });
  }

  updateControlHint() {
    this.controlHint?.setText(this.deviceMode === "phone"
      ? "TELEFOON: HORIZONTAAL · JOYSTICK LINKS · BEDIEN RECHTS"
      : "LAPTOP: 1P WASD / PIJLTJES + SPATIE · 2P WASD + SPATIE / PIJLTJES + ENTER");
  }

  updateTutorialButton() {
    this.tutorialLabel?.setText(`TUTORIAL: ${this.tutorialEnabled ? "AAN" : "UIT"}`);
    this.tutorialButton?.setStrokeStyle(2, this.tutorialEnabled ? 0xf4c655 : 0x9ca981);
  }

  updateDeviceModeButtons() {
    Object.entries(this.deviceModeButtons ?? {}).forEach(([mode, button]) => {
      button.setStrokeStyle(mode === this.deviceMode ? 2 : 1, mode === this.deviceMode ? 0xf4c655 : 0x9ca981);
    });
  }

  showHelp() {
    const { width, height } = this.scale;
    const panel = this.add.container(0, 0).setDepth(10);
    panel.add(this.add.rectangle(width / 2, height / 2, width, height, 0x101a15, 0.96));
    panel.add(this.add.rectangle(width / 2, height / 2, 680, 460, 0x293d32).setStrokeStyle(2, 0xf4c655));
    panel.add(this.add.text(width / 2, height / 2 - 165, "ZO WERKT DE BAR", {
      fontFamily: "Georgia, serif", fontSize: "32px", color: "#f7eedc", resolution: TEXT_RES
    }).setOrigin(0.5));
    panel.add(this.add.text(width / 2, height / 2 - 95,
      "DOEL: maak bestellingen compleet en vul de puzzel tot 20 stukken.\n\n1. Neem bij een wachtend Lid de bestelling op.\n2. Pak het juiste glas en tap het drankje (of frituur de snack en leg hem op een bordje).\n3. Serveer het bij elk Lid dat dat product op de bon heeft.\n\nSnelle service levert bonus-puzzelstukjes op voor de Puzzelwinkel!\nDaar koop je upgrades met je verdiende puzzelstukjes.\n\nLAPTOP 1 SPELER: WASD of pijltjes + spatie.\nLAPTOP 2 SPELERS: speler 1 WASD + spatie · speler 2 pijltjes + Enter.\nTELEFOON: houd het scherm horizontaal · joystick links · BEDIEN rechts.",
      { fontFamily: UI_FONT, fontSize: "13px", color: "#e4e6d9", align: "center", lineSpacing: 5, wordWrap: { width: 610 }, resolution: TEXT_RES }
    ).setOrigin(0.5, 0));
    const close = this.add.rectangle(width / 2, height / 2 + 184, 190, 48, 0xe84f3b)
      .setInteractive({ useHandCursor: true });
    panel.add(close);
    panel.add(this.add.text(width / 2, height / 2 + 184, "BEGREPEN", {
      fontFamily: UI_FONT, fontSize: "14px", fontStyle: "bold", color: "#fff8e9", letterSpacing: 2, resolution: TEXT_RES
    }).setOrigin(0.5));
    close.on("pointerdown", () => {
      soundEffects.playPop();
      panel.destroy(true);
    });
  }

  getUnlockedLevel() {
    try {
      return Math.max(0, Math.min(LEVELS.length - 1, Number(localStorage.getItem("groupieCookedUnlocked") || 0)));
    } catch {
      return 0;
    }
  }
}
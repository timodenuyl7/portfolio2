import { LEVELS } from "../data/products.js";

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
    g.fillCircle(90, 92, 7);
    g.fillCircle(width - 90, 92, 7);
    this.add.text(width / 2, 98, "GROUPIEBAR", {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "18px", fontStyle: "bold", color: "#f4c655", letterSpacing: 5
    }).setOrigin(0.5);
    this.add.text(width / 2, 174, "De GroupieBar", {
      fontFamily: "Georgia, serif", fontSize: "62px", color: "#f7eedc"
    }).setOrigin(0.5);
    this.add.text(width / 2, 229, "Jij tapt. Jij serveert. Jij redt de avond.", {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "17px", color: "#c1cbbd"
    }).setOrigin(0.5);
    const unlocked = this.getUnlockedLevel();
    this.add.text(width / 2, 300, "KIES JE DIENST", {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "12px", fontStyle: "bold", color: "#e9ad67", letterSpacing: 3
    }).setOrigin(0.5);
    const buttonWidth = 56;
    const gap = 14;
    const firstX = width / 2 - (LEVELS.length * buttonWidth + (LEVELS.length - 1) * gap) / 2;
    LEVELS.forEach((level, index) => {
      const x = firstX + index * (buttonWidth + gap);
      const y = 352;
      const available = index <= unlocked;
      const bg = this.add.rectangle(x + buttonWidth / 2, y, buttonWidth, 48, available ? 0x405444 : 0x28362e)
        .setStrokeStyle(1, available ? 0x87956a : 0x3a4940)
        .setInteractive({ useHandCursor: available });
      const number = this.add.text(x + buttonWidth / 2, y, String(index + 1), {
        fontFamily: "Trebuchet MS, sans-serif", fontSize: "20px", fontStyle: "bold", color: available ? "#f7eedc" : "#647066"
      }).setOrigin(0.5);
      if (index === this.level) bg.setStrokeStyle(2, 0xf4c655);
      if (available) {
        bg.on("pointerdown", () => { this.level = index; this.scene.restart(); });
        number.setInteractive({ useHandCursor: true }).on("pointerdown", () => { this.level = index; this.scene.restart(); });
      }
    });
    this.add.text(width / 2, 397, LEVELS[this.level].title, {
      fontFamily: "Georgia, serif", fontSize: "18px", fontStyle: "italic", color: "#f4c655"
    }).setOrigin(0.5);
    this.add.text(width / 2, 414, "KIES JE APPARAAT", {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "10px", fontStyle: "bold", color: "#e9ad67", letterSpacing: 2
    }).setOrigin(0.5);
    this.deviceModeButtons = {};
    [
      { mode: "laptop", label: "LAPTOP", x: width / 2 - 82 },
      { mode: "phone", label: "TELEFOON", x: width / 2 + 82 }
    ].forEach(({ mode, label, x }) => {
      const button = this.add.rectangle(x, 443, 148, 34, 0x405444)
        .setInteractive({ useHandCursor: true });
      this.add.text(x, 443, label, {
        fontFamily: "Trebuchet MS, sans-serif", fontSize: "10px", fontStyle: "bold",
        color: "#f7eedc", letterSpacing: 1
      }).setOrigin(0.5);
      button.on("pointerdown", () => this.setDeviceMode(mode));
      this.deviceModeButtons[mode] = button;
    });
    this.updateDeviceModeButtons();
    this.playerCountTitle = this.add.text(width / 2, 477, "LAPTOP: AANTAL SPELERS", {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "10px", fontStyle: "bold", color: "#e9ad67", letterSpacing: 2
    }).setOrigin(0.5);
    this.playerCountButtons = {};
    [
      { count: 1, label: "1 SPELER", x: width / 2 - 82 },
      { count: 2, label: "2 SPELERS", x: width / 2 + 82 }
    ].forEach(({ count, label, x }) => {
      const button = this.add.rectangle(x, 506, 148, 34, 0x405444)
        .setInteractive({ useHandCursor: true });
      const buttonLabel = this.add.text(x, 506, label, {
        fontFamily: "Trebuchet MS, sans-serif", fontSize: "10px", fontStyle: "bold",
        color: "#f7eedc", letterSpacing: 1
      }).setOrigin(0.5);
      button.on("pointerdown", () => this.setPlayerCount(count));
      this.playerCountButtons[count] = { button, label: buttonLabel };
    });
    this.updatePlayerCountButtons();
    this.tutorialButton = this.add.rectangle(width / 2, 543, 250, 32, 0x405444)
      .setInteractive({ useHandCursor: true });
    this.tutorialLabel = this.add.text(width / 2, 543, "", {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "10px", fontStyle: "bold",
      color: "#f7eedc", letterSpacing: 1
    }).setOrigin(0.5);
    this.tutorialButton.on("pointerdown", () => {
      this.tutorialEnabled = !this.tutorialEnabled;
      this.updateTutorialButton();
    });
    this.updateTutorialButton();
    const playX = width / 2 - 120;
    const helpX = width / 2 + 120;
    const play = this.add.rectangle(playX, 585, 214, 50, 0xe84f3b).setInteractive({ useHandCursor: true });
    this.add.text(playX, 585, "BAR INDELEN", {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "15px", fontStyle: "bold", color: "#fff8e9", letterSpacing: 2
    }).setOrigin(0.5);
    play.on("pointerdown", () => this.scene.start("layout", {
      level: this.level,
      deviceMode: this.deviceMode,
      playerCount: this.playerCount,
      tutorialEnabled: this.tutorialEnabled
    }));
    const help = this.add.rectangle(helpX, 585, 160, 50, 0x405444)
      .setStrokeStyle(1, 0x9ca981).setInteractive({ useHandCursor: true });
    this.add.text(helpX, 585, "UITLEG", {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "14px", fontStyle: "bold", color: "#f7eedc", letterSpacing: 2
    }).setOrigin(0.5);
    help.on("pointerdown", () => this.showHelp());
    this.controlHint = this.add.text(width / 2, 627, "", {
      fontFamily: "Trebuchet MS, sans-serif", fontSize: "11px", color: "#9ba99b", letterSpacing: 1
    }).setOrigin(0.5);
    this.updateControlHint();
    this.add.text(width / 2, height - 17, "Een studentenkroeg op een drukke avond", {
      fontFamily: "Georgia, serif", fontSize: "14px", fontStyle: "italic", color: "#7f9182"
    }).setOrigin(0.5);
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
    panel.add(this.add.rectangle(width / 2, height / 2, 640, 430, 0x293d32).setStrokeStyle(2, 0xf4c655));
    panel.add(this.add.text(width / 2, height / 2 - 135, "ZO WERKT DE BAR", {
      fontFamily: "Georgia, serif", fontSize: "32px", color: "#f7eedc"
    }).setOrigin(0.5));
    panel.add(this.add.text(width / 2, height / 2 - 60,
      "DOEL: maak bestellingen compleet en vul de puzzel tot 20 stukken.\n\n1. Neem bij een wachtend Lid de bestelling op.\n2. Volg de bon: pak het juiste glas en tap het drankje.\n3. Serveer het bij hetzelfde Lid.\n\nSnelle service levert tot €3 fooi op. Na 35 seconden wordt een klant ongeduldig; de dienst loopt door.\n\nLAPTOP 1 SPELER: WASD of pijltjes + spatie.\nLAPTOP 2 SPELERS: speler 1 WASD + spatie · speler 2 pijltjes + Enter.\nTELEFOON: houd het scherm horizontaal · joystick links · BEDIEN rechts.",
      { fontFamily: "Trebuchet MS, sans-serif", fontSize: "13px", color: "#e4e6d9", align: "center", lineSpacing: 4 }
    ).setOrigin(0.5, 0));
    const close = this.add.rectangle(width / 2, height / 2 + 170, 190, 48, 0xe84f3b)
      .setInteractive({ useHandCursor: true });
    panel.add(close);
    panel.add(this.add.text(width / 2, height / 2 + 170, "BEGREPEN", {
      fontSize: "14px", fontStyle: "bold", color: "#fff8e9", letterSpacing: 2
    }).setOrigin(0.5));
    close.on("pointerdown", () => panel.destroy(true));
  }

  getUnlockedLevel() {
    try {
      return Math.max(0, Math.min(LEVELS.length - 1, Number(localStorage.getItem("groupieCookedUnlocked") || 0)));
    } catch {
      return 0;
    }
  }
}
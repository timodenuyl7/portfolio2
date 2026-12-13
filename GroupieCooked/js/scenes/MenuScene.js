import { soundEffects } from "../audio/soundEffects.js";
import { LEVELS } from "../data/products.js";
import {
  getPlayerRole,
  getPuzzleBank,
  getStarsForLevel,
  getUnlockedLevelIndex,
  isDevReturnActive,
  isSjaarsUnlocked,
  isSoundMuted,
  resetAllProgress,
  setDevReturnActive,
  setPlayerRole,
  setSoundMuted,
  syncDocumentTitle,
  unlockAllForDev
} from "../data/upgrades.js";
import {
  bindGroupieLeaderboardModal,
  openGroupieLeaderboardModal,
  syncGroupieLeaderboardProgress
} from "../network/astarteLeaderboard.js";

const UI_FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const TEXT_RES = typeof window !== "undefined" ? Math.min(Math.max(window.devicePixelRatio || 2, 2), 3) : 2;

export class MenuScene extends Phaser.Scene {
  constructor() {
    super("menu");
    this.level = 0;
    this.deviceMode = null;
    this.playerCount = 1;
    this.tutorialEnabled = null;
    this.tutorialUserToggled = false;
    this.lastHasProgress = null;
    this.role = null;
    this.devHandled = false;
  }

  init(data = {}) {
    if (data.role) this.role = data.role;
    if (!this.devHandled && typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.has("devReturn")) {
        setDevReturnActive(params.get("devReturn") === "1");
      }
      if (params.has("devLevel") || params.has("devScene") || params.has("devRole")) {
        this.devHandled = true;
        const devRole = params.get("devRole") === "sjaars" ? "sjaars" : params.get("devRole") === "groupie" ? "groupie" : getPlayerRole();
        const devLevel = params.has("devLevel")
          ? Phaser.Math.Clamp(Number(params.get("devLevel")) || 0, 0, LEVELS.length - 1)
          : 0;
        const devDevice = params.get("devDevice") === "phone" ? "phone" : params.get("devDevice") === "laptop" ? "laptop" : null;
        const devPlayers = Number(params.get("devPlayers")) === 2 ? 2 : 1;
        const devScene = params.get("devScene");
        this.level = devLevel;
        this.role = devRole;
        if (devDevice) this.deviceMode = devDevice;
        this.playerCount = devDevice === "phone" ? 1 : devPlayers;
        window.history.replaceState({}, "", window.location.pathname);
        if (["pub", "layout", "shop"].includes(devScene)) {
          this.pendingDevLaunch = {
            scene: devScene,
            level: devLevel,
            role: devRole,
            deviceMode: devDevice,
            playerCount: this.playerCount
          };
        }
      }
    }
  }

  create() {
    delete document.body.dataset.phonePub;
    delete document.body.dataset.phoneControls;
    if (this.scale.width !== 1120 || this.scale.height !== 720) {
      this.scale.setGameSize(1120, 720);
    }
    const { width, height } = this.scale;
    this.deviceMode ??= this.sys.game.device.input.touch || window.matchMedia("(pointer: coarse)").matches
      ? "phone"
      : "laptop";
    if (this.deviceMode === "phone") this.playerCount = 1;
    document.body.dataset.deviceMode = this.deviceMode;
    this.scale.refresh();

    const sjaarsUnlocked = isSjaarsUnlocked();
    const unlocked = this.getUnlockedLevel();
    const hasProgress = unlocked >= 1 || sjaarsUnlocked;
    if (this.tutorialEnabled === null || this.lastHasProgress !== hasProgress) {
      if (this.lastHasProgress !== hasProgress) {
        this.tutorialUserToggled = false;
      }
      if (!this.tutorialUserToggled) {
        this.tutorialEnabled = true;
      }
    }
    this.lastHasProgress = hasProgress;
    if (!this.pendingDevLaunch) {
      this.role = sjaarsUnlocked ? (this.role ?? getPlayerRole()) : "groupie";
    }
    syncDocumentTitle(this.role);

    if (this.pendingDevLaunch) {
      const launch = this.pendingDevLaunch;
      this.pendingDevLaunch = null;
      const resolvedDevice = launch.deviceMode ?? this.deviceMode;
      document.body.dataset.deviceMode = resolvedDevice;
      delete document.body.dataset.supportUnlocked;
      delete document.body.dataset.tikkieUnlocked;
      this.scene.start(launch.scene, {
        level: launch.level,
        deviceMode: resolvedDevice,
        playerCount: resolvedDevice === "phone" ? 1 : launch.playerCount,
        tutorialEnabled: false,
        role: launch.role,
        returnTo: "menu"
      });
      return;
    }

    document.body.dataset.activeScene = "menu";
    document.body.dataset.role = this.role;
    if (unlocked >= 1 || sjaarsUnlocked) {
      document.body.dataset.supportUnlocked = "1";
    } else {
      delete document.body.dataset.supportUnlocked;
    }
    if (sjaarsUnlocked && this.role === "sjaars") {
      document.body.dataset.tikkieUnlocked = "1";
    } else {
      delete document.body.dataset.tikkieUnlocked;
    }

    const isSjaars = this.role === "sjaars";
    const bandTop = 204;
    const bandBottom = sjaarsUnlocked ? 556 : 546;

    const g = this.add.graphics();
    // Subtle dark-red ambient glow behind title over unified full-screen backdrop
    g.fillStyle(0x6e1210, 0.22);
    g.fillEllipse(width / 2, 134, 620, 170);
    g.fillStyle(0xe84f3b, 0.08);
    g.fillEllipse(width / 2, 136, 400, 100);

    // Decorative pub doodles flanking the center column
    this.drawMenuDoodles(g, width);

    this.add.text(width / 2, 74, isSjaars ? "SJAARSCOOKED" : "GROUPIEBAR", {
      fontFamily: UI_FONT, fontSize: "17px", fontStyle: "bold", color: "#e84f3b", letterSpacing: 5, resolution: TEXT_RES
    }).setOrigin(0.5);
    this.add.text(width / 2, 138, isSjaars ? "De SjaarsBar" : "De GroupieBar", {
      fontFamily: "Georgia, serif", fontSize: "58px", color: "#fff5e4",
      shadow: { offsetX: 0, offsetY: 4, color: "#000000", blur: 14, fill: true },
      resolution: TEXT_RES
    }).setOrigin(0.5);
    this.add.text(width / 2, 190, isSjaars
      ? "Jij bent geïnstalleerd als Sjaars. Tap door terwijl je Groupie rent!"
      : "Jij tapt. Jij bakt. Jij redt de avond.", {
      fontFamily: UI_FONT, fontSize: "15px", color: "#dcd0c2", resolution: TEXT_RES
    }).setOrigin(0.5);

    this.bindMenuEdgeControls(unlocked, sjaarsUnlocked);
    this.syncMenuBackdropBand(bandTop, bandBottom);
    const rafId = requestAnimationFrame(() => this.syncMenuBackdropBand(bandTop, bandBottom));
    const onResize = () => this.syncMenuBackdropBand(bandTop, bandBottom);
    window.addEventListener("resize", onResize);
    this.scale.on("resize", onResize);

    this.events.once("shutdown", () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      this.scale.off("resize", onResize);
      this.unbindMenuEdgeControls();
      if (document.body.dataset.activeScene === "menu") {
        delete document.body.dataset.activeScene;
      }
      delete document.body.dataset.role;
      delete document.body.dataset.supportUnlocked;
      delete document.body.dataset.tikkieUnlocked;
    });

    this.add.text(width / 2, 236, "KIES JE DIENST", {
      fontFamily: UI_FONT, fontSize: "12px", fontStyle: "bold", color: "#fff2dc", letterSpacing: 3, resolution: TEXT_RES
    }).setOrigin(0.5);
    const buttonWidth = 56;
    const gap = 14;
    const slotCount = sjaarsUnlocked ? LEVELS.length : LEVELS.length + 1;
    const firstX = width / 2 - (slotCount * buttonWidth + (slotCount - 1) * gap) / 2;
    let teaserTextObj = null;

    LEVELS.forEach((level, index) => {
      const x = firstX + index * (buttonWidth + gap);
      const y = 278;
      const available = index <= unlocked;
      const selected = index === this.level;
      const stars = getStarsForLevel(index);
      if (selected) {
        this.add.rectangle(x + buttonWidth / 2, y, buttonWidth + 8, 52, 0xe84f3b, 0.22);
      }
      const bg = this.add.rectangle(
        x + buttonWidth / 2,
        y,
        buttonWidth,
        44,
        selected ? 0x080707 : available ? 0x1b1716 : 0x120e0d
      )
        .setStrokeStyle(selected ? 2 : 1.4, selected ? 0xe84f3b : available ? 0xd6a64c : 0x4b3b34)
        .setInteractive({ useHandCursor: available });
      const number = this.add.text(x + buttonWidth / 2, available ? y - 6 : y, String(index + 1), {
        fontFamily: UI_FONT, fontSize: available ? "18px" : "20px", fontStyle: "bold",
        color: selected ? "#fff6e5" : available ? "#f7eedc" : "#6c5d56",
        resolution: TEXT_RES
      }).setOrigin(0.5);
      if (available) {
        const starG = this.add.graphics();
        for (let s = 0; s < 3; s += 1) {
          const sx = x + buttonWidth / 2 + (s - 1) * 12;
          const sy = y + 13;
          this.drawMiniStar(starG, sx, sy, 4.3, 2.0, s < stars);
        }
        const selectLevel = () => {
          soundEffects.playPop();
          this.level = index;
          this.scene.restart({ role: this.role });
        };
        bg.on("pointerdown", selectLevel);
        number.setInteractive({ useHandCursor: true }).on("pointerdown", selectLevel);
      }
    });

    if (!sjaarsUnlocked) {
      const teaserX = firstX + LEVELS.length * (buttonWidth + gap) + buttonWidth / 2;
      const teaserY = 278;
      const teaserBg = this.add.rectangle(teaserX, teaserY, buttonWidth, 44, 0x15100f)
        .setStrokeStyle(1.5, 0x9b7945)
        .setInteractive({ useHandCursor: true });
      this.add.text(teaserX, teaserY - 6, "8", {
        fontFamily: UI_FONT, fontSize: "17px", fontStyle: "bold", color: "#9c876f", resolution: TEXT_RES
      }).setOrigin(0.5);
      this.add.text(teaserX, teaserY + 11, "LID?", {
        fontFamily: UI_FONT, fontSize: "8px", fontStyle: "bold", color: "#f4c655", letterSpacing: 1, resolution: TEXT_RES
      }).setOrigin(0.5);
      teaserBg.on("pointerdown", () => {
        soundEffects.playPop();
        if (teaserTextObj) {
          this.tweens.killTweensOf(teaserTextObj);
          teaserTextObj.setScale(1.08);
          this.tweens.add({ targets: teaserTextObj, scale: 1, duration: 220, ease: "Back.easeOut" });
        }
      });
    }

    const chosen = LEVELS[this.level];
    this.add.text(width / 2, 322, chosen.title, {
      fontFamily: "Georgia, serif", fontSize: "19px", fontStyle: "italic", color: "#f4c655", resolution: TEXT_RES
    }).setOrigin(0.5);
    this.add.text(width / 2, 345, chosen.subtitle ?? "", {
      fontFamily: UI_FONT, fontSize: "12px", color: "#f2e7d8", resolution: TEXT_RES
    }).setOrigin(0.5);

    if (!sjaarsUnlocked) {
      teaserTextObj = this.add.text(width / 2, 370, "Voltooi alle 7 avonden en wordt geinstalleerd als Lid voor meer functies...", {
        fontFamily: "Georgia, serif", fontSize: "12.5px", fontStyle: "italic", color: "#f4c655", resolution: TEXT_RES
      }).setOrigin(0.5);
    }

    if (sjaarsUnlocked) {
      this.add.text(width / 2, 372, "KIES JE STAND", {
        fontFamily: UI_FONT, fontSize: "10px", fontStyle: "bold", color: "#f5d7a3", letterSpacing: 2, resolution: TEXT_RES
      }).setOrigin(0.5);
      [
        { role: "groupie", label: "GROUPIECOOKED", x: width / 2 - 92 },
        { role: "sjaars", label: "SJAARSCOOKED", x: width / 2 + 92 }
      ].forEach(({ role, label, x }) => {
        const active = this.role === role;
        if (active) {
          this.add.rectangle(x, 398, 176, 38, 0xe84f3b, 0.2);
        }
        const btn = this.add.rectangle(x, 398, 168, 30, active ? 0x080707 : 0x1b1716)
          .setStrokeStyle(active ? 2 : 1.2, active ? 0xe84f3b : 0xd6a64c)
          .setInteractive({ useHandCursor: true });
        this.add.text(x, 398, label, {
          fontFamily: UI_FONT, fontSize: "10px", fontStyle: "bold",
          color: active ? "#e84f3b" : "#f7eedc", letterSpacing: 1, resolution: TEXT_RES
        }).setOrigin(0.5);
        btn.on("pointerdown", () => {
          soundEffects.playPop();
          this.role = setPlayerRole(role);
          syncDocumentTitle(this.role);
          this.scene.restart({ role: this.role });
        });
      });
    }

    const deviceLabelY = sjaarsUnlocked ? 426 : 404;
    const deviceBtnY = sjaarsUnlocked ? 450 : 428;
    const playerLabelY = sjaarsUnlocked ? 479 : 462;
    const playerBtnY = sjaarsUnlocked ? 503 : 486;
    const tutorialY = sjaarsUnlocked ? 540 : 530;

    this.add.text(width / 2, deviceLabelY, "KIES JE APPARAAT", {
      fontFamily: UI_FONT, fontSize: "10px", fontStyle: "bold", color: "#f5d7a3", letterSpacing: 2, resolution: TEXT_RES
    }).setOrigin(0.5);
    this.deviceModeButtons = {};
    [
      { mode: "laptop", label: "LAPTOP", x: width / 2 - 82 },
      { mode: "phone", label: "TELEFOON", x: width / 2 + 82 }
    ].forEach(({ mode, label, x }) => {
      const glow = this.add.rectangle(x, deviceBtnY, 156, 38, 0xe84f3b, 0.2);
      const button = this.add.rectangle(x, deviceBtnY, 148, 30, 0x1b1716)
        .setInteractive({ useHandCursor: true });
      const text = this.add.text(x, deviceBtnY, label, {
        fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold",
        color: "#f7eedc", letterSpacing: 1, resolution: TEXT_RES
      }).setOrigin(0.5);
      button.on("pointerdown", () => {
        soundEffects.playPop();
        this.setDeviceMode(mode);
      });
      this.deviceModeButtons[mode] = { button, glow, label: text };
    });
    this.updateDeviceModeButtons();

    this.playerCountTitle = this.add.text(width / 2, playerLabelY, "LAPTOP: AANTAL SPELERS", {
      fontFamily: UI_FONT, fontSize: "10px", fontStyle: "bold", color: "#f5d7a3", letterSpacing: 2, resolution: TEXT_RES
    }).setOrigin(0.5);
    this.playerCountButtons = {};
    [
      { count: 1, label: "1 SPELER", x: width / 2 - 82 },
      { count: 2, label: "2 SPELERS", x: width / 2 + 82 }
    ].forEach(({ count, label, x }) => {
      const glow = this.add.rectangle(x, playerBtnY, 156, 38, 0xe84f3b, 0.2);
      const button = this.add.rectangle(x, playerBtnY, 148, 30, 0x1b1716)
        .setInteractive({ useHandCursor: true });
      const buttonLabel = this.add.text(x, playerBtnY, label, {
        fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold",
        color: "#f7eedc", letterSpacing: 1, resolution: TEXT_RES
      }).setOrigin(0.5);
      button.on("pointerdown", () => {
        soundEffects.playPop();
        this.setPlayerCount(count);
      });
      this.playerCountButtons[count] = { button, glow, label: buttonLabel };
    });
    this.updatePlayerCountButtons();

    this.tutorialGlow = this.add.rectangle(width / 2, tutorialY, 258, 38, 0xe84f3b, 0.2);
    this.tutorialButton = this.add.rectangle(width / 2, tutorialY, 250, 30, 0x1b1716)
      .setInteractive({ useHandCursor: true });
    this.tutorialLabel = this.add.text(width / 2, tutorialY, "", {
      fontFamily: UI_FONT, fontSize: "11px", fontStyle: "bold",
      color: "#f7eedc", letterSpacing: 1, resolution: TEXT_RES
    }).setOrigin(0.5);
    this.tutorialButton.on("pointerdown", () => {
      soundEffects.playPop();
      this.tutorialUserToggled = true;
      this.tutorialEnabled = !this.tutorialEnabled;
      this.updateTutorialButton();
    });
    this.updateTutorialButton();

    const playX = width / 2 - 205;
    const shopX = width / 2 + 10;
    const helpX = width / 2 + 215;
    const canCustomLayout = this.level >= 3;

    this.add.rectangle(playX, 588, 218, 56, 0xe84f3b, 0.22);
    const play = this.add.rectangle(playX, 588, 210, 48, 0x4b1512)
      .setStrokeStyle(2, 0xe84f3b).setInteractive({ useHandCursor: true });
    this.add.text(playX, 588, canCustomLayout ? "BAR INDELEN" : "SPELEN", {
      fontFamily: UI_FONT, fontSize: "14px", fontStyle: "bold", color: "#fff8e9", letterSpacing: 1.5, resolution: TEXT_RES
    }).setOrigin(0.5);
    play.on("pointerdown", () => {
      soundEffects.playPop();
      this.scene.start(canCustomLayout ? "layout" : "pub", {
        level: this.level,
        deviceMode: this.deviceMode,
        playerCount: this.playerCount,
        tutorialEnabled: this.tutorialEnabled,
        role: this.role
      });
    });

    const shop = this.add.rectangle(shopX, 588, 190, 48, 0x261412)
      .setStrokeStyle(1.5, 0xd6a64c).setInteractive({ useHandCursor: true });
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
        role: this.role,
        returnTo: "menu"
      });
    });

    const help = this.add.rectangle(helpX, 588, 170, 48, 0x1a1413)
      .setStrokeStyle(1.2, 0x9b7945).setInteractive({ useHandCursor: true });
    this.add.text(helpX, 588, "UITLEG", {
      fontFamily: UI_FONT, fontSize: "13px", fontStyle: "bold", color: "#f7eedc", letterSpacing: 1.5, resolution: TEXT_RES
    }).setOrigin(0.5);
    help.on("pointerdown", () => {
      soundEffects.playPop();
      this.showHelp();
    });

    if (sjaarsUnlocked) {
      const nextGameLink = this.add.text(width / 2, 650, "Bekijk ons volgende spel: Astarte Bier Clicker →", {
        fontFamily: UI_FONT,
        fontSize: "12.5px",
        fontStyle: "italic",
        color: "#d6a64c",
        resolution: TEXT_RES
      })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      nextGameLink.on("pointerover", () => nextGameLink.setColor("#fff5e4"));
      nextGameLink.on("pointerout", () => nextGameLink.setColor("#d6a64c"));
      nextGameLink.on("pointerdown", () => {
        soundEffects.playPop();
        window.location.href = "../AstarteBierClicker/";
      });
    }
  }

  syncMenuBackdropBand(bandTop, bandBottom) {
    const canvas = this.game?.canvas;
    const shell = document.querySelector(".game-shell");
    if (!canvas || !shell) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.height) return;
    const topPx = rect.top + (bandTop / 720) * rect.height;
    const bottomPx = rect.top + (bandBottom / 720) * rect.height;
    shell.style.setProperty("--menu-band-top", `${topPx.toFixed(1)}px`);
    shell.style.setProperty("--menu-band-bottom", `${bottomPx.toFixed(1)}px`);
  }

  bindMenuEdgeControls(unlocked, sjaarsUnlocked) {
    const leaderboardBtn = document.getElementById("menu-leaderboard-btn");
    const puzzleBadge = document.getElementById("menu-puzzle-badge");
    const devBackBtn = document.getElementById("menu-dev-back-btn");
    const unlockAllBtn = document.getElementById("menu-unlock-all-btn");
    const soundBtn = document.getElementById("menu-sound-btn");
    const resetBtn = document.getElementById("menu-reset-btn");
    const devReturn = isDevReturnActive();

    bindGroupieLeaderboardModal();
    syncGroupieLeaderboardProgress();
    if (leaderboardBtn) {
      leaderboardBtn.onclick = () => {
        soundEffects.playPop();
        openGroupieLeaderboardModal();
      };
    }

    if (puzzleBadge) puzzleBadge.textContent = `PUZZELSTUKJES: ${getPuzzleBank()}`;
    if (devBackBtn) {
      devBackBtn.hidden = !devReturn;
      devBackBtn.onclick = () => {
        soundEffects.playPop();
        window.location.href = "./dev.html";
      };
    }
    if (unlockAllBtn) {
      unlockAllBtn.hidden = !devReturn;
      unlockAllBtn.onclick = () => {
        soundEffects.playPop();
        unlockAllForDev(LEVELS.length - 1);
        this.tutorialEnabled = null;
        this.tutorialUserToggled = false;
        this.scene.restart({ role: this.role });
      };
    }
    if (resetBtn) {
      resetBtn.hidden = !(unlocked >= 1 || sjaarsUnlocked);
      resetBtn.onclick = () => {
        soundEffects.playPop();
        this.showResetConfirm();
      };
    }
    if (soundBtn) {
      soundBtn.onclick = () => {
        setSoundMuted(!isSoundMuted());
        this.updateSoundButton();
        if (!isSoundMuted()) soundEffects.playPop();
      };
    }
    this.updateSoundButton();
  }

  unbindMenuEdgeControls() {
    ["menu-leaderboard-btn", "menu-dev-back-btn", "menu-unlock-all-btn", "menu-sound-btn", "menu-reset-btn"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.onclick = null;
    });
  }

  drawMenuDoodles(g, width) {
    // Top-left & top-right festive sparkle / glass silhouettes near title
    g.lineStyle(2, 0xe84f3b, 0.72);
    g.strokeTriangle(275, 118, 293, 146, 268, 144);
    g.lineStyle(2, 0xd6a64c, 0.72);
    g.lineBetween(312, 108, 304, 134);
    g.lineBetween(824, 106, 834, 134);
    g.strokeCircle(828, 106, 5);
    g.lineStyle(1.5, 0xf4c655, 0.7);
    for (const [sx, sy] of [[242, 74], [872, 152], [218, 358], [902, 344], [250, 498], [888, 502]]) {
      g.lineBetween(sx - 5, sy, sx + 5, sy);
      g.lineBetween(sx, sy - 5, sx, sy + 5);
    }

    // Left pint doodle (clear of center buttons & left suggestion card)
    g.fillStyle(0xd6a64c, 0.85);
    g.fillRoundedRect(200, 190, 26, 36, 4);
    g.fillStyle(0xfff5e4, 0.9);
    g.fillRoundedRect(198, 184, 30, 9, 4);
    g.lineStyle(1.6, 0x0d0b0a, 0.7);
    g.strokeRoundedRect(200, 190, 26, 36, 4);

    // Right snack box doodle
    g.fillStyle(0xe84f3b, 0.85);
    g.fillRoundedRect(width - 232, 190, 28, 32, 4);
    g.fillStyle(0xfff5e4, 0.9);
    g.fillEllipse(width - 218, 188, 26, 10);
    g.lineStyle(1.6, 0x0d0b0a, 0.7);
    g.strokeRoundedRect(width - 232, 190, 28, 32, 4);

    // Mid-flank Weizen glass (left) & cocktail/tap cup (right)
    g.fillStyle(0xd6a64c, 0.8);
    g.fillPoints([{ x: 188, y: 468 }, { x: 212, y: 468 }, { x: 207, y: 514 }, { x: 193, y: 514 }], true);
    g.fillStyle(0xfff5e4, 0.9);
    g.fillEllipse(200, 466, 26, 9);

    g.fillStyle(0xe84f3b, 0.82);
    g.fillPoints([{ x: width - 216, y: 472 }, { x: width - 190, y: 472 }, { x: width - 195, y: 514 }, { x: width - 211, y: 514 }], true);
    g.fillStyle(0xf4c655, 0.9);
    g.fillEllipse(width - 203, 471, 24, 7);
  }

  updateSoundButton() {
    const muted = isSoundMuted();
    const soundBtn = document.getElementById("menu-sound-btn");
    if (soundBtn) {
      soundBtn.textContent = muted ? "GELUID: UIT" : "GELUID: AAN";
      soundBtn.classList.toggle("is-muted", muted);
    }
  }

  setDeviceMode(mode) {
    this.deviceMode = mode;
    if (mode === "phone") this.playerCount = 1;
    document.body.dataset.deviceMode = mode;
    this.updateDeviceModeButtons();
    this.updatePlayerCountButtons();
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
      const active = Number(count) === this.playerCount;
      entry.glow.setVisible(visible && active);
      entry.button
        .setVisible(visible)
        .setFillStyle(active ? 0x080707 : 0x1b1716)
        .setStrokeStyle(active ? 2 : 1.2, active ? 0xe84f3b : 0xd6a64c);
      entry.label
        .setVisible(visible)
        .setColor(active ? "#fff5e4" : "#f7eedc");
    });
  }

  updateTutorialButton() {
    this.tutorialLabel?.setText(`TIPS VAN LEDEN: ${this.tutorialEnabled ? "AAN" : "UIT"}`);
    this.tutorialGlow?.setVisible(this.tutorialEnabled);
    this.tutorialButton
      ?.setFillStyle(this.tutorialEnabled ? 0x080707 : 0x1b1716)
      .setStrokeStyle(this.tutorialEnabled ? 2 : 1.2, this.tutorialEnabled ? 0xe84f3b : 0xd6a64c);
    this.tutorialLabel?.setColor(this.tutorialEnabled ? "#fff5e4" : "#f7eedc");
  }

  updateDeviceModeButtons() {
    Object.entries(this.deviceModeButtons ?? {}).forEach(([mode, entry]) => {
      const active = mode === this.deviceMode;
      entry.glow.setVisible(active);
      entry.button
        .setFillStyle(active ? 0x080707 : 0x1b1716)
        .setStrokeStyle(active ? 2 : 1.2, active ? 0xe84f3b : 0xd6a64c);
      entry.label.setColor(active ? "#fff5e4" : "#f7eedc");
    });
  }

  showHelp() {
    delete document.body.dataset.activeScene;
    const { width, height } = this.scale;
    const panel = this.add.container(0, 0).setDepth(10);
    panel.add(this.add.rectangle(width / 2, height / 2, width, height, 0x0c0908, 0.96));
    panel.add(this.add.rectangle(width / 2, height / 2, 680, 460, 0x181210).setStrokeStyle(2, 0xd6a64c));
    panel.add(this.add.text(width / 2, height / 2 - 165, "ZO WERKT DE BAR", {
      fontFamily: "Georgia, serif", fontSize: "32px", color: "#fff5e4", resolution: TEXT_RES
    }).setOrigin(0.5));
    const sjaarsHelp = this.role === "sjaars"
      ? "\n\nSJAARS-STAND: jij tapt en zet drankjes op de bar; jouw automatische Groupie neemt bonnen op en serveert de hele zaal!"
      : "";
    panel.add(this.add.text(width / 2, height / 2 - 114,
      `DOEL: maak bestellingen compleet en vul de puzzel tot 20 stukken.\n\n1. Neem bij een wachtend Lid de bestelling op.\n2. Pak het juiste glas en tap het drankje (of frituur de snack en leg hem op een bordje).\n3. Serveer het bij elk Lid dat dat product op de bon heeft.\n\nTe rustig? Gebruik de TELEFOON op de bar om extra Leden (tot 60) binnen te roepen! Leden in de weg kun je wegduwen (ze worden dan wel boos). In de Puzzelwinkel kun je een Sprintknop en Twee handen kopen.${sjaarsHelp}\n\nLAPTOP 1P: WASD/pijltjes + spatie · Duwen: E · Sprint (winkel): Shift.\nLAPTOP 2P: P1 WASD + spatie + E + L-Shift · P2 pijltjes + Enter + / + R-Shift.\nTELEFOON: horizontaal · joystick links · DUW, SPRINT en BEDIEN rechts.`,
      { fontFamily: UI_FONT, fontSize: "11.5px", color: "#e8ddd0", align: "center", lineSpacing: 4, wordWrap: { width: 625 }, resolution: TEXT_RES }
    ).setOrigin(0.5, 0));
    const close = this.add.rectangle(width / 2, height / 2 + 184, 190, 48, 0x8e1916)
      .setStrokeStyle(1.5, 0xe84f3b).setInteractive({ useHandCursor: true });
    panel.add(close);
    panel.add(this.add.text(width / 2, height / 2 + 184, "BEGREPEN", {
      fontFamily: UI_FONT, fontSize: "14px", fontStyle: "bold", color: "#fff8e9", letterSpacing: 2, resolution: TEXT_RES
    }).setOrigin(0.5));
    close.on("pointerdown", () => {
      soundEffects.playPop();
      panel.destroy(true);
      document.body.dataset.activeScene = "menu";
    });
  }

  showResetConfirm() {
    delete document.body.dataset.activeScene;
    const { width, height } = this.scale;
    const panel = this.add.container(0, 0).setDepth(20);
    panel.add(
      this.add.rectangle(width / 2, height / 2, width, height, 0x0c0908, 0.94)
        .setInteractive()
    );
    panel.add(
      this.add.rectangle(width / 2, height / 2, 500, 240, 0x181210)
        .setStrokeStyle(2, 0xe84f3b)
    );
    panel.add(this.add.text(width / 2, height / 2 - 72, "WEET JE DIT ZEKER?", {
      fontFamily: "Georgia, serif", fontSize: "28px", color: "#fff5e4", resolution: TEXT_RES
    }).setOrigin(0.5));
    panel.add(this.add.text(width / 2, height / 2 - 26,
      "Je vrijgespeelde levels, puzzelstukjes en upgrades worden gewist zodat je helemaal opnieuw kunt beginnen vanaf level 1.",
      { fontFamily: UI_FONT, fontSize: "13px", color: "#e8ddd0", align: "center", lineSpacing: 5, wordWrap: { width: 430 }, resolution: TEXT_RES }
    ).setOrigin(0.5, 0));

    const cancelBtn = this.add.rectangle(width / 2 - 104, height / 2 + 72, 176, 42, 0x241715)
      .setStrokeStyle(1.2, 0xd6a64c)
      .setInteractive({ useHandCursor: true });
    panel.add(cancelBtn);
    panel.add(this.add.text(width / 2 - 104, height / 2 + 72, "ANNULEREN", {
      fontFamily: UI_FONT, fontSize: "12px", fontStyle: "bold", color: "#f7eedc", letterSpacing: 1.2, resolution: TEXT_RES
    }).setOrigin(0.5));
    cancelBtn.on("pointerdown", () => {
      soundEffects.playPop();
      panel.destroy(true);
      document.body.dataset.activeScene = "menu";
    });

    const confirmBtn = this.add.rectangle(width / 2 + 104, height / 2 + 72, 176, 42, 0x8e1916)
      .setStrokeStyle(1.5, 0xe84f3b)
      .setInteractive({ useHandCursor: true });
    panel.add(confirmBtn);
    panel.add(this.add.text(width / 2 + 104, height / 2 + 72, "JA, RESET ALLES", {
      fontFamily: UI_FONT, fontSize: "12px", fontStyle: "bold", color: "#fff8e9", letterSpacing: 1.2, resolution: TEXT_RES
    }).setOrigin(0.5));
    confirmBtn.on("pointerdown", () => {
      soundEffects.playPop();
      resetAllProgress();
      this.level = 0;
      this.role = "groupie";
      this.tutorialEnabled = null;
      this.tutorialUserToggled = false;
      syncDocumentTitle("groupie");
      panel.destroy(true);
      this.scene.restart({ role: "groupie" });
    });
  }

  drawMiniStar(g, cx, cy, outerR, innerR, filled) {
    const pts = [];
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? outerR : innerR;
      pts.push({ x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r });
    }
    g.fillStyle(filled ? 0xf4c655 : 0x3a2c27, 1);
    g.fillPoints(pts, true);
    g.lineStyle(0.9, filled ? 0xfff3d4 : 0x7d6245, 0.9);
    g.strokePoints(pts, true);
  }

  getUnlockedLevel() {
    return getUnlockedLevelIndex(LEVELS.length - 1);
  }
}
import { MenuScene } from "./scenes/MenuScene.js";
import { LayoutScene } from "./scenes/LayoutScene.js";
import { PubScene } from "./scenes/PubScene.js";
import { ShopScene } from "./scenes/ShopScene.js";

const game = new Phaser.Game({
  type: Phaser.AUTO,
  width: 1120,
  height: 720,
  parent: "game-container",
  backgroundColor: "#26392e",
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { antialias: true, pixelArt: false },
  scene: [MenuScene, LayoutScene, PubScene, ShopScene]
});

window.addEventListener("beforeunload", () => game.destroy(true));

const suggestForm = document.getElementById("menu-suggest-form");
const suggestStatus = document.getElementById("menu-suggest-status");
if (suggestForm) {
  suggestForm.querySelectorAll("input, textarea").forEach((field) => {
    field.addEventListener("keydown", (event) => event.stopPropagation());
    field.addEventListener("keyup", (event) => event.stopPropagation());
  });
  suggestForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitBtn = suggestForm.querySelector("button[type='submit']");
    if (submitBtn) submitBtn.disabled = true;
    if (suggestStatus) {
      suggestStatus.className = "menu-suggest-status";
      suggestStatus.textContent = "Versturen...";
    }
    try {
      const response = await fetch(suggestForm.action, {
        method: "POST",
        body: new FormData(suggestForm),
        headers: { Accept: "application/json" }
      });
      if (!response.ok) throw new Error("Submit failed");
      suggestForm.reset();
      if (suggestStatus) {
        suggestStatus.className = "menu-suggest-status";
        suggestStatus.textContent = "Verstuurd! Bedankt.";
      }
    } catch {
      if (suggestStatus) {
        suggestStatus.className = "menu-suggest-status is-error";
        suggestStatus.textContent = "Versturen mislukt, probeer opnieuw.";
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}
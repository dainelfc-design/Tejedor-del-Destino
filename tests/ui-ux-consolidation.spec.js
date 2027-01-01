import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";

const gameFile = pathToFileURL(resolve(process.cwd(), "prototype/fateweaver.html")).href;

test("configuration contains appearance and the game log without loose header controls", async ({ page }) => {
  await page.goto(gameFile);
  await page.locator("#theme-toggle").click();
  await expect(page.locator("#theme-menu")).toBeVisible();
  await expect(page.locator("#theme-current-label")).toHaveText("Azul");
  await expect(page.locator("#event-log-panel > summary")).toHaveText("☷ Registro de partida");
  await expect(page.locator("#copy-event-log-quick")).toHaveCount(0);
  await page.locator("#event-log-panel > summary").click();
  await expect(page.locator("#event-log")).toBeVisible();
});

test("theme selection updates the visible active-theme label", async ({ page }) => {
  await page.goto(gameFile);
  await page.locator("#theme-toggle").click();
  await page.locator('[data-theme-choice="green"]').click();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "green");
  await expect(page.locator("#theme-current-label")).toHaveText("Verde");
});

test("global navigation and dungeon-section controls have distinct shapes", async ({ page }) => {
  await page.goto(gameFile);
  const shapes = await page.evaluate(() => ({
    global: getComputedStyle(document.querySelector("#global-nav-toggle")).borderRadius,
    dungeon: getComputedStyle(document.querySelector("#dungeon-section-toggle")).borderRadius
  }));
  expect(shapes.global).not.toBe(shapes.dungeon);
  await expect(page.locator("#dungeon-section-toggle")).toHaveText("Secciones");
});

test("inactive dice show a cross while exhausted dice do not", async ({ page }) => {
  await page.goto(gameFile);
  const pseudo = await page.evaluate(() => {
    const inactive = document.createElement("button");
    inactive.className = "die-card red inactive";
    const exhausted = document.createElement("button");
    exhausted.className = "die-card red exhausted";
    document.body.append(inactive, exhausted);
    const result = {
      inactive: getComputedStyle(inactive, "::after").content,
      exhausted: getComputedStyle(exhausted, "::after").content
    };
    inactive.remove(); exhausted.remove();
    return result;
  });
  expect(pseudo.inactive).toContain("✕");
  expect(pseudo.exhausted).toBe("none");
});

test("movement uses integrated visual dice controls rather than a native select", async ({ page }) => {
  await page.goto(gameFile);
  await expect(page.locator("#dungeon-movement-die-options")).toHaveCount(1);
  await expect(page.locator("#dungeon-movement-die")).toHaveCount(0);
});

test("hidden-room placement and foresight keep the unrevealed room identity private", async () => {
  const source = readFileSync(resolve(process.cwd(), "prototype/fateweaver.html"), "utf8");
  expect(source).toContain("function openHiddenRoomChoice(cell)");
  expect(source).toContain('movementDieId:movement.movementPoints<1?selectedMovementDieId:null');
  expect(source).toContain('const previewCard={name:"Nueva sala",openings:[]}');
  expect(source).not.toContain('addInteractionButton(panel,"Previsión"');
  expect(source).toContain("function cancelDungeonOrientation()");
  expect(source).toContain("dungeon-cancel-movement");
});

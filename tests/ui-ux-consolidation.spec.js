import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";

const gameFile = pathToFileURL(resolve(process.cwd(), "prototype/fateweaver.html")).href;

async function startGame(page) {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
}

test("configuration contains appearance and the game log without loose header controls", async ({ page }) => {
  await page.goto(gameFile);
  await page.locator("#theme-toggle").click();
  await expect(page.locator("#theme-menu")).toBeVisible();
  await expect(page.locator("#theme-current-label")).toHaveText("Azul");
  await expect(page.locator("#event-log-panel > summary")).toHaveText("Registro de partida");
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
  await startGame(page);
  await page.evaluate(() => {
    const turn = window.FateweaverDev.getTurn();
    turn.phase = "actions";
    turn.dice[0].status = "inactive";
    turn.dice[1].status = "exhausted";
    window.FateweaverDev.renderDiceTurn();
  });
  await expect(page.locator("#dice-pool .die-card.inactive .die-inactive-cross")).toHaveText("✕");
  await expect(page.locator("#dice-pool .die-card.exhausted .die-inactive-cross")).toHaveCount(0);
});

test("movement uses integrated visual dice controls rather than a native select", async ({ page }) => {
  await page.goto(gameFile);
  await expect(page.locator("#dungeon-movement-die-options")).toHaveCount(1);
  await expect(page.locator("#dungeon-movement-die")).toHaveCount(0);
});

test("hidden-room placement and foresight keep the unrevealed room identity private", async () => {
  const source = readFileSync(resolve(process.cwd(), "prototype/fateweaver.html"), "utf8");
  expect(source).toContain("function openHiddenRoomChoice(cell)");
  expect(source).toContain("function orientCompleteMap()");
  expect(source).toContain("activeDungeon.reveal(target.x,target.y,current.x,current.y);");
  expect(source).not.toContain('textContent="Coloca la nueva habitación"');
  expect(source).not.toContain('addInteractionButton(panel,"Previsión"');
  expect(source).toContain("function cancelDungeonMove()");
  expect(source).toContain("dungeon-cancel-movement");
});


test("the selected appearance theme persists after reloading the offline game", async ({ page }) => {
  await page.goto(gameFile);
  await page.locator("#theme-toggle").click();
  await page.locator('[data-theme-choice="gold"]').click();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "gold");
  await page.reload();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "gold");
  await expect(page.locator("#theme-current-label")).toHaveText("Dorado");
});
 
test("attributions and licenses are available from configuration in an accessible dialog", async ({ page }) => {
  await page.goto(gameFile);
  await page.locator("#theme-toggle").click();
  const openCredits = page.getByRole("button", { name: "Atribuciones y licencias" });
  await expect(openCredits).toBeVisible();
  await openCredits.click();
  const dialog = page.getByRole("dialog", { name: "Atribuciones y licencias" });
  await expect(dialog).toBeVisible();
  const creditCount = await page.evaluate(() => Object.keys(window.FateweaverDev.IconRegistry).length);
  await expect(dialog.locator("#icon-credits li")).toHaveCount(creditCount);
  await expect(dialog.getByRole("link", { name: "Creative Commons Attribution 3.0 (CC BY 3.0)" })).toHaveAttribute("href", "https://creativecommons.org/licenses/by/3.0/");
  await expect(dialog.locator("#icon-credits a")).toHaveCount(creditCount);
  const secureExternalLinks = await dialog.locator("#icon-credits a").evaluateAll(links => links.every(link => link.target === "_blank" && link.relList.contains("noopener") && link.relList.contains("noreferrer")));
  expect(secureExternalLinks).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.locator("#theme-menu")).toBeVisible();
  await expect(openCredits).toBeFocused();
  await openCredits.click();
  await page.locator("#close-credits").click();
  await expect(dialog).toBeHidden();
  await expect(page.locator("#theme-menu")).toBeVisible();
  await expect(openCredits).toBeFocused();
  await openCredits.click();
  await page.locator("#credits-dialog").click({ position: { x: 4, y: 4 } });
  await expect(dialog).toBeHidden();
  await expect(page.locator("#theme-menu")).toBeVisible();
  await expect(openCredits).toBeFocused();
  await expect(page.locator("footer .credits-compact")).toHaveCount(0);
});

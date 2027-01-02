import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const gameFile = pathToFileURL(resolve(process.cwd(), "prototype/fateweaver.html")).href;

async function startGame(page) {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption("light-sword");
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.dice.forEach((die, index) => {
      die.status = "available";
      die.value = [6, 4, 3, 2, 1][index % 5];
    });
    const dungeon = dev.getDungeon();
    const movement = dungeon.getMovementState().position;
    const adjacent = dungeon.getPublicMap().filter(cell =>
      !cell.revealed && dungeon.validOrientations(cell.x, cell.y, movement.x, movement.y).length
    );
    adjacent.forEach((cell, index) => {
      const orientations = dungeon.validOrientations(cell.x, cell.y, movement.x, movement.y);
      dungeon.reveal(cell.x, cell.y, movement.x, movement.y, orientations[index % orientations.length]);
      if (index === 0) dev.Enemies.generate(cell.position, "remote");
    });
    dev.show("dungeon");
    dev.renderDungeonView();
  });
}

test("the dungeon is the interactive board, with equal rooms and no permanent room viewer", async ({ page }) => {
  await startGame(page);
  await expect(page.locator("#dungeon-grid .dungeon-room")).toHaveCount(16);
  await expect(page.locator("#dungeon-rotate-map")).toBeVisible();
  await expect(page.locator("#dungeon-viewer-section")).toHaveCount(0);
  await expect(page.locator("#dungeon-room-viewer")).toHaveCount(0);
  await expect(page.locator("#dungeon-room-context")).toHaveCount(0);
  await expect(page.locator("#dungeon-map-viewport")).toBeVisible();
  await expect(page.locator("#dungeon-locate-player")).toBeVisible();
  await expect(page.locator("#dungeon-map-section .dungeon-legend span")).toHaveCount(5);
  await page.locator("#dungeon-grid .current-room").click();
  await expect(page.locator("#dungeon-room-context")).toBeVisible();
  await expect(page.locator("#dungeon-room-context")).toHaveAttribute("role", "dialog");
  await expect(page.locator("#dungeon-room-details")).toContainText(/Cámara|Sala|Habitación/);
  await page.getByRole("button", { name: "Cerrar" }).click();
  await expect(page.locator("#dungeon-room-context")).toHaveCount(0);
  await expect(page.locator("#dungeon-section-menu button")).toHaveCount(2);
  await expect(page.locator("#dungeon-grid .dungeon-player-token")).toBeVisible();
  await expect(page.locator("#dungeon-grid .dungeon-room-emblem").first()).toBeVisible();
  await expect(page.locator("#dungeon-active-enemies .dungeon-enemy-card").first()).toBeVisible();

  const geometry = await page.locator("#dungeon-grid .dungeon-room").evaluateAll(nodes =>
    nodes.map(node => {
      const rect = node.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    })
  );
  const reference = geometry[0];
  for (const room of geometry) {
    expect(Math.abs(room.width - reference.width)).toBeLessThan(1);
    expect(Math.abs(room.height - reference.height)).toBeLessThan(1);
    expect(Math.abs(room.width - room.height)).toBeLessThan(1);
  }

  const viewport = page.locator("#dungeon-map-viewport");
  expect(await viewport.evaluate(node => getComputedStyle(node).overflowX)).toMatch(/auto|scroll/);
  const gridWidth = await page.locator("#dungeon-grid").evaluate(node => node.getBoundingClientRect().width);
  expect(gridWidth).toBeGreaterThanOrEqual(560);
  expect(gridWidth).toBeLessThanOrEqual(720);

  await page.screenshot({ path: "test-results/dungeon-board-mobile-desktop.png", fullPage: true });
  await test.info().attach("dungeon-board-visual-check", {
    body: await page.screenshot({ fullPage: true }),
    contentType: "image/png"
  });
});


test("mobile dungeon map can scroll horizontally and vertically without moving its controls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await startGame(page);
  const viewport = page.locator("#dungeon-map-viewport");
  const dimensions = await viewport.evaluate(node => ({
    clientWidth: node.clientWidth, scrollWidth: node.scrollWidth,
    clientHeight: node.clientHeight, scrollHeight: node.scrollHeight
  }));
  expect(dimensions.scrollWidth).toBeGreaterThan(dimensions.clientWidth);
  expect(dimensions.scrollHeight).toBeGreaterThan(dimensions.clientHeight);
  await viewport.evaluate(node => { node.scrollLeft = 120; node.scrollTop = 120; });
  const position = await viewport.evaluate(node => ({ left: node.scrollLeft, top: node.scrollTop }));
  expect(position.left).toBeGreaterThan(0);
  expect(position.top).toBeGreaterThan(0);
  await expect(page.locator("#dungeon-locate-player")).toBeVisible();
});

test("hidden room backs remain uniformly gray and reveal only a door symbol across themes", async ({ page }) => {
  await startGame(page);
  const samples = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    const player = dungeon.getMovementState().position;
    const target = dungeon.cells.find(cell => cell.revealed && cell.position !== player.position);
    if (!target) throw new Error("No hay una habitación revelada que pueda ocultarse para probar el reverso.");
    target.revealed = false;
    const themes = ["blue", "green", "red", "gray", "gold"];
    return themes.map(theme => {
      document.body.dataset.theme = theme;
      dev.renderDungeonView();
      const tile = document.querySelector('#dungeon-grid [data-position="' + target.position + '"]');
      const style = getComputedStyle(tile);
      return {
        theme,
        backgroundImage: style.backgroundImage,
        backgroundColor: style.backgroundColor,
        doorBorder: getComputedStyle(tile, "::before").borderTopWidth,
        label: tile.getAttribute("aria-label"),
        text: tile.textContent.trim()
      };
    });
  });
  expect(samples).toEqual(["blue", "green", "red", "gray", "gold"].map(theme => ({
    theme,
    backgroundImage: "none",
    backgroundColor: "rgb(85, 93, 105)",
    doorBorder: "2px",
    label: "Explorar habitación conectada",
    text: ""
  })));
});

test("tapping the player pawn opens Characters and tapping an enemy pawn locates its active card", async ({ page }) => {
  await startGame(page);
  await page.locator("#dungeon-grid .dungeon-player-token").click();
  await expect(page.locator("#view-character")).toHaveClass(/active/);
  await expect(page.locator("#view-objectives")).not.toHaveClass(/active/);

  await page.evaluate(() => window.FateweaverDev.show("dungeon"));
  const enemyToken = page.locator("#dungeon-grid .dungeon-enemy-token").first();
  await expect(enemyToken).toBeVisible();
  await expect(enemyToken).toHaveJSProperty("tagName", "BUTTON");
  await enemyToken.focus();
  await expect(enemyToken).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#dungeon-active-enemies .dungeon-enemy-card").first()).toHaveClass(/enemy-token-focus/);
});

test("room context closes with Escape and restores focus to the opening room", async ({ page }) => {
  await startGame(page);
  const currentRoom = page.locator("#dungeon-grid .current-room");
  const position = await currentRoom.getAttribute("data-position");
  await currentRoom.click();
  await expect(page.locator("#dungeon-room-context")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#dungeon-room-context")).toHaveCount(0);
  const focusedPosition = await page.evaluate(() => document.activeElement?.getAttribute("data-position"));
  expect(focusedPosition).toBe(position);
});

test("pending movement blocks remote room consultation until cancelled", async ({ page }) => {
  await startGame(page);
  const movementPanel=page.locator(".dungeon-movement");
  await expect(movementPanel).toBeHidden();
  const targetPosition = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const current = dev.getDungeon().getMovementState().position;
    const target = dev.getDungeon().getPublicMap().find(cell =>
      cell.revealed && cell.position !== current.position && dev.Enemies.getActiveAt(cell.position).length === 0
    );
    return target?.position ?? null;
  });
  expect(targetPosition).not.toBeNull();
  const target = page.locator(`#dungeon-grid [data-position="${targetPosition}"]`);
  await target.click();
  await expect(movementPanel).toBeVisible();
  await expect(page.locator("#dungeon-start-movement")).toContainText("Confirmar movimiento");
  await expect(target).toHaveClass(/selected-room/);
  const selectedOutline = await target.evaluate(element => getComputedStyle(element).outlineStyle);
  expect(selectedOutline).toBe("solid");

  await target.click();
  await expect(page.locator("#dungeon-room-context")).toHaveCount(0);
  await expect(page.locator("#dungeon-status")).toContainText("Ya fijaste un destino");

  await page.locator("#dungeon-cancel-movement").click();
  await expect(movementPanel).toBeHidden();
  await expect(page.locator("#dungeon-start-movement")).not.toContainText("Confirmar movimiento");
  await page.locator("#dungeon-grid .current-room").click();
  await expect(page.locator("#dungeon-room-context")).toBeVisible();
  await expect(page.locator("#dungeon-room-details")).toContainText("Habitación actual");
  await expect(page.locator("#dungeon-room-context .dungeon-context-close")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.locator("#dungeon-room-context")).toHaveCount(0);
});

test("room surfaces keep centered radial gradients without texture layers or inset shading", async ({ page }) => {
  await startGame(page);
  const style = await page.locator("#dungeon-grid .current-room").evaluate(element => ({
    background: getComputedStyle(element).backgroundImage,
    shadow: getComputedStyle(element).boxShadow,
    innerShadow: getComputedStyle(element, "::before").boxShadow
  }));
  expect(style.background).toContain("radial-gradient");
  expect(style.background).not.toContain("repeating-linear-gradient");
  expect(style.background.includes("50% 50%") || style.background.includes("radial-gradient(circle,")).toBe(true);
  expect(style.shadow).toBe("none");
  expect(style.innerShadow).toBe("none");
});

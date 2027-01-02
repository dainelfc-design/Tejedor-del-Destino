import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const gameFile = pathToFileURL(
  resolve(process.cwd(), "prototype/fateweaver.html")
).href;

test("the Stage 1 setup loads without browser errors", async ({ page }) => {
  const browserErrors = [];

  page.on("pageerror", error => browserErrors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") browserErrors.push(message.text());
  });

  await page.goto(gameFile);

  await expect(page).toHaveTitle(/Fateweaver/i);
  await expect(page.getByRole("heading", { name: "FATEWEAVER" })).toBeVisible();
  await expect(page.locator("#view-intro")).toBeVisible();
  await expect(page.locator("#event-log li")).toHaveCount(1);

  expect(browserErrors).toEqual([]);
});

test("the interaction log opens and records the intro navigation", async ({ page }) => {
  await page.goto(gameFile);
  await page.locator("#theme-toggle").click();
  const log = page.locator("#event-log-panel");
  await log.locator("summary").click();
  await expect(page.locator("#event-log")).toContainText("Base técnica de Etapa 1 inicializada.");
  await log.locator("summary").click();
  await page.locator("#theme-toggle").click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.locator("#view-race")).toBeVisible();
  await expect(page.locator("#event-log")).toContainText("Selección de raza");
  const entries = page.locator("#event-log li:not(.log-empty)");
  expect(await entries.count()).toBeGreaterThan(2);
  await expect(page.locator("#event-log")).toContainText("Accediste a: Introducción");
  await expect(page.locator("#event-log")).toContainText("Accediste a: Selección de raza");
});

test("racial detail explains the exact combination that activates the ability", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator("#race-list .race[data-race-id=\"human\"]").click();

  await expect(page.locator("#race-list .race[data-race-id=\"human\"] .race-detail")).toContainText(
    "Al menos una combinación de trío."
  );
});

test("race cards show colored die faces and HP with a heart", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  const human = page.locator('#race-list .race[data-race-id="human"]');
  await expect(human).toContainText("Fuerza");
  await expect(human).toContainText("Destreza");
  await expect(human).toContainText("Intelecto");
  await expect(human.locator(".race-die.red")).toHaveText("2");
  await expect(human.locator(".race-die.green")).toHaveText("1");
  await expect(human.locator(".race-die.blue")).toHaveText("2");
  await expect(human.locator(".race-hp")).toContainText("❤️ 10");
});

test("combination option labels have readable contrast", async ({ page }) => {
  await page.goto(gameFile);
  const color = await page.evaluate(() => {
    const meta = document.createElement("span");
    meta.className = "combo-card-meta";
    meta.textContent = "Opción 1 de 2";
    document.querySelector("#combo-candidates").append(meta);
    return getComputedStyle(meta).color;
  });
  expect(color).toBe("rgb(244, 248, 255)");
});

test("the selected equipment preview places its icon beside the item name", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator("#race-list .race[data-race-id=\"human\"]").click();
  
  await page.getByRole("button", { name: "Confirmar raza" }).click();

  await page.locator("#pick-primary").selectOption({ index: 1 });

  const preview = page.locator(".equipment-preview");
  await expect(preview.locator("svg.game-icon")).toBeVisible();
  await expect(preview.locator(".equipment-preview-name")).not.toBeEmpty();
});

test("the selected palette adapts window, cards, and text color while keeping typography consistent", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  const before = await page.evaluate(() => {
    const body = getComputedStyle(document.body);
    const windowStyle = getComputedStyle(document.querySelector("#setup-window"));
    const cardStyle = getComputedStyle(document.querySelector("#race-list .race"));
    return { font: body.fontFamily, color: body.color, window: windowStyle.backgroundImage, card: cardStyle.backgroundImage };
  });
  await page.locator("#theme-toggle").click();
  await expect(page.locator("#theme-menu")).toBeVisible();
  await page.locator('[data-theme-choice="green"]').click();
  const after = await page.evaluate(() => {
    const body = getComputedStyle(document.body);
    const windowStyle = getComputedStyle(document.querySelector("#setup-window"));
    const cardStyle = getComputedStyle(document.querySelector("#race-list .race"));
    return { font: body.fontFamily, color: body.color, window: windowStyle.backgroundImage, card: cardStyle.backgroundImage };
  });
  expect(after.font).toBe(before.font);
  expect(after.font).toContain("Inter");
  expect(after.color).not.toBe(before.color);
  expect(after.window).not.toBe(before.window);
  expect(after.card).not.toBe(before.card);
});

test("the Stage 1 setup remains usable at a mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(gameFile);

  await expect(page.getByRole("heading", { name: "FATEWEAVER" })).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth
  }));

  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
});

test("dice keep their attribute colors and controls sit directly below a 3+2/3+3 layout", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const diceView = document.querySelector("#view-dice");
    diceView.classList.remove("hidden");
    diceView.classList.add("active");
    diceView.setAttribute("aria-hidden", "false");
    for (let ancestor = diceView.parentElement; ancestor; ancestor = ancestor.parentElement) {
      ancestor.classList.remove("hidden");
      if (ancestor.id === "setup-views") ancestor.style.display = "block";
    }
    const pool = document.querySelector("#dice-pool");
    const controls = document.querySelector("#dice-controls");
    const colors = ["red", "green", "blue", "red", "green", "blue"];
    const makeDice = count => {
      pool.replaceChildren();
      colors.slice(0, count).forEach(color => {
        const die = document.createElement("button");
        die.className = "die-card " + color + " unassigned";
        die.textContent = "4";
        pool.append(die);
      });
      return [...pool.children].map(die => {
        const rect = die.getBoundingClientRect();
        const style = getComputedStyle(die);
        return { x: rect.x, y: rect.y, width: rect.width, background: style.backgroundImage, color: style.color };
      });
    };
    const five = makeDice(5);
    const six = makeDice(6);
    return {
      fiveRows: [...new Set(five.map(d => Math.round(d.y)))].length,
      fiveTop: five.slice(0, 3).every(d => Math.abs(d.y - five[0].y) < 1),
      fiveBottom: Math.abs(five[3].y - five[4].y) < 1,
      fiveBottomCentered: Math.abs(((five[3].x + five[3].width / 2) + (five[4].x + five[4].width / 2)) / 2 - (pool.getBoundingClientRect().x + pool.getBoundingClientRect().width / 2)) < 1,
      sixRows: [...new Set(six.map(d => Math.round(d.y)))].length,
      sixTop: six.slice(0, 3).every(d => Math.abs(d.y - six[0].y) < 1),
      sixBottom: six.slice(3).every(d => Math.abs(d.y - six[3].y) < 1),
      colors: six.slice(0, 3).map(d => d.background),
      controlsImmediatelyAfterDice: pool.nextElementSibling?.id === "dice-controls-host" && pool.nextElementSibling.firstElementChild === controls
    };
  });
  expect(result.fiveRows).toBe(2);
  expect(result.fiveTop).toBe(true);
  expect(result.fiveBottom).toBe(true);
  expect(result.fiveBottomCentered).toBe(true);
  expect(result.sixRows).toBe(2);
  expect(result.sixTop).toBe(true);
  expect(result.sixBottom).toBe(true);
  expect(new Set(result.colors).size).toBe(3);
  expect(result.controlsImmediatelyAfterDice).toBe(true);
});

test("Stage 1 domain regression suite passes after the race-card presentation update", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => window.FateweaverDev.runStage1Tests());
  expect(result.failed, result.tests.filter(item => !item.passed).map(item => item.name + ": " + item.error).join("\n")).toBe(0);
  expect(result.passed).toBe(result.tests.length);
});

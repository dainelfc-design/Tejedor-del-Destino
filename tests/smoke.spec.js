import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const gameFile = pathToFileURL(
  resolve(process.cwd(), "prototype/fateweaver.html")
).href;

test("the technical base loads without browser errors", async ({ page }) => {
  const browserErrors = [];

  page.on("pageerror", error => browserErrors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") browserErrors.push(message.text());
  });

  await page.goto(gameFile);

  await expect(page).toHaveTitle(/Fateweaver/);
  await expect(page.getByRole("heading", { name: "FATEWEAVER" })).toBeVisible();
  await expect(page.locator("#phase")).toHaveText("boot");
  await expect(page.locator("#log li")).toHaveCount(1);

  expect(browserErrors).toEqual([]);
});

test("the built-in infrastructure checks execute successfully", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Ejecutar pruebas técnicas" }).click();

  await expect(page.locator("#test-result")).toContainText("8/8 pruebas superadas.");
  await expect(page.locator("#test-result")).toHaveClass(/ok/);
});

test("the technical base remains usable at a mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(gameFile);

  await expect(page.getByRole("heading", { name: "FATEWEAVER" })).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth
  }));

  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
});

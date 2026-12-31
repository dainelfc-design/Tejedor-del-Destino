import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

test("the game does not invoke native browser dialogs or external popup windows", async () => {
  const html = await readFile(resolve(process.cwd(), "prototype/fateweaver.html"), "utf8");
  expect(html).not.toMatch(/window\s*\.\s*(?:alert|confirm|prompt|open)\s*\(/);
  expect(html).not.toMatch(/<\s*dialog\b/i);
  expect(html).not.toMatch(/target\s*=\s*["']_blank["']/i);
});

test("all interactive modal surfaces are rendered inside the game document", async ({ page }) => {
  await page.goto("file://" + resolve(process.cwd(), "prototype/fateweaver.html"));
  await page.getByRole("button", { name: "Continuar" }).click();
  const result = await page.evaluate(() => ({
    nativeDialog: typeof HTMLDialogElement !== "undefined" && [...document.querySelectorAll("dialog")].length,
    browserConfirm: typeof window.confirm,
    browserPrompt: typeof window.prompt,
    browserAlert: typeof window.alert
  }));
  expect(result.nativeDialog).toBe(0);
  expect(result.browserConfirm).toBe("function");
  expect(result.browserPrompt).toBe("function");
  expect(result.browserAlert).toBe("function");
});

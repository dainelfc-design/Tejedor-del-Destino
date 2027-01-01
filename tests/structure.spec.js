import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const htmlPath = resolve(root, "prototype/fateweaver.html");
const enginePath = resolve(root, "prototype/dungeon.js");
const htmlUrl = pathToFileURL(htmlPath).href;

const stripLeadingComment = source =>
  source.trim().replace(/^\/\*[\s\S]*?\*\/\s*/, "");

test("the standalone prototype keeps one ordered stylesheet and six JavaScript sections", async ({ page }) => {
  const html = readFileSync(htmlPath, "utf8");
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  const mainScript = scripts[0]?.[1] || "";
  const expectedSections = [
    "01. CONFIGURACIÓN, CATÁLOGOS E ICONOGRAFÍA",
    "02. PERSONAJE, EQUIPAMIENTO Y ESTADO DERIVADO",
    "03. PREPARACIÓN, FLUJO INICIAL Y GESTIÓN CONTEXTUAL",
    "04. DADOS, COMBINACIONES Y CICLO DE TURNO",
    "05. INTERFAZ, PESTAÑAS Y PRESENTACIÓN DEL PERSONAJE",
    "06. PARTIDA ACTIVA, MAZMORRA Y EXPLORACIÓN"
  ];

  expect([...html.matchAll(/<style\b/gi)]).toHaveLength(1);
  expect(scripts).toHaveLength(1);
  const scriptStart = html.indexOf(scripts[0][0]);
  expect(scriptStart).toBeGreaterThan(html.indexOf("</head>"));
  expect(html.indexOf("</body>")).toBeGreaterThan(scriptStart);

  let previousIndex = -1;
  for (const section of expectedSections) {
    const index = mainScript.indexOf(section);
    expect(index, `Falta o está desordenada la sección ${section}`).toBeGreaterThan(previousIndex);
    previousIndex = index;
  }

  await page.goto(htmlUrl);
  const duplicateIds = await page.evaluate(() => {
    const ids = [...document.querySelectorAll("[id]")].map(element => element.id);
    return ids.filter((id, index) => ids.indexOf(id) !== index);
  });
  expect(duplicateIds).toEqual([]);

  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption("light-sword");
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
  await page.evaluate(() => {
    window.FateweaverDev.getTurn().phase = "actions";
    window.FateweaverDev.show("character");
  });

  const runtimeAudit = await page.evaluate(() => {
    const ids = [...document.querySelectorAll("[id]")].map(element => element.id);
    const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
    const navigationTargets = [...document.querySelectorAll("[data-character-section]")].map(button => {
      const matches = [...document.querySelectorAll("[id]")].filter(element => element.id === button.dataset.characterSection);
      return matches.length === 1 && matches[0].closest("#view-character") !== null;
    });
    return { duplicateIds, navigationTargets };
  });
  expect(runtimeAudit.duplicateIds).toEqual([]);
  expect(runtimeAudit.navigationTargets.every(Boolean)).toBe(true);
});

test("the offline dungeon engine embedded in the HTML matches its canonical source", () => {
  const html = readFileSync(htmlPath, "utf8");
  const source = readFileSync(enginePath, "utf8");
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  expect(scripts).toHaveLength(1);
  expect(stripLeadingComment(scripts[0][1]).startsWith(stripLeadingComment(source))).toBe(true);
});

import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const gameFile = pathToFileURL(resolve(process.cwd(), "prototype/fateweaver.html")).href;

test("Stage 4 exposes the six trap definitions from the master rules", async ({ page }) => {
  await page.goto(gameFile);
  const traps = await page.evaluate(() => window.FateweaverDev.TrapRules.list());
  expect(traps.map(({ id, name }) => [id, name])).toEqual([
    ["room-01", "Dardos"],
    ["room-05", "Bola de fuego"],
    ["room-07", "Derrumbe"],
    ["room-10", "Foso de púas"],
    ["room-13", "Inestabilidad del destino"],
    ["room-15", "Roca rodante"]
  ]);
});

test("trap activation accepts the preferred attribute at any value", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const rules = window.FateweaverDev.TrapRules;
    const dice = [
      { id: "g1", color: "green", value: 1, status: "available" },
      { id: "b4", color: "blue", value: 4, status: "available" },
      { id: "g2", color: "green", value: 6, status: "exhausted" }
    ];
    return {
      darts: rules.getActivationOptions("room-01", dice, "human").map(d => d.id),
      fire: rules.getActivationOptions("room-05", dice, "human").map(d => d.id),
      rolling: rules.getActivationOptions("room-15", dice, "human").map(d => d.id)
    };
  });
  expect(result).toEqual({ darts: ["g1", "b4"], fire: ["b4"], rolling: ["b4"] });
});

test("Elf lowers only the fallback activation threshold by one", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const rules = window.FateweaverDev.TrapRules;
    const dice = [
      { id: "r3", color: "red", value: 3, status: "available" },
      { id: "r2", color: "red", value: 2, status: "available" },
      { id: "g1", color: "green", value: 1, status: "available" }
    ];
    return {
      human: rules.getActivationOptions("room-01", dice, "human").map(d => d.id),
      elf: rules.getActivationOptions("room-01", dice, "elf").map(d => d.id)
    };
  });
  expect(result).toEqual({ human: ["g1"], elf: ["r3", "g1"] });
});

test("trap failure consequences match the rules table", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const rules = window.FateweaverDev.TrapRules;
    return Object.fromEntries(rules.list().map(trap => [trap.id, rules.getFailure(trap.id)]));
  });
  expect(result).toEqual({
    "room-01": { kind: "damage", amount: 3 },
    "room-05": { kind: "damage", amount: 3 },
    "room-07": { kind: "collapse" },
    "room-10": { kind: "damage", amount: 2 },
    "room-13": { kind: "instability-choice", damage: 3, exhaust: 2 },
    "room-15": { kind: "damage", amount: 3 }
  });
});

test("Half-orc damage reduction applies to trap damage and never below zero", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const rules = window.FateweaverDev.TrapRules;
    return {
      normal: rules.damageAfterReduction(3, { racialEffects: {} }),
      halfOrc: rules.damageAfterReduction(3, { racialEffects: { damageReduction: 2 } }),
      floor: rules.damageAfterReduction(2, { racialEffects: { damageReduction: 2 } })
    };
  });
  expect(result).toEqual({ normal: 3, halfOrc: 1, floor: 0 });
});

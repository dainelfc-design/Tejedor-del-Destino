import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const gameFile = pathToFileURL(resolve(process.cwd(), "prototype/fateweaver.html")).href;

async function startGameInActions(page, race = "human") {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="' + race + '"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
  await page.evaluate(() => {
    const turn = window.FateweaverDev.getTurn();
    turn.phase = "actions";
    turn.dice.forEach(die => { die.status = "available"; die.value = 1; });
    window.FateweaverDev.show("dungeon");
  });
}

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
      darts: rules.getActivationOptions("room-01", dice, 0).map(d => d.id),
      fire: rules.getActivationOptions("room-05", dice, 0).map(d => d.id),
      rolling: rules.getActivationOptions("room-15", dice, 0).map(d => d.id)
    };
  });
  expect(result).toEqual({ darts: ["g1", "b4"], fire: ["b4"], rolling: ["b4"] });
});

test("Elf lowers the activation threshold only when Explorador is active", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const rules = window.FateweaverDev.TrapRules;
    const dice = [
      { id: "r3", color: "red", value: 3, status: "available" },
      { id: "r2", color: "red", value: 2, status: "available" },
      { id: "g1", color: "green", value: 1, status: "available" }
    ];
    return {
      human: rules.getActivationOptions("room-01", dice, 0).map(d => d.id),
      elf: rules.getActivationOptions("room-01", dice, -1).map(d => d.id)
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

test("entering a trap requires and consumes one valid die before movement resumes", async ({ page }) => {
  await startGameInActions(page);
  await page.evaluate(() => window.FateweaverDev.enterDungeonRoom({ position: 2, card: { id: "room-01", kind: "trap" } }));
  await expect(page.locator("#dungeon-trap-resolution")).toBeVisible();
  await page.getByRole("button", { name: "Destreza · 1" }).click();
  const state = await page.evaluate(() => ({
    green: window.FateweaverDev.getTurn().dice.find(d => d.color === "green").status,
    pending: window.FateweaverDev.getPendingTrapActivation().status
  }));
  expect(state).toEqual({ green: "exhausted", pending: "result" });
  await page.getByRole("button", { name: "Continuar movimiento" }).click();
  await expect(page.locator("#dungeon-trap-resolution")).toBeHidden();
});

test("failing Darts activation applies damage automatically without spending an invalid die", async ({ page }) => {
  await startGameInActions(page);
  await page.evaluate(() => {
    const turn = window.FateweaverDev.getTurn();
    turn.dice.find(d => d.color === "green").status = "exhausted";
    window.FateweaverDev.enterDungeonRoom({ position: 2, card: { id: "room-01", kind: "trap" } });
  });
  const result = await page.evaluate(() => ({
    hp: window.FateweaverDev.getTurn().character.hp,
    pending: window.FateweaverDev.getPendingTrapActivation().status,
    available: window.FateweaverDev.getTurn().dice.filter(d => d.status === "available").length
  }));
  expect(result).toEqual({ hp: 7, pending: "result", available: 4 });
  await page.getByRole("button", { name: "Continuar movimiento" }).click();
});

test("Instability lets the player exhaust any two available dice instead of taking damage", async ({ page }) => {
  await startGameInActions(page);
  await page.evaluate(() => window.FateweaverDev.enterDungeonRoom({ position: 2, card: { id: "room-13", kind: "trap" } }));
  await expect(page.locator("#dungeon-trap-message")).toContainText("Elige recibir 3 de daño o agotar 2 dados");
  await page.locator("#dungeon-trap-dice .trap-die-choice").nth(0).click();
  await page.locator("#dungeon-trap-dice .trap-die-choice").nth(1).click();
  await page.getByRole("button", { name: "Agotar 2 dados" }).click();
  const result = await page.evaluate(() => ({
    hp: window.FateweaverDev.getTurn().character.hp,
    exhausted: window.FateweaverDev.getTurn().dice.filter(d => d.status === "exhausted").length,
    pending: window.FateweaverDev.getPendingTrapActivation().status
  }));
  expect(result).toEqual({ hp: 10, exhausted: 2, pending: "result" });
});

test("failing Derrumbe ends the turn immediately and loses remaining available dice", async ({ page }) => {
  await startGameInActions(page);
  await page.evaluate(() => window.FateweaverDev.enterDungeonRoom({ position: 2, card: { id: "room-07", kind: "trap" } }));
  const result = await page.evaluate(() => ({
    phase: window.FateweaverDev.getTurn().phase,
    reason: window.FateweaverDev.getTurn().endReason,
    dice: [...new Set(window.FateweaverDev.getTurn().dice.map(d => d.status))]
  }));
  expect(result).toEqual({ phase: "ended", reason: "collapse", dice: ["lost"] });
  await expect(page.locator("#dungeon-trap-actions button")).toHaveCount(0);
});

test("moving into a newly revealed trap interrupts and resumes the same movement", async ({ page }) => {
  await startGameInActions(page);
  const targetPosition = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    const current = dungeon.getMovementState().position;
    const target = dungeon.cells.find(cell =>
      !cell.revealed && Math.abs(cell.x - current.x) + Math.abs(cell.y - current.y) === 1
    );
    if (!target) throw new Error("No hay una habitación adyacente sin revelar.");
    target.card = window.FateweaverDungeon.rooms.find(room => room.id === "room-01");
    const turn = dev.getTurn();
    turn.dice.find(die => die.color === "red").value = 4;
    window.__trapMovementDie = turn.dice.find(die => die.color === "green").id;
    dev.renderDungeonView();
    return target.position;
  });
  await page.locator('#dungeon-grid .discoverable[data-position="' + targetPosition + '"]').click();
  await page.locator("#dungeon-movement-die").selectOption({ value: await page.evaluate(() => window.__trapMovementDie) });
  await page.getByRole("button", { name: /Confirmar movimiento/ }).click();
  await page.locator("#dungeon-orientation-options button").first().click();
  await page.getByRole("button", { name: "Confirmar orientación y entrar" }).click();
  await expect(page.locator("#dungeon-trap-resolution")).toBeVisible();
  const interrupted = await page.evaluate(() => ({
    room: window.FateweaverDev.getPendingTrapActivation().roomId,
    movementPoints: window.FateweaverDev.getDungeon().getMovementState().movementPoints
  }));
  expect(interrupted).toEqual({ room: "room-01", movementPoints: 1 });
  await page.getByRole("button", { name: "Fuerza · 4" }).click();
  await page.getByRole("button", { name: "Continuar movimiento" }).click();
  const resumed = await page.evaluate(() => ({
    movementPoints: window.FateweaverDev.getDungeon().getMovementState().movementPoints,
    pending: window.FateweaverDev.getPendingTrapActivation()
  }));
  expect(resumed).toEqual({ movementPoints: 1, pending: null });
});

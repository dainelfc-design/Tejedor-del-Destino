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
    dev.show("dungeon");
    dev.renderDungeonView();
  });
}

async function addEnemyAtPlayer(page, random = 0) {
  return page.evaluate(value => {
    const dev = window.FateweaverDev;
    dev.Random.setProvider(() => value);
    const position = dev.getDungeon().getMovementState().position.position;
    return dev.Enemies.generate(position, "remote").value;
  }, random);
}

test("combat exposes only active enemies reachable by equipped weapons", async ({ page }) => {
  await startGame(page);
  await addEnemyAtPlayer(page, 0);
  const result = await page.evaluate(() => window.FateweaverDev.Combat.getTargets(window.FateweaverDev.getTurn().character));
  expect(result).toHaveLength(1);
  expect(result[0].modes).toContain("melee");
});

test("combat rejects a target outside the equipped weapon reach", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    const player = dungeon.getMovementState().position;
    const target = dungeon.cells.find(cell => cell.position !== player.position);
    dungeon.cells.forEach(cell => {
      cell.revealed = cell.position === player.position || cell.position === target.position;
      cell.rotation = 0;
      cell.card = { ...cell.card, openings: ["N", "E", "S", "W"] };
    });
    dev.Random.setProvider(() => 0);
    const enemy = dev.Enemies.generate(target.position, "remote").value;
    return dev.Combat.preview(enemy.id, {});
  });
  expect(result.ok).toBe(false);
  expect(result.error.code).toBe("OUT_OF_RANGE");
});

test("combat validates dice uniqueness and weapon value limits without consuming dice", async ({ page }) => {
  await startGame(page);
  await addEnemyAtPlayer(page, 0);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dice = dev.getTurn().dice.filter(die => die.color === "red");
    const enemy = dev.Combat.getTargets(dev.getTurn().character)[0];
    const duplicate = dev.Combat.preview(enemy.id, { primary: [dice[0].id, dice[0].id] });
    const tooHigh = dev.Combat.preview(enemy.id, { primary: [dice[0].id, dice[1].id] });
    return {
      duplicate: duplicate.ok ? null : duplicate.error.code,
      tooHigh: tooHigh.ok ? null : tooHigh.error.code,
      statuses: dice.map(die => die.status)
    };
  });
  expect(result.duplicate).toBe("DUPLICATE_DIE");
  expect(result.tooHigh).toBe("WEAPON_LIMIT");
  expect(result.statuses.every(status => status === "available")).toBe(true);
});

test("physical attack applies enemy defense and defeats the enemy without a counterattack", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  const result = await page.evaluate(id => {
    const dev = window.FateweaverDev;
    const die = dev.getTurn().dice.find(item => item.color === "red" && item.value === 6);
    const preview = dev.Combat.preview(id, { primary: [die.id] });
    const resolved = dev.Combat.resolve(id, { primary: [die.id] });
    return {
      preview: preview.value,
      resolved: resolved.value,
      dieStatus: die.status,
      enemy: dev.Enemies.getById(id),
      hp: dev.getTurn().character.hp
    };
  }, enemy.id);
  expect(result.preview.physical).toBe(1);
  expect(result.preview.defeated).toBe(true);
  expect(result.resolved.defeated).toBe(true);
  expect(result.dieStatus).toBe("exhausted");
  expect(result.enemy.status).toBe("defeated");
  expect(result.hp).toBe(10);
});

test("an enemy that survives counterattacks once and forces turn-end confirmation", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  const result = await page.evaluate(id => {
    const dev = window.FateweaverDev;
    const resolved = dev.Combat.resolve(id, {});
    const turn = dev.getTurn();
    return {
      ok: resolved.ok,
      defeated: resolved.value.defeated,
      counterattack: resolved.value.counterattack,
      damageReceived: resolved.value.damageReceived,
      hp: turn.character.hp,
      phase: turn.phase,
      pendingEnd: turn.pendingEnd
    };
  }, enemy.id);
  expect(result.ok).toBe(true);
  expect(result.defeated).toBe(false);
  expect(result.counterattack.mode).toBe("melee");
  expect(result.damageReceived).toBe(2);
  expect(result.hp).toBe(8);
  expect(result.phase).toBe("combat-end-confirmation");
  expect(result.pendingEnd).toEqual({ reason: "enemy-counterattack", mandatory: true });
});

test("magic damage is pure and is not reduced by enemy defense", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  const result = await page.evaluate(id => {
    const dev = window.FateweaverDev;
    const character = dev.getTurn().character;
    character.equipment.primary = "wand";
    character.equipment.secondary = null;
    const blue = dev.getTurn().dice.filter(die => die.color === "blue").slice(0, 2);
    const preview = dev.Combat.preview(id, { primary: blue.map(die => die.id) });
    return { ok: preview.ok, magic: preview.value?.magic, enemyDefense: dev.EnemyCatalog[0].defense };
  }, enemy.id);
  expect(result.ok).toBe(true);
  expect(result.magic).toBe(1);
});

test("a trap resolves before an enemy occupying the same room and then blocks movement for combat", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    const player = dungeon.getMovementState().position;
    const room = dungeon.cells.find(cell => cell.position === player.position);
    room.card = window.FateweaverDungeon.rooms.find(item => item.id === "room-01");
    dev.Random.setProvider(() => 0);
    const enemy = dev.Enemies.generate(player.position, "remote").value;
    dev.enterDungeonRoom(room);
    const trap = dev.getPendingTrapActivation();
    trap.status = "result";
    trap.resultMessage = "Trampa superada.";
    dev.continueAfterTrap();
    return {
      pendingTrap: dev.getPendingTrapActivation(),
      pendingCombat: dev.getPendingEnemyCombat(),
      enemyId: enemy.id,
      status: document.getElementById("dungeon-status").textContent
    };
  });
  expect(result.pendingTrap).toBeNull();
  expect(result.pendingCombat.enemyIds).toContain(result.enemyId);
  expect(result.pendingCombat.trigger).toBe("after-trap");
  expect(result.status).toContain("Movimiento detenido");
});

test("Shadow Cloak allows normal passage through a previously revealed enemy room", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    const player = dungeon.getMovementState().position;
    const room = dungeon.cells.find(cell => cell.position !== player.position);
    room.card = window.FateweaverDungeon.rooms.find(item => item.id === "room-03");
    room.revealed = true;
    dev.getTurn().character.equipment.accessories.push("shadow-cloak");
    dev.Enemies.generate(room.position, "remote");
    dev.enterDungeonRoom(room);
    return { pending: dev.getPendingEnemyCombat(), status: document.getElementById("dungeon-status").textContent };
  });
  expect(result.pending).toBeNull();
  expect(result.status).not.toContain("Movimiento detenido");
});

test("Shadow Cloak does not bypass an enemy encounter caused by teleportation", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    const player = dungeon.getMovementState().position;
    const room = dungeon.cells.find(cell => cell.position !== player.position);
    room.card = window.FateweaverDungeon.rooms.find(item => item.id === "room-03");
    room.revealed = true;
    dev.getTurn().character.equipment.accessories.push("shadow-cloak");
    const enemy = dev.Enemies.generate(room.position, "remote").value;
    dev.enterDungeonRoom(room, { forceEncounter: true });
    return { pending: dev.getPendingEnemyCombat(), enemyId: enemy.id };
  });
  expect(result.pending.enemyIds).toContain(result.enemyId);
  expect(result.pending.trigger).toBe("teleport");
});

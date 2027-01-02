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
  expect(result.pendingEnd).toEqual({ reason: "forced-after-combat", confirmationRequired: true, lostDice: 5 });
});

test("Maestro de armas raises only a weapon's two-die sum limit by two", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  const result = await page.evaluate(id => {
    const dev = window.FateweaverDev;
    const character = dev.getTurn().character;
    character.equipment.primary = "longbow";
    character.equipment.secondary = null;
    const dice = dev.getTurn().dice.filter(die => die.color === "red").slice(0, 2);
    dice.forEach(die => { die.value = 6; });
    const ordinary = dev.Combat.preview(id, { primary: dice.map(die => die.id) });
    character.fragments = ["maestro-armas"];
    const empowered = dev.Combat.preview(id, { primary: dice.map(die => die.id) });
    return {
      ordinaryError: ordinary.error?.code,
      empoweredOk: empowered.ok,
      attack: empowered.value?.attackTotal,
      damage: empowered.value?.physical
    };
  }, enemy.id);
  expect(result).toEqual({ ordinaryError: "WEAPON_LIMIT", empoweredOk: true, attack: 11, damage: 6 });
});

test("Berserker adds one attack per three missing HP to physical attacks dynamically", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  const result = await page.evaluate(id => {
    const dev = window.FateweaverDev;
    const character = dev.getTurn().character;
    character.fragments = ["berserker"];
    character.hp = 4;
    character.maxHp = 10;
    const die = dev.getTurn().dice.find(item => item.color === "red" && item.value === 6);
    const injured = dev.Combat.preview(id, { primary: [die.id] });
    character.hp = 8;
    const healed = dev.Combat.preview(id, { primary: [die.id] });
    return {
      injuredAttack: injured.value?.attackTotal,
      injuredDamage: injured.value?.physical,
      healedAttack: healed.value?.attackTotal,
      healedDamage: healed.value?.physical
    };
  }, enemy.id);
  expect(result).toEqual({ injuredAttack: 8, injuredDamage: 3, healedAttack: 6, healedDamage: 1 });
});

test("Berserker applies its bonus to ranged attacks as well", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  const result = await page.evaluate(id => {
    const dev = window.FateweaverDev;
    const character = dev.getTurn().character;
    character.equipment.primary = "longbow";
    character.equipment.secondary = null;
    character.fragments = ["berserker"];
    character.hp = 4;
    character.maxHp = 10;
    const die = dev.getTurn().dice.find(item => item.color === "red" && item.value === 6);
    const preview = dev.Combat.preview(id, { primary: [die.id] });
    return { ok: preview.ok, attack: preview.value?.attackTotal, damage: preview.value?.physical };
  }, enemy.id);
  expect(result).toEqual({ ok: true, attack: 7, damage: 2 });
});

test("Berserker also adds its dynamic bonus to magical attacks", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  const result = await page.evaluate(id => {
    const dev = window.FateweaverDev;
    const character = dev.getTurn().character;
    character.equipment.primary = "wand";
    character.equipment.secondary = null;
    character.fragments = ["berserker"];
    character.hp = 4;
    character.maxHp = 10;
    const blue = dev.getTurn().dice.filter(die => die.color === "blue").slice(0, 2);
    const preview = dev.Combat.preview(id, { primary: blue.map(die => die.id) });
    return { ok: preview.ok, magic: preview.value?.magic, totalDamage: preview.value?.totalDamage };
  }, enemy.id);
  expect(result).toEqual({ ok: true, magic: 3, totalDamage: 3 });
});

test("Devorador grants XP and Vampiro heals independently when an enemy is defeated", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  const result = await page.evaluate(id => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.character.fragments = ["devorador", "vampiro"];
    turn.character.hp = 7;
    const target = dev.Enemies.getById(id);
    dev.Enemies.damage(id, target.hp - 1);
    const die = turn.dice.find(item => item.color === "red" && item.value === 6);
    const resolved = dev.Combat.resolve(id, { primary: [die.id] });
    return {
      ok: resolved.ok,
      defeated: resolved.value?.defeated,
      xp: turn.character.xp,
      hp: turn.character.hp,
      enemyStatus: dev.Enemies.getById(id).status
    };
  }, enemy.id);
  expect(result).toEqual({ ok: true, defeated: true, xp: 1, hp: 8, enemyStatus: "defeated" });
});

test("Inmortal cancels later enemies in the same activation sequence after reviving", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.character.fragments = ["inmortal"];
    turn.character.hp = 1;
    const position = dev.getDungeon().getMovementState().position.position;
    dev.Enemies.generate(position, "remote");
    dev.Enemies.generate(position, "remote");
    const activated = dev.activateDungeonEnemies({ includeNormal: true, includeJudge: false });
    return {
      ok: activated.ok,
      planned: activated.value?.movements.length,
      attacksExecuted: activated.value?.attacks.length,
      revived: activated.value?.revived,
      hp: turn.character.hp,
      used: turn.character.inmortalUsed,
      outcome: turn.outcome
    };
  });
  expect(result.ok).toBe(true);
  expect(result.planned).toBe(2);
  expect(result.attacksExecuted).toBe(1);
  expect(result.revived).toBe(true);
  expect(result.hp).toBe(5);
  expect(result.used).toBe(true);
  expect(result.outcome).toBeUndefined();
});

test("Inmortal interrupts a lethal counterattack once and the next lethal attack defeats the player", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  const result = await page.evaluate(id => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.character.fragments = ["inmortal"];
    turn.character.hp = 1;
    const first = dev.Combat.resolve(id, {});
    const afterFirst = { hp: turn.character.hp, used: turn.character.inmortalUsed, phase: turn.phase, pendingEnd: turn.pendingEnd };
    turn.phase = "actions";
    turn.pendingEnd = null;
    turn.character.hp = 1;
    const second = dev.Combat.resolve(id, {});
    return {
      first: { ok: first.ok, revived: first.value?.revived, defeated: first.value?.defeat },
      afterFirst,
      second: { ok: second.ok, defeat: second.value?.defeat },
      afterSecond: { hp: turn.character.hp, used: turn.character.inmortalUsed, phase: turn.phase, outcome: turn.outcome }
    };
  }, enemy.id);
  expect(result.first).toEqual({ ok: true, revived: true, defeated: false });
  expect(result.afterFirst).toMatchObject({ hp: 5, used: true, phase: "combat-end-confirmation", pendingEnd: { reason: "forced-after-combat" } });
  expect(result.second).toEqual({ ok: true, defeat: true });
  expect(result.afterSecond).toMatchObject({ hp: 0, used: true, phase: "ended", outcome: "defeat" });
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

test("combat window keeps uncommitted die assignments when closed and reopened", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  await page.evaluate(id => window.FateweaverDev.openCombatWindow(id), enemy.id);
  const die = page.getByRole("group", { name: "Espada corta · dado 1" });
  await die.getByRole("button", { name: "Fuerza · 6" }).click();
  await page.getByRole("button", { name: "Cerrar ventana de combate" }).click();
  await page.evaluate(id => window.FateweaverDev.openCombatWindow(id), enemy.id);
  await expect(page.getByRole("group", { name: "Espada corta · dado 1" }).getByRole("button", { name: /Fuerza · 6/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#combat-overlay").getByRole("button", { name: "Combatir" })).toBeEnabled();
});

test("defeating an enemy opens its reward and awards two XP when selected", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  await page.evaluate(id => window.FateweaverDev.openCombatWindow(id), enemy.id);
  await page.getByRole("group", { name: "Espada corta · dado 1" }).getByRole("button", { name: "Fuerza · 6" }).click();
  await page.locator("#combat-overlay").getByRole("button", { name: "Combatir" }).click();
  await expect(page.locator("#enemy-reward-overlay .combat-window")).toContainText("Enemigo derrotado");
  await page.getByRole("button", { name: "+2 XP" }).click();
  const result = await page.evaluate(() => ({ xp: window.FateweaverDev.getTurn().character.xp, reward: window.FateweaverDev.getPendingEnemyReward() }));
  expect(result.xp).toBe(2);
  expect(result.reward).toBeNull();
});

test("a surviving enemy forces confirmation and clears all remaining dice and movement", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  await page.evaluate(id => {
    const dev = window.FateweaverDev;
    const room = dev.getDungeon().getPublicMap().find(cell => cell.position === dev.getDungeon().getMovementState().position.position);
    dev.enterDungeonRoom(room);
    dev.getDungeon().beginMovement("green");
    dev.openCombatWindow(id);
  }, enemy.id);
  await page.locator("#combat-overlay").getByRole("button", { name: "Combatir" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("El enemigo ha sobrevivido");
  await page.getByRole("button", { name: "Confirmar finalización del turno" }).click();
  const result = await page.evaluate(() => ({ phase: window.FateweaverDev.getTurn().phase, turnNumber: window.FateweaverDev.getTurn().turnNumber, available: window.FateweaverDev.getTurn().dice.filter(die => die.status === "available").length, movement: window.FateweaverDev.getDungeon().getMovementState().movementPoints }));
  expect(result.phase).toBe("preparation");
  expect(result.turnNumber).toBe(2);
  expect(result.available).toBe(0);
  expect(result.movement).toBe(0);
});

test("multiple enemies remain independent and the player may end the turn after defeating one", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const room = dev.getDungeon().getPublicMap().find(cell => cell.position === dev.getDungeon().getMovementState().position.position);
    dev.Random.setProvider(() => 0);
    room.card = window.FateweaverDungeon.rooms.find(item => item.id === "room-03");
    const first = dev.Enemies.generate(room.position, "remote").value;
    const second = dev.Enemies.generate(room.position, "remote").value;
    dev.enterDungeonRoom(room);
    const turn = dev.getTurn();
    const redDice = turn.dice.filter(die => die.color === "red");
    redDice.forEach(die => { die.value = 6; die.status = "available"; });
    const firstResult = dev.Combat.resolve(first.id, { primary: [redDice[0].id] });
    dev.renderDiceTurn();
    dev.show("dungeon");
    return { first: firstResult.value, pending: dev.getPendingEnemyCombat(), firstEnemy: dev.Enemies.getById(first.id), secondEnemy: dev.Enemies.getById(second.id), secondId: second.id };
  });
  expect(result.first.defeated).toBe(true);
  expect(result.firstEnemy.status).toBe("defeated");
  expect(result.secondEnemy.status).toBe("active");
  expect(result.pending.enemyIds).toContain(result.secondId);
  expect(result.pending.defeatedThisTurn).toBe(true);
  await expect(page.getByRole("dialog", { name: "Seleccionar enemigo" })).toBeVisible();
  await page.getByRole("button", { name: "Cerrar selección" }).click();
  await expect(page.getByRole("button", { name: "Finalizar turno" })).toBeEnabled();
  await page.getByRole("button", { name: "Finalizar turno" }).click();
  await page.getByRole("dialog", { name: "Finalizar turno" }).getByRole("button", { name: "Finalizar turno" }).click();
  const afterEnd = await page.evaluate(() => ({ pending: window.FateweaverDev.getPendingEnemyCombat(), phase: window.FateweaverDev.getTurn().phase, turnNumber: window.FateweaverDev.getTurn().turnNumber, movement: window.FateweaverDev.getDungeon().getMovementState().movementPoints }));
  expect(afterEnd.pending).toBeNull();
  expect(afterEnd.phase).toBe("preparation");
  expect(afterEnd.turnNumber).toBe(2);
  expect(afterEnd.movement).toBe(0);
});

test("Destiny Mortal consumes two dice of value four or more and grants the defeated enemy reward", async ({ page }) => {
  await startGame(page);
  const enemy = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    const player = dungeon.getMovementState().position;
    const room = dungeon.cells.find(cell => cell.position === player.position);
    room.card = window.FateweaverDungeon.rooms.find(item => item.id === "room-16");
    dev.getTurn().dice.forEach((die, index) => { die.status = "available"; die.value = 4 + (index % 3); });
    dev.Random.setProvider(() => 0);
    const target = dungeon.cells.find(cell => cell.position !== player.position).position;
    return dev.Enemies.generate(target, "remote").value;
  });
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.show("dungeon");
    dev.renderDungeonView();
    const dungeon = dev.getDungeon();
    const player = dungeon.getMovementState().position;
    dev.selectRevealedDungeonRoom(dungeon.getPublicMap().find(cell => cell.position === player.position));
  });
  await page.getByRole("button", { name: "Destino Mortal · eliminar enemigo" }).click();
  await page.getByRole("group", { name: "Primer dado (valor 4 o más)" }).getByRole("button").first().click();
  await page.getByRole("group", { name: "Segundo dado (valor 4 o más)" }).getByRole("button").nth(1).click();
  await page.getByLabel("Enemigo normal").selectOption(enemy.id);
  await page.getByRole("button", { name: "Activar Destino Mortal" }).click();
  await expect(page.locator("#enemy-reward-overlay .combat-window")).toContainText("Enemigo derrotado");
  await page.getByRole("button", { name: "+2 XP" }).click();
  const result = await page.evaluate(id => ({ enemy: window.FateweaverDev.Enemies.getById(id), xp: window.FateweaverDev.getTurn().character.xp, available: window.FateweaverDev.getTurn().dice.filter(die => die.status === "available").length }), enemy.id);
  expect(result.enemy.status).toBe("defeated");
  expect(result.xp).toBe(2);
  expect(result.available).toBe(3);
});

test("remote ranged targets are selectable through revealed rooms within the weapon range", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev, dungeon = dev.getDungeon(), player = dungeon.getMovementState().position;
    const neighbor = dungeon.cells.find(cell => Math.abs(cell.x - player.x) + Math.abs(cell.y - player.y) === 1);
    const current = dungeon.getCell(player.x, player.y);
    current.card = { ...current.card, openings: ["N", "E", "S", "W"] };
    neighbor.card = { ...neighbor.card, openings: ["N", "E", "S", "W"] };
    dungeon.reveal(neighbor.x, neighbor.y, current.x, current.y, 0);
    dev.getTurn().character.equipment.primary = "throwing-dagger";
    dev.getTurn().character.equipment.secondary = "light-shield";
    dev.Random.setProvider(() => 0);
    const enemy = dev.Enemies.generate(neighbor.position, "remote").value;
    return { enemy, current: { x: current.x, y: current.y, revealed: current.revealed, rotation: current.rotation, openings: current.card.openings }, neighbor: { x: neighbor.x, y: neighbor.y, revealed: neighbor.revealed, rotation: neighbor.rotation, openings: neighbor.card.openings }, connected: dungeon.isConnected(current, neighbor), distance: dungeon.distanceBetween(player.position, neighbor.position), lineOfSight: dungeon.hasLineOfSight(player.position, neighbor.position, 1), targets: dev.Combat.getTargets().map(item => ({ id: item.id, modes: item.modes })) };
  });
  expect(result.connected, JSON.stringify(result)).toBe(true);
  expect(result.distance).toBe(1);
  expect(result.lineOfSight).toBe(true);
  expect(result.targets.some(item => item.id === result.enemy.id && item.modes.includes("ranged"))).toBe(true);
});

test("physical ranged attacks suffer minus one attack at range zero", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  const result = await page.evaluate(id => {
    const dev = window.FateweaverDev, character = dev.getTurn().character;
    character.equipment.primary = "throwing-dagger";
    character.equipment.secondary = "light-shield";
    const die = dev.getTurn().dice.find(item => item.color === "red" && item.value === 6);
    return dev.Combat.preview(id, { primary: [die.id] }).value;
  }, enemy.id);
  expect(result.attackTotal).toBe(5);
  expect(result.physical).toBe(0);
});

test("Buscar is available in the Cámara de Recuperación when the discard and a die are available", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev, dungeon = dev.getDungeon();
    const room = dungeon.cells.find(cell => cell.position === dungeon.getMovementState().position.position);
    room.card = window.FateweaverDungeon.rooms.find(item => item.id === "room-02");
    dev.getTurn().character.discard.push("combat-mace");
    dev.selectRevealedDungeonRoom(room);
  });
  await expect(page.locator("#dungeon-room-context").getByRole("button", { name: "Buscar" })).toBeEnabled();
});

test("Buscar is not available in other interaction-only rooms", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev, dungeon = dev.getDungeon();
    const room = dungeon.cells.find(cell => cell.position === dungeon.getMovementState().position.position);
    room.card = window.FateweaverDungeon.rooms.find(item => item.id === "room-04");
    dev.selectRevealedDungeonRoom(room);
  });
  await expect(page.locator("#dungeon-room-context").getByRole("button", { name: "Buscar" })).toHaveCount(0);
});

test("Buscar is unavailable while an enemy remains active in its room", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev, dungeon = dev.getDungeon();
    const room = dungeon.cells.find(cell => cell.position === dungeon.getMovementState().position.position);
    room.card = window.FateweaverDungeon.rooms.find(item => item.id === "room-03");
    dev.Random.setProvider(() => 0);
    dev.Enemies.generate(room.position, "remote");
    dev.selectRevealedDungeonRoom(room);
  });
  await expect(page.locator("#dungeon-room-context").getByRole("button", { name: "Buscar" })).toHaveCount(0);
});

test("a pending Buscar cannot resolve after the player leaves its authorized room", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev, dungeon = dev.getDungeon();
    const room = dungeon.cells.find(cell => cell.position === dungeon.getMovementState().position.position);
    room.card = window.FateweaverDungeon.rooms.find(item => item.id === "room-02");
    dev.getTurn().character.discard.push("combat-mace");
    dev.selectRevealedDungeonRoom(room);
  });
  await page.locator("#dungeon-room-context").getByRole("button", { name: "Buscar" }).click();
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev, dungeon = dev.getDungeon(), turn = dev.getTurn();
    const origin = dungeon.getMovementState().position.position;
    const target = dungeon.cells.find(cell => cell.position !== origin);
    target.revealed = true;
    target.card = window.FateweaverDungeon.rooms.find(item => item.id === "room-04");
    dungeon.teleportTo(target.position);
    const die = turn.dice.find(item => item.status === "available");
    dev.resolveRoomSearch("discard", die.id, "combat-mace");
    return {
      position: dungeon.getMovementState().position.position,
      pending: dev.getPendingRoomInteraction(),
      dieStatus: turn.dice.find(item => item.id === die.id).status,
      discard: turn.character.discard
    };
  });
  expect(result.position).not.toBe(result.pending.roomPosition);
  expect(result.pending.kind).toBe("search");
  expect(result.dieStatus).toBe("available");
  expect(result.discard).toContain("combat-mace");
});

test("Buscar is disabled without a discarded item or an available die", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev, dungeon = dev.getDungeon();
    const room = dungeon.cells.find(cell => cell.position === dungeon.getMovementState().position.position);
    room.card = window.FateweaverDungeon.rooms.find(item => item.id === "room-02");
    dev.selectRevealedDungeonRoom(room);
  });
  const search = page.locator("#dungeon-room-context").getByRole("button", { name: "Buscar" });
  await expect(search).toBeDisabled();
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.getTurn().character.discard.push("combat-mace");
    dev.getTurn().dice.forEach(die => { die.status = "exhausted"; });
    dev.renderDungeonView();
  });
  await expect(page.locator("#dungeon-room-context").getByRole("button", { name: "Buscar" })).toBeDisabled();
});

test("Buscar becomes available after the final enemy in an enemy room is defeated and rewarded", async ({ page }) => {
  await startGame(page);
  const enemy = await page.evaluate(() => {
    const dev = window.FateweaverDev, dungeon = dev.getDungeon(), room = dungeon.cells.find(cell => cell.position === dungeon.getMovementState().position.position);
    room.card = window.FateweaverDungeon.rooms.find(item => item.id === "room-03");
    dev.selectRevealedDungeonRoom(room);
    dev.getTurn().character.discard.push("combat-mace");
    dev.Random.setProvider(() => 0);
    const created = dev.Enemies.generate(room.position, "remote").value;
    dev.enterDungeonRoom(room);
    return created;
  });
  await page.evaluate(id => window.FateweaverDev.openCombatWindow(id), enemy.id);
  await page.getByRole("group", { name: "Espada corta · dado 1" }).getByRole("button", { name: "Fuerza · 6" }).click();
  await page.locator("#combat-overlay").getByRole("button", { name: "Combatir" }).click();
  await page.getByRole("button", { name: "+2 XP" }).click();
  await page.evaluate(() => {
    const dev = window.FateweaverDev, dungeon = dev.getDungeon();
    const room = dungeon.getPublicMap().find(cell => cell.position === dungeon.getMovementState().position.position);
    dev.selectRevealedDungeonRoom(room);
  });
  await expect(page.locator("#dungeon-room-context").getByRole("button", { name: "Buscar" })).toBeEnabled();
});

test("equipment reward uses contextual slot management and discards the replaced piece", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  await page.evaluate(() => { window.FateweaverDev.getTurn().character.deck = ["combat-mace"]; });
  await page.evaluate(id => window.FateweaverDev.openCombatWindow(id), enemy.id);
  await page.getByRole("group", { name: "Espada corta · dado 1" }).getByRole("button", { name: "Fuerza · 6" }).click();
  await page.locator("#combat-overlay").getByRole("button", { name: "Combatir" }).click();
  await page.getByRole("button", { name: "Obtener equipo" }).click();
  await page.getByRole("group", { name: "Ranura para equipar la pieza" }).getByRole("button", { name: "Mano principal" }).click();
  await page.getByRole("button", { name: "Equipar" }).click();
  const result = await page.evaluate(() => ({ primary: window.FateweaverDev.getTurn().character.equipment.primary, discard: window.FateweaverDev.getTurn().character.discard }));
  expect(result.primary).toBe("combat-mace");
  expect(result.discard).toContain("light-sword");
});

test("a counterattack that reduces HP to zero causes immediate defeat without end-turn confirmation", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  await page.evaluate(() => { window.FateweaverDev.getTurn().character.hp = 1; });
  await page.evaluate(id => window.FateweaverDev.openCombatWindow(id), enemy.id);
  await page.locator("#combat-overlay").getByRole("button", { name: "Combatir" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Has sido derrotado");
  await expect(page.getByRole("button", { name: "Confirmar finalización del turno" })).toHaveCount(0);
});

test("Arcane Staff melee mode requires two dice and uses the special six-point individual limit", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  const result = await page.evaluate(id => {
    const dev = window.FateweaverDev, turn = dev.getTurn();
    turn.character.equipment.primary = "arcane-staff";
    turn.character.equipment.secondary = null;
    const dice = turn.dice.filter(die => die.color === "blue").slice(0, 2);
    dice.forEach(die => { die.value = 6; die.status = "available"; });
    return dev.Combat.preview(id, { primary: dice.map(die => die.id), modes: { primary: "melee" } });
  }, enemy.id);
  expect(result.ok).toBe(true);
  expect(result.value.weaponResults[0].mode).toBe("melee");
});

test("physical attacks from both hands aggregate before enemy defense and trigger only one counterattack", async ({ page }) => {
  await startGame(page);
  const enemy = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.Random.setProvider(() => 0.4);
    const position = dev.getDungeon().getMovementState().position.position;
    return dev.Enemies.generate(position, "remote").value;
  });
  const result = await page.evaluate(id => {
    const dev = window.FateweaverDev, turn = dev.getTurn(), character = turn.character;
    character.equipment.primary = "light-sword";
    character.equipment.secondary = "throwing-dagger";
    const red = turn.dice.find(die => die.color === "red");
    const green = turn.dice.find(die => die.color === "green");
    red.value = 2; green.value = 2;
    const preview = dev.Combat.preview(id, { primary: [red.id], secondary: [green.id] });
    const resolved = dev.Combat.resolve(id, { primary: [red.id], secondary: [green.id] });
    return { preview: preview.value, resolved: resolved.value, hp: character.hp };
  }, enemy.id);
  expect(result.preview.attackTotal).toBe(3);
  expect(result.preview.physical).toBe(0);
  expect(result.resolved.counterattack.mode).toBe("melee");
  expect(result.resolved.damageReceived).toBe(4);
  expect(result.hp).toBe(6);
});

test("Human Adaptability adds one attack to the final physical attack total", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  const result = await page.evaluate(id => {
    const dev = window.FateweaverDev, turn = dev.getTurn();
    turn.racialEffects.adaptability = { attack: 1, defense: 0 };
    const die = turn.dice.find(item => item.color === "red" && item.value === 6);
    return dev.Combat.preview(id, { primary: [die.id] }).value;
  }, enemy.id);
  expect(result.attackTotal).toBe(7);
  expect(result.physical).toBe(2);
});

test("Warrior set and a red die assigned to the Warrior Shield add their attack bonuses", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  const result = await page.evaluate(id => {
    const dev = window.FateweaverDev, turn = dev.getTurn(), character = turn.character;
    character.equipment.primary = "light-sword";
    character.equipment.secondary = "warrior-shield";
    character.equipment.armor = "warrior-chest";
    const red = turn.dice.filter(die => die.color === "red");
    red[0].value = 5; red[1].value = 4;
    return dev.Combat.preview(id, { primary: [red[0].id], secondary: [red[1].id] }).value;
  }, enemy.id);
  expect(result.attackTotal).toBe(7);
  expect(result.physical).toBe(2);
  expect(result.defense).toBe(5);
});

test("Energy Staff and Magic Orb bonuses add to pure magic damage", async ({ page }) => {
  await startGame(page);
  const enemy = await addEnemyAtPlayer(page, 0);
  const result = await page.evaluate(id => {
    const dev = window.FateweaverDev, turn = dev.getTurn(), character = turn.character;
    character.equipment.primary = "energy-staff";
    character.equipment.secondary = null;
    character.equipment.accessories = ["magic-orb"];
    const blue = turn.dice.filter(die => die.color === "blue").slice(0, 2);
    blue[0].value = 5; blue[1].value = 6;
    return dev.Combat.preview(id, { primary: blue.map(die => die.id) }).value;
  }, enemy.id);
  expect(result.magic).toBe(5);
  expect(result.totalDamage).toBe(5);
});

test("player magic attacks can reach a remote enemy through a bent direct path without line of sight", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev, dungeon = dev.getDungeon(), player = dungeon.getMovementState().position;
    const middle = dungeon.cells.find(cell => Math.abs(cell.x - player.x) + Math.abs(cell.y - player.y) === 1);
    const target = dungeon.cells.find(cell => Math.abs(cell.x - player.x) === 1 && Math.abs(cell.y - player.y) === 1 && Math.abs(cell.x - middle.x) + Math.abs(cell.y - middle.y) === 1);
    if (!middle || !target) return { setup: false };
    const start = dungeon.getCell(player.x, player.y);
    start.card = { ...start.card, openings: ["N", "E", "S", "W"] };
    middle.card = { ...middle.card, openings: ["N", "E", "S", "W"] };
    target.card = { ...target.card, openings: ["N", "E", "S", "W"] };
    dungeon.reveal(middle.x, middle.y, start.x, start.y, 0);
    dungeon.reveal(target.x, target.y, middle.x, middle.y, 0);
    const character = dev.getTurn().character;
    character.equipment.primary = "magic-staff";
    character.equipment.secondary = null;
    dev.Random.setProvider(() => 0);
    const enemy = dev.Enemies.generate(target.position, "remote").value;
    const blue = dev.getTurn().dice.filter(die => die.color === "blue").slice(0, 2);
    return {
      setup: true,
      direct: dungeon.hasDirectPath(player.position, target.position, 2),
      sight: dungeon.hasLineOfSight(player.position, target.position, 2),
      preview: dev.Combat.preview(enemy.id, { primary: blue.map(die => die.id) })
    };
  });
  expect(result.setup).toBe(true);
  expect(result.direct).toBe(true);
  expect(result.sight).toBe(false);
  expect(result.preview.ok).toBe(true);
  expect(result.preview.value.magic).toBe(2);
});

test("selecting an enemy room opens a choice and only the chosen enemy becomes the combat target", async ({ page }) => {
  await startGame(page);
  const enemies = await page.evaluate(() => {
    const dev = window.FateweaverDev, dungeon = dev.getDungeon();
    const room = dungeon.cells.find(cell => cell.position === dungeon.getMovementState().position.position);
    room.card = window.FateweaverDungeon.rooms.find(item => item.id === "room-03");
    dev.Random.setProvider(() => 0);
    const first = dev.Enemies.generate(room.position, "remote").value;
    const second = dev.Enemies.generate(room.position, "remote").value;
    dev.renderDungeonView();
    return { first, second };
  });
  await page.locator("#dungeon-grid .dungeon-enemy-count").click();
  const selection = page.getByRole("dialog", { name: "Seleccionar enemigo" });
  await expect(selection.getByRole("button", { name: "Combatir: " + enemies.first.name })).toBeEnabled();
  await expect(selection.getByRole("button", { name: "Combatir: " + enemies.second.name })).toBeEnabled();
  await selection.getByRole("button", { name: "Combatir: " + enemies.second.name }).click();
  await expect(page.getByRole("dialog", { name: enemies.second.name })).toBeVisible();
  const target = await page.evaluate(() => document.getElementById("combat-title").textContent);
  expect(target).toBe(enemies.second.name);
});

test("voluntary turn end clears accumulated movement", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.getDungeon().beginMovement("green");
    dev.renderDiceTurn();
    dev.show("dungeon");
  });
  await page.getByRole("button", { name: "Finalizar turno" }).click();
  await page.getByRole("dialog", { name: "Finalizar turno" }).getByRole("button", { name: "Finalizar turno" }).click();
  const result = await page.evaluate(() => ({ phase: window.FateweaverDev.getTurn().phase, turnNumber: window.FateweaverDev.getTurn().turnNumber, movement: window.FateweaverDev.getDungeon().getMovementState().movementPoints }));
  expect(result.phase).toBe("preparation");
  expect(result.turnNumber).toBe(2);
  expect(result.movement).toBe(0);
});

test("a pending enemy encounter cannot be bypassed with voluntary turn end", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev, dungeon = dev.getDungeon();
    const room = dungeon.cells.find(cell => cell.position === dungeon.getMovementState().position.position);
    room.card = window.FateweaverDungeon.rooms.find(item => item.id === "room-03");
    dev.Random.setProvider(() => 0);
    dev.Enemies.generate(room.position, "remote");
    dev.enterDungeonRoom(room);
    dev.renderDiceTurn();
    dev.show("dungeon");
  });
  await expect(page.getByRole("button", { name: "Finalizar turno" })).toBeDisabled();
});

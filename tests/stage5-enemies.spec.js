import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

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
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.dice.forEach((die, index) => {
      die.status = "available";
      die.value = [4, 2, 2, 5, 3][index % 5];
      if (die.color === "blue") die.value = 4;
    });
    dev.show("dungeon");
    dev.renderDungeonView();
  });
}

async function placeCurrentRoom(page, roomId) {
  return page.evaluate(id => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    const current = dungeon.getMovementState().position;
    const cell = dungeon.cells.find(candidate => candidate.position !== current.position);
    cell.card = window.FateweaverDungeon.rooms.find(room => room.id === id);
    if (!cell.revealed) dungeon.revealRemote(cell.position);
    dungeon.teleportTo(cell.position);
    dev.renderDungeonView();
    return cell.position;
  }, roomId);
}

test("enemy catalog matches the nine basic enemy profiles in the master rules", async ({ page }) => {
  await page.goto(gameFile);
  const catalog = await page.evaluate(() => window.FateweaverDev.EnemyCatalog.map(enemy => ({
    name: enemy.name,
    hp: enemy.hp,
    defense: enemy.defense,
    counterattack: enemy.counterattack,
    speed: enemy.speed,
    activationType: enemy.activationType,
    range: enemy.range
  })));
  expect(catalog).toEqual([
    { name: "Esqueleto Guerrero", hp: 1, defense: 5, counterattack: { melee: 2, ranged: 1, magic: 1 }, speed: 2, activationType: "melee", range: 0 },
    { name: "Esqueleto Arquero", hp: 1, defense: 4, counterattack: { melee: 1, ranged: 2, magic: 1 }, speed: 3, activationType: "ranged", range: 2 },
    { name: "Esqueleto Hechicero", hp: 1, defense: 4, counterattack: { melee: 1, ranged: 1, magic: 2 }, speed: 2, activationType: "magic", range: 3 },
    { name: "Esqueleto Guardián", hp: 1, defense: 6, counterattack: { melee: 2, ranged: 1, magic: 1 }, speed: 2, activationType: "melee", range: 0 },
    { name: "Necrófago", hp: 1, defense: 5, counterattack: { melee: 2, ranged: 1, magic: 2 }, speed: 2, activationType: "melee", range: 0 },
    { name: "Espectro", hp: 1, defense: 4, counterattack: { melee: 2, ranged: 2, magic: 2 }, speed: 4, activationType: "magic", range: 2 },
    { name: "Esqueleto Lancero", hp: 1, defense: 4, counterattack: { melee: 2, ranged: 2, magic: 1 }, speed: 2, activationType: "ranged", range: 1 },
    { name: "Banshee", hp: 1, defense: 5, counterattack: { melee: 1, ranged: 2, magic: 2 }, speed: 4, activationType: "ranged", range: 3 },
    { name: "Brujo Corrupto", hp: 1, defense: 4, counterattack: { melee: 1, ranged: 1, magic: 3 }, speed: 2, activationType: "magic", range: 2 }
  ]);
});

test("generation selects unused enemy types before repeating the original catalog order", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.Random.setProvider(() => 0);
    dev.Enemies.reset();
    const firstNine = Array.from({ length: 9 }, (_, index) => dev.Enemies.generate(index + 1, "remote").value);
    const tenth = dev.Enemies.generate(10, "track").value;
    return {
      uniqueTypes: new Set(firstNine.map(enemy => enemy.typeId)).size,
      firstType: firstNine[0].typeId,
      repeatedType: tenth.typeId,
      uniqueIds: new Set([...firstNine, tenth].map(enemy => enemy.id)).size,
      modes: [firstNine[0].spawnMode, tenth.spawnMode]
    };
  });
  expect(result).toEqual({
    uniqueTypes: 9,
    firstType: "warrior-skeleton",
    repeatedType: "warrior-skeleton",
    uniqueIds: 10,
    modes: ["remote", "track"]
  });
});

test("defeated enemy types become eligible again for future generation", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.Random.setProvider(() => 0);
    dev.Enemies.reset();
    const first = Array.from({ length: 9 }, (_, index) => dev.Enemies.generate(index + 1, "remote").value);
    dev.Enemies.damage(first[0].id, 1);
    const next = dev.Enemies.generate(10, "remote").value;
    return {
      defeated: dev.Enemies.getById(first[0].id).status,
      nextType: next.typeId,
      nextId: next.id,
      originalId: first[0].id,
      activeCount: dev.Enemies.getActive().length
    };
  });
  expect(result.defeated).toBe("defeated");
  expect(result.nextType).toBe("warrior-skeleton");
  expect(result.nextId).not.toBe(result.originalId);
  expect(result.activeCount).toBe(9);
});

test("repeated instances of one enemy type keep independent health and positions", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.Random.setProvider(() => 0);
    dev.Enemies.reset();
    const first = Array.from({ length: 9 }, (_, index) => dev.Enemies.generate(index + 1, "remote").value);
    const repeated = dev.Enemies.generate(10, "remote").value;
    dev.Enemies.damage(first[0].id, 1);
    dev.Enemies.move(repeated.id, 12);
    return {
      first: dev.Enemies.getById(first[0].id),
      repeated: dev.Enemies.getById(repeated.id),
      activeAt12: dev.Enemies.getActiveAt(12).map(enemy => enemy.id)
    };
  });
  expect(result.first.status).toBe("defeated");
  expect(result.first.hp).toBe(0);
  expect(result.repeated.status).toBe("active");
  expect(result.repeated.hp).toBe(1);
  expect(result.repeated.roomPosition).toBe(12);
  expect(result.activeAt12).toEqual([result.repeated.id]);
});

test("track generation creates an independent enemy in the Judge room without damage or combat", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const hp = dev.getTurn().character.hp;
    const judge = dev.getDungeon().getPublicMap().find(room => room.card?.kind === "judge");
    const generated = dev.generateTrackEnemy();
    return {
      ok: generated.ok,
      mode: generated.value.spawnMode,
      position: generated.value.roomPosition,
      judgePosition: judge.position,
      hpBefore: hp,
      hpAfter: dev.getTurn().character.hp,
      pendingCombat: dev.getPendingEnemyCombat()
    };
  });
  expect(result).toEqual({
    ok: true,
    mode: "track",
    position: result.judgePosition,
    judgePosition: result.judgePosition,
    hpBefore: 10,
    hpAfter: 10,
    pendingCombat: null
  });
});

test("revealing an enemy room with Previsión spawns an enemy without ambush damage or immediate combat", async ({ page }) => {
  await startGame(page);
  const target = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    const player = dungeon.getMovementState().position;
    const cell = dungeon.cells.find(candidate => !candidate.revealed &&
      dungeon.validOrientations(candidate.x, candidate.y, player.x, player.y).length > 0);
    if (!cell) throw new Error("No hay una habitación oculta adyacente válida.");
    cell.card = window.FateweaverDungeon.rooms.find(room => room.id === "room-03");
    const dx=cell.x-player.x,dy=cell.y-player.y,side=dx===1?"E":dx===-1?"W":dy===1?"S":"N",opposite={N:"S",E:"W",S:"N",W:"E"}[side];
    cell.rotation=[0,90,180,270].find(rotation=>dungeon.openingsAt(cell.card,rotation).includes(opposite));
    dev.getTurn().dice.filter(die => die.color === "blue").forEach(die => { die.value = 4; });
    dev.renderDungeonView();
    return { position: cell.position, player: player.position };
  });
  const hpBefore = await page.evaluate(() => window.FateweaverDev.getTurn().character.hp);
  await page.locator('#dungeon-grid [data-position="' + target.position + '"].discoverable').click();
  await page.getByRole("button", { name: "Previsión", exact: true }).click();
  await page.locator("#fateweaver-objective-die-dialog .die-choice-grid button").first().click();
  await page.getByRole("button", { name: "Elegir dado" }).click();
  const result = await page.evaluate(position => ({
    enemies: window.FateweaverDev.Enemies.getActiveAt(position),
    hp: window.FateweaverDev.getTurn().character.hp,
    playerPosition: window.FateweaverDev.getDungeon().getMovementState().position.position,
    pendingCombat: window.FateweaverDev.getPendingEnemyCombat()
  }), target.position);
  expect(result.enemies).toHaveLength(1);
  expect(result.enemies[0].spawnMode).toBe("remote");
  expect(result.hp).toBe(hpBefore);
  expect(result.playerPosition).toBe(target.player);
  expect(result.pendingCombat).toBeNull();
});

test("entering a newly revealed enemy room causes one HP ambush damage and interrupts movement", async ({ page }) => {
  await startGame(page);
  const targetPosition = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    const player = dungeon.getMovementState().position;
    const target = dungeon.cells.find(cell => !cell.revealed &&
      dungeon.validOrientations(cell.x, cell.y, player.x, player.y).length > 0);
    if (!target) throw new Error("No hay una habitación oculta adyacente válida.");
    target.card = window.FateweaverDungeon.rooms.find(room => room.id === "room-03");
    const dx=target.x-player.x,dy=target.y-player.y,side=dx===1?"E":dx===-1?"W":dy===1?"S":"N",opposite={N:"S",E:"W",S:"N",W:"E"}[side];
    target.rotation=[0,90,180,270].find(rotation=>dungeon.openingsAt(target.card,rotation).includes(opposite));
    dev.renderDungeonView();
    return target.position;
  });
  const hpBefore = await page.evaluate(() => window.FateweaverDev.getTurn().character.hp);
  await page.locator('#dungeon-grid .discoverable[data-position="' + targetPosition + '"]').click();
  await page.getByRole("button", { name: "Moverse", exact: true }).click();
  await page.locator("#dungeon-movement-die-options .die-choice-button").nth(1).click();
  await page.getByRole("button", { name: /Confirmar movimiento/ }).click();
  await expect(page.locator("#dungeon-map-orientation")).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "Seleccionar enemigo" })).toBeVisible();
  const result = await page.evaluate(position => ({
    hp: window.FateweaverDev.getTurn().character.hp,
    enemies: window.FateweaverDev.Enemies.getActiveAt(position),
    pendingCombat: window.FateweaverDev.getPendingEnemyCombat(),
    blocked: document.getElementById("dungeon-status").textContent
  }), targetPosition);
  expect(result.hp).toBe(hpBefore - 1);
  expect(result.enemies).toHaveLength(1);
  expect(result.enemies[0].spawnMode).toBe("ambush");
  expect(result.pendingCombat).toEqual({
    roomPosition: targetPosition,
    enemyIds: [result.enemies[0].id],
    trigger: "ambush",
    defeatedThisTurn: false
  });
  expect(result.blocked).toContain("Movimiento detenido");
});


test("melee enemies move only along revealed connections and respect their speed", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    dungeon.cells.forEach(cell => {
      cell.revealed = true;
      cell.rotation = 0;
      cell.card = { ...cell.card, openings: ["N", "E", "S", "W"] };
    });
    const player = dungeon.cells.find(cell => cell.x === 0 && cell.y === 0);
    const enemyRoom = dungeon.cells.find(cell => cell.x === 3 && cell.y === 0);
    dungeon.teleportTo(player.position);
    dev.Enemies.reset();
    dev.Random.setProvider(() => 0);
    const enemy = dev.Enemies.generate(enemyRoom.position, "remote").value;
    const initialDistance = dungeon.distanceBetween(enemyRoom.position, player.position);
    const activation = dev.activateDungeonEnemies().value;
    const moved = dev.Enemies.getById(enemy.id);
    return {
      type: enemy.typeId,
      initialDistance,
      finalDistance: dungeon.distanceBetween(moved.roomPosition, player.position),
      path: activation.movements[0].path,
      attacked: activation.movements[0].attack,
      hp: dev.getTurn().character.hp
    };
  });
  expect(result.type).toBe("warrior-skeleton");
  expect(result.initialDistance).toBe(3);
  expect(result.finalDistance).toBe(1);
  expect(result.path).toHaveLength(3);
  expect(result.attacked).toBe(false);
  expect(result.hp).toBe(10);
});

test("ranged enemies stop at the first valid line-of-sight position within range", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    dungeon.cells.forEach(cell => {
      cell.revealed = true;
      cell.rotation = 0;
      cell.card = { ...cell.card, openings: ["N", "E", "S", "W"] };
    });
    const player = dungeon.cells.find(cell => cell.x === 0 && cell.y === 0);
    const enemyRoom = dungeon.cells.find(cell => cell.x === 3 && cell.y === 0);
    dungeon.teleportTo(player.position);
    dev.Enemies.reset();
    dev.Random.setProvider(() => 0.12);
    const enemy = dev.Enemies.generate(enemyRoom.position, "remote").value;
    const activation = dev.activateDungeonEnemies().value;
    const moved = dev.Enemies.getById(enemy.id);
    return {
      type: enemy.typeId,
      position: moved.roomPosition,
      distance: dungeon.distanceBetween(moved.roomPosition, player.position),
      attack: activation.attacks[0],
      damageReceived: activation.damageReceived,
      hp: dev.getTurn().character.hp
    };
  });
  expect(result.type).toBe("archer-skeleton");
  expect(result.distance).toBe(2);
  expect(result.position).not.toBe(10);
  expect(result.attack.damage).toBe(2);
  expect(result.damageReceived).toBe(2);
  expect(result.hp).toBe(8);
});

test("magic enemies can attack through a bent direct path without line of sight", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    dungeon.cells.forEach(cell => {
      cell.revealed = true;
      cell.rotation = 0;
      cell.card = { ...cell.card, openings: ["N", "E", "S", "W"] };
    });
    const player = dungeon.cells.find(cell => cell.x === 0 && cell.y === 0);
    const enemyRoom = dungeon.cells.find(cell => cell.x === 1 && cell.y === 1);
    dungeon.teleportTo(player.position);
    dev.Enemies.reset();
    dev.Random.setProvider(() => 0.23);
    const enemy = dev.Enemies.generate(enemyRoom.position, "remote").value;
    const lineOfSight = dungeon.hasLineOfSight(enemyRoom.position, player.position, 3);
    const directPath = dungeon.hasDirectPath(enemyRoom.position, player.position, 3);
    const activation = dev.activateDungeonEnemies().value;
    return {
      type: enemy.typeId,
      lineOfSight,
      directPath,
      moved: activation.movements[0].to !== enemyRoom.position,
      damage: activation.attacks[0]?.damage,
      hp: dev.getTurn().character.hp
    };
  });
  expect(result.type).toBe("mage-skeleton");
  expect(result.lineOfSight).toBe(false);
  expect(result.directPath).toBe(true);
  expect(result.moved).toBe(false);
  expect(result.damage).toBe(2);
  expect(result.hp).toBe(8);
});

test("a ranged enemy in the player's room retreats one connected room before attacking", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    dungeon.cells.forEach(cell => {
      cell.revealed = true;
      cell.rotation = 0;
      cell.card = { ...cell.card, openings: ["N", "E", "S", "W"] };
    });
    const player = dungeon.cells.find(cell => cell.x === 0 && cell.y === 0);
    dungeon.teleportTo(player.position);
    dev.Enemies.reset();
    dev.Random.setProvider(() => 0.12);
    const enemy = dev.Enemies.generate(player.position, "remote").value;
    const activation = dev.activateDungeonEnemies().value;
    const moved = dev.Enemies.getById(enemy.id);
    return {
      type: enemy.typeId,
      from: enemy.roomPosition,
      to: moved.roomPosition,
      distance: dungeon.distanceBetween(moved.roomPosition, player.position),
      retreated: activation.movements[0].retreated,
      damage: activation.attacks[0]?.damage,
      hp: dev.getTurn().character.hp
    };
  });
  expect(result.type).toBe("archer-skeleton");
  expect(result.to).not.toBe(result.from);
  expect(result.distance).toBe(1);
  expect(result.retreated).toBe(true);
  expect(result.damage).toBe(2);
  expect(result.hp).toBe(8);
});

test("a ranged enemy with no connected room to retreat to attacks from the same room with minus one damage", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    const player = dungeon.getMovementState().position;
    dungeon.cells.forEach(cell => { cell.revealed = cell.position === player.position; });
    dev.Enemies.reset();
    dev.Random.setProvider(() => 0.12);
    const enemy = dev.Enemies.generate(player.position, "remote").value;
    const activation = dev.activateDungeonEnemies().value;
    return {
      type: enemy.typeId,
      position: dev.Enemies.getById(enemy.id).roomPosition,
      damage: activation.attacks[0]?.damage,
      hp: dev.getTurn().character.hp
    };
  });
  expect(result.type).toBe("archer-skeleton");
  expect(result.position).toBe(await page.evaluate(() => window.FateweaverDev.getDungeon().getMovementState().position.position));
  expect(result.damage).toBe(1);
  expect(result.hp).toBe(9);
});

test("simultaneous enemy activation damage is combined before applying defense", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    dungeon.cells.forEach(cell => {
      cell.revealed = true;
      cell.rotation = 0;
      cell.card = { ...cell.card, openings: ["N", "E", "S", "W"] };
    });
    const player = dungeon.cells.find(cell => cell.x === 0 && cell.y === 0);
    dungeon.teleportTo(player.position);
    dev.Enemies.reset();
    dev.Random.setProvider(() => 0);
    const generated = Array.from({ length: 9 }, (_, index) => dev.Enemies.generate(index + 1, "remote").value);
    const repeated = dev.Enemies.generate(10, "remote").value;
    generated.slice(1).forEach(enemy => dev.Enemies.damage(enemy.id, 1));
    dev.Enemies.move(generated[0].id, player.position);
    dev.Enemies.move(repeated.id, player.position);
    const turn = dev.getTurn();
    turn.character.equipment.armor = "warrior-chest";
    turn.racialEffects.adaptability = { defense: 1 };
    const activation = dev.activateDungeonEnemies().value;
    return {
      attacks: activation.attacks.length,
      totalDamage: activation.totalDamage,
      defense: activation.defense,
      damageReceived: activation.damageReceived,
      hp: turn.character.hp
    };
  });
  expect(result).toEqual({
    attacks: 2,
    totalDamage: 4,
    defense: 2,
    damageReceived: 2,
    hp: 8
  });
});

test("enemies cannot path through unrevealed rooms", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    const player = dungeon.cells.find(cell => cell.x === 0 && cell.y === 0);
    const enemyRoom = dungeon.cells.find(cell => cell.x === 3 && cell.y === 0);
    dungeon.cells.forEach(cell => { cell.revealed = cell.position === player.position || cell.position === enemyRoom.position; });
    dungeon.teleportTo(player.position);
    dev.Enemies.reset();
    dev.Random.setProvider(() => 0);
    const enemy = dev.Enemies.generate(enemyRoom.position, "remote").value;
    const activation = dev.activateDungeonEnemies().value;
    return {
      from: enemyRoom.position,
      to: dev.Enemies.getById(enemy.id).roomPosition,
      attacks: activation.attacks.length,
      hp: dev.getTurn().character.hp
    };
  });
  expect(result).toEqual({
    from: result.from,
    to: result.from,
    attacks: 0,
    hp: 10
  });
});

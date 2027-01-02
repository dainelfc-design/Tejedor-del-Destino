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
}

async function prepareRewindInteraction(page, { turnNumber, diceValues, seedEnemies = 0 }) {
  return page.evaluate(({ turnNumber, diceValues, seedEnemies }) => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.turnNumber = turnNumber;
    turn.dice.forEach((die, index) => {
      die.status = "available";
      die.value = diceValues[index] ?? 2;
    });
    const track = dev.getTrackState();
    track.currentTurn = turnNumber;
    track.turnCounter = turnNumber;

    const dungeon = dev.getDungeon();
    const room = dungeon.cells.find(cell => cell.card.id === "room-20") ||
      dungeon.cells.find(cell => !["judge", "objective-1", "objective-2"].includes(cell.card.kind));
    if (!room) throw new Error("No hay una habitación disponible para preparar el Santuario del Retorno.");
    room.card = window.FateweaverDungeon.rooms.find(item => item.id === "room-20");
    room.revealed = true;
    dungeon.teleportTo(room.position);
    for (let index = 0; index < seedEnemies; index++) {
      const generated = dev.Enemies.generate(room.position, "remote");
      if (!generated.ok) throw new Error(generated.error.message);
    }

    dev.show("dungeon");
    dev.renderDungeonView();
    dev.selectRevealedDungeonRoom(dungeon.getPublicMap().find(cell => cell.position === room.position));
    return room.position;
  }, { turnNumber, diceValues, seedEnemies });
}

test("the eleven validated fragments form a unique initial supply", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.getTurn().character;
    return {
      catalog: dev.FragmentCatalog.map(item => item.id),
      supply: character.fragmentSupply,
      discard: character.fragmentDiscard,
      owned: character.fragments
    };
  });
  expect(result.catalog).toHaveLength(11);
  expect(new Set(result.catalog).size).toBe(11);
  expect(result.supply).toHaveLength(11);
  expect(new Set(result.supply).size).toBe(11);
  expect(result.discard).toEqual([]);
  expect(result.owned).toEqual([]);
});

test("consultation costs 2 XP and acquisition costs 3 more, discarding unchosen options", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.getTurn().character;
    character.xp = 10;
    const consulted = dev.FragmentSystem.consult(character);
    const offered = consulted.value.offer.ids.slice();
    const selectedId = offered[1];
    const selected = dev.FragmentSystem.select(character, selectedId);
    const acquired = dev.FragmentSystem.acquire(character);
    return {
      consultOk: consulted.ok,
      xpAfterConsult: consulted.value.xp,
      offered,
      selected: selected.value.selectedId,
      acquireOk: acquired.ok,
      acquiredId: acquired.value.fragment.id,
      xpAfterAcquire: acquired.value.xp,
      owned: character.fragments,
      discarded: character.fragmentDiscard,
      supplyCount: character.fragmentSupply.length,
      pending: character.pendingFragmentOffer
    };
  });
  expect(result.consultOk).toBe(true);
  expect(result.xpAfterConsult).toBe(8);
  expect(result.offered).toHaveLength(3);
  expect(new Set(result.offered).size).toBe(3);
  expect(result.selected).toBe(result.acquiredId);
  expect(result.acquireOk).toBe(true);
  expect(result.xpAfterAcquire).toBe(5);
  expect(result.owned).toEqual([result.acquiredId]);
  expect(result.discarded).toHaveLength(2);
  expect(result.discarded).not.toContain(result.acquiredId);
  expect(result.supplyCount).toBe(8);
  expect(result.pending).toBeNull();
});

test("the Life fragment increases maximum HP without healing and cannot be acquired at 0 HP", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const base = dev.getTurn().character;
    const cases = [12, 8, 5].map(hp => {
      const character = structuredClone(base);
      character.maxHp = 12;
      character.hp = hp;
      character.xp = 3;
      character.fragments = [];
      character.pendingFragmentOffer = { ids: ["vida"], selectedId: "vida" };
      const acquired = dev.FragmentSystem.acquire(character);
      return { ok: acquired.ok, hp: character.hp, maxHp: character.maxHp, xp: character.xp, owned: character.fragments };
    });
    const defeated = structuredClone(base);
    defeated.maxHp = 12;
    defeated.hp = 0;
    defeated.xp = 3;
    defeated.fragments = [];
    defeated.pendingFragmentOffer = { ids: ["vida"], selectedId: "vida" };
    const denied = dev.FragmentSystem.acquire(defeated);
    return { cases, denied: { ok: denied.ok, hp: defeated.hp, maxHp: defeated.maxHp, xp: defeated.xp, owned: defeated.fragments } };
  });
  expect(result.cases).toEqual([
    { ok: true, hp: 16, maxHp: 16, xp: 0, owned: ["vida"] },
    { ok: true, hp: 12, maxHp: 16, xp: 0, owned: ["vida"] },
    { ok: true, hp: 9, maxHp: 16, xp: 0, owned: ["vida"] }
  ]);
  expect(result.denied).toEqual({ ok: false, hp: 0, maxHp: 12, xp: 3, owned: [] });
});

test("Caminante grants one movement point at the start of each turn and the pool expires", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("human").value;
    character.fragments = ["caminante"];
    const firstTurn = dev.Turn.start(character, { turnNumber: 1 }).value;
    const dungeon = dev.Dungeon.create();
    const firstGrant = dungeon.addMovementPoints(firstTurn.startMovementBonus);
    const afterGrant = dungeon.getMovementState().movementPoints;
    dungeon.clearMovementPoints();
    const expired = dungeon.getMovementState().movementPoints === 0;
    firstTurn.phase = "ended";
    const secondTurn = dev.Turn.beginNext(firstTurn, character).value;
    const secondGrant = dungeon.addMovementPoints(secondTurn.startMovementBonus);
    return {
      firstBonus: firstTurn.startMovementBonus,
      firstGrant: firstGrant.added,
      afterGrant,
      expired,
      secondBonus: secondTurn.startMovementBonus,
      secondGrant: secondGrant.added,
      secondTotal: dungeon.getMovementState().movementPoints
    };
  });
  expect(result).toEqual({
    firstBonus: 1,
    firstGrant: 1,
    afterGrant: 1,
    expired: true,
    secondBonus: 1,
    secondGrant: 1,
    secondTotal: 1
  });
});

test("Tejedor grants exactly one additional reroll at the start of each turn", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("human").value;
    character.fragments = ["tejedor"];
    const first = dev.Turn.start(character, { turnNumber: 1 }).value;
    const second = dev.Turn.start(character, { turnNumber: 2 }).value;
    return { first: first.rerollsRemaining, second: second.rerollsRemaining };
  });
  expect(result).toEqual({ first: 3, second: 3 });
});

test("Explorador prevents only the ambush HP loss and still creates the enemy encounter", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.character.fragments = ["explorador"];
    const hp = turn.character.hp;
    const room = { position: 2, card: { id: "room-07", kind: "enemy", name: "Sala de prueba" } };
    dev.enterDungeonRoom(room, { newlyRevealed: true });
    return {
      hpBefore: hp,
      hpAfter: turn.character.hp,
      enemyCount: dev.Enemies.getActiveAt(2).length,
      encounter: dev.getPendingEnemyCombat()?.roomPosition
    };
  });
  expect(result).toEqual({ hpBefore: 10, hpAfter: 10, enemyCount: 1, encounter: 2 });
});

test("Inmortal revives once from lethal damage and remains equipped but inactive", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.character.fragments = ["inmortal"];
    turn.character.hp = 2;
    turn.character.hp = 2;
    const first = dev.applyPlayerDamage(3, "la prueba de integración");
    const second = dev.applyPlayerDamage(6, "la segunda prueba");
    return {
      first,
      second,
      hp: turn.character.hp,
      used: turn.character.inmortalUsed,
      owned: turn.character.fragments,
      phase: turn.phase
    };
  });
  expect(result.first).toMatchObject({ revived: true, defeated: false, hpAfter: 5 });
  expect(result.second).toMatchObject({ revived: false, defeated: true, hpAfter: 0 });
  expect(result).toMatchObject({ hp: 0, used: true, owned: ["inmortal"], phase: "actions" });
});

test("Fragmento del Tiempo extends the real track through turn 20", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.getTurn().character;
    character.fragments = ["tiempo"];
    dev.show("objectives");
    const earlyVisibleTrackCells = document.querySelectorAll("#objective-track .objective-turn").length;
    const earlyExtensionVisible = document.querySelector("#objective-track")?.textContent.includes("Extensión del Tiempo");
    const earlyHeader = document.getElementById("objective-track-description")?.textContent || "";
    const track = dev.getTrackState();
    track.currentTurn = 18;
    track.judgeSummoned = true;
    track.judgeDefeated = false;
    const turn18 = dev.Turn.start(character, { turnNumber: 18 }).value;
    turn18.phase = "ended";
    const to19 = dev.TurnFlow.advance(track, turn18);
    const prep19 = to19.ok ? dev.Track.preparationSteps(track) : null;
    dev.show("objectives");
    const visibleTrackCells = document.querySelectorAll("#objective-track .objective-turn").length;
    const extensionVisible = document.querySelector("#objective-track")?.textContent.includes("Extensión del Tiempo");
    const turn19 = to19.ok ? to19.value.nextTurn : null;
    if (turn19) turn19.phase = "ended";
    const to20 = turn19 ? dev.TurnFlow.advance(track, turn19) : null;
    const prep20 = to20?.ok ? dev.Track.preparationSteps(track) : null;
    const turn20 = to20?.ok ? to20.value.nextTurn : null;
    if (turn20) turn20.phase = "ended";
    const final = turn20 ? dev.TurnFlow.advance(track, turn20) : null;
    return {
      to19: to19.ok,
      turn19: turn19?.turnNumber,
      event19: prep19?.value?.map(step => step.type),
      visibleTrackCells,
      extensionVisible,
      earlyVisibleTrackCells,
      earlyExtensionVisible,
      earlyHeader,
      to20: to20?.ok,
      turn20: turn20?.turnNumber,
      event20: prep20?.value?.map(step => step.type),
      final: final?.value,
      track: track.currentTurn
    };
  });
  expect(result.to19).toBe(true);
  expect(result.turn19).toBe(19);
  expect(result.event19).toContain("generate-enemy");
  expect(result.earlyVisibleTrackCells).toBe(20);
  expect(result.earlyExtensionVisible).toBe(true);
  expect(result.earlyHeader).toContain("20 turnos");
  expect(result.visibleTrackCells).toBe(20);
  expect(result.extensionVisible).toBe(true);
  expect(result.to20).toBe(true);
  expect(result.turn20).toBe(20);
  expect(result.event20).toContain("activate-enemies");
  expect(result.final).toMatchObject({ gameOver: true, outcome: "defeat-time", trackTurn: 20 });
  expect(result.track).toBe(20);
});

test("Revertir el destino repeats a generation event at the destination space", async ({ page }) => {
  await startGame(page);
  const position = await prepareRewindInteraction(page, {
    turnNumber: 3,
    diceValues: [4, 4, 2, 2, 2]
  });
  await page.getByRole("button", { name: "Revertir el destino" }).click();
  await page.getByRole("group", { name: "Primer dado (valor 4 o más)" }).getByRole("button").first().click();
  await page.getByRole("group", { name: "Segundo dado (valor 4 o más)" }).getByRole("button").nth(1).click();
  await page.getByRole("button", { name: "Confirmar Revertir el destino" }).click();
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const chamber = dev.getDungeon().getPublicMap().find(cell=>cell.card?.kind==="judge");
    const enemies = dev.Enemies.getActive();
    return {
      marker: dev.getTrackState().currentTurn,
      chamberFound: Boolean(chamber),
      count: enemies.length,
      inChamber: Boolean(chamber) && enemies.every(enemy=>enemy.roomPosition===chamber.position)
    };
  });
  expect(result).toEqual({ marker: 2, chamberFound: true, count: 1, inChamber: true });
});

test("Revertir from a strengthening space applies the previous level until the marker advances again", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.currentTurn = 12;
    track.turnCounter = 12;
    const before = dev.Track.normalEnemyBonus(track);
    const rewound = dev.Track.rewind(track);
    const during = dev.Track.normalEnemyBonus(track);
    const advanced = dev.Track.advance(track);
    const after = dev.Track.normalEnemyBonus(track);
    return { before, rewound: rewound.ok, markerDuring: 11, during, advanced: advanced.ok, markerAfter: track.currentTurn, after };
  });
  expect(result.before).toEqual({ defense: 2, counterattack: 2, strengthening: 2 });
  expect(result.rewound).toBe(true);
  expect(result.during).toEqual({ defense: 1, counterattack: 1, strengthening: 1 });
  expect(result.advanced).toBe(true);
  expect(result.markerAfter).toBe(12);
  expect(result.after).toEqual({ defense: 2, counterattack: 2, strengthening: 2 });
});

test("Revertir el destino spends two 4+ dice, repeats the destination event and does not restart the turn", async ({ page }) => {
  await startGame(page);
  const position = await prepareRewindInteraction(page, {
    turnNumber: 5,
    diceValues: [4, 5, 2, 2, 2],
    seedEnemies: 2
  });
  await page.getByRole("button", { name: "Revertir el destino" }).click();
  const firstDie = page.getByRole("group", { name: "Primer dado (valor 4 o más)" });
  const secondDie = page.getByRole("group", { name: "Segundo dado (valor 4 o más)" });
  await firstDie.getByRole("button").first().click();
  await secondDie.getByRole("button").nth(1).click();
  await page.getByRole("button", { name: "Confirmar Revertir el destino" }).click();
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    const track = dev.getTrackState();
    return {
      marker: track.currentTurn,
      actualTurn: track.turnCounter,
      turnNumber: turn.turnNumber,
      chamberFound: Boolean(dev.getDungeon().getPublicMap().find(cell=>cell.card?.kind==="judge")),
      spent: turn.dice.slice(0,2).map(die=>die.status),
      hp: turn.character.hp,
      enemies: dev.Enemies.getActive().length,
      next: (() => {
        turn.phase = "ended";
        const advanced = dev.TurnFlow.advance(track, turn);
        return advanced.ok ? {
          actualTurn: advanced.value.nextTurn.turnNumber,
          marker: track.currentTurn,
          counter: track.turnCounter,
          nextEvent: advanced.value.nextTurn.preparation.event
        } : { error: advanced.error.code };
      })()
    };
  });
  expect(result.marker).toBe(4);
  expect(result.actualTurn).toBe(5);
  expect(result.turnNumber).toBe(5);
  expect(result.chamberFound).toBe(true);
  expect(result.spent).toEqual(["exhausted","exhausted"]);
  expect(result.hp).toBeLessThan(10);
  expect(result.enemies).toBe(2);
  expect(result.next).toEqual({ actualTurn: 6, marker: 5, counter: 6, nextEvent: "none" });
});

test("Smith examines up to two new equipment pieces and keeps at most one", async ({ page }) => {
  await startGame(page);
  const enemy = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.dice.forEach((die,index)=>{die.status="available";die.value=[6,4,3,2,1][index%5]});
    turn.character.fragments = ["herrero"];
    turn.character.deck = ["rapier", "shortbow", "wand"];
    turn.character.discard = [];
    dev.Random.setProvider(()=>0);
    const target = dev.Enemies.generate(dev.getDungeon().getMovementState().position.position, "remote").value;
    dev.Random.useDefault();
    dev.Enemies.damage(target.id, target.hp - 1);
    dev.openCombatWindow(target.id);
    return {id:target.id,die:turn.dice.find(die=>die.color==="red").id};
  });
  const setup = await page.evaluate(() => ({ die: window.FateweaverDev.getTurn().dice.find(die=>die.color==="red").id }));
  await page.locator('#combat-overlay [aria-label="Espada corta · dado 1"] [data-die-id="' + setup.die + '"]').click();
  await page.getByRole("button", { name: "Combatir" }).click();
  await page.getByRole("button", { name: "Obtener equipo" }).click();
  const options = page.getByRole("group", { name: "Piezas de equipo disponibles" }).locator(".equipment-choice-button");
  await expect(options).toHaveCount(2);
  await page.getByRole("group", { name: "Piezas de equipo disponibles" }).locator('[data-item-id="shortbow"]').click();
  await page.getByRole("group", { name: "Ranura para equipar la pieza" }).getByRole("button", { name: "Mano principal" }).click();
  await page.getByRole("button", { name: "Equipar" }).click();
  const result = await page.evaluate(() => {
    const c = window.FateweaverDev.getTurn().character;
    return { primary: c.equipment.primary, deck: c.deck, discard: c.discard };
  });
  expect(result.primary).toBe("shortbow");
  expect(result.deck).toEqual(["wand"]);
  expect(result.discard).toContain("rapier");
  expect(result.discard).toContain("light-sword");
});

test("Smith and an unactivated Dwarf examine only two new pieces", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.dice.forEach((die,index)=>{die.status="available";die.value=[6,4,3,2,1][index%5]});
    turn.character.raceId = "dwarf";
    turn.character.fragments = ["herrero"];
    turn.character.deck = ["rapier", "shortbow", "wand", "longbow"];
    dev.Random.setProvider(()=>0);
    const target = dev.Enemies.generate(dev.getDungeon().getMovementState().position.position, "remote").value;
    dev.Random.useDefault();
    dev.Enemies.damage(target.id, target.hp - 1);
    dev.openCombatWindow(target.id);
  });
  const die = await page.evaluate(() => window.FateweaverDev.getTurn().dice.find(item=>item.color==="red").id);
  await page.locator('#combat-overlay [aria-label="Espada corta · dado 1"] [data-die-id="' + die + '"]').click();
  await page.getByRole("button", { name: "Combatir" }).click();
  await page.getByRole("button", { name: "Obtener equipo" }).click();
  await expect(page.getByRole("group", { name: "Piezas de equipo disponibles" }).locator(".equipment-choice-button")).toHaveCount(2);
});

test("Smith and an activated Dwarf Artisan examine three new pieces", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.dice.forEach((die,index)=>{die.status="available";die.value=[6,4,3,2,1][index%5]});
    turn.character.raceId = "dwarf";
    turn.character.fragments = ["herrero"];
    turn.character.deck = ["rapier", "shortbow", "wand", "longbow"];
    turn.racialEffects.artisanActivated = true;
    dev.Random.setProvider(()=>0);
    const target = dev.Enemies.generate(dev.getDungeon().getMovementState().position.position, "remote").value;
    dev.Random.useDefault();
    dev.Enemies.damage(target.id, target.hp - 1);
    dev.openCombatWindow(target.id);
  });
  const die = await page.evaluate(() => window.FateweaverDev.getTurn().dice.find(item=>item.color==="red").id);
  await page.locator('#combat-overlay [aria-label="Espada corta · dado 1"] [data-die-id="' + die + '"]').click();
  await page.getByRole("button", { name: "Combatir" }).click();
  await page.getByRole("button", { name: "Obtener equipo" }).click();
  await expect(page.getByRole("group", { name: "Piezas de equipo disponibles" }).locator(".equipment-choice-button")).toHaveCount(3);
});

test("Confirming two combinations activates Dwarf Artisan for that turn", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.character.raceId = "dwarf";
    turn.character.deck = ["rapier"];
    turn.phase = "combinations";
    turn.dice.forEach((die,index) => {
      die.status = "unassigned";
      die.value = [2,2,4,4,1][index];
    });
    const first = dev.Dice.selectCombination(turn, {type:"pair",diceIds:[turn.dice[0].id,turn.dice[1].id]});
    const second = dev.Dice.selectCombination(turn, {type:"pair",diceIds:[turn.dice[2].id,turn.dice[3].id]});
    const finished = dev.Dice.finishCombinations(turn);
    return {first:first.ok,second:second.ok,finished:finished.ok,activated:turn.racialEffects.artisanActivated,pending:turn.pendingRacialReward};
  });
  expect(result).toEqual({first:true,second:true,finished:true,activated:true,pending:true});
});

test("Confirming combinations shows that Dwarf Artisan is active for the turn", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.character.raceId = "dwarf";
    turn.phase = "combinations";
    turn.dice.forEach((die,index) => {
      die.status = "unassigned";
      die.value = [2,2,4,4,1][index];
    });
    const first = dev.Dice.selectCombination(turn, {type:"pair",diceIds:[turn.dice[0].id,turn.dice[1].id]});
    const second = dev.Dice.selectCombination(turn, {type:"pair",diceIds:[turn.dice[2].id,turn.dice[3].id]});
    dev.renderDiceTurn();
    return {first:first.ok,second:second.ok};
  });
  expect(result).toEqual({first:true,second:true});
  await page.getByRole("button", { name: "Confirmar combinaciones" }).click();
  await expect(page.locator("#turn-notice")).toContainText("Artesano activado este turno");
});

test("Herrero stacks with Dwarf Artisan on the racial reward and permits only one choice", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.character.raceId = "dwarf";
    turn.character.fragments = ["herrero"];
    turn.character.deck = ["rapier", "shortbow", "wand", "longbow"];
    turn.character.discard = [];
    turn.racialEffects.artisanActivated = true;
    turn.pendingRacialReward = true;
    const resolved = dev.Dice.resolveDwarfReward(turn, {
      source: "deck", itemId: "wand", action: "equip", slot: "primary"
    });
    return {
      ok: resolved.ok,
      primary: turn.character.equipment.primary,
      deck: turn.character.deck,
      discard: turn.character.discard,
      pending: turn.pendingRacialReward
    };
  });
  expect(result.ok).toBe(true);
  expect(result.primary).toBe("wand");
  expect(result.deck).toEqual(["longbow"]);
  expect(result.discard).toContain("rapier");
  expect(result.discard).toContain("shortbow");
  expect(result.pending).toBe(false);
});

test("rejecting an offer discards all shown fragments and does not refund consultation XP", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.getTurn().character;
    character.xp = 10;
    const consulted = dev.FragmentSystem.consult(character);
    const offered = consulted.value.offer.ids.slice();
    const rejected = dev.FragmentSystem.reject(character);
    return {
      ok: rejected.ok,
      xp: character.xp,
      offered,
      discard: character.fragmentDiscard,
      owned: character.fragments,
      pending: character.pendingFragmentOffer
    };
  });
  expect(result.ok).toBe(true);
  expect(result.xp).toBe(8);
  expect(result.discard).toEqual(result.offered);
  expect(result.owned).toEqual([]);
  expect(result.pending).toBeNull();
});

test("the supply shows fewer than three remaining options and only recycles discard after the main pile is empty", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.getTurn().character;
    character.xp = 20;
    character.fragmentSupply = ["explorador", "berserker"];
    character.fragmentDiscard = ["herrero", "vida", "tejedor", "maestro-armas"];
    const first = dev.FragmentSystem.consult(character);
    const firstCount = first.value.offer.ids.length;
    dev.FragmentSystem.reject(character);
    const second = dev.FragmentSystem.consult(character);
    return {
      firstCount,
      firstOptions: first.value.offer.ids,
      secondCount: second.value.offer.ids.length,
      secondOptions: second.value.offer.ids,
      allUnique: new Set(second.value.offer.ids).size === second.value.offer.ids.length
    };
  });
  expect(result.firstCount).toBe(2);
  expect(result.firstOptions).toEqual(["explorador", "berserker"]);
  expect(result.secondCount).toBe(3);
  expect(result.allUnique).toBe(true);
});

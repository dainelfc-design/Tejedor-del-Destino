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
    const turn = window.FateweaverDev.getTurn();
    turn.phase = "actions";
    turn.dice.forEach((die, index) => {
      die.status = "available";
      die.value = [4, 2, 2, 5, 3][index % 5];
    });
    window.FateweaverDev.show("dungeon");
    window.FateweaverDev.renderDungeonView();
  });
}

async function placeCurrentRoom(page, roomId) {
  return page.evaluate(id => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    const current = dungeon.getMovementState().position;
    const cell = dungeon.cells.find(candidate => candidate.position !== current.position);
    const definition = window.FateweaverDungeon.rooms.find(room => room.id === id);
    cell.card = definition;
    if (!cell.revealed) dungeon.revealRemote(cell.position);
    dungeon.teleportTo(cell.position);
    dev.getTurn().phase = "actions";
    dev.renderDungeonView();
    dev.selectRevealedDungeonRoom(dungeon.getPublicMap().find(candidate => candidate.position === cell.position));
    return cell.position;
  }, roomId);
}

test("Buscar recupera una pieza del descarte y aplica el cambio contextual de equipo", async ({ page }) => {
  await startGame(page);
  await placeCurrentRoom(page, "room-02");
  await page.evaluate(() => {
    const character = window.FateweaverDev.getTurn().character;
    character.deck = character.deck.filter(id => id !== "rapier");
    character.discard = ["rapier"];
    window.FateweaverDev.renderDungeonView();
  });
  await page.getByRole("button", { name: "Buscar" }).click();
  await page.getByRole("group", { name: "Dado para Buscar" }).getByRole("button").nth(1).click();
  await page.getByLabel("Pieza del descarte").selectOption("rapier");
  await page.getByLabel("Ranura compatible").selectOption("primary");
  await page.getByRole("button", { name: "Equipar pieza" }).click();
  const result = await page.evaluate(() => {
    const c = window.FateweaverDev.getTurn().character;
    return { primary: c.equipment.primary, discard: c.discard, deck: c.deck, diceSpent: window.FateweaverDev.getTurn().dice.filter(d => d.status === "exhausted").length };
  });
  expect(result.primary).toBe("rapier");
  expect(result.discard).toContain("light-sword");
  expect(result.discard).not.toContain("rapier");
  expect(result.deck).not.toContain("rapier");
  expect(result.diceSpent).toBe(1);
});

test("Teletransportación consume un dado de valor 3 o menos y conserva puntos de movimiento", async ({ page }) => {
  await startGame(page);
  await placeCurrentRoom(page, "room-04");
  const targetPosition = await page.evaluate(() => {
    const dungeon = window.FateweaverDev.getDungeon();
    const current = dungeon.getMovementState().position;
    const target = dungeon.cells.find(cell => cell.position !== current.position);
    target.card = window.FateweaverDungeon.rooms.find(room => room.id === "room-02");
    if (!target.revealed) dungeon.revealRemote(target.position);
    dungeon.beginMovement("green");
    window.FateweaverDev.renderDungeonView();
    return target.position;
  });
  await page.getByRole("button", { name: "Teletransportación" }).click();
  await page.getByRole("group", { name: "Dado (valor 3 o menos)" }).getByRole("button").nth(1).click();
  await page.getByLabel("Habitación de destino").selectOption(String(targetPosition));
  await page.getByRole("button", { name: "Teletransportarse" }).click();
  const result = await page.evaluate(() => ({
    position: window.FateweaverDev.getDungeon().getMovementState().position.position,
    movementPoints: window.FateweaverDev.getDungeon().getMovementState().movementPoints,
    exhausted: window.FateweaverDev.getTurn().dice.filter(d => d.status === "exhausted").length
  }));
  expect(result).toEqual({ position: targetPosition, movementPoints: 2, exhausted: 1 });
});

test("Fuente de curación aplica 3 HP con dado rojo de valor 4 o más y respeta el máximo", async ({ page }) => {
  await startGame(page);
  await placeCurrentRoom(page, "room-08");
  await page.evaluate(() => {
    const turn = window.FateweaverDev.getTurn();
    turn.character.hp = turn.character.maxHp - 2;
    turn.dice.find(d => d.color === "red").value = 4;
  });
  await page.getByRole("button", { name: "Fuente de curación" }).click();
  await page.getByRole("button", { name: "Fuerza · 4 · cura 3 HP" }).click();
  const result = await page.evaluate(() => ({
    hp: window.FateweaverDev.getTurn().character.hp,
    maxHp: window.FateweaverDev.getTurn().character.maxHp,
    red: window.FateweaverDev.getTurn().dice.find(d => d.color === "red").status
  }));
  expect(result.hp).toBe(result.maxHp);
  expect(result.red).toBe("exhausted");
});

test("Previsión revela una habitación adyacente sin entrar y consume un dado azul válido", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    window.FateweaverDev.getTurn().dice.filter(die => die.color === "blue").forEach(die => { die.value = 4; });
    window.FateweaverDev.renderDiceTurn();
  });
  const target = await page.evaluate(() => {
    const dungeon = window.FateweaverDev.getDungeon();
    const player = dungeon.getMovementState().position;
    const cell = dungeon.cells.find(candidate => !candidate.revealed &&
      dungeon.validOrientations(candidate.x, candidate.y, player.x, player.y).length);
    cell.card = window.FateweaverDungeon.rooms.find(room => room.id === "room-04");
    const dx=cell.x-player.x,dy=cell.y-player.y,side=dx===1?"E":dx===-1?"W":dy===1?"S":"N",opposite={N:"S",E:"W",S:"N",W:"E"}[side];
    cell.rotation=[0,90,180,270].find(rotation=>dungeon.openingsAt(cell.card,rotation).includes(opposite));
    window.FateweaverDev.renderDungeonView();
    return { position: cell.position, player: player.position };
  });
  await page.locator('#dungeon-grid [data-position="' + target.position + '"].discoverable').click();
  await page.getByRole("button", { name: "Previsión", exact: true }).click();
  await page.locator("#fateweaver-objective-die-dialog .die-choice-grid button").first().click();
  await page.getByRole("button", { name: "Elegir dado" }).click();
  const result = await page.evaluate(position => ({
    revealed: window.FateweaverDev.getDungeon().getPublicMap().find(c => c.position === position).revealed,
    player: window.FateweaverDev.getDungeon().getMovementState().position.position,
    blueExhausted: window.FateweaverDev.getTurn().dice.filter(d => d.color === "blue" && d.status === "exhausted").length
  }), target.position);
  expect(result).toEqual({ revealed: true, player: target.player, blueExhausted: 1 });
});

test("Previsión Lejana consume dos dados azules y revela una habitación no adyacente sin entrar", async ({ page }) => {
  await startGame(page);
  await placeCurrentRoom(page, "room-11");
  const target = await page.evaluate(() => {
    const dungeon = window.FateweaverDev.getDungeon();
    const player = dungeon.getMovementState().position;
    const cell = dungeon.cells.find(candidate => !candidate.revealed && Math.abs(candidate.x-player.x)+Math.abs(candidate.y-player.y)>1);
    cell.card = window.FateweaverDungeon.rooms.find(room => room.id === "room-04");
    return { position: cell.position, player: player.position };
  });
  await page.getByRole("button", { name: "Previsión Lejana" }).click();
  await page.getByRole("group", { name: "Primer dado azul" }).getByRole("button").first().click();
  await page.getByRole("group", { name: "Segundo dado azul" }).getByRole("button").nth(1).click();
  await page.getByLabel("Habitación oculta").selectOption(String(target.position));
  await page.getByRole("button", { name: "Revelar habitación lejana" }).click();
  const result = await page.evaluate(position => ({
    revealed: window.FateweaverDev.getDungeon().getPublicMap().find(c => c.position === position).revealed,
    player: window.FateweaverDev.getDungeon().getMovementState().position.position,
    blueExhausted: window.FateweaverDev.getTurn().dice.filter(d => d.color === "blue" && d.status === "exhausted").length
  }), target.position);
  expect(result).toEqual({ revealed: true, player: target.player, blueExhausted: 2 });
});

test("Convertidor de destino puede relanzar un dado inactivo, pagando 2 HP y activándolo", async ({ page }) => {
  await startGame(page);
  await placeCurrentRoom(page, "room-17");
  await page.evaluate(() => {
    const turn = window.FateweaverDev.getTurn();
    turn.character.hp = 5;
    turn.dice[0].status = "inactive";
    turn.dice[0].value = 2;
    window.FateweaverDev.renderDungeonView();
  });
  await page.getByRole("button", { name: "Convertidor de destino" }).click();
  await page.getByRole("group", { name: "Dado que deseas relanzar" }).getByRole("button").first().click();
  await page.getByRole("button", { name: "Pagar 2 HP y relanzar" }).click();
  const result = await page.evaluate(() => {
    const turn = window.FateweaverDev.getTurn();
    const die = turn.dice[0];
    return { hp: turn.character.hp, value: die.value, status: die.status };
  });
  expect(result.hp).toBe(3);
  expect(result.value).toBeGreaterThanOrEqual(1);
  expect(result.value).toBeLessThanOrEqual(6);
  expect(result.status).toBe("available");
});


test("Forzar destino paga 4 XP, equipa una de las dos ofertas y descarta la otra", async ({ page }) => {
  await startGame(page);
  await placeCurrentRoom(page, "room-19");
  await page.evaluate(() => {
    const character = window.FateweaverDev.getTurn().character;
    character.xp = 4;
    character.deck = ["rapier", "poison-dagger"];
    character.discard = [];
    window.FateweaverDev.renderDungeonView();
  });
  await page.getByRole("button", { name: "Forzar destino" }).click();
  await page.getByLabel("Pieza que deseas equipar").selectOption("rapier");
  await page.getByLabel("Ranura compatible").selectOption("primary");
  await page.getByRole("button", { name: "Equipar pieza elegida" }).click();
  const result = await page.evaluate(() => {
    const character = window.FateweaverDev.getTurn().character;
    return {
      xp: character.xp,
      primary: character.equipment.primary,
      secondary: character.equipment.secondary,
      deck: character.deck,
      discard: character.discard
    };
  });
  expect(result.xp).toBe(0);
  expect(result.primary).toBe("rapier");
  expect(result.secondary).toBe("light-shield");
  expect(result.deck).not.toContain("rapier");
  expect(result.deck).not.toContain("poison-dagger");
  expect(result.discard).toContain("light-sword");
  expect(result.discard).toContain("poison-dagger");
});

test("Forzar destino permite descartar las dos ofertas sin cambiar el equipo", async ({ page }) => {
  await startGame(page);
  await placeCurrentRoom(page, "room-19");
  await page.evaluate(() => {
    const character = window.FateweaverDev.getTurn().character;
    character.xp = 4;
    character.deck = ["rapier", "poison-dagger"];
    character.discard = [];
    window.FateweaverDev.renderDungeonView();
  });
  await page.getByRole("button", { name: "Forzar destino" }).click();
  await page.getByRole("button", { name: "Descartar ambas cartas" }).click();
  const result = await page.evaluate(() => {
    const character = window.FateweaverDev.getTurn().character;
    return {
      xp: character.xp,
      primary: character.equipment.primary,
      secondary: character.equipment.secondary,
      deck: character.deck,
      discard: character.discard
    };
  });
  expect(result).toEqual({
    xp: 0,
    primary: "light-sword",
    secondary: "light-shield",
    deck: [],
    discard: ["rapier", "poison-dagger"]
  });
});

test("Forzar destino is unavailable without 4 XP or at least two deck cards", async ({ page }) => {
  await startGame(page);
  await placeCurrentRoom(page, "room-19");
  await page.evaluate(() => {
    const character = window.FateweaverDev.getTurn().character;
    character.xp = 3;
    character.deck = ["rapier", "poison-dagger"];
    window.FateweaverDev.renderDungeonView();
  });
  await expect(page.getByRole("button", { name: "Forzar destino" })).toBeDisabled();
  await page.evaluate(() => {
    const character = window.FateweaverDev.getTurn().character;
    character.xp = 4;
    character.deck = ["rapier"];
    window.FateweaverDev.renderDungeonView();
  });
  await expect(page.getByRole("button", { name: "Forzar destino" })).toBeDisabled();
  const result = await page.evaluate(() => ({
    xp: window.FateweaverDev.getTurn().character.xp,
    deck: window.FateweaverDev.getTurn().character.deck
  }));
  expect(result).toEqual({ xp: 4, deck: ["rapier"] });
});

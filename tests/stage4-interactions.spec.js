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
    if (!cell.revealed) dungeon.revealRemote(cell.position, 0);
    dungeon.teleportTo(cell.position);
    dev.getTurn().phase = "actions";
    dev.renderDungeonView();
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
  await page.getByLabel("Dado para Buscar").selectOption({ index: 1 });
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
    if (!target.revealed) dungeon.revealRemote(target.position, 0);
    dungeon.beginMovement("green");
    window.FateweaverDev.renderDungeonView();
    return target.position;
  });
  await page.getByRole("button", { name: "Teletransportación" }).click();
  await page.getByLabel("Dado (valor 3 o menos)").selectOption({ index: 1 });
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
  await placeCurrentRoom(page, "room-04");
  const target = await page.evaluate(() => {
    const dungeon = window.FateweaverDev.getDungeon();
    const player = dungeon.getMovementState().position;
    const cell = dungeon.cells.find(candidate => !candidate.revealed &&
      dungeon.validOrientations(candidate.x, candidate.y, player.x, player.y).length);
    cell.card = window.FateweaverDungeon.rooms.find(room => room.id === "room-04");
    return { position: cell.position, rotation: dungeon.validOrientations(cell.x, cell.y, player.x, player.y)[0], player: player.position };
  });
  await page.getByRole("button", { name: "Previsión", exact: true }).click();
  await page.getByLabel("Dado azul (valor 4 o más)").selectOption({ index: 1 });
  await page.getByLabel("Habitación oculta").selectOption(String(target.position));
  await page.locator("#dungeon-interaction-controls").getByLabel("Orientación").selectOption(String(target.rotation));
  await page.getByRole("button", { name: "Revelar habitación" }).click();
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
  await page.getByLabel("Primer dado azul").selectOption({ index: 1 });
  await page.getByLabel("Segundo dado azul").selectOption({ index: 2 });
  await page.getByLabel("Habitación oculta").selectOption(String(target.position));
  await page.locator("#dungeon-interaction-controls").getByLabel("Orientación").selectOption("180");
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
  await page.getByLabel("Dado que deseas relanzar").selectOption({ index: 1 });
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

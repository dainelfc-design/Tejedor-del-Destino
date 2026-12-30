import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const gameFile = pathToFileURL(resolve(process.cwd(), "prototype/fateweaver.html")).href;

test("Stage 3 exposes a dungeon domain service and a canonical room catalog", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    return {
      hasDungeon: Boolean(dev.Dungeon),
      roomCount: Object.keys(dev.Catalogs.rooms || {}).length
    };
  });
  expect(result).toEqual({ hasDungeon: true, roomCount: 20 });
});

test("room catalog preserves the confirmed entrance and interaction distribution", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const rooms = Object.values(window.FateweaverDev.Catalogs.rooms);
    const entranceCounts = {};
    const interactionCounts = { trap: 0, enemy: 0, interaction: 0 };
    const interactionByEntrance = {};
    for (const room of rooms) {
      const key = [...room.entries].sort().join("+");
      entranceCounts[key] = (entranceCounts[key] || 0) + 1;
      interactionCounts[room.type]++;
      interactionByEntrance[key] ||= { trap: 0, enemy: 0, interaction: 0 };
      interactionByEntrance[key][room.type]++;
    }
    return { entranceCounts, interactionCounts, interactionByEntrance };
  });
  expect(result.entranceCounts).toEqual({
    "east+south": 2,
    "east+north+west": 5,
    "east+north+south": 5,
    "east+north+south+west": 6,
    "south+west": 2
  });
  expect(result.interactionCounts).toEqual({ trap: 6, enemy: 6, interaction: 8 });
  expect(result.interactionByEntrance).toEqual({
    "east+south": { trap: 1, enemy: 0, interaction: 1 },
    "south+west": { trap: 0, enemy: 1, interaction: 1 },
    "east+north+west": { trap: 2, enemy: 1, interaction: 2 },
    "east+north+south": { trap: 1, enemy: 2, interaction: 2 },
    "east+north+south+west": { trap: 2, enemy: 2, interaction: 2 }
  });
});

test("spiral positions match the exact 4 by 4 layout from the master rules", async ({ page }) => {
  await page.goto(gameFile);
  const positions = await page.evaluate(() => window.FateweaverDev.Dungeon.spiralPositions());
  expect(positions).toEqual([
    { index: 1, x: 1, y: 1 }, { index: 2, x: 2, y: 1 },
    { index: 3, x: 2, y: 2 }, { index: 4, x: 1, y: 2 },
    { index: 5, x: 0, y: 2 }, { index: 6, x: 0, y: 1 },
    { index: 7, x: 0, y: 0 }, { index: 8, x: 1, y: 0 },
    { index: 9, x: 2, y: 0 }, { index: 10, x: 3, y: 0 },
    { index: 11, x: 3, y: 1 }, { index: 12, x: 3, y: 2 },
    { index: 13, x: 3, y: 3 }, { index: 14, x: 2, y: 3 },
    { index: 15, x: 1, y: 3 }, { index: 16, x: 0, y: 3 }
  ]);
});

test("dungeon generation creates 16 unique positions and keeps all non-Judge rooms hidden", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const values = Array.from({ length: 128 }, (_, i) => ((i * 37) % 127) / 127);
    let cursor = 0;
    dev.Random.setProvider(() => values[cursor++ % values.length]);
    const generated = dev.Dungeon.generate();
    dev.Random.useDefault();
    if (!generated.ok) return { ok: false, error: generated.error };
    const map = generated.value;
    const judge = map.rooms.find(room => room.kind === "judge");
    return {
      ok: true,
      count: map.rooms.length,
      positions: new Set(map.rooms.map(room => room.position)).size,
      judgeCount: map.rooms.filter(room => room.kind === "judge").length,
      judgeRevealed: judge?.revealed,
      hiddenNonJudge: map.rooms.filter(room => room.kind !== "judge").every(room => !room.revealed),
      normalCount: map.rooms.filter(room => room.kind === "normal").length,
      objectiveCount: map.rooms.filter(room => room.kind === "objective").length
    };
  });
  expect(result).toEqual({
    ok: true, count: 16, positions: 16, judgeCount: 1,
    judgeRevealed: true, hiddenNonJudge: true, normalCount: 13, objectiveCount: 2
  });
});

test("generation places Judge at each of the four possible first-pile positions", async ({ page }) => {
  await page.goto(gameFile);
  const positions = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const results = new Set();
    for (let seed = 0; seed < 400; seed++) {
      let cursor = 0;
      dev.Random.setProvider(() => ((seed * 53 + cursor++ * 29) % 401) / 401);
      const generated = dev.Dungeon.generate();
      if (generated.ok) {
        const judge = generated.value.rooms.find(room => room.kind === "judge");
        results.add(judge.position);
      }
    }
    dev.Random.useDefault();
    return [...results].sort((a, b) => a - b);
  });
  expect(positions).toEqual([1, 2, 3, 4]);
});

test("objectives are confined to their documented pile ranges", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    let cursor = 0;
    dev.Random.setProvider(() => ((cursor++ * 71) % 997) / 997);
    const generated = dev.Dungeon.generate();
    dev.Random.useDefault();
    if (!generated.ok) return null;
    const rooms = generated.value.rooms;
    const objectiveI = rooms.find(room => room.objectiveStage === 1);
    const objectiveII = rooms.find(room => room.objectiveStage === 2);
    return {
      objectiveI: objectiveI?.position,
      objectiveII: objectiveII?.position,
      judge: rooms.find(room => room.kind === "judge")?.position
    };
  });
  expect(result).not.toBeNull();
  expect(result.objectiveI).toBeGreaterThanOrEqual(5);
  expect(result.objectiveI).toBeLessThanOrEqual(10);
  expect(result.objectiveII).toBeGreaterThanOrEqual(11);
  expect(result.objectiveII).toBeLessThanOrEqual(16);
  expect(result.judge).toBeGreaterThanOrEqual(1);
  expect(result.judge).toBeLessThanOrEqual(4);
});

test("room orientation can only be original or rotated 180 degrees and must connect the arrival side", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const rooms = Object.values(dev.Catalogs.rooms);
    const allSides = ["north", "east", "south", "west"];
    return rooms.every(room => allSides.every(side => {
      const orientation = dev.Dungeon.orientationForEntry(room.id, side);
      if (!orientation.ok || ![0, 180].includes(orientation.value.rotation)) return false;
      return orientation.value.entries.includes(side);
    }));
  });
  expect(result).toBe(true);
});


test("movement starts by spending one available die and grants points by die color", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const { Dungeon, Dice, Character } = window.FateweaverDev;
    const character = Character.create("human").value;
    const turn = Dice.createTurn(character);
    turn.phase = "actions";
    turn.dice.forEach((die, index) => { die.status = "available"; die.value = index + 1; });
    const map = { rooms: [], playerPosition: 1 };
    const red = Dungeon.startMovement(map, turn, turn.dice.find(d => d.color === "red").id);
    const greenDie = turn.dice.find(d => d.color === "green");
    const green = Dungeon.startMovement(map, turn, greenDie.id);
    return {
      red: red.ok ? red.value.pointsRemaining : red.error.code,
      green: green.ok ? green.value.pointsRemaining : green.error.code,
      redSpent: turn.dice.find(d => d.color === "red").status,
      greenSpent: greenDie.status
    };
  });
  expect(result).toEqual({ red: 1, green: 2, redSpent: "exhausted", greenSpent: "exhausted" });
});

test("movement rejects unavailable dice, invalid phases, and non-adjacent destinations without mutation", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const { Dungeon, Dice, Character } = window.FateweaverDev;
    const character = Character.create("human").value;
    const turn = Dice.createTurn(character);
    const map = { rooms: [{ position: 1, x: 1, y: 1, entries: ["east","south","west","north"], rotation: 0 }, { position: 16, x: 3, y: 3, entries: ["east","south","west","north"], rotation: 0 }], playerPosition: 1 };
    const die = turn.dice[0];
    const wrongPhase = Dungeon.startMovement(map, turn, die.id);
    turn.phase = "actions";
    die.status = "inactive";
    const unavailable = Dungeon.startMovement(map, turn, die.id);
    die.status = "available";
    const started = Dungeon.startMovement(map, turn, die.id);
    const before = JSON.stringify({ map, movement: started.value });
    const nonAdjacent = Dungeon.move(map, started.value, 16);
    return { wrongPhase: wrongPhase.error.code, unavailable: unavailable.error.code, nonAdjacent: nonAdjacent.error.code, unchanged: before === JSON.stringify({ map, movement: started.value }) };
  });
  expect(result).toEqual({ wrongPhase: "INVALID_PHASE", unavailable: "DICE_UNAVAILABLE", nonAdjacent: "NOT_ADJACENT", unchanged: true });
});

test("movement only crosses connected doors and reveals a hidden room after orientation confirmation", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const { Dungeon, Dice, Character } = window.FateweaverDev;
    const character = Character.create("human").value;
    const turn = Dice.createTurn(character);
    turn.phase = "actions";
    turn.dice.forEach(d => d.status = "available");
    const source = { position: 1, x: 1, y: 1, entries: ["east"], rotation: 0, revealed: true };
    const target = { position: 2, x: 2, y: 1, catalogId: "room-01", entries: ["north","east"], rotation: 0, revealed: false };
    const map = { rooms: [source, target], playerPosition: 1 };
    const movement = Dungeon.startMovement(map, turn, turn.dice[0].id).value;
    const preview = Dungeon.move(map, movement, 2);
    const confirmed = Dungeon.move(map, movement, 2, 180);
    const duringAnimationPosition = map.playerPosition;
    const completed = Dungeon.completeMove(map, movement);
    return {
      preview: preview.ok ? preview.value.requiresOrientation : preview.error.code,
      confirmed: confirmed.ok,
      revealed: target.revealed,
      rotation: target.rotation,
      duringAnimationPosition,
      completed: completed.ok,
      position: map.playerPosition,
      pointsRemaining: movement.pointsRemaining
    };
  });
  expect(result).toEqual({ preview: true, confirmed: true, revealed: true, rotation: 180, duringAnimationPosition: 1, completed: true, position: 2, pointsRemaining: 0 });
});

test("movement preserves remaining points when entering a revealed connected room", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const { Dungeon, Dice, Character } = window.FateweaverDev;
    const character = Character.create("human").value;
    const turn = Dice.createTurn(character);
    turn.phase = "actions";
    turn.dice.forEach(d => d.status = "available");
    const map = { playerPosition: 1, rooms: [
      { position: 1, x: 1, y: 1, entries: ["east","west"], rotation: 0, revealed: true },
      { position: 2, x: 2, y: 1, entries: ["east","west"], rotation: 0, revealed: true },
      { position: 3, x: 3, y: 1, entries: ["east","west"], rotation: 0, revealed: true }
    ] };
    const movement = Dungeon.startMovement(map, turn, turn.dice.find(d => d.color === "green").id).value;
    const first = Dungeon.move(map, movement, 2);
    const firstCompleted = Dungeon.completeMove(map, movement);
    const second = Dungeon.move(map, movement, 3);
    const secondCompleted = Dungeon.completeMove(map, movement);
    return { first: first.ok, firstCompleted: firstCompleted.ok, second: second.ok, secondCompleted: secondCompleted.ok, position: map.playerPosition, remaining: movement.pointsRemaining };
  });
  expect(result).toEqual({ first: true, firstCompleted: true, second: true, secondCompleted: true, position: 3, remaining: 0 });
});

test("green movement bonus is disabled by Peto del Guerrero and Armadura de Escamas", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const { Dungeon, Dice, Character } = window.FateweaverDev;
    function points(armor) {
      const character = Character.create("human").value;
      character.equipment.armor = armor;
      const turn = Dice.createTurn(character);
      turn.phase = "actions";
      const die = turn.dice.find(d => d.color === "green");
      die.status = "available";
      return Dungeon.startMovement({ rooms: [], playerPosition: 1 }, turn, die.id).value.pointsRemaining;
    }
    return { light: points("light-armor"), warrior: points("warrior-chest"), scale: points("scale-armor") };
  });
  expect(result).toEqual({ light: 2, warrior: 1, scale: 1 });
});


test("movement keeps logical position unchanged until the pawn animation completes", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const { Dungeon, Dice, Character } = window.FateweaverDev;
    const character = Character.create("human").value;
    const turn = Dice.createTurn(character);
    turn.phase = "actions";
    turn.dice.forEach(d => d.status = "available");
    const map = { playerPosition: 1, rooms: [
      { position: 1, x: 1, y: 1, entries: ["east"], rotation: 0, revealed: true },
      { position: 2, x: 2, y: 1, catalogId: "room-01", entries: ["north","east"], rotation: 0, revealed: false }
    ] };
    const movement = Dungeon.startMovement(map, turn, turn.dice[0].id).value;
    const preview = Dungeon.move(map, movement, 2);
    Dungeon.move(map, movement, 2, 180);
    const during = {
      position: map.playerPosition,
      revealed: map.rooms[1].revealed,
      pendingPosition: movement.pendingPosition,
      pointsRemaining: movement.pointsRemaining,
      active: movement.active,
      completeMoveExists: typeof Dungeon.completeMove === "function"
    };
    const completed = Dungeon.completeMove ? Dungeon.completeMove(map, movement) : null;
    return { previewRequiresOrientation: preview.ok && preview.value.requiresOrientation, during,
      completed: completed?.ok ?? false, finalPosition: map.playerPosition,
      finalPoints: movement.pointsRemaining, finalActive: movement.active };
  });
  expect(result).toEqual({
    previewRequiresOrientation: true,
    during: { position: 1, revealed: true, pendingPosition: 2, pointsRemaining: 1, active: true, completeMoveExists: true },
    completed: true, finalPosition: 2, finalPoints: 0, finalActive: false
  });
});

test("generation follows the three documented piles without duplicating normal rooms", async ({ page }) => {
  await page.goto(gameFile);
  const results = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const snapshots = [];
    for (let seed = 1; seed <= 40; seed++) {
      let cursor = 0;
      dev.Random.setProvider(() => ((seed * 97 + cursor++ * 43) % 997) / 997);
      const generated = dev.Dungeon.generate();
      if (!generated.ok) { snapshots.push({ ok: false }); continue; }
      const rooms = generated.value.rooms;
      const normal = rooms.filter(room => room.kind === "normal");
      snapshots.push({
        ok: true, total: rooms.length, normal: normal.length,
        uniqueNormalIds: new Set(normal.map(room => room.catalogId)).size,
        judgePositions: rooms.filter(room => room.kind === "judge").map(room => room.position),
        objective1Positions: rooms.filter(room => room.kind === "objective" && room.objectiveStage === 1).map(room => room.position),
        objective2Positions: rooms.filter(room => room.kind === "objective" && room.objectiveStage === 2).map(room => room.position),
        topPileNormalCount: rooms.slice(0, 4).filter(room => room.kind === "normal").length,
        middlePileNormalCount: rooms.slice(4, 10).filter(room => room.kind === "normal").length,
        bottomPileNormalCount: rooms.slice(10, 16).filter(room => room.kind === "normal").length,
        revealedCount: rooms.filter(room => room.revealed).length
      });
    }
    dev.Random.useDefault();
    return snapshots;
  });
  expect(results).toHaveLength(40);
  for (const result of results) {
    expect(result).toMatchObject({ ok: true, total: 16, normal: 13, uniqueNormalIds: 13,
      topPileNormalCount: 3, middlePileNormalCount: 5, bottomPileNormalCount: 5, revealedCount: 1 });
    expect(result.judgePositions[0]).toBeGreaterThanOrEqual(1);
    expect(result.judgePositions[0]).toBeLessThanOrEqual(4);
    expect(result.objective1Positions[0]).toBeGreaterThanOrEqual(5);
    expect(result.objective1Positions[0]).toBeLessThanOrEqual(10);
    expect(result.objective2Positions[0]).toBeGreaterThanOrEqual(11);
    expect(result.objective2Positions[0]).toBeLessThanOrEqual(16);
  }
});

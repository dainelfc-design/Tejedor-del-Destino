import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const gameFile = pathToFileURL(resolve(process.cwd(), "prototype/fateweaver.html")).href;

test("Stage 3 exposes the room catalog and generation service", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => ({
    engine: Boolean(window.FateweaverDev.Dungeon),
    roomCount: window.FateweaverDungeon.rooms.length,
    spiralCount: window.FateweaverDungeon.spiral.length
  }));
  expect(result).toEqual({ engine: true, roomCount: 20, spiralCount: 16 });
});

test("room catalog preserves the room-level opening configurations", async ({ page }) => {
  await page.goto(gameFile);
  const distribution = await page.evaluate(() => {
    const counts = {};
    for (const room of window.FateweaverDungeon.rooms) {
      const key = room.openings.slice().sort().join("+");
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  });
  // These counts follow the individual room entries in section 5.4.
  // Section 5.1 currently publishes a conflicting aggregate distribution.
  expect(distribution).toEqual({
    "E+S": 2,
    "E+N+W": 6,
    "E+N+S": 3,
    "E+N+S+W": 6,
    "S+W": 3
  });
});

test("room catalog preserves the exact interaction distribution", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const counts = { trap: 0, enemy: 0, interaction: 0 };
    for (const room of window.FateweaverDungeon.rooms) counts[room.kind]++;
    return counts;
  });
  expect(result).toEqual({ trap: 6, enemy: 6, interaction: 8 });
});

test("generation creates exactly sixteen cards with thirteen unique normal rooms", async ({ page }) => {
  await page.goto(gameFile);
  const summary = await page.evaluate(() => {
    const dungeon = window.FateweaverDev.Dungeon.create();
    const cards = dungeon.cells.map(cell => cell.card);
    return {
      total: cards.length,
      normal: cards.filter(card => card.id.startsWith("room-")).length,
      unique: new Set(cards.map(card => card.id)).size,
      judges: cards.filter(card => card.id === "judge-room").length,
      objective1: cards.filter(card => card.id === "objective-1").length,
      objective2: cards.filter(card => card.id === "objective-2").length,
      catalog: window.FateweaverDungeon.rooms.length
    };
  });
  expect(summary).toEqual({ total: 16, normal: 13, unique: 16, judges: 1, objective1: 1, objective2: 1, catalog: 20 });
});

test("judge and objectives are restricted to their correct pile positions", async ({ page }) => {
  await page.goto(gameFile);
  const positions = await page.evaluate(() => {
    const results = [];
    for (let seed = 0; seed < 80; seed++) {
      let state = seed + 1;
      window.FateweaverDev.Random.setProvider(() => {
        state = (state * 48271) % 2147483647;
        return state / 2147483647;
      });
      const dungeon = window.FateweaverDev.Dungeon.create();
      const indexOf = id => dungeon.cells.findIndex(cell => cell.card.id === id) + 1;
      results.push({
        judge: indexOf("judge-room"),
        objective1: indexOf("objective-1"),
        objective2: indexOf("objective-2")
      });
    }
    window.FateweaverDev.Random.useDefault();
    return results;
  });
  for (const result of positions) {
    expect(result.judge).toBeGreaterThanOrEqual(1);
    expect(result.judge).toBeLessThanOrEqual(4);
    expect(result.objective1).toBeGreaterThanOrEqual(5);
    expect(result.objective1).toBeLessThanOrEqual(10);
    expect(result.objective2).toBeGreaterThanOrEqual(11);
    expect(result.objective2).toBeLessThanOrEqual(16);
  }
});

test("the fixed spiral maps all sixteen positions to the specified 4x4 coordinates", async ({ page }) => {
  await page.goto(gameFile);
  const coordinates = await page.evaluate(() => window.FateweaverDungeon.spiral.map(({ position, x, y }) => [position, x, y]));
  expect(coordinates).toEqual([
    [1,1,1],[2,2,1],[3,2,2],[4,1,2],
    [5,0,2],[6,0,1],[7,0,0],[8,1,0],
    [9,2,0],[10,3,0],[11,3,1],[12,3,2],
    [13,3,3],[14,2,3],[15,1,3],[16,0,3]
  ]);
});

test("only the judge room is revealed at generation and hidden identities are not projected", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dungeon = window.FateweaverDev.Dungeon.create();
    const visible = dungeon.getPublicMap();
    return {
      revealedCount: visible.filter(cell => cell.revealed).length,
      revealedCard: visible.find(cell => cell.revealed)?.card,
      hiddenHaveCard: visible.filter(cell => !cell.revealed).some(cell => Object.hasOwn(cell, "card")),
      startMatchesJudge: dungeon.cells.find(cell => cell.x === dungeon.start.x && cell.y === dungeon.start.y)?.card.id === "judge-room"
    };
  });
  expect(result.revealedCount).toBe(1);
  expect(result.revealedCard).toEqual({ id: "judge-room", name: "Sala del Juez", kind: "judge" });
  expect(result.hiddenHaveCard).toBe(false);
  expect(result.startMatchesJudge).toBe(true);
});


test("the judge and both objective rooms have four openings and their canonical names", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dungeon = window.FateweaverDev.Dungeon.create();
    return ["judge-room","objective-1","objective-2"].map(id => {
      const card = dungeon.cells.find(cell => cell.card.id === id).card;
      return { id: card.id, name: card.name, openings: [...card.openings].sort() };
    });
  });
  expect(result).toEqual([
    { id: "judge-room", name: "Sala del Juez", openings: ["E","N","S","W"] },
    { id: "objective-1", name: "Sala de los Presagios", openings: ["E","N","S","W"] },
    { id: "objective-2", name: "Sala de Adivinación", openings: ["E","N","S","W"] }
  ]);
});

test("the three piles retain their prescribed composition and order", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dungeon = window.FateweaverDev.Dungeon.create();
    return {
      top: dungeon.piles.top.length,
      middle: dungeon.piles.middle.length,
      lower: dungeon.piles.lower.length,
      topJudge: dungeon.piles.top.includes("judge-room"),
      middleObjective: dungeon.piles.middle.includes("objective-1"),
      lowerObjective: dungeon.piles.lower.includes("objective-2"),
      topNormal: dungeon.piles.top.filter(id => id.startsWith("room-")).length,
      middleNormal: dungeon.piles.middle.filter(id => id.startsWith("room-")).length,
      lowerNormal: dungeon.piles.lower.filter(id => id.startsWith("room-")).length
    };
  });
  expect(result).toEqual({
    top:4,middle:6,lower:6,
    topJudge:true,middleObjective:true,lowerObjective:true,
    topNormal:3,middleNormal:5,lowerNormal:5
  });
});

test("the generator rejects an invalid random provider result", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    window.FateweaverDev.Random.setProvider(() => 1);
    let message = "";
    try { window.FateweaverDev.Dungeon.create(); } catch (error) { message = error.message; }
    window.FateweaverDev.Random.useDefault();
    return message;
  });
  expect(result).toContain("entre 0 y 1");
});

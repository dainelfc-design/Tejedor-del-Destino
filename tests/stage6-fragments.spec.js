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

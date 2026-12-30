import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const gameFile = pathToFileURL(resolve(process.cwd(), "prototype/fateweaver.html")).href;

async function openGame(page) {
  await page.goto(gameFile);
  return page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("human").value;
    character.equipment = { primary: "light-sword", secondary: "light-shield", armor: "light-armor", accessories: [] };
    return { hasDice: Boolean(dev.Dice), hasTurn: Boolean(dev.Turn) };
  });
}

test("Stage 2 exposes independent dice and turn domain services", async ({ page }) => {
  const available = await openGame(page);
  expect(available).toEqual({ hasDice: true, hasTurn: true });
});

test("dice pool uses the selected race distribution and set bonuses", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("dwarf").value;
    character.equipment = { primary: "warrior-axe", secondary: "warrior-shield", armor: "warrior-chest", accessories: [] };
    return dev.Dice.createTurn(character).dice.map(die => die.color);
  });
  expect(result).toHaveLength(6);
  expect(result.filter(color => color === "red")).toHaveLength(3);
  expect(result.filter(color => color === "green")).toHaveLength(2);
  expect(result.filter(color => color === "blue")).toHaveLength(1);
});

test("initial roll and two selective rerolls preserve unselected dice", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("human").value;
    const state = dev.Dice.createTurn(character);
    const values = [1, 2, 3, 4, 5, 6, 1, 2, 3, 4, 5, 6];
    let index = 0;
    dev.Random.setProvider(() => (values[index++] - 1) / 6);
    dev.Dice.rollInitial(state);
    const before = state.dice.map(d => d.value);
    dev.Dice.reroll(state, [state.dice[0].id]);
    const afterFirst = state.dice.map(d => d.value);
    dev.Dice.reroll(state, [state.dice[1].id]);
    const afterSecond = state.dice.map(d => d.value);
    const third = dev.Dice.reroll(state, [state.dice[2].id]);
    dev.Random.useDefault();
    return { before, afterFirst, afterSecond, thirdOk: third.ok, remaining: state.rerollsRemaining };
  });
  expect(result.before).toEqual([1, 2, 3, 4, 5]);
  expect(result.afterFirst).toEqual([6, 2, 3, 4, 5]);
  expect(result.afterSecond).toEqual([6, 1, 3, 4, 5]);
  expect(result.thirdOk).toBe(false);
  expect(result.remaining).toBe(0);
});

test("combination discovery returns exact candidate dice without reserving them", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("human").value;
    const state = dev.Dice.createTurn(character);
    state.dice.forEach((die, index) => { die.value = [2, 2, 3, 4, 5][index]; });
    dev.Dice.finishRerolls(state);
    const candidates = dev.Dice.findCombinations(state);
    return {
      pair: candidates.some(c => c.type === "pair" && c.diceIds.length === 2),
      straight3: candidates.some(c => c.type === "straight3" && c.diceIds.length === 3),
      unassigned: state.dice.every(d => d.status === "unassigned")
    };
  });
  expect(result).toEqual({ pair: true, straight3: true, unassigned: true });
});

test("confirmed combinations cannot share dice and only their dice become available", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const state = dev.Dice.createTurn(dev.Character.create("human").value);
    [4, 4, 4, 2, 2].forEach((value, i) => { state.dice[i].value = value; });
    dev.Dice.finishRerolls(state);
    const triple = dev.Dice.confirmCombination(state, { type: "triple", diceIds: state.dice.slice(0, 3).map(d => d.id) });
    const overlap = dev.Dice.confirmCombination(state, { type: "pair", diceIds: [state.dice[0].id, state.dice[3].id] });
    const pair = dev.Dice.confirmCombination(state, { type: "pair", diceIds: state.dice.slice(3, 5).map(d => d.id) });
    dev.Dice.finishCombinations(state);
    return {
      tripleOk: triple.ok,
      overlapOk: overlap.ok,
      pairOk: pair.ok,
      available: state.dice.filter(d => d.status === "available").length,
      outside: state.dice.filter(d => d.status === "unassigned").length
    };
  });
  expect(result).toEqual({ tripleOk: true, overlapOk: false, pairOk: true, available: 5, outside: 0 });
});

test("dice can be spent only once and spent dice become exhausted", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const state = dev.Dice.createTurn(dev.Character.create("human").value);
    [1, 1, 2, 3, 4].forEach((value, i) => { state.dice[i].value = value; });
    dev.Dice.finishRerolls(state);
    dev.Dice.confirmCombination(state, { type: "pair", diceIds: state.dice.slice(0, 2).map(d => d.id) });
    dev.Dice.finishCombinations(state);
    const first = dev.Dice.spend(state, [state.dice[0].id]);
    const second = dev.Dice.spend(state, [state.dice[0].id]);
    return { firstOk: first.ok, secondOk: second.ok, status: state.dice[0].status };
  });
  expect(result).toEqual({ firstOk: true, secondOk: false, status: "exhausted" });
});

test("turn ending with available dice requires confirmation; cancel preserves state", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const state = dev.Dice.createTurn(dev.Character.create("human").value);
    [1, 1, 2, 3, 4].forEach((value, i) => { state.dice[i].value = value; });
    dev.Dice.finishRerolls(state);
    dev.Dice.confirmCombination(state, { type: "pair", diceIds: state.dice.slice(0, 2).map(d => d.id) });
    dev.Dice.finishCombinations(state);
    const request = dev.Turn.requestEnd(state, "voluntary");
    const cancelled = dev.Turn.resolveEnd(state, false);
    const stillAvailable = state.dice.filter(d => d.status === "available").length;
    const requestAgain = dev.Turn.requestEnd(state, "voluntary");
    const confirmed = dev.Turn.resolveEnd(state, true);
    return { requiresConfirmation: request.confirmationRequired, cancelled: cancelled.ok, stillAvailable, confirmed: confirmed.ok, phase: state.phase };
  });
  expect(result).toEqual({ requiresConfirmation: true, cancelled: true, stillAvailable: 2, confirmed: true, phase: "ended" });
});

test("collapse ends the turn immediately without confirmation", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const state = dev.Dice.createTurn(dev.Character.create("human").value);
    const outcome = dev.Turn.requestEnd(state, "collapse");
    return { ok: outcome.ok, confirmationRequired: outcome.confirmationRequired, phase: state.phase };
  });
  expect(result).toEqual({ ok: true, confirmationRequired: false, phase: "ended" });
});


import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const gameFile = pathToFileURL(resolve(process.cwd(), "prototype/fateweaver.html")).href;

async function loadGame(page) {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
}

test("track exposes the exact event sequence for all 18 turns", async ({ page }) => {
  await loadGame(page);
  const sequence = await page.evaluate(() => Array.from({ length: 18 }, (_, index) => {
    const info = window.FateweaverDev.Track.turnInfo(index + 1);
    return [info.turn, info.event, info.objectiveCheck, info.strengthening];
  }));
  expect(sequence).toEqual([
    [1, "none", null, 0],
    [2, "generation", null, 0],
    [3, "none", null, 0],
    [4, "activation", null, 0],
    [5, "none", null, 0],
    [6, "strengthening-1", null, 1],
    [7, "none", 1, 1],
    [8, "generation", null, 1],
    [9, "none", null, 1],
    [10, "activation", null, 1],
    [11, "none", null, 1],
    [12, "strengthening-2", null, 2],
    [13, "judge-generation", 2, 2],
    [14, "generation", null, 2],
    [15, "strengthening-3", null, 3],
    [16, "activation", null, 3],
    [17, "generation", null, 3],
    [18, "activation", null, 3]
  ]);
});

test("track advances one turn at a time and stops after turn 18", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState();
    const turns = [state.currentTurn];
    for (let index = 0; index < 17; index++) {
      const next = track.advance(state);
      if (!next.ok) throw new Error(next.error.message);
      turns.push(state.currentTurn);
    }
    return { turns, last: track.advance(state) };
  });
  expect(result.turns).toEqual(Array.from({ length: 18 }, (_, index) => index + 1));
  expect(result.last.ok).toBe(false);
  expect(result.last.error.code).toBe("TRACK_COMPLETE");
});

test("strengthening is a single active tier and changes correctly when the marker rewinds", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState();
    state.currentTurn = 5;
    const before = track.normalEnemyBonus(state);
    state.currentTurn = 6;
    const first = track.normalEnemyBonus(state);
    state.currentTurn = 12;
    const second = track.normalEnemyBonus(state);
    state.currentTurn = 15;
    const third = track.normalEnemyBonus(state);
    track.rewind(state);
    const afterRewind = track.normalEnemyBonus(state);
    return { before, first, second, third, afterRewind, current: state.currentTurn };
  });
  expect(result.before).toEqual({ defense: 0, counterattack: 0, strengthening: 0 });
  expect(result.first).toEqual({ defense: 1, counterattack: 1, strengthening: 1 });
  expect(result.second).toEqual({ defense: 1, counterattack: 1, strengthening: 2 });
  expect(result.third).toEqual({ defense: 1, counterattack: 1, strengthening: 3 });
  expect(result.afterRewind).toEqual({ defense: 1, counterattack: 1, strengthening: 2 });
  expect(result.current).toBe(14);
});

test("rewinding repeats track events but preserves objective checks and the unique Judge summon", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState();
    state.currentTurn = 7;
    const failed = track.resolveObjectiveCheck(state, 1, false);
    state.currentTurn = 13;
    const succeeded = track.resolveObjectiveCheck(state, 2, true);
    const summoned = track.summonJudge(state);
    const rewind = track.rewind(state);
    const repeatedFirstCheck = track.resolveObjectiveCheck(state, 1, true);
    const repeatedSummon = track.summonJudge(state);
    return {
      failed: failed.value,
      succeeded: succeeded.value,
      summoned: summoned.value,
      rewind: rewind.value,
      repeatedFirstCheck: repeatedFirstCheck.value,
      repeatedSummon: repeatedSummon.value,
      state
    };
  });
  expect(result.failed.penaltyApplied).toBe(true);
  expect(result.succeeded.penaltyApplied).toBe(false);
  expect(result.summoned.alreadySummoned).toBe(false);
  expect(result.rewind.turn).toBe(12);
  expect(result.repeatedFirstCheck.alreadyResolved).toBe(true);
  expect(result.repeatedFirstCheck.completed).toBe(false);
  expect(result.repeatedSummon.alreadySummoned).toBe(true);
  expect(result.state.objectiveChecks).toEqual({ 1: false, 2: true });
  expect(result.state.judgeSummoned).toBe(true);
  expect(result.state.judgePenaltyCount).toBe(1);
});

test("turn preparation uses the shared track event model and blocks the initial roll until resolved", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.getTurn().character;
    const turnTwo = dev.Turn.start(character, { turnNumber: 2 }).value;
    const turnSeven = dev.Turn.start(character, { turnNumber: 7 }).value;
    const turnOne = dev.Turn.start(character, { turnNumber: 1 }).value;
    return {
      turnTwo: turnTwo.preparation,
      turnSeven: turnSeven.preparation,
      turnOne: turnOne.preparation,
      blocked: dev.Turn.completePreparation(turnTwo).error?.code
    };
  });
  expect(result.turnTwo.event).toBe("generation");
  expect(result.turnTwo.externalPending).toBe(true);
  expect(result.turnSeven.objectiveCheck).toBe(true);
  expect(result.turnSeven.objectiveStageCheck).toBe(1);
  expect(result.turnOne.event).toBe("none");
  expect(result.turnOne.externalPending).toBe(false);
  expect(result.blocked).toBe("PREPARATION_EVENT_PENDING");
});

test("a new game starts with a clean persistent track at turn one", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const state = dev.getTrackState();
    dev.show("objectives");
    return {
      currentTurn: state.currentTurn,
      judgeSummoned: state.judgeSummoned,
      objectiveChecks: state.objectiveChecks,
      currentCell: document.querySelector('#objective-track [data-turn="1"]')?.getAttribute("aria-current")
    };
  });
  expect(result.currentTurn).toBe(1);
  expect(result.judgeSummoned).toBe(false);
  expect(result.objectiveChecks).toEqual({ 1: null, 2: null });
  expect(result.currentCell).toBe("step");
});

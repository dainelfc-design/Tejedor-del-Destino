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

test("Met Atron keeps its confirmed base profile and ignores normal enemy strengthening", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.currentTurn = 15;
    track.judgePenaltyCount = 0;
    const judgeBase = dev.enemyDefinitionForTrack("met-atron");
    const normal = dev.enemyDefinitionForTrack(dev.EnemyCatalog[0].id);
    track.judgePenaltyCount = 2;
    const judgePenalized = dev.enemyDefinitionForTrack("met-atron");
    return { judgeBase, normal, judgePenalized, inNormalPool: dev.EnemyCatalog.some(item => item.id === "met-atron") };
  });
  expect(result.inNormalPool).toBe(false);
  expect(result.judgeBase).toMatchObject({
    hp: 16, defense: 6, speed: 2, activationType: "ranged",
    activationDamage: 4, range: 2,
    counterattack: { melee: 3, ranged: 4, magic: 2 },
    skills: []
  });
  expect(result.normal.defense).toBe(6);
  expect(result.judgePenalized).toMatchObject({
    defense: 8, activationDamage: 6,
    counterattack: { melee: 5, ranged: 6, magic: 4 }
  });
});

test("Met Atron is summoned in turn 13 without activating until the next turn", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.currentTurn = 12;
    track.objectiveResults[2] = { stage: 2, objectiveId: 2, completed: true, penaltyApplied: false };
    track.objectiveChecks[2] = true;
    track.currentTurn = 13;
    const hpBefore = dev.getTurn().character.hp;
    const turn = dev.Turn.start(dev.getTurn().character, { turnNumber: 13 }).value;
    const prepared = dev.TurnFlow.prepare(track, turn);
    const judge = dev.Enemies.getJudge();
    return {
      prepared: prepared.ok,
      steps: prepared.value?.steps,
      hpBefore,
      hpAfter: dev.getTurn().character.hp,
      judge: judge && { typeId: judge.typeId, hp: judge.hp, roomPosition: judge.roomPosition },
      summoned: track.judgeSummoned,
      activationStarted: track.judgeActivationStarted,
      preparationResolved: turn.preparation.resolved
    };
  });
  expect(result.prepared).toBe(true);
  expect(result.steps).toEqual(["announce-turn", "summon-judge"]);
  expect(result.hpAfter).toBe(result.hpBefore);
  expect(result.judge).toMatchObject({ typeId: "met-atron", hp: 16 });
  expect(result.summoned).toBe(true);
  expect(result.activationStarted).toBe(false);
  expect(result.preparationResolved).toBe(true);
});

test("Met Atron activates on turns 14 and 15 even when normal enemies do not activate", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.currentTurn = 12;
    track.objectiveResults[2] = { stage: 2, objectiveId: 2, completed: true, penaltyApplied: false };
    track.currentTurn = 13;
    dev.generateTrackJudge();
    dev.Track.summonJudge(track);

    const judgeRoom = dev.getDungeon().getMovementState().position.position;
    track.currentTurn = 14;
    const turn14 = dev.Turn.start(dev.getTurn().character, { turnNumber: 14 }).value;
    const prep14 = dev.TurnFlow.prepare(track, turn14);
    const hpAfter14 = dev.getTurn().character.hp;
    const normalAfter14 = dev.Enemies.getActiveNormal().map(enemy => ({
      roomPosition: enemy.roomPosition,
      status: enemy.status
    }));

    track.currentTurn = 15;
    const turn15 = dev.Turn.start(dev.getTurn().character, { turnNumber: 15 }).value;
    const prep15 = dev.TurnFlow.prepare(track, turn15);
    const hpAfter15 = dev.getTurn().character.hp;
    const judge = dev.Enemies.getJudge();
    const stats = dev.enemyDefinitionForTrack(judge);

    return {
      judgeRoom,
      steps14: prep14.value?.steps,
      steps15: prep15.value?.steps,
      hpAfter14,
      hpAfter15,
      normalAfter14,
      normalAfter15: dev.Enemies.getActiveNormal().map(enemy => enemy.roomPosition),
      activationStarted: track.judgeActivationStarted,
      judgePosition: judge.roomPosition,
      judgeStats: { defense: stats.defense, activationDamage: stats.activationDamage }
    };
  });
  expect(result.steps14).toEqual(["announce-turn", "generate-enemy", "activate-enemies"]);
  expect(result.steps15).toEqual(["announce-turn", "apply-strengthening", "activate-enemies"]);
  expect(result.hpAfter14).toBeLessThan(10);
  expect(result.hpAfter15).toBeLessThan(result.hpAfter14);
  expect(result.normalAfter14).toHaveLength(1);
  expect(result.normalAfter15).toEqual(result.normalAfter14.map(enemy => enemy.roomPosition));
  expect(result.activationStarted).toBe(true);
  expect(result.judgePosition).toBe(result.judgeRoom);
  expect(result.judgeStats).toEqual({ defense: 6, activationDamage: 4 });
});

test("defeating Met Atron declares immediate victory and does not create a normal enemy reward", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.judgeSummoned = true;
    track.objectiveResults[2] = { stage: 2, objectiveId: 2, completed: true, penaltyApplied: false };
    const position = dev.getDungeon().getMovementState().position.position;
    const judge = dev.Enemies.summonJudge(position).value;
    dev.Enemies.damage(judge.id, 15);

    const turn = dev.getTurn();
    const upgraded = dev.Equipment.prepareEquipmentChange(turn.character, { primary: "bastard-sword", secondary: null });
    if (!upgraded.ok) return { setupError: upgraded.error?.message || "No se pudo equipar la Espada bastarda." };
    turn.character = upgraded.value;
    const red = turn.dice.find(die => die.color === "red" && die.status === "available");
    const green = turn.dice.find(die => die.color === "green" && die.status === "available");
    if (!red || !green) return { setupError: "No se encontraron los dados de ataque esperados." };
    red.value = 6;
    green.value = 4;
    const resolved = dev.Combat.resolve(judge.id, { primary: [red.id, green.id] });
    return {
      setupError: null,
      resolved: resolved.ok,
      victory: resolved.value?.victory,
      defeated: resolved.value?.defeated,
      judgeDefeated: track.judgeDefeated,
      outcome: turn.outcome,
      phase: turn.phase,
      pendingReward: dev.getPendingEnemyReward()
    };
  });
  expect(result.setupError).toBeNull();
  expect(result.resolved).toBe(true);
  expect(result.victory).toBe(true);
  expect(result.defeated).toBe(true);
  expect(result.judgeDefeated).toBe(true);
  expect(result.outcome).toBe("victory");
  expect(result.phase).toBe("ended");
  expect(result.pendingReward).toBeNull();
});

test("ending turn 18 with Met Atron alive declares defeat by time", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.currentTurn = 18;
    track.judgeSummoned = true;
    track.judgeDefeated = false;
    const turn = dev.Turn.start(dev.getTurn().character, { turnNumber: 18 }).value;
    turn.phase = "ended";
    const advanced = dev.TurnFlow.advance(track, turn);
    return { ok: advanced.ok, gameOver: advanced.value?.gameOver, outcome: advanced.value?.outcome, turn: advanced.value?.trackTurn };
  });
  expect(result).toEqual({ ok: true, gameOver: true, outcome: "defeat-time", turn: 18 });
});

test("judge definitions are resolved through an extensible registry with per-judge failure modifiers", async ({ page }) => {
  await startGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const definition = dev.getJudgeDefinition("met-atron");
    const unknown = dev.getJudgeDefinition("not-defined");
    const track = dev.getTrackState();
    track.judgePenaltyCount = 2;
    const derived = dev.enemyDefinitionForTrack({ typeId: "met-atron" });
    return {
      catalogIds: dev.JudgeCatalog.map(item => item.id),
      definition: {
        id: definition?.id,
        abilities: definition?.abilities,
        failurePenalty: definition?.failurePenalty
      },
      unknown,
      derived: {
        defense: derived.defense,
        activationDamage: derived.activationDamage,
        counterattack: derived.counterattack
      }
    };
  });
  expect(result.catalogIds).toEqual(["met-atron"]);
  expect(result.definition).toEqual({
    id: "met-atron",
    abilities: [],
    failurePenalty: { defense: 1, activationDamage: 1, counterattack: 1 }
  });
  expect(result.unknown).toBeNull();
  expect(result.derived).toEqual({
    defense: 8,
    activationDamage: 6,
    counterattack: { melee: 5, ranged: 6, magic: 4 }
  });
});

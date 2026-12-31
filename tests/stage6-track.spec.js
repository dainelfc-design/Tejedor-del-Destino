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
    const state = track.createState({ objectiveIds: [2, 3], random: () => 0.999999 });
    state.objectiveAssignments = { stage1: 2, stage2: 2 };
    const character = { xp: 0 };
    const turns = [state.currentTurn];
    for (let index = 0; index < 17; index++) {
      if (state.currentTurn === 6 || state.currentTurn === 12) {
        const stage = state.currentTurn === 6 ? 1 : 2;
        track.recordObjective2Milestone(state, stage, "enemyDefeated");
        track.recordObjective2Milestone(state, stage, "trapDisabled");
        track.recordPredecessorRespects(state, stage);
        const resolution = track.resolveStageObjective(state, stage, character);
        if (!resolution.ok) throw new Error(resolution.error.message);
      }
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


test("relic objective only records progress in its assigned active stage", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState();
    state.objectiveAssignments = { stage1: 2, stage2: 1 };
    const wrongStage = track.recordRelicFound(state, 1);
    state.currentTurn = 7;
    const found = track.recordRelicFound(state, 2);
    const duplicate = track.recordRelicFound(state, 2);
    state.currentTurn = 13;
    const afterDeadline = track.recordRelicFound(state, 2);
    return { wrongStage: wrongStage.error?.code, found: found.value, duplicate: duplicate.value, afterDeadline: afterDeadline.error?.code, progress: state.objectiveProgress };
  });
  expect(result.wrongStage).toBe("RELIC_OBJECTIVE_NOT_ASSIGNED");
  expect(result.found).toEqual({ alreadyFound: false, relicFound: true });
  expect(result.duplicate.alreadyFound).toBe(true);
  expect(result.afterDeadline).toBe("OBJECTIVE_STAGE_INACTIVE");
  expect(result.progress.stage2.relicFound).toBe(true);
});

test("relic delivery requires prior discovery and can complete only once", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState();
    state.objectiveAssignments = { stage1: 1, stage2: 2 };
    const premature = track.recordRelicDelivered(state, 1);
    const found = track.recordRelicFound(state, 1);
    const delivered = track.recordRelicDelivered(state, 1);
    const repeated = track.recordRelicDelivered(state, 1);
    return { premature: premature.error?.code, found: found.ok, delivered: delivered.value, repeated: repeated.value, progress: state.objectiveProgress.stage1 };
  });
  expect(result.premature).toBe("RELIC_NOT_FOUND");
  expect(result.found).toBe(true);
  expect(result.delivered).toEqual({ alreadyDelivered: false, completed: true });
  expect(result.repeated.alreadyDelivered).toBe(true);
  expect(result.progress).toMatchObject({ relicFound: true, relicDelivered: true });
});

test("relic deadline awards one XP only when carried but not delivered", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState();
    const character = { xp: 0 };
    state.objectiveAssignments = { stage1: 1, stage2: 2 };
    track.recordRelicFound(state, 1);
    state.currentTurn = 7;
    const first = track.resolveRelicDeadline(state, 1, character);
    const repeated = track.resolveRelicDeadline(state, 1, character);
    return { first: first.value, repeated: repeated.value, xp: character.xp, progress: state.objectiveProgress.stage1 };
  });
  expect(result.first).toEqual({ applicable: true, completed: false, experienceAwarded: 1, relicConsumed: true });
  expect(result.repeated.experienceAwarded).toBe(0);
  expect(result.xp).toBe(1);
  expect(result.progress).toMatchObject({ relicFound: false, relicDelivered: false });
});

test("delivered relic succeeds at the deadline without converting into XP", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState();
    const character = { xp: 0 };
    state.objectiveAssignments = { stage1: 2, stage2: 1 };
    state.currentTurn = 7;
    const notApplicable = track.resolveRelicDeadline(state, 1, character);
    state.currentTurn = 8;
    const premature = track.resolveRelicDeadline(state, 2, character);
    state.currentTurn = 1;
    state.objectiveAssignments.stage1 = 1;
    track.recordRelicFound(state, 1);
    track.recordRelicDelivered(state, 1);
    state.currentTurn = 7;
    const delivered = track.resolveRelicDeadline(state, 1, character);
    return { notApplicable: notApplicable.value, premature: premature.error?.code, delivered: delivered.value, xp: character.xp };
  });
  expect(result.notApplicable.applicable).toBe(false);
  expect(result.premature).toBe("INVALID_OBJECTIVE_TURN");
  expect(result.delivered).toEqual({ applicable: true, completed: true, experienceAwarded: 0 });
  expect(result.xp).toBe(0);
});


test("relic pickup and delivery show player notifications and grant exactly 3 XP", async ({ page }) => {
  await loadGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.objectiveAssignments = { stage1: 1, stage2: 2 };
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.dice.forEach((die, index) => {
      die.status = "available";
      die.value = index === 0 ? 4 : index === 1 ? 5 : 2;
    });
    dev.pickUpRelic();
  });
  await page.getByRole("combobox", { name: "Dado de valor 4 o superior" }).selectOption({ index: 1 });
  await page.getByRole("button", { name: "Recoger reliquia" }).click();
  await expect(page.getByRole("heading", { name: "Reliquia encontrada" })).toBeVisible();
  await expect(page.getByText("Has encontrado la reliquia! corre de vuelta a la cámara del juez y fortalece el sello antes de que se acabe el tiempo!")).toBeVisible();
  const pickup = await page.evaluate(() => ({
    progress: window.FateweaverDev.getTrackState().objectiveProgress.stage1,
    xp: window.FateweaverDev.getTurn().character.xp,
    firstDie: window.FateweaverDev.getTurn().dice[0].status
  }));
  expect(pickup.progress.relicFound).toBe(true);
  expect(pickup.progress.relicDelivered).toBe(false);
  expect(pickup.xp).toBe(0);
  expect(pickup.firstDie).toBe("exhausted");
  const pickupMarker = await page.evaluate(() => { window.FateweaverDev.renderObjectivesTab(); return document.querySelector("#objective-current-summary").textContent; });
  expect(pickupMarker).toContain("Estado: Reliquia encontrada · en tu poder");
  await page.locator("#fateweaver-info-notification button").click();

  await page.evaluate(() => window.FateweaverDev.deliverRelic());
  await page.getByRole("combobox", { name: "Dado de valor 4 o superior" }).selectOption({ index: 1 });
  await page.getByRole("button", { name: "Entregar reliquia" }).click();
  await expect(page.getByRole("heading", { name: "Sello fortalecido" })).toBeVisible();
  await expect(page.getByText("Lo has logrado! Has conseguido fortalecer el sello!, ahora recoge tu recompensa")).toBeVisible();
  await page.getByRole("button", { name: "Recibir recompensa" }).click();
  await expect(page.getByRole("heading", { name: "Recompensa obtenida" })).toBeVisible();
  await expect(page.getByText("+3 XP · Has fortalecido el sello y completado el objetivo.")).toBeVisible();
  const delivery = await page.evaluate(() => ({
    progress: window.FateweaverDev.getTrackState().objectiveProgress.stage1,
    xp: window.FateweaverDev.getTurn().character.xp,
    secondDie: window.FateweaverDev.getTurn().dice[1].status
  }));
  expect(delivery.progress.relicDelivered).toBe(true);
  expect(delivery.xp).toBe(3);
  expect(delivery.secondDie).toBe("exhausted");
  const deliveryMarker = await page.evaluate(() => { window.FateweaverDev.renderObjectivesTab(); return document.querySelector("#objective-current-summary").textContent; });
  expect(deliveryMarker).toContain("Estado: Sello fortalecido");
  expect(deliveryMarker).toContain("Estado: Sello fortalecido");
});

test("relic interaction explains when no die meets the 4+ requirement", async ({ page }) => {
  await loadGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.getTrackState().objectiveAssignments = { stage1: 1, stage2: 2 };
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.dice.forEach(die => { die.status = "exhausted"; die.value = 2; });
    dev.pickUpRelic();
  });
  await expect(page.getByText("Ahora mismo no tiene dados que satisfagan este requisito.")).toBeVisible();
  await page.getByRole("button", { name: "Cerrar" }).click();
});


test("Judge chamber explains the relic delivery requirement without revealing its physical room", async ({ page }) => {
  await loadGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.objectiveAssignments = { stage1: 1, stage2: 2 };
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.dice.forEach((die, index) => {
      die.status = "available";
      die.value = index === 0 ? 4 : 2;
    });
    dev.show("dungeon");
    dev.renderDungeonView();
  });
  await page.getByRole("button", { name: "Consulta del Objetivo" }).click();
  await expect(page.getByRole("heading", { name: "Consulta del Objetivo" })).toBeVisible();
  await expect(page.getByText(/sala vinculada al rol de este objetivo/)).toBeVisible();
  await expect(page.getByText(/Sala de los Presagios/)).toHaveCount(0);
  await page.locator("#fateweaver-info-notification button").click();

  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.getTrackState().objectiveProgress.stage1.relicFound = true;
    dev.renderDungeonView();
  });
  await expect(page.getByText("Has encontrado la reliquia. Gasta un dado disponible de valor 4 o superior para colocarla en el sello.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Entregar la reliquia al sello" })).toBeVisible();
});


test("the objective room offers the relic pickup interaction when objective one is active", async ({ page }) => {
  await loadGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.getTrackState().objectiveAssignments = { stage1: 1, stage2: 2 };
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.dice.forEach((die, index) => {
      die.status = "available";
      die.value = index === 0 ? 4 : 2;
    });
    const dungeon = dev.getDungeon();
    const room = dungeon.cells.find(cell => cell.card?.kind === "objective-1");
    room.revealed = true;
    dungeon.teleportTo(room.position);
    dev.selectRevealedDungeonRoom(room);
    dev.show("dungeon");
    dev.renderDungeonView();
  });
  await expect(page.getByRole("button", { name: "Recuperar la reliquia" })).toBeVisible();
  await page.getByRole("button", { name: "Recuperar la reliquia" }).click();
  await expect(page.getByRole("heading", { name: "Recuperar la reliquia" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Dado de valor 4 o superior" })).toBeVisible();
});


test("relic deadline success confirms completion without XP or Judge penalty", async ({ page }) => {
  await loadGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.objectiveAssignments = { stage1: 1, stage2: 2 };
    dev.Track.recordRelicFound(track, 1);
    dev.Track.recordRelicDelivered(track, 1);
    track.currentTurn = 7;
    dev.resolveRelicStageDeadline(1);
  });
  await expect(page.getByRole("heading", { name: "Objetivo completado" })).toBeVisible();
  await expect(page.getByText("Conseguiste cumplir con el objetivo de esta etapa. Ahora deberás cumplir con el siguiente encargo.")).toBeVisible();
  await page.getByRole("button", { name: "Continuar" }).click();
  const result = await page.evaluate(() => ({
    xp: window.FateweaverDev.getTurn().character.xp,
    check: window.FateweaverDev.getTrackState().objectiveChecks[1],
    penalty: window.FateweaverDev.getTrackState().judgePenaltyCount
  }));
  expect(result).toEqual({ xp: 0, check: true, penalty: 0 });
});

test("relic deadline consumes a carried relic for exactly 1 XP, then informs the player of the Judge penalty", async ({ page }) => {
  await loadGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.objectiveAssignments = { stage1: 1, stage2: 2 };
    dev.Track.recordRelicFound(track, 1);
    track.currentTurn = 7;
    dev.resolveRelicStageDeadline(1);
  });
  await expect(page.getByRole("heading", { name: "La reliquia se funde contigo" })).toBeVisible();
  await expect(page.getByText(/te otorga 1 punto de experiencia/)).toBeVisible();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByRole("heading", { name: "El Juez se fortalece" })).toBeVisible();
  const first = await page.evaluate(() => ({
    xp: window.FateweaverDev.getTurn().character.xp,
    progress: window.FateweaverDev.getTrackState().objectiveProgress.stage1,
    check: window.FateweaverDev.getTrackState().objectiveChecks[1],
    penalty: window.FateweaverDev.getTrackState().judgePenaltyCount
  }));
  expect(first.xp).toBe(1);
  expect(first.progress).toMatchObject({ relicFound: false, relicDelivered: false });
  expect(first.check).toBe(false);
  expect(first.penalty).toBe(1);
  const repeated = await page.evaluate(() => window.FateweaverDev.resolveRelicStageDeadline(1));
  expect(repeated).toBe(false);
  expect(await page.evaluate(() => window.FateweaverDev.getTurn().character.xp)).toBe(1);
});

test("relic deadline with no relic applies the Judge penalty once and awards no XP", async ({ page }) => {
  await loadGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.objectiveAssignments = { stage1: 1, stage2: 2 };
    track.currentTurn = 7;
    dev.resolveRelicStageDeadline(1);
  });
  await expect(page.getByRole("heading", { name: "El Juez se fortalece" })).toBeVisible();
  const first = await page.evaluate(() => ({
    xp: window.FateweaverDev.getTurn().character.xp,
    check: window.FateweaverDev.getTrackState().objectiveChecks[1],
    penalty: window.FateweaverDev.getTrackState().judgePenaltyCount
  }));
  expect(first).toEqual({ xp: 0, check: false, penalty: 1 });
  const repeated = await page.evaluate(() => window.FateweaverDev.resolveRelicStageDeadline(1));
  expect(repeated).toBe(false);
  expect(await page.evaluate(() => window.FateweaverDev.getTrackState().judgePenaltyCount)).toBe(1);
});


test("track preparation steps preserve objective-before-announcement and event order", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState({ random: () => 0 });
    state.currentTurn = 7;
    const turn7 = track.preparationSteps(state);
    state.currentTurn = 13;
    const turn13 = track.preparationSteps(state);
    track.resolveObjectiveCheck(state, 2, true);
    const afterObjective = track.preparationSteps(state);
    track.summonJudge(state);
    const afterSummon = track.preparationSteps(state);
    state.currentTurn = 18;
    const beforeRewind = track.preparationSteps(state);
    track.rewind(state);
    const afterRewind = track.preparationSteps(state);
    return { turn7: turn7.value, turn13: turn13.value, afterObjective: afterObjective.value,
      afterSummon: afterSummon.value, beforeRewind: beforeRewind.value, afterRewind: afterRewind.value };
  });
  expect(result.turn7.map(step => step.type)).toEqual(["objective-check", "announce-turn"]);
  expect(result.turn13.map(step => step.type)).toEqual(["objective-check", "announce-turn", "summon-judge"]);
  expect(result.afterObjective.map(step => step.type)).toEqual(["announce-turn", "summon-judge"]);
  expect(result.afterSummon.map(step => step.type)).toEqual(["announce-turn"]);
  expect(result.beforeRewind.map(step => step.type)).toEqual(["announce-turn", "activate-enemies"]);
  expect(result.afterRewind.map(step => step.type)).toEqual(["announce-turn", "generate-enemy"]);
});

test("track preparation steps map normal events to one explicit operation", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState({ random: () => 0 });
    return [2, 4, 6, 8, 10, 12, 14, 15, 16, 17, 18].map(turn => {
      state.currentTurn = turn;
      return { turn, steps: track.preparationSteps(state).value.map(step => step.type) };
    });
  });
  expect(result.map(item => item.steps[1])).toEqual([
    "generate-enemy", "activate-enemies", "apply-strengthening", "generate-enemy",
    "activate-enemies", "apply-strengthening", "generate-enemy", "apply-strengthening",
    "activate-enemies", "generate-enemy", "activate-enemies"
  ]);
});


test("Broken Fate objective records enemy and trap milestones only during its assigned active stage", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState({ objectiveIds: [2, 3], random: () => 0.999999 });
    state.currentTurn = 7;
    const inactive = track.recordObjective2Milestone(state, 1, "enemyDefeated");
    state.currentTurn = 2;
    const enemy = track.recordObjective2Milestone(state, 1, "enemyDefeated");
    const enemyAgain = track.recordObjective2Milestone(state, 1, "enemyDefeated");
    const earlyRespect = track.recordPredecessorRespects(state, 1);
    const trap = track.recordObjective2Milestone(state, 1, "trapDisabled");
    const respect = track.recordPredecessorRespects(state, 1);
    const respectAgain = track.recordPredecessorRespects(state, 1);
    state.currentTurn = 7;
    const late = track.recordObjective2Milestone(state, 1, "trapDisabled");
    return { inactive: inactive.error.code, enemy: enemy.value, enemyAgain: enemyAgain.value,
      earlyRespect: earlyRespect.error.code, trap: trap.value, respect: respect.value,
      respectAgain: respectAgain.value, late: late.error.code, progress: state.objectiveProgress.stage1 };
  });
  expect(result.inactive).toBe("OBJECTIVE_STAGE_INACTIVE");
  expect(result.enemy.alreadyRecorded).toBe(false);
  expect(result.enemyAgain.alreadyRecorded).toBe(true);
  expect(result.earlyRespect).toBe("OBJECTIVE_MILESTONES_INCOMPLETE");
  expect(result.trap.alreadyRecorded).toBe(false);
  expect(result.respect.completed).toBe(true);
  expect(result.respectAgain.alreadyPaid).toBe(true);
  expect(result.late).toBe("OBJECTIVE_STAGE_INACTIVE");
  expect(result.progress).toMatchObject({ enemyDefeated: true, trapDisabled: true, respectsPaid: true });
});

test("Broken Fate objective cannot record milestones when another objective is assigned", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState({ objectiveIds: [1, 3], random: () => 0 });
    return track.recordObjective2Milestone(state, 1, "enemyDefeated").error.code;
  });
  expect(result).toBe("OBJECTIVE_NOT_ASSIGNED");
});


test("objective room mapping follows the assigned stage role, not the catalog ID", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    return {
      stageOneRoom: track.roomKindForStage(1),
      stageTwoRoom: track.roomKindForStage(2),
      presagesRole: track.stageForRoomKind("objective-1"),
      divinationRole: track.stageForRoomKind("objective-2")
    };
  });
  expect(result).toEqual({
    stageOneRoom: "objective-1",
    stageTwoRoom: "objective-2",
    presagesRole: 1,
    divinationRole: 2
  });
});

test("relic objective assigned as stage two uses the Divination room", async ({ page }) => {
  await loadGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.objectiveAssignments = { stage1: 3, stage2: 1 };
    track.currentTurn = 8;
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.dice.forEach((die, index) => {
      die.status = "available";
      die.value = index === 0 ? 4 : 2;
    });
    const dungeon = dev.getDungeon();
    const room = dungeon.cells.find(cell => cell.card?.kind === "objective-2");
    room.revealed = true;
    dungeon.teleportTo(room.position);
    dev.selectRevealedDungeonRoom(room);
    dev.show("dungeon");
    dev.renderDungeonView();
  });
  await expect(page.getByRole("button", { name: "Recuperar la reliquia" })).toBeVisible();
  await expect(page.getByText("La reliquia está oculta en esta sala. Necesitas un dado disponible de valor 4 o superior para recuperarla.")).toBeVisible();
});


test("objective rooms show dormant and expired messages outside their active stages", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    const turn = dev.getTurn();
    turn.phase = "actions";
    const dungeon = dev.getDungeon();
    const presages = dungeon.cells.find(cell => cell.card?.kind === "objective-1");
    const divination = dungeon.cells.find(cell => cell.card?.kind === "objective-2");
    presages.revealed = true;
    divination.revealed = true;
    track.currentTurn = 6;
    turn.turnNumber = 6;
    dungeon.teleportTo(divination.position);
    dev.selectRevealedDungeonRoom(divination);
    dev.show("dungeon");
    dev.renderDungeonView();
    const beforeActivation = document.querySelector("#dungeon-interaction-controls").textContent;
    track.currentTurn = 7;
    turn.turnNumber = 7;
    dungeon.teleportTo(presages.position);
    dev.selectRevealedDungeonRoom(presages);
    dev.renderDungeonView();
    const afterExpiry = document.querySelector("#dungeon-interaction-controls").textContent;
    return { beforeActivation, afterExpiry };
  });
  expect(result.beforeActivation).toContain("Sientes una energía del destino fuerte en este lugar, pero aún no puedes comprenderla.");
  expect(result.beforeActivation).not.toContain("Recuperar la reliquia");
  expect(result.afterExpiry).toContain("Aún quedan remanentes de energía del destino, pero ya no puedes manipularla.");
  expect(result.afterExpiry).not.toContain("Recuperar la reliquia");
});


test("track cannot cross either stage boundary before its assigned objective is resolved", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const first = track.createState({ objectiveIds: [1, 2], random: () => 0.9 });
    first.currentTurn = 6;
    const blockedFirst = track.advance(first);
    track.recordRelicFound(first, 1);
    const resolvedFirst = track.resolveStageObjective(first, 1, { xp: 0 });
    const advancedFirst = track.advance(first);

    const second = track.createState({ objectiveIds: [1, 2], random: () => 0.9 });
    second.currentTurn = 12;
    track.recordObjective2Milestone(second, 2, "enemyDefeated");
    track.recordObjective2Milestone(second, 2, "trapDisabled");
    track.recordPredecessorRespects(second, 2);
    const blockedSecond = track.advance(second);
    const resolvedSecond = track.resolveStageObjective(second, 2, { xp: 0 });
    const advancedSecond = track.advance(second);

    const unsupported = track.createState({ objectiveIds: [3, 4], random: () => 0.9 });
    unsupported.currentTurn = 6;
    const unsupportedResolution = track.resolveStageObjective(unsupported, 1, { xp: 0 });
    const blockedUnsupported = track.advance(unsupported);
    return {
      blockedFirst: blockedFirst.error?.code,
      firstResolution: resolvedFirst.value?.completed,
      firstTurn: advancedFirst.value?.turn,
      blockedSecond: blockedSecond.error?.code,
      secondResolution: resolvedSecond.value?.completed,
      secondTurn: advancedSecond.value?.turn,
      unsupportedResolution: unsupportedResolution.error?.code,
      blockedUnsupported: blockedUnsupported.error?.code
    };
  });
  expect(result).toEqual({
    blockedFirst: "OBJECTIVE_STAGE_UNRESOLVED",
    firstResolution: false,
    firstTurn: 7,
    blockedSecond: "OBJECTIVE_STAGE_UNRESOLVED",
    secondResolution: true,
    secondTurn: 13,
    unsupportedResolution: "OBJECTIVE_RESOLUTION_NOT_IMPLEMENTED",
    blockedUnsupported: "OBJECTIVE_STAGE_UNRESOLVED"
  });
});

test("stage objective resolution records a single result, applies the relic carry reward once, and clears operational progress", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState({ objectiveIds: [1, 2], random: () => 0.9 });
    const character = { xp: 0 };
    track.recordRelicFound(state, 1);
    state.currentTurn = 6;
    const first = track.resolveStageObjective(state, 1, character);
    const repeated = track.resolveStageObjective(state, 1, character);
    return {
      first: first.value,
      repeated: repeated.value,
      xp: character.xp,
      check: state.objectiveChecks[1],
      history: state.objectiveResults[1],
      clearedProgress: state.objectiveProgress.stage1
    };
  });
  expect(result.first).toMatchObject({
    stage: 1, objectiveId: 1, completed: false, penaltyApplied: true,
    experienceAwarded: 1, relicConsumed: true, alreadyResolved: false
  });
  expect(result.repeated.alreadyResolved).toBe(true);
  expect(result.xp).toBe(1);
  expect(result.check).toBe(false);
  expect(result.history.completed).toBe(false);
  expect(result.clearedProgress).toBeNull();
});

test("stage objective resolution does not penalize a completed objective twice", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState({ objectiveIds: [1, 2], random: () => 0.9 });
    const character = { xp: 0 };
    track.recordRelicFound(state, 1);
    track.recordRelicDelivered(state, 1);
    state.currentTurn = 6;
    const first = track.resolveStageObjective(state, 1, character);
    const repeated = track.resolveStageObjective(state, 1, character);
    return { first: first.value, repeated: repeated.value, penalties: state.judgePenaltyCount, progress: state.objectiveProgress.stage1 };
  });
  expect(result.first).toMatchObject({ completed: true, penaltyApplied: false, experienceAwarded: 0 });
  expect(result.repeated.alreadyResolved).toBe(true);
  expect(result.penalties).toBe(0);
  expect(result.progress).toBeNull();
});

test("stage objective resolver refuses objectives without implemented resolution rules without mutating state", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState({ objectiveIds: [3, 4], random: () => 0.9 });
    state.currentTurn = 6;
    const before = JSON.stringify({ progress: state.objectiveProgress.stage1, checks: state.objectiveChecks, penalties: state.judgePenaltyCount });
    const resolution = track.resolveStageObjective(state, 1, { xp: 0 });
    return { code: resolution.error?.code, before, after: JSON.stringify({ progress: state.objectiveProgress.stage1, checks: state.objectiveChecks, penalties: state.judgePenaltyCount }) };
  });
  expect(result.code).toBe("OBJECTIVE_RESOLUTION_NOT_IMPLEMENTED");
  expect(result.after).toBe(result.before);
});


test("stage two objective resolution uses its assigned catalog entry and preserves the historical result", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState({ objectiveIds: [1, 2], random: () => 0.9 });
    state.currentTurn = 7;
    track.recordObjective2Milestone(state, 2, "enemyDefeated");
    track.recordObjective2Milestone(state, 2, "trapDisabled");
    track.recordPredecessorRespects(state, 2);
    state.currentTurn = 12;
    const resolved = track.resolveStageObjective(state, 2, { xp: 0 });
    const snapshot = track.inspect(state);
    return { resolved: resolved.value, snapshot };
  });
  expect(result.resolved).toMatchObject({ stage: 2, objectiveId: 2, completed: true, penaltyApplied: false });
  expect(result.snapshot.objectiveResults[2].completed).toBe(true);
  expect(result.snapshot.objectiveProgress.stage2).toBeNull();
});

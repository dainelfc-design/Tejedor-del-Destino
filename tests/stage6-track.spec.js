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
    [7, "none", null, 1],
    [8, "generation", null, 1],
    [9, "none", null, 1],
    [10, "activation", null, 1],
    [11, "none", null, 1],
    [12, "strengthening-2", null, 2],
    [13, "judge-generation", null, 2],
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
    const character = { xp: 0 };
    const turns = [state.currentTurn];
    for (let index = 0; index < 17; index++) {
      if (state.currentTurn === 6 || state.currentTurn === 12) {
        const stage = state.currentTurn === 6 ? 1 : 2;
        if (track.objectiveIdForStage(state, stage) === 2) {
          track.recordObjective2Milestone(state, stage, "enemyDefeated");
          track.recordObjective2Milestone(state, stage, "trapDisabled");
          track.recordPredecessorRespects(state, stage);
        }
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
    const inspectedAfterRewind = track.inspect(state).normalEnemyBonus;
    return { before, first, second, third, afterRewind, inspectedAfterRewind, current: state.currentTurn };
  });
  expect(result.before).toEqual({ defense: 0, counterattack: 0, strengthening: 0 });
  expect(result.first).toEqual({ defense: 1, counterattack: 1, strengthening: 1 });
  expect(result.second).toEqual({ defense: 2, counterattack: 2, strengthening: 2 });
  expect(result.third).toEqual({ defense: 3, counterattack: 3, strengthening: 3 });
  expect(result.afterRewind).toEqual({ defense: 2, counterattack: 2, strengthening: 2 });
  expect(result.inspectedAfterRewind).toBe(2);
  expect(result.current).toBe(14);
});

test("resolved objectives and Judge summon remain unique when the track rewinds", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState({ objectiveIds: [2, 1], random: () => 0.999999 });
    state.objectiveAssignments = { stage1: 2, stage2: 1 };
    const character = { xp: 0 };
    track.recordObjective2Milestone(state, 1, "enemyDefeated");
    track.recordObjective2Milestone(state, 1, "trapDisabled");
    track.recordPredecessorRespects(state, 1);
    state.currentTurn = 6;
    const first = track.resolveStageObjective(state, 1, character);
    state.currentTurn = 12;
    const second = track.resolveStageObjective(state, 2, character);
    state.currentTurn = 13;
    const summoned = track.summonJudge(state);
    const rewind = track.rewind(state);
    const repeatedSecond = track.resolveStageObjective(state, 2, character);
    const repeatedSummon = track.summonJudge(state);
    return { first: first.value, second: second.value, summoned: summoned.value, rewind: rewind.value,
      repeatedSecond: repeatedSecond.value, repeatedSummon: repeatedSummon.value, state };
  });
  expect(result.first.completed).toBe(true);
  expect(result.second.completed).toBe(false);
  expect(result.second.penaltyApplied).toBe(true);
  expect(result.summoned.alreadySummoned).toBe(false);
  expect(result.rewind.turn).toBe(12);
  expect(result.repeatedSecond.alreadyResolved).toBe(true);
  expect(result.repeatedSecond.completed).toBe(false);
  expect(result.repeatedSummon.alreadySummoned).toBe(true);
  expect(result.state.objectiveChecks).toEqual({ 1: true, 2: false });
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
      blocked: dev.Turn.completePreparation(turnTwo).error?.code,
      unpreparedTurnOne: dev.Turn.completePreparation(turnOne).error?.code,
      preparedTurnOne: dev.TurnFlow.prepare(dev.getTrackState(), turnOne).ok,
      allowedAfterPreparation: dev.Turn.completePreparation(turnOne).ok
    };
  });
  expect(result.turnTwo.event).toBe("generation");
  expect(result.turnTwo.externalPending).toBe(true);
  expect(result.turnSeven.objectiveCheck).toBe(false);
  expect(result.turnSeven.objectiveStageCheck).toBe(null);
  expect(result.turnSeven.externalPending).toBe(false);
  expect(result.turnOne.event).toBe("none");
  expect(result.turnOne.externalPending).toBe(false);
  expect(result.blocked).toBe("PREPARATION_EVENT_PENDING");
  expect(result.unpreparedTurnOne).toBe("PREPARATION_EVENT_PENDING");
  expect(result.preparedTurnOne).toBe(true);
  expect(result.allowedAfterPreparation).toBe(true);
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
  await page.locator("#fateweaver-relic-dialog .die-choice-grid button").first().click();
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
  expect(pickupMarker).toContain("Estado: Activo · Turnos restantes: 6");
  expect(pickupMarker).toContain("Reliquia encontrada");
  await page.locator("#fateweaver-info-notification button").click();

  await page.evaluate(() => window.FateweaverDev.deliverRelic());
  await page.locator("#fateweaver-relic-dialog .die-choice-grid button").first().click();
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
  expect(deliveryMarker).toContain("Estado: Completado");
  expect(deliveryMarker).toContain("Sello fortalecido");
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
  await expect(page.getByText("Ahora mismo no tienes dados que satisfagan este requisito.")).toBeVisible();
  await page.getByRole("button", { name: "Cerrar" }).click();
});


test("Judge chamber explains the relic delivery requirement without revealing its map position", async ({ page }) => {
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
    const dungeon = dev.getDungeon();
    const player = dungeon.getMovementState().position;
    dev.selectRevealedDungeonRoom(dungeon.getPublicMap().find(cell => cell.position === player.position));
  });
  await page.locator("#dungeon-interaction-controls").getByRole("button", { name: "Consulta del Objetivo", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Consulta del Objetivo" })).toBeVisible();
  await expect(page.getByText(/Sala de los Presagios/)).toBeVisible();
  await expect(page.locator("#fateweaver-info-notification .notification-body")).not.toContainText(/coordenadas|posición física|casilla \\d+/i);
  await page.locator("#fateweaver-info-notification button").click();

  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.getTrackState().objectiveProgress.stage1.relicFound = true;
    dev.renderDungeonView();
    const dungeon = dev.getDungeon();
    const player = dungeon.getMovementState().position;
    dev.selectRevealedDungeonRoom(dungeon.getPublicMap().find(cell => cell.position === player.position));
  });
  await expect(page.getByText("Has encontrado la reliquia. Gasta un dado disponible de valor 4 o superior para colocarla en el sello.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Entregar la reliquia al sello" })).toBeVisible();
});


test("Broken Fate objective offers a 4+ predecessor tribute and equipment reward", async ({ page }) => {
  await loadGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.objectiveAssignments = { stage1: 2, stage2: 1 };
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.dice.forEach((die, index) => {
      die.status = "available";
      die.value = index === 0 ? 4 : index === 1 ? 5 : 2;
    });
    const dungeon = dev.getDungeon();
    const room = dungeon.cells.find(cell => cell.card?.kind === "objective-1");
    room.revealed = true;
    dungeon.teleportTo(room.position);
    dev.show("dungeon");
    dev.renderDungeonView();
    dev.selectRevealedDungeonRoom(room);
  });
  await expect(page.getByText("Hasta que no completes las pruebas que debió superar el vástago no podrás rendir tus respetos.")).toBeVisible();
  await expect(page.getByText(/Derrotar a un enemigo/)).toBeVisible();
  await page.evaluate(() => {
    const track = window.FateweaverDev.getTrackState();
    window.FateweaverDev.Track.recordObjective2Milestone(track, 1, "enemyDefeated");
    window.FateweaverDev.Track.recordObjective2Milestone(track, 1, "trapDisabled");
    window.FateweaverDev.renderDungeonView();
  });
  await expect(page.getByText(/Has cumplido las tareas que tu predecesor no pudo/)).toBeVisible();
  await page.getByRole("button", { name: "Rendir respetos al predecesor" }).click();
  await page.locator("#fateweaver-relic-dialog .die-choice-grid button").first().click();
  await page.getByRole("button", { name: "Ofrecer dado" }).click();
  await expect(page.getByRole("heading", { name: "Recompensa del predecesor" })).toBeVisible();
  await expect(page.getByText(/Tus respetos han sido entregados/)).toBeVisible();
  const paid = await page.evaluate(() => ({
    respectsPaid: window.FateweaverDev.getTrackState().objectiveProgress.stage1.respectsPaid,
    pendingKind: window.FateweaverDev.getPendingEnemyReward()?.kind,
    exhausted: window.FateweaverDev.getTurn().dice[0].status
  }));
  expect(paid).toEqual({ respectsPaid: true, pendingKind: "predecessor", exhausted: "exhausted" });
  await page.getByRole("button", { name: "Recibir pieza de equipo" }).click();
  await expect(page.getByText(/Equipo obtenido:/)).toBeVisible();
  await page.locator("#enemy-reward-overlay").getByRole("button", { name: "Descartar" }).click();
  const completed = await page.evaluate(() => ({
    respectsPaid: window.FateweaverDev.getTrackState().objectiveProgress.stage1.respectsPaid,
    pending: window.FateweaverDev.getPendingEnemyReward()
  }));
  expect(completed).toEqual({ respectsPaid: true, pending: null });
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
  await expect(page.locator("#fateweaver-relic-dialog .die-choice-grid button")).toHaveCount(1);
});


test("track preparation steps contain only events for the new turn after objective resolution", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState({ objectiveIds: [2, 3], random: () => 0.999999 });
    const character = { xp: 0 };
    state.currentTurn = 6;
    track.recordObjective2Milestone(state, 1, "enemyDefeated");
    track.recordObjective2Milestone(state, 1, "trapDisabled");
    track.recordPredecessorRespects(state, 1);
    track.resolveStageObjective(state, 1, character);
    state.currentTurn = 7;
    const turn7 = track.preparationSteps(state);
    state.currentTurn = 12;
    track.resolveStageObjective(state, 2, character);
    state.currentTurn = 13;
    const turn13 = track.preparationSteps(state);
    const summoned = track.summonJudge(state);
    const afterSummon = track.preparationSteps(state);
    state.currentTurn = 18;
    const beforeRewind = track.preparationSteps(state);
    track.rewind(state);
    const afterRewind = track.preparationSteps(state);
    return { turn7: turn7.value, turn13: turn13.value, summoned: summoned.value,
      afterSummon: afterSummon.value, beforeRewind: beforeRewind.value, afterRewind: afterRewind.value };
  });
  expect(result.turn7.map(step => step.type)).toEqual(["announce-turn"]);
  expect(result.turn13.map(step => step.type)).toEqual(["announce-turn", "summon-judge"]);
  expect(result.summoned.alreadySummoned).toBe(false);
  expect(result.afterSummon.map(step => step.type)).toEqual(["announce-turn"]);
  expect(result.beforeRewind.map(step => step.type)).toEqual(["announce-turn", "activate-enemies"]);
  expect(result.afterRewind.map(step => step.type)).toEqual(["announce-turn", "generate-enemy", "activate-enemies"]);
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
    // Fijar asignaciones que no sean Objetivo 4: este test verifica los mensajes
    // contextuales de las salas, no la excepción normativa del recorrido.
    track.objectiveAssignments = { stage1: 1, stage2: 2 };
    const dungeon = dev.getDungeon();
    const presages = dungeon.cells.find(cell => cell.card?.kind === dev.Track.roomKindForStage(1));
    const divination = dungeon.cells.find(cell => cell.card?.kind === dev.Track.roomKindForStage(2));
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
      unsupportedResolution: unsupportedResolution.value,
      blockedUnsupported: blockedUnsupported.value?.turn
    };
  });
  expect(result).toEqual({
    blockedFirst: "OBJECTIVE_STAGE_UNRESOLVED",
    firstResolution: false,
    firstTurn: 7,
    blockedSecond: "OBJECTIVE_STAGE_UNRESOLVED",
    secondResolution: true,
    secondTurn: 13,
    unsupportedResolution: { stage: 1, objectiveId: 3, completed: false, penaltyApplied: true, experienceAwarded: 0, relicConsumed: false, alreadyResolved: false, judgePenaltyCount: 1 },
    blockedUnsupported: 7
  });
});

test("finishing turn one advances the track and resolves turn two generation exactly once", async ({ page }) => {
  await loadGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.dice.forEach(die => { die.status = "exhausted"; });
    dev.renderDiceTurn();
    dev.show("dungeon");
  });
  await page.getByRole("button", { name: "Finalizar turno" }).click();
  await expect(page.locator("#view-dice")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Turno 2 · Dados" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Turno 2", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByRole("button", { name: "Lanzar dados" })).toBeVisible();
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    const enemies = dev.Enemies.getActive();
    const firstCount = enemies.length;
    const repeated = dev.TurnFlow.prepare(dev.getTrackState(), turn);
    return {
      trackTurn: dev.getTrackState().currentTurn,
      turnNumber: turn.turnNumber,
      phase: turn.phase,
      resolved: turn.preparation.resolved,
      steps: turn.preparation.completedSteps,
      enemyCount: firstCount,
      repeated: repeated.value?.alreadyResolved,
      enemyCountAfterRepeat: dev.Enemies.getActive().length
    };
  });
  expect(result).toEqual({
    trackTurn: 2,
    turnNumber: 2,
    phase: "preparation",
    resolved: true,
    steps: ["announce-turn", "generate-enemy"],
    enemyCount: 1,
    repeated: true,
    enemyCountAfterRepeat: 1
  });
});

test("objective history keeps only the completed or failed result after progress is cleared", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.currentTurn = 7;
    track.objectiveProgress.stage1 = null;
    track.objectiveResults[1] = { stage: 1, objectiveId: 2, completed: true, penaltyApplied: false };
    dev.renderObjectivesTab();
    const completed = document.getElementById("objective-history-summary").textContent;
    track.objectiveResults[1] = { stage: 1, objectiveId: 2, completed: false, penaltyApplied: true };
    dev.renderObjectivesTab();
    const failed = document.getElementById("objective-history-summary").textContent;
    return { completed, failed };
  });
  expect(result).toEqual({
    completed: "Objetivo I · Completado",
    failed: "Objetivo I · Fallado"
  });
});

test("TurnFlow advances the active turn only after resolving the stage objective", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.Track.createState({ objectiveIds: [2, 1], random: () => 0.999999 });
    track.objectiveAssignments = { stage1: 2, stage2: 1 };
    track.currentTurn = 6;
    dev.Track.recordObjective2Milestone(track, 1, "enemyDefeated");
    dev.Track.recordObjective2Milestone(track, 1, "trapDisabled");
    dev.Track.recordPredecessorRespects(track, 1);
    const turn = dev.Turn.start(dev.getTurn().character, { turnNumber: 6 }).value;
    turn.phase = "ended";
    const advanced = dev.TurnFlow.advance(track, turn);
    return {
      ok: advanced.ok,
      trackTurn: track.currentTurn,
      nextTurn: advanced.value?.nextTurn?.turnNumber,
      objective: advanced.value?.objectiveResolution,
      cleared: track.objectiveProgress.stage1
    };
  });
  expect(result.ok).toBe(true);
  expect(result.trackTurn).toBe(7);
  expect(result.nextTurn).toBe(7);
  expect(result.objective).toMatchObject({ stage: 1, objectiveId: 2, completed: true, penaltyApplied: false });
  expect(result.cleared).toBeNull();
});

test("TurnFlow resolves objective III failure and advances the stage without leaving stale progress", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.Track.createState({ objectiveIds: [3, 4], random: () => 0.999999 });
    track.objectiveAssignments = { stage1: 3, stage2: 4 };
    track.currentTurn = 6;
    const turn = dev.Turn.start(dev.getTurn().character, { turnNumber: 6 }).value;
    turn.phase = "ended";
    const advanced = dev.TurnFlow.advance(track, turn);
    return {
      ok: advanced.ok,
      trackTurn: track.currentTurn,
      turnNumber: advanced.value?.nextTurn?.turnNumber,
      objectiveResult: track.objectiveResults[1],
      penalty: track.judgePenaltyCount,
      progress: track.objectiveProgress.stage1
    };
  });
  expect(result.ok).toBe(true);
  expect(result.trackTurn).toBe(7);
  expect(result.turnNumber).toBe(7);
  expect(result.objectiveResult).toMatchObject({ objectiveId: 3, completed: false, penaltyApplied: true });
  expect(result.penalty).toBe(1);
  expect(result.progress).toBeNull();
});

test("turn 13 preparation summons Met Atron once and unlocks the initial roll", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.currentTurn = 12;
    track.objectiveResults[2] = { stage: 2, objectiveId: 2, completed: true, penaltyApplied: false };
    track.objectiveChecks[2] = true;
    track.currentTurn = 13;
    const turn = dev.Turn.start(dev.getTurn().character, { turnNumber: 13 }).value;
    const mismatchedTurn = dev.Turn.start(dev.getTurn().character, { turnNumber: 12 }).value;
    const mismatch = dev.TurnFlow.prepare(track, mismatchedTurn);
    const prepared = dev.TurnFlow.prepare(track, turn);
    const judge = dev.Enemies.getJudge();
    const rolled = dev.Turn.completePreparation(turn);
    return {
      mismatch: mismatch.error?.code,
      prepared: prepared.ok,
      steps: prepared.value?.steps,
      judge: judge && { typeId: judge.typeId, name: judge.name, hp: judge.hp, roomPosition: judge.roomPosition },
      judgeSummoned: track.judgeSummoned,
      judgeActivationStarted: track.judgeActivationStarted,
      turn: track.currentTurn,
      phase: turn.phase,
      preparationResolved: turn.preparation.resolved,
      externalPending: turn.preparation.externalPending,
      rolled: rolled.ok
    };
  });
  expect(result.mismatch).toBe("TRACK_TURN_MISMATCH");
  expect(result.prepared).toBe(true);
  expect(result.steps).toEqual(["announce-turn", "summon-judge"]);
  expect(result.judge).toMatchObject({ typeId: "met-atron", name: "Met Atron", hp: 16 });
  expect(result.judgeSummoned).toBe(true);
  expect(result.judgeActivationStarted).toBe(false);
  expect(result.turn).toBe(13);
  expect(result.phase).toBe("rerolling");
  expect(result.preparationResolved).toBe(true);
  expect(result.externalPending).toBe(false);
  expect(result.rolled).toBe(true);
});

test("Inmortal interrupts a lethal multi-enemy activation during turn preparation", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.character.fragments = ["inmortal"];
    turn.character.hp = 1;
    const track = dev.getTrackState();
    track.currentTurn = 16;
    track.turnCounter = 16;
    track.judgeSummoned = true;
    track.judgeActivationStarted = true;
    dev.generateTrackJudge();
    const position = dev.getDungeon().getMovementState().position.position;
    dev.Enemies.generate(position, "remote");
    dev.Enemies.generate(position, "remote");
    Object.assign(turn, dev.Turn.start(turn.character, { turnNumber: 16 }).value);
    turn.character.hp = 1;
    const prepared = dev.TurnFlow.prepare(track, turn);
    return {
      ok: prepared.ok,
      defeat: prepared.value?.defeat,
      hp: turn.character.hp,
      used: turn.character.inmortalUsed,
      phase: turn.phase,
      resolved: turn.preparation.resolved,
      completed: turn.preparation.completedSteps
    };
  });
  expect(result.ok).toBe(true);
  expect(result.defeat).toBe(false);
  expect(result.hp).toBe(5);
  expect(result.used).toBe(true);
  expect(result.phase).toBe("preparation");
  expect(result.resolved).toBe(true);
  expect(result.completed).toContain("activate-enemies");
});

test("lethal multi-enemy activation during preparation ends the game without Inmortal", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.character.fragments = [];
    turn.character.hp = 1;
    const track = dev.getTrackState();
    track.currentTurn = 16;
    track.turnCounter = 16;
    track.judgeSummoned = true;
    track.judgeActivationStarted = true;
    dev.generateTrackJudge();
    const position = dev.getDungeon().getMovementState().position.position;
    dev.Enemies.generate(position, "remote");
    dev.Enemies.generate(position, "remote");
    Object.assign(turn, dev.Turn.start(turn.character, { turnNumber: 16 }).value);
    turn.character.hp = 1;
    const prepared = dev.TurnFlow.prepare(track, turn);
    return {
      ok: prepared.ok,
      defeat: prepared.value?.defeat,
      hp: turn.character.hp,
      phase: turn.phase,
      outcome: turn.outcome,
      resolved: turn.preparation.resolved
    };
  });
  expect(result.ok).toBe(true);
  expect(result.defeat).toBe(true);
  expect(result.hp).toBe(0);
  expect(result.phase).toBe("ended");
  expect(result.outcome).toBe("defeat");
  expect(result.resolved).toBe(true);
});

test("objective summaries and milestones remain on the actual stage after rewinding the marker", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.currentTurn = 6;
    track.turnCounter = 7;
    track.objectiveAssignments = { stage1: 1, stage2: 3 };
    track.objectiveResults[1] = { stage: 1, objectiveId: 1, completed: true, penaltyApplied: false };
    dev.renderObjectivesTab();
    return {
      summary: document.getElementById("objective-current-summary").textContent,
      stageOneActive: dev.Track.isStageActive(track, 1),
      stageTwoActive: dev.Track.isStageActive(track, 2)
    };
  });
  expect(result.summary).toContain("Objetivo II");
  expect(result.summary).toContain("Los ecos del destino");
  expect(result.stageOneActive).toBe(false);
  expect(result.stageTwoActive).toBe(true);
});

test("rewind repeats marker events without activating the Judge twice in the same real turn", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const generation = dev.Track.createState({ objectiveIds: [1, 2], random: () => 0.9 });
    generation.currentTurn = 3;
    generation.turnCounter = 3;
    dev.Track.rewind(generation);
    const generationSteps = dev.Track.rewindSteps(generation).value;

    const strengthening = dev.Track.createState({ objectiveIds: [1, 2], random: () => 0.9 });
    strengthening.currentTurn = 7;
    strengthening.turnCounter = 7;
    dev.Track.rewind(strengthening);
    const strengtheningSteps = dev.Track.rewindSteps(strengthening).value;

    const judgeGeneration = dev.Track.createState({ objectiveIds: [1, 2], random: () => 0.9 });
    judgeGeneration.currentTurn = 14;
    judgeGeneration.turnCounter = 14;
    judgeGeneration.judgeSummoned = true;
    judgeGeneration.judgeActivationStarted = true;
    dev.Track.rewind(judgeGeneration);
    const judgeGenerationSteps = dev.Track.rewindSteps(judgeGeneration).value;

    const judgeActivation = dev.Track.createState({ objectiveIds: [1, 2], random: () => 0.9 });
    judgeActivation.currentTurn = 17;
    judgeActivation.turnCounter = 17;
    judgeActivation.judgeSummoned = true;
    judgeActivation.judgeActivationStarted = true;
    dev.Track.rewind(judgeActivation);
    const judgeActivationSteps = dev.Track.rewindSteps(judgeActivation).value;
    return { generation: generationSteps.map(step => step.type), strengthening: strengtheningSteps.map(step => step.type), judgeGeneration: judgeGenerationSteps, judgeActivation: judgeActivationSteps };
  });
  expect(result.generation).toContain("generate-enemy");
  expect(result.strengthening).toContain("apply-strengthening");
  expect(result.judgeGeneration).toEqual([]);
  expect(result.judgeActivation).toHaveLength(1);
  expect(result.judgeActivation[0]).toMatchObject({ type: "activate-enemies", includeNormal: true, includeJudge: false });
});

test("Judge summon and scheduled activation follow the actual turn when the marker has been rewound", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn13 = dev.Track.createState({ objectiveIds: [1, 2], random: () => 0.9 });
    turn13.currentTurn = 12;
    turn13.turnCounter = 13;
    turn13.objectiveResults[2] = { stage: 2, objectiveId: 2, completed: true, penaltyApplied: false };
    const summonSteps = dev.Track.preparationSteps(turn13).value;

    const turn14 = dev.Track.createState({ objectiveIds: [1, 2], random: () => 0.9 });
    turn14.currentTurn = 12;
    turn14.turnCounter = 14;
    turn14.judgeSummoned = true;
    turn14.judgeActivationStarted = false;
    const activationSteps = dev.Track.preparationSteps(turn14).value;
    const actual13Summon = dev.Track.summonJudge(turn13);
    return { summonSteps: summonSteps.map(step => step.type), summonStepTurn: summonSteps.find(step => step.type === "summon-judge")?.turn, activationSteps, actual13Summon: actual13Summon.value };
  });
  expect(result.summonSteps).toContain("summon-judge");
  expect(result.summonStepTurn).toBe(13);
  expect(result.activationSteps.filter(step => step.type === "activate-enemies")).toHaveLength(1);
  expect(result.activationSteps.find(step => step.type === "activate-enemies")).toMatchObject({ turn: 14, includeNormal: false, includeJudge: true });
  expect(result.actual13Summon.alreadySummoned).toBe(false);
});

test("rewinding the visible marker does not roll back actual turn or reactivate an expired objective", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.Track.createState({ objectiveIds: [1, 3], random: () => 0.9 });
    track.currentTurn = 7;
    track.turnCounter = 7;
    track.objectiveResults[1] = { stage: 1, objectiveId: 1, completed: true, penaltyApplied: false };
    track.objectiveChecks[1] = true;
    const rewound = dev.Track.rewind(track);
    return {
      marker: track.currentTurn,
      actualTurn: track.turnCounter,
      stageOneActive: dev.Track.isStageActive(track, 1),
      stageTwoActive: dev.Track.isStageActive(track, 2),
      objectiveOne: track.objectiveResults[1],
      rewindOk: rewound.ok
    };
  });
  expect(result.marker).toBe(6);
  expect(result.actualTurn).toBe(7);
  expect(result.stageOneActive).toBe(false);
  expect(result.stageTwoActive).toBe(true);
  expect(result.objectiveOne).toMatchObject({ completed: true });
  expect(result.rewindOk).toBe(true);
});

test("the complete 18-turn track resolves both objectives and ends in a time defeat if Met Atron survives", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.Random.setProvider(() => 0);
    const track = dev.getTrackState();
    const turn = dev.getTurn();
    turn.character.maxHp = 100;
    turn.character.hp = 100;
    let preparationErrors = [];
    let objectiveResults = [];
    for (let actual = 1; actual <= 18; actual++) {
      if (turn.turnNumber !== actual) return { error: "turn-desync", actual, got: turn.turnNumber };
      const prepared = dev.TurnFlow.prepare(track, turn);
      if (!prepared.ok) preparationErrors.push(prepared.error.code);
      if (prepared.value?.defeat) return { error: "unexpected-preparation-defeat", actual };
      turn.phase = "ended";
      const advanced = dev.TurnFlow.advance(track, turn);
      if (!advanced.ok) return { error: advanced.error.code, actual };
      if (advanced.value.objectiveResolution) objectiveResults.push(advanced.value.objectiveResolution);
      if (actual === 18) {
        return {
          gameOver: advanced.value.gameOver,
          outcome: advanced.value.outcome,
          trackTurn: track.currentTurn,
          actualTurn: track.turnCounter,
          judgeSummoned: track.judgeSummoned,
          judgeDefeated: track.judgeDefeated,
          judgePenaltyCount: track.judgePenaltyCount,
          judgeInstances: dev.Enemies.getActive().filter(enemy => enemy.typeId === "met-atron").length,
          judgeActivationStarted: track.judgeActivationStarted,
          objectiveResults,
          preparationErrors
        };
      }
      Object.assign(turn, advanced.value.nextTurn);
    }
    return { error: "loop-ended-without-final-turn" };
  });
  expect(result).toMatchObject({
    gameOver: true,
    outcome: "defeat-time",
    trackTurn: 18,
    actualTurn: 18,
    judgeSummoned: true,
    judgeDefeated: false,
    judgePenaltyCount: 2,
    judgeInstances: 1,
    judgeActivationStarted: true,
    preparationErrors: []
  });
  expect(result.objectiveResults).toHaveLength(2);
  expect(result.objectiveResults.every(item => item.completed === false)).toBe(true);
});

test("the real turn flow resolves stage two at turn 12 and summons Met Atron in turn 13", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.Track.createState({ objectiveIds: [1, 3], random: () => 0.999999 });
    track.objectiveAssignments = { stage1: 1, stage2: 3 };
    track.currentTurn = 12;
    const turn12 = dev.Turn.start(dev.getTurn().character, { turnNumber: 12 }).value;
    turn12.phase = "ended";
    const advanced = dev.TurnFlow.advance(track, turn12);
    if (!advanced.ok) return { advanceError: advanced.error.code };
    const prepared = dev.TurnFlow.prepare(track, advanced.value.nextTurn);
    const judge = dev.Enemies.getJudge();
    return {
      advanceError: null,
      trackTurn: track.currentTurn,
      nextTurn: advanced.value.nextTurn.turnNumber,
      objective: advanced.value.objectiveResolution,
      penalty: track.judgePenaltyCount,
      preparation: prepared.ok ? prepared.value.steps : prepared.error.code,
      summoned: track.judgeSummoned,
      judge: judge && { typeId: judge.typeId, hp: judge.hp }
    };
  });
  expect(result.advanceError).toBeNull();
  expect(result.trackTurn).toBe(13);
  expect(result.nextTurn).toBe(13);
  expect(result.objective).toMatchObject({ stage: 2, objectiveId: 3, completed: false, penaltyApplied: true });
  expect(result.penalty).toBe(1);
  expect(result.preparation).toEqual(["announce-turn", "summon-judge"]);
  expect(result.summoned).toBe(true);
  expect(result.judge).toMatchObject({ typeId: "met-atron", hp: 16 });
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

test("stage objective resolver applies objective III failure and clears its operational progress", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState({ objectiveIds: [3, 4], random: () => 0.9 });
    state.currentTurn = 6;
    const resolution = track.resolveStageObjective(state, 1, { xp: 0 });
    return { result: resolution.value, check: state.objectiveChecks[1], progress: state.objectiveProgress.stage1, penalties: state.judgePenaltyCount };
  });
  expect(result.result).toMatchObject({ objectiveId: 3, completed: false, penaltyApplied: true });
  expect(result.check).toBe(false);
  expect(result.progress).toBeNull();
  expect(result.penalties).toBe(1);
});


test("predecessor objective fails at its deadline when the tribute was not offered", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState({ objectiveIds: [2, 1], random: () => 0.9 });
    state.objectiveAssignments = { stage1: 2, stage2: 1 };
    track.recordObjective2Milestone(state, 1, "enemyDefeated");
    track.recordObjective2Milestone(state, 1, "trapDisabled");
    state.currentTurn = 6;
    const resolution = track.resolveStageObjective(state, 1, { xp: 0 });
    return {
      completed: resolution.value?.completed,
      penaltyApplied: resolution.value?.penaltyApplied,
      check: state.objectiveChecks[1],
      penalties: state.judgePenaltyCount,
      cleared: state.objectiveProgress.stage1
    };
  });
  expect(result).toEqual({ completed: false, penaltyApplied: true, check: false, penalties: 1, cleared: null });
});

test("objective II resolution requires the enemy, trap, and predecessor-respect milestones", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const cases = [
      { enemyDefeated: false, trapDisabled: true, respectsPaid: true },
      { enemyDefeated: true, trapDisabled: false, respectsPaid: true },
      { enemyDefeated: true, trapDisabled: true, respectsPaid: false }
    ];
    return cases.map(milestones => {
      const state = track.createState({ objectiveIds: [2, 1], random: () => 0.9 });
      state.objectiveAssignments = { stage1: 2, stage2: 1 };
      state.currentTurn = 6;
      Object.assign(state.objectiveProgress.stage1, milestones);
      const resolution = track.resolveStageObjective(state, 1, { xp: 0 });
      return {
        completed: resolution.value?.completed,
        penaltyApplied: resolution.value?.penaltyApplied,
        judgePenaltyCount: state.judgePenaltyCount,
        progressCleared: state.objectiveProgress.stage1 === null
      };
    });
  });
  expect(result).toEqual([
    { completed: false, penaltyApplied: true, judgePenaltyCount: 1, progressCleared: true },
    { completed: false, penaltyApplied: true, judgePenaltyCount: 1, progressCleared: true },
    { completed: false, penaltyApplied: true, judgePenaltyCount: 1, progressCleared: true }
  ]);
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


test("all four objective entries can occupy either stage and selection never repeats one", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const pairs = new Set();
    const samples = [0.01, 0.34, 0.67, 0.99];
    for (const a of samples) for (const b of samples) for (const c of samples) {
      const values = [a, b, c];
      let index = 0;
      const selected = track.selectObjectives({ random: () => values[index++] });
      if (selected.ok) {
        if (selected.value.stage1 === selected.value.stage2) throw new Error("Se repitió un objetivo");
        pairs.add([selected.value.stage1, selected.value.stage2].sort().join("-"));
      }
    }
    return { ids: track.objectiveCatalog.map(item => item.id), enabled: track.objectiveCatalog.filter(item => item.enabled).map(item => item.id), pairs: [...pairs].sort() };
  });
  expect(result.ids).toEqual([1, 2, 3, 4]);
  expect(result.enabled).toEqual([1, 2, 3, 4]);
  expect(result.pairs).toEqual(["1-2", "1-3", "1-4", "2-3", "2-4", "3-4"]);
});

test("Echoes of Fate records three distinct echoes, delivers them once, and resolves its reward state", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState({ objectiveIds: [3, 4], random: () => 0.5 });
    state.objectiveAssignments = { stage1: 3, stage2: 4 };
    state.currentTurn = 3;
    const inactive = track.recordObjective3Echo(state, 2, "echoTrapRecovered", "trap");
    const first = track.recordObjective3Echo(state, 1, "echoTrapRecovered", "trap");
    const duplicate = track.recordObjective3Echo(state, 1, "echoTrapRecovered", "trap");
    const second = track.recordObjective3Echo(state, 1, "echoEnemyRecovered", "enemy");
    const earlyDelivery = track.deliverObjective3Echoes(state, 1, "judge");
    const third = track.recordObjective3Echo(state, 1, "echoPredecessorRecovered", "objective-1");
    const delivery = track.deliverObjective3Echoes(state, 1, "judge");
    const repeatedDelivery = track.deliverObjective3Echoes(state, 1, "judge");
    state.currentTurn = 6;
    const resolution = track.resolveStageObjective(state, 1, { hp: 5, maxHp: 10 });
    return { inactive: inactive.error?.code, first: first.value, duplicate: duplicate.value, second: second.value, earlyDelivery: earlyDelivery.error?.code, third: third.value, delivery: delivery.value, repeatedDelivery: repeatedDelivery.value, resolution: resolution.value, cleared: state.objectiveProgress.stage1, penalty: state.judgePenaltyCount };
  });
  expect(result.inactive).toBe("OBJECTIVE_STAGE_INACTIVE");
  expect(result.first.alreadyRecorded).toBe(false);
  expect(result.duplicate.alreadyRecorded).toBe(true);
  expect(result.second.allRecovered).toBe(false);
  expect(result.earlyDelivery).toBe("OBJECTIVE_ECHOES_INCOMPLETE");
  expect(result.third.allRecovered).toBe(true);
  expect(result.delivery.completed).toBe(true);
  expect(result.repeatedDelivery.alreadyDelivered).toBe(true);
  expect(result.resolution).toMatchObject({ objectiveId: 3, completed: true, penaltyApplied: false });
  expect(result.cleared).toBeNull();
  expect(result.penalty).toBe(0);
});

test("Echoes of Fate fails at the deadline when the three echoes were not delivered", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState({ objectiveIds: [3, 4], random: () => 0.5 });
    state.objectiveAssignments = { stage1: 3, stage2: 4 };
    state.currentTurn = 6;
    const resolved = track.resolveStageObjective(state, 1, { hp: 8, maxHp: 8 });
    return { result: resolved.value, penalty: state.judgePenaltyCount, progress: state.objectiveProgress.stage1 };
  });
  expect(result.result).toMatchObject({ objectiveId: 3, completed: false, penaltyApplied: true });
  expect(result.penalty).toBe(1);
  expect(result.progress).toBeNull();
});

test("Path of Threads counts five unique eligible rooms and grants its permanent movement effect", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState({ objectiveIds: [4, 3], random: () => 0.5 });
    state.objectiveAssignments = { stage1: 4, stage2: 3 };
    state.currentTurn = 4;
    const judge = track.recordObjective4RoomVisit(state, 1, 1, "judge");
    const linked = track.recordObjective4RoomVisit(state, 1, 2, "objective-1");
    const first = track.recordObjective4RoomVisit(state, 1, 3, "enemy");
    const duplicate = track.recordObjective4RoomVisit(state, 1, 3, "enemy");
    const second = track.recordObjective4RoomVisit(state, 1, 4, "trap");
    const third = track.recordObjective4RoomVisit(state, 1, 5, "objective-2");
    const fourth = track.recordObjective4RoomVisit(state, 1, 6, "enemy");
    const fifth = track.recordObjective4RoomVisit(state, 1, 7, "interaction");
    const character = { journeyMovementBonus: false };
    const completion = track.completeObjective4Journey(state, 1, character, "objective-1");
    state.currentTurn = 6;
    const count = state.objectiveProgress.stage1.visitedRoomPositions.length;
    const resolution = track.resolveStageObjective(state, 1, character);
    return { judge: judge.error?.code, linked: linked.error?.code, first: first.value, duplicate: duplicate.value, count, fourth: fourth.value, fifth: fifth.value, completion: completion.value, character, resolution: resolution.value };
  });
  expect(result.judge).toBe("OBJECTIVE_ROOM_EXCLUDED");
  expect(result.linked).toBe("OBJECTIVE_ROOM_EXCLUDED");
  expect(result.first.count).toBe(1);
  expect(result.duplicate.alreadyVisited).toBe(true);
  expect(result.count).toBe(5);
  expect(result.fifth.count).toBe(5);
  expect(result.completion.movementBonusGranted).toBe(true);
  expect(result.character.journeyMovementBonus).toBe(true);
  expect(result.resolution).toMatchObject({ objectiveId: 4, completed: true, penaltyApplied: false });
});

test("Path of Threads fails if the route is not completed at its deadline", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState({ objectiveIds: [4, 3], random: () => 0.5 });
    state.objectiveAssignments = { stage1: 4, stage2: 3 };
    [3, 4, 5, 6, 7].forEach(position => track.recordObjective4RoomVisit(state, 1, position, "enemy"));
    state.currentTurn = 6;
    const resolution = track.resolveStageObjective(state, 1, { journeyMovementBonus: false });
    return { resolution: resolution.value, penalty: state.judgePenaltyCount, cleared: state.objectiveProgress.stage1 };
  });
  expect(result.resolution).toMatchObject({ objectiveId: 4, completed: false, penaltyApplied: true });
  expect(result.penalty).toBe(1);
  expect(result.cleared).toBeNull();
});


test("Path of Threads adds one movement point to every die and preserves green armor reduction", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dungeon = window.FateweaverDev.getDungeon();
    dungeon.clearMovementPoints();
    const red = dungeon.beginMovement("red", { threadPathBonus: true });
    dungeon.clearMovementPoints();
    const blue = dungeon.beginMovement("blue", { threadPathBonus: true });
    dungeon.clearMovementPoints();
    const green = dungeon.beginMovement("green", { threadPathBonus: true });
    dungeon.clearMovementPoints();
    const reducedGreen = dungeon.beginMovement("green", { greenReduced: true, threadPathBonus: true });
    return { red: red.added, blue: blue.added, green: green.added, reducedGreen: reducedGreen.added };
  });
  expect(result).toEqual({ red: 2, blue: 2, green: 3, reducedGreen: 2 });
});

test("Path of Threads appears in the character effects and its movement note explains the green bonus", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev, turn = dev.getTurn();
    turn.phase = "actions";
    turn.dice[0].status = "available";
    turn.character.journeyMovementBonus = true;
    dev.show("character");
    dev.show("dungeon");
    return {
      effects: document.getElementById("character-effects")?.textContent || "",
      note: document.getElementById("dungeon-movement-note")?.textContent || ""
    };
  });
  expect(result.effects).toContain("Camino de los hilos");
  expect(result.note).toContain("verde: 3");
  expect(result.note).toContain("2 con armadura reductora");
});


test("objective III and IV completion APIs reject delivery or completion from the wrong room", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const state = track.createState({ objectiveIds: [3, 4], random: () => 0.5 });
    state.objectiveAssignments = { stage1: 3, stage2: 4 };
    state.currentTurn = 2;
    ["echoTrapRecovered", "echoEnemyRecovered", "echoPredecessorRecovered"].forEach((echo, index) => {
      track.recordObjective3Echo(state, 1, echo, ["trap", "enemy", "objective-1"][index]);
    });
    state.currentTurn = 8;
    [3, 4, 5, 6, 7].forEach(position => track.recordObjective4RoomVisit(state, 2, position, "enemy"));
    const wrongDelivery = track.deliverObjective3Echoes(state, 1, "interaction");
    const wrongCompletion = track.completeObjective4Journey(state, 2, { journeyMovementBonus: false }, "judge");
    return { wrongDelivery: wrongDelivery.error?.code, wrongCompletion: wrongCompletion.error?.code };
  });
  expect(result).toEqual({
    wrongDelivery: "OBJECTIVE_DELIVERY_ROOM_REQUIRED",
    wrongCompletion: "OBJECTIVE_COMPLETION_ROOM_REQUIRED"
  });
});


test("objectives III and IV also resolve correctly when assigned to stage two", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const echoes = track.createState({ objectiveIds: [1, 3], random: () => 0.5 });
    echoes.objectiveAssignments = { stage1: 1, stage2: 3 };
    echoes.currentTurn = 8;
    track.recordObjective3Echo(echoes, 2, "echoTrapRecovered", "trap");
    track.recordObjective3Echo(echoes, 2, "echoEnemyRecovered", "enemy");
    track.recordObjective3Echo(echoes, 2, "echoPredecessorRecovered", "objective-2");
    const delivered = track.deliverObjective3Echoes(echoes, 2, "judge");
    echoes.currentTurn = 12;
    const echoResolution = track.resolveStageObjective(echoes, 2, { hp: 4, maxHp: 10 });

    const route = track.createState({ objectiveIds: [1, 4], random: () => 0.5 });
    route.objectiveAssignments = { stage1: 1, stage2: 4 };
    route.currentTurn = 8;
    [3, 4, 5, 6, 7].forEach(position => track.recordObjective4RoomVisit(route, 2, position, "enemy"));
    const completed = track.completeObjective4Journey(route, 2, { journeyMovementBonus: false }, "objective-2");
    route.currentTurn = 12;
    const routeResolution = track.resolveStageObjective(route, 2, { journeyMovementBonus: true });
    return { delivered: delivered.value, echoResolution: echoResolution.value, completed: completed.value, routeResolution: routeResolution.value };
  });
  expect(result.delivered.completed).toBe(true);
  expect(result.echoResolution).toMatchObject({ stage: 2, objectiveId: 3, completed: true, penaltyApplied: false });
  expect(result.completed.movementBonusGranted).toBe(true);
  expect(result.routeResolution).toMatchObject({ stage: 2, objectiveId: 4, completed: true, penaltyApplied: false });
});


test("initial roll snapshot contains rolled dice but excludes dice exhausted before the roll", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("human").value;
    const turn = dev.Turn.start(character, { turnNumber: 1 }).value;
    const preExhausted = turn.dice[0].id;
    turn.dice[0].status = "exhausted";
    turn.preparation.resolved = true;
    const rolled = dev.Turn.completePreparation(turn);
    return {
      rolled: rolled.ok,
      snapshot: turn.initialAvailableDiceIds,
      unassigned: turn.dice.filter(die => die.status === "unassigned").map(die => die.id),
      preExhausted,
      preExhaustedStatus: turn.dice[0].status
    };
  });
  expect(result.rolled).toBe(true);
  expect(result.snapshot).toHaveLength(4);
  expect(result.snapshot).toEqual(result.unassigned);
  expect(result.snapshot).not.toContain(result.preExhausted);
  expect(result.preExhaustedStatus).toBe("exhausted");
});

test("Echoes reward reactivates only dice exhausted after the initial roll", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("human").value;
    const turn = dev.Turn.start(character, { turnNumber: 1 }).value;
    turn.dice[0].status = "exhausted";
    turn.preparation.resolved = true;
    dev.Turn.completePreparation(turn);
    const eligible = turn.initialAvailableDiceIds[0];
    turn.dice.find(die => die.id === eligible).status = "exhausted";
    const preRollExcluded = turn.dice.find(die => !turn.initialAvailableDiceIds.includes(die.id));
    const restored = dev.Dice.reactivateInitialExhausted(turn);
    return {
      eligible,
      restored: restored.value,
      eligibleStatus: turn.dice.find(die => die.id === eligible).status,
      excludedStatus: preRollExcluded?.status
    };
  });
  expect(result.restored).toEqual([result.eligible]);
  expect(result.eligibleStatus).toBe("available");
  if (result.excludedStatus) expect(result.excludedStatus).toBe("exhausted");
});

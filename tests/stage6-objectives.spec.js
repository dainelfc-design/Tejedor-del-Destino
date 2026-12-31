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

test("objective selection chooses two different enabled objectives", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    const selected = track.selectObjectives({ random: () => 0 });
    return { selected, catalog: track.objectiveCatalog };
  });
  expect(result.selected.ok).toBe(true);
  expect(result.selected.value.stage1).not.toBe(result.selected.value.stage2);
  expect(result.catalog.map(item => item.id)).toEqual([1, 2, 3, 4]);
  expect(result.catalog.every(item => item.enabled)).toBe(true);
  expect(result.catalog.some(item => item.id === result.selected.value.stage1)).toBe(true);
  expect(result.catalog.some(item => item.id === result.selected.value.stage2)).toBe(true);
});

test("objective selection accepts a future enabled pool but rejects invalid or undersized pools", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const track = window.FateweaverDev.Track;
    return {
      restricted: track.selectObjectives({ objectiveIds: [2, 4], random: () => 0.5 }),
      repeated: track.selectObjectives({ objectiveIds: [2, 2], random: () => 0 }),
      undersized: track.selectObjectives({ objectiveIds: [1], random: () => 0 }),
      unknown: track.selectObjectives({ objectiveIds: [1, 99], random: () => 0 })
    };
  });
  expect(result.restricted.ok).toBe(true);
  expect(new Set([result.restricted.value.stage1, result.restricted.value.stage2])).toEqual(new Set([2, 4]));
  expect(result.repeated.error.code).toBe("INVALID_OBJECTIVE_POOL");
  expect(result.undersized.error.code).toBe("INVALID_OBJECTIVE_POOL");
  expect(result.unknown.error.code).toBe("INVALID_OBJECTIVE_POOL");
});

test("objective assignments persist in the track state and appear in the objectives tab", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const state = dev.getTrackState();
    dev.show("objectives");
    return {
      assignments: state.objectiveAssignments,
      text: document.getElementById("objective-current-summary").textContent,
      next: document.getElementById("objective-next-summary").textContent
    };
  });
  expect(result.assignments.stage1).not.toBe(result.assignments.stage2);
  expect(result.text).toContain("Objetivo I");
  expect(result.text).toContain(result.assignments.stage1 === 1 ? "Recuperar la Reliquia Perdida" :
    result.assignments.stage1 === 2 ? "El destino roto" :
    result.assignments.stage1 === 3 ? "Los ecos del destino" : "El camino de los hilos");
  expect(result.next).toContain("Objetivo II");
});

test("turn-end confirmation is an internal modal and cancelling keeps the turn active", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.pendingEnd = { reason: "voluntary", confirmationRequired: true, lostDice: 2 };
    dev.showTurnEndConfirmation(2);
    const modal = document.querySelector("#turn-end-confirmation[role='presentation'] [role='dialog'][aria-modal='true']");
    const message = modal?.querySelector("p")?.textContent;
    modal?.querySelector("button.secondary")?.click();
    return { modalFound: Boolean(modal), message, phase: turn.phase, pendingEnd: turn.pendingEnd };
  });
  expect(result.modalFound).toBe(true);
  expect(result.message).toContain("Perderás 2 dados disponibles");
  expect(result.phase).toBe("actions");
  expect(result.pendingEnd).toBeNull();
  await expect(page.locator("#turn-end-confirmation")).toHaveCount(0);
});

test("confirming the internal turn-end modal ends the turn and consumes available dice", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.dice.forEach(die => { die.status = "available"; });
    turn.pendingEnd = { reason: "voluntary", confirmationRequired: true, lostDice: turn.dice.length };
    dev.showTurnEndConfirmation(turn.dice.length);
    document.querySelector("#turn-end-confirmation button:not(.secondary)")?.click();
    return { phase: turn.phase, statuses: turn.dice.map(die => die.status) };
  });
  expect(result.phase).toBe("ended");
  expect(result.statuses.every(status => status === "lost")).toBe(true);
  await expect(page.locator("#turn-end-confirmation")).toHaveCount(0);
});

test("objective checks resolve at the previous stage boundary and turn thirteen blocks for the Judge", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("human").value;
    const track = dev.Track.createState({ objectiveIds: [1, 2], random: () => 0.9 });
    track.currentTurn = 7;
    const turn7 = dev.Turn.start(character, { turnNumber: 7 }).value;
    const turn7Preparation = dev.TurnFlow.prepare(track, turn7);
    const turn7Roll = dev.Turn.completePreparation(turn7);

    track.currentTurn = 13;
    const turn13 = dev.Turn.start(character, { turnNumber: 13 }).value;
    const turn13Preparation = dev.TurnFlow.prepare(track, turn13);
    const turn13Roll = dev.Turn.completePreparation(turn13);
    return {
      turn7ObjectiveCheck: turn7.preparation.objectiveCheck,
      turn7Pending: turn7.preparation.externalPending,
      turn7Prepared: turn7Preparation.ok,
      turn7Rolled: turn7Roll.ok,
      turn13PreparationCode: turn13Preparation.error?.code,
      turn13RollCode: turn13Roll.error?.code,
      turn13Phase: turn13.phase
    };
  });
  expect(result).toEqual({
    turn7ObjectiveCheck: false,
    turn7Pending: false,
    turn7Prepared: true,
    turn7Rolled: true,
    turn13PreparationCode: "JUDGE_ENCOUNTER_NOT_IMPLEMENTED",
    turn13RollCode: "PREPARATION_EVENT_PENDING",
    turn13Phase: "preparation"
  });
});

test("normal enemy defense and counterattacks follow the active strengthening on the track", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    const read = turn => {
      track.currentTurn = turn;
      const enemy = dev.enemyDefinitionForTrack("warrior-skeleton");
      return { defense: enemy.defense, counterattack: enemy.counterattack };
    };
    return {
      before: read(5),
      first: read(6),
      second: read(12),
      third: read(15),
      afterRewind: read(5),
      catalog: dev.EnemyCatalog.find(enemy => enemy.id === "warrior-skeleton")
    };
  });

  expect(result.before).toEqual({ defense: 5, counterattack: { melee: 2, ranged: 1, magic: 1 } });
  expect(result.first).toEqual({ defense: 6, counterattack: { melee: 3, ranged: 2, magic: 2 } });
  expect(result.second).toEqual(result.first);
  expect(result.third).toEqual(result.first);
  expect(result.afterRewind).toEqual(result.before);
  expect(result.catalog.defense).toBe(5);
  expect(result.catalog.counterattack).toEqual({ melee: 2, ranged: 1, magic: 1 });
});

test("track enemy generation uses the visible starting Judge Chamber without exposing other hidden rooms", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    const judgeRoom = dungeon.cells.find(room => room.card.kind === "judge");
    const generated = dev.generateTrackEnemy();
    return {
      generated: generated.ok,
      generatedPosition: generated.ok ? generated.value.roomPosition : null,
      judgePosition: judgeRoom?.position,
      publicJudgeVisible: dungeon.getPublicMap().some(room => room.card?.kind === "judge"),
      activeEnemyCount: dev.Enemies.getActive().length
    };
  });

  expect(result.generated).toBe(true);
  expect(result.generatedPosition).toBe(result.judgePosition);
  expect(result.activeEnemyCount).toBe(1);
  expect(result.publicJudgeVisible).toBe(true);
});


test("judge chamber keeps Look at Destiny visible and explains the XP requirement", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.getTurn().phase = "actions";
    dev.show("dungeon");
    dev.renderDungeonRoomInteractions();
    const labels = [...document.querySelectorAll("#dungeon-interaction-controls button")].map(button => button.textContent.trim());
    document.querySelectorAll("#dungeon-interaction-controls button").forEach(button => {
      if (button.textContent.trim() === "Mirar al destino") button.click();
    });
    return {
      visible: labels.includes("Mirar al destino"),
      message: document.querySelector("#fateweaver-info-notification p")?.textContent
    };
  });
  expect(result.visible).toBe(true);
  expect(result.message).toBe("Lo siento, aún no cuentas con la experiencia necesaria para mirar o aprender alguno de tus destinos. regresa más tarde.");
});

test("judge chamber exposes the objective consultation in its interaction menu", async ({ page }) => {
  await loadGame(page);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.getTurn().phase = "actions";
    dev.show("dungeon");
    dev.renderDungeonRoomInteractions();
    const labels = [...document.querySelectorAll("#dungeon-interaction-controls button")].map(button => button.textContent.trim());
    return { visible: labels.includes("Consulta del Objetivo") };
  });
  expect(result.visible).toBe(true);
});

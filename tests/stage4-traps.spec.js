import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const gameFile = pathToFileURL(resolve(process.cwd(), "prototype/fateweaver.html")).href;

async function startGameInActions(page, race = "human") {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="' + race + '"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
  await page.evaluate(() => {
    const turn = window.FateweaverDev.getTurn();
    turn.phase = "actions";
    turn.dice.forEach(die => { die.status = "available"; die.value = 1; });
    window.FateweaverDev.show("dungeon");
  });
}

test("Stage 4 exposes the six trap definitions from the master rules", async ({ page }) => {
  await page.goto(gameFile);
  const traps = await page.evaluate(() => window.FateweaverDev.TrapRules.list());
  expect(traps.map(({ id, name }) => [id, name])).toEqual([
    ["room-01", "Dardos"],
    ["room-05", "Bola de fuego"],
    ["room-07", "Derrumbe"],
    ["room-10", "Foso de púas"],
    ["room-13", "Inestabilidad del destino"],
    ["room-15", "Roca rodante"]
  ]);
});

test("trap activation accepts the preferred attribute at any value", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const rules = window.FateweaverDev.TrapRules;
    const dice = [
      { id: "g1", color: "green", value: 1, status: "available" },
      { id: "b4", color: "blue", value: 4, status: "available" },
      { id: "g2", color: "green", value: 6, status: "exhausted" }
    ];
    return {
      darts: rules.getActivationOptions("room-01", dice, 0).map(d => d.id),
      fire: rules.getActivationOptions("room-05", dice, 0).map(d => d.id),
      rolling: rules.getActivationOptions("room-15", dice, 0).map(d => d.id)
    };
  });
  expect(result).toEqual({ darts: ["g1", "b4"], fire: ["b4"], rolling: ["b4"] });
});

test("Elf lowers the activation threshold only when Explorador is active", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const rules = window.FateweaverDev.TrapRules;
    const dice = [
      { id: "r3", color: "red", value: 3, status: "available" },
      { id: "r2", color: "red", value: 2, status: "available" },
      { id: "g1", color: "green", value: 1, status: "available" }
    ];
    return {
      human: rules.getActivationOptions("room-01", dice, 0).map(d => d.id),
      elf: rules.getActivationOptions("room-01", dice, -1).map(d => d.id)
    };
  });
  expect(result).toEqual({ human: ["g1"], elf: ["r3", "g1"] });
});

test("trap failure consequences match the rules table", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const rules = window.FateweaverDev.TrapRules;
    return Object.fromEntries(rules.list().map(trap => [trap.id, rules.getFailure(trap.id)]));
  });
  expect(result).toEqual({
    "room-01": { kind: "damage", amount: 3 },
    "room-05": { kind: "damage", amount: 3 },
    "room-07": { kind: "collapse" },
    "room-10": { kind: "damage", amount: 2 },
    "room-13": { kind: "instability-choice", damage: 3, exhaust: 2 },
    "room-15": { kind: "damage", amount: 3 }
  });
});

test("Half-orc damage reduction applies to trap damage and never below zero", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const rules = window.FateweaverDev.TrapRules;
    return {
      normal: rules.damageAfterReduction(3, { racialEffects: {} }),
      halfOrc: rules.damageAfterReduction(3, { racialEffects: { damageReduction: 2 } }),
      floor: rules.damageAfterReduction(2, { racialEffects: { damageReduction: 2 } })
    };
  });
  expect(result).toEqual({ normal: 3, halfOrc: 1, floor: 0 });
});

test("entering a trap requires and consumes one valid die before movement resumes", async ({ page }) => {
  await startGameInActions(page);
  await page.evaluate(() => window.FateweaverDev.enterDungeonRoom({ position: 2, card: { id: "room-01", kind: "trap" } }));
  await expect(page.locator("#dungeon-trap-resolution")).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Dardos" })).toBeVisible();
  await expect(page.locator("#dungeon-trap-resolution")).toHaveAttribute("aria-modal", "true");
  await page.getByRole("dialog", { name: "Dardos" }).getByRole("button", { name: "Destreza · 1" }).click();
  const state = await page.evaluate(() => ({
    green: window.FateweaverDev.getTurn().dice.find(d => d.color === "green").status,
    pending: window.FateweaverDev.getPendingTrapActivation().status
  }));
  expect(state).toEqual({ green: "exhausted", pending: "result" });
  await page.getByRole("button", { name: "Continuar movimiento" }).click();
  await expect(page.locator("#dungeon-trap-resolution")).toBeHidden();
});

test("failing Darts activation applies damage automatically without spending an invalid die", async ({ page }) => {
  await startGameInActions(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    // Keep this test independent of the randomly assigned objective.
    // Objective III can offer optional Echo recovery instead of automatic damage.
    dev.getTrackState().objectiveAssignments.stage1 = 1;
    turn.dice.find(d => d.color === "green").status = "exhausted";
    dev.enterDungeonRoom({ position: 2, card: { id: "room-01", kind: "trap" } });
  });
  const result = await page.evaluate(() => ({
    hp: window.FateweaverDev.getTurn().character.hp,
    pending: window.FateweaverDev.getPendingTrapActivation().status,
    available: window.FateweaverDev.getTurn().dice.filter(d => d.status === "available").length
  }));
  expect(result).toEqual({ hp: 7, pending: "result", available: 4 });
  await page.getByRole("button", { name: "Continuar movimiento" }).click();
});

test("Instability lets the player exhaust any two available dice instead of taking damage", async ({ page }) => {
  await startGameInActions(page);
  await page.evaluate(() => {
    window.FateweaverDev.getTrackState().objectiveAssignments.stage1 = 1;
    window.FateweaverDev.enterDungeonRoom({ position: 2, card: { id: "room-13", kind: "trap" } });
  });
  await expect(page.locator("#dungeon-trap-message")).toContainText("Elige recibir 3 de daño o agotar 2 dados");
  await page.locator("#dungeon-trap-dice .trap-die-choice").nth(0).click();
  await page.locator("#dungeon-trap-dice .trap-die-choice").nth(1).click();
  await page.getByRole("button", { name: "Agotar 2 dados" }).click();
  const result = await page.evaluate(() => ({
    hp: window.FateweaverDev.getTurn().character.hp,
    exhausted: window.FateweaverDev.getTurn().dice.filter(d => d.status === "exhausted").length,
    pending: window.FateweaverDev.getPendingTrapActivation().status
  }));
  expect(result).toEqual({ hp: 10, exhausted: 2, pending: "result" });
});

test("failing Derrumbe immediately advances to the next turn after ending the current one", async ({ page }) => {
  await startGameInActions(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    // Force the automatic-failure branch: all available dice are below 4.
    // Objective III is excluded because it can offer optional Echo recovery.
    dev.getTrackState().objectiveAssignments.stage1 = 1;
    dev.getTurn().dice.forEach(die => { die.value = 1; });
    dev.enterDungeonRoom({ position: 2, card: { id: "room-07", kind: "trap" } });
  });
  const result = await page.evaluate(() => ({
    phase: window.FateweaverDev.getTurn().phase,
    turnNumber: window.FateweaverDev.getTurn().turnNumber,
    trackTurn: window.FateweaverDev.getTrackState().currentTurn,
    dice: [...new Set(window.FateweaverDev.getTurn().dice.map(d => d.status))]
  }));
  expect(result).toEqual({ phase: "preparation", turnNumber: 2, trackTurn: 2, dice: ["unrolled"] });
  await expect(page.locator("#dungeon-trap-resolution")).toBeHidden();
  await expect(page.locator("#dungeon-trap-actions button")).toHaveCount(0);
});

test("moving into a newly revealed trap interrupts and resumes the same movement", async ({ page }) => {
  await startGameInActions(page);
  const targetPosition = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    const current = dungeon.getMovementState().position;
    const target = dungeon.cells.find(cell =>
      !cell.revealed && Math.abs(cell.x-current.x)+Math.abs(cell.y-current.y)===1 &&
      dungeon.validOrientations(cell.x,cell.y,current.x,current.y).length>0
    );
    if (!target) throw new Error("No hay una habitación adyacente sin revelar.");
    target.card = window.FateweaverDungeon.rooms.find(room => room.id === "room-01");
    const dx=target.x-current.x,dy=target.y-current.y,side=dx===1?"E":dx===-1?"W":dy===1?"S":"N",opposite={N:"S",E:"W",S:"N",W:"E"}[side];
    target.rotation=[0,90,180,270].find(rotation=>dungeon.openingsAt(target.card,rotation).includes(opposite));
    const turn = dev.getTurn();
    turn.dice.find(die => die.color === "red").value = 4;
    window.__trapMovementDie = turn.dice.find(die => die.color === "green").id;
    dev.renderDungeonView();
    return target.position;
  });
  await page.locator('#dungeon-grid .discoverable[data-position="' + targetPosition + '"]').click();
  await page.getByRole("button", { name: "Moverse", exact: true }).click();
  const movementDieId = await page.evaluate(() => window.__trapMovementDie);
  await page.locator('#dungeon-movement-die-options [data-die-id="' + movementDieId + '"]').click();
  await page.getByRole("button", { name: /Confirmar movimiento/ }).click();
  await expect(page.locator("#dungeon-map-orientation")).toHaveCount(0);
  await expect(page.locator("#dungeon-trap-resolution")).toBeVisible();
  const interrupted = await page.evaluate(() => ({
    room: window.FateweaverDev.getPendingTrapActivation().roomId,
    movementPoints: window.FateweaverDev.getDungeon().getMovementState().movementPoints
  }));
  expect(interrupted).toEqual({ room: "room-01", movementPoints: 1 });
  await page.getByRole("dialog", { name: "Dardos" }).getByRole("button", { name: "Fuerza · 4" }).click();
  await page.getByRole("button", { name: "Continuar movimiento" }).click();
  const resumed = await page.evaluate(() => ({
    movementPoints: window.FateweaverDev.getDungeon().getMovementState().movementPoints,
    pending: window.FateweaverDev.getPendingTrapActivation()
  }));
  expect(resumed).toEqual({ movementPoints: 1, pending: null });
});

test("new characters start with zero XP", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => ({
    human: window.FateweaverDev.Character.create("human").value.xp,
    elf: window.FateweaverDev.Character.create("elf").value.xp
  }));
  expect(result).toEqual({ human: 0, elf: 0 });
});

test("all six trap deactivation requirements match the master rules", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const rules = window.FateweaverDev.TrapRules;
    const dice = [
      { id: "r3", color: "red", value: 3, status: "available" },
      { id: "r4", color: "red", value: 4, status: "available" },
      { id: "g3", color: "green", value: 3, status: "available" },
      { id: "g4", color: "green", value: 4, status: "available" },
      { id: "b3", color: "blue", value: 3, status: "available" },
      { id: "b4", color: "blue", value: 4, status: "available" }
    ];
    return Object.fromEntries(rules.list().map(trap => [
      trap.id,
      rules.getDisableOptions(trap.id, dice, 0).map(die => die.id)
    ]));
  });
  expect(result).toEqual({
    "room-01": ["g4"],
    "room-05": ["b4"],
    "room-07": ["r4", "g4", "b4"],
    "room-10": [],
    "room-13": [],
    "room-15": ["r4"]
  });
});

test("the Thief bonus lowers all six deactivation thresholds without changing required colors", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const rules = window.FateweaverDev.TrapRules;
    const dice = [
      { id: "r3", color: "red", value: 3, status: "available" },
      { id: "r4", color: "red", value: 4, status: "available" },
      { id: "g3", color: "green", value: 3, status: "available" },
      { id: "g4", color: "green", value: 4, status: "available" },
      { id: "b3", color: "blue", value: 3, status: "available" },
      { id: "b4", color: "blue", value: 4, status: "available" }
    ];
    return Object.fromEntries(rules.list().map(trap => [
      trap.id,
      rules.getDisableOptions(trap.id, dice, -1).map(die => die.id)
    ]));
  });
  expect(result).toEqual({
    "room-01": ["g3", "g4"],
    "room-05": ["b3", "b4"],
    "room-07": ["r3", "r4", "g3", "g4", "b3", "b4"],
    "room-10": ["r4", "g4", "b4"],
    "room-13": ["r4", "g4", "b4"],
    "room-15": ["r3", "r4"]
  });
});

test("Instability requires confirmation before damage when fewer than two dice remain", async ({ page }) => {
  await startGameInActions(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.getTrackState().objectiveAssignments.stage1 = 1;
    const turn = dev.getTurn();
    turn.dice.forEach((die, index) => { if (index > 0) die.status = "exhausted"; });
    dev.enterDungeonRoom({ position: 2, card: { id: "room-13", kind: "trap" } });
  });
  await expect(page.locator("#dungeon-trap-message")).toContainText("Confirma que recibes 3 de daño");
  await page.getByRole("button", { name: "Confirmar y recibir daño" }).click();
  const result = await page.evaluate(() => ({
    hp: window.FateweaverDev.getTurn().character.hp,
    available: window.FateweaverDev.getTurn().dice.filter(d => d.status === "available").length,
    pending: window.FateweaverDev.getPendingTrapActivation().status
  }));
  expect(result).toEqual({ hp: 7, available: 1, pending: "result" });
});

test("an active trap triggers again on re-entry if it was not disabled", async ({ page }) => {
  await startGameInActions(page);
  await page.evaluate(() => {
    const turn = window.FateweaverDev.getTurn();
    turn.dice.forEach(die => { die.status = "exhausted"; });
    window.FateweaverDev.enterDungeonRoom({ position: 2, card: { id: "room-01", kind: "trap" } });
  });
  expect(await page.evaluate(() => window.FateweaverDev.getPendingTrapActivation().status)).toBe("result");
  await page.getByRole("button", { name: "Continuar movimiento" }).click();
  await page.evaluate(() => {
    const turn = window.FateweaverDev.getTurn();
    turn.dice.find(die => die.color === "green").status = "available";
    window.FateweaverDev.enterDungeonRoom({ position: 2, card: { id: "room-01", kind: "trap" } });
  });
  await expect(page.locator("#dungeon-trap-resolution")).toBeVisible();
  expect(await page.evaluate(() => window.FateweaverDev.getPendingTrapActivation().status)).toBe("activation");
});

test("successful trap deactivation consumes a valid die and grants exactly two XP", async ({ page }) => {
  await startGameInActions(page);
  await page.evaluate(() => {
    const turn = window.FateweaverDev.getTurn();
    turn.dice.find(d => d.color === "red").value = 4;
    turn.dice.find(d => d.color === "green").value = 4;
    window.FateweaverDev.enterDungeonRoom({ position: 2, card: { id: "room-01", kind: "trap" } });
  });
  await page.getByRole("dialog", { name: "Dardos" }).getByRole("button", { name: "Fuerza · 4" }).click();
  await page.getByRole("button", { name: "Intentar desactivar" }).click();
  await page.getByRole("dialog", { name: "Dardos" }).getByRole("button", { name: "Destreza · 4" }).click();
  const disabled = await page.evaluate(() => ({
    traps: window.FateweaverDev.getDisabledDungeonTraps(),
    green: window.FateweaverDev.getTurn().dice.find(d => d.color === "green").status,
    xp: window.FateweaverDev.getTurn().character.xp,
    pending: window.FateweaverDev.getPendingTrapActivation().status
  }));
  expect(disabled).toEqual({ traps: ["room-01"], green: "exhausted", xp: 0, pending: "reward-choice" });
  await page.getByRole("button", { name: "+2 XP" }).click();
  const rewarded = await page.evaluate(() => ({
    xp: window.FateweaverDev.getTurn().character.xp,
    pending: window.FateweaverDev.getPendingTrapActivation().status
  }));
  expect(rewarded).toEqual({ xp: 2, pending: "result" });
  await page.getByRole("button", { name: "Continuar movimiento" }).click();
  await page.evaluate(() => window.FateweaverDev.enterDungeonRoom({ position: 2, card: { id: "room-01", kind: "trap" } }));
  expect(await page.evaluate(() => ({
    xp: window.FateweaverDev.getTurn().character.xp,
    pending: window.FateweaverDev.getPendingTrapActivation()
  }))).toEqual({ xp: 2, pending: null });
});

test("trap equipment reward equips the top deck card and preserves unique equipment zones", async ({ page }) => {
  await startGameInActions(page);
  await page.evaluate(() => {
    const turn = window.FateweaverDev.getTurn();
    turn.character.deck = ["rapier"];
    turn.character.discard = [];
    turn.dice.find(d => d.color === "red").value = 4;
    turn.dice.find(d => d.color === "green").value = 4;
    window.FateweaverDev.enterDungeonRoom({ position: 2, card: { id: "room-01", kind: "trap" } });
  });
  await page.getByRole("dialog", { name: "Dardos" }).getByRole("button", { name: "Fuerza · 4" }).click();
  await page.getByRole("button", { name: "Intentar desactivar" }).click();
  await page.getByRole("dialog", { name: "Dardos" }).getByRole("button", { name: "Destreza · 4" }).click();
  await page.getByRole("button", { name: "Obtener equipo" }).click();
  await expect(page.locator("#dungeon-trap-message")).toContainText("Estoque");
  await page.getByRole("group", { name: "Ranura para equipar la pieza" }).getByRole("button", { name: "Mano principal" }).click();
  await page.getByRole("button", { name: "Equipar pieza" }).click();
  const result = await page.evaluate(() => {
    const c = window.FateweaverDev.getTurn().character;
    const zones = [
      ...Object.values(c.equipment).flat().filter(Boolean),
      ...c.deck,
      ...c.discard
    ];
    return {
      primary: c.equipment.primary,
      deck: c.deck,
      discard: c.discard,
      unique: zones.length === new Set(zones).size,
      status: window.FateweaverDev.getPendingTrapActivation().status
    };
  });
  expect(result).toEqual({
    primary: "rapier",
    deck: [],
    discard: ["light-sword"],
    unique: true,
    status: "result"
  });
});

test("two Thief set pieces reduce only the deactivation threshold by one", async ({ page }) => {
  await startGameInActions(page);
  await page.evaluate(() => {
    const turn = window.FateweaverDev.getTurn();
    turn.character.equipment = {
      primary: "rapier",
      secondary: "poison-dagger",
      armor: "light-armor",
      accessories: []
    };
    turn.dice.find(d => d.color === "red").value = 4;
    turn.dice.find(d => d.color === "green").value = 3;
    window.FateweaverDev.enterDungeonRoom({ position: 2, card: { id: "room-01", kind: "trap" } });
  });
  await page.getByRole("dialog", { name: "Dardos" }).getByRole("button", { name: "Fuerza · 4" }).click();
  await page.getByRole("button", { name: "Intentar desactivar" }).click();
  await page.getByRole("dialog", { name: "Dardos" }).getByRole("button", { name: "Destreza · 3" }).click();
  expect(await page.evaluate(() => window.FateweaverDev.getDisabledDungeonTraps())).toEqual(["room-01"]);
});

test("a trap cannot be disabled or rewarded a second time", async ({ page }) => {
  await startGameInActions(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.dice.find(d => d.color === "red").value = 4;
    turn.dice.find(d => d.color === "green").value = 4;
    dev.enterDungeonRoom({ position: 2, card: { id: "room-01", kind: "trap" } });
  });
  await page.getByRole("dialog", { name: "Dardos" }).getByRole("button", { name: "Fuerza · 4" }).click();
  await page.getByRole("button", { name: "Intentar desactivar" }).click();
  await page.getByRole("dialog", { name: "Dardos" }).getByRole("button", { name: "Destreza · 4" }).click();
  await page.getByRole("button", { name: "+2 XP" }).click();
  await page.getByRole("button", { name: "Continuar movimiento" }).click();
  await page.evaluate(() => window.FateweaverDev.enterDungeonRoom({ position: 2, card: { id: "room-01", kind: "trap" } }));
  const result = await page.evaluate(() => ({
    xp: window.FateweaverDev.getTurn().character.xp,
    disabled: window.FateweaverDev.getDisabledDungeonTraps(),
    pending: window.FateweaverDev.getPendingTrapActivation()
  }));
  expect(result).toEqual({ xp: 2, disabled: ["room-01"], pending: null });
});

test("the character tab displays the current XP total", async ({ page }) => {
  await startGameInActions(page);
  await page.evaluate(() => window.FateweaverDev.show("character"));
  await expect(page.locator("#character-tab-sheet")).toContainText("0 ⭐");
  await expect(page.locator("#character-tab-sheet .sheet-stats > .sheet-stat")).toHaveCount(5);
  await expect(page.locator("#character-tab-sheet .sheet-stats > .sheet-stat").nth(4)).toContainText("Experiencia");
});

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

test("confirming dice combinations enters the dungeon and keeps turn actions there", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const turn = window.FateweaverDev.getTurn();
    turn.phase = "combinations";
    window.FateweaverDev.renderDiceTurn();
  });

  await page.getByRole("button", { name: "Confirmar combinaciones" }).click();

  await expect(page.locator("#view-dungeon")).toBeVisible();
  await expect(page.locator("#view-dice")).toBeHidden();
  await expect(page.locator("#back-to-dice")).toHaveCount(0);
  await expect(page.locator("#dice-controls")).toHaveAttribute("id", "dice-controls");
  expect(await page.locator("#dice-controls").evaluate(node => node.parentElement.id)).toBe("dungeon-turn-controls");
  expect(await page.locator("#turn-racial").evaluate(node => node.parentElement.id)).toBe("dungeon-turn-controls");
});

test("the dungeon view can be rotated without changing the logical map", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.getTurn().phase = "actions";
    dev.show("dungeon");
    dev.renderDungeonView();
  });
  const grid = page.locator("#dungeon-grid");
  const logicalBefore = await page.evaluate(() => ({ map: window.FateweaverDev.getDungeon().getPublicMap().map(cell => ({ position: cell.position, x: cell.x, y: cell.y, revealed: cell.revealed, rotation: cell.card?.rotation, openings: cell.card?.openings })), connections: window.FateweaverDev.getDungeon().getConnections() }));
  const before = await grid.evaluate(node => getComputedStyle(node).transform);
  await page.getByRole("button", { name: /Girar vista/ }).click();
  await expect(grid).toHaveClass(/is-rotated/);
  await expect(page.locator("#dungeon-rotate-map")).toHaveAttribute("aria-pressed", "true");
  const after = await grid.evaluate(node => getComputedStyle(node).transform);
  expect(after).not.toBe(before);
  const logicalAfter = await page.evaluate(() => ({ map: window.FateweaverDev.getDungeon().getPublicMap().map(cell => ({ position: cell.position, x: cell.x, y: cell.y, revealed: cell.revealed, rotation: cell.card?.rotation, openings: cell.card?.openings })), connections: window.FateweaverDev.getDungeon().getConnections() }));
  expect(logicalAfter).toEqual(logicalBefore);
  await expect(grid.locator(".dungeon-room")).toHaveCount(16);
});

test("dungeon grid cells have equal dimensions and revealed rooms show their oriented exits", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const turn = window.FateweaverDev.getTurn();
    turn.phase = "actions";
    window.FateweaverDev.show("dungeon");
    window.FateweaverDev.renderDungeonView();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("#dungeon-map-viewport")).toBeVisible();
  expect(await page.locator("#dungeon-grid").evaluate(node => node.getBoundingClientRect().width)).toBeGreaterThan(await page.locator("#dungeon-map-viewport").evaluate(node => node.clientWidth));
  const judgeBackground = await page.locator("#dungeon-grid .dungeon-room--judge").evaluate(node => getComputedStyle(node,"::before").backgroundImage);
  expect(judgeBackground).toContain("radial-gradient");
  expect(judgeBackground).not.toContain("repeating-linear-gradient");
  await page.screenshot({ path: "test-results/dungeon-interface-review-mobile.png", fullPage: true });

  const geometry = await page.locator("#dungeon-grid .dungeon-room").evaluateAll(nodes =>
    nodes.map(node => {
      const rect = node.getBoundingClientRect();
      return { width: Math.round(rect.width * 100) / 100, height: Math.round(rect.height * 100) / 100 };
    })
  );
  expect(geometry).toHaveLength(16);
  expect(new Set(geometry.map(item => item.width)).size).toBe(1);
  expect(new Set(geometry.map(item => item.height)).size).toBe(1);
  const expectedJudgeDoors = await page.evaluate(() => { const dungeon=window.FateweaverDev.getDungeon(); const start=dungeon.getMovementState().position.position; return dungeon.getGeneratedConnections().filter(pair=>pair.includes(start)).length; });
  await expect(page.locator(".dungeon-room--judge .room-door")).toHaveCount(expectedJudgeDoors);
  await expect(page.locator(".dungeon-room--judge")).toHaveAttribute("aria-label", /Orientación: 0°/);
  expect(await page.locator("#dungeon-grid .dungeon-room-watermark").evaluateAll(nodes => nodes.every(node => node.getAttribute("aria-hidden") === "true" && node.querySelector("svg[aria-hidden='true'][focusable='false']")))).toBe(true);
  expect(await page.locator("#dungeon-grid .dungeon-player-token").evaluate(node => node.tagName)).toBe("BUTTON");
});

test("generated room orientation is fixed automatically and hidden until exploration", async ({ page }) => {
  await startGame(page);
  const hidden=await page.evaluate(()=>{
    const dungeon=window.FateweaverDev.getDungeon();
    return {connected:dungeon.isGeneratedMapConnected(),publicHidden:dungeon.getPublicMap().filter(cell=>!cell.revealed).every(cell=>!Object.hasOwn(cell,"card")),rotations:dungeon.cells.map(cell=>cell.rotation||0)};
  });
  expect(hidden.connected).toBe(true);
  expect(hidden.publicHidden).toBe(true);
  expect(hidden.rotations.every(rotation=>[0,90,180,270].includes(rotation))).toBe(true);
  await page.evaluate(() => {
    const dev=window.FateweaverDev,turn=dev.getTurn();
    turn.phase="actions";turn.dice.forEach(die=>{die.status="available";die.value=4});
    dev.show("dungeon");dev.renderDiceTurn();dev.renderDungeonView();
  });
  await page.locator("#dungeon-grid .discoverable").first().click();
  await page.getByRole("button",{name:"Moverse",exact:true}).click();
  await page.locator("#dungeon-movement-die-options .die-choice-button").first().click();
  await page.getByRole("button",{name:/Confirmar movimiento/}).click();
  await expect(page.locator("#dungeon-map-orientation")).toHaveCount(0);
  const revealed=await page.evaluate(()=>window.FateweaverDev.getDungeon().getPublicMap().find(cell=>cell.position===window.FateweaverDev.getDungeon().getMovementState().position.position).card);
  expect([0,90,180,270]).toContain(revealed.rotation);
  expect(revealed.openings.length).toBeGreaterThan(0);
});

test("appearance settings expose all five color palettes under the Apariencia section", async ({ page }) => {
  await startGame(page);
  await page.locator("#theme-toggle").click();
  const appearance = page.locator("#theme-appearance-title");
  await expect(appearance).toHaveText("Apariencia");
  const options = page.locator("#theme-menu .theme-options .theme-option");
  await expect(options).toHaveCount(5);
  await expect(options).toHaveText(["Azul", "Verde", "Rojo", "Gris", "Dorado"]);
  await expect(page.locator("#event-log-panel")).toBeVisible();
});

async function prepareGreenMovementRoute(page, secondRoomHidden) {
  await startGame(page);
  return page.evaluate(secondRoomHidden => {
    const dev = window.FateweaverDev;
    const dungeon = dev.getDungeon();
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.dice.forEach(die => { die.status = "available"; });
    const greenDie = turn.dice.find(die => die.color === "green");
    if (!greenDie) throw new Error("El turno no contiene un dado verde para probar el movimiento.");
    if (turn.character.equipment?.armor === "warrior-chest" || turn.character.equipment?.armor === "scale-armor") {
      throw new Error("El fixture necesita una armadura que no reduzca el movimiento verde.");
    }
    if (turn.character.journeyMovementBonus) {
      throw new Error("El fixture no debe incluir una bonificación adicional de movimiento.");
    }

    const start = dungeon.getMovementState().position;
    const hiddenCells = dungeon.cells.filter(cell => !cell.revealed && cell.position !== start.position);
    const connections = dungeon.getGeneratedConnections();
    const linked = (a, b) => connections.some(([from, to]) =>
      (from === a.position && to === b.position) || (from === b.position && to === a.position)
    );
    let route = null;
    for (const first of hiddenCells) {
      if (!dungeon.validOrientations(first.x, first.y, start.x, start.y).length) continue;
      const second = hiddenCells.find(candidate =>
        candidate.position !== first.position && linked(first, candidate)
      );
      if (second) {
        route = { first, second };
        break;
      }
    }
    if (!route) throw new Error("El mapa generado no contiene una ruta de dos habitaciones desde la posición inicial.");

    // Solo se normaliza el tipo de estas dos cartas de prueba; se conservan salidas y orientaciones.
    route.first.card = { ...route.first.card, kind: "interaction" };
    route.second.card = { ...route.second.card, kind: "interaction" };
    dungeon.reveal(route.first.x, route.first.y, start.x, start.y);
    if (!secondRoomHidden) dungeon.reveal(route.second.x, route.second.y, route.first.x, route.first.y);

    dev.show("dungeon");
    dev.renderDiceTurn();
    dev.renderDungeonView();
    return {
      firstPosition: route.first.position,
      secondPosition: route.second.position,
      greenDieId: greenDie.id,
      diceBefore: turn.dice.map(die => ({ id: die.id, color: die.color, status: die.status }))
    };
  }, secondRoomHidden);
}

test("a green movement die carries its remaining point through a second revealed room", async ({ page }) => {
  const setup = await prepareGreenMovementRoute(page, false);

  await page.locator('#dungeon-grid [data-position="' + setup.firstPosition + '"]').click();
  await page.locator("#dungeon-movement-die-options .die-choice-button.green").first().click();
  await expect(page.locator("#dungeon-start-movement")).toBeEnabled();
  await page.locator("#dungeon-start-movement").click();

  const afterFirstMove = await page.evaluate(() => ({
    movement: window.FateweaverDev.getDungeon().getMovementState(),
    dice: window.FateweaverDev.getTurn().dice.map(die => ({ id: die.id, color: die.color, status: die.status }))
  }));
  expect(afterFirstMove.movement.position.position).toBe(setup.firstPosition);
  expect(afterFirstMove.movement.movementPoints).toBe(1);
  expect(afterFirstMove.dice.find(die => die.id === setup.greenDieId).status).not.toBe("available");
  expect(afterFirstMove.dice.filter(die => die.id !== setup.greenDieId)).toEqual(
    setup.diceBefore.filter(die => die.id !== setup.greenDieId)
  );

  await page.locator('#dungeon-grid [data-position="' + setup.secondPosition + '"]').click();
  await expect(page.locator("#dungeon-start-movement")).toBeEnabled();
  await expect(page.locator('#dungeon-movement-die-options .die-choice-button[aria-pressed="true"]')).toHaveCount(0);
  await page.locator("#dungeon-start-movement").click();

  const afterSecondMove = await page.evaluate(() => ({
    movement: window.FateweaverDev.getDungeon().getMovementState(),
    dice: window.FateweaverDev.getTurn().dice.map(die => ({ id: die.id, color: die.color, status: die.status }))
  }));
  expect(afterSecondMove.movement.position.position).toBe(setup.secondPosition);
  expect(afterSecondMove.movement.movementPoints).toBe(0);
  expect(afterSecondMove.dice).toEqual(afterFirstMove.dice);
});

test("a green movement die uses its remaining point to reveal and enter a hidden second room", async ({ page }) => {
  const setup = await prepareGreenMovementRoute(page, true);

  await page.locator('#dungeon-grid [data-position="' + setup.firstPosition + '"]').click();
  await page.locator("#dungeon-movement-die-options .die-choice-button.green").first().click();
  await expect(page.locator("#dungeon-start-movement")).toBeEnabled();
  await page.locator("#dungeon-start-movement").click();

  const afterFirstMove = await page.evaluate(() => ({
    movement: window.FateweaverDev.getDungeon().getMovementState(),
    dice: window.FateweaverDev.getTurn().dice.map(die => ({ id: die.id, color: die.color, status: die.status }))
  }));
  expect(afterFirstMove.movement.position.position).toBe(setup.firstPosition);
  expect(afterFirstMove.movement.movementPoints).toBe(1);
  expect(afterFirstMove.dice.find(die => die.id === setup.greenDieId).status).not.toBe("available");
  expect(afterFirstMove.dice.filter(die => die.id !== setup.greenDieId)).toEqual(
    setup.diceBefore.filter(die => die.id !== setup.greenDieId)
  );

  await page.locator('#dungeon-grid [data-position="' + setup.secondPosition + '"]').click();
  await page.getByRole("button", { name: "Moverse", exact: true }).click();
  await expect(page.locator("#dungeon-start-movement")).toBeEnabled();
  await expect(page.locator('#dungeon-movement-die-options .die-choice-button[aria-pressed="true"]')).toHaveCount(0);
  await page.locator("#dungeon-start-movement").click();

  const afterSecondMove = await page.evaluate(() => ({
    movement: window.FateweaverDev.getDungeon().getMovementState(),
    current: window.FateweaverDev.getDungeon().getPublicMap().find(
      cell => cell.position === window.FateweaverDev.getDungeon().getMovementState().position.position
    ),
    dice: window.FateweaverDev.getTurn().dice.map(die => ({ id: die.id, color: die.color, status: die.status }))
  }));
  expect(afterSecondMove.movement.position.position).toBe(setup.secondPosition);
  expect(afterSecondMove.movement.movementPoints).toBe(0);
  expect(afterSecondMove.current.revealed).toBe(true);
  expect(afterSecondMove.dice).toEqual(afterFirstMove.dice);
});

test("Artesano reward inspection shows the new piece and equipped piece before the choice", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.character.raceId = "dwarf";
    turn.pendingRacialReward = true;
    dev.renderDiceTurn();
    dev.show("dungeon");
    dev.renderDungeonView();
  });
  await expect(page.locator("#turn-racial")).toBeVisible();
  await expect(page.locator(".dwarf-equipment-preview")).toBeVisible();
  await expect(page.locator(".dwarf-item-comparison")).toContainText("Equipado");
  await expect(page.locator(".dwarf-item-comparison")).toContainText("Nueva");
  await expect(page.locator(".dwarf-stat-deltas")).toContainText("Qué ganas o pierdes");
  await page.screenshot({ path: "test-results/artesano-equipment-comparison.png", fullPage: true });
});

test("character tab has five internal navigation sections and detailed equipped gear", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.getTurn().phase = "actions";
    dev.show("character");
  });
  await expect(page.locator("#character-section-navigation")).toBeVisible();
  expect(await page.locator("[data-character-section]").count()).toBe(5);
  await page.getByRole("button", { name: "Abrir navegación del personaje" }).click();
  await page.getByRole("button", { name: /Equipo equipado/ }).click();
  await expect(page.locator("#view-character #character-equipment")).toBeVisible();
  await expect(page.locator("#view-character #character-equipment")).toContainText("Espada");
  await expect(page.locator("#character-summary #review-character-equipment")).toBeAttached();
});

test("objective tab shows current and next conditions plus Judge base and live statistics", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.currentTurn = 1;
    track.turnCounter = 1;
    track.objectiveAssignments.stage1 = 1;
    track.objectiveAssignments.stage2 = 3;
    dev.getTurn().phase = "actions";
    dev.show("objectives");
  });
  await expect(page.locator("#objective-current-detail")).toContainText("Reliquia encontrada");
  await expect(page.locator("#objective-current-detail")).toContainText("Reliquia devuelta");
  await expect(page.locator("#objective-next-detail")).toContainText("Eco de la trampa");
  await expect(page.locator("#objective-next-detail")).toContainText("Tres ecos entregados");
  await expect(page.locator("#objective-judge-detail")).toContainText("Defensa: 6");
  await expect(page.locator("#objective-judge-detail")).toContainText("Daño de activación: 4");
});

test("the Judge card becomes the primary objective card at turn 13", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.currentTurn = 13;
    track.turnCounter = 13;
    track.judgeSummoned = true;
    dev.getTurn().phase = "actions";
    dev.show("objectives");
  });
  await expect(page.locator(".objective-cards > .objective-card:first-child #objective-judge-summary")).toContainText("Met Atron");
  expect(await page.locator("#objective-current-summary").evaluate(node => node.closest(".objective-card").hidden)).toBe(true);
  expect(await page.locator("#objective-history-summary").evaluate(node => !node.closest(".objective-card").hidden)).toBe(true);
});

test("the floating global settings control opens appearance options and closes after selection", async ({ page }) => {
  await startGame(page);
  await expect(page.locator("#theme-toggle")).toBeVisible();
  await page.locator("#theme-toggle").click();
  await expect(page.locator("#theme-menu")).toBeVisible();
  await page.getByRole("button", { name: "Verde" }).click();
  await expect(page.locator("#theme-menu")).toBeHidden();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "green");
});

test("objective consultation uses the approved narrative and correct remaining-turn count", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const track = dev.getTrackState();
    track.currentTurn = 1;
    track.turnCounter = 1;
    track.objectiveAssignments.stage1 = 1;
    dev.getTurn().phase = "actions";
    dev.show("dungeon");
    dev.renderDungeonView();
  });
  await page.locator("#dungeon-grid .current-room").click();
  await page.getByRole("button", { name: "Consulta del Objetivo" }).click();
  const body = await page.locator("#fateweaver-info-notification .notification-body").innerText();
  expect(body).toContain("Recuperar una reliquia oculta en la Sala de los Presagios");
  expect(body).toContain("Te quedan 6 turnos");
  expect(body).toContain("Reliquia Encontrada!");
  expect(body).not.toContain("\\n");
});

test("selecting an enemy token locates and highlights that enemy", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.character.equipment.primary = null;
    turn.character.equipment.secondary = null;
    const position = dev.getDungeon().getMovementState().position.position;
    dev.Enemies.generate(position, "track");
    turn.phase = "actions";
    dev.show("dungeon");
    dev.renderDungeonView();
  });
  const token = page.locator("#dungeon-grid .dungeon-enemy-token").first();
  await expect(token).toBeVisible();
  const enemyId = await token.getAttribute("data-enemy-id");
  const enemyName = (await token.getAttribute("aria-label")).replace(/^Localizar\s+/, "");
  await token.click();
  await expect(page.locator("#dungeon-grid .dungeon-enemy-token.enemy-token-focus")).toHaveCount(1);
  const enemyCard = page.locator("#dungeon-active-enemies [data-active-enemy-id]");
  await expect(enemyCard).toHaveCount(1);
  await expect(enemyCard).toHaveAttribute("data-active-enemy-id", enemyId);
  await expect(enemyCard).toContainText(enemyName);
  await expect(enemyCard).toHaveClass(/enemy-token-focus/);
});

async function expectSameRoomEnemyOpensCombat(page, weaponId, expectedMode) {
  await startGame(page);
  const setup = await page.evaluate(({ weaponId, expectedMode }) => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.phase = "actions";
    const position = dev.getDungeon().getMovementState().position.position;
    turn.character.equipment.primary = weaponId;
    turn.character.equipment.secondary = null;
    const enemy = dev.Enemies.generate(position, "track").value;
    const target = dev.Combat.getTargets().find(candidate => candidate.id === enemy.id);
    if (!target || !target.modes.includes(expectedMode)) {
      throw new Error("El enemigo de la misma habitación no quedó dentro del alcance " + expectedMode + ".");
    }
    dev.show("dungeon");
    dev.renderDungeonView();
    return { enemyId: enemy.id, enemyName: enemy.name, modes: target.modes };
  }, { weaponId, expectedMode });

  const token = page.locator('#dungeon-grid .dungeon-enemy-token[data-enemy-id="' + setup.enemyId + '"]');
  await expect(token).toHaveClass(/enemy-in-range/);
  await expect(token).toHaveAttribute("aria-label", "Atacar a " + setup.enemyName);
  await expect(page.locator("#dungeon-active-enemies .enemy-range-legend")).toBeVisible();
  await expect(page.locator('#dungeon-active-enemies [data-active-enemy-id="' + setup.enemyId + '"] .dungeon-enemy-token')).toHaveClass(/enemy-in-range/);
  await token.click();
  await expect(page.locator("#combat-overlay")).toBeVisible();
  await expect(page.locator("#combat-title")).toHaveText(setup.enemyName);
}

test("a same-room physical ranged target is illuminated and opens combat when its pawn is tapped", async ({ page }) => {
  await expectSameRoomEnemyOpensCombat(page, "throwing-dagger", "ranged");
});

test("a same-room magical target is illuminated and opens combat when its pawn is tapped", async ({ page }) => {
  await expectSameRoomEnemyOpensCombat(page, "magic-staff", "magic");
});

test("a same-room in-range enemy can also open combat from the room detail pawn", async ({ page }) => {
  await startGame(page);
  const setup = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.character.equipment.primary = "throwing-dagger";
    turn.character.equipment.secondary = null;
    const position = dev.getDungeon().getMovementState().position.position;
    const enemy = dev.Enemies.generate(position, "track").value;
    dev.show("dungeon");
    dev.renderDungeonView();
    return { enemyId: enemy.id, enemyName: enemy.name };
  });

  await page.locator("#dungeon-grid .current-room .dungeon-room-interact").click();
  const mapToken = page.locator('#dungeon-grid .current-room .dungeon-enemy-token[data-enemy-id="' + setup.enemyId + '"]');
  await expect(mapToken).toHaveClass(/enemy-in-range/);
  expect(await mapToken.evaluate(node => node.tagName)).toBe("BUTTON");
  await expect(mapToken.locator(".pawn-silhouette")).toHaveCount(1);
  expect(await mapToken.evaluate(node => getComputedStyle(node).boxShadow)).not.toBe("none");
  const playerToken = page.locator("#dungeon-grid .current-room .dungeon-player-token");
  expect(await playerToken.evaluate(node => node.tagName)).toBe("BUTTON");
  await expect(playerToken.locator(".pawn-silhouette")).toHaveCount(1);
  await expect(playerToken.locator(".pawn-silhouette")).toHaveAttribute("viewBox", "0 0 512 512");
  await expect(playerToken.locator(".pawn-silhouette")).toHaveAttribute("aria-hidden", "true");
  await expect(playerToken.locator(".pawn-silhouette")).toHaveAttribute("focusable", "false");
  await expect(playerToken.locator(".pawn-silhouette use")).toHaveAttribute("href", "#icon-player");
  const detailToken = page.locator('#dungeon-room-details .dungeon-enemy-token[data-enemy-id="' + setup.enemyId + '"]');
  await expect(detailToken).toHaveClass(/enemy-in-range/);
  expect(await detailToken.evaluate(node => node.tagName)).toBe("BUTTON");
  await expect(detailToken.locator(".pawn-silhouette")).toHaveCount(1);
  await expect(detailToken).toHaveAttribute("aria-label", "Atacar a " + setup.enemyName);
  await detailToken.click();
  await expect(page.locator("#combat-overlay")).toBeVisible();
  await expect(page.locator("#combat-title")).toHaveText(setup.enemyName);
});

test("the activity log offers a complete copy action from settings", async ({ page }) => {
  await startGame(page);
  await page.locator("#theme-toggle").click();
  await page.locator("#event-log-panel > summary").click();
  const quickCopy = page.locator("#copy-event-log");
  await expect(quickCopy).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async text => { window.__copiedEventLogText = text; } }
    });
    window.FateweaverDev.EventLog.append("prueba", "Evento de validación del registro.");
  });
  await quickCopy.click();
  await expect(quickCopy).toHaveText("Registro copiado");
  const copiedText = await page.evaluate(() => window.__copiedEventLogText || "");
  expect(copiedText).toContain("Evento de validación del registro.");
});


test("dungeon room gradients respond to each active theme palette", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.getTurn().phase = "actions";
    dev.show("dungeon");
    dev.renderDungeonView();
  });
  await page.locator("#dungeon-grid .current-room").click();
  await expect(page.locator("#dungeon-room-context")).toBeVisible();
  const palettes = await page.evaluate(() => {
    const room = document.querySelector("#dungeon-grid .dungeon-room--judge");
    const hidden = document.querySelector("#dungeon-grid .dungeon-room.hidden-room");
    const context = document.querySelector("#dungeon-room-context .dungeon-context-card");
    return ["blue", "green", "red", "gray", "gold"].map(theme => {
      document.body.dataset.theme = theme;
      const style = getComputedStyle(room,"::before");
      return {
        theme,
        background: style.backgroundImage,
        border: style.borderColor,
        hiddenBackground: getComputedStyle(hidden,"::before").backgroundColor,
        contextBackground: getComputedStyle(context).backgroundImage
      };
    });
  });
  expect(palettes).toHaveLength(5);
  expect(new Set(palettes.map(item => item.background)).size).toBe(5);
  expect(palettes.every(item => item.background.includes("radial-gradient"))).toBe(true);
  expect(new Set(palettes.map(item => item.hiddenBackground)).size).toBe(1);
  expect(new Set(palettes.map(item => item.contextBackground)).size).toBe(5);
});


test("the permanent status bar is exclusive to the dungeon view and refreshes live values", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const turn = dev.getTurn();
    turn.phase = "actions";
    turn.character.hp = 7;
    turn.character.xp = 2;
    dev.show("dungeon");
  });
  const bar = page.locator("#dungeon-status-bar");
  await expect(bar).toBeVisible();
  await expect(page.locator("#status-hp")).toHaveText("7/10 ❤️");
  await expect(page.locator("#dungeon-turn")).toHaveCount(0);
  await expect(page.locator("#dungeon-hp")).toHaveCount(0);
  await expect(page.locator("#dungeon-movement-points")).toBeVisible();
  for (const view of ["dice", "character", "objectives", "help"]) {
    await page.evaluate(viewName => window.FateweaverDev.show(viewName), view);
    await expect(bar).toBeHidden();
  }
  await page.evaluate(() => window.FateweaverDev.show("dungeon"));
  await expect(bar).toBeVisible();
  await page.evaluate(() => {
    const turn = window.FateweaverDev.getTurn();
    turn.character.hp = 6;
    turn.character.xp = 4;
    window.FateweaverDev.show("dungeon");
  });
  await expect(page.locator("#status-hp")).toHaveText("6/10 ❤️");
  await expect(page.locator("#status-xp")).toHaveText("4 ⭐");
  await page.evaluate(() => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo(0, Math.min(480, maxScroll));
  });
  const scrollY = await page.evaluate(() => window.scrollY);
  expect(scrollY).toBeGreaterThan(0);
  const sticky = await bar.evaluate(node => ({
    position: getComputedStyle(node).position,
    top: Math.round(node.getBoundingClientRect().top)
  }));
  expect(sticky.position).toBe("sticky");
  expect(sticky.top).toBe(0);
});


test("the room icon catalogue is embedded and watermarks remain decorative", async ({ page }) => {
  await startGame(page);
  await page.evaluate(() => {
    const dev = window.FateweaverDev;
    dev.getTurn().phase = "actions";
    dev.show("dungeon");
    dev.renderDungeonView();
  });
  const catalogue = await page.evaluate(() => {
    const registry = window.FateweaverDev.IconRegistry;
    const required = ["room.trap", "trap.darts", "trap.fireball", "trap.collapse", "trap.spikes", "trap.destiny-instability", "trap.rolling-rock", "room.enemy-reveal", "interaction.search", "room.judge", "interaction.teleport", "interaction.heal", "interaction.foresight-far", "interaction.convert", "interaction.revert", "interaction.force", "navigation.dungeon", "navigation.log", "navigation.appearance", "navigation.character", "navigation.objectives", "navigation.help", "fragment.default"];
    return { missing: required.filter(key => !registry[key]), badForesight: registry["interaction.foresight-far"]?.source !== "https://game-icons.net/1x1/lorc/spyglass.html", missingSymbols: Object.values(registry).filter(item => !document.getElementById(item.id)).length, credits: document.querySelectorAll("#icon-credits li").length, registered: Object.keys(registry).length, externalUses: [...document.querySelectorAll(".game-icon use")].filter(node => !node.getAttribute("href")?.startsWith("#")).length };
  });
  expect(catalogue.missing).toEqual([]);
  expect(catalogue.badForesight).toBe(false);
  expect(catalogue.missingSymbols).toBe(0);
  expect(catalogue.credits).toBe(catalogue.registered);
  expect(catalogue.externalUses).toBe(0);
  const watermark = page.locator("#dungeon-grid .dungeon-room-watermark").first();
  await expect(watermark).toBeVisible();
  await expect(watermark).toHaveCSS("pointer-events", "none");
  await expect(watermark.locator("svg")).toHaveAttribute("aria-hidden", "true");
  await expect(watermark.locator("svg")).toHaveAttribute("focusable", "false");
  const opacity = await watermark.evaluate(node => Number(getComputedStyle(node).opacity));
  expect(opacity).toBeGreaterThan(0);
  expect(opacity).toBeLessThan(0.5);
  const hiddenWatermark = page.locator("#dungeon-grid .dungeon-room.hidden-room .dungeon-room-watermark").first();
  await expect(hiddenWatermark).toBeVisible();
  await expect(hiddenWatermark.locator("use")).toHaveAttribute("href", "#icon-navigation-dungeon");
  await expect(page.locator('[data-main-tab="dungeon"] .global-nav-icon svg')).toBeAttached();
  await expect(page.locator("#theme-toggle .game-icon")).toBeAttached();
  await expect(page.locator("#event-log-panel summary .game-icon")).toBeAttached();
  const iconColors = await page.evaluate(() => ({
    appearance: getComputedStyle(document.querySelector("#theme-toggle .game-icon")).color,
    appearanceParent: getComputedStyle(document.querySelector("#theme-toggle")).color,
    log: getComputedStyle(document.querySelector("#event-log-panel summary .game-icon")).color,
    logParent: getComputedStyle(document.querySelector("#event-log-panel summary")).color
  }));
  expect(iconColors.appearance).toBe(iconColors.appearanceParent);
  expect(iconColors.log).toBe(iconColors.logParent);
});


test("enemy room reveals pulse pumpkin-mask before switching to open-chest", async ({ page }) => {
  await startGame(page);
  const position = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const hiddenEnemyRoom = dev.getDungeon().cells.find(room => !room.revealed && room.card.kind === "enemy");
    if (!hiddenEnemyRoom) throw new Error("No hay una habitación enemiga oculta en el mazo.");
    dev.getDungeon().revealRemote(hiddenEnemyRoom.position);
    dev.beginEnemyRoomRevealPresentation(hiddenEnemyRoom.position);
    dev.show("dungeon");
    dev.renderDungeonView();
    return hiddenEnemyRoom.position;
  });
  const tile = page.locator('#dungeon-grid [data-position="' + position + '"]');
  const watermark = tile.locator(".dungeon-room-watermark");
  await expect(watermark).toHaveClass(/is-revealing/);
  await expect(watermark.locator("use")).toHaveAttribute("href", "#icon-room-enemy-reveal");
  await expect(watermark.locator("use")).toHaveAttribute("href", "#icon-interaction-search", { timeout: 2000 });
  await expect(watermark).not.toHaveClass(/is-revealing/);
});


test("shared masonry walls use narrow doors confined to the wall and never reveal doors on hidden rooms", async ({ page }) => {
  await startGame(page);
  const route = await page.evaluate(() => {
    const dev=window.FateweaverDev, dungeon=dev.getDungeon(), turn=dev.getTurn();
    turn.phase="actions";
    const start=dungeon.getMovementState().position;
    const links=dungeon.getGeneratedConnections();
    const firstOptions=links.filter(pair=>pair.includes(start.position)).map(pair=>pair.find(position=>position!==start.position));
    let chosen=null;
    for(const firstPosition of firstOptions){
      const next=links.find(pair=>pair.includes(firstPosition)&&!pair.includes(start.position));
      if(next){chosen={firstPosition,secondPosition:next.find(position=>position!==firstPosition)};break;}
    }
    if(!chosen)throw new Error("No se encontró una ruta física de dos conexiones para la prueba de puertas.");
    const first=dungeon.cells.find(cell=>cell.position===chosen.firstPosition);
    const second=dungeon.cells.find(cell=>cell.position===chosen.secondPosition);
    dungeon.reveal(first.x,first.y,start.x,start.y);
    const dx=second.x-first.x,dy=second.y-first.y;
    const side=dy===-1?"N":dx===1?"E":dy===1?"S":"W";
    dev.show("dungeon");dev.renderDungeonView();
    return {firstPosition:first.position,secondPosition:second.position,side};
  });
  const grid=page.locator("#dungeon-grid");
  const revealed=grid.locator('[data-position="'+route.firstPosition+'"]');
  const hidden=grid.locator('[data-position="'+route.secondPosition+'"]');
  const door=revealed.locator(".room-door-"+route.side.toLowerCase());
  await expect(door).toHaveCount(1);
  await expect(hidden.locator(".room-door")).toHaveCount(0);
  await expect(hidden).toHaveClass(/hidden-room/);
  await expect(grid.locator(".dungeon-corridor")).toHaveCount(0);
  const geometry=await page.evaluate(({firstPosition,secondPosition,side})=>{
    const grid=document.querySelector("#dungeon-grid");
    const room=grid.querySelector('[data-position="'+firstPosition+'"]');
    const hidden=grid.querySelector('[data-position="'+secondPosition+'"]');
    const opening=room.querySelector(".room-door-"+side.toLowerCase());
    const rr=room.getBoundingClientRect(),dr=opening.getBoundingClientRect(),hr=hidden.getBoundingClientRect();
    const horizontal=side==="N"||side==="S";
    const ratio=horizontal?dr.width/rr.width:dr.height/rr.height;
    const wall=parseFloat(getComputedStyle(room,"::before").top);
    const confined=side==="N"?dr.top>=rr.top-0.5&&dr.bottom<=rr.top+wall+0.5:
      side==="S"?dr.bottom<=rr.bottom+0.5&&dr.top>=rr.bottom-wall-0.5:
      side==="E"?dr.right<=rr.right+0.5&&dr.left>=rr.right-wall-0.5:
      dr.left>=rr.left-0.5&&dr.right<=rr.left+wall+0.5;
    return {gap:getComputedStyle(grid).gap,margin:getComputedStyle(room).margin,ratio,wall,confined,adjacent:side==="N"?Math.abs(rr.top-hr.bottom)<1:side==="S"?Math.abs(rr.bottom-hr.top)<1:side==="E"?Math.abs(rr.right-hr.left)<1:Math.abs(rr.left-hr.right)<1,pointerEvents:getComputedStyle(opening).pointerEvents};
  },route);
  expect(geometry.gap).toBe("0px");
  expect(geometry.margin).toBe("0px");
  expect(geometry.ratio).toBeGreaterThanOrEqual(0.10);
  expect(geometry.ratio).toBeLessThanOrEqual(0.15);
  expect(geometry.wall).toBe(8);
  expect(geometry.confined).toBe(true);
  expect(geometry.adjacent).toBe(true);
  expect(geometry.pointerEvents).toBe("none");

  await page.evaluate(({firstPosition,secondPosition})=>{
    const dev=window.FateweaverDev,dungeon=dev.getDungeon();
    const first=dungeon.cells.find(cell=>cell.position===firstPosition);
    const second=dungeon.cells.find(cell=>cell.position===secondPosition);
    dungeon.reveal(second.x,second.y,first.x,first.y);
    dev.renderDungeonView();
  },route);
  const opposite=({n:"s",e:"w",s:"n",w:"e"})[route.side.toLowerCase()];
  const secondDoor=hidden.locator(".room-door-"+opposite);
  await expect(door).toHaveCount(1);
  await expect(secondDoor).toHaveCount(1);
  const aligned=await page.evaluate(({firstPosition,secondPosition,side,opposite})=>{
    const grid=document.querySelector("#dungeon-grid");
    const first=grid.querySelector('[data-position="'+firstPosition+'"] .room-door-'+side.toLowerCase()).getBoundingClientRect();
    const second=grid.querySelector('[data-position="'+secondPosition+'"] .room-door-'+opposite).getBoundingClientRect();
    return side==="N"||side==="S"
      ? Math.abs(first.left-second.left)<0.5&&Math.abs(first.width-second.width)<0.5
      : Math.abs(first.top-second.top)<0.5&&Math.abs(first.height-second.height)<0.5;
  },{...route,opposite});
  expect(aligned).toBe(true);
});

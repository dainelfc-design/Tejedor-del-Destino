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
    const empty = dev.Dice.reroll(state, []);
    const remainingAfterEmpty = state.rerollsRemaining;
    const before = state.dice.map(d => d.value);
    dev.Dice.reroll(state, [state.dice[0].id]);
    const afterFirst = state.dice.map(d => d.value);
    dev.Dice.reroll(state, [state.dice[1].id]);
    const afterSecond = state.dice.map(d => d.value);
    const third = dev.Dice.reroll(state, [state.dice[2].id]);
    dev.Random.useDefault();
    return { before, afterFirst, afterSecond, emptyOk: empty.ok, remainingAfterEmpty, thirdOk: third.ok, remaining: state.rerollsRemaining, phaseAfterSecond: state.phase };
  });
  expect(result.before).toEqual([1, 2, 3, 4, 5]);
  expect(result.afterFirst).toEqual([6, 2, 3, 4, 5]);
  expect(result.afterSecond).toEqual([6, 1, 3, 4, 5]);
  expect(result.emptyOk).toBe(false);
  expect(result.remainingAfterEmpty).toBe(2);
  expect(result.thirdOk).toBe(false);
  expect(result.remaining).toBe(0);
  expect(result.phaseAfterSecond).toBe("combinations");
});

test("combination discovery returns exact candidate dice without reserving them", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("human").value;
    const state = dev.Dice.createTurn(character);
    state.dice.forEach((die, index) => { die.value = [2, 2, 3, 4, 5][index]; die.status = "unassigned"; });
    state.phase = "rerolling";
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
    [4, 4, 4, 2, 2].forEach((value, i) => { state.dice[i].value = value; state.dice[i].status = "unassigned"; });
    state.phase = "rerolling";
    dev.Dice.finishRerolls(state);
    const triple = dev.Dice.selectCombination(state, { type: "triple", diceIds: state.dice.slice(0, 3).map(d => d.id) });
    const overlap = dev.Dice.selectCombination(state, { type: "pair", diceIds: [state.dice[0].id, state.dice[3].id] });
    const pair = dev.Dice.selectCombination(state, { type: "pair", diceIds: state.dice.slice(3, 5).map(d => d.id) });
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

test("combination choices remain provisional, reversible, and cannot overlap", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const state = dev.Dice.createTurn(dev.Character.create("human").value);
    [2, 2, 3, 3, 4].forEach((value, i) => { state.dice[i].value = value; state.dice[i].status = "unassigned"; });
    state.phase = "rerolling";
    dev.Dice.finishRerolls(state);
    const pairA = { type: "pair", diceIds: state.dice.slice(0, 2).map(d => d.id) };
    const pairB = { type: "pair", diceIds: state.dice.slice(2, 4).map(d => d.id) };
    const straight = { type: "straight3", diceIds: state.dice.slice(0, 3).map(d => d.id) };
    const first = dev.Dice.selectCombination(state, pairA);
    const provisional = state.dice.map(d => d.status);
    const removed = dev.Dice.selectCombination(state, pairA);
    const afterRemove = state.dice.map(d => d.status);
    const chooseA = dev.Dice.selectCombination(state, pairA);
    const chooseB = dev.Dice.selectCombination(state, pairB);
    const overlap = dev.Dice.selectCombination(state, straight);
    const selectedCount = state.pendingCombinations.length;
    const beforeConfirm = state.dice.map(d => d.status);
    const finished = dev.Dice.finishCombinations(state);
    return {
      first: first.ok, provisional,
      removed: removed.ok, pendingAfterRemove: state.pendingCombinations.length === 0,
      afterRemove, chooseA: chooseA.ok, chooseB: chooseB.ok,
      overlap: overlap.ok, selectedCount, beforeConfirm,
      finished: finished.ok, available: state.dice.filter(d => d.status === "available").length,
      inactive: state.dice.filter(d => d.status === "inactive").length
    };
  });
  expect(result.first).toBe(true);
  expect(result.provisional).toEqual(["unassigned", "unassigned", "unassigned", "unassigned", "unassigned"]);
  expect(result.removed).toBe(true);
  expect(result.pendingAfterRemove).toBe(true);
  expect(result.afterRemove).toEqual(["unassigned", "unassigned", "unassigned", "unassigned", "unassigned"]);
  expect(result.chooseA).toBe(true);
  expect(result.chooseB).toBe(true);
  expect(result.overlap).toBe(false);
  expect(result.selectedCount).toBe(2);
  expect(result.beforeConfirm).toEqual(["unassigned", "unassigned", "unassigned", "unassigned", "unassigned"]);
  expect(result.finished).toBe(true);
  expect(result.available).toBe(4);
  expect(result.inactive).toBe(1);
});

test("dice can be spent only once and spent dice become exhausted", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const state = dev.Dice.createTurn(dev.Character.create("human").value);
    [1, 1, 2, 3, 4].forEach((value, i) => { state.dice[i].value = value; state.dice[i].status = "unassigned"; });
    state.phase = "rerolling";
    dev.Dice.finishRerolls(state);
    dev.Dice.selectCombination(state, { type: "pair", diceIds: state.dice.slice(0, 2).map(d => d.id) });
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
    [1, 1, 2, 3, 4].forEach((value, i) => { state.dice[i].value = value; state.dice[i].status = "unassigned"; });
    state.phase = "rerolling";
    dev.Dice.finishRerolls(state);
    dev.Dice.selectCombination(state, { type: "pair", diceIds: state.dice.slice(0, 2).map(d => d.id) });
    dev.Dice.finishCombinations(state);
    const request = dev.Turn.requestEnd(state, "voluntary");
    const cancelled = dev.Turn.resolveEnd(state, false);
    const stillAvailable = state.dice.filter(d => d.status === "available").length;
    const requestAgain = dev.Turn.requestEnd(state, "voluntary");
    const confirmed = dev.Turn.resolveEnd(state, true);
    return { requiresConfirmation: request.value.confirmationRequired, cancelled: cancelled.ok, stillAvailable, confirmed: confirmed.ok, phase: state.phase };
  });
  expect(result).toEqual({ requiresConfirmation: true, cancelled: true, stillAvailable: 2, confirmed: true, phase: "ended" });
});

test("collapse ends the turn immediately without confirmation", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const state = dev.Dice.createTurn(dev.Character.create("human").value);
    const outcome = dev.Turn.requestEnd(state, "collapse");
    return { ok: outcome.ok, confirmationRequired: outcome.value.confirmationRequired, phase: state.phase };
  });
  expect(result).toEqual({ ok: true, confirmationRequired: false, phase: "ended" });
});


test("all nine combination families are recognized exactly", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const samples = {
      pair: [2, 2, 4, 5, 6],
      twoPairs: [2, 2, 5, 5, 6],
      triple: [3, 3, 3, 5, 6],
      four: [4, 4, 4, 4, 6],
      five: [5, 5, 5, 5, 5],
      full: [2, 2, 2, 6, 6],
      straight3: [1, 2, 3, 5, 5],
      straight4: [1, 2, 3, 4, 6],
      straight5: [1, 2, 3, 4, 5]
    };
    return Object.entries(samples).map(([type, values]) => {
      const state = dev.Dice.createTurn(dev.Character.create("human").value);
      values.forEach((value, i) => { state.dice[i].value = value; state.dice[i].status = "unassigned"; });
      state.phase = "rerolling";
    dev.Dice.finishRerolls(state);
      return [type, dev.Dice.findCombinations(state).some(c => c.type === type && c.diceIds.length === values.filter((_, i) => i < ({pair:2,twoPairs:4,triple:3,four:4,five:5,full:5,straight3:3,straight4:4,straight5:5})[type]).length)];
    });
  });
  expect(result.every(([, found]) => found)).toBe(true);
});

test("turn preparation precedes the initial roll", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("human").value;
    const started = dev.Turn.start(character, { turnNumber: 3 });
    const before = { phase: started.value.phase, values: started.value.dice.map(d => d.value) };
    const track = dev.Track.createState({ objectiveIds: [1, 2], random: () => 0.9 });
    track.currentTurn = 3;
    const preparation = dev.TurnFlow.prepare(track, started.value);
    const prepared = preparation.ok && dev.Turn.completePreparation(started.value);
    return { before, prepared: prepared.ok, after: started.value.phase, allRolled: started.value.dice.every(d => Number.isInteger(d.value)) };
  });
  expect(result.before).toEqual({ phase: "preparation", values: [null, null, null, null, null] });
  expect(result.prepared).toBe(true);
  expect(result.after).toBe("rerolling");
  expect(result.allRolled).toBe(true);
});

test("racial turn effects trigger only from confirmed combinations", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const create = (race, values, type, count, character = null) => {
      const state = dev.Dice.createTurn(character || dev.Character.create(race).value);
      values.forEach((value, i) => { state.dice[i].value = value; state.dice[i].status = "unassigned"; });
      state.phase = "rerolling";
    dev.Dice.finishRerolls(state);
      const ids = state.dice.slice(0, count).map(d => d.id);
      const confirmed = dev.Dice.selectCombination(state, { type, diceIds: ids });
      dev.Dice.finishCombinations(state);
      return { state, confirmed };
    };
    const human = create("human", [3, 3, 3, 2, 5], "triple", 3).state;
    const orc = create("half-orc", [2, 2, 2, 5, 5], "full", 5).state;
    const elf = create("elf", [1, 2, 3, 4, 5], "straight3", 3).state;
    const dwarfCharacter = dev.Character.create("dwarf").value;
    dwarfCharacter.deck = ["hide-armor"];
    const dwarf = dev.Dice.createTurn(dwarfCharacter);
    [2, 2, 3, 3, 4].forEach((v, i) => { dwarf.dice[i].value = v; dwarf.dice[i].status = "unassigned"; });
    dwarf.phase = "rerolling";
    dev.Dice.finishRerolls(dwarf);
    dev.Dice.selectCombination(dwarf, { type: "pair", diceIds: dwarf.dice.slice(0, 2).map(d => d.id) });
    dev.Dice.selectCombination(dwarf, { type: "pair", diceIds: dwarf.dice.slice(2, 4).map(d => d.id) });
    dev.Dice.finishCombinations(dwarf);
    const gnome = create("gnome", [1, 2, 3, 4, 5], "straight5", 5).state;
    const gnomeChange = dev.Dice.changeGnomeValues(gnome, Object.fromEntries(gnome.pendingGnomeDice.map(id => [id, 6])));
    const humanChoice = dev.Dice.resolveRacialChoice(human, "attack");
    const fairyCharacter = dev.Character.create("fairy").value;
    fairyCharacter.hp = 4;
    const fairy = dev.Dice.createTurn(fairyCharacter);
    [6, 6, 6, 6, 6].forEach((v, i) => { fairy.dice[i].value = v; fairy.dice[i].status = "unassigned"; });
    fairy.phase = "rerolling";
    dev.Dice.finishRerolls(fairy);
    dev.Dice.selectCombination(fairy, { type: "five", diceIds: fairy.dice.map(d => d.id) });
    dev.Dice.finishCombinations(fairy);
    return {
      humanChoice: human.pendingRacialChoice,
      humanAttack: humanChoice.ok ? human.racialEffects.adaptability.attack : 0,
      elfModifier: elf.racialEffects.trapOvercomeModifier,
      dwarfReward: dwarf.pendingRacialReward,
      gnomeChanged: gnomeChange.ok && gnome.pendingGnomeDice.length === 0 && gnome.dice.every(d => d.value === 6),
      orcReduction: orc.racialEffects.damageReduction,
      fairyHp: fairyCharacter.hp,
      fairyHealed: fairy.racialEffects.healed
    };
  });
  expect(result).toEqual({ humanChoice: null, humanAttack: 1, elfModifier: -1, dwarfReward: true, gnomeChanged: true, orcReduction: 2, fairyHp: 9, fairyHealed: 5 });
});

test("Elf Explorer activates only from an exact three-die straight", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const activate = (values, type, count) => {
      const state = dev.Dice.createTurn(dev.Character.create("elf").value);
      values.forEach((value, i) => { state.dice[i].value = value; state.dice[i].status = "unassigned"; });
      state.phase = "rerolling";
      dev.Dice.finishRerolls(state);
      const confirmed = dev.Dice.selectCombination(state, { type, diceIds: state.dice.slice(0, count).map(d => d.id) });
      dev.Dice.finishCombinations(state);
      return { confirmed: confirmed.ok, modifier: state.racialEffects.trapOvercomeModifier };
    };
    return {
      straight3: activate([1, 2, 3, 5, 6], "straight3", 3),
      straight4: activate([1, 2, 3, 4, 6], "straight4", 4),
      straight5: activate([1, 2, 3, 4, 5], "straight5", 5)
    };
  });
  expect(result).toEqual({
    straight3: { confirmed: true, modifier: -1 },
    straight4: { confirmed: true, modifier: 0 },
    straight5: { confirmed: true, modifier: 0 }
  });
});

test("Human Adaptability requires a confirmed triple and offers attack or defense", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const state = dev.Dice.createTurn(dev.Character.create("human").value);
    state.dice.forEach((d, i) => { d.value = [4, 4, 4, 2, 6][i]; d.status = "unassigned"; });
    state.phase = "rerolling";
    dev.Dice.finishRerolls(state);
    const confirmed = dev.Dice.selectCombination(state, { type: "triple", diceIds: state.dice.slice(0, 3).map(d => d.id) });
    dev.Dice.finishCombinations(state);
    const options = state.pendingRacialChoice?.options;
    const attack = dev.Dice.resolveRacialChoice(state, "attack");
    return { confirmed: confirmed.ok, options, attack: attack.ok, effect: state.racialEffects.adaptability, pending: state.pendingRacialChoice };
  });
  expect(result).toEqual({ confirmed: true, options: ["attack", "defense"], attack: true, effect: { attack: 1, defense: 0 }, pending: null });
});

test("Dwarf Artisan rewards two confirmed combinations and permits a discard-pile choice", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("dwarf").value;
    character.deck = ["light-sword"];
    character.discard = ["shortbow"];
    const state = dev.Dice.createTurn(character);
    state.dice.forEach((d, i) => { d.value = [2, 2, 5, 5, 6][i]; d.status = "unassigned"; });
    state.phase = "rerolling";
    dev.Dice.finishRerolls(state);
    const first = dev.Dice.selectCombination(state, { type: "pair", diceIds: state.dice.slice(0, 2).map(d => d.id) });
    const second = dev.Dice.selectCombination(state, { type: "pair", diceIds: state.dice.slice(2, 4).map(d => d.id) });
    dev.Dice.finishCombinations(state);
    const pending = state.pendingRacialReward;
    const reward = dev.Dice.resolveDwarfReward(state, { source: "discard", itemId: "shortbow", action: "discard" });
    return { first: first.ok, second: second.ok, pending, reward: reward.ok, cleared: !state.pendingRacialReward, discard: state.character.discard };
  });
  expect(result).toEqual({ first: true, second: true, pending: true, reward: true, cleared: true, discard: ["shortbow"] });
});

test("Half-Orc Thick Skin requires a full house and reduces incoming damage by two", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const state = dev.Dice.createTurn(dev.Character.create("half-orc").value);
    state.dice.forEach((d, i) => { d.value = [3, 3, 3, 5, 5][i]; d.status = "unassigned"; });
    state.phase = "rerolling";
    dev.Dice.finishRerolls(state);
    const confirmed = dev.Dice.selectCombination(state, { type: "full", diceIds: state.dice.map(d => d.id) });
    dev.Dice.finishCombinations(state);
    return { confirmed: confirmed.ok, reduction: state.racialEffects.damageReduction };
  });
  expect(result).toEqual({ confirmed: true, reduction: 2 });
});

test("Gnome Arcanist unlocks only the five dice of a confirmed five-straight", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const state = dev.Dice.createTurn(dev.Character.create("gnome").value);
    state.dice.forEach((d, i) => { d.value = [1, 2, 3, 4, 5][i]; d.status = "unassigned"; });
    state.phase = "rerolling";
    dev.Dice.finishRerolls(state);
    const confirmed = dev.Dice.selectCombination(state, { type: "straight5", diceIds: state.dice.map(d => d.id) });
    dev.Dice.finishCombinations(state);
    const ids = state.pendingGnomeDice.slice();
    const changes = Object.fromEntries(ids.map(id => [id, 6]));
    const changed = dev.Dice.changeGnomeValues(state, changes);
    return { confirmed: confirmed.ok, pendingCount: ids.length, changed: changed.ok, values: state.dice.map(d => d.value), pendingCleared: state.pendingGnomeDice.length === 0 };
  });
  expect(result).toEqual({ confirmed: true, pendingCount: 5, changed: true, values: [6, 6, 6, 6, 6], pendingCleared: true });
});

test("Fairy Regeneration heals five HP without exceeding maximum and requires five of a kind", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("fairy").value;
    character.hp = character.maxHp - 3;
    const state = dev.Dice.createTurn(character);
    state.dice.forEach(d => { d.value = 4; d.status = "unassigned"; });
    state.phase = "rerolling";
    dev.Dice.finishRerolls(state);
    const confirmed = dev.Dice.selectCombination(state, { type: "five", diceIds: state.dice.map(d => d.id) });
    dev.Dice.finishCombinations(state);
    return { confirmed: confirmed.ok, hp: state.character.hp, maxHp: state.character.maxHp, healed: state.racialEffects.healed };
  });
  expect(result).toEqual({ confirmed: true, hp: 11, maxHp: 11, healed: 3 });
});

test("racial abilities do not activate from near-miss combinations", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const confirm = (race, values, type, count, setup = () => {}) => {
      const character = dev.Character.create(race).value;
      setup(character);
      const state = dev.Dice.createTurn(character);
      state.dice.forEach((d, i) => { d.value = values[i]; d.status = "unassigned"; });
      state.phase = "rerolling";
      dev.Dice.finishRerolls(state);
      const action = dev.Dice.selectCombination(state, { type, diceIds: state.dice.slice(0, count).map(d => d.id) });
      dev.Dice.finishCombinations(state);
      return { state, action };
    };
    const human = confirm("human", [2, 2, 3, 4, 5], "pair", 2).state;
    const dwarf = confirm("dwarf", [2, 2, 3, 4, 5], "pair", 2, c => { c.deck = ["hide-armor"]; }).state;
    const orc = confirm("half-orc", [2, 2, 2, 4, 5], "triple", 3).state;
    const gnome = confirm("gnome", [1, 2, 3, 4, 5], "straight4", 4).state;
    const fairyCharacter = dev.Character.create("fairy").value;
    fairyCharacter.hp = 5;
    const fairy = confirm("fairy", [3, 3, 3, 3, 2], "four", 4, c => { c.hp = 5; }).state;
    return {
      human: human.pendingRacialChoice,
      dwarf: dwarf.pendingRacialReward,
      orc: orc.racialEffects.damageReduction,
      gnome: gnome.pendingGnomeDice.length,
      fairyHp: fairy.character.hp,
      fairyHealed: fairy.racialEffects.healed
    };
  });
  expect(result).toEqual({ human: null, dwarf: false, orc: 0, gnome: 0, fairyHp: 5, fairyHealed: 0 });
});

test("confirming the character opens the dice screen directly and launches from its narrative control", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
  await expect(page.locator("#view-ready")).toHaveCount(0);
  await expect(page.locator("#view-dice")).toBeVisible();
  await expect(page.locator("#dice-pool .die-card")).toHaveCount(5);
  await expect(page.locator("#dice-pool .die-card").first()).toContainText("FUERZA");
  await expect(page.locator("#dice-pool .die-card").last()).toContainText("INTELECTO");
  await expect(page.locator("#turn-racial-reminder")).toBeVisible();
  await expect(page.locator("#turn-racial-reminder")).toContainText("Adaptabilidad");
  await expect(page.locator("#turn-hp")).toContainText("❤️");
  await page.getByRole("button", { name: "Lanzar dados" }).click();
  await expect(page.locator("#turn-status")).toContainText("Relances");
  await expect(page.locator("#turn-racial-reminder")).toBeVisible();
  await expect(page.locator("#turn-racial-reminder")).toContainText("Adaptabilidad");
  const reroll = page.getByRole("button", { name: "Relanzar seleccionados (0)" });
  await expect(reroll).toBeDisabled();
  await page.locator("#dice-pool .die-card").first().click();
  await expect(page.getByRole("button", { name: "Relanzar seleccionados (1)" })).toBeEnabled();
});

test("combination candidates render as compact colored dice cards with numeric faces", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
  await page.evaluate(() => {
    const values = [1, 1, 2, 3, 4];
    let index = 0;
    window.FateweaverDev.Random.setProvider(() => (values[index++ % values.length] - 1) / 6);
  });
  await page.getByRole("button", { name: "Lanzar dados" }).click();
  await page.getByRole("button", { name: "Terminar relances" }).click();
  const cards = page.locator("#combo-candidates .combo-card");
  expect(await cards.count()).toBeGreaterThan(0);
  expect(await cards.first().locator(".combo-die").count()).toBeGreaterThan(1);
  await expect(cards.first().locator(".combo-die").first()).toContainText(/[1-6]/);
  await expect(cards.first().locator(".combo-die.red, .combo-die.green, .combo-die.blue").first()).toBeVisible();
});

test("Dwarf Artisan reward can be equipped or discarded without duplicating equipment", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("dwarf").value;
    character.equipment = { primary: "light-sword", secondary: "light-shield", armor: "light-armor", accessories: [] };
    character.deck = ["hide-armor"];
    const state = dev.Dice.createTurn(character);
    [2, 2, 3, 3, 4].forEach((v, i) => { state.dice[i].value = v; state.dice[i].status = "unassigned"; });
    state.phase = "rerolling";
    dev.Dice.finishRerolls(state);
    dev.Dice.selectCombination(state, { type: "pair", diceIds: state.dice.slice(0, 2).map(d => d.id) });
    dev.Dice.selectCombination(state, { type: "pair", diceIds: state.dice.slice(2, 4).map(d => d.id) });
    dev.Dice.finishCombinations(state);
    const blocked = dev.Dice.spend(state, [state.dice[4].id]);
    const reward = dev.Dice.resolveDwarfReward(state, { source: "deck", itemId: "hide-armor", action: "equip", slot: "armor" });
    const zones = [...Object.values(state.character.equipment).flat().filter(Boolean), ...state.character.deck, ...state.character.discard];
    return {
      pending: state.pendingRacialReward,
      blockedUntilResolved: !blocked.ok,
      rewardOk: reward.ok,
      armor: state.character.equipment.armor,
      oldArmorDiscarded: state.character.discard.includes("light-armor"),
      uniqueZones: new Set(zones).size === zones.length
    };
  });
  expect(result).toEqual({ pending: false, blockedUntilResolved: true, rewardOk: true, armor: "hide-armor", oldArmorDiscarded: true, uniqueZones: true });
});

test("preparation cannot be skipped when a track event or stage check is pending", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("human").value;
    const turn2 = dev.Turn.start(character, { turnNumber: 2 }).value;
    const track2 = dev.Track.createState({ objectiveIds: [1, 2], random: () => 0.9 });
    track2.currentTurn = 2;
    const blocked = dev.Turn.completePreparation(turn2);
    const turn3 = dev.Turn.start(character, { turnNumber: 3 }).value;
    const track3 = dev.Track.createState({ objectiveIds: [1, 2], random: () => 0.9 });
    track3.currentTurn = 3;
    const prepared3 = dev.TurnFlow.prepare(track3, turn3);
    const allowed = prepared3.ok && dev.Turn.completePreparation(turn3);
    const turn7 = dev.Turn.start(character, { turnNumber: 7 }).value;
    return {
      turn2Event: turn2.preparation.event,
      turn2Blocked: !blocked.ok,
      turn2Phase: turn2.phase,
      turn3Allowed: Boolean(allowed?.ok),
      turn7ObjectiveCheck: turn7.preparation.objectiveCheck
    };
  });
  expect(result).toEqual({ turn2Event: "generation", turn2Blocked: true, turn2Phase: "preparation", turn3Allowed: true, turn7ObjectiveCheck: false });
});

test("turn flow respects the fixed 18-turn limit", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("human").value;
    const invalid = dev.Turn.start(character, { turnNumber: 19 });
    const finalTurn = dev.Turn.start(character, { turnNumber: 18 }).value;
    finalTurn.phase = "ended";
    const next = dev.Turn.beginNext(finalTurn);
    return { invalidRejected: !invalid.ok, nextRejected: !next.ok, code: next.error?.code };
  });
  expect(result).toEqual({ invalidRejected: true, nextRejected: true, code: "TURN_LIMIT_REACHED" });
});

test("forced combat ending cannot be cancelled and exhaustion does not auto-end", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("human").value;
    const forced = dev.Dice.createTurn(character);
    forced.phase = "actions";
    forced.dice[0].status = "available";
    const request = dev.Turn.requestEnd(forced, "forced-after-combat");
    const cancel = dev.Turn.resolveEnd(forced, false);
    const confirm = dev.Turn.resolveEnd(forced, true);
    const exhausted = dev.Dice.createTurn(character);
    exhausted.phase = "actions";
    exhausted.dice.forEach(d => { d.status = "exhausted"; });
    const notice = dev.Turn.requestEnd(exhausted, "exhaustion");
    return {
      confirmationRequired: request.value.confirmationRequired,
      cancelRejected: !cancel.ok,
      confirmed: confirm.ok && forced.phase === "ended",
      exhaustionNotEnded: notice.ok && !notice.value.ended && exhausted.phase === "actions"
    };
  });
  expect(result).toEqual({ confirmationRequired: true, cancelRejected: true, confirmed: true, exhaustionNotEnded: true });
});

test("equipment can grant a third reroll without adding another die", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const character = dev.Character.create("human").value;
    const base = dev.Dice.createTurn(character);
    const extra = dev.Dice.createTurn(character, { extraRerolls: 1 });
    return { base: base.rerollsRemaining, extra: extra.rerollsRemaining, sameDice: base.dice.length === extra.dice.length };
  });
  expect(result).toEqual({ base: 2, extra: 3, sameDice: true });
});

test("each completed equipment set adds only its documented color die", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const cases = [
      ["dwarf", { primary: "warrior-axe", secondary: "warrior-shield", armor: "warrior-chest", accessories: [] }, "red"],
      ["elf", { primary: "rapier", secondary: "poison-dagger", armor: "leather-armor", accessories: [] }, "green"],
      ["gnome", { primary: "energy-staff", secondary: null, armor: "mage-robe", accessories: ["magic-orb"] }, "blue"]
    ];
    return cases.map(([race, equipment, color]) => {
      const character = dev.Character.create(race).value;
      character.equipment = equipment;
      const dice = dev.Dice.createTurn(character).dice;
      return { color, added: dice.filter(d => d.color === color).length, total: dice.length };
    });
  });
  expect(result).toEqual([{ color: "red", added: 3, total: 6 }, { color: "green", added: 3, total: 6 }, { color: "blue", added: 4, total: 6 }]);
});

test("racial combination guidance identifies each race's required candidate", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const cases = [
      ["human", "triple", true, "pair", false],
      ["elf", "straight3", true, "straight4", false],
      ["dwarf", "pair", true, "full", true],
      ["half-orc", "full", true, "triple", false],
      ["gnome", "straight5", true, "straight4", false],
      ["fairy", "five", true, "four", false]
    ];
    return cases.map(([race, matchType, matchExpected, otherType, otherExpected]) => {
      const state = dev.Dice.createTurn(dev.Character.create(race).value);
      state.phase = "combinations";
      const candidate = type => ({ type, diceIds: [], values: [] });
      return {
        race,
        matched: dev.Dice.isRacialCandidate(state, candidate(matchType)),
        other: dev.Dice.isRacialCandidate(state, candidate(otherType)),
        guidance: dev.Dice.getCombinationGuidance(state)
      };
    });
  });
  expect(result.map(x => [x.race, x.matched, x.other])).toEqual([
    ["human", true, false], ["elf", true, false], ["dwarf", true, true],
    ["half-orc", true, false], ["gnome", true, false], ["fairy", true, false]
  ]);
  expect(result.every(x => x.guidance.abilityName && x.guidance.reminder && x.guidance.requirement)).toBe(true);
  const elf = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const state = dev.Dice.createTurn(dev.Character.create("elf").value);
    state.phase = "combinations";
    state.combinations.push({ type: "straight4", diceIds: [], values: [] });
    return { satisfied: dev.Dice.getCombinationGuidance(state).satisfied, reminder: dev.Dice.getCombinationGuidance(state).reminder };
  });
  expect(elf.satisfied).toBe(false);
  expect(elf.reminder).toContain("exactamente 3");
});

test("racial candidate guidance stops highlighting once its requirement is met", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const human = dev.Dice.createTurn(dev.Character.create("human").value);
    human.phase = "combinations";
    human.combinations.push({ type: "triple", diceIds: [], values: [] });
    const dwarf = dev.Dice.createTurn(dev.Character.create("dwarf").value);
    dwarf.phase = "combinations";
    dwarf.combinations.push({ type: "pair", diceIds: [], values: [] }, { type: "pair", diceIds: [], values: [] });
    return {
      humanSatisfied: dev.Dice.getCombinationGuidance(human).satisfied,
      humanNoMoreHighlight: !dev.Dice.isRacialCandidate(human, { type: "triple" }),
      dwarfSatisfied: dev.Dice.getCombinationGuidance(dwarf).satisfied,
      dwarfNoMoreHighlight: !dev.Dice.isRacialCandidate(dwarf, { type: "pair" })
    };
  });
  expect(result).toEqual({ humanSatisfied: true, humanNoMoreHighlight: true, dwarfSatisfied: true, dwarfNoMoreHighlight: true });
});

test("dice-linking instruction and racial reminder are visible when the first turn begins", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
  await expect(page.locator("#view-dice")).toBeVisible();

  const result = await page.evaluate(() => {
    const status = document.getElementById("turn-status");
    const warning = document.getElementById("turn-linking-warning");
    const dice = document.getElementById("dice-pool");
    const style = getComputedStyle(warning);
    return {
      exists: Boolean(warning),
      immediatelyBelowPrompt: status.nextElementSibling === warning,
      beforeDice: Boolean(warning.compareDocumentPosition(dice) & Node.DOCUMENT_POSITION_FOLLOWING),
      prominent: parseFloat(style.fontSize) >= 17,
      text: warning.textContent.trim()
    };
  });
  expect(result.exists).toBe(true);
  expect(result.immediatelyBelowPrompt).toBe(true);
  expect(result.beforeDice).toBe(true);
  expect(result.prominent).toBe(true);
  expect(result.text).toContain("Enlaza tantos dados como puedas");
  expect(result.text).toContain("no estarán disponibles para usar durante este turno");
  await expect(page.locator("#turn-racial-reminder")).toBeVisible();
  await expect(page.locator("#turn-racial-reminder")).toContainText("Adaptabilidad");
});


test("initial equipment offers only dual one-handed weapons or a two-handed weapon", async ({ page }) => {
  await page.goto(gameFile);
  await page.locator("#continue-intro").click();
  await page.locator('[data-race-id="human"]').click();
  await page.locator("#confirm-race").click();
  const result = await page.evaluate(() => {
    const dev = window.FateweaverDev;
    const modes = dev.INITIAL_LOADOUT_CONFIGS.map(x => x.id);
    const secondary = [...document.querySelectorAll("#pick-secondary option")].map(x => x.value).filter(Boolean);
    const primaryTwoHanded = [...document.querySelectorAll("#pick-primary option")].filter(x => x.value && dev.Catalogs.equipment[x.value].hands === 2).map(x => x.value);
    return { modes, secondaryHasShield: secondary.includes("light-shield"), secondaryHasTwoHanded: secondary.some(id => dev.Catalogs.equipment[id]?.hands === 2), primaryTwoHanded };
  });
  expect(result.modes).toEqual(["two-one", "two-hand"]);
  expect(result.secondaryHasShield).toBe(true);
  expect(result.secondaryHasTwoHanded).toBe(false);
  expect(result.primaryTwoHanded).toEqual([]);
});

test("unassigned dice stay visibly color-coded during the roll and reroll phase", async ({ page }) => {
  await page.goto(gameFile);
  const styles = await page.evaluate(() => {
    const style = [...document.querySelectorAll("style")].map(x => x.textContent).join("\\n");
    const probe = document.createElement("button");
    probe.className = "die-card red unassigned";
    document.body.append(probe);
    const filter = getComputedStyle(probe).filter;
    const colors = ["red", "green", "blue"].map(color => {
      probe.className = "die-card " + color + " unassigned";
      return getComputedStyle(probe).borderTopColor;
    });
    probe.remove();
    return { colors, unassignedFilter: filter };
  });
  expect(new Set(styles.colors).size).toBe(3);
  expect(styles.unassignedFilter).toBe("none");
});
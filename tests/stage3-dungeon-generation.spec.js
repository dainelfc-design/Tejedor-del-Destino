import { test, expect } from "@playwright/test";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const gameFile = pathToFileURL(resolve(process.cwd(), "prototype/fateweaver.html")).href;

test("Stage 3 exposes the room catalog and generation service", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => ({
    engine: Boolean(window.FateweaverDev.Dungeon),
    roomCount: window.FateweaverDungeon.rooms.length,
    spiralCount: window.FateweaverDungeon.spiral.length
  }));
  expect(result).toEqual({ engine: true, roomCount: 20, spiralCount: 16 });
});

test("room catalog preserves the room-level opening configurations", async ({ page }) => {
  await page.goto(gameFile);
  const distribution = await page.evaluate(() => {
    const counts = {};
    for (const room of window.FateweaverDungeon.rooms) {
      const key = room.openings.slice().sort().join("+");
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  });
  // These counts are the canonical room-level data from section 5.4 and match the corrected summary in section 5.1.
  expect(distribution).toEqual({
    "E+S": 2,
    "E+N+W": 6,
    "E+N+S": 3,
    "E+N+S+W": 6,
    "S+W": 3
  });
});

test("room catalog preserves the exact interaction distribution", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const counts = { trap: 0, enemy: 0, interaction: 0 };
    for (const room of window.FateweaverDungeon.rooms) counts[room.kind]++;
    return counts;
  });
  expect(result).toEqual({ trap: 6, enemy: 6, interaction: 8 });
});


test("room catalog preserves interaction counts for each opening configuration", async ({ page }) => {
  await page.goto(gameFile);
  const distribution = await page.evaluate(() => {
    const counts = {};
    for (const room of window.FateweaverDungeon.rooms) {
      const key = room.openings.slice().sort().join("+");
      counts[key] ||= { trap: 0, enemy: 0, interaction: 0 };
      counts[key][room.kind]++;
    }
    return counts;
  });
  expect(distribution).toEqual({
    "E+S": { trap: 1, enemy: 0, interaction: 1 },
    "S+W": { trap: 0, enemy: 1, interaction: 2 },
    "E+N+W": { trap: 2, enemy: 1, interaction: 3 },
    "E+N+S": { trap: 1, enemy: 2, interaction: 0 },
    "E+N+S+W": { trap: 2, enemy: 2, interaction: 2 }
  });
});

test("generation creates exactly sixteen cards with thirteen unique normal rooms", async ({ page }) => {
  await page.goto(gameFile);
  const summary = await page.evaluate(() => {
    const dungeon = window.FateweaverDev.Dungeon.create();
    const cards = dungeon.cells.map(cell => cell.card);
    return {
      total: cards.length,
      normal: cards.filter(card => card.id.startsWith("room-")).length,
      unique: new Set(cards.map(card => card.id)).size,
      judges: cards.filter(card => card.id === "judge-room").length,
      objective1: cards.filter(card => card.id === "objective-1").length,
      objective2: cards.filter(card => card.id === "objective-2").length,
      catalog: window.FateweaverDungeon.rooms.length
    };
  });
  expect(summary).toEqual({ total: 16, normal: 13, unique: 16, judges: 1, objective1: 1, objective2: 1, catalog: 20 });
});

test("judge and objectives are restricted to their correct pile positions", async ({ page }) => {
  await page.goto(gameFile);
  const positions = await page.evaluate(() => {
    const results = [];
    for (let seed = 0; seed < 80; seed++) {
      let state = seed + 1;
      window.FateweaverDev.Random.setProvider(() => {
        state = (state * 48271) % 2147483647;
        return state / 2147483647;
      });
      const dungeon = window.FateweaverDev.Dungeon.create();
      const indexOf = id => dungeon.cells.findIndex(cell => cell.card.id === id) + 1;
      results.push({
        judge: indexOf("judge-room"),
        objective1: indexOf("objective-1"),
        objective2: indexOf("objective-2")
      });
    }
    window.FateweaverDev.Random.useDefault();
    return results;
  });
  for (const result of positions) {
    expect(result.judge).toBeGreaterThanOrEqual(1);
    expect(result.judge).toBeLessThanOrEqual(4);
    expect(result.objective1).toBeGreaterThanOrEqual(5);
    expect(result.objective1).toBeLessThanOrEqual(10);
    expect(result.objective2).toBeGreaterThanOrEqual(11);
    expect(result.objective2).toBeLessThanOrEqual(16);
  }
});

test("automatic generation connects every room without changing catalog entrance counts", async ({ page }) => {
  await page.goto(gameFile);
  const results=await page.evaluate(()=>{
    const checks=[];
    for(let seed=1;seed<=80;seed++){
      let state=seed;
      window.FateweaverDev.Random.setProvider(()=>{state=(state*48271)%2147483647;return state/2147483647});
      const dungeon=window.FateweaverDev.Dungeon.create();
      const cells=dungeon.cells;
      const connectionChecks=dungeon.getGeneratedConnections().every(([a,b])=>{
        const first=cells.find(cell=>cell.position===a),second=cells.find(cell=>cell.position===b);
        const dx=second.x-first.x,dy=second.y-first.y;
        const side=dx===1?"E":dx===-1?"W":dy===1?"S":"N";
        const opposite={N:"S",E:"W",S:"N",W:"E"}[side];
        return dungeon.openingsAt(first.card,first.rotation).includes(side)&&dungeon.openingsAt(second.card,second.rotation).includes(opposite);
      });
      checks.push({
        connected:dungeon.isGeneratedMapConnected(),
        allSixteen:cells.length===16,
        orientations:cells.every(cell=>[0,90,180,270].includes(cell.rotation)),
        entranceCounts:cells.every(cell=>dungeon.openingsAt(cell.card,cell.rotation).length===cell.card.openings.length),
        fourDoorRoomsUnrotated:cells.filter(cell=>cell.card.openings.length===4).every(cell=>cell.rotation===0),
        physicalConnections:connectionChecks
      });
    }
    window.FateweaverDev.Random.useDefault();
    return checks;
  });
  expect(results).toHaveLength(80);
  for(const result of results){
    expect(result).toEqual({connected:true,allSixteen:true,orientations:true,entranceCounts:true,fourDoorRoomsUnrotated:true,physicalConnections:true});
  }
});

test("the fixed spiral maps all sixteen positions to the specified 4x4 coordinates", async ({ page }) => {
  await page.goto(gameFile);
  const coordinates = await page.evaluate(() => window.FateweaverDungeon.spiral.map(({ position, x, y }) => [position, x, y]));
  expect(coordinates).toEqual([
    [1,1,1],[2,2,1],[3,2,2],[4,1,2],
    [5,0,2],[6,0,1],[7,0,0],[8,1,0],
    [9,2,0],[10,3,0],[11,3,1],[12,3,2],
    [13,3,3],[14,2,3],[15,1,3],[16,0,3]
  ]);
});

test("only the judge room is revealed at generation and hidden identities are not projected", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dungeon = window.FateweaverDev.Dungeon.create();
    const visible = dungeon.getPublicMap();
    return {
      revealedCount: visible.filter(cell => cell.revealed).length,
      revealedCard: visible.find(cell => cell.revealed)?.card,
      hiddenHaveCard: visible.filter(cell => !cell.revealed).some(cell => Object.hasOwn(cell, "card")),
      startMatchesJudge: dungeon.cells.find(cell => cell.x === dungeon.start.x && cell.y === dungeon.start.y)?.card.id === "judge-room"
    };
  });
  expect(result.revealedCount).toBe(1);
  expect(result.revealedCard).toMatchObject({ id: "judge-room", name: "Sala del Juez", kind: "judge", rotation: 0, openings: ["N","E","S","W"] });
  expect(result.hiddenHaveCard).toBe(false);
  expect(result.startMatchesJudge).toBe(true);
});


test("the judge and both objective rooms have four openings and their canonical names", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dungeon = window.FateweaverDev.Dungeon.create();
    return ["judge-room","objective-1","objective-2"].map(id => {
      const card = dungeon.cells.find(cell => cell.card.id === id).card;
      return { id: card.id, name: card.name, openings: [...card.openings].sort() };
    });
  });
  expect(result).toEqual([
    { id: "judge-room", name: "Sala del Juez", openings: ["E","N","S","W"] },
    { id: "objective-1", name: "Sala de los Presagios", openings: ["E","N","S","W"] },
    { id: "objective-2", name: "Sala de Adivinación", openings: ["E","N","S","W"] }
  ]);
});

test("the three piles retain their prescribed composition and order", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dungeon = window.FateweaverDev.Dungeon.create();
    return {
      top: dungeon.piles.top.length,
      middle: dungeon.piles.middle.length,
      lower: dungeon.piles.lower.length,
      topJudge: dungeon.piles.top.includes("judge-room"),
      middleObjective: dungeon.piles.middle.includes("objective-1"),
      lowerObjective: dungeon.piles.lower.includes("objective-2"),
      topNormal: dungeon.piles.top.filter(id => id.startsWith("room-")).length,
      middleNormal: dungeon.piles.middle.filter(id => id.startsWith("room-")).length,
      lowerNormal: dungeon.piles.lower.filter(id => id.startsWith("room-")).length
    };
  });
  expect(result).toEqual({
    top:4,middle:6,lower:6,
    topJudge:true,middleObjective:true,lowerObjective:true,
    topNormal:3,middleNormal:5,lowerNormal:5
  });
});

test("the generator rejects an invalid random provider result", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    window.FateweaverDev.Random.setProvider(() => 1);
    let message = "";
    try { window.FateweaverDev.Dungeon.create(); } catch (error) { message = error.message; }
    window.FateweaverDev.Random.useDefault();
    return message;
  });
  expect(result).toContain("entre 0 y 1");
});


test("room catalog openings support automatic rotations in ninety-degree increments", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dungeon = window.FateweaverDev.Dungeon.create();
    const room = window.FateweaverDungeon.rooms.find(item => item.openings.length === 2);
    const rotations = [0,90,180,270].map(rotation => dungeon.openingsAt(room,rotation).slice().sort());
    let invalidRejected=false;try{dungeon.openingsAt(room,45)}catch{invalidRejected=true}
    return {rotations,invalidRejected,counts:rotations.map(openings=>openings.length)};
  });
  expect(result.invalidRejected).toBe(true);
  expect(result.rotations).toHaveLength(4);
  expect(new Set(result.rotations.map(openings=>openings.join("+"))).size).toBe(4);
  expect(result.counts).toEqual([2,2,2,2]);
});

test("the starting judge room is the only revealed room and has no accidental connections", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dungeon = window.FateweaverDev.Dungeon.create();
    return {
      revealed: dungeon.getPublicMap().filter(cell => cell.revealed).length,
      connections: dungeon.getConnections(),
      adjacent: dungeon.adjacentRevealed(dungeon.start.x + 1, dungeon.start.y).length
    };
  });
  expect(result.revealed).toBe(1);
  expect(result.connections).toEqual([]);
  expect(result.adjacent).toBe(1);
});

test("a hidden room can be revealed only through a reciprocal connection", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dungeon = window.FateweaverDev.Dungeon.create();
    const source = dungeon.getCell(dungeon.start.x, dungeon.start.y);
    const target = dungeon.cells.find(cell => !cell.revealed &&
      Math.abs(cell.x-source.x) + Math.abs(cell.y-source.y) === 1 &&
      dungeon.validOrientations(cell.x,cell.y,source.x,source.y).length>0);
    const valid = dungeon.validOrientations(target.x,target.y,source.x,source.y);
    const chosen = valid[0];
    const revealed = dungeon.reveal(target.x,target.y,source.x,source.y,chosen);
    return {
      valid,
      revealed: revealed.revealed,
      orientation: revealed.card.rotation,
      connected: dungeon.isConnected(source,target),
      publicHasIdentity: dungeon.getPublicMap().find(cell=>cell.position===target.position).card.id===target.card.id
    };
  });
  expect(result.valid.length).toBeGreaterThan(0);
  expect(result.revealed).toBe(true);
  expect(result.connected).toBe(true);
  expect(result.publicHasIdentity).toBe(true);
});

test("a player cannot override the orientation assigned during generation", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dungeon=window.FateweaverDev.Dungeon.create(),source=dungeon.getCell(dungeon.start.x,dungeon.start.y);
    const target=dungeon.cells.find(cell=>!cell.revealed&&Math.abs(cell.x-source.x)+Math.abs(cell.y-source.y)===1&&dungeon.validOrientations(cell.x,cell.y,source.x,source.y).length>0);
    const assigned=target.rotation,invalid=[0,90,180,270].find(rotation=>rotation!==assigned);
    let rejected=false;try{dungeon.reveal(target.x,target.y,source.x,source.y,invalid)}catch{rejected=true}
    return {assigned,invalid,rejected,revealed:target.revealed};
  });
  expect([0,90,180,270]).toContain(result.assigned);
  expect(result.invalid).not.toBe(result.assigned);
  expect(result.rejected).toBe(true);
  expect(result.revealed).toBe(false);
});

test("public map projection never exposes hidden room identities after another room is revealed", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dungeon=window.FateweaverDev.Dungeon.create();
    const source=dungeon.getCell(dungeon.start.x,dungeon.start.y);
    const target=dungeon.cells.find(cell=>!cell.revealed &&
      Math.abs(cell.x-source.x)+Math.abs(cell.y-source.y)===1 &&
      dungeon.validOrientations(cell.x,cell.y,source.x,source.y).length>0);
    const rotation=dungeon.validOrientations(target.x,target.y,source.x,source.y)[0];
    dungeon.reveal(target.x,target.y,source.x,source.y,rotation);
    const projection=dungeon.getPublicMap();
    return {
      hidden:projection.filter(cell=>!cell.revealed),
      visible:projection.filter(cell=>cell.revealed).length
    };
  });
  expect(result.visible).toBe(2);
  expect(result.hidden.length).toBe(14);
  expect(result.hidden.every(cell=>!Object.hasOwn(cell,"card"))).toBe(true);
});


test("movement spends one die and consumes one point per connected room transition", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dungeon=window.FateweaverDev.Dungeon.create();
    const source=dungeon.getCell(dungeon.start.x,dungeon.start.y);
    const target=dungeon.cells.find(cell=>!cell.revealed &&
      Math.abs(cell.x-source.x)+Math.abs(cell.y-source.y)===1 &&
      dungeon.validOrientations(cell.x,cell.y,source.x,source.y).length>0);
    const rotation=dungeon.validOrientations(target.x,target.y,source.x,source.y)[0];
    dungeon.reveal(target.x,target.y,source.x,source.y,rotation);
    const started=dungeon.beginMovement("green");
    const entered=dungeon.moveTo(target.x,target.y);
    const returned=dungeon.moveTo(source.x,source.y);
    return {started:started.movementPoints,afterEntry:entered.movementPoints,
      afterReturn:returned.movementPoints,startingPosition:source.position,
      finalPosition:returned.position.position};
  });
  expect(result).toEqual({started:2,afterEntry:1,afterReturn:0,
    startingPosition:result.startingPosition,finalPosition:result.startingPosition});
});

test("movement cannot enter hidden or disconnected rooms and invalid moves spend no points", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dungeon=window.FateweaverDev.Dungeon.create();
    const before=dungeon.getMovementState();
    dungeon.beginMovement("red");
    let rejected=false;
    try {
      const hidden=dungeon.cells.find(cell=>!cell.revealed);
      dungeon.moveTo(hidden.x,hidden.y);
    } catch { rejected=true; }
    return {rejected,points:dungeon.getMovementState().movementPoints,
      position:dungeon.getMovementState().position.position,before:before.position.position};
  });
  expect(result).toEqual({rejected:true,points:1,position:result.before,before:result.before});
});

test("green movement is reduced to one point by the documented armor modifier", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dungeon=window.FateweaverDev.Dungeon.create();
    return {
      normal:dungeon.beginMovement("green").added,
      reduced:dungeon.beginMovement("green",{greenReduced:true}).added
    };
  });
  expect(result).toEqual({normal:2,reduced:1});
});


test("pathfinding uses only revealed rooms connected by reciprocal openings", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const dungeon=window.FateweaverDev.Dungeon.create();
    const source=dungeon.getCell(dungeon.start.x,dungeon.start.y);
    const target=dungeon.cells.find(cell=>!cell.revealed &&
      Math.abs(cell.x-source.x)+Math.abs(cell.y-source.y)===1 &&
      dungeon.validOrientations(cell.x,cell.y,source.x,source.y).length>0);
    const rotation=dungeon.validOrientations(target.x,target.y,source.x,source.y)[0];
    dungeon.reveal(target.x,target.y,source.x,source.y,rotation);
    const hidden=dungeon.cells.find(cell=>!cell.revealed);
    return {
      path:dungeon.shortestPath(source.position,target.position),
      distance:dungeon.distanceBetween(source.position,target.position),
      hiddenPath:dungeon.shortestPath(source.position,hidden.position),
      hiddenDistance:dungeon.distanceBetween(source.position,hidden.position)
    };
  });
  expect(result.path).toHaveLength(2);
  expect(result.distance).toBe(1);
  expect(result.hiddenPath).toEqual([]);
  expect(result.hiddenDistance).toBe(Infinity);
});

test("final character confirmation generates the hidden dungeon before entering the first dice turn", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
  const result = await page.evaluate(() => {
    const dungeon = window.FateweaverDev.getDungeon();
    const map = dungeon.getPublicMap();
    return {
      generated: Boolean(dungeon),
      cells: map.length,
      revealed: map.filter(cell => cell.revealed).length,
      hiddenLeak: map.filter(cell => !cell.revealed).some(cell => Object.hasOwn(cell, "card")),
      judgeAtStart: map.find(cell => cell.revealed)?.card?.id === "judge-room"
    };
  });
  expect(result).toEqual({ generated: true, cells: 16, revealed: 1, hiddenLeak: false, judgeAtStart: true });
  await expect(page.locator("#view-dice")).toBeVisible();
});


test("line of sight requires a straight chain of generated reciprocal connections and respects range", async ({ page }) => {
  await page.goto(gameFile);
  const result=await page.evaluate(()=>{
    const directions=[[1,0],[-1,0],[0,1],[0,-1]],key=(a,b)=>[a,b].sort((x,y)=>x-y).join(":");
    let found=null;
    for(let seed=1;seed<=300&&!found;seed++){
      let state=seed;window.FateweaverDev.Random.setProvider(()=>{state=(state*48271)%2147483647;return state/2147483647});
      const dungeon=window.FateweaverDev.Dungeon.create(),start=dungeon.getCell(dungeon.start.x,dungeon.start.y),edges=new Set(dungeon.getGeneratedConnections().map(([a,b])=>key(a,b)));
      for(const [dx,dy] of directions){const first=dungeon.getCell(start.x+dx,start.y+dy),second=dungeon.getCell(start.x+2*dx,start.y+2*dy);if(first&&second&&edges.has(key(start.position,first.position))&&edges.has(key(first.position,second.position))){found={dungeon,start,first,second};break}}
    }
    window.FateweaverDev.Random.useDefault();if(!found)throw new Error("No se encontró una cadena recta de conexiones generadas.");
    const {dungeon,start,first,second}=found;dungeon.reveal(first.x,first.y,start.x,start.y);dungeon.reveal(second.x,second.y,first.x,first.y);
    return {path:dungeon.lineOfSightPath(start.position,second.position),inRange:dungeon.hasLineOfSight(start.position,second.position,2),outOfRange:dungeon.hasLineOfSight(start.position,second.position,1),direct:dungeon.hasDirectPath(start.position,second.position,2)};
  });
  expect(result.path).toHaveLength(3);expect(result.inRange).toBe(true);expect(result.outOfRange).toBe(false);expect(result.direct).toBe(true);
});

test("direct paths may bend around corners while line of sight may not", async ({ page }) => {
  await page.goto(gameFile);
  const result=await page.evaluate(()=>{
    const directions=[[1,0],[-1,0],[0,1],[0,-1]],key=(a,b)=>[a,b].sort((x,y)=>x-y).join(":");let found=null;
    for(let seed=1;seed<=300&&!found;seed++){
      let state=seed;window.FateweaverDev.Random.setProvider(()=>{state=(state*48271)%2147483647;return state/2147483647});
      const dungeon=window.FateweaverDev.Dungeon.create(),start=dungeon.getCell(dungeon.start.x,dungeon.start.y),edges=new Set(dungeon.getGeneratedConnections().map(([a,b])=>key(a,b)));
      for(const [dx,dy] of directions){const first=dungeon.getCell(start.x+dx,start.y+dy);if(!first||!edges.has(key(start.position,first.position)))continue;
        for(const [px,py] of directions){if(dx===px&&dy===py||dx===-px&&dy===-py)continue;const second=dungeon.getCell(first.x+px,first.y+py);if(second&&edges.has(key(first.position,second.position))){found={dungeon,start,first,second};break}}
        if(found)break;
      }
    }
    window.FateweaverDev.Random.useDefault();if(!found)throw new Error("No se encontró una ruta en L de conexiones generadas.");
    const {dungeon,start,first,second}=found;dungeon.reveal(first.x,first.y,start.x,start.y);dungeon.reveal(second.x,second.y,first.x,first.y);
    return {directPath:dungeon.directPath(start.position,second.position,2),direct:dungeon.hasDirectPath(start.position,second.position,2),lineOfSight:dungeon.hasLineOfSight(start.position,second.position,2),tooShort:dungeon.hasDirectPath(start.position,second.position,1)};
  });
  expect(result.directPath).toHaveLength(3);expect(result.direct).toBe(true);expect(result.lineOfSight).toBe(false);expect(result.tooShort).toBe(false);
});

test("dungeon screen renders a 4x4 map without exposing hidden room identities", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
  await page.evaluate(() => {
    const turn=window.FateweaverDev.getTurn();
    turn.phase="actions";
    turn.dice[0].status="available";
    window.FateweaverDev.show("dungeon");
  });
  await expect(page.locator("#view-dungeon")).toBeVisible();
  await expect(page.locator("#dungeon-grid .dungeon-room")).toHaveCount(16);
  await expect(page.locator("#dungeon-grid .current-room")).toHaveCount(1);
  const result=await page.locator("#dungeon-grid .hidden-room").evaluateAll(nodes=>({
    count:nodes.length,
    empty:nodes.every(node=>node.textContent.trim()===""&&!node.hasAttribute("data-room-id"))
  }));
  expect(result.count).toBe(15);
  expect(result.empty).toBe(true);
  await page.locator("#dungeon-grid .current-room").click();
  await expect(page.locator("#dungeon-room-context")).toBeVisible();
  await expect(page.locator("#dungeon-room-details")).toContainText("Sala del Juez");
});

test("movement reveals the pre-oriented room and enters after one confirmation", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
  const targetPosition=await page.evaluate(() => {
    const dev=window.FateweaverDev,dungeon=dev.getDungeon(),player=dungeon.getMovementState().position;
    const cell=dungeon.cells.find(candidate=>!candidate.revealed&&dungeon.validOrientations(candidate.x,candidate.y,player.x,player.y).length>0);
    if(!cell)throw new Error("No hay una habitación oculta adyacente válida.");
    const room=window.FateweaverDungeon.rooms.find(item=>item.id==="room-02");
    if(!room)throw new Error("No se encontró la habitación segura de interacción.");
    const dx=cell.x-player.x,dy=cell.y-player.y,side=dx===1?"E":dx===-1?"W":dy===1?"S":"N",opposite={N:"S",E:"W",S:"N",W:"E"}[side];
    const rotation=[0,90,180,270].find(value=>dungeon.openingsAt(room,value).includes(opposite));
    if(rotation===undefined)throw new Error("No se pudo orientar la habitación de prueba.");
    cell.card=room;cell.rotation=rotation;
    const turn=dev.getTurn();turn.phase="actions";dungeon.clearMovementPoints();turn.dice[0].status="available";turn.dice[0].value=5;
    dev.show("dungeon");dev.renderDungeonView();
    return cell.position;
  });
  await page.locator('#dungeon-grid [data-position="'+targetPosition+'"].discoverable').click();
  await page.getByRole("button", { name: "Moverse", exact: true }).click();
  await expect(page.locator("#dungeon-movement-note")).toContainText("Destino seleccionado");
  await page.locator("#dungeon-movement-die-options .die-choice-button").first().click();
  await page.getByRole("button", { name: /Confirmar movimiento/ }).click();
  await expect(page.locator("#dungeon-map-orientation")).toHaveCount(0);
  await expect(page.locator("#dungeon-grid .current-room")).toHaveAttribute("data-position", /.+/);
  const result=await page.evaluate(() => {
    const dungeon=window.FateweaverDev.getDungeon(),turn=window.FateweaverDev.getTurn();
    const map=dungeon.getPublicMap(),position=dungeon.getMovementState().position;
    return {
      revealed:map.filter(cell=>cell.revealed).length,
      playerOnRevealed:map.some(cell=>cell.position===position.position&&cell.revealed),
      remainingMovement:dungeon.getMovementState().movementPoints,
      spentDice:turn.dice.filter(d=>d.status==="exhausted").length,
      hiddenLeak:map.filter(cell=>!cell.revealed).some(cell=>Object.hasOwn(cell,"card"))
    };
  });
  expect(result.revealed).toBe(2);
  expect(result.playerOnRevealed).toBe(true);
  expect(result.remainingMovement).toBeGreaterThanOrEqual(0);
  expect(result.spentDice).toBe(1);
  expect(result.hiddenLeak).toBe(false);
});

test("dungeon corridors render only reciprocal revealed connections and highlight those adjacent to the player", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.evaluate(() => {
    let selectedSeed=null;
    for(let seed=1;seed<=500&&!selectedSeed;seed++){
      let state=seed;
      window.FateweaverDev.Random.setProvider(()=>{state=(state*48271)%2147483647;return state/2147483647});
      const candidate=window.FateweaverDev.Dungeon.create(),source=candidate.getMovementState().position;
      if(candidate.cells.some(cell=>!cell.revealed&&Math.abs(cell.x-source.x)+Math.abs(cell.y-source.y)===1&&candidate.validOrientations(cell.x,cell.y,source.x,source.y).length>0))selectedSeed=seed;
    }
    if(!selectedSeed)throw new Error("No se encontró una semilla con habitación adyacente conectable.");
    let state=selectedSeed;
    window.FateweaverDev.Random.setProvider(()=>{state=(state*48271)%2147483647;return state/2147483647});
  });
  await page.getByRole("button", { name: "Comenzar" }).click();
  const result = await page.evaluate(() => {
    const dungeon=window.FateweaverDev.getDungeon(),turn=window.FateweaverDev.getTurn();
    turn.phase="actions";turn.dice[0].status="available";
    const source=dungeon.getMovementState().position;
    const target=dungeon.cells.find(cell=>!cell.revealed&&Math.abs(cell.x-source.x)+Math.abs(cell.y-source.y)===1&&dungeon.validOrientations(cell.x,cell.y,source.x,source.y).length>0);
    if(!target)throw new Error("No se encontró una habitación adyacente conectable.");
    const rotations=dungeon.validOrientations(target.x,target.y,source.x,source.y);
    if(!rotations.length)throw new Error("No existe conexión preasignada con la habitación adyacente.");
    dungeon.reveal(target.x,target.y,source.x,source.y);
    window.FateweaverDev.show("dungeon");
    const connections=dungeon.getConnections().map(pair=>pair.slice().sort((a,b)=>a-b).join(":"));
    const generated=dungeon.getGeneratedConnections().map(pair=>pair.slice().sort((a,b)=>a-b).join(":"));
    const rendered=[...document.querySelectorAll("#dungeon-grid .room-door")];
    const map=dungeon.getPublicMap();
    const revealed=map.filter(cell=>cell.revealed);
    const expectedDoorCount=revealed.reduce((sum,cell)=>sum+generated.filter(pair=>pair.split(":").includes(String(cell.position))).length,0);
    const valid=rendered.every(door=>{
      const room=door.closest(".dungeon-room"),position=Number(room.dataset.position);
      const side=["N","E","S","W"].find(key=>door.classList.contains("room-door-"+key.toLowerCase()));
      const cell=map.find(item=>item.position===position);
      const delta={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]}[side];
      const neighbor=map.find(item=>item.x===cell.x+delta[0]&&item.y===cell.y+delta[1]);
      return Boolean(side&&cell?.revealed&&neighbor&&generated.includes([position,neighbor.position].sort((a,b)=>a-b).join(":")));
    });
    const sourceDoors=rendered.filter(door=>Number(door.closest(".dungeon-room").dataset.position)===source.position).length;
    const targetDoors=rendered.filter(door=>Number(door.closest(".dungeon-room").dataset.position)===target.position).length;
    const sourceDegree=generated.filter(pair=>pair.split(":").includes(String(source.position))).length;
    const targetDegree=generated.filter(pair=>pair.split(":").includes(String(target.position))).length;
    const side=target.y<source.y?"N":target.x>source.x?"E":target.y>source.y?"S":"W";
    const opposite={N:"S",E:"W",S:"N",W:"E"}[side];
    const sourceDoor=rendered.some(door=>Number(door.closest(".dungeon-room").dataset.position)===source.position&&door.classList.contains("room-door-"+side.toLowerCase()));
    const targetDoor=rendered.some(door=>Number(door.closest(".dungeon-room").dataset.position)===target.position&&door.classList.contains("room-door-"+opposite.toLowerCase()));
    return {connections,renderedCount:rendered.length,expectedDoorCount,valid,sourceDoors,targetDoors,sourceDegree,targetDegree,sourceDoor,targetDoor,hiddenDoors:document.querySelectorAll("#dungeon-grid .hidden-room .room-door").length};
  });
  expect(result.connections).toHaveLength(1);
  expect(result.renderedCount).toBe(result.expectedDoorCount);
  expect(result.valid).toBe(true);
  expect(result.sourceDoors).toBe(result.sourceDegree);
  expect(result.targetDoors).toBe(result.targetDegree);
  expect(result.sourceDoor).toBe(true);
  expect(result.targetDoor).toBe(true);
  expect(result.hiddenDoors).toBe(0);
});

test("only unrevealed rooms reachable through a reciprocal connection from the player receive a bright discoverable border", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.evaluate(() => {
    let selectedSeed=null;
    for(let seed=1;seed<=500&&!selectedSeed;seed++){
      let state=seed;
      window.FateweaverDev.Random.setProvider(()=>{state=(state*48271)%2147483647;return state/2147483647});
      const candidate=window.FateweaverDev.Dungeon.create(),source=candidate.getMovementState().position;
      if(candidate.cells.some(cell=>!cell.revealed&&Math.abs(cell.x-source.x)+Math.abs(cell.y-source.y)===1&&candidate.validOrientations(cell.x,cell.y,source.x,source.y).length>0))selectedSeed=seed;
    }
    if(!selectedSeed)throw new Error("No se encontró una semilla con habitación adyacente conectable.");
    let state=selectedSeed;
    window.FateweaverDev.Random.setProvider(()=>{state=(state*48271)%2147483647;return state/2147483647});
  });
  await page.getByRole("button", { name: "Comenzar" }).click();
  await page.evaluate(() => {
    const turn=window.FateweaverDev.getTurn();
    turn.phase="actions";turn.dice[0].status="available";
    window.FateweaverDev.show("dungeon");
  });
  const result=await page.locator("#dungeon-grid .hidden-room").evaluateAll(nodes=>nodes.map(node=>({
    enabled:node.getAttribute("aria-disabled")!=="true",
    discoverable:node.classList.contains("discoverable"),
    border:getComputedStyle(node).borderTopColor,
    borderWidth:getComputedStyle(node).borderTopWidth,
    shadow:getComputedStyle(node).boxShadow
  })));
  const candidates=result.filter(node=>node.discoverable);
  const blocked=result.filter(node=>!node.discoverable);
  expect(candidates.length).toBeGreaterThan(0);
  expect(candidates.length).toBeGreaterThan(0);
  for(const candidate of candidates){
    expect(candidate.enabled).toBe(true);
    expect(parseFloat(candidate.borderWidth)).toBeGreaterThanOrEqual(2);
    expect(candidate.border).not.toBe(blocked[0]?.border);
    expect(candidate.shadow).not.toBe("none");
  }
  expect(blocked.every(node=>!node.enabled)).toBe(true);
});

test("main floating navigation switches between dungeon, character, objectives and help", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.evaluate(() => {
    let selectedSeed=null;
    for(let seed=1;seed<=500&&!selectedSeed;seed++){
      let state=seed;
      window.FateweaverDev.Random.setProvider(()=>{state=(state*48271)%2147483647;return state/2147483647});
      const candidate=window.FateweaverDev.Dungeon.create(),source=candidate.getMovementState().position;
      if(candidate.cells.some(cell=>!cell.revealed&&Math.abs(cell.x-source.x)+Math.abs(cell.y-source.y)===1&&candidate.validOrientations(cell.x,cell.y,source.x,source.y).length>0))selectedSeed=seed;
    }
    if(!selectedSeed)throw new Error("No se encontró una semilla con habitación adyacente conectable.");
    let state=selectedSeed;
    window.FateweaverDev.Random.setProvider(()=>{state=(state*48271)%2147483647;return state/2147483647});
  });
  await page.getByRole("button", { name: "Comenzar" }).click();
  expect(await page.locator("#global-navigation").isHidden()).toBe(true);
  await page.evaluate(() => {
    window.FateweaverDev.getTurn().phase = "actions";
    window.FateweaverDev.show("dungeon");
  });
  expect(await page.locator("#global-navigation").isVisible()).toBe(true);
  await page.getByRole("button", { name: "Abrir navegación principal" }).click();
  await page.locator("#global-nav-menu [data-main-tab=\"character\"]").click();
  await expect(page.locator("#view-character")).toBeVisible();
  await expect(page.locator("#character-tab-sheet .character-sheet")).toBeVisible();
  await expect(page.locator("#character-fragments .fragment-slot")).toHaveCount(4);
  await page.getByRole("button", { name: "Abrir navegación principal" }).click();
  await expect(page.getByRole("button", { name: /Objetivos/ })).toBeVisible();
  await page.getByRole("button", { name: /Objetivos/ }).click();
  await expect(page.locator("#view-objectives")).toBeVisible();
  await expect(page.locator("#objective-track .objective-turn")).toHaveCount(18);
  await expect(page.locator('#objective-track [data-turn="1"]')).toHaveAttribute("aria-current", "step");
  await page.getByRole("button", { name: "Abrir navegación principal" }).click();
  await page.getByRole("button", { name: /Ayuda/ }).click();
  await expect(page.locator("#view-help")).toBeVisible();
  await expect(page.locator("#view-help .help-card")).toHaveCount(6);
  await page.getByRole("button", { name: "Abrir navegación principal" }).click();
  await page.getByRole("button", { name: /Mazmorra/ }).click();
  await expect(page.locator("#view-dungeon")).toBeVisible();
  await expect(page.locator('[data-main-tab="dungeon"]')).toHaveAttribute("aria-current", "page");
});


test("mobile global navigation overlays the active view and keeps every option comfortably tappable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
  await page.evaluate(() => {
    window.FateweaverDev.getTurn().phase = "actions";
    window.FateweaverDev.show("dungeon");
  });

  const viewBefore = await page.locator("#setup-window").boundingBox();
  await page.getByRole("button", { name: "Abrir navegación principal" }).click();
  const menu = page.locator("#global-nav-menu");
  await expect(menu).toBeVisible();
  const measurements = await page.locator("#global-nav-menu [data-main-tab]").evaluateAll(nodes =>
    nodes.map(node => {
      const rect = node.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    })
  );
  const viewAfter = await page.locator("#setup-window").boundingBox();

  expect(measurements).toHaveLength(4);
  for (const item of measurements) {
    expect(item.x).toBeGreaterThanOrEqual(0);
    expect(item.y).toBeGreaterThanOrEqual(0);
    expect(item.x + item.width).toBeLessThanOrEqual(390);
    expect(item.y + item.height).toBeLessThanOrEqual(844);
    expect(item.height).toBeGreaterThanOrEqual(44);
  }
  expect(viewAfter.x).toBe(viewBefore.x);
  expect(viewAfter.y).toBe(viewBefore.y);
  expect(viewAfter.width).toBe(viewBefore.width);
  expect(viewAfter.height).toBe(viewBefore.height);
  await page.getByRole("button", { name: "Personaje", exact: true }).click();
  await expect(page.locator("#view-character")).toBeVisible();
  await expect(menu).toBeHidden();
});

test("help tab describes implemented actions and limits room interactions to the occupied room", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
  await page.evaluate(() => {
    window.FateweaverDev.getTurn().phase = "actions";
    window.FateweaverDev.show("help");
  });
  const actionsHelp = await page.locator("#view-help .help-card").filter({ has: page.getByRole("heading", { name: "Acciones" }) }).innerText();
  expect(actionsHelp).toContain("Puedes explorar, moverte, combatir, resolver trampas");
  expect(actionsHelp).toContain("Las interacciones solo pueden realizarse desde la habitación ocupada.");
  expect(actionsHelp).not.toContain("todavía no están integradas");
});


test("dungeon status bar reflects live turn, health and individual die states", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
  await page.evaluate(() => {
    const turn = window.FateweaverDev.getTurn(); turn.phase = "actions"; turn.character.hp = 7;
    turn.dice[0].status = "available"; turn.dice[1].status = "exhausted"; turn.dice[2].status = "unassigned";
    turn.character.equipment = { primary: "warrior-axe", secondary: "warrior-shield", armor: "warrior-chest", accessories: ["magic-orb"] };
    turn.racialEffects.adaptability = { attack: 1, defense: 0 };
    window.FateweaverDev.show("dungeon");
  });
  await expect(page.locator("#status-turn")).toHaveText("1");
  await expect(page.locator("#status-hp")).toHaveText("7/10 ❤️");
  await expect(page.locator("#status-attack")).toHaveText("4");
  await expect(page.locator("#status-defense")).toHaveText("1");
  await expect(page.locator("#status-magic")).toHaveText("1");
  await expect(page.locator("#status-xp")).toHaveText("0 ⭐");
  const expectedDice = await page.evaluate(() => window.FateweaverDev.getTurn().dice.length);
  expect(expectedDice).toBeGreaterThan(0);
  await expect(page.locator("#status-dice .status-die")).toHaveCount(expectedDice);
  await expect(page.locator("#status-dice .status-die").nth(0)).toHaveClass(/available/);
  await expect(page.locator("#status-dice .status-die").nth(1)).toHaveClass(/exhausted/);
  await expect(page.locator("#status-dice .status-die").nth(2)).toHaveClass(/pending/);
});
test("dungeon internal floating navigation scrolls to its two sections and closes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click(); await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click(); await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield"); await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
  await page.evaluate(() => { window.FateweaverDev.getTurn().phase = "actions"; window.FateweaverDev.show("dungeon"); });
  const nav=page.locator("#dungeon-section-navigation"); await expect(nav).toBeVisible();
  await page.getByRole("button", { name: "Abrir navegación de mazmorra" }).click();
  const menu=page.locator("#dungeon-section-menu"); await expect(menu).toBeVisible(); await expect(menu.locator("button")).toHaveCount(2);
  const box=await menu.locator("button").first().boundingBox(); expect(box.height).toBeGreaterThanOrEqual(44);
  await menu.getByRole("button", { name: /Enemigos/ }).click(); await expect(menu).toBeHidden();
  await expect(page.locator("#dungeon-enemies-section")).toBeInViewport();
});


test("initial dice roll and selective reroll animate only the dice being rolled and lock controls", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
  const dice=page.locator("#dice-pool .die-card"),count=await dice.count();
  await page.getByRole("button", { name: "Lanzar dados" }).click();
  await expect(page.locator("#dice-pool .dice-rolling")).toHaveCount(count);
  await expect(page.locator("#dice-controls button").first()).toBeDisabled();
  await expect(dice.first()).toBeDisabled();
  await expect(page.locator("#dice-pool .dice-rolling")).toHaveCount(0,{timeout:2000});
  await expect(page.locator("#turn-status")).toContainText("Relances");
  const before=await dice.evaluateAll(nodes=>nodes.map(node=>({id:node.dataset.dieId,value:node.querySelector(".die-value").textContent})));
  await dice.first().click();
  await page.getByRole("button",{name:/Relanzar seleccionados/}).click();
  await expect(page.locator("#dice-pool .dice-rolling")).toHaveCount(1);
  expect(await page.locator("#dice-pool .dice-rolling").getAttribute("data-die-id")).toBe(before[0].id);
  await expect(dice.nth(1)).toBeDisabled();
  await expect(page.locator("#dice-pool .dice-rolling")).toHaveCount(0,{timeout:2000});
  const after=await dice.evaluateAll(nodes=>nodes.map(node=>({id:node.dataset.dieId,value:node.querySelector(".die-value").textContent})));
  expect(after.slice(1)).toEqual(before.slice(1));
});

test("dice roll animation respects reduced-motion preference without delaying the roll", async ({ page }) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto(gameFile);
  await page.getByRole("button",{name:"Continuar"}).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button",{name:"Confirmar raza"}).click();
  await page.locator("#pick-primary").selectOption({index:1});
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button",{name:"Confirmar selección"}).click();
  await page.getByRole("button",{name:"Comenzar"}).click();
  await page.getByRole("button",{name:"Lanzar dados"}).click();
  await expect(page.locator("#turn-status")).toContainText("Relances",{timeout:1000});
  await expect(page.locator("#dice-pool .dice-rolling")).toHaveCount(0);
});

test("the player token animates from its old room only after a confirmed move", async ({ page }) => {
  await page.addInitScript(()=>{window.__playerAnimations=[];window.__playerAnimationInstance=null;Element.prototype.animate=function(keyframes,options){const animation={onfinish:null,oncancel:null,cancel(){this.oncancel?.()},finish(){this.onfinish?.()},play(){},pause(){}};window.__playerAnimationInstance=animation;window.__playerAnimations.push({className:String(this.className),keyframes,options});return animation}});
  await page.goto(gameFile);
  await page.getByRole("button",{name:"Continuar"}).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button",{name:"Confirmar raza"}).click();
  await page.locator("#pick-primary").selectOption({index:1});
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button",{name:"Confirmar selección"}).click();
  await page.getByRole("button",{name:"Comenzar"}).click();
  const targetPosition=await page.evaluate(()=>{
    const dev=window.FateweaverDev,dungeon=dev.getDungeon(),player=dungeon.getMovementState().position;
    const cell=dungeon.cells.find(candidate=>!candidate.revealed&&dungeon.validOrientations(candidate.x,candidate.y,player.x,player.y).length>0);
    if(!cell)throw new Error("No hay una habitación oculta adyacente válida.");
    const room=window.FateweaverDungeon.rooms.find(item=>item.id==="room-02");
    if(!room)throw new Error("No se encontró la habitación segura de interacción.");
    const dx=cell.x-player.x,dy=cell.y-player.y,side=dx===1?"E":dx===-1?"W":dy===1?"S":"N",opposite={N:"S",E:"W",S:"N",W:"E"}[side];
    const rotation=[0,90,180,270].find(value=>dungeon.openingsAt(room,value).includes(opposite));
    if(rotation===undefined)throw new Error("No se pudo orientar la habitación de prueba.");
    cell.card=room;cell.rotation=rotation;
    const turn=dev.getTurn();turn.phase="actions";turn.dice[0].status="available";turn.dice[0].value=4;
    dev.show("dungeon");dev.renderDungeonView();
    return cell.position;
  });
  await page.locator('#dungeon-grid [data-position="'+targetPosition+'"].discoverable').click();
  await page.getByRole("button", { name: "Moverse", exact: true }).click();
  expect(await page.evaluate(()=>window.__playerAnimations.length)).toBe(0);
  await page.locator("#dungeon-movement-die-options .die-choice-button").first().click();
  await page.getByRole("button",{name:/Confirmar movimiento/}).click();
  const animation=await page.evaluate(()=>window.__playerAnimations);
  expect(animation).toHaveLength(1);
  expect(animation[0].className).toContain("dungeon-player-token");
  expect(animation[0].options.duration).toBe(280);
  expect(animation[0].keyframes[0].transform).not.toBe("translate(0,0)");
  expect(animation[0].keyframes[1].transform).toBe("translate(0,0)");
  await expect(page.locator("#view-dungeon")).toHaveAttribute("aria-busy","true");
  expect(await page.locator("#view-dungeon").evaluate(element=>element.inert)).toBe(true);
  expect(await page.locator("#global-navigation").evaluate(element=>element.inert)).toBe(true);
  await page.evaluate(()=>window.__playerAnimationInstance.finish());
  await expect(page.locator("#view-dungeon")).not.toHaveAttribute("aria-busy");
  expect(await page.locator("#view-dungeon").evaluate(element=>element.inert)).toBe(false);
  expect(await page.locator("#global-navigation").evaluate(element=>element.inert)).toBe(false);
  await expect(page.locator("#dungeon-grid .current-room .dungeon-player-token")).toBeVisible();
});

test("cancelling a provisional destination leaves the hidden room and movement unchanged", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button", { name: "Confirmar raza" }).click();
  await page.locator("#pick-primary").selectOption({ index: 1 });
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button", { name: "Confirmar selección" }).click();
  await page.getByRole("button", { name: "Comenzar" }).click();
  const targetPosition=await page.evaluate(()=>{
    const dev=window.FateweaverDev,dungeon=dev.getDungeon(),player=dungeon.getMovementState().position;
    const cell=dungeon.cells.find(candidate=>!candidate.revealed&&dungeon.validOrientations(candidate.x,candidate.y,player.x,player.y).length>0);
    if(!cell)throw new Error("No hay una habitación oculta adyacente válida.");
    const room=window.FateweaverDungeon.rooms.find(item=>item.id==="room-02");
    if(!room)throw new Error("No se encontró la habitación segura de interacción.");
    const dx=cell.x-player.x,dy=cell.y-player.y,side=dx===1?"E":dx===-1?"W":dy===1?"S":"N",opposite={N:"S",E:"W",S:"N",W:"E"}[side];
    const rotation=[0,90,180,270].find(value=>dungeon.openingsAt(room,value).includes(opposite));
    if(rotation===undefined)throw new Error("No se pudo orientar la habitación de prueba.");
    cell.card=room;cell.rotation=rotation;
    const turn=dev.getTurn();turn.phase="actions";turn.dice[0].status="available";turn.dice[0].value=5;
    dev.show("dungeon");dev.renderDungeonView();
    return cell.position;
  });
  const before=await page.evaluate(()=>({position:window.FateweaverDev.getDungeon().getMovementState().position.position,hidden:window.FateweaverDev.getDungeon().getPublicMap().filter(c=>!c.revealed).length}));
  const target=page.locator('#dungeon-grid [data-position="'+targetPosition+'"].discoverable');
  await target.click();
  await page.getByRole("button",{name:"Moverse",exact:true}).click();
  await page.locator("#dungeon-cancel-movement").click();
  const cancelled=await page.evaluate(()=>({position:window.FateweaverDev.getDungeon().getMovementState().position.position,hidden:window.FateweaverDev.getDungeon().getPublicMap().filter(c=>!c.revealed).length,pending:window.FateweaverDev.getPendingDungeonReveal()}));
  expect(cancelled).toEqual({...before,pending:null});
  await page.locator('#dungeon-grid [data-position="'+targetPosition+'"].discoverable').click();
  await page.getByRole("button",{name:"Moverse",exact:true}).click();
  await page.locator("#dungeon-movement-die-options .die-choice-button").first().click();
  await page.getByRole("button",{name:/Confirmar movimiento/}).click();
  const entered=await page.evaluate(()=>({position:window.FateweaverDev.getDungeon().getMovementState().position.position,hidden:window.FateweaverDev.getDungeon().getPublicMap().filter(c=>!c.revealed).length}));
  expect(entered.hidden).toBe(before.hidden-1);expect(entered.position).not.toBe(before.position);
  await page.getByRole("button",{name:"Mi ubicación"}).click();
  await expect(page.locator("#dungeon-grid .current-room")).toHaveAttribute("data-position",String(entered.position));
});

test("player movement skips token animation when reduced motion is requested", async ({ page }) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.addInitScript(()=>{window.__playerAnimations=[];Element.prototype.animate=function(keyframes,options){window.__playerAnimations.push({keyframes,options});return{cancel(){},finish(){},play(){},pause(){}}}});
  await page.goto(gameFile);
  await page.getByRole("button",{name:"Continuar"}).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button",{name:"Confirmar raza"}).click();
  await page.locator("#pick-primary").selectOption({index:1});
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button",{name:"Confirmar selección"}).click();
  await page.getByRole("button",{name:"Comenzar"}).click();
  await page.evaluate(()=>{const turn=window.FateweaverDev.getTurn();turn.phase="actions";turn.dice[0].status="available";window.FateweaverDev.show("dungeon")});
  await page.locator("#dungeon-grid .discoverable").first().click();
  await page.getByRole("button", { name: "Moverse", exact: true }).click();
  await page.locator("#dungeon-movement-die-options .die-choice-button").first().click();
  await page.getByRole("button",{name:/Confirmar movimiento/}).click();
  await expect(page.locator("#dungeon-map-orientation")).toHaveCount(0);
  expect(await page.evaluate(()=>window.__playerAnimations.length)).toBe(0);
});

test("all five color themes preserve readable contrast and consistent typography", async ({ page }) => {
  await page.goto(gameFile);
  await page.getByRole("button",{name:"Continuar"}).click();
  await page.locator('#race-list .race[data-race-id="human"]').click();
  await page.getByRole("button",{name:"Confirmar raza"}).click();
  await page.locator("#pick-primary").selectOption({index:1});
  await page.locator("#pick-secondary").selectOption("light-shield");
  await page.getByRole("button",{name:"Confirmar selección"}).click();
  await page.getByRole("button",{name:"Comenzar"}).click();
  await page.evaluate(()=>{const turn=window.FateweaverDev.getTurn();turn.phase="actions";turn.dice[0].status="available";window.FateweaverDev.show("dungeon")});
  const results=[];
  for(const theme of ["blue","green","red","gray","gold"]){
    await page.locator("#theme-toggle").click();
    await page.locator('[data-theme-choice="'+theme+'"]').click();
    results.push(await page.evaluate(()=>{
      const css=getComputedStyle(document.body),parse=v=>{if(v.startsWith("#")){const h=v.slice(1);return h.length===3?[...h].map(x=>parseInt(x+x,16)):[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))}if(v.startsWith("color(srgb")){const m=v.slice(v.indexOf("srgb")+4).match(/[\d.]+/g);return m?m.slice(0,3).map(Number).map(x=>x*255):null}const m=v.match(/[\d.]+/g);return m?m.slice(0,3).map(Number):null};
      const lum=rgb=>{const c=rgb.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2]};
      const ratio=(a,b)=>{const x=lum(parse(a)),y=lum(parse(b));return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
      const text=css.getPropertyValue("--text").trim(),muted=css.getPropertyValue("--muted").trim(),title=css.getPropertyValue("--gold2").trim(),panel=css.getPropertyValue("--panel").trim(),panel2=css.getPropertyValue("--panel2").trim(),room=document.querySelector("#dungeon-grid .dungeon-room--judge"),rs=getComputedStyle(room);
      const panelStart=parse(css.getPropertyValue("--window-start").trim()),panelBackground=getComputedStyle(document.querySelector("#view-dungeon")).backgroundImage;
      return{theme:document.body.dataset.theme,panelUsesTheme:panelBackground.includes("rgb("+panelStart.join(", ")+")"),normalPanel:ratio(text,panel),normalPanel2:ratio(text,panel2),mutedPanel:ratio(muted,panel),mutedPanel2:ratio(muted,panel2),titlePanel:ratio(title,panel),room:ratio(rs.color,rs.backgroundColor),font:getComputedStyle(document.body).fontFamily,heading:getComputedStyle(document.querySelector(".brand h1")).fontFamily};
    }));
  }
  for(const r of results){
    expect(r.panelUsesTheme,r.theme+" panel uses theme surfaces").toBe(true);
    expect(r.normalPanel,r.theme+" normal/panel").toBeGreaterThanOrEqual(4.5);
    expect(r.normalPanel2,r.theme+" normal/panel2").toBeGreaterThanOrEqual(4.5);
    expect(r.mutedPanel,r.theme+" muted/panel").toBeGreaterThanOrEqual(4.5);
    expect(r.mutedPanel2,r.theme+" muted/panel2").toBeGreaterThanOrEqual(4.5);
    expect(r.titlePanel,r.theme+" title/panel").toBeGreaterThanOrEqual(4.5);
    expect(r.room,r.theme+" room label").toBeGreaterThanOrEqual(4.5);
    expect(r.font).toContain("Inter");expect(r.heading).toContain("Cinzel");
  }
});


test("Path of Threads grants the extra movement point to every movement die", async ({ page }) => {
  await page.goto(gameFile);
  const result = await page.evaluate(() => {
    const Dungeon = window.FateweaverDev.Dungeon;
    const red = Dungeon.create().beginMovement("red", { threadPathBonus: true });
    const blue = Dungeon.create().beginMovement("blue", { threadPathBonus: true });
    const ordinaryRed = Dungeon.create().beginMovement("red");
    const green = Dungeon.create().beginMovement("green", { threadPathBonus: true });
    const armoredGreen = Dungeon.create().beginMovement("green", { greenReduced: true, threadPathBonus: true });
    return { red: red.added, blue: blue.added, ordinaryRed: ordinaryRed.added, green: green.added, armoredGreen: armoredGreen.added };
  });
  expect(result).toEqual({ red: 2, blue: 2, ordinaryRed: 1, green: 3, armoredGreen: 2 });
});

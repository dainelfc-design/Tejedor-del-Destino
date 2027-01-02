(() => {
  "use strict";

  const DIRECTIONS = Object.freeze(["N", "E", "S", "W"]);
  const OPPOSITE = Object.freeze({ N: "S", E: "W", S: "N", W: "E" });

  const rooms = [
    ["room-01","Cámara de los Dardos",["S","E"],"trap","Dardos","Desactivar Dardos"],
    ["room-02","Cámara de Recuperación",["S","E"],"interaction","Buscar",null],
    ["room-03","Vestíbulo del Guardián Errante",["S","W"],"enemy","Generación automática","Buscar"],
    ["room-04","Cámara de los Portales",["N","E","W"],"interaction","Teletransportación",null],
    ["room-05","Cámara de la Llama Azul",["N","E","W"],"trap","Bola de fuego","Desactivar Bola de fuego"],
    ["room-06","Cruce del Acechador",["N","S","E"],"enemy","Generación automática","Buscar"],
    ["room-07","Cámara del Derrumbe",["N","E","S","W"],"trap","Derrumbe","Desactivar Derrumbe"],
    ["room-08","Fuente de la Vida",["N","E","W"],"interaction","Fuente de curación",null],
    ["room-09","Sala del Vigía",["N","E","W"],"enemy","Generación automática","Buscar"],
    ["room-10","Cámara de las Púas",["N","S","E"],"trap","Foso de púas","Desactivar Foso de púas"],
    ["room-11","Observatorio del Porvenir",["S","W"],"interaction","Previsión Lejana",null],
    ["room-12","Cámara del Cazador",["N","E","S","W"],"enemy","Generación automática","Buscar"],
    ["room-13","Sala del Destino Inestable",["N","E","W"],"trap","Inestabilidad del destino","Desactivar Inestabilidad del destino"],
    ["room-14","Cruce de la Sombra",["N","S","E"],"enemy","Generación automática","Buscar"],
    ["room-15","Cámara de la Roca Rodante",["N","E","S","W"],"trap","Roca rodante","Desactivar Roca rodante"],
    ["room-16","Cámara de la Muerte Súbita",["S","W"],"interaction","Destino Mortal",null],
    ["room-17","Altar del Intercambio Vital",["N","E","S","W"],"interaction","Convertidor de destino",null],
    ["room-18","Cámara del Devorador",["N","E","S","W"],"enemy","Generación automática","Buscar"],
    ["room-19","Forja del Destino",["N","E","W"],"interaction","Forzar destino",null],
    ["room-20","Santuario del Retorno",["N","E","S","W"],"interaction","Revertir el destino",null]
  ].map(([id,name,openings,kind,primary,secondary]) => Object.freeze({
    id, name, kind, openings: Object.freeze(openings.slice()),
    primary, secondary
  }));

  // Posiciones 1–16 del recorrido en espiral, expresadas como coordenadas x/y.
  const SPIRAL = Object.freeze([
    [1,1],[2,1],[2,2],[1,2],
    [0,2],[0,1],[0,0],[1,0],
    [2,0],[3,0],[3,1],[3,2],
    [3,3],[2,3],[1,3],[0,3]
  ].map(([x,y],index)=>Object.freeze({position:index+1,x,y})));

  function createEngine(options = {}) {
    const random = options.random || Math.random;
    if (typeof random !== "function") throw new TypeError("Se necesita un proveedor de azar.");
    function randomIndex(length) {
      const value = random();
      if (!(value >= 0 && value < 1)) throw new RangeError("El proveedor de azar debe devolver un número entre 0 y 1.");
      return Math.floor(value * length);
    }
    function shuffle(items) {
      const result = items.slice();
      for (let i=result.length-1;i>0;i--) {
        const j=randomIndex(i+1);
        [result[i],result[j]]=[result[j],result[i]];
      }
      return result;
    }
    function create() {
      let top,middle,lower,drawOrder,cells,start;
      const ORIENTATIONS=Object.freeze([0,90,180,270]);
      const specialOpenings=Object.freeze(["N","E","S","W"]);
      function getCell(x,y) {
        return cells.find(cell=>cell.x===x&&cell.y===y)||null;
      }
      function openingsAt(card,rotation=0) {
        if(!ORIENTATIONS.includes(rotation))throw new RangeError("La orientación debe ser 0°, 90°, 180° o 270°.");
        const turns=rotation/90;
        return card.openings.map(side=>DIRECTIONS[(DIRECTIONS.indexOf(side)+turns)%4]);
      }
      function sideBetween(a,b) {
        const dx=b.x-a.x,dy=b.y-a.y;
        if(dx===0&&dy===-1)return "N";
        if(dx===1&&dy===0)return "E";
        if(dx===0&&dy===1)return "S";
        if(dx===-1&&dy===0)return "W";
        return null;
      }
      function hasPhysicalConnection(a,b) {
        if(!a||!b)return false;
        const side=sideBetween(a,b);
        if(!side)return false;
        return openingsAt(a.card,a.rotation||0).includes(side)&&
          openingsAt(b.card,b.rotation||0).includes(OPPOSITE[side]);
      }
      function isFullyConnected() {
        const visited=new Set([start.position]),queue=[start];
        while(queue.length){
          const current=queue.shift();
          for(const next of cells){
            if(!visited.has(next.position)&&hasPhysicalConnection(current,next)){
              visited.add(next.position);queue.push(next);
            }
          }
        }
        return visited.size===cells.length;
      }
      function orientCompleteMap() {
        cells.forEach(cell=>{cell.rotation=0});
        if(isFullyConnected())return true;
        let best=null,bestChanges=Infinity;
        // Se prueban orientaciones aleatorias y se conserva la solución que menos fichas gira.
        for(let attempt=0;attempt<256;attempt++){
          let changes=0;
          for(const cell of cells){
            const canRotate=cell!==start&&cell.card.openings.length<4;
            cell.rotation=canRotate?ORIENTATIONS[randomIndex(4)]:0;
            if(canRotate&&cell.rotation!==0)changes++;
          }
          if(changes<bestChanges&&isFullyConnected()){
            best=cells.map(cell=>cell.rotation||0);bestChanges=changes;
            if(bestChanges<=1)break;
          }
        }
        if(!best)return false;
        cells.forEach((cell,index)=>{cell.rotation=best[index]});
        return true;
      }
      let layoutReady=false;
      // Si una distribución concreta no admite una orientación conectada, se vuelve a generar
      // el mazo completo respetando selección, pilas, orden y espiral originales.
      for(let layoutAttempt=0;layoutAttempt<100&&!layoutReady;layoutAttempt++){
        const selected=shuffle(rooms).slice(0,13);
        const topNormal=selected.slice(0,3),middleNormal=selected.slice(3,8),lowerNormal=selected.slice(8,13);
        top=shuffle([...topNormal,{id:"judge-room",name:"Sala del Juez",kind:"judge",openings:specialOpenings}]);
        middle=shuffle([...middleNormal,{id:"objective-1",name:"Sala de los Presagios",kind:"objective-1",openings:specialOpenings}]);
        lower=shuffle([...lowerNormal,{id:"objective-2",name:"Sala de Adivinación",kind:"objective-2",openings:specialOpenings}]);
        drawOrder=[...top,...middle,...lower];
        cells=SPIRAL.map((position,index)=>({...position,card:drawOrder[index],revealed:drawOrder[index].id==="judge-room"}));
        start=cells.find(cell=>cell.card.id==="judge-room");
        layoutReady=orientCompleteMap();
      }
      if(!layoutReady)throw new Error("No se pudo generar una distribución conectada sin alterar las entradas del catálogo.");
      function isConnected(a,b) {
        return Boolean(a&&b&&a.revealed&&b.revealed&&hasPhysicalConnection(a,b));
      }
      function adjacentRevealed(x,y) {
        return cells.filter(cell=>cell.revealed && sideBetween(cell,{x,y})!==null);
      }
      function validOrientations(x,y,fromX,fromY) {
        const target=getCell(x,y), source=getCell(fromX,fromY);
        if (!target || target.revealed || !source || !source.revealed || !sideBetween(source,target)) return [];
        return hasPhysicalConnection(source,target)?[target.rotation||0]:[];
      }
      function reveal(x,y,fromX,fromY,rotation) {
        const target=getCell(x,y), source=getCell(fromX,fromY);
        if (!target) throw new RangeError("La casilla de destino no existe.");
        if (target.revealed) throw new Error("La habitación ya está revelada.");
        if (!source || !source.revealed) throw new Error("La habitación de origen debe estar revelada.");
        if (rotation!==undefined&&rotation!==target.rotation) throw new Error("La orientación de esta habitación quedó fijada durante la generación.");
        if (!validOrientations(x,y,fromX,fromY).length) throw new Error("La habitación no tiene una conexión física con la habitación de origen.");
        target.revealed=true;
        const orientation=target.rotation||0;
        return {position:target.position,x:target.x,y:target.y,revealed:true,
          card:{id:target.card.id,name:target.card.name,kind:target.card.kind,
            rotation:orientation,openings:openingsAt(target.card,orientation)}};
      }
      function revealRemote(position,rotation) {
        const target=cells.find(cell=>cell.position===position);
        if (!target) throw new RangeError("La casilla de destino no existe.");
        if (target.revealed) throw new Error("La habitación ya está revelada.");
        if (rotation!==undefined&&rotation!==target.rotation) throw new Error("La orientación de esta habitación quedó fijada durante la generación.");
        target.revealed=true;
        const orientation=target.rotation||0;
        return {position:target.position,x:target.x,y:target.y,revealed:true,
          card:{id:target.card.id,name:target.card.name,kind:target.card.kind,
            rotation:orientation,openings:openingsAt(target.card,orientation)}};
      }
      let playerPosition={x:start.x,y:start.y,position:start.position};
      let movementPoints=0;
      function beginMovement(color, options={}) {
        const points = color==="red" || color==="blue" ? 1 :
          color==="green" ? (options.greenReduced ? 1 : 2) : 0;
        const bonus=options.threadPathBonus?1:0;
        if (!points) throw new RangeError("El color del dado de movimiento no es válido.");
        movementPoints += points+bonus;
        return {position:{...playerPosition},movementPoints,added:points+bonus};
      }
      function addMovementPoints(amount=1) {
        if(!Number.isInteger(amount)||amount<0)throw new RangeError("Los puntos de movimiento adicionales deben ser un entero no negativo.");
        movementPoints+=amount;
        return {position:{...playerPosition},movementPoints,added:amount};
      }
      function moveTo(x,y) {
        if (movementPoints<1) throw new Error("No quedan puntos de movimiento.");
        const target=getCell(x,y);
        const source=getCell(playerPosition.x,playerPosition.y);
        if (!target || !target.revealed || !isConnected(source,target)) {
          throw new Error("Solo puedes entrar en una habitación revelada y conectada.");
        }
        playerPosition={x:target.x,y:target.y,position:target.position};
        movementPoints-=1;
        return {position:{...playerPosition},movementPoints};
      }
      function getMovementState() {
        return {position:{...playerPosition},movementPoints};
      }
      function clearMovementPoints() {
        movementPoints=0;
        return {position:{...playerPosition},movementPoints};
      }
      function teleportTo(position) {
        const target=cells.find(cell=>cell.position===position&&cell.revealed);
        if (!target) throw new Error("El destino debe ser una habitación revelada.");
        playerPosition={x:target.x,y:target.y,position:target.position};
        return {position:{...playerPosition},movementPoints};
      }
      function shortestPath(fromPosition,toPosition) {
        const from=cells.find(cell=>cell.position===fromPosition && cell.revealed);
        const to=cells.find(cell=>cell.position===toPosition && cell.revealed);
        if (!from || !to) return [];
        const queue=[[from]], visited=new Set([from.position]);
        while (queue.length) {
          const path=queue.shift(), current=path[path.length-1];
          if (current.position===to.position) return path.map(cell=>cell.position);
          for (const next of cells) {
            if (!visited.has(next.position) && isConnected(current,next)) {
              visited.add(next.position);
              queue.push([...path,next]);
            }
          }
        }
        return [];
      }
      function distanceBetween(fromPosition,toPosition) {
        const path=shortestPath(fromPosition,toPosition);
        return path.length ? path.length-1 : Infinity;
      }
      function validRange(maxDistance) {
        if (maxDistance===undefined || maxDistance===Infinity) return Infinity;
        if (typeof maxDistance!=="number" || !Number.isFinite(maxDistance) || maxDistance<0) {
          throw new RangeError("El rango debe ser un número no negativo.");
        }
        return maxDistance;
      }
      function directPath(fromPosition,toPosition,maxDistance=Infinity) {
        const range=validRange(maxDistance);
        const path=shortestPath(fromPosition,toPosition);
        return path.length && path.length-1<=range ? path : [];
      }
      function lineOfSightPath(fromPosition,toPosition,maxDistance=Infinity) {
        const range=validRange(maxDistance);
        const from=cells.find(cell=>cell.position===fromPosition && cell.revealed);
        const to=cells.find(cell=>cell.position===toPosition && cell.revealed);
        if (!from || !to) return [];
        if (from.position===to.position) return [from.position];
        if (from.x!==to.x && from.y!==to.y) return [];
        const distance=Math.abs(to.x-from.x)+Math.abs(to.y-from.y);
        if (distance>range) return [];
        const stepX=Math.sign(to.x-from.x), stepY=Math.sign(to.y-from.y);
        const path=[from.position];
        let current=from;
        for (let step=0;step<distance;step++) {
          const next=getCell(current.x+stepX,current.y+stepY);
          if (!next || !isConnected(current,next)) return [];
          path.push(next.position);
          current=next;
        }
        return path;
      }
      function hasDirectPath(fromPosition,toPosition,maxDistance=Infinity) {
        return directPath(fromPosition,toPosition,maxDistance).length>0;
      }
      function hasLineOfSight(fromPosition,toPosition,maxDistance=Infinity) {
        return lineOfSightPath(fromPosition,toPosition,maxDistance).length>0;
      }
      return {
        width:4,
        height:4,
        cells,
        start:{x:start.x,y:start.y,position:start.position},
        piles:{top:top.map(card=>card.id),middle:middle.map(card=>card.id),lower:lower.map(card=>card.id)},
        beginMovement,
        addMovementPoints,
        moveTo,
        getMovementState,
        clearMovementPoints,
        teleportTo,
        shortestPath,
        distanceBetween,
        directPath,
        lineOfSightPath,
        hasDirectPath,
        hasLineOfSight,
        getCell,
        openingsAt,
        isConnected,
        adjacentRevealed,
        validOrientations,
        reveal,
        revealRemote,
        getGeneratedConnections() {
          const connections=[];
          for(const a of cells)for(const b of cells){
            if(a.position<b.position&&hasPhysicalConnection(a,b))connections.push([a.position,b.position]);
          }
          return connections;
        },
        isGeneratedMapConnected:isFullyConnected,
        getConnections() {
          const connections=[];
          for (const a of cells) if (a.revealed) for (const b of cells) {
            if (a.position<b.position && isConnected(a,b)) connections.push([a.position,b.position]);
          }
          return connections;
        },
        getPublicMap() {
          return cells.map(({position,x,y,card,revealed,rotation})=>({
            position,x,y,revealed,
            ...(revealed?{card:{id:card.id,name:card.name,kind:card.kind,
              rotation:rotation||0,openings:openingsAt(card,rotation||0)}}:{})
          }));
        },
      };
    }
    return Object.freeze({create});
  }

  window.FateweaverDungeon = Object.freeze({
    DIRECTIONS, OPPOSITE, rooms:Object.freeze(rooms), spiral:SPIRAL, createEngine
  });
})();

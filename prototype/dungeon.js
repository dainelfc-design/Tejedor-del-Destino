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

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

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
      const selected = shuffle(rooms).slice(0,13);
      const topNormal = selected.slice(0,3);
      const middleNormal = selected.slice(3,8);
      const lowerNormal = selected.slice(8,13);
      const top = shuffle([...topNormal,{id:"judge-room",name:"Sala del Juez",kind:"judge",openings:null}]);
      const middle = shuffle([...middleNormal,{id:"objective-1",name:"Objetivo I",kind:"objective-1",openings:null}]);
      const lower = shuffle([...lowerNormal,{id:"objective-2",name:"Objetivo II",kind:"objective-2",openings:null}]);
      const drawOrder = [...top,...middle,...lower];
      const cells = SPIRAL.map((position,index)=>({
        ...position,
        card:drawOrder[index],
        revealed:drawOrder[index].id==="judge-room"
      }));
      const start = cells.find(cell=>cell.card.id==="judge-room");
      return {
        width:4,
        height:4,
        cells,
        start:{x:start.x,y:start.y,position:start.position},
        piles:{top:top.map(card=>card.id),middle:middle.map(card=>card.id),lower:lower.map(card=>card.id)},
        getPublicMap() {
          return cells.map(({position,x,y,card,revealed})=>({
            position,x,y,revealed,
            ...(revealed?{card:{id:card.id,name:card.name,kind:card.kind}}:{})
          }));
        },
        reveal(x,y) {
          const cell=cells.find(item=>item.x===x&&item.y===y);
          if(!cell)return {ok:false,error:{code:"OUT_OF_BOUNDS",message:"La posición está fuera de la cuadrícula."}};
          if(cell.revealed)return {ok:false,error:{code:"ALREADY_REVEALED",message:"La habitación ya está revelada."}};
          cell.revealed=true;
          return {ok:true,value:{x,y,card:clone(cell.card)}};
        }
      };
    }
    return Object.freeze({create});
  }

  window.FateweaverDungeon = Object.freeze({
    DIRECTIONS, OPPOSITE, rooms:Object.freeze(rooms), spiral:SPIRAL, createEngine
  });
})();

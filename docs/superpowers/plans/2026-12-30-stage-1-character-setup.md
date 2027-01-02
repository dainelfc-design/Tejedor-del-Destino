# Etapa 1 — Preparación del personaje: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar la preparación inicial del personaje de Tejedor del Destino —razas, equipo, ranuras, efectos derivados y mazo— de forma verificable y conectada al flujo existente, sin iniciar todavía la mazmorra ni el motor de turnos.

**Architecture:** El HTML único seguirá siendo el artefacto ejecutable offline. Dentro de él se mantendrán límites explícitos entre catálogos inmutables, estado primario del personaje, operaciones de dominio, cálculos derivados y vistas; las pruebas de etapa se ejecutarán desde el modo de diagnóstico del propio archivo. Las acciones de interfaz llamarán operaciones de dominio y nunca mutarán directamente el personaje.

**Tech Stack:** HTML, CSS y JavaScript nativos; sin dependencias externas, compilación, CDN ni servidor. Pruebas técnicas ejecutables en navegador desde el HTML; azar inyectable para el orden del mazo.

**Spec:** `docs/REGLAMENTO_MAESTRO_PROVISIONAL.md` (secciones 3.2, 3.4, 3.6, 4.1–4.2 y 17–23); arquitectura base en `docs/PLAN_TECNICO_IMPLEMENTACION.md`; punto de partida `prototype/fateweaver.html` en `work/stage-0-foundation`.

## Global Constraints

- La selección de raza muestra las seis tarjetas completas simultáneamente. El icono aparece junto al nombre de la raza; debajo aparecen dados y HP, y las líneas «Habilidad racial: [nombre]», «Se activa con: [condición]» y «Efecto: [descripción]». No hay paneles desplegables ni un botón individual «Elegir raza»; pulsar o enfocar/activar una tarjeta selecciona esa raza. El botón único «Confirmar raza» aparece debajo de la lista y permanece deshabilitado hasta seleccionar una.


- La aplicación final debe entregarse como un único archivo HTML que funcione sin conexión.\n- Los iconos se integrarán como SVG locales mediante un registro semántico y un renderizador único; ninguna vista contendrá SVG duplicados ni dependerá de recursos externos. Los SVG fuente aprobados están en `assets/icons/game-icons/` y su catálogo/atribución en `assets/icons/game-icons/README.md`.
- Cada dato o regla mecánica tendrá una definición canónica.
- Los valores calculados se derivan de catálogos y estado actual; no se mantienen copias manuales que puedan quedar desactualizadas.
- Las acciones del jugador pasarán por funciones de dominio que validen requisitos y actualicen el estado.
- No se incorporarán dependencias externas sin necesidad demostrada.
- No se inventarán reglas, estadísticas, contenido, textos literales ni comportamientos pendientes.
- Una pieza de equipo debe estar en una única zona: equipada, mazo o descarte.
- El documento maestro prevalece sobre el código y sobre documentación técnica anterior.
- Después de confirmar el equipo, se abrirá la ventana de revisión y confirmación del personaje definida en las secciones 2.1 y 2.3 del reglamento.
- No se tocará el HTML legado ni se integrará a `main` durante esta etapa.

## Review Focus

1. **Sustitución de equipo a dos manos y de dos manos:** al cambiar de configuración, liberar ambas ranuras de mano y no dejar piezas huérfanas.
2. **Estado tras rechazar una acción:** una selección incompatible no debe alterar equipo, zonas, efectos ni mazo.
3. **Identidad y unicidad del equipo:** ninguna pieza puede aparecer equipada y en el mazo/descarte, ni duplicarse por volver atrás.
4. **Pérdida de la ranura adicional Mago:** si hay dos accesorios equipados, el jugador elige cuál descarta; confirmar la elección antes de mutar y conservar el otro.
5. **Reinicio y repetición de preparación:** resetear o volver a una selección anterior no debe conservar raza, HP, efectos o piezas de una preparación previa.

---

## Mapa de archivos

- **Modificar:** `prototype/fateweaver.html` — único artefacto ejecutable; incorporar catálogos, dominio, vistas y pruebas de la etapa en secciones internas ya establecidas, sin añadir bloques duplicados al final.
- **Crear:** este plan en `docs/superpowers/plans/2026-12-30-stage-1-character-setup.md`.
- **No crear** módulos JavaScript externos, paquetes, build scripts ni dependencias: contradirían el requisito del HTML único offline.
- **No modificar:** `docs/REGLAMENTO_MAESTRO_PROVISIONAL.md`, `docs/PLAN_TECNICO_IMPLEMENTACION.md`, HTML legado ni rama `main`.



## Arquitectura visual — iconos SVG

La interfaz utilizará como referencia artística el estilo de Game-icons.net. Los iconos se integrarán localmente en el HTML para conservar el funcionamiento offline. No se cargarán iconos desde CDN ni se dependerá de URLs externas en tiempo de ejecución.

**Estructura interna obligatoria (dentro del HTML, en secciones identificadas):**

- `IconLibrary`: definiciones SVG locales, organizadas como símbolos SVG reutilizables dentro de un sprite oculto. Cada símbolo tendrá un ID técnico único y un `viewBox` válido.
- `IconRegistry`: registro semántico que relaciona claves estables del juego (por ejemplo `race.human`, `equipment.weapon.sword`, `enemy.goblin`, `trap.spikes`, `room.treasure`, `ability.adaptability`) con IDs del sprite y metadatos de atribución. Los catálogos de razas/equipo referenciarán claves semánticas, nunca fragmentos SVG ni rutas de archivos.
- `IconRenderer`: única función/componente responsable de representar un icono en una vista, con tamaño, clase/tono y texto accesible opcionales. Las vistas no copiarán SVG ni construirán referencias por su cuenta.
- `IconCredits`: metadatos de autor, título del icono, fuente y licencia para generar una sección de créditos dentro de la aplicación.

**Reglas de integración y seguridad:**

- Los SVG se incorporarán dentro del HTML; no se utilizarán archivos externos en tiempo de ejecución. Esta condición forma parte de la política offline estricta.
- Los SVG fuente aprobados se almacenarán con fondo transparente y trazados en `currentColor`; el tono predeterminado será negro (`#000000`). Los cinco esqueletos reutilizarán un único SVG con colores por variante (Guerrero rojo, Arquero verde, Hechicero azul, Lancero naranja y Guardián morado), sin duplicar ni alterar la geometría del dibujo. No se alterará la autoría ni se presentará una adaptación como obra original.
- Rechazar o limpiar cualquier SVG que contenga scripts, `foreignObject`, manejadores de eventos, referencias externas, recursos embebidos no necesarios o contenido activo.
- Los símbolos tendrán IDs únicos y referencias internas controladas. No insertar SVG crudo desde datos de usuario.
- Cada entrada tendrá fallback accesible si falta el icono: nombre textual y/o símbolo neutral; un icono ausente nunca debe romper la pantalla.
- El icono es presentación, no regla: cambiar un icono no cambia estadísticas, compatibilidad, efectos ni estado del juego.
- Registrar por icono su título, autor y URL de origen. Game-icons.net declara la colección bajo CC BY 3.0; los créditos visibles deberán atribuir a los autores correspondientes y enlazar la fuente/licencia. Verificar la atribución específica de cada activo antes de distribuir la versión final.
- No seleccionar ni sustituir iconos por iniciativa propia. Todas las selecciones registradas en `assets/icons/game-icons/README.md` están aprobadas por el usuario y deben respetarse. Cualquier icono para una categoría o elemento no incluido en ese inventario requerirá aprobación antes de incorporarse.

**Contratos internos:**

- `IconRegistry.get(key)`: devuelve metadatos del icono o un resultado de ausencia explícito.
- `IconRenderer.render(key, options)`: produce la representación visual segura o el fallback, sin mutar estado de juego.
- `IconCredits.list()`: devuelve las atribuciones de los activos realmente incluidos.

## Política offline estricta

El HTML ejecutable será netamente offline desde esta etapa y no realizará solicitudes de red durante su uso.

- Todo CSS, JavaScript, SVG, fuente tipográfica, textura e imagen necesarios para la aplicación estarán integrados en el propio HTML o serán recursos locales incluidos dentro del mismo archivo.
- Prohibidos CDN, `@import`, Google Fonts, bibliotecas remotas, scripts externos, hojas de estilo externas, imágenes remotas, `fetch`, XHR, WebSocket, telemetría, analítica y llamadas a APIs durante la ejecución.
- Los enlaces de créditos pueden conservar la URL de origen como texto o hipervínculo informativo, pero la aplicación no intentará abrirlos ni consultarlos automáticamente.
- La descarga y revisión de activos desde Game-icons.net es una tarea de preparación/desarrollo, no una dependencia del juego. Los SVG seleccionados se validarán, se integrarán en el sprite local y el HTML final no dependerá del sitio.
- Añadir una comprobación de auditoría que busque referencias de red en HTML/CSS/JS y una prueba manual desconectando la red antes de abrir el archivo. La prueba debe comprobar que la preparación y las pantallas implementadas funcionan sin conexión.

## Selección aprobada de iconos de raza

El usuario aprobó visualmente la selección de los seis iconos de raza. Esta selección es definitiva para la implementación salvo que el usuario solicite un cambio. No sustituir ni reinterpretar los iconos por iniciativa propia.

| Raza | Clave semántica | Icono | Autor | Fuente |
|---|---|---|---|---|
| Humano | `race.human` | Monk Face (`monk-face`) | Delapouite | https://game-icons.net/1x1/delapouite/monk-face.html |
| Elfo | `race.elf` | Woman Elf Face (`woman-elf-face`) | Delapouite | https://game-icons.net/1x1/delapouite/woman-elf-face.html |
| Enano | `race.dwarf` | Dwarf Face (`dwarf-face`) | Delapouite | https://game-icons.net/1x1/delapouite/dwarf-face.html |
| Semiorco | `race.half-orc` | Orc Head (`orc-head`) | Delapouite | https://game-icons.net/1x1/delapouite/orc-head.html |
| Gnomo | `race.gnome` | Wizard Face (`wizard-face`) | Delapouite | https://game-icons.net/1x1/delapouite/wizard-face.html |
| Hada | `race.fairy` | Fairy (`fairy`) | Delapouite | https://game-icons.net/1x1/delapouite/fairy.html |

Los seis activos se integrarán como SVG locales dentro del HTML offline. Conservar la atribución individual y la licencia CC BY 3.0 en `IconCredits`. Los seis SVG de raza forman parte de la biblioteca fuente local. La aprobación de la selección no sustituye la validación técnica y sanitización de los archivos ni su integración en el HTML.

## Catálogo de iconos aprobado y biblioteca fuente

La selección de iconos aprobada para razas, enemigos, interacciones, objetivos, conjuntos, armaduras, escudos y armas está registrada en `assets/icons/game-icons/README.md`. Ese archivo es la referencia canónica para los nombres de archivo, agrupaciones semánticas, autores y licencia. No reabrir ni sustituir esas elecciones sin petición expresa del usuario.

La biblioteca fuente contiene 26 SVG locales normalizados. Cada SVG elimina el rectángulo de fondo de la versión original y utiliza `currentColor`, por lo que su fondo es transparente y el color se controla desde el renderizador. El valor normal de la interfaz será negro; la única excepción cromática acordada son las cinco variantes del esqueleto, que comparten el mismo SVG y reciben el color de su variante.

La presencia de los SVG fuente en el repositorio no equivale a su integración final en el HTML único. La tarea de implementación debe validar y sanitizar los activos aprobados, incrustarlos en `IconLibrary`, registrar sus metadatos en `IconRegistry`, producir los créditos desde los activos realmente utilizados y comprobar visualmente el resultado.

---

## Contratos de dominio acordados

Los nombres siguientes son contratos internos de esta etapa; se deben mantener consistentes en todas las tareas:

- `Catalogs.races`: catálogo inmutable indexado por ID de raza.
- `Catalogs.equipment`: catálogo inmutable indexado por ID de pieza.
- `Character.create(raceId)`: devuelve un personaje inicial con identidad, HP, dados y Armadura Ligera equipada; devuelve error de dominio si el ID no existe.
- `Equipment.validateLoadout(character, loadout)`: devuelve resultado válido o error identificable, sin mutar.
- `Equipment.applyLoadout(character, loadout)`: aplica únicamente una configuración validada y devuelve nuevo estado.
- `Equipment.getDerived(character)`: calcula ranuras disponibles, conteos de conjunto y bonificaciones activas desde equipo equipado.
- `Equipment.buildInitialDeck(loadout, random)`: devuelve las piezas no iniciales en orden mezclado, excluyendo Armadura Ligera.
- `Setup`: controla introducción, selección de raza, selección de equipo, ventana de revisión del personaje, retorno editable a raza/equipo y confirmación final que inicia la generación oculta de mazmorra.
- Las operaciones fallidas devolverán un resultado explícito y no mutarán el estado recibido.

## Task 1: Pruebas de etapa y superficie de diagnóstico

**Files:**
- Modify: `prototype/fateweaver.html`

**Interfaces:**
- Consume: infraestructura actual `FateweaverDev`, `Random`, estado inicial y pruebas técnicas existentes.
- Produces: `runStage1Tests()` y acceso de diagnóstico de solo lectura a catálogos/operaciones de etapa una vez creados.

- [ ] **Step 1: Escribir pruebas RED para contratos aún ausentes.** Añadir pruebas con nombres explícitos para catálogo de seis razas, cinco dados por raza, inicialización de personaje, compatibilidad de ranuras, mazo inicial y transición de preparación. Las pruebas deben afirmar los valores exactos indicados en las tareas siguientes.
- [ ] **Step 2: Ejecutar las pruebas en navegador y confirmar RED.** Abrir `prototype/fateweaver.html`, ejecutar el modo de pruebas y registrar que fallan por APIs/datos aún no implementados, no por errores de sintaxis o del propio harness.
- [ ] **Step 3: Mantener la suite aislada.** Las pruebas no deben alterar el estado de partida activo; cada caso construirá su propio estado y usará un proveedor de azar determinista restaurado al finalizar.
- [ ] **Step 4: Ejecutar regresión de infraestructura.** Confirmar que las 8 pruebas de infraestructura actuales siguen pasando antes de ampliar el motor.

## Task 2: Catálogo de razas y habilidades

**Files:**
- Modify: `prototype/fateweaver.html`

**Interfaces:**
- Produces: `Catalogs.races`; cada raza tiene `id`, `name`, `dice` (conteos red/green/blue), `maxHp`, `ability` con identificador de condición, texto visible explícito de la combinación requerida y efecto; la UI consume estos campos sin mantener una tabla paralela y muestra explícitamente nombre, combinación de activación y efecto.
- Consumes: ninguna lógica de UI.

- [ ] **Step 1: Añadir pruebas RED** `race_catalog_has_exactly_six_entries`, `each_race_starts_with_five_dice`, `race_stats_match_master_rules`, `race_ability_metadata_is_complete`, `race_ability_trigger_labels_are_explicit` y `race_ability_summary_shows_name_and_activation`. Afirmar:
  - Humano: 2/1/2, 10 HP; Elfo: 1/2/2, 10; Enano: 2/2/1, 12; Semiorco: 3/1/1, 12; Gnomo: 1/1/3, 10; Hada: 1/3/1, 11.
  - Habilidades y condición visible exacta: Adaptabilidad — trío (tres dados del mismo valor); Explorador — escalera de 3 (tres valores consecutivos); Artesano — al menos dos combinaciones confirmadas; Piel Gruesa — full (un trío y una pareja); Arcanista — escalera de 5 (cinco valores consecutivos); Regeneración — cinco iguales (cinco dados del mismo valor). Mantener los efectos descritos en el reglamento maestro.
- [ ] **Step 2: Ejecutar pruebas y verificar RED** por ausencia del catálogo.
- [ ] **Step 3: Implementar catálogo inmutable** en la sección de catálogos existente. Los textos visibles se derivan de estos datos; no duplicar estadísticas ni condiciones de activación en la UI. Cada habilidad incluye un texto de activación que identifica la combinación y describe sus componentes en lenguaje del jugador. No implementar todavía la resolución de las habilidades durante el turno: corresponde a la etapa de dados/turnos.
- [ ] **Step 4: Ejecutar pruebas de raza** y confirmar los seis casos, valores exactos y cinco dados.
- [ ] **Step 5: Refactorizar** nombres/forma de datos si es necesario, manteniendo una sola definición por raza; repetir suite.

## Task 3: Catálogo completo de equipo

**Files:**
- Modify: `prototype/fateweaver.html`

**Interfaces:**
- Produces: `Catalogs.equipment`, con IDs estables, tipo, ranura, manos, modalidad, requisitos de dados, alcance cuando aplique, conjunto y efectos estructurados.
- Consumes: nada de la UI; no calcular efectos desde textos descriptivos.

- [ ] **Step 1: Añadir pruebas RED** `equipment_catalog_contains_all_master_items`, `equipment_ids_are_unique`, `equipment_metadata_matches_master_rules`, `light_armor_is_initial_only`.
- [ ] **Step 2: Ejecutar y confirmar RED** por ausencia/incompletitud del catálogo.
- [ ] **Step 3: Implementar las 34 piezas de equipo** según las secciones 18–22: ocho base (incluida Armadura Ligera), tres Guerrero, tres Ladrón, tres Mago y diecisiete sin conjunto (seis armas, dos armaduras, un escudo y ocho accesorios). Representar por separado +ataque, +daño puro, defensa permanente, bonificaciones de color, alcance, requisitos y efectos pasivos. El texto no será fuente de lógica.
- [ ] **Step 4: Ejecutar pruebas de catálogo** con comprobación por pieza de ranura/manos, dados/requisitos, alcance y efecto. Afirmar explícitamente Varita (1 puro), Varita Reforzada (1 +1 si azul ≥5), Bastón mágico (2), Bastón de energía (2 +1 por cada azul ≥5), Orbe (+1 daño puro mágico), Tiara (solo Previsión, no Previsión Lejana), y Báculo Arcano con modalidades separadas.
- [ ] **Step 5: Refactorizar** el esquema común sin borrar diferencias específicas de piezas; suite completa verde.

## Task 4: Modelo central de personaje

**Files:**
- Modify: `prototype/fateweaver.html`

**Interfaces:**
- Consumes: `Catalogs.races`, `Catalogs.equipment`.
- Produces: `Character.create(raceId)`, con `raceId`, `hp`, `maxHp`, `dice` e `equipment` como estado primario. No guardar bonificaciones derivables.

- [ ] **Step 1: Añadir pruebas RED** `create_character_for_each_race`, `character_starts_with_light_armor_and_no_accessories`, `unknown_race_is_rejected`, `characters_are_state_isolated`.
- [ ] **Step 2: Ejecutar y confirmar RED** por falta del modelo.
- [ ] **Step 3: Implementar `Character.create(raceId)`** con HP inicial igual al máximo, distribución de cinco dados de la raza, Armadura Ligera equipada automáticamente y manos/accesorios vacíos antes de elegir configuración.
- [ ] **Step 4: Ejecutar pruebas** para las seis razas, aislamiento y rechazo de ID inválido.
- [ ] **Step 5: Refactorizar** sin almacenar datos derivados; suite completa verde.

## Task 5: Ranuras, compatibilidad y sustitución

**Files:**
- Modify: `prototype/fateweaver.html`

**Interfaces:**
- Consumes: personaje y catálogo.
- Produces: `Equipment.validateLoadout(character, loadout)` y `Equipment.applyLoadout(character, loadout)`.

- [ ] **Step 1: Añadir pruebas RED** `valid_initial_two_one_hand_weapons`, `valid_initial_one_hand_and_shield`, `valid_initial_two_hand_weapon`, `shield_cannot_occupy_primary_hand`, `two_hand_weapon_blocks_other_hand_items`, `only_one_armor_slot`, `initial_loadout_has_no_accessory`, `invalid_loadout_does_not_mutate_character`, `initial_loadout_accepts_only_base_weapons_and_light_shield`, `initial_loadout_picker_catalog_contains_only_base_hand_items`.
- [ ] **Step 2: Ejecutar y confirmar RED** por ausencia de validación.
- [ ] **Step 3: Implementar validación pura** de exactamente dos espacios de mano (principal/secundaria), escudo solo secundario, arma dos manos bloquea ambas manos, una ranura de armadura, máximo inicial de un accesorio y configuración inicial conforme a las dos opciones: dos armas de una mano (con arma o Escudo Ligero en la mano secundaria) o un arma de dos manos. En la preparación inicial, la mano principal solo admite armas del conjunto `base`; la mano secundaria admite armas base de una mano o el Escudo Ligero base. Rechazar en dominio piezas de conjuntos y piezas sin conjunto, aunque se intenten enviar directamente a la operación. Armadura Ligera se equipa automáticamente y no es seleccionable.
- [ ] **Step 4: Implementar aplicación transaccional**: validar todo primero; si falla, no modificar ninguna zona ni pieza. Las piezas iniciales escogidas pasan a equipada y quedan excluidas del mazo.
- [ ] **Step 5: Ejecutar pruebas de incompatibilidad y no-mutación**; después suite completa.
- [ ] **Step 6: Refactorizar** para que una única función de dominio controle la compatibilidad; no repetir reglas en manejadores de UI.

## Task 6: Bonificaciones de conjunto y efectos derivados

**Files:**
- Modify: `prototype/fateweaver.html`

**Interfaces:**
- Consumes: personaje equipado y catálogo.
- Produces: `Equipment.getDerived(character)`, que devuelve conteos de piezas por conjunto, ranuras disponibles y bonificaciones activas calculadas.

- [ ] **Step 1: Añadir pruebas RED** `warrior_set_two_and_three_piece_thresholds`, `thief_set_two_and_three_piece_thresholds`, `mage_set_two_and_three_piece_thresholds`, `derived_effects_change_after_replacement`, `accessory_capacity_returns_to_one_when_mage_threshold_lost`, `player_selects_accessory_to_discard_when_mage_threshold_lost`, `cancel_accessory_discard_keeps_both_accessories_and_set_bonus_state_unchanged`.
- [ ] **Step 2: Ejecutar y confirmar RED**.
- [ ] **Step 3: Implementar cálculo derivado**: Guerrero 2 piezas +1 ataque total cuerpo a cuerpo, 3 piezas +1 dado rojo; Ladrón 2 piezas −1 valor requerido para desactivar trampas, 3 piezas +1 dado verde; Mago 2 piezas +1 espacio accesorio, 3 piezas +1 dado azul.
- [ ] **Step 4: Implementar la resolución interactiva de exceso de accesorios.** Si al perder la bonificación Mago quedan dos accesorios equipados, la operación devuelve `decision_required` con ambos IDs; la interfaz solicita al jugador cuál descartar. Confirmar descarta únicamente el accesorio elegido y conserva el otro. Cancelar no altera el equipo ni aplica parcialmente el cambio de conjunto.
- [ ] **Step 5: Ejecutar pruebas** de selección de accesorio a descartar, confirmación, cancelación, no-mutación y conservación del accesorio no elegido; luego suite completa.
- [ ] **Step 6: Refactorizar** para que los efectos se calculen desde piezas equipadas; evitar mantener conteos o bonus duplicados en el estado.

## Task 7: Construcción del mazo inicial

**Files:**
- Modify: `prototype/fateweaver.html`

**Interfaces:**
- Consumes: catálogo y configuración inicial validada.
- Produces: `Equipment.buildInitialDeck(loadout, random)` y zonas únicas de cada pieza.

- [ ] **Step 1: Añadir pruebas RED** `initial_deck_excludes_selected_items`, `initial_deck_excludes_light_armor`, `initial_deck_contains_all_other_equipment`, `every_equipment_piece_has_exactly_one_zone`, `deck_shuffle_is_reproducible_with_injected_random`.
- [ ] **Step 2: Ejecutar y confirmar RED**.
- [ ] **Step 3: Implementar construcción del mazo** con las seis armas base no escogidas y el Escudo Ligero si no fue elegido, excepto Armadura Ligera; añadir todas las piezas Guerrero/Ladrón/Mago y todo equipo sin conjunto. Mezclar el conjunto resultante en un único mazo una sola vez mediante proveedor de azar inyectado. El selector inicial nunca muestra las piezas de conjuntos ni las piezas sin conjunto. No incluir piezas iniciales escogidas.
- [ ] **Step 4: Ejecutar pruebas** de inclusión/exclusión, unicidad de zonas y orden reproducible.
- [ ] **Step 5: Refactorizar** para que el catálogo sea la única fuente de IDs y propiedades; suite completa verde.

## Task 8: Infraestructura de iconos SVG

**Files:**
- Modify: `prototype/fateweaver.html`

**Interfaces:**
- Produces: `IconLibrary`, `IconRegistry`, `IconRenderer` y `IconCredits`, conforme a la sección «Arquitectura visual — iconos SVG».
- Consumes: ningún catálogo de juego; la infraestructura debe poder probarse de forma aislada.

- [ ] **Step 1: Añadir pruebas RED** `icon_registry_resolves_semantic_keys`, `unknown_icon_uses_accessible_fallback`, `icon_symbol_ids_are_unique`, `icon_renderer_does_not_mutate_game_state`, `icon_assets_have_local_references_only`, `icon_credits_include_each_included_asset_author`.
- [ ] **Step 2: Ejecutar y confirmar RED** por ausencia de la infraestructura, no por errores del harness.
- [ ] **Step 3: Implementar el sprite SVG local** con símbolos reutilizables y un registro semántico central. Mantener las definiciones en la sección de activos visuales establecida, no dispersas entre vistas.
- [ ] **Step 4: Implementar el renderizador único** con opciones de tamaño/estilo y fallback accesible. Las vistas consumirán claves semánticas; no insertarán SVG ni rutas directamente. El icono mantendrá su silueta opaca y nítida (negra por defecto, salvo colores aprobados); el contenedor visual usará una superficie clara con leve transparencia. El fondo del SVG seguirá transparente.
- [ ] **Step 5: Implementar créditos** a partir de los metadatos de los activos realmente integrados. No inventar autores ni atribuciones.
- [ ] **Step 6: Probar unicidad, fallback, ausencia de referencias online, aislamiento del estado y atribución; ejecutar regresión.**
- [ ] **Step 7: Asociar claves semánticas con todos los iconos aprobados en `assets/icons/game-icons/README.md`, incluidos razas, enemigos, interacciones, objetivos, conjuntos, armaduras, escudos y armas. Preparar claves sin asignación para elementos todavía no incluidos en el inventario, sin inventar ni elegir iconos nuevos. Aplicar superficies claras con leve transparencia detrás de los iconos y conservar la silueta opaca.**

## Task 9: Flujo de preparación e interfaz

**Files:**
- Modify: `prototype/fateweaver.html`

**Interfaces:**
- Consumes: `Character.create`, `Equipment.validateLoadout`, `Equipment.applyLoadout`, `Equipment.buildInitialDeck`, `Equipment.getDerived`, `Flow`.
- Produces: `Setup` y vistas de introducción, selección de raza, selección de equipo y ventana de revisión/confirmación del personaje.

- [ ] **Step 1: Añadir pruebas RED** `setup_starts_at_intro`, `race_selection_updates_character_preview`, `race_cards_are_visible_simultaneously_without_expansion`, `race_ability_trigger_is_visible_and_explicit`, `equipment_selection_offers_exactly_three_configurations`, `equipment_selected_item_preview_shows_icon_beside_name`, `light_shield_reuses_approved_shield_icon`, `character_sheet_uses_visual_layout_and_equipment_icons`, `confirm_character_opens_review_window`, `review_window_can_return_to_race_or_equipment`, `final_character_confirmation_starts_dungeon_generation`, `back_navigation_does_not_duplicate_equipment`.
- [ ] **Step 2: Ejecutar y confirmar RED** por ausencia de vistas/transiciones.
- [ ] **Step 3: Implementar secuencia** introducción/lore → selección de raza → selección de equipo inicial → ventana de revisión y confirmación del personaje → comienzo. Las seis razas aparecen simultáneamente en tarjetas comparativas completas, sin fichas desplegables. Cada tarjeta muestra el icono junto al nombre, los dados iniciales como cuadrados de color con las etiquetas Fuerza (rojo), Destreza (verde) e Intelecto (azul), la salud con un corazón y el bloque de habilidad racial con nombre, condición y efecto. La ficha debe mostrar la combinación concreta que activa la habilidad (incluidos los valores repetidos o consecutivos que exige) y su efecto, consumiendo los datos del catálogo. La selección de equipo ofrece exactamente dos configuraciones: dos armas de una mano (el Escudo Ligero aparece como alternativa de mano secundaria) o un arma de dos manos; el icono de la pieza seleccionada aparece junto a su nombre en la vista previa existente, sin duplicar selectores ni eventos.
- [ ] **Step 4: Conectar la confirmación del equipo** para validar la configuración, aplicar las piezas y construir el mazo; después abrir una ficha visual del personaje. La ficha presenta icono y nombre de raza, atributos y salud en bloques legibles, ranuras de equipo en tarjetas con iconos y nombres (incluidos el Escudo Ligero y la Armadura Ligera), habilidad racial con activación/efecto y resumen del mazo. Debe aprovechar el ancho disponible y adaptarse a móvil; no usar una lista de dos columnas que comprima los valores ni produzca palabras encaramilladas. Reutilizar la misma ficha en la pantalla final de confirmación. Permite volver a raza o equipo sin duplicar piezas ni conservar derivados obsoletos.
- [ ] **Step 5: Conectar la confirmación final del personaje**: al pulsar «Comenzar», mostrar el mensaje breve de despedida definido por el reglamento e iniciar la generación oculta de la mazmorra. La pantalla de turno 1 y la generación completa quedan fuera de esta etapa si el motor de mapa aún no está implementado; la transición debe dejar el estado en la fase de generación.
- [ ] **Step 6: Probar navegación atrás/adelante y reinicio** para asegurar que no se duplican piezas, mazo o efectos.
- [ ] **Step 7: Ejecutar la suite completa** y verificar en navegador real la secuencia de preparación.

## Task 10: Verificación de cierre de etapa

**Files:**
- Modify: `prototype/fateweaver.html`

- [ ] **Step 1: Ejecutar pruebas unitarias de etapa** desde el modo de diagnóstico y guardar el resultado verificable.
- [ ] **Step 2: Ejecutar regresión de infraestructura** (incluidas las 8 pruebas de Etapa 0).
- [ ] **Step 3: Probar manualmente en navegador real** las seis razas, las dos configuraciones iniciales y las alternativas válidas de mano secundaria, retroceso de navegación, reset y transición a generación.
- [ ] **Step 4: Revisar consola y errores**; comprobar acciones inválidas, estados de zonas, IDs únicos y ausencia de referencias obsoletas.
- [ ] **Step 5: Realizar revisión de código** de las secciones modificadas: sin funciones duplicadas, sin lógica de reglas en UI, sin parches al final, sin dependencias online.
- [ ] **Step 6: Informar exactamente** pruebas ejecutadas, resultado, limitaciones y defectos pendientes. No declarar etapa completada si falta una verificación.

---

## Auto-revisión del plan

- **Política offline:** ningún recurso de ejecución se descargará ni consultará por red; la adquisición de iconos será exclusivamente de desarrollo y el HTML contendrá todos los activos necesarios.\n- **Selección de iconos:** las selecciones incluidas en el inventario de 26 SVG están aprobadas y documentadas con autor y fuente; los archivos ya están en el repositorio, pero todavía deben pasar la validación técnica/sanitización e integrarse en el HTML. No reabrir las selecciones aprobadas.
- **Presentación de iconos:** fondo SVG transparente; silueta opaca negra por defecto y colores aprobados para variantes; contenedor de presentación con superficie clara y transparencia leve.
- **Textos:** ChatGPT puede redactar borradores creativos de mensajes y textos narrativos aún no definidos; cada borrador requiere consulta y aprobación del usuario antes de volverse texto canónico.
- **Fragmentos:** preparar puntos de extensión para efectos permanentes tipados, pero no inventar fragmentos, valores ni reglas de acumulación.
- **Guardianes y élites:** diferidos como contenido; mantener arquitectura extensible de perfiles y generación vinculada a objetivos, sin fichas ni activación provisional.
- **Sala de Adivinación:** identificada como Sala de Objetivo vinculada al Objetivo 2 — El destino roto.\n- **Arquitectura visual:** el sprite SVG local, el registro semántico, el renderizador y los créditos quedan aislados de reglas y vistas; la selección de las seis razas está aprobada y cada activo requiere atribución individual.\n- **Cobertura de especificación:** incluye razas/habilidades como datos, catálogo completo de equipo, modelo central, reglas de manos/armadura/accesorios, efectos de conjunto, preparación de mazo y flujo de preparación. La resolución efectiva de habilidades, ataques, defensa de combate y trampas queda para etapas posteriores; en esta etapa solo se almacenan datos y se calculan bonificaciones de conjunto pertinentes.
- **Consistencia:** los contratos de `Catalogs`, `Character`, `Equipment` y `Setup` se mantienen idénticos entre tareas. Las tareas posteriores consumen solo interfaces producidas antes.
- **Pruebas:** cada unidad comienza con RED, se confirma el motivo de fallo, se implementa lo mínimo, se corre la prueba focal y la suite de regresión.
- **Review Focus:** cada uno de los cinco riesgos tiene una prueba en la tarea propietaria.
- **Proporción:** se evita describir algoritmos obvios; se fijan interfaces, valores exactos, secuencia y resultados esperados.
- **Accesorios Mago:** la regla queda explicitada en el reglamento: cuando se pierde la segunda ranura y hay dos accesorios equipados, el jugador escoge cuál descartar; la elección se confirma antes de aplicar el cambio.
- **Flujo de confirmación:** existe una ventana de revisión del personaje después de confirmar el equipo. Desde ella se puede volver a raza o equipo; solo al confirmar la ficha y pulsar «Comenzar» se inicia la generación oculta de la mazmorra.
- **Inventario de equipo:** el catálogo contiene 34 piezas: 8 base + 3 Guerrero + 3 Ladrón + 3 Mago + 17 sin conjunto. La prueba de completitud debe comparar cada ID de pieza listado en las secciones 18–22.

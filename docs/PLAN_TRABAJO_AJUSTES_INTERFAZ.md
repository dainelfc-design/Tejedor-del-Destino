# Tejedor del Destino — Plan de trabajo y punto de recuperación

**Última actualización:** 2027-01-02  
**Estado del bloque:** barra persistente comprobada en CI #1017; auditoría e integración de iconografía aplicadas; primera CI #1018 detectó un error sintáctico de integración antes de ejecutar Playwright; restaurado el HTML base y reintegrados los SVG en orden seguro. Validación CI pendiente.
**Rama de trabajo:** `work/stage-0-foundation`  
**HEAD de código revisado:** reconstrucción de iconografía sobre `work/stage-0-foundation`; CI #1018 falló en validación sintáctica y no ejecutó Playwright.
**Fuente normativa:** `docs/REGLAMENTO_MAESTRO_PROVISIONAL.md`  
**Plan técnico relacionado:** `docs/PLAN_TECNICO_IMPLEMENTACION.md`  
**PR:** #1 hacia `main`; no fusionar sin autorización explícita.

> Este documento registra trabajo, criterios y punto de recuperación. No es una fuente normativa: ante cualquier contradicción, prevalece el Reglamento Maestro Provisional. No cambiar reglas aprobadas para hacer pasar pruebas.

## Estados de seguimiento

- **Pendiente:** no iniciado.
- **En curso:** trabajo iniciado, aún sin resultado estable.
- **Implementada:** código preparado, todavía no validado.
- **Verificada:** comprobación concreta superada y evidencia registrada.
- **Bloqueada:** depende de una decisión, archivo, CI o problema pendiente.

Una tarea no se marca como verificada solo porque el código haya sido escrito o porque una CI termine en verde.

## Punto de control inicial

- Rama confirmada: `work/stage-0-foundation`.
- HEAD confirmado: `40d2c453ead6886245d72c6835669cb4a4daf31e`.
- `main` no se modifica.
- La ejecución Playwright #856 para ese HEAD terminó con **failure** (run ID `53217275323`). No iniciar otra ronda de pruebas hasta completar la revisión estática y consolidar los ajustes.
- El commit HEAD contiene una consolidación anterior de interfaz. No se debe asumir que cada requisito de este plan está resuelto solo porque el Plan Técnico o el mensaje del commit lo describan; hay que inspeccionar código y comportamiento.
- No reutilizar blobs experimentales anteriores que no estén incorporados en la rama.

## Bloque de ajustes previsto

| # | Tarea | Estado | Criterio de cierre |
|---|---|---|---|
| 1 | Barra superior de estado del jugador | En curso | Visible solo en Mazmorra, permanece fijada durante el desplazamiento, muestra los indicadores definidos por el Reglamento y no duplica turno/salud en la banda local; comprobada en móvil y escritorio. |
| 2 | Presentación y resolución de trampas | Implementada | Antes de resolver se identifica la trampa, prueba, dados legales y consecuencias; se evita resolver durante el renderizado antes de informar al jugador; se conservan las reglas del Reglamento. |
| 3 | Separación de controles flotantes | Implementada | Navegación global y controles de mazmorra (desplazamiento, rotación y centrado) se distinguen por posición, forma, iconografía y separación, no solo por color. |
| 4 | Estados visuales de dados | Implementada | Disponible: color original; inactivo: color reconocible oscurecido y cruz; agotado: oscurecido sin cruz. Coherencia en tiradas, barra, combate y selectores. |
| 5 | Selectores visuales | Implementada | Dados con valor, color, atributo y estado; selectores de objetos/equipo visuales donde aporte claridad; conservar selectores nativos adecuados que no representen dados. |
| 6 | Movimiento y Previsión | Implementada | Intención, destino provisional, selección de dado y confirmación explícita; la orientación se asigna automáticamente durante la generación; cancelar no gasta dados ni revela contenido; bloqueo de interacciones remotas mientras haya proceso provisional. |
| 7 | Interacciones de habitaciones | Implementada | Acciones de la sala actual en su casilla; enemigos remotos solo si son objetivos legales; ventanas contextuales; sin panel inferior duplicado. |
| 8 | Temas y paletas | Implementada | Cinco temas coherentes; sin overrides CSS accidentales; persistencia; tema activo identificable; menú accesible en móvil. |
| 9 | Registro de partida | Implementada | Acceso desde Configuración; panel superpuesto y cerrable; no pierde estado, posición ni contexto de partida. |
| 10 | Pruebas y documentación | En curso | Pruebas adaptadas a controles visuales, selección provisional y ventanas contextuales; queda pendiente la única ronda general y revisión de sus regresiones. |

## Secuencia de ejecución

1. Confirmar rama, HEAD y estado de workflows antes de cada bloque de escritura.
2. Inspeccionar el Reglamento y el código vigente; no asumir que blobs experimentales están integrados.
3. Revisar y concretar criterios de aceptación antes de modificar cada área.
4. Implementar el bloque de forma coherente, preservando funciones que ya trabajan correctamente.
5. Actualizar este plan después de cada avance verificado, anotando estado, archivos afectados, evidencia, decisiones y pendientes.
6. Hacer revisión estática y lógica interna sin lanzar rondas redundantes de pruebas.
7. Ejecutar una única prueba general de integración cuando el bloque esté completo.
8. Inspeccionar logs y resultados reales, incluidas regresiones en funciones previas.
9. Corregir lo detectado y registrar el estado real. No declarar cierre por una CI verde solamente.
10. Hacer commit atómico solo con CI inactiva y rama confirmada, usando el HEAD esperado y actualización no forzada. No fusionar la PR ni tocar `main` sin autorización.

## Registro de avances

| 2027-01-01 | Interacciones de habitaciones | Pendiente → Implementada | `prototype/fateweaver.html` | Auditoría estática confirma que el acceso de interacción está dentro de la casilla actual; los detalles/acciones viven en un modal superpuesto, no en un panel inferior persistente. Las salas remotas no ofrecen interacciones normales; los enemigos remotos solo pasan por la validación de objetivos legales. Cerrar el modal restaura el foco. Pendiente de verificación general. |
| 2027-01-01 | Temas y paletas | Pendiente → Implementada | `prototype/fateweaver.html` | Se conservan cinco temas, persistencia y etiqueta activa. Se saca Configuración de la zona inferior flotante para evitar colisión con navegación; el menú se abre debajo del control, centrado y con altura máxima desplazable en móvil. Pendiente de verificación visual general. |
| 2027-01-01 | Registro de partida | Pendiente → Implementada | `prototype/fateweaver.html` | El único acceso está dentro de Configuración; el historial se abre/cierra en panel superpuesto sin botón suelto en cabecera ni cambio del estado de partida. Pendiente de verificación general. |

| 2027-01-01 | Movimiento y Previsión | Pendiente → Implementada | `prototype/fateweaver.html` | El destino provisional bloquea nuevas casillas, el contexto de la casilla seleccionada y los accesos a información/localización de enemigos. La selección informativa permanece en la posición actual hasta confirmar; Previsión conserva selección de dado/orientación y consumo solo al confirmar. Pendiente de verificación general. |

| 2027-01-01 | Selectores visuales de dados y equipo | Pendiente → Implementada | `prototype/fateweaver.html` | El combate deja de usar desplegables para asignar dados y usa botones de dado con cara, valor, color y atributo; conserva restricciones de arma/defensa y permite quitar asignaciones. Los selectores de equipo en recompensas de Artesano, enemigos y trampas pasan a tarjetas visuales y ranuras con botones. Se conservan selects nativos para modalidad/origen y cambios numéricos que no son selección de dado. Pendiente de verificación general. |

| 2027-01-01 | Separación de controles flotantes | Pendiente → Implementada | `prototype/fateweaver.html` | La navegación interna de mazmorra pasa al lateral inferior izquierdo; la navegación global permanece en el inferior derecho. En móvil se conservan lados opuestos y la forma rectangular/circular. Pendiente de revisión responsive. |
| 2027-01-01 | Estados visuales de dados | Pendiente → Implementada | `prototype/fateweaver.html` | Los dados inactivos se oscurecen conservando su tono y muestran ✕; agotados/perdidos se oscurecen sin cruz. Los dados sin asignar durante preparación quedan como pendientes, no se confunden con inactivos confirmados. Se refresca la barra desde los renderers de dados/personaje y tras daño. Pendiente de verificación general. |

| 2027-01-01 | Barra permanente de estado del jugador | Pendiente → Implementada | `prototype/fateweaver.html` | La barra se trasladó fuera de `#view-dungeon` al contenedor común, antes de las vistas, para permitir su posición sticky. La primera implementación también la mostraba al cambiar a otras pestañas; esa visibilidad contradice el Reglamento Maestro y se corrige en la auditoría del 2027-01-02. La barra debe permanecer visible únicamente mientras `currentView === "dungeon"`. |

| Fecha | Tarea | Estado anterior → nuevo | Archivos/evidencia | Nota |
|---|---|---|---|---|
| 2027-01-01 | Creación y persistencia del plan | — → Verificada | `docs/PLAN_TRABAJO_AJUSTES_INTERFAZ.md` | Documento guardado en la rama de trabajo. |
| 2027-01-01 | Confirmación del punto de control | — → Verificada | HEAD `40d2c453ead6886245d72c6835669cb4a4daf31e`; Playwright #856 | La CI #856 terminó en failure; queda pendiente inspeccionar sus logs antes de la única ronda general posterior. |

| 2027-01-01 | Accesibilidad de resolución de trampas | Implementada, pendiente de verificación | `prototype/fateweaver.html` · commit `0607210a` | El panel identifica explícitamente el diálogo modal, su título y descripción; mantiene el foco dentro del diálogo, impide cerrarlo con Escape durante una resolución obligatoria y enfoca la primera acción al abrir. No se han ejecutado pruebas. |
| 2027-01-01 | Superficies de paneles por tema | Implementada, pendiente de verificación | `prototype/fateweaver.html` · commit `9615db0e` | Los paneles genéricos y su borde interior utilizan las variables de superficie y acento del tema activo en lugar de conservar el degradado azul fijo. No se han ejecutado pruebas. |

| 2027-01-01 | Selectores visuales y flujo de movimiento | Pruebas adaptadas, pendientes de ejecución | `tests/stage3-dungeon-generation.spec.js`, `tests/stage4-interactions.spec.js`, `tests/stage4-traps.spec.js`, `tests/stage5-enemies.spec.js`, `tests/stage7-interface-review.spec.js` | Se reemplazaron selectores de dados nativos obsoletos por selección de botones visuales. Las pruebas de habitación oculta ahora pasan por el diálogo Moverse/Previsión y mantienen la comprobación de confirmación/cancelación. |
| 2027-01-01 | Interacciones, objetivos y combate | Pruebas adaptadas, pendientes de ejecución | `tests/stage5-combat.spec.js`, `tests/stage6-fragments.spec.js`, `tests/stage6-objectives.spec.js`, `tests/stage6-track.spec.js` | Se alinearon las pruebas con grupos de dados visuales y diálogos de selección. Se corrigió la distinción entre el diálogo de reliquia y el selector genérico de objetivos. |
| 2027-01-01 | Temas y registro | Pruebas adaptadas, pendientes de ejecución | `prototype/fateweaver.html`, `tests/stage3-dungeon-generation.spec.js`, `tests/smoke.spec.js` | Los paneles de habitación, orientación, enemigos y ayudas usan variables de tema; el registro se abre desde Configuración. La prueba de temas comprueba la superficie del panel. |

| 2027-01-01 | Estados de dados y consulta de habitaciones | Implementación y pruebas adaptadas, pendientes de ejecución | `prototype/fateweaver.html`, `tests/ui-ux-consolidation.spec.js`, `tests/stage7-dungeon-board.spec.js` | La cruz de dado inactivo se representa mediante un elemento visual explícito en la carta del dado, no solo con pseudo-elemento CSS. Las pruebas reflejan que una consulta remota queda bloqueada mientras hay un destino provisional y que las interacciones se abren desde la habitación actual. |
| 2027-01-01 | Registro y orientación provisional | Pruebas adaptadas, pendientes de ejecución | `tests/stage7-interface-review.spec.js` | El test de copia del registro usa Configuración; la prueba de orientación verifica el marcador neutral «Nueva sala» sin filtrar la identidad oculta. |

| 2027-01-01 | Correcciones finales de pruebas de UX | Pruebas adaptadas, pendientes de ejecución | `tests/stage6-track.spec.js`, `tests/stage7-dungeon-board.spec.js`, `tests/stage7-interface-review.spec.js`, `tests/ui-ux-consolidation.spec.js` | Se alinearon los mensajes de estado vacío, la selección de dados en el tributo del predecesor, la consulta de habitación actual, el acceso al registro y la vista neutral de habitación provisional. El dado inactivo usa una cruz DOM explícita porque el pseudo-elemento no se reflejaba en la prueba de navegador. |
## Punto de reanudación

**Siguiente paso:** revisar estáticamente las correcciones derivadas de Playwright #900 y, si no aparecen nuevos problemas, solicitar autorización para una segunda ronda general de integración. No se han ejecutado pruebas después de estas correcciones.

**Importante:** el guardado de este plan no implica que los ajustes de interfaz estén implementados ni validados. Mantener este archivo actualizado después de cada avance real para poder recuperar el trabajo incluso si se pierde el contexto de conversación.


## Revisión de la ronda Playwright #900

- Ejecución: [Playwright #900](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53235286044), run ID `53235286044`, commit probado `47da54f82779deeda40f55aeb1d0a3b7b166b275`.
- Resultado: **262 aprobadas, 17 fallidas**. La ejecución #897 anterior fue cancelada y no se considera evidencia.
- La revisión de logs identificó expectativas obsoletas y errores de alcance en tests: controles de dados duplicados en la vista y en diálogos, selectores nativos de asignación de combate ya sustituidos por botones, y un flujo de movimiento que no seguía el paso explícito de seleccionar habitación y elegir Moverse.
- También se detectó que la vista de mazmorra no recibía explícitamente el degradado de superficie del tema activo, pese a que el test lo exigía.
- Correcciones realizadas después de #900:
  - `tests/smoke.spec.js`: cerrar el panel del registro y Configuración antes de continuar la navegación inicial.
  - `tests/stage3-dungeon-generation.spec.js`: hacer exacta la selección del botón Cancelar para no confundirla con Cancelar destino.
  - `tests/stage4-traps.spec.js`: limitar la selección de dados al diálogo accesible de la trampa.
  - `tests/stage5-combat.spec.js`: adaptar las asignaciones de combate a botones de dado dentro del grupo de ranura.
  - `tests/stage5-enemies.spec.js`: seguir el flujo de destino provisional → Moverse → dado → confirmación antes de entrar en la habitación.
  - `tests/stage6-fragments.spec.js`: adaptar las pruebas de Herrero a los botones de dado dentro de la ranura de combate.
  - `prototype/fateweaver.html`: aplicar las variables de superficie del tema también a `#view-dungeon`.
- Estos cambios son correcciones de pruebas/estilos, no cambios a reglas de juego. El Reglamento Maestro no se ha modificado.
- Estado: **implementadas, pendientes de validación**. No se ha iniciado otra ejecución de pruebas tras estas correcciones.
- La rama sigue siendo `work/stage-0-foundation`; PR #1 permanece Draft; no se ha fusionado ni modificado `main`.


## Revisión de CI #945 y correcciones posteriores — 2027-01-02

- La ejecución [Playwright #945](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53243478650), sobre `acba5fdbc78de0dca1fe575bb9dd32e936374853`, terminó normalmente con **275 aprobadas, 4 fallidas y 1 inestable**. La prueba inestable fue la animación del peón: falló en el primer intento y pasó en el reintento; se mantiene como pendiente de diagnóstico.
- **Previsión adyacente:** la prueba no preparaba un dado azul con valor mínimo 4 y seleccionaba el dado sin pulsar «Elegir dado». Se corrigió la precondición y se añadió la confirmación explícita.
- **Previsión Lejana:** la prueba seguía buscando un selector manual de orientación, eliminado por la nueva regla de generación automática. Se retiró esa interacción obsoleta.
- **Aparición remota de enemigos:** la prueba seleccionaba un dado para Previsión, pero no confirmaba la elección. Se añadió la confirmación antes de comprobar la aparición del enemigo.
- **Integridad del motor:** `prototype/dungeon.js` no estaba sincronizado con el motor actualizado e integrado en el HTML. Se actualizó el archivo canónico a partir del bloque autónomo del HTML y una comparación estática posterior confirmó igualdad exacta.
- Archivos de código/pruebas modificados: `prototype/dungeon.js`, `tests/stage4-interactions.spec.js`, `tests/stage5-enemies.spec.js`. No se cambiaron reglas ni el Reglamento Maestro.
- El plan técnico también se actualizó para retirar descripciones obsoletas de orientación manual y vista previa provisional.
- En el momento de redactar esta sección aún no había una nueva CI. Las ejecuciones posteriores y su resultado se documentan en la actualización del 2027-01-02 al final de este plan.

## Punto de reanudación actualizado

1. La auditoría de movimiento/Previsión y la retirada de orientación manual ya están alineadas con el Reglamento; no se modificaron reglas aprobadas.
2. La animación del peón y la cancelación de destino usan fixtures deterministas con una habitación segura; las últimas ejecuciones no registran pruebas inestables.
3. La auditoría de temas cubre habitaciones y ventanas contextuales en los cinco temas; la barra persistente se prueba en las vistas activas y la preferencia de tema tras recarga.
4. La prueba de 18 turnos del track sí existe: cubre preparación/avance, resolución de objetivos y derrota por tiempo. No simula una partida completa con decisiones, dados, movimiento, encuentros y combate; esa integración sigue pendiente.
5. La siguiente prioridad es la prueba de partida completa y una revisión visual de viewport real, especialmente la barra sticky y la duplicación de turno/salud en la banda local de mazmorra. CI #963 ya valida los cambios de interfaz descritos abajo.

La rama permanece `work/stage-0-foundation`; PR #1 continúa Draft. No fusionar ni modificar `main` sin autorización explícita.


## Consolidación de interfaz y validación posterior — 2027-01-02

### Ejecuciones Playwright
- [#953](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53245379380): **281 aprobadas, 0 fallidas, 0 inestables**. Confirmó las correcciones de Previsión, aparición remota de enemigos y sincronización del motor.
- [#956](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53245969111): **282 aprobadas y 1 inestable**. La prueba de animación quedó estable con una habitación segura; la inestabilidad fue otra prueba que escogía al azar una habitación con trampa.
- [#959](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53246690313): **283 aprobadas, 0 fallidas, 0 inestables**. Validó la corrección del fixture de cancelación y la paleta de la ventana contextual.
- [#962](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53247908312): **282 aprobadas y 1 inestable**. La prueba de movimiento preorientado podía entrar en una trampa aleatoria sin un dado legal; se sustituyó por una habitación de interacción segura y un dado preparado.
- [#963](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53248479843): **283 aprobadas, 0 fallidas, 0 inestables**. Es la validación verde del código actual revisado en este bloque.

### Ajustes de interfaz confirmados
- La barra superior de estado está implementada con los indicadores de turno, salud, experiencia, ataque, defensa, modificador mágico y dados. La expectativa de mantenerla visible en todas las pestañas contradice el Reglamento Maestro; debe mostrarse exclusivamente en Mazmorra. La prueba #963 validaba por error la expectativa transversal y no cubre la exclusividad normativa.
- Los cinco temas se conservan tras recargar. Los fondos de habitaciones y de la ventana contextual usan variables de la paleta activa. El reverso oculto actual permanece gris sólido; el usuario permite degradado, pero pidió no reintroducirlo si ya estaba revertido.
- El panel de movimiento ya no queda como tarjeta permanente vacía bajo el tablero: aparece cuando existe destino provisional, puntos de movimiento o resolución de trampa. La ventana de trampa fuerza la visibilidad de su contenedor mientras está activa.
- Las pruebas de animación, cancelación y movimiento preorientado utilizan una habitación segura de interacción para no confundir el flujo probado con activaciones aleatorias de trampas.
- Se inspeccionaron capturas de escritorio y móvil. En móvil el tablero 4×4 conserva casillas uniformes y desplazamiento; la barra persistente y la comparación de equipo son legibles. Los cinco temas se verifican mediante estilos calculados, aunque la inspección visual manual se hizo sobre todo en el tema azul.

### Estado de las etapas
- Las mecánicas y pruebas de las etapas 0–5 están implementadas y la regresión actual está verde.
- Etapa 6 sigue abierta para integración completa. Existe una prueba de 18 turnos del track, pero no equivale a jugar los 18 turnos con acciones reales, dados, movimiento, enemigos, recompensas y combate.
- Etapa 7 tiene sus principales cambios de interfaz implementados y probados. Falta una revisión visual final en viewport real, especialmente el comportamiento de la barra sticky al desplazarse y el contraste en las cinco paletas. La duplicación de turno/salud en la banda local se retiró en el commit `926487b93591927a341118fd42d28da99794182e`; la CI #965 validó ese commit, pero la inspección visual final sigue pendiente.
- La partida completa y el cierre de validación final permanecen pendientes.

La rama continúa siendo `work/stage-0-foundation`; PR #1 sigue Draft. No se ha fusionado ni modificado `main`.


### 12.20. Alineación de la barra superior con el Reglamento Maestro — 2027-01-02

- La revisión de la sección de interfaz del Reglamento confirmó que la barra superior fija de estado es exclusiva de la pestaña Mazmorra. La implementación y la prueba anteriores la mantenían visible también en Dados, Personaje, Objetivos y Ayuda; la CI #963 pasó, pero su aserción no respetaba la norma.
- Se ajusta el renderer para ocultar la barra siempre que la vista activa no sea Mazmorra. Se retiran Turno y Salud de la banda local de mazmorra porque ya están representados en la barra superior; la banda local conserva únicamente los puntos de movimiento.
- La prueba de interfaz se actualiza para comprobar exclusividad, ausencia de duplicados y actualización de valores. También comprueba el comportamiento sticky tras desplazamiento real en viewport móvil.
- **Estado:** corrección implementada; pendiente de validación conjunta. No se ha ejecutado una nueva CI. Etapa 7 continúa abierta hasta revisar el resultado y completar la inspección visual.


### 12.21. Apariencia y prioridad de puntos de movimiento — 2027-01-02

- Se conserva el nombre **Apariencia** dentro del menú Configuración. Las cinco opciones (Azul, Verde, Rojo, Gris y Dorado) quedan agrupadas semánticamente bajo ese encabezado; Registro de partida permanece en Herramientas de partida.
- La lógica de movimiento ya consulta los puntos acumulados antes de gastar un dado. Se añade cobertura de interfaz para dos rutas: desplazarse a una habitación revelada y revelar/entrar en una habitación oculta. En ambas se confirma que el botón funciona sin seleccionar dado, se consume exactamente un punto y los estados de los dados permanecen intactos.
- **Estado:** cambios de interfaz y pruebas implementados; pendientes de la ronda Playwright agrupada y revisión de resultados. La CI #965 (commit `926487b93591927a341118fd42d28da99794182e`) terminó con éxito antes de este bloque; no valida los cambios nuevos.
- No se cambió el Reglamento Maestro ni se añadieron reglas. Etapas 6 y 7 permanecen abiertas hasta completar sus criterios de integración y revisión visual.


## Inicio de revisión conjunta de Etapas 6 y 7 — 2027-01-02

- Se corrigió la precondición de las dos pruebas de movimiento: ahora gastan un dado verde desde la interfaz y comprueban el uso del punto restante para una segunda habitación, revelada u oculta. No se ha ejecutado la nueva prueba.
- La revisión estática detectó que el resolutor del Objetivo II comprobaba solo el hito de respetos, aunque el Reglamento exige también enemigo derrotado y trampa desactivada. Se reforzó esa condición y se añadió cobertura de regresión.
- La revisión visual final de la barra sticky y del contraste en todas las paletas continúa pendiente. La suite automatizada y la captura de pantalla no sustituyen esa comprobación.
- No se ha iniciado la ronda agrupada; Etapas 6 y 7 siguen abiertas.


## Hallazgos adicionales de la revisión de Etapas 6 y 7 — 2027-01-02

- CI #972 terminó con 287 aprobadas y 1 fallida. La falla fue el fixture de movimiento que no encontraba una ruta segura de dos habitaciones. Se corrigió usando las conexiones reales generadas y normalizando solo el tipo de las dos cartas del escenario; no se inyectan puntos de movimiento. Las pruebas de movimiento pasaron en la ejecución posterior.
- CI #974 terminó con 288 aprobadas y 2 fallidas. Las dos nuevas pruebas de alcance mágico y a distancia no preparaban la fase de acciones ni mostraban la vista de Mazmorra. `Combat.getTargets()` sí identificó los objetivos legales; se corrigió el setup de interfaz y se amplió la cobertura al detalle contextual. Los cambios posteriores a #974 aún no tienen CI.
- Al tocar un peón legal en el tablero se abre directamente su combate; si está fuera del alcance, se localiza y se muestra su identidad. Los objetivos legales se iluminan en dorado y el listado muestra una leyenda persistente, sin depender de una notificación. El mismo comportamiento se extendió al detalle contextual y al listado de enemigos.
- La referencia normativa correcta es la sección 2.4, no la 2.7. El Reglamento se actualizó para armonizarla con la sección 14.7: un peón abre combate solo si es un objetivo legal por equipo, alcance y línea de visión; de lo contrario, localiza y muestra el nombre. Se explicitó que un enemigo en la misma habitación puede ser objetivo de ataques a distancia o mágicos si el cálculo de alcance lo permite.
- El reverso oculto actual permanece gris sólido; no se reintrodujo el degradado. El Reglamento no exige gris uniforme: exige oscuridad y que no se revele identidad o contenido. Se permite un degradado y también un icono genérico de puerta idéntico en todos los reversos. La prueba anterior decía que había un símbolo de puerta, pero solo comprobaba un marco CSS; ahora comprueba que la habitación oculta no revele su identidad.
- El proyecto ya cuenta con `IconRegistry`, `IconRenderer` y créditos automáticos Game-icons. Todavía no hay iconos de puerta/trampa ni una iconografía específica para cada sala de interacción conectada al tablero. La propuesta de iconos queda pendiente de selección e integración.
- La sección 12.2 del plan técnico contiene 13 criterios de salida, no 10; se corrigió esa referencia. La cobertura automatizada no sustituye la revisión manual de contraste en cada tema ni la inspección móvil/escritorio.
- La prueba de 18 turnos existente valida el track y los límites de etapa mediante llamadas de dominio; no simula una partida completa con dados, decisiones, movimiento, encuentros y combate.
- La defensa del Fragmento del Inmortal durante una secuencia de ataques múltiples sigue pendiente de aclaración. No se modificará esa regla sin confirmación.
- No se ha cerrado Etapa 6 ni Etapa 7. La siguiente ronda debe esperar a que se terminen las correcciones pendientes y agruparse para evitar ejecuciones redundantes.


## Reconciliación de ramas históricas y CI #1000 — 2027-01-02

### CI #1000 — diagnóstico y correcciones

- Ejecución: [Playwright #1000](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53313788035), run ID `53313788035`, commit probado `f2b12385f2e4555811fdff8dcdec842a41140e22`.
- Resultado: **290 pruebas aprobadas y 2 fallidas**. Preparación, instalación, Chromium y validación de sintaxis pasaron; falló el job de pruebas de navegador.
- `tests/native-dialogs.spec.js`: la prueba prohibía cualquier `target="_blank"`, aunque las fichas externas de atribución lo usan junto con `rel="noopener noreferrer"`. La expectativa era demasiado amplia y contradecía el requisito de enlazar las fichas originales de forma segura. Se eliminó esa prohibición general; la prueba de atribuciones verifica explícitamente `target="_blank"`, `noopener` y `noreferrer` en los 31 enlaces.
- `tests/ui-ux-consolidation.spec.js`: al abrir el modal se oculta el menú de Configuración, que contiene el botón que lo abrió. Al cerrar, el código intentaba devolver el foco a un control todavía oculto. Se corrigió el cierre para reabrir Configuración, actualizar `aria-expanded` y después devolver el foco al botón. La prueba comprueba ahora visibilidad del menú y foco restaurado.
- Código y pruebas corregidos en los commits `55d012e52939fed4fe69d4f5d04e79af56a88c1e`, `be53cdc8ecd5689e69574d898e9e132afc292776`, `bcd1f33e30d9806154dde5f4cc267eb3ae130b08`, `843e611aab390415a82771e183f9e31b33aea455` y `5075653221ac822c92442fd35bab1622361d5360`. La revisión adicional detectó que el cierre por botón o fondo exterior también podía disparar el cierre global del menú; el manejador ahora ignora los clics originados en el modal y la prueba cubre Escape, botón de cierre y fondo exterior. La CI posterior a estas correcciones debe validar el conjunto final; no se declara resuelto hasta obtener ese resultado.

### Reconciliación de la auditoría visual histórica

- La rama histórica `work/stage-7-visual-review-plan` conserva el commit `64d8928cdba9173c55a2ab9a44896fb6d1e7ee09`; la rama documental `docs/revision-visual-ux-2027-01-01` conserva la revisión equivalente en `7520f2c2c1550a80af29a35fdb1b177f49aa198a`.
- Se compararon sus diez apartados de auditoría con el Plan Técnico vigente. Los criterios funcionales y visuales se conservan en la sección **12.2, Ajustes visuales y de interacción obligatorios**, y en las matrices de regresión, criterios de salida y pendientes de Etapa 7. La versión vigente añade además restricciones derivadas de decisiones posteriores del Reglamento Maestro.
- No se copia la sección histórica como un segundo catálogo paralelo: eso crearía dos listas susceptibles de divergir. Los commits y ramas históricas se conservan como procedencia, no como fuentes normativas.

### Reconciliación de la prueba histórica de movimiento

- La rama `work/stage-3-exploration` conserva el commit `08ce68666caee7458ea54ba963ba944525395f1e`, que añadió comprobaciones con la API antigua `Dungeon.move()/completeMove()`.
- La implementación vigente usa el servicio `FateweaverDungeon` y el contrato `moveTo()`; no existe `completeMove()` en el motor actual. Por ello, trasladar literalmente esa prueba sería incorrecto y podría introducir una API obsoleta.
- La suite vigente ya cubre gasto de puntos, rechazo de destinos ilegales, confirmación/cancelación, animación del peón tras confirmar y respeto a `prefers-reduced-motion`. La aserción histórica que mantenía la posición lógica anterior hasta finalizar la animación no se traslada: el Reglamento vigente (sección 2.5) define la animación como presentación de un movimiento ya validado, por lo que el estado lógico y el coste se confirman antes de animar. Sí se conserva la exigencia normativa de bloquear nuevas acciones durante la animación; se implementó mediante `inert` y `aria-busy` en `#view-dungeon`, y se difiere la resolución de la entrada a trampas/enemigos hasta terminar el desplazamiento.

### Ramas documentales adicionales

- `docs/plan-visual-review-2027-01-01` apunta a una copia del Plan Técnico 2.1 y del Reglamento anterior a la revisión vigente. Sus apartados 12.4/12.5 son históricos y están reemplazados por las secciones 12.4–12.22 actuales, más completas.
- `docs/revision-visual-ux-2027-01-01` contiene una versión anterior del Reglamento y el Plan Técnico con la auditoría visual añadida como sección 13. La información de auditoría útil se conserva en la sección 12.2 del Plan Técnico actual; la copia normativa antigua no debe reemplazar el Reglamento Maestro vigente.
- Se revisaron las ramas por lectura y comparación. No se fusionó ninguna, no se modificó `main`, no se cerró PR #1 y no se eliminó ninguna rama. Se mantienen intactas como referencias históricas hasta una decisión explícita de archivo/eliminación.

### Estado de sincronización

- Fuente normativa única: `docs/REGLAMENTO_MAESTRO_PROVISIONAL.md` en `work/stage-0-foundation`.
- Plan de implementación vigente: `docs/PLAN_TECNICO_IMPLEMENTACION.md`; el registro operativo de avances y recuperación es este archivo.
- No se deben copiar reglas desde las ramas documentales antiguas. Cualquier diferencia normativa se contrasta contra el Reglamento Maestro vigente y se resuelve antes de tocar código o pruebas.
- La rama activa sigue siendo `work/stage-0-foundation`. `main` y las ramas históricas permanecen sin cambios.

### Correcciones posteriores a CI #1008 — movimiento animado y accesibilidad

- CI #1008: run 53315239817, commit c619c6cf90c7c276017833752842d83079b535f1, terminó failure: 290 aprobadas, 2 fallidas. La preparación y la validación de sintaxis pasaron.
- Fallo 1: tests/native-dialogs.spec.js todavía conservaba la aserción que prohibía target="_blank"; la edición anterior no eliminó esa línea por un patrón de búsqueda demasiado estricto. El archivo se reescribió con las comprobaciones correctas. La verificación de enlaces externos seguros permanece en la prueba de atribuciones.
- Fallo 2: al pulsar Escape, el evento del modal se propagaba hasta el listener global de Configuración, que ocultaba el menú recién reabierto. El manejador de Escape del modal ahora detiene la propagación antes de cerrar y devolver el foco.
- Auditoría de movimiento: el Reglamento Maestro, sección 2.5, exige impedir acciones que interfieran durante la animación y continuar la resolución de la habitación al terminar. Antes de la corrección, el mapa actualizaba la posición y animaba el peón, pero dejaba operable la vista durante esos 280 ms. Se implementó bloqueo temporal con #view-dungeon.inert y aria-busy="true"; se difiere la resolución de entrada a trampas/enemigos hasta completar o cancelar la animación. El movimiento lógico y su coste permanecen confirmados antes de la animación, como exige el Reglamento.
- La prueba de movimiento animado ahora verifica que la vista queda inerte durante la animación y vuelve a estar operable al finalizarla. La animación reducida sigue sin bloqueo ni demora.
- Commit de código: 3b0ec69792d3eff3f182f12365b1561423d47ec3; prueba de movimiento: 7a7f51383192572502f9caa22504f1beaa74220a; prueba de diálogos: ff2e80f98c863a682218ae47f75ec7688eda251f. La validación integral de este conjunto está pendiente.

### Aclaración sobre el catálogo histórico de habitaciones

- La rama antigua work/stage-3-exploration y su Reglamento registraban 5 habitaciones con entradas Norte+Este+Oeste y 5 con Sur+Norte+Este. La especificación vigente registra 6 y 3 respectivamente, y 3 con Sur+Oeste. La tabla del Reglamento actual (sección 5.4), el catálogo ejecutable y las pruebas de distribución de tests/stage3-dungeon-generation.spec.js coinciden en 6 / 3 / 6 / 3 / 2 según configuración de entradas. No se recuperan los conteos antiguos.
- Las diferencias históricas son cambios de catálogo y de arquitectura ya sustituidos; no se mezclan con la versión vigente ni se eliminan las ramas de origen.

### Reconciliación con los ocho commits exclusivos de main

- La comparación `work/stage-0-foundation` → `main` muestra 8 commits exclusivos de main y diferencias únicamente en `docs/PLAN_TECNICO_IMPLEMENTACION.md` y `docs/REGLAMENTO_MAESTRO_PROVISIONAL.md`; no hay archivos de código exclusivos de main.
- Se revisaron los commits documentales: flujo visual de preparación, equipo inicial base, alcance sin guardado, nombre Hada, activación exacta del Elfo, regla de Previsión Lejana y elección al perder la ranura Mago. El Reglamento activo ya contiene el flujo de preparación, equipo base, Hada, activación exacta de tres dados y ausencia de guardado local. El código y las pruebas internas ya implementaban la elección explícita de accesorio, pero la frase normativa aún decía solo conservar uno; la sección 3.2 se actualizó para exigir que el jugador elija cuál descartar y confirme antes de aplicar el cambio.
- **Divergencia pendiente identificada, no mezclada:** el commit `e50a729d5e8e7b65cef61ab87b81f6f2220849c7` de main restringe Previsión Lejana a habitaciones adyacentes y permite girarlas 180°. La rama activa, en cambio, establece en las secciones 5.1 y 7.4 que se usa orientación preasignada y puede revelarse cualquier habitación oculta; el código `revealRemote` y la prueba de habitación no adyacente implementan esa definición. No se importó el texto divergente de main porque cambiaría una regla activa y rompería la coherencia interna actual. La regla vigente de work/stage-0-foundation sigue siendo la referencia hasta una decisión expresa posterior.
- Los ocho commits de main son documentación; sus contenidos vigentes se reconciliaron o se clasificaron como divergencia normativa. No se fusionó main en work, no se modificó main y PR #1 permanece Draft. La divergencia de historial de commits se conserva intencionalmente para evitar un merge documental automático que pudiera reintroducir reglas incompatibles.

### CI #1012 — primera validación integral posterior a CI #1000

- Ejecución: [Playwright #1012](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53316270102), run ID `53316270102`, commit `998e4e24e7b53ff26867f6ee821a8373e9b7903b`.
- Resultado: **292 pruebas aprobadas, 0 fallidas**; instalación, Chromium, validación de sintaxis, Playwright y carga de artefactos completados correctamente.
- Esta CI valida la corrección del modal de atribuciones, enlaces externos seguros y el bloqueo del mapa durante la animación. No incluye la ampliación posterior que también bloquea la navegación global ni la sincronización final de la frase del Reglamento Mago; ambos cambios quedan sujetos a la siguiente CI.

## Bloque de iconografía — 2027-01-02

- Auditoría de la sección 32.2 del Reglamento Maestro: el registro tenía 31 iconos y no cubría los recursos de habitaciones, trampas, interacciones, navegación ni fragmentos.
- Se integraron SVG de Game-icons directamente en el sprite HTML y sus entradas en `IconRegistry`; los créditos se generan desde ese registro. No se usan rutas externas para mostrar los iconos.
- Se corrigió Previsión Lejana: el icono del registro y su símbolo pasan de `cursed-star` a `spyglass`, según el Reglamento.
- Las habitaciones muestran iconos identificadores como marcas de agua transparentes, decorativas y no interactivas. Los controles, peones, salidas y texto permanecen por encima.
- Se integraron iconos específicos en la resolución de trampas y botones de interacción; las pestañas principales, Apariencia, Registro y los fragmentos también muestran su iconografía normativa.
- Pendiente de comprobar: correspondencia completa del catálogo mediante pruebas, ausencia de dependencias de red, funcionamiento de foco/eventos, animación de aparición de enemigos, legibilidad de las marcas de agua y contraste en los cinco temas. No ejecutar una ronda parcial: agrupar estas verificaciones con la validación de interfaz pendiente.

## Bloque de iconografía — 2027-01-02

- Auditoría de la sección 32.2 del Reglamento Maestro: el registro original tenía 31 iconos y no cubría los recursos de habitaciones, trampas, interacciones, navegación ni fragmentos.
- Se integraron los SVG de Game-icons directamente en el sprite HTML y sus entradas en `IconRegistry`; los créditos se generan desde ese registro. No se usan rutas externas para mostrar los iconos.
- Se corrigió Previsión Lejana: el icono del registro y su símbolo pasan de `cursed-star` a `spyglass`, según el Reglamento.
- Las habitaciones reveladas y los reversos ocultos muestran iconos identificadores como marcas de agua transparentes, decorativas y no interactivas. Los controles, peones, salidas y texto permanecen por encima.
- Se integraron iconos específicos en la resolución de trampas y botones de interacción; las pestañas principales, Apariencia, Registro y los fragmentos también muestran su iconografía normativa.
- CI #1018 detectó un error de sintaxis en la integración inicial del registro antes de ejecutar Playwright. Se restauró el HTML del último estado válido y se reconstruyó el catálogo sin reutilizar offsets afectados por inserciones SVG.
- Pendiente: validar sintaxis y batería Playwright, revisar animación de aparición de enemigos, legibilidad de marcas de agua y contraste en los cinco temas. La revisión visual manual sigue pendiente.


**Nota de recuperación de CI #1018:** el error sintáctico se atribuyó a un desplazamiento de offsets al reemplazar el SVG de Previsión Lejana antes de actualizar el registro. Se restauró el HTML desde el commit válido `af272e737c20afee5afb6fb9fe339e3af89356be`, se integraron los 22 SVG nuevos en dos pasadas con los offsets recalculados y se reconstruyó la declaración del registro en su ámbito correcto. La nueva ejecución automatizada debe validar esta recuperación antes de continuar.


**Ajuste adicional previo a validación:** se extendió la presentación `pumpkin-mask` a las revelaciones remotas mediante Previsión y se corrigió la herencia de color de los iconos en controles oscuros. Se añadió una prueba de transición a `open-chest` y aserciones de contraste de iconos de Apariencia/Registro. La CI #1022 se encontraba instalando Chromium; esta actualización debe validarse en la siguiente ejecución.


## Mampostería continua y puertas del tablero — 2027-01-02

- Se asigna este trabajo a la Etapa 7: el motor de la Etapa 6 ya determina las orientaciones y conexiones; este bloque cambia exclusivamente su representación visual.
- Se diagnosticó CI #1025 (run `53321672150`): cinco fallos. Cuatro expectativas estaban obsoletas tras la ampliación del catálogo a 53 iconos y el cambio de emblemas a marcas de agua; el quinto detectó que los SVG de Apariencia/Registro no heredaban correctamente el color del control.
- Se inicia la sustitución de tarjetas separadas y corredores superpuestos por muros compartidos con mampostería geométrica plana. Las puertas se representan como aberturas del 12 % del ancho y limitadas al espesor del muro.
- El renderizador consulta la topología física generada: una habitación revelada puede mostrar la abertura de su lado frente a un vecino oculto; la habitación oculta no muestra puertas. No se dibujan puertas en vistas provisionales ni conexiones que no sean físicas.
- Se conserva el degradado radial interior, los cinco temas, la cuadrícula lógica 4 × 4, la rotación de vista y todos los controles existentes.
- La validación se agrupará después de completar los ajustes y las pruebas; todavía no se declara aprobada.


### Ajuste de pruebas de conexiones — 2027-01-02

- La auditoría estática de la suite encontró una prueba histórica de Etapa 3 que verificaba los corredores gráficos anteriores. Se actualizó para verificar puertas reales en ambos lados de una conexión cuando las dos habitaciones están reveladas y ausencia de puertas en habitaciones ocultas.
- Se amplió la regresión visual de Etapa 7 para comprobar que las aberturas quedan alineadas cuando se revela la habitación vecina.
- CI #1026 se inició con el primer commit visual; la corrección de estas expectativas se agrupa en el siguiente commit y deberá validarse con una ejecución completa posterior.


### Corrección de continuidad de muros — 2027-01-02

- Se eliminó el margen heredado de 3 px de cada casilla. El gap cero por sí solo no era suficiente: ese margen dejaba mampostería entre las dos mitades de una puerta compartida.
- La prueba de geometría ahora verifica también margen cero, además del contacto entre habitaciones y la abertura limitada al espesor del muro.
- CI #1027 se inició sobre el commit previo a este ajuste; al avanzar la rama se sustituye por una nueva ejecución completa.


### Semántica de puertas hacia habitaciones aún ocultas — 2027-01-02

- Se corrigió la regresión histórica de Etapa 3: una habitación revelada puede mostrar puertas hacia vecinos ocultos, por lo que la prueba debe validar esas puertas contra la topología generada completa, no contra las conexiones que ya tienen ambos extremos revelados.
- La prueba ahora comprueba todas las puertas de las habitaciones reveladas, la puerta recíproca entre las dos habitaciones ya reveladas y la ausencia total de puertas en reversos ocultos.

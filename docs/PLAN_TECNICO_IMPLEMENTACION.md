# PLAN TÉCNICO DE IMPLEMENTACIÓN — TEJEDOR DEL DESTINO

**Versión documental:** 3.6 — consolidación de interfaz, accesibilidad y flujos contextuales; sincronizada con el Reglamento Maestro Provisional 2.3 (2027-01-01).

**Proyecto:** Tejedor del Destino / Fateweaver  
**Documento de referencia:** `docs/REGLAMENTO_MAESTRO_PROVISIONAL.md`  
**Estado:** Propuesta técnica de trabajo; no modifica ni completa reglas de juego.  
**Fecha:** 2027-01-01

---

## 1. Propósito y alcance

Este documento convierte los requisitos del reglamento maestro en un plan de construcción del nuevo prototipo ejecutable.

La aplicación final deberá entregarse como **un único archivo HTML que funcione sin conexión**, sin depender de servidores ni de recursos externos para ejecutar una partida. El código se organizará internamente por responsabilidades, aunque el resultado se distribuya en un solo archivo.

Este plan no autoriza a inventar reglas, estadísticas, contenido, textos literales ni comportamientos que el reglamento marque como pendientes. Cuando falte una definición, se registrará como bloqueo o se implementará una estructura preparada para recibirla, sin fingir que el contenido está terminado.

## 2. Principios técnicos obligatorios

1. **Una sola fuente de verdad:** cada dato o regla mecánica tendrá una definición canónica. La interfaz consultará esos datos; no mantendrá copias paralelas.
2. **Estado central de partida:** el estado real del juego se almacenará en una estructura central. Las pantallas mostrarán ese estado y solicitarán acciones; no serán propietarias de reglas.
3. **Reglas separadas de presentación:** cálculos, validaciones y transiciones no dependerán del DOM ni de cómo se dibuje una ventana.
4. **Acciones explícitas:** las acciones del jugador pasarán por funciones de dominio que validen requisitos y actualicen el estado. La interfaz no modificará directamente valores internos dispersos.
5. **Datos separados de lógica:** razas, equipo, enemigos, trampas, habitaciones, objetivos y Jueces se definirán en catálogos.
6. **Sin parches acumulativos:** una corrección se hará en la definición responsable. No se añadirán funciones duplicadas al final para sobrescribir comportamiento anterior.
7. **Determinismo comprobable:** los sistemas aleatorios utilizarán una función de azar central sustituible durante las pruebas, para poder reproducir escenarios.
8. **Compatibilidad offline:** no depender de CDN, fuentes, imágenes, librerías o peticiones de red para que el juego funcione.
9. **Interfaz fiel al reglamento:** la UI no ofrecerá acciones ilegales ni ocultará información que el jugador necesita para tomar decisiones.
10. **Código histórico aislado:** no reutilizar el motor antiguo como fundamento. El prototipo previo sirve como referencia visual o de comportamiento solo cuando el reglamento vigente lo autorice.

## 3. Arquitectura propuesta

La aplicación se dividirá en capas lógicas. No se propone crear múltiples archivos de ejecución: las capas estarán claramente delimitadas dentro del HTML final.

### 3.1. Capa de datos y catálogos

Contendrá definiciones estáticas, sin estado de partida:

- Razas y habilidades raciales.
- Piezas de equipo, ranuras, requisitos, valores y efectos.
- Enemigos y sus estadísticas.
- Tipos de habitación, conexiones, símbolos e interacciones.
- Trampas y sus requisitos/consecuencias.
- Objetivos disponibles.
- Jueces.
- Textos narrativos y mensajes literales confirmados.

Los datos mecánicos de cada elemento se definirán una sola vez. Por ejemplo, el alcance de un arma debe proceder de su ficha de catálogo tanto para validar objetivos como para resolver el ataque.

Los fragmentos de destino se modelarán mediante definiciones de efecto permanente tipado y extensible. La primera versión del catálogo contiene once fragmentos cuyos efectos y reglas de acumulación han sido revisados y validados provisionalmente por el usuario; la implementación debe respetar sus definiciones canónicas en el reglamento. No se deben inventar efectos, alterar magnitudes ni generalizar excepciones. El sistema debe admitir futuras ampliaciones sin duplicar lógica.

Los enemigos se organizarán mediante perfiles/categorías y fuentes de generación extensibles. La arquitectura debe poder incorporar en el futuro guardianes y élites generados por objetivos; por ahora no se crearán fichas, habilidades ni reglas para ellos y no se activarán en generación.

El contenido pendiente se marcará como no disponible o incompleto. No se crearán fichas provisionales con estadísticas inventadas.

### 3.2. Estado central de partida

Una estructura central será la autoridad sobre el estado actual. Debe contener el estado completo y recuperable de una partida, no solo los datos visibles en la pantalla actual.

Como mínimo deberá contemplar:

- **Flujo y turno:** fase general de la aplicación, pantalla actual, número y posición del turno, evento de preparación, puntos de movimiento, acciones realizadas y cualquier resolución pendiente.
- **Personaje:** ficha completa, raza, atributos, HP actual y máximo, XP, modificadores y puntos temporales con su duración/estado, habilidad racial, equipo equipado, ranuras, conjuntos activos y cualquier reliquia o recompensa que forme parte de su estado.
- **Dados:** identidad, color y valor de cada dado; tirada actual, relances restantes, combinaciones provisionales o confirmadas, y estado individual (disponible, agotado, inactivo/fuera de combinación u otro estado definido por el motor).
- **Mazmorra:** resultado concreto de la generación y estado actual del mapa. Conservar la disposición y el orden de las habitaciones, sus identificadores, posiciones, orientación, conexiones, contenido, estado oculto/revelado y estado de cada interacción. No depender de volver a generar la mazmorra para reconstruir una partida guardada.
- **Trampas:** instancia y habitación a la que pertenecen, estado activa/desactivada, consecuencias o recompensas ya resueltas y cualquier estado pendiente.
- **Enemigos:** orden exacto de la pila/mazo disponible, enemigos que siguen en esa pila, instancias activas en la mazmorra, tipo, identificador, HP, posición, estado, orden de aparición y cualquier modificación acumulada. Las instancias del mismo tipo deben conservar estados independientes.
- **Equipo y recompensas:** orden de la pila de equipo disponible, contenido y orden de la pila de descartes, equipo equipado por el personaje y cualquier estado de cartas o recompensas que ya se hayan obtenido. No reconstruir las pilas únicamente a partir de sus cantidades.
- **Track y objetivos:** posición actual del marcador, etapa, objetivo u objetivos asignados, progreso de cada objetivo, cumplimiento o fracaso, recompensas obtenidas, posesión de reliquia cuando corresponda, convocatoria del Juez y penalizaciones/fortalecimientos persistentes. Separar la posición visible del track de los indicadores persistentes que no se revierten.
- **Juez:** instancia, estado de convocatoria, posición, HP, estadísticas y fortalecimientos acumulados.
- **Resolución e historial:** combate seleccionado, asignaciones pendientes, notificaciones y confirmaciones obligatorias, interrupciones, elecciones raciales pendientes y registro cronológico de acontecimientos.

**Regla de identidad:** cada habitación, enemigo, trampa y elemento de estado que pueda tener evolución independiente tendrá un identificador estable. Dos instancias del mismo tipo no compartirán por accidente HP, posición, orientación, progreso ni estado.

**Regla para una futura captura de guardado:** la captura deberá permitir reanudar la partida exactamente donde se interrumpió. Por ello conservará tanto los datos de dominio como el orden de las pilas/mazos y las decisiones provisionales o resoluciones pendientes que sean necesarias para continuar sin repetir ni omitir efectos. Si se decide permitir guardado solo entre turnos, esa restricción deberá definirse expresamente antes de implementarla.

Los valores derivados —por ejemplo, defensa total, daño preparado o enemigos actualmente atacables— se calcularán desde el estado y los catálogos. No se guardarán como copias independientes salvo que una regla exija conservar expresamente un valor histórico.

### 3.3. Capa de reglas y cálculos

Funciones puras o controladores de dominio, agrupados por sistema:

- Preparación y flujo de turnos.
- Tiradas, relances y combinaciones.
- Validación de dados y costes.
- Personaje, equipo y conjuntos.
- Generación y conexiones de mazmorra.
- Movimiento y exploración del jugador.
- Trampas e interacciones de habitaciones.
- Generación, activación y movimiento de enemigos.
- Alcance, línea de visión y camino directo.
- Combate, daño y contraataques.
- Objetivos, track y Cámara del Juez.
- Recompensas y progresión.
- Victoria, derrota e interrupciones.

Cada acción debe seguir el mismo patrón:

1. Recibir el estado y los parámetros de la acción.
2. Comprobar requisitos y condiciones.
3. Devolver un resultado claro si la acción no es válida.
4. Si es válida, aplicar los cambios de estado en un punto controlado.
5. Producir los acontecimientos que la interfaz debe presentar.

La interfaz no debe reimplementar esas comprobaciones.

#### 3.3.1. Resolución y ciclo de vida de objetivos

La infraestructura de Track incorpora un registro histórico por etapa y una operación idempotente de resolución. La operación valida el cierre del turno 6 o 12 (antes de avanzar el track), identifica el objetivo asignado por su ID de catálogo, determina el resultado a partir de los marcadores específicos, registra el resultado una sola vez, aplica el contador de penalización cuando corresponde y elimina el progreso operativo de esa etapa. `Track.advance()` rechaza cruzar cualquiera de esos límites mientras no exista un resultado registrado para la etapa correspondiente. El registro histórico permanece disponible para la interfaz y las consultas posteriores.

La resolución del objetivo 1 distingue entre reliquia entregada, reliquia transportada sin entregar y reliquia no recuperada; el caso de reliquia transportada concede 1 XP una sola vez. El objetivo 2 usa el marcador «Rendir respetos al predecesor»: la interacción de ofrenda consume un dado disponible de valor 4+, registra el cumplimiento inmediatamente y abre la recompensa de equipo del predecesor; aceptar o descartar esa pieza no altera el cumplimiento. Si el marcador no está activo al llegar al límite, el objetivo falla y aplica la penalización una sola vez.

El objetivo 3 («Los ecos del destino») registra por separado el Eco de la trampa, el Eco de los enemigos y el Eco del predecesor. Cada interacción valida su tipo de habitación y la etapa activa; el eco de la trampa consume un dado de cualquier valor sin exigir resolver la trampa, el de enemigos requiere una sala de enemigos despejada y cuesta 1 HP, y el del predecesor consume un dado y 1 HP en la sala vinculada. La entrega solo se permite en la Cámara del Juez después de recuperar los tres. Al entregarlos, se restaura el HP máximo y se reactivan únicamente los dados que estaban disponibles después de la tirada inicial y que se agotaron durante ese mismo turno; no se restauran dados perdidos ni dados que ya estaban agotados antes de la tirada.

El objetivo 4 («El camino de los hilos») registra posiciones de cinco salas diferentes, con un dado disponible por visita. La Cámara del Juez y la Sala de Objetivo vinculada quedan excluidas; la otra Sala de Objetivo puede contar. La confirmación de recorrido solo se permite al regresar a la sala vinculada después de registrar cinco visitas. La recompensa se conserva en la ficha del personaje y añade un punto de movimiento a cada dado rojo o azul utilizado para moverse; el movimiento verde y sus restricciones de armadura no se modifican.

Los cuatro objetivos iniciales están habilitados en el catálogo y la selección aleatoria obtiene dos IDs distintos sin reemplazo. La resolución de los objetivos 3 y 4 ya está conectada al cierre de etapa y aplica el mismo contador de penalización por fracaso que los objetivos anteriores.

**Integración del ciclo de turnos — primera capa:** `TurnFlow.advance()` ya se invoca desde el cierre real de turno. Valida que el turno activo coincida con el marcador, resuelve el objetivo al cerrar los turnos 6/12, avanza `Track` y crea el turno siguiente mediante `Turn.beginNext()`. Si un objetivo no dispone de resolución, la operación falla sin mover el track ni crear el turno siguiente. La resolución antigua de reliquia en los turnos 7/13 y las comprobaciones de objetivo durante la preparación se retiraron para evitar dos rutas que pudieran duplicar XP o penalizaciones.

`TurnFlow.prepare()` consume los pasos de preparación del turno en orden, registra los pasos ya ejecutados para evitar repetirlos y conecta los eventos de generación, activación y fortalecimiento con las operaciones de dominio existentes. La activación que provoca derrota interrumpe la preparación antes de la tirada inicial.

**Implementación inicial de Met Atron en la rama de trabajo (validada por pruebas automatizadas):** el Juez dispone de una definición especial separada del catálogo aleatorio de enemigos normales. La convocatoria del turno 13 crea una única entidad en la Cámara del Juez y no la activa durante ese turno. Sus estadísticas derivadas leen el contador persistente `judgePenaltyCount`: cada objetivo fallido añade +1 a defensa, daño de activación y a cada contraataque. Los fortalecimientos normales no modifican al Juez. Desde el turno 14, su activación se integra en cada preparación posterior, también en turnos que no tienen el evento normal de activación; cuando coincide con una activación normal, ambos grupos resuelven el daño conjuntamente. El combate permite seleccionarlo como objetivo y la derrota del Juez declara victoria inmediata sin recompensa ordinaria. Al finalizar el turno 18 con el Juez vivo, el flujo declara derrota por tiempo.

**Estado revisado en la rama de trabajo:** Met Atron dispone de definición extensible, instancia única, convocatoria en turno 13, activación desde turno 14, penalizaciones persistentes, combate y victoria/derrota. El Fragmento del Tiempo amplía el límite a turno 20 y añade generación en 19 y activación en 20. La derrota por tiempo se evalúa según el número de turno real, no según el marcador visible cuando se ha utilizado Revertir el destino. Las pruebas están en `tests/stage7-judge.spec.js`, `tests/stage6-track.spec.js` y `tests/stage6-fragments.spec.js`. La CI de los cambios recientes aún debe finalizar; siguen pendientes la revisión visual de la tarjeta del Juez y los finales de partida.

## 3.4. Coordinador de flujo

Un coordinador controlará las fases y transiciones de la aplicación:

- Introducción.
- Selección de raza.
- Selección de equipo.
- Revisión de ficha.
- Generación oculta.
- Anuncio de turno.
- Tejido de dados.
- Pantalla principal de juego.
- Tras confirmar la ficha, abrir directamente la pantalla de dados; no crear una vista intermedia de bienvenida/resumen.
- En la fase inicial, presentar los dados en blanco y usar el control narrativo «Lanzar dados»; no exponer nombres de pasos técnicos como «Completar preparación».
- Identificar visualmente el dado azul solo como «Intelecto».
- Presentar las combinaciones candidatas en tarjetas compactas con sus valores y colores, manteniendo intactos los candidatos y sus identificadores de dados generados por el dominio.
- Mantener la selección de combinaciones en estado provisional y reversible hasta la confirmación explícita. Pulsar una combinación seleccionada la retira y libera sus dados; no permitir solapamientos entre combinaciones provisionales.
- Durante la selección, resaltar los dados enlazados provisionalmente y oscurecer los dados restantes como vista previa. Al confirmar, los dados enlazados pasan a `available` y los restantes a `inactive`; el estado `inactive` no puede utilizarse en acciones durante ese turno.
- En selección de equipo, rotular el botón de avance «Confirmar selección» y ubicarlo a la derecha del botón «Volver a raza».
- Mostrar la salud con un corazón rojo y los valores HP actual/máximo tanto en la ficha como en la pantalla de dados.
- Renderizar el aviso principal de enlazar tantos dados como sea posible inmediatamente debajo del texto inicial de lanzamiento, con jerarquía visual destacada (mayor tamaño y peso tipográfico); mantenerlo visible durante preparación, relances y fase de combinaciones.
- El aviso debe indicar expresamente que los dados no enlazados en combinaciones confirmadas no estarán disponibles durante el turno.
- Compactar las tarjetas de combinaciones y sus dados; usar una cuadrícula adaptable al ancho para reducir el espacio vacío.
- Resoluciones e interrupciones.
- Victoria o derrota.

Debe impedir transiciones fuera de orden. Por ejemplo, no se podrá generar la mazmorra antes de confirmar la ficha ni lanzar dados antes de resolver la preparación del turno.

Las interrupciones críticas tendrán prioridad: HP a cero conduce a derrota inmediata; derrotar al Juez conduce a victoria inmediata. No se continuará resolviendo una acción cancelada por uno de esos finales.

### 3.5. Capa de interfaz

La interfaz se organizará por vistas y componentes:

- Pantalla de introducción.
- Selección de raza: presentar las seis razas simultáneamente como tarjetas completas desde el catálogo único, en una vista comparativa sin fichas desplegables. En la cabecera, el icono va junto al nombre de la raza (nunca junto al nombre de la habilidad). Debajo se muestran la distribución de dados y la salud, seguidas por una única sección de habilidad con tres líneas identificadas explícitamente: «Habilidad racial: [nombre]», «Se activa con: [condición]» y «Efecto: [descripción]». La distribución utiliza pequeños cuadrados con forma de dado y el color correspondiente; las etiquetas de atributo son «Fuerza» (rojo), «Destreza» (verde) e «Intelecto» (azul), nunca los nombres de los colores como sustitutos de los atributos. La salud se representa con un corazón ❤️ junto al valor de HP. No se repite el nombre de la habilidad en otra zona de la tarjeta. Toda la tarjeta será seleccionable al pulsarla o enfocarla con teclado; la selección activa tendrá un estado visual claro. No habrá paneles desplegables ni botones individuales de selección. Un único botón «Confirmar raza» permanecerá debajo de todas las tarjetas y solo estará habilitado cuando haya una raza seleccionada.
- Selección de equipo inicial: ofrecer exclusivamente las seis armas del equipo base y el Escudo Ligero base según la configuración de manos. Mostrar el icono junto al nombre de la pieza elegida en la vista previa existente, sin crear un selector ni una interacción duplicados. El Escudo Ligero reutiliza el icono de escudo aprobado ya registrado para los demás escudos. Las piezas no elegidas se incorporan al mazo inicial junto con todo el equipo de conjuntos y sin conjunto.
- Revisión de personaje: ficha visual estructurada y adaptable, con identidad racial (icono y nombre), atributos y salud en bloques independientes, ranuras de equipo en tarjetas con icono y nombre, habilidad racial con activación/efecto y resumen del mazo. Evitar listas `dl` de dos columnas rígidas que compriman la columna de valores; usar cuadrículas responsivas y permitir que el contenido ocupe el ancho disponible. Reutilizar la misma representación en la pantalla final de confirmación.
- Pantalla Tejido de dados: los dados se organizan en filas de hasta tres elementos y cada fila se centra independientemente; una última fila de dos dados queda centrada bajo la superior y seis dados forman dos filas de tres. Los controles de relanzamiento y las acciones asociadas se sitúan inmediatamente debajo de los dados. Las etiquetas de las opciones de combinaciones deben tener contraste suficiente en estado normal y seleccionado, sin perder legibilidad al marcar una opción.
- Pantalla de mazmorra.
- Pestaña Personaje.
- Pestaña Objetivos.
- Ventana de combate.
- Ventanas contextuales de equipo, interacción y recompensa.
- Notificaciones y confirmaciones.
- Registro cronológico de acontecimientos de la partida, accesible desde el espacio de juego.
- Panel flotante de configuración global, limitado a preferencias de aplicación (tema y futuras opciones visuales, de accesibilidad o audio); no incluye historial de partida, guardado/carga, datos de sesión ni acciones del juego.
- Ayuda.
- Modo de prueba.

Los componentes visuales recibirán información ya calculada y emitirán acciones. No contendrán reglas duplicadas. La condición visible de cada habilidad racial y su efecto se consumirán del catálogo único de razas; la vista de equipo reutilizará el selector y la vista previa existentes para colocar el icono junto al nombre de la pieza.

Las ventanas contextuales deberán poder cerrarse o confirmarse conforme al estado de la acción. Cerrar una ventana de combate, por ejemplo, no debe borrar el combate ni las asignaciones pendientes.

### 3.6. Registro y diagnóstico

El registro cronológico de acontecimientos pertenece al espacio de juego y no al panel de configuración global. Se mantendrá un registro cronológico de eventos relevantes: inicio de turno, activaciones, movimientos, tiradas, asignaciones, ataques, daños, recompensas, objetivos y finales de partida.

El registro será alimentado por los acontecimientos reales del motor, no por textos escritos de forma independiente en la interfaz. Debe poder copiarse desde la aplicación, conforme al reglamento.

Durante desarrollo se podrá habilitar un modo de diagnóstico no visible en la partida normal, para inspeccionar el estado y reproducir escenarios. Este diagnóstico técnico se mantendrá diferenciado del registro de acontecimientos de la partida.

### 3.7. Configuración global

El acceso a preferencias globales se concentrará en un botón flotante de configuración, independiente de la navegación principal y de los controles de partida. Incluirá el cambio de tema y podrá incorporar preferencias de presentación, accesibilidad y audio cuando estén implementadas. No gestionará el estado de una partida: quedan expresamente fuera el guardado/carga, el tiempo de ejecución o duración de sesión, las estadísticas del jugador y cualquier acción o información de personaje, mazmorra, turno, combate u objetivos. El historial de acontecimientos de la partida seguirá disponible desde el espacio de juego.

## 4. Reglas de integridad y transiciones

Se establecerán invariantes que se comprobarán durante las pruebas:

- Un dado no puede estar asignado a dos combinaciones ni a dos espacios de equipo simultáneamente.
- Un dado fuera de las combinaciones confirmadas no puede convertirse en disponible por accidente.
- Las selecciones provisionales pueden retirarse y modificarse antes de confirmar; no cambian el estado de los dados ni activan habilidades raciales hasta la confirmación.
- Tras confirmar combinaciones, todo dado no enlazado queda `inactive` durante el resto del turno y no puede gastarse ni volver a seleccionarse.
- Un enemigo derrotado no puede continuar activándose ni contraatacar.
- Cada instancia enemiga mantiene su propio estado.
- Una habitación no revelada no participa en cálculos de rutas, alcance, línea de visión ni camino directo.
- Una trampa desactivada no vuelve a activarse.
- Una trampa no desactivada conserva su estado activo.
- Los efectos de equipo se calculan desde el equipo realmente equipado.
- Las bonificaciones del Juez por objetivos fallidos se aplican una sola vez por objetivo y permanecen acumuladas.
- Una acción inválida no consume dados, HP, XP ni movimiento.
- Una victoria o derrota interrumpe cualquier resolución pendiente.
- Los eventos de turno se ejecutan en el orden establecido por el reglamento.
- Una confirmación obligatoria no puede omitirse mediante cerrar una ventana o cambiar de pestaña.

Estas invariantes se ampliarán únicamente cuando el reglamento añada reglas que lo requieran.

## 5. Orden de implementación por etapas

### Etapa 0 — Preparación técnica

**Objetivo:** crear el esqueleto limpio del HTML único.

Trabajo:
- Definir secciones internas y convenciones de nombres.
- Separar estilos, estructura visual, catálogos, estado, reglas, coordinador y renderizado.
- Preparar funciones de diagnóstico y pruebas.
- Crear la función central de azar sustituible.
- Confirmar que el archivo abre y funciona sin conexión.

**Criterio de salida:** existe un HTML mínimo, offline, organizado y ejecutable; todavía no se considera una partida implementada.

### Etapa 1 — Catálogos y personaje

**Objetivo:** representar correctamente los datos iniciales y el equipo.

Trabajo:
- Incorporar únicamente razas y equipo confirmados.
- Crear el modelo central del personaje.
- Validar ranuras, manos, arma de dos manos, escudo y compatibilidad.
- Calcular atributos y efectos desde los datos equipados.
- Implementar introducción, selección de raza, selección de equipo y revisión de ficha.

**Criterio de salida:** se puede preparar y revisar un personaje válido; regresar a cambiar raza o equipo no duplica piezas ni conserva estados obsoletos.

### Etapa 2 — Dados y flujo de turno

**Objetivo:** implementar el motor de dados independientemente de la mazmorra.

Trabajo:
- Tirada inicial y hasta dos relances base, más modificadores de relance.
- Selección provisional y reversible de dados concretos para las nueve combinaciones; retirar una selección libera sus dados y las combinaciones seleccionadas no pueden solaparse.
- Confirmación explícita que convierte las selecciones en combinaciones definitivas: dados enlazados disponibles y dados restantes inactivos hasta terminar el turno.
- Clasificación visual de dados disponibles, agotados e inactivos fuera de combinaciones.
- Distribución racial y dados adicionales de conjuntos.
- Activación de habilidades raciales y resolución de sus elecciones/recompensas propias de esta fase.
- [x] Añadir animación de lanzamiento inicial y relanzamiento selectivo en la interfaz: los dados seleccionados se agitan/giran durante aproximadamente 650 ms; los dados conservados permanecen quietos. El cálculo y la asignación de valores siguen siendo responsabilidad exclusiva del motor; la interfaz bloquea interacciones durante la animación y respeta `prefers-reduced-motion`.
- Preparación del turno, transiciones y reglas de finalización, confirmaciones y excepciones documentadas.

**Criterio de salida:** se pueden ejecutar turnos de prueba sin mapa, verificando que los dados y el flujo respetan el reglamento.

**Estado:** implementada en `prototype/fateweaver.html`. La ejecución CI más reciente disponible en esta rama (`52839640735`, commit `8fc94e1168891b1e0748d9100ebfde84e8fdea16`) terminó satisfactoriamente en Chromium. La suite cubre pruebas de regresión de Etapa 1 y pruebas de Etapa 2; no equivale todavía a una validación integral de una partida completa ni de los sistemas de mazmorra, enemigos y combate.

**Límite de integración:** los eventos del track y las comprobaciones de objetivos que requieren enemigos/mapa quedan pendientes de las etapas que implementan esos sistemas. El motor bloquea la tirada inicial hasta que la preparación externa se marque como resuelta. Los modificadores raciales destinados a trampas y combate quedan almacenados para que esos sistemas los consuman posteriormente.

### Etapa 3 — Mapa, generación y exploración

**Objetivo:** crear la mazmorra y permitir explorarla.

**Progreso técnico — primer bloque en curso: catálogo y generación**
- [x] Crear el catálogo de las 20 habitaciones normales a partir de sus entradas e interacciones individuales de la sección 5.4.
- [x] Implementar selección aleatoria de 13 habitaciones normales.
- [x] Construir las tres pilas (4, 6 y 6 cartas) y barajar cada pila de forma independiente.
- [x] Asignar las 16 cartas a las posiciones fijas de la espiral 4 × 4.
- [x] Situar la Sala del Juez boca arriba y conservar ocultas las otras 15 cartas.
- [x] Añadir proveedor de azar inyectable para escenarios reproducibles.
- [x] Completar y validar las pruebas automatizadas del primer bloque (CI Chromium: 64 pruebas aprobadas en la ejecución `52881313734`).
- [x] Integrar la generación en el flujo de comienzo de partida; se genera tras confirmar la ficha y antes de entrar al primer turno de dados.

**Trabajo pendiente**
- [x] Modelar habitaciones con orientación automática de 0°, 90°, 180° o 270°, conservando las entradas originales y conexiones recíprocas.
- [x] Revelar habitaciones y confirmar colocación mediante una conexión válida.
- [x] Implementar posición del jugador, puntos de movimiento por dado y coste por transición; las interrupciones de trampa/enemigo y reanudación quedan pendientes de integración.
- [x] Calcular adyacencia, rutas y distancia de camino usando solo habitaciones reveladas y conexiones recíprocas.
- [x] Calcular distancia/rango por conexiones reveladas, línea de visión recta y camino directo que permite doblar esquinas; se añadieron pruebas para rango máximo, rutas ocultas y recorridos en L.
- [x] Integrar una primera pantalla de Mazmorra: cuadrícula 4 × 4, habitaciones ocultas sin identificadores, tipos de habitación por color, peón del jugador, visor de sala y retorno a Tejido de dados.
- [x] Sustituir las flechas de salida por pasillos visuales entre habitaciones reveladas; solo se representan conexiones recíprocas confirmadas por el motor y las conexiones junto al jugador reciben mayor iluminación.
- [x] Conectar el movimiento a la selección de una habitación, selección/consumo del dado y confirmación; el generador asigna la orientación de cada habitación durante la generación y la revelación no ofrece selector ni confirmación adicional de orientación.
- [x] Resaltar con un borde brillante las habitaciones ocultas adyacentes que pueden descubrirse desde la posición actual; la elegibilidad exige una salida en la habitación del jugador y una orientación compatible en la nueva sala.
- [x] Bloquear nuevas selecciones mientras existe un destino provisional y detener el movimiento al entrar en una sala de trampas o enemigos, hasta integrar su resolución.
- [x] Añadir desplazamiento breve del peón entre habitaciones mediante una transición de posición, sin partículas ni efectos persistentes; no se reproduce al seleccionar/consultar habitaciones ni cuando el sistema operativo solicita movimiento reducido.
- [x] Reforzar el sistema de temas con variables para las superficies y textos de mazmorra, conservar una tipografía común en todos los temas y adaptar los colores de habitaciones, navegación y controles. Los colores propios de los dados permanecen constantes por identidad de atributo.
- [x] Ejecutar y revisar en Chromium las pruebas de contraste de los cinco temas, tirada/relance, movimiento del peón y estructura del prototipo. GitHub Actions, ejecución `52899032851`: **81 pruebas aprobadas, 0 fallos**. La suite cubre contraste y tipografía de los cinco temas, animación de tirada/relance, bloqueo de controles durante la animación, movimiento confirmado del peón, `prefers-reduced-motion`, organización estructural, IDs únicos y sincronización del motor de mazmorra.
- [x] Implementar una primera navegación global flotante entre Mazmorra, Personaje, Objetivos y Ayuda; añadir vistas informativas iniciales para la ficha, los cuatro espacios de fragmentos, los efectos activos, el track base de 18 turnos (ampliable a 20 con el Fragmento del Tiempo) y una ayuda rápida. La navegación móvil se valida como superposición sin desplazar el contenido y con objetivos táctiles de al menos 44 px. La barra modular de estado, los submenús flotantes internos y la animación del peón se implementaron y validaron posteriormente en esta misma etapa.
- [x] Implementar una primera barra superior modular exclusiva de Mazmorra con turno, salud y representación individual del estado de los dados; XP, ataque, defensa y daño mágico se muestran como no disponibles hasta que existan datos/cálculos de dominio fiables. Añadir el menú flotante interno de Mazmorra para navegar entre Cuadrícula, Visor de habitación y Enemigos; la sección de enemigos se identifica como pendiente y no inventa enemigos activos.
- [x] Corregir la prueba de la barra de estado para derivar la cantidad esperada de dados del turno real del personaje, en lugar de asumir seis dados; el catálogo racial define cinco dados iniciales y el equipo puede añadir dados según sus bonificaciones.
- [x] Conectar ataque general (bonificación de conjunto Guerrero, efectos generales de ataque y Adaptabilidad), defensa general (defensa permanente y Adaptabilidad) y modificador de daño mágico puro desde los valores derivados de la ficha. XP permanece pendiente porque el modelo todavía no define el valor inicial ni la progresión.
**Cierre de Etapa 3:** los criterios propios de mapa, generación, colocación, exploración y movimiento quedan satisfechos con los elementos validados arriba. La resolución de eventos al entrar en habitaciones no bloquea este cierre: sus reglas y pruebas pertenecen a las Etapas 4 y 5, donde se implementarán las interrupciones y la reanudación del movimiento.

**Representación de conexiones:** los pasillos se derivan exclusivamente de `getConnections()` del motor, que devuelve conexiones recíprocas entre habitaciones reveladas. La interfaz no deduce conexiones a partir de las salidas individuales ni revela la orientación/contenido de habitaciones ocultas. Se añadió una prueba de integración para verificar que los pasillos representados corresponden a conexiones válidas y que los pasillos junto al jugador tienen el realce activo. Validado mediante GitHub Actions, ejecución `52888256740` (commit `b8dd0912ef06ebb4dbbbe1e6a563e5647f6a7c18`): 70 pruebas Chromium aprobadas, 0 fallos. La ejecución cubre la representación de pasillos recíprocos, el borde brillante de destinos ocultos y la navegación global inicial.

**Discrepancia normativa resuelta:** la sección 5.4 es la fuente definitiva de las 20 habitaciones individuales. Se corrigieron en la sección 5.1 tanto la distribución de entradas (2/3/6/3/6) como la distribución de interacciones por configuración. El catálogo del código y las pruebas de Etapa 3 conservan y verifican esos datos. Las tres salas especiales —Sala del Juez, Sala de los Presagios y Sala de Adivinación— tienen cuatro entradas (Norte, Este, Sur y Oeste).

**Validación anterior de interfaz, estructura y animaciones:** la ejecución `52899032851` terminó con 81 pruebas aprobadas y validó los comportamientos cubiertos entonces. La generación de orientación fue modificada posteriormente para asignarla automáticamente en 0°, 90°, 180° o 270°; por tanto, aquella ejecución no valida el cambio actual. La sincronización del motor canónico y las pruebas adaptadas quedan registradas en 12.18, pendientes de una nueva ronda general.

**Criterio de salida:** la exploración, colocación y movimiento funcionan en escenarios reproducibles, sin revelar información oculta.

### Etapa 4 — Interacciones y trampas

**Objetivo:** implementar las interacciones de habitación y sus interrupciones.

Trabajo:
- [x] Resolver la entrada en habitaciones con trampas: prueba automática de superación, consecuencias e interrupción del movimiento.
- [x] Implementar la interacción opcional de desactivación, con requisitos de dados y bonificación exclusiva del conjunto Ladrón.
- [x] Registrar trampas desactivadas para impedir nuevas activaciones o recompensas.
- [x] Adjudicar la recompensa de desactivación: +2 XP o una pieza de equipo, con gestión contextual de equipar o descartar.
- [x] Reanudar el movimiento conservando los puntos restantes cuando el turno y el estado lo permitan.
- [x] Resolver la regla especial de Inestabilidad del destino, incluida la confirmación de daño cuando no haya dos dados disponibles.
- [x] Implementar Forzar destino: pagar 4 XP, revelar las dos primeras cartas del mazo, equipar opcionalmente una y descartar la otra, o descartar ambas. La gestión reutiliza las validaciones de ranuras y el cambio contextual de equipo. Pruebas de coste, equipamiento, descarte y condiciones de disponibilidad aprobadas.
- [x] Integrar Destino Mortal con la selección de enemigo normal, consumo de dos dados de valor 4 o más, derrota sin contraataque y recompensa.
- [ ] Integrar Revertir el destino con el marcador persistente y los eventos repetibles del track (se implementa y valida dentro de la Etapa 6; no bloquea el cierre funcional de las demás tareas de Etapa 4).
- [x] Habilitar Buscar como interacción secundaria en habitaciones con enemigos una vez resuelto el encuentro obligatorio.
- [x] Integrar y probar el orden trampa → enemigo y la reanudación del movimiento cuando el sistema de enemigos está disponible.

**Progreso:** el ciclo de trampas —activación, superación, desactivación, persistencia, recompensa y reanudación— está implementado. También están implementadas las interacciones independientes Buscar, Teletransportación, Fuente de curación, Previsión, Previsión Lejana, Convertidor de destino y Forzar destino. Destino Mortal ya se integra con el sistema de enemigos y sus recompensas; Buscar se habilita después de resolver el encuentro; y la entrada en habitaciones con trampa y enemigo respeta el orden trampa → enemigo. El personaje comienza con 0 XP y las recompensas actualizan su experiencia. La única interacción diferida es Revertir el destino, que depende del track de la Etapa 6.

**Cierre de Etapa 4:** el ciclo de trampas, las interacciones de habitación, las recompensas, la persistencia de desactivación y la reanudación del movimiento están implementados. Revertir el destino se traslada explícitamente a Etapa 6 porque depende del track y de la persistencia de eventos; no se considera una deuda de código aislada de Etapa 4. La entrada en una habitación con trampa abre un diálogo modal accesible (`role=dialog`, `aria-modal=true`) que mantiene la resolución bloqueante hasta completar la prueba. La prueba de integración verifica que el diálogo aparece al entrar.

**Criterio de salida:** las pruebas, consecuencias y estados de trampas funcionan sin consumir recursos incorrectos ni permitir acciones inválidas.

### Etapa 5 — Enemigos y combate

**Objetivo:** incorporar el ciclo completo de enemigos y combate.

Trabajo:
- [x] Generación por los tres modos definidos: emboscada al descubrir entrando, revelación remota por Previsión/Previsión Lejana y generación del track en la Cámara del Juez. La generación del track queda disponible como operación de dominio; su invocación desde los eventos del track se integra en Etapa 6.
- [x] Crear instancias independientes con identidad, posición, HP y estado propios; elegir al azar entre tipos sin instancias activas y, cuando todos estén representados, repetir según el orden del catálogo.
- [x] Activación, movimiento y selección de rutas por conexiones reveladas; respeta velocidad, detención al alcanzar una posición de ataque y prioridad de rutas que permiten atacar.
- [x] Daño de activación y defensas aplicables; ataques simultáneos se agregan antes de aplicar defensa permanente y modificadores defensivos.
- [x] Selección de enemigo y combate remoto, con selección de objetivos por habitación y validación de alcance, tipo y línea de visión.
- [x] Asignación de dados a armas, armadura y escudo; conservación de asignaciones al cerrar la ventana.
- [x] Cálculo agregado de ataque físico, penalización de rango 0 y daño mágico puro, con modificadores de equipo y raza.
- [x] Contraataque único, desempate por daño efectivo, confirmación obligatoria y recompensas de XP o equipo.
- [x] Interrupciones por derrota del jugador o del enemigo, bloqueo/reanudación de movimiento y encuentros con varios enemigos.
- [x] Mostrar automáticamente una ventana modal de selección de enemigo al entrar en una habitación ocupada, incluida una emboscada recién generada; la prueba de integración verifica el diálogo inmediato.

**Progreso técnico — primer bloque: catálogo y generación**
- [x] Incorporar los nueve enemigos básicos con HP, defensa, tres contraataques, velocidad, tipo de activación y rango exactamente según la sección 16 del reglamento.
- [x] Implementar selección de tipos no activos, repetición ordenada al agotar tipos disponibles y reactivación de un tipo cuando todas sus instancias han sido derrotadas.
- [x] Integrar la generación remota sin daño ni combate inmediato.
- [x] Integrar la emboscada al descubrir entrando: −1 HP y bloqueo del movimiento para el encuentro.
- [x] Preparar la operación de generación del track en la Cámara del Juez, sin daño ni combate inmediato.
- [x] Añadir pruebas de catálogo, selección, repetición, independencia de instancias, daño/posición y los tres modos de generación.
- [x] Implementar y probar activación, movimiento por rutas reveladas, selección de ruta, alcance, línea de visión y camino mágico directo.
- [x] Implementar y probar ataques a distancia desde la misma habitación, incluida la retirada y la penalización de −1 cuando no existe una habitación conectada válida.
- [x] Aplicar en conjunto el daño de activación de varios enemigos y reducirlo mediante defensa permanente y modificadores defensivos.
- [x] Añadir pruebas para velocidad, rutas bloqueadas por habitaciones ocultas, ataques cuerpo a cuerpo/a distancia/mágicos y daño simultáneo. CI Chromium 52979236258: **124 pruebas aprobadas, 0 fallos**.

**Progreso técnico — segundo bloque: combate integrado**
- [x] Incorporar ventana de combate con selección de objetivo, cierre por botón/fondo y persistencia de asignaciones no resueltas.
- [x] Validar espacios y límites de dados según el catálogo de cada arma, armadura y escudo; incluir Báculo Arcano y armas mágicas.
- [x] Calcular ataque físico total, daño físico tras defensa enemiga y daño mágico puro; aplicar bonificaciones de conjuntos, accesorios, armadura, escudo y Adaptabilidad humana.
- [x] Resolver una sola respuesta enemiga por combate; aplicar la regla de empate, el dado más alto de la modalidad, defensa total y excepción de línea de visión para contraataque mágico.
- [x] Obligar a finalizar el turno si el enemigo sobrevive; perder dados disponibles y movimiento acumulado al confirmar.
- [x] Resolver derrota inmediata del jugador, recompensa +2 XP o equipo, reemplazo contextual de equipo y progreso de conjuntos.
- [x] Mantener encuentros de varias instancias independientes; permitir objetivos remotos y reanudar movimiento tras resolver todos los enemigos del encuentro.
- [x] Integrar Destino Mortal y Buscar después del encuentro.
- [x] Añadir pruebas de selección, alcance remoto, caminos mágicos con giros, asignación, límites, daño, contraataque, empate, recompensas, derrota, Capa de Sombras y continuidad de encuentros.

**Cierre de Etapa 5 validado:** el ciclo de combate iniciado por el jugador está implementado e integrado con la Etapa 4. La generación de enemigos por evento del track y la operación de activación están disponibles; su invocación desde los eventos concretos se mantiene en Etapa 6. La entrada en una habitación ocupada abre automáticamente el diálogo de selección de enemigo. CI Chromium `52989797657`, commit `9cedc8d`, completó **152 pruebas aprobadas, 0 fallos**, incluyendo la apertura modal automática al entrar en habitaciones con enemigos y la prueba de cierre de la ventana antes de finalizar voluntariamente el turno. Las pruebas de trampas también verifican el diálogo modal accesible. La Etapa 5 queda cerrada; la conexión de eventos del track corresponde a Etapa 6.

**Criterio de salida:** pasan las pruebas críticas de combate de las secciones 28 y 30 del reglamento maestro.

### Etapa 6 — Track, objetivos y Juez

**Objetivo:** integrar la progresión temporal y el enfrentamiento final.

Trabajo, en este orden de dependencia:

1. **Modelo del track:** implementar el índice visible de 18 espacios, avance al finalizar turno y separación de estados persistentes. El turno 1 no ejecuta evento; la fase de preparación anuncia el turno y resuelve sus comprobaciones/eventos antes de la tirada inicial.
2. **Secuencia de eventos fija:** turnos 2, 8, 14 y 17 = Generación; 4, 10, 16 y 18 = Activación; 6, 12 y 15 = Fortalecimiento; 13 = convocatoria del Juez. Los demás espacios no tienen evento.
3. **Eventos de Generación:** llamar una sola vez a la operación `generateTrackEnemy()` por evento, generando un enemigo normal en la Cámara del Juez sin daño ni combate inmediato.
4. **Eventos de Activación:** llamar a la operación de activación para todos los enemigos normales activos; resolver rutas, movimientos, ataques, defensa y derrota inmediata antes de lanzar dados.
5. **Fortalecimientos:** aplicar +1 defensa y +1 contraataque a enemigos normales según el fortalecimiento activo del track. No aplicarlo al Juez.
6. **Objetivos y cambios de etapa:** los dos objetivos se seleccionan aleatoriamente, sin repetición, al inicio de la partida y quedan asignados desde entonces a dos roles de etapa: Objetivo I (Sala de Presagios, turnos 1–6) y Objetivo II (Sala de Adivinación, turnos 7–12). Solo el objetivo de la etapa activa admite interacciones y registra progreso. Al finalizar el turno 6 se evalúa y resuelve Objetivo I, se desactiva y se activa Objetivo II antes del turno 7. Al finalizar el turno 12 se evalúa y resuelve Objetivo II y se desactiva antes de la invocación del Juez en el turno 13. Cada objetivo fallido aplica una sola vez al Juez +1 daño de activación, +1 defensa y +1 a cada modalidad de contraataque. Las comprobaciones ya realizadas permanecen persistentes.
7. **Revertir el destino:** gastar dos dados cualesquiera de valor ≥4 y retroceder un espacio el marcador visible sin reiniciar ni deshacer el turno. Los eventos de generación, activación y fortalecimiento del espacio de destino se vuelven a resolver; las comprobaciones de objetivos y la convocatoria del Juez no se repiten. Retroceder desde 18 lleva a 17.
8. **Juez y Cámara:** convocar al Juez en turno 13; no se mueve ni ataca ese turno. Su primera activación es en turno 14 y luego en cada turno posterior. Integrar la interacción confirmada de consulta del objetivo y las reglas de Met Atron. Derrotar al Juez declara victoria inmediatamente; terminar el turno límite con el Juez vivo declara derrota (turno 18 normalmente, turno 20 con el Fragmento del Tiempo).
9. **Contenido limitado:** implementar solo los objetivos y el Juez con reglas confirmadas. No inventar objetivos 5–10, Jueces adicionales, élites ni guardianes no definidos.
10. **Sistema completo de fragmentos de destino:** integrar el flujo «Mirar al destino», la economía de XP, la oferta aleatoria, la pila principal y el descarte, la adquisición irreversible y los cuatro espacios; implementar los once efectos del catálogo vigente y sus excepciones; conectar sus modificadores a los sistemas correspondientes (turnos, dados, movimiento, combate, enemigos, recompensas y salud). El catálogo puede ampliarse en futuras versiones, pero los fragmentos nuevos requieren aprobación antes de implementarse.

   - **Adquisición y suministro:** inicializar y barajar el catálogo; validar los requisitos de 5 XP y espacio libre; cobrar 2 XP al confirmar la consulta; mostrar hasta tres opciones distintas y mantenerlas fijas durante la consulta; permitir adquirir como máximo una pagando 3 XP adicionales; equiparla en el espacio libre más a la izquierda; descartar las no adquiridas; reciclar el descarte cuando se agote la pila; nunca devolver fragmentos adquiridos al suministro. Cubrir también los casos de menos de tres opciones disponibles y de rechazo.
   - **Persistencia e irreversibilidad:** conservar fragmentos equipados, orden de espacios, estado activo/desactivado del Inmortal, opciones de consulta pendientes y estado de las pilas/descarte en el estado central. Impedir desequipar, sustituir, mover o adquirir por encima de cuatro espacios.
   - **Efectos individuales:** implementar Explorador, Berserker, Tejedor, Maestro de armas, Caminante, Devorador, Herrero, Vampiro, Inmortal, Tiempo y Vida conforme a sus definiciones provisionales validadas en el reglamento. No considerar suficiente mostrar sus nombres o descripciones: cada efecto debe modificar el dominio real.
   - **Integraciones cruzadas:** verificar acumulaciones y límites con habilidades raciales, equipo, conjuntos, recompensas, generación/activación de enemigos, preparación y cierre de turno, track, derrota/victoria e interrupciones. Aplicar especialmente las excepciones del Inmortal, el movimiento acumulado del Caminante, la pila agotada del Herrero y la ampliación del track del Tiempo.
   - **Interfaz y mensajes:** conectar la interacción de la Cámara del Juez, los avisos y confirmaciones, la inspección de opciones, la selección/deselección, adquisición y rechazo. La interfaz debe reflejar el estado real y no aplicar reglas por su cuenta.
   - **Pruebas:** añadir pruebas unitarias para cada fragmento, pruebas de interacción y economía de XP, persistencia/irreversibilidad, aleatoriedad reproducible, agotamiento/reciclaje de pilas y pruebas de integración de cada efecto con los sistemas que modifica. Añadir escenarios combinados para efectos que puedan coexistir.

**Preparación de Etapa 6 — dependencias y orden de pruebas**
- [x] Modelar el estado persistente del track: marcador visible, comprobaciones únicas de objetivos, convocatoria/derrota del Juez y contador de penalizaciones. Separar el marcador visible de los estados persistentes para permitir retrocesos sin repetir objetivos ni convocar dos veces al Juez.
- [x] Centralizar la secuencia de 18 turnos en `Track.turnInfo()` y derivar de ella los datos de preparación de `Turn.start()`.
- [x] Modelar los fortalecimientos como un único nivel activo (I, II o III), no como bonificaciones acumulativas; el nivel cambia al retroceder.
- [x] Añadir pruebas del orden de eventos, avance 1–18, límite final, fortalecimiento y retroceso, comprobaciones únicas y convocatoria única.
- [x] Añadir un coordinador de transición que resuelve los objetivos 1/2 al cierre de los turnos 6/12, avanza el track y crea el siguiente estado de turno; bloquear sin mutaciones si la resolución no está implementada.
- [x] Conectar los pasos de preparación de turnos con generación, activación y fortalecimiento; conservar una lista de pasos completados por turno para evitar duplicados.
- [x] Conectar el cierre normal, la confirmación de fin, la finalización forzada tras combate y el fallo de Derrumbe con el mismo coordinador de turnos.
- [x] Implementar la ofrenda del Objetivo 2, el registro de sus tres hitos y la recompensa opcional de equipo del predecesor.
- [x] Implementar las interacciones y resoluciones de los objetivos 3 y 4 (recuperación/entrega de ecos y recorrido de cinco salas), incluidas sus recompensas y restricciones de habitación.
- [x] Implementar y cubrir con pruebas automatizadas la entidad especial Met Atron, sus penalizaciones persistentes, convocatoria en turno 13, activación desde turno 14, combate, victoria y derrota por tiempo en turno 18 o 20 con el Fragmento del Tiempo.
- [x] Cubrir el avance real de turno 1→2 y el cierre/resolución de objetivos de etapa mediante el coordinador; las pruebas específicas de los objetivos III y IV también están presentes.
- [x] Cubrir la transición 12→13 con resolución del Objetivo II y convocatoria única de Met Atron.
- [x] Separar el contador de turnos reales del marcador visible para que Revertir el destino no reinicie el turno ni reactive objetivos ya vencidos; implementar la interacción en el Santuario del Retorno con gasto de dos dados de valor 4 o más y resolución del evento del espacio de destino.
- [x] Integrar los once fragmentos del catálogo vigente: Explorador, Berserker, Herrero, Vida, Tejedor, Maestro de armas, Caminante, Devorador, Vampiro, Inmortal y Tiempo. Se conectan a emboscadas, combate, recompensas, dados, movimiento, salud y track.
- [x] Añadir cobertura de integración para los efectos individuales y combinados de fragmentos, la acumulación Herrero/Artesano del Enano, el uso único del Inmortal, la extensión del track y Revertir el destino.
- [x] Añadir pruebas de repetición de generación, activación y fortalecimiento al retroceder; verificar que los objetivos ya resueltos no se reactivan y que Met Atron no se convoca dos veces.
- [x] Probar la interrupción del Inmortal durante una activación enemiga en preparación y la derrota durante preparación cuando no está equipado.
- [x] Añadir una prueba de integración que recorre los 18 turnos, resuelve ambos objetivos, convoca/activa a Met Atron y comprueba la derrota por tiempo.
- [ ] Diagnosticar y corregir los fallos de la ejecución CI más reciente antes de considerar validada la integración. Referencia observada al revisar este plan: workflow Playwright #716, run `53080261276`, commit `652d3f24ce567dc11b7950802a09dcd0b81b1055`, conclusión `failure`. No asumir que el fallo corresponde a una regla del juego: inspeccionar primero el reporte y determinar si afecta al código, a una prueba o al entorno.
- [ ] Revisar visualmente la tarjeta del Juez, los avisos de convocatoria/activación y las pantallas de victoria y derrota.
- [ ] Ejecutar una partida funcional completa desde la creación del personaje hasta un final válido, incluyendo los límites de objetivos, eventos del track, retroceso cuando proceda, convocatoria y combate contra Met Atron.
- [ ] Corregir regresiones en el sistema responsable y repetir CI hasta obtener una ejecución satisfactoria.
- Estado de Etapa 6: los sistemas de track, objetivos 1–4, Revertir el destino, Met Atron y los once fragmentos están incorporados y cuentan con pruebas automatizadas en la rama. Esto no equivale a cierre: quedan la revisión visual indicada, la validación manual de extremo a extremo y la resolución de la CI fallida. La Etapa 6 permanece abierta.
- Criterio de preparación: las reglas anteriores están identificadas y las operaciones ya existentes de generación/activación pueden ser llamadas por la fase de preparación sin duplicar su lógica.

**Criterio de salida:** los objetivos existentes, los eventos y Met Atron funcionan de acuerdo con las reglas confirmadas; Revertir el destino conserva el turno real y repite únicamente los eventos que corresponden; el sistema completo de fragmentos —adquisición, suministro, once efectos, excepciones, integraciones e interfaz— pasa las pruebas automatizadas e integrales. No basta con que el catálogo aparezca en pantalla o que sus reglas estén documentadas. Los contenidos pendientes fuera del alcance de esta primera versión siguen claramente deshabilitados o sin definir.

**Bloque añadido — selección de objetivos y diálogos internos:**
- Catálogo habilitado de entradas de objetivos 1–4, con selección aleatoria de dos entradas distintas sin reemplazo para los roles de etapa I y II y con proveedor de azar inyectable. El primer resultado se asigna a Sala de Presagios y el segundo a Sala de Adivinación; los números del catálogo no determinan el rol de etapa.
- Las dos asignaciones quedan en el estado persistente del track desde el inicio. La pestaña Objetivos muestra los nombres asignados sin revelar ubicaciones y distingue cuál está activo; el objetivo inactivo no admite interacciones ni registra hitos.
- El diálogo nativo de confirmación de fin de turno se sustituyó por una ventana modal interna, con opciones explícitas para continuar jugando o finalizar; cancelar conserva el turno.



**Contrato de selección y activación de objetivos (aclaración normativa):**
- Al crear la partida se seleccionan dos entradas diferentes del catálogo completo de objetivos habilitados, aleatoriamente y sin reemplazo. La misma entrada nunca puede ocupar ambos roles en una partida.
- La primera entrada seleccionada ocupa el rol **Objetivo I** y se vincula a la **Sala de Presagios**; la segunda ocupa el rol **Objetivo II** y se vincula a la **Sala de Adivinación**. Los números/identificadores del catálogo describen entradas, no fijan su rol de etapa ni su sala.
- Ambos objetivos quedan asignados desde el inicio, pero solo uno está activo a la vez. Objetivo I está activo durante los turnos 1–6; al cerrar el turno 6 se evalúa y resuelve, se desactiva y se activa Objetivo II antes de comenzar el turno 7. Objetivo II está activo durante los turnos 7–12; al cerrar el turno 12 se evalúa y resuelve y se desactiva antes de invocar al Juez en el turno 13.
- Un objetivo seleccionado pero inactivo conserva su asignación y estado, pero no admite interacciones de etapa ni registra progreso. Las acciones realizadas antes de su activación no cuentan retroactivamente.
- La resolución de cada límite de etapa debe ser una transición explícita e idempotente: no repetir recompensas, penalizaciones ni cambios de activación si el flujo se reintenta. El turno 13 invoca al Juez solo después de resolver y desactivar Objetivo II.

### Etapa 7 — Integración visual, interfaz y sistemas complementarios

**Objetivo:** completar y homogeneizar la experiencia de uso sobre los sistemas funcionales de la Etapa 6. Esta etapa no consiste en rehacer la interfaz existente ni en trasladar reglas al DOM: debe conectar, completar y validar las vistas y los flujos que dependen del estado real del motor.

**Base ya existente que se debe conservar y auditar, no reconstruir:**
- Pantallas de introducción, selección de raza/equipo y revisión del personaje.
- Tejido de dados, animaciones de tirada/relance y navegación principal.
- Tablero 4 × 4 con reversos uniformes, consulta contextual bajo demanda, barra de estado modular, listado de enemigos y navegación responsive. No existe visor permanente de habitación.
- Temas visuales existentes y adaptación móvil inicial.
- Ventanas de trampa, selección de enemigo y combate, junto con la gestión contextual ya implementada.
- Vistas iniciales de Personaje, Objetivos, ayuda y espacios de fragmentos.

**Trabajo pendiente y criterios de revisión:**

1. **Personaje y fragmentos**
   - Verificar que la pestaña Personaje presenta raza, atributos, HP actual/máximo, equipo, conjuntos, XP, fragmentos equipados y estado del Fragmento del Inmortal desde el estado real.
   - Completar la presentación de los cuatro espacios y sus estados, sin permitir desequipar, sustituir ni alterar la irreversibilidad definida.
   - Comprobar que cambios de salud, XP, equipo, efectos temporales y fragmentos se reflejan inmediatamente y no quedan valores visuales obsoletos.

2. **Objetivos y track**
   - Verificar asignación de Objetivo I/II, objetivo activo, progreso, resultado Completado/Fallado y cambio de etapa.
   - Tras resolver una etapa, mostrar solo el resultado persistente correspondiente; no conservar progreso operativo ni interacciones caducadas.
   - Comprobar mensajes y disponibilidad contextual de Sala de Presagios, Sala de Adivinación y Cámara del Juez.
   - Reflejar correctamente la diferencia entre turno real y marcador visible después de Revertir el destino.

3. **Cámara del Juez, fragmentos y recompensas**
   - Completar visualmente «Mirar al destino»: requisitos, consulta, oferta fija de hasta tres opciones, inspección, compra de una sola opción, rechazo y costes de XP.
   - Verificar que la interfaz representa la pila principal, descarte y espacios ocupados sin exponer información interna innecesaria.
   - Revisar recompensas de objeto, selección entre opciones, descarte, equipamiento y acumulación de Fragmento del Herrero con Artesano del Enano.
   - Verificar mensajes de efectos automáticos y excepciones, sin notificaciones falsas cuando el efecto no produce cambio.

4. **Juez y finales**
   - Revisar la tarjeta de Met Atron, sus estadísticas efectivas y penalizaciones permanentes por objetivos fallidos.
   - Mostrar con claridad convocatoria, activación, daño, victoria inmediata al derrotarlo y derrota por límite temporal.
   - Comprobar el límite normal y la extensión del Fragmento del Tiempo, sin duplicar la lógica del dominio.

5. **Ayuda, registro y notificaciones**
   - Completar la ayuda para las reglas realmente disponibles y distinguir claramente contenido aún no implementado.
   - Asegurar que el registro cronológico procede de acontecimientos reales del motor, conserva el orden y puede copiarse.
   - Revisar mensajes, confirmaciones, errores de requisitos, elecciones pendientes e interrupciones; no permitir que una notificación o modal deje el flujo bloqueado sin salida válida.

6. **Configuración global y accesibilidad**
   - Mantener el acceso flotante a configuración separado de navegación y controles de partida.
   - Mantener en ese panel las preferencias de presentación (incluido tema) y futuras preferencias visuales/accesibilidad/audio; no trasladar allí registro, estado de sesión, guardado/carga ni acciones del juego.
   - Revisar teclado, foco, etiquetas accesibles, contraste, objetivos táctiles, ventanas modales, tamaños estrechos y orientación móvil.
   - Respetar `prefers-reduced-motion` y comprobar que las animaciones no permiten interacciones durante una resolución bloqueante.

7. **Modo de prueba**
   - Revisar los controles existentes para que solo habiliten escenarios de prueba definidos.
   - Separar claramente el modo de prueba del flujo normal y evitar que sus controles permitan saltarse validaciones o fabricar estados imposibles.

8. **Tablero 4 × 4: mampostería y puertas**
   - Sustituir la separación visual entre habitaciones por una estructura continua de muros compartidos, sin huecos entre las casillas.
   - Representar la mampostería con bloques rectangulares planos y discretos; no utilizar texturas fotográficas, grietas, ruido ni patrones que compitan con el contenido.
   - Conservar el degradado radial de cada suelo, más luminoso hacia el centro y más oscuro hacia los bordes, separado visualmente del anillo de muro.
   - Representar cada conexión como una abertura de puerta centrada en el muro, con una anchura del 10–15 % del lado de la habitación. La abertura solo ocupa el espesor del muro y nunca invade el suelo interior.
   - Dibujar puertas únicamente para conexiones físicas reales del mapa. Cuando el vecino esté oculto, la puerta se muestra solo en el tramo de muro de la habitación revelada; la habitación oculta no muestra salidas ni puertas. Cuando ambas estén reveladas, las aberturas deben coincidir a ambos lados del muro compartido.
   - Eliminar los pasillos superpuestos y las flechas anteriores; la puerta es un hueco en la mampostería, no un elemento interactivo ni un corredor que se extienda por la sala.
   - Mantener la cuadrícula lógica, orientación, rotación de vista, hit targets, selección, foco, atributos accesibles y comportamiento responsive sin cambios mecánicos.

**Matriz mínima de validación visual y funcional:** inicio y selección; tirada/relances; movimiento y revelación; trampa; encuentro y combate; recompensa/equipo; pestañas Personaje y Objetivos; Cámara del Juez y compra de fragmentos; retroceso del track; convocatoria/combate del Juez; victoria/derrota; ayuda/registro/configuración. Cada flujo se comprobará en escritorio y móvil, con teclado cuando corresponda.

**Criterio de salida:** los flujos disponibles se pueden completar desde la interfaz normal; cada vista refleja el estado canónico; no hay acciones ilegales, controles decorativos que aparenten funcionar ni bloqueos de navegación. Las reglas permanecen en el motor de dominio. La Etapa 7 no se considera terminada por el mero hecho de que las pantallas existan: deben validarse sus estados, transiciones y comportamiento responsive.

### Etapa 8 — Regresión, estabilización y versión candidata

**Objetivo:** validar el producto integrado como una partida completa y como un HTML autónomo, sin introducir reglas nuevas.

Trabajo:
- Ejecutar toda la suite automatizada en Chromium y revisar los resultados de CI; no declarar verde un workflow que no haya terminado satisfactoriamente.
- Ejecutar partidas completas reproducibles, al menos hasta victoria y derrota, incluyendo los límites de objetivos, eventos del track, fortalecimientos, retroceso, Juez y Fragmento del Tiempo.
- Probar combinaciones e interrupciones: trampa seguida de enemigo, varios enemigos, movimiento interrumpido/reanudado, derrota durante preparación, activación del Inmortal, recompensa de objeto con Herrero/Artesano del Enano, cambios de equipo a dos manos, ataques remotos y línea de visión, objetivos fallidos y Revertir el destino.
- Probar límites y estados inválidos: HP 0, XP insuficiente, pila de objetos nueva agotada, pila de fragmentos agotada/reciclada, cuatro espacios ocupados, opciones rechazadas, enemigo derrotado/reaparecido, turno 18/20 y acciones repetidas.
- Verificar que no se duplican XP, recompensas, penalizaciones, eventos únicos, convocatoria del Juez ni registros al reintentar o reanudar una resolución.
- Revisar consola, errores no capturados, IDs duplicados, estados imposibles, cierres modales, reinicio de partida y limpieza del estado anterior.
- Comprobar el HTML final sin conexión, sin recursos externos imprescindibles y en los navegadores/dispositivos objetivo.
- Corregir cada defecto en la definición responsable; no añadir parches duplicados ni alterar el Reglamento Maestro para satisfacer pruebas.
- Documentar defectos conocidos, limitaciones de contenido y pasos de reproducción. Preparar una versión candidata solo cuando los criterios anteriores estén satisfechos.

**Criterio de salida:** suite automatizada satisfactoria, recorridos completos validados, ausencia de bloqueos críticos y funcionamiento offline del HTML final. Los defectos menores restantes deben estar descritos y no comprometer reglas, accesibilidad básica ni continuidad de partida.

## 6. Dependencias entre sistemas

> **Nota de mantenimiento (31-12-2026):** los apartados de progreso y auditoría de esta sección se conservaron como historial de decisiones y diagnósticos. Algunos describen estados anteriores de la implementación y no deben leerse como inventario vigente de pendientes. Para el estado actual y los criterios de salida prevalecen las secciones 5 (etapas y estado), 7 (compatibilidad arquitectónica) y 11 (siguiente trabajo). En particular, los bloques históricos que afirman que el ciclo de turnos, Met Atron o el sistema de fragmentos siguen sin integrar quedan superados por el bloque actualizado de Etapa 6; cualquier discrepancia debe verificarse contra el código y el Reglamento Maestro antes de cambiar una casilla.

Orden de dependencias principales

Orden de dependencias principales:

- Catálogos → personaje y equipo.
- Personaje y equipo → cálculos de atributos, dados y combate.
- Estado central + catálogos → reglas de turno y acciones.
- Dados y turno → disponibilidad de acciones.
- Mapa y conexiones → movimiento, alcance y rutas.
- Mapa + trampas + enemigos → resolución de entrada e interrupciones.
- Equipo + dados + enemigos → combate.
- Turno + eventos + objetivos → fortalecimiento del Juez.
- Todos los sistemas → interfaz integrada y registro.

No conviene construir primero ventanas visuales complejas que dependan de reglas aún no implementadas. Primero debe existir una operación de dominio verificable; después se conecta a la interfaz.

## 7. Estrategia de pruebas

Las pruebas se realizarán en tres niveles:

### 7.1. Pruebas de funciones

Para cálculos aislados: combinaciones, costes, daño, defensa, rutas, alcance, línea de visión, requisitos de equipo y selección de objetivos.

### 7.2. Pruebas de flujo

Para secuencias completas: inicio de partida, preparación de turno, movimiento interrumpido por trampa, combate, contraataque, finalización de turno y victoria/derrota.

### 7.3. Pruebas de regresión

Cada corrección deberá volver a probar:
- El caso corregido.
- Los sistemas directamente relacionados.
- Las invariantes que podrían verse afectadas.

Se usarán escenarios reproducibles con resultados aleatorios controlados. El modo de prueba de jugador no sustituye las pruebas técnicas internas.

## 8. Decisiones técnicas que deben cerrarse antes de programar cada etapa

No es necesario resolver todos los detalles técnicos hoy, pero sí antes de que la etapa correspondiente dependa de ellos:

1. Convenciones concretas para nombres, estructura de funciones y manejo de errores.
2. Estrategia de renderizado y actualización de vistas.
3. Formato de identificadores únicos para instancias.
4. Contrato de las acciones: parámetros, validación, resultado y eventos emitidos.
5. Qué estados temporales deben persistir entre turnos y cuáles se recalculan.
6. **Persistencia de partidas:** no implementar guardado, carga ni persistencia local en esta primera versión. Sí debe quedar definido el modelo de estado completo descrito en la sección 3.2, de modo que una futura aplicación pueda serializar y restaurar la mazmorra, personaje, pilas/mazos, enemigos, track, objetivos y resoluciones pendientes sin reconstruir ni perder información. Los detalles técnicos del formato de archivo y de la política de guardado se decidirán cuando se aborde esa futura funcionalidad.
7. Formato de escenarios de prueba y herramienta de ejecución compatible con el entorno offline.

La decisión de tecnología debe priorizar simplicidad, legibilidad y funcionamiento local. No se incorporará un framework pesado ni dependencias externas sin una necesidad demostrada.

## 9. Bloqueos de contenido conocidos

Estos elementos no impiden construir la arquitectura ni los sistemas generales, pero sí impiden declarar terminado su contenido específico:

- Objetivos 5 al 10.
- Cinco Jueces adicionales.
- La ampliación futura del catálogo de fragmentos más allá de los once definidos provisionalmente; no bloquea la implementación completa de la primera versión vigente.
- Contenido y reglas de guardianes y élites, diferidos hasta que existan objetivos que los generen; la arquitectura extensible no está bloqueada.
- Escenarios/layouts definitivos del modo de prueba.
- Textos literales pendientes de redacción y revisión. ChatGPT está autorizado a preparar borradores creativos, que deberán consultarse y aprobarse con el usuario antes de incorporarlos como textos definitivos.

Si una etapa necesita uno de esos elementos, se probará con contenido ya confirmado o con datos ficticios exclusivos de pruebas, claramente separados y nunca presentados como contenido oficial del juego.

## 10. Forma de trabajo y control de cambios

1. Antes de implementar una mecánica, identificar su sección canónica en el reglamento.
2. Si falta una regla, detener esa parte y registrar la pregunta concreta; no rellenarla con una suposición.
3. Implementar una unidad funcional pequeña.
4. Probarla aisladamente.
5. Integrarla con el resto del estado y la interfaz.
6. Ejecutar regresiones.
7. Revisar el código para asegurar que no existan definiciones duplicadas.
8. Actualizar documentación y repositorio cuando se confirme una regla o una decisión técnica.

Los cambios de código se harán en la rama de trabajo acordada y se integrarán a `main` cuando estén revisados. El documento maestro seguirá siendo la fuente de reglas; este plan será la fuente del orden y método de implementación.

## 11. Siguiente bloque de trabajo recomendado

**Estado de referencia actualizado (2027-01-01):** el Reglamento Maestro 2.1 y este plan 2.1 se sincronizan documentalmente en la rama de documentación y en `work/stage-0-foundation`. `main` solo recibirá estos documentos mediante revisión del PR #2; no se fusiona automáticamente. La ejecución Playwright #808 (`53142828025`, commit `64d8928`) terminó **cancelada**, no aprobada: inició 257 pruebas con 2 workers, mostró fallos en smoke, Etapas 2 y 3 y pruebas de Etapa 4 antes de cancelarse, y no alcanzó un resumen final. La instalación de dependencias y Chromium sí terminó correctamente.

**Orden inmediato de trabajo:**
1. Diagnosticar primero el fallo general de arranque/aislamiento que hace fallar numerosos tests en etapas tempranas. Revisar el primer error real del reporte Playwright, no corregir en masa las aserciones ni modificar reglas para satisfacer tests incorrectos.
2. Reejecutar por bloques pequeños (smoke/Etapa 1, Etapa 2, Etapa 3, etc.) para evitar que un único workflow largo o una prueba colgada oculte los resultados. Ajustar workers/timeout solo después de identificar si el problema es de entorno, servidor compartido o bloqueo funcional.
3. Completar la integración real del ciclo de turnos, límites 6/12, preparación del track, objetivos y Met Atron. No declarar Etapa 6 cerrada hasta que una partida de extremo a extremo esté validada.
4. Implementar la revisión visual de Etapa 7 conforme a los requisitos de la sección 2.5 del Reglamento: contraste, comparación Artesano, narrativa de objetivos, detalle contextual integrado en el mapa, rotación de vista sin mutación lógica, registro copiable, identidad de enemigos y navegación responsive.
5. Ejecutar regresión completa y preparar el HTML offline candidato solo después de superar los criterios anteriores.

**No se considera autorizado** fusionar la PR, cerrar la Etapa 6 ni empezar una reescritura visual amplia mientras la CI y la validación funcional de extremo a extremo sigan pendientes.

No incorporar todavía combate completo ni inventar contenido de habitaciones, enemigos u objetivos que pertenezca a etapas posteriores. La prioridad es que el mapa y su estado sean fiables y verificables antes de conectar trampas y enemigos.

---

**Fin del plan técnico de implementación.**
**Bloque en curso — Objetivo 1: modelo de la reliquia**
- El estado persistente del track ahora conserva por etapa los hitos «reliquia encontrada» y «sello fortalecido».
- Se añadieron operaciones de dominio para registrar el hallazgo y la entrega, validando que el Objetivo 1 esté asignado a esa etapa y que la etapa siga activa.
- La entrega exige un hallazgo previo; repetir el hallazgo o la entrega no duplica el estado.
- Se modeló la resolución del límite de etapa: si la reliquia fue encontrada pero no entregada, se consume y concede exactamente 1 XP; si no fue encontrada no concede XP; si fue entregada, el objetivo queda cumplido y no se convierte en XP.
- Se añadieron pruebas de dominio para asignación, límites de etapa, orden de hitos, idempotencia y experiencia de la reliquia.
- **Pendiente:** conectar estas operaciones a la habitación «Sala de los Presagios», a la interacción con la Cámara del Juez, al avance/preparación real de turnos y a las notificaciones. No se considera terminado el Objetivo 1 ni conectada su penalización al Juez hasta completar esos enlaces y pasar CI.


### Etapa 6 — Interacción de la Reliquia Perdida (integración de interfaz)

Se conectaron las interacciones visibles del Objetivo 1 en la Sala de los Presagios y la Cámara del Juez:

- En la sala vinculada al objetivo, el jugador puede seleccionar y consumir un dado disponible de valor 4 o superior para recoger la reliquia.
- La recogida abre una notificación breve con la instrucción de regresar a la Cámara del Juez.
- En la Cámara, si el jugador transporta la reliquia, puede seleccionar y consumir otro dado disponible de valor 4 o superior para entregarla al sello.
- La entrega actualiza el marcador de objetivo completado y concede 3 XP. Se muestra primero la notificación narrativa de sello fortalecido y, al confirmarla, una ventana de recompensa que resume los 3 XP.
- Si no hay dados válidos, la interacción informa expresamente al jugador; no se oculta la acción mediante un botón desactivado.
- El nombre de la sala vinculada se consulta desde la instancia de mazmorra, sin mostrar coordenadas ni ubicación física.
- La pestaña Objetivos muestra el marcador «Reliquia encontrada · en tu poder» tras recogerla y «Sello fortalecido» tras entregarla.

**Validación pendiente:** ejecutar CI con las pruebas nuevas. La integración de los vencimientos de etapa (cierre de los turnos 6 y 12), sus ventanas de confirmación y la penalización del Juez siguen siendo un bloque separado; no se considera cerrado el flujo de objetivos hasta conectar ese ciclo real.


### Etapa 6 — Resolución del límite del Objetivo 1

Se añadió el flujo de resolución temporal del Objetivo 1, reutilizando las operaciones del dominio y los textos del reglamento:

- Si la reliquia fue entregada, al llegar al límite se informa que el objetivo se cumplió; no se concede XP adicional ni se penaliza al Juez.
- Si la reliquia fue encontrada pero no entregada, primero aparece la notificación narrativa aprobada. Al confirmarla, la reliquia se consume, se concede exactamente 1 XP y se informa del fortalecimiento del Juez.
- Si la reliquia no fue encontrada, se informa directamente del fortalecimiento del Juez y no se concede XP.
- La comprobación del objetivo y el contador de penalizaciones son idempotentes: el mismo límite no se resuelve dos veces.
- Se añadieron pruebas de navegador para los tres desenlaces, los mensajes y la aplicación única de XP/penalización.

**Pendiente de integración de Etapa 6:** el resolver está implementado y probado como operación de interfaz, pero aún debe invocarse desde el avance/preparación real del turno. También falta conectar la penalización acumulada a las estadísticas reales de Met Atron; el prototipo todavía no tiene una instancia funcional del Juez conectada al catálogo/combate. No se debe presentar la penalización como aplicada a sus estadísticas hasta completar ese enlace.

### Verificación del bloqueo de preparación en los límites de etapa

- Se añadieron pruebas de integración para las transiciones 6 → 7 y 12 → 13 mediante `Turn.beginNext`.
- Ambas comprueban que la preparación del nuevo turno conserva la comprobación de objetivo correspondiente y mantiene `externalPending` activo.
- También se verifica que `Turn.completePreparation` rechaza la tirada inicial mientras el evento/comprobación externa siga pendiente, sin cambiar la fase de preparación.
- **Alcance real:** esto protege el contrato del motor de turnos, pero no conecta todavía el final de turno de la interfaz con `Turn.beginNext`, ni ejecuta las ventanas del objetivo, las animaciones/eventos del track o la generación de Met Atron. Esas integraciones siguen pendientes y no deben darse por completadas.

### Aplicación de fortalecimientos a enemigos normales

- Se conectó el fortalecimiento activo del track con la definición efectiva de estadísticas de los enemigos normales.
- Desde el turno 6 (y al volver a los espacios 12 y 15), los enemigos normales reciben +1 defensa y +1 a cada modalidad de contraataque. El fortalecimiento activo no se acumula con los anteriores: se aplica el último fortalecimiento vigente, conforme a la regla 8.5.
- La modificación afecta tanto a los valores utilizados por la activación de enemigos como a los valores consultados por el sistema de combate y mostrados en su interfaz.
- El catálogo base permanece inmutable; las bonificaciones se calculan al consultar la definición efectiva, por lo que retroceder el track también revierte correctamente el fortalecimiento visible.
- Se añadieron pruebas para los turnos 5, 6, 12 y 15, y para el retroceso al turno 5.
- **Pendiente:** conectar el ciclo real de finalización/avance/preparación; ejecutar generación y activación automáticamente en su orden; resolver los objetivos 2–4; implementar la generación y activación de Met Atron y aplicar a sus estadísticas las penalizaciones persistentes de los objetivos fallidos.

### Corrección de generación de enemigos del track

- La generación de enemigos normales del track ahora localiza la Cámara del Juez en el estado interno de la mazmorra (`activeDungeon.cells`) y no en el mapa público revelado.
- Esto permite generar en la ubicación reglamentaria aunque la Cámara siga oculta, sin revelar su posición al jugador.
- Se añadió una prueba que comprueba la generación en esa habitación y que el mapa público no expone la ubicación.

### Corrección de prueba de generación del track y estado de integración

- El workflow #482 ejecutó 179 pruebas: 178 pasaron y falló únicamente la prueba de generación de enemigos en la Cámara del Juez oculta.
- El fallo estaba en la propia aserción del mapa público: algunas celdas públicas no contienen una carta y la prueba leía `room.card.kind` sin comprobarlo. Se corrigió a `room.card?.kind`; la prueba sigue verificando que la Cámara oculta no se expone y que el enemigo se genera en su posición interna.
- Esta corrección está en la rama `work/stage-0-foundation`, commit `6fb4a60864639c4f67624e913984552ae02fceff`. Su CI todavía debe ejecutarse y pasar antes de dar el bloque por validado.

**Pendientes confirmados antes de conectar el ciclo completo:**
- El cierre de turno de la interfaz todavía termina el turno actual, pero no avanza el track ni crea/prepara el siguiente turno.
- El motor `Turn.beginNext` crea el siguiente turno, pero no coordina los eventos del track ni las comprobaciones externas.
- Las comprobaciones de los objetivos 2–4 no tienen resolutores funcionales. No se puede marcar su preparación como resuelta por defecto.
- La convocatoria, IA, activación y combate de Met Atron/Juez no están conectados como entidad funcional. Por tanto, no se debe permitir una transición jugable al turno 13 que simule haberlo convocado.
- La activación de enemigos normales puede iniciar una resolución de combate; la preparación no debe lanzar dados del jugador ni quedar disponible hasta que esa resolución termine.
- El retroceso del marcador mediante Revertir el destino tiene reglas de repetición de eventos y persistencia de comprobaciones. La futura orquestación debe contemplar ese camino, no solo el avance normal.
- No se debe habilitar un botón genérico para saltar eventos. La tirada inicial debe permanecer bloqueada mientras exista cualquier preparación externa sin resolver.


### Coordinación de preparación — contrato de ejecución

- [x] Añadir `Track.preparationSteps(state)` como planificador puro del orden de preparación: anuncio de turno y operación del evento correspondiente. La resolución de objetivos ocurre en los límites de etapa al cerrar los turnos 6 y 12, no como una comprobación genérica al preparar los turnos 7 y 13.
- [x] Omitir la comprobación si ya existe un resultado persistente y omitir una segunda convocatoria si Met Atron ya fue convocado. Los eventos normales de generación, activación y fortalecimiento se planifican de nuevo al volver a su espacio mediante Revertir el destino, conforme a 8.5.1.
- [x] Añadir pruebas para el orden objetivo → anuncio → evento, los once espacios con eventos y la persistencia de comprobaciones/convocatoria tras retroceso.
- **Alcance:** este bloque define y prueba el contrato de orden; todavía no ejecuta efectos ni conecta el cierre de turno de la interfaz con `Turn.beginNext`. No declarar integrado el ciclo de turnos.
- **Corrección de diagnóstico:** Met Atron sí tiene ficha confirmada en la sección 25.6 del reglamento (16 HP, defensa 6, movimiento 2, activación a distancia 4/alcance 2 y contraataques +3/+4/+2). El pendiente no es de diseño de su ficha, sino de implementación como entidad funcional, instancia única, activación y conexión con el combate.


- **Corrección de prueba y documentación:** la Cámara del Juez no es una habitación oculta: el reglamento (5.2–5.3) establece que se coloca boca arriba y es la posición inicial. La prueba de generación ahora verifica que el enemigo del track aparece en esa cámara pública; no debe afirmar que su ubicación permanece oculta. La consulta de `activeDungeon.cells` se conserva para operar sobre el estado completo del motor, no para ocultar la cámara.


### Auditoría de integración general y primer bloque de Objetivo 2

**Estado observado del ciclo:**
- La partida inicia correctamente desde la confirmación del personaje: genera la mazmorra, selecciona dos objetivos distintos sin reemplazo, asigna el primero a la Sala de Presagios y el segundo a la Sala de Adivinación, crea el track y prepara el turno 1. El turno 1 entra directamente a la tirada inicial porque no tiene evento externo.
- El cierre voluntario/forzado termina el turno actual, consume los dados disponibles cuando corresponde y limpia el movimiento, pero no llama a `Turn.beginNext`, no avanza `activeTrack` y no prepara el siguiente turno.
- `Turn.beginNext` crea un turno en fase de preparación; `Turn.completePreparation` bloquea la tirada mientras `externalPending` sea verdadero. No hay aún consumidor de `Track.preparationSteps` que resuelva la secuencia completa.
- Los eventos de generación y activación tienen funciones ejecutables, y el fortalecimiento de enemigos normales se calcula desde el track; todavía no están orquestados por el ciclo. La activación puede causar derrota inmediata, y no se debe permitir la tirada del jugador antes de resolverla.
- Los límites de etapa requieren resolver el objetivo activo al finalizar los turnos 6 y 12. Solo la entrada de catálogo «Recuperar la Reliquia Perdida» tiene actualmente UI/resolutor de deadline; los demás objetivos no deben quedar marcados como resueltos automáticamente. La selección aleatoria implica que cualquiera de las entradas habilitadas puede ocupar el rol de Objetivo I o II.
- Met Atron tiene ficha reglamentaria, pero no instancia de enemigo/IA/combate conectada. La convocatoria del turno 13 sigue pendiente.
- Las pruebas de navegador cubren setup, dados, mazmorra, interacciones, trampas, combate, enemigos y partes de objetivos/track; no prueban una partida completa de 18 turnos porque el avance de turnos no está integrado.

**Auditoría de implementación tras aclarar los roles Objetivo I/II (diagnóstico; no equivale a corrección):**
- **Confirmado en código:** el catálogo contiene entradas con identificadores propios y Track.createState() selecciona dos entradas habilitadas distintas sin reemplazo, guardándolas como stage1 y stage2. El estado de cada etapa conserva progreso separado y los registros de hitos consultan la entrada asignada y la ventana de turnos.
- **Desajuste de salas:** la mazmorra crea de forma fija la Sala de Presagios (objective-1) y la Sala de Adivinación (objective-2), pero el flujo de interacción de la reliquia está condicionado a room.card.kind === objective-1 y a que la entrada de catálogo sea ID 1. No se resuelve de forma general la interacción de la entrada asignada a cada rol/sala. Por tanto, una entrada que salga como Objetivo II no queda correctamente vinculada a la Sala de Adivinación en todos sus flujos.
- **Desajuste de límites temporales:** turnInfo, preparationSteps, resolveObjectiveCheck y resolveRelicDeadline siguen tratando los turnos 7 y 13 como momentos de comprobación. La regla confirmada exige evaluar al finalizar los turnos 6 y 12, resolver sus consecuencias y cambiar/desactivar el objetivo antes de comenzar el turno siguiente.
- **Desajuste de orquestación:** el cierre visual de turno no avanza el track ni ejecuta la transición y resolución de objetivos. Los métodos del track existen, pero todavía no constituyen un ciclo de partida conectado de extremo a extremo.
- **Diagnóstico histórico de CI #532:** la prueba de Destino Roto de aquel commit usaba random: () => 0 con el conjunto [2, 3]; el algoritmo Fisher–Yates intercambiaba el orden y asignaba la entrada 3 a la etapa I, por lo que el error OBJECTIVE_NOT_ASSIGNED era coherente con ese escenario, no con la expectativa de etapa inactiva. En la versión actual de la prueba, el proveedor se cambió a 0.999999 para conservar la asignación pretendida. La corrección de la prueba no demuestra que el objetivo esté completo ni sustituye la validación del ciclo real; el workflow actual debe terminarse y revisarse.
- **Siguiente trabajo técnico:** la primera parte de la separación ya está implementada: `Track.roomKindForStage(stage)` y `Track.stageForRoomKind(kind)` traducen entre rol de partida y sala física, y la interacción de la Reliquia consulta la sala vinculada al rol activo, no un ID de catálogo fijo. Se añadieron pruebas de mapeo y del caso en que la entrada ID 1 queda asignada como Objetivo II y debe interactuarse en Sala de Adivinación. Siguen pendientes la generalización de interacciones para todas las entradas del catálogo, la evaluación y resolución completa al cierre de turnos 6/12, la eliminación del progreso operativo tras la resolución, la conservación exclusiva del estado Completado/Fallado en la pestaña Objetivos y la integración de esas transiciones al cierre real del turno. También debe implementarse y probarse el comportamiento contextual de las salas: mensaje de energía incomprensible en Adivinación antes del turno 7 y mensaje de energía residual en Presagios después del turno 6. La separación de sala y rol ya está iniciada, pero la lógica de caducidad y el ciclo completo no están terminados.
**Objetivo 2 — modelo de progreso inicial:**
- [x] El estado por etapa conserva los hitos «enemigo derrotado», «trampa desactivada» y «respetos entregados».
- [x] Los dos primeros hitos solo se pueden registrar si Objetivo 2 está asignado y su etapa está activa.
- [x] La ofrenda solo se registra cuando los dos hitos previos están cumplidos; el registro es idempotente.
- [x] Pruebas de asignación, ventana activa, orden de requisitos e idempotencia.
- **Pendiente:** implementar la interacción/ofrenda y recompensa de la sala que corresponda al rol de etapa asignado; resolver el deadline al finalizar el turno 12 y la recompensa de equipo; después integrar el ciclo de turnos. El nombre y la sala de la entrada de catálogo se resuelven por su asignación actual, no por su número en el catálogo.

**Corrección de CI:** el workflow #488 falló por una prueba antigua que aún esperaba que la Cámara del Juez no fuera visible. El workflow #490 pasó correctamente tras corregir la prueba y la documentación. Las nuevas pruebas del modelo de Objetivo 2 deben validarse en el siguiente workflow.


- [x] Conectar el registro de «enemigo derrotado» al flujo de resolución de combate cuando el enemigo queda derrotado.
- [x] Conectar el registro de «trampa desactivada» al flujo de desactivación exitosa de trampas.
- **Límite:** la ofrenda de respeto y su gasto de dado 4+ aún no tienen interfaz; el objetivo no puede completarse todavía desde una partida normal. La recompensa de equipo y el check de deadline siguen pendientes.
- **Integración general:** el registro de hitos se ejecuta únicamente si el Objetivo 2 está asignado a la etapa activa. No se cuentan acciones anteriores al inicio de la etapa ni acciones realizadas cuando otro objetivo está asignado.


### Auditoría de interacciones de la Cámara del Juez y menú persistente

**Alcance:** se revisó la Cámara como habitación, excluyendo el comportamiento de Met Atron/Juez como enemigo.

- [x] Confirmado que el reglamento define cuatro interacciones de jugador en la Cámara: **Consulta del Objetivo**, **Mirar al destino**, **entrega de la Reliquia** y **entrega de los tres Ecos**.
- [x] Confirmado que «Mirar al destino» tiene requisitos explícitos: mínimo 5 XP, máximo cuatro fragmentos equipados, 2 XP por consultar y 3 XP por adquirir uno. La primera versión del catálogo y el sistema de suministro aleatorio están definidos provisionalmente en el bloque de diseño de fragmentos; su implementación sigue pendiente.
- [x] Se reemplazó el bloque condicional exclusivo del objetivo de reliquia por un menú persistente en la Cámara. Ahora muestra «Consulta del Objetivo» y «Mirar al destino» de forma independiente del objetivo asignado; la entrega de la Reliquia aparece cuando el jugador la lleva y la entrada de catálogo «Recuperar la Reliquia Perdida» está activa en cualquiera de los dos roles de etapa.
- [x] «Mirar al destino» no se oculta con menos de 5 XP: al seleccionarlo muestra el mensaje de requisito establecido en la sección 25.4. Si se cumplen los requisitos de XP/espacios, informa que el catálogo aún no está implementado, sin inventar fragmentos.
- [x] «Consulta del Objetivo» presenta el objetivo asignado y el tiempo restante; incluye marcadores de progreso para los objetivos 1 y 2 cuando están disponibles.
- [x] Se añadieron pruebas de navegador para la visibilidad de «Mirar al destino», el mensaje de XP insuficiente y la presencia de «Consulta del Objetivo».

**Pendientes y límites detectados:**
- Los tres Ecos y el recorrido de cinco salas ya disponen de estados, interacciones, costes, restricciones de etapa y recompensas. «Consulta del Objetivo» muestra los marcadores de progreso de ambos objetivos. La validación de sus flujos completos queda sujeta al resultado de CI y a la revisión manual de partidas de prueba.
- «Mirar al destino» no puede completar todavía el flujo de compra: aunque la primera versión del catálogo, sus efectos y la selección aleatoria ya están definidos provisionalmente, su implementación e integración siguen pendientes.
- La interacción de entrega de la Reliquia mantiene su implementación existente; su resolución de deadline continúa dependiendo de la integración real del ciclo de turnos.
- La consulta no debe revelar la ubicación física de ninguna Sala de Objetivo.

**Validación:** se añadieron pruebas, pero su resultado depende del workflow de CI del commit que incorpora estos cambios. No considerar cerrada la auditoría funcional hasta comprobar ese workflow y probar las interacciones con los distintos estados de objetivo.


### Diseño del catálogo de fragmentos de destino — revisión individual

- Los fragmentos son mejoras permanentes: una vez adquiridos, sus efectos permanecen durante el resto de la partida. La primera versión del catálogo comprende once fragmentos revisados individualmente y provisionalmente validados; podrá ampliarse en futuras versiones. No implementar fragmentos nuevos ni efectos no revisados y aprobados por el usuario.
- **Fragmento del Explorador (definición provisional validada):** evita exclusivamente la pérdida de 1 HP causada por una emboscada al entrar en una habitación sin revelar que contiene enemigos. No cancela otros efectos que pueda tener la emboscada, no evita el combate y no modifica su resolución.
- **Fragmento del Berserker (definición provisional validada):** concede +1 de ataque por cada 3 HP perdidos respecto a la salud máxima. Se aplica a todos los tipos de ataque: cuerpo a cuerpo, a distancia y mágico. Se calcula dinámicamente; solo cuentan grupos completos de 3 HP, sin redondeo hacia arriba ni contador acumulativo. Al recuperar HP, la bonificación puede disminuir.
- **Fragmento del Tejedor (definición provisional validada):** añade 1 relance a la cantidad disponible en cada turno y permite relanzar cualquier cantidad de dados disponibles, como un relance normal. Se acumula con cualquier otro efecto que conceda relances adicionales. Los relances no utilizados se pierden al terminar el turno; no se guardan ni acumulan para turnos posteriores.
- **Fragmento del Maestro de armas (definición provisional validada):** aumenta en 2 el límite máximo de la suma de los dos dados de cada arma equipada que tenga un límite numérico de suma establecido en su ficha. No modifica el límite individual de cada dado (máximo 6) ni afecta a las armas mágicas que no tienen un límite numérico de suma definido. Esta exclusión es una limitación deliberada del fragmento y un factor estratégico que puede condicionar la elección de equipo del jugador.
- **Fragmento del Caminante (definición provisional validada):** concede 1 punto de movimiento adicional al comienzo de cada turno. Se suma al movimiento acumulado como el punto adicional de un dado verde, puede gastarse en cualquier momento del turno y se pierde al terminarlo si no se utiliza. Es independiente de las restricciones de armadura aplicadas al punto adicional del dado verde. Si hay puntos de movimiento acumulados y disponibles, el jugador puede iniciar Moverse sin gastar un dado; se muestra la ventana habitual de confirmación, que informa de los puntos disponibles y pregunta si desea moverse. Al confirmar, el desplazamiento sigue las reglas normales.
- **Fragmento del Devorador (definición provisional validada):** cada vez que el jugador derrota a un enemigo obtiene 1 XP adicional, independientemente de la recompensa que seleccione. Se aplica a todos los enemigos, incluidos los futuros enemigos de élite y guardianes si se incorporan al juego. La ganancia es independiente de la recompensa elegida y se suma a cualquier XP que esta conceda. Cada derrota concede el XP, incluso si el mismo enemigo reaparece y vuelve a ser derrotado. El juego debe notificar expresamente al jugador la ganancia adicional de XP.
- **Fragmento del Herrero (definición provisional validada):** cuando el jugador recibe una recompensa de objeto, toma un objeto adicional de la pila de objetos nuevos para examinarlo. Este efecto se acumula con la habilidad racial Artesano del Enano: si posee ambos, toma tres objetos en total. En cualquier caso, puede elegir como máximo uno; descarta los objetos restantes, o todos si no elige ninguno. Si la pila de objetos nuevos está agotada, el efecto del fragmento queda inhabilitado para esa recompensa: no toma objetos del descarte ni altera las reglas de recuperación de objetos. Se comporta igual que la habilidad racial Artesano del Enano en esa situación.
- **Fragmento del Vampiro (definición provisional validada):** cada vez que el jugador derrota a un enemigo, recupera 1 HP sin superar su salud máxima. Si ya tiene la salud máxima, el efecto se omite y no produce recuperación ni requiere notificación. Si posteriormente pierde HP, el efecto vuelve a aplicarse con la siguiente derrota. Se activa por cada derrota, incluso cuando el enemigo ya había sido derrotado anteriormente y reaparece.
- **Fragmento del Inmortal (definición provisional validada):** se activa automáticamente cuando el jugador llega a 0 HP y debería morir, incluso durante la preparación del turno por activaciones enemigas. El jugador revive inmediatamente con 5 HP. Cada ataque enemigo se resuelve individualmente; al activarse el fragmento, se interrumpe la secuencia y se cancelan todos los ataques y contraataques que queden pendientes, evitando que el daño restante de esa misma secuencia vuelva a reducir al jugador a 0 HP. Solo puede activarse una vez por partida. Después de utilizarse queda desactivado, pero continúa ocupando su espacio de artefacto y no puede retirarse, sustituirse ni liberar ese espacio. Esta regla es una excepción expresa a la derrota inmediata habitual al llegar a 0 HP.
- **Fragmento del Tiempo (definición provisional validada):** amplía el track de destino completo hasta el turno 20 para el jugador que lo equipa, en lugar del límite habitual del turno 18. El turno 19 conserva el evento de generación que corresponde al track y el turno 20 conserva el evento de activación correspondiente; no son turnos gratuitos ni omiten las fases/eventos normales. El Juez sigue siendo una amenaza durante la extensión. Si el jugador lo derrota antes de terminar el turno 20, obtiene la victoria inmediatamente; si termina el turno 20 y el Juez continúa vivo, pierde la partida. La ampliación afecta al track completo de ese jugador, no solo a la condición final de derrota.
- **Fragmento de la Vida (definición provisional validada):** al equiparlo, aumenta la salud máxima del personaje en 4 HP y conserva exactamente la cantidad de HP perdidos antes de adquirirlo; no recupera HP adicionales. Por ejemplo, 12/12 pasa a 16/16, 12/8 pasa a 16/12 y 12/5 pasa a 16/9. Un personaje con 0 HP ya está derrotado y no puede adquirirlo.
- **Cierre provisional de la primera versión del catálogo:** los once fragmentos actuales han sido revisados individualmente y sus definiciones se consideran provisionalmente validadas. El catálogo podrá ampliarse en futuras versiones; no se deben inventar ni implementar nuevos efectos sin revisión y aprobación.
- **Sistema de adquisición de fragmentos (definición provisional validada):** al inicio de la partida, los fragmentos disponibles se mezclan en una pila principal, sin duplicados. Tras pagar 2 XP por una consulta, se muestran hasta tres opciones distintas, que permanecen fijas durante esa consulta. El jugador puede adquirir como máximo una pagando 3 XP adicionales. Los fragmentos mostrados que no se adquieren pasan al descarte, tanto si compra uno como si rechaza todos. Al agotarse la pila principal, se baraja el descarte para formar una nueva pila; los fragmentos adquiridos quedan fuera del suministro. Si hay menos de tres fragmentos disponibles, se muestran todos los restantes sin duplicados artificiales. El flujo de interfaz debe conservar la selección de opciones, la consulta de detalles, la compra de una sola opción y el rechazo de todas, con el coste de XP correspondiente.
- **Estado de implementación:** estas reglas quedan documentadas, pero el catálogo, la lógica de suministro/azar, la compra y la aplicación de los efectos todavía requieren implementación e integración. No marcar «Mirar al destino» como funcional por el mero hecho de haber cerrado el diseño.

---

## 7. Compatibilidad arquitectónica con las etapas posteriores

**Principio obligatorio:** completar una etapa no significa cerrar ni congelar la arquitectura del juego. La Etapa 6 debe dejar integrados sus sistemas actuales, pero estos deben seguir admitiendo las mecánicas, subsistemas, contenidos y flujos que se implementen en las etapas posteriores. No se autoriza una solución que haga pasar las pruebas actuales a costa de bloquear futuras integraciones.

### 7.1. Contratos estables entre subsistemas

- Los subsistemas se comunicarán mediante operaciones de dominio y acontecimientos/resultados explícitos; no dependerán de invocar directamente funciones internas de otro subsistema ni de manipular sus estructuras privadas.
- El coordinador de flujo será responsable de ordenar fases, resolver interrupciones y reanudar procesos. No absorberá reglas particulares de combate, objetivos, equipo, fragmentos o mazmorra.
- Las reglas de un subsistema consultarán el estado central y los catálogos canónicos. La interfaz presentará resultados y solicitará acciones, sin convertirse en intermediaria obligatoria para que una regla de dominio se ejecute.
- Los resultados de las acciones distinguirán éxito, rechazo, elección pendiente, resolución pendiente, interrupción y final de partida. No se representarán todos esos estados mediante un booleano genérico.
- Los acontecimientos emitidos por los subsistemas tendrán identidad y contexto suficientes para evitar duplicar recompensas, penalizaciones, activaciones o registros al reanudar una resolución.

### 7.2. Extensión sin reescritura

- Los catálogos admitirán nuevos tipos de contenido mediante datos y capacidades explícitas, sin exigir ramas especiales dispersas por la interfaz o por el coordinador.
- Los efectos de equipo, raza, fragmentos, enemigos, objetivos y futuras mecánicas se aplicarán mediante puntos de extensión definidos y tipados. No se introducirán condicionales globales por nombre de objeto para conectar cada nueva incorporación.
- Las reglas temporales indicarán su ámbito y duración: acción, combate, turno, etapa, track o partida. La expiración y la persistencia no se inferirán desde la pantalla que esté abierta.
- Las interrupciones críticas —derrota, victoria y efectos que cancelen una secuencia— deberán poder detener y dejar en estado coherente cualquier proceso que esté pendiente, incluso si ese proceso procede de un subsistema incorporado en una etapa posterior.
- El sistema de estado deberá poder representar nuevas entidades, elecciones y resoluciones pendientes sin reutilizar campos que tengan otro significado ni perder información al guardar/restaurar una partida.

### 7.3. Preparación del ciclo para futuras mecánicas

- El ciclo de turno no se codificará como una cadena cerrada de llamadas específicas a los subsistemas actualmente implementados. Debe procesar pasos de preparación y acontecimientos ordenados, con condiciones explícitas de ejecución, resolución y bloqueo.
- Cada paso deberá poder declarar si requiere decisión del jugador, si puede interrumpir el flujo, si se repite al volver a una posición del track y qué parte de su resultado persiste.
- Las futuras etapas podrán registrar nuevas operaciones de preparación, acciones, efectos o resoluciones en los puntos de extensión correspondientes, sin sustituir el coordinador ni duplicar el ciclo de turno.
- Revertir el destino, los eventos repetibles, los objetivos ya comprobados y la convocatoria única del Juez son casos de prueba obligatorios para verificar que el mecanismo de extensión no confunde repetición de eventos con repetición de consecuencias persistentes.
- No se asumirá que todos los turnos futuros tienen exactamente las mismas fases o que toda acción futura consume dados. Los contratos deben permitir variaciones reglamentarias sin debilitar las validaciones actuales.

### 7.4. Pruebas de compatibilidad y regresión

Antes de considerar terminada la Etapa 6, además de las pruebas funcionales propias de sus sistemas, se comprobará que:
- Un subsistema puede emitir un resultado pendiente y el coordinador espera su resolución antes de continuar.
- Una interrupción crítica detiene los pasos restantes y no deja costes, recompensas ni acciones parcialmente aplicados.
- Un acontecimiento repetible puede ejecutarse otra vez sin repetir consecuencias que el reglamento define como persistentes o únicas.
- Añadir una definición de catálogo compatible no requiere modificar la interfaz ni el coordinador para reconocer su nombre.
- Los efectos simultáneos de distintas fuentes se acumulan o excluyen conforme a sus reglas, sin que el orden de renderizado cambie el resultado.
- El estado y el historial permiten explicar qué subsistema produjo cada cambio y reanudar una resolución pendiente sin repetirla.
- Las pruebas existentes de Etapas 0–5 siguen pasando después de integrar el ciclo completo y los fragmentos.

Las etapas posteriores deberán añadir sus propios criterios de integración y regresión al incorporar nuevos sistemas. La aprobación de la Etapa 6 no sustituye esas validaciones ni declara finalizado el producto.

### 7.5. Regla de salida de Etapa 6 y transición a Etapa 7

La Etapa 7 no comenzará hasta que todos los pendientes funcionales y de integración de la Etapa 6 estén resueltos, las pruebas automatizadas pertinentes pasen y se haya validado el ciclo de juego de extremo a extremo. A la vez, el cierre de Etapa 6 deberá incluir una revisión arquitectónica que confirme que los contratos anteriores permiten incorporar los subsistemas previstos para las etapas siguientes.

Si una futura etapa descubre que una decisión tomada en Etapa 6 impide una integración necesaria, se deberá corregir la arquitectura responsable antes de continuar; no se considerará aceptable rodear el problema con parches aislados.


## 12. Sincronización documental, auditoría y pendientes verificables — 2027-01-01

### 12.1. Fuente normativa y control de versiones

- El Reglamento Maestro Provisional 2.2 (`docs/REGLAMENTO_MAESTRO_PROVISIONAL.md`) es la única fuente normativa disponible en este repositorio. Este plan 2.2 define secuencia, arquitectura, pruebas y estado de implementación; no puede reinterpretar ni sustituir reglas del Reglamento.
- Cada documento debe conservar su propio contenido y versión, pero sus copias respectivas deben estar sincronizadas entre ramas cuando se proponga su integración en `main`. No se deben mantener versiones divergentes del mismo documento.
- La sincronización documental no implica fusionar ramas ni declarar aprobada la implementación. La integración a `main` requiere revisión del PR.
- El estado de una regla (confirmada, provisionalmente validada o pendiente) y el estado de su implementación (no iniciada, parcial, implementada, probada) deben documentarse por separado.

### 12.2. Ajustes visuales y de interacción obligatorios

Los siguientes elementos son criterios de aceptación de Etapa 7. No se consideran implementados por estar descritos aquí:

1. Contraste legible para textos secundarios, opciones, controles y estados seleccionados, en todos los temas.
2. Recompensa del Artesano: comparación lado a lado del objeto nuevo y el equipado en la ranura correspondiente, propiedades completas y diferencias correctas; equipar/descartar solo tras elección explícita.
3. Objetivos: recuperar la descripción narrativa aprobada, jerarquizar progreso/plazo/estado y corregir saltos de línea literales.
4. Mazmorra: mantener el tablero como espacio central; abrir una ventana contextual solo al consultar una habitación revelada; no mantener visor, tarjeta de sala actual ni controles permanentes por casilla.
5. La habitación ocupada muestra sus interacciones; otras habitaciones reveladas son de consulta y no permiten actuar desde ellas. La selección de un destino conectado solo lo fija: no mueve al personaje ni revela una habitación oculta antes de confirmar el movimiento. La orientación ya está asignada por el generador.
6. Las habitaciones ocultas se muestran oscuras y sin información que revele identidad o contenido. El fondo puede ser sólido o degradado; se permite un símbolo genérico de puerta idéntico en todas las caras ocultas, siempre que no distinga su contenido. La cara solo aparece al revelar la habitación tras confirmar el movimiento; no existe vista previa provisional de la cara ni cancelación de orientación.
7. Las habitaciones reveladas usan plantilla común, colores por tipo/estado y degradado radial claro en el centro y oscuro en los bordes, estilo plano sin texturas. Tamaño uniforme y desplazamiento horizontal y vertical en móvil; controles fuera del área desplazable.
8. La rotación de la vista del mapa es independiente de la orientación lógica de las habitaciones; conexiones, coordenadas y rutas deben permanecer invariantes. El generador asigna la orientación lógica al crear la mazmorra y solo puede girar cada habitación en incrementos de 90°, sin alterar sus entradas originales.
9. Transición de combinación a mazmorra controlada por el estado del flujo; no basta con ocultar botones para impedir volver a una fase consumida.
10. Acción visible para copiar el registro completo de eventos cronológicos.
11. Selección de enemigos sincronizada por identidad de instancia entre mapa, listado y detalle. Tocar un peón abre combate si el enemigo es un objetivo legal según equipo, alcance y línea de visión; si no lo es, solo lo localiza y muestra su identidad. Los objetivos legales se resaltan visualmente durante la fase de acciones.
12. Ventanas contextuales accesibles: cierre explícito, clic exterior y Escape; foco devuelto al elemento que abrió la ventana.
13. Navegación flotante accesible en móvil y escritorio, sin tapar controles, con foco y cierre coherentes.


**Trazabilidad de la auditoría visual histórica:** los criterios de la revisión transversal registrada en los commits `64d8928cdba9173c55a2ab9a44896fb6d1e7ee09` y `7520f2c2c1550a80af29a35fdb1b177f49aa198a` se reconciliaron con esta sección 12.2 y con las matrices de regresión/criterios de salida de Etapa 7. Se conserva la procedencia histórica sin duplicar la especificación en una sección paralela; el Reglamento Maestro vigente prevalece ante cualquier discrepancia.

### 12.3. Estado de pruebas y consistencia

- El workflow Playwright #829, ejecutado sobre el commit `90d57857bf5976ed8800b43d10721821e80ce536`, terminó con **257 pruebas aprobadas, 0 fallidas y 0 inestables**. Ese resultado valida exclusivamente ese commit.
- La CI #836, anterior a los ajustes más recientes, terminó con **235 pruebas aprobadas y 22 fallidas**. La preparación, instalación de dependencias, Chromium y comprobación de sintaxis finalizaron correctamente. Los fallos se distribuyeron entre etapas 3–6 y algunos escenarios de interfaz tuvieron timeouts.
- La auditoría de #836 identificó problemas de sincronización entre pruebas y la interacción contextual real: varias pruebas buscaban controles de habitación sin abrir antes su contexto, abrían el contexto antes de mostrar la vista correspondiente o dejaban el diálogo superpuesto. También había selectores ambiguos y expectativas visuales demasiado rígidas.
- En Stage 7 se detectó una expectativa de anchura incorrecta: el test exigía más de 985 px aunque el tablero está diseñado para conservar una anchura aproximada de 560–720 px y desplazarse en pantallas estrechas. **No se debe ampliar el tablero para satisfacer esa expectativa.**
- Se corrigieron las pruebas afectadas para seguir el flujo real de apertura de vistas y contextos, usar selectores más precisos y comprobar propiedades visuales sin depender de un RGB rígido. También se añadió una comprobación de desplazamiento horizontal y vertical en móvil.
- Estos ajustes quedaron agrupados en el commit `21c67a2487c37bf95d7a5f2bb089df03353a816d` (`Align dungeon UI tests with contextual room interactions`), en la rama `work/stage-0-foundation`.
- La CI #840 para ese commit terminó **cancelada**. La ejecución #842 (SHA `8b42e5fedef436a7b120304e0f81ef8733aebd87`) terminó con 257 pruebas aprobadas y un fallo en la expectativa de apertura contextual de Buscar. La corrección de esa expectativa quedó en el commit `96a88cefb67b43b41ad959c00bafd82a14a8275a`.
- La CI #843, correspondiente exactamente a `96a88cefb67b43b41ad959c00bafd82a14a8275a`, terminó **correctamente: 258 pruebas aprobadas, 0 fallidas**. [Workflow #843](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53184587305). Este resultado valida solo ese SHA; no cubre cambios posteriores.
- La CI #844 (`cdd52deec4007b042c1b70174d7876ba6ca6c555`) falló por una precondición ausente en el test de Buscar: no preparaba una pieza en el descarte. No se modificó la regla ni la implementación; se corrigió el escenario de prueba.
- La CI #845, correspondiente exactamente a `2cc9c841cca327a4c00ef84c758dd8188e458013`, terminó con conclusión **success**: **262 pruebas aprobadas, 0 fallos definitivos y 1 prueba inestable (*flaky*)**. La prueba inestable fue `the player token animates from its old room only after a confirmed move` (`tests/stage3-dungeon-generation.spec.js:871`): el primer intento encontró el peón oculto en el DOM; el reintento pasó. El fallo no está explicado todavía y no debe considerarse resuelto por el estado verde. [Workflow #845](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53187723564).
- La CI #846, correspondiente exactamente a `bdd8476a3fe9ba8f496f58b7e5f390f5a6d36d44`, terminó con conclusión **success**: **263 pruebas aprobadas, 0 fallidas y 0 inestables**. La comprobación de sintaxis JavaScript y el job Chromium finalizaron correctamente. Este resultado valida únicamente ese SHA y no demuestra por sí solo que la intermitencia de animación de #845 esté corregida. [Workflow #846](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53189540346).
- La CI #847, correspondiente exactamente a `4546e6d6616e2b1bc58e38fa32cd530c9efe012b`, terminó con conclusión **failure**: **265 pruebas aprobadas y 1 fallida**. La falla fue la prueba nueva de foco al cerrar el contexto de habitación: el clic no había enfocado la casilla antes de abrir la ventana, por lo que el retorno de foco no tenía un destino válido. La corrección de foco explícito se incorpora en el bloque siguiente. La prueba de animación del peón pasó sin reintentos en esta ejecución. [Workflow #847](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53192197749).
- La CI #848, correspondiente exactamente a `ab8eb4914401ba5a04ab564544004cc36417bd3d`, terminó con conclusión **failure** antes de ejecutar las pruebas de navegador: el chequeo de sintaxis detectó una declaración duplicada de `description` en `renderObjectivesTab`. La suite Chromium no llegó a ejecutarse. Se renombró la variable local y se corrigieron dos pruebas que llamaban directamente a funciones de interfaz no expuestas por `FateweaverDev`. [Workflow #848](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53194574987).
- La CI #849, correspondiente exactamente a `1d46d3c1517eb23e0f9413a9bcd29f4c59f1102e`, terminó con conclusión **failure**: **267 pruebas aprobadas y 3 fallidas**. Una prueba de Etapa 3 conservaba la expectativa antigua de que el dado verde no recibía el bonus; otra detectó que el manejador global de Escape enfocaba el botón del menú incluso cuando el menú ya estaba cerrado, anulando la devolución de foco del contexto; la tercera exigía que el gradiente radial declarase explícitamente `50% 50%`, aunque CSS centra por defecto `radial-gradient(circle,...)`. Se actualizan la expectativa, el manejo de Escape y la aserción visual. Además, se hace visible el destino seleccionado mediante contorno, sin reintroducir sombras o texturas. [Workflow #849](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53195016835).
- La CI #850, correspondiente exactamente a `790ba263a0f53645158b6b63433d358e459962d6`, terminó con conclusión **failure** antes de ejecutar las pruebas de navegador: la nueva aserción de gradiente contenía una expresión regular con escape duplicado (`Invalid regular expression: Unterminated group`). Se sustituyó por una comprobación literal de cadenas para aceptar tanto el centro explícito como el centro predeterminado de CSS. [Workflow #850](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53196243679).
- La CI #851, correspondiente exactamente a `def5bbb7d69e312daf87cb8f37beb36aed819ae5`, terminó con conclusión **success**: **270 pruebas aprobadas, 0 fallidas y 0 inestables**. La validación de sintaxis y el job Chromium finalizaron correctamente. La prueba de animación del peón (`tests/stage3-dungeon-generation.spec.js:871`) también pasó sin reintento. [Workflow #851](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53196440430).
- La cobertura defensiva de Buscar quedó añadida en el commit `cdd52deec4007b042c1b70174d7876ba6ca6c555`; el test de Cámara de Recuperación fue corregido después para preparar un descarte recuperable y un dado disponible. La CI #845 incluye esa cobertura y terminó con éxito.
- La validación automatizada no sustituye la inspección manual de legibilidad, tamaños táctiles, navegación, foco, orientación y ausencia de interacciones remotas ilegales en móvil y escritorio.

### 12.4. Estado real de integración de Etapa 6

La lista histórica de bloqueos de Etapa 6 se actualiza con el estado de implementación conocido a 2027-01-01. «Implementado en dominio» no significa «integrado y validado de extremo a extremo».

1. **Ciclo de turnos:** primera integración implementada. `TurnFlow.advance()` se invoca desde el cierre real, resuelve objetivos en los límites 6/12, avanza el track y prepara el siguiente turno. `TurnFlow.prepare()` procesa pasos ordenados y registra los ya ejecutados. Falta confirmar la integración completa mediante CI y recorrido integral.
2. **Objetivos 1–4:** sus definiciones y operaciones de dominio están implementadas, incluida la resolución y limpieza del progreso operativo. Objetivos 3 y 4 están conectados al cierre de etapa y aplican penalización por fracaso. Debe verificarse que todos los flujos de interfaz, mensajes, recompensas y estados persistentes coincidan con el Reglamento.
3. **Eventos de track y bloqueo de tirada:** existe orquestación inicial de preparación y bloqueo ante resoluciones/interrupciones pendientes. Falta verificar la secuencia completa y todos los caminos de interrupción en la CI y en la partida integral.
4. **Enemigos normales:** existen operaciones de generación y activación conectadas a la preparación. Falta validar que las interrupciones de combate siempre se resuelvan antes de habilitar la tirada, incluidos los casos límite.
5. **Met Atron:** la definición extensible, instancia única, convocatoria en turno 13, activación desde turno 14, penalizaciones permanentes por objetivos fallidos, combate y condiciones de victoria/derrota están implementados en la rama. El Fragmento del Tiempo amplía el límite al turno 20 y conserva los eventos de los turnos 19/20. Sigue pendiente la revisión visual de su tarjeta y la validación integral de los finales.
6. **Revertir el destino:** la auditoría estática encontró que la preparación reutilizada por la interacción de retroceso podía volver a activar a Met Atron en el mismo turno real, y que la convocatoria dependía del marcador visible en lugar del contador real. La corrección de código y la cobertura específica se incorporan en el bloque actual; queda pendiente validarlas en CI y en el recorrido integral.
7. **Partida integral:** sigue pendiente una prueba reproducible de 18 turnos y tres etapas, incluyendo la extensión del Fragmento del Tiempo cuando corresponda. La CI #846 valida regresión automatizada, pero no sustituye ese recorrido ni la revisión visual. La auditoría ha confirmado la correspondencia del motor canónico de mazmorra con las reglas de generación, espiral, orientación y conexiones; la revisión de track, objetivos, enemigos, combate e interfaz continúa abierta.
8. **Animación del peón:** la prueba inestable de CI #845 requiere diagnóstico específico antes de cerrar la revisión de Etapa 7. No se debe alterar el comportamiento de animación ni debilitar la prueba sin identificar primero si el ocultamiento procede de la implementación, de la transición de vistas o de la sincronización del test.

Por tanto, los puntos 1–5 ya no deben describirse como sistemas completamente ausentes: tienen implementación parcial o de dominio. Sus criterios de cierre siguen abiertos hasta validar integración, interfaz y comportamiento de extremo a extremo.

### 12.5. Secuencia de trabajo inmediata

El orden de trabajo para retomar el proyecto es obligatorio:

1. **Verificar el estado del workflow asociado al SHA actual antes de cada commit.** La CI #851 está completada con éxito en `def5bbb7d69e312daf87cb8f37beb36aed819ae5`: 270 aprobadas, 0 fallidas y 0 inestables. No hay una ejecución activa asociada a ese SHA.
2. **Mantener la corrección de Buscar cerrada provisionalmente.** La implementación defensiva y sus precondiciones de prueba ya están cubiertas por CI #845. No reabrir esta mecánica sin un hallazgo normativo o funcional concreto.
3. **Completar la auditoría estática conjunta de Etapas 6 y 7 para el bloque que se vaya a corregir antes de lanzar cada ronda de pruebas.** Trazar las reglas afectadas hacia dominio, interfaz y pruebas; clasificar cada una como cumple, parcial, pendiente, contradictoria o sin cobertura. No cambiar reglas para acomodar tests.
4. **Mantener bajo observación la prueba inestable del peón** (`tests/stage3-dungeon-generation.spec.js:871`). La CI #851 pasó sin reintentos. La intermitencia observada en #845 no se reprodujo en #846, #847 ni #851; aun así, no se ha identificado una causa raíz. No quitar la aserción ni cambiar la animación sin evidencia.
5. **Completar la revisión de Etapas 6 y 7**, especialmente el flujo de preparación/interrupciones, los objetivos 1–4, Revertir el destino, los finales de partida, la interfaz contextual y la accesibilidad móvil/escritorio.
6. **Actualizar este plan con la matriz de trazabilidad y los defectos concretos** una vez terminada la auditoría estática. Agrupar las correcciones técnicas y documentales en un commit coherente; no crear commits parciales que disparen CI innecesarias.
7. **Cuando la auditoría y las correcciones estén listas**, ejecutar una sola ronda de validación agrupada: pruebas por etapa, regresión completa y recorrido integral reproducible de 18 turnos/tres etapas, incluyendo el Fragmento del Tiempo. Registrar SHA y resultados reales.
8. **Pasar a Etapa 8** solo cuando los criterios de salida de Etapas 6 y 7 estén satisfechos. La CI #851 valida el bloque actual, pero no sustituye la partida integral reproducible, la inspección visual manual ni la resolución de ambigüedades normativas pendientes. La CI verde por sí sola no cierra Etapa 7. No fusionar PR #1 ni modificar `main` sin autorización explícita.

### 12.6. Límites de alcance durante la estabilización

- No incorporar nuevos Jueces, objetivos, enemigos de élite/guardianes ni ampliaciones de catálogo mientras existan fallos de integración o criterios de salida pendientes.
- No alterar reglas confirmadas o provisionalmente validadas para simplificar código, acomodar pruebas o acelerar el cierre. Ante contradicción, prevalece el Reglamento Maestro Provisional.
- No declarar terminada una funcionalidad por tener funciones de dominio o pruebas unitarias: deben existir las conexiones reales de flujo e interfaz y comprobarse sus resultados.
- No iniciar una nueva ronda de pruebas mientras exista un workflow activo. La revisión estática de código y documentación puede continuar.
- Mantener el trabajo en `work/stage-0-foundation`; `main` permanece intacta y PR #1 no se fusiona sin autorización expresa.

### 12.7. Criterios para reanudar y cerrar

- Primero se aísla el primer error de la suite y se consigue que los bloques iniciales arranquen de forma reproducible.
- Después se ejecutan por separado los tests de cada etapa y se registra el resultado real con su commit.
- Los cambios de reglas requieren actualización del Reglamento y aprobación explícita; los cambios técnicos se documentan en este plan.
- No se cierra Etapa 6 hasta pasar la integración completa y la regresión de Etapas 0–5.
- Etapa 7 no se da por terminada hasta validar visual y funcionalmente los trece criterios de 12.2 en escritorio y móvil.
- No se fusiona PR ni se modifica `main` directamente sin autorización explícita.


### 12.8. Hallazgos de auditoría conjunta y correcciones incorporadas

La revisión de Etapas 6 y 7 se realiza como una sola integración porque la preparación del turno, el track visible, los objetivos y la interfaz contextual comparten estado.

1. **Separación entre turno real y marcador visible:** el Reglamento mantiene el contador real de turnos independiente del marcador que puede retroceder. La implementación ya conservaba ambos valores, pero la preparación del track y la convocatoria/activación del Juez consultaban el marcador en algunos caminos.
2. **Convocatoria de Met Atron:** se ajusta para producirse en el turno real 13 después de resolver el Objetivo II, incluso si el marcador visible fue retrocedido. La primera activación corresponde al turno real siguiente. La convocatoria permanece única.
3. **Revertir el destino:** se separa la repetición del evento del marcador de la activación ordinaria del Juez. Al volver a un espacio con evento se repite la generación, activación de enemigos normales o fortalecimiento que corresponda, sin volver a activar al Juez en el mismo turno real ni generar una segunda copia.
4. **Fortalecimientos:** la consulta del estado del track informa el nivel activo derivado del marcador actual, coherente con `normalEnemyBonus`.
5. **Destino provisional de movimiento:** cancelar borra el destino pendiente. «Mi ubicación» cancela esa referencia provisional, cierra el contexto y vuelve a la habitación ocupada. La ruta de error de colocación también restaura la selección a la posición real.
6. **Accesibilidad contextual:** se añade cobertura para Escape y devolución del foco al elemento que abrió el contexto de habitación.
7. **Pruebas:** se sustituyen las expectativas que permitían una segunda activación del Juez por pruebas que distinguen turno real y marcador, y se añaden regresiones para cancelar/abandonar una colocación provisional. Se ejecutarán junto con la suite completa cuando termine este bloque de ajustes.
8. **Límites y pendientes:** no se amplía el catálogo de objetivos 5–10 ni el de Jueces; siguen pendientes de diseño conforme al Reglamento. La partida integral de 18–20 turnos, la revisión visual final y el diagnóstico de la intermitencia de animación del peón siguen abiertos.


### 12.9. Hallazgos adicionales de la auditoría conjunta

1. **El camino de los hilos:** el Reglamento concede +1 punto a cualquier dado usado para moverse. El dado verde conserva su movimiento base adicional, salvo reducción por armadura. La implementación y el test anterior limitaban el efecto a rojo/azul; se corrigen motor canónico, motor embebido, explicación de interfaz y expectativas.
2. **Los ecos del destino:** el conjunto de dados elegibles se capturaba buscando estado `available` inmediatamente después de la tirada inicial, cuando los dados recién lanzados están en `unassigned`. La lista quedaba vacía y la recompensa no podía reactivar dados agotados. Se captura el conjunto realmente lanzado, se preservan dados agotados antes de la tirada y se centraliza la reactivación de los agotados elegibles.
3. **Fragmento del Tiempo:** la extensión visual a 20 turnos dependía de `activeTrack.timeExtended`, que solo se activaba al cerrar un turno. Se activa al adquirir el fragmento y la interfaz deriva el estado también del fragmento equipado; la descripción de la pestaña Objetivos se vuelve dinámica.
4. **Camino de los hilos en la ficha:** la ficha consultaba `activeTurn.journeyMovementBonus` en lugar de `activeTurn.character.journeyMovementBonus`, ocultando la bonificación. Se corrige el origen del estado y la nota de movimiento refleja 3 puntos verdes o 2 con armadura reductora.
5. **Consulta de habitaciones conectadas:** la primera pulsación fija el destino; una segunda pulsación sobre ese mismo destino abre la consulta informativa sin mover al personaje. Se conserva la selección para poder confirmar el movimiento después de cerrar la consulta.
6. **Accesibilidad:** la casilla que abre el contexto recibe foco explícito antes de abrirlo; las rutas de «Mi ubicación» y cancelación devuelven el foco a la habitación actual.
7. **Estilo del tablero:** se eliminan capas CSS heredadas de texturas/rejillas y sombreado interior. Se conservan degradados radiales planos centrados, con centro luminoso y bordes oscuros.
8. **Cobertura:** se añadieron pruebas para reactivación selectiva de dados, extensión temprana del track, movimiento verde, consulta remota, foco y estilo plano. La CI #851 las ejecutó junto con la regresión completa: 270 aprobadas, 0 fallidas y 0 inestables.


### 12.10. Correcciones de integración después de CI #848

1. Se corrige la colisión de nombre local en `renderObjectivesTab` que impedía analizar el JavaScript.
2. Las pruebas de interfaz utilizan `FateweaverDev.show("character")` y `show("objectives")`, que sí forman parte de la API pública de pruebas, en lugar de invocar funciones internas no expuestas.
3. Se refuerza el caso de los ecos para incluir un dado agotado antes de la tirada inicial y comprobar que permanece excluido de la reactivación.
4. Se mantiene la regla de no modificar el Reglamento para adaptar expectativas de pruebas. La CI #851 validó conjuntamente los cambios de movimiento, dados elegibles, extensión del track, accesibilidad y estilo del tablero: 270 pruebas aprobadas.


### 12.11. Hallazgos de arquitectura pendientes de decisión

1. **Extensibilidad de Jueces:** el catálogo y el motor ya consumen estadísticas y perfiles de activación/contraataque desde la definición de cada Juez. Sin embargo, los campos `skills` y `abilities` todavía son datos sin ejecutor asociado. Met Atron no necesita habilidades especiales, pero antes de incorporar el siguiente Juez habrá que definir e integrar un registro de manejadores de habilidades, sin inventar efectos para el catálogo actual.
2. **Artesano del Enano y Fragmento del Herrero — resuelto:** el usuario confirmó que la opción adicional de Artesano solo existe cuando la habilidad se activa al confirmar las combinaciones de ese turno. El motor registra `racialEffects.artisanActivated` en `Dice.finishCombinations`; la recompensa de enemigo solo suma la opción racial si esa marca está activa. La recompensa propia de Artesano también exige la marca. El estado se reinicia al crear cada turno. La cobertura diferencia Enano sin activación (Herrero: dos opciones) de Artesano activado + Herrero (tres opciones), y verifica la activación al confirmar dos combinaciones.


### 12.12. Ajuste de la aserción visual

La prueba de gradientes no debe depender de una expresión regular para reconocer el centro predeterminado de CSS. Se comprueba por cadenas literales que el fondo usa un gradiente radial centrado y que no contiene capas repetitivas ni sombreado interior. La aserción quedó validada en CI #851; no fue necesario alterar el estilo.


### 12.13. Estado tras CI #851

- El bloque conjunto de correcciones de Etapas 6 y 7 está validado en el SHA `def5bbb7d69e312daf87cb8f37beb36aed819ae5`: 270 pruebas aprobadas, 0 fallidas y 0 inestables.
- La CI confirma las regresiones añadidas para Revertir el destino y el calendario real de Met Atron, la bonificación de movimiento verde, la reactivación selectiva de dados, la extensión temprana del Fragmento del Tiempo, la consulta de habitaciones conectadas, la devolución del foco, el contorno del destino y el estilo radial plano.
- **Etapa 6 no está cerrada:** queda pendiente la partida integral reproducible de 18–20 turnos y tres etapas y la auditoría final de finales de partida. La condición normativa de Artesano del Enano quedó resuelta por el usuario; falta completar la validación automatizada y funcional de todas las rutas de recompensa.
- **Etapa 7 no está cerrada:** queda pendiente la inspección visual manual en móvil/escritorio, la revisión final de accesibilidad/tamaños táctiles y la confirmación del comportamiento del tablero durante la partida integral.
- El sistema de Jueces es extensible para estadísticas y perfiles de activación/contraataque, pero el registro ejecutable de habilidades únicas sigue pendiente antes de incorporar un Juez futuro con habilidades propias.
- La prueba de animación del peón pasó sin reintento en #851; se conserva como observación histórica, sin modificar su aserción.


- La CI #852, correspondiente al SHA `fca87cb71bf728922a18508192c11135341b1e53`, terminó con conclusión **failure**: **269 pruebas aprobadas, 1 fallo reproducible y 2 pruebas inestables**. El fallo reproducible confirmó que la recompensa de enemigo aún concedía la opción racial adicional por ser Enano, sin consultar `artisanActivated`; las pruebas inestables de movimiento y recompensa de Artesano pasaron al reintentar. La sintaxis JavaScript y el resto de la suite finalizaron correctamente. [Workflow #852](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53199860781).
- La corrección de `resolveEnemyReward` quedó incorporada en el commit `0c8e2b340b348e644b0a94f3740ff84208cd231d`: la opción racial adicional consulta `activeTurn.racialEffects.artisanActivated`, no `raceId`. La cobertura correspondiente pasó en CI #853.
- La confirmación de combinaciones muestra que Artesano está activado durante ese turno, incluso si la pila de objetos está agotada y no existe una recompensa racial inmediata; la marca también puede afectar una recompensa de enemigo posterior. La prueba visual anterior no seleccionaba realmente las dos combinaciones, por lo que se corrigió su precondición para validar la regla real.

### 12.14. Corrección de Artesano del Enano

- La marca `artisanActivated` es estado temporal del turno, se inicializa en falso y solo se establece al confirmar al menos dos combinaciones con el Enano.
- Tanto la recompensa racial propia como las recompensas de enemigo consultan esa marca, no la raza por sí sola, para añadir la opción adicional de Artesano.
- La acumulación con Fragmento del Herrero conserva el máximo de tres objetos examinados cuando Artesano está activo y el máximo de dos cuando solo está activo Herrero.
- La cobertura debe comprobar activación real desde combinaciones confirmadas, Enano sin activación y combinación Artesano + Herrero en recompensas propias y de enemigo. El aviso de turno comunica la activación aunque no haya objetos disponibles.
- Esta regla fue confirmada por el usuario y añadida al Reglamento Maestro Provisional; no es una interpretación nueva del implementador.


### 12.15. Diagnóstico y correcciones tras CI #853

- La CI #853, ejecutada sobre el SHA `0c8e2b340b348e644b0a94f3740ff84208cd231d`, terminó con **failure**: **271 pruebas aprobadas, 1 fallo y 1 prueba inestable**. La comprobación de sintaxis JavaScript, instalación y Chromium finalizaron correctamente. [Workflow #853](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53200711083).
- El fallo de `Confirming combinations shows that Dwarf Artisan is active for the turn` procedía de una precondición incompleta: la prueba asignaba valores a los dados, pero no seleccionaba las dos combinaciones. El motor, correctamente, no activaba Artesano sin combinaciones confirmadas. Se corrige la prueba seleccionando dos parejas válidas antes de confirmar; no se modifica la regla ni el motor.
- La prueba de copia del registro leía la etiqueta inmediatamente después de iniciar una operación asíncrona de portapapeles, lo que produjo una carrera y pasó al reintentar. Se hace determinista simulando `navigator.clipboard.writeText`, esperando la confirmación visible y comprobando el texto enviado.
- La interfaz de copia se ajusta para que el botón realmente pulsado —incluido el acceso rápido— muestre su propio estado de confirmación y recupere su etiqueta original. Si el portapapeles no está disponible, el panel del registro se abre para mostrar el área de texto seleccionable.
- Estas correcciones quedan pendientes de validación conjunta en la siguiente ejecución Playwright. No se consideran aprobadas hasta inspeccionar sus resultados y logs.


### 12.16. Corrección de sintaxis tras CI #854

- La CI #854, ejecutada sobre el SHA `727a00cd2eee21a22bfb2c328433d84b9b5a0db6`, terminó con **failure antes de iniciar Playwright**. La validación estática del JavaScript detectó `Identifier 'button' has already been declared` dentro de `copyCompleteEventLog`; la suite de navegador quedó omitida, por lo que esta ejecución no aporta resultados nuevos de pruebas funcionales. [Workflow #854](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53202351886).
- La causa fue una redeclaración local: la función ya recibe el botón pulsado como parámetro, pero volvía a declarar `button` al construir el texto del registro. Se elimina únicamente esa segunda declaración y se conserva el parámetro, de modo que el feedback siga apareciendo en el botón normal o en el acceso rápido que originó la acción.
- No se modifican el motor, las reglas, el Reglamento Maestro ni las pruebas. La corrección queda pendiente de validación en la siguiente CI; no se considera validada hasta inspeccionar sus logs y resultados.


### 12.17. Consolidación de interfaz y flujos contextuales

- La navegación interna de la mazmorra se distingue de la navegación global por silueta, etiqueta y separación; la navegación global y los controles de rotación/centrado del mapa se conservan.
- El registro de partida se consulta desde Configuración, sin botón independiente en la cabecera. El tema activo se muestra junto al acceso a Configuración y los cinco temas siguen disponibles. El botón de copia completa permanece dentro del panel del Registro.
- Los dados inactivos se oscurecen y muestran una cruz en la tirada y la barra de estado; los agotados permanecen oscurecidos sin cruz. Los colores de Fuerza, Destreza e Intelecto no dependen del tema.
- La cruz del dado inactivo se renderiza como un elemento hijo explícito de la carta, evitando depender exclusivamente de pseudo-elementos CSS en controles `button`.
- Si existe un destino provisional, se bloquea la consulta de otras habitaciones hasta confirmar o cancelar. Las interacciones solo se presentan desde la habitación actual; al cancelar, la selección vuelve al jugador y se restaura el foco.
- Los selectores de dados para movimiento, interacciones, recompensas de objetivo y trampas usan controles visuales con valor, color y atributo. Los selectores de piezas/ranuras que no representan dados permanecen nativos cuando su formato textual es suficiente.
- Las habitaciones ocultas ofrecen Moverse o Previsión. La selección de dado de movimiento es visual y el dado no se gasta hasta confirmar el movimiento; cancelar limpia el destino provisional. Mientras exista un destino pendiente, se bloquea la selección de otras habitaciones. No se presenta nombre, tipo ni salidas antes de revelar. La orientación ya está asignada por el generador. Previsión exige un dado azul legal y revela sin entrar.
- La habitación ocupada dispone de un acceso contextual a sus interacciones dentro de su casilla. Las acciones detalladas siguen en la ventana contextual; los enemigos continúan seleccionables desde su habitación cuando el objetivo es legal.
- La presentación de trampas identifica la habitación y el requisito de activación; los resultados automáticos muestran explícitamente la causa y la consecuencia sin cambiar el momento de resolución.
- El panel de resolución de trampas se expone como diálogo modal accesible, con título y descripción asociados, foco inicial y ciclo de tabulación; Escape no permite omitir una resolución obligatoria. El foco se restablece cuando cambia el contenido del diálogo.
- Las superficies de paneles, diálogos contextuales, orientación, tarjetas de enemigos y textos auxiliares utilizan variables de los cinco temas en lugar de conservar acentos azules fijos. Los colores semánticos de dados y tokens de enemigos se mantienen independientes de la paleta.
- Los colores de borde de habitaciones se derivan de variables por tema para evitar excepciones cromáticas fijas.
- La sección 2.8 del Reglamento Maestro Provisional se actualiza para reflejar la nueva ubicación de acceso al Registro de partida. No cambia su contenido ni su fuente de datos.
- Las pruebas de interfaz se alinean con los controles visuales, el diálogo Moverse/Previsión, las ventanas contextuales y la selección visual de dados; se conservan las comprobaciones de dominio y costes.
- La ronda general Playwright queda pendiente. Antes de ejecutarla se realizará revisión estática final de los flujos y de las regresiones, sin lanzar pruebas intermedias.


### 12.18. Diagnóstico y correcciones tras CI #945 — 2027-01-02

- La ejecución [Playwright #945](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53243478650), sobre el commit `acba5fdbc78de0dca1fe575bb9dd32e936374853`, terminó con **275 pruebas aprobadas, 4 fallidas y 1 inestable**. No fue cancelada. La prueba inestable de animación del peón pasó en el reintento; sigue pendiente investigar su intermitencia.
- Los cuatro fallos persistentes fueron: dos pruebas de Previsión que no confirmaban el botón «Elegir dado» (y la prueba adyacente tampoco preparaba un dado azul de valor legal); Previsión Lejana que aún buscaba un selector de orientación eliminado; una prueba de aparición remota de enemigo que tampoco confirmaba el dado; y la prueba estructural que detectó que el archivo canónico del motor era anterior al motor integrado.
- Correcciones incorporadas después de #945: `prototype/dungeon.js` se sincroniza exactamente con el motor autónomo integrado en `prototype/fateweaver.html`; `tests/stage4-interactions.spec.js` prepara un dado azul válido, confirma la elección y elimina la selección de orientación obsoleta; `tests/stage5-enemies.spec.js` confirma la elección del dado antes de comprobar la generación remota.
- La comparación estática posterior confirmó que el motor canónico y el bloque integrado tienen el mismo contenido. Esto corrige la causa estructural, pero todavía no equivale a una ejecución de Playwright satisfactoria.
- No se han cambiado reglas del juego ni el Reglamento Maestro para acomodar pruebas. Las modificaciones de pruebas siguen el flujo vigente de la interfaz.
- **Estado:** correcciones implementadas y revisión estática parcial; pendientes de validación conjunta. No iniciar una nueva ronda hasta completar la auditoría estática y visual de los ajustes de Etapa 7.
- La orientación de habitaciones se asigna durante la generación en 0°, 90°, 180° o 270°. Se conservan exactamente las entradas originales; no existe selección ni confirmación manual de orientación durante el movimiento o Previsión.


### 12.19. Consolidación de interfaz, fixtures deterministas y validación — 2027-01-02

#### Cambios implementados
- La barra persistente se valida en las vistas activas de Dados, Mazmorra, Personaje, Objetivos y Ayuda, y se comprueba que refleje cambios de salud y experiencia.
- Se añadió validación de persistencia del tema seleccionado después de recargar.
- Los fondos de las habitaciones se derivan de variables de los cinco temas. Las ventanas contextuales también usan `--panel2`, `--panel`, `--bg`, `--gold` y `--line`; se mantiene el fondo gris uniforme de habitaciones ocultas.
- El panel de movimiento se oculta cuando no existe destino provisional, puntos de movimiento ni resolución pendiente de trampa. Se muestra durante el movimiento y mantiene visible su contenedor cuando el diálogo de trampa está activo.
- Los fixtures de animación, cancelación y movimiento preorientado sustituyen la selección aleatoria de la primera habitación por una habitación de interacción segura (`room-02`) con orientación compatible y dado legal. Esto evita que una trampa aleatoria interrumpa una prueba que no pretende validar trampas.
- `prototype/dungeon.js` continúa idéntico al bloque autónomo del motor integrado en `prototype/fateweaver.html`; no se cambió ninguna regla aprobada.

#### Resultados de CI
- [#953](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53245379380): 281 aprobadas, 0 fallidas, 0 inestables.
- [#956](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53245969111): 282 aprobadas y 1 inestable; se diagnosticó una selección aleatoria de habitación con trampa en la prueba de cancelación.
- [#959](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53246690313): 283 aprobadas, 0 fallidas, 0 inestables.
- [#962](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53247908312): 282 aprobadas y 1 inestable; se diagnosticó la misma clase de fixture aleatorio en la prueba de movimiento preorientado.
- [#963](https://github.com/dainelfc-design/Tejedor-del-Destino/actions/runs/53248479843): 283 aprobadas, 0 fallidas, 0 inestables. Esta es la validación del HEAD de código `fe0799f8d4df45f3de45071372ecd7958f948efa`.

#### Revisión visual y estado real
- Las capturas de móvil y escritorio confirman el tablero 4×4, el desplazamiento en móvil, la barra persistente y la comparación de equipo. Las comprobaciones de estilos calculados cubren los cinco temas; la inspección visual manual no ha recorrido aún cada tema.
- Se observó que la banda local de mazmorra repite turno y salud de la barra persistente. También queda comprobar en un viewport real si el comportamiento sticky de la barra llega a tapar contenido útil al desplazarse; una captura full-page por sí sola no basta para concluir que existe un defecto de interacción.
- La prueba `complete 18-turn track resolves both objectives and ends in time defeat if Met Atron survives` sí cubre el avance del track y la resolución temporal durante 18 turnos. No ejecuta las acciones del jugador en cada turno ni una partida completa con movimiento, combate y decisiones; esa integración sigue pendiente.
- **Estado:** las correcciones de interfaz de este bloque están validadas por CI #963. Etapa 6 y el cierre de Etapa 7 permanecen abiertos por la integración de partida completa y la revisión visual final. No declarar el proyecto terminado todavía.


### 12.21. Cobertura de Apariencia y prioridad de movimiento — 2027-01-02

- **Configuración/Apariencia:** se conserva el encabezado Apariencia y se agrupan explícitamente debajo las cinco paletas; Registro de partida sigue en Herramientas de partida.
- **Movimiento:** se sustituyeron las pruebas artificiales que llamaban directamente a `addMovementPoints(2)`. Las nuevas pruebas gastan un dado verde desde la interfaz, recorren una primera habitación y verifican que el punto restante permite entrar en una segunda habitación revelada o revelar/entrar en una oculta, sin gastar otro dado.
- **CI previa:** #969 sobre `ec05dc97c8180bdf429ffc7da626fe5ca4cac392` terminó con éxito, pero no contiene las correcciones descritas en esta actualización.
- **Estado:** pruebas corregidas y pendientes de ejecución; no se declara validado el movimiento ni se cierran Etapas 6 o 7.


### 12.22. Auditoría estática conjunta de Etapas 6 y 7 — 2027-01-02

**Estado:** auditoría estática en curso; integración de iconografía implementada, validación pendiente. CI #970 terminó correctamente, pero no validaba la última corrección de aserciones de selección, que ahora consultan `aria-pressed`. CI #972 terminó con 287 aprobadas y 1 fallida por un fixture de movimiento que no encontraba una ruta segura de dos habitaciones; se sustituyó por una ruta determinista basada en las conexiones generadas, sin inyectar puntos de movimiento. CI #974 terminó con 288 aprobadas y 2 fallidas: las nuevas pruebas de ataque a distancia y mágico no preparaban la fase de acciones ni mostraban la vista de Mazmorra. La comprobación de dominio sí encontró los objetivos legales; se corrigió la precondición de interfaz y se amplió la cobertura al detalle contextual. Los cambios posteriores a #974 aún esperan una ejecución CI; no se declara validada esta interacción.

**Etapa 6 — hallazgos**
1. `TurnFlow.advance()` se conecta al cierre real del turno, exige fase `ended`, comprueba la sincronización entre turno real y track, resuelve objetivos en los límites 6/12, crea el siguiente turno y después ejecuta `TurnFlow.prepare()`. La preparación mantiene pasos completados y bloquea la tirada hasta resolver eventos; falta una partida completa ejecutada mediante la interfaz.
2. `Track.preparationSteps()` separa el evento del marcador visible del contador real, convoca al Juez en el turno real 13 y programa su activación desde el turno real posterior. La suite cubre la convocatoria y activaciones 14/15; falta validar la secuencia completa con enemigos normales, combate y retrocesos.
3. **Objetivo II — El destino roto:** el Reglamento exige enemigo derrotado, trampa desactivada y respetos rendidos. El resolutor se reforzó para comprobar explícitamente los tres hitos y se añadió una regresión para cada condición incompleta. La interfaz y `recordPredecessorRespects()` ya exigían los dos primeros antes de permitir el tercero.
4. Los objetivos III y IV tienen operaciones que exigen los tres ecos antes de entregarlos y cinco habitaciones distintas antes de completar el recorrido. Hay pruebas de interacción y recompensa; falta revisar cada ruta completa hasta resultado histórico, recompensa y limpieza del estado.
5. Met Atron dispone de definición extensible, instancia única, convocatoria, activación, penalizaciones acumulativas y finales. Las suites prueban componentes de ese ciclo; no existe aún una partida completa de 18 turnos con acciones reales de jugador.
6. **Fragmento del Inmortal — decisión pendiente:** la regla dice que los ataques de varios enemigos se aplican en conjunto, pero que Inmortal procesa cada ataque y cancela los restantes al activarse. La implementación consume toda la defensa en el primer ataque incluso si este no la agota. Falta precisar si la defensa no consumida se arrastra a los ataques siguientes o si se aplica por separado a cada ataque. No cambiar hasta confirmar la regla.

**Etapa 7 — cobertura inicial frente a criterios 12.2**
- Hay pruebas para comparación de equipo del Artesano, narrativa/progreso de objetivos, tablero central, selección y confirmación de movimiento, ocultación de salas, dimensiones y desplazamiento móvil, rotación lógica independiente, transición a Mazmorra, registro, selección de enemigos, accesibilidad contextual y barra de estado.
- **Reverso de habitaciones ocultas:** el Reglamento exige oscuridad y ausencia de información que revele identidad o contenido; no exige gris uniforme. El usuario permite un degradado, pero pidió no reintroducirlo si ya estaba revertido; la implementación actual se mantiene sin cambios. El reverso todavía no tiene un pictograma Game-icons de puerta: la prueba anterior solo comprobaba un marco interior CSS y su título era incorrecto; ahora comprueba que el reverso siga siendo no identificable. Un único icono genérico idéntico en todos los reversos es compatible con no revelar contenido.
- Los peones enemigos del mapa son botones accesibles. Por indicación del usuario, tocar un objetivo legal abre directamente su ventana de combate; si no está al alcance, se localiza y se muestra su identidad. El resaltado dorado indica los enemigos atacables durante la fase de acciones, con una leyenda persistente y sin notificación. Se extendió el mismo comportamiento al peón del detalle contextual y al listado de enemigos.
- **Aclaración normativa resuelta:** la referencia correcta es la sección 2.4 (no 2.7), que describe la consulta del nombre; la sección 14.7 regula la apertura del combate. El Reglamento se actualizó para que el peón abra combate solo cuando el enemigo sea un objetivo legal y, en caso contrario, conserve la acción de localizar/mostrar identidad.
- La prueba de movimiento ahora consulta `aria-pressed` para verificar que no queda un dado seleccionado; la comprobación anterior apuntaba a una clase inexistente y podía pasar siempre.
- No se ha identificado una aserción específica de contraste de texto para cada paleta. La ventana contextual principal de habitación sí tiene cierre, clic exterior, Escape y devolución del foco; otras ventanas de selección/combate requieren una revisión separada.
- La revisión final de viewport real, incluida la barra sticky durante desplazamiento y posibles solapamientos de navegación en móvil, sigue pendiente.

**Pendientes antes de cerrar la auditoría**
- Mantener pendiente la decisión normativa del Fragmento del Inmortal: cómo se aplica la defensa restante entre los ataques consecutivos de varios enemigos. No modificar esa regla hasta recibir confirmación.
- Completar trazabilidad de cada regla de Etapas 6 y 7 hacia dominio, interfaz y pruebas, incluyendo interrupciones de trampas/combate, recompensas, Revertir el destino y estados finales.
- Revisar accesibilidad de las ventanas de selección/combate y contraste en escritorio y móvil; no hay todavía una aserción específica de contraste para cada paleta.
- Completar la revisión del comportamiento de los peones en tablero, detalle contextual y listado, y validar la nueva iluminación de objetivos legales en CI.
- **Iconografía implementada en código (2027-01-02):** se incorporaron al sprite SVG offline los iconos del catálogo 32.2; el registro central alimenta créditos automáticos. El tablero usa marcas de agua decorativas y transparentes; las habitaciones enemigas muestran `pumpkin-mask` durante la presentación inicial y luego `open-chest`. Las ventanas de trampa y las interacciones usan sus iconos específicos. Pendiente: inspección visual real en varios tamaños y verificación CI de esta integración.
- Después de corregir los hallazgos confirmados, ejecutar una sola ronda agrupada de suites por etapa, regresión completa y recorrido integral reproducible de 18 turnos/tres etapas; incorporar turnos 19/20 cuando corresponda el Fragmento del Tiempo.

**Estado:** Etapas 6 y 7 permanecen abiertas. No fusionar PR #1 ni modificar `main`.


### 12.23. Mampostería continua y puertas del tablero — 2027-01-02

**Ubicación:** Etapa 7 — Integración visual, interfaz y sistemas complementarios. La Etapa 6 conserva la responsabilidad del modelo lógico de habitaciones, orientaciones y conexiones; no se trasladan reglas al DOM.

**Diagnóstico previo:** CI #1025 (run `53321672150`, commit `32aef261ba2bd5e4d7537d4230061c8fecbeafc3`) terminó con cinco pruebas fallidas. Cuatro fallos son expectativas desactualizadas respecto a la ampliación del catálogo y la nueva iconografía (31 frente a 53 iconos, selector antiguo `.dungeon-room-emblem`, texto antiguo del Registro y conteo fijo de créditos). El quinto detectó una herencia de color incorrecta en los SVG de Apariencia/Registro; se corrige con `currentColor !important`. No se atribuyen estos fallos a reglas del motor.

**Implementación de presentación iniciada:**
- La cuadrícula conserva 4 × 4 casillas uniformes, elimina tanto el gap como los márgenes antiguos de cada casilla y utiliza un fondo de mampostería geométrica compartido.
- Cada suelo se representa en una capa interior independiente con el degradado radial de su tipo y tema.
- Las puertas ocupan el 12 % del ancho del lado y solo los 8 px de espesor del muro. No penetran en la superficie interior.
- El renderizador consulta las conexiones físicas generadas; no dibuja flechas ni pasillos superpuestos. Las habitaciones ocultas no crean puertas. Una habitación revelada sí muestra la abertura de su muro cuando conecta con una habitación vecina oculta.
- La vista provisional de una habitación todavía no revelada no presenta puertas.

**Pruebas que deben validar esta implementación:** contacto de muros y ausencia de gap, tamaño proporcional de puerta, confinamiento al espesor del muro, alineación entre habitaciones reveladas, puerta solo en el lado revelado frente a un vecino oculto, ausencia de puertas en habitaciones ocultas, preservación de paletas/degradados, rotación, accesibilidad y ausencia de dependencias externas.

**Ajuste de regresión durante la validación:** la ejecución CI #1026 detectó una prueba de Etapa 3 que todavía esperaba los antiguos corredores. Se sustituyeron esas aserciones por comprobaciones de puertas en ambos extremos de una conexión revelada. También se amplió la prueba de Etapa 7 para comprobar la alineación de las dos aberturas al revelar ambas habitaciones.

**Ajuste geométrico adicional:** la revisión del CSS detectó que las casillas aún heredaban un margen de 3 px del diseño anterior. Se eliminó para que los muros se toquen y las dos mitades de una puerta coincidan sin una franja de mampostería atravesando la abertura.

**Estado:** CI #1026 se canceló al avanzar la rama; CI #1027 corresponde al commit previo a la eliminación del margen y no se considera validación final. La prueba de Etapa 3 también se ajusta para verificar puertas de todas las conexiones físicas desde habitaciones reveladas, incluidas las que apuntan a vecinos ocultos; solo se exige una abertura en el lado de cada habitación revelada. La siguiente CI completa sobre el HEAD vigente será la referencia de validación.

# PLAN TÉCNICO DE IMPLEMENTACIÓN — TEJEDOR DEL DESTINO

**Proyecto:** Tejedor del Destino / Fateweaver  
**Documento de referencia:** `docs/REGLAMENTO_MAESTRO_PROVISIONAL.md`  
**Estado:** Propuesta técnica de trabajo; no modifica ni completa reglas de juego.  
**Fecha:** 2026-12-30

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

El contenido pendiente se marcará como no disponible o incompleto. No se crearán fichas provisionales con estadísticas inventadas.

### 3.2. Estado central de partida

Una estructura central será la autoridad sobre el estado actual. Como mínimo deberá contemplar:

- Fase general de la aplicación y pantalla actual.
- Personaje: raza, HP, XP, equipo equipado, ranuras y efectos activos.
- Dados: resultados, relances, combinaciones confirmadas, dados disponibles, agotados y fuera de combinaciones.
- Turno: número, evento de preparación, puntos de movimiento y acciones realizadas.
- Mazmorra: habitaciones, orientación, conexiones, revelación, ocupantes y estados de interacción.
- Enemigos: identificador único de instancia, tipo, HP, posición, estado y orden de aparición.
- Trampas: estado activa/desactivada, recompensa ya obtenida y demás indicadores requeridos.
- Objetivos: objetivo asignado, etapa, pasos, progreso y resultado.
- Juez: instancia, convocatoria, posición, estadísticas base y fortalecimientos acumulados.
- Estado de resolución: combate, notificación pendiente, confirmación requerida e interrupciones.
- Registro cronológico de acontecimientos.

**Regla de identidad:** cada enemigo y cada habitación tendrán identificadores de instancia. Dos enemigos del mismo tipo no compartirán por accidente HP, posición ni estado.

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

### 3.4. Coordinador de flujo

Un coordinador controlará las fases y transiciones de la aplicación:

- Introducción.
- Selección de raza.
- Selección de equipo.
- Revisión de ficha.
- Generación oculta.
- Anuncio de turno.
- Tejido de dados.
- Pantalla principal de juego.
- Resoluciones e interrupciones.
- Victoria o derrota.

Debe impedir transiciones fuera de orden. Por ejemplo, no se podrá generar la mazmorra antes de confirmar la ficha ni lanzar dados antes de resolver la preparación del turno.

Las interrupciones críticas tendrán prioridad: HP a cero conduce a derrota inmediata; derrotar al Juez conduce a victoria inmediata. No se continuará resolviendo una acción cancelada por uno de esos finales.

### 3.5. Capa de interfaz

La interfaz se organizará por vistas y componentes:

- Pantalla de introducción.
- Selección de raza.
- Selección de equipo inicial.
- Revisión de personaje.
- Pantalla Tejido de dados.
- Pantalla de mazmorra.
- Pestaña Personaje.
- Pestaña Objetivos.
- Ventana de combate.
- Ventanas contextuales de equipo, interacción y recompensa.
- Notificaciones y confirmaciones.
- Registro.
- Ayuda.
- Modo de prueba.

Los componentes visuales recibirán información ya calculada y emitirán acciones. No contendrán reglas duplicadas.

Las ventanas contextuales deberán poder cerrarse o confirmarse conforme al estado de la acción. Cerrar una ventana de combate, por ejemplo, no debe borrar el combate ni las asignaciones pendientes.

### 3.6. Registro y diagnóstico

Se mantendrá un registro cronológico de eventos relevantes: inicio de turno, activaciones, movimientos, tiradas, asignaciones, ataques, daños, recompensas, objetivos y finales de partida.

El registro será alimentado por los acontecimientos reales del motor, no por textos escritos de forma independiente en la interfaz. Debe poder copiarse desde la aplicación, conforme al reglamento.

Durante desarrollo se podrá habilitar un modo de diagnóstico no visible en la partida normal, para inspeccionar el estado y reproducir escenarios.

## 4. Reglas de integridad y transiciones

Se establecerán invariantes que se comprobarán durante las pruebas:

- Un dado no puede estar asignado a dos combinaciones ni a dos espacios de equipo simultáneamente.
- Un dado fuera de las combinaciones confirmadas no puede convertirse en disponible por accidente.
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
- Tirada inicial y hasta dos relances base.
- Selección de dados concretos para combinaciones.
- Validación de combinaciones sin compartir dados.
- Confirmación de combinaciones.
- Clasificación visual de dados disponibles, agotados y fuera de combinaciones.
- Secuencia de preparación y transiciones de turno.
- Reglas de finalización, confirmaciones y excepciones ya documentadas.

**Criterio de salida:** se pueden ejecutar turnos de prueba sin mapa, verificando que los dados y el flujo respetan el reglamento.

### Etapa 3 — Mapa, generación y exploración

**Objetivo:** crear la mazmorra y permitir explorarla.

Trabajo:
- Implementar la generación conforme a las reglas de mapa.
- Modelar habitaciones, orientaciones, entradas, salidas y conexiones.
- Revelar habitaciones y confirmar colocación.
- Implementar movimiento y puntos de movimiento.
- Calcular adyacencia, rutas, rango, línea de visión y camino directo usando solo habitaciones reveladas.
- Integrar la pantalla de mazmorra y los controles de orientación.

**Criterio de salida:** la exploración, colocación y movimiento funcionan en escenarios reproducibles, sin revelar información oculta.

### Etapa 4 — Interacciones y trampas

**Objetivo:** implementar las interacciones de habitación y sus interrupciones.

Trabajo:
- Resolver entrada en habitaciones con trampas y/o enemigos en el orden confirmado.
- Pruebas de superación y desactivación.
- Costes, consecuencias y recompensas.
- Reanudación o bloqueo del movimiento según corresponda.
- Reglas especiales, incluida Inestabilidad del destino.

**Criterio de salida:** las pruebas, consecuencias y estados de trampas funcionan sin consumir recursos incorrectos ni permitir acciones inválidas.

### Etapa 5 — Enemigos y combate

**Objetivo:** incorporar el ciclo completo de enemigos y combate.

Trabajo:
- Generación por los tres modos definidos.
- Instancias independientes y orden de aparición.
- Activación, movimiento y selección de rutas.
- Daño de activación y defensas aplicables.
- Selección de enemigo y combate remoto.
- Asignación de dados a equipo.
- Cálculo de daño físico y mágico.
- Contraataque único, empates, confirmación obligatoria y recompensa.
- Interrupciones por derrota del jugador o del enemigo.

**Criterio de salida:** pasan las pruebas críticas de combate de las secciones 28 y 30 del reglamento maestro.

### Etapa 6 — Track, objetivos y Juez

**Objetivo:** integrar la progresión temporal y el enfrentamiento final.

Trabajo:
- Track de turnos y eventos.
- Retroceso del destino y separación entre posición visible y estados persistentes.
- Objetivos actualmente definidos.
- Comprobación de plazos y penalizaciones.
- Cámara del Juez y sus interacciones confirmadas.
- Met Atron.
- Estructura extensible para objetivos y Jueces aún no diseñados.

**Criterio de salida:** los objetivos existentes, los eventos y Met Atron funcionan de acuerdo con las reglas confirmadas. Los contenidos pendientes siguen claramente deshabilitados o sin definir.

### Etapa 7 — Integración de interfaz y sistemas complementarios

**Objetivo:** completar la experiencia de uso.

Trabajo:
- Pestañas Personaje y Objetivos.
- Gestión contextual de equipo y recompensas.
- Ayuda, registro y copia del registro.
- Notificaciones y confirmaciones.
- Modo de prueba con los escenarios que estén definidos.
- Ajustes de presentación, accesibilidad y adaptación a pantalla.

**Criterio de salida:** todos los sistemas implementados se pueden utilizar desde el flujo normal de la interfaz, sin controles que permitan saltarse reglas.

### Etapa 8 — Regresión y estabilización

**Objetivo:** verificar que el conjunto se comporta como el reglamento.

Trabajo:
- Ejecutar las pruebas mínimas del reglamento.
- Probar combinaciones de sistemas: trampa y enemigo, movimiento interrumpido, retroceso del track, objetivos fallidos, equipo de dos manos, ataques remotos, etc.
- Corregir la definición original del sistema responsable; no añadir parches duplicados.
- Comprobar funcionamiento offline en el archivo final.
- Revisar consola, errores, estados imposibles y reinicios de partida.

**Criterio de salida:** las pruebas críticas pasan y los defectos conocidos quedan documentados. No se declarará una prueba superada si no se ha ejecutado realmente.

## 6. Dependencias entre sistemas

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
6. Si habrá guardado de partida. El reglamento todavía no define persistencia; no se debe añadir un sistema de guardado por suposición.
7. Formato de escenarios de prueba y herramienta de ejecución compatible con el entorno offline.

La decisión de tecnología debe priorizar simplicidad, legibilidad y funcionamiento local. No se incorporará un framework pesado ni dependencias externas sin una necesidad demostrada.

## 9. Bloqueos de contenido conocidos

Estos elementos no impiden construir la arquitectura ni los sistemas generales, pero sí impiden declarar terminado su contenido específico:

- Objetivos 5 al 10.
- Cinco Jueces adicionales.
- Catálogo y efectos de fragmentos de destino.
- Reglas completas de guardianes y élites.
- Escenarios/layouts definitivos del modo de prueba.
- Textos literales todavía pendientes.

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

## 11. Primer bloque de trabajo recomendado

El primer bloque de trabajo debe limitarse a la **Etapa 0 — Preparación técnica**.

Entregables:
- Un HTML mínimo que abra offline.
- Esqueleto organizado por capas.
- Estado inicial tipado conceptualmente y documentado.
- Catálogos separados de la lógica.
- Coordinador de fases.
- Función de azar sustituible.
- Registro técnico básico.
- Un pequeño conjunto de pruebas que demuestre que el estado y las transiciones funcionan.

No incluir todavía el motor completo de combate, la generación de mazmorra ni contenido pendiente. El objetivo es comprobar que la base es mantenible antes de añadir complejidad.

---

**Fin del plan técnico de implementación.**

---

## 13. Revisión transversal de experiencia visual y flujo de juego (2027-01-01)

**Estado:** añadido al plan para revisión y aprobación; no autoriza cambios de reglas ni implementación antes de aprobar el plan revisado.  
**Motivo:** revisión de seis capturas de la ejecución móvil y comparación con los prototipos históricos `fateweaver_explorador_v21` y `v22_prueba_integrada`.

### 13.1. Principios y límites

1. El Reglamento Maestro vigente sigue siendo la única fuente normativa. Esta sección define requisitos de presentación, navegación, accesibilidad y verificación; no redefine reglas de juego.
2. El estado central y los controladores de dominio siguen siendo autoridad. Ningún botón, modal, mapa o componente visual podrá saltarse validaciones ni mutar estado por su cuenta.
3. No reconstruir la interfaz como un conjunto de pantallas independientes que permitan retroceder a fases ya consumidas. La fase visible debe derivarse del estado real del turno.
4. No copiar mecánicas de v21/v22 si contradicen el Reglamento Maestro. Esos prototipos sirven como referencia de experiencia de exploración y presentación.
5. Separar estrictamente dos transformaciones: (a) rotar la representación visual del mapa completo, que no cambia coordenadas, conexiones ni orientaciones lógicas; (b) orientar una habitación durante su colocación, que conserva las restricciones normativas vigentes. El reglamento/procedimiento actual documenta orientación vertical y giro de 180° para las cartas; no introducir giros de 90° sin una decisión normativa expresa.
6. La UI debe ser legible y operable en móvil y escritorio, sin superposiciones, controles inaccesibles ni texto técnico innecesario.

### 13.2. Flujo de turno: Lanzar → Combinar → Actuar

- Representar las tres fases como una secuencia continua y visible, con indicador de fase actual y fases completadas.
- Al confirmar combinaciones válidas, entrar directamente en Actuar dentro de la experiencia de mazmorra; no enviar al jugador a una sección/pantalla separada que requiera navegación manual.
- Eliminar el control «Volver a dados» una vez que la transición haya consumido esa fase. No basta con ocultarlo: el coordinador debe rechazar transiciones hacia atrás no autorizadas por las reglas.
- Los estados de acciones pendientes, dados disponibles/consumidos, recompensas pendientes, interrupciones y resolución deben gobernar qué controles aparecen y cuándo.
- Las acciones inválidas no deben cambiar estado, consumir dados ni producir efectos secundarios.

**Pruebas:** transición automática Combinar→Actuar; navegación directa y del dispositivo no permite volver a Lanzar/Combinar tras confirmar; acción inválida no altera estado; re-render no reabre una fase consumida; recompensas/interrupciones pendientes bloquean solo las acciones que corresponda.

### 13.3. Mapa integrado de mazmorra

- El mapa es el centro de la fase Actuar. Eliminar la tarjeta redundante «Visor de habitación» como destino independiente.
- Cada casilla/habitación debe tener dimensiones uniformes en una misma vista; los estados se expresan mediante borde, iluminación, iconos y etiquetas, no cambiando tamaño.
- Mostrar en cada habitación revelada sus salidas/direcciones y las conexiones efectivas con habitaciones vecinas. Distinguir puertas conectadas de salidas abiertas sin habitación vecina.
- Identificar jugador, enemigos (instancias distinguibles), Juez, trampas, objetivos, interacciones y habitaciones no reveladas mediante iconografía/leyenda accesible y no solo color.
- La habitación actual/seleccionada ofrece su información contextual e interacciones integradas al mapa (panel contextual asociado a la casilla o panel adaptable junto/al pie del mapa), sin un visor independiente con datos divergentes.
- La información contextual incluye nombre/tipo, estado, salidas y acciones permitidas, derivadas del estado y las reglas.
- Añadir rotación de la vista completa del mapa. Solo transforma la presentación: posición lógica, coordenadas, adyacencias, orientación de cartas, conexiones y validez de movimientos permanecen invariantes. Los rumbos se transforman visualmente de forma coherente.
- Mantener separada la orientación de una habitación recién revelada/colocada: permitir únicamente la operación de giro autorizada por el Reglamento antes de confirmar. No confundirla con rotar el mapa.
- La cuadrícula adapta escala/scroll al viewport sin deformar proporciones ni recortar controles accionables.

**Pruebas:** dimensiones uniformes; conexiones coherentes en cuatro direcciones; rotar vista no cambia el grafo ni acciones legales; orientar carta actualiza salidas conforme a regla; identificadores visibles sin depender solo del color; interacción seleccionada coincide con la habitación real.

### 13.4. Inspección y comparación de equipo (Artesano)

- Reemplazar el flujo basado solo en desplegables por inspección explícita de cada pieza obtenida.
- Antes de equipar/descartar, mostrar ficha completa de la pieza nueva y la equipada en la ranura compatible, si existe.
- Comparar valores/efectos relevantes lado a lado y resumir diferencias: atributos, ataque/daño, defensa, requisitos, alcance, bonificaciones, penalizaciones, conjuntos y efectos existentes en catálogo.
- Señalar ganancias, pérdidas y valores sin cambio con texto/iconos además del color. No inventar estadísticas.
- Mostrar selección de ranura solo si el objeto admite varias; explicar incompatibilidades y bloquear confirmaciones ilegales.
- Conservar sin cambios las reglas vigentes sobre procedencia, cantidad, pilas de nuevos/descarte y elección final. Inspeccionar no consume ni equipa.
- Permitir examinar cada opción adicional producida por Artesano/efectos acumulables antes de elegir, respetando los límites normativos.

**Pruebas:** sin pieza equipada; sustitución con ganancias/pérdidas; ranura única/múltiple; objeto incompatible; efectos que alteran valores derivados; descarte; opciones acumuladas; pila agotada. Inspeccionar no modifica el estado.

### 13.5. Narrativa, objetivos y diálogos

- Corregir serialización/presentación de saltos de línea: nunca mostrar literalmente `\\n` o `\\n\\n` si representan saltos.
- Renderizar narrativa, condiciones, pasos, progreso, turnos restantes y consecuencias en bloques semánticos legibles, no en un único párrafo técnico.
- Mantener textos narrativos aprobados por Reglamento/catálogo; no inventar ni reescribir lore.
- Separar narración, instrucciones, condiciones y estado mediante jerarquía tipográfica, espaciado y etiquetas.
- Los diálogos conservan contexto de partida, cierre/continuación claros y no ocultan controles esenciales.

**Pruebas:** uno/múltiples saltos; listas de objetivos; objetivos completados/fallidos; consulta del Juez; textos largos en móvil; acentos/símbolos; ausencia de secuencias de escape visibles.

### 13.6. Contraste, tipografía y estados

- Definir tokens semánticos para texto principal/secundario, superficies, bordes, selección, éxito, advertencia y error.
- Asegurar contraste legible en instrucciones, opciones no seleccionadas, estados deshabilitados y botones.
- Diferenciar estados seleccionado/disponible/consumido/bloqueado/pendiente/completado con más de una señal (color + borde/icono/texto).
- Normalizar tamaños, espaciado, objetivos táctiles y jerarquía; evitar tarjetas anidadas y scroll excesivo.
- No usar color como único medio para identificar dados, enemigos, trampas, objetivos, Juez o estado.

**Pruebas:** contraste automatizado cuando sea viable; capturas móvil/escritorio; foco visible; áreas táctiles suficientes; estados distinguibles en escala de grises.

### 13.7. Navegación flotante y registro

- El menú flotante no debe tapar mapa, diálogos, botones, selectores ni panel contextual; respetar áreas seguras y reposicionarse/contraerse con viewport/teclado.
- La navegación muestra solo destinos pertinentes al estado actual; accesos globales a ajustes/ayuda/registro no alteran fase.
- Añadir acción visible «Copiar registro completo», que copie toda la secuencia cronológica, no solo el texto desplegado/filtrado.
- Si el portapapeles no está disponible, ofrecer alternativa seleccionable/manual y confirmar sin perder el registro.
- No truncar silenciosamente eventos.

**Pruebas:** menú en pantalla pequeña, scroll y teclado; ausencia de superposición; navegación en cada fase; copia de registro corto/largo con acentos/saltos; fallback; texto copiado igual al historial íntegro.

### 13.8. Orden de ejecución y dependencias

1. Auditar Reglamento, arquitectura y componentes existentes; vincular requisitos con secciones normativas y registrar pendientes/contradicciones.
2. Verificar modelo de flujo/estado, fases, transiciones, interrupciones y acciones pendientes; corregir coordinador y pruebas de dominio primero.
3. Verificar modelo de mapa, orientación lógica, conexiones y proyección visual; probar rotación como transformación pura.
4. Integrar casillas, marcadores, selección contextual e interacciones; retirar visor redundante solo tras migrar sus funciones.
5. Construir inspección/comparación desde catálogos y valores derivados existentes.
6. Corregir narrativa, saltos, jerarquía, contraste y navegación flotante.
7. Añadir copia íntegra del registro desde la fuente cronológica canónica.
8. Ejecutar regresión integral y recorridos visuales deterministas en móvil/escritorio.

No iniciar un bloque sin pruebas de sus dependencias de dominio. No mezclar rediseño visual con cambios de reglas.

### 13.9. Matriz mínima de regresión

- Flujo Lanzar→Combinar→Actuar y bloqueo de retroceso.
- Turnos con recompensa pendiente, interrupción, combate y acciones agotadas.
- Mapa 4×4 completo/parcial, habitaciones ocultas y cada combinación válida de salidas.
- Rotación de vista y orientación de habitación, verificando invariancia/actualización lógica donde corresponda.
- Dos o más enemigos del mismo tipo con HP/estados/posiciones independientes.
- Juez, objetivos, trampas e interacciones en distintas habitaciones.
- Acciones legales/ilegales y cambios de habitación actual.
- Artesano con una/múltiples opciones, equipo vacío, sustitución y descarte.
- Consultas narrativas largas, saltos, acentos y símbolos.
- Menú flotante con scroll, modal, teclado y viewport móvil.
- Copia completa del registro y fallback.
- Persistencia/restauración sin retroceder fases ni perder eventos.

### 13.10. Criterios de salida

La revisión no se considera terminada hasta que:
- Todas las pruebas automatizadas existentes y nuevas pasan; los timeouts se diagnostican en su causa, no se resuelven aumentando límites sin evidencia.
- No hay regresiones frente al Reglamento Maestro.
- El recorrido completo se valida en móvil y escritorio.
- Se guardan capturas de Lanzar, Combinar, Actuar, mapa con múltiples tipos de habitación, inspección de equipo, consulta narrativa, navegación y registro.
- Contraste, dimensiones uniformes y ausencia de solapamientos están verificados.
- El estado lógico permanece idéntico al rotar la vista del mapa.
- El registro copiado coincide con el historial cronológico íntegro.
- La etapa requiere pruebas unitarias, integración, visuales y regresión; no basta con las unitarias.

---

## 14. Auditoría de divergencia documental y de implementación (2027-01-01)

**Estado:** auditoría realizada; bloqueante para fusionar implementación o cerrar la revisión visual.  
**Fuente normativa:** el Reglamento Maestro aprobado por el usuario. La rama `main` se usa como referencia de comparación del repositorio, pero no se declara automáticamente superior a otra copia del Reglamento cuando hay divergencias no reconciliadas. Ninguna de las diferencias siguientes se resuelve por inferencia.

### 14.1. Divergencia entre ramas

La comparación GitHub entre `main` y `work/stage-0-foundation` devuelve estado `diverged`: la rama de trabajo está 862 commits por delante y 7 por detrás. No se debe fusionar, rebasar ni copiar el árbol completo de una rama sobre la otra sin una reconciliación explícita.

Los documentos normativos tampoco son idénticos:
- `main`: Reglamento Maestro, blob `e160cd841f21196c44bb747ee5ee875e97e4c405`, 177 183 caracteres.
- `work/stage-0-foundation`: Reglamento Maestro, blob `8483414986281de869e3dabc01f5f33b27e715df`, 197 388 caracteres.

Diferencias de contenido detectadas que requieren cotejo y decisión:
1. **Selección de raza:** `main` describe una lista vertical con fichas desplegables; la rama de trabajo describe seis tarjetas comparativas simultáneas. Es una contradicción directa de presentación.
2. **Objetivos y límites de etapa:** las copias no describen igual el momento de evaluación de Objetivo I/II, la transición entre etapas y la invocación del Juez. La versión de trabajo contiene una secuencia más detallada de resolución al cerrar turnos 6 y 12; no se debe sustituir la redacción de `main` sin comprobar su procedencia y aprobación.
3. **Catálogo de fragmentos:** `main` conserva un bloque que marca el catálogo como pendiente de diseñar; la rama de trabajo contiene definiciones provisionales validadas de once fragmentos y el sistema de suministro. No se puede borrar ni elevar ese contenido a definitivo sin cotejar decisiones aprobadas.
4. **Presentación del tablero:** la rama de trabajo incorpora requisitos detallados de tablero interactivo, peones, interacciones contextuales y giro visual que no están expresados de igual forma en la copia de `main`.
5. **Configuración global:** la rama de trabajo añade la sección 2.8 y separa configuración global, navegación y registro; debe cotejarse con la arquitectura vigente.

**Acción obligatoria:** crear una tabla de reconciliación por sección con: texto exacto de ambas ramas, fecha/commit de origen, conversación/decisión aprobatoria si existe, estado (vigente/sustituido/pendiente) y resolución. Hasta completar esa tabla, no modificar el Reglamento Maestro ni fusionar la rama de código.

### 14.2. Auditoría del HTML y de las pruebas de Etapa 7

La inspección del archivo `prototype/fateweaver.html` en `work/stage-0-foundation` confirma que ya hay trabajo de interfaz, pero también una contradicción entre implementación y pruebas:
- El HTML todavía contiene `#dungeon-room-viewer` como sección dentro del mapa, con cabecera «Sala seleccionada» y contenedores de detalles/interacciones. El CSS la aplana visualmente para integrarla, pero el componente sigue siendo una sección persistente. Esto no equivale a la interacción contextual superpuesta o puntual descrita en el Reglamento de trabajo y en la revisión solicitada.
- `tests/stage7-dungeon-board.spec.js` exige que `#dungeon-room-viewer` no exista (`toHaveCount(0)`), mientras `tests/stage7-interface-review.spec.js` consulta su contenido/flujo y espera que exista el contexto de interacción. Las expectativas son incompatibles entre sí; deben unificarse según el Reglamento Maestro reconciliado, no modificando la regla para hacer pasar la prueba.
- La rotación de mapa, el control de orientación durante la colocación, las dimensiones uniformes, la comparación de Artesano, la copia del registro y la consulta narrativa tienen pruebas añadidas. La existencia de estas pruebas no demuestra por sí sola que la presentación visual sea correcta.
- El archivo HTML conserva CSS específico para contraste, comparación de objetos y adaptación móvil; falta validación objetiva de contraste y de solapamientos del menú flotante en capturas.

### 14.3. Auditoría de flujo y navegación

- La prueba de interfaz verifica que al confirmar combinaciones se muestra Mazmorra y se oculta la vista de dados, y que no existe el selector `#back-to-dice`.
- Esa comprobación de DOM no demuestra por sí sola que el coordinador impida una transición inválida si se invoca por otra vía. Añadir pruebas de dominio para transiciones no autorizadas y para re-render/restauración de estado.
- Verificar navegación del dispositivo/navegador, historial, enlaces internos, modales y accesos flotantes. Ocultar un botón no es criterio suficiente.
- El panel de habitación debe distinguir claramente entre selección/consulta contextual y cambio real de habitación; consultar no debe revelar ni activar eventos.

### 14.4. Estado de validación automatizada y visual

- El workflow Playwright consultado durante esta auditoría estaba en ejecución; no se registra como aprobado ni fallido hasta que GitHub publique su conclusión.
- El workflow ejecuta Chromium y carga artefactos de `playwright-report/` y `test-results/` cuando termina. En la consulta realizada aún no había artefactos publicados.
- No se ha podido inspeccionar una captura de navegador generada por ese workflow en esta auditoría. Por tanto, no afirmar que la interfaz actual haya sido verificada visualmente.
- La validación visual debe incluir capturas legibles de móvil y escritorio, no solo assertions de selectores. Revisar contraste, recortes, textos largos, controles flotantes, diálogos y la experiencia completa de los turnos.

### 14.5. Secuencia de desbloqueo

1. Reconciliar las dos copias del Reglamento Maestro con evidencia de decisiones aprobadas.
2. Resolver la contradicción de visor/contexto en HTML y pruebas; no conservar expectativas opuestas.
3. Revisar el coordinador para garantizar la irreversibilidad de fases consumidas, sin impedir excepciones reglamentarias legítimas.
4. Corregir/terminar comparación de Artesano, consulta narrativa y registro conforme al catálogo y estado central.
5. Validar contraste, responsive y superposiciones con capturas reales.
6. Ejecutar suite completa; diagnosticar cada fallo/time-out por causa.
7. Solo después, preparar una rama de implementación derivada de una base documental reconciliada y abrir PR separado.

**Prohibición de cierre:** no marcar Etapa 6 ni Etapa 7 como terminadas, no fusionar la rama de código y no afirmar validación visual mientras haya divergencia normativa, pruebas contradictorias o capturas sin revisar.

### 14.6. Contraste con decisiones aprobadas en el proyecto

La consulta del historial de decisiones del usuario aporta contexto normativo que impide tratar ambas copias como igualmente actuales en todos los temas:

- El usuario estableció que el **Reglamento Maestro de Tejedor del Destino** prevalece sobre Fateweaver antiguo, código y pruebas. La referencia histórica identificada fue Reglamento Maestro Provisional v1.9 y después se consolidó la prioridad del Reglamento de Tejedor del Destino 2.0.
- El catálogo de Fragmentos ya no puede describirse globalmente como «pendiente de diseñar»: el usuario revisó y validó provisionalmente once fragmentos y sus efectos. Entre las decisiones confirmadas están Berserker (+1 ataque por cada 3 HP perdidos), Herrero acumulable con Artesano y sin tomar del descarte cuando se agota la pila de objetos nuevos, e Inmortal con activación única y cancelación de ataques pendientes. Por tanto, el bloque de `main` que marca el catálogo entero como pendiente está desactualizado frente a decisiones posteriores del usuario.
- El usuario confirmó que un objetivo solo se completa al cumplir todos sus objetivos específicos; cada entrada del catálogo determina su propia recompensa o consecuencia. También confirmó que el progreso operativo y los elementos de un objetivo se eliminan al finalizar su etapa, conservando en la pestaña Objetivos únicamente Completado/Fallado.
- El usuario confirmó que los objetivos se resuelven al límite de etapa y que la transición debe completarse antes de avanzar al siguiente evento/turno. Estos acuerdos deben conservarse al cotejar los detalles de los turnos 6, 12 y la invocación del Juez.
- No se encontró en el contexto recuperado una aprobación inequívoca que permita elegir entre la lista vertical de razas y las seis tarjetas comparativas simultáneas. Mantener ese punto como pendiente de reconciliación, sin convertir una propuesta o implementación en regla aprobada.

**Consecuencia:** usar las decisiones aprobadas del usuario para identificar texto obsoleto y actualizar la copia normativa mediante cambios trazables. No usar `main` como excusa para revertir decisiones posteriores ya aprobadas; tampoco copiar todo el Reglamento de la rama de trabajo sin revisión sección por sección.

---

## 15. Estado verificable de Etapa 6 y puerta de entrada a Etapa 7 (2027-01-01)

**Objetivo de esta sección:** corregir el resumen impreciso anterior y registrar qué está realmente implementado, qué está probado de forma aislada y qué sigue sin integración de extremo a extremo. Esta sección es una auditoría del repositorio `work/stage-0-foundation`, no una declaración de cierre ni una modificación normativa.

### 15.1. Alcance y evidencia examinada

Se inspeccionaron:
- `docs/PLAN_TECNICO_IMPLEMENTACION.md`, apartados 11 y 7.5, en `work/stage-0-foundation`.
- `docs/REGLAMENTO_MAESTRO_PROVISIONAL.md`, especialmente Partes VIII–X y las reglas de objetivos, Cámara del Juez, Met Atron y fragmentos.
- `tests/stage6-track.spec.js`, `tests/stage6-objectives.spec.js`, `tests/stage6-fragments.spec.js`.
- `tests/stage7-judge.spec.js`, `tests/stage7-interface-review.spec.js` y `tests/stage7-dungeon-board.spec.js`.
- `prototype/fateweaver.html`, `prototype/dungeon.js`, configuración Playwright y workflow de GitHub Actions.

Los resultados de tests existentes acreditan contratos o recorridos específicos; no equivalen por sí solos a validación visual ni a una partida integrada completa.

### 15.2. Etapa 6: componentes implementados o cubiertos por pruebas

1. **Track de 18 turnos:** existe el modelo de track y pruebas para secuencia de eventos, avance, límites, retroceso del marcador, fortalecimientos y persistencia de resultados. El turno real de juego no debe confundirse con la posición visual del marcador cuando se usa Revertir el destino.
2. **Objetivos I y II:** existe selección de dos entradas diferentes sin reemplazo, asignación por rol de etapa, registro de hitos y resolución de varios objetivos. Las pruebas cubren Reliquia Perdida, Destino Roto, Ecos del Destino y Camino de los Hilos, incluidos sus resultados y limpieza del progreso operativo.
3. **Objetivo 1 — Reliquia Perdida:** están implementadas las interacciones de recoger y entregar, los requisitos de dados, los avisos y la recompensa de entrega; existe resolución de deadline con reliquia entregada, encontrada pero no entregada, o no encontrada.
4. **Objetivo 2 — Destino Roto:** existe interacción con tributo 4+, hitos de enemigos y trampas, recompensa y fallo temporal.
5. **Objetivos 3 y 4:** existen estados, interacciones y pruebas de entrega de tres Ecos y recorrido de cinco salas, con resolución de éxito/fallo y recompensas correspondientes.
6. **Fortalecimiento de enemigos normales:** la definición efectiva aplica el nivel vigente de defensa y contraataque conforme al track; las pruebas contemplan turnos y retroceso.
7. **Coordinación de preparación:** existe `Track.preparationSteps(state)` como planificador puro del orden de pasos, y pruebas de persistencia de comprobaciones y convocatoria al retroceder.
8. **Fragmentos:** el repositorio contiene suministro y pruebas para once fragmentos validados, además de adquisición/consulta, efectos de Vida, Caminante, Tejedor, Explorador, Inmortal y Tiempo; las pruebas también cubren Revertir el destino y acumulación de Herrero con Artesano.

**Importante:** que exista una prueba o función para una operación no demuestra que todos los puntos de entrada reales de la interfaz estén conectados a ella ni que la presentación cumpla los requisitos visuales.

### 15.3. Bloqueos reales que impiden cerrar Etapa 6

1. **Ciclo real de turnos incompleto:** el plan de trabajo de la rama documenta que el cierre de turno de interfaz terminaba el turno actual sin llamar de forma completa a `Turn.beginNext`, avanzar el track y consumir/ejecutar `Track.preparationSteps`. Antes de aceptar esta auditoría como estado actual definitivo, comprobar el HTML y los módulos de la cabeza vigente: commits posteriores pueden haber avanzado este punto. El criterio de cierre es un ciclo de extremo a extremo, no la mera existencia de APIs.
2. **Orden de eventos:** la orquestación debe ejecutar resolución del objetivo al cerrar turnos 6 y 12, transición de etapa y activación del objetivo siguiente, eventos de track, generación/activación de enemigos y desbloqueo de la tirada en el orden normativo. Un evento externo pendiente debe bloquear la tirada inicial.
3. **Met Atron:** la ficha base está definida en el Reglamento; el pendiente no es inventar su diseño. Se requiere comprobar que la implementación vigente crea una instancia única en el turno 13, la presenta sin activarla en ese turno, la activa según la secuencia de turnos, aplica los modificadores permanentes por objetivos fallidos, usa sus estadísticas propias y permite resolver victoria/derrota. La arquitectura de jueces debe permitir futuros perfiles con estadísticas y efectos diferentes.
4. **Revertir el destino:** hay pruebas de retroceso del marcador y repetición de eventos de destino, pero la integración completa debe verificar que no revierte turnos reales, resultados históricos de objetivos ni la convocatoria única del Juez. También debe verificarse que sus costes y efectos se ejecutan una sola vez y que no hay bloqueo temporal.
5. **Regresión y estabilidad:** ejecutar la suite completa sobre un commit identificado; diagnosticar cada fallo, especialmente timeouts de Revertir el destino, en vez de relajar expectativas reglamentarias. No declarar validado un bloque usando ejecuciones canceladas.
6. **Partida completa:** demostrar una partida de 18 turnos con ambos objetivos, preparación, eventos, Juez, estados terminales y excepciones de Revertir el destino. Las pruebas unitarias/por subsistema no sustituyen este recorrido.

### 15.4. Revisión visual: alcance separado, obligatoria antes de declarar la experiencia integrada

Las capturas aportadas por el usuario son evidencia de defectos de presentación en la versión probada. Deben reproducirse en una ejecución actual y compararse con capturas nuevas. Los siguientes puntos se convierten en criterios verificables:

- **Lanzar → Combinar → Actuar:** al confirmar combinaciones, entrar directamente a la mazmorra; no ofrecer un regreso a una fase consumida. El estado central debe impedir transiciones inválidas, no limitarse a ocultar botones.
- **Combinaciones:** texto, opciones y estados seleccionados con contraste suficiente; el estado seleccionado debe distinguirse claramente sin depender solo de texto desaturado.
- **Artesano:** antes de equipar o descartar, mostrar la pieza nueva completa y la pieza equipada en la ranura correspondiente, sus propiedades y deltas positivos/negativos de atributos, ataque, defensa y demás efectos aplicables. Respetar el límite de piezas que permiten examinar Artesano y Fragmento del Herrero, y permitir conservar como máximo una según las reglas aprobadas.
- **Consulta del Objetivo:** presentar el texto narrativo aprobado con párrafos y saltos reales; nunca mostrar secuencias literales `\\n`. Separar narración, progreso, turnos restantes y estado mecánico con jerarquía legible.
- **Mazmorra:** integrar la información de habitación en el mapa mediante contexto puntual; mantener dimensiones uniformes; mostrar salidas/orientación; distinguir rotar la vista del mapa de girar una habitación durante su colocación. Girar la vista no cambia coordenadas ni orientación lógica.
- **Enemigos y peones:** seleccionar una ficha o peón debe identificar y resaltar el mismo enemigo en ambos lugares, sin revelar contenido de habitaciones ocultas ni sustituir la interacción de combate.
- **Registro:** acceso visible para copiar el registro completo, no solo abrir un panel.
- **Navegación flotante:** no tapar controles, textos, mapa, diálogos ni acciones en móvil; comprobar foco, apertura/cierre y áreas seguras.
- **Responsive y accesibilidad:** probar móvil estrecho y escritorio, contraste medido, zoom, textos largos, foco de teclado, etiquetas y diálogos.

El requisito de «no visor persistente» debe interpretarse según la regla normativa reconciliada: eliminar la tarjeta redundante no autoriza a eliminar la consulta contextual necesaria. Las pruebas no pueden exigir simultáneamente que el visor exista y que no exista. Definir un único contrato de UI y alinear HTML, pruebas y Reglamento con él antes de tocar código.

### 15.5. Orden de trabajo y criterios de salida

**Bloque A — Reconciliación normativa y estado de rama**
- Identificar la cabeza de trabajo que contiene los commits más recientes de Etapa 6 y 7.
- Comparar las copias del Reglamento por sección y cotejar decisiones posteriores aprobadas por el usuario.
- No fusionar `main`, `work/stage-0-foundation` ni ramas de revisión mientras existan contradicciones sin resolución.
- No editar el Reglamento para satisfacer pruebas.

**Bloque B — Cierre funcional de Etapa 6**
- Auditar el coordinador actual y conectar el ciclo real de turno.
- Conectar límites 6/12, eventos de track, generación/activación y preparación.
- Completar la instancia y el ciclo de Met Atron.
- Resolver timeouts y ejecutar pruebas de regresión y partida completa.
- Salida: suite verde en un SHA concreto, sin skips que oculten reglas críticas y con trazabilidad de cada requisito.

**Bloque C — Integración visual**
- Resolver el contrato del contexto de habitación y unificar pruebas contradictorias.
- Corregir las seis áreas visuales anteriores y navegación/registro.
- Salida: capturas actuales de móvil y escritorio para preparación, combinaciones, mazmorra, consulta de objetivo, recompensa de Artesano y Juez; revisar manualmente las capturas y asociarlas al commit probado.

**Bloque D — Cierre**
- No marcar Etapa 6 como terminada hasta cumplir Bloque B.
- No marcar Etapa 7 como terminada hasta cumplir Bloque C.
- No fusionar PR ni cambiar la rama base sin autorización expresa del usuario.

### 15.6. Estado CI consultado el 2027-01-01

La ejecución Playwright `53142828025` corresponde al commit `64d8928cdba9173c55a2ab9a44896fb6d1e7ee09` de `work/stage-7-visual-review-plan`. En la consulta, instalación de Node, dependencias y Chromium había terminado correctamente, pero el paso `Run browser tests` seguía `in_progress`; no había artefactos publicados. Por tanto, el resultado era **pendiente**, no aprobado ni fallido.

Las ejecuciones anteriores canceladas por `concurrency.cancel-in-progress` no cuentan como regresión aprobada. La ejecución debe consultarse de nuevo y sus artefactos inspeccionarse cuando termine.

### 15.7. Nota de corrección respecto a resúmenes previos

No usar resúmenes conversacionales anteriores que afirmaban, sin evidencia del estado de rama, que «Met Atron estaba pendiente de diseño» o que «los objetivos 2–4 no tenían resolutores». La inspección de la rama `work/stage-0-foundation` muestra ficha reglamentaria de Met Atron, cuatro objetivos definidos y pruebas de varios recorridos. Los pendientes correctos son principalmente de integración, orquestación, validación y experiencia visual. La cabeza más reciente debe volver a auditarse antes de convertir este snapshot en estado final.

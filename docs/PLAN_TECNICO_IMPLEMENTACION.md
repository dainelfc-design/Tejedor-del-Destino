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

**Estado:** incorporado al plan para auditoría y aprobación; no autoriza cambios de reglas ni implementación antes de aprobar el plan revisado.  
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
- Eliminar el control de interfaz «Volver a dados» una vez que la transición haya consumido esa fase. No basta con ocultarlo: el coordinador de flujo debe rechazar transiciones hacia atrás que no estén autorizadas por las reglas.
- Los estados de acciones pendientes, dados disponibles/consumidos, recompensas pendientes, interrupciones y resolución deben gobernar qué controles aparecen y cuándo.
- Las acciones inválidas no deben cambiar estado, consumir dados ni producir efectos secundarios.
- Mantener visibles las acciones de mazmorra permitidas en la fase Actuar y el acceso a la información necesaria para decidirlas.

**Pruebas de aceptación:** transición automática Combinar→Actuar; navegación directa y por controles del dispositivo no permite volver a Lanzar/Combinar tras confirmar; acción inválida no altera estado; recarga/re-render no reabre una fase consumida; recompensas/interrupciones pendientes bloquean solo las acciones que corresponda según reglas.

### 13.3. Mapa integrado de mazmorra

- El mapa es el centro de la fase Actuar. Eliminar la tarjeta redundante y separada «Visor de habitación» como requisito de navegación.
- Cada casilla/habitación debe tener dimensiones uniformes dentro de una misma vista; no cambiar tamaño por estar seleccionada, revelada u ocupada. Los estados se expresan mediante borde, iluminación, iconos y etiquetas.
- Mostrar en cada habitación revelada sus salidas/direcciones y las conexiones efectivas con habitaciones vecinas. Las puertas/conexiones deben distinguirse de las salidas disponibles que aún no conectan con otra habitación.
- Mostrar de forma consistente: jugador, enemigos (con identidad de instancia distinguible cuando haya más de uno), Juez, trampas, objetivos, interacciones y habitaciones no reveladas, usando iconografía/leyenda accesible y no solo color.
- La habitación actual/seleccionada debe ofrecer su información contextual y acciones en una capa integrada al mapa (por ejemplo, panel contextual asociado a la casilla o panel adaptable junto/al pie del mapa); no duplicar un visor independiente con datos divergentes.
- La información contextual debe incluir el nombre/tipo, estado, salidas y las interacciones permitidas para esa habitación, derivadas del estado y de las reglas.
- Añadir control de rotación de la vista completa del mapa. Debe rotar únicamente la presentación: la posición lógica del jugador, coordenadas, adyacencias, orientación de cartas, conexiones y validez de movimientos permanecen invariantes. Los rumbos mostrados deben transformarse visualmente de manera coherente.
- Mantener separada la orientación de una habitación recién revelada/colocada: ofrecer la operación de giro autorizada por el Reglamento antes de confirmar la colocación; no confundirla con rotar el mapa.
- La cuadrícula podrá adaptar escala/scroll al viewport, pero no deformar las proporciones de las habitaciones ni recortar información accionable.

**Pruebas de aceptación:** dimensiones uniformes en todas las casillas; conexiones coherentes en las cuatro direcciones; rotar la vista 90°/180°/270° no cambia el grafo ni las acciones legales; orientar una carta durante colocación actualiza salidas conforme a la regla autorizada; jugador/enemigos/Juez/objetivos/trampas identificables sin depender exclusivamente del color; interacción seleccionada coincide con la habitación real.

### 13.4. Inspección de recompensas y comparación de equipo (Artesano)

- Sustituir el flujo basado únicamente en desplegables por una inspección explícita de cada pieza obtenida.
- Antes de decidir equipar o descartar, mostrar la ficha completa de la pieza nueva y la pieza actualmente equipada en la ranura compatible, si existe.
- La comparación debe presentar valores y efectos relevantes lado a lado y un resumen calculado de diferencias: atributos, ataque/daño, defensa, requisitos, alcance, bonificaciones, penalizaciones, conjuntos y efectos especiales que realmente existan en el catálogo.
- Señalar ganancias, pérdidas y valores sin cambio con texto/iconos además del color. No inventar una estadística comparativa que el catálogo no defina.
- La elección de ranura solo se presenta cuando el objeto admite más de una ranura; las incompatibilidades deben explicarse y no permitir confirmar una acción ilegal.
- Conservar sin cambios la regla vigente sobre procedencia, cantidad de objetos, pila de nuevos/descarte y elección final. La interfaz representa esa regla; no la amplía.
- Permitir inspeccionar cada opción adicional generada por Artesano/efectos acumulables antes de escoger, manteniendo la restricción normativa de cuántas piezas pueden conservarse/equiparse.

**Pruebas de aceptación:** objeto nuevo sin pieza equipada; sustitución con diferencias positivas y negativas; objetos de ranura única y múltiple; objeto incompatible; efectos que alteran valores derivados; elección de descartar; varias opciones por efectos acumulados; pila agotada. Comprobar que inspeccionar no consume, equipa ni descarta.

### 13.5. Narrativa, diálogos y contenido textual

- Corregir la serialización/presentación de saltos de línea: nunca mostrar secuencias literales `\\n` o `\\n\\n` cuando el contenido representa saltos.
- Renderizar narrativa, objetivos, pasos, estado de progreso, turnos restantes y consecuencias en bloques semánticos legibles; no volcar una ficha técnica en un único párrafo.
- Mantener los textos narrativos aprobados por el Reglamento/catálogo. No reescribir el lore ni inventar frases para llenar campos.
- Separar narración, instrucciones operativas, condiciones y estado de los objetivos mediante jerarquía tipográfica, espaciado y etiquetas.
- Los diálogos/modales deben conservar contexto de la partida y tener cierre/continuación claros; no ocultar controles esenciales ni bloquear el mapa más de lo necesario.

**Pruebas de aceptación:** textos con uno o varios saltos; listas de objetivos específicos; objetivos completados/fallidos; consulta del Juez; textos largos en móvil; caracteres acentuados y símbolos; ausencia de secuencias de escape visibles.

### 13.6. Contraste, tipografía y estados visuales

- Definir tokens de color semánticos para texto principal/secundario, superficies, bordes, selección, éxito, advertencia y error.
- Asegurar contraste legible en textos secundarios, instrucciones, opciones no seleccionadas, estados deshabilitados y botones; deshabilitado no significa ilegible.
- Los estados seleccionados, disponibles, consumidos, bloqueados, pendientes y completados deben diferenciarse por más de una señal visual (por ejemplo, color + borde/icono/texto).
- Normalizar tamaño, espaciado, altura táctil y jerarquía de títulos. Evitar tarjetas anidadas y espacios vacíos que alarguen innecesariamente el recorrido vertical.
- No usar el color como único medio para identificar fuerza/destreza/intelecto, enemigo/trampa/objetivo/Juez o estado de una acción.

**Pruebas de aceptación:** auditoría automatizada de contraste cuando sea viable; capturas en viewport móvil estrecho y escritorio; foco visible por teclado; controles táctiles con área suficiente; estados diferenciables en escala de grises.

### 13.7. Navegación flotante y registro

- Revisar el menú flotante: no debe tapar mapa, diálogos, botones, selectores ni información contextual. Debe respetar áreas seguras del dispositivo y reposicionarse/contraerse cuando el viewport o teclado lo requiera.
- La navegación debe mostrar destinos pertinentes al estado actual, no accesos que permitan romper la secuencia del turno. Accesos globales (ajustes, ayuda, registro) no alteran la fase.
- El registro debe ofrecer una acción visible «Copiar registro completo». Copiará la secuencia cronológica íntegra y legible, no solo el texto actualmente desplegado o filtrado.
- Si el portapapeles no está disponible, ofrecer alternativa seleccionable/manual y confirmar claramente el resultado sin perder el registro.
- No exponer datos internos irrelevantes ni truncar silenciosamente eventos.

**Pruebas de aceptación:** menú con pantalla pequeña, scroll y teclado abierto; ausencia de superposición; navegación durante cada fase; copiar registro corto/largo, con acentos y saltos de línea; fallback de portapapeles; contenido copiado coincide con el registro íntegro.

### 13.8. Plan de ejecución revisado y dependencias

Orden obligatorio para evitar rehacer pantallas:

1. **Auditoría normativa y de arquitectura:** mapear cada requisito visual a secciones/reglas del Reglamento y a componentes/controladores existentes. Registrar contradicciones y pendientes; no resolverlos inventando reglas.
2. **Modelo de flujo y estado:** verificar fases, transiciones, interrupciones y acciones pendientes. Corregir primero el coordinador y sus pruebas de dominio.
3. **Modelo de mapa y orientación:** definir proyección visual del grafo, orientación lógica de habitaciones, conectores y rotación de vista sin mutación del dominio.
4. **Componentes de mapa integrados:** casillas uniformes, marcadores, selección contextual e interacciones; retirar visor redundante solo después de migrar todas sus funciones.
5. **Inspección/comparación de equipo:** construir vistas desde los catálogos y valores derivados existentes.
6. **Narrativa y accesibilidad visual:** renderizado de saltos de línea, jerarquía textual, contraste, navegación flotante.
7. **Registro copiable:** implementar sobre la fuente cronológica canónica.
8. **Regresión integral y revisión visual:** ejecutar todas las pruebas automatizadas, escenarios deterministas y recorridos manuales en móvil/escritorio.

No iniciar un bloque si sus dependencias de dominio no están cubiertas por pruebas. No mezclar un rediseño visual con cambios de reglas.

### 13.9. Matriz mínima de pruebas de interfaz y regresión

- Flujo Lanzar→Combinar→Actuar y bloqueo de retroceso.
- Turnos con recompensa pendiente, interrupción, combate y acciones agotadas.
- Mapa 4×4 completo, parcial y con habitaciones no reveladas.
- Habitaciones con cada combinación de salidas permitida, conexiones y orientaciones.
- Rotación de vista en todos los ángulos admitidos por la interfaz, comprobando invariancia del estado.
- Dos o más enemigos del mismo tipo con HP/estados/posiciones independientes.
- Juez, objetivos, trampas e interacciones simultáneas en habitaciones distintas.
- Selección de habitaciones, acciones legales/ilegales y cambios de habitación actual.
- Recompensa de Artesano con una y varias opciones, equipo vacío, sustitución y descarte.
- Consultas narrativas largas, saltos de línea, acentos y símbolos.
- Navegación flotante con scroll, modal, teclado y viewport móvil.
- Copiado completo del registro y fallback.
- Persistencia/serialización y restauración del estado sin retroceder fases ni perder eventos.

### 13.10. Criterios de salida

La revisión visual/funcional no se considera terminada hasta cumplir simultáneamente:

- Todas las pruebas automatizadas existentes y nuevas pasan; los timeouts se investigan y corrigen en su causa, no aumentando límites sin diagnóstico.
- No hay regresiones en reglas del Reglamento Maestro.
- Recorrido completo de partida validado en móvil y escritorio.
- Capturas de evidencia de Lanzar, Combinar, Actuar, mapa con múltiples tipos de habitación, inspección de equipo, consulta narrativa, navegación y registro.
- Contraste, tamaños uniformes y ausencia de solapamientos verificados.
- El estado lógico del juego permanece idéntico al rotar la vista del mapa.
- El registro copiado coincide con el historial cronológico completo.
- La etapa no se declara cerrada por la mera aprobación de pruebas unitarias: requiere pruebas de integración, visuales y de regresión.


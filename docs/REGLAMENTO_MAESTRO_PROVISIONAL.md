# TEJEDOR DE DESTINO — REGLAMENTO MAESTRO PROVISIONAL

**Proyecto:** Tejedor de Destino  
**Base de diseño:** reglas y contenido recuperados del proyecto Fateweaver  
**Estado:** Provisional; compendio de reglas disponibles, sujeto a revisión y cierre de pendientes  
**Versión documental:** 2.3 — consolidación de navegación, configuración y registro de partida, 2027-01-01  
**Fecha de consolidación:** 2026-12-30  
**Alcance:** Reglas confirmadas, catálogo, estructura de datos y requisitos funcionales de la nueva aplicación.

> Este documento reúne las decisiones de diseño que constan en la documentación de Fateweaver y en las conversaciones de diseño. No autoriza a inventar reglas para rellenar huecos. Las cuestiones sin definición suficiente se marcan expresamente como pendientes.

## 0. Convenciones de estado

- **CONFIRMADO:** decisión explícita del diseño o regla recogida en la documentación vigente.
- **ARQUITECTURA OBLIGATORIA:** requisito técnico o de interfaz que debe respetar la reconstrucción.
- **PENDIENTE DE PRECISAR:** existe una regla o intención, pero falta información para implementarla sin asumir.
- **POR DISEÑAR:** no existe una decisión cerrada.

Cuando una regla de este documento entre en conflicto con una implementación antigua, prevalece la regla documentada aquí. El código anterior se considera histórico y no debe reutilizarse como fuente de reglas.

---

# PARTE I — IDENTIDAD Y PRINCIPIOS DEL JUEGO

## 1. Concepto

Fateweavers son hijos de los dioses del destino. Antes de recibir su nombre inmortal deben superar una prueba ancestral. Cada personaje afronta una mazmorra vinculada al destino, donde sus decisiones, dados y equipo representan los hilos con los que teje su propia existencia.

Lema del mundo: **«Nadie puede tejer el destino de otros antes de tejer el suyo».**

## 2. Objetivo de diseño

La experiencia buscada es un dungeon crawler compacto, de aproximadamente **20–30 minutos**, con preparación y limpieza rápidas. Debe conservar la exploración y las decisiones tácticas que hacen atractiva una mazmorra, pero reducir el espacio de mesa, la cantidad de componentes, la carga de iconos y la complejidad de Tiny Epic Dungeons.

Principios:
- Exploración y descubrimiento como núcleo de la experiencia.
- Reglas consistentes y fáciles de consultar.
- Dados y equipo como motor principal de las acciones.
- Progresión y decisiones significativas sin exceso de seguimiento.
- Interfaz clara, con información contextual y sin controles que no correspondan al estado real del personaje.
- No copiar literalmente sistemas de otros juegos.

---

### 2.1. Secuencia de inicio y presentación al jugador

**CONFIRMADO — FLUJO DE EXPERIENCIA E INTERFAZ.** Esta sección describe cómo se presenta el juego al jugador y en qué orden aparecen las pantallas de preparación. Es la referencia maestra para la secuencia visual y narrativa de inicio. Si esta secuencia cambia, la modificación debe realizarse aquí, sin crear una segunda definición paralela en otra sección.

**Identidad que aparece en la pantalla inicial**
- El nombre principal que se presenta al jugador es **Fateweaver**.
- Puede acompañarse del nombre en español **Tejedor del Destino**.
- La pantalla inicial contiene una introducción narrativa y un botón **Continuar**.
- La introducción se presenta antes de cualquier selección de raza o equipo.

**Contenido narrativo de la introducción**
La introducción debe explicar los siguientes elementos, en este orden lógico:

1. Todos los Fateweaver afrontan una prueba al alcanzar la mayoría de edad.
2. El propósito de la prueba es desligarse de su destino y alcanzar una existencia superior, con la posibilidad de convertirse en un dios.
3. Para afrontar la prueba, el Fateweaver adopta un cuerpo mortal.
4. La prueba se desarrolla en una mazmorra donde numerosos vástagos de Fateweaver se han enfrentado anteriormente a su destino.
5. Algunos de esos vástagos lograron superar la prueba; otros quedaron atrapados en la mazmorra.
6. El personaje del jugador será quien afronte ahora la prueba y ejecute su propia obra.

Esta información establece el contexto narrativo de la mazmorra y da sentido a los rastros, vestigios y objetivos relacionados con los Fateweaver que la recorrieron antes. La introducción no debe revelar la ubicación de habitaciones, objetivos, reliquias ni otros elementos ocultos de la partida.

**Secuencia de pantallas**
1. **Introducción:** se muestra el título Fateweaver / Tejedor del Destino y el texto narrativo de la prueba.
2. **Continuar:** al pulsar el botón, se cierra la introducción y se avanza a la preparación del personaje.
3. **Selección de raza:** el jugador escoge una de las razas disponibles. Las seis razas aparecen como tarjetas completas, con icono, nombre, distribución de dados, HP, nombre de la habilidad racial, combinación exacta de activación y efecto siempre visibles. El jugador selecciona una raza pulsando su tarjeta; no hay paneles desplegables ni botones individuales de selección. La tarjeta seleccionada se distingue visualmente. Un único botón «Confirmar raza» aparece debajo de todas las tarjetas y solo se habilita después de seleccionar una raza.
4. **Selección de equipo inicial:** el jugador escoge una de las configuraciones de manos disponibles y equipa únicamente armas del equipo base y, cuando corresponda, el Escudo Ligero base, conforme a las secciones 3.2 y 4.1. No se muestran ni se ofrecen piezas de los conjuntos ni equipo sin conjunto en esta selección. La pantalla explica las ranuras, las familias de armas y sus atributos asociados. La Armadura Ligera se equipa automáticamente; el jugador no escoge armadura ni accesorio inicial.
5. **Revisión de la ficha del personaje:** después de confirmar el equipo, se muestra una ficha visual completa, no una lista de texto estrecha. La cabecera presenta el icono y nombre de la raza; una zona de atributos muestra por separado los dados rojos, verdes y azules y la salud; una zona de equipo presenta cada ranura en tarjetas con su icono y nombre (mano principal, mano secundaria, armadura y accesorio, indicando «Vacío» cuando corresponda); y una zona de habilidad racial muestra nombre, condición de activación y efecto. El mazo inicial se resume al final. La distribución debe aprovechar el ancho disponible, mantener alineados los datos y adaptarse a pantallas estrechas sin encaramar ni partir palabras innecesariamente. Desde esta ficha el jugador puede regresar a la selección de raza o de equipo y modificar sus decisiones.
6. **Comienzo de la partida:** cuando el jugador confirma la ficha y pulsa **Comenzar**, la aplicación genera la mazmorra en segundo plano conforme a la configuración de preparación y generación definida en las reglas del mapa. El proceso y la disposición de la mazmorra no se muestran al jugador. Una vez completada la generación, se presenta la pantalla de inicio del turno 1 descrita en la sección 2.4.

**Comportamiento y coherencia**
- La selección de raza y la selección de equipo son pasos de preparación distintos y deben presentarse en ese orden.
- La interfaz debe mostrar las opciones disponibles y sus características relevantes para que el jugador pueda tomar la decisión.
- La selección no puede permitir configuraciones de equipo que contradigan las reglas de ranuras de la sección 3.2 ni las reglas de preparación de la sección 4.1.
- La raza y el equipo elegidos deben quedar registrados en la ficha única del personaje, definida en la sección 3.
- Esta sección define el orden y el contenido funcional de la experiencia inicial; no fija todavía la redacción literaria definitiva de cada párrafo ni detalles visuales no confirmados.

---

# PARTE II — ARQUITECTURA CENTRAL DE LA APLICACIÓN

### 2.2. Introducción a los atributos y los hilos del destino

**CONFIRMADO — CONTENIDO INTEGRADO EN LA SELECCIÓN DE RAZA.** Esta explicación no constituye una pantalla independiente. Se presenta dentro de la pantalla de selección de raza, antes o junto a la lista de razas, para que el jugador conozca los colores y atributos al comparar las opciones.

**Función narrativa**
El texto explica que, al adoptar un cuerpo mortal para afrontar la prueba, los hilos del destino del Fateweaver adquieren una manifestación física. Esa manifestación se expresa mediante los atributos del cuerpo y se representa visualmente con los dados de distintos colores.

**Significado de los dados**
- **Dado rojo — Fuerza:** representa la fuerza física del cuerpo mortal.
- **Dado azul — Intelecto y magia:** representa la capacidad intelectual y la afinidad o aptitud mágica.
- **Dado verde — Destreza:** representa la destreza y agilidad del cuerpo mortal.

Los colores son la representación visible de los hilos del destino y de los atributos que estos manifiestan en el cuerpo adoptado.

**Presentación**
- Después de pulsar **Continuar** en la introducción, el jugador pasa directamente a la pantalla de selección de raza.
- La explicación narrativa sobre los hilos del destino, los atributos y los tres colores de dados aparece integrada en esa misma pantalla.
- No se intercala una pantalla independiente entre la introducción y la selección de raza.

**Comportamiento y coherencia**
- Esta explicación debe aparecer antes de que el jugador tenga que escoger una raza.
- La selección de raza debe mostrar la distribución de dados de cada opción, respetando el catálogo de la sección 3.6.
- La explicación de esta pantalla no modifica las reglas ni concede dados; su función es introducir narrativamente los atributos y enseñar al jugador qué representa cada color.
- Si se modifica el significado de un color de dado o el orden de esta transición, se actualizará esta sección como referencia única del flujo.

### 2.3. Selección de raza, selección de equipo y confirmación del personaje

**CONFIRMADO — FLUJO DE PREPARACIÓN E INTERFAZ.** Esta sección desarrolla los pasos posteriores a la introducción de atributos y anteriores al comienzo del turno 1. El orden completo de pantallas se mantiene en la sección 2.1; esta sección especifica el comportamiento de las pantallas de selección y revisión.

**Selección de raza**
- Las seis razas se presentan simultáneamente como tarjetas completas en una vista comparativa, de modo que el jugador pueda revisar sus diferencias sin abrir fichas desplegables.
- Cada tarjeta muestra el icono y nombre de la raza, la distribución de los cinco dados iniciales, los HP iniciales y la habilidad racial con su **nombre visible**, la combinación exacta que se necesita conseguir y el efecto que produce. La combinación debe describirse en lenguaje directo (por ejemplo, «trío: tres dados del mismo valor» o «escalera de cinco: cinco valores consecutivos»).
- La distribución de dados se representa mediante pequeños iconos cuadrados de dado, conservando el color de cada atributo. Las etiquetas visibles son **Fuerza** para el dado rojo, **Destreza** para el verde e **Intelecto** para el azul; no se utilizan «Rojo», «Verde» o «Azul» como nombres de atributo.
- La salud inicial se representa con un icono de corazón ❤️ junto al valor de HP, manteniendo la misma convención visual utilizada en las demás secciones de la interfaz.
- La tarjeta completa es seleccionable y la opción elegida debe distinguirse visualmente. La presentación comparativa no debe alterar la elección ni los datos de ninguna raza.
- Los datos, la condición de activación expresada en lenguaje visible y los efectos mostrados deben proceder de una única definición del catálogo de la sección 3.6. No se deben mantener descripciones mecánicas paralelas que puedan contradecir ese catálogo.

**Selección de equipo inicial**
- Antes de elegir, la pantalla explica que el personaje dispone de dos espacios de mano (mano principal y mano secundaria), un espacio de armadura y un espacio de accesorio.
- El personaje comienza automáticamente con una **Armadura Ligera** equipada. No comienza con ningún accesorio equipado.
- El jugador elige entre dos configuraciones iniciales: **dos armas de una mano** o **un arma de dos manos**.
- En la configuración de dos armas de una mano, la mano principal permite escoger un arma base de una mano y la mano secundaria permite escoger otra arma base de una mano o el **Escudo Ligero**. Así, el escudo es una alternativa dentro del selector de mano secundaria, no una tercera configuración independiente.
- En la configuración de arma de dos manos, el arma ocupa simultáneamente la mano principal y la secundaria.
- La interfaz debe permitir elegir únicamente las seis armas base y el Escudo Ligero, que solo puede ocupar la mano secundaria. No deben aparecer ni poder seleccionarse armas de conjuntos, armas sin conjunto, armaduras ni accesorios. Las restricciones se validan también en la lógica de dominio; no basta con ocultar opciones en la interfaz. En la opción de pieza seleccionada, su icono debe aparecer inmediatamente al lado de su nombre, utilizando el espacio de vista previa de la pieza ya existente; no se añadirá un segundo selector ni una interacción paralela. La interfaz no debe permitir colocar un escudo en la mano principal, equipar una segunda pieza junto a un arma de dos manos ni dejar configuraciones inválidas.
- La pantalla explica la relación habitual entre familias de armas y atributos: muchas armas cuerpo a cuerpo se basan en **Fuerza** (dado rojo); las armas a distancia se basan en **Destreza** (dado verde); y las armas mágicas se basan en **Intelecto** (dado azul). Esta explicación es informativa y no sustituye los requisitos concretos de dados, valores, sumas o manos que tenga cada pieza en su definición de catálogo.
- La selección inicial debe respetar el catálogo de equipo y las restricciones de la sección 4.1. Solo se pueden elegir armas del equipo base y, para la configuración correspondiente, el Escudo Ligero. Las piezas no elegidas del equipo base, junto con todas las piezas de los conjuntos Guerrero, Ladrón y Mago y todo el equipo sin conjunto, se incorporan al mazo inicial y se barajan una sola vez. La Armadura Ligera se equipa automáticamente, no forma parte de la elección y nunca entra en el mazo; no se equipa ningún accesorio inicial.

**Revisión y confirmación del personaje**
- Después de confirmar la selección de equipo, se abre una ventana de resumen que presenta la ficha del personaje antes de iniciar la partida.
- El resumen muestra, como mínimo, la raza seleccionada, la distribución de sus dados iniciales, sus HP iniciales, la Armadura Ligera equipada y las piezas equipadas en los espacios de mano. Debe mostrar también que el espacio de accesorio está vacío.
- Desde esta ventana el jugador todavía puede regresar a la selección de raza o a la selección de equipo para modificar sus elecciones. Al regresar, la interfaz debe reflejar las elecciones actuales y permitir cambiarlas sin duplicar piezas ni conservar estados obsoletos.
- La partida no comienza hasta que el jugador confirma expresamente esta ficha final.
- Tras la confirmación, se presenta un mensaje breve de despedida y buenos deseos que exprese que se espera que el personaje sea lo bastante fuerte para superar su prueba. A continuación comienza el turno 1.

**Límite de alcance**
- Esta sección fija el orden, la información que debe mostrarse y el comportamiento funcional de las pantallas. No establece todavía el texto literario definitivo de todas las descripciones de raza, el mensaje final de despedida ni los detalles gráficos de cada interfaz.
- Los requisitos de cada pieza de equipo siguen definidos en el catálogo de equipo; no se deben inventar ni simplificar para la pantalla de selección.
- La secuencia del turno 1 y los eventos que ocurren al comenzar ese turno se documentarán en las reglas de turno y no se anticipan ni modifican aquí.

### 2.4. Generación oculta de la mazmorra y presentación del turno 1

**CONFIRMADO — TRANSICIÓN AL INICIO DE LA PARTIDA.** Esta sección define lo que sucede inmediatamente después de que el jugador confirme la ficha final del personaje y pulse **Comenzar**.

**Generación de la mazmorra**
- La aplicación genera la mazmorra en segundo plano, utilizando la configuración, las pilas, la selección y la distribución de habitaciones ya establecidas en las reglas de preparación del mapa.
- Como parte de esa generación, asigna las orientaciones automáticas de la sección 5.1 y valida que todas las habitaciones sean accesibles desde la Sala del Juez mediante entradas enfrentadas reales.
- La generación debe completarse y superar la validación de conectividad antes de presentar al jugador la pantalla de juego del turno 1.
- El proceso de generación es interno: no se muestra una animación, listado, mapa provisional ni información que revele la disposición de la mazmorra.
- La pantalla inicial del turno 1 tampoco debe revelar la ubicación de habitaciones, objetivos, reliquias ni otros elementos ocultos. La exploración debe permitir descubrirlos durante la partida.
- La generación en segundo plano no modifica ni sustituye las reglas de construcción del mapa; únicamente establece cuándo se ejecutan dentro de la secuencia de inicio.

**Presentación del turno 1**
Una vez generada la mazmorra, la interfaz muestra el anuncio inicial de la prueba. El texto especial de bienvenida se utiliza exclusivamente en el turno 1:

> **Ha comenzado tu prueba.**
>
> Estás en el **Turno 1** y no hay eventos que se produzcan más allá que la creación de la mazmorra donde se desarrollará tu prueba.
>
> A continuación, procede a tejer tu destino de este turno.

Este anuncio comunica que la partida ha comenzado, identifica el turno actual y aclara que no se activa ningún evento del track de destino en este primer turno. La creación de la mazmorra ya se habrá completado en segundo plano antes de mostrar el mensaje.

**Pantalla única de Tejido de dados**
- Después del anuncio de inicio de turno, se muestra la pantalla **Tejido de dados**. Esta pantalla se utiliza al comienzo de cada turno, incluido el turno 1.
- Toda la preparación de los dados del turno debe resolverse dentro de esta misma pantalla y como un único paso lógico. No se deben abrir pantallas independientes para la tirada inicial, los relances y la selección de combinaciones, ya que forman parte de una misma fase de preparación.
- Al entrar en ella, los dados del personaje se presentan inicialmente en blanco, antes de realizar la tirada inicial.
- La confirmación final del personaje conduce directamente a esta pantalla; no se intercala una pantalla narrativa intermedia que vuelva a resumir el personaje.
- En el primer turno, el control visible para realizar la tirada inicial se denomina **Lanzar dados**. La preparación técnica interna no debe exponerse como una acción del jugador si no requiere ninguna decisión suya.
- La cara/etiqueta del dado azul se identifica únicamente como **INTELECTO**. La afinidad mágica sigue formando parte del significado del atributo, pero no se añade al nombre visible del dado.
- Las combinaciones disponibles se presentan como tarjetas compactas que muestran el nombre de la combinación, el número de opción cuando existen varias variantes y una representación de los dados concretos con sus valores y colores. La selección conserva la elección de dados específicos y la prohibición de compartir dados entre combinaciones.
- Durante la preparación y los relances permanece visible un recordatorio de la habilidad racial, su condición de activación y su efecto; no se espera a la fase de combinaciones para informar al jugador.
- La instrucción para enlazar tantos dados como sea posible debe aparecer inmediatamente debajo del mensaje inicial «Los dados aguardan tu voluntad. Lanza los dados para comenzar.»; se muestra con mayor tamaño y peso tipográfico que el texto secundario. Permanece visible durante preparación, relances y confirmación de combinaciones.
- El mensaje aclara que los dados que no queden enlazados en combinaciones confirmadas no estarán disponibles para usar durante ese turno.
- La salud se representa con un corazón rojo junto al valor actual y máximo de HP.
- Las tarjetas de combinaciones deben ser compactas, con dados pequeños y una cuadrícula que aproveche el ancho disponible sin dejar grandes espacios vacíos.
- Las opciones de combinación deben mostrar su texto identificativo (por ejemplo, «Opción 1 de 2») con contraste suficiente respecto al fondo y legibilidad clara tanto en estado normal como al seleccionar una opción. El estado seleccionado debe distinguirse sin hacer que el texto pierda legibilidad.
- Los dados de la tirada se distribuyen en filas de un máximo de tres dados. Cada fila se centra de forma independiente: cuando la última fila contiene solo dos dados, estos quedan centrados debajo de la fila superior; si contiene uno, también queda centrado. Con seis dados se muestran dos filas de tres.
- Los controles de relanzamiento y las demás acciones propias de esta pantalla se colocan inmediatamente debajo del conjunto de dados, evitando que el jugador tenga que desplazarse para alternar entre los dados y sus controles.
- En la selección de equipo, el botón que conduce a la ficha de revisión se denomina **Confirmar selección** y se coloca a la derecha de **Volver a raza**.
- El jugador realiza la tirada inicial de todos sus dados y, a continuación, puede seleccionar individualmente los dados que desea relanzar.
- Dispone de hasta dos relances base. Puede relanzar los dados que quiera en cada ocasión y no está obligado a gastar los dos relances: puede finalizar esta fase antes. Los controles y la información visible se actualizan dentro de la misma pantalla según el estado de la tirada y los relances restantes.
- Al terminar el último relance o elegir finalizar los relances antes de agotarlos, la misma pantalla presenta las combinaciones disponibles con los resultados obtenidos. El jugador puede seleccionar más de una combinación, siempre que cada dado se asigne como máximo a una combinación y se respeten las demás restricciones de las secciones 6.1 y 6.2.
- La selección de combinaciones es provisional y reversible hasta pulsar **Confirmar combinaciones**. Al pulsar una combinación ya seleccionada, esta se retira y sus dados vuelven a quedar libres para otras combinaciones. El jugador puede cambiar sus elecciones tantas veces como necesite antes de confirmar.
- Mientras la selección sea provisional, una combinación no puede compartir dados con otra combinación seleccionada. Las opciones incompatibles se ocultan o deshabilitan hasta retirar la selección que ocupa esos dados.
- Durante esta fase, los dados que no formen parte de una combinación seleccionada se muestran oscurecidos como vista previa de que quedarían inactivos; los dados seleccionados conservan sus colores vivos. Al retirar una selección, los dados liberados recuperan su estado visual normal si vuelven a estar disponibles para elegir.
- Al pulsar **Confirmar combinaciones**, las selecciones provisionales se convierten en definitivas: los dados enlazados pasan a disponibles para las acciones y los dados no enlazados quedan inactivos durante el resto del turno. No se pueden reactivar ni combinar después de esta confirmación.
- Una vez seleccionadas las combinaciones, el jugador las confirma mediante un control dentro de esa misma pantalla. Después se presenta allí mismo la confirmación para comenzar la fase de acciones del turno.
- Al confirmar el comienzo del turno, la interfaz abandona **Tejido de dados** y pasa a la **pantalla de juego**, que constituye la pantalla principal de interacción durante el desarrollo del turno.
- La pantalla de juego es el espacio central desde el que el jugador interactúa con la mazmorra y realiza las acciones disponibles durante el turno. Su estructura, distribución de información y controles se especificarán en los requisitos de interfaz correspondientes, sin anticipar aquí detalles visuales todavía no definidos.
- La interfaz de Tejido de dados debe cambiar de forma contextual los controles y la información a medida que el jugador avanza por la tirada inicial, los relances, la selección de combinaciones y su confirmación. No debe convertir estas etapas en tres pantallas distintas ni obligar al jugador a navegar entre ellas.
- La pantalla y sus controles deben respetar íntegramente el procedimiento, los modificadores y las restricciones definidos en las secciones 6.1 y 6.2. Esta sección describe la experiencia de interfaz y no crea una segunda versión de las reglas de dados.
- Como mejora visual deseada, el lanzamiento inicial y cada relance pueden incluir una animación breve en la que los dados alternen rápidamente sus caras antes de detenerse en el resultado aleatorio ya determinado. La duración orientativa es de medio segundo. La animación es exclusivamente visual: no modifica el resultado ni las reglas de la tirada.

**Turnos posteriores**
- El texto especial de bienvenida anterior no vuelve a aparecer después del turno 1.
- Al inicio de cada turno posterior, la interfaz anuncia el número de turno y los eventos del track de destino que correspondan según las reglas de la sección del track temporal.
- Los anuncios deben respetar el orden de resolución y las comprobaciones especiales ya definidas para los cambios de etapa y los eventos del track.
- El texto del anuncio debe describir los eventos que realmente se activan en ese turno; no debe insinuar que ocurre un evento cuando el track no lo indica.
- Después del anuncio y de resolver los eventos de inicio que correspondan, se muestra la pantalla **Tejido de dados** y se sigue la secuencia general de la sección 6.1.

**Límite de alcance**
- Esta sección define el momento de generación oculta, la presentación narrativa del turno 1 y la transición a la pantalla **Tejido de dados**. No vuelve a definir la composición, el barajado ni la colocación de las habitaciones, que permanecen regulados en la sección del mapa.
- La secuencia mecánica de tirada inicial, relances, combinaciones, habilidades raciales y acciones permanece definida en las reglas generales de las secciones 6.1 y 6.2; la pantalla debe implementarlas sin duplicar ni alterar esas reglas.


### 2.5. Pantalla principal de juego: pestañas, estado y pestaña Mazmorra

**CONFIRMADO — ESTRUCTURA Y COMPORTAMIENTO DE INTERFAZ.** Esta sección define la organización general de la pantalla principal de juego, a la que se accede después de confirmar el comienzo de la fase de acciones desde **Tejido de dados**. La pantalla permanece como espacio principal de interacción durante el turno. Los detalles mecánicos de acciones, movimiento, enemigos y habitaciones siguen definidos en sus secciones correspondientes; esta sección documenta cómo se presentan y cómo se interactúa visualmente con ellos.

**Navegación por pestañas**

La pantalla principal se organiza mediante cuatro pestañas:

1. **Mazmorra:** muestra la cuadrícula de habitaciones y permite consultar la sala actual y las demás salas reveladas, además de acceder a las interacciones disponibles en la habitación ocupada.
2. **Personaje:** muestra la ficha del personaje y la información que contiene.
3. **Objetivos:** permite consultar el objetivo activo y el track completo de turnos.
4. **Ayuda:** contiene un menú desplegable con explicaciones y ayuda sobre el juego.

**Navegación flotante global entre pestañas**

El acceso para cambiar entre las cuatro pestañas principales debe estar disponible en todo momento, independientemente de cuál esté abierta. Se presenta como un botón flotante compacto, superpuesto al contenido y sin reservar espacio permanente en la distribución de ninguna pestaña.

- En su estado cerrado, muestra únicamente el botón principal.
- Al tocarlo, despliega un menú vertical con cuatro opciones, cada una identificada mediante un icono y su nombre: **Mazmorra**, **Personaje**, **Objetivos** y **Ayuda**.
- La pestaña que se está visualizando debe aparecer resaltada para que el jugador identifique su ubicación actual.
- Al seleccionar otra opción, la aplicación cambia a esa pestaña y cierra automáticamente el menú.
- Al volver a tocar el botón principal con el menú abierto, este se cierra sin cambiar de pestaña.
- El menú se superpone temporalmente al contenido: no debe reservar una columna, desplazar el contenido ni alterar el tamaño o la distribución de la pestaña activa.
- El botón y las opciones deben mantener contraste y tamaño táctil adecuados, adaptarse a pantallas móviles y evitar cubrir controles o información importantes. Su posición debe ser consistente y accesible en las cuatro pestañas.

Este control global es distinto del acceso flotante interno de la pestaña Mazmorra, que permite desplazarse entre la Cuadrícula y el listado de Enemigos. La consulta de una habitación no constituye una sección ni un visor permanente independiente: su información se presenta de forma contextual e integrada en la propia vista del mapa.

**Barra superior fija de estado — exclusiva de Mazmorra**

La barra superior fija de estado solo se muestra mientras está activa la pestaña **Mazmorra**. No debe aparecer en **Personaje**, **Objetivos** ni **Ayuda**, de modo que esas pestañas dispongan de todo el espacio vertical disponible para su propio contenido. El botón flotante global de navegación sí permanece disponible en todas ellas.

En la pestaña Mazmorra, la barra presenta una fila horizontal con módulos independientes y delimitados visualmente mediante recuadros. La estructura debe ser modular para permitir añadir otros indicadores en el futuro sin reorganizar por completo la barra.

- **Turno:** muestra el número del turno actual dentro de su propio recuadro.
- **Salud:** muestra los HP actuales y máximos en el formato `actual/máximo ❤️` (por ejemplo, `10/10 ❤️`).
- **Experiencia:** muestra la cantidad de XP acumulada acompañada del símbolo de estrella (por ejemplo, `5 ⭐`).
- **Ataque:** muestra el valor general actual de ataque del personaje, calculado desde sus valores permanentes y modificadores temporales activos.
- **Defensa:** muestra la defensa general actual del personaje, calculada desde sus valores permanentes y modificadores temporales activos.
- **Modificador de daño mágico:** muestra los modificadores generales activos que aumentan o alteran el daño mágico puro.
- **Dados:** ocupa un espacio independiente y muestra individualmente cada dado y su estado durante el turno.

Los valores de ataque, defensa y modificador de daño mágico de esta barra no incorporan dados asignados en la ventana de combate. La asignación de dados solo modifica los valores preparados dentro de esa ventana.

La representación de los dados debe conservar siempre el color identificativo de cada dado (rojo, azul o verde). Los estados se distinguen de la siguiente manera:

- **Disponible:** color normal del dado y borde dorado.
- **Agotado:** el mismo color propio del dado, pero oscurecido, sin borde.
- **Fuera de las combinaciones iniciales:** el mismo color propio del dado, oscurecido, sin borde y con una cruz superpuesta.

No se deben sustituir los colores de los dados agotados o no asignados por negro o gris genérico. El tono oscurecido debe permitir reconocer a qué color pertenece cada dado.

**Pestaña Mazmorra: cuadrícula y representación de elementos**

- La mazmorra se representa mediante la cuadrícula de 4 × 4 habitaciones definida en las reglas del mapa.
- Las habitaciones no reveladas se muestran oscuras y sin ningún identificador: no deben contener números, signos de interrogación, iconos ni marcas que permitan distinguir su contenido o identidad.
- Las habitaciones reveladas utilizan un color claro asociado a su tipo:
  - **Cámara del Juez:** tono naranja.
  - **Sala de enemigos:** tono rojizo.
  - **Sala de trampas:** tono verdoso oscuro mientras la trampa permanezca activa y tono verdoso más claro cuando esté desactivada.
  - **Sala de objetivo:** tono azulado claro.
- Estos colores pueden aplicarse al fondo de la habitación o, si no se utiliza un fondo ilustrado, al borde de la casilla. La diferencia de color debe seguir siendo visible y coherente.
- El jugador se representa mediante un peón verde con un borde negro fino que facilite el contraste con la habitación.
- Los enemigos se representan mediante peones de distintos colores, cada uno con un borde rojo brillante. El color de cada peón debe coincidir con el color asignado a la ficha del enemigo correspondiente. La asignación de colores debe mantenerse consistente entre el mapa, el detalle contextual y el listado de enemigos.

**Representación de varios enemigos en una misma habitación**

Cuando haya más de un enemigo en una misma casilla de la cuadrícula, junto a los peones enemigos debe aparecer un círculo blanco con un número que indique la cantidad total de enemigos presentes en esa habitación. El mismo indicador numérico debe mostrarse junto a los peones cuando esa habitación aparezca seleccionada en el detalle contextual.

- Al tocar el círculo blanco, la interfaz muestra los nombres de todos los enemigos presentes en esa habitación.
- Al tocar un peón individual, si ese enemigo es un objetivo legal con el equipo actual según su alcance y línea de visión, se abre directamente su ventana de combate. Si no es un objetivo legal, se localiza su ficha y se muestra su nombre sin abrir un combate que no puede iniciarse.
- Cuando solo haya un enemigo, no se muestra el círculo numérico: al tocar su peón se aplica el mismo comportamiento. Si está al alcance, abre el combate; si no, se localiza y muestra su identidad.
- Durante la fase de acciones, todos los enemigos que sean objetivos legales de ataque se resaltan visualmente en el mapa. El jugador debe poder reconocer el alcance mediante ese resaltado, sin depender de una notificación.
- La consulta de un grupo muestra los nombres de los enemigos sin incrustar sus estadísticas completas en la cuadrícula; las fichas y estadísticas se consultan en el listado de enemigos activos o en su detalle contextual.
- Las estadísticas y los detalles completos de cada enemigo se consultan en el listado de enemigos activos de la misma pestaña Mazmorra, separado visualmente del tablero.
- El indicador debe reflejar el número real y actualizado de enemigos presentes en la habitación. No debe confundirse con la cantidad de tipos de enemigo ni con el número total de enemigos de la partida.

**Información contextual de habitación integrada en el mapa**

No debe existir una sección persistente ni un panel fijo independiente denominado «Visor de habitación». La información de una habitación se integra en la propia vista de la cuadrícula y aparece como detalle contextual al seleccionar una habitación revelada:

- La habitación ocupada por el jugador se identifica claramente y presenta su nombre, orientación, salidas y las interacciones disponibles.
- Al seleccionar otra habitación revelada, se muestran sus datos en modo de consulta. Las interacciones se identifican, pero no pueden ejecutarse a distancia.
- La información contextual debe distinguir de forma inequívoca la habitación consultada de la habitación ocupada por el jugador. La selección de un destino conectado disponible se trata como selección de movimiento pendiente, no como consulta.
- Un control de ubicación devuelve la selección a la habitación actual del jugador; tocar la casilla del peón también la selecciona.
- La representación de peones e indicadores de cantidad de enemigos conserva las reglas de la cuadrícula.
- Nunca se muestra identidad, orientación, salidas ni contenido de habitaciones ocultas antes de revelarlas. La orientación interna se asigna automáticamente durante la generación y permanece oculta hasta que la habitación se revele. No existe una vista previa provisional de la cara de una habitación oculta.
- El detalle contextual no debe reservar permanentemente una franja de pantalla ni reducir innecesariamente el área de la cuadrícula; en móvil puede presentarse como panel compacto superpuesto o desplegable, sin tapar controles esenciales.

**Listado de enemigos activos**

En la sección de Enemigos de la pestaña Mazmorra aparece una lista vertical de los enemigos activos:

- Cada ficha muestra el nombre y las estadísticas del enemigo.
- El fondo o tono de cada ficha debe corresponder al color asignado al peón de ese enemigo en la cuadrícula.
- Al tocar una ficha de enemigo, la interfaz se desplaza hasta la cuadrícula de la mazmorra y el peón correspondiente parpadea para que el jugador pueda localizarlo visualmente.
- La identificación debe corresponder al enemigo seleccionado, incluso si hay varios enemigos activos en la misma habitación o en habitaciones distintas.

**Rotación de la vista del mapa — CONFIRMADO.** El jugador puede girar la presentación visual de la cuadrícula para facilitar su lectura. Esta operación solo transforma la vista: no modifica las coordenadas lógicas, la orientación registrada de las habitaciones, sus conexiones, sus salidas ni las rutas legales. La orientación física de las habitaciones se asigna automáticamente durante la generación conforme a la sección 5.1; no es una acción del jugador. Las dimensiones de las casillas deben mantenerse uniformes al rotar y en todos los tamaños de pantalla.

**Movimiento visual del peón del jugador**

Al realizar una acción de movimiento, la interfaz debe conservar el procedimiento de selección y confirmación de movimiento definido en las reglas de movimiento y en el prototipo histórico de Fateweaver, adaptándolo a la estructura actual:

1. El jugador selecciona una casilla adyacente conectada con la habitación que ocupa.
2. La interfaz presenta la opción de movimiento correspondiente.
3. El jugador selecciona el dado que va a consumir y confirma la acción.
4. Si la habitación de destino todavía no está revelada, al confirmar el movimiento se revela con la orientación preasignada por el generador. No se muestra un selector ni se solicita una confirmación adicional de orientación.
5. El peón del jugador no debe cambiar instantáneamente de una casilla a otra: debe desplazarse de forma visible y rápida desde la posición anterior hasta el centro de la nueva habitación mediante una animación breve.
6. Durante el desplazamiento animado no se deben permitir nuevas acciones que puedan interferir con el movimiento. Al terminar, la interfaz refleja la posición final del personaje y permite continuar conforme a las reglas de resolución de la habitación.

La animación es una presentación visual del movimiento ya validado; no altera el coste, los puntos de movimiento, la conexión entre habitaciones, la resolución de enemigos o trampas ni ninguna otra regla mecánica. Debe adaptarse al tamaño y disposición de la cuadrícula en las distintas pantallas para que el peón llegue a la casilla correcta. La duración orientativa es de **250–350 milisegundos**, ajustable durante la implementación para obtener un desplazamiento rápido pero perceptible.

**Presentación visual de eventos al comenzar cada turno**

Al terminar un turno, el marcador del track avanza conforme a las reglas temporales. Antes de permitir la tirada inicial de dados del turno siguiente, la pantalla principal debe presentar el nuevo turno y resolver visualmente, en el orden correspondiente, las comprobaciones y los eventos de inicio definidos en las reglas del track.

1. Al finalizar los turnos **6 y 12**, se comprueba y resuelve el objetivo de la etapa que termina antes de iniciar el turno siguiente. La interfaz presenta la notificación correspondiente y no permite comenzar la tirada del siguiente turno hasta completar la resolución. El turno 13 comienza con ambos objetivos desactivados y, tras la transición, se invoca al Juez conforme a su ficha.
2. Después se muestra una notificación que identifica el número del nuevo turno e indica si hay un evento programado.
3. Si el turno no tiene evento, la notificación lo indica expresamente y no se reproduce ninguna animación de evento.
4. Si hay evento, la pestaña Mazmorra presenta la animación correspondiente:
   - **Generación de enemigo:** se muestra la cuadrícula y aparece un nuevo peón enemigo en la Cámara del Juez. El peón realiza un pequeño parpadeo para destacar su aparición. En el turno 13, cuando se genera el Juez, su peón también se destaca mediante ese parpadeo.
   - **Activación de enemigos:** se representa el movimiento de cada enemigo activo de forma individual y secuencial, utilizando la misma animación de desplazamiento definida para el movimiento del jugador. Si un enemigo alcanza una posición desde la que realiza un ataque, primero parpadea el peón de ese enemigo y después parpadea el peón del jugador para indicar que ha recibido el ataque. Se completa la secuencia de un enemigo antes de animar al siguiente; no se deben mover todos simultáneamente.
   - **Fortalecimiento:** el borde rojo de los peones de todos los enemigos normales parpadea aproximadamente tres veces y después vuelve a su apariencia normal. El Juez no participa en esta animación ni recibe el fortalecimiento.
5. Una vez completadas las notificaciones y todas las animaciones del evento, se muestra la pantalla **Tejido de dados** para que el jugador realice la tirada inicial.

Estas animaciones comunican visualmente los cambios de estado que ya se han resuelto mediante las reglas del juego. No modifican resultados, orden de activación, movimiento, daño, estadísticas ni efectos mecánicos. La secuencia debe impedir que el jugador inicie la tirada o realice acciones mientras se están presentando las notificaciones y animaciones de inicio de turno.

**Consulta contextual de habitaciones — definición vigente**

La cuadrícula es el tablero central de la pestaña **Mazmorra**. No existe un visor de habitación permanente, una tarjeta fija de habitación actual ni una sección independiente para consultar habitaciones. La información de una habitación se presenta en una ventana contextual que solo se crea cuando el jugador solicita consultar una habitación revelada.

- Al seleccionar la habitación ocupada por el jugador, se abre la ventana contextual con su nombre, orientación, conexiones/salidas visibles, estado y las interacciones que correspondan.
- Al seleccionar una habitación revelada que no está ocupada, se abre una ventana de consulta. Esta puede mostrar su información conocida, pero sus interacciones no se pueden ejecutar desde allí.
- Una habitación conectada que puede ser destino de movimiento se trata como una selección de destino, no como una consulta: queda resaltada en el tablero, pero el peón no se mueve y la habitación no se revela por el mero hecho de seleccionarla. El movimiento solo se completa mediante el procedimiento de confirmación definido en las reglas de movimiento.
- Si una habitación revelada no puede ser destino legal en el estado actual, su selección sirve para consultarla; no concede movimiento ni permite actuar desde ella.
- La ventana contextual se cierra mediante su control de cierre, al pulsar fuera de ella o con la tecla Escape. Al cerrarla, el foco vuelve al elemento que la abrió cuando siga disponible.
- El control **Mi ubicación** cierra la ventana contextual, cancela cualquier destino pendiente, devuelve la selección a la habitación ocupada y desplaza el tablero hasta ella. Tocar la habitación ocupada también permite consultarla.
- La ventana contextual no debe reservar espacio permanente ni reducir el área del tablero. Debe presentarse como una capa superpuesta, legible y adaptable a escritorio y móvil.

**Reglas de interacción y límites de selección**

- Las interacciones propias de una habitación solo pueden ejecutarse cuando el personaje ocupa esa habitación y se cumplen las condiciones mecánicas de la acción.
- La consulta de una habitación distinta de la ocupada es exclusivamente informativa: sus controles de interacción deben omitirse o aparecer deshabilitados con una explicación clara. No debe existir una vía para ejecutar una interacción de sala a distancia.
- La selección remota de un enemigo para combatir es una excepción específica del sistema de combate, no una interacción general de habitación. Solo se permite si ese enemigo es un objetivo legal conforme al alcance, la línea de visión y las demás reglas de combate.
- Los enemigos visibles pueden seleccionarse individualmente desde sus peones. La interfaz puede ofrecer acciones contextuales válidas, como combatir cuando el enemigo sea un objetivo legal o localizar su ficha en la lista de enemigos activos. La selección no altera por sí misma su posición ni su estado.
- El peón verde del jugador es un control de navegación: al tocarlo se abre la pestaña **Personajes**. Esta acción no abre Objetivos ni modifica el estado de objetivos. Tocar la casilla ocupada fuera del peón mantiene la consulta contextual de la habitación.
- No se colocan botones permanentes de interacción en todas las habitaciones. La cuadrícula mantiene su función espacial; la consulta y las acciones se muestran solo cuando el jugador selecciona el elemento correspondiente.

**Presentación visual de habitaciones y tablero**

- El tablero conserva una cuadrícula lógica de **4 × 4** con casillas uniformes y conexiones representadas únicamente cuando son válidas según el estado real del mapa.
- Las habitaciones ocultas muestran un reverso uniforme gris con un símbolo de puerta. No muestran nombre, tipo, número, icono de contenido, orientación, salidas ni ninguna otra pista que permita deducir su identidad.
- La cara de una habitación oculta aparece únicamente cuando se revela al confirmar la entrada. La orientación ya fue asignada durante la generación; no hay vista previa provisional ni selector de orientación.
- Las habitaciones reveladas usan una plantilla visual común, con el tipo de sala identificable mediante su color y elementos gráficos. La paleta confirmada es: Cámara del Juez en naranja; sala de enemigos en rojo; trampa activa en verde; trampa desactivada en un verde más claro y apagado; sala de objetivo en azul claro; sala de interacción en un tono gris azulado.
- Los fondos de las habitaciones utilizan un degradado radial suave, más luminoso hacia el centro y más oscuro hacia los bordes. El estilo es plano y limpio, sin texturas ni patrones que compitan con la información.
- La diferencia entre una trampa activa y una desactivada debe ser perceptible sin depender exclusivamente del color; el estado debe conservar una señal visual coherente cuando se consulte la habitación.
- La habitación ocupada por el jugador se destaca con un borde claramente visible, sin ocultar el color ni el contenido de la sala.
- Los pasillos muestran solo conexiones recíprocas confirmadas por el motor. Las conexiones junto a la posición del jugador pueden recibir mayor iluminación para facilitar la lectura, sin sugerir conexiones inexistentes.
- Los colores de habitación describen el tipo o estado conocido de la sala; nunca deben revelar contenido de habitaciones ocultas.

**Muros compartidos y puertas de conexión — requisito visual confirmado**
- La cuadrícula 4 × 4 se representa como una construcción continua: los muros de habitaciones contiguas se tocan y no quedan franjas huecas entre casillas.
- La mampostería utiliza piezas rectangulares geométricas, planas y discretas. No se añaden texturas fotográficas, grietas ni ruido visual. El suelo interior conserva el degradado radial aprobado, con el centro más luminoso y los bordes más oscuros.
- Cada conexión física se representa como una puerta abierta centrada en el muro compartido. La abertura ocupa entre el **10 % y el 15 %** del ancho de la habitación; su profundidad queda limitada al espesor del muro y nunca se extiende sobre el suelo interior.
- Las habitaciones ocultas no muestran puertas, salidas ni información de conexión. Si una habitación revelada conecta con una habitación oculta, la abertura se dibuja únicamente en el tramo de muro perteneciente a la habitación revelada. Al revelar también la habitación vecina, ambas aberturas deben coincidir exactamente.
- Solo se representan conexiones físicas reales y recíprocas del mapa. No se dibujan puertas hacia fuera de la cuadrícula ni en lados sin conexión válida.
- Las puertas son huecos visuales en la mampostería, no controles, corredores superpuestos ni elementos que alteren movimiento, alcance, orientación o conectividad.

**Reverso de habitaciones ocultas**

El reverso de todas las habitaciones ocultas debe ser visualmente uniforme. No se permite variar el reverso según el contenido real de la carta. La identidad, orientación, salidas y contenido permanecen ocultos hasta que la habitación se revele al completar un movimiento o mediante una interacción que permita revelarla a distancia. No existe un estado de vista previa provisional de la cara de una habitación.

**Movimiento y rotación de la vista**

- Seleccionar una habitación conectada fija un destino pendiente; no mueve al personaje por sí solo.
- El jugador sigue el procedimiento mecánico de movimiento: dispone de puntos de movimiento o consume el dado que corresponda y confirma la acción. Si el destino está oculto, se revela con la orientación que el generador ya le asignó; el jugador no elige ni confirma su orientación.
- La orientación física de la carta se asigna durante la generación y puede ser de 0°, 90°, 180° o 270°, conforme a la sección 5.1. La rotación conserva exactamente las entradas originales de la ficha; no se permiten entradas ni conexiones artificiales.
- La rotación de la vista completa del tablero es una preferencia visual independiente. No cambia coordenadas lógicas, orientación física de las cartas, conexiones, salidas, distancias, rutas legales ni posición del personaje.
- El control **Mi ubicación** facilita regresar visualmente a la habitación ocupada; no concede movimiento ni cambia la posición lógica del personaje.
- Las animaciones de desplazamiento, cuando estén implementadas, son exclusivamente visuales y no sustituyen la confirmación ni alteran costes, puntos de movimiento o resolución de la habitación.

**Desplazamiento y adaptación a pantallas**

- El tamaño de las habitaciones debe ser uniforme y suficientemente amplio para distinguir nombre, tipo, peones y conexiones sin saturar cada casilla.
- En pantallas estrechas, el tablero conserva un tamaño legible y se presenta dentro de un contenedor desplazable tanto horizontal como verticalmente. No se debe comprimir la cuadrícula hasta volver ilegibles las habitaciones.
- Los controles de movimiento, rotación de la vista y ubicación permanecen fuera del área desplazable del tablero, de modo que no desaparezcan al desplazarse por la cuadrícula.
- Los controles deben disponer de áreas táctiles cómodas, mantener contraste suficiente y no cubrir información esencial. La ventana contextual debe ajustarse al ancho disponible y permitir consultar su contenido sin perder el acceso al cierre.
- El desplazamiento automático hasta la habitación ocupada o una ficha de enemigo es una ayuda de navegación visual; no modifica el estado de la partida.

**Listado de enemigos activos**

La lista de enemigos activos permanece disponible dentro de la pestaña Mazmorra, separada del tablero. Cada ficha muestra el nombre y las estadísticas correspondientes al estado real del enemigo, así como las acciones que sean legales en ese momento. Al localizar un enemigo desde la lista, la interfaz desplaza el tablero hasta su habitación y destaca el peón correspondiente. Al seleccionarlo desde el tablero, puede localizarse su ficha. La identidad de cada instancia debe conservarse aunque existan enemigos del mismo tipo o varios enemigos en una misma habitación.

Cuando haya más de un enemigo en una habitación, se conserva un indicador numérico con la cantidad real de enemigos presentes. Al consultarlo, se pueden mostrar sus nombres. Cuando solo haya uno, no se necesita el indicador de grupo. La lista, los peones y el indicador deben permanecer sincronizados.

**Presentación visual de eventos al comenzar cada turno**

Al terminar un turno, el marcador del track avanza conforme a las reglas temporales. Antes de permitir la tirada inicial de dados del turno siguiente, la pantalla principal puede presentar las notificaciones y animaciones secuenciales de los eventos de inicio definidos en las reglas del track:

1. Al finalizar los turnos **6 y 12**, se comprueba y resuelve el objetivo de la etapa que termina antes de iniciar el turno siguiente. El turno 13 comienza con ambos objetivos desactivados y, tras la transición, se invoca al Juez conforme a su ficha.
2. Se muestra una notificación que identifica el número del nuevo turno e indica si hay un evento programado.
3. Si el turno no tiene evento, la notificación lo indica y no se reproduce una animación de evento.
4. Si hay evento, la pestaña Mazmorra puede representar visualmente la generación de enemigos, la activación/movimiento de enemigos y el fortalecimiento conforme a la secuencia ya resuelta por el motor. Las animaciones no cambian el orden, los resultados, el movimiento, el daño ni las estadísticas.
5. La tirada del turno siguiente solo queda disponible cuando se han completado las resoluciones obligatorias y sus notificaciones.

**Límite de alcance y coherencia**

- Esta sección define presentación, consulta y navegación. No modifica las reglas mecánicas de construcción del mapa, revelación, movimiento, orientación, combate, enemigos, trampas ni objetivos.
- El motor de dominio es la única fuente de verdad para posiciones, identidades, conexiones, estados, estadísticas, costes, objetivos legales y disponibilidad de interacciones.
- La interfaz no debe mantener copias independientes de esos datos ni permitir acciones que omitan costes, requisitos, pruebas o consecuencias.
- Las decisiones visuales aquí confirmadas no autorizan a revelar información de habitaciones ocultas ni a cambiar las reglas de exploración.
- Los detalles gráficos no especificados pueden evolucionar durante la implementación siempre que respeten estas condiciones y no introduzcan información mecánica nueva.

### 2.6. Pestaña Personaje

**CONFIRMADO — ESTRUCTURA Y COMPORTAMIENTO DE INTERFAZ.** La pestaña **Personaje** es principalmente informativa. Permite consultar de forma organizada la identidad, los atributos y el estado, el equipo equipado, los fragmentos de destino y los efectos activos del personaje. No funciona como un inventario general ni como una pantalla de gestión habitual de objetos.

**Organización del contenido**

La pestaña se divide en cinco secciones, presentadas de forma vertical dentro del área principal:

1. **Identidad**
   - Muestra la raza del personaje.
   - Muestra el nombre de su habilidad racial y una descripción de su funcionamiento.
   - La información mecánica debe proceder del catálogo de razas y no mantener una definición paralela que pueda contradecirlo.

2. **Atributos y estado**
   - Muestra los HP actuales y máximos.
   - Muestra la experiencia (XP) acumulada.
   - Muestra la distribución de dados del personaje, conservando los colores identificativos de cada dado.
   - Los valores deben reflejar el estado real y actualizado de la partida.

3. **Equipo equipado**
   - Muestra las piezas que el personaje lleva equipadas en sus espacios de mano, armadura y accesorio.
   - Cada pieza se presenta de forma individual, con su nombre, representación visual y estadísticas o efectos relevantes.
   - La disposición debe respetar las ranuras y restricciones reales del equipo. Un arma de dos manos ocupa ambos espacios de mano y no debe representarse como dos piezas independientes.
   - No se muestran espacios de inventario general ni piezas que el personaje no conserve equipadas.

4. **Fragmentos de destino**
   - Muestra exactamente **cuatro espacios fijos**, correspondientes al máximo de fragmentos que el personaje puede obtener durante una partida.
   - Cada fragmento adquirido aparece en uno de esos espacios y muestra su identidad y la información relevante de su efecto.
   - Los espacios todavía vacíos permanecen visibles y diferenciados de los ocupados, para que el jugador pueda reconocer cuántos espacios tiene disponibles.
   - Los fragmentos se colocan en el espacio libre más a la izquierda, conforme al procedimiento de adquisición de la sección 25.4.
   - Los fragmentos adquiridos son permanentes e irreversibles durante la partida: no se pueden desequipar, sustituir ni mover entre espacios.
   - El catálogo y los efectos de los fragmentos se rigen exclusivamente por las reglas correspondientes; esta sección no crea fragmentos ni efectos nuevos.

5. **Efectos activos**
   - Muestra las bonificaciones, penalizaciones y estados temporales que estén afectando actualmente al personaje.
   - Cada efecto debe identificarse con su nombre y una descripción breve de su consecuencia.
   - La lista se actualiza automáticamente cuando un efecto comienza, cambia o termina. No deben mostrarse efectos que ya no estén activos.

**Navegación interna de Personaje**

La pestaña incluye un menú desplegable lateral flotante, independiente del control global de navegación entre pestañas definido en la sección 2.5. Su función es facilitar el desplazamiento entre las cinco secciones internas de Personaje.

- El menú se presenta mediante un botón flotante compacto situado junto al lateral de la pantalla.
- Al tocarlo, despliega una lista vertical con las cinco secciones: **Identidad**, **Atributos y estado**, **Equipo equipado**, **Fragmentos de destino** y **Efectos activos**.
- Cada opción incluye un icono y el nombre de la sección.
- Al seleccionar una opción, la vista se desplaza hasta la sección correspondiente y el menú se cierra automáticamente.
- Al volver a tocar el botón principal con el menú abierto, este se cierra sin cambiar de sección.
- El menú se superpone al contenido y no reserva una columna permanente ni desplaza o redimensiona las secciones.
- Debe adaptarse a pantallas móviles, mantener contraste y tamaño táctil adecuados y evitar cubrir información o controles importantes.

**Gestión contextual al obtener equipo nuevo**

La pestaña Personaje no contiene un inventario general ni ofrece una gestión manual habitual para desequipar piezas. Cuando el jugador obtiene una pieza de equipo y las reglas requieren decidir cómo incorporarla, la aplicación abre una ventana o panel contextual de gestión de equipo.

- La ventana presenta la nueva pieza y permite consultar sus características.
- Cuando corresponda, muestra la comparación con la pieza equipada en la ranura compatible.
- Permite tomar la decisión de equipar o resolver la nueva pieza de acuerdo con las reglas de recompensa, ranuras y compatibilidad del equipo.
- La ventana debe respetar todas las restricciones de manos, armadura y accesorios. No puede ofrecer configuraciones ilegales.
- La ventana se abre sobre la interfaz actual, sin enviar al jugador a una pantalla de inventario ni obligarlo a abandonar la acción o fase en curso.
- Al confirmar la decisión, se cierra la ventana y el jugador regresa exactamente al contexto anterior. No reinicia el turno, no altera los dados ni avanza la fase por el mero hecho de gestionar el equipo.
- Esta ventana contextual no constituye un inventario general ni implica que el jugador pueda conservar piezas sin equipar, salvo que otra regla de recompensa lo establezca expresamente.

**Presentación visual**

Como referencia de composición, las cinco secciones se presentan en paneles diferenciados y ordenados verticalmente. El equipo equipado y los fragmentos pueden mostrarse mediante tarjetas individuales. Los cuatro espacios de fragmentos deben tener el mismo tamaño y permanecer alineados, tanto si están ocupados como si están vacíos. El menú lateral flotante permite saltar entre secciones sin ocupar espacio permanente.

La interfaz debe mantener coherencia visual con la pestaña Mazmorra y con el estilo general de la aplicación, pero debe aprovechar el espacio completo disponible: la barra fija de estado descrita en la sección 2.5 es exclusiva de Mazmorra y no aparece en Personaje.

**Límite de alcance**
- En la versión actual no hay consumibles; por tanto, Personaje no incluye una sección de consumibles ni controles para utilizarlos.
- Esta sección define la estructura informativa y el comportamiento de navegación y gestión contextual. No inventa estadísticas, piezas, fragmentos, efectos ni reglas de equipo.
- La pestaña refleja los datos de la ficha única del personaje definida en la sección 3. No mantiene copias independientes de estadísticas o efectos.
- Los detalles gráficos no especificados —como ilustraciones definitivas, tipografía, dimensiones exactas y animaciones— pueden concretarse durante la implementación sin alterar estos requisitos.



### 2.7. Pestaña Objetivos

**CONFIRMADO — ESTRUCTURA Y COMPORTAMIENTO DE INTERFAZ.** La pestaña **Objetivos** es principalmente informativa. Permite consultar el track completo de destino, el objetivo activo, el objetivo de la siguiente etapa y la información del Juez. No sustituye ni reproduce las interacciones mecánicas y narrativas propias de las Salas de Objetivo ni de la Cámara del Juez.

**Track de destino**

- El track ocupa la parte superior y constituye el elemento visual principal de la pestaña.
- Se presenta dividido claramente en tres bloques consecutivos de seis turnos, correspondientes a las etapas I, II y III.
- El track es fijo e idéntico en todas las partidas. Todos los eventos y sus símbolos permanecen visibles desde el comienzo; no se revelan progresivamente.
- Los eventos de cada turno y su secuencia son los definidos en la sección 8.2. La interfaz debe consultar esa definición y no mantener una secuencia visual o mecánica independiente.
- Los objetivos asignados a las etapas I y II se seleccionan para cada partida conforme a la sección 24.5. La etapa III siempre corresponde al enfrentamiento con el Juez.
- Cada recuadro de turno muestra su número y un símbolo que identifica el evento correspondiente. Los símbolos gráficos concretos pueden definirse visualmente, pero deben distinguir de forma consistente: ausencia de evento, generación, activación y fortalecimiento.
- Los turnos completados se muestran visualmente atenuados; el turno actual se destaca con un borde o tratamiento visual claramente reconocible; los turnos futuros conservan sus símbolos visibles y legibles.
- El track se actualiza automáticamente al avanzar el marcador de turno. La presentación visual no altera el orden ni el momento de resolución de los eventos descritos en la sección 8.

**Tarjetas de objetivos**

Debajo del track se muestran las tarjetas informativas de los objetivos de las etapas I y II:

- La tarjeta del objetivo activo ocupa la posición principal y recibe el mayor énfasis visual.
- La tarjeta del objetivo de la siguiente etapa permanece visible debajo, con menor énfasis visual, pero muestra desde el comienzo toda su información. No se ocultan su descripción, condiciones ni pasos por estar todavía inactivo.
- Cada tarjeta muestra el nombre del objetivo, su descripción completa, sus condiciones y pasos, el progreso de cada paso y los turnos restantes de su etapa.
- Los pasos y sus indicadores de progreso se actualizan automáticamente a partir del estado real del objetivo. La pestaña no permite marcar pasos manualmente.
- La tarjeta identifica el estado del objetivo, según corresponda: pendiente, activo, completado o fallido.
- Al comenzar el turno 7, después de que al finalizar el turno 6 se haya evaluado y resuelto el Objetivo I y se haya activado el Objetivo II conforme a la sección 8.6, la tarjeta del Objetivo II pasa a la posición principal y recibe el énfasis visual. La tarjeta del Objetivo I deja de ser la principal y queda atenuada.
- La información de estas tarjetas es de consulta. Las interacciones específicas de cada objetivo siguen realizándose en las salas e interfaces definidas para ese objetivo.

**Tarjeta informativa del Juez**

- La tarjeta del Juez también permanece visible desde el comienzo de la partida, con menor énfasis visual mientras no haya llegado su etapa.
- Muestra la identidad del Juez seleccionado para la partida y su descripción.
- Presenta sus estadísticas base y sus valores actuales: vida actual y máxima, ataque, defensa, daño de activación y daño de contraataque, siempre que esos atributos estén definidos para el Juez seleccionado.
- Los valores base y los incrementos acumulados deben distinguirse visualmente. Los valores actuales reflejan todas las modificaciones aplicables y no se calculan mediante una copia independiente de las estadísticas del Juez.
- Incluye un registro individual de los objetivos incumplidos. Cada entrada identifica la etapa/objetivo que fracasó y muestra la penalización que produjo.
- Cada objetivo incumplido concede permanentemente al Juez **+1 al daño de activación, +1 defensa y +1 a cada uno de sus tres valores de contraataque**, conforme a la sección 8.6. Las penalizaciones se acumulan si fracasan ambos objetivos; no se sustituyen entre sí.
- Incluye un resumen de los incrementos acumulados, mostrando por separado el total añadido a ataque, defensa y contraataque.
- La vida actual se actualiza durante el combate. Las estadísticas y los incrementos se actualizan automáticamente cuando se aplica una penalización u otro efecto que modifique al Juez.
- La tarjeta muestra el estado del Juez: **pendiente**, **generado** o **derrotado**.
- Al comenzar el turno 13, después de que al finalizar el turno 12 se haya evaluado y resuelto y desactivado el Objetivo II, y una vez generado el Juez conforme a la sección 8, la tarjeta del Juez pasa a ocupar la posición principal y recibe el mismo nivel de énfasis visual que tenía la tarjeta del objetivo activo.
- La tarjeta es informativa y no sustituye las interacciones de la Cámara del Juez. Tampoco debe revelar ubicaciones físicas de salas, objetivos o elementos ocultos de la mazmorra.

**Fuente de información y coherencia**

- El track obtiene sus turnos y eventos de la definición central de la sección 8.
- Las tarjetas de objetivos obtienen sus textos, condiciones y pasos de los datos del objetivo seleccionado y de su estado real durante la partida.
- La tarjeta del Juez obtiene la identidad y las estadísticas del Juez seleccionado, así como las modificaciones y el estado registrados en la partida.
- No deben existir valores, contadores ni estados paralelos mantenidos exclusivamente por la interfaz. La pestaña refleja la fuente única de verdad de las reglas y del estado de la partida.
- Esta sección define la organización y el comportamiento informativo de la pestaña; no inventa estadísticas para los Jueces ni completa las fichas que permanecen pendientes de diseño en la sección 25.1.

### 2.8. Configuración global de la aplicación

**CONFIRMADO — ALCANCE DEL CONTROL FLOTANTE DE CONFIGURACIÓN.** La aplicación tendrá un único botón flotante de configuración, separado de la navegación principal y de los controles propios de la partida. Su función exclusiva será reunir preferencias globales de presentación y funcionamiento de la aplicación.

- El botón abrirá un panel compacto superpuesto al contenido, sin reservar espacio permanente ni desplazar la vista activa.
- La sección **Apariencia** permitirá cambiar el tema visual. La selección del tema dejará de ocupar un botón flotante independiente y pasará a estar dentro de este panel.
- El panel podrá incorporar preferencias globales adicionales, como volumen general, música, efectos de sonido y opciones de accesibilidad o presentación, cuando esas funciones existan.
- El control no será un centro de gestión de partida ni un menú de acciones del juego. No incluirá guardar/cargar partida, tiempo de ejecución, duración de la partida, estadísticas del jugador ni controles de turno, personaje, mazmorra, combate u objetivos.
- El **Registro de partida** seguirá siendo el historial cronológico de acontecimientos del juego —tiradas, movimientos, ataques, daños, recompensas, objetivos y finales—, pero su acceso se incorporará como herramienta de consulta dentro de Configuración. El registro mantendrá su fuente de datos y podrá consultarse y cerrarse sin alterar el estado ni la posición de la partida. Esta ubicación es solo de acceso: no convierte el historial en una preferencia global. Las herramientas de diagnóstico técnico, si se exponen en algún momento, se distinguirán expresamente del historial de acontecimientos de la partida.
- Las funciones que todavía no estén implementadas no se mostrarán como controles inactivos o promesas funcionales; se incorporarán cuando tengan un comportamiento real definido.

El botón y su panel deberán ser compactos, adaptables a móviles y no cubrir controles esenciales. El panel se cerrará al elegir una preferencia o al volver a pulsar el botón principal. La implementación visual concreta y el orden de sus opciones podrán ajustarse sin ampliar su alcance funcional.

**Separación obligatoria de responsabilidades:** la navegación global cambia entre Mazmorra, Personaje, Objetivos y Ayuda; la navegación interna de Mazmorra lleva a sus subsecciones; el botón de configuración modifica preferencias globales. Ninguno sustituye ni absorbe las funciones de los otros controles.
 
## 3. La ficha del personaje es la fuente única de verdad

**ARQUITECTURA OBLIGATORIA.** Todo lo que el jugador es, tiene equipado, puede utilizar o mantiene activo debe estar centralizado en una única ficha de personaje.

El combate, la exploración, el inventario, la progresión y la interfaz no deben mantener copias independientes del equipamiento, dados, efectos o estadísticas del personaje. Cada subsistema consulta y actualiza la misma ficha.

### 3.1. Contenido de la ficha

La estructura lógica de la ficha debe contemplar:

**Identidad**
- Identificador del personaje.
- Raza seleccionada.
- No existen clases seleccionables; el personaje elige una raza.
- Nombre, si se utiliza.
- Características y efectos raciales.

**Dados**
- Dados iniciales concedidos por la raza/personaje.
- Dados actuales de la partida.
- Color y valor de cada dado.
- Estado de cada dado: disponible, asignado, agotado u otro estado que se defina.
- Relances disponibles.
- Modificadores que alteren el conjunto de dados.

**Ranuras de equipo**
- Mano principal.
- Mano secundaria.
- Armadura.
- Espacios de accesorios.
- Cualquier ranura adicional concedida por efectos.

**Estado y recursos**
- HP actual y máximo.
- XP actual y nivel, si corresponde.
- Recursos adicionales que se definan.
- Posición actual en la mazmorra.

**Efectos activos**
- Efectos raciales.
- Bonificaciones de conjuntos.
- Efectos permanentes de accesorios.
- Efectos permanentes de armaduras, armas y escudos.
- Efectos temporales, estados, penalizaciones y modificadores de turno.

**Referencias de equipo**
- Identificador de la pieza equipada.
- Datos de catálogo que describen la pieza.
- Estado de activación o carga cuando una pieza tenga un estado propio, si esa mecánica se incorpora.
- Nunca duplicar manualmente en la ficha valores que ya pertenecen al catálogo; almacenar la referencia y calcular los valores derivados.

### 3.2. Reglas de las ranuras de equipo

**Manos**
- El personaje tiene exactamente dos espacios de mano: mano principal y mano secundaria.
- Puede equipar dos armas de una mano, una en cada espacio.
- Puede equipar un arma de una mano en la mano principal y un escudo en la mano secundaria.
- Los escudos solo pueden equiparse en la mano secundaria; nunca ocupan la mano principal.
- Un arma de dos manos ocupa ambos espacios de mano e impide equipar cualquier otra arma o escudo.
- El Escudo Ligero es una pieza de mano secundaria y no puede ocupar la mano principal como arma.

**Armadura**
- El personaje tiene un único espacio de armadura.
- Las armaduras ligeras y pesadas ocupan ese mismo espacio; nunca pueden equiparse dos armaduras simultáneamente.
- Equipar una armadura sustituye la que ya ocupe el espacio.

**Accesorios**
- El personaje tiene un único espacio de accesorio por defecto, por lo que solo puede llevar un accesorio equipado a la vez.
- La excepción es el conjunto Mago: al tener equipadas al menos dos piezas de ese conjunto, concede **un espacio de accesorio adicional**. Con esa bonificación activa, el personaje puede llevar dos accesorios.
- Si deja de cumplir el requisito de dos piezas Mago, pierde el espacio adicional. Si tiene dos accesorios equipados, el jugador debe escoger cuál de los dos descarta; el otro permanece equipado en el único espacio disponible. La elección se confirma antes de aplicar el cambio de equipo.

La validación de compatibilidad debe realizarse en la ficha/personaje al equipar o desequipar. No debe depender de que una pantalla o modal recuerde aplicar una restricción.

### 3.3. Presentación obligatoria del equipo en combate

La interfaz de combate debe mostrar exclusivamente el equipo que realmente está equipado en la ficha:

- **Arma a dos manos:** mostrar únicamente esa arma en la sección de armas. No mostrar una segunda arma ni un escudo.
- **Arma de una mano + arma de una mano:** mostrar ambas armas, cada una con su espacio de asignación.
- **Arma de una mano + escudo:** mostrar el arma principal y el escudo en la mano secundaria.
- **Armadura:** mostrar siempre la armadura equipada con su espacio de dado de defensa.
- **Accesorios y conjuntos:** sus efectos se aplican desde la ficha; la interfaz puede mostrar un resumen de efectos activos, pero no crear ranuras de ataque que no correspondan.

La interfaz no debe ofrecer una pieza no equipada ni permitir asignar dados a un espacio inexistente.

### 3.4. Separación de datos, estado y cálculos

La aplicación debe separar:

1. **Catálogos:** definiciones de razas, equipo, enemigos, habitaciones, efectos y demás contenido estático.
2. **Estado del personaje/partida:** equipo equipado, HP, dados actuales, XP, posición, enemigos activos, trampas desactivadas, objetivos, etc.
3. **Valores calculados:** ataque, defensa, alcance efectivo, bonificaciones de conjuntos, espacios disponibles y efectos acumulados.

Los valores calculados se derivan de catálogos y estado actual. No se mantienen copias manuales que puedan quedar desactualizadas.

### 3.5. Responsabilidad de los subsistemas

- **Combate:** consulta ficha y catálogo; determina qué piezas pueden actuar, valida dados, alcance y objetivos, calcula ataques/defensa y actualiza el estado.
- **Exploración:** consulta dados, efectos y recursos de la ficha; actualiza posición y estado.
- **Inventario:** valida ranuras y modifica el equipo de la ficha.
- **Progresión:** modifica XP, nivel y efectos que correspondan.
- **Interfaz:** representa el estado real; no decide reglas de juego por su cuenta.

Ningún subsistema puede inventar, duplicar o mantener por separado información que pertenece al personaje.

### 3.6. Catálogo de razas y habilidades raciales

**CONFIRMADO.** Todas las razas comienzan con exactamente cinco dados. Las habilidades se comprueban al inicio del turno, después de completar los relances y seleccionar las combinaciones que se utilizarán, salvo que la propia habilidad especifique una resolución posterior dentro de esa fase.

Las ventajas temporales duran el turno en que se activan y desaparecen al finalizarlo. Los efectos instantáneos, como la curación de la HADA, no son temporales.

| Raza | Dados iniciales | HP inicial |
|---|---|---:|
| Humano | 2 rojos, 1 verde, 2 azules | 10 |
| Elfo | 1 rojo, 2 verdes, 2 azules | 10 |
| Enano | 2 rojos, 2 verdes, 1 azul | 12 |
| Semiorco | 3 rojos, 1 verde, 1 azul | 12 |
| Gnomo | 1 rojo, 1 verde, 3 azules | 10 |
| HADA | 1 rojo, 3 verdes, 1 azul | 11 |

#### Humano — Adaptabilidad

- **Activación:** conseguir un trío.
- Elegir una de estas dos ventajas para el turno: **+1 ataque** o **+1 defensa**.
- El +1 ataque se suma al resultado final del ataque.
- El +1 defensa se aplica durante todo el turno incluso si el jugador no asigna ningún dado a defender.

#### Elfo — Explorador

- **Activación:** confirmar una escalera de exactamente 3 dados consecutivos. Una escalera de 4 o 5 dados no activa esta habilidad; el jugador decide libremente qué combinación confirmar.
- Durante ese turno, reduce en 1 el valor necesario para **superar** una trampa.
- No reduce los requisitos para desactivar trampas.

#### Enano — Artesano

- **Activación:** después de completar los relances y seleccionar las combinaciones que utilizará, tener al menos dos combinaciones.
- Al activarse, obtiene un objeto nuevo: puede robarlo del mazo de equipo o escoger uno de la pila de descartes.
- Decide si equipa el objeto o lo descarta.
- Si lo equipa y sustituye una pieza, la pieza sustituida pasa al descarte.
- La activación queda registrada para ese turno y solo durante ese turno. Ser Enano, por sí solo, no concede opciones adicionales en otras recompensas de objeto.
- Puede activarse en cada turno en que cumpla la condición.

#### Semiorco — Piel Gruesa

- **Activación:** conseguir un full (un trío y una pareja).
- Reduce en 2 todo el daño recibido durante ese turno, sin importar su origen, incluido el daño de trampas.
- No reduce los costes voluntarios de HP exigidos por habilidades o interacciones.

#### Gnomo — Arcanista

- **Activación:** conseguir una escalera de cinco.
- Tras confirmar la combinación, los cinco dados que la forman quedan activos para el turno.
- Antes de avanzar a la fase de acciones, puede cambiar libremente el valor de cada uno de esos cinco dados al valor que quiera; puede asignar valores repetidos.
- Los valores modificados son los valores que tendrán esos dados durante el turno.
- Los cambios no generan nuevas combinaciones ni permiten activar nuevas habilidades raciales.

#### HADA — Regeneración

- **Activación:** conseguir cinco dados iguales.
- Cura 5 HP.
- La curación se conserva durante la partida; no es un efecto temporal.
- Nunca puede superar el HP máximo del personaje.

---

# PARTE III — PREPARACIÓN Y ESTRUCTURA DE LA MAZMORRA

## 4. Preparación inicial

### 4.1. Selección de equipo inicial

**CONFIRMADO.** El jugador escoge una de estas dos configuraciones iniciales de manos:

1. **Dos armas de una mano:** la mano principal admite un arma base de una mano; la mano secundaria admite otra arma base de una mano o el Escudo Ligero.
2. **Un arma de dos manos:** ocupa la mano principal y la secundaria.

El Escudo Ligero aparece como alternativa dentro de las opciones de la mano secundaria de la primera configuración; no constituye una tercera configuración independiente.
- Solo se pueden escoger las seis armas del equipo base y el Escudo Ligero base. Las armas de conjuntos y las piezas sin conjunto no se ofrecen durante esta selección; se incorporan al mazo conforme a la sección 4.2. El Escudo Ligero solo puede ocupar la mano secundaria.
- Las piezas escogidas deben respetar las ranuras y restricciones de la sección 3.2.
- La **Armadura Ligera** se equipa automáticamente al comienzo y no forma parte de la selección inicial.
- El personaje comienza sin accesorios equipados.
- El personaje comienza con **0 XP**.
- La Armadura Ligera nunca entra en el mazo de equipo.

### 4.2. Mazo de equipo

El mazo se construye con:
- Piezas del equipo base que no fueron escogidas al inicio, excepto la Armadura Ligera (incluye las armas base no elegidas y el Escudo Ligero si no fue escogido).
- Todas las piezas de los conjuntos Guerrero, Ladrón y Mago.
- Todo el equipo sin conjunto.

Todas esas piezas se mezclan en un único mazo. Las piezas iniciales escogidas se excluyen del mazo. Cada pieza debe estar en una única zona: equipada, mazo o descarte.

### 4.3. Recompensas y descarte de equipo

- Al escoger la recompensa Equipo, si quedan cartas en el mazo, se roba una pieza nueva.
- El jugador decide si la equipa o la descarta.
- Si la equipa y el espacio correspondiente está ocupado, la pieza sustituida pasa al descarte.
- El descarte no se baraja para reponer el mazo.
- Si el mazo está agotado, la recompensa Equipo permite escoger una pieza del descarte, como la interacción Buscar.
- Si el mazo y el descarte están vacíos, no se puede obtener equipo por esa vía.
- Buscar permite recuperar una pieza del descarte y equiparla. La pieza sustituida vuelve al descarte.

## 5. Construcción del mapa

### 5.1. Catálogo de habitaciones y orientación

Existen **20 habitaciones normales**. Cada carta conserva como propiedades fijas su nombre, configuración de entradas y tipo/interacciones. La selección aleatoria debe seleccionar cartas completas; no se sortean por separado las entradas, el nombre ni la interacción.

**Distribución de entradas:**

| Configuración | Cantidad |
|---|---:|
| Sur + Este | 2 |
| Sur + Oeste | 3 |
| Norte + Este + Oeste | 6 |
| Sur + Norte + Este | 3 |
| Norte + Sur + Este + Oeste | 6 |
| **Total** | **20** |

**Distribución de interacciones por configuración:**

| Configuración de entradas | Trampas | Enemigos | Solo interacción | Total |
|---|---:|---:|---:|---:|
| Sur + Este | 1 | 0 | 1 | 2 |
| Sur + Oeste | 0 | 1 | 2 | 3 |
| Norte + Este + Oeste | 2 | 1 | 3 | 6 |
| Sur + Norte + Este | 1 | 2 | 0 | 3 |
| Norte + Sur + Este + Oeste | 2 | 2 | 2 | 6 |
| **Total** | **6** | **6** | **8** | **20** |

**Regla de orientación y conexión — GENERACIÓN AUTOMÁTICA:**
- Las entradas impresas en cada habitación son propiedades fijas de su ficha y corresponden al catálogo de la sección 5.4. La generación nunca añade, elimina ni cambia entradas.
- Después de colocar las 16 cartas en las posiciones fijas de la espiral, el generador asigna automáticamente a cada habitación una orientación de **0°, 90°, 180° o 270°**.
- El generador debe encontrar una combinación de orientaciones que haga que las 16 habitaciones sean accesibles desde la Sala del Juez mediante conexiones físicas entre lados contiguos: una conexión existe únicamente cuando ambas habitaciones tienen entradas enfrentadas en el lado compartido.
- La orientación puede cambiar la dirección espacial de las entradas originales, pero no su cantidad ni su configuración relativa. La carta completa gira; no se generan pasillos ni conexiones artificiales.
- La posición de las cartas, el orden de las pilas y la espiral no se modifican para resolver la conectividad.
- La asignación se valida recorriendo las conexiones reales desde la Sala del Juez. No se presenta una mazmorra si alguna de las 16 habitaciones queda inaccesible.
- Si la búsqueda de orientaciones no encuentra una combinación conectada dentro de sus intentos, se descarta esa generación completa y se vuelve a ejecutar el procedimiento normal de selección, formación de pilas y colocación en espiral. El nuevo intento debe respetar las cantidades y posiciones reglamentarias; nunca se recolocan cartas individualmente ni se alteran sus entradas.
- El generador intenta conservar la orientación original de tantas habitaciones como sea posible, girando automáticamente solo las necesarias para obtener una red conectada.
- Las orientaciones quedan fijadas desde la generación y se mantienen durante toda la partida. Las habitaciones ocultas no revelan su identidad, orientación ni entradas en la interfaz.
- Al descubrir una habitación, se revela con la orientación ya asignada. El jugador no gira ni confirma la orientación; conserva la confirmación normal del movimiento cuando corresponda.
- Previsión y Previsión Lejana revelan las habitaciones usando la misma orientación preasignada, sin permitir modificarla.

### 5.2. Preparación del mazo de habitaciones y objetivos

**CONFIRMADO.** La preparación de cada partida utiliza un mazo de 16 cartas:

1. Seleccionar aleatoriamente **13 habitaciones normales** de las 20 disponibles.
2. Separar las 13 habitaciones seleccionadas en los siguientes grupos:
   - **Pila 1 (superior):** 3 habitaciones normales + la Sala del Juez. Barajar las 4 cartas.
   - **Pila 2 (intermedia):** 5 de las 10 habitaciones normales restantes + Objetivo I. Barajar las 6 cartas.
   - **Pila 3 (inferior):** las 5 habitaciones normales restantes + Objetivo II. Barajar las 6 cartas.
3. Colocar la Pila 1 sobre la Pila 2 y ambas sobre la Pila 3, formando un único mazo de 16 cartas.

La Sala del Juez puede quedar en cualquiera de las cuatro primeras posiciones del mazo. El Objetivo I queda en una de las posiciones 5–10 y el Objetivo II en una de las posiciones 11–16. La Sala del Juez es la única carta que se coloca boca arriba al preparar el mapa y constituye la posición inicial del jugador. No se presupone que sea la primera carta ni que ocupe el centro de la espiral.

### 5.3. Colocación de las 16 cartas en espiral

Las 16 cartas se asignan, en el orden del mazo preparado en la sección 5.2, a las 16 posiciones de este recorrido fijo. La posición 1 es el punto de referencia desde el que comienza a trazarse la espiral, pero **no está reservada para la Sala del Juez**.

Las cuatro primeras cartas del mazo son las cuatro cartas de la Pila 1, que contiene tres habitaciones normales y la Sala del Juez barajadas. Por tanto, la Sala del Juez puede ocupar aleatoriamente cualquiera de las posiciones 1, 2, 3 o 4 de la espiral. La posición que le corresponda será la posición inicial del jugador. Las otras tres cartas de esa pila ocupan las posiciones restantes entre la 1 y la 4. Las cartas de las pilas 2 y 3 ocupan, en orden, las posiciones 5–10 y 11–16, respectivamente.

Todas las cartas, excepto la Sala del Juez, se colocan boca abajo y se revelan mediante la exploración. La Sala del Juez se coloca boca arriba y el jugador comienza en ella. Después de fijar las 16 posiciones, el generador resuelve y asigna las orientaciones automáticas de la sección 5.1 antes de presentar la partida. La orientación interna de una habitación oculta no se muestra ni se proyecta al jugador.

1. Posición 1: primera posición del recorrido en espiral; contiene la primera carta de la Pila 1, que puede ser la Sala del Juez o una habitación normal.
2. Posición 2: a la derecha de la primera.
3. Posición 3: debajo de la segunda.
4. Posición 4: a la izquierda de la tercera.
5. Posición 5: a la izquierda de la cuarta.
6. Posición 6: encima de la quinta.
7. Posición 7: a la izquierda de la sexta.
8. Posición 8: encima de la séptima.
9. Posición 9: a la derecha de la octava.
10. Posición 10: a la derecha de la novena.
11. Posición 11: debajo de la décima.
12. Posición 12: debajo de la undécima.
13. Posición 13: a la izquierda de la duodécima.
14. Posición 14: a la izquierda de la decimotercera.
15. Posición 15: encima de la decimocuarta.
16. Posición 16: encima de la decimoquinta.

La distribución resultante en una cuadrícula de 4 × 4 es:

| 7 | 8 | 9 | 10 |
|---:|---:|---:|---:|
| 6 | 1 | 2 | 11 |
| 5 | 4 | 3 | 12 |
| 16 | 15 | 14 | 13 |

La posición física de los objetivos y de las salas especiales debe permanecer oculta para el jugador, con la excepción de la Sala del Juez, que se coloca boca arriba y marca la posición inicial. El orden interno de las cartas y la ubicación de los objetivos no se revelan en la interfaz ni en los textos; el jugador descubre las habitaciones explorando y respetando las reglas de orientación y conexión de la sección 5.1.

### 5.4. Catálogo individual de las 20 habitaciones normales

Las siguientes propiedades pertenecen a cada ficha individual y deben conservarse juntas en el catálogo de datos de la aplicación. «Sí» indica que la habitación tiene una entrada en ese lado en su orientación original.

| ID | Habitación | Sur | Norte | Este | Oeste | Tipo | Interacción principal | Interacción secundaria |
|---:|---|:---:|:---:|:---:|:---:|---|---|---|
| 1 | Cámara de los Dardos | Sí | No | Sí | No | Trampa | Prueba automática al entrar: Dardos | Desactivar Dardos (opcional) |
| 2 | Cámara de Recuperación | Sí | No | Sí | No | Solo interacción | Buscar | Ninguna |
| 3 | Vestíbulo del Guardián Errante | Sí | No | No | Sí | Enemigo | Generación automática al revelar la habitación | Buscar |
| 4 | Cámara de los Portales | No | Sí | Sí | Sí | Solo interacción | Teletransportación | Ninguna |
| 5 | Cámara de la Llama Azul | No | Sí | Sí | Sí | Trampa | Prueba automática al entrar: Bola de fuego | Desactivar Bola de fuego (opcional) |
| 6 | Cruce del Acechador | Sí | Sí | Sí | No | Enemigo | Generación automática al revelar la habitación | Buscar |
| 7 | Cámara del Derrumbe | Sí | Sí | Sí | Sí | Trampa | Prueba automática al entrar: Derrumbe | Desactivar Derrumbe (opcional) |
| 8 | Fuente de la Vida | No | Sí | Sí | Sí | Solo interacción | Fuente de curación | Ninguna |
| 9 | Sala del Vigía | No | Sí | Sí | Sí | Enemigo | Generación automática al revelar la habitación | Buscar |
| 10 | Cámara de las Púas | Sí | Sí | Sí | No | Trampa | Prueba automática al entrar: Foso de púas | Desactivar Foso de púas (opcional) |
| 11 | Observatorio del Porvenir | Sí | No | No | Sí | Solo interacción | Previsión Lejana | Ninguna |
| 12 | Cámara del Cazador | Sí | Sí | Sí | Sí | Enemigo | Generación automática al revelar la habitación | Buscar |
| 13 | Sala del Destino Inestable | No | Sí | Sí | Sí | Trampa | Prueba automática al entrar: Inestabilidad del destino | Desactivar Inestabilidad del destino (opcional) |
| 14 | Cruce de la Sombra | Sí | Sí | Sí | No | Enemigo | Generación automática al revelar la habitación | Buscar |
| 15 | Cámara de la Roca Rodante | Sí | Sí | Sí | Sí | Trampa | Prueba automática al entrar: Roca rodante | Desactivar Roca rodante (opcional) |
| 16 | Cámara de la Muerte Súbita | Sí | No | No | Sí | Solo interacción | Destino Mortal | Ninguna |
| 17 | Altar del Intercambio Vital | Sí | Sí | Sí | Sí | Solo interacción | Convertidor de destino | Ninguna |
| 18 | Cámara del Devorador | Sí | Sí | Sí | Sí | Enemigo | Generación automática al revelar la habitación | Buscar |
| 19 | Forja del Destino | No | Sí | Sí | Sí | Solo interacción | Forzar destino | Ninguna |
| 20 | Santuario del Retorno | Sí | Sí | Sí | Sí | Solo interacción | Revertir el destino | Ninguna |

**Salas especiales:** la Sala del Juez, la Sala de los Presagios (Objetivo I) y la Sala de Adivinación (Objetivo II) tienen cuatro entradas, una en cada lado: Norte, Este, Sur y Oeste. Esta configuración se conserva con cualquiera de las orientaciones permitidas, porque la carta mantiene sus cuatro entradas.

**Reglas comunes según el tipo de habitación:**
- **Habitaciones con trampas:** la prueba de superación se resuelve automáticamente al entrar si la trampa sigue activa. No existe una acción para activarla ni una interacción manual para superar su activación. La única interacción opcional es intentar desactivarla, conforme a la Parte V.
- **Habitaciones con enemigos:** el enemigo se genera automáticamente cuando se revela por primera vez la habitación, ya sea al entrar o mediante Previsión/Previsión Lejana. No existe una interacción manual para generar enemigos. La interacción secundaria es **Buscar**, disponible cuando no haya un encuentro obligatorio pendiente. Los eventos de Generación del track se resuelven por separado en la Cámara del Juez.
- **Habitaciones de solo interacción:** tienen únicamente la interacción principal propia indicada en la tabla; no tienen interacción secundaria.
- Una habitación conserva sus propiedades aunque no sea seleccionada para una partida.
- La generación al revelar una habitación y la generación por evento del track son los únicos procedimientos ordinarios de generación; ambos utilizan la pila de enemigos según la sección 10.

---

# PARTE IV — DADOS, ACCIONES Y HABITACIONES

## 6. Uso de dados, combinaciones, acciones y movimiento

Los dados son el recurso que el jugador asigna a las acciones de su turno. El jugador dispone de cuatro acciones básicas: **Moverse, Interactuar, Combatir y Previsión**. Cada acción debe validar el color, valor, cantidad y disponibilidad de los dados que indique su regla. El combate se resuelve en una ventana independiente de la exploración y de las interacciones de habitación.

**Orden libre de las acciones:** durante la fase de acciones, el jugador puede realizar **Moverse, Interactuar, Combatir y Previsión en cualquier orden y tantas veces como sus dados disponibles y las condiciones de cada acción lo permitan**. Puede alternar entre distintos tipos de acción y volver a realizar uno ya utilizado; no existe una secuencia obligatoria ni un límite de una acción por tipo, salvo que una regla específica establezca expresamente una restricción. Cada acción consume los dados que correspondan y debe respetar los requisitos de su propia regla.

### 6.1. Secuencia general de dados

**CONFIRMADO.** El turno sigue este orden:

1. Preparar los dados de la raza/personaje según su distribución actual y aplicar los modificadores que conceda el equipo, como relances adicionales.
2. Realizar la tirada inicial de todos los dados disponibles del personaje.
3. Realizar hasta dos relances, seleccionando individualmente qué dados se vuelven a lanzar en cada ocasión. El jugador puede relanzar todos, algunos o ninguno.
4. Puede terminar los relances antes de utilizar los dos.
5. Al terminar los relances, pasar a la fase de combinaciones.
6. Seleccionar y confirmar las combinaciones que se utilizarán durante ese turno.
7. Comprobar las habilidades raciales que se activan por combinaciones, respetando su momento de activación específico.
8. Pasar a la fase de acciones.

La Pulsera del Destino concede un relance adicional al principio del turno. Este modificador se suma a los relances base; no cambia el procedimiento de selección individual de dados.

### 6.2. Combinaciones disponibles

El sistema reconoce las siguientes combinaciones:

| Combinación | Dados necesarios |
|---|---:|
| Pareja | 2 dados del mismo valor |
| Dos parejas | 4 dados, organizados en dos parejas de valores distintos |
| Trío | 3 dados del mismo valor |
| Cuatro iguales | 4 dados del mismo valor |
| Cinco iguales | 5 dados del mismo valor |
| Full | 3 dados de un valor y 2 de otro |
| Escalera de 3 | 3 valores consecutivos |
| Escalera de 4 | 4 valores consecutivos |
| Escalera de 5 | 5 valores consecutivos |

- Cuando existan varios dados que puedan formar una combinación, el jugador elige cuáles asignar.
- Para las escaleras, si hay dados repetidos, el jugador puede elegir qué dado de cada valor utiliza.
- Una vez confirmada una combinación, sus dados quedan asignados a ella y no pueden formar parte de otra combinación durante ese turno.
- Se pueden confirmar varias combinaciones, siempre que utilicen dados distintos.
- El jugador puede terminar la fase de combinaciones cuando quiera; no está obligado a utilizar todos los dados.

### 6.3. Dados disponibles para acciones y agotamiento

**CONFIRMADO, recuperado del procedimiento de Fateweaver:** solo los dados que formen parte de una combinación confirmada quedan disponibles para la fase de acciones. Los dados no asignados a una combinación no pueden utilizarse para acciones durante ese turno.

- Un dado asignado a una combinación confirmada queda disponible para gastarse en una acción, siempre que cumpla los requisitos de color, valor y cantidad de esa acción.
- Una combinación no obliga a gastar todos sus dados juntos: las acciones pueden utilizar uno o varios dados según sus propias reglas.
- Cada dado solo puede gastarse una vez por turno, salvo que un efecto explícito permita recuperarlo o volver a lanzarlo.
- Al utilizarse, el dado queda agotado y deja de estar disponible para otras acciones.
- Los dados disponibles que no se utilicen se pierden al finalizar el turno.
- Al comenzar el siguiente turno se prepara una nueva tirada.
- El Convertidor de destino conserva su excepción: permite pagar 2 HP para relanzar un dado agotado, siempre que el personaje tenga más de 2 HP. El dado relanzado vuelve a estar disponible conforme a la regla de esa interacción.

La regla de disponibilidad de dados no anula las habilidades raciales. Una habilidad se activa al confirmar la combinación que la habilita y se resuelve en el momento indicado por su descripción. En particular, el Gnomo puede modificar los valores de los cinco dados de su escalera confirmada antes de entrar en la fase de acciones; esos cambios no crean nuevas combinaciones ni activan habilidades adicionales.

### 6.4. Distribución racial y efectos de equipo sobre los dados

- El número y color de dados iniciales proceden de la raza seleccionada; no se utiliza una distribución genérica de cinco dados.
- Se conservan las seis distribuciones raciales de la sección 3.6. Todas las razas, incluido el Gnomo, comienzan con cinco dados.
- Los dados adicionales concedidos por conjuntos se incorporan al conjunto de dados del personaje según la regla del conjunto equipado.
- Los efectos que conceden relances adicionales modifican el número de relances disponibles, no el número de dados.
- Las habilidades raciales se comprueban a partir de las combinaciones confirmadas y no deben volver a activarse por cambios de valor que no constituyan una nueva combinación.

**Fragmento del Caminante (definición provisional validada):** al comienzo de cada turno, el jugador recibe 1 punto de movimiento adicional. Este punto se incorpora al total de puntos de movimiento acumulados, igual que el punto adicional que concede normalmente un dado verde. Puede gastarse en cualquier momento del turno para pagar una transición a una habitación, siguiendo las reglas normales de movimiento. Se acumula con los puntos de movimiento procedentes de dados y otros efectos; cualquier punto de movimiento que no se utilice se pierde al terminar el turno. Si el jugador tiene puntos de movimiento acumulados y disponibles, puede iniciar la acción Moverse sin gastar un dado. En ese caso, se muestra la ventana habitual de confirmación de movimiento, que informa de que tiene puntos de movimiento sin gastar y pregunta si desea moverse. Al confirmar, el movimiento se resuelve conforme a las reglas normales.

**Fragmento del Devorador (definición provisional validada):** cada vez que el jugador derrota a un enemigo obtiene 1 XP adicional, independientemente de la recompensa que seleccione. Se aplica a todos los enemigos, incluidos los futuros enemigos de élite y guardianes si se incorporan al juego. La ganancia es independiente de la recompensa elegida y se suma a cualquier XP que esta conceda. Cada derrota concede el XP, incluso si el mismo enemigo reaparece y vuelve a ser derrotado. El juego debe notificar expresamente al jugador la ganancia adicional de XP.
- **Fragmento del Herrero (definición provisional validada):** cuando el jugador recibe una recompensa de objeto, toma un objeto adicional de la pila de objetos nuevos para examinarlo. Este efecto se acumula con la habilidad racial Artesano del Enano únicamente si Artesano se activó al confirmar las combinaciones del turno: si posee ambos y la habilidad está activa ese turno, toma tres objetos en total. Ser Enano sin haber activado Artesano no concede esa opción adicional. En cualquier caso, puede elegir como máximo uno; descarta los objetos restantes, o todos si no elige ninguno. Si la pila de objetos nuevos está agotada, el efecto del fragmento queda inhabilitado para esa recompensa: no toma objetos del descarte ni altera las reglas de recuperación de objetos. Se comporta igual que la habilidad racial Artesano del Enano en esa situación.
- **Fragmento del Vampiro (definición provisional validada):** cada vez que el jugador derrota a un enemigo, recupera 1 HP sin superar su salud máxima. Si ya tiene la salud máxima, el efecto se omite y no produce recuperación ni requiere notificación. Si posteriormente pierde HP, el efecto vuelve a aplicarse con la siguiente derrota. Se activa por cada derrota, incluso cuando el enemigo ya había sido derrotado anteriormente y reaparece.
- **Fragmento del Inmortal (definición provisional validada):** se activa automáticamente cuando el jugador llega a 0 HP y debería morir, incluso durante la preparación del turno por activaciones enemigas. El jugador revive inmediatamente con 5 HP. Cada ataque enemigo se resuelve individualmente; al activarse el fragmento, se interrumpe la secuencia y se cancelan todos los ataques y contraataques que queden pendientes, evitando que el daño restante de esa misma secuencia vuelva a reducir al jugador a 0 HP. Solo puede activarse una vez por partida. Después de utilizarse queda desactivado, pero continúa ocupando su espacio de artefacto y no puede retirarse, sustituirse ni liberar ese espacio. Esta regla es una excepción expresa a la derrota inmediata habitual al llegar a 0 HP.
- **Fragmento del Tiempo (definición provisional validada):** amplía el track de destino completo hasta el turno 20 para el jugador que lo equipa, en lugar del límite habitual del turno 18. El turno 19 conserva el evento de generación que corresponde al track y el turno 20 conserva el evento de activación correspondiente; no son turnos gratuitos ni omiten las fases/eventos normales. El Juez sigue siendo una amenaza durante la extensión. Si el jugador lo derrota antes de terminar el turno 20, obtiene la victoria inmediatamente; si termina el turno 20 y el Juez continúa vivo, pierde la partida. La ampliación afecta al track completo de ese jugador, no solo a la condición final de derrota.
- **Fragmento de la Vida (definición provisional validada):** al equiparlo, aumenta la salud máxima del personaje en 4 HP y conserva exactamente la cantidad de HP perdidos antes de adquirirlo; no recupera HP adicionales. Por ejemplo, 12/12 pasa a 16/16, 12/8 pasa a 16/12 y 12/5 pasa a 16/9. Un personaje con 0 HP ya está derrotado y no puede adquirirlo.

**Fragmento del Explorador (definición provisional validada):** evita exclusivamente el punto de daño de HP que una emboscada causaría al entrar en una habitación recién revelada que contiene enemigos. No cancela la emboscada, no evita otros efectos que esta pueda producir y no evita el combate contra los enemigos de la habitación.

**Fragmento del Berserker (definición provisional validada):** concede +1 al ataque por cada 3 HP que el personaje haya perdido respecto a su salud máxima. Solo cuentan grupos completos de 3 HP perdidos: con 0–2 HP perdidos no concede bonificación; con 3–5 concede +1; con 6–8 concede +2, y así sucesivamente. Se aplica a todos los tipos de ataque del personaje: cuerpo a cuerpo, a distancia y mágico. La bonificación se calcula dinámicamente a partir de la salud actual y la salud máxima, por lo que puede aumentar al perder HP y disminuir al recuperar HP.

**Fragmento del Tejedor (definición provisional validada):** concede 1 relance adicional por turno. Este relance se suma a los relances que el personaje tenga por otras fuentes. Si no se utiliza durante el turno en curso, se pierde al finalizar ese turno; no se acumula ni se conserva para turnos posteriores.

**Fragmento del Maestro de armas (definición provisional validada):** aumenta en 2 el límite máximo de la suma de los valores de dos dados exigida por un arma que tenga definido un límite numérico de suma. No modifica el límite individual de valor de cada dado ni afecta a armas mágicas que no utilicen un límite de suma de dos dados.

### 6.5. Acción básica: Moverse

**CONFIRMADO.** Para iniciar un movimiento, el jugador debe gastar un dado disponible. El color determina los puntos de movimiento:

| Color del dado | Puntos de movimiento |
|---|---:|
| Rojo | 1 |
| Azul | 1 |
| Verde | 2 |

- Cada transición efectiva a una habitación conectada consume 1 punto de movimiento.
- El dado se agota al iniciar el movimiento; no se gasta un dado adicional por cada habitación recorrida.
- El jugador puede utilizar los puntos de movimiento concedidos por ese dado para desplazarse por más de una habitación, si el dado proporciona más de un punto y no se produce una interrupción.
- El movimiento solo puede realizarse a una habitación revelada y conectada, o hacia una habitación adyacente no revelada cuya orientación preasignada por el generador produzca una conexión física recíproca con la habitación actual.
- Cuando el destino está oculto, una única confirmación de movimiento revela la habitación con su orientación preasignada y completa la entrada. La entrada consume un punto de movimiento.

### 6.6. Interrupciones y excepciones del movimiento

**Definición de emboscada:** se produce una emboscada exclusivamente cuando el jugador entra en una habitación que todavía no estaba revelada y, al revelarla y confirmar su entrada, descubre que contiene un enemigo. Encontrar un enemigo en una habitación que ya estaba revelada no constituye una emboscada. Revelar una habitación a distancia mediante Previsión o Previsión Lejana tampoco constituye una emboscada, porque el jugador no entra en ella.

**Entrada en habitaciones con enemigos**
- Si el jugador entra en una habitación ya revelada que contiene enemigos activos, sin la **Capa de Sombras** se inicia combate y el movimiento queda bloqueado. Con la Capa de Sombras puede atravesarla sin iniciar combate.
- La Capa de Sombras solo permite atravesar habitaciones previamente reveladas con enemigos. No evita el daño ni el combate de una emboscada y no evita el efecto de una trampa activa.
- Si la habitación ya estaba revelada antes de entrar, el encuentro no es una emboscada. Sin la Capa de Sombras, el movimiento se interrumpe, pero el jugador conserva todos los puntos de movimiento acumulados. Si derrota al enemigo y todavía tiene puntos, puede continuar moviéndose sin gastar otro dado. Si no le quedan puntos, no puede continuar moviéndose con ese desplazamiento.
- Si la habitación estaba sin revelar y, al revelarla y confirmar la entrada, aparece un enemigo, se produce una emboscada: el jugador recibe inmediatamente 1 punto de daño y se inicia combate normalmente, incluso si tiene la Capa de Sombras. La capa no evita ni reduce el daño, no evita el combate y no permite atravesar esa emboscada.
- La Capa de Sombras no elimina ni desactiva enemigos. Su efecto se limita a permitir el desplazamiento a través de habitaciones ya reveladas que contengan enemigos, sin iniciar combate.

**Trampas e interacciones**
- Entrar en una habitación con una trampa activa interrumpe temporalmente el desplazamiento y resuelve automáticamente la prueba de superación. Si hay también un enemigo, la trampa se resuelve antes del combate. Tras la notificación del resultado, el movimiento se reanuda si ningún enemigo lo bloquea y quedan puntos de movimiento. La prueba de superación no consume los puntos de movimiento restantes.
- La Capa de Sombras no evita ni elimina la obligación de resolver una trampa activa.
- Si una habitación revelada contiene una trampa activa y un enemigo que llegó allí posteriormente, la trampa se resuelve primero y después se inicia el combate.
- Una habitación que se revela por primera vez no puede contener simultáneamente el símbolo de enemigo y el de trampa.
- **Superar la activación y desactivar la trampa son pruebas independientes.** Al entrar, la prueba de superación se resuelve automáticamente: si existe al menos un dado disponible que cumpla sus requisitos, el jugador debe elegir uno, consumirlo y evitar la consecuencia; si no existe un dado válido, recibe la consecuencia indicada en la tabla. Superar la activación no desactiva la trampa.
- Después de resolver la prueba automática, el jugador puede, si lo desea, iniciar la interacción independiente de desactivación. La interfaz solo ofrece dados disponibles que cumplan el color y el umbral efectivo de desactivación. Si el jugador asigna uno, lo consume y desactiva la trampa; si no hay dado válido, la interacción no puede ejecutarse. No está obligado a intentar desactivarla.
- Una trampa que no se desactive permanece activa y vuelve a resolver automáticamente su prueba cuando el jugador entre de nuevo. Una trampa desactivada no vuelve a activarse.

**Restricciones de equipo**
- El Peto del Guerrero y la Armadura de Escamas impiden que un dado verde conceda el punto adicional de movimiento. Con cualquiera de esas armaduras equipada, un dado verde concede 1 punto de movimiento, igual que un dado rojo o azul.
- Los efectos de equipo se consultan desde la ficha central del personaje. No se deben codificar excepciones independientes en la interfaz.
- El punto de movimiento adicional del Fragmento del Caminante es independiente de los puntos concedidos por dados verdes. Las restricciones del Peto del Guerrero y la Armadura de Escamas sobre el punto adicional del dado verde no anulan el punto que concede este fragmento.

### 6.7. Enemigos en la habitación actual al comenzar el turno

Si el personaje comienza su turno en una habitación que contiene uno o más enemigos activos, puede decidir si inicia el combate o si continúa con otras acciones.

- Si decide combatir, selecciona un enemigo válido y comienza la resolución de combate.
- Si decide no combatir, puede realizar una interacción disponible en la habitación o iniciar el movimiento.
- Puede iniciar un combate más adelante durante el mismo turno si se cumplen las condiciones correspondientes.
- Esta elección al comenzar el turno es distinta de entrar mediante movimiento en una habitación con un enemigo activo, situación que normalmente inicia el combate de inmediato.

### 6.8. Acciones básicas: Interactuar, Combatir y Previsión

#### Interactuar

- El jugador puede realizar las interacciones que permita la habitación en la que se encuentra, siempre que cumpla sus requisitos y pueda pagar los dados o recursos correspondientes.
- Las interacciones de habitación incluyen sus acciones propias, como Buscar, Teletransportación, Fuente de curación, Previsión Lejana y las demás descritas en la Parte V.
- La prueba de superación de una trampa no es una acción Interactuar: se resuelve automáticamente al entrar. Solo el intento opcional de desactivarla utiliza una interacción, conforme a la Parte V.
- Las interacciones relacionadas con enemigos también se realizan mediante esta acción cuando la regla de la habitación o del enemigo las permita.
- El jugador no puede realizar una interacción normal de la habitación mientras siga pendiente un evento obligatorio de trampa o enemigo que deba resolver primero. Debe resolver ese evento antes de acceder a las demás interacciones disponibles.
- Esta restricción no elimina la posibilidad de que la propia interacción sea la acción necesaria para resolver o intentar desactivar la trampa, ni sustituye la ventana independiente de combate.

#### Combatir

- Combatir abre una ventana de combate independiente.
- Dentro de esa ventana, el jugador asigna dados disponibles a su ataque y a su defensa, respetando los requisitos de las armas, armaduras, escudos, accesorios y demás efectos equipados.
- El jugador busca derrotar al enemigo mediante la resolución de ataque y defensa descrita en la Parte VI.
- La interfaz de combate no debe mezclarse con la lista de interacciones normales de la habitación; debe representar únicamente las opciones válidas para el equipo realmente equipado.

#### Previsión

- Para utilizar Previsión, el jugador debe agotar un dado azul de valor **4 o más**.
- Previsión permite revelar una habitación adyacente que todavía no haya sido revelada, siempre que exista una puerta/salida abierta desde la habitación actual hacia esa posición.
- La habitación se revela con la orientación preasignada por el generador. Previsión solo puede revelar una habitación adyacente cuando existe una conexión física recíproca con la habitación actual; el jugador no puede modificar la orientación.
- Revelar una habitación mediante Previsión no equivale a entrar en ella y nunca provoca por sí solo una emboscada, un combate ni la activación de una trampa. Si la habitación revelada contiene un enemigo, se genera inmediatamente un enemigo en ella y queda activo; el jugador no entra en combate, no recibe daño y no pierde puntos de movimiento por revelarlo a distancia. Si contiene una trampa, esta queda activa, pero no se realiza su prueba ni se intenta desactivarla en ese momento. La trampa se resolverá cuando el jugador entre en esa habitación.
- La habilidad del accesorio Tiara del Vidente modifica únicamente el requisito de esta acción: permite utilizar Previsión con un dado azul de cualquier valor. No modifica Previsión Lejana, que es una interacción distinta descrita en la sección 7.4.



### 6.9. Finalización del turno del jugador

El turno del jugador puede terminar de las siguientes maneras:

1. **Finalización voluntaria:** el jugador pulsa el control «Finalizar turno». Si todavía tiene dados disponibles, la interfaz le informa de cuáles perderá al terminar y solicita confirmación. Si confirma, el turno termina y los dados disponibles no utilizados se pierden. Si cancela, regresa a la partida y conserva esos dados.
2. **Agotamiento de dados:** cuando el jugador ya no tiene dados disponibles para realizar acciones, la interfaz muestra una notificación indicando que se ha quedado sin dados. El turno no termina automáticamente: el jugador puede seguir consultando el estado de la partida o elegir terminarlo para pasar a uno nuevo y realizar otra tirada.
3. **Combate no resuelto a favor del jugador:** si el enemigo sobrevive a la resolución del ataque, realiza un único contraataque. Después de mostrar una notificación con la modalidad y el daño recibido, el jugador debe confirmar obligatoriamente la finalización del turno. Al confirmar, pierde todos los dados disponibles restantes y los puntos de movimiento acumulados; no puede regresar a la exploración ni realizar otras acciones durante ese turno. El turno no se cierra automáticamente antes de esa confirmación. Esta regla no se aplica cuando el enemigo es derrotado; en ese caso se procede conforme a la sección 14.6.
4. **Fallo de Derrumbe:** si el jugador falla la prueba automática de la trampa Derrumbe, el turno termina inmediatamente, sin confirmación adicional y sin importar los dados disponibles restantes, tal como indica la tabla de trampas. Esta es una excepción expresa a los procedimientos normales de finalización.

En cualquier forma de finalización, una vez cerrado el turno se aplica el avance del marcador y el comienzo del siguiente turno conforme a la sección 8.1.

## 7. Interacciones de habitación

### 7.1. Buscar

- Agotar un dado para recuperar una pieza de equipo de la pila de descarte. La pieza recuperada debe pasar por la misma ventana de gestión contextual y las mismas reglas de compatibilidad, sustitución y confirmación que cualquier otra pieza obtenida como recompensa, conforme a la sección 15.
- El jugador puede equiparla en una ranura compatible, sustituyendo la pieza que corresponda, o descartarla. No se permite conservarla en un inventario separado.

### 7.2. Teletransportación

- Agotar un dado de cualquier color con valor **3 o menos** para teletransportarse a cualquier habitación revelada.
- No se puede elegir la habitación que contiene el portal desde el que se inicia la teletransportación.
- Se puede elegir una habitación con cualquier cantidad de enemigos.
- Si el destino tiene una trampa activa, se resuelve la prueba de esa trampa.
- Si el destino tiene enemigos, se entra automáticamente en combate. Si hay varios, el jugador elige con cuál enfrentarse durante ese turno. La Capa de Sombras no evita este combate, porque su efecto solo se aplica al desplazamiento normal a través de habitaciones previamente reveladas.
- La teletransportación no consume ni cuenta como puntos de movimiento.

### 7.3. Fuente de curación

- Agotar cualquier dado para recuperar 2 HP.
- Si el dado agotado es rojo y tiene valor 4 o más, recuperar 3 HP en lugar de 2.
- Nunca superar el HP máximo.
- Siempre está disponible y puede utilizarse varias veces en el mismo turno; cada activación requiere agotar un dado válido.

### 7.4. Previsión Lejana

- Agotar dos dados azules de cualquier valor para revelar cualquier habitación aún no revelada, sin importar su ubicación.
- Si contiene un enemigo, generar un enemigo aleatorio en esa habitación.
- Si contiene una trampa, no resolver la prueba al revelarla. La trampa queda activa y se resuelve normalmente si el jugador entra después.
- Las interacciones normales quedan disponibles cuando el jugador visite la habitación.
- Revelar a distancia no causa el daño de 1 HP asociado a descubrir un enemigo entrando en una habitación no revelada y no inicia combate inmediatamente.

### 7.5. Destino Mortal

- Agotar dos dados cualesquiera, cada uno con valor 4 o más, para eliminar un enemigo normal activo en cualquier habitación.
- Otorga la recompensa correspondiente por derrotarlo.
- No puede utilizarse contra élites ni contra el Juez.
- Elige un único enemigo por activación, incluso si hay varios en una habitación.
- Puede utilizarse varias veces en un turno si se puede pagar cada activación.

### 7.6. Convertidor de destino

- Pagar 2 HP para relanzar uno de los dados agotados y activarlo con el nuevo valor.
- Puede utilizarse incluso sobre un dado que no formó parte de una combinación al comienzo del turno.
- No puede utilizarse si el jugador tiene 2 HP o menos antes de pagar.
- Puede repetirse mientras el jugador tenga HP suficiente para pagar cada uso.

### 7.7. Forzar destino

- Pagar 4 XP para revelar dos cartas del mazo de equipo no descubierto, elegir una y descartar la otra.
- No se puede realizar si el mazo está vacío o contiene una sola carta.
- Equipar la carta elegida es opcional.
- Si el jugador decide equiparla y la ranura correspondiente está ocupada, debe descartar la pieza que la ocupa.
- Puede descartar ambas cartas reveladas y conservar el equipo actual, sin comprobar ranuras.
- El mazo no se repone ni se vuelve a barajar al agotarse; las cartas descartadas se recuperan mediante Buscar.

### 7.8. Revertir el destino

- Agotar dos dados cualesquiera de valor 4 o más para retroceder el marcador visible del track un espacio. La persistencia de objetivos, convocatorias, fortalecimientos y eventos repetibles se rige exclusivamente por la sección 8.5.1.
- Retroceder no deshace la tirada ni reinicia el turno. El jugador permanece en el turno en curso y conserva HP, XP, dados, equipo y demás estados actuales.


## 8. Track de destino: turnos, eventos y fortalecimientos

**CONFIRMADO.** El track de destino contiene 18 turnos, organizados en tres etapas de seis turnos:

- **Etapa I — turnos 1–6:** vinculada al Objetivo I.
- **Etapa II — turnos 7–12:** vinculada al Objetivo II.
- **Etapa III — turnos 13–18:** enfrentamiento con el Juez.

### 8.1. Avance, preparación y comienzo de turno

- El marcador avanza un espacio al finalizar cada turno.
- Después de avanzar el marcador, comienza el turno siguiente.
- La **fase de Preparación** es la primera fase de cada turno y consiste en resolver el comienzo del turno y los eventos correspondientes del track de destino. Siempre debe completarse antes de que el jugador realice la tirada inicial de dados.
- Al inicio de cada turno, antes de lanzar los dados, se muestra una notificación que indica el número del turno que comienza y el evento correspondiente.
- Al finalizar el turno 6, antes de comenzar el turno 7, se evalúa y resuelve el Objetivo I; después se desactiva y se activa el Objetivo II. Al finalizar el turno 12, antes de comenzar el turno 13, se evalúa y resuelve el Objetivo II y después se desactiva. Cada evaluación y sus efectos deben quedar resueltos antes de anunciar y ejecutar el evento del siguiente turno. En el turno 13, la invocación del Juez ocurre únicamente después de desactivar el Objetivo II.
- Después de las comprobaciones que correspondan, se resuelve el evento del track de ese turno. Esto incluye, según el caso, la generación de enemigos, la activación de enemigos o el fortalecimiento indicado. Cualquier movimiento, ataque, daño, aparición o modificación que forme parte del evento debe quedar resuelto antes de la tirada inicial del jugador.
- Si el turno no tiene evento, la fase de Preparación se limita a anunciar el turno y completar las comprobaciones de etapa que correspondan. En particular, el turno 1 no tiene evento del track: la mazmorra ya se ha generado durante la preparación inicial de la partida.
- Una vez terminada la fase de Preparación, comienza la secuencia de dados definida en la sección 6.1.
- El turno 18 es el último. Si el jugador no ha derrotado al Juez al terminarlo, pierde la partida.

### 8.2. Secuencia de eventos

| Turno | Evento |
|---:|---|
| 1 | Ninguno |
| 2 | Generación |
| 3 | Ninguno |
| 4 | Activación |
| 5 | Ninguno |
| 6 | Fortalecimiento I |
| 7 | Ninguno |
| 8 | Generación |
| 9 | Ninguno |
| 10 | Activación |
| 11 | Ninguno |
| 12 | Fortalecimiento II |
| 13 | Generación del Juez |
| 14 | Generación |
| 15 | Fortalecimiento III |
| 16 | Activación |
| 17 | Generación |
| 18 | Activación |

### 8.3. Evento de Generación

- Se genera un enemigo normal aleatorio en la Cámara del Juez.
- El enemigo generado queda activo.
- La generación no inicia combate inmediatamente, aunque el jugador se encuentre en la Cámara del Juez.
- Cada evento de Generación crea únicamente ese enemigo; no genera enemigos adicionales.
- La selección se realiza con las reglas de disponibilidad y repetición de la sección 10.4.

### 8.4. Evento de Activación

- Todos los enemigos normales activos se mueven hacia el jugador buscando la ruta más corta.
- Si hay varias rutas igualmente cortas, se elige primero una que permita al enemigo atacar al jugador. Si todavía hay empate, se puede elegir cualquiera de las rutas empatadas.
- El enemigo puede detenerse antes de agotar todo su movimiento cuando alcanza una posición desde la que puede atacar al jugador, según el rango y tipo de ataque de activación que tenga, y realiza ese ataque.
- Los enemigos pueden atravesar habitaciones ocupadas por otros enemigos y terminar en la misma habitación que otro enemigo. Las fichas y estadísticas de los enemigos siguen siendo independientes.

### 8.5. Fortalecimientos

- Hay tres fortalecimientos, correspondientes a los turnos 6, 12 y 15.
- Cada fortalecimiento concede **+1 defensa y +1 contraataque a los enemigos normales**.
- Estos efectos no se aplican al Juez.
- De forma general, solo está activo el fortalecimiento que se encuentra en la posición del jugador en el track o el último fortalecimiento que el jugador haya sobrepasado.
- Al retroceder mediante Revertir el destino desde un espacio de fortalecimiento, se aplica durante ese turno el fortalecimiento anterior. Al finalizar el turno, el marcador avanza de nuevo y se reactivan los efectos del fortalecimiento al que regresa.

### 8.5.1. Revertir el destino y persistencia de eventos

- **Revertir el destino** retrocede el marcador visible del track un espacio, pero no interrumpe ni reinicia el turno actual; únicamente se muestra la notificación correspondiente.
- Al retroceder desde el turno 18, el marcador pasa al turno 17. Se ejecuta el evento asociado al espacio de destino como si correspondiera a ese turno, incluidos los eventos de generación, activación o fortalecimiento.
- Los eventos de generación, activación y fortalecimiento se vuelven a resolver cuando el retroceso lleva a un espacio que contiene ese evento.
- Los objetivos ya comprobados al finalizar los turnos 6 y 12 no vuelven a comprobarse. Una vez activado el Objetivo II al cerrar el turno 6, permanece activo aunque el marcador retroceda a un turno anterior. Una vez desactivado al cerrar el turno 12, no vuelve a activarse por retrocesos.
- Una vez convocado Met Atron en el turno 13, permanece activo aunque el marcador retroceda a un turno anterior. No se genera una segunda copia del Juez.
- La aplicación debe mantener separado el índice visible del track de los estados persistentes de comprobación de objetivos y convocatoria del Juez. La generación del Juez es una convocatoria única; los demás eventos del track se repiten al volver a su espacio.

### 8.6. Comprobación de objetivos al cambiar de etapa

**Al finalizar el turno 6 — resolución del Objetivo I y transición a la Etapa II**
- Comprobar si el jugador ha completado el Objetivo I.
- Si lo completó, notificarle que va por buen camino para debilitar al Juez.
- Si no lo completó, anunciar que el sello que contiene al Juez se debilita y aplicar la penalización común indicada abajo.

**Al finalizar el turno 12 — resolución del Objetivo II antes de invocar al Juez**
- Comprobar si el jugador ha completado el Objetivo II.
- Si lo completó, notificarle que va por buen camino para debilitar al Juez.
- Si no lo completó, anunciar que el sello que contiene al Juez se debilita y aplicar la misma penalización común.
- Una vez resuelto y desactivado el Objetivo II, comienza el turno 13 y se resuelve su evento: generación del Juez.

**Penalización común por cada objetivo incumplido:** el Juez obtiene permanentemente +1 al daño de activación, +1 a la defensa y +1 a cada uno de sus tres valores de contraataque. Se aplica una sola vez por cada objetivo fallido; si ambos objetivos fracasan, los incrementos se acumulan. Esta sección es la única definición mecánica de la penalización.

### 8.7. Generación y activación del Juez

- El Juez se genera al comienzo del turno 13, como evento propio de ese turno.
- Desde que se genera, el Juez queda activo, pero **no se mueve ni ataca durante el mismo turno de su convocatoria**. Su primera activación ocurre en el turno siguiente. A partir de entonces, se activa en cada turno posterior: se mueve hacia el jugador y ataca si alcanza el rango de su ataque.
- Los fortalecimientos I, II y III no modifican las estadísticas del Juez. Solo recibe las bonificaciones correspondientes a los objetivos incumplidos.

## 8.8 Victoria y derrota

La partida termina inmediatamente cuando se cumple una de estas condiciones:

- **Victoria:** al derrotar al Juez, se declara la victoria en ese mismo instante. No es necesario que finalice el turno ni que se resuelvan acciones pendientes.
- **Derrota por salud:** si la salud del jugador llega a 0 en cualquier momento de la partida, se declara la derrota automáticamente. No se espera al final del turno ni a la conclusión de la fase en curso.
- **Derrota por tiempo:** si termina el turno 18 y el Juez sigue vivo, el jugador pierde la partida.

Durante la preparación de cada turno, el jugador dispone de la información necesaria sobre los enemigos y sus activaciones. Por tanto, debe tener en cuenta los riesgos de posicionamiento antes de que se resuelvan. Si una activación enemiga reduce la salud del jugador a 0, la derrota se declara inmediatamente, antes de la tirada inicial de ese turno.
# PARTE V — TRAMPAS

## Reglas generales de trampas

- Cada trampa tiene una prueba de activación y una interacción independiente para intentar desactivarla.
- Superar la prueba evita la consecuencia negativa de esa activación, pero **no desactiva** la trampa.
- Si sigue activa, volver a entrar en la habitación obliga a resolver de nuevo la prueba.
- Cada trampa solo puede desactivarse una vez.
- Al desactivarla con éxito, el jugador obtiene una recompensa: elegir una pieza de equipo o +2 XP.
- La recompensa se adjudica realmente al estado de la partida; no basta con mostrar un mensaje.
- Una vez desactivada, deja de activarse al entrar y no ofrece más interacción ni recompensa.

## Pruebas y desactivación de trampas

| Trampa | Prueba para superar activación | Fallo | Dado para desactivar |
|---|---|---|---|
| Dardos | Un dado verde de cualquier valor, o cualquier otro color con valor ≥4 | 3 daño | Verde con valor ≥4 |
| Bola de fuego | Un dado azul de cualquier valor, o cualquier color con valor ≥4 | 3 daño | Azul con valor ≥4 |
| Roca rodante | Un dado rojo de cualquier valor, o cualquier color con valor ≥4 | 3 daño | Rojo con valor ≥4 |
| Foso de púas | Cualquier dado con valor ≥4 | 2 daño | Cualquier dado con valor ≥5 |
| Derrumbe | Cualquier dado con valor ≥4 | El turno termina inmediatamente, sin importar los dados restantes | Cualquier dado con valor ≥4 |
| Inestabilidad del destino | Cualquier dado con valor ≥4 | Elegir: 3 daño o agotar 2 dados cualesquiera | Cualquier dado con valor ≥5 |

**Regla especial si no hay dos dados disponibles:** si el jugador falla la prueba de activación de Inestabilidad del destino y no tiene al menos dos dados disponibles que pueda agotar, la opción de agotar dos dados no está disponible. La interfaz debe informárselo claramente y ofrecer la confirmación para aplicar la consecuencia de **3 de daño**. El daño solo se aplica después de que el jugador confirme esa notificación. No se agota ningún dado.

### Modificador exclusivo del conjunto Ladrón

**CONFIRMADO.** Al tener equipadas **dos piezas del conjunto Ladrón**, el jugador reduce en 1 el valor mínimo requerido del dado para desactivar cualquier trampa. Esta es la única habilidad, bonificación de conjunto, pieza de equipo o efecto del juego que reduce —o podrá reducir— el requisito de valor para desactivar trampas. No existe ningún otro modificador de esa clase.

El modificador se aplica únicamente al requisito de valor de la prueba de desactivación:
- No cambia el color del dado exigido. Si una trampa requiere un dado de un color concreto, ese mismo color sigue siendo obligatorio.
- No modifica la prueba para superar la activación de una trampa.
- No modifica el daño, las consecuencias ni ningún otro resultado de la trampa.
- Se aplica a todas las trampas, incluidas las que normalmente requieren un dado de valor 5 o más.
- El requisito nunca puede reducirse por debajo de 1. Con los requisitos actuales, el umbral mínimo resultante es 3.

**Umbrales efectivos con dos piezas del conjunto Ladrón:**

| Trampa | Requisito normal de desactivación | Con conjunto Ladrón |
|---|---|---|
| Dardos | Dado verde ≥4 | Dado verde ≥3 |
| Bola de fuego | Dado azul ≥4 | Dado azul ≥3 |
| Roca rodante | Dado rojo ≥4 | Dado rojo ≥3 |
| Foso de púas | Cualquier dado ≥5 | Cualquier dado ≥4 |
| Derrumbe | Cualquier dado ≥4 | Cualquier dado ≥3 |
| Inestabilidad del destino | Cualquier dado ≥5 | Cualquier dado ≥4 |

La interfaz debe mostrar y validar el umbral efectivo según el equipo realmente equipado. La bonificación se activa con dos piezas; no requiere equipar tres piezas del conjunto.

---

# PARTE VI — ENEMIGOS Y COMBATE

## 10. Generación de enemigos

Los enemigos se generan automáticamente y pueden aparecer de tres maneras:

### 10.1. Al entrar en una habitación no revelada

- Si la habitación contiene el símbolo de enemigo, generar inmediatamente un enemigo de la pila en esa posición.
- El jugador pierde inmediatamente 1 HP.
- Se inicia combate de inmediato.

### 10.2. Al revelar con Previsión o Previsión Lejana

- Si la habitación contiene el símbolo de enemigo, generar inmediatamente un enemigo en esa posición.
- El jugador no pierde HP.
- No se inicia combate mientras el jugador no se encuentre en esa habitación.
- El enemigo revelado puede ser objetivo de ataques remotos si está dentro del alcance y se cumplen las condiciones del ataque.

### 10.3. Eventos de Generación del track

- Cada evento de Generación del track crea un enemigo normal en la Cámara del Juez.
- El enemigo queda activo, pero la generación no inicia combate inmediatamente, aunque el jugador esté en esa cámara.
- No se pierde HP por esta generación.
- La generación del Juez en el turno 13 es un evento distinto y se describe en la sección 8.7.

El daño de 1 HP solo corresponde al descubrimiento al entrar en una habitación no revelada. La Capa de Sombras no lo evita y tampoco evita el combate de emboscada.

### 10.4. Disponibilidad y selección de enemigos

- Cada generación selecciona primero, al azar, un tipo de enemigo que no tenga ninguna instancia activa en la mazmorra.
- Si todos los tipos disponibles ya tienen al menos una instancia activa, se repiten los tipos en el orden de aparición original. Repetir un tipo crea una **nueva instancia independiente**; no duplica ni reutiliza una ficha activa.
- Cada instancia activa conserva su propia identidad, posición, HP y estado. Los enemigos derrotados vuelven a estar disponibles para futuras generaciones. La reserva de tipos no se agota de forma permanente.

## 11. Activación y movimiento de enemigos

- Los enemigos normales se activan cuando el track indica un evento de Activación, antes de que el jugador lance los dados de ese turno.
- Cada enemigo se mueve hacia el jugador por el camino más corto formado exclusivamente por habitaciones reveladas y conectadas. No puede atravesar ni utilizar habitaciones no reveladas para calcular o recorrer una ruta. La velocidad indica la distancia máxima que puede recorrer en esa activación; cada transición entre dos habitaciones conectadas cuenta como 1 de distancia.
- Si hay varios caminos igualmente cortos, se prioriza uno que permita atacar al jugador desde una posición válida al finalizar el movimiento; si persiste el empate, puede escoger cualquiera de las rutas empatadas.
- Si durante el movimiento alcanza una posición desde la que puede atacar según su tipo y rango de activación, puede detenerse sin agotar todo su movimiento y atacar.
- Si queda fuera de rango, no ataca durante esa activación.
- Puede atravesar habitaciones ocupadas por otros enemigos y terminar en una habitación que ya tenga enemigos, incluida la del jugador.
- Los enemigos que comparten habitación conservan fichas y estadísticas independientes. No se fusionan ni suman sus HP.
- El jugador combate contra un enemigo cada vez. Al derrotarlo, resuelve su recompensa; los demás enemigos vivos siguen disponibles.
- Si varios enemigos atacan durante la misma activación, sus ataques se resuelven simultáneamente. El orden de procesamiento no permite reacciones entre ataques.

## 12. Tipos de ataque de enemigos

**Definiciones comunes de alcance y trayectoria**
- La habitación que ocupa el atacante o el objetivo es rango 0; cada transición entre habitaciones conectadas suma 1 al rango. Se utiliza un recorrido válido por habitaciones reveladas y conectadas; las habitaciones no reveladas nunca cuentan ni pueden atravesarse. Si existen varios recorridos válidos, basta con que uno cumpla el alcance.
- **Línea de visión:** existe cuando el recorrido entre las habitaciones es recto, siguiendo conexiones consecutivas sin cambiar de dirección. No se puede doblar una esquina.
- **Camino directo:** es un recorrido continuo entre habitaciones conectadas, sin exigir que sea recto; puede cambiar de dirección y doblar esquinas.
### Cuerpo a cuerpo
- Rango 0.
- Solo ataca si comparte habitación con el jugador.
- Si empieza la activación en la habitación del jugador, ataca inmediatamente y permanece allí.

### A distancia
- Requiere que el jugador esté dentro del rango y que exista línea de visión hacia él.
- Si empieza su activación en la misma habitación que el jugador, intenta alejarse una habitación y atacar desde una posición válida. Si no existe una habitación conectada, revelada y válida a la que pueda alejarse, ataca desde la misma habitación con −1 al daño.
- Si no tiene línea de visión, no puede atacar.

### Mágico
- Requiere un camino directo hasta el objetivo, de distancia igual o inferior al rango. El camino puede cambiar de dirección.
- No requiere línea de visión.
- Si empieza la activación en la habitación del jugador, ataca inmediatamente y permanece allí.

## 13. Daño de activación

- Por regla general, se usa el valor de contraataque correspondiente al tipo de ataque de activación. Si la ficha de una entidad define un daño de activación independiente, prevalece ese valor. En particular, Met Atron utiliza su daño de activación propio (4 de base, más las penalizaciones por objetivos incumplidos), no su valor de contraataque a distancia.
- El daño se aplica automáticamente al jugador.
- El daño de activación se reduce por la defensa permanente del jugador y por los modificadores temporales de defensa que estén activos en ese momento. El daño efectivo nunca es inferior a 0, salvo que una regla especial indique expresamente otra cosa.
- Los dados que se lanzarán durante el turno no pueden utilizarse para defenderse de una activación, porque todavía no están disponibles. La defensa aportada por dados asignados en una ventana de combate no se aplica a este daño.
- Los ataques de varios enemigos en la misma activación se aplican en conjunto.

## 14. Combate iniciado por el jugador

### 14.1. Decisión al comienzo del turno

Si el jugador comienza su turno en una habitación con uno o más enemigos, decide al inicio si combate o no.

- Si combate, selecciona un enemigo de esa habitación al que pueda atacar con su equipo y las reglas de alcance.
- Puede atacar a un enemigo en su misma habitación con un arma física a distancia, aplicando −1 al ataque por tratarse de rango 0. No existe una prohibición absoluta de atacar a distancia en la misma habitación.
- Si decide no combatir, puede interactuar con la habitación y moverse normalmente.
- Esta decisión no impide iniciar combate más tarde durante el mismo turno.
- Por ejemplo, puede usar primero la Fuente de la Vida y luego iniciar combate si permanece en esa habitación.

Si entra mediante movimiento en una habitación ocupada por enemigos, entra automáticamente en combate y el movimiento se interrumpe. Debe seleccionar un enemigo que pueda atacar con el equipo disponible y dentro del alcance correspondiente.

### 14.2. Objetivos remotos

**CONFIRMADO:** el alcance de armas a distancia y mágicas permite seleccionar enemigos revelados en otras habitaciones dentro del alcance correspondiente. No limitar la lista de objetivos a la habitación actual.

- La habitación actual cuenta como rango 0 y cada transición por una conexión entre habitaciones reveladas suma 1. Las habitaciones no reveladas no pueden formar parte del cálculo.
- Los enemigos revelados y no derrotados son candidatos a objetivo remoto cuando cumplen alcance y condiciones del tipo de ataque. Las armas físicas a distancia requieren línea de visión; los ataques mágicos del jugador requieren un camino directo, que puede doblar esquinas.
- El jugador puede seleccionar la habitación completa o el icono del enemigo; la selección no debe depender de pulsar un icono pequeño o difícil de alcanzar.
- Las reglas de alcance deben consultar el catálogo de la pieza equipada.
- La penalización de rango 0 solo afecta a ataques físicos a distancia, no a los ataques mágicos.

### 14.3. Asignación de dados a equipo

- Las armas físicas pueden activarse usando uno o dos dados: dos dados pueden combinarse para producir su suma, o un único dado puede utilizarse cuando satisface el límite y valor exigido por el arma.
- Los límites de valor individual y de suma de cada arma se respetan siempre.
- Las armas mágicas son la excepción: requieren comprometer dos dados azules, conforme a la definición de la pieza.
- Los espacios de asignación que se muestran deben corresponder exactamente al equipo de la ficha.
- La interfaz debe calcular resultados utilizando los datos del catálogo, no reglas copiadas en cada modal.

### 14.4. Penalización por distancia corta

Las armas físicas a distancia reciben −1 al ataque total cuando el enemigo está en rango 0, es decir, en la misma habitación. No se aplica a rango 1 ni a ataques mágicos.

### 14.5. Contraataque durante el combate del jugador

- Un enemigo contraataca como máximo una vez por resolución de combate, aunque el jugador utilice varias armas.
- Si el ataque del jugador derrota al enemigo, este no contraataca.
- Si el enemigo sobrevive, se identifica la modalidad de ataque del jugador —cuerpo a cuerpo, a distancia o mágica— que haya causado más daño efectivo al enemigo.
- Si dos o más modalidades causan el mismo daño máximo, se selecciona entre ellas la que produzca el mayor daño efectivo al jugador mediante su contraataque, después de aplicar la defensa del jugador.
- Si también empata el daño efectivo del contraataque, cualquiera de las modalidades empatadas puede ser seleccionada.
- El daño del contraataque correspondiente es el valor de contraataque del enemigo para esa modalidad, más el valor del dado de mayor valor utilizado en esa modalidad, menos la defensa total del jugador aplicable a la resolución. El daño recibido nunca puede ser inferior a 0.
- La defensa total utilizada incluye la defensa permanente, los modificadores temporales y la defensa aportada por los dados asignados a armadura y escudo durante esa resolución.
- Si el jugador combate sin asignar dados a armas, el enemigo utiliza el mayor de sus tres valores de contraataque. El daño recibido es ese valor menos la defensa total del jugador aplicable, sin añadir valor de dado. El daño nunca puede ser inferior a 0.

**Regla de línea de visión adicional confirmada:** para que un enemigo pueda devolver un ataque mágico del jugador, debe tener línea de visión hacia el jugador. Si el ataque mágico del jugador dobla una esquina y el enemigo no tiene línea de visión, no puede devolver el golpe. La línea de visión es condición del contraataque mágico enemigo; no es requisito general para que el ataque mágico del jugador alcance su objetivo.

### 14.6. Continuar o terminar combate

- Si el ataque del jugador derrota al enemigo, este no contraataca y se resuelve su recompensa.
- Después de derrotar al enemigo, si quedan dados disponibles, el jugador puede terminar voluntariamente el turno o continuar combatiendo.
- Si el jugador decide terminar el turno, pierde los dados disponibles que no haya utilizado y los puntos de movimiento acumulados que conserve.
- Si decide continuar, selecciona otro enemigo en la misma habitación o dentro del alcance de sus armas, respetando el tipo y el alcance.
- Un ataque físico a distancia puede dirigirse a un enemigo en la misma habitación, aplicando −1 al ataque por rango 0.
- Si el enemigo sobrevive a la resolución del ataque, realiza su contraataque y, después de mostrar el resultado, el jugador debe confirmar la finalización del turno. Al confirmar, pierde todos los dados disponibles restantes y los puntos de movimiento acumulados. No puede regresar a la exploración ni realizar otras acciones durante ese turno.
- Si el jugador decide combatir sin asignar dados, se aplica el contraataque más alto del enemigo conforme a la sección 14.5 y, después, debe confirmar la finalización del turno con la misma pérdida de dados disponibles y movimiento acumulado.
- La finalización posterior a un contraataque no es una elección entre continuar y terminar: el turno debe concluir mediante la confirmación obligatoria del jugador.

### 14.7. Interfaz, asignación y persistencia del estado de combate

**Entrada y bloqueo de movimiento**

- El bloqueo de movimiento y la excepción de la Capa de Sombras se rigen por la sección 6.6. En la interfaz, cuando el movimiento esté bloqueado, no se resaltan en azul las habitaciones adyacentes conectadas. Si el jugador toca una habitación adyacente, se muestra: «Estás en combate. No puedes moverte».
- El borde del símbolo o peón del enemigo parpadea para indicar la amenaza. El símbolo completo no debe desaparecer y reaparecer: el parpadeo afecta únicamente a su borde.
- Si hay varios enemigos en la habitación, tocar el indicador numérico de grupo abre una selección con los enemigos presentes. Al elegir uno, solo ese enemigo se convierte en el objetivo de la resolución; los demás conservan sin cambios su vida, estado y posición.
- Tocar un peón individual abre la ventana de combate únicamente si ese enemigo es un objetivo legal según el equipo, el alcance y la línea de visión. Si no lo es, la acción se limita a localizarlo y mostrar su identidad, conforme a la sección 2.4.
- El rango 0 corresponde a la habitación ocupada por el jugador. Por tanto, un enemigo en esa misma habitación puede ser objetivo de un ataque a distancia o mágico cuando el cálculo de alcance de esa modalidad lo permita; no se exige una transición entre habitaciones.
- Cuando corresponda seleccionar un enemigo remoto, se mantienen los requisitos de alcance y tipo de ataque establecidos en las secciones anteriores.

**Apertura y cierre de la ventana**

- Al tocar el peón o símbolo de un enemigo que sea un objetivo legal se abre la ventana de combate de ese enemigo. Si no cumple los requisitos de alcance o línea de visión, se conserva únicamente la acción de localizarlo y mostrar su identidad descrita en la sección 2.4.
- La ventana incluye un botón de cierre en forma de cruz, en la esquina superior derecha, y también puede cerrarse tocando fuera de sus límites.
- Cerrar la ventana no cancela ni elimina el estado de combate, no libera el movimiento y no modifica la vida del enemigo.
- Las asignaciones de dados realizadas y todavía no resueltas se conservan al cerrar y volver a abrir la ventana.
- El estado de combate solo se resuelve mediante la acción «Combatir» y sus consecuencias: derrota del enemigo o contraataque y finalización obligatoria del turno. Cerrar la ventana no cuenta como resolución ni como retirada.

**Información del enemigo**

La parte superior de la ventana muestra:
- Nombre del enemigo.
- HP actual y máximo.
- Defensa.
- Los tres valores de contraataque: cuerpo a cuerpo, a distancia y mágico.

La velocidad de movimiento y el daño de activación no se muestran en esta ventana, porque no son necesarios para resolver el ataque del jugador.

**Información del jugador y estadísticas preparadas**

Debajo de los datos del enemigo se muestran los datos del jugador:
- HP actual y máximo.
- Defensa total preparada para esta resolución.
- Ataque total preparado para esta resolución.
- Daño físico previsto y daño mágico puro previsto, además del daño total y el HP restante del enemigo.

El ataque preparado se calcula a partir del ataque permanente, los modificadores temporales aplicables y las bonificaciones de los dados asignados a las armas. La defensa preparada se calcula a partir de la defensa permanente, los modificadores temporales aplicables y la defensa aportada por los dados asignados a armadura y escudo.

El daño físico es el ataque físico total menos la defensa del enemigo, sin poder ser inferior a 0. El daño mágico es daño puro: se obtiene del valor de daño del arma mágica y de los modificadores aplicables, y no se reduce por la defensa del enemigo.

**Asignación de dados**

- Se muestra cada arma y cada pieza defensiva que el personaje tenga realmente equipada, con sus espacios de asignación correspondientes.
- Al tocar un espacio vacío, se muestran los dados disponibles que cumplen los requisitos de color, cantidad y valor de esa pieza.
- El jugador puede asignar primero cualquiera de los espacios; no es obligatorio rellenarlos en un orden concreto.
- Al tocar un dado ya asignado, se retira de ese espacio y vuelve a estar disponible para otra asignación.
- Las armas físicas admiten uno o dos dados conforme a los requisitos y límites de la pieza. No es obligatorio utilizar ambos espacios.
- Las armas mágicas requieren los dos dados azules.
- No se permite asignar un segundo dado cuando la suma de valores supera el límite combinado definido por el arma.
- La asignación defensiva de armadura y escudo aplica los requisitos y límites definidos por cada pieza.
- Un dado no puede ocupar más de un espacio.
- Cada cambio de asignación actualiza inmediatamente los valores preparados y el resumen del resultado dentro de la ventana.

**Separación respecto a la barra fija de estado**

- La barra fija de estado de Mazmorra muestra los valores generales actuales del personaje: ataque, defensa y modificador de daño mágico, además de los indicadores ya definidos.
- El ataque y la defensa de la barra reflejan los valores permanentes y los modificadores temporales activos, pero nunca incorporan los valores de dados asignados en la ventana de combate.
- Los dados asignados solo modifican los valores preparados que aparecen dentro de la ventana de combate. Asignar o retirar dados no altera la barra fija.
- La ventana consulta la ficha central del personaje y calcula sus valores preparados; no mantiene estadísticas independientes.

**Resumen y resolución**

- Debajo de las armas, armadura y escudo con sus espacios de dados aparece un recuadro de resumen que muestra el daño que se causaría, el daño físico y mágico por separado, el daño total, los HP que quedarían al enemigo y si el ataque lo derrotaría.
- Cuando el enemigo sobreviviría, el resumen muestra también el contraataque previsto y el daño que recibiría el jugador.
- Hay un único botón de resolución: **«Combatir»**. No existe una confirmación intermedia de asignación.
- Al pulsar «Combatir», se validan y fijan las asignaciones, se agotan inmediatamente todos los dados utilizados y se resuelve el ataque. Si la asignación es inválida, no se consume ningún dado.
- Si el enemigo es derrotado, se muestra la notificación de victoria sobre ese enemigo y se abre la selección de recompensa descrita en la sección 15.
- Si el enemigo sobrevive, se aplica el contraataque correspondiente y se muestra un mensaje que identifica la modalidad elegida y el daño recibido. Después se presenta la confirmación obligatoria de finalización del turno descrita en la sección 14.6.
- Si se pulsa «Combatir» sin dados asignados a armas, se resuelve el contraataque más alto del enemigo contra la defensa total del jugador y se presenta la misma confirmación obligatoria de finalización del turno.

## 15. Recompensas por derrotar enemigos

Elegir una opción:
1. **+2 XP**.
2. **Equipo:** obtener una pieza nueva del mazo de equipo.

Al elegir Equipo:
- Robar la carta superior y revelar la pieza. Si el mazo está agotado, elegir una pieza de la pila de descarte; no se considera agotada la posibilidad de obtener equipo mientras haya piezas en el descarte.
- Siempre se abre la ventana contextual de gestión del objeto nuevo, incluso si existe una ranura libre.
- Si se obtienen varias piezas, el jugador selecciona primero cuál desea gestionar.
- La ventana muestra las ranuras compatibles y permite equipar la pieza, sustituir una pieza equipada o descartarla. El jugador puede deshacer una sustitución antes de confirmar.
- El jugador siempre puede descartar el objeto nuevo o desequipar piezas equipadas para hacerle espacio. No existen requisitos de equipo adicionales a la compatibilidad de ranura salvo que la ficha de una pieza indique expresamente lo contrario.
- Un arma de dos manos requiere liberar ambas manos. Si sustituye dos armas de una mano, ambas pasan al descarte; si sustituye solo una, esa pieza pasa al descarte y la otra mano queda libre. Si un arma de dos manos es sustituida por una de una mano, la otra mano queda libre.
- Si la pieza puede ocupar más de una ranura compatible, el jugador elige en cuál equiparla.
- La ventana muestra el progreso de los conjuntos equipados, con marcas para las piezas presentes y resaltado del efecto de conjunto cuando esté activo.
- La sustitución no se confirma hasta que el jugador la acepte; debe poder cancelar la operación y volver al estado anterior o descartar el objeto nuevo.

## 16. Enemigos básicos definidos

Todos tienen 1 HP.

| Enemigo | Defensa | Contraataque cuerpo a cuerpo | Contraataque a distancia | Contraataque mágico | Velocidad | Tipo de activación | Rango |
|---|---:|---:|---:|---:|---:|---|---:|
| Esqueleto Guerrero | 5 | 2 | 1 | 1 | 2 | Cuerpo a cuerpo | 0 |
| Esqueleto Arquero | 4 | 1 | 2 | 1 | 3 | A distancia | 2 |
| Esqueleto Hechicero | 4 | 1 | 1 | 2 | 2 | Mágico | 3 |
| Esqueleto Guardián | 6 | 2 | 1 | 1 | 2 | Cuerpo a cuerpo | 0 |
| Necrófago | 5 | 2 | 1 | 2 | 2 | Cuerpo a cuerpo | 0 |
| Espectro | 4 | 2 | 2 | 2 | 4 | Mágico | 2 |
| Esqueleto Lancero | 4 | 2 | 2 | 1 | 2 | A distancia | 1 |
| Banshee | 5 | 1 | 2 | 2 | 4 | A distancia | 3 |
| Brujo Corrupto | 4 | 1 | 1 | 3 | 2 | Mágico | 2 |

**PENDIENTE DE PRECISAR:** catálogo completo de élites, enemigos adicionales, reglas de fortalecimiento y fichas del Juez/guardianes. El documento de jefes de la rama consultada está vacío.

---

# PARTE VII — CATÁLOGO COMPLETO DE EQUIPO

## 17. Reglas generales del equipo

- Respetar tipo, manos, ranuras, requisitos, límites, alcance y efecto de cada pieza.
- Ataque es una puntuación que se compara con la defensa enemiga.
- Daño puro se aplica directamente e ignora la defensa enemiga.
- +1 ataque y +1 daño puro no son intercambiables.
- Los efectos de armas y accesorios se acumulan.
- Las bonificaciones de conjunto se mantienen mientras estén equipadas las piezas requeridas y no consumen dados. La bonificación Ladrón se aplica exclusivamente a la prueba de desactivación, nunca a la prueba automática para superar la activación de una trampa, conforme a la Parte V.
- Los efectos de color de armaduras y escudos son específicos de cada pieza; no generalizarlos.
- Los efectos mágicos asociados a dados azules aumentan daño puro, no puntuación de ataque.
- Las armas físicas a distancia sufren −1 ataque cuando el enemigo está en rango 0.
- Las armas de dos manos impiden utilizar otra arma o escudo en la otra mano.

## 18. Equipo base

| Pieza | Ranura/tipo | Dados | Alcance | Efecto |
|---|---|---|---:|---|
| Espada corta | 1 mano, cuerpo a cuerpo | Dos dados ≤6; suma ≤6 | 0 | Sin efecto |
| Espada bastarda | 2 manos, cuerpo a cuerpo | Dos dados ≤6; suma ≤10 | 0 | Sin efecto |
| Daga Arrojadiza | 1 mano, distancia | Dos dados ≤6; suma ≤6 | 1 | Sin efecto |
| Arco corto | 2 manos, distancia | Dos dados ≤6; suma ≤10 | 2 | Sin efecto |
| Varita | 1 mano, mágico | Dos dados azules cualesquiera | 1 | 1 daño puro |
| Bastón mágico | 2 manos, mágico | Dos dados azules cualesquiera | 2 | 2 daño puro |
| Escudo ligero | Mano secundaria | Un dado ≤4 | — | Valor del dado a defensa |
| Armadura Ligera | Armadura ligera | Un dado ≤4 | — | Valor del dado a defensa |

## 19. Conjunto Guerrero

**Bonificaciones**
- 2 piezas: +1 ataque total cuerpo a cuerpo.
- 3 piezas: +1 dado rojo.

| Pieza | Ranura/tipo | Dados | Alcance | Efecto |
|---|---|---|---:|---|
| Hacha del Guerrero | 1 mano, cuerpo a cuerpo | Dos dados ≤6; suma ≤8 | 0 | Cada dado rojo usado añade +1 ataque |
| Peto del Guerrero | Armadura pesada | Un dado ≤4 | — | Valor a defensa; +1 defensa permanente contra ataques enemigos. Un dado verde usado para moverse no concede el +1 movimiento adicional habitual. Si se usa dado rojo con esta pieza, +1 ataque |
| Escudo del Guerrero | Mano secundaria | Un dado ≤4 | — | Valor a defensa; si se usa dado rojo, +1 ataque |

## 20. Conjunto Ladrón

**Bonificaciones**
- 2 piezas: −1 al valor requerido del dado para desactivar trampas.
- 3 piezas: +1 dado verde.

| Pieza | Ranura/tipo | Dados | Alcance | Efecto |
|---|---|---|---:|---|
| Estoque | 1 mano, cuerpo a cuerpo | Dos dados ≤6; suma ≤8 | 0 | Cada dado rojo usado añade +1 ataque |
| Daga Envenenada | 1 mano, distancia | Dos dados ≤6; suma ≤6 | 2 | Cada dado verde usado añade +1 ataque |
| Armadura de Cuero | Armadura ligera | Un dado ≤4 | — | Valor a defensa; dado verde: +1 defensa; dado rojo: +1 ataque |

## 21. Conjunto Mago

**Bonificaciones**
- 2 piezas: +1 espacio de accesorio.
- 3 piezas: +1 dado azul.

| Pieza | Ranura/tipo | Dados | Alcance | Efecto |
|---|---|---|---:|---|
| Bastón de energía | 2 manos, mágico | Dos dados azules cualesquiera | 2 | 2 daño puro; cada dado azul usado de valor ≥5 añade +1 daño puro |
| Túnica de Mago | Armadura ligera | Un dado ≤4 | — | Valor a defensa; si se usa azul, +1 defensa |
| Orbe Mágico | Accesorio | Sin dado | — | +1 daño puro a todo ataque mágico |

## 22. Equipo sin conjunto

### Armas

| Pieza | Ranura/tipo | Dados | Alcance | Efecto |
|---|---|---|---:|---|
| Maza de Combate | 1 mano, cuerpo a cuerpo | Dos dados ≤6; suma ≤8 | 0 | Cada dado rojo usado añade +1 ataque |
| Hacha de Guerra | 2 manos, cuerpo a cuerpo | Dos dados ≤6; suma ≤10 | 0 | Cada dado rojo usado añade +1 ataque |
| Shuriken | 1 mano, distancia | Dos dados ≤6; suma ≤6 | 1 | Cada dado verde usado añade +1 ataque |
| Arco Largo | 2 manos, distancia | Dos dados ≤6; suma ≤10 | 3 | Cada dado verde usado añade +1 ataque |
| Varita Reforzada | 1 mano, mágico | Dos dados azules cualesquiera | 2 | 1 daño puro; si al menos un dado usado es ≥5, +1 daño puro |
| Báculo Arcano | 2 manos, mágico o cuerpo a cuerpo | Mágico: dos azules cualesquiera. Cuerpo a cuerpo: dos dados cualesquiera | Mágico 2; cuerpo a cuerpo 0 | Elegir ataque mágico de 2 daño puro o ataque cuerpo a cuerpo |

### Armaduras y escudos

| Pieza | Ranura/tipo | Dados | Efecto |
|---|---|---|---|
| Armadura de Pieles | Armadura ligera | Un dado ≤4 | Valor a defensa; dado verde: +1 defensa |
| Armadura de Escamas | Armadura pesada | Un dado ≤4 | Valor a defensa; +1 defensa permanente contra ataques enemigos. Dado verde usado para moverse no concede +1 movimiento adicional habitual. Si se usa rojo con la pieza, +1 defensa |
| Escudo Pesado | Mano secundaria | Un dado ≤6 | Valor a defensa; si se usa rojo, +1 defensa |

### Accesorios

Todos son permanentes mientras estén equipados.

| Pieza | Efecto |
|---|---|
| Anillo de Fuerza | Cada dado rojo utilizado en ataques cuerpo a cuerpo aporta +1 ataque adicional |
| Anillo de Precisión | Cada dado verde utilizado en ataques a distancia aporta +1 ataque adicional |
| Capa de Sombras | Permite atravesar habitaciones previamente reveladas con enemigos sin iniciar combate; no evita emboscadas, su daño ni trampas activas. |
| Tiara del Vidente | La habilidad Previsión puede activarse con un dado azul de cualquier valor; normalmente requiere que el dado azul tenga valor 4 o más |
| Pulsera del Destino | +1 relance al principio del turno |
| Yelmo de Puntería | +1 al alcance de ataques a distancia y mágicos |
| Pulsera de Sanación | Toda curación restaura +1 HP adicional |
| Colgante del Viajero | Teletransportarse a una habitación causa 1 daño a todos los enemigos presentes, incluidos élites y Juez |

## 23. Aclaraciones sobre daño mágico

- Varita: 1 daño puro.
- Varita Reforzada: 1 daño puro base; +1 si al menos uno de los dos dados azules utilizados es 5 o más.
- Bastón mágico: 2 daño puro.
- Bastón de energía: 2 daño puro base; +1 por cada dado azul utilizado cuyo valor sea 5 o más.
- Orbe Mágico: +1 daño puro a todo ataque mágico.
- Los efectos se acumulan.
- Bastón de energía + Orbe Mágico con dos dados azules de valor ≥5 causa **5 daño puro** (2 base +1 +1 +1 del Orbe).
- Báculo Arcano permite elegir modalidad mágica o cuerpo a cuerpo. La modalidad cuerpo a cuerpo no se convierte en daño mágico ni recibe automáticamente bonificaciones reservadas a ataques mágicos.

---

# PARTE VIII — OBJETIVOS, JUECES Y CÁMARA DEL JUEZ

## 24. Objetivos y salas especiales

**CONFIRMADO.** Al inicio de cada partida se seleccionan aleatoriamente dos entradas distintas del catálogo completo de objetivos habilitados, sin reemplazo. El catálogo inicial contiene diez entradas, identificadas del **1 al 10**, y puede ampliarse en el futuro sin modificar la estructura general ni imponer un límite rígido. Una misma entrada nunca puede asignarse a las dos etapas de una misma partida. Los números identifican entradas del catálogo; no determinan si una entrada será Objetivo I u Objetivo II.

**Secuencia de activación de los dos objetivos:**
- Ambos resultados de la selección quedan asignados desde el inicio de la partida, pero no están activos simultáneamente.
- El Objetivo I está activo durante los turnos 1–6. Solo él admite las interacciones de su sala y se muestra como objetivo vigente en la Cámara del Juez; solo sus hitos pueden registrar progreso.
- Al finalizar el turno 6 se comprueba el estado del Objetivo I y se aplican todos los resultados que correspondan. Después se desactiva el Objetivo I y se activa el Objetivo II, antes de comenzar el turno 7.
- El Objetivo II está activo durante los turnos 7–12. Solo él admite las interacciones de su sala y se muestra como objetivo vigente en la Cámara del Juez; solo sus hitos pueden registrar progreso. Las acciones realizadas durante los turnos 1–6 no cuentan retroactivamente para el Objetivo II.
- Al finalizar el turno 12 se comprueba el estado del Objetivo II y se aplican todos los resultados que correspondan. Después se desactiva el Objetivo II. El turno 13 comienza con ambos objetivos desactivados y, tras esa transición, se invoca al Juez.
- La evaluación, las recompensas, las penalizaciones y los cambios de activación de cada límite de etapa se resuelven una sola vez, aunque se reintente una transición técnica.


Cada objetivo se define mediante la siguiente estructura común:

1. **Nombre.**
2. **Descripción.**
3. **Interacción con su Sala de Objetivo.**
4. **Interacción con el Juez.**
5. **Recompensa.**
6. **Marcadores de estados.** Indicadores que reflejan automáticamente los hitos o estados relevantes del objetivo. Cada objetivo define sus propios marcadores y las condiciones que los activan.
7. **Interacción al confirmar si se cumplió el objetivo al llegar al límite de tiempo.**

La estructura es común, pero el contenido y las mecánicas son particulares de cada entrada del catálogo. Cada una puede ocupar cualquiera de los dos roles de etapa y conserva sus condiciones, estados, pasos, costes, recompensas y, cuando corresponda, guardianes o enemigos de élite. La aplicación debe admitir una cantidad variable de pasos y estados; no se debe imponer una secuencia idéntica a todos.

**Asignación de roles y salas en cada partida:** la primera entrada seleccionada ocupa el rol **Objetivo I**, está activa durante los turnos 1–6 y se vincula a la **Sala de Presagios**. La segunda entrada seleccionada ocupa el rol **Objetivo II**, está activa durante los turnos 7–12 y se vincula a la **Sala de Adivinación**. Esta asignación de sala depende del rol de etapa, no del número o nombre de la entrada del catálogo. El nombre de la sala vinculada a cada entrada debe resolverse desde la asignación concreta de la partida.

**Regla de información oculta:** los nombres narrativos de las salas pueden aparecer en los textos visibles para el jugador, pero ningún texto, mensaje, consulta o elemento de interfaz debe revelar su ubicación física, coordenadas, posición concreta o lugar dentro de la distribución de la mazmorra. El jugador debe descubrirlas mediante la exploración. Esta restricción también se aplica a la ubicación de objetivos, reliquias y otras habitaciones especiales.

**Resolución y caducidad de cada objetivo — CONFIRMADO.** Un objetivo solo se considera completado cuando se cumplen **todos** sus objetivos específicos. Si se cumplen todos, se concede la recompensa propia de la entrada del catálogo asignada a esa etapa. Si falta al menos uno, el objetivo se considera fallido y se aplican las consecuencias propias de esa entrada. Cada entrada define sus propias recompensas y consecuencias; no se sustituye ese contenido por una recompensa o penalización genérica.

Al finalizar la actividad de una etapa, se elimina todo el progreso operativo de ese objetivo y desaparecen sus elementos e interacciones. El objetivo permanece en la pestaña **Objetivos** únicamente como **Completado** o **Fallado**. No se puede recuperar ni continuar un objetivo fallido durante la etapa siguiente. La sala física permanece en la mazmorra; lo que caduca es el contenido interactivo del objetivo.

**Comportamiento de las salas al cambiar de etapa — CONFIRMADO.** Al finalizar el turno 6, la Sala de Presagios deja de permitir la interacción del Objetivo I y, al consultarla, muestra exactamente: «Aún quedan remanentes de energía del destino, pero ya no puedes manipularla.» Si la Sala de Adivinación se descubre antes de activarse el Objetivo II, muestra exactamente: «Sientes una energía del destino fuerte en este lugar, pero aún no puedes comprenderla.» Al activarse el Objetivo II al comienzo de su ventana (turno 7), la Sala de Adivinación ofrece la interacción normal definida por la entrada del catálogo asignada a Objetivo II. Cuando ese objetivo finaliza al terminar el turno 12, sus elementos e interacciones también desaparecen. No se define un mensaje posterior específico para la Sala de Adivinación; no debe inventarse uno.

### 24.1. Entrada de catálogo 1 — Recuperar la Reliquia Perdida

**Nombre:** Recuperar la Reliquia Perdida.

**Descripción:**

«Para fortalecer el sello que limita los poderes del Juez, es necesario recuperar una reliquia que se encuentra oculta en algún lugar de la mazmorra y devolverla a la Cámara del Juez para que sea absorbida por el sello. De no conseguirlo a tiempo, el Juez continuará debilitando el sello y recuperando sus poderes.»

**Interacción con su Sala de Objetivo:**

Si el jugador no tiene la reliquia en su poder, debe consumir un dado con valor **4 o superior** para encontrarla y tomarla de su escondite.

- La interfaz debe mostrar los dados disponibles que satisfagan el requisito para que el jugador seleccione uno.
- Si no tiene ningún dado válido, debe mostrar: **«Ahora mismo no tiene dados que satisfagan este requisito».**
- Si selecciona un dado válido y confirma la acción, el dado se consume y el jugador pasa a portar la reliquia.
- Se actualiza el estado del jugador/objetivo para reflejar que la reliquia ha sido encontrada y está siendo transportada.
- Se muestra la notificación: **«Has encontrado la reliquia! corre de vuelta a la cámara del juez y fortalece el sello antes de que se acabe el tiempo!»**

**Interacción con el Juez:**

Si el jugador no tiene la reliquia, el Juez debe mostrar el objetivo, indicar el nombre de la sala vinculada al objetivo activo en esa partida y describir la misión con su tono narrativo. El nombre de la sala se obtiene dinámicamente de la definición/instancia del objetivo en curso; no debe fijarse siempre como «Sala de los Presagios» ni como «Sala de Adivinación». No se mostrarán coordenadas ni información sobre la ubicación física de la sala.

Si el jugador tiene la reliquia, el Juez muestra:

**«Has encontrado la reliquia, es hora de que fortalezcas este sello antes de que sea demasiado tarde para hacerlo, pero debes entregar parte de ti en el proceso... gasta un dado cualquiera con valor 4+ para colocar la reliquia en el sello.»**

- La interfaz debe mostrar los dados disponibles con valor **4 o superior**.
- Si el jugador no tiene dados que cumplan el requisito, se le debe informar de que actualmente no tiene dados de ese tipo y que regrese cuando tenga uno.
- Si tiene dados válidos, puede seleccionar uno y confirmar la acción.
- Al confirmar, el dado seleccionado se consume, la reliquia se entrega al sello y el estado de transporte de la reliquia se elimina/se establece en falso.
- El objetivo queda marcado como completado.
- Se muestra la notificación: **«Lo has logrado! Has conseguido fortalecer el sello!, ahora recoge tu recompensa»**
- A continuación, se abre la ventana de recompensas.

**Recompensa:**

Al entregar la reliquia correctamente al sello, el jugador gana **3 puntos de experiencia**. Encontrar y transportar la reliquia, sin entregarla, no concede esta recompensa.

**Marcadores de estados:**

Este objetivo utiliza dos marcadores, que se actualizan automáticamente cuando el jugador alcanza cada hito:

- **«Reliquia encontrada»**: se activa cuando el jugador consigue la reliquia y pasa a tenerla en su poder.
- **«Sello fortalecido»**: se activa cuando el jugador entrega la reliquia al sello de la Cámara del Juez y completa el objetivo.

El marcador «Sello fortalecido» representa la culminación del objetivo; no se activa simplemente por encontrar o transportar la reliquia.

**Interacción al confirmar si se cumplió el objetivo al llegar al límite de tiempo:**

Al llegar al límite de tiempo, se comprueba el estado del objetivo y se resuelve uno de los siguientes tres resultados:

1. **El objetivo se cumplió.** Si el jugador entregó la reliquia y completó el objetivo, se muestra: **«Conseguiste cumplir con el objetivo de esta etapa. Ahora deberás cumplir con el siguiente encargo.»** El objetivo queda registrado como completado y no se aplica la penalización por fracaso al Juez.

2. **El objetivo no se cumplió, pero el jugador todavía tiene la reliquia.** Primero se muestra: **«No pudiste fortalecer el sello, es una lástima. Pero la reliquia va a fortalecer un poco tus pobres habilidades: La reliquia se funde contigo y te otorga 1 punto de experiencia»**. Al confirmar esta ventana, el jugador recibe 1 punto de experiencia, la reliquia desaparece y el estado de transporte se elimina/se establece en falso. Después se muestra una segunda notificación informando de que el Juez se fortalece; los incrementos mecánicos aplicados son los definidos en la sección 8.6.

3. **El objetivo no se cumplió y el jugador tampoco tiene la reliquia.** Se muestra una notificación indicando que el Juez se fortalece; los incrementos mecánicos aplicados son los definidos en la sección 8.6.

La penalización mecánica por incumplimiento se aplica exclusivamente conforme a la regla común de la sección 8.6.

**Estados mínimos que debe distinguir el sistema:** reliquia no encontrada/no transportada; reliquia encontrada y transportada; reliquia entregada y objetivo completado. La reliquia no puede recogerse, entregarse ni convertirse en experiencia más de una vez.

### 24.2. Entrada de catálogo 2 — El destino roto

**Nombre:** El destino roto.

**Sala vinculada:** depende del rol que esta entrada ocupe en la partida. Si se selecciona como Objetivo I, la sala vinculada es la Sala de Presagios; si se selecciona como Objetivo II, la sala vinculada es la Sala de Adivinación. La interacción descrita a continuación se habilita únicamente durante la etapa en que esta entrada esté activa.

**Descripción:**

«Hace algún tiempo, otro vástago de Tejedor intentó superar estas pruebas en esta misma mazmorra, pero no lo consiguió. En su honor debes seguir sus pasos y rendirle honores mientras superas ese destino que se rompió con su fracaso. Deberás derrotar a un enemigo, desactivar una trampa y visitar sus restos en la sala donde permanecen para rendir tus respetos. Todo eso antes de que se acabe el tiempo; de lo contrario, es probable que tu destino también se rompa.»

**Interacción con su Sala de Objetivo:**

Al interactuar con la Sala de Objetivo, el sistema comprueba el estado de los tres hitos: derrotar a un enemigo, desactivar una trampa y rendir respetos al predecesor.

- Si todavía no se ha derrotado a un enemigo y/o no se ha desactivado una trampa, los marcadores correspondientes se muestran como incompletos.
- Mientras cualquiera de esos dos requisitos siga incompleto, se muestra el mensaje: **«Hasta que no completes las pruebas que debió superar el vástago no podrás rendir tus respetos».**
- Si uno de los requisitos está cumplido y el otro no, se refleja cada estado por separado: el cumplido aparece marcado y el pendiente permanece incompleto. Se mantiene el mismo mensaje.
- Cuando ambos requisitos estén cumplidos, el mensaje cambia a: **«Has cumplido las tareas que tu predecesor no pudo, es hora de rendir tu tributo y entregarle parte de tu ser. Ofrece un dado con valor 4+ como ofrenda».**
- Si el jugador tiene dados disponibles con valor **4 o superior**, la interfaz permite seleccionar uno y confirmar la ofrenda.
- Si no tiene ningún dado disponible que cumpla el requisito, se muestra: **«Pero por desgracia aún no tienes una ofrenda lo suficientemente digna, vuelve cuando la tengas».**
- Al confirmar la ofrenda, el dado seleccionado se consume y el jugador rinde sus respetos. El marcador correspondiente se activa y el objetivo queda completado inmediatamente.
- Después se muestra: **«Tus respetos han sido entregados, y tu predecesor te otorga esta recompensa: uno de los ítems que tenía en vida».** A continuación se abre la recompensa de equipo.

**Interacción con el Juez:**

- Si el jugador todavía no ha rendido sus respetos, el Juez muestra el objetivo, indica el nombre de la sala vinculada al objetivo activo en esa partida y describe la misión con su tono narrativo. El nombre de la sala se obtiene dinámicamente de la definición/instancia del objetivo en curso; no debe fijarse siempre como «Sala de los Presagios» ni como «Sala de Adivinación». No se mostrarán coordenadas ni información sobre la ubicación física de la sala.
- Si el jugador ya rindió sus respetos y todavía queda tiempo en el track de este objetivo, el Juez dice: **«Parece que al menos lo estás haciendo mejor que ese que fracasó antes que tú».** El comentario mantiene el tono preestablecido del Juez.

**Recompensa:**

La recompensa es una pieza de equipo que perteneció al predecesor.

- Si la pila de equipos nuevos contiene cartas, se roba una pieza de esa pila y se ofrece al jugador.
- Si la pila de equipos nuevos está agotada, el jugador puede escoger una pieza de su pila de descartes.
- El jugador puede aceptar la pieza y equiparla aplicando todas las reglas habituales de equipamiento, compatibilidad, sustitución y descarte; o puede rechazarla, en cuyo caso la pieza pasa a la pila de descartes.
- La decisión de aceptar o rechazar el equipo no altera el cumplimiento del objetivo.
- Si tanto la pila de equipos nuevos como la pila de descartes están vacías, no hay una pieza disponible que ofrecer. El objetivo, no obstante, ya está completado al entregar la ofrenda.

**Marcadores de estados:**

Este objetivo utiliza tres marcadores, que se actualizan automáticamente:

- **«Derrotar a un enemigo»**: se activa cuando el jugador derrota a cualquier enemigo mientras «El destino roto» está activo en el track de objetivos.
- **«Desactivar una trampa»**: se activa cuando el jugador desactiva cualquier trampa mientras «El destino roto» está activo en el track de objetivos.
- **«Rendir respetos al predecesor»**: se activa cuando el jugador entrega un dado disponible de valor 4+ como ofrenda en la Sala de Objetivo.

Las derrotas de enemigos y las desactivaciones de trampas que ocurran antes de que este objetivo se active no cuentan retroactivamente. No es necesario derrotar a un enemigo ni desactivar una trampa específicos: cualquier enemigo y cualquier trampa son válidos si la acción correspondiente sucede durante la etapa en que este objetivo está activo.

El objetivo se considera cumplido en el momento en que el jugador entrega el dado y rinde sus respetos. Aceptar o rechazar posteriormente la pieza de equipo no cambia ese estado.

**Interacción al confirmar si se cumplió el objetivo al llegar al límite de tiempo:**

Al alcanzar el límite de tiempo del track, se comprueba si el marcador «Rendir respetos al predecesor» está activado:

1. **Objetivo cumplido:** si el jugador rindió sus respetos, se muestra: **«Has conseguido superar a tu predecesor, volviéndote más fuerte en el proceso. Continúa para descubrir a qué prueba te enfrentarás a continuación».** No se aplica la penalización por fracaso al Juez.
2. **Objetivo no cumplido:** si el jugador no rindió sus respetos, se muestra: **«Al parecer no podrás escapar del destino que se rompió hace tanto tiempo, ¿acaso podrás superarlo en la prueba venidera? Pero el Juez no esperará a eso, y continuará fortaleciéndose».** A continuación, se aplica la penalización común definida en la sección 8.6.

La penalización por incumplimiento se aplica una sola vez conforme a la regla común de la sección 8.6.

### 24.3. Objetivo 3 — Los ecos del destino

**Nombre:** Los ecos del destino.

**Descripción:**

«Antes de ti, otros vástagos de Tejedor recorrieron estos pasillos buscando demostrar que eran dignos de tejer su propio destino. Algunos triunfaron, otros desaparecieron y unos pocos dejaron tras de sí fragmentos de sus últimas voluntades. Tres de esos ecos permanecen dispersos por la mazmorra. Encuéntralos y reúnelos en la Cámara del Juez antes de que el tiempo los consuma para siempre. Quizás sus destinos puedan enseñarte algo sobre el tuyo».

**Interacciones especiales para recuperar los ecos:**

Mientras «Los ecos del destino» esté activo, se habilitan interacciones especiales adicionales en determinados tipos de habitaciones. Estas interacciones no sustituyen, modifican ni omiten las interacciones y procedimientos habituales de las habitaciones. Cada eco solo puede recuperarse una vez y las interacciones especiales dejan de estar disponibles cuando termina la etapa del objetivo.

1. **Eco de la trampa:** el jugador puede visitar cualquier habitación que tenga una trampa, tanto si la trampa está activada como si ya está desactivada. Se habilita una interacción especial para recuperar el eco. Para hacerlo, debe gastar un dado disponible de cualquier valor. No es necesario activar, superar ni desactivar la trampa para recuperar este eco.
2. **Eco de los enemigos:** el jugador puede visitar una habitación de tipo enemigo que ya esté revelada y actualmente no tenga ningún enemigo, o revelar una nueva habitación de tipo enemigo. Si la habitación nueva genera un enemigo, se aplica primero el procedimiento habitual: el jugador debe enfrentarse a ese enemigo y derrotarlo antes de poder interactuar con la habitación. Una vez despejada la habitación, se habilita la interacción especial para recuperar el eco, pagando **1 punto de salud**. No se puede realizar esta interacción mientras haya un enemigo en la habitación.
3. **Eco del predecesor:** al visitar la Sala de Objetivo vinculada a este objetivo, se habilita una interacción especial para recuperar el tercer eco. El jugador debe gastar un dado disponible de cualquier valor y **1 punto de salud**.

**Entrega de los ecos en la Cámara del Juez:**

- Cuando haya recuperado los tres ecos, el jugador debe regresar a la Cámara del Juez e interactuar con ella para entregarlos.
- La entrega no requiere gastar dados ni puntos de salud adicionales.
- Al confirmar la entrega, los tres ecos se consumen, se activa el marcador «Ecos entregados» y el objetivo queda completado inmediatamente.
- La entrega solo puede realizarse si los tres ecos han sido recuperados durante la etapa activa de este objetivo.

**Interacción con el Juez:**

- Mientras el jugador no haya entregado los tres ecos, el Juez muestra el objetivo y recuerda que debe recuperar los ecos en los distintos tipos de habitaciones y llevarlos a la Cámara. Puede indicar el nombre narrativo de la Sala de Objetivo vinculada, pero nunca su ubicación física, coordenadas ni posición en la mazmorra.
- Si el jugador ya entregó los ecos y todavía queda tiempo en el track de este objetivo, el Juez dice: **«Vaya, has conseguido escuchar lo que otros dejaron atrás. Espero que sus últimas palabras te sirvan de algo, porque tu propio destino todavía está lejos de escribirse».**

**Recompensa:**

Al entregar los tres ecos, el jugador:

- Recupera todos sus puntos de salud hasta alcanzar su HP máximo.
- Reactiva todos los dados que se hayan agotado durante el mismo turno en que entrega los ecos.

A efectos de esta recompensa, el turno comienza después de que el jugador realiza el lanzamiento inicial de dados que determina cuáles están disponibles durante ese turno. Se reactivan los dados que formaban parte de ese conjunto disponible y que se agotaron después de dicho lanzamiento inicial y antes o durante la entrega de los ecos. No se reactivan dados que ya estuvieran agotados antes de ese lanzamiento inicial. La recompensa no vuelve a lanzar los dados ni modifica sus valores.

**Marcadores de estados:**

Este objetivo utiliza cuatro marcadores, que se actualizan automáticamente:

- **«Eco de la trampa recuperado»**: se activa al gastar un dado disponible de cualquier valor en la interacción especial de una habitación que contenga una trampa, activada o desactivada.
- **«Eco de los enemigos recuperado»**: se activa al pagar 1 punto de salud en la interacción especial de una habitación de tipo enemigo que esté despejada.
- **«Eco del predecesor recuperado»**: se activa al gastar un dado disponible de cualquier valor y 1 punto de salud en la interacción especial de la Sala de Objetivo.
- **«Ecos entregados»**: se activa al entregar los tres ecos en la Cámara del Juez.

Los ecos solo pueden recuperarse mientras este objetivo esté activo. No se pueden recuperar retroactivamente por haber visitado o despejado habitaciones antes de que comience la etapa. La visita a una habitación por sí sola no recupera el eco: el jugador debe ejecutar y pagar la interacción especial correspondiente.

**Interacción al confirmar si se cumplió el objetivo al llegar al límite de tiempo:**

Al alcanzar el límite de tiempo del track, se comprueba el marcador «Ecos entregados»:

1. **Objetivo cumplido:** si el jugador entregó los tres ecos, se muestra: **«Has conseguido reunir los ecos de quienes te precedieron. Sus últimos hilos vuelven a entrelazarse con los tuyos, devolviéndote parte de la fuerza que creías perdida. Quizás todavía haya esperanza para tu destino».** No se aplica la penalización por incumplimiento.
2. **Objetivo no cumplido:** si el jugador no entregó los tres ecos, se muestra: **«Los ecos se han desvanecido antes de que pudieras reunirlos. Las últimas voluntades de quienes te precedieron quedarán perdidas para siempre. El Juez aprovechará tu fracaso para fortalecer su poder».** A continuación, se aplica la penalización común definida en la sección 8.6.

La penalización por incumplimiento se aplica una sola vez conforme a la regla común de la sección 8.6.


### 24.4. Objetivo 4 — El camino de los hilos

**Nombre:** El camino de los hilos.

**Descripción:**

«Cada paso que das en esta mazmorra revela una parte del destino que te aguarda. Pero no basta con avanzar sin rumbo: debes recorrer sus distintas estancias, dejar que sus hilos se entrelacen con los tuyos y demostrar que eres capaz de encontrar tu propio camino. Explora cinco salas diferentes y regresa para reclamar la recompensa que te espera».

**Interacción con las salas:**

Mientras «El camino de los hilos» esté activo, el jugador puede confirmar su visita a cualquier sala válida de la mazmorra:

- Para confirmar la visita a una sala, debe gastar un dado disponible de cualquier valor.
- Cada sala diferente solo puede contabilizarse una vez.
- Se deben visitar y confirmar **cinco salas diferentes**.
- No cuentan la Cámara del Juez ni la Sala de Objetivo vinculada a este objetivo.
- Se pueden contabilizar salas de cualquier tipo, sin importar si contienen enemigos, trampas u otras interacciones. La visita y el gasto del dado deben respetar los procedimientos y restricciones habituales de cada sala.
- Volver a una sala ya registrada no permite obtener progreso adicional.
- Las visitas realizadas antes de que el objetivo esté activo no cuentan retroactivamente.

**Interacción con la Sala de Objetivo:**

Mientras el objetivo esté activo, el jugador puede interactuar con la Sala de Objetivo vinculada para consultar el progreso y confirmar el recorrido. Esta interacción no consume dados ni otros recursos.

- **Si todavía no ha confirmado cinco salas diferentes**, muestra: **«Aún te quedan salas por visitar. Continúa explorando la mazmorra y confirma tu paso por cinco estancias diferentes antes de regresar».** El objetivo permanece activo.
- **Si ya ha confirmado las cinco salas diferentes**, muestra: **«Has recorrido un largo y peligroso camino, pero por fin has llegado al final de tu travesía. Es hora de descansar y recibir tus recompensas».** En ese momento, se activa el marcador «Recorrido completado», el objetivo queda completado inmediatamente y se concede la recompensa.

**Interacción con el Juez:**

- Mientras el jugador no haya completado el recorrido, el Juez muestra el objetivo y recuerda que debe explorar y confirmar su visita a cinco salas diferentes antes de regresar a la Sala de Objetivo. Puede indicar el nombre narrativo de la Sala de Objetivo vinculada, pero nunca su ubicación física, coordenadas ni posición en la mazmorra.
- Si el jugador ya completó el recorrido y todavía queda tiempo en el track del objetivo, el Juez muestra un mensaje de reconocimiento por haber explorado la mazmorra y completado su travesía.

**Recompensa:**

Al confirmar el recorrido en la Sala de Objetivo, el jugador obtiene una bonificación permanente durante el resto de la partida: **cualquier dado utilizado para moverse concede 1 punto de movimiento adicional**.

- El dado verde conserva su punto de movimiento adicional habitual, salvo que una pieza de equipo equipada impida expresamente que lo conceda.
- Gracias a esta recompensa, los dados rojos y azules también conceden 1 punto de movimiento adicional.
- El Peto del Guerrero y la Armadura de Escamas, que normalmente impiden que el dado verde conceda el punto adicional, no impiden que los dados rojos o azules lo concedan gracias a esta recompensa.
- La bonificación no elimina otras restricciones ni modifica otros efectos de equipo relacionados con el movimiento.

**Marcadores de estados:**

Este objetivo utiliza seis marcadores, que se actualizan automáticamente:

- **«Primera sala visitada»**: se activa al confirmar la visita a la primera sala diferente.
- **«Segunda sala visitada»**: se activa al confirmar la visita a la segunda sala diferente.
- **«Tercera sala visitada»**: se activa al confirmar la visita a la tercera sala diferente.
- **«Cuarta sala visitada»**: se activa al confirmar la visita a la cuarta sala diferente.
- **«Quinta sala visitada»**: se activa al confirmar la visita a la quinta sala diferente.
- **«Recorrido completado»**: se activa al interactuar con la Sala de Objetivo después de haber confirmado las cinco visitas.

Cada sala se registra una sola vez. Los marcadores de visitas se actualizan únicamente mediante el gasto de un dado disponible de cualquier valor en una sala válida durante la etapa activa del objetivo. La interacción de consulta en la Sala de Objetivo no consume dados.

**Interacción al confirmar si se cumplió el objetivo al llegar al límite de tiempo:**

Al alcanzar el límite de tiempo del track, se comprueba el marcador «Recorrido completado»:

1. **Objetivo cumplido:** si el jugador confirmó las cinco visitas en la Sala de Objetivo, se considera completado y no se aplica la penalización por incumplimiento.
2. **Objetivo no cumplido:** si el jugador no confirmó el recorrido en la Sala de Objetivo antes de agotarse el tiempo, se muestra: **«Has recorrido parte de la mazmorra, pero no has conseguido completar tu travesía. Los caminos que dejaste sin explorar permanecerán ocultos para ti. El Juez aprovechará tu fracaso para fortalecer su poder».** A continuación, se aplica la penalización común definida en la sección 8.6.

La penalización por incumplimiento se aplica una sola vez conforme a la regla común de la sección 8.6.


### 24.5. Catálogo de objetivos

- El catálogo inicial contiene **diez objetivos diferentes**, numerados del 1 al 10.
- El Objetivo 1 es **Recuperar la Reliquia Perdida**, definido en la sección 24.1.
- El Objetivo 2 es **El destino roto**, definido en la sección 24.2.
- El Objetivo 3 es **Los ecos del destino**, definido en la sección 24.3.
- El Objetivo 4 es **El camino de los hilos**, definido en la sección 24.4.
- Los objetivos 5 al 10 quedan pendientes de diseño.
- Se seleccionan dos entradas distintas del catálogo completo, aleatoriamente y sin reemplazo. La primera ocupa el rol Objetivo I y se vincula a la Sala de Presagios; la segunda ocupa el rol Objetivo II y se vincula a la Sala de Adivinación. Los números del catálogo no fijan los roles ni las salas.
- El catálogo debe admitir que se incorporen objetivos adicionales en el futuro. La selección aleatoria debe trabajar con los objetivos disponibles y habilitados, no depender de un límite rígido de diez.
- Cada objetivo debe definir sus condiciones de cumplimiento, pasos/estados, interacciones, plazo, recompensa y enemigos especiales, si los incluye.
- La aplicación debe admitir objetivos con distinta cantidad de pasos y diferentes estados internos.
- La interfaz y los textos no pueden revelar la ubicación física de la sala del objetivo ni la posición de los elementos que el jugador debe descubrir.

## 25. Jueces y Cámara del Juez

### 25.1. Selección del Juez

**CONFIRMADO.** Al preparar cada partida se selecciona un Juez de un catálogo de **seis Jueces diferentes**. El jugador deberá enfrentarse al Juez seleccionado.

**PENDIENTE DE DISEÑAR:** completar las seis fichas con estadísticas, habilidades, reglas particulares, presentación y textos narrativos. No asumir que todos los Jueces tienen idéntico comportamiento más allá de las reglas comunes que se definan.

### 25.2. Voz y textos del Juez

Todos los diálogos del Juez dirigidos al jugador deben mantener un tono irónico, ligeramente burlón, mordaz y arrogante/enigmático. Puede bromear sobre los errores, la suerte y las decisiones del jugador, como una entidad antigua que se divierte con las pequeñas tragedias y triunfos de los mortales. Nunca debe ser ofensivo, cruel ni humillante.

Los textos mecánicos deben permanecer claros y separados de los comentarios narrativos. Los comentarios del Juez no modifican por sí mismos el estado de la partida.

### 25.3. Interacción: Consulta del Objetivo

**CONFIRMADO.** La Cámara del Juez ofrece una interacción llamada **Consulta del Objetivo**. Al utilizarla, la interfaz muestra el estado real del objetivo que se encuentra actualmente en curso:

1. Nombre del objetivo activo.
2. Turnos que quedan antes de que termine el plazo del acto.
3. Descripción de lo que debe hacer el jugador.
4. Lista de pasos del objetivo, cada uno con una marca de verificación que se actualiza automáticamente al cumplirlo.

La cantidad de pasos es dinámica y depende de la definición del objetivo activo. Los checks reflejan el estado real de la partida; no se marcan manualmente ni se limitan a la estructura del primer objetivo.

Para el primer objetivo, la descripción visible es:

**«Recuperar una reliquia oculta en la Sala de los Presagios y devolverla a la Cámara del Juez antes de que se acabe el tiempo establecido del primer acto».**

Sus dos pasos son «Reliquia Encontrada!» y «Reliquia devuelta a la Cámara del Juez!». El contador debe indicar seis turnos restantes al inicio del turno 1 y un turno restante durante el turno 6.

La consulta no debe revelar la ubicación física de la Sala de los Presagios ni de ninguna otra sala especial. Puede utilizar su nombre narrativo, pero la exploración debe ser la que permita localizarla.

Al terminar el plazo del objetivo, la partida registra automáticamente si se cumplió o fracasó y aplica el efecto correspondiente del track. El Juez comunica el resultado con un comentario narrativo acorde a su personalidad.

### 25.4. Interacción: Mirar al destino

**CONFIRMADO.** Esta interacción permite consultar posibles fragmentos de destino y aprender uno de ellos. El procedimiento es el siguiente:

**Condiciones previas**
- Si el jugador tiene menos de 5 XP, no puede iniciar la consulta. Mostrar exactamente:
  «Lo siento, aún no cuentas con la experiencia necesaria para mirar o aprender alguno de tus destinos. regresa más tarde.»
- Si el jugador ya tiene cuatro fragmentos equipados, mostrar exactamente:
  «Ya tienes todos los fragmentos que puedes equipar, así que no regreses más a preguntar por otro.»
- Si tiene al menos 5 XP y espacio disponible, mostrar la confirmación:

  «Ya veo que has conseguido experiencia y... estás seguro de querer mirar a tu destino? Esto te costará 2 de experiencias y te mostraré tres posibles destinos de los cuales, si pagas 3 de experiencia, podrás aprender uno. En caso de no querer ninguno, no te voy a devolver los dos de experiencia. Aún así quieres mirar el destino?»

**Confirmación y consulta**
- Si el jugador responde **No**, se cierra la ventana y no se descuentan XP.
- Si responde **Sí**, se descuentan 2 XP y se muestran tres fragmentos.
- Los tres fragmentos ofrecidos permanecen fijos durante esa consulta mientras el jugador los examina. Seleccionar o deseleccionar uno no debe generar nuevas opciones.
- Al mostrarlos, advertir exactamente:

  «Aquí los tienes, tus posibles destinos gloriosos. Una cosa, si escoges alguno será una desición irreversible y no podrás cambiarlo aunque quieras, así que escoge bien porque solo tendrás espacio para cuatro fragmentos antes de completar un destino completo.»

**Selección y adquisición**
- El jugador puede seleccionar cada fragmento individualmente para consultar su información.
- Volver a tocar el fragmento seleccionado lo deselecciona.
- Mientras no haya un fragmento seleccionado, la acción **Adquirir fragmento** permanece desactivada.
- Al seleccionar uno, se activa **Adquirir fragmento**.
- Si adquiere el fragmento, paga 3 XP adicionales y lo equipa en el espacio libre más a la izquierda.
- La elección es irreversible: el fragmento equipado no puede cambiarse ni sustituirse.
- **Rechazar fragmentos** permanece disponible durante la consulta. Al rechazar, mostrar exactamente:

  «No te voy a refundar los 2 de expriencia, te deseo mejor suerte la próxima vez.»

- Rechazar no devuelve los 2 XP pagados por consultar.

Por tanto, adquirir un fragmento cuesta 5 XP en total: 2 XP por consultar y 3 XP por aprenderlo. Rechazar los tres fragmentos cuesta 2 XP.

**Catálogo y suministro aleatorio de fragmentos (definición provisional validada)**
- Al inicio de la partida, todos los fragmentos disponibles del catálogo se mezclan para formar la pila principal de fragmentos. Cada fragmento aparece una sola vez en esta pila; no se crean duplicados artificiales.
- Cuando el jugador confirma una consulta pagando 2 XP, se revelan hasta tres fragmentos de la pila principal. Las opciones de una misma consulta son distintas entre sí y permanecen fijas mientras el jugador las examina.
- El jugador puede adquirir como máximo uno de los fragmentos mostrados, pagando 3 XP adicionales. El fragmento adquirido se equipa en el espacio libre más a la izquierda y queda retirado del suministro durante el resto de la partida.
- Todos los fragmentos mostrados que no sean adquiridos pasan a la pila de descarte, tanto si el jugador adquiere uno como si rechaza los tres. El coste de consulta de 2 XP no se devuelve.
- Cuando la pila principal se agota, se baraja la pila de descarte y se convierte en la nueva pila principal. Los fragmentos ya adquiridos nunca regresan a las pilas.
- Si quedan menos de tres fragmentos disponibles en la pila principal, se muestran todos los que queden; no se repiten fragmentos para completar tres opciones.
- El catálogo actual comprende once fragmentos con definiciones provisionales validadas individualmente. El catálogo puede ampliarse en futuras versiones; cualquier fragmento nuevo debe pasar por revisión y aprobación antes de incorporarse. Esta validación del catálogo no convierte automáticamente sus efectos provisionales en reglas definitivas.

### 25.5. Otras interacciones de la Cámara

La Cámara del Juez también es el lugar al que se devuelve la reliquia cuando la entrada de catálogo «Recuperar la Reliquia Perdida» está asignada y activa. La entrega debe actualizar el estado de esa entrada y de la reliquia. Cualquier coste o requisito adicional de esa interacción que no esté confirmado permanece pendiente de precisión.

La Cámara debe permitir volver al menú principal de sus interacciones después de cerrar una consulta. Cada interacción debe estar disponible únicamente cuando corresponda al estado real de la partida.

### 25.6. Juez: Met Atron

**CONFIRMADO — primera ficha de Juez definida.** Met Atron es uno de los Tejedores más antiguos. Su personalidad es arrogante y transmite la autoridad de una entidad que considera a los aspirantes muy por debajo de su nivel. No se presenta personalmente: ha enviado únicamente un avatar, porque no considera digno a ningún aspirante de estar frente a él. El avatar es poderoso, pero no posee habilidades propias.

**Estadísticas base**

| Atributo | Valor |
|---|---:|
| Salud máxima | 16 |
| Defensa | 6 |
| Movimiento por activación | 2 |
| Tipo de ataque de activación | A distancia |
| Daño base de activación | 4 |
| Alcance de activación | 2 |
| Contraataque cuerpo a cuerpo | +3 |
| Contraataque a distancia | +4 |
| Contraataque mágico | +2 |
| Habilidades propias | Ninguna |

Los valores anteriores son los valores base de Met Atron. Los incrementos que reciba por objetivos incumplidos se aplican conforme a la sección 8.6 y se acumulan permanentemente: por cada objetivo incumplido obtiene +1 al daño de activación, +1 defensa y +1 a cada uno de sus tres valores de contraataque. Estos incrementos no constituyen habilidades propias.

**Generación y activación**

- Met Atron se genera conforme al evento del turno 13 descrito en la sección 8.7.
- No se mueve ni ataca durante el mismo turno en que es convocado.
- En cada activación posterior se mueve hasta 2 habitaciones hacia el jugador.
- Si al terminar su movimiento se encuentra a distancia 2 o menos y tiene línea de visión hacia el jugador, realiza su ataque a distancia durante esa misma activación.
- Su ataque de activación causa 4 de daño base, antes de aplicar los incrementos permanentes que correspondan por objetivos incumplidos.
- El daño de activación se resuelve conforme a las reglas generales de la sección 13. No se confunde con el contraataque que Met Atron realiza durante un combate iniciado por el jugador; este último utiliza el valor de contraataque correspondiente al tipo de ataque elegido según la sección 14.5.

**Habilidades y fortalecimientos**

Met Atron no tiene habilidades especiales propias. No se le asignan habilidades adicionales aleatorias por objetivos incumplidos: su fortalecimiento procede exclusivamente de las bonificaciones generales descritas en la sección 8.6. Tampoco recibe los fortalecimientos destinados a enemigos normales de la sección 8.5.

**Mensaje de generación**

Al convocarse Met Atron, mostrar exactamente:

«Puedes correr, esconderte y gritar todo lo que quieras... No saldrás de aquí.»

# PARTE IX — REQUISITOS DE IMPLEMENTACIÓN Y PRUEBAS

## 26. Arquitectura de software

La reconstrucción debe comenzar con una base limpia. No reutilizar el motor de combate ni los parches de versiones antiguas como fundamento. Las versiones previas se conservan como histórico, no se borran.

Orden recomendado de construcción:
1. Catálogos y modelos de datos.
2. Ficha central del personaje y validación de ranuras.
3. Preparación de partida y mazos.
4. Dados, turnos y acciones.
5. Mapa, habitaciones y exploración.
6. Interacciones y trampas.
7. Enemigos, activación y movimiento.
8. Combate consultando la ficha del personaje.
9. Objetivos, Cámara del Juez y progresión.
10. Integración, interfaz y pruebas de regresión.

Cada sistema debe poder probarse de forma aislada antes de integrarlo.

## 27. Fuente única de verdad

Cada mecánica se define una sola vez en sus datos/reglas centrales. Ejemplos:
- El alcance se define en la pieza de equipo y se utiliza para interfaz, selección de objetivo y resolución.
- Los requisitos de dados se definen en la pieza y se utilizan para validar asignación y calcular el resultado.
- Las ranuras se definen en el equipo/personaje y determinan qué se puede mostrar y equipar.
- Los efectos de conjunto se calculan a partir del equipo realmente equipado.
- La defensa se calcula desde armadura, escudo, dados y efectos aplicables; no se mantiene una defensa paralela en la interfaz.

## 28. Requisitos funcionales críticos del combate

La implementación no se considera correcta si falla cualquiera de estos puntos:
- El combate se abre al activar una amenaza que debe iniciar combate.
- La selección del enemigo funciona pulsando la habitación o el área de selección del enemigo; no depende de un icono diminuto.
- Se pueden asignar dados a las piezas que realmente aparecen equipadas.
- Se respeta la regla de uso de uno o dos dados de armas físicas y la exigencia de dos dados azules en armas mágicas.
- El equipo a dos manos muestra solo su espacio; no aparecen espacios de mano secundaria.
- El equipo de una mano muestra la combinación real de mano principal y secundaria.
- La armadura equipada aparece con su espacio de defensa.
- Los enemigos remotos dentro del alcance pueden seleccionarse como objetivos.
- El ataque a distancia físico aplica −1 solo a rango 0.
- El ataque mágico remoto no exige línea de visión para alcanzar al objetivo; la línea de visión se comprueba para el contraataque mágico del enemigo.
- El enemigo no contraataca más de una vez por resolución de combate.
- La modalidad de contraataque se determina por el mayor daño causado al enemigo; los empates se resuelven según el daño efectivo que cada contraataque causaría al jugador.
- Si el jugador combate sin asignar dados, se aplica el mayor de los tres contraataques del enemigo, reducido por la defensa del jugador.
- Al sobrevivir el enemigo, el contraataque se resuelve y el jugador debe confirmar la finalización del turno, perdiendo dados disponibles y movimiento acumulado.
- La ventana de combate puede cerrarse sin eliminar el estado de combate ni borrar las asignaciones pendientes.
- La barra fija no cambia al asignar dados; los valores preparados se muestran exclusivamente en la ventana de combate.
- Al derrotar un enemigo, la recompensa se adjudica y el jugador puede continuar o terminar según las reglas.
- La UI no ofrece acciones imposibles según los dados, equipo o estado real.

## 29. Mensajes y estados de interacción

Cada interacción debe tener:
- Condición para estar disponible.
- Coste de dados/HP/XP, si existe.
- Requisitos de color y valor.
- Resultado mecánico.
- Actualización del estado de partida.
- Mensaje narrativo o de confirmación exacto, cuando esté definido.
- Mensaje de error o requisito incumplido, cuando corresponda.

Un mensaje no sustituye la resolución mecánica. Si una trampa se desactiva, se actualiza su estado; si una reliquia se recoge, se actualiza su portador/estado; si se gana una recompensa, se modifica XP o equipo.

## 30. Pruebas mínimas de regresión

**Personaje y equipo**
- Empezar con dos piezas de una mano.
- Empezar con una pieza de dos manos.
- Intentar equipar escudo con arma de dos manos: debe rechazarse.
- Equipar arma de una mano y escudo: ambos aparecen.
- Equipar arma de dos manos: mano secundaria queda bloqueada y no aparece.
- Equipar/des equipar piezas de conjuntos y recalcular bonificaciones.
- Comprobar espacios de accesorio extra del conjunto Mago.

**Combate**
- Enemigo en la habitación actual.
- Enemigo revelado a distancia dentro del alcance.
- Enemigo fuera de alcance.
- Ataque físico a distancia a rango 0 y rango 1.
- Ataque mágico que dobla esquina.
- Contraataque mágico con y sin línea de visión.
- Varios ataques del jugador en una ronda: un único contraataque enemigo.
- Derrotar enemigo y continuar contra otro.
- Varios enemigos en una misma habitación.

**Trampas y objetivos**
- Superar trampa sin desactivarla.
- Fallar trampa y aplicar consecuencia correcta.
- Desactivar trampa y obtener recompensa una sola vez.
- Aplicar bonificación Ladrón a desactivación.
- Recoger reliquia y mostrar el mensaje literal.
- Transportar y entregar reliquia; actualizar ambos estados.
- Probar «El destino roto»: registro de enemigo derrotado y trampa desactivada solo durante su etapa activa; ofrenda de dado 4+; recompensa de equipo con pila nueva agotada y descarte disponible; cumplimiento independiente de aceptar/rechazar la recompensa.

**Mazo**
- Recompensa Equipo con mazo disponible.
- Recompensa Equipo con mazo agotado y descarte disponible.
- Buscar con descarte vacío.
- Forzar destino con 0, 1 y 2 o más cartas en el mazo.

---

# PARTE X — PENDIENTES Y LÍMITES DE ESTE DOCUMENTO

## 31. Pendientes de precisión

1. (Resuelto en la sección 24.1) Entrada de catálogo «Recuperar la Reliquia Perdida»: recuperar la reliquia en la sala asignada a su rol de etapa y devolverla a la Cámara del Juez.
2. Diseñar los otros siete objetivos del catálogo inicial de diez, incluyendo sus condiciones, pasos, interacciones, recompensas y posibles guardianes/élites.
3. (Parcialmente resuelto en la sección 25.6) Primera ficha de Juez: Met Atron. Quedan por diseñar los otros cinco Jueces del catálogo, con sus estadísticas, habilidades, reglas particulares y textos narrativos.
4. (Resuelto provisionalmente en la sección 25.4 y en el bloque de diseño del catálogo) Primera versión del catálogo de fragmentos: once fragmentos revisados individualmente, con efectos provisionales validados por el usuario. El catálogo puede ampliarse en futuras versiones. El sistema de consulta y adquisición, la selección aleatoria de hasta tres opciones, el descarte y la renovación de la pila están definidos en la sección 25.4. La implementación de estos efectos y del flujo de adquisición sigue pendiente; documentar una regla no implica que esté implementada. La arquitectura debe admitir efectos permanentes tipados y extensibles.
5. (Resuelto) La entrada de catálogo «El destino roto» interactúa con la sala que corresponda a su rol de etapa: Sala de Presagios si ocupa el rol Objetivo I o Sala de Adivinación si ocupa el rol Objetivo II. La interacción consulta y actualiza sus tres hitos.
6. (Diferido) Guardianes, élites y enemigos especiales quedan fuera del contenido implementado por ahora. Se incorporarán cuando existan objetivos que los generen. La arquitectura de enemigos debe admitir futuras categorías, perfiles, habilidades y fuentes de generación sin incluir actualmente fichas ni reglas inventadas.
7. (Resuelto en la sección 25.4) Condiciones, costes y secuencia de la interacción **Mirar al destino**.
8. (Resuelto en la sección 25.3) Presentación y seguimiento dinámico de **Consulta del Objetivo**.
9. (Resuelto en la sección 6) Procedimiento global de tirada, relances, combinaciones, asignación y agotamiento de dados.
10. (Resuelto en la sección 5.1 y el catálogo individual de la sección 5.4) Orientación automática de 0°, 90°, 180° o 270°, conservación de entradas originales y conectividad global.
11. (Resuelto en la sección 6) Reglas generales de movimiento del jugador, coste por habitación, interrupciones y excepciones de equipo.
12. (Resuelto en la Parte V — Trampas) Umbrales de desactivación con el modificador exclusivo del conjunto Ladrón.
13. Completar los textos narrativos y mensajes que todavía no estén citados literalmente. Se autoriza a ChatGPT a redactar propuestas creativas para estos textos; deberán presentarse posteriormente al usuario para consulta y aprobación antes de considerarse definitivos.

## 32. Por diseñar o confirmar

**Requisitos de aceptación de interfaz ya confirmados — no son reglas nuevas de juego:**
- En una recompensa de objeto del Artesano, antes de elegir equipar o descartar, se presenta el objeto nuevo y el objeto actualmente equipado en la misma ranura, con sus propiedades completas y diferencias calculadas de forma legible. La comparación es informativa y no cambia el estado hasta que el jugador confirma una opción.
- La vista de Objetivos conserva la descripción narrativa aprobada y presenta por separado el progreso, el plazo y el estado. Los saltos de línea se renderizan como párrafos reales; nunca se muestran secuencias literales `\\n`.
- El registro de acontecimientos dispone de una acción visible para copiar el historial completo, en orden cronológico y desde la fuente real de eventos.
- La selección de enemigos mantiene identidad de instancia entre peón, indicador de grupo, ficha y detalle, incluso cuando existen enemigos del mismo tipo.
- La navegación flotante debe ser accesible, responsive y no ocultar controles esenciales. Los textos secundarios, opciones y estados seleccionados deben conservar contraste suficiente.

- Los detalles puramente estéticos no especificados pueden ajustarse durante la implementación, pero deben respetar los requisitos confirmados de contraste, jerarquía, orientación, navegación y adaptación responsive de la sección 2.5.
- **Implementación del guardado y la carga de partidas:** fuera del alcance de la primera versión. El modelo de estado que deberá conservarse en una futura aplicación queda descrito en `docs/PLAN_TECNICO_IMPLEMENTACION.md`, sección 3.2. La primera versión mantiene la partida solo en memoria durante la sesión y pierde el estado al cerrar o recargar; no debe incorporar persistencia local, perfiles ni carga de partidas.
- Tratamiento de estados temporales y su duración exacta, cuando se definan.
- Catálogo de contenido todavía no documentado.
- Estilo visual de iconos: usar superficies claras detrás de cada icono, con una transparencia leve; mantener la silueta SVG opaca y nítida (negra por defecto, con colores específicos solo donde estén aprobados, como las variantes de esqueletos). El fondo del SVG debe permanecer transparente.
- Arquitectura extensible de fragmentos: el catálogo inicial de once fragmentos y sus efectos provisionales validados están definidos en la sección 25.4. La implementación debe aplicar esos efectos mediante operaciones de dominio tipadas y componibles; no se deben inventar efectos, valores ni fragmentos adicionales.
- Arquitectura extensible de enemigos: admitir futuras familias y proveedores de generación para guardianes y élites vinculados a objetivos, sin implementarlos ni generar contenido provisional.
- Cualquier regla que no aparezca en este documento o en una decisión posterior explícita.

## 32.1. Iconografía de peones y alcance — especificación visual confirmada

Esta sección define exclusivamente la presentación de la interfaz. No modifica reglas de movimiento, alcance, combate ni selección de objetivos.

- Los peones mantienen sus botones, identificadores, atributos ARIA, eventos, foco y áreas de interacción existentes. El SVG/imagen es contenido visual interno y no debe interceptar eventos de puntero.
- La silueta de cada icono es negra, con fondo transparente y un contorno fino que sigue su forma.
- El brillo de alcance se aplica al botón completo, no a la silueta. Se muestra cuando el enemigo puede ser objetivo según la misma consulta de alcance utilizada por el combate. Esto incluye enemigos en la habitación del jugador cuando alguna modalidad equipada permite atacarlos cuerpo a cuerpo.
- Enemigos normales: contorno y brillo rojos.
- Juez: contorno y brillo dorados.
- Jugador: contorno verde; no utiliza el brillo de alcance.
- Esqueletos: comparten el icono `skeleton` — Skoll — https://game-icons.net/1x1/skoll/skeleton.html; solo cambia el color del contorno según su variante: Guerrero rojo, Arquero verde, Hechicero azul, Guardián morado y Lancero naranja.
- Necrófago: `shambling-zombie` — Delapouite — https://game-icons.net/1x1/delapouite/shambling-zombie.html
- Espectro: `spectre` — Lorc — https://game-icons.net/1x1/lorc/spectre.html
- Banshee: `floating-ghost` — Delapouite — https://game-icons.net/1x1/delapouite/floating-ghost.html
- Brujo Corrupto: `oni` — Delapouite — https://game-icons.net/1x1/delapouite/oni.html
- Juez Met Atron: `grim-reaper` — Lorc — https://game-icons.net/1x1/lorc/grim-reaper.html
- Jugador: `person` — Delapouite — https://game-icons.net/1x1/delapouite/person.html
- Icono genérico de reserva para enemigos sin icono específico: `bully-minion` — Delapouite — https://game-icons.net/1x1/delapouite/bully-minion.html
- Todos los recursos Game-icons anteriores se distribuyen bajo CC BY 3.0 y deben conservar su atribución. Los SVG incorporados al repositorio usan silueta negra y fondo transparente; esta adaptación cromática no cambia la autoría.

## 32.2. Catálogo iconográfico de habitaciones, interacciones, navegación y fragmentos

**ESPECIFICACIÓN VISUAL CONFIRMADA.** Esta sección completa la asignación de iconos de los elementos de interfaz y contenido que deben tener representación gráfica. No añade reglas mecánicas ni altera el comportamiento de habitaciones, trampas, interacciones o fragmentos.

Todos los recursos indicados proceden de Game-icons y se distribuyen bajo licencia **CC BY 3.0**. Se debe conservar el nombre del icono, su autoría y el enlace de atribución. Los recursos deben estar integrados directamente en el HTML como SVG inline o como datos SVG embebidos; no se permiten rutas a archivos externos, CDN ni peticiones de red para mostrar iconos. La aplicación debe conservar su presentación iconográfica sin conexión.

### Habitaciones de trampa

- Icono genérico visible en la habitación: `wolf-trap` — Lorc — https://game-icons.net/1x1/lorc/wolf-trap.html
- Icono específico dentro de la ventana de resolución de la prueba:
  - Dardos: `striking-arrows` — Lorc — https://game-icons.net/1x1/lorc/striking-arrows.html
  - Bola de Fuego: `plasma-bolt` — Lorc — https://game-icons.net/1x1/lorc/plasma-bolt.html
  - Derrumbe: `stone-pile` — Delapouite — https://game-icons.net/1x1/delapouite/stone-pile.html
  - Foso de Púas: `stakes-fence` — Delapouite — https://game-icons.net/1x1/delapouite/stakes-fence.html
  - Inestabilidad del destino: `star-skull` — Lorc — https://game-icons.net/1x1/lorc/star-skull.html
  - Cámara de la Roca Rodante: `stone-sphere` — Lorc — https://game-icons.net/1x1/lorc/stone-sphere.html

### Habitaciones de enemigos y Cámara del Juez

- Al revelar una habitación de enemigos, durante la animación inicial de aparición/generación se muestra parpadeando `pumpkin-mask` — Lorc — https://game-icons.net/1x1/lorc/pumpkin-mask.html
- Tras finalizar esa presentación inicial, el icono de la habitación cambia al de la interacción Buscar: `open-chest` — Skoll — https://game-icons.net/1x1/skoll/open-chest.html
- Cámara del Juez: `crowned-skull` — Lorc — https://game-icons.net/1x1/lorc/crowned-skull.html

### Interacciones de habitaciones

Cada interacción utiliza el icono asignado a continuación. Convertidor de Destino y Forzar el Destino son interacciones distintas y sus iconos no deben intercambiarse.

- Buscar: `open-chest` — Skoll — https://game-icons.net/1x1/skoll/open-chest.html
- Teletransportación: `magic-gate` — Lorc — https://game-icons.net/1x1/lorc/magic-gate.html
- Fuente de Curación: `health-potion` — Delapouite — https://game-icons.net/1x1/delapouite/health-potion.html
- Previsión Lejana: `spyglass` — Lorc — https://game-icons.net/1x1/lorc/spyglass.html
- Destino Mortal: `thunder-struck` — Lorc — https://game-icons.net/1x1/lorc/thunder-struck.html
- Convertidor de Destino: `dice-fire` — Delapouite — https://game-icons.net/1x1/delapouite/dice-fire.html
- Revertir el Destino: `duration` — Delapouite — https://game-icons.net/1x1/delapouite/duration.html
- Forzar el Destino: `anvil-impact` — Lorc — https://game-icons.net/1x1/lorc/anvil-impact.html

### Reverso de habitaciones ocultas y navegación principal

- Reverso de habitaciones ocultas: `doorway` — Lorc — https://game-icons.net/1x1/lorc/doorway.html. El reverso conserva el diseño gris sólido previamente establecido; añadir el símbolo no autoriza a reintroducir degradados ni texturas.
- Registro: `stabbed-note` — Delapouite — https://game-icons.net/1x1/delapouite/stabbed-note.html
- Apariencia: `palette` — Delapouite — https://game-icons.net/1x1/delapouite/palette.html
- Pestaña Mazmorra: `doorway` — Lorc — https://game-icons.net/1x1/lorc/doorway.html
- Pestaña Personaje: `strong` — Lorc — https://game-icons.net/1x1/lorc/strong.html
- Pestaña Objetivos: `hazard-sign` — Lorc — https://game-icons.net/1x1/lorc/hazard-sign.html
- Pestaña Ayuda: `info` — Delapouite — https://game-icons.net/1x1/delapouite/info.html

### Fragmentos de destino

- Todos los fragmentos utilizan el mismo icono: `rune-stone` — Lorc — https://game-icons.net/1x1/lorc/rune-stone.html
- La identidad de cada fragmento se diferencia mediante el color, no mediante un icono distinto:
  1. Fragmento del Caminante: verde.
  2. Fragmento del Devorador: dorado.
  3. Fragmento del Herrero: gris.
  4. Fragmento del Vampiro: rojo oscuro.
  5. Fragmento del Inmortal: blanco azulado claro.
  6. Fragmento del Tiempo: azul cielo claro.
  7. Fragmento de la Vida: rojo.
  8. Fragmento del Explorador: verde oscuro.
  9. Fragmento del Berserker: naranja.
  10. Fragmento del Tejedor: plateado.
  11. Fragmento del Maestro de armas: morado.
- Las tonalidades próximas deben ser suficientemente distintas en pantalla: Caminante/Explorador, Herrero/Tejedor y Vampiro/Vida.


### Tratamiento de los iconos en el tablero

- Cada habitación revelada muestra su icono identificador como una marca de agua de fondo levemente transparente. Es exclusivamente decorativo: no es un botón, no recibe foco, no captura eventos ni modifica el área interactiva de la habitación.
- El icono queda visualmente detrás del nombre, tipo, salidas, peones y controles de la sala. La transparencia debe permitir reconocerlo sin perjudicar la legibilidad del contenido ni el contraste de los controles.
- En una habitación de enemigos, `pumpkin-mask` parpadea durante la presentación inicial de aparición/generación; al terminar esa presentación se sustituye por `open-chest`.
- El reverso de una habitación oculta puede mostrar `doorway` con el mismo tratamiento decorativo y sin revelar su identidad ni su contenido. Se mantiene el diseño gris sólido establecido para el reverso.


### Tratamiento de los iconos en el tablero

- Cada habitación revelada muestra su icono identificador como una marca de agua de fondo levemente transparente. Es exclusivamente decorativo: no es un botón, no recibe foco, no captura eventos ni modifica el área interactiva de la habitación.
- El icono queda visualmente detrás del nombre, tipo, salidas, peones y controles de la sala. La transparencia debe permitir reconocerlo sin perjudicar la legibilidad del contenido ni el contraste de los controles.
- En una habitación de enemigos, `pumpkin-mask` parpadea durante la presentación inicial de aparición/generación; al terminar esa presentación se sustituye por `open-chest`.
- El reverso de una habitación oculta puede mostrar `doorway` con el mismo tratamiento decorativo y sin revelar su identidad ni su contenido. Se mantiene el diseño gris sólido establecido para el reverso.

### Reglas técnicas de integración offline

- Los iconos deben estar integrados en el HTML como SVG inline o SVG embebidos en datos locales. No deben depender de archivos SVG externos, rutas relativas, servidores de imágenes, CDN ni conexiones de red.
- La atribución CC BY 3.0 debe mantenerse en la documentación/créditos de la aplicación aunque el recurso esté embebido.
- La adaptación de color, tamaño, contorno o tratamiento visual no debe alterar la correspondencia semántica del icono ni su autoría.
- Los iconos son elementos visuales: no deben interceptar eventos, cambiar áreas clicables ni sustituir botones o controles accesibles.


## 32.3. Acceso permanente a atribuciones y licencias

**ESPECIFICACIÓN DE INTERFAZ CONFIRMADA.** Las atribuciones de recursos de terceros deben poder consultarse durante toda la experiencia, no únicamente desde la pantalla inicial o el pie de página.

- Dentro del menú **Configuración** se incorpora la acción **Atribuciones y licencias**, agrupada bajo el encabezado **Información**.
- La acción abre una ventana modal independiente, coherente con el sistema visual de las ventanas existentes, con desplazamiento interno cuando el contenido exceda la altura disponible.
- La ventana presenta el nombre de cada recurso gráfico, su autor, la licencia aplicable y un enlace a su ficha original. Los enlaces externos se abren de forma segura y no son necesarios para visualizar ni utilizar los recursos del juego sin conexión.
- La ventana incluye la referencia y el enlace a los términos de Creative Commons Attribution 3.0 (CC BY 3.0), cuando esa sea la licencia aplicable a los recursos listados.
- La lista se genera desde el registro central de atribuciones de iconos; no se mantiene una segunda lista manual que pueda quedar desactualizada respecto de los recursos integrados.
- La ventana puede cerrarse mediante su botón de cierre, al pulsar Escape o al activar el fondo exterior. Al cerrarse, el foco vuelve al control que la abrió. El foco permanece contenido en la ventana mientras esté abierta.
- El pie de página conserva únicamente la identificación del juego; no duplica el catálogo completo de atribuciones.
- La documentación y los créditos deben ampliarse cuando se incorporen recursos de terceros con otras autorías o licencias. No se debe atribuir automáticamente CC BY 3.0 a recursos cuya licencia sea distinta.

Esta sección regula la disponibilidad y presentación de la información legal; no modifica las licencias de los recursos ni sustituye las obligaciones de atribución que correspondan a cada autor.

## 33. Regla de mantenimiento del documento

- Este documento es la referencia maestra de diseño para la reconstrucción.
- Toda decisión nueva debe incorporarse aquí antes o junto con su implementación.
- Una regla pendiente solo pasa a confirmada cuando el usuario la define o valida expresamente.
- No cambiar nombres, estadísticas, efectos ni textos literales sin autorización.
- No asumir que una regla está implementada porque aparezca documentada.
- Mantener separadas las reglas confirmadas, las pendientes y las decisiones técnicas.
- Las versiones antiguas del prototipo se conservan como archivo histórico; el nuevo código debe construirse sobre una arquitectura limpia.

---

**Fin del documento maestro — versión de consolidación 2.1 (2027-01-01)**

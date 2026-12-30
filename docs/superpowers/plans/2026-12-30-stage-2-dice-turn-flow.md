# Etapa 2 — Motor de dados y flujo de turno

**Estado:** planificación y pruebas iniciales.  
**Rama:** `work/stage-0-foundation`  
**Fuente normativa:** `docs/REGLAMENTO_MAESTRO_PROVISIONAL.md`, secciones 3.6, 6.1–6.9 y 8.1–8.5.

## Objetivo

Implementar el motor de dados como lógica de dominio independiente del mapa. El jugador debe poder preparar un turno, lanzar y relanzar dados, confirmar combinaciones sin solapamientos, utilizar dados disponibles y cerrar el turno respetando las confirmaciones y excepciones documentadas.

## Límites

- No implementar generación de mazmorra, habitaciones, movimiento sobre mapa, interacciones, trampas reales ni combate.
- La preparación no resolverá todavía eventos que dependan de enemigos, objetivos o del mapa. Se conservará la separación para conectarlos en etapas posteriores.
- Las acciones consumirán dados mediante una operación de dominio genérica; sus reglas específicas de color, valor, alcance y efectos pertenecen a las etapas que implementen cada acción.
- No se inventarán efectos para reglas que el maestro no detalle.

## Diseño propuesto

1. **Dice**: crea el pool según la distribución racial y los dados extra de conjuntos activos; ejecuta tirada inicial y relances; detecta candidatos de combinación; valida y confirma asignaciones; clasifica estados; permite gastar un dado una sola vez.
2. **Turn**: controla preparación, fase de dados, fase de acciones y finalización. Una finalización voluntaria con dados disponibles queda pendiente de confirmación; cancelar conserva el estado; Derrumbe termina inmediatamente. Los casos de agotamiento y contraataque obligatorio se modelan sin implementar el combate.
3. **UI**: presentar el estado del turno, dados por color, relances restantes, candidatos de combinación, selección/confirmación, dados disponibles/agotados/no asignados y control de fin de turno. Mantener el color de cada dado en todos sus estados.
4. **Diagnóstico**: pruebas de dominio reproducibles con azar inyectable y Playwright en Chromium.

## TDD y orden de trabajo

- Añadir primero pruebas que fallen porque los servicios de Etapa 2 aún no existen.
- Ejecutar Playwright y registrar RED.
- Implementar el mínimo servicio de dominio que haga pasar cada bloque de pruebas.
- Añadir cobertura de las nueve combinaciones, elección de dados repetidos, combinaciones múltiples sin compartir dados, límite de relances, estados de dados, habilidades raciales y finalización.
- Conectar la interfaz después de estabilizar el contrato de dominio.
- Ejecutar toda la suite y corregir en la definición original, sin parches duplicados.

## Criterios de salida

- La distribución racial y los dados adicionales por conjuntos producen el pool correcto.
- Tirada inicial y relances se reproducen con azar inyectado; nunca se excede el máximo permitido.
- Se reconocen Pareja, Dos parejas, Trío, Cuatro iguales, Cinco iguales, Full y escaleras de 3/4/5.
- El jugador puede elegir dados concretos; ninguna combinación confirmada comparte dados.
- Solo dados de combinaciones confirmadas pasan a disponibles; los no asignados no pueden gastarse.
- Cada dado se agota al gastarse y no se puede volver a gastar en el mismo turno.
- Se respetan los efectos de habilidades raciales documentados en el momento que corresponde, sin volver a dispararlos por cambios de valor del Gnomo.
- La finalización voluntaria, por agotamiento, por contraataque pendiente y por Derrumbe respeta la sección 6.9.
- La suite automatizada pasa en CI. No se declara validación visual manual si no se ha realizado.

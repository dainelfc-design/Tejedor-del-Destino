# Biblioteca de iconos — Game-icons.net

Esta carpeta contiene los SVG seleccionados para Tejedor del Destino. Son activos locales de desarrollo; el HTML ejecutable final debe incrustarlos en su sprite SVG interno y no cargarlos desde rutas externas durante la partida.

## Tratamiento visual común

- Fondo transparente: se elimina el rectángulo de fondo que acompaña a muchos SVG originales de Game-icons.net.
- Color heredado: los trazados utilizan `currentColor`, para que el renderizador central controle el tono.
- Color predeterminado de interfaz: negro (`#000000`).
- Excepción de esqueletos: el mismo `skoll/skeleton.svg` se reutiliza con cinco tonos configurados por el registro semántico: Guerrero rojo, Arquero verde, Hechicero azul, Lancero naranja y Guardián morado.
- No se altera la geometría de los dibujos; solo se elimina el fondo y se normaliza el color para permitir su tematización.

## Catálogo aprobado

| Uso | Clave o elemento | SVG local | Autor |
|---|---|---|---|
| Raza | Humano | `delapouite/monk-face.svg` | Delapouite |
| Raza | Elfo | `delapouite/woman-elf-face.svg` | Delapouite |
| Raza | Enano | `delapouite/dwarf-face.svg` | Delapouite |
| Raza | Semiorco | `delapouite/orc-head.svg` | Delapouite |
| Raza | Gnomo | `delapouite/wizard-face.svg` | Delapouite |
| Raza | Hada | `delapouite/fairy.svg` | Delapouite |
| Enemigo | Esqueletos (cinco variantes de color) | `skoll/skeleton.svg` | Skoll |
| Enemigo | Necrófago | `delapouite/half-body-crawling.svg` | Delapouite |
| Enemigo | Brujo Corrupto | `delapouite/oni.svg` | Delapouite |
| Interacción | Previsión Lejana | `lorc/cursed-star.svg` | Lorc |
| Interacción | Mirar al destino | `lorc/third-eye.svg` | Lorc |
| Interacción | Entregar reliquia / recoger reliquia | `lorc/gem-pendant.svg` | Lorc |
| Objetivo | Objetivo | `lorc/treasure-map.svg` | Lorc |
| Interacción | Destino Mortal | `lorc/thunder-struck.svg` | Lorc |
| Conjunto | Guerrero | `lorc/swords-emblem.svg` | Lorc |
| Escudo | Escudo Ligero / Escudo pesado / Escudo del Guerrero | `lorc/crenulated-shield.svg` | Lorc |
| Armadura pesada | Armadura de Escamas / Peto del Guerrero y armaduras pesadas | `lorc/breastplate.svg` | Lorc |
| Armadura ligera | Armadura de Cuero / Armadura de Pieles / Armadura Ligera inicial | `delapouite/leather-armor.svg` | Delapouite |
| Arma | Todos los bastones | `lorc/wizard-staff.svg` | Lorc |
| Arma | Todas las varitas | `lorc/fairy-wand.svg` | Lorc |
| Arma | Todos los arcos | `lorc/pocket-bow.svg` | Lorc |
| Arma | Todas las hachas | `delapouite/war-axe.svg` | Delapouite |
| Arma | Daga / Daga Envenenada / Shuriken | `lorc/bowie-knife.svg` | Lorc |
| Arma | Estoque | `skoll/stiletto.svg` | Skoll |
| Arma | Espada corta | `skoll/gladius.svg` | Skoll |
| Arma | Espada bastarda | `lorc/broadsword.svg` | Lorc |

## Créditos y licencia

Iconos de Game-icons.net, autores individuales indicados en el catálogo. Los activos de Game-icons.net se distribuyen bajo Creative Commons Attribution 3.0 Unported (CC BY 3.0). Atribución general: https://game-icons.net/ y licencia: https://creativecommons.org/licenses/by/3.0/.

Cada activo conserva su autor y nombre de archivo en este inventario. Las atribuciones visibles del juego deberán generarse desde el registro de iconos realmente incrustados, sin omitir autores.

## Alcance actual

Los 26 SVG están almacenados aquí como fuentes locales normalizadas. Todavía no se han incrustado en `prototype/fateweaver.html`; esa integración se hará dentro de la sección `IconLibrary` del HTML único, con pruebas de sanitización, renderizado, fallback y funcionamiento offline. No se deben usar estas rutas como dependencias del HTML final.

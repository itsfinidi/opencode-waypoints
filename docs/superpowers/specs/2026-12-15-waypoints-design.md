# OpenCode Waypoints · diseño

Fecha: 15/12/2026 · Estado: aprobado por el usuario el 15/12/2026 · Probado contra: OpenCode
Desktop 2.5.1 en Linux, solo los enganches de la sección 11 (prueba inicial del 15/12/2026,
con un perfil desechable y sesiones sembradas). El resto sale de leer la documentación,
los tipos de `@opencode/plugin` 2.5.1 y el código de la app.

## 1. Qué es y por qué

Un plugin no oficial para OpenCode Desktop que pone, junto a la conversación, una tira
vertical con **un cuadrado numerado por cada mensaje que ha enviado el usuario** (1, 2, 3…).
Pulsar un cuadrado lleva la conversación a ese mensaje.

El motivo: en sesiones largas, volver a algo que escribiste obliga a desplazarse a mano.
OpenCode solo ofrece «mensaje anterior / siguiente» (`Ctrl+Alt+[` y `]`) y un diálogo de
búsqueda (`Ctrl+Alt+G`). Falta una vista permanente con la que saltar de un clic.

Lo que lo distingue de los plugins parecidos que ya existen (tiras de puntos o rayas):
el **número visible sin pasar el ratón**, y que ese número aparece también en el propio
mensaje, así «el 7» significa lo mismo en los dos sitios.

## 2. Alcance

### Primera versión (Desktop)

Decidido por el usuario:

1. Tira vertical a la derecha con cuadrados numerados y desplazamiento propio.
2. El número también en el mensaje de la conversación.
3. Marcar cuadrados con un color, guardado por sesión.
4. Un cuadrado pequeño «↩» para volver al punto donde estabas antes de saltar.
5. Vista previa al pasar el ratón por un cuadrado.
6. Una marca en la tira donde se compactó el contexto.
7. Que no falle en ninguna situación normal de una sesión (sección 5).

### Fuera de la primera versión

- Versión para la terminal: es viable y va en este mismo paquete, pero como segunda
  fase con su propio diseño (sección 9).
- Citar un mensaje escribiendo `#7`, saltar tecleando el número, estado de la respuesta
  en el cuadrado (en marcha, error, archivos tocados), notas de texto en las marcas.
- Llevar las marcas a una sesión bifurcada.

### Lo que nunca debe hacer

- Modificar una sesión: no envía mensajes, no rebobina, no bifurca, no borra nada.
  Solo lee mensajes y guarda sus propias marcas.
- Romper o ralentizar la app. Si una pieza interna de OpenCode no está donde se espera,
  el plugin oculta esa parte y sigue; nunca lanza un error hacia la app.
- Enseñar un número equivocado. Antes que un número dudoso, no se enseña ninguno.
- Enviar datos fuera. Solo habla con el servidor de OpenCode al que pertenece la sesión.

## 3. Cómo se ve

```
 ┌───────────── cabecera de la sesión ─────────────┐
 │                                                  │
 │   [7] ¿y si lo hacemos asíncrono?          ┌──┐  │
 │                                            │↩ │  │  ← solo tras un salto
 │   respuesta…                               ├──┤  │
 │                                            │ 5│  │
 │                                            │ 6│  │
 │                              vista previa ◄│▓7│  │  ← mensaje a la vista
 │   [8] vale, aplícalo                       │ 8│  │
 │                                            ╞══╡  │  ← aquí se compactó
 │   respuesta…                               │ 9│▌ │  ← marcado en color
 │                                            ├──┤  │
 │                                            │★ │  │  ← ver solo los marcados
 ├──────────────── compositor ─────────────────────┤
```

- **Tira**: fija en el borde derecho de la conversación, a la izquierda de la barra de
  desplazamiento de la app. Ocupa como mucho la zona visible entre la cabecera y el
  compositor. Los mensajes más antiguos arriba.
- **Cuadrado**: un botón con el número. El del mensaje que se está leyendo va resaltado.
- **Desplazamiento propio**: cuando no caben todos, la tira se desplaza con la rueda y
  se recoloca sola para mantener a la vista el cuadrado resaltado, salvo mientras el
  ratón está encima de la tira.
- **Número en el mensaje**: una etiqueta pequeña con el mismo número en cada mensaje del
  usuario. Solo informa; no se pulsa. Si el mensaje está marcado, lleva su color.
- **Marcar**: clic derecho sobre un cuadrado abre un menú pequeño con cinco colores y
  «quitar marca». También se llega con teclado. El cuadrado marcado muestra el color.
- **Solo marcados**: el cuadrado «★» al pie alterna entre ver todos y ver solo los
  marcados. Solo aparece si hay alguna marca.
- **Volver «↩»**: aparece arriba tras un salto hecho desde la tira. Devuelve al punto
  de lectura anterior. Guarda hasta 20 saltos por sesión, solo en memoria.
  Objetivo (decisión mía): volver a la **misma altura de lectura**, aunque fuera a
  mitad de una respuesta larga. Si la prueba inicial muestra que eso no es fiable, se
  queda en volver al inicio del mensaje en el que se estaba, y se dice así.
- **Vista previa**: tarjeta a la izquierda del cuadrado, con número, hora, las primeras
  líneas del mensaje y, si esa parte de la conversación ya está cargada, el inicio de
  la respuesta. Siempre como texto plano.
- **Marca de compactación**: una línea entre los dos cuadrados donde ocurrió, con un
  aviso al pasar el ratón («Contexto compactado · automática o manual · hora»).
- **Ajustes**: dos interruptores en Ajustes de OpenCode: mostrar la tira y mostrar el
  número en los mensajes. Tres comandos en la paleta: mostrar u ocultar la tira,
  volver y diagnóstico. Sin atajos de teclado por defecto, para no chocar con otros
  plugins.
- Colores, fuentes y modo claro u oscuro siguen el tema de la app. Respeta la opción
  del sistema de reducir animaciones. Textos en inglés y español.

Decisiones mías, no del usuario, que se pueden cambiar:

- La tira aparece a partir de **dos** mensajes enviados.
- En ventanas estrechas (menos de 768 px) la tira no se muestra, porque la app oculta
  la cabecera donde se engancha.
- Si no hay margen libre a la derecha del texto, los cuadrados se hacen más pequeños y
  semitransparentes hasta que se pasa el ratón.
- En idiomas que se escriben de derecha a izquierda, la tira va en el lado contrario.

## 4. Qué significa el número

- El número es **la posición del mensaje** entre los mensajes del usuario de esa sesión,
  en el orden de la conversación, empezando en 1. No se calcula ordenando los
  identificadores, porque en sesiones bifurcadas y con mensajes en cola no siguen el
  orden de la conversación.
- Cuenta: los mensajes de tipo `user` ya entregados, tengan texto, solo adjuntos o
  vengan de un comando `/`.
- No cuenta: órdenes de consola (`!`), mensajes del sistema, sintéticos, cambios de
  modelo o agente, compactaciones ni mensajes todavía en cola.
- El número **no cambia** al cargar historial antiguo ni al compactar.
- El número **sí se reutiliza** si se rebobina y se envía un mensaje nuevo: los mensajes
  rebobinados se borran y el nuevo ocupa el hueco.
- Las marcas siguen al **mensaje**, no al número.

## 5. Situaciones de una sesión

| Situación | Qué hace OpenCode | Qué hace Waypoints |
| --- | --- | --- |
| Inicio, borrador o sin sesión | No hay sesión | Nada visible |
| Sesión con 0 o 1 mensaje | — | Sin tira; el número del mensaje sí se ve |
| Primer mensaje de una sesión nueva | El mensaje aparece al instante con su identificador definitivo | Se cuenta en cuanto está entregado |
| Sesión larga abierta de golpe | Carga solo los últimos 20–40 mensajes; el resto, por páginas | Pide al servidor la lista completa solo de mensajes del usuario (páginas de 200). No enseña números hasta tenerla entera |
| La lista completa falla (sin conexión) | Las llamadas se rechazan | Oculta tira y números, reintenta con espera creciente y al reconectar |
| Mensaje enviado con el agente ocupado («dirigir») | Fila provisional al final; al entregarse se recoloca y cambia su hora, con el mismo identificador | Cuadrado punteado sin número al final; recibe número al entregarse |
| Mensaje en cola | No está en la conversación, sino en el panel de cola | Igual: cuadrado punteado sin número; no se puede saltar a él |
| Envío fallido o cancelado | La fila desaparece | El cuadrado punteado desaparece |
| Respuesta en marcha | Crece el final de la conversación | Sin cambios en los números; la tira no se mueve si se está leyendo más arriba |
| Compactación (automática o manual) | Añade un mensaje de tipo compactación; los mensajes antiguos siguen en la lista y en pantalla | Línea en la tira; números intactos. Si está en marcha, la línea parpadea; si falla, no se dibuja |
| Rebobinar | Oculta los mensajes desde ese punto, sin borrarlos; devuelve el texto al compositor | Oculta esos cuadrados y números; conserva sus marcas |
| Rehacer tras rebobinar | Vuelven todos | Vuelven cuadrados, números y marcas |
| Mensaje nuevo tras rebobinar | Borra para siempre los rebobinados | Recalcula; borra las marcas de mensajes que ya no existen |
| «Editar» un mensaje | No existe; es rebobinar y reenviar, o bifurcar | Cubierto por las dos filas anteriores y la siguiente |
| Bifurcar | Sesión nueva con identificadores nuevos y las horas originales | Numera la nueva desde 1 según su contenido. Las marcas no se copian |
| Sesión de subagente | Sus «mensajes de usuario» los escribe el agente padre | No hay tira ni números |
| Cambio de sesión | La misma vista recibe otra sesión | Todo va ligado a la sesión; se cancelan los saltos y cargas en curso |
| Varias ventanas con la misma sesión | Cada ventana ejecuta el plugin | Las marcas se sincronizan; el resto es por ventana |
| Panel lateral abierto o ventana redimensionada | La conversación cambia de ancho con animación | La tira se recoloca midiendo la conversación |
| Cambiar el ajuste «New timeline» | Vuelve a montar toda la conversación | Vuelve a localizarla |
| Sesión borrada o archivada mientras está abierta | La app sale de la sesión | Se retira la tira; las marcas guardadas quedan huérfanas y no molestan |
| Sesión en un servidor remoto | La sesión tiene su propio cliente | Usa siempre el cliente de la sesión, nunca el de la app |
| Saltar a un mensaje muy antiguo no cargado | La app carga páginas hacia él | Primero se asegura de que el mensaje esté cargado, luego salta una vez. Muestra «buscando…» y se puede cancelar |
| Saltar al mismo mensaje dos veces | La app ignora un destino repetido | Lo trata aparte para que funcione |
| El salto no llega a destino | — | Segundo intento con los comandos «anterior/siguiente»; si falla, aviso breve y nada más |
| El plugin se recarga o se desactiva | La app descarta sus aportaciones | Retira observadores, temporizadores, estilos y cualquier elemento añadido |
| OpenCode cambia por dentro en una versión nueva | — | La pieza que no encuentre su enganche se oculta. Un comando «diagnóstico» dice cuál |

## 6. Enfoques considerados

### Aspecto (decidido por el usuario)

1. **Columna a la derecha con cuadrados numerados** — elegido. Es lo que se pidió y da
   salto en un clic. Coste: no hay un hueco oficial ahí, va superpuesta.
2. Fila en la cabecera, como una paginación. Más robusta, pero con muchos mensajes solo
   enseña los cercanos.
3. Un solo cuadrado que abre una rejilla. No ocupa sitio, pero son dos clics.
4. Panel lateral con índice. Lo más legible, lo que más ocupa y lo más parecido a lo
   que ya existe.

### Cómo saltar (decisión mía)

- **Pedírselo al navegador interno de la app** con un enlace simulado a
  `<ruta de la sesión>#message-<id>` — elegido. La propia app se encarga de la lista
  virtual. Es un mecanismo interno, no una API.
- Encadenar los comandos «mensaje anterior / siguiente» — segundo intento. Los
  identificadores de esos comandos tampoco son estables.
- Mover el desplazamiento a mano — descartado para saltar: pelea con la lista virtual
  y con el modo «seguir el final». Solo se usa para afinar la altura al volver con
  «↩», dentro de historial que ya está cargado.
- Escribir `location.hash` o el historial del navegador — descartado: Desktop usa un
  enrutador en memoria y, según otros autores, en 2.2.6 provocaba un error fatal.

### De dónde sale la lista de mensajes (decisión mía)

- **Consulta paginada al servidor filtrando por tipo `user`**, combinada con los datos
  en vivo de la app — elegido. Da la lista completa sin tocar la conversación.
- Cargar todo el historial en la app — descartado: mueve al lector y es pesado.
- Usar solo lo que la app tenga cargado — descartado: los números cambiarían al cargar
  más historial.

### Cómo poner el número en el mensaje (decisión mía)

- **Solo con CSS**: una regla por mensaje (`#message-<id>::before { content: "7" }`)
  dentro de la hoja de estilos del plugin — elegido si la prueba inicial lo confirma.
  No añade elementos, así que sobrevive sola a la lista virtual.
- Añadir un elemento a cada fila y reponerlo cuando la app la recrea — alternativa si
  el CSS choca con estilos de la app.

## 7. Estructura

Paquete npm `opencode-waypoints`, de momento solo con la parte de Desktop
(`./gui-experimental`), sin parte de servidor. Código en TypeScript con Solid,
empaquetado con el preajuste oficial de Vite de `@opencode/plugin/gui/vite`.

| Pieza | Responsabilidad | Depende de |
| --- | --- | --- |
| `model` | A partir de mensajes, pendientes, punto de rebobinado y compactaciones, produce la lista ordenada de puntos con su número. Funciones puras | Nada (ni Solid ni DOM), para reutilizarla en la terminal |
| `source` | Obtiene y mantiene la lista completa de una sesión: consulta paginada, datos en vivo, eventos, caché en memoria por sesión, cancelación | Cliente de la sesión |
| `host` | Todo lo frágil: localizar la conversación, medirla, saltar, saber qué mensaje está a la vista, generar el CSS de los números, diagnóstico | DOM de la app |
| `marks` | Leer y escribir marcas por sesión; limpiar las huérfanas | Almacenamiento oficial `Store.session` |
| `ui` | Tira, cuadrado, vista previa, menú de colores, «↩», «★» | `model`, `marks`, `host` |
| `plugin` | Registro: hueco `session.header`, estilos, comandos, ajustes, textos | Todo lo anterior |

Reglas para `host`, sacadas del código de la app:

- Los elementos del plugin nunca llevan `data-message-id` ni `data-timeline-row`; la
  app los cuenta para su propia navegación.
- Nada que cambie la altura de una fila: la app mide las filas y un cambio provoca
  saltos de desplazamiento.
- `data-message-id` en una fila es el identificador del **turno**, no de la fila. Solo
  las filas de mensaje del usuario llevan `id="message-<id>"`.
- La tira no se monta dentro del contenedor de desplazamiento de la app, donde un clic
  cuenta como gesto de desplazamiento del usuario.
- Capa visual por debajo de los diálogos y del compositor de la app.

Marcas: `{ versión, marcas: { <id de mensaje>: <color> } }` por sesión. Una marca solo
se borra cuando una lista completa recién obtenida del servidor confirma que el mensaje
ya no existe.

## 8. Orden de trabajo y pruebas

1. **Prueba inicial desechable en Desktop 2.5.1 real**, antes de construir nada más,
   para confirmar cinco enganches: montar la tira alineada con la conversación, saltar
   con el enlace simulado, pintar el número con CSS, detectar el mensaje a la vista y
   restaurar la altura de lectura para «↩».
   - Quién la hace: primero se intenta de forma automática, arrancando Desktop con un
     perfil desechable y controlándolo por su puerto de depuración. Si no se puede, se
     entrega al usuario el plugin de prueba con pasos exactos y qué anotar; mientras
     tanto se avanza solo en `model`.
   - Si falla el salto de las dos formas, la colocación de la tira o la detección del
     mensaje a la vista: se para y se consulta al usuario con las alternativas. No se
     cambia de diseño por cuenta propia.
   - Si falla el número por CSS: se pasa a la alternativa de la sección 6.
   - Si falla la altura exacta de «↩»: se queda en volver al inicio del mensaje.
2. `model` con pruebas unitarias que cubran cada fila de la tabla de la sección 5.
3. `source`, `host`, `marks`, `ui`, con pruebas sobre una conversación simulada.
4. Lista de comprobación manual en Desktop real con un perfil desechable.

Las pruebas simuladas y las hechas en el cliente real se informan por separado.
Windows y macOS quedan sin probar a mano salvo que alguien lo haga.

Versiones (decisión mía): el objetivo es Desktop 2.5.1 en adelante; no se da soporte a
versiones anteriores. La app tiene dos conversaciones intercambiables con el ajuste
«New timeline», que usan los mismos nombres de fila. Se da soporte completo a la que
viene activa por defecto en 2.5.1 y la prueba inicial comprueba también la otra; si la
otra necesitara trabajo propio, en ella el plugin se oculta y se documenta.

La primera versión termina en un plugin que se carga desde la carpeta local y un
repositorio con sus pruebas. Publicar en npm o anunciarlo es un paso aparte que
necesita la aprobación expresa del usuario.

## 9. Terminal (segunda fase, diseño aparte)

Es viable, con diferencias que conviene saber ya:

- Los cuadrados irían en la barra lateral (unas 37 columnas útiles), en rejilla, y se
  pueden pulsar con el ratón.
- No existe salto directo a un mensaje: hay que ir al último y repetir «mensaje
  anterior» N veces. Es más lento y no se detiene en mensajes que solo tienen adjuntos.
- No hay forma conocida de poner el número dentro del mensaje en la terminal.
- Las marcas de Desktop y las de la terminal se guardan en sitios distintos. Para
  compartirlas haría falta añadir una parte de servidor al plugin.

Por eso `model` no depende de nada de Desktop desde el primer día.

## 10. Queda a criterio de quien lo construya

Medidas exactas, colores de las marcas, tiempos de espera y reintentos, forma del menú
de colores, nombres internos, y cómo se organiza la caché, siempre que se cumplan las
secciones 2, 4 y 5.

## 11. Resultados de la prueba inicial (15/12/2026)

Hecha en OpenCode Desktop 2.5.1 real (Linux, ventana de 1280×763, idioma español, tema
oscuro), con un perfil desechable, un proveedor de modelos falso y dos sesiones
sembradas: una de 230 mensajes y otra de 12 con una compactación manual. Las
comprobaciones las ejecutó un plugin desechable desde dentro de la ventana, tres veces.
Se repitieron con el ajuste «Nueva cronología» activado.

| Enganche | Clásica | Nueva cronología | Valores que funcionan |
| --- | --- | --- | --- |
| Localizar y medir | Sí | Sí | El ancla del hueco `session.header` queda dentro de `[data-session-title]` (fijo arriba, 64 px, capa 30). Se sube desde el ancla hasta el primer antepasado que contenga `[data-slot="session-timeline-scroll"]`. El visor es su hijo `.scroll-view__viewport`. La zona no tapada por el compositor es `[data-slot="session-timeline-visible"]`, que contiene la barra de desplazamiento (`.scroll-view__thumb`, 12 px, pegada a la derecha). Al abrir el panel lateral la zona pasó de 1264 a 456 px de ancho y volvió |
| Salto por enlace | Sí | Sí | Primero cargar historial con `data.session.message.loadMore(id)` hasta que `get(id, mensaje)` exista (15 páginas en 125 ms; no mueve al lector). Después un clic en `<a href="${ctx.router.path()}#message-<id>" replace noscroll>`: llega en unos 100 ms con la fila a 64 px del borde, justo bajo el título |
| Salto sin cargar antes | **No** | — | La app pagina sola hacia el destino, pero con pausa entre páginas: en 15 s no llegó al mensaje 3 ni al 120 desde el final |
| Repetir el mismo destino | Sí | Sí | El enlace repetido no hace nada. **Corregido el 15/12 tras la comprobación completa:** navegar antes a la ruta sin ancla no sirve, porque la app responde a un ancla vacía yendo al final de la sesión y a veces anula el salto siguiente (en la primera prueba funcionó por coincidencia de tiempos). Lo que funciona es navegar al mensaje vecino y, 40 ms después, al destino |
| Salto por pasos | Sí | Sí | `ctx.commands.run("message.next" \| "message.previous")` devuelve `true` y avanza exactamente un mensaje del usuario cada vez (con 350 ms entre llamadas) |
| Número por CSS | Sí | Sí | `[id="message-<id>"]{position:relative}` y `[id="message-<id>"]::before{content:"N";position:absolute}`. La fila no tenía `::before` ni `::after`, su altura no cambia (65 px; 97 en la nueva) y el número sigue ahí cuando la lista virtual destruye y recrea la fila |
| Mensaje a la vista | Sí | Sí | El `data-message-id` de la primera fila que no sea `TurnGap` y cuyo borde inferior quede más de 8 px por debajo del título. La regla prevista (línea a 100 px) falló en mensajes con respuestas cortas, porque la línea caía en la fila del turno siguiente |
| Altura de lectura | Sí | Sí | Guardar la clave `data-timeline-key` de la primera fila visible y su distancia al título; para volver, saltar al turno y corregir `scrollTop` con esa distancia. Resultado exacto (−635 px guardado, −635 px al volver) |

Otros hechos comprobados:

- `ctx.router.path()` devuelve `/server/<servidor>/session/<id>`, sin ancla. La dirección
  de la ventana es siempre `oc://renderer/index.html`.
- La columna de texto mide 744 px y va centrada; con la ventana a 1280 px quedan 260 px
  libres a su derecha. La burbuja del mensaje deja 24 px de margen a cada lado dentro
  de la fila.
- La sesión de 230 mensajes abre con 40 mensajes cargados (13 del usuario). La consulta
  al servidor con `type: "user"` y `limit: 200` devolvió los 230 en tres peticiones,
  del más nuevo al más antiguo, y aceptó `cursor` junto con `type` y `limit`.
- Tras una compactación completada el servidor sigue listando los 12 mensajes del
  usuario. En la lista en vivo la compactación es un mensaje `type: "compaction"`; en
  pantalla es una fila `Notice` sin `id`.
- Un paquete en una carpeta local con `name` y `exports["./gui-experimental"]`, sin
  parte de servidor, carga su parte de Desktop, y su parte del proceso principal se
  comunica con la ventana por `Ipc`.
- Los identificadores de los 230 mensajes eran ascendentes; los casos en que no lo son
  (bifurcación, cola) no se han probado en real.

Límite del banco de pruebas: la app empaquetada bloquea a propósito el puerto de
depuración remota (solo lo admite sin empaquetar o en el canal beta), y no se ha
intentado saltar ese bloqueo. Por eso las comprobaciones reales las dirige un plugin
auxiliar cargado únicamente en el perfil desechable. Las acciones que necesitan un
gesto real del sistema (clic derecho, redimensionar la ventana) se simulan con eventos
o quedan para comprobación manual.

Consecuencias para el plan:

- El salto siempre carga antes el historial; el salto que deja paginar a la app queda
  descartado.
- El ancla nunca se borra. Para repetir destino se pasa por el mensaje vecino.
- Tras navegar, la app a veces deja la fila 64 px más arriba, tapada por la cabecera
  (visto después de usar sus propios comandos «anterior/siguiente» y en los saltos
  por el vecino). El plugin recoloca la fila bajo la cabecera y espera a que se quede
  quieta 250 ms antes de dar el salto por hecho.
- «↩» vuelve a la altura exacta de lectura.
- El mensaje a la vista usa la regla de la primera fila bajo el título, no la línea a
  100 px.
- La «Nueva cronología» no necesita trabajo propio.

## 12. Comprobación del plugin completo (15/12/2026)

`node dev/check.mjs` abre OpenCode Desktop 2.5.1 real con un perfil desechable que carga
este plugin y un segundo plugin auxiliar, que actúa sobre lo que Waypoints dibuja y
anota el resultado. Sesiones sembradas con un proveedor de modelos falso: 230 mensajes,
12 con una compactación, 3, y 2 con un mensaje de solo adjunto. Resultado: 21 de 21
(última ejecución tras las correcciones de la revisión final).

| # | Comprobación | Resultado |
| --- | --- | --- |
| R1 | Sesión de 230 mensajes: 230 cuadrados, el último activo, número en cada mensaje visible | Correcto |
| R2 | Pulsar el cuadrado 3 (historial sin cargar): llega en 0,4 s, queda activo y aparece «↩» | Correcto |
| R3 | «↩» vuelve al final | Correcto |
| R3b | «↩» vuelve a la misma altura a mitad de una respuesta larga (diferencia de 0 px) | Correcto |
| R4 | El mismo cuadrado dos veces tras desplazarse, y luego otro distinto | Correcto |
| R4b | Vista previa con número, hora, texto e inicio de la respuesta | Correcto |
| R4c | La vista previa de un cuadrado bajo de la tira se abre hacia arriba y queda en pantalla | Correcto |
| R5 | Marcar en rojo, filtrar con «★», y la marca sigue tras recargar la ventana | Correcto |
| R6 | Sesión compactada: 12 cuadrados y la línea entre el 6 y el 7 | Correcto |
| R7 | Rebobinar al 10 deja 9 cuadrados; rehacer devuelve 12 | Correcto |
| R8 | Rebobinar, confirmar y enviar: 10 cuadrados y la marca del 11 desaparece | Correcto |
| R9 | Mensaje en cola con el agente ocupado: cuadrado punteado, luego numerado | Correcto |
| R10 | Cambiar de sesión deprisa: nunca se ven cuadrados de la otra sesión | Correcto |
| R10b | Mensaje de solo adjunto: cuenta y se describe como «1 adjunto» | Correcto |
| R11 | Sesión de subagente: sin tira ni números | Correcto |
| R12 | Panel lateral: la tira se recoloca y pasa a modo compacto; ventana a 700 px: desaparece y vuelve | Correcto |
| R13 | Comando de mostrar u ocultar la tira; interruptor de números en Ajustes | Correcto |
| R14 | «Nueva cronología» activada: 230 cuadrados, salto y número | Correcto |
| R15 | Desactivar el plugin en Ajustes: no queda ningún elemento ni estilo | Correcto |
| R16 | Errores del plugin en la ventana durante todo lo anterior | Ninguno |

Lo que esta comprobación **no** cubre:

- Ninguna persona lo ha usado todavía a mano, ni se ha cargado en un perfil real.
- Los gestos son eventos simulados: el clic derecho y el paso del ratón se envían como
  eventos, y el desplazamiento se hace escribiendo la posición, no con la rueda.
- Windows y macOS, temas claros, idiomas de derecha a izquierda y servidores remotos.
- Sesiones bifurcadas y sesiones con respuestas reales de un modelo (herramientas,
  errores, reintentos).
- Versiones de OpenCode distintas de la 2.5.1.

## 13. Revisión final y pendientes conocidos (15/12/2026)

Un revisor independiente leyó toda la rama. No encontró fallos críticos. Se corrigió,
con una prueba que antes fallaba para cada cosa:

- Un salto ya no puede navegar la ventana si la app deja de interceptar el enlace: el
  clic se anula y se pasa a los comandos de paso.
- Tras reconectar con el servidor, una lista que ya no encaja con lo cargado se oculta
  hasta volver a pedirla, y las marcas solo se limpian con una lista recién confirmada.
- La vista previa y el menú de marcas se abren hacia arriba en la mitad inferior de la tira.
- Ningún error de un clic o comando llega a la app como excepción o promesa rechazada.
- Las marcas se cambian una a una en lo guardado, y no se escriben antes de que carguen.
- Mover la rueda del ratón detiene un salto en curso.

Pendientes menores, sin corregir:

- Con miles de mensajes la tira rehace cálculos en cada fotograma de desplazamiento
  (medido en simulación: 1 ms por fotograma con 1000 cuadrados, 5 ms con 3000).
- El texto de cada mensaje se vuelve a recortar cada vez que cambia la lista, y se
  guardan en memoria los textos de hasta 8 sesiones.
- El diagnóstico puede decir «missing» para los comandos de paso cuando no llegó a
  hacer falta ninguno, y para el enlace cuando el usuario interrumpió el salto.
- «↩» falla con aviso si se estaba leyendo un turno que empezó con una orden de consola.
- Las fechas de otro año no muestran el año.
- Accesibilidad: «buscando el mensaje N» solo se anuncia como texto emergente; los
  cuadrados pendientes no tienen rol; los puntos de color no se distinguen en modo de
  colores forzados.
- El modo compacto se decide mal en idiomas de derecha a izquierda.
- Dos pruebas comprueban el texto de la hoja de estilos, no el resultado en pantalla.

## 14. Preparación del repositorio público (16/12/2026)

Montado con la misma lógica que OpenCode Tidy:

- Instalación nativa por GitHub (`opencode plugin add github:itsfinidi/opencode-waypoints`)
  y alternativa local con `node scripts/install.mjs`, que solo toca `opencode.json(c)`.
  El paquete para npm se puede generar (`npm run pack:plugin`) pero no está publicado.
- Diez guías (`README.md` y nueve traducciones) y nueve diccionarios de interfaz, con
  una prueba que los mantiene alineados entre sí y con los nombres reales de los menús
  de la app. La sección de ajustes del plugin está en **Ajustes → Preferencias**.
- CI en Linux, macOS y Windows, plantillas, guía de contribución y skill `git-github`.
- Capturas reales de una sesión inventada (`dev/demo.mjs`), en inglés y español.

Comprobado en Desktop 2.5.1 real con perfil desechable: `node dev/check.mjs --via installer`
instaló el plugin con el instalador local y las 21 comprobaciones pasaron sobre esa copia.
No hay versión numerada, etiqueta ni paquete en npm: quedan a la espera de que el
mantenedor lo pruebe.


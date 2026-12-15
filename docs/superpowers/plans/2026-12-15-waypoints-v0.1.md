# OpenCode Waypoints v0.1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un plugin de OpenCode Desktop que muestra una tira vertical con un cuadrado numerado por cada mensaje del usuario, salta a ese mensaje al pulsarlo, y añade número en el mensaje, marcas de color, «volver», vista previa y marca de compactación.

**Architecture:** Paquete solo con parte de Desktop (`./gui-experimental`). Un núcleo puro (`model`) calcula los puntos y sus números; `source` obtiene la lista completa de mensajes del usuario; `host` concentra todo lo que depende de piezas internas de la app; `ui` dibuja con Solid; `gui.tsx` registra hueco, estilos, comandos y ajustes. La prueba inicial en Desktop real (tarea 2) es una puerta: sin su visto bueno no se construye `host` ni `ui`.

**Tech Stack:** TypeScript 5.9, Solid 1.9 (la que trae la app; **no** la 2.x), Vite 7 con el preajuste `gui()` de `@opencode/plugin/gui/vite`, `@opencode/plugin` 2.5.1, Vitest 5 con jsdom 31, Node 24 o superior, npm.

**Spec:** `docs/superpowers/specs/2026-12-15-waypoints-design.md`. Quien ejecute una tarea lee también la especificación; este plan no la repite.

## Global Constraints

- Objetivo: OpenCode Desktop 2.5.1 en adelante. Sin soporte a versiones anteriores.
- El plugin nunca modifica una sesión: no envía mensajes, no rebobina, no bifurca, no borra. Solo lee mensajes y escribe sus propias marcas y preferencias.
- Ningún error sale hacia la app: toda entrada a `host` se envuelve; si un enganche falta, esa parte se oculta.
- Nunca se muestra un número antes de tener la lista completa de mensajes del usuario.
- Sin red propia: solo el cliente de la sesión (`session.server.client` y `session.server.data`), nunca `ctx.client`.
- Los elementos del plugin no llevan `data-message-id` ni `data-timeline-row`, y nada del plugin cambia la altura de una fila de la conversación.
- Nunca se escribe `window.location`, `location.hash` ni `history.*`.
- El texto de los mensajes se pinta siempre como texto plano (`textContent`), nunca como HTML.
- Dependencias fijadas: `@opencode/plugin` `2.5.1`; `solid-js` `^1.9.0`; `vite` `^7`; `vite-plugin-solid` `^2.11`; `vitest` `^5`; `jsdom` `^31`; `typescript` `^5.9`. Ninguna dependencia de ejecución: la app aporta `solid-js`, `effect` y `@opencode/*`.
- El paquete solo importa los módulos que la app comparte: `effect`, `@opencode/plugin/gui`, `@opencode/client`, `@opencode/client/solid`, `solid-js`, `solid-js/web`, `solid-js/store`.
- Antes de escribir código contra Vite, Vitest, Solid o `@opencode/plugin`, consultar su documentación actual (Context7 o `https://opencode.ai/docs/build/plugins/gui/`); no fiarse de la memoria.
- Textos en inglés y español, con las claves de la tarea 8. Código, nombres y commits en inglés.
- El archivo `dist/gui-experimental.cjs` se genera con `npm run build:plugin` y se confirma junto al código. No se usa un script llamado `build`: npm lo ejecutaría al instalar desde Git dentro de OpenCode.
- Nada se publica (npm, GitHub, anuncios) sin aprobación expresa del usuario.
- Las pruebas simuladas y las hechas en Desktop real se informan por separado.
- Trabajar en la rama `feat/v0.1`, no en `main`.

## Review Focus

1. **Texto hostil en un mensaje** (`<img onerror>`, `"}; body{display:none}`, saltos de línea): la vista previa lo muestra literal y la hoja de estilos de números no cambia. → Pruebas en las tareas 3 y 7.
2. **Cambio rápido de sesión con una carga o un salto en curso**: no aparecen cuadrados de la sesión anterior ni se salta en la nueva. → Pruebas en las tareas 4 y 6.
3. **Enganche interno ausente** (la app cambia un selector, o se activa «New timeline» y difiere): no hay excepción, la tira y los números se ocultan y el diagnóstico lo dice. → Pruebas en las tareas 5 y 6.
4. **Sesión con más de 200 mensajes del usuario** (más de una página): la numeración es completa y sin duplicados aunque el servidor repita un cursor. → Prueba en la tarea 4 y comprobación real en la tarea 9.
5. **Texto raro en la vista previa** (solo espacios, emojis, una línea de 5000 caracteres, árabe): se recorta sin partir un carácter y sin desbordar la tarjeta. → Pruebas en las tareas 3 y 7.

---

## Estructura de archivos

```
package.json  tsconfig.json  vite.config.ts  vitest.config.ts  LICENSE
src/
  gui.tsx                 registro del plugin (tarea 8)
  i18n.ts                 textos en y es (tarea 8)
  model/types.ts          tipos compartidos (tarea 3)
  model/build.ts          buildModel, waypointFor, preview (tarea 3)
  model/marks.ts          colores, pruneMarks, visibleItems (tarea 3)
  model/back.ts           pila de «volver» (tarea 3)
  source/fetch.ts         fetchAll, mergeOrder, conversión de mensajes (tarea 4)
  source/feed.ts          createSessionFeed (tarea 4)
  host/selectors.ts       todas las cadenas internas de la app (tarea 5)
  host/timeline.ts        localizar y medir la conversación (tarea 5)
  host/active.ts          mensaje a la vista (tarea 5)
  host/numbers.ts         numbersCSS (tarea 5)
  host/jump.ts            salto (tarea 6)
  host/position.ts        capturar y restaurar la altura de lectura (tarea 6)
  host/diagnose.ts        informe de enganches (tarea 6)
  ui/Rail.tsx  ui/Square.tsx  ui/Preview.tsx  ui/MarkMenu.tsx  ui/rail.css   (tarea 7)
tests/                    un archivo `*.test.ts(x)` por módulo
dev/
  profile.sh              perfil desechable con servidor propio (tarea 1)
  mock-provider.mjs       proveedor de modelos falso (tarea 1)
  seed.mjs                crea sesiones de prueba (tarea 1)
  desktop.mjs             arranca Desktop aislado y lo controla por CDP (tarea 1)
  spike/                  plugin desechable de la prueba inicial (tarea 2; se borra en la 9)
```

---

### Task 1: Esqueleto del paquete y banco de pruebas real

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `LICENSE`, `src/gui.tsx` (mínimo), `tests/smoke.test.ts`, `dev/profile.sh`, `dev/mock-provider.mjs`, `dev/seed.mjs`, `dev/desktop.mjs`
- Modify: `.gitignore`, `README.md`

**Interfaces:**
- Produces:
  - `npm test` (Vitest), `npm run typecheck` (`tsc --noEmit`), `npm run build:plugin` (escribe `dist/gui-experimental.cjs`).
  - `bash dev/profile.sh` → imprime la carpeta de un perfil desechable con `env.sh`; `bash dev/profile.sh --remove <carpeta>` lo borra.
  - `node dev/seed.mjs <nombre>` (con el `env.sh` cargado) → imprime el id de una sesión sembrada. Nombres: `short` (3 mensajes), `long` (230 mensajes), `compacted` (12 mensajes con una compactación manual tras el 6), `attachments` (un mensaje solo con adjunto).
  - `node dev/desktop.mjs <carpeta>` → arranca Desktop con ese perfil y `--remote-debugging-port`, imprime el puerto; exporta `connect(port)` con `evaluate(js)`, `screenshot(path)` y `close()`.

- [ ] **Step 1: Crear la rama y el `package.json`**

`name: "opencode-waypoints"`, `version: "0.1.0"`, `private: true`, `license: "MIT"`, `type: "module"`, `exports: { "./gui-experimental": "./dist/gui-experimental.cjs" }`, `files: ["dist/gui-experimental.cjs", "LICENSE", "README.md"]`, scripts `test`, `typecheck`, `build:plugin` y las devDependencies de Global Constraints. `LICENSE` MIT con titular «OpenCode Waypoints contributors». `.gitignore` añade `dist/*` y `!dist/gui-experimental.cjs`.

- [ ] **Step 2: Prueba de humo que falla**

```ts
// tests/smoke.test.ts
import { readFileSync } from "node:fs"
import { expect, test } from "vitest"
test("the built bundle is one CommonJS file exporting a plugin definition", () => {
  const code = readFileSync("dist/gui-experimental.cjs", "utf8")
  expect(code).toMatch(/exports|module\.exports/)
  expect(code).not.toMatch(/require\(["']solid-js\/(?!web|store)/)
})
```

Run: `npm test` → FAIL (no existe `dist/gui-experimental.cjs`).

- [ ] **Step 3: `src/gui.tsx` mínimo y configuración de Vite**

`export default Plugin.define({ i18n: { en: {} }, setup() {} })` y `vite.config.ts` con `gui()`. `npm test` ejecuta antes `build:plugin`.

- [ ] **Step 4: Verificar**

Run: `npm run typecheck && npm test` → PASS.

- [ ] **Step 5: `dev/profile.sh`**

Perfil bajo `mktemp -d /tmp/opencode/waypoints-profile.XXXXXX` con `HOME`, `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `XDG_STATE_HOME`, `XDG_CACHE_HOME` y `OPENCODE_DB` propios, un archivo marcador `.waypoints-test-profile`, puerto de servicio libre (`opencode service set port`), un repositorio git de ejemplo en `work/sandbox`, y un `opencode.json` global que carga este checkout como plugin por ruta local y declara el proveedor falso. `--remove` solo borra carpetas que contengan el marcador y para antes su servicio. La forma exacta de declarar un proveedor compatible con OpenAI se toma de `https://opencode.ai/docs/providers/`.

- [ ] **Step 6: `dev/mock-provider.mjs`**

Servidor HTTP en `127.0.0.1` y puerto libre que responde a `POST /v1/chat/completions` con un flujo SSE fijo («ok» y un párrafo de 40 líneas cuando el mensaje contiene `long`) y a `GET /v1/models`. Sin dependencias.

- [ ] **Step 7: `dev/seed.mjs`**

Crea la sesión con `opencode api post /api/session` y envía los mensajes uno a uno esperando a que la sesión quede `idle`. Las rutas y cuerpos exactos se leen de `https://opencode.ai/docs/openapi.json` (operaciones `session.prompt`, `session.compact`). Falla con un mensaje claro si la variable `HOME` no apunta a un perfil con el marcador.

- [ ] **Step 8: Comprobar el banco**

Run: `dir=$(bash dev/profile.sh | tail -1) && source "$dir/env.sh" && node dev/seed.mjs long`
Expected: imprime un id `ses_…`; `opencode api get "/api/session/<id>/message?type=user&limit=200"` devuelve 200 elementos y un cursor.

- [ ] **Step 9: `dev/desktop.mjs` y comprobación de aislamiento**

Arranca `/opt/OpenCode/ai.opencode --remote-debugging-port=<libre>` con el entorno del perfil y se conecta por CDP con el `WebSocket` global de Node. Comprobación obligatoria antes de hacer nada más: `evaluate` debe ver en la ventana solo el proyecto `sandbox`. Si en su lugar se activa el Desktop real del usuario (bloqueo de instancia única), el script termina con código 3 y el texto `ISOLATION_FAILED`, sin tocar esa ventana.

- [ ] **Step 10: Commit**

```bash
git add -A && git commit -m "chore: scaffold the package and a disposable test bench"
```

---

### Task 2: Prueba inicial en Desktop real (puerta)

**Files:**
- Create: `dev/spike/package.json`, `dev/spike/gui-experimental.cjs` (escrito a mano, sin build), `dev/spike/run.mjs`
- Modify: `docs/superpowers/specs/2026-12-15-waypoints-design.md` (nueva sección «11. Resultados de la prueba inicial» y la línea «Probado contra»)

**Interfaces:**
- Consumes: `dev/profile.sh`, `dev/seed.mjs`, `dev/desktop.mjs` de la tarea 1.
- Produces: la sección 11 de la especificación, con una fila por enganche: mecanismo que funcionó, valores exactos (selectores, atributos del enlace, esperas) y si vale en las dos conversaciones («clásica» y «New timeline»). Las tareas 5 y 6 toman de ahí sus valores.

- [ ] **Step 1: Plugin de prueba**

Código desechable que, desde el hueco `session.header`, expone en `window.__wp` estas funciones: `mount()` (dibuja una caja fija de 28 px alineada con el borde derecho de `[data-slot="session-timeline-visible"]`), `ids()` (ids de `type:"user"` de `session.server.data.session.message.list`), `jumpLink(id)` (clic simulado en `<a href="${ctx.router.path()}#message-${id}" replace noscroll>`), `jumpStep(delta)` (`ctx.commands.run("message.previous"|"message.next")` repetido), `numberCSS(id, n)` (`ctx.add(Style, …)` con `[id="message-<id>"]::before{content:"<n>"}`), `inView()` (id de turno de la fila que cruza la línea a 100 px del borde superior del visor), `savePos()` y `restorePos(p)`.

- [ ] **Step 2: Ejecutar las cinco comprobaciones**

Run: `node dev/spike/run.mjs` (crea perfil, siembra `long` y `compacted`, arranca Desktop, abre cada sesión y llama a `__wp` por CDP; guarda capturas en `/tmp/opencode/waypoints-spike/`).

Criterio de cada una, en la sesión `long`:

| Enganche | Se da por bueno si |
| --- | --- |
| Tira | La caja queda dentro de la zona visible, no tapa la barra de desplazamiento y sigue alineada al abrir el panel lateral |
| Salto por enlace | Tras `jumpLink` al mensaje 3 (no cargado), `document.getElementById("message-<id>")` existe y su borde superior está dentro del visor en menos de 8 s; un segundo `jumpLink` al mismo id vuelve a funcionar después de desplazarse |
| Salto por pasos | `jumpStep(-5)` deja a la vista el mensaje cinco posiciones antes |
| Número por CSS | El `::before` tiene el contenido pedido (`getComputedStyle(el, "::before").content`), la altura de la fila no cambia y sigue ahí tras desplazarse lejos y volver |
| Mensaje a la vista | `inView()` coincide con el mensaje al que se acaba de saltar |
| Altura de lectura | Tras `savePos()`, saltar al mensaje 3 y `restorePos(p)`, el desplazamiento difiere menos de 40 px del original |

Repetir con el ajuste «New timeline» cambiado.

- [ ] **Step 3: Si `dev/desktop.mjs` terminó con `ISOLATION_FAILED`**

No insistir. Entregar al usuario `dev/spike/` con tres pasos escritos (añadir la ruta a su `opencode.json` global, abrir una sesión larga, pegar en la consola de la ventana un bloque que ejecuta las comprobaciones y copia el resultado) y esperar su resultado. Mientras tanto solo se puede avanzar en la tarea 3.

- [ ] **Step 4: Escribir la sección 11 de la especificación**

Una tabla con los seis enganches, el resultado en cada conversación y los valores exactos. Cambiar «Probado contra: nada todavía» por la versión y fecha reales.

- [ ] **Step 5: Puerta**

- Tira, salto (por enlace **o** por pasos) y mensaje a la vista correctos → seguir.
- Falla alguno de esos tres → **parar** y consultar al usuario con las alternativas de la sección 6 de la especificación. No cambiar de diseño por cuenta propia.
- Falla el número por CSS → la tarea 5 usa la alternativa (elemento absoluto repuesto con `MutationObserver`).
- Falla la altura de lectura → «↩» vuelve al inicio del mensaje; se anota en la especificación.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "docs: record the results of the first real-client check"
```

---

### Task 3: Núcleo puro (`model`)

**Files:**
- Create: `src/model/types.ts`, `src/model/build.ts`, `src/model/marks.ts`, `src/model/back.ts`
- Test: `tests/model-build.test.ts`, `tests/model-marks.test.ts`, `tests/model-back.test.ts`

**Interfaces:**
- Consumes: nada. Estos archivos no importan Solid, DOM ni `@opencode/*`.
- Produces:

```ts
// src/model/types.ts
export type MessageID = string
export interface UserInput { id: MessageID; created: number; text: string; displayText?: string; files: number }
export interface CompactionInput { id: MessageID; created: number; status: "running" | "completed" | "failed"; reason: "auto" | "manual" }
export interface PendingInput { id: MessageID; delivery: "steer" | "queue"; text: string }
export interface ModelInput {
  users: readonly UserInput[]            // en el orden de la conversación
  compactions: readonly CompactionInput[]
  pending: readonly PendingInput[]
  revertMessageID?: MessageID
  child: boolean                         // la sesión tiene sesión padre
}
export type Item =
  | { kind: "waypoint"; id: MessageID; number: number; created: number; preview: string; files: number }
  | { kind: "pending"; id: MessageID; delivery: "steer" | "queue"; preview: string }
  | { kind: "compaction"; id: MessageID; created: number; status: "running" | "completed"; reason: "auto" | "manual" }
export interface Model { items: readonly Item[]; count: number; numbers: ReadonlyMap<MessageID, number> }

// src/model/build.ts
export const PREVIEW_MAX = 280
export function preview(text: string): string
export function buildModel(input: ModelInput): Model
export function waypointFor(model: Model, loadedOrder: readonly MessageID[], turnID: MessageID): MessageID | undefined

// src/model/marks.ts
export const MARK_COLORS = ["red", "orange", "green", "blue", "purple"] as const
export type MarkColor = (typeof MARK_COLORS)[number]
export interface Marks { version: 1; marks: Record<MessageID, MarkColor> }
export function setMark(marks: Marks, id: MessageID, color: MarkColor | undefined): Marks
export function pruneMarks(marks: Marks, existing: ReadonlySet<MessageID>): Marks
export function visibleItems(model: Model, marks: Marks, onlyMarked: boolean): readonly Item[]

// src/model/back.ts
export const BACK_MAX = 20
export type ReadingPoint = { kind: "end" } | { kind: "row"; turnID: MessageID; key: string; offset: number }
export function pushBack(stack: readonly ReadingPoint[], point: ReadingPoint): readonly ReadingPoint[]
export function popBack(stack: readonly ReadingPoint[]): { point: ReadingPoint | undefined; rest: readonly ReadingPoint[] }
```

Reglas que las firmas no determinan:

- `buildModel`: con `child: true` devuelve el modelo vacío. Se excluyen de `users` los ids presentes en `pending` y, si hay `revertMessageID`, los que cumplan `id >= revertMessageID` (comparación de cadenas, la misma que usa la app). El número es la posición 1…n de lo que queda, **en el orden recibido**; nunca se ordena por id. Las compactaciones `failed` y las que cumplan `id >= revertMessageID` se descartan; el resto se coloca justo antes del primer punto con `created` mayor que el suyo, o al final si no hay ninguno. Los `pending` van al final, sin número, en el orden recibido.
- `preview`: usa el texto recibido, junta espacios y saltos en un espacio, recorta extremos, y si supera `PREVIEW_MAX` caracteres corta en un límite de grafema (`Intl.Segmenter`) y añade `…`. En `buildModel` se llama con `displayText ?? text`.
- `waypointFor`: si `turnID` tiene número, lo devuelve; si no, retrocede en `loadedOrder` desde `turnID` hasta el primer id con número; `undefined` si no hay.
- `pruneMarks` y `setMark` devuelven el mismo objeto si nada cambia.
- `visibleItems` con `onlyMarked` devuelve solo puntos marcados, sin compactaciones ni pendientes.

- [ ] **Step 1: Pruebas que fallan, una por fila de la sección 5 de la especificación**

Nombres y afirmaciones mínimas en `tests/model-build.test.ts` (ayudante `u(id, created, text?)`):

```ts
test("numbers follow the given order, not the ids", () => {
  const m = buildModel(input({ users: [u("msg_b", 1), u("msg_a", 2)] }))
  expect(m.items.map(i => i.kind === "waypoint" && [i.id, i.number])).toEqual([["msg_b", 1], ["msg_a", 2]])
})
test("a child session has no waypoints", () => { expect(buildModel(input({ child: true, users: [u("msg_1", 1)] })).items).toEqual([]) })
test("pending prompts are last and unnumbered", () => {
  const m = buildModel(input({ users: [u("msg_1", 1), u("msg_2", 2)], pending: [{ id: "msg_2", delivery: "steer", text: "x" }] }))
  expect(m.count).toBe(1); expect(m.items.at(-1)).toMatchObject({ kind: "pending", id: "msg_2", delivery: "steer" })
})
test("a staged revert hides the messages from its boundary on", () => {
  const m = buildModel(input({ users: [u("msg_1", 1), u("msg_2", 2), u("msg_3", 3)], revertMessageID: "msg_2" }))
  expect([...m.numbers.keys()]).toEqual(["msg_1"])
})
test("clearing the revert brings the same numbers back", …)
test("a compaction sits between the prompts around it and does not renumber", () => {
  const m = buildModel(input({ users: [u("msg_1", 10), u("msg_2", 30)], compactions: [{ id: "msg_c", created: 20, status: "completed", reason: "auto" }] }))
  expect(m.items.map(i => i.kind)).toEqual(["waypoint", "compaction", "waypoint"]); expect(m.numbers.get("msg_2")).toBe(2)
})
test("a failed compaction is not drawn", …)
test("a running compaction after the last prompt is the last item before pending ones", …)
test("an attachment-only prompt counts and has an empty preview", () => { … expect(item).toMatchObject({ number: 1, preview: "", files: 2 }) })
test("displayText wins over text in the preview", …)
test("preview collapses whitespace and cuts at 280 without splitting an emoji", () => {
  const p = preview("a\n\n b " + "👩‍👩‍👧".repeat(400)); expect(p.startsWith("a b ")).toBe(true); expect(p.endsWith("…")).toBe(true)
  expect([...new Intl.Segmenter().segment(p)].length).toBeLessThanOrEqual(PREVIEW_MAX + 1)
})
test("preview of whitespace only is empty", () => expect(preview(" \n\t ")).toBe(""))
test("hostile text stays literal", () => expect(preview('<img onerror=x>"};')).toBe('<img onerror=x>"};'))
test("waypointFor maps a shell or assistant turn to the previous prompt", () => {
  expect(waypointFor(m, ["msg_1", "msg_sh", "msg_2"], "msg_sh")).toBe("msg_1")
})
test("waypointFor is undefined before the first prompt", …)
```

`tests/model-marks.test.ts`: `setMark` añade, cambia y quita; `pruneMarks` quita solo ids ausentes y devuelve el mismo objeto si no hay cambios; `visibleItems` con `onlyMarked`. `tests/model-back.test.ts`: `pushBack` descarta el más antiguo al pasar de 20; `popBack` de pila vacía devuelve `point: undefined`.

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/model-` → FAIL (módulos inexistentes).

- [ ] **Step 3: Implementar los cuatro archivos según las firmas y reglas de arriba**

- [ ] **Step 4: Ejecutar y ver que pasan**

Run: `npm run typecheck && npx vitest run tests/model-` → PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(model): number the user's messages and keep marks and reading points"
```

---

### Task 4: Lista completa de la sesión (`source`)

**Files:**
- Create: `src/source/fetch.ts`, `src/source/feed.ts`
- Test: `tests/source-fetch.test.ts`, `tests/source-feed.test.ts`

**Interfaces:**
- Consumes: tipos de la tarea 3; `MountedSession` y `SessionMessageInfo` de `@opencode/plugin/gui` y `@opencode/client`.
- Produces:

```ts
// src/source/fetch.ts
export const PAGE_LIMIT = 200
export const MAX_PAGES = 100
export interface MessageLister {
  list(input: { sessionID: string; type: "user" | "compaction"; limit: number; cursor?: string },
       options?: { signal?: AbortSignal }): Promise<{ data: readonly unknown[]; cursor: { next?: string } }>
}
/** Todos los mensajes de un tipo, en el orden de la conversación (el más antiguo primero). */
export function fetchAll(lister: MessageLister, sessionID: string, type: "user" | "compaction", signal: AbortSignal): Promise<readonly unknown[]>
export function toUserInput(message: unknown): UserInput | undefined
export function toCompactionInput(message: unknown): CompactionInput | undefined
/** ids obtenidos que no están en vivo, en su orden, seguidos de los ids en vivo en el suyo. */
export function mergeOrder<T extends { id: string }>(fetched: readonly T[], live: readonly T[]): readonly T[]

// src/source/feed.ts
export interface SessionFeed {
  status(): "idle" | "loading" | "ready" | "error"
  model(): Model | undefined             // undefined mientras no esté completa
  loadedOrder(): readonly MessageID[]    // ids de todos los mensajes cargados en la app, en orden
  retry(): void
}
export function createSessionFeed(session: () => MountedSession | undefined): SessionFeed
```

Reglas:

- `fetchAll` no envía `order`: el servidor devuelve del más nuevo al más antiguo y el resultado se invierte. Termina cuando una página llega vacía o sin `cursor.next`. Si un cursor se repite, o se alcanzan `MAX_PAGES`, rechaza con un error; nunca devuelve una lista parcial. Elimina ids duplicados.
- `toUserInput` acepta solo `type === "user"` con `id` que cumpla `/^[A-Za-z0-9_-]+$/`; `files` es el número de adjuntos; `displayText` sale de `metadata` solo si es una cadena. Cualquier otra forma → `undefined`.
- `createSessionFeed`, por cada `session.key`: llama a `data.session.message.sync(id)`; si `data.session.message.more(id)` es falso usa solo la lista en vivo; si no, `fetchAll` de `user` y de `compaction` con el cliente de la sesión, combinado con la lista en vivo mediante `mergeOrder`. `pending` sale de `data.session.pending.list(id)`, `revertMessageID` de `data.session.get(id)?.revert?.messageID` y `child` de que la sesión tenga `parentID`.
- Vuelve a pedir la lista al recibir `session.revert.committed` de esa sesión y cuando `server.connected` pasa a verdadero. En error reintenta a los 2, 4, 8… segundos, con tope de 60.
- Guarda en memoria las listas de las 8 últimas sesiones para mostrarlas al volver, y las refresca en segundo plano.
- Al cambiar de sesión aborta la petición en curso con su `AbortController`.

- [ ] **Step 1: Pruebas que fallan**

`tests/source-fetch.test.ts`, con un `lister` falso de páginas programadas:

```ts
test("walks every page and returns oldest first", async () => { /* 3 páginas desc de 200, 200, 30 → 430 ids ascendentes */ })
test("stops on an empty page even if a cursor came with it", …)
test("rejects instead of returning a partial list when a cursor repeats", async () => { await expect(fetchAll(…)).rejects.toThrow() })
test("rejects when aborted", …)
test("drops duplicate ids across pages", …)
test("never sends order together with a cursor", async () => { … expect(calls.every(c => !("order" in c))).toBe(true) })
test("toUserInput ignores other types and unsafe ids", () => {
  expect(toUserInput({ type: "synthetic", id: "msg_1", time: { created: 1 }, text: "x" })).toBeUndefined()
  expect(toUserInput({ type: "user", id: 'x"]{}', time: { created: 1 }, text: "x" })).toBeUndefined()
})
test("mergeOrder keeps fetched ids first and lets the live order win for the rest", () => {
  expect(mergeOrder([a, b, c], [c, b, d]).map(x => x.id)).toEqual(["a", "c", "b", "d"])
})
```

`tests/source-feed.test.ts`, con una sesión falsa (datos reactivos de Solid y cliente con promesas controladas):

```ts
test("no model until the whole list has arrived", …)
test("uses the live list alone when there is no older history", …)
test("switching session aborts the fetch and never shows the old session's model", …)   // Review Focus 2
test("a committed revert triggers a new fetch", …)
test("a failed fetch reports error and retries after 2 s", …)    // vi.useFakeTimers()
test("a prompt delivered after the fetch is appended with the next number", …)
```

- [ ] **Step 2: Ejecutar y ver que fallan**

Run: `npx vitest run tests/source-` → FAIL.

- [ ] **Step 3: Implementar `fetch.ts` y `feed.ts`**

`feed.ts` usa `createKeyed` de `@opencode/plugin/gui` sobre `session()?.key`, y `data.on(...)` para los eventos, con su baja en `onCleanup`.

- [ ] **Step 4: Ejecutar y ver que pasan**

Run: `npm run typecheck && npx vitest run tests/source-` → PASS.

- [ ] **Step 5: Comprobación contra un servidor real**

Run (con el perfil de la tarea 1 y la sesión `long`): un script de una línea con `fetchAll` sobre `opencode api` → 230 ids, el primero es el del primer mensaje sembrado.
Expected: `230`. Si el servidor rechaza la forma de la petición, corregir `fetchAll` y su prueba antes de seguir.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat(source): load the complete list of the user's messages for a session"
```

---

### Task 5: Enganches de lectura (`host`: localizar, mensaje a la vista, números)

**Files:**
- Create: `src/host/selectors.ts`, `src/host/timeline.ts`, `src/host/active.ts`, `src/host/numbers.ts`
- Test: `tests/host-timeline.test.ts`, `tests/host-active.test.ts`, `tests/host-numbers.test.ts`, `tests/fixtures/timeline.ts`

**Interfaces:**
- Consumes: `Model`, `Marks`, `waypointFor` de la tarea 3; los valores de la sección 11 de la especificación.
- Produces:

```ts
// src/host/selectors.ts — la única fuente de cadenas internas de la app
export const SEL = { scroll, viewport, visible, row, userRow, sessionTitle, composer } as const   // valores de la sección 11
export const rowID = (id: MessageID) => `message-${id}`

// src/host/timeline.ts
export interface Timeline { root: HTMLElement; viewport: HTMLElement; visible: HTMLElement }
export function findTimeline(anchor: Element): Timeline | undefined
export interface RailBox { top: number; right: number; height: number; room: number }   // room: px libres a la derecha del texto
export function measure(timeline: Timeline): RailBox
export function watch(timeline: Timeline, onChange: () => void): () => void               // ResizeObserver + scroll + resize, agrupado en un frame

// src/host/active.ts
export const READING_LINE = 100
export const END_SLACK = 12
export function turnInView(timeline: Timeline): MessageID | "end" | undefined

// src/host/numbers.ts
export function numbersCSS(model: Model, marks: Marks): string
```

Reglas:

- `findTimeline` sube desde `anchor` hasta el contenedor de sesión y busca dentro `SEL.scroll`; devuelve `undefined` si falta cualquiera de las tres piezas. Nunca lanza.
- `turnInView`: `"end"` si al visor le quedan menos de `END_SLACK` px por desplazar; si no, el `data-message-id` de la fila que cruza la línea a `READING_LINE` px bajo el borde superior del visor (descontando la altura de `SEL.sessionTitle`), o el de la fila más cercana.
- `numbersCSS`: una regla base con el aspecto de la etiqueta y, por cada punto, `[id="message-<id>"]::before{content:"<n>"}`; para los marcados añade `--wp-mark:var(--wp-<color>)`. Solo emite ids que cumplan `/^[A-Za-z0-9_-]+$/`. La etiqueta se coloca en absoluto dentro de la fila y no cambia su altura. (Si la sección 11 dice que el CSS no vale, este archivo exporta en su lugar `decorate(timeline, model, marks): () => void`, que mantiene un `<span aria-hidden>` absoluto por fila con `MutationObserver`.)

- [ ] **Step 1: Conversación simulada**

`tests/fixtures/timeline.ts` exporta `makeTimeline({ rows, scrollTop })`, que construye en jsdom el anidamiento descrito en la especificación (`[data-slot=session-timeline-scroll]` → visor → contenido virtual → filas con `data-timeline-row`, `data-message-id` e `id`) y permite fijar los rectángulos de cada fila.

- [ ] **Step 2: Pruebas que fallan**

```ts
// host-timeline
test("finds the three pieces from an anchor in the header", …)
test("returns undefined, without throwing, when a piece is missing", …)          // Review Focus 3
test("measure puts the box inside the visible area and left of the scrollbar", …)
// host-active
test("the row crossing the reading line wins", …)
test("an assistant row reports its turn's id", …)
test("within 12 px of the end reports end", …)
test("no rows reports undefined", …)
// host-numbers
test("emits one rule per waypoint with its number", () => {
  expect(numbersCSS(m, none)).toContain('[id="message-msg_1"]::before{content:"1"}')
})
test("marked waypoints carry their colour variable", …)
test("never emits an id that is not plain", () => { /* modelo forzado con id 'x"]{}' → la cadena no contiene 'x"' */ })   // Review Focus 1
test("an empty model emits no per-message rule", …)
```

- [ ] **Step 3: Ejecutar y ver que fallan** — `npx vitest run tests/host-` → FAIL.

- [ ] **Step 4: Implementar los cuatro archivos**

- [ ] **Step 5: Ejecutar y ver que pasan** — `npm run typecheck && npx vitest run tests/host-` → PASS.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat(host): locate the timeline, find the message in view and number messages"
```

---

### Task 6: Enganches de acción (`host`: saltar, volver, diagnóstico)

**Files:**
- Create: `src/host/jump.ts`, `src/host/position.ts`, `src/host/diagnose.ts`
- Test: `tests/host-jump.test.ts`, `tests/host-position.test.ts`, `tests/host-diagnose.test.ts`

**Interfaces:**
- Consumes: `Timeline`, `SEL`, `rowID`, `turnInView` de la tarea 5; `ReadingPoint` de la tarea 3; sección 11 de la especificación.
- Produces:

```ts
// src/host/jump.ts
export interface JumpHost {
  path(): string                                           // ctx.router.path()
  run(command: string): boolean                            // ctx.commands.run
  loaded(id: MessageID): boolean                           // data.session.message.get(...) !== undefined
  more(): boolean
  loadMore(signal: AbortSignal): Promise<void>
  timeline(): Timeline | undefined
  sessionKey(): string | undefined
}
export type JumpResult = "arrived" | "failed" | "cancelled"
export const JUMP_TIMEOUT = 20_000
export const STEP_LIMIT = 200
export function jump(host: JumpHost, target: { sessionKey: string; id: MessageID; steps: number }, signal: AbortSignal): Promise<JumpResult>

// src/host/position.ts
export function capture(timeline: Timeline): ReadingPoint
export function restore(host: JumpHost, timeline: Timeline, point: ReadingPoint, signal: AbortSignal): Promise<JumpResult>

// src/host/diagnose.ts
export interface Diagnosis { version: string; hooks: Record<"timeline" | "rows" | "jumpLink" | "commands" | "numbers", "ok" | "missing"> }
export function diagnose(host: JumpHost, appVersion: string): Diagnosis
```

Orden de `jump` (los valores concretos de espera y atributos son los de la sección 11):

1. Si `host.sessionKey() !== target.sessionKey` → `"cancelled"`. Se vuelve a comprobar después de cada espera.
2. Mientras `!host.loaded(id)` y `host.more()`: `await host.loadMore(signal)`, hasta `MAX_PAGES` (de `src/source/fetch.ts`) o `JUMP_TIMEOUT`. Si se agota sin cargarlo → `"failed"`.
3. Si la fila ya está montada y a la vista → `"arrived"`.
4. Navegar una sola vez con un `<a href="${host.path()}#message-${id}" replace noscroll>` añadido a `document.body`, pulsado y retirado. Si el destino coincide con el actual, navegar antes a `host.path()` sin ancla y esperar el tiempo que fije la sección 11.
5. Esperar a que `document.getElementById(rowID(id))` exista y esté dentro del visor.
6. Si no llega: `host.run("message.previous" | "message.next")` repetido `min(|steps|, STEP_LIMIT)` veces, y comprobar otra vez.
7. Si sigue sin llegar → `"failed"`. `signal` abortado en cualquier punto → `"cancelled"`.

`capture` devuelve `{ kind: "end" }` si `turnInView` es `"end"`; si no, la clave y el id de turno de la primera fila visible y su distancia al borde superior del visor. `restore` salta al turno guardado y, si la sección 11 dio por buena la altura de lectura, ajusta el desplazamiento con esa distancia; para `{ kind: "end" }` lleva el visor al final.

- [ ] **Step 1: Pruebas que fallan**

```ts
// host-jump (JumpHost falso sobre la conversación simulada)
test("pages history until the target is loaded, then navigates once", …)       // cuenta de clics de enlace === 1
test("arrives without navigating when the row is already in view", …)
test("re-jumping to the current target clears the anchor first", …)
test("falls back to stepping when the link does not bring the row", …)
test("gives up as failed after the step limit", …)
test("is cancelled when the session changes mid-jump", …)                     // Review Focus 2
test("is cancelled when aborted while paging", …)
test("the temporary link never stays in the document", …)
test("never touches location or history", () => { /* espías en history.pushState/replaceState y en el setter de location.hash: 0 llamadas */ })
// host-position
test("capture at the end records end", …)
test("capture mid-reply records the row key and offset", …)
test("restore of end scrolls the viewport to the bottom", …)
// host-diagnose
test("reports missing hooks without throwing on an empty document", …)        // Review Focus 3
```

- [ ] **Step 2: Ejecutar y ver que fallan** — `npx vitest run tests/host-jump tests/host-position tests/host-diagnose` → FAIL.

- [ ] **Step 3: Implementar los tres archivos**

- [ ] **Step 4: Ejecutar y ver que pasan** — `npm run typecheck && npm test` → PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(host): jump to a message, return to the reading point and diagnose hooks"
```

---

### Task 7: Interfaz (`ui`)

**Files:**
- Create: `src/ui/Rail.tsx`, `src/ui/Square.tsx`, `src/ui/Preview.tsx`, `src/ui/MarkMenu.tsx`, `src/ui/rail.css`
- Test: `tests/ui-rail.test.tsx`

**Interfaces:**
- Consumes: `Item`, `Marks`, `MarkColor`, `MARK_COLORS`, `visibleItems` (tarea 3); `RailBox` (tarea 5).
- Produces:

```ts
// src/ui/Rail.tsx
export interface RailProps {
  items: readonly Item[]                    // ya filtrados con visibleItems
  marks: Marks
  active: MessageID | undefined
  box: RailBox
  compact: boolean                          // sin margen libre: cuadrados pequeños y semitransparentes
  canGoBack: boolean
  hasMarks: boolean
  onlyMarked: boolean
  seeking: MessageID | undefined            // salto en curso
  reply(id: MessageID): string | undefined  // inicio de la respuesta, si está cargada
  t(key: string, params?: Record<string, string | number>): string
  time(created: number): string
  onJump(id: MessageID): void
  onCancelJump(): void
  onBack(): void
  onMark(id: MessageID, color: MarkColor | undefined): void
  onToggleOnlyMarked(): void
}
export function Rail(props: RailProps): JSX.Element
```

Comportamiento que la firma no determina:

- Raíz `<nav class="wp-rail" aria-label={t("rail.label")}>`, posición fija con `box`, capa visual 40.
- Cada punto es un `<button class="wp-square">` con el número y `aria-label` «Mensaje N: vista previa»; `aria-current="true"` en el activo; `data-mark="<color>"` si está marcado. Los pendientes son `<span class="wp-square wp-pending">` con `…`, sin acción. Las compactaciones son `<div class="wp-compaction" role="separator" title=…>`, con la clase `wp-running` mientras duran.
- Mientras `seeking` tiene valor, ese cuadrado lleva la clase `wp-seeking` y `title` con `jump.seeking`; pulsarlo otra vez o pulsar `Escape` llama a `onCancelJump`.
- «↩» (`.wp-back`) arriba solo si `canGoBack`; «★» (`.wp-filter`, `aria-pressed`) abajo solo si `hasMarks`.
- La lista se desplaza con la rueda sin barra visible. Cuando cambia `active` y el puntero no está sobre la tira, el cuadrado activo se lleva a la vista con `scrollIntoView({ block: "nearest" })`.
- Vista previa: aparece 150 ms después de `pointerenter` o al recibir foco, a la izquierda del cuadrado; contiene `#N · hora`, el texto del mensaje (o `preview.attachments` si está vacío y hay adjuntos) y, si `reply(id)` devuelve algo, su comienzo. Todo con nodos de texto.
- Menú de marcas: se abre con clic derecho o con la tecla de menú contextual y `Shift+F10`; cinco botones de color con `aria-label` y uno de quitar; se cierra con `Escape`, al elegir o al pulsar fuera; devuelve el foco al cuadrado.
- `rail.css` usa las variables de tema de la app con valor de reserva, por ejemplo `var(--v2-background-bg-layer-02, #2a2a2a)`, define `--wp-red … --wp-purple` y desactiva animaciones bajo `prefers-reduced-motion: reduce`. En `[dir="rtl"]` la tira va a la izquierda.

- [ ] **Step 1: Pruebas que fallan** (render con `solid-js/web` en jsdom)

```tsx
test("renders one numbered button per waypoint, oldest first", …)
test("the active waypoint has aria-current", …)
test("clicking a square calls onJump with its id", …)
test("pending prompts are not buttons", …)
test("Escape or a second click on the seeking square calls onCancelJump", …)
test("a compaction renders as a separator with its title", …)
test("the back square only shows when there is somewhere to go back to", …)
test("the filter square only shows when a mark exists and reflects aria-pressed", …)
test("context menu marks a waypoint and returns focus", …)
test("Escape closes the mark menu without marking", …)
test("the preview shows hostile text literally and creates no elements from it", () => {          // Review Focus 1
  … expect(card.querySelector("img")).toBeNull(); expect(card.textContent).toContain("<img onerror=x>")
})
test("an attachment-only waypoint previews the attachment count", …)
test("a 5000-character single-line preview stays inside the card", () => { /* la tarjeta tiene clase con overflow-wrap:anywhere y max-width */ })   // Review Focus 5
test("the active square is scrolled into view unless the pointer is over the rail", …)
```

- [ ] **Step 2: Ejecutar y ver que fallan** — `npx vitest run tests/ui-` → FAIL.
- [ ] **Step 3: Implementar componentes y hoja de estilos**
- [ ] **Step 4: Ejecutar y ver que pasan** — `npm run typecheck && npx vitest run tests/ui-` → PASS.
- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat(ui): draw the strip with squares, preview, marks, back and filter"
```

---

### Task 8: Registro del plugin

**Files:**
- Create: `src/i18n.ts`
- Modify: `src/gui.tsx`, `tests/smoke.test.ts`
- Test: `tests/i18n.test.ts`, `tests/gui.test.tsx`

**Interfaces:**
- Consumes: todo lo anterior.
- Produces: el `export default Plugin.define({...})` final y `dist/gui-experimental.cjs`.

Decisiones:

- Almacenes declarados: `prefs: Store.global(Schema.Struct({ rail: Schema.Boolean, numbers: Schema.Boolean }), { rail: true, numbers: true })` y `marks: Store.session(<esquema de Marks>, { version: 1, marks: {} })`.
- `ctx.add(Slot, { at: "session.header", render })`: el render devuelve un `<span hidden>` como ancla y un `<Portal>` con `<Rail>`. No dibuja nada si `!input.active`, si `ctx.layout.narrow()`, si `prefs.rail` es falso, si no hay conversación localizada o si el modelo tiene menos de 2 puntos.
- `ctx.add(Style, railCss)` fijo y `ctx.add(Style, () => prefs.numbers && model ? numbersCSS(model, marks) : undefined)` reactivo.
- Antes de cada `onJump` se guarda `capture(timeline)` en la pila de la sesión (`pushBack`); la pila vive en un `Map` por `session.key`.
- `compact` es verdadero cuando `box.room < 48`.
- Limpieza de marcas: `pruneMarks` solo cuando `feed.status() === "ready"` y la lista vino de una carga completa.
- Cada salto tiene su `AbortController`; `onCancelJump`, otro salto o el cambio de sesión lo abortan.
- `reply(id)`: en la lista en vivo de la sesión, el primer texto del primer mensaje `assistant` posterior a ese mensaje y anterior al siguiente mensaje del usuario, pasado por `preview`; `undefined` si esa parte no está cargada.
- Fallo de salto: `ctx.toast.show({ title: t("jump.failed", { number }) })`.
- Comandos (`ctx.add(Command, …)`, sin `bind`): `toggle`, `back` (`enabled` solo si hay pila) y `diagnose` (muestra el resultado de `diagnose` en `ctx.dialogs.alert`).
- Ajustes: `ctx.add(SettingsPage, { id: "waypoints", page: "general", … })` con dos `SettingsRow` y `Switch`.
- Hora: `Intl.DateTimeFormat(ctx.locale.locale(), { hour: "2-digit", minute: "2-digit" })`, con el día delante si no es hoy.

Textos exactos (`src/i18n.ts`):

| Clave | en | es |
| --- | --- | --- |
| `rail.label` | Your messages | Tus mensajes |
| `square.label` | Message {{number}} | Mensaje {{number}} |
| `square.pending.steer` | Will be sent as soon as the agent can take it | Se enviará en cuanto el agente pueda |
| `square.pending.queue` | Queued | En cola |
| `preview.attachments.one` | {{count}} attachment | {{count}} adjunto |
| `preview.attachments.other` | {{count}} attachments | {{count}} adjuntos |
| `preview.reply` | Reply | Respuesta |
| `compaction.auto` | Context compacted automatically · {{time}} | Contexto compactado automáticamente · {{time}} |
| `compaction.manual` | Context compacted manually · {{time}} | Contexto compactado manualmente · {{time}} |
| `compaction.running` | Compacting the context… | Compactando el contexto… |
| `mark.menu` | Mark message {{number}} | Marcar el mensaje {{number}} |
| `mark.red` / `orange` / `green` / `blue` / `purple` | Red / Orange / Green / Blue / Purple | Rojo / Naranja / Verde / Azul / Morado |
| `mark.remove` | Remove mark | Quitar marca |
| `filter.on` | Show only marked messages | Ver solo los mensajes marcados |
| `filter.off` | Show all messages | Ver todos los mensajes |
| `back` | Go back to where you were | Volver a donde estabas |
| `jump.seeking` | Looking for message {{number}}… | Buscando el mensaje {{number}}… |
| `jump.failed` | Couldn't go to message {{number}}. | No se pudo ir al mensaje {{number}}. |
| `command.toggle` | Waypoints: show or hide the strip | Waypoints: mostrar u ocultar la tira |
| `command.back` | Waypoints: go back | Waypoints: volver |
| `command.diagnose` | Waypoints: diagnostics | Waypoints: diagnóstico |
| `settings.title` | Waypoints | Waypoints |
| `settings.rail` | Show the message strip | Mostrar la tira de mensajes |
| `settings.numbers` | Show the number on each message | Mostrar el número en cada mensaje |

- [ ] **Step 1: Pruebas que fallan**

```ts
// i18n.test.ts
test("es has exactly the keys of en", …)
test("every placeholder of en appears in es", …)
// gui.test.tsx — contexto falso de plugin que registra lo que recibe ctx.add
test("registers one header slot, two styles, three commands and one settings section", …)
test("renders nothing for an inactive timeline, a narrow window, or fewer than two waypoints", …)
test("turning numbers off withdraws the numbers style", …)
test("a throw inside host code does not escape the slot render", …)        // Global Constraints
test("the cleanup removes the portal and observers", …)
```

- [ ] **Step 2: Ejecutar y ver que fallan** — `npx vitest run tests/i18n tests/gui` → FAIL.
- [ ] **Step 3: Implementar `i18n.ts` y completar `gui.tsx`**
- [ ] **Step 4: Ejecutar todo** — `npm run typecheck && npm test` → PASS, y `git status` muestra `dist/gui-experimental.cjs` modificado.
- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: register the strip, numbers, commands and settings in OpenCode Desktop"
```

---

### Task 9: Comprobación en Desktop real y cierre

**Files:**
- Create: `dev/check.mjs`
- Modify: `README.md`, `docs/superpowers/specs/2026-12-15-waypoints-design.md` (resultados), `.gitignore`
- Delete: `dev/spike/`

**Interfaces:**
- Consumes: banco de la tarea 1 y el plugin completo.
- Produces: un informe de comprobación en la respuesta al usuario, con lo simulado y lo real separados.

- [ ] **Step 1: `dev/check.mjs`**

Con un perfil nuevo y las sesiones `short`, `long`, `compacted` y `attachments`, comprueba por CDP y guarda una captura por paso en `/tmp/opencode/waypoints-check/`:

| # | Paso | Esperado |
| --- | --- | --- |
| R1 | Abrir `long` | 230 cuadrados; el último es el activo; cada mensaje visible lleva su número |
| R2 | Pulsar el cuadrado 3 | El mensaje 3 queda a la vista y su cuadrado activo; aparece «↩» |
| R3 | Pulsar «↩» | Vuelve al final (o a la altura anterior, según la sección 11) |
| R4 | Pulsar dos veces el mismo cuadrado tras desplazarse | Vuelve a llevar al mensaje |
| R5 | Marcar el 3 en rojo, recargar la ventana | Sigue marcado; «★» visible y filtra |
| R6 | Abrir `compacted` | Línea entre el 6 y el 7; números 1…12 |
| R7 | Rebobinar al mensaje 10 y rehacer | Quedan 9 cuadrados; al rehacer vuelven 12 |
| R8 | Rebobinar al 10 y enviar un mensaje nuevo | 10 cuadrados; una marca puesta antes en el 11 ya no existe |
| R9 | Enviar un mensaje con el agente ocupado | Cuadrado punteado; recibe número al entregarse |
| R10 | Abrir `short`, luego `long` muy deprisa | Nunca se ven cuadrados de la otra sesión |
| R11 | Abrir una sesión de subagente | Sin tira ni números |
| R12 | Abrir el panel lateral y estrechar la ventana por debajo de 768 px | La tira se recoloca; por debajo de 768 px desaparece |
| R13 | Desactivar los dos ajustes | Desaparecen tira y números |
| R14 | Cambiar «New timeline» | Lo que diga la sección 11: funciona o se oculta, sin errores en la consola |
| R15 | Desactivar el plugin en Ajustes → Extensiones | No queda ningún elemento ni estilo del plugin en el documento |
| R16 | Consola de la ventana durante todo lo anterior | Ningún error originado en el plugin |

- [ ] **Step 2: Ejecutar**

Run: `node dev/check.mjs`. Si la tarea 2 acabó en `ISOLATION_FAILED`, esta tabla se entrega al usuario como lista para hacer a mano y se espera su resultado.

- [ ] **Step 3: Corregir lo que falle**, con una prueba simulada que lo reproduzca antes de cada arreglo.

- [ ] **Step 4: README**

En inglés: qué hace, aviso de plugin no oficial y de API experimental, instalación desde carpeta local (`plugins` en el `opencode.json` global), los tres comandos, los dos ajustes, lo que no hace (terminal, versiones anteriores a 2.5.1), y la frase «Tested by hand on Linux with OpenCode Desktop 2.5.1; Windows and macOS are untested» solo si es cierta.

- [ ] **Step 5: Borrar `dev/spike/` y anotar los resultados en la especificación**

- [ ] **Step 6: Verificación final**

Run: `npm run typecheck && npm test && git status --short`
Expected: todo en verde y el árbol limpio tras el commit.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "docs: document the first version and its real-client check"
```

- [ ] **Step 8: Parar aquí**

Informar al usuario. Publicar en GitHub o npm, o instalarlo en su perfil real, requiere que lo pida.

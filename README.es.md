<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Un cuadrado numerado por cada mensaje que has enviado. Pulsa uno para volver a él.</strong></p>

<p align="center">
  <a href="https://github.com/itsfinidi/opencode-waypoints/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/itsfinidi/opencode-waypoints/ci.yml?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-2f5bd3?style=flat-square"></a>
  <a href="https://opencode.ai"><img alt="OpenCode Desktop ≥ 2.6.1" src="https://img.shields.io/badge/OpenCode_Desktop-%E2%89%A5_2.6.1-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/itsfinidi/opencode-waypoints?style=flat-square"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.es.md">Español</a> · <a href="README.fr.md">Français</a> · <a href="README.de.md">Deutsch</a> · <a href="README.it.md">Italiano</a> · <a href="README.pt.md">Português (PT)</a> · <a href="README.br.md">Português (BR)</a> · <a href="README.zh.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a>
</p>

---

> [!IMPORTANT]
> **Waypoints 0.5 necesita OpenCode Desktop 2.6.1 o posterior.** Con OpenCode Desktop 2.5.1, [quédate en Waypoints 0.2.1](#desktop-2-5-1).

Un plugin no oficial para OpenCode Desktop: un cuadrado numerado por cada mensaje que has enviado, para que la pregunta de hace una hora esté a un clic. Solo lee tu sesión; nunca envía, rebobina ni borra nada.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/es/hero-dark.png">
  <img width="100%" alt="Una sesión de ejemplo en OpenCode Desktop con la tira de cuadrados numerados en el borde derecho de la ventana: ↩ arriba, los cuadrados 5 y 7 marcados en verde y morado, una línea tras el 5 donde se compactó el contexto, unos puntos suspensivos en lugar del 8 y el 9, y después el 10 y ★. Bajo cada respuesta, ↑ #4 · 10:42 indica el mensaje al que contesta y cuándo se envió" src="docs/screenshots/es/hero-light.png">
</picture>

<table>
<tr>
<td width="50%">

<img width="400" alt="La tira después de un salto, con el cuadrado ↩ arriba del todo" src="docs/screenshots/es/jump.png">

**Saltar y volver**<br>
Pulsa un cuadrado para ir a ese mensaje; ↩ te devuelve adonde estabas.

</td>
<td width="50%">

<img width="400" alt="La tarjeta de vista previa del mensaje 7: la pregunta y el principio de la respuesta del asistente" src="docs/screenshots/es/preview.png">

**Vista previa**<br>
Tu mensaje y el principio de la respuesta, sin moverte de donde estás.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="El filtro ★ activado: en la tira solo quedan los cuadrados marcados 5, 7 y 8" src="docs/screenshots/es/marks.png">

**Marcas y ★**<br>
Cinco colores para marcar un mensaje. ★ muestra solo los marcados.

</td>
<td width="50%">

<img width="400" alt="Bajo dos respuestas, ↑ #2 · 10:42 y ↑ #3 · 10:42" src="docs/screenshots/es/time.png">

**Número y hora**<br>
Bajo cada respuesta: a qué mensaje contesta y cuándo lo enviaste.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="El menú del cuadrado 7: Mensaje #7, Marcar, Quitar marca y Volver a usar" src="docs/screenshots/es/reuse.png">

**Volver a usar**<br>
Tu mensaje, de nuevo en el cuadro donde escribes. No se envía nada.

</td>
<td width="50%">

<img width="400" alt="Una línea continua tras el cuadrado 2 por una compactación y una punteada tras el 3, donde empieza hoy" src="docs/screenshots/es/days.png">

**Días y compactaciones**<br>
Una línea punteada por cada día nuevo y una continua por cada compactación.

</td>
</tr>
</table>

## Instalación · v0.5.0

**¿Ya tienes Waypoints?** Quítalo antes: `opencode plugin remove opencode-waypoints` si lo instalaste con npm, el comando que usaste con `remove` en lugar de `add` si viene de una etiqueta de GitHub, o quita su ruta de `opencode.json(c)` si es una copia local. Después:

```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.5.0
```

Actívalo cuando OpenCode Desktop te lo pregunte; no pide ningún permiso especial. **npm:** próximamente (la última versión en npm sigue siendo la 0.4.0).

<details>
<summary><strong>Carpeta local, ZIP o a mano</strong></summary>

1. Descomprime el [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.5.0.zip) en una carpeta permanente o clona el repositorio. El plugin compilado ya viene incluido; no hace falta instalar nada con npm.

   ```sh
   git clone --branch v0.5.0 https://github.com/itsfinidi/opencode-waypoints.git
   ```

2. En esa carpeta, ejecuta el instalador (Node.js 24 o posterior). Revisa la vista previa y confirma.

   ```sh
   node scripts/install.mjs
   ```

   Conserva tus otros plugins y comentarios, nunca añade una segunda copia, sustituye cualquier otra entrada de Waypoints y guarda una copia `.waypoints-backup-<date>` junto al archivo que cambia.

   **A mano, o sin Node.js:** Añade la ruta absoluta de la carpeta que contiene `package.json` a `plugins` en `~/.config/opencode/opencode.json` o `~/.config/opencode/opencode.jsonc` (`~` es tu carpeta personal). Conserva las entradas que ya haya. Cambia la ruta de ejemplo por la tuya.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-waypoints"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-waypoints` | `/Users/alex/tools/opencode-waypoints` | `C:/tools/opencode-waypoints` |

3. Reinicia OpenCode Desktop si la tira no aparece y activa el plugin cuando te lo pregunte. Una segunda carpeta con los mismos archivos se cargó sin volver a preguntar; si los archivos cambian, OpenCode Desktop puede volver a preguntar. Para actualizar, sustituye la ruta antigua en vez de cargar dos copias. El ID del plugin es `opencode-waypoints`.

</details>

<details>
<summary><a name="desktop-2-5-1"></a><strong>OpenCode Desktop 2.5.1</strong></summary>

OpenCode Desktop 2.6 ya no carga Waypoints 0.2.1 ni las versiones anteriores, y Waypoints 0.5 no se carga en OpenCode Desktop 2.5.1. En esa versión, quita cualquier otra entrada de Waypoints, fija la versión 0.2.1 con **uno** de estos comandos y no actualices esa entrada:

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

</details>

<details>
<summary><strong>Actualizar o desinstalar</strong></summary>

Una entrada global añade el plugin a todas las ventanas. Para desinstalarlo, cambia `add` por `remove` en el comando que usaste; si es una copia local, quita su ruta de `opencode.json(c)`.

Una entrada de GitHub se queda en su etiqueta. Para pasarla a una versión más reciente, quítala y añade la nueva etiqueta.

Una entrada de npm se queda en la versión que instaló hasta que la actualices. La 0.5.0 aún no está en npm: por ahora este comando mantiene la 0.4.0, y pasará la entrada a la 0.5.0 cuando se publique allí.

```sh
opencode plugin update opencode-waypoints
```

Para tener la 0.5.0 ya, quita la entrada de npm y añade la de GitHub:

```sh
opencode plugin remove opencode-waypoints
opencode plugin add github:itsfinidi/opencode-waypoints#v0.5.0
```

Si vienes de una copia local, quita antes su ruta de `opencode.json(c)`. Tras una actualización, OpenCode Desktop puede volver a preguntar si quieres activar el plugin; el diálogo solo enumera la interfaz y el acceso de solo lectura que tiene cualquier plugin.

</details>

## Uso

- **Pulsa** un cuadrado para saltar a su mensaje.
- **↩** te devuelve adonde estabas.
- **Deja el puntero** sobre un cuadrado para ver una vista previa.
- **Haz clic derecho** en un cuadrado o en uno de tus mensajes para marcarlo o volver a usarlo.
- **La paleta de comandos** reúne los cuatro comandos de Waypoints.

<details>
<summary><strong>Guía completa: tira, números, marcas, Volver a usar, compactación, días</strong></summary>

#### La tira

Abre una sesión en la que hayas enviado al menos dos mensajes. La tira es una columna estrecha en el borde derecho de la ventana, con el mensaje más antiguo arriba. Tiene su propia columna, así que nunca tapa la conversación, el panel lateral ni los ajustes. El cuadrado del mensaje que estás leyendo va resaltado; los cuadrados de color son marcas. Una sesión larga se abrevia como la paginación de una tabla: la tira muestra el primer mensaje, el último y los que rodean al que estás leyendo, con **…** en lugar del resto. Pulsa un **…** para ver los mensajes que oculta; la rueda del ratón no mueve la tira. La tira vuelve a seguir tu lectura cuando desplazas la conversación. Un **…** deja entrever lo que oculta: sus puntos toman los colores de las marcas, una línea continua indica una compactación y una punteada, un día nuevo. Deja el puntero encima para ver cuántos mensajes marcados y compactaciones hay dentro y, en una sesión de varios días, las fechas que abarca.

- **Saltar:** Pulsa un cuadrado. La conversación va a ese mensaje, aunque esté muy atrás en un historial que aún no se había cargado. El cuadrado parpadea mientras Waypoints busca el mensaje; si no lo alcanza en unos segundos, un aviso breve lo dice.
- **Volver:** Tras un salto aparece un cuadrado **↩** al principio de la tira. Te devuelve al inicio del mensaje que estabas leyendo, no al punto exacto de la pantalla. Recuerda los últimos 20 saltos de cada sesión hasta que cierres la ventana.
- **Vista previa:** Deja el puntero sobre un cuadrado para ver el número, la hora, el principio de tu mensaje y cuántos adjuntos tiene. La tarjeta también muestra el inicio de la respuesta si OpenCode la tiene cargada o Waypoints aún conserva el extracto en memoria. En mensajes antiguos quizá tengas que saltar antes al mensaje.
- **Teclado:** Ejecuta **Waypoints: ir a la tira** desde la paleta de comandos. Después usa las flechas, **Inicio** y **Fin** para moverte entre cuadrados e **Intro** para saltar. Waypoints dibuja su propio contorno alrededor del cuadrado que tiene el foco del teclado.

#### Números y hora

El número es la posición del mensaje entre los tuyos en esa sesión, empezando por el 1. No cambia cuando se carga historial más antiguo ni cuando se compacta el contexto. Si rebobinas y envías otra cosa, los mensajes rebobinados se borran y sus números se vuelven a usar.

Bajo cada respuesta, **↑ #7 · 16:37** dice a cuál de tus mensajes contesta y a qué hora lo enviaste, según el reloj de este ordenador; si es de otro día, muestra también la fecha, y si es de otro año, el año. Haz clic derecho en uno de tus mensajes y su menú muestra su número, **Mensaje #7**. Un mensaje que solo lleva adjuntos cuenta. Uno que sigue esperando en la cola no: aparece como un cuadrado atenuado sin número hasta que se entrega.

#### Marcas

Haz clic derecho en un cuadrado y elige uno de los cinco colores en **Marcar**. En la conversación, haz clic derecho en uno de tus mensajes y elige una opción como **Marcar en rojo**. El cuadrado toma ese color. Elige **Quitar marca** en cualquiera de los dos menús para borrarla. Cuando una sesión tiene marcas, un cuadrado **★** al final de la tira muestra solo los mensajes marcados; vuelve a pulsarlo para verlos todos.

Las marcas se guardan por sesión y siguen al mensaje, no a su número. OpenCode Desktop las almacena en este ordenador para todas sus ventanas, y no se copian a una sesión bifurcada. Las marcas hechas con Waypoints 0.2 no pasan a las versiones posteriores.

#### Volver a usar

El menú de un cuadrado y el de tus mensajes en la conversación tienen también **Volver a usar**. Pone el texto de ese mensaje en el cuadro donde escribes, donde esté el cursor, y lleva allí el foco del teclado, para que puedas cambiarlo antes de enviarlo. Si lo que tenías escrito no acaba en un espacio o un salto de línea, se añade delante un salto de línea. Waypoints nunca envía nada ni sustituye o borra lo que tenías escrito. Los adjuntos no se copian; si el mensaje los tenía, la opción dice **Volver a usar (sin adjuntos)**. Si era un comando, recibes lo que tecleaste. Si el mensaje no se puede leer, un aviso breve lo dice.

Solo funciona en la sesión que estás viendo: en el menú de un cuadrado, la opción aparece desactivada cuando no se puede usar. Un mensaje que solo lleva adjuntos no tiene texto que volver a usar: su menú en la conversación no tiene esa opción, y en el menú de su cuadrado aparece desactivada. Con los ajustes abiertos, la opción del menú de un cuadrado no hace nada; cierra antes los ajustes.

#### Compactación

Una línea corta entre dos cuadrados muestra dónde se compactó el contexto. Deja el puntero sobre ella para ver si fue automática o manual, y cuándo. Mientras una compactación está en marcha, su línea se ve atenuada. La compactación nunca cambia un número.

#### Días

Una línea punteada entre dos cuadrados indica dónde empieza un día nuevo, según el reloj de este ordenador. Deja el puntero encima para ver el día. Una sesión que cabe en un día no tiene ninguna.

</details>

<details>
<summary><strong>Ajustes y comandos</strong></summary>

Abre **Ajustes › Waypoints**: **Ctrl+,** abre los ajustes en Linux (en OpenCode Desktop 2.6.1 también los abre el engranaje de la barra superior de la ventana), y **Waypoints** es una página de su columna izquierda. Tiene dos interruptores:

- **Mostrar la tira de mensajes**
- **Mostrar el número en cada mensaje** muestra u oculta **↑ #7 · 16:37** bajo las respuestas.

En la paleta de comandos (**Ctrl+K** en Linux):

- **Waypoints: mostrar u ocultar la tira**
- **Waypoints: volver**
- **Waypoints: ir a la tira** pone el foco del teclado en la tira.
- **Waypoints: diagnóstico** muestra qué partes de la app ha encontrado el plugin. Incluye su texto al informar de un error.

Ningún comando tiene atajo. Puedes asignarles uno en **Ajustes › Atajos**.

</details>

<details>
<summary><strong>Lo que Waypoints no hace</strong></summary>

- Nunca cambia una sesión. No envía, rebobina, bifurca ni borra nada. **Volver a usar** solo pone texto en el cuadro donde escribes; enviarlo es cosa tuya.
- No hace peticiones de red propias. Lee los mensajes del servidor de OpenCode al que pertenece la sesión y nada más.
- No muestra ni la tira ni números en sesiones de subagente, ni la tira en sesiones con menos de dos mensajes tuyos.
- No funciona en la terminal.

</details>

<details>
<summary><strong>Compatibilidad, límites y qué se ha comprobado</strong></summary>

Comprobado en Linux con un perfil desechable y sesiones de ejemplo respondidas por un modelo falso: un plugin auxiliar y la interfaz de inspección de la propia app ejecutaron una serie de comprobaciones dentro de la app real, primero con OpenCode Desktop 2.6.1 y de nuevo con 2.6.4 y 2.6.6; las de esta versión se hicieron con 2.6.6. Cubren la tira junto al panel lateral y los ajustes, saltar a mensajes cargados y sin cargar, saltar dos veces al mismo mensaje, volver, el teclado, marcas desde los dos menús y tras un reinicio, el filtro **★**, **↑ #7** bajo las respuestas con la hora del mensaje al que contestan (hoy, y la fecha en otro día, en inglés y en español), **Volver a usar** desde los dos menús (lo que tenías escrito se queda, el texto va en una línea propia, no se envía nada, y la opción de un mensaje con un adjunto), **Volver a usar** con los ajustes abiertos, compactación, rebobinar y enviar de nuevo, mensajes en cola, un mensaje con solo un adjunto, sesiones de subagente, dos días en una sesión, cambiar de sesión deprisa, los dos interruptores, los cuatro comandos, que aparecen todos en la paleta de comandos, y uno de ellos elegido desde ella, los temas claro y oscuro, el desplazamiento fluido en sesiones de 230 y 3000 mensajes, instalar el paquete desde un registro npm local y desechable con su diálogo de permiso, y cargar una carpeta local indicada en `opencode.json`, añadida a mano y con el instalador. Con la línea de comandos también se probaron `opencode plugin update` y `opencode plugin remove` contra ese registro. Los gestos se simularon; no los hizo una persona. Para todo lo demás, las pruebas automáticas simulan la app.

Sin comprobar: el uso diario en un perfil real, sesiones respondidas por un modelo real, Windows, macOS, varios servidores, idiomas de derecha a izquierda, sesiones bifurcadas, la instalación desde GitHub, que la app ejecute una copia actualizada, y temas distintos del claro y el oscuro propios de la app. En Windows y macOS solo se ejecutan las pruebas automáticas.

La interfaz de plugins de OpenCode Desktop sigue siendo experimental, y Waypoints lee los mensajes con la API del propio servidor, que no forma parte de ella. Tras una actualización de OpenCode puede dejar de funcionar alguna parte: esa parte se oculta, el resto sigue funcionando y **Waypoints: diagnóstico** dice cuál es. La interfaz del plugin está en inglés, español, francés, alemán, italiano, portugués (Brasil), chino simplificado, japonés y coreano, y sigue el idioma de la app. Las guías que no están en inglés, como esta, se tradujeron sin la revisión de un hablante nativo; las correcciones son bienvenidas.

[API de Desktop](https://opencode.ai/docs/build/plugins/gui/)

</details>

## Proyecto

[Historial de cambios](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Cómo contribuir](CONTRIBUTING.md) · [Seguridad](SECURITY.md) · [Licencia MIT](LICENSE)

[![Colaboradores](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

<details>
<summary><strong>Actividad</strong></summary>

[Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

</details>

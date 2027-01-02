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
> **Waypoints 0.10 necesita OpenCode Desktop 2.6.1 o posterior, y OpenCode 2.6.6 o posterior en la terminal.** Con OpenCode Desktop 2.5.1, [quédate en Waypoints 0.2.1](#desktop-2-5-1).

Un plugin no oficial para OpenCode Desktop, y también para OpenCode en la terminal: un cuadrado numerado por cada mensaje que has enviado, para que la pregunta de hace una hora esté a un clic. Solo lee tu sesión; nunca envía, rebobina ni borra nada.

<img width="100%" src=".github/assets/waypoints.gif" alt="Salta al mensaje 4, vuelve a donde estabas leyendo, consulta la vista previa del 7 y filtra la tira para ver solo los mensajes marcados.">

<details>
<summary>Ver una captura en español</summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/es/hero-dark.png">
  <img width="100%" alt="Una sesión de ejemplo en OpenCode Desktop con la tira de cuadrados numerados en el centro de la cabecera de la sesión: ↩ delante, los cuadrados 5 y 7 marcados en verde y morado, una raya corta tras el 5 donde se compactó el contexto, unos puntos suspensivos en lugar del 8 y el 9, después el 10 y, al final, ★. Bajo cada respuesta, ↑ #4 · 10:42 indica el mensaje al que contesta y cuándo se envió" src="docs/screenshots/es/hero-light.png">
</picture>

</details>

<table>
<tr>
<td width="50%">

<img width="400" alt="La tira después de un salto, con ↩ delante del primer cuadrado" src="docs/screenshots/es/jump.png">

**Saltar y volver**<br>
Pulsa un cuadrado para ir a ese mensaje; ↩ te devuelve adonde estabas.

</td>
<td width="50%">

<img width="400" alt="La tarjeta de vista previa del mensaje 7: el nombre de su marca, la pregunta y el principio de la respuesta del asistente" src="docs/screenshots/es/preview.png">

**Vista previa**<br>
Tu mensaje y el principio de la respuesta, sin moverte de donde estás.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="El filtro ★ activado: en la tira solo quedan los cuadrados marcados 5, 7 y 8" src="docs/screenshots/es/marks.png">

**Marcas y ★**<br>
Cinco colores para marcar un mensaje y, si quieres, un nombre. ★ muestra solo los marcados.

</td>
<td width="50%">

<img width="400" alt="Bajo una respuesta, ↑ #3 · 10:42" src="docs/screenshots/es/time.png">

**Número y hora**<br>
Bajo cada respuesta: a qué mensaje contesta y cuándo lo enviaste.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="El menú del cuadrado 7: Mensaje #7, Marcar, Poner nombre…, Quitar marca y Volver a usar" src="docs/screenshots/es/reuse.png">

**Volver a usar**<br>
Tu mensaje, de nuevo en el cuadro donde escribes. No se envía nada.

</td>
<td width="50%">

<img width="400" alt="Una raya corta tras el cuadrado 2 por una compactación y dos puntos tras el 3, donde empieza hoy" src="docs/screenshots/es/days.png">

**Días y compactaciones**<br>
Dos puntos por cada día nuevo y una raya corta por cada compactación.

</td>
</tr>
<tr>
<td colspan="2">

<img width="400" alt="El menú de la línea que sigue al cuadrado 5, donde se compactó el contexto: Recordar lo marcado (1)" src="docs/screenshots/es/remember.png">

**Recordar lo marcado**<br>
Tras una compactación, tus mensajes marcados de vuelta en el cuadro donde escribes. No se envía nada.

</td>
</tr>
</table>

## Instalación · v0.10.1

**¿Ya tienes Waypoints?** Si lo instalaste con npm, basta con `opencode plugin update opencode-waypoints`. Si viene de una etiqueta de GitHub o es una copia local, quítalo antes: el comando que usaste con `remove` en lugar de `add`, o su ruta en `opencode.json(c)`.

```sh
opencode plugin add opencode-waypoints
```

Actívalo cuando OpenCode Desktop te lo pregunte; no pide ningún permiso especial. O, para fijar esta versión:

```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.10.1
```

<details>
<summary><strong>Carpeta local, ZIP o a mano</strong></summary>

1. Descomprime el [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.10.1.zip) en una carpeta permanente o clona el repositorio. El plugin compilado ya viene incluido; no hace falta instalar nada con npm.

   ```sh
   git clone --branch v0.10.1 https://github.com/itsfinidi/opencode-waypoints.git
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

OpenCode Desktop 2.6 ya no carga Waypoints 0.2.1 ni las versiones anteriores, y Waypoints 0.10 no se carga en OpenCode Desktop 2.5.1. En esa versión, quita cualquier otra entrada de Waypoints, fija la versión 0.2.1 con **uno** de estos comandos y no actualices esa entrada:

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

</details>

<details>
<summary><strong>Actualizar o desinstalar</strong></summary>

Una entrada global añade el plugin a todas las ventanas. Para desinstalarlo, cambia `add` por `remove` en el comando que usaste; si es una copia local, quita su ruta de `opencode.json(c)`.

Una entrada de GitHub se queda en su etiqueta. Para pasarla a una versión más reciente, quítala y añade la nueva etiqueta.

Una entrada de npm se queda en la versión que instaló hasta que la actualices:

```sh
opencode plugin update opencode-waypoints
```

Si vienes de una copia local, quita antes su ruta de `opencode.json(c)`. Tras una actualización, OpenCode Desktop puede volver a preguntar si quieres activar el plugin; el diálogo solo enumera la interfaz y el acceso de solo lectura que tiene cualquier plugin.

</details>

## Uso

- **Pulsa** un cuadrado para saltar a su mensaje.
- **↩** te devuelve adonde estabas.
- **Deja el puntero** sobre un cuadrado para ver una vista previa.
- **Haz clic derecho** en un cuadrado o en uno de tus mensajes para marcarlo o volver a usarlo. Haz clic derecho en una respuesta para marcar el mensaje al que contesta.
- **La paleta de comandos** reúne los seis comandos de Waypoints.

<details>
<summary><strong>Guía completa: tira, números, marcas, Volver a usar, recordar lo marcado, buscar, compactación, días</strong></summary>

#### La tira

Abre una sesión en la que hayas enviado al menos dos mensajes. La tira es una fila de cuadrados en el centro de la cabecera de la sesión, con el mensaje más antiguo primero. Si ahí no cabe (un título largo, el panel lateral abierto en una ventana pequeña, las pestañas a la izquierda), va junto a los botones de la cabecera, con menos cuadrados si hace falta. En una ventana estrecha es una columna en el borde derecho de la ventana. El cuadrado del mensaje que estás leyendo va resaltado; los cuadrados de color son marcas. Una sesión larga se abrevia como la paginación de una tabla: la tira muestra el primer mensaje, el último y los que rodean al que estás leyendo, con **…** en lugar del resto. Pulsa un **…** para ver los mensajes que oculta; la rueda del ratón no mueve la tira, ni tampoco la conversación mientras el puntero está sobre un cuadrado. La tira vuelve a seguir tu lectura cuando desplazas la conversación. Los puntos de un **…** toman los colores de las marcas que oculta. Deja el puntero encima para ver cuántos mensajes marcados y compactaciones hay dentro y, en una sesión de varios días, las fechas que abarca.

- **Saltar:** Pulsa un cuadrado. La conversación va a ese mensaje, aunque esté muy atrás en un historial que aún no se había cargado. El cuadrado parpadea mientras Waypoints busca el mensaje; si no lo alcanza en unos segundos, un aviso breve lo dice.
- **Volver:** Tras un salto aparece **↩** al principio de la tira. Te devuelve al inicio del mensaje que estabas leyendo, no al punto exacto de la pantalla. Recuerda los últimos 20 saltos de cada sesión hasta que cierres la ventana.
- **Vista previa:** Deja el puntero sobre un cuadrado para ver el número, la hora, el principio de tu mensaje y cuántos adjuntos tiene. La tarjeta también muestra el inicio de la respuesta si OpenCode la tiene cargada o Waypoints aún conserva el extracto en memoria. En mensajes antiguos quizá tengas que saltar antes al mensaje. Si su marca tiene nombre, sale lo primero.
- **Teclado:** Ejecuta **Waypoints: ir a la tira** desde la paleta de comandos. Después usa las flechas, **Inicio** y **Fin** para moverte entre cuadrados e **Intro** para saltar. Waypoints dibuja su propio contorno alrededor del cuadrado que tiene el foco del teclado.

#### Números y hora

El número es la posición del mensaje entre los tuyos en esa sesión, empezando por el 1. No cambia cuando se carga historial más antiguo ni cuando se compacta el contexto. Si rebobinas y envías otra cosa, los mensajes rebobinados se borran y sus números se vuelven a usar.

Bajo cada respuesta, **↑ #7 · 16:37** dice a cuál de tus mensajes contesta y a qué hora lo enviaste, según el reloj de este ordenador; si es de otro día, muestra también la fecha, y si es de otro año, el año. Haz clic derecho en uno de tus mensajes y su menú muestra su número, **Mensaje #7**. Un mensaje que solo lleva adjuntos cuenta. Uno que sigue esperando en la cola no: aparece como un cuadrado atenuado sin número hasta que se entrega.

#### Marcas

Haz clic derecho en un cuadrado y elige uno de los cinco colores en **Marcar**. En la conversación, haz clic derecho en uno de tus mensajes y elige una opción como **Marcar en rojo**. El cuadrado toma ese color. Elige **Quitar marca** en cualquiera de los dos menús para borrarla. Cuando una sesión tiene marcas, **★**, al final de la tira, muestra solo los mensajes marcados; vuelve a pulsarlo para verlos todos. Un lector de pantalla también recibe el color: **Mensaje 7, marcado en rojo**.

Haz clic derecho en una respuesta para marcar el mensaje al que contesta: es la misma marca, en el mismo cuadrado. Las opciones aparecen cuando OpenCode tiene cargados los dos. Para apuntar por qué lo marcaste, haz clic derecho en su cuadrado y elige **Poner nombre…**: hasta 60 caracteres, como «Decisión: usar la caché». El nombre sale lo primero en la tarjeta de vista previa, y un lector de pantalla lo recibe después del color. **Cambiar nombre…** lo cambia, y guardarlo vacío lo quita. Si cambias el color, el nombre se queda; **Quitar marca** borra los dos. Los nombres se guardan con las marcas, en este ordenador.

Las marcas se guardan por sesión y siguen al mensaje, no a su número. OpenCode Desktop las almacena en este ordenador para todas sus ventanas, y no se copian a una sesión bifurcada. Las marcas hechas con Waypoints 0.2 no pasan a las versiones posteriores.

#### Volver a usar

El menú de un cuadrado y el de tus mensajes en la conversación tienen también **Volver a usar**. Pone el texto de ese mensaje en el cuadro donde escribes, donde esté el cursor, y lleva allí el foco del teclado, para que puedas cambiarlo antes de enviarlo. Si lo que tenías escrito no acaba en un espacio o un salto de línea, se añade delante un salto de línea. Waypoints nunca envía nada ni sustituye o borra lo que tenías escrito. Los adjuntos no se copian; si el mensaje los tenía, la opción dice **Volver a usar (sin adjuntos)**. Si era un comando, recibes lo que tecleaste. Si el mensaje no se puede leer, un aviso breve lo dice.

Solo funciona en la sesión que estás viendo: en el menú de un cuadrado, la opción aparece desactivada cuando no se puede usar. Un mensaje que solo lleva adjuntos no tiene texto que volver a usar: su menú en la conversación no tiene esa opción, y en el menú de su cuadrado aparece desactivada. Con los ajustes abiertos, la tira de la cabecera no se muestra; donde la tira está en el borde de la ventana, la opción del menú de un cuadrado no hace nada hasta que cierras los ajustes.

#### Recordar lo marcado

Tras una compactación el agente se queda con un resumen, y puede que lo que decidiste no esté en él. Haz clic derecho en la línea corta donde se compactó el contexto y elige **Recordar lo marcado (2)**: los mensajes que marcaste antes de ella pasan al cuadro donde escribes, tras una línea que dice «Ten en cuenta estos mensajes míos anteriores:», cada uno con su número, el nombre de su marca si lo tiene, y su texto. El número entre paréntesis dice cuántos son. Puedes cambiar el texto antes de enviarlo: Waypoints nunca envía nada ni sustituye o borra lo que tenías escrito. La opción solo está cuando hay algo marcado antes de esa línea. **Waypoints: recordar lo marcado**, en la paleta de comandos, toma todos los mensajes marcados de la sesión.

Los adjuntos no se copian, y un mensaje que solo lleva adjuntos entra con el nombre de su marca. Entran como mucho los 20 últimos mensajes marcados, y hasta 2.000 caracteres de cada uno; si algo se queda fuera, un aviso breve lo dice. Si uno de los mensajes no se puede leer, no entra ninguno.

#### Buscar un mensaje

Ejecuta **Waypoints: buscar un mensaje…** desde la paleta de comandos y escribe una palabra o un número: la lista deja solo los mensajes que lo contienen. Elige uno para saltar a él. Waypoints busca en el nombre de la marca y en los primeros 280 caracteres de cada mensaje, no en las respuestas.

#### Compactación

Una línea corta entre dos cuadrados muestra dónde se compactó el contexto. Deja el puntero sobre ella para ver si fue automática o manual, y cuándo. Mientras una compactación está en marcha, su línea se ve atenuada. La compactación nunca cambia un número.

#### Días

Dos puntos entre dos cuadrados (una línea punteada en una ventana estrecha) indican dónde empieza un día nuevo, según el reloj de este ordenador. Deja el puntero encima para ver el día. Una sesión que cabe en un día no tiene ninguna.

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
- **Waypoints: buscar un mensaje…** abre una lista de tus mensajes para buscar y saltar.
- **Waypoints: recordar lo marcado** pone tus mensajes marcados en el cuadro donde escribes.
- **Waypoints: diagnóstico** muestra qué partes de la app ha encontrado el plugin. Incluye su texto al informar de un error.

Ningún comando tiene atajo. Puedes asignarles uno en **Ajustes › Atajos**.

</details>

<details>
<summary><strong>Lo que Waypoints no hace</strong></summary>

- Nunca cambia una sesión. No envía, rebobina, bifurca ni borra nada. **Volver a usar** y **Waypoints: recordar lo marcado** solo ponen texto en el cuadro donde escribes; enviarlo es cosa tuya.
- No hace peticiones de red propias. Lee los mensajes del servidor de OpenCode al que pertenece la sesión y nada más.
- No muestra ni la tira ni números en sesiones de subagente, ni la tira en sesiones con menos de dos mensajes tuyos.
- En la terminal no tiene vista previa, ni nombres en las marcas, ni **Volver a usar**, ni forma de recordar lo marcado, ni número u hora bajo las respuestas.

</details>

<details>
<summary><strong>Compatibilidad, límites y qué se ha comprobado</strong></summary>

Comprobado en Linux con un perfil desechable y sesiones de ejemplo respondidas por un modelo falso: un plugin auxiliar y la interfaz de inspección de la propia app ejecutaron una serie de comprobaciones dentro de la app real, primero con OpenCode Desktop 2.6.1 y de nuevo con 2.6.4, 2.6.6, 2.6.7 y 2.7.0; las de esta versión se hicieron con 2.7.0, y las del sitio de la tira también con 2.6.1 y 2.6.7. Cubren la tira en la cabecera de la sesión (con un título largo, con el panel lateral abierto, con las pestañas a la izquierda, con un borrador largo, mientras el agente pregunta algo y en una ventana que se estrecha y se vuelve a ensanchar), los ajustes sin nada encima, saltar a mensajes cargados y sin cargar, saltar dos veces al mismo mensaje, volver, el teclado, marcas desde los dos menús y tras un reinicio, marcar desde una respuesta, el nombre de una marca (escrito, pegado, cambiado, quitado y tras un reinicio), el filtro **★**, **↑ #7** bajo las respuestas con la hora del mensaje al que contestan (hoy, y la fecha en otro día, en inglés y en español), **Volver a usar** desde los dos menús (lo que tenías escrito se queda, el texto va en una línea propia, no se envía nada, y la opción de un mensaje con un adjunto), **Volver a usar** con los ajustes abiertos, recordar lo marcado desde la línea de compactación y desde la paleta de comandos (lo que tenías escrito se queda y no se envía nada), buscar un mensaje en una sesión de 230, compactación, rebobinar y enviar de nuevo, mensajes en cola, un mensaje con solo un adjunto, sesiones de subagente, dos días en una sesión, cambiar de sesión deprisa, los dos interruptores, los seis comandos, que aparecen todos en la paleta de comandos, y uno de ellos elegido desde ella, los temas claro y oscuro, el desplazamiento fluido en sesiones de 230 y 3000 mensajes, instalar el paquete desde un registro npm local y desechable con su diálogo de permiso, y cargar una carpeta local indicada en `opencode.json`, añadida a mano y con el instalador. Con la línea de comandos también se probaron `opencode plugin update` y `opencode plugin remove` contra ese registro. La versión 0.6.0 también se instaló desde npm y desde su etiqueta de GitHub en un perfil desechable, comprobando el diálogo de permiso y la tira. Los gestos se simularon; no los hizo una persona. Para todo lo demás, las pruebas automáticas simulan la app.

Sin comprobar: el uso diario en un perfil real, sesiones respondidas por un modelo real, Windows, macOS, varios servidores, idiomas de derecha a izquierda, un lector de pantalla, sesiones bifurcadas, que la app ejecute una copia actualizada, y temas distintos del claro y el oscuro propios de la app. En Windows y macOS solo se ejecutan las pruebas automáticas.

La interfaz de plugins de OpenCode Desktop sigue siendo experimental, y Waypoints lee los mensajes con la API del propio servidor, que no forma parte de ella. Tras una actualización de OpenCode puede dejar de funcionar alguna parte: esa parte se oculta, el resto sigue funcionando y **Waypoints: diagnóstico** dice cuál es. La interfaz del plugin está en inglés, español, francés, alemán, italiano, portugués (Brasil), chino simplificado, japonés y coreano, y sigue el idioma de la app. Las guías que no están en inglés, como esta, se tradujeron sin la revisión de un hablante nativo; las correcciones son bienvenidas.

[API de Desktop](https://opencode.ai/docs/build/plugins/gui/)

</details>

## En la terminal

En la terminal de OpenCode (OpenCode 2.6.6 o posterior), Waypoints muestra los mismos números en la barra lateral, en una cuadrícula. La instalación de arriba ya la incluye.

<img width="100%" alt="Una sesión de ejemplo en la terminal de OpenCode. En la barra lateral de la derecha, bajo Context, la cuadrícula de Waypoints: del 1 al 3 bajo «ayer» y del 4 al 10 bajo «hoy», con el 5 relleno de verde, el 7 de morado y una barra fina tras el 5, donde se compactó el contexto" src="docs/screenshots/es/terminal.png">

- **Pulsa** un número, o escribe `/wp 7`, para saltar al mensaje 7.
- **Haz clic derecho** en un número, o escribe `/wp-mark 7`, para marcarlo.
- **★** muestra solo los números marcados; **↩** te devuelve adonde estabas.

<details>
<summary><strong>La terminal: instalación, uso y límites</strong></summary>

#### Instalación

Cualquiera de las formas de arriba pone Waypoints en `opencode.json`, y desde ahí lo cargan OpenCode Desktop y todas las terminales conectadas a ese servidor de OpenCode. Para tenerlo solo en la terminal, pon en su lugar la ruta de una copia local (ver **Carpeta local, ZIP o a mano**) en `plugins` de `~/.config/opencode/cli.json`:

```json
{
  "plugins": ["/home/alex/tools/opencode-waypoints"]
}
```

#### Uso

La cuadrícula está en la barra lateral, bajo **Context**, con el mensaje más antiguo primero y los mismos números que muestra OpenCode Desktop. Su cabecera dice **Waypoints · 230** en cuanto se conoce la lista completa de mensajes de la sesión. Un número marcado se rellena con el color de su marca. En una sesión de varios días, el nombre de cada día va encima de sus números. Una barra fina entre dos números indica dónde se compactó el contexto: deja el puntero encima para ver si fue automática o manual, y cuándo. Un mensaje con solo adjuntos sale en gris; uno que espera en la cola es un punto gris, sin número. Cuando los números no caben, la cuadrícula los muestra por páginas, con el primer mensaje y el último siempre a la vista: pulsa **‹** para ver los anteriores y **›** para los siguientes. Deja el puntero sobre una flecha para ver cuáles muestra. Las sesiones de subagente no tienen cuadrícula.

- **Saltar:** Pulsa un número o escribe `/wp 7` en el cuadro donde escribes. También puedes escribir palabras, como `/wp caché`: Waypoints va al mensaje que las tiene al principio, o los muestra en una lista si son varios.
- **Marcar:** Haz clic derecho en un número o escribe `/wp-mark 7`. Un diálogo muestra la hora y el principio del mensaje, los cinco colores y **Quitar marca**.
- **★** en la cabecera muestra solo los números marcados; vuelve a pulsarlo para verlos todos.
- **↩** en la cabecera te devuelve al número al que saltaste antes, o al final de la conversación tras tu primer salto.
- **Ctrl+P** muestra los comandos de la terminal: **Waypoints: ir al mensaje…** y **Waypoints: marcar un mensaje…** piden el número, y el primero también admite palabras; **Waypoints: volver**, **Waypoints: mostrar u ocultar la cuadrícula** y **Waypoints: diagnóstico** no piden nada.

Los textos siguen el idioma configurado en tu sistema (`LC_ALL`, `LC_MESSAGES` o `LANG`). Las palabras propias de la terminal, como **Jump to message**, están en inglés.

#### Límites

- Con 120 columnas o menos, la terminal oculta su barra lateral, y con ella la cuadrícula. Pulsa **Ctrl+X** y luego **B** para mostrarla. La terminal guarda esta elección en su `cli.json` y la mantiene en todas las sesiones, incluso en una ventana más ancha: pulsa las mismas teclas para cambiarla. `/wp 7` y `/wp-mark 7` funcionan con la barra lateral oculta.
- No se puede ir a un mensaje que solo tiene adjuntos: al pulsar su número, se abre en cambio el **Jump to message** de la propia terminal, con un aviso breve. Waypoints hace lo mismo siempre que no puede estar seguro de llegar al mensaje correcto.
- **↩** solo conoce los saltos hechos con Waypoints, no los desplazamientos que hagas a mano.
- Las marcas hechas en la terminal se guardan en el ordenador donde se ejecuta, aparte de las de OpenCode Desktop: un número marcado en la terminal no sale marcado en OpenCode Desktop, ni al revés.
- No hay vista previa, ni nombres en las marcas, ni **Volver a usar**, ni forma de recordar lo marcado, ni número u hora bajo las respuestas, ni se resalta el mensaje que estás leyendo.
- Necesita OpenCode 2.6.6 o posterior en la terminal.
- Con Waypoints en `opencode.json`, la terminal también lo carga, incluso cuando una actualización trae la parte para la terminal, y no pregunta antes: la terminal no tiene diálogo de permiso para plugins. **Waypoints: mostrar u ocultar la cuadrícula** oculta la cuadrícula.

Comprobado en la terminal de OpenCode 2.7.0 en Linux, ejecutada sin pantalla en un perfil desechable, con sesiones de ejemplo respondidas por un modelo falso: la cuadrícula en sesiones de 2, 30 y 230 mensajes, clics y `/wp` cerca del principio, en medio y al final, el primer salto en una terminal recién abierta, en una sesión con respuestas en markdown y un resumen de compactación, la paleta de comandos abierta justo después de un salto (sigue abierta), un salto elegido en la paleta de comandos, un mensaje con solo un adjunto, marcas desde un clic derecho y desde `/wp-mark` que siguen tras un reinicio, **★**, **↩**, la barra de compactación y su texto, los nombres de los días, las flechas y su texto, una terminal estrecha y otra baja, una sesión de subagente, mensajes en cola, Waypoints en `opencode.json`, en `cli.json` e instalado desde un registro npm local y desechable, una copia local (ZIP o repositorio clonado) en cualquiera de los dos archivos, los textos en español, `/wp` con palabras (un mensaje, varios y ninguno), y que ninguna sesión cambia. La versión 0.6.0 también se instaló desde npm y desde su etiqueta de GitHub, comprobando la cuadrícula, saltos con un clic y **Waypoints: diagnóstico**, además de `opencode plugin remove` en la de npm. Los clics y las teclas se simularon. Sin comprobar: Windows, macOS, un modelo real, un servidor en otro ordenador y temas distintos del predeterminado.

</details>

## Proyecto

[Historial de cambios](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Cómo contribuir](CONTRIBUTING.md) · [Seguridad](SECURITY.md) · [Licencia MIT](LICENSE)

[![Colaboradores](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

<details>
<summary><strong>Actividad</strong></summary>

[Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

</details>

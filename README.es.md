<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Un cuadrado numerado por cada mensaje que enviaste. Pulsa uno para volver a él.</strong></p>

<p align="center">
  <a href="https://github.com/itsfinidi/opencode-waypoints/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/itsfinidi/opencode-waypoints/ci.yml?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-2f5bd3?style=flat-square"></a>
  <a href="https://opencode.ai"><img alt="OpenCode" src="https://img.shields.io/badge/OpenCode_Desktop-2.6.1-46576b?style=flat-square"></a>
  <a href="CONTRIBUTING.md"><img alt="Node.js" src="https://img.shields.io/badge/dev-Node.js_24-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/actions"><img alt="CI platforms" src="https://img.shields.io/badge/CI-Linux_·_macOS_·_Windows-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/commits/main/"><img alt="Last commit" src="https://img.shields.io/github/last-commit/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/issues"><img alt="Issues" src="https://img.shields.io/github/issues/itsfinidi/opencode-waypoints?style=flat-square"></a>
</p>

[English](README.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Italiano](README.it.md) · [Português (PT)](README.pt.md) · [Português (BR)](README.br.md) · [简体中文](README.zh.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

---

> [!WARNING]
> **Waypoints 0.4 necesita OpenCode Desktop 2.6.1 o posterior.** OpenCode Desktop 2.6 ya no carga Waypoints 0.2.1 ni las versiones anteriores. Si sigues en OpenCode Desktop 2.5.1, quédate en Waypoints 0.2.1: la última parte de la instalación, más abajo, explica cómo.

¿Una sesión larga y lo que pediste hace una hora queda muy arriba? Este plugin no oficial para OpenCode Desktop añade una columna de cuadrados numerados en el borde derecho de la ventana, uno por cada mensaje que enviaste. Pulsa un cuadrado y la conversación salta a ese mensaje. Bajo cada respuesta, **↑ #7 · 16:37** da el número del mensaje al que contesta y la hora a la que lo enviaste, así «el 7» significa lo mismo en los dos sitios. Waypoints solo lee tu sesión: nunca envía, rebobina ni borra nada. Si se lo pides, también puede volver a poner uno de tus mensajes en el cuadro donde escribes.

![Una sesión de ejemplo con el tema oscuro y la tira de cuadrados numerados en el borde derecho de la ventana: el cuadrado ↩ arriba, tres cuadrados marcados, unos puntos suspensivos en lugar de dos mensajes, el cuadrado ★ y ↑ #4 bajo una respuesta](docs/screenshots/es.png)

*Sesión de ejemplo. El cuadrado resaltado es el mensaje que se está leyendo; los cuadrados de color son marcas.*

## Instalación · v0.4.0

### Desktop

Elige **un solo comando**. Una entrada global en `opencode.json(c)` añade el plugin a todas las ventanas. Si vienes de una copia local, quita antes su ruta de `opencode.json(c)`.

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (fijado a esta versión)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.4.0
```

OpenCode Desktop pregunta si quieres activar el plugin la primera vez que lo carga, y puede volver a preguntar después de una actualización. Waypoints no pide ningún permiso especial: el diálogo solo enumera la interfaz y el acceso de solo lectura que tiene cualquier plugin.

Para desinstalar, cambia `add` por `remove` en el comando que usaste. La entrada de npm se queda en la versión que instaló hasta que la actualices:

```sh
opencode plugin update opencode-waypoints
```

Para pasar una entrada de GitHub a una versión más reciente, quítala y añade la nueva etiqueta.

### Alternativa local

1. Descomprime el [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.4.0.zip) en una carpeta permanente o clona el repositorio. El plugin compilado ya viene incluido. No hace falta instalar nada con npm.

   ```sh
   git clone --branch v0.4.0 https://github.com/itsfinidi/opencode-waypoints.git
   ```

2. En esa carpeta, ejecuta el instalador (Node.js 24 o posterior). Revisa la vista previa y confirma.

   ```sh
   node scripts/install.mjs
   ```

   Conserva tus otros plugins y comentarios, nunca añade una segunda copia, sustituye otra entrada de Waypoints y guarda una copia `.waypoints-backup-<date>` junto al archivo que cambia.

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

### OpenCode Desktop 2.5.1

Waypoints 0.4 no se carga en OpenCode Desktop 2.5.1. Allí, quita cualquier otra entrada de Waypoints, fija la versión 0.2.1 con **uno** de estos comandos y no actualices esa entrada:

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

## Uso

### La tira

Abre una sesión en la que hayas enviado al menos dos mensajes. La tira es una columna estrecha en el borde derecho de la ventana, con el mensaje más antiguo arriba. Tiene su propia columna, así que nunca tapa la conversación, el panel lateral ni los ajustes. El cuadrado del mensaje que estás leyendo va resaltado. Una sesión larga se corta como los números de página de una tabla: la tira muestra el primer mensaje, el último y los que rodean al que estás leyendo, con **…** en lugar del resto. Pulsa un **…** para ver los mensajes que oculta; la rueda del ratón no mueve la tira. La tira vuelve a seguir tu lectura cuando desplazas la conversación. Un **…** enseña lo que oculta: sus puntos toman el color de las marcas, una línea maciza indica una compactación y una punteada un cambio de día. Deja el puntero encima para ver cuántos mensajes marcados y compactaciones hay dentro y, en una sesión de varios días, las fechas que abarca.

- **Saltar:** Pulsa un cuadrado. La conversación va a ese mensaje, aunque esté muy atrás en un historial que aún no se había cargado. El cuadrado parpadea mientras Waypoints busca el mensaje; si no lo alcanza en unos segundos, un aviso breve lo dice.
- **Volver:** Tras un salto aparece un cuadrado **↩** al principio de la tira. Te devuelve al inicio del mensaje que estabas leyendo, no al punto exacto de la pantalla. Recuerda los últimos 20 saltos de cada sesión hasta que cierras la ventana.
- **Vista previa:** Pasa el puntero por un cuadrado para ver el número, la hora, el principio de tu mensaje y cuántos adjuntos tiene. La tarjeta también muestra el inicio de la respuesta si OpenCode la tiene cargada o Waypoints conserva el extracto en memoria. En mensajes antiguos quizá tengas que saltar primero al mensaje.
- **Teclado:** Ejecuta **Waypoints: ir a la tira** desde la paleta de comandos. Después usa las flechas, **Inicio** y **Fin** para moverte entre cuadrados y **Enter** para saltar. Waypoints dibuja su propio aro alrededor del cuadrado en el que está el teclado.

### Números

El número es la posición del mensaje entre los tuyos en esa sesión, empezando en 1. No cambia cuando se carga historial más antiguo ni cuando se compacta el contexto. Si rebobinas y envías otra cosa, los mensajes rebobinados se borran y sus números se vuelven a usar.

Bajo cada respuesta, **↑ #7 · 16:37** dice a cuál de tus mensajes contesta y a qué hora lo enviaste; otro día muestra también la fecha, y otro año, el año. Haz clic derecho en uno de tus mensajes y su menú muestra su número, **Mensaje #7**. Un mensaje que solo lleva adjuntos cuenta. Uno que sigue esperando en la cola no: se muestra como un cuadrado atenuado sin número hasta que se entrega.

### Marcas

Haz clic derecho en un cuadrado y elige uno de los cinco colores en **Marcar**. En la conversación, haz clic derecho en uno de tus mensajes y elige una fila como **Marcar en rojo**. El cuadrado toma ese color. Elige **Quitar marca** en cualquiera de los dos menús para borrarla. Cuando una sesión tiene marcas, un cuadrado **★** al final de la tira muestra solo los mensajes marcados; púlsalo otra vez para verlos todos.

Las marcas se guardan por sesión y siguen al mensaje, no a su número. OpenCode Desktop las almacena en este equipo para todas sus ventanas, y no se copian a una sesión bifurcada. Las marcas hechas con Waypoints 0.2 no pasan a la 0.4.

El menú de un cuadrado y el de tus mensajes en la conversación tienen también **Volver a usar**: pone el texto de ese mensaje donde está el cursor en el cuadro donde escribes y lleva allí el teclado, para que lo cambies antes de enviarlo. Nunca envía nada ni borra lo que tenías escrito. Los adjuntos no se copian; si el mensaje los tenía, la fila dice **Volver a usar (sin adjuntos)**. Si era un comando, recibes lo que tecleaste. Solo funciona en la sesión que estás viendo: en el menú de un cuadrado la fila aparece desactivada cuando no se puede usar, por ejemplo con los ajustes abiertos. Un mensaje que solo lleva adjuntos no tiene texto que volver a usar. Si el mensaje no se puede leer, un aviso breve lo dice.

### Compactación

Una línea corta entre dos cuadrados muestra dónde se compactó el contexto. Deja el puntero sobre ella para ver si fue automática o manual, y cuándo. Mientras una compactación está en marcha, su línea se ve atenuada. La compactación nunca cambia un número.

### Días

Una línea punteada entre dos cuadrados indica dónde empieza un día nuevo, según el reloj de este ordenador. Deja el puntero encima para ver el día. Una sesión que cabe en un día no tiene ninguna.

## Ajustes y comandos

Abre **Ajustes › Waypoints**: **Ctrl+,** abre los ajustes en Linux (en OpenCode Desktop 2.6.1 también el engranaje de la barra superior de la ventana), y **Waypoints** es una página de su columna izquierda. Tiene dos interruptores:

- **Mostrar la tira de mensajes**
- **Mostrar el número en cada mensaje** enciende y apaga **↑ #7 · 16:37** bajo las respuestas.

En la paleta de comandos (**Ctrl+K** en Linux):

- **Waypoints: mostrar u ocultar la tira**
- **Waypoints: volver**
- **Waypoints: ir a la tira** lleva el teclado a la tira.
- **Waypoints: diagnóstico** muestra qué partes de la app ha encontrado el plugin. Incluye su texto al informar de un error.

Ningún comando tiene atajo. Asígnale uno en **Ajustes › Atajos**.

## Lo que Waypoints no hace

- Nunca cambia una sesión. No envía, rebobina, bifurca ni borra nada.
- No hace peticiones de red propias. Lee los mensajes del servidor de OpenCode al que pertenece la sesión y nada más.
- No muestra ni la tira ni números en sesiones de subagente, ni la tira en sesiones con menos de dos mensajes tuyos.
- No funciona en la terminal.

## Compatibilidad y límites

Comprobado en Linux con OpenCode Desktop 2.6.1 y un perfil desechable, con sesiones de ejemplo respondidas por un modelo falso: un plugin auxiliar y la interfaz de inspección de la propia app ejecutaron una serie de comprobaciones dentro de la app real. Cubren la tira junto al panel lateral y los ajustes, saltar a mensajes cargados y sin cargar, saltar dos veces al mismo mensaje, volver, el teclado, marcas desde los dos menús y tras un reinicio, el filtro **★**, **↑ #7** bajo las respuestas, compactación, rebobinar y enviar de nuevo, mensajes en cola, un mensaje con solo un adjunto, sesiones de subagente, dos días en una sesión, cambiar de sesión deprisa, los dos interruptores, los cuatro comandos, que aparecen todos en la paleta de comandos, y uno de ellos elegido desde ella, los temas claro y oscuro, el desplazamiento fluido en sesiones de 230 y 3000 mensajes, instalar el paquete desde un registro npm local y desechable con su diálogo de permiso, y cargar una carpeta local indicada en `opencode.json`, añadida a mano y con el instalador. Con la línea de comandos también se probaron `opencode plugin update` y `opencode plugin remove` contra ese registro. Los gestos fueron simulados, no la mano de una persona. Para todo lo demás, las pruebas automáticas simulan la app. Las comprobaciones dentro de la app se repitieron con OpenCode Desktop 2.6.4 y 2.6.6.

Sin comprobar: el uso diario en un perfil real, sesiones respondidas por un modelo real, Windows, macOS, varios servidores, idiomas de derecha a izquierda, sesiones bifurcadas, la instalación desde GitHub, la app ejecutando una copia actualizada, y temas distintos del claro y el oscuro propios de la app. En Windows y macOS solo se ejecutan las pruebas automáticas.

La interfaz de plugins de OpenCode Desktop sigue siendo experimental, y Waypoints lee los mensajes con la API del propio servidor, que no forma parte de ella. Tras una actualización de OpenCode puede dejar de funcionar alguna parte: esa parte se oculta, el resto sigue funcionando y **Waypoints: diagnóstico** dice cuál es. La interfaz del plugin está en inglés, español, francés, alemán, italiano, portugués (Brasil), chino simplificado, japonés y coreano, y sigue el idioma de la app.

[API de Desktop](https://opencode.ai/docs/build/plugins/gui/)

## Actividad del proyecto

[Historial de cambios](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## Colaboradores

[![Colaboradores](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)

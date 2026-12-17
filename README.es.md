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
  <a href="https://opencode.ai"><img alt="OpenCode" src="https://img.shields.io/badge/OpenCode_Desktop-2.5.1-46576b?style=flat-square"></a>
  <a href="CONTRIBUTING.md"><img alt="Node.js" src="https://img.shields.io/badge/dev-Node.js_24-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/actions"><img alt="CI platforms" src="https://img.shields.io/badge/CI-Linux_·_macOS_·_Windows-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/commits/main/"><img alt="Last commit" src="https://img.shields.io/github/last-commit/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/issues"><img alt="Issues" src="https://img.shields.io/github/issues/itsfinidi/opencode-waypoints?style=flat-square"></a>
</p>

[English](README.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Italiano](README.it.md) · [Português (PT)](README.pt.md) · [Português (BR)](README.br.md) · [简体中文](README.zh.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

---

> [!WARNING]
> **Waypoints 0.2.1 y las versiones anteriores no funcionan en OpenCode Desktop 2.6.** Esa versión de la app ya no carga plugins hechos como Waypoints, así que la tira no aparece. Siguen funcionando en OpenCode Desktop 2.5.1. Se está preparando una versión para la 2.6.

¿Una sesión larga y lo que pediste hace una hora queda muy arriba? Este plugin no oficial para OpenCode Desktop pone junto a la conversación una tira de cuadrados numerados, uno por cada mensaje que enviaste. Pulsa un cuadrado y la conversación salta a ese mensaje. El mismo número aparece junto al propio mensaje, así «el 7» significa lo mismo en los dos sitios. Waypoints solo lee tu sesión: nunca envía, rebobina ni borra nada.

![Una sesión con la tira de cuadrados numerados a la izquierda, cortada con puntos suspensivos, dos cuadrados marcados y la vista previa de un mensaje](docs/screenshots/es.png)

*Sesión de ejemplo. El cuadrado resaltado es el mensaje que se está leyendo; los cuadrados de color son marcas.*

## Instalación · v0.2.1

### Desktop

Elige **un solo comando**. Una entrada global en `opencode.json(c)` añade el plugin a todas las ventanas. Si vienes de una copia local, quita antes su ruta de `opencode.json(c)`.

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (fijado a esta versión)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

Para desinstalar, cambia `add` por `remove` en el comando que usaste. La entrada de npm se queda en la versión que instaló hasta que la actualices:

```sh
opencode plugin update opencode-waypoints
```

Para pasar una entrada de GitHub a una versión más reciente, quítala y añade la nueva etiqueta.

### Alternativa local

1. Descomprime el [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.2.1.zip) en una carpeta permanente o clona el repositorio. El plugin compilado ya viene incluido. No hace falta instalar nada con npm.

   ```sh
   git clone --branch v0.2.1 https://github.com/itsfinidi/opencode-waypoints.git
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

3. Reinicia OpenCode Desktop si la tira no aparece. Para actualizar, sustituye la ruta antigua en vez de cargar dos copias. El ID del plugin es `opencode-waypoints`.

## Uso

### La tira

Abre una sesión en la que hayas enviado al menos dos mensajes. La tira aparece a la izquierda de la conversación, centrada, con el mensaje más antiguo arriba. El cuadrado del mensaje que estás leyendo va resaltado. Una sesión larga se corta como los números de página de una tabla: la tira muestra el primer mensaje, el último y los que rodean al que estás leyendo, con **…** en lugar del resto. Pulsa un **…**, o mueve la rueda sobre la tira, para ver los mensajes que oculta; la tira vuelve a seguir tu lectura cuando desplazas la conversación. Un **…** enseña lo que oculta: sus puntos toman el color de las marcas, una línea maciza indica una compactación y una punteada un cambio de día. Deja el puntero encima para ver cuántos mensajes marcados y compactaciones hay dentro y, en una sesión de varios días, las fechas que abarca.

- **Saltar:** Pulsa un cuadrado. El mensaje sube al principio de la conversación, aunque esté muy atrás en un historial que aún no se había cargado. Pulsa otra vez el cuadrado, o **Esc**, para cancelar un salto que sigue buscando el mensaje. Mover la rueda también lo cancela.
- **Volver:** Tras un salto aparece un cuadrado **↩** al principio de la tira. Te devuelve al punto donde estabas leyendo, a la misma altura. Recuerda los últimos 20 saltos de cada sesión hasta que cierras la ventana.
- **Vista previa:** Deja el puntero sobre un cuadrado para ver el número del mensaje, su hora, tu texto y, cuando esa parte de la sesión está cargada, el inicio de la respuesta.
- **Teclado:** La tira es una sola parada en el orden de tabulación. Usa las flechas, **Home** y **End** para moverte entre cuadrados y **Enter** para saltar.

### Números

El número es la posición del mensaje entre los tuyos en esa sesión, empezando en 1. No cambia cuando se carga historial más antiguo ni cuando se compacta el contexto. Si rebobinas y envías otra cosa, los mensajes rebobinados se borran y sus números se vuelven a usar.

Cuentan los mensajes que solo llevan adjuntos y los que vienen de un comando `/`. No cuentan las órdenes de consola (`!`), los mensajes que siguen esperando en la cola ni lo que la app escribe por su cuenta. Un mensaje en cola se muestra como un cuadrado punteado sin número hasta que se entrega.

### Marcas

Haz clic derecho en un cuadrado, o ponle el foco y pulsa la tecla de menú contextual o **Shift+F10**, y elige uno de los cinco colores. El cuadrado y el número del mensaje toman ese color. Elige **Quitar marca** en el mismo menú para borrarla. Cuando una sesión tiene marcas, un cuadrado **★** al final de la tira muestra solo los mensajes marcados; púlsalo otra vez para verlos todos.

Las marcas se guardan por sesión y siguen al mensaje, no a su número. Se almacenan con los ajustes propios de OpenCode Desktop en este equipo y no se copian a una sesión bifurcada.

### Compactación

Una línea corta entre dos cuadrados muestra dónde se compactó el contexto. Deja el puntero sobre ella para ver si fue automática o manual, y cuándo. La compactación nunca cambia un número.

### Días

Una línea punteada entre dos cuadrados indica dónde empieza un día nuevo, según el reloj de este ordenador. Deja el puntero encima para ver la fecha. Una sesión que cabe en un día no tiene ninguna.

## Ajustes y comandos

En **Ajustes → Preferencias**, dentro de **Waypoints**:

- **Mostrar la tira de mensajes**
- **Mostrar el número en cada mensaje**

En la paleta de comandos:

- **Waypoints: mostrar u ocultar la tira**
- **Waypoints: volver**
- **Waypoints: diagnóstico** muestra qué partes de la app ha encontrado el plugin. Incluye su texto al informar de un error.

Ningún comando tiene atajo. Asígnale uno en **Ajustes → Atajos**.

## Lo que Waypoints no hace

- Nunca cambia una sesión. No envía, rebobina, bifurca ni borra nada.
- No hace peticiones de red propias. Lee los mensajes del servidor de OpenCode al que pertenece la sesión y nada más.
- No muestra la tira en sesiones de subagente, en ventanas de menos de 768 px de ancho ni en sesiones con menos de dos mensajes tuyos.
- No funciona en la terminal.

## Compatibilidad y límites

Comprobado en Linux con OpenCode Desktop 2.5.1 y un perfil desechable: un plugin auxiliar ejecutó una serie de comprobaciones dentro de la app real, con sesiones de ejemplo respondidas por un modelo falso. Cubren saltar a mensajes cargados y sin cargar, saltar dos veces al mismo mensaje, volver, marcas que sobreviven a una recarga, compactación, rebobinar y enviar de nuevo, mensajes en cola, sesiones de subagente, el panel lateral, una ventana estrecha, los dos ajustes, el experimento **Nueva cronología** y desactivar el plugin. Los gestos fueron eventos simulados, no la mano de una persona. Para todo lo demás, las pruebas automáticas simulan la app.

Sin comprobar: las líneas de día y lo que enseña un **…** (que solo cubren las pruebas automáticas), el uso diario en un perfil real, sesiones respondidas por un modelo real, Windows, macOS, temas claros, idiomas de derecha a izquierda, servidores remotos, sesiones bifurcadas y cualquier versión de OpenCode distinta de la 2.5.1. En Windows y macOS solo se ejecutan las pruebas automáticas.

OpenCode no ofrece una forma pública de desplazarse a un mensaje ni de dibujar junto a la conversación. Waypoints depende de la estructura interna de la app para la tira, los números y el salto. Tras una actualización de OpenCode puede dejar de funcionar alguna parte: esa parte se oculta, el resto sigue funcionando y **Waypoints: diagnóstico** dice cuál es. La interfaz del plugin está en inglés, español, francés, alemán, italiano, portugués (Brasil), chino simplificado, japonés y coreano, y sigue el idioma de la app.

[API de Desktop](https://opencode.ai/docs/build/plugins/gui/)

## Actividad del proyecto

[Historial de cambios](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## Colaboradores

[![Colaboradores](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)

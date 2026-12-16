// A made-up session for screenshots: what a user might ask while building a small
// command-line tool, and the canned replies the fake model provider gives.
const reply = (...paragraphs) => paragraphs.join("\n\n")

export const demo = {
  en: {
    title: "Weather CLI",
    turns: [
      ["Set up a small Node.js CLI called skycast that prints today's forecast for a city.", reply("I created `skycast` with a single entry point, `bin/skycast.js`, and a `forecast(city)` function in `src/forecast.js`.", "Run it with `node bin/skycast.js Lisbon`. For now it prints sample data so we can shape the output first.", "- `package.json` with the `bin` entry\n- `src/forecast.js` returning temperature, wind and a short summary\n- `src/format.js` turning that into three lines of text")],
      ["Use the Open-Meteo API instead of sample data.", reply("`forecast(city)` now looks the city up with Open-Meteo's geocoding endpoint and then asks for today's forecast at those coordinates.", "No key is needed. A city that is not found prints a clear message and exits with code 1.")],
      ["Add a --units flag for metric or imperial.", reply("Added `--units metric|imperial`, default `metric`. The flag is passed to the API, so no conversion happens on our side.", "`skycast Lisbon --units imperial` now prints °F and mph.")],
      ["The wind speed shows too many decimals.", reply("Rounded wind speed to whole numbers and temperature to one decimal in `src/format.js`.")],
      ["Write tests for the formatter.", reply("Added `test/format.test.js` with five cases: metric, imperial, a negative temperature, calm wind and a missing summary.", "All five pass with `node --test`.")],
      ["Cache the last answer for ten minutes so repeated calls are instant.", reply("Responses are now cached in `~/.cache/skycast/` by city and units, for ten minutes.", "`--no-cache` skips it. The cache file holds only the forecast, never anything about you.")],
      ["What happens when there is no network?", reply("Without a network the request fails after five seconds. If a cached answer exists, even an old one, it is shown with a note saying how old it is.", "Otherwise the tool prints “No connection and nothing cached for Lisbon” and exits with code 2.")],
      ["Add a --week option with one line per day.", reply("`--week` prints seven lines: weekday, low and high, and a one-word summary.", "The daily data comes from the same request, so it costs no extra call.")],
      ["Make the output colourful, but only in a terminal.", reply("Colours are on when the output is a terminal and off when it is piped or `NO_COLOR` is set.", "Highs above 30° are red, lows below 0° are blue.")],
      ["Update the README with the new options.", reply("The README now documents `--units`, `--week`, `--no-cache` and the exit codes, with one example for each.")],
    ],
  },
  es: {
    title: "CLI del tiempo",
    turns: [
      ["Monta una CLI pequeña en Node.js llamada skycast que muestre la previsión de hoy para una ciudad.", reply("He creado `skycast` con un único punto de entrada, `bin/skycast.js`, y una función `forecast(city)` en `src/forecast.js`.", "Ejecútala con `node bin/skycast.js Lisboa`. De momento muestra datos de ejemplo para decidir antes el formato.", "- `package.json` con la entrada `bin`\n- `src/forecast.js`, que devuelve temperatura, viento y un resumen corto\n- `src/format.js`, que lo convierte en tres líneas de texto")],
      ["Usa la API de Open-Meteo en vez de datos de ejemplo.", reply("`forecast(city)` busca ahora la ciudad con el servicio de geocodificación de Open-Meteo y después pide la previsión de hoy para esas coordenadas.", "No hace falta clave. Si no encuentra la ciudad, muestra un mensaje claro y termina con el código 1.")],
      ["Añade una opción --units para métrico o imperial.", reply("He añadido `--units metric|imperial`, con `metric` por defecto. La opción se pasa a la API, así que no convertimos nada nosotros.", "`skycast Lisboa --units imperial` muestra ahora °F y mph.")],
      ["La velocidad del viento sale con demasiados decimales.", reply("He redondeado el viento a números enteros y la temperatura a un decimal en `src/format.js`.")],
      ["Escribe pruebas para el formateador.", reply("He añadido `test/format.test.js` con cinco casos: métrico, imperial, temperatura negativa, viento en calma y resumen ausente.", "Los cinco pasan con `node --test`.")],
      ["Guarda la última respuesta diez minutos para que las llamadas repetidas sean instantáneas.", reply("Las respuestas se guardan ahora en `~/.cache/skycast/` por ciudad y unidades durante diez minutos.", "`--no-cache` lo evita. El archivo solo contiene la previsión, nunca nada sobre ti.")],
      ["¿Qué pasa cuando no hay red?", reply("Sin red, la petición falla a los cinco segundos. Si hay una respuesta guardada, aunque sea antigua, se muestra con una nota que dice de cuándo es.", "Si no, la herramienta muestra «Sin conexión y nada guardado para Lisboa» y termina con el código 2.")],
      ["Añade una opción --week con una línea por día.", reply("`--week` muestra siete líneas: día, mínima y máxima, y un resumen de una palabra.", "Los datos vienen en la misma petición: no cuesta otra llamada.")],
      ["Pon colores en la salida, pero solo en una terminal.", reply("Los colores se activan cuando la salida es una terminal y se desactivan si se redirige o si existe `NO_COLOR`.", "Las máximas por encima de 30° salen en rojo y las mínimas bajo 0° en azul.")],
      ["Actualiza el README con las opciones nuevas.", reply("El README documenta ahora `--units`, `--week`, `--no-cache` y los códigos de salida, con un ejemplo de cada una.")],
    ],
  },
}

/** The canned reply to a demo prompt, in whichever language it was asked. */
export function demoReply(prompt) {
  for (const { turns } of Object.values(demo)) for (const [question, answer] of turns) if (question === prompt) return answer
  return undefined
}

// Made-up sessions for screenshots: what a user might ask while building a small
// command-line tool, and the canned replies the fake model provider gives. One copy per
// interface language; file names, commands, flags, code, units and city names stay in English.
const reply = (...paragraphs) => paragraphs.join("\n\n")

/** The name the pictures give to the mark of question 7, "What happens when there is no network?". */
export const demoName = {
  en: "Decision: offline, use the cache",
  es: "Decisión: sin red, usar lo guardado",
  fr: "Décision : hors ligne, utiliser le cache",
  de: "Entscheidung: offline den Cache nutzen",
  it: "Decisione: offline, usare la cache",
  br: "Decisão: sem rede, usar o cache",
  zh: "决定：离线时使用缓存",
  ja: "決定：オフラインではキャッシュを使う",
  ko: "결정: 오프라인이면 캐시 사용",
}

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
      ["Monta una CLI pequeña en Node.js llamada skycast que muestre la previsión de hoy para una ciudad.", reply("He creado `skycast` con un único punto de entrada, `bin/skycast.js`, y una función `forecast(city)` en `src/forecast.js`.", "Ejecútala con `node bin/skycast.js Lisbon`. De momento muestra datos de ejemplo para decidir antes el formato.", "- `package.json` con la entrada `bin`\n- `src/forecast.js`, que devuelve temperatura, viento y un resumen corto\n- `src/format.js`, que lo convierte en tres líneas de texto")],
      ["Usa la API de Open-Meteo en vez de datos de ejemplo.", reply("`forecast(city)` busca ahora la ciudad con el servicio de geocodificación de Open-Meteo y después pide la previsión de hoy para esas coordenadas.", "No hace falta clave. Si no encuentra la ciudad, muestra un mensaje claro y termina con el código 1.")],
      ["Añade una opción --units para métrico o imperial.", reply("He añadido `--units metric|imperial`, con `metric` por defecto. La opción se pasa a la API, así que no convertimos nada nosotros.", "`skycast Lisbon --units imperial` muestra ahora °F y mph.")],
      ["La velocidad del viento sale con demasiados decimales.", reply("He redondeado el viento a números enteros y la temperatura a un decimal en `src/format.js`.")],
      ["Escribe pruebas para el formateador.", reply("He añadido `test/format.test.js` con cinco casos: métrico, imperial, temperatura negativa, viento en calma y resumen ausente.", "Los cinco pasan con `node --test`.")],
      ["Guarda la última respuesta diez minutos para que las llamadas repetidas sean instantáneas.", reply("Las respuestas se guardan ahora en `~/.cache/skycast/` por ciudad y unidades durante diez minutos.", "`--no-cache` lo evita. El archivo solo contiene la previsión, nunca nada sobre ti.")],
      ["¿Qué pasa cuando no hay red?", reply("Sin red, la petición falla a los cinco segundos. Si hay una respuesta guardada, aunque sea antigua, se muestra con una nota que dice de cuándo es.", "Si no, la herramienta muestra «Sin conexión y nada guardado para Lisbon» y termina con el código 2.")],
      ["Añade una opción --week con una línea por día.", reply("`--week` muestra siete líneas: día, mínima y máxima, y un resumen de una palabra.", "Los datos vienen en la misma petición: no cuesta otra llamada.")],
      ["Pon colores en la salida, pero solo en una terminal.", reply("Los colores se activan cuando la salida es una terminal y se desactivan si se redirige o si existe `NO_COLOR`.", "Las máximas por encima de 30° salen en rojo y las mínimas bajo 0° en azul.")],
      ["Actualiza el README con las opciones nuevas.", reply("El README documenta ahora `--units`, `--week`, `--no-cache` y los códigos de salida, con un ejemplo de cada una.")],
    ],
  },
  fr: {
    title: "CLI météo",
    turns: [
      ["Crée une petite CLI Node.js appelée skycast qui affiche la météo du jour pour une ville.", reply("J'ai créé `skycast` avec un seul point d'entrée, `bin/skycast.js`, et une fonction `forecast(city)` dans `src/forecast.js`.", "Lance-la avec `node bin/skycast.js Lisbon`. Pour l'instant, elle affiche des données d'exemple pour qu'on puisse d'abord mettre en forme la sortie.", "- `package.json` avec l'entrée `bin`\n- `src/forecast.js`, qui renvoie la température, le vent et un court résumé\n- `src/format.js`, qui transforme tout ça en trois lignes de texte")],
      ["Utilise l'API Open-Meteo au lieu des données d'exemple.", reply("`forecast(city)` cherche maintenant la ville avec le service de géocodage d'Open-Meteo, puis demande la météo du jour pour ces coordonnées.", "Aucune clé n'est nécessaire. Si la ville est introuvable, l'outil affiche un message clair et se termine avec le code 1.")],
      ["Ajoute une option --units pour choisir entre unités métriques et impériales.", reply("J'ai ajouté `--units metric|imperial`, avec `metric` par défaut. L'option est transmise à l'API, donc aucune conversion de notre côté.", "`skycast Lisbon --units imperial` affiche maintenant les températures en °F et le vent en mph.")],
      ["La vitesse du vent s'affiche avec trop de décimales.", reply("Dans `src/format.js`, la vitesse du vent est maintenant arrondie à l'unité et la température à une décimale.")],
      ["Écris des tests pour le module de formatage.", reply("J'ai ajouté `test/format.test.js` avec cinq cas : métrique, impérial, température négative, vent nul et résumé manquant.", "Les cinq passent avec `node --test`.")],
      ["Mets la dernière réponse en cache pendant dix minutes pour que les appels répétés soient instantanés.", reply("Les réponses sont maintenant mises en cache dans `~/.cache/skycast/`, par ville et par système d'unités, pendant dix minutes.", "`--no-cache` permet de s'en passer. Le fichier de cache ne contient que les prévisions, rien qui te concerne.")],
      ["Que se passe-t-il quand il n'y a pas de réseau ?", reply("Sans réseau, la requête échoue au bout de cinq secondes. S'il existe une réponse en cache, même ancienne, elle s'affiche avec une mention indiquant de quand elle date.", "Sinon, l'outil affiche « Pas de connexion et rien en cache pour Lisbon » et se termine avec le code 2.")],
      ["Ajoute une option --week avec une ligne par jour.", reply("`--week` affiche sept lignes : le jour de la semaine, les températures minimale et maximale, et un résumé en un mot.", "Les données quotidiennes viennent de la même requête, donc aucun appel supplémentaire.")],
      ["Mets de la couleur dans la sortie, mais seulement dans un terminal.", reply("Les couleurs sont activées quand la sortie est un terminal, et désactivées quand elle est redirigée ou que `NO_COLOR` est défini.", "Les maximales au-dessus de 30° sont en rouge, les minimales en dessous de 0° en bleu.")],
      ["Mets à jour le README avec les nouvelles options.", reply("Le README documente maintenant `--units`, `--week`, `--no-cache` et les codes de sortie, avec un exemple pour chacun.")],
    ],
  },
  de: {
    title: "Wetter-CLI",
    turns: [
      ["Leg ein kleines Node.js-CLI-Tool namens skycast an, das für eine Stadt die heutige Wettervorhersage ausgibt.", reply("Ich habe `skycast` mit einem einzigen Einstiegspunkt, `bin/skycast.js`, und einer Funktion `forecast(city)` in `src/forecast.js` angelegt.", "Starte es mit `node bin/skycast.js Lisbon`. Vorerst gibt das Tool nur Beispieldaten aus, damit wir zuerst das Ausgabeformat festlegen können.", "- `package.json` mit dem `bin`-Eintrag\n- `src/forecast.js`, das Temperatur, Wind und eine kurze Zusammenfassung liefert\n- `src/format.js`, das daraus drei Textzeilen macht")],
      ["Nimm die Open-Meteo-API statt der Beispieldaten.", reply("`forecast(city)` sucht die Stadt jetzt über den Geocoding-Endpunkt von Open-Meteo und fragt dann die heutige Vorhersage für diese Koordinaten ab.", "Ein API-Schlüssel ist nicht nötig. Wird die Stadt nicht gefunden, gibt das Tool eine klare Meldung aus und beendet sich mit Code 1.")],
      ["Füge eine Option --units für metrische oder imperiale Einheiten hinzu.", reply("Ich habe `--units metric|imperial` hinzugefügt, Standard ist `metric`. Die Option geht direkt an die API, wir rechnen also nichts selbst um.", "`skycast Lisbon --units imperial` gibt jetzt °F und mph aus.")],
      ["Die Windgeschwindigkeit hat zu viele Nachkommastellen.", reply("In `src/format.js` wird die Windgeschwindigkeit jetzt auf ganze Zahlen und die Temperatur auf eine Nachkommastelle gerundet.")],
      ["Schreib Tests für den Formatter.", reply("Ich habe `test/format.test.js` mit fünf Fällen angelegt: metrisch, imperial, negative Temperatur, Windstille und fehlende Zusammenfassung.", "Alle fünf laufen mit `node --test` durch.")],
      ["Speichere die letzte Antwort zehn Minuten lang im Cache, damit wiederholte Aufrufe sofort ein Ergebnis liefern.", reply("Antworten werden jetzt pro Stadt und Einheitensystem zehn Minuten lang in `~/.cache/skycast/` zwischengespeichert.", "Mit `--no-cache` wird der Cache übersprungen. Die Cache-Datei enthält nur die Vorhersage, nie etwas über dich.")],
      ["Was passiert, wenn kein Netz da ist?", reply("Ohne Netz schlägt die Anfrage nach fünf Sekunden fehl. Gibt es eine zwischengespeicherte Antwort, auch eine alte, wird sie mit einem Hinweis auf ihr Alter angezeigt.", "Andernfalls gibt das Tool „Keine Verbindung und nichts im Cache für Lisbon“ aus und beendet sich mit Code 2.")],
      ["Füge eine Option --week mit einer Zeile pro Tag hinzu.", reply("`--week` gibt sieben Zeilen aus: Wochentag, Tiefst- und Höchstwert und eine Zusammenfassung in einem Wort.", "Die Tagesdaten kommen aus derselben Anfrage, es ist also kein zusätzlicher Aufruf nötig.")],
      ["Mach die Ausgabe farbig, aber nur im Terminal.", reply("Farben sind aktiv, wenn die Ausgabe in ein Terminal geht, und aus, wenn sie umgeleitet wird oder `NO_COLOR` gesetzt ist.", "Höchstwerte über 30° sind rot, Tiefstwerte unter 0° blau.")],
      ["Ergänze die neuen Optionen in der README.", reply("Die README beschreibt jetzt `--units`, `--week`, `--no-cache` und die Exit-Codes, mit je einem Beispiel.")],
    ],
  },
  it: {
    title: "CLI meteo",
    turns: [
      ["Crea una piccola CLI in Node.js chiamata skycast che mostri le previsioni di oggi per una città.", reply("Ho creato `skycast` con un unico punto di ingresso, `bin/skycast.js`, e una funzione `forecast(city)` in `src/forecast.js`.", "Avviala con `node bin/skycast.js Lisbon`. Per ora mostra dati di esempio, così possiamo definire prima il formato dell'output.", "- `package.json` con la voce `bin`\n- `src/forecast.js`, che restituisce temperatura, vento e una breve descrizione\n- `src/format.js`, che trasforma il tutto in tre righe di testo")],
      ["Usa l'API di Open-Meteo al posto dei dati di esempio.", reply("Ora `forecast(city)` cerca la città con il servizio di geocoding di Open-Meteo e poi richiede le previsioni di oggi per quelle coordinate.", "Non serve nessuna chiave. Se la città non viene trovata, mostra un messaggio chiaro ed esce con codice 1.")],
      ["Aggiungi un'opzione --units per scegliere tra sistema metrico e imperiale.", reply("Ho aggiunto `--units metric|imperial`, con `metric` come valore predefinito. L'opzione viene passata all'API, quindi da parte nostra non c'è nessuna conversione.", "Ora `skycast Lisbon --units imperial` mostra °F e mph.")],
      ["La velocità del vento ha troppi decimali.", reply("In `src/format.js` ho arrotondato la velocità del vento all'unità e la temperatura a un decimale.")],
      ["Scrivi i test per il formatter.", reply("Ho aggiunto `test/format.test.js` con cinque casi: metrico, imperiale, temperatura negativa, vento assente e descrizione mancante.", "Passano tutti e cinque con `node --test`.")],
      ["Metti in cache l'ultima risposta per dieci minuti, così le chiamate ripetute sono immediate.", reply("Ora le risposte restano in cache per dieci minuti in `~/.cache/skycast/`, distinte per città e unità di misura.", "`--no-cache` la disattiva. Il file di cache contiene solo le previsioni, nessun dato su di te.")],
      ["Cosa succede se non c'è rete?", reply("Senza rete la richiesta fallisce dopo cinque secondi. Se c'è una risposta in cache, anche vecchia, viene mostrata con una nota che dice a quando risale.", "Altrimenti lo strumento mostra «Nessuna connessione e niente in cache per Lisbon» ed esce con codice 2.")],
      ["Aggiungi un'opzione --week con una riga per giorno.", reply("`--week` mostra sette righe: giorno della settimana, minima e massima, e una descrizione in una parola.", "I dati giornalieri arrivano dalla stessa richiesta, quindi nessuna chiamata in più.")],
      ["Colora l'output, ma solo nel terminale.", reply("I colori sono attivi quando l'output va su un terminale e disattivati quando viene reindirizzato o è impostata la variabile `NO_COLOR`.", "Le massime sopra i 30° sono in rosso, le minime sotto 0° in blu.")],
      ["Aggiorna il README con le nuove opzioni.", reply("Il README ora documenta `--units`, `--week`, `--no-cache` e i codici di uscita, con un esempio per ciascuno.")],
    ],
  },
  br: {
    title: "CLI de clima",
    turns: [
      ["Crie uma CLI pequena em Node.js chamada skycast que mostre a previsão do tempo de hoje para uma cidade.", reply("Criei o `skycast` com um único ponto de entrada, `bin/skycast.js`, e uma função `forecast(city)` em `src/forecast.js`.", "Execute com `node bin/skycast.js Lisbon`. Por enquanto ele mostra dados de exemplo, para definirmos primeiro o formato da saída.", "- `package.json` com a entrada `bin`\n- `src/forecast.js`, que retorna temperatura, vento e um resumo curto\n- `src/format.js`, que transforma isso em três linhas de texto")],
      ["Use a API do Open-Meteo em vez dos dados de exemplo.", reply("Agora `forecast(city)` busca a cidade no serviço de geocodificação do Open-Meteo e depois pede a previsão de hoje para essas coordenadas.", "Não precisa de chave. Se a cidade não for encontrada, aparece uma mensagem clara e o programa sai com código 1.")],
      ["Adicione uma opção --units para métrico ou imperial.", reply("Adicionei `--units metric|imperial`, com `metric` como padrão. A opção é repassada para a API, então não fazemos nenhuma conversão do nosso lado.", "Agora `skycast Lisbon --units imperial` mostra °F e mph.")],
      ["A velocidade do vento está aparecendo com casas decimais demais.", reply("Em `src/format.js`, arredondei a velocidade do vento para números inteiros e a temperatura para uma casa decimal.")],
      ["Escreva testes para o formatador.", reply("Adicionei `test/format.test.js` com cinco casos: métrico, imperial, temperatura negativa, sem vento e resumo ausente.", "Os cinco passam com `node --test`.")],
      ["Guarde a última resposta em cache por dez minutos, para que chamadas repetidas sejam instantâneas.", reply("As respostas agora ficam guardadas em `~/.cache/skycast/` por dez minutos, separadas por cidade e unidades.", "`--no-cache` ignora o cache. O arquivo de cache guarda só a previsão, nunca dados sobre você.")],
      ["O que acontece quando não tem internet?", reply("Sem internet, a requisição falha depois de cinco segundos. Se houver uma resposta em cache, mesmo antiga, ela é mostrada com um aviso dizendo de quando é.", "Caso contrário, a ferramenta mostra “Sem conexão e nada em cache para Lisbon” e sai com código 2.")],
      ["Adicione uma opção --week com uma linha por dia.", reply("`--week` mostra sete linhas: dia da semana, mínima e máxima, e um resumo de uma palavra.", "Os dados diários vêm na mesma requisição, então não há chamada extra.")],
      ["Deixe a saída colorida, mas só no terminal.", reply("As cores ficam ativas quando a saída é um terminal e desativadas quando ela é redirecionada ou quando `NO_COLOR` está definida.", "Máximas acima de 30° aparecem em vermelho, mínimas abaixo de 0° em azul.")],
      ["Atualize o README com as novas opções.", reply("O README agora documenta `--units`, `--week`, `--no-cache` e os códigos de saída, com um exemplo de cada.")],
    ],
  },
  zh: {
    title: "天气 CLI",
    turns: [
      ["用 Node.js 写一个叫 skycast 的小型命令行工具，输出某个城市今天的天气预报。", reply("我创建了 `skycast`，只有一个入口文件 `bin/skycast.js`，并在 `src/forecast.js` 中提供了 `forecast(city)` 函数。", "运行 `node bin/skycast.js Lisbon` 即可。目前它输出的是示例数据，方便我们先确定输出格式。", "- `package.json`，包含 `bin` 配置\n- `src/forecast.js`，返回温度、风速和简短的天气概况\n- `src/format.js`，把这些内容整理成三行文本")],
      ["改用 Open-Meteo 的 API，不要再用示例数据了。", reply("现在 `forecast(city)` 会先通过 Open-Meteo 的地理编码接口查找城市，再按坐标获取今天的天气预报。", "不需要 API 密钥。找不到城市时会给出明确提示，并以退出码 1 退出。")],
      ["加一个 --units 选项，可选公制或英制。", reply("已添加 `--units metric|imperial`，默认为 `metric`。该选项会直接传给 API，我们这边不做任何换算。", "现在 `skycast Lisbon --units imperial` 会显示 °F 和 mph。")],
      ["风速的小数位太多了。", reply("已在 `src/format.js` 中把风速取整，温度保留一位小数。")],
      ["给格式化模块写测试。", reply("已添加 `test/format.test.js`，包含五个用例：公制、英制、零下温度、无风和缺少概况。", "用 `node --test` 运行，五个全部通过。")],
      ["把上一次的结果缓存十分钟，这样重复调用能立即返回。", reply("现在结果会按城市和单位缓存在 `~/.cache/skycast/` 中，有效期十分钟。", "使用 `--no-cache` 可以跳过缓存。缓存文件只保存天气预报，不包含任何与你有关的信息。")],
      ["没有网络的时候会怎样？", reply("没有网络时，请求会在五秒后超时。如果有缓存的结果，哪怕已经过时，也会显示出来，并注明是多久以前的数据。", "否则，工具会输出“无网络连接，且没有 Lisbon 的缓存”，并以退出码 2 退出。")],
      ["加一个 --week 选项，每天一行。", reply("`--week` 会输出七行：星期几、最低和最高气温，以及一两个字的天气概况。", "每日数据来自同一个请求，不需要额外调用。")],
      ["给输出加上颜色，但只在终端里显示。", reply("输出到终端时启用颜色；通过管道或重定向输出时，或设置了 `NO_COLOR` 时，则关闭颜色。", "最高气温超过 30° 时显示为红色，最低气温低于 0° 时显示为蓝色。")],
      ["更新 README，加上新选项的说明。", reply("README 中已补充 `--units`、`--week`、`--no-cache` 和退出码的说明，每项都附有一个示例。")],
    ],
  },
  ja: {
    title: "天気 CLI",
    turns: [
      ["指定した都市の今日の天気予報を表示する、skycast という小さな Node.js 製 CLI を作って。", reply("`skycast` を作成しました。エントリーポイントは `bin/skycast.js` の 1 つだけで、`src/forecast.js` に `forecast(city)` 関数を用意しています。", "`node bin/skycast.js Lisbon` で実行できます。まずは出力の形を決められるよう、今はサンプルデータを表示しています。", "- `package.json`（`bin` エントリーを含む）\n- `src/forecast.js`：気温、風速、短い概要を返します\n- `src/format.js`：それを 3 行のテキストに整形します")],
      ["サンプルデータではなく Open-Meteo の API を使って。", reply("`forecast(city)` は、Open-Meteo のジオコーディング API で都市を検索し、その座標で今日の天気予報を取得するようになりました。", "API キーは不要です。都市が見つからない場合はわかりやすいメッセージを表示し、終了コード 1 で終了します。")],
      ["メートル法とヤード・ポンド法を切り替えられる --units オプションを追加して。", reply("`--units metric|imperial` を追加しました（既定値は `metric`）。オプションはそのまま API に渡すので、こちらでは変換していません。", "`skycast Lisbon --units imperial` で °F と mph が表示されるようになりました。")],
      ["風速の小数点以下の桁数が多すぎる。", reply("`src/format.js` で、風速は整数に、気温は小数点以下 1 桁に丸めるようにしました。")],
      ["フォーマッターのテストを書いて。", reply("`test/format.test.js` を追加し、メートル法、ヤード・ポンド法、氷点下の気温、無風、概要なしの 5 ケースを用意しました。", "`node --test` で 5 件ともパスします。")],
      ["繰り返し呼び出したときにすぐ返るように、直前の結果を 10 分間キャッシュして。", reply("レスポンスを都市と単位ごとに `~/.cache/skycast/` に 10 分間キャッシュするようにしました。", "`--no-cache` を付けるとキャッシュを使いません。キャッシュファイルには予報だけが保存され、ユーザーに関する情報は一切含まれません。")],
      ["ネットワークにつながらないときはどうなる？", reply("ネットワークにつながらない場合、リクエストは 5 秒でタイムアウトします。キャッシュがあれば古いものでも表示し、いつのデータかを添えます。", "キャッシュもなければ「ネットワークに接続できず、Lisbon のキャッシュもありません」と表示し、終了コード 2 で終了します。")],
      ["1 日 1 行で表示する --week オプションを追加して。", reply("`--week` で 7 行を表示します。内容は曜日、最低・最高気温、一言で表した天気です。", "日ごとのデータは同じリクエストで取得するので、追加の呼び出しはありません。")],
      ["出力に色を付けて。ただしターミナルのときだけ。", reply("出力先がターミナルのときは色を付け、パイプやリダイレクトのとき、または `NO_COLOR` が設定されているときは付けません。", "最高気温が 30° を超えると赤、最低気温が 0° を下回ると青で表示します。")],
      ["新しいオプションに合わせて README を更新して。", reply("README に `--units`、`--week`、`--no-cache` と終了コードの説明を追加し、それぞれに例を 1 つずつ付けました。")],
    ],
  },
  ko: {
    title: "날씨 CLI",
    turns: [
      ["도시를 넣으면 오늘 날씨 예보를 보여 주는 skycast라는 작은 Node.js CLI를 만들어 줘.", reply("`bin/skycast.js` 하나를 진입점으로 하는 `skycast`를 만들고, `src/forecast.js`에 `forecast(city)` 함수를 두었습니다.", "`node bin/skycast.js Lisbon`으로 실행하면 됩니다. 출력 형식부터 정할 수 있도록 지금은 샘플 데이터를 보여 줍니다.", "- `bin` 항목이 있는 `package.json`\n- 기온, 바람, 짧은 요약을 반환하는 `src/forecast.js`\n- 이를 세 줄짜리 텍스트로 바꾸는 `src/format.js`")],
      ["샘플 데이터 대신 Open-Meteo API를 써 줘.", reply("이제 `forecast(city)`는 Open-Meteo의 지오코딩 엔드포인트로 도시를 찾은 뒤, 그 좌표로 오늘 예보를 요청합니다.", "API 키는 필요 없습니다. 도시를 찾지 못하면 알기 쉬운 메시지를 출력하고 종료 코드 1로 끝납니다.")],
      ["미터법과 야드파운드법 중에 고를 수 있는 --units 플래그를 추가해 줘.", reply("`--units metric|imperial`을 추가했고 기본값은 `metric`입니다. 이 플래그는 API에 그대로 넘기므로 우리 쪽에서는 변환하지 않습니다.", "이제 `skycast Lisbon --units imperial`을 실행하면 °F와 mph로 표시됩니다.")],
      ["풍속에 소수점 자리가 너무 많이 나와.", reply("`src/format.js`에서 풍속은 정수로, 기온은 소수점 한 자리로 반올림하도록 했습니다.")],
      ["포매터 테스트를 작성해 줘.", reply("`test/format.test.js`를 추가했습니다. 미터법, 야드파운드법, 영하 기온, 바람 없음, 요약 없음의 다섯 가지 경우를 다룹니다.", "`node --test`로 실행하면 다섯 개 모두 통과합니다.")],
      ["같은 요청을 다시 하면 바로 결과가 나오도록 마지막 결과를 10분 동안 캐시해 줘.", reply("이제 응답을 도시와 단위별로 `~/.cache/skycast/`에 10분 동안 캐시합니다.", "`--no-cache`를 주면 캐시를 건너뜁니다. 캐시 파일에는 예보만 저장되고, 사용자에 관한 정보는 전혀 들어가지 않습니다.")],
      ["네트워크가 없으면 어떻게 돼?", reply("네트워크가 없으면 요청은 5초 뒤에 실패합니다. 캐시된 응답이 있으면 오래된 것이라도 보여 주고, 언제 받은 것인지 함께 알려 줍니다.", "그마저 없으면 “네트워크에 연결되어 있지 않고 Lisbon의 캐시도 없습니다”라고 출력하고 종료 코드 2로 끝납니다.")],
      ["하루에 한 줄씩 보여 주는 --week 옵션을 추가해 줘.", reply("`--week`는 요일, 최저·최고 기온, 한 단어 요약을 일곱 줄로 보여 줍니다.", "일별 데이터는 같은 요청으로 받으므로 따로 호출할 필요가 없습니다.")],
      ["출력에 색을 넣어 줘. 단, 터미널일 때만.", reply("터미널에 출력할 때는 색을 켜고, 파이프나 리디렉션으로 넘기거나 `NO_COLOR`가 설정되어 있으면 끕니다.", "최고 기온이 30°를 넘으면 빨간색, 최저 기온이 0°보다 낮으면 파란색으로 표시합니다.")],
      ["새 옵션에 맞춰 README를 업데이트해 줘.", reply("README에 `--units`, `--week`, `--no-cache`와 종료 코드 설명을 추가하고, 각각 예시를 하나씩 넣었습니다.")],
    ],
  },
}

// A short follow-up on the same project, spread over two days, for the picture of the day
// separators. Each question with its one-sentence reply.
const days = {
  en: {
    title: "Preparing skycast 1.1",
    first: [
      ["Add a --version flag.", "`skycast --version` now prints the version from `package.json`."],
      ["Show the city's local time on the first line.", "The first line now ends with the city's local time, taken from the same API response."],
      ["Make --help list the exit codes.", "`--help` now ends with exit codes 0, 1 and 2, one per line."],
    ],
    second: [
      ["Run the tests again.", "All 12 tests pass with `node --test`."],
      ["Bump the version to 1.1.0.", "The version is now 1.1.0 in `package.json`, and `CHANGELOG.md` lists what changed."],
      ["Write the release notes for 1.1.0.", "The release notes cover `--version`, the local time and the exit codes in `--help`."],
    ],
  },
  es: {
    title: "Preparar skycast 1.1",
    first: [
      ["Añade una opción --version.", "`skycast --version` muestra ahora la versión de `package.json`."],
      ["Muestra la hora local de la ciudad en la primera línea.", "La primera línea termina ahora con la hora local de la ciudad, sacada de la misma respuesta de la API."],
      ["Haz que --help muestre los códigos de salida.", "`--help` termina ahora con los códigos de salida 0, 1 y 2, uno por línea."],
    ],
    second: [
      ["Vuelve a pasar las pruebas.", "Las 12 pruebas pasan con `node --test`."],
      ["Sube la versión a 1.1.0.", "La versión es ahora 1.1.0 en `package.json` y `CHANGELOG.md` recoge los cambios."],
      ["Escribe las notas de la versión 1.1.0.", "Las notas cubren `--version`, la hora local y los códigos de salida de `--help`."],
    ],
  },
  fr: {
    title: "Préparer skycast 1.1",
    first: [
      ["Ajoute une option --version.", "`skycast --version` affiche maintenant la version indiquée dans `package.json`."],
      ["Affiche l'heure locale de la ville sur la première ligne.", "La première ligne se termine maintenant par l'heure locale de la ville, tirée de la même réponse de l'API."],
      ["Fais en sorte que --help liste les codes de sortie.", "`--help` se termine maintenant par les codes de sortie 0, 1 et 2, un par ligne."],
    ],
    second: [
      ["Relance les tests.", "Les 12 tests passent avec `node --test`."],
      ["Passe la version en 1.1.0.", "La version est passée à 1.1.0 dans `package.json`, et `CHANGELOG.md` liste les changements."],
      ["Rédige les notes de version de la 1.1.0.", "Les notes de version couvrent `--version`, l'heure locale et les codes de sortie dans `--help`."],
    ],
  },
  de: {
    title: "skycast 1.1 vorbereiten",
    first: [
      ["Füge eine Option --version hinzu.", "`skycast --version` zeigt jetzt die Version aus `package.json` an."],
      ["Zeig in der ersten Zeile die Ortszeit der Stadt an.", "Die erste Zeile endet jetzt mit der Ortszeit der Stadt, die aus derselben API-Antwort stammt."],
      ["Lass --help die Exit-Codes auflisten.", "`--help` endet jetzt mit den Exit-Codes 0, 1 und 2, einer pro Zeile."],
    ],
    second: [
      ["Lass die Tests noch mal laufen.", "Alle 12 Tests laufen mit `node --test` durch."],
      ["Erhöhe die Version auf 1.1.0.", "Die Version in `package.json` ist jetzt 1.1.0, und `CHANGELOG.md` listet die Änderungen auf."],
      ["Schreib die Release-Notes für Version 1.1.0.", "Die Release-Notes nennen `--version`, die Ortszeit und die Exit-Codes in `--help`."],
    ],
  },
  it: {
    title: "Preparazione di skycast 1.1",
    first: [
      ["Aggiungi un'opzione --version.", "Ora `skycast --version` mostra la versione indicata in `package.json`."],
      ["Mostra l'ora locale della città nella prima riga.", "Ora la prima riga termina con l'ora locale della città, presa dalla stessa risposta dell'API."],
      ["Fai in modo che --help elenchi i codici di uscita.", "Ora `--help` termina con i codici di uscita 0, 1 e 2, uno per riga."],
    ],
    second: [
      ["Rilancia i test.", "Passano tutti e 12 i test con `node --test`."],
      ["Porta la versione a 1.1.0.", "La versione in `package.json` ora è 1.1.0 e `CHANGELOG.md` elenca le modifiche."],
      ["Scrivi le note di rilascio della 1.1.0.", "Le note di rilascio descrivono `--version`, l'ora locale e i codici di uscita in `--help`."],
    ],
  },
  br: {
    title: "Preparando o skycast 1.1",
    first: [
      ["Adicione uma opção --version.", "Agora `skycast --version` mostra a versão que está no `package.json`."],
      ["Mostre a hora local da cidade na primeira linha.", "A primeira linha agora termina com a hora local da cidade, tirada da mesma resposta da API."],
      ["Faça o --help listar os códigos de saída.", "Agora o `--help` termina com os códigos de saída 0, 1 e 2, um por linha."],
    ],
    second: [
      ["Rode os testes de novo.", "Os 12 testes passam com `node --test`."],
      ["Suba a versão para 1.1.0.", "A versão agora é 1.1.0 no `package.json`, e o `CHANGELOG.md` lista as mudanças."],
      ["Escreva as notas de versão da 1.1.0.", "As notas de versão incluem `--version`, a hora local e os códigos de saída no `--help`."],
    ],
  },
  zh: {
    title: "准备发布 skycast 1.1",
    first: [
      ["加一个 --version 选项。", "现在 `skycast --version` 会输出 `package.json` 中的版本号。"],
      ["在第一行显示该城市的当地时间。", "现在第一行末尾会显示该城市的当地时间，取自同一个 API 响应。"],
      ["让 --help 列出退出码。", "现在 `--help` 末尾会列出退出码 0、1 和 2，每个一行。"],
    ],
    second: [
      ["再跑一遍测试。", "用 `node --test` 运行，12 个测试全部通过。"],
      ["把版本号升到 1.1.0。", "`package.json` 中的版本号已改为 1.1.0，`CHANGELOG.md` 也列出了这次的改动。"],
      ["写一下 1.1.0 的发布说明。", "发布说明涵盖了 `--version`、当地时间以及 `--help` 中的退出码。"],
    ],
  },
  ja: {
    title: "skycast 1.1 の準備",
    first: [
      ["--version オプションを追加して。", "`skycast --version` で `package.json` のバージョンを表示するようにしました。"],
      ["1 行目に都市の現地時刻を表示して。", "同じ API レスポンスから取得した都市の現地時刻を、1 行目の末尾に表示するようにしました。"],
      ["--help に終了コードの一覧を出して。", "`--help` の最後に終了コード 0、1、2 を 1 行ずつ表示するようにしました。"],
    ],
    second: [
      ["もう一度テストを実行して。", "`node --test` で 12 件すべてパスしました。"],
      ["バージョンを 1.1.0 に上げて。", "`package.json` のバージョンを 1.1.0 にし、`CHANGELOG.md` に変更点を記載しました。"],
      ["1.1.0 のリリースノートを書いて。", "リリースノートには `--version`、現地時刻、`--help` の終了コードについて記載しました。"],
    ],
  },
  ko: {
    title: "skycast 1.1 준비",
    first: [
      ["--version 플래그를 추가해 줘.", "이제 `skycast --version`을 실행하면 `package.json`의 버전이 출력됩니다."],
      ["첫 줄에 그 도시의 현지 시각을 보여 줘.", "이제 첫 줄 끝에 같은 API 응답에서 가져온 도시의 현지 시각이 표시됩니다."],
      ["--help에 종료 코드 목록을 넣어 줘.", "이제 `--help` 끝에 종료 코드 0, 1, 2가 한 줄에 하나씩 표시됩니다."],
    ],
    second: [
      ["테스트 다시 돌려 줘.", "`node --test`로 실행했고, 12개 테스트가 모두 통과했습니다."],
      ["버전을 1.1.0으로 올려 줘.", "`package.json`의 버전을 1.1.0으로 올리고 `CHANGELOG.md`에 변경 사항을 정리했습니다."],
      ["1.1.0 릴리스 노트를 써 줘.", "릴리스 노트에 `--version`, 현지 시각, `--help`의 종료 코드를 정리했습니다."],
    ],
  },
}

/** The two-day session in each language: its title and the questions of each day. */
export const demoDays = Object.fromEntries(
  Object.entries(days).map(([language, { title, first, second }]) => [language, { title, first: first.map(([question]) => question), second: second.map(([question]) => question) }]),
)

/** The canned reply to a demo prompt, in whichever language it was asked. */
export function demoReply(prompt) {
  for (const { turns } of Object.values(demo)) for (const [question, answer] of turns) if (question === prompt) return answer
  for (const { first, second } of Object.values(days)) for (const [question, answer] of [...first, ...second]) if (question === prompt) return answer
  return undefined
}

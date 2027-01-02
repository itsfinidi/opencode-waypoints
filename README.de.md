<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Ein nummeriertes Quadrat für jede deiner Nachrichten. Ein Klick darauf bringt dich zu ihr zurück.</strong></p>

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
> **Waypoints 0.10 braucht OpenCode Desktop 2.6.1 oder neuer, im Terminal OpenCode 2.6.6 oder neuer.** Mit OpenCode Desktop 2.5.1 [bleibst du bei Waypoints 0.2.1](#desktop-2-5-1).

Ein inoffizielles Plugin für OpenCode Desktop und auch für OpenCode im Terminal: ein nummeriertes Quadrat für jede Nachricht, die du gesendet hast, damit die Frage von vor einer Stunde nur einen Klick entfernt ist. Es liest deine Sitzung nur; es sendet nichts, macht nichts rückgängig und löscht nichts.

<img width="100%" src=".github/assets/waypoints.gif" alt="Zu Nachricht 4 springen, zur Leseposition zurückkehren, die Vorschau von Nachricht 7 öffnen und nur markierte Nachrichten anzeigen.">

<details>
<summary>Screenshot auf Deutsch anzeigen</summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/de/hero-dark.png">
  <img width="100%" alt="Eine Beispielsitzung in OpenCode Desktop mit der Leiste nummerierter Quadrate in der Mitte der Kopfzeile der Sitzung: davor ↩, die Quadrate 5 und 7 grün und lila markiert, nach der 5 ein kurzer Strich, wo der Kontext komprimiert wurde, Auslassungspunkte anstelle von 8 und 9, dann 10 und am Ende ★. Unter jeder Antwort nennt ↑ #4 · 10:42 die Nachricht, auf die sie antwortet, und wann diese gesendet wurde" src="docs/screenshots/de/hero-light.png">
</picture>

</details>

<table>
<tr>
<td width="50%">

<img width="400" alt="Die Leiste nach einem Sprung, mit ↩ vor dem ersten Quadrat" src="docs/screenshots/de/jump.png">

**Hin- und zurückspringen**<br>
Ein Klick auf ein Quadrat führt zu seiner Nachricht, ↩ wieder zurück.

</td>
<td width="50%">

<img width="400" alt="Die Vorschaukarte von Nachricht 7: der Name ihrer Markierung, die Frage und der Anfang der Antwort des Assistenten" src="docs/screenshots/de/preview.png">

**Vorschau**<br>
Deine Nachricht und der Anfang der Antwort, ohne dass du deine Stelle verlässt.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="Der Filter ★ ist aktiv: In der Leiste bleiben nur die markierten Quadrate 5, 7 und 8" src="docs/screenshots/de/marks.png">

**Markierungen und ★**<br>
Fünf Farben zum Markieren einer Nachricht, auf Wunsch mit Namen. ★ zeigt nur die markierten.

</td>
<td width="50%">

<img width="400" alt="Unter einer Antwort ↑ #3 · 10:42" src="docs/screenshots/de/time.png">

**Nummer und Uhrzeit**<br>
Unter jeder Antwort: auf welche Nachricht sie antwortet und wann du sie gesendet hast.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="Das Menü von Quadrat 7: Nachricht #7, Markieren, Namen geben…, Markierung entfernen und Erneut verwenden" src="docs/screenshots/de/reuse.png">

**Erneut verwenden**<br>
Deine Nachricht landet wieder im Feld, in dem du schreibst. Gesendet wird nichts.

</td>
<td width="50%">

<img width="400" alt="Ein kurzer Strich nach Quadrat 2 für eine Komprimierung und zwei Punkte nach 3, wo „heute“ beginnt" src="docs/screenshots/de/days.png">

**Tage und Komprimierungen**<br>
Zwei Punkte für einen neuen Tag, ein kurzer Strich für eine Komprimierung.

</td>
</tr>
<tr>
<td colspan="2">

<img width="400" alt="Das Menü des Strichs nach Quadrat 5, wo der Kontext komprimiert wurde: An Markiertes erinnern (1)" src="docs/screenshots/de/remember.png">

**An Markiertes erinnern**<br>
Nach einer Komprimierung stehen deine markierten Nachrichten wieder in dem Feld, in dem du schreibst. Nichts wird gesendet.

</td>
</tr>
</table>

## Installation · v0.10.1

**Waypoints schon installiert?** Bei npm genügt `opencode plugin update opencode-waypoints`. Bei einem GitHub-Tag entferne es zuerst mit dem verwendeten Befehl und `remove` statt `add`, bei einer lokalen Kopie ihren Pfad aus `opencode.json(c)`.

```sh
opencode plugin add opencode-waypoints
```

Aktiviere es, wenn OpenCode Desktop fragt; es fordert keine Berechtigungen an. Oder, um genau diese Version festzulegen:

```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.10.1
```

<details>
<summary><strong>Lokaler Ordner, ZIP oder von Hand</strong></summary>

1. Entpacke die [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.10.1.zip)-Datei in einen dauerhaften Ordner oder klone das Repository. Das gebaute Plugin ist enthalten; eine Installation mit npm ist nicht nötig.

   ```sh
   git clone --branch v0.10.1 https://github.com/itsfinidi/opencode-waypoints.git
   ```

2. Führe in diesem Ordner das Installationsprogramm aus (Node.js 24 oder neuer). Prüfe die Vorschau und bestätige.

   ```sh
   node scripts/install.mjs
   ```

   Es behält deine anderen Plugins und Kommentare bei, fügt nie eine zweite Kopie hinzu, ersetzt einen anderen Waypoints-Eintrag und legt neben der geänderten Datei eine Kopie `.waypoints-backup-<date>` an.

   **Von Hand oder ohne Node.js:** Trage den absoluten Pfad des Ordners mit `package.json` unter `plugins` in `~/.config/opencode/opencode.json` oder `~/.config/opencode/opencode.jsonc` ein (`~` steht für dein Benutzerverzeichnis). Behalte vorhandene Einträge bei. Ersetze den Beispielpfad durch deinen.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-waypoints"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-waypoints` | `/Users/alex/tools/opencode-waypoints` | `C:/tools/opencode-waypoints` |

3. Starte OpenCode Desktop neu, wenn die Leiste nicht erscheint, und aktiviere das Plugin, wenn du gefragt wirst. Ein zweiter Ordner mit denselben Dateien wurde ohne erneute Frage geladen; ändern sich die Dateien, kann OpenCode Desktop erneut fragen. Ersetze beim Aktualisieren den alten Pfad, statt zwei Kopien zu laden. Die Plugin-ID ist `opencode-waypoints`.

</details>

<details>
<summary><a name="desktop-2-5-1"></a><strong>OpenCode Desktop 2.5.1</strong></summary>

OpenCode Desktop 2.6 lädt Waypoints 0.2.1 und ältere Versionen nicht mehr, und Waypoints 0.10 lädt nicht in OpenCode Desktop 2.5.1. Entferne dort jeden anderen Waypoints-Eintrag, lege mit **einem** dieser Befehle die Version 0.2.1 fest und aktualisiere diesen Eintrag nicht:

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

</details>

<details>
<summary><strong>Aktualisieren oder deinstallieren</strong></summary>

Ein globaler Eintrag fügt das Plugin jedem Fenster hinzu. Ersetze zum Deinstallieren `add` durch `remove` im verwendeten Befehl; bei einer lokalen Kopie entferne ihren Pfad aus `opencode.json(c)`.

Ein GitHub-Eintrag bleibt auf seinem Tag. Um ihn auf eine neuere Version umzustellen, entferne ihn und füge das neue Tag hinzu.

Ein npm-Eintrag bleibt auf der installierten Version, bis du ihn aktualisierst:

```sh
opencode plugin update opencode-waypoints
```

Wechselst du von einer lokalen Kopie, entferne zuerst deren Pfad aus `opencode.json(c)`. Nach einem Update kann OpenCode Desktop erneut fragen, ob das Plugin aktiviert werden soll; der Dialog nennt nur die Oberfläche und den reinen Lesezugriff, die jedes Plugin hat.

</details>

## Verwendung

- **Klicke** auf ein Quadrat, um zu seiner Nachricht zu springen.
- **↩** bringt dich zurück.
- **Halte den Zeiger** über ein Quadrat, um eine Vorschau zu sehen.
- **Rechtsklick** auf ein Quadrat oder eine deiner Nachrichten: markieren oder erneut verwenden. Rechtsklick auf eine Antwort: die Nachricht markieren, die sie beantwortet.
- **Die Befehlspalette** führt die sechs Befehle von Waypoints auf.

<details>
<summary><strong>Ausführliche Anleitung: Leiste, Nummern, Markierungen, Erneut verwenden, Erinnern, Suchen, Komprimierung, Tage</strong></summary>

#### Die Leiste

Öffne eine Sitzung, in der du mindestens zwei Nachrichten gesendet hast. Die Leiste ist eine Reihe von Quadraten in der Mitte der Kopfzeile der Sitzung, die älteste Nachricht zuerst. Passt sie dort nicht hin (ein langer Titel, das offene Seitenpanel in einem kleinen Fenster, die Tabs links), steht sie neben den Schaltflächen der Kopfzeile, bei Bedarf mit weniger Quadraten. In einem schmalen Fenster ist sie stattdessen eine Spalte am rechten Rand des Fensters. Das Quadrat der Nachricht, die du gerade liest, ist hervorgehoben; die farbigen Quadrate sind Markierungen. Eine lange Sitzung wird gekürzt wie die Seitenzahlen einer Tabelle: Die Leiste zeigt die erste Nachricht, die letzte und die rund um die gerade gelesene, mit **…** anstelle der übrigen. Klicke auf ein **…**, um die verborgenen Nachrichten zu sehen; das Mausrad bewegt die Leiste nicht, und auch die Unterhaltung nicht, solange der Zeiger auf einem Quadrat steht. Sobald du in der Unterhaltung scrollst, folgt die Leiste wieder deiner Leseposition. Die Punkte eines **…** nehmen die Farben der Markierungen an, die es verbirgt. Halte den Zeiger darüber, um zu sehen, wie viele markierte Nachrichten und Komprimierungen darin liegen und, bei einer Sitzung über mehrere Tage, welche Tage es umfasst.

- **Springen:** Klicke auf ein Quadrat. Die Unterhaltung springt zu dieser Nachricht, auch wenn sie weit zurück in einem noch nicht geladenen Teil des Verlaufs liegt. Das Quadrat blinkt, während Waypoints die Nachricht sucht; ist sie nach ein paar Sekunden nicht erreichbar, meldet das ein kurzer Hinweis.
- **Zurückgehen:** Nach einem Sprung erscheint am Anfang der Leiste **↩**. Es bringt dich zum Anfang der Nachricht zurück, die du gelesen hast, nicht an die genaue Stelle auf dem Bildschirm. Es merkt sich die letzten 20 Sprünge jeder Sitzung, bis du das Fenster schließt.
- **Vorschau:** Halte den Zeiger über ein Quadrat, um Nummer, Uhrzeit, Anfang deiner Nachricht und Anzahl der Anhänge zu sehen. Die Karte zeigt auch den Anfang der Antwort, wenn OpenCode sie geladen hat oder Waypoints den Auszug noch im Speicher hat. Bei älteren Nachrichten musst du eventuell zuerst zur Nachricht springen. Hat ihre Markierung einen Namen, steht er ganz oben.
- **Tastatur:** Führe **Waypoints: zur Leiste gehen** in der Befehlspalette aus. Dann wechselst du mit den Pfeiltasten, **Pos1** und **Ende** zwischen den Quadraten und springst mit **Enter**. Waypoints zeichnet selbst einen Ring um das Quadrat, auf dem der Tastaturfokus liegt.

#### Nummern und Uhrzeit

Die Nummer ist die Position der Nachricht unter deinen Nachrichten in dieser Sitzung, beginnend bei 1. Sie ändert sich nicht, wenn älterer Verlauf nachgeladen oder der Kontext komprimiert wird. Wenn du Nachrichten rückgängig machst und etwas anderes sendest, werden die rückgängig gemachten Nachrichten gelöscht und ihre Nummern erneut verwendet.

Unter jeder Antwort zeigt **↑ #7 · 16:37**, auf welche deiner Nachrichten sie antwortet und wann du sie gesendet hast, nach der Uhr dieses Computers; an einem anderen Tag steht auch das Datum dabei, in einem anderen Jahr auch das Jahr. Klicke mit der rechten Maustaste auf eine deiner Nachrichten, und ihr Menü zeigt ihre Nummer, **Nachricht #7**. Eine Nachricht, die nur Anhänge enthält, zählt mit. Eine Nachricht, die noch in der Warteschlange steht, zählt nicht: Sie erscheint als abgeblendetes Quadrat ohne Nummer, bis sie zugestellt ist.

#### Markierungen

Klicke mit der rechten Maustaste auf ein Quadrat und wähle unter **Markieren** eine von fünf Farben. Klicke in der Unterhaltung mit der rechten Maustaste auf eine deiner Nachrichten und wähle einen Eintrag wie **Rot markieren**. Das Quadrat nimmt diese Farbe an. Wähle in einem der beiden Menüs **Markierung entfernen**, um sie zu löschen. Hat eine Sitzung Markierungen, zeigt **★** am Ende der Leiste nur die markierten Nachrichten; klicke erneut darauf, um alle zu sehen. Ein Screenreader erhält auch die Farbe: **Nachricht 7, rot markiert**.

Klicke mit der rechten Maustaste auf eine Antwort, um die Nachricht zu markieren, die sie beantwortet: Es ist dieselbe Markierung auf demselben Quadrat. Die Einträge erscheinen, wenn OpenCode beide geladen hat. Um festzuhalten, wozu eine Markierung dient, klicke mit der rechten Maustaste auf ihr Quadrat und wähle **Namen geben…**: höchstens 60 Zeichen, etwa „Entscheidung: Cache nutzen“. Der Name steht in der Vorschaukarte ganz oben, und ein Screenreader erhält ihn nach der Farbe. **Namen ändern…** ändert ihn; leer gespeichert wird er entfernt. Eine neue Farbe behält den Namen; **Markierung entfernen** löscht beides. Die Namen werden mit den Markierungen auf diesem Computer gespeichert.

Markierungen werden pro Sitzung gespeichert und folgen der Nachricht, nicht ihrer Nummer. OpenCode Desktop speichert sie auf diesem Computer für alle seine Fenster, und sie werden nicht in eine abgezweigte Sitzung kopiert. Markierungen aus Waypoints 0.2 werden nicht in spätere Versionen übernommen.

#### Erneut verwenden

Das Menü eines Quadrats und das Menü deiner Nachrichten in der Unterhaltung haben außerdem **Erneut verwenden**. Der Text dieser Nachricht kommt an die Cursorposition in dem Feld, in dem du schreibst, und der Tastaturfokus wechselt dorthin, damit du den Text vor dem Senden ändern kannst. Endet das, was du schon geschrieben hattest, nicht mit einem Leerzeichen oder Zeilenumbruch, kommt vor den Text ein Zeilenumbruch. Waypoints sendet nie etwas und ersetzt oder löscht nie, was du geschrieben hattest. Anhänge werden nicht kopiert; hatte die Nachricht welche, lautet der Eintrag **Erneut verwenden (ohne Anhänge)**. Bei einem Befehl bekommst du, was du eingetippt hast. Kann die Nachricht nicht gelesen werden, meldet das ein kurzer Hinweis.

Das geht nur in der Sitzung, die du gerade ansiehst: Im Menü eines Quadrats ist der Eintrag ausgegraut, wenn er nicht nutzbar ist. Eine Nachricht, die nur Anhänge enthält, hat keinen Text zum erneuten Verwenden: In ihrem Menü in der Unterhaltung fehlt der Eintrag, und im Menü ihres Quadrats ist er ausgegraut. Sind die Einstellungen offen, wird die Leiste in der Kopfzeile nicht angezeigt; steht die Leiste am Fensterrand, bewirkt der Eintrag im Menü eines Quadrats nichts, bis du die Einstellungen schließt.

#### An Markiertes erinnern

Nach einer Komprimierung behält der Agent eine Zusammenfassung, und was du entschieden hast, steht vielleicht nicht darin. Klicke mit der rechten Maustaste auf den kurzen Strich, an dem der Kontext komprimiert wurde, und wähle **An Markiertes erinnern (2)**: Die Nachrichten, die du davor markiert hast, kommen in das Feld, in dem du schreibst, nach einer Zeile mit „Berücksichtige diese früheren Nachrichten von mir:“, jede mit ihrer Nummer, dem Namen ihrer Markierung, falls sie einen hat, und ihrem Text. Die Zahl in Klammern sagt, wie viele es sind. Du kannst den Text vor dem Senden ändern: Waypoints sendet nie etwas und ersetzt oder löscht nie, was du geschrieben hattest. Den Eintrag gibt es nur, wenn vor diesem Strich etwas markiert ist. **Waypoints: an Markiertes erinnern** in der Befehlspalette nimmt alle markierten Nachrichten der Sitzung.

Anhänge werden nicht kopiert, und eine Nachricht nur mit Anhängen kommt mit dem Namen ihrer Markierung hinein. Höchstens die letzten 20 markierten Nachrichten kommen hinein, und bis zu 2.000 Zeichen von jeder; wird etwas weggelassen, sagt das ein kurzer Hinweis. Lässt sich eine der Nachrichten nicht lesen, kommt keine hinein.

#### Eine Nachricht suchen

Führe **Waypoints: Nachricht suchen…** in der Befehlspalette aus und tippe ein Wort oder eine Nummer: Die Liste behält nur die Nachrichten, in denen es vorkommt. Wähle eine aus, um zu ihr zu springen. Waypoints durchsucht den Namen der Markierung und die ersten 280 Zeichen jeder Nachricht, nicht die Antworten.

#### Komprimierung

Eine kurze Linie zwischen zwei Quadraten zeigt, wo der Kontext komprimiert wurde. Halte den Zeiger darüber, um zu sehen, ob das automatisch oder manuell geschah und wann. Solange eine Komprimierung läuft, ist ihre Linie abgeblendet. Die Komprimierung ändert nie eine Nummer.

#### Tage

Zwei Punkte zwischen zwei Quadraten (in einem schmalen Fenster eine gepunktete Linie) zeigen, wo ein neuer Tag beginnt, nach der Uhr dieses Computers. Halte den Zeiger darüber, um den Tag zu sehen. Eine Sitzung, die in einen Tag passt, hat keine.

</details>

<details>
<summary><strong>Einstellungen und Befehle</strong></summary>

Öffne **Einstellungen › Waypoints**: **Strg+,** öffnet unter Linux die Einstellungen (in OpenCode Desktop 2.6.1 auch das Zahnrad oben im Fenster), und **Waypoints** ist eine Seite in ihrer linken Spalte. Sie hat zwei Schalter:

- **Nachrichtenleiste anzeigen**
- **Nummer an jeder Nachricht anzeigen** schaltet **↑ #7 · 16:37** unter den Antworten ein und aus.

In der Befehlspalette (**Strg+K** unter Linux):

- **Waypoints: Leiste ein- oder ausblenden**
- **Waypoints: Zurückgehen**
- **Waypoints: zur Leiste gehen** legt den Tastaturfokus auf die Leiste.
- **Waypoints: Nachricht suchen…** öffnet eine Liste deiner Nachrichten zum Suchen und Springen.
- **Waypoints: an Markiertes erinnern** setzt deine markierten Nachrichten in das Feld, in dem du schreibst.
- **Waypoints: Diagnose** zeigt, welche Teile der App das Plugin gefunden hat. Füge den Text einem Fehlerbericht bei.

Kein Befehl hat eine Tastenkombination. Weise eine unter **Einstellungen › Tastenkombinationen** zu.

</details>

<details>
<summary><strong>Was Waypoints nicht tut</strong></summary>

- Es ändert nie eine Sitzung. Es sendet nichts, macht nichts rückgängig, zweigt nichts ab und löscht nichts. **Erneut verwenden** und **Waypoints: an Markiertes erinnern** setzen nur Text in das Feld, in dem du schreibst; ob du ihn sendest, entscheidest du.
- Es stellt keine eigenen Netzwerkanfragen. Es liest Nachrichten vom OpenCode-Server, zu dem die Sitzung gehört, und sonst nichts.
- Es zeigt in Sitzungen von Unteragenten weder Leiste noch Nummern und in Sitzungen mit weniger als zwei Nachrichten von dir keine Leiste.
- Im Terminal gibt es keine Vorschau, keine Namen für Markierungen, kein **Erneut verwenden**, kein Erinnern an Markiertes und keine Nummer oder Uhrzeit unter den Antworten.

</details>

<details>
<summary><strong>Kompatibilität, Grenzen und was geprüft wurde</strong></summary>

Geprüft unter Linux mit einem Wegwerfprofil und Beispielsitzungen, die ein simuliertes Modell beantwortet hat: Ein Hilfs-Plugin und die Inspektionsschnittstelle der App selbst haben eine Reihe von Prüfungen in der echten App ausgeführt, zuerst mit OpenCode Desktop 2.6.1 und erneut mit 2.6.4, 2.6.6, 2.6.7 und 2.7.0; die Prüfungen dieser Version liefen mit 2.7.0, die zum Platz der Leiste auch mit 2.6.1 und 2.6.7. Sie decken ab: die Leiste in der Kopfzeile der Sitzung (mit einem langen Titel, mit offenem Seitenpanel, mit den Tabs links, mit einem langen Entwurf, während der Agent etwas fragt, und in einem Fenster, das schmal und wieder breit wird), die Einstellungen ohne etwas darüber, Springen zu geladenen und nicht geladenen Nachrichten, zweimaliges Springen zur selben Nachricht, Zurückgehen, die Tastaturbedienung, Markierungen aus beiden Menüs und nach einem Neustart, das Markieren über eine Antwort, den Namen einer Markierung (getippt, eingefügt, geändert, entfernt und nach einem Neustart), den Filter **★**, **↑ #7** unter den Antworten mit der Uhrzeit der Nachricht, auf die sie antworten (heute und mit Datum an einem anderen Tag, auf Englisch und Spanisch), **Erneut verwenden** aus beiden Menüs (was du geschrieben hattest, bleibt, der Text kommt in eine eigene Zeile, nichts wird gesendet, und der Eintrag für eine Nachricht mit Anhang), **Erneut verwenden** bei offenen Einstellungen, Erinnern an Markiertes über den Komprimierungsstrich und die Befehlspalette (was du geschrieben hattest, bleibt, nichts wird gesendet), Suchen einer Nachricht in einer Sitzung mit 230, Komprimierung, Rückgängigmachen und erneutes Senden, Nachrichten in der Warteschlange, eine Nachricht nur mit einem Anhang, Sitzungen von Unteragenten, zwei Tage in einer Sitzung, schnelles Wechseln der Sitzung, beide Schalter, die sechs Befehle, alle in der Befehlspalette aufgeführt und einer davon dort gewählt, das helle und das dunkle Design, flüssiges Scrollen in Sitzungen mit 230 und 3000 Nachrichten, die Installation des Pakets aus einer lokalen Wegwerf-Registry für npm mit seinem Zustimmungsdialog sowie das Laden eines lokalen Ordners aus `opencode.json`, von Hand und mit dem Installationsprogramm eingetragen. Über die Befehlszeile wurden außerdem `opencode plugin update` und `opencode plugin remove` mit dieser Registry ausprobiert. Version 0.6.0 wurde außerdem in einem Wegwerfprofil über npm und über ihr GitHub-Tag installiert, wobei Zustimmungsdialog und Leiste geprüft wurden. Die Eingaben waren simuliert, nicht von einem Menschen ausgeführt. Für alles andere simulieren automatisierte Tests die App.

Nicht geprüft: der Alltagsgebrauch in einem echten Profil, Sitzungen, die ein echtes Modell beantwortet, Windows, macOS, mehrere Server, Sprachen mit Schreibrichtung von rechts nach links, ein Screenreader, abgezweigte Sitzungen, die App mit einer aktualisierten Kopie sowie andere Designs als das helle und das dunkle der App. Unter Windows und macOS laufen nur die automatisierten Tests.

Die Plugin-Schnittstelle von OpenCode Desktop ist noch experimentell, und Waypoints liest die Nachrichten über die eigene API des Servers, die nicht dazugehört. Nach einem OpenCode-Update kann ein Teil ausfallen: Dieser Teil blendet sich aus, der Rest funktioniert weiter, und **Waypoints: Diagnose** nennt ihn. Die Oberfläche des Plugins gibt es auf Englisch, Spanisch, Französisch, Deutsch, Italienisch, Portugiesisch (Brasilien), vereinfachtem Chinesisch, Japanisch und Koreanisch; sie folgt der Sprache der App. Alle nicht englischen Anleitungen, auch diese, wurden ohne muttersprachliche Durchsicht übersetzt; Korrekturen sind willkommen.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

</details>

## Im Terminal

Im Terminal von OpenCode (OpenCode 2.6.6 oder neuer) zeigt Waypoints dieselben Nummern als Raster in der Seitenleiste. Die Installation oben gilt auch dafür.

<img width="100%" alt="Eine Beispielsitzung im Terminal von OpenCode. In der Seitenleiste rechts, unter Context, das Raster von Waypoints: 1 bis 3 unter gestern und 4 bis 10 unter heute, die 5 grün und die 7 lila hinterlegt, nach der 5 ein dünner Strich, wo der Kontext komprimiert wurde" src="docs/screenshots/de/terminal.png">

- **Klicke** auf eine Nummer oder tippe `/wp 7`, um zu Nachricht 7 zu springen.
- **Rechtsklick** auf eine Nummer oder `/wp-mark 7` markiert sie.
- **★** zeigt nur die markierten Nummern; **↩** bringt dich zurück.

<details>
<summary><strong>Das Terminal: Installation, Verwendung und Grenzen</strong></summary>

#### Installation

Jeder der Wege oben trägt Waypoints in `opencode.json` ein, und von dort laden es OpenCode Desktop und jedes Terminal, das mit diesem OpenCode-Server verbunden ist. Soll es nur im Terminal laufen, trage stattdessen den Pfad einer lokalen Kopie (siehe **Lokaler Ordner, ZIP oder von Hand**) unter `plugins` in `~/.config/opencode/cli.json` ein:

```json
{
  "plugins": ["/home/alex/tools/opencode-waypoints"]
}
```

#### Verwendung

Das Raster steht in der Seitenleiste unter **Context**, die älteste Nachricht zuerst, mit den Nummern, die OpenCode Desktop zeigt. Seine Kopfzeile lautet **Waypoints · 230**, sobald die vollständige Liste der Nachrichten der Sitzung bekannt ist. Eine markierte Nummer ist mit der Farbe ihrer Markierung hinterlegt. In einer Sitzung über mehrere Tage steht der Name jedes Tages über seinen Nummern. Ein dünner Strich zwischen zwei Nummern zeigt, wo der Kontext komprimiert wurde: Halte den Zeiger darüber, um zu sehen, ob das automatisch oder manuell geschah und wann. Eine Nachricht, die nur Anhänge hat, ist grau; eine, die in der Warteschlange wartet, ist ein grauer Punkt ohne Nummer. Passen nicht alle Nummern hinein, zeigt das Raster sie seitenweise, die erste und die letzte Nachricht immer mit: Klicke auf **‹** für die Nachrichten davor und auf **›** für die danach. Halte den Zeiger über einen Pfeil, um zu sehen, welche er zeigt. Sitzungen von Unteragenten haben kein Raster.

- **Springen:** Klicke auf eine Nummer oder tippe `/wp 7` in das Feld, in dem du schreibst. Du kannst auch Wörter tippen, etwa `/wp Cache`: Waypoints springt zu der Nachricht, an deren Anfang sie stehen, oder listet sie auf, wenn es mehrere sind.
- **Markieren:** Klicke mit der rechten Maustaste auf eine Nummer oder tippe `/wp-mark 7`. Ein Dialog zeigt die Uhrzeit und den Anfang der Nachricht, die fünf Farben und **Markierung entfernen**.
- **★** in der Kopfzeile zeigt nur die markierten Nummern; klicke erneut darauf, um alle zu sehen.
- **↩** in der Kopfzeile führt zurück zu der Nummer, zu der du davor gesprungen bist, oder nach deinem ersten Sprung zum Ende der Unterhaltung.
- **Ctrl+P** listet die Befehle des Terminals auf: **Waypoints: zu Nachricht springen…** und **Waypoints: Nachricht markieren…** fragen nach der Nummer, der erste nimmt auch Wörter; **Waypoints: Zurückgehen**, **Waypoints: Raster ein- oder ausblenden** und **Waypoints: Diagnose** brauchen keine.

Die Texte folgen der Spracheinstellung deines Systems (`LC_ALL`, `LC_MESSAGES` oder `LANG`). Die eigenen Wörter des Terminals, etwa **Jump to message**, sind auf Englisch.

#### Grenzen

- Bei 120 Spalten oder weniger blendet das Terminal seine Seitenleiste aus, und mit ihr das Raster. Drücke **Ctrl+X**, dann **B**, um sie einzublenden. Das Terminal speichert diese Wahl in seiner `cli.json` und behält sie für alle Sitzungen bei, auch in einem breiteren Fenster: Mit denselben Tasten änderst du sie. `/wp 7` und `/wp-mark 7` funktionieren auch bei ausgeblendeter Seitenleiste.
- Zu einer Nachricht, die nur Anhänge hat, kommst du nicht: Ein Klick auf ihre Nummer öffnet stattdessen **Jump to message** im Terminal, mit einem kurzen Hinweis. Dasselbe tut Waypoints immer, wenn es nicht sicher sein kann, bei der richtigen Nachricht zu landen.
- **↩** kennt nur die Sprünge mit Waypoints, nicht, wohin du von Hand gescrollt hast.
- Markierungen aus dem Terminal werden auf dem Computer gespeichert, auf dem es läuft, getrennt von denen aus OpenCode Desktop: Eine Nummer, die im einen markiert ist, ist es im anderen nicht.
- Es gibt keine Vorschau, keine Namen für Markierungen, kein **Erneut verwenden**, kein Erinnern an Markiertes, keine Nummer oder Uhrzeit unter den Antworten und keine Hervorhebung der Nachricht, die du gerade liest.
- Im Terminal braucht es OpenCode 2.6.6 oder neuer.
- Steht Waypoints in `opencode.json`, lädt das Terminal es ebenfalls, auch dann, wenn erst ein Update den Terminal-Teil mitbringt, und fragt vorher nicht: Das Terminal hat keinen Zustimmungsdialog für Plugins. **Waypoints: Raster ein- oder ausblenden** blendet das Raster aus.

Geprüft im Terminal von OpenCode 2.7.0 unter Linux, ohne Bildschirm in einem Wegwerfprofil ausgeführt, mit Beispielsitzungen, die ein simuliertes Modell beantwortet hat: das Raster in Sitzungen mit 2, 30 und 230 Nachrichten, Klicks und `/wp` nahe Anfang, Mitte und Ende, der erste Sprung in einem gerade geöffneten Terminal, in einer Sitzung mit Antworten in Markdown und einer Zusammenfassung der Komprimierung, die direkt nach einem Sprung geöffnete Befehlspalette (sie bleibt offen), ein in der Befehlspalette gewählter Sprung, eine Nachricht mit nur einem Anhang, Markierungen per Rechtsklick und per `/wp-mark`, die einen Neustart überstehen, **★**, **↩**, der Strich für die Komprimierung und sein Text, die Namen der Tage, die Pfeile und ihr Text, ein schmales und ein niedriges Terminal, die Sitzung eines Unteragenten, Nachrichten in der Warteschlange, Waypoints in `opencode.json`, in `cli.json` und aus einer lokalen Wegwerf-Registry für npm installiert, eine lokale Kopie (ZIP oder geklontes Repository) in jeder der beiden Dateien, die spanischen Texte, `/wp` mit Wörtern (eine Nachricht, mehrere, keine) und dass sich keine Sitzung ändert. Version 0.6.0 wurde außerdem über npm und über ihr GitHub-Tag installiert, wobei Raster, Sprünge per Klick und **Waypoints: Diagnose** geprüft wurden, bei npm auch `opencode plugin remove`. Klicks und Tastendrücke wurden simuliert. Nicht geprüft: Windows, macOS, ein echtes Modell, ein Server auf einem anderen Computer und andere Designs als das Standarddesign.

</details>

## Projekt

[Änderungsverlauf](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Mitwirken](CONTRIBUTING.md) · [Sicherheit](SECURITY.md) · [MIT-Lizenz](LICENSE)

[![Mitwirkende](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

<details>
<summary><strong>Aktivität</strong></summary>

[Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

</details>

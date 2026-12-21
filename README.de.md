<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Ein nummeriertes Quadrat für jede gesendete Nachricht. Ein Klick darauf bringt dich zu ihr zurück.</strong></p>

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
> **Waypoints 0.4 braucht OpenCode Desktop 2.6.1 oder neuer.** OpenCode Desktop 2.6 lädt Waypoints 0.2.1 und ältere Versionen nicht mehr. Wenn du bei OpenCode Desktop 2.5.1 bleibst, bleib bei Waypoints 0.2.1: Der letzte Teil der Installation weiter unten erklärt, wie.

Lange Sitzung, und das, was du vor einer Stunde gefragt hast, steht irgendwo weit oben? Dieses inoffizielle Plugin für OpenCode Desktop fügt am rechten Rand des Fensters eine Spalte mit nummerierten Quadraten hinzu, eines für jede Nachricht, die du gesendet hast. Klicke auf ein Quadrat, und die Unterhaltung springt zu dieser Nachricht. Unter jeder Antwort nennt **↑ #7 · 16:37** die Nummer der Nachricht, auf die sie antwortet, und die Uhrzeit, zu der du sie gesendet hast, „die 7“ meint also an beiden Stellen dasselbe. Waypoints liest deine Sitzung nur: Es sendet nichts, macht nichts rückgängig und löscht nichts. Wenn du es darum bittest, kann es außerdem eine deiner Nachrichten wieder in das Feld setzen, in dem du schreibst.

![Eine Beispielsitzung im dunklen Design mit der Leiste nummerierter Quadrate am rechten Rand des Fensters: oben das Quadrat ↩, drei markierte Quadrate, Auslassungspunkte anstelle von zwei Nachrichten, das Quadrat ★ und ↑ #4 unter einer Antwort](docs/screenshots/en.png)

*Beispielsitzung. Das hervorgehobene Quadrat ist die Nachricht, die gerade gelesen wird; die farbigen Quadrate sind Markierungen.*

## Installation · v0.4.0

### Desktop

Wähle **einen der beiden Befehle**. Ein globaler Eintrag in `opencode.json(c)` fügt das Plugin jedem Fenster hinzu. Entferne bei einem Wechsel von einer lokalen Kopie zuerst deren Pfad aus `opencode.json(c)`.

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (auf diese Version festgelegt)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.4.0
```

OpenCode Desktop fragt, ob das Plugin aktiviert werden soll, wenn es das Plugin zum ersten Mal lädt, und kann nach einem Update erneut fragen. Waypoints fordert keine besonderen Berechtigungen an: Der Dialog nennt nur die Oberfläche und den reinen Lesezugriff, die jedes Plugin hat.

Ersetze zum Deinstallieren `add` durch `remove` im verwendeten Befehl. Der npm-Eintrag bleibt auf der installierten Version, bis du ihn aktualisierst:

```sh
opencode plugin update opencode-waypoints
```

Um einen GitHub-Eintrag auf eine neuere Version umzustellen, entferne ihn und füge das neue Tag hinzu.

### Lokale Alternative

1. Entpacke die [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.4.0.zip)-Datei in einen dauerhaften Ordner oder klone das Repository. Das gebaute Plugin ist enthalten; eine Installation mit npm ist nicht nötig.

   ```sh
   git clone --branch v0.4.0 https://github.com/itsfinidi/opencode-waypoints.git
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

### OpenCode Desktop 2.5.1

Waypoints 0.4 lädt nicht in OpenCode Desktop 2.5.1. Entferne dort jeden anderen Waypoints-Eintrag, lege mit **einem** dieser Befehle die Version 0.2.1 fest und aktualisiere diesen Eintrag nicht:

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

## Verwendung

### Die Leiste

Öffne eine Sitzung, in der du mindestens zwei Nachrichten gesendet hast. Die Leiste ist eine schmale Spalte am rechten Rand des Fensters, die älteste Nachricht oben. Sie hat eine eigene Spalte und verdeckt deshalb nie die Unterhaltung, das Seitenpanel oder die Einstellungen. Das Quadrat der Nachricht, die du gerade liest, ist hervorgehoben. Eine lange Sitzung wird gekürzt wie die Seitenzahlen einer Tabelle: Die Leiste zeigt die erste Nachricht, die letzte und die rund um die, die du gerade liest, mit **…** anstelle der übrigen. Klicke auf ein **…**, um die verborgenen Nachrichten zu sehen; das Mausrad bewegt die Leiste nicht. Die Leiste folgt wieder deinem Lesen, sobald du in der Unterhaltung scrollst. Ein **…** zeigt, was es verbirgt: Seine Punkte nehmen die Farben der Markierungen an, eine durchgezogene Linie steht für eine Komprimierung und eine gepunktete für einen neuen Tag. Halte den Zeiger darüber, um zu sehen, wie viele markierte Nachrichten und Komprimierungen darin liegen und, bei einer Sitzung über mehrere Tage, welche Tage es umfasst.

- **Springen:** Klicke auf ein Quadrat. Die Unterhaltung geht zu dieser Nachricht, auch wenn sie weit zurück in einem noch nicht geladenen Teil des Verlaufs liegt. Das Quadrat blinkt, während Waypoints die Nachricht sucht; ist sie nach ein paar Sekunden nicht erreicht, sagt das ein kurzer Hinweis.
- **Zurückgehen:** Nach einem Sprung erscheint oben in der Leiste ein Quadrat **↩**. Es bringt dich zum Anfang der Nachricht zurück, die du gelesen hast, nicht an die genaue Stelle auf dem Bildschirm. Es merkt sich die letzten 20 Sprünge jeder Sitzung, bis du das Fenster schließt.
- **Vorschau:** Halte den Zeiger über ein Quadrat, um Nummer, Uhrzeit, Anfang deiner Nachricht und Anzahl der Anhänge zu sehen. Die Karte zeigt auch den Anfang der Antwort, wenn OpenCode sie geladen hat oder Waypoints den Auszug noch im Speicher hat. Bei älteren Nachrichten musst du eventuell zuerst zur Nachricht springen.
- **Tastatur:** Führe **Waypoints: zur Leiste gehen** in der Befehlspalette aus. Dann wechselst du mit den Pfeiltasten, **Pos1** und **Ende** zwischen den Quadraten und springst mit **Enter**. Waypoints zeichnet selbst einen Ring um das Quadrat, auf dem die Tastatur steht.

### Nummern

Die Nummer ist die Position der Nachricht unter deinen Nachrichten in dieser Sitzung, beginnend bei 1. Sie ändert sich nicht, wenn älterer Verlauf nachgeladen oder der Kontext komprimiert wird. Wenn du Nachrichten rückgängig machst und etwas anderes sendest, werden die rückgängig gemachten Nachrichten gelöscht und ihre Nummern erneut verwendet.

Unter jeder Antwort sagt **↑ #7 · 16:37**, auf welche deiner Nachrichten sie antwortet und wann du sie gesendet hast; an einem anderen Tag steht auch das Datum dabei, in einem anderen Jahr auch das Jahr. Klicke mit der rechten Maustaste auf eine deiner Nachrichten, und ihr Menü zeigt ihre Nummer, **Nachricht #7**. Eine Nachricht, die nur Anhänge enthält, zählt mit. Eine Nachricht, die noch in der Warteschlange steht, zählt nicht: Sie erscheint als abgeblendetes Quadrat ohne Nummer, bis sie zugestellt ist.

### Markierungen

Klicke mit der rechten Maustaste auf ein Quadrat und wähle unter **Markieren** eine von fünf Farben. Klicke in der Unterhaltung mit der rechten Maustaste auf eine deiner Nachrichten und wähle eine Zeile wie **Rot markieren**. Das Quadrat nimmt diese Farbe an. Wähle in einem der beiden Menüs **Markierung entfernen**, um sie zu löschen. Hat eine Sitzung Markierungen, zeigt ein Quadrat **★** unten in der Leiste nur die markierten Nachrichten; klicke erneut darauf, um alle zu sehen.

Markierungen werden pro Sitzung gespeichert und folgen der Nachricht, nicht ihrer Nummer. OpenCode Desktop speichert sie auf diesem Computer für alle seine Fenster, und sie werden nicht in eine abgezweigte Sitzung kopiert. Markierungen aus Waypoints 0.2 werden nicht in 0.4 übernommen.

Das Menü eines Quadrats und das Menü deiner Nachrichten in der Unterhaltung haben außerdem **Erneut verwenden**: Der Text dieser Nachricht kommt an die Cursorposition in dem Feld, in dem du schreibst, und die Tastatur wechselt dorthin, damit du ihn vor dem Senden ändern kannst. Es wird nie etwas gesendet, und was du schon geschrieben hattest, wird nie gelöscht. Anhänge werden nicht kopiert; hatte die Nachricht welche, lautet die Zeile **Erneut verwenden (ohne Anhänge)**. Bei einem Befehl bekommst du, was du eingetippt hast. Das geht nur in der Sitzung, die du gerade ansiehst: Im Menü eines Quadrats ist die Zeile ausgegraut, wenn sie nicht nutzbar ist, zum Beispiel bei geöffneten Einstellungen. Eine Nachricht, die nur Anhänge enthält, hat keinen Text zum erneuten Verwenden. Kann die Nachricht nicht gelesen werden, sagt das ein kurzer Hinweis.

### Komprimierung

Eine kurze Linie zwischen zwei Quadraten zeigt, wo der Kontext komprimiert wurde. Halte den Zeiger darüber, um zu sehen, ob das automatisch oder manuell geschah und wann. Solange eine Komprimierung läuft, ist ihre Linie abgeblendet. Die Komprimierung ändert nie eine Nummer.

### Tage

Eine gepunktete Linie zwischen zwei Quadraten zeigt, wo ein neuer Tag beginnt, nach der Uhr dieses Computers. Halte den Zeiger darüber, um den Tag zu sehen. Eine Sitzung, die in einen Tag passt, hat keine.

## Einstellungen und Befehle

Öffne **Einstellungen › Waypoints**: **Strg+,** öffnet unter Linux die Einstellungen (in OpenCode Desktop 2.6.1 auch das Zahnrad in der oberen Leiste des Fensters), und **Waypoints** ist eine Seite in ihrer linken Spalte. Sie hat zwei Schalter:

- **Nachrichtenleiste anzeigen**
- **Nummer an jeder Nachricht anzeigen** schaltet **↑ #7 · 16:37** unter den Antworten ein und aus.

In der Befehlspalette (**Strg+K** unter Linux):

- **Waypoints: Leiste ein- oder ausblenden**
- **Waypoints: Zurückgehen**
- **Waypoints: zur Leiste gehen** setzt die Tastatur auf die Leiste.
- **Waypoints: Diagnose** zeigt, welche Teile der App das Plugin gefunden hat. Füge den Text einem Fehlerbericht bei.

Kein Befehl hat eine Tastenkombination. Weise eine unter **Einstellungen › Tastenkombinationen** zu.

## Was Waypoints nicht tut

- Es ändert nie eine Sitzung. Es sendet nichts, macht nichts rückgängig, zweigt nichts ab und löscht nichts.
- Es stellt keine eigenen Netzwerkanfragen. Es liest Nachrichten vom OpenCode-Server, zu dem die Sitzung gehört, und sonst nichts.
- Es zeigt in Sitzungen von Unteragenten weder Leiste noch Nummern und in Sitzungen mit weniger als zwei Nachrichten von dir keine Leiste.
- Es funktioniert nicht im Terminal.

## Kompatibilität und Grenzen

Geprüft unter Linux mit OpenCode Desktop 2.6.1 und einem Wegwerfprofil, mit Beispielsitzungen, die ein simuliertes Modell beantwortet hat: Ein Hilfs-Plugin und die Inspektionsschnittstelle der App selbst haben eine Reihe von Prüfungen in der echten App ausgeführt. Sie decken ab: die Leiste neben dem Seitenpanel und den Einstellungen, Springen zu geladenen und nicht geladenen Nachrichten, zweimaliges Springen zur selben Nachricht, Zurückgehen, die Tastatur, Markierungen aus beiden Menüs und nach einem Neustart, den Filter **★**, **↑ #7** unter den Antworten, Komprimierung, Rückgängigmachen und erneutes Senden, Nachrichten in der Warteschlange, eine Nachricht nur mit einem Anhang, Sitzungen von Unteragenten, zwei Tage in einer Sitzung, schnelles Wechseln der Sitzung, beide Schalter, die vier Befehle, alle in der Befehlspalette aufgeführt und einer davon dort gewählt, das helle und das dunkle Design, flüssiges Scrollen in Sitzungen mit 230 und 3000 Nachrichten, die Installation des Pakets aus einer lokalen Wegwerf-Registry für npm mit seinem Zustimmungsdialog sowie das Laden eines lokalen Ordners aus `opencode.json`, von Hand und mit dem Installer eingetragen. Über die Befehlszeile wurden außerdem `opencode plugin update` und `opencode plugin remove` mit dieser Registry ausprobiert. Die Gesten waren simuliert, nicht die Hand eines Menschen. Für alles andere simulieren automatisierte Tests die App. Die Prüfungen in der App liefen mit OpenCode Desktop 2.6.4 und 2.6.6 noch einmal.

Nicht geprüft: der Alltagsgebrauch in einem echten Profil, Sitzungen, die ein echtes Modell beantwortet, Windows, macOS, mehrere Server, Sprachen mit Schreibrichtung von rechts nach links, abgezweigte Sitzungen, die Installation aus GitHub, die App mit einer aktualisierten Kopie sowie andere Designs als das helle und das dunkle der App. Unter Windows und macOS laufen nur die automatisierten Tests.

Die Plugin-Schnittstelle von OpenCode Desktop ist noch experimentell, und Waypoints liest die Nachrichten über die eigene API des Servers, die nicht dazugehört. Nach einem OpenCode-Update kann ein Teil ausfallen: Dieser Teil blendet sich aus, der Rest funktioniert weiter, und **Waypoints: Diagnose** nennt ihn. Die Oberfläche des Plugins gibt es auf Englisch, Spanisch, Französisch, Deutsch, Italienisch, Portugiesisch (Brasilien), vereinfachtem Chinesisch, Japanisch und Koreanisch; sie folgt der Sprache der App.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## Projektaktivität

[Änderungsverlauf](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## Mitwirkende

[![Mitwirkende](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)

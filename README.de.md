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
> **Waypoints 0.2.1 und ältere Versionen funktionieren nicht in OpenCode Desktop 2.6.** Diese Version der App lädt keine Plugins mehr, die wie Waypoints gebaut sind, deshalb erscheint die Leiste nicht. In OpenCode Desktop 2.5.1 funktionieren sie weiterhin. Eine Version für 2.6 ist in Arbeit.

Lange Sitzung, und das, was du vor einer Stunde gefragt hast, steht irgendwo weit oben? Dieses inoffizielle Plugin für OpenCode Desktop setzt eine Leiste mit nummerierten Quadraten neben die Unterhaltung, eines für jede Nachricht, die du gesendet hast. Klicke auf ein Quadrat, und die Unterhaltung springt zu dieser Nachricht. Dieselbe Nummer steht neben der Nachricht selbst, „die 7“ meint also an beiden Stellen dasselbe. Waypoints liest deine Sitzung nur: Es sendet nichts, macht nichts rückgängig und löscht nichts.

![Eine Sitzung mit der Leiste nummerierter Quadrate links, mit Auslassungspunkten gekürzt, zwei markierten Quadraten und der Vorschau einer Nachricht](docs/screenshots/en.png)

*Beispielsitzung. Das hervorgehobene Quadrat ist die Nachricht, die gerade gelesen wird; die farbigen Quadrate sind Markierungen.*

## Installation · v0.2.1

### Desktop

Wähle **einen der beiden Befehle**. Ein globaler Eintrag in `opencode.json(c)` fügt das Plugin jedem Fenster hinzu. Entferne bei einem Wechsel von einer lokalen Kopie zuerst deren Pfad aus `opencode.json(c)`.

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (auf diese Version festgelegt)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

Ersetze zum Deinstallieren `add` durch `remove` im verwendeten Befehl. Der npm-Eintrag bleibt auf der installierten Version, bis du ihn aktualisierst:

```sh
opencode plugin update opencode-waypoints
```

Um einen GitHub-Eintrag auf eine neuere Version umzustellen, entferne ihn und füge das neue Tag hinzu.

### Lokale Alternative

1. Entpacke die [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.2.1.zip)-Datei in einen dauerhaften Ordner oder klone das Repository. Das gebaute Plugin ist enthalten; eine Installation mit npm ist nicht nötig.

   ```sh
   git clone --branch v0.2.1 https://github.com/itsfinidi/opencode-waypoints.git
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

3. Starte OpenCode Desktop neu, falls die Leiste nicht erscheint. Ersetze bei einem Update den alten Pfad, statt zwei Kopien zu laden. Die Plugin-ID lautet `opencode-waypoints`.

## Verwendung

### Die Leiste

Öffne eine Sitzung, in der du mindestens zwei Nachrichten gesendet hast. Die Leiste erscheint links neben der Unterhaltung, vertikal zentriert, die älteste Nachricht oben. Das Quadrat der Nachricht, die du gerade liest, ist hervorgehoben. Eine lange Sitzung wird gekürzt wie die Seitenzahlen einer Tabelle: Die Leiste zeigt die erste Nachricht, die letzte und die rund um die, die du gerade liest, mit **…** anstelle der übrigen. Klicke auf ein **…** oder drehe das Mausrad über der Leiste, um die verborgenen Nachrichten zu sehen; die Leiste folgt wieder deinem Lesen, sobald du in der Unterhaltung scrollst. Ein **…** zeigt, was es verbirgt: Seine Punkte nehmen die Farben der Markierungen an, eine durchgezogene Linie steht für eine Komprimierung und eine gepunktete für einen neuen Tag. Halte den Zeiger darüber, um zu sehen, wie viele markierte Nachrichten und Komprimierungen darin liegen und, bei einer Sitzung über mehrere Tage, welche Tage es umfasst.

- **Springen:** Klicke auf ein Quadrat. Die Nachricht rückt an den oberen Rand der Unterhaltung, auch wenn sie weit zurück in einem noch nicht geladenen Teil des Verlaufs liegt. Klicke erneut auf das Quadrat oder drücke **Esc**, um einen Sprung abzubrechen, der die Nachricht noch sucht. Auch das Drehen des Mausrads bricht ihn ab.
- **Zurückgehen:** Nach einem Sprung erscheint oben in der Leiste ein Quadrat **↩**. Es bringt dich an die Stelle zurück, an der du gelesen hast, auf derselben Höhe. Es merkt sich die letzten 20 Sprünge jeder Sitzung, bis du das Fenster schließt.
- **Vorschau:** Halte den Zeiger über ein Quadrat, um die Nummer der Nachricht, ihre Uhrzeit, deinen Text und, wenn dieser Teil der Sitzung geladen ist, den Anfang der Antwort zu sehen.
- **Tastatur:** Die Leiste ist ein einzelner Halt in der Tab-Reihenfolge. Mit den Pfeiltasten, **Home** und **End** wechselst du zwischen den Quadraten, mit **Enter** springst du.

### Nummern

Die Nummer ist die Position der Nachricht unter deinen Nachrichten in dieser Sitzung, beginnend bei 1. Sie ändert sich nicht, wenn älterer Verlauf nachgeladen oder der Kontext komprimiert wird. Wenn du Nachrichten rückgängig machst und etwas anderes sendest, werden die rückgängig gemachten Nachrichten gelöscht und ihre Nummern erneut verwendet.

Nachrichten, die nur Anhänge enthalten, und Nachrichten aus einem `/`-Befehl zählen mit. Shell-Befehle (`!`), Nachrichten, die noch in der Warteschlange stehen, und alles, was die App selbst geschrieben hat, zählen nicht. Eine Nachricht in der Warteschlange erscheint als gestricheltes Quadrat ohne Nummer, bis sie zugestellt ist.

### Markierungen

Klicke mit der rechten Maustaste auf ein Quadrat oder fokussiere es und drücke die Kontextmenütaste oder **Shift+F10**, und wähle eine von fünf Farben. Das Quadrat und die Nummer an der Nachricht nehmen diese Farbe an. Wähle im selben Menü **Markierung entfernen**, um sie zu löschen. Hat eine Sitzung Markierungen, zeigt ein Quadrat **★** unten in der Leiste nur die markierten Nachrichten; klicke erneut darauf, um alle zu sehen.

Markierungen werden pro Sitzung gespeichert und folgen der Nachricht, nicht ihrer Nummer. Sie liegen bei den eigenen Einstellungen von OpenCode Desktop auf diesem Computer und werden nicht in eine abgezweigte Sitzung kopiert.

### Komprimierung

Eine kurze Linie zwischen zwei Quadraten zeigt, wo der Kontext komprimiert wurde. Halte den Zeiger darüber, um zu sehen, ob das automatisch oder manuell geschah und wann. Die Komprimierung ändert nie eine Nummer.

### Tage

Eine gepunktete Linie zwischen zwei Quadraten zeigt, wo ein neuer Tag beginnt, nach der Uhr dieses Computers. Halte den Zeiger darüber, um das Datum zu sehen. Eine Sitzung, die in einen Tag passt, hat keine.

## Einstellungen und Befehle

In **Einstellungen → Präferenzen**, unter **Waypoints**:

- **Nachrichtenleiste anzeigen**
- **Nummer an jeder Nachricht anzeigen**

In der Befehlspalette:

- **Waypoints: Leiste ein- oder ausblenden**
- **Waypoints: Zurückgehen**
- **Waypoints: Diagnose** zeigt, welche Teile der App das Plugin gefunden hat. Füge den Text einem Fehlerbericht bei.

Kein Befehl hat eine Tastenkombination. Weise eine unter **Einstellungen → Tastenkombinationen** zu.

## Was Waypoints nicht tut

- Es ändert nie eine Sitzung. Es sendet nichts, macht nichts rückgängig, zweigt nichts ab und löscht nichts.
- Es stellt keine eigenen Netzwerkanfragen. Es liest Nachrichten vom OpenCode-Server, zu dem die Sitzung gehört, und sonst nichts.
- Es zeigt keine Leiste in Sitzungen von Unteragenten, in Fenstern, die schmaler als 768 px sind, und in Sitzungen mit weniger als zwei Nachrichten von dir.
- Es funktioniert nicht im Terminal.

## Kompatibilität und Grenzen

Geprüft unter Linux mit OpenCode Desktop 2.5.1 und einem Wegwerfprofil: Ein Hilfs-Plugin hat eine Reihe von Prüfungen in der echten App ausgeführt, mit Beispielsitzungen, die ein simuliertes Modell beantwortet hat. Sie decken ab: Springen zu geladenen und nicht geladenen Nachrichten, zweimaliges Springen zur selben Nachricht, Zurückgehen, Markierungen, die ein Neuladen überstehen, Komprimierung, Rückgängigmachen und erneutes Senden, Nachrichten in der Warteschlange, Sitzungen von Unteragenten, das Seitenpanel, ein schmales Fenster, beide Einstellungen, das Experiment **Neue Timeline** und das Ausschalten des Plugins. Die Gesten waren simulierte Ereignisse, nicht die Hand eines Menschen. Für alles andere simulieren automatisierte Tests die App.

Nicht geprüft: die Tageslinien und was ein **…** zeigt (beides nur von den automatisierten Tests abgedeckt), der Alltagsgebrauch in einem echten Profil, Sitzungen, die ein echtes Modell beantwortet, Windows, macOS, helle Themes, Sprachen mit Schreibrichtung von rechts nach links, Remote-Server, abgezweigte Sitzungen und jede andere OpenCode-Version als 2.5.1. Unter Windows und macOS laufen nur die automatisierten Tests.

OpenCode bietet keinen öffentlichen Weg, zu einer Nachricht zu scrollen oder neben der Unterhaltung zu zeichnen. Für die Leiste, die Nummern und den Sprung verlässt sich Waypoints auf die interne Struktur der App. Nach einem OpenCode-Update kann ein Teil ausfallen: Dieser Teil blendet sich aus, der Rest funktioniert weiter, und **Waypoints: Diagnose** nennt ihn. Die Oberfläche des Plugins gibt es auf Englisch, Spanisch, Französisch, Deutsch, Italienisch, Portugiesisch (Brasilien), vereinfachtem Chinesisch, Japanisch und Koreanisch; sie folgt der Sprache der App.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## Projektaktivität

[Änderungsverlauf](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## Mitwirkende

[![Mitwirkende](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)

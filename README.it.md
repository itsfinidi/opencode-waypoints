<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Un quadrato numerato per ogni messaggio che hai inviato. Fai clic su un quadrato per tornarci.</strong></p>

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
> **Waypoints 0.2.1 e le versioni precedenti non funzionano in OpenCode Desktop 2.6.** Quella versione dell’app non carica più i plugin costruiti come Waypoints, quindi la striscia non compare. Funzionano ancora in OpenCode Desktop 2.5.1. Una versione per la 2.6 è in preparazione.

Sessione lunga, e quello che hai chiesto un’ora fa è da qualche parte molto più in alto? Questo plugin non ufficiale per OpenCode Desktop mette accanto alla conversazione una striscia di quadrati numerati, uno per ogni messaggio che hai inviato. Fai clic su un quadrato e la conversazione salta a quel messaggio. Lo stesso numero compare accanto al messaggio, quindi “il 7” indica la stessa cosa in entrambi i punti. Waypoints si limita a leggere la tua sessione: non invia, non annulla e non elimina mai nulla.

![Una sessione con la striscia di quadrati numerati a sinistra, tagliata con i puntini di sospensione, due quadrati contrassegnati e l’anteprima di un messaggio](docs/screenshots/en.png)

*Sessione di esempio. Il quadrato evidenziato è il messaggio che si sta leggendo; i quadrati colorati sono contrassegni.*

## Installazione · v0.2.1

### Desktop

Scegli **un solo comando**. Una voce globale in `opencode.json(c)` aggiunge il plugin a ogni finestra. Se passi da una copia locale, rimuovi prima il suo percorso da `opencode.json(c)`.

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (fissato a questa versione)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

Per disinstallare, sostituisci `add` con `remove` nel comando usato. La voce npm resta sulla versione installata finché non la aggiorni:

```sh
opencode plugin update opencode-waypoints
```

Per passare una voce GitHub a una versione più recente, rimuovila e aggiungi il nuovo tag.

### Alternativa locale

1. Estrai lo [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.2.1.zip) in una cartella permanente o clona il repository. Il plugin compilato è incluso; non serve installare nulla con npm.

   ```sh
   git clone --branch v0.2.1 https://github.com/itsfinidi/opencode-waypoints.git
   ```

2. In quella cartella esegui il programma di installazione (Node.js 24 o successivo). Controlla l’anteprima e conferma.

   ```sh
   node scripts/install.mjs
   ```

   Mantiene gli altri tuoi plugin e i commenti, non aggiunge mai una seconda copia, sostituisce un’altra voce di Waypoints e salva una copia `.waypoints-backup-<date>` accanto al file che modifica.

   **A mano, o senza Node.js:** aggiungi il percorso assoluto della cartella che contiene `package.json` a `plugins` in `~/.config/opencode/opencode.json` o `~/.config/opencode/opencode.jsonc` (`~` indica la tua cartella personale). Mantieni le voci esistenti. Sostituisci il percorso di esempio con il tuo.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-waypoints"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-waypoints` | `/Users/alex/tools/opencode-waypoints` | `C:/tools/opencode-waypoints` |

3. Riavvia OpenCode Desktop se la striscia non compare. Per aggiornare, sostituisci il percorso precedente invece di caricare due copie. L’ID del plugin è `opencode-waypoints`.

## Uso

### La striscia

Apri una sessione in cui hai inviato almeno due messaggi. La striscia compare a sinistra della conversazione, centrata, con il messaggio più vecchio in alto. Il quadrato del messaggio che stai leggendo è evidenziato. Una sessione lunga viene tagliata come i numeri di pagina di una tabella: la striscia mostra il primo messaggio, l’ultimo e quelli intorno a quello che stai leggendo, con **…** al posto degli altri. Fai clic su un **…**, o gira la rotellina sopra la striscia, per vedere i messaggi che nasconde; la striscia torna a seguire la tua lettura quando scorri la conversazione. Un **…** mostra ciò che nasconde: i suoi puntini prendono il colore dei contrassegni, una linea continua indica una compattazione e una punteggiata un cambio di giorno. Tieni il puntatore sopra per vedere quanti messaggi contrassegnati e compattazioni contiene e, in una sessione di più giorni, le date che copre.

- **Saltare:** fai clic su un quadrato. Il messaggio va in cima alla conversazione, anche quando si trova molto indietro, in una parte della cronologia non ancora caricata. Fai di nuovo clic sul quadrato, o premi **Esc**, per annullare un salto che sta ancora cercando il messaggio. Anche girare la rotellina lo annulla.
- **Tornare indietro:** dopo un salto, in cima alla striscia compare un quadrato **↩**. Ti riporta nel punto in cui stavi leggendo, alla stessa altezza. Ricorda gli ultimi 20 salti di ogni sessione finché non chiudi la finestra.
- **Anteprima:** tieni il puntatore su un quadrato per vedere il numero del messaggio, l’ora, il tuo testo e, quando quella parte della sessione è caricata, l’inizio della risposta.
- **Tastiera:** la striscia è una sola tappa nell’ordine di tabulazione. Usa i tasti freccia, **Home** e **End** per spostarti tra i quadrati e **Enter** per saltare.

### Numeri

Il numero è la posizione del messaggio tra i tuoi in quella sessione, a partire da 1. Non cambia quando si carica la cronologia più vecchia né quando il contesto viene compattato. Se annulli dei messaggi e invii qualcos’altro, i messaggi annullati vengono eliminati e i loro numeri vengono riutilizzati.

I messaggi con soli allegati e quelli nati da un comando `/` contano. I comandi shell (`!`), i messaggi ancora in coda e tutto ciò che l’app ha scritto da sé non contano. Un messaggio in coda appare come un quadrato tratteggiato senza numero finché non viene consegnato.

### Contrassegni

Fai clic con il tasto destro su un quadrato, oppure portaci il focus e premi il tasto del menu contestuale o **Shift+F10**, e scegli uno dei cinque colori. Il quadrato e il numero sul messaggio prendono quel colore. Scegli **Rimuovi contrassegno** nello stesso menu per toglierlo. Quando una sessione ha dei contrassegni, un quadrato **★** in fondo alla striscia mostra solo i messaggi contrassegnati; fai di nuovo clic per vederli tutti.

I contrassegni sono conservati per ogni sessione e seguono il messaggio, non il suo numero. Sono salvati insieme alle impostazioni di OpenCode Desktop su questo computer e non vengono copiati in una sessione creata con un fork.

### Compattazione

Una breve linea tra due quadrati indica dove il contesto è stato compattato. Tieni il puntatore sulla linea per vedere se la compattazione è stata automatica o manuale, e quando. La compattazione non cambia mai un numero.

### Giorni

Una linea punteggiata tra due quadrati indica dove inizia un nuovo giorno, secondo l’orologio di questo computer. Tieni il puntatore sulla linea per vedere la data. Una sessione che sta in un solo giorno non ne ha nessuna.

## Impostazioni e comandi

In **Impostazioni → Preferenze**, sotto **Waypoints**:

- **Mostra la striscia dei messaggi**
- **Mostra il numero su ogni messaggio**

Nella palette dei comandi:

- **Waypoints: mostra o nascondi la striscia**
- **Waypoints: torna indietro**
- **Waypoints: diagnostica** mostra quali parti dell’app il plugin ha trovato. Includi il suo testo in una segnalazione di bug.

Nessun comando ha una scorciatoia. Assegnane una in **Impostazioni → Scorciatoie**.

## Cosa non fa Waypoints

- Non modifica mai una sessione. Non invia, non annulla, non crea fork e non elimina nulla.
- Non effettua richieste di rete proprie. Legge i messaggi dal server OpenCode a cui appartiene la sessione e nient’altro.
- Non mostra la striscia nelle sessioni dei subagenti, nelle finestre più strette di 768 px né nelle sessioni con meno di due messaggi tuoi.
- Non funziona nel terminale.

## Compatibilità e limiti

Verificato su Linux con OpenCode Desktop 2.5.1 e un profilo usa e getta: un plugin di supporto ha eseguito una serie di controlli dentro l’app reale, con sessioni di esempio a cui rispondeva un modello finto. Coprono il salto a messaggi caricati e non caricati, il salto ripetuto due volte allo stesso messaggio, il ritorno indietro, i contrassegni che sopravvivono a un ricaricamento, la compattazione, l’annullamento seguito da un nuovo invio, i messaggi in coda, le sessioni dei subagenti, il pannello laterale, una finestra stretta, entrambe le impostazioni, l’esperimento **Nuova sequenza temporale** e la disattivazione del plugin. I gesti erano eventi simulati, non la mano di una persona. Per tutto il resto, test automatici simulano l’app.

Non verificato: le linee di cambio giorno e ciò che mostra un **…** (coperti solo dai test automatici), l’uso quotidiano in un profilo reale, le sessioni a cui risponde un modello reale, Windows, macOS, i temi chiari, le lingue scritte da destra a sinistra, i server remoti, le sessioni create con un fork e qualsiasi versione di OpenCode diversa dalla 2.5.1. Su Windows e macOS vengono eseguiti solo i test automatici.

OpenCode non ha un modo pubblico per scorrere fino a un messaggio né per disegnare accanto alla conversazione. Waypoints si basa sulla struttura interna dell’app per la striscia, i numeri e il salto. Dopo un aggiornamento di OpenCode una parte può smettere di funzionare: quella parte si nasconde, il resto continua a funzionare e **Waypoints: diagnostica** dice quale. L’interfaccia del plugin è in inglese, spagnolo, francese, tedesco, italiano, portoghese (Brasile), cinese semplificato, giapponese e coreano, e segue la lingua dell’app.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## Attività del progetto

[Cronologia delle modifiche](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## Collaboratori

[![Collaboratori](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)

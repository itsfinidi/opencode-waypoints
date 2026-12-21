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
> **Waypoints 0.4 richiede OpenCode Desktop 2.6.1 o successivo.** OpenCode Desktop 2.6 non carica più Waypoints 0.2.1 né le versioni precedenti. Se resti su OpenCode Desktop 2.5.1, resta su Waypoints 0.2.1: l’ultima parte dell’installazione, più sotto, spiega come.

Sessione lunga, e quello che hai chiesto un’ora fa è da qualche parte molto più in alto? Questo plugin non ufficiale per OpenCode Desktop aggiunge una colonna di quadrati numerati sul bordo destro della finestra, uno per ogni messaggio che hai inviato. Fai clic su un quadrato e la conversazione salta a quel messaggio. Sotto ogni risposta, **↑ #7 · 16:37** indica il numero del messaggio a cui risponde e l’ora in cui l’hai inviato, quindi “il 7” indica la stessa cosa in entrambi i punti. Waypoints si limita a leggere la tua sessione: non invia, non annulla e non elimina mai nulla. Se glielo chiedi, può anche rimettere uno dei tuoi messaggi nella casella in cui scrivi.

![Una sessione di esempio con il tema scuro e la striscia di quadrati numerati sul bordo destro della finestra: il quadrato ↩ in alto, tre quadrati contrassegnati, i puntini di sospensione al posto di due messaggi, il quadrato ★ e ↑ #4 sotto una risposta](docs/screenshots/en.png)

*Sessione di esempio. Il quadrato evidenziato è il messaggio che si sta leggendo; i quadrati colorati sono contrassegni.*

## Installazione · v0.4.0

### Desktop

Scegli **un solo comando**. Una voce globale in `opencode.json(c)` aggiunge il plugin a ogni finestra. Se passi da una copia locale, rimuovi prima il suo percorso da `opencode.json(c)`.

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (fissato a questa versione)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.4.0
```

OpenCode Desktop chiede se attivare il plugin la prima volta che lo carica, e può chiederlo di nuovo dopo un aggiornamento. Waypoints non richiede permessi particolari: la finestra elenca solo l’interfaccia e l’accesso in sola lettura che ha qualsiasi plugin.

Per disinstallare, sostituisci `add` con `remove` nel comando usato. La voce npm resta sulla versione installata finché non la aggiorni:

```sh
opencode plugin update opencode-waypoints
```

Per passare una voce GitHub a una versione più recente, rimuovila e aggiungi il nuovo tag.

### Alternativa locale

1. Estrai lo [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.4.0.zip) in una cartella permanente o clona il repository. Il plugin compilato è incluso; non serve installare nulla con npm.

   ```sh
   git clone --branch v0.4.0 https://github.com/itsfinidi/opencode-waypoints.git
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

3. Riavvia OpenCode Desktop se la striscia non compare e attiva il plugin quando te lo chiede. Una seconda cartella con gli stessi file è stata caricata senza chiederlo di nuovo; se i file cambiano, OpenCode Desktop può chiederlo di nuovo. Per aggiornare, sostituisci il vecchio percorso invece di caricare due copie. L’ID del plugin è `opencode-waypoints`.

### OpenCode Desktop 2.5.1

Waypoints 0.4 non si carica in OpenCode Desktop 2.5.1. Lì, rimuovi ogni altra voce di Waypoints, fissa la versione 0.2.1 con **uno** di questi comandi e non aggiornare quella voce:

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

## Uso

### La striscia

Apri una sessione in cui hai inviato almeno due messaggi. La striscia è una colonna stretta sul bordo destro della finestra, con il messaggio più vecchio in alto. Ha una colonna tutta sua, quindi non copre mai la conversazione, il pannello laterale né le impostazioni. Il quadrato del messaggio che stai leggendo è evidenziato. Una sessione lunga viene tagliata come i numeri di pagina di una tabella: la striscia mostra il primo messaggio, l’ultimo e quelli intorno a quello che stai leggendo, con **…** al posto degli altri. Fai clic su un **…** per vedere i messaggi che nasconde; la rotellina del mouse non sposta la striscia. La striscia torna a seguire la tua lettura quando scorri la conversazione. Un **…** mostra ciò che nasconde: i suoi puntini prendono il colore dei contrassegni, una linea continua indica una compattazione e una punteggiata un cambio di giorno. Tieni il puntatore sopra per vedere quanti messaggi contrassegnati e compattazioni contiene e, in una sessione di più giorni, le date che copre.

- **Saltare:** fai clic su un quadrato. La conversazione va a quel messaggio, anche quando si trova molto indietro, in una parte della cronologia non ancora caricata. Il quadrato lampeggia mentre Waypoints cerca il messaggio; se non riesce a raggiungerlo in pochi secondi, un breve avviso lo dice.
- **Tornare indietro:** dopo un salto, in cima alla striscia compare un quadrato **↩**. Ti riporta all’inizio del messaggio che stavi leggendo, non al punto esatto dello schermo. Ricorda gli ultimi 20 salti di ogni sessione finché non chiudi la finestra.
- **Anteprima:** passa il puntatore su un quadrato per vedere il numero, l’ora, l’inizio del tuo messaggio e il numero di allegati. La scheda mostra anche l’inizio della risposta se OpenCode l’ha caricata o se Waypoints conserva ancora l’estratto in memoria. Per i messaggi più vecchi potresti dover prima saltare al messaggio.
- **Tastiera:** esegui **Waypoints: vai alla striscia** dalla palette dei comandi. Poi usa i tasti freccia, **Home** e **Fine** per spostarti tra i quadrati e **Invio** per saltare. Waypoints disegna un proprio anello intorno al quadrato su cui si trova la tastiera.

### Numeri

Il numero è la posizione del messaggio tra i tuoi in quella sessione, a partire da 1. Non cambia quando si carica la cronologia più vecchia né quando il contesto viene compattato. Se annulli dei messaggi e invii qualcos’altro, i messaggi annullati vengono eliminati e i loro numeri vengono riutilizzati.

Sotto ogni risposta, **↑ #7 · 16:37** dice a quale dei tuoi messaggi risponde e a che ora l’hai inviato; in un altro giorno mostra anche la data, in un altro anno anche l’anno. Fai clic con il tasto destro su uno dei tuoi messaggi e il suo menu mostra il suo numero, **Messaggio #7**. Un messaggio con soli allegati conta. Uno ancora in coda no: appare come un quadrato attenuato senza numero finché non viene consegnato.

### Contrassegni

Fai clic con il tasto destro su un quadrato e scegli uno dei cinque colori in **Contrassegna**. Nella conversazione, fai clic con il tasto destro su uno dei tuoi messaggi e scegli una riga come **Contrassegna in rosso**. Il quadrato prende quel colore. Scegli **Rimuovi contrassegno** in uno dei due menu per toglierlo. Quando una sessione ha dei contrassegni, un quadrato **★** in fondo alla striscia mostra solo i messaggi contrassegnati; fai di nuovo clic per vederli tutti.

I contrassegni sono conservati per ogni sessione e seguono il messaggio, non il suo numero. OpenCode Desktop li salva su questo computer per tutte le sue finestre, e non vengono copiati in una sessione creata con un fork. I contrassegni fatti con Waypoints 0.2 non passano alla 0.4.

Il menu di un quadrato e quello dei tuoi messaggi nella conversazione hanno anche **Usa di nuovo**: mette il testo di quel messaggio nel punto del cursore, nella casella in cui scrivi, e ci sposta la tastiera, così puoi modificarlo prima di inviarlo. Non invia mai nulla e non cancella mai quello che avevi scritto. Gli allegati non vengono copiati; per un messaggio che ne aveva, la riga dice **Usa di nuovo (senza allegati)**. Per un comando ottieni quello che avevi digitato. Funziona solo nella sessione che stai guardando: nel menu di un quadrato la riga è disattivata quando non si può usare, per esempio con le impostazioni aperte. Un messaggio con soli allegati non ha testo da usare di nuovo. Se il messaggio non si può leggere, un breve avviso lo dice.

### Compattazione

Una breve linea tra due quadrati indica dove il contesto è stato compattato. Tieni il puntatore sulla linea per vedere se la compattazione è stata automatica o manuale, e quando. Mentre una compattazione è in corso, la sua linea è attenuata. La compattazione non cambia mai un numero.

### Giorni

Una linea punteggiata tra due quadrati indica dove inizia un nuovo giorno, secondo l’orologio di questo computer. Tieni il puntatore sulla linea per vedere il giorno. Una sessione che sta in un solo giorno non ne ha nessuna.

## Impostazioni e comandi

Apri **Impostazioni › Waypoints**: **Ctrl+,** apre le impostazioni su Linux (in OpenCode Desktop 2.6.1 anche l’ingranaggio nella barra superiore della finestra), e **Waypoints** è una pagina della loro colonna sinistra. Ha due interruttori:

- **Mostra la striscia dei messaggi**
- **Mostra il numero su ogni messaggio** attiva e disattiva **↑ #7 · 16:37** sotto le risposte.

Nella palette dei comandi (**Ctrl+K** su Linux):

- **Waypoints: mostra o nascondi la striscia**
- **Waypoints: torna indietro**
- **Waypoints: vai alla striscia** porta la tastiera sulla striscia.
- **Waypoints: diagnostica** mostra quali parti dell’app il plugin ha trovato. Includi il suo testo in una segnalazione di bug.

Nessun comando ha una scorciatoia. Assegnane una in **Impostazioni › Scorciatoie**.

## Cosa non fa Waypoints

- Non modifica mai una sessione. Non invia, non annulla, non crea fork e non elimina nulla.
- Non effettua richieste di rete proprie. Legge i messaggi dal server OpenCode a cui appartiene la sessione e nient’altro.
- Non mostra né la striscia né i numeri nelle sessioni dei subagenti, né la striscia nelle sessioni con meno di due messaggi tuoi.
- Non funziona nel terminale.

## Compatibilità e limiti

Verificato su Linux con OpenCode Desktop 2.6.1 e un profilo usa e getta, con sessioni di esempio a cui rispondeva un modello finto: un plugin di supporto e l’interfaccia di ispezione dell’app stessa hanno eseguito una serie di controlli dentro l’app reale. Coprono la striscia accanto al pannello laterale e alle impostazioni, il salto a messaggi caricati e non caricati, il salto ripetuto due volte allo stesso messaggio, il ritorno indietro, la tastiera, i contrassegni da entrambi i menu e dopo un riavvio, il filtro **★**, **↑ #7** sotto le risposte, la compattazione, l’annullamento seguito da un nuovo invio, i messaggi in coda, un messaggio con un solo allegato, le sessioni dei subagenti, due giorni in una sessione, il cambio rapido di sessione, entrambi gli interruttori, i quattro comandi, tutti presenti nella palette dei comandi e uno scelto da lì, i temi chiaro e scuro, lo scorrimento fluido in sessioni di 230 e 3000 messaggi, l’installazione del pacchetto da un registro npm locale usa e getta con la sua finestra di consenso e il caricamento di una cartella locale indicata in `opencode.json`, aggiunta a mano e con l’installatore. Dalla riga di comando sono stati provati anche `opencode plugin update` e `opencode plugin remove` con quel registro. I gesti erano simulati, non la mano di una persona. Per tutto il resto, test automatici simulano l’app. Le verifiche dentro l’app sono state ripetute con OpenCode Desktop 2.6.4 e 2.6.6.

Non verificato: l’uso quotidiano in un profilo reale, le sessioni a cui risponde un modello reale, Windows, macOS, più server, le lingue scritte da destra a sinistra, le sessioni create con un fork, l’installazione da GitHub, l’app che esegue una copia aggiornata, e temi diversi dal chiaro e dallo scuro dell’app. Su Windows e macOS vengono eseguiti solo i test automatici.

L’interfaccia dei plugin di OpenCode Desktop è ancora sperimentale, e Waypoints legge i messaggi tramite l’API del server stesso, che non ne fa parte. Dopo un aggiornamento di OpenCode una parte può smettere di funzionare: quella parte si nasconde, il resto continua a funzionare e **Waypoints: diagnostica** dice quale. L’interfaccia del plugin è in inglese, spagnolo, francese, tedesco, italiano, portoghese (Brasile), cinese semplificato, giapponese e coreano, e segue la lingua dell’app.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## Attività del progetto

[Cronologia delle modifiche](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## Collaboratori

[![Collaboratori](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)

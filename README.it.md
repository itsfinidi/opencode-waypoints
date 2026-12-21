<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Un quadrato numerato per ogni messaggio che hai inviato. Un clic e ci torni.</strong></p>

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
> **Waypoints 0.5 richiede OpenCode Desktop 2.6.1 o successivo.** Con OpenCode Desktop 2.5.1, [resta su Waypoints 0.2.1](#desktop-2-5-1).

Un plugin non ufficiale per OpenCode Desktop: un quadrato numerato per ogni messaggio che hai inviato, così la domanda di un’ora fa è a un clic di distanza. Si limita a leggere la sessione: non invia, non annulla e non elimina mai nulla.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/it/hero-dark.png">
  <img width="100%" alt="Una sessione di esempio in OpenCode Desktop con la striscia di quadrati numerati sul bordo destro della finestra: ↩ in alto, i quadrati 5 e 7 contrassegnati in verde e in viola, una linea dopo il 5 dove il contesto è stato compattato, i puntini di sospensione al posto dell’8 e del 9, poi il 10 e ★. Sotto ogni risposta, ↑ #4 · 10:42 indica il messaggio a cui risponde e quando è stato inviato" src="docs/screenshots/it/hero-light.png">
</picture>

<table>
<tr>
<td width="50%">

<img width="400" alt="La striscia dopo un salto, con il quadrato ↩ in cima" src="docs/screenshots/it/jump.png">

**Salta e torna indietro**<br>
Fai clic su un quadrato per andare a quel messaggio; ↩ ti riporta dov’eri.

</td>
<td width="50%">

<img width="400" alt="La scheda di anteprima del messaggio 7: la domanda e l’inizio della risposta dell’assistente" src="docs/screenshots/it/preview.png">

**Anteprima**<br>
Il tuo messaggio e l’inizio della risposta, senza perdere il segno.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="Il filtro ★ attivo: nella striscia restano solo i quadrati contrassegnati 5, 7 e 8" src="docs/screenshots/it/marks.png">

**Contrassegni e ★**<br>
Cinque colori per contrassegnare un messaggio. ★ mostra solo quelli contrassegnati.

</td>
<td width="50%">

<img width="400" alt="Sotto due risposte, ↑ #1 · 10:42 e ↑ #2 · 10:42" src="docs/screenshots/it/time.png">

**Numero e ora**<br>
Sotto ogni risposta: a quale messaggio risponde e quando l’hai inviato.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="Il menu del quadrato 7: Messaggio #7, Contrassegna, Rimuovi contrassegno e Usa di nuovo" src="docs/screenshots/it/reuse.png">

**Usa di nuovo**<br>
Il tuo messaggio torna nella casella in cui scrivi. Non viene inviato nulla.

</td>
<td width="50%">

<img width="400" alt="Una linea continua dopo il quadrato 2 per una compattazione e una punteggiata dopo il 3, dove inizia oggi" src="docs/screenshots/it/days.png">

**Giorni e compattazioni**<br>
Una linea punteggiata per un nuovo giorno, una continua per una compattazione.

</td>
</tr>
</table>

## Installazione · v0.5.0

**Hai già Waypoints?** Prima rimuovilo: `opencode plugin remove opencode-waypoints` se viene da npm, il comando che hai usato con `remove` al posto di `add` se viene da un tag GitHub, oppure togli il suo percorso da `opencode.json(c)` se è una copia locale. Poi:

```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.5.0
```

Attivalo quando OpenCode Desktop te lo chiede; il plugin non richiede permessi aggiuntivi. **npm:** in arrivo (l’ultima versione su npm è ancora la 0.4.0).

<details>
<summary><strong>Cartella locale, ZIP o a mano</strong></summary>

1. Estrai lo [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.5.0.zip) in una cartella permanente o clona il repository. Il plugin compilato è incluso; non serve installare nulla con npm.

   ```sh
   git clone --branch v0.5.0 https://github.com/itsfinidi/opencode-waypoints.git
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

3. Riavvia OpenCode Desktop se la striscia non compare e attiva il plugin quando te lo chiede. Una seconda cartella con gli stessi file è stata caricata senza una nuova richiesta; se i file cambiano, OpenCode Desktop può chiederlo di nuovo. Per aggiornare, sostituisci il vecchio percorso invece di caricare due copie. L’ID del plugin è `opencode-waypoints`.

</details>

<details>
<summary><a name="desktop-2-5-1"></a><strong>OpenCode Desktop 2.5.1</strong></summary>

OpenCode Desktop 2.6 non carica più Waypoints 0.2.1 né le versioni precedenti, e Waypoints 0.5 non si carica in OpenCode Desktop 2.5.1. In quella versione, rimuovi ogni altra voce di Waypoints, fissa la versione 0.2.1 con **uno** di questi comandi e non aggiornare quella voce:

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

</details>

<details>
<summary><strong>Aggiornare o disinstallare</strong></summary>

Una sola voce globale aggiunge il plugin a ogni finestra. Per disinstallare, sostituisci `add` con `remove` nel comando che hai usato; per una copia locale, togli il suo percorso da `opencode.json(c)`.

Una voce GitHub resta sul suo tag. Per passarla a una versione più recente, rimuovila e aggiungi il nuovo tag.

Una voce npm resta sulla versione installata finché non la aggiorni. La versione 0.5.0 non è ancora su npm: per ora questo comando lascia la 0.4.0, e porterà la voce alla 0.5.0 appena sarà pubblicata su npm.

```sh
opencode plugin update opencode-waypoints
```

Per avere subito la 0.5.0, rimuovi la voce npm e aggiungi quella di GitHub:

```sh
opencode plugin remove opencode-waypoints
opencode plugin add github:itsfinidi/opencode-waypoints#v0.5.0
```

Se passi da una copia locale, rimuovi prima il suo percorso da `opencode.json(c)`. Dopo un aggiornamento, OpenCode Desktop può chiedere di nuovo se attivare il plugin; la finestra di dialogo elenca solo l’interfaccia e l’accesso in sola lettura che ha qualsiasi plugin.

</details>

## Uso

- **Fai clic** su un quadrato per saltare al suo messaggio.
- **↩** ti riporta indietro.
- **Tieni il puntatore** su un quadrato per vederne l’anteprima.
- **Fai clic con il tasto destro** su un quadrato o su uno dei tuoi messaggi per contrassegnarlo o usarlo di nuovo.
- **La palette dei comandi** elenca i quattro comandi di Waypoints.

<details>
<summary><strong>Guida completa: striscia, numeri, contrassegni, Usa di nuovo, compattazione, giorni</strong></summary>

#### La striscia

Apri una sessione in cui hai inviato almeno due messaggi. La striscia è una colonna stretta sul bordo destro della finestra, con il messaggio più vecchio in alto. Ha una colonna tutta sua, quindi non copre mai la conversazione, il pannello laterale né le impostazioni. Il quadrato del messaggio che stai leggendo è evidenziato; i quadrati colorati sono contrassegni. Una sessione lunga viene tagliata come i numeri di pagina di una tabella: la striscia mostra il primo messaggio, l’ultimo e quelli intorno a quello che stai leggendo, con **…** al posto degli altri. Fai clic su un **…** per vedere i messaggi che nasconde; la rotellina del mouse non sposta la striscia. La striscia torna a seguire la tua lettura quando scorri la conversazione. Un **…** mostra ciò che nasconde: i suoi puntini prendono i colori dei contrassegni, una linea continua indica una compattazione e una punteggiata un nuovo giorno. Tieni il puntatore sopra per vedere quanti messaggi contrassegnati e compattazioni contiene e, in una sessione di più giorni, le date che copre.

- **Saltare:** fai clic su un quadrato. La conversazione va a quel messaggio, anche quando si trova molto indietro, in una parte della cronologia non ancora caricata. Il quadrato lampeggia mentre Waypoints cerca il messaggio; se non riesce a raggiungerlo in pochi secondi, un breve avviso lo segnala.
- **Tornare indietro:** dopo un salto, in cima alla striscia compare un quadrato **↩**. Ti riporta all’inizio del messaggio che stavi leggendo, non al punto esatto dello schermo. Ricorda gli ultimi 20 salti di ogni sessione finché non chiudi la finestra.
- **Anteprima:** tieni il puntatore su un quadrato per vedere il numero, l’ora, l’inizio del tuo messaggio e il numero di allegati. La scheda mostra anche l’inizio della risposta se OpenCode l’ha caricata o se Waypoints conserva ancora l’estratto in memoria. Per i messaggi più vecchi potresti dover prima saltare al messaggio.
- **Tastiera:** esegui **Waypoints: vai alla striscia** dalla palette dei comandi. Poi usa i tasti freccia, **Home** e **Fine** per spostarti tra i quadrati e **Invio** per saltare. Waypoints disegna un proprio contorno intorno al quadrato selezionato con la tastiera.

#### Numeri e ora

Il numero è la posizione del messaggio tra i tuoi in quella sessione, a partire da 1. Non cambia quando si carica la cronologia più vecchia né quando il contesto viene compattato. Se annulli dei messaggi e invii qualcos’altro, i messaggi annullati vengono eliminati e i loro numeri vengono riutilizzati.

Sotto ogni risposta, **↑ #7 · 16:37** dice a quale dei tuoi messaggi risponde e a che ora l’hai inviato, secondo l’orologio di questo computer; se è di un altro giorno mostra anche la data, se è di un altro anno anche l’anno. Fai clic con il tasto destro su uno dei tuoi messaggi e il suo menu ne mostra il numero, **Messaggio #7**. Un messaggio con soli allegati conta. Uno ancora in coda no: appare come un quadrato attenuato senza numero finché non viene consegnato.

#### Contrassegni

Fai clic con il tasto destro su un quadrato e scegli uno dei cinque colori in **Contrassegna**. Nella conversazione, fai clic con il tasto destro su uno dei tuoi messaggi e scegli una voce come **Contrassegna in rosso**. Il quadrato prende quel colore. Scegli **Rimuovi contrassegno** in uno dei due menu per toglierlo. Quando una sessione ha dei contrassegni, un quadrato **★** in fondo alla striscia mostra solo i messaggi contrassegnati; fai di nuovo clic per vederli tutti.

I contrassegni sono conservati per ogni sessione e seguono il messaggio, non il suo numero. OpenCode Desktop li salva su questo computer per tutte le sue finestre, e non vengono copiati in una sessione creata con un fork. I contrassegni fatti con Waypoints 0.2 non passano alle versioni successive.

#### Usa di nuovo

Il menu di un quadrato e quello dei tuoi messaggi nella conversazione hanno anche **Usa di nuovo**. Mette il testo di quel messaggio nella casella in cui scrivi, nel punto del cursore, e ci sposta il focus della tastiera, così puoi modificarlo prima di inviarlo. Se quello che avevi scritto non finisce con uno spazio o un a capo, prima del testo viene aggiunto un a capo. Waypoints non invia mai nulla e non sostituisce né cancella mai quello che avevi scritto. Gli allegati non vengono copiati; per un messaggio che ne aveva, la voce diventa **Usa di nuovo (senza allegati)**. Per un comando ottieni quello che avevi digitato. Se il messaggio non si può leggere, un breve avviso lo segnala.

Funziona solo nella sessione che stai guardando: nel menu di un quadrato la voce è disattivata quando non si può usare. Un messaggio con soli allegati non ha testo da usare di nuovo: nel suo menu nella conversazione la voce non c’è, e nel menu del suo quadrato è disattivata. Con le impostazioni aperte, la voce nel menu di un quadrato non fa nulla; chiudi prima le impostazioni.

#### Compattazione

Una breve linea tra due quadrati indica dove il contesto è stato compattato. Tieni il puntatore sulla linea per vedere se la compattazione è stata automatica o manuale, e quando. Mentre una compattazione è in corso, la sua linea è attenuata. La compattazione non cambia mai un numero.

#### Giorni

Una linea punteggiata tra due quadrati indica dove inizia un nuovo giorno, secondo l’orologio di questo computer. Tieni il puntatore sulla linea per vedere il giorno. Una sessione che sta in un solo giorno non ne ha nessuna.

</details>

<details>
<summary><strong>Impostazioni e comandi</strong></summary>

Apri **Impostazioni › Waypoints**: **Ctrl+,** apre le impostazioni su Linux (in OpenCode Desktop 2.6.1 anche l’ingranaggio nella barra superiore della finestra), e **Waypoints** è una pagina della loro colonna sinistra. Ha due interruttori:

- **Mostra la striscia dei messaggi**
- **Mostra il numero su ogni messaggio** attiva e disattiva **↑ #7 · 16:37** sotto le risposte.

Nella palette dei comandi (**Ctrl+K** su Linux):

- **Waypoints: mostra o nascondi la striscia**
- **Waypoints: torna indietro**
- **Waypoints: vai alla striscia** sposta il focus della tastiera sulla striscia.
- **Waypoints: diagnostica** mostra quali parti dell’app il plugin ha trovato. Includi il suo testo in una segnalazione di bug.

Nessun comando ha una scorciatoia. Assegnane una in **Impostazioni › Scorciatoie**.

</details>

<details>
<summary><strong>Cosa non fa Waypoints</strong></summary>

- Non modifica mai una sessione. Non invia, non annulla, non crea fork e non elimina nulla. **Usa di nuovo** si limita a mettere il testo nella casella in cui scrivi; inviarlo spetta a te.
- Non effettua richieste di rete proprie. Legge i messaggi dal server OpenCode a cui appartiene la sessione e nient’altro.
- Non mostra né la striscia né i numeri nelle sessioni dei subagenti, né la striscia nelle sessioni con meno di due messaggi tuoi.
- Non funziona nel terminale.

</details>

<details>
<summary><strong>Compatibilità, limiti e cosa è stato verificato</strong></summary>

Verificato su Linux con un profilo usa e getta e sessioni di esempio a cui rispondeva un modello finto: un plugin di supporto e l’interfaccia di ispezione dell’app stessa hanno eseguito una serie di controlli dentro l’app reale, prima con OpenCode Desktop 2.6.1 e poi di nuovo con la 2.6.4 e la 2.6.6; i controlli di questa versione sono stati eseguiti con la 2.6.6. Coprono la striscia accanto al pannello laterale e alle impostazioni, il salto a messaggi caricati e non caricati, il salto ripetuto due volte allo stesso messaggio, il ritorno indietro, la tastiera, i contrassegni da entrambi i menu e dopo un riavvio, il filtro **★**, **↑ #7** sotto le risposte con l’ora del messaggio a cui rispondono (oggi, e la data in un altro giorno, in inglese e in spagnolo), **Usa di nuovo** da entrambi i menu (quello che avevi scritto resta, il testo va su una riga a sé, non viene inviato nulla, e la voce per un messaggio con un allegato), **Usa di nuovo** con le impostazioni aperte, la compattazione, l’annullamento seguito da un nuovo invio, i messaggi in coda, un messaggio con un solo allegato, le sessioni dei subagenti, due giorni in una sessione, il cambio rapido di sessione, entrambi gli interruttori, i quattro comandi, tutti presenti nella palette dei comandi e uno scelto da lì, i temi chiaro e scuro, lo scorrimento fluido in sessioni di 230 e 3000 messaggi, l’installazione del pacchetto da un registro npm locale usa e getta con la sua finestra di consenso e il caricamento di una cartella locale indicata in `opencode.json`, aggiunta a mano e con il programma di installazione. Dalla riga di comando sono stati provati anche `opencode plugin update` e `opencode plugin remove` con quel registro. I gesti erano simulati, non la mano di una persona. Per tutto il resto, test automatici simulano l’app.

Non verificato: l’uso quotidiano in un profilo reale, le sessioni a cui risponde un modello reale, Windows, macOS, più server, le lingue scritte da destra a sinistra, le sessioni create con un fork, l’installazione da GitHub, l’app che esegue una copia aggiornata, e temi diversi dal chiaro e dallo scuro dell’app. Su Windows e macOS vengono eseguiti solo i test automatici.

L’interfaccia dei plugin di OpenCode Desktop è ancora sperimentale, e Waypoints legge i messaggi tramite l’API del server stesso, che non ne fa parte. Dopo un aggiornamento di OpenCode una parte può smettere di funzionare: quella parte si nasconde, il resto continua a funzionare e **Waypoints: diagnostica** dice quale. L’interfaccia del plugin è in inglese, spagnolo, francese, tedesco, italiano, portoghese (Brasile), cinese semplificato, giapponese e coreano, e segue la lingua dell’app. Le guide in lingue diverse dall’inglese, compresa questa, sono state tradotte senza la revisione di un madrelingua; le correzioni sono benvenute.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

</details>

## Progetto

[Cronologia delle modifiche](CHANGELOG.md) · [Release](https://github.com/itsfinidi/opencode-waypoints/releases) · [Segnalazioni](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussioni](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Come contribuire](CONTRIBUTING.md) · [Sicurezza](SECURITY.md) · [Licenza MIT](LICENSE)

[![Contributori](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

<details>
<summary><strong>Attività</strong></summary>

[Commit](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

</details>

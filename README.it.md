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
> **Waypoints 0.10 richiede OpenCode Desktop 2.6.1 o successivo, e OpenCode 2.6.6 o successivo nel terminale.** Con OpenCode Desktop 2.5.1, [resta su Waypoints 0.2.1](#desktop-2-5-1).

Un plugin non ufficiale per OpenCode Desktop, e anche per OpenCode nel terminale: un quadrato numerato per ogni messaggio che hai inviato, così la domanda di un’ora fa è a un clic di distanza. Si limita a leggere la sessione: non invia, non annulla e non elimina mai nulla.

<img width="100%" src=".github/assets/waypoints.gif" alt="Vai al messaggio 4, torna al punto in cui stavi leggendo, guarda l’anteprima del messaggio 7 e mostra solo i messaggi contrassegnati.">

<details>
<summary>Mostra una schermata in italiano</summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/it/hero-dark.png">
  <img width="100%" alt="Una sessione di esempio in OpenCode Desktop con la striscia di quadrati numerati al centro dell’intestazione della sessione: ↩ davanti, i quadrati 5 e 7 contrassegnati in verde e in viola, una breve linea dopo il 5 dove il contesto è stato compattato, i puntini di sospensione al posto dell’8 e del 9, poi il 10 e, alla fine, ★. Sotto ogni risposta, ↑ #4 · 10:42 indica il messaggio a cui risponde e quando è stato inviato" src="docs/screenshots/it/hero-light.png">
</picture>

</details>

<table>
<tr>
<td width="50%">

<img width="400" alt="La striscia dopo un salto, con ↩ davanti al primo quadrato" src="docs/screenshots/it/jump.png">

**Salta e torna indietro**<br>
Fai clic su un quadrato per andare a quel messaggio; ↩ ti riporta dov’eri.

</td>
<td width="50%">

<img width="400" alt="La scheda di anteprima del messaggio 7: il nome del suo contrassegno, la domanda e l’inizio della risposta dell’assistente" src="docs/screenshots/it/preview.png">

**Anteprima**<br>
Il tuo messaggio e l’inizio della risposta, senza perdere il segno.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="Il filtro ★ attivo: nella striscia restano solo i quadrati contrassegnati 5, 7 e 8" src="docs/screenshots/it/marks.png">

**Contrassegni e ★**<br>
Cinque colori per contrassegnare un messaggio e, se vuoi, un nome. ★ mostra solo quelli contrassegnati.

</td>
<td width="50%">

<img width="400" alt="Sotto una risposta, ↑ #3 · 10:42" src="docs/screenshots/it/time.png">

**Numero e ora**<br>
Sotto ogni risposta: a quale messaggio risponde e quando l’hai inviato.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="Il menu del quadrato 7: Messaggio #7, Contrassegna, Dai un nome…, Rimuovi contrassegno e Usa di nuovo" src="docs/screenshots/it/reuse.png">

**Usa di nuovo**<br>
Il tuo messaggio torna nella casella in cui scrivi. Non viene inviato nulla.

</td>
<td width="50%">

<img width="400" alt="Una breve linea dopo il quadrato 2 per una compattazione e due punti dopo il 3, dove inizia oggi" src="docs/screenshots/it/days.png">

**Giorni e compattazioni**<br>
Due punti per un nuovo giorno, una breve linea per una compattazione.

</td>
</tr>
<tr>
<td colspan="2">

<img width="400" alt="Il menu della lineetta dopo il quadrato 5, dove il contesto è stato compattato: Ricorda ciò che è contrassegnato (1)" src="docs/screenshots/it/remember.png">

**Ricordare ciò che è contrassegnato**<br>
Dopo una compattazione, i tuoi messaggi contrassegnati tornano nella casella in cui scrivi. Non viene inviato nulla.

</td>
</tr>
</table>

## Installazione · v0.10.1

**Hai già Waypoints?** Se viene da npm, basta eseguire `opencode plugin update opencode-waypoints`. Se viene da un tag GitHub o da una copia locale, prima rimuovilo: il comando che hai usato con `remove` al posto di `add`, oppure il suo percorso in `opencode.json(c)`.

```sh
opencode plugin add opencode-waypoints
```

Attivalo quando OpenCode Desktop te lo chiede; il plugin non richiede permessi aggiuntivi. Oppure, per fissare questa versione:

```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.10.1
```

<details>
<summary><strong>Cartella locale, ZIP o a mano</strong></summary>

1. Estrai lo [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.10.1.zip) in una cartella permanente o clona il repository. Il plugin compilato è incluso; non serve installare nulla con npm.

   ```sh
   git clone --branch v0.10.1 https://github.com/itsfinidi/opencode-waypoints.git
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

OpenCode Desktop 2.6 non carica più Waypoints 0.2.1 né le versioni precedenti, e Waypoints 0.10 non si carica in OpenCode Desktop 2.5.1. In quella versione, rimuovi ogni altra voce di Waypoints, fissa la versione 0.2.1 con **uno** di questi comandi e non aggiornare quella voce:

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

</details>

<details>
<summary><strong>Aggiornare o disinstallare</strong></summary>

Una sola voce globale aggiunge il plugin a ogni finestra. Per disinstallare, sostituisci `add` con `remove` nel comando che hai usato; per una copia locale, togli il suo percorso da `opencode.json(c)`.

Una voce GitHub resta sul suo tag. Per passarla a una versione più recente, rimuovila e aggiungi il nuovo tag.

Una voce npm resta sulla versione installata finché non la aggiorni:

```sh
opencode plugin update opencode-waypoints
```

Se passi da una copia locale, rimuovi prima il suo percorso da `opencode.json(c)`. Dopo un aggiornamento, OpenCode Desktop può chiedere di nuovo se attivare il plugin; la finestra di dialogo elenca solo l’interfaccia e l’accesso in sola lettura che ha qualsiasi plugin.

</details>

## Uso

- **Fai clic** su un quadrato per saltare al suo messaggio.
- **↩** ti riporta indietro.
- **Tieni il puntatore** su un quadrato per vederne l’anteprima.
- **Fai clic con il tasto destro** su un quadrato o su uno dei tuoi messaggi per contrassegnarlo o usarlo di nuovo. Fai clic con il tasto destro su una risposta per contrassegnare il messaggio a cui risponde.
- **La palette dei comandi** elenca i sei comandi di Waypoints.

<details>
<summary><strong>Guida completa: striscia, numeri, contrassegni, Usa di nuovo, ricordare, cercare, compattazione, giorni</strong></summary>

#### La striscia

Apri una sessione in cui hai inviato almeno due messaggi. La striscia è una fila di quadrati al centro dell’intestazione della sessione, con il messaggio più vecchio per primo. Quando lì non ci sta (un titolo lungo, il pannello laterale aperto in una finestra piccola, le schede a sinistra), va accanto ai pulsanti dell’intestazione, se serve con meno quadrati. In una finestra stretta è invece una colonna sul bordo destro della finestra. Il quadrato del messaggio che stai leggendo è evidenziato; i quadrati colorati sono contrassegni. Una sessione lunga viene tagliata come i numeri di pagina di una tabella: la striscia mostra il primo messaggio, l’ultimo e quelli intorno a quello che stai leggendo, con **…** al posto degli altri. Fai clic su un **…** per vedere i messaggi che nasconde; la rotellina del mouse non sposta la striscia, e nemmeno la conversazione finché il puntatore è su un quadrato. La striscia torna a seguire la tua lettura quando scorri la conversazione. I puntini di un **…** prendono i colori dei contrassegni che nasconde. Tieni il puntatore sopra per vedere quanti messaggi contrassegnati e compattazioni contiene e, in una sessione di più giorni, le date che copre.

- **Saltare:** fai clic su un quadrato. La conversazione va a quel messaggio, anche quando si trova molto indietro, in una parte della cronologia non ancora caricata. Il quadrato lampeggia mentre Waypoints cerca il messaggio; se non riesce a raggiungerlo in pochi secondi, un breve avviso lo segnala.
- **Tornare indietro:** dopo un salto, all’inizio della striscia compare **↩**. Ti riporta all’inizio del messaggio che stavi leggendo, non al punto esatto dello schermo. Ricorda gli ultimi 20 salti di ogni sessione finché non chiudi la finestra.
- **Anteprima:** tieni il puntatore su un quadrato per vedere il numero, l’ora, l’inizio del tuo messaggio e il numero di allegati. La scheda mostra anche l’inizio della risposta se OpenCode l’ha caricata o se Waypoints conserva ancora l’estratto in memoria. Per i messaggi più vecchi potresti dover prima saltare al messaggio. Se il suo contrassegno ha un nome, compare per primo.
- **Tastiera:** esegui **Waypoints: vai alla striscia** dalla palette dei comandi. Poi usa i tasti freccia, **Home** e **Fine** per spostarti tra i quadrati e **Invio** per saltare. Waypoints disegna un proprio contorno intorno al quadrato selezionato con la tastiera.

#### Numeri e ora

Il numero è la posizione del messaggio tra i tuoi in quella sessione, a partire da 1. Non cambia quando si carica la cronologia più vecchia né quando il contesto viene compattato. Se annulli dei messaggi e invii qualcos’altro, i messaggi annullati vengono eliminati e i loro numeri vengono riutilizzati.

Sotto ogni risposta, **↑ #7 · 16:37** dice a quale dei tuoi messaggi risponde e a che ora l’hai inviato, secondo l’orologio di questo computer; se è di un altro giorno mostra anche la data, se è di un altro anno anche l’anno. Fai clic con il tasto destro su uno dei tuoi messaggi e il suo menu ne mostra il numero, **Messaggio #7**. Un messaggio con soli allegati conta. Uno ancora in coda no: appare come un quadrato attenuato senza numero finché non viene consegnato.

#### Contrassegni

Fai clic con il tasto destro su un quadrato e scegli uno dei cinque colori in **Contrassegna**. Nella conversazione, fai clic con il tasto destro su uno dei tuoi messaggi e scegli una voce come **Contrassegna in rosso**. Il quadrato prende quel colore. Scegli **Rimuovi contrassegno** in uno dei due menu per toglierlo. Quando una sessione ha dei contrassegni, **★**, alla fine della striscia, mostra solo i messaggi contrassegnati; fai di nuovo clic per vederli tutti. Uno screen reader riceve anche il colore: **Messaggio 7, contrassegnato in rosso**.

Fai clic con il tasto destro su una risposta per contrassegnare il messaggio a cui risponde: è lo stesso contrassegno, sullo stesso quadrato. Le voci compaiono quando OpenCode ha caricato entrambi. Per annotare a che cosa serve un contrassegno, fai clic con il tasto destro sul suo quadrato e scegli **Dai un nome…**: fino a 60 caratteri, come «Decisione: usare la cache». Il nome compare per primo nella scheda di anteprima, e uno screen reader lo riceve dopo il colore. **Cambia nome…** lo modifica, e salvarlo vuoto lo toglie. Un nuovo colore mantiene il nome; **Rimuovi contrassegno** elimina entrambi. I nomi sono salvati con i contrassegni, su questo computer.

I contrassegni sono conservati per ogni sessione e seguono il messaggio, non il suo numero. OpenCode Desktop li salva su questo computer per tutte le sue finestre, e non vengono copiati in una sessione creata con un fork. I contrassegni fatti con Waypoints 0.2 non passano alle versioni successive.

#### Usa di nuovo

Il menu di un quadrato e quello dei tuoi messaggi nella conversazione hanno anche **Usa di nuovo**. Mette il testo di quel messaggio nella casella in cui scrivi, nel punto del cursore, e ci sposta il focus della tastiera, così puoi modificarlo prima di inviarlo. Se quello che avevi scritto non finisce con uno spazio o un a capo, prima del testo viene aggiunto un a capo. Waypoints non invia mai nulla e non sostituisce né cancella mai quello che avevi scritto. Gli allegati non vengono copiati; per un messaggio che ne aveva, la voce diventa **Usa di nuovo (senza allegati)**. Per un comando ottieni quello che avevi digitato. Se il messaggio non si può leggere, un breve avviso lo segnala.

Funziona solo nella sessione che stai guardando: nel menu di un quadrato la voce è disattivata quando non si può usare. Un messaggio con soli allegati non ha testo da usare di nuovo: nel suo menu nella conversazione la voce non c’è, e nel menu del suo quadrato è disattivata. Con le impostazioni aperte, la striscia nell’intestazione non viene mostrata; dove la striscia è sul bordo della finestra, la voce nel menu di un quadrato non fa nulla finché non chiudi le impostazioni.

#### Ricordare ciò che è contrassegnato

Dopo una compattazione l’agente conserva un riassunto, e ciò che hai deciso potrebbe non esserci. Fai clic destro sulla lineetta dove il contesto è stato compattato e scegli **Ricorda ciò che è contrassegnato (2)**: i messaggi che hai contrassegnato prima vanno nella casella in cui scrivi, dopo una riga che dice “Tieni presenti questi miei messaggi precedenti:”, ognuno con il suo numero, il nome del contrassegno se ne ha uno, e il suo testo. Il numero tra parentesi dice quanti sono. Puoi modificare il testo prima di inviarlo: Waypoints non invia mai nulla e non sostituisce né cancella ciò che avevi scritto. La voce c’è solo quando qualcosa è contrassegnato prima di quella lineetta. **Waypoints: ricorda ciò che è contrassegnato**, nella palette dei comandi, prende tutti i messaggi contrassegnati della sessione.

Gli allegati non vengono copiati, e un messaggio con soli allegati entra con il nome del suo contrassegno. Entrano al massimo gli ultimi 20 messaggi contrassegnati, e fino a 2.000 caratteri di ciascuno; se qualcosa resta fuori, un breve avviso lo dice. Se uno dei messaggi non si può leggere, non ne entra nessuno.

#### Cercare un messaggio

Esegui **Waypoints: cerca un messaggio…** dalla palette dei comandi e scrivi una parola o un numero: l’elenco lascia solo i messaggi che lo contengono. Scegline uno per saltarci. Waypoints cerca nel nome del contrassegno e nei primi 280 caratteri di ogni messaggio, non nelle risposte.

#### Compattazione

Una breve linea tra due quadrati indica dove il contesto è stato compattato. Tieni il puntatore sulla linea per vedere se la compattazione è stata automatica o manuale, e quando. Mentre una compattazione è in corso, la sua linea è attenuata. La compattazione non cambia mai un numero.

#### Giorni

Due punti tra due quadrati (una linea punteggiata in una finestra stretta) indicano dove inizia un nuovo giorno, secondo l’orologio di questo computer. Tieni il puntatore lì sopra per vedere il giorno. Una sessione che sta in un solo giorno non ne ha nessuna.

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
- **Waypoints: cerca un messaggio…** apre un elenco dei tuoi messaggi in cui cercare e saltare.
- **Waypoints: ricorda ciò che è contrassegnato** mette i tuoi messaggi contrassegnati nella casella in cui scrivi.
- **Waypoints: diagnostica** mostra quali parti dell’app il plugin ha trovato. Includi il suo testo in una segnalazione di bug.

Nessun comando ha una scorciatoia. Assegnane una in **Impostazioni › Scorciatoie**.

</details>

<details>
<summary><strong>Cosa non fa Waypoints</strong></summary>

- Non modifica mai una sessione. Non invia, non annulla, non crea fork e non elimina nulla. **Usa di nuovo** e **Waypoints: ricorda ciò che è contrassegnato** si limitano a mettere il testo nella casella in cui scrivi; inviarlo spetta a te.
- Non effettua richieste di rete proprie. Legge i messaggi dal server OpenCode a cui appartiene la sessione e nient’altro.
- Non mostra né la striscia né i numeri nelle sessioni dei subagenti, né la striscia nelle sessioni con meno di due messaggi tuoi.
- Nel terminale non ha anteprima, né nomi per i contrassegni, né **Usa di nuovo**, né modo di ricordare ciò che è contrassegnato, né numero e ora sotto le risposte.

</details>

<details>
<summary><strong>Compatibilità, limiti e cosa è stato verificato</strong></summary>

Verificato su Linux con un profilo usa e getta e sessioni di esempio a cui rispondeva un modello finto: un plugin di supporto e l’interfaccia di ispezione dell’app stessa hanno eseguito una serie di controlli dentro l’app reale, prima con OpenCode Desktop 2.6.1 e poi di nuovo con la 2.6.4, la 2.6.6, la 2.6.7 e la 2.7.0; i controlli di questa versione sono stati eseguiti con la 2.7.0, e quelli sulla posizione della striscia anche con la 2.6.1 e la 2.6.7. Coprono la striscia nell’intestazione della sessione (con un titolo lungo, con il pannello laterale aperto, con le schede a sinistra, con una bozza lunga, mentre l’agente chiede qualcosa e in una finestra che diventa stretta e poi di nuovo larga), le impostazioni senza nulla sopra, il salto a messaggi caricati e non caricati, il salto ripetuto due volte allo stesso messaggio, il ritorno indietro, la tastiera, i contrassegni da entrambi i menu e dopo un riavvio, il contrassegno da una risposta, il nome di un contrassegno (scritto, incollato, cambiato, tolto e dopo un riavvio), il filtro **★**, **↑ #7** sotto le risposte con l’ora del messaggio a cui rispondono (oggi, e la data in un altro giorno, in inglese e in spagnolo), **Usa di nuovo** da entrambi i menu (quello che avevi scritto resta, il testo va su una riga a sé, non viene inviato nulla, e la voce per un messaggio con un allegato), **Usa di nuovo** con le impostazioni aperte, ricordare ciò che è contrassegnato dalla lineetta della compattazione e dalla palette dei comandi (ciò che avevi scritto resta, non viene inviato nulla), la ricerca di un messaggio in una sessione da 230, la compattazione, l’annullamento seguito da un nuovo invio, i messaggi in coda, un messaggio con un solo allegato, le sessioni dei subagenti, due giorni in una sessione, il cambio rapido di sessione, entrambi gli interruttori, i sei comandi, tutti presenti nella palette dei comandi e uno scelto da lì, i temi chiaro e scuro, lo scorrimento fluido in sessioni di 230 e 3000 messaggi, l’installazione del pacchetto da un registro npm locale usa e getta con la sua finestra di consenso e il caricamento di una cartella locale indicata in `opencode.json`, aggiunta a mano e con il programma di installazione. Dalla riga di comando sono stati provati anche `opencode plugin update` e `opencode plugin remove` con quel registro. La versione 0.6.0 è stata installata anche da npm e dal suo tag GitHub in un profilo usa e getta, verificando la finestra di consenso e la striscia. I gesti erano simulati, non la mano di una persona. Per tutto il resto, test automatici simulano l’app.

Non verificato: l’uso quotidiano in un profilo reale, le sessioni a cui risponde un modello reale, Windows, macOS, più server, le lingue scritte da destra a sinistra, uno screen reader, le sessioni create con un fork, l’app che esegue una copia aggiornata, e temi diversi dal chiaro e dallo scuro dell’app. Su Windows e macOS vengono eseguiti solo i test automatici.

L’interfaccia dei plugin di OpenCode Desktop è ancora sperimentale, e Waypoints legge i messaggi tramite l’API del server stesso, che non ne fa parte. Dopo un aggiornamento di OpenCode una parte può smettere di funzionare: quella parte si nasconde, il resto continua a funzionare e **Waypoints: diagnostica** dice quale. L’interfaccia del plugin è in inglese, spagnolo, francese, tedesco, italiano, portoghese (Brasile), cinese semplificato, giapponese e coreano, e segue la lingua dell’app. Le guide in lingue diverse dall’inglese, compresa questa, sono state tradotte senza la revisione di un madrelingua; le correzioni sono benvenute.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

</details>

## Nel terminale

Nel terminale di OpenCode (OpenCode 2.6.6 o successivo), Waypoints mostra gli stessi numeri come una griglia nella barra laterale. Basta l’installazione descritta sopra.

<img width="100%" alt="Una sessione di esempio nel terminale di OpenCode. Nella barra laterale a destra, sotto Context, la griglia di Waypoints: da 1 a 3 sotto ieri e da 4 a 10 sotto oggi, con il 5 su sfondo verde, il 7 su sfondo viola e una barra sottile dopo il 5, dove il contesto è stato compattato" src="docs/screenshots/it/terminal.png">

- **Fai clic** su un numero, o scrivi `/wp 7`, per saltare al messaggio 7.
- **Fai clic con il tasto destro** su un numero, o scrivi `/wp-mark 7`, per contrassegnarlo.
- **★** mostra solo i numeri contrassegnati; **↩** ti riporta indietro.

<details>
<summary><strong>Il terminale: installazione, uso e limiti</strong></summary>

#### Installazione

Ognuno dei modi descritti sopra mette Waypoints in `opencode.json`, e da lì lo caricano OpenCode Desktop e ogni terminale collegato a quel server OpenCode. Per averlo solo nel terminale, metti invece il percorso di una copia locale (vedi **Cartella locale, ZIP o a mano**) nell’elenco `plugins` di `~/.config/opencode/cli.json`:

```json
{
  "plugins": ["/home/alex/tools/opencode-waypoints"]
}
```

#### Uso

La griglia è nella barra laterale, sotto **Context**, con il messaggio più vecchio per primo e gli stessi numeri che mostra OpenCode Desktop. La sua intestazione dice **Waypoints · 230** appena è noto l’elenco completo dei messaggi della sessione. Un numero contrassegnato ha come sfondo il colore del suo contrassegno. In una sessione di più giorni, il nome di ogni giorno sta sopra i suoi numeri. Una barra sottile tra due numeri indica dove il contesto è stato compattato: tieni il puntatore sopra per vedere se la compattazione è stata automatica o manuale, e quando. Un messaggio con soli allegati è grigio; uno in attesa in coda è un punto grigio, senza numero. Quando i numeri non ci stanno tutti, la griglia li mostra a pagine, sempre con il primo e l’ultimo messaggio: fai clic su **‹** per i messaggi precedenti e su **›** per i successivi. Tieni il puntatore su una freccia per vedere quali mostra. Le sessioni dei subagenti non hanno la griglia.

- **Saltare:** fai clic su un numero o digita `/wp 7` nella casella in cui scrivi. Puoi anche digitare parole, come `/wp cache`: Waypoints va al messaggio che le ha all’inizio, o li elenca se sono più di uno.
- **Contrassegnare:** fai clic con il tasto destro su un numero o scrivi `/wp-mark 7`. Una finestra mostra l’ora e l’inizio del messaggio, i cinque colori e **Rimuovi contrassegno**.
- **★** nell’intestazione mostra solo i numeri contrassegnati; fai di nuovo clic per vederli tutti.
- **↩** nell’intestazione ti riporta al numero a cui eri saltato prima, o alla fine della conversazione dopo il primo salto.
- **Ctrl+P** elenca i comandi del terminale: **Waypoints: vai al messaggio…** e **Waypoints: contrassegna un messaggio…** chiedono il numero, e il primo accetta anche parole; **Waypoints: torna indietro**, **Waypoints: mostra o nascondi la griglia** e **Waypoints: diagnostica** non chiedono nulla.

I testi seguono la lingua impostata dal tuo sistema (`LC_ALL`, `LC_MESSAGES` o `LANG`). Le parole proprie del terminale, come **Jump to message**, sono in inglese.

#### Limiti

- Con 120 colonne o meno, il terminale nasconde la barra laterale, e con essa la griglia. Premi **Ctrl+X**, poi **B**, per mostrarla. Il terminale salva questa scelta nel suo `cli.json` e la mantiene in tutte le sessioni, anche in una finestra più larga: premi gli stessi tasti per cambiarla. `/wp 7` e `/wp-mark 7` funzionano anche con la barra laterale nascosta.
- Non si può andare a un messaggio con soli allegati: un clic sul suo numero apre invece la finestra **Jump to message** del terminale, con un breve avviso. Waypoints fa lo stesso ogni volta che non può essere sicuro di arrivare al messaggio giusto.
- **↩** conosce solo i salti fatti con Waypoints, non gli scorrimenti fatti a mano.
- I contrassegni messi nel terminale restano sul computer dove gira, separati da quelli di OpenCode Desktop: un numero contrassegnato nell’uno non lo è nell’altro.
- Mancano l’anteprima, i nomi dei contrassegni, **Usa di nuovo**, il modo di ricordare ciò che è contrassegnato, il numero e l’ora sotto le risposte e l’evidenziazione del messaggio che stai leggendo.
- Nel terminale serve OpenCode 2.6.6 o successivo.
- Con Waypoints in `opencode.json` lo carica anche il terminale, senza chiedere prima, anche quando un aggiornamento porta la parte per il terminale: il terminale non ha una finestra di consenso per i plugin. **Waypoints: mostra o nascondi la griglia** nasconde la griglia.

Verificato nel terminale di OpenCode 2.7.0 su Linux, eseguito in modalità headless in un profilo usa e getta, con sessioni di esempio a cui rispondeva un modello finto: la griglia in sessioni di 2, 30 e 230 messaggi, clic e `/wp` vicino all’inizio, a metà e alla fine, il primo salto in un terminale appena aperto, in una sessione con risposte in markdown e un riepilogo di compattazione, la palette dei comandi aperta subito dopo un salto (resta aperta), un salto scelto dalla palette dei comandi, un messaggio con un solo allegato, contrassegni messi con il tasto destro e con `/wp-mark` che restano dopo un riavvio, **★**, **↩**, la barra di compattazione e il suo testo, i nomi dei giorni, le frecce e il loro testo, un terminale stretto e uno basso, una sessione di subagente, messaggi in coda, Waypoints in `opencode.json`, in `cli.json` e installato da un registro npm locale usa e getta, una copia locale (ZIP o repository clonato) in ciascuno dei due file, i testi in spagnolo, `/wp` con parole (un messaggio, più d’uno, nessuno), e che nessuna sessione venga modificata. La versione 0.6.0 è stata installata anche da npm e dal suo tag GitHub, verificando la griglia, i salti con un clic e **Waypoints: diagnostica**, più `opencode plugin remove` per npm. Clic e tasti sono stati simulati. Non verificato: Windows, macOS, un modello reale, un server su un altro computer e temi diversi da quello predefinito.

</details>

## Progetto

[Cronologia delle modifiche](CHANGELOG.md) · [Release](https://github.com/itsfinidi/opencode-waypoints/releases) · [Segnalazioni](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussioni](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Come contribuire](CONTRIBUTING.md) · [Sicurezza](SECURITY.md) · [Licenza MIT](LICENSE)

[![Contributori](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

<details>
<summary><strong>Attività</strong></summary>

[Commit](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

</details>

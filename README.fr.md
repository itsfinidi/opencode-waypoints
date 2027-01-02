<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Un carré numéroté pour chaque message envoyé. Cliquez dessus pour y revenir.</strong></p>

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
> **Waypoints 0.10 nécessite OpenCode Desktop 2.6.1 ou une version ultérieure, et OpenCode 2.6.6 ou une version ultérieure dans le terminal.** Avec OpenCode Desktop 2.5.1, [restez sur Waypoints 0.2.1](#desktop-2-5-1).

Une extension non officielle pour OpenCode Desktop, et aussi pour OpenCode dans le terminal : un carré numéroté par message envoyé, et la question posée il y a une heure n’est plus qu’à un clic. Waypoints ne fait que lire votre session : il n’envoie, n’annule et ne supprime jamais rien.

<img width="100%" src=".github/assets/waypoints.gif" alt="Accéder au message 4, reprendre la lecture au même endroit, afficher un aperçu du message 7 et filtrer les messages pour ne voir que ceux qui sont marqués.">

<details>
<summary>Voir une capture d’écran en français</summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/fr/hero-dark.png">
  <img width="100%" alt="Une session d’exemple dans OpenCode Desktop avec la bande de carrés numérotés au milieu de l’en-tête de la session : ↩ devant, les carrés 5 et 7 marqués en vert et en violet, un petit trait après le 5 là où le contexte a été compacté, des points de suspension à la place du 8 et du 9, puis le 10 et, à la fin, ★. Sous chaque réponse, ↑ #4 · 10:42 indique le message auquel elle répond et l’heure de son envoi" src="docs/screenshots/fr/hero-light.png">
</picture>

</details>

<table>
<tr>
<td width="50%">

<img width="400" alt="La bande après un saut, avec ↩ devant le premier carré" src="docs/screenshots/fr/jump.png">

**Aller et revenir**<br>
Cliquez sur un carré pour aller à ce message ; ↩ vous ramène.

</td>
<td width="50%">

<img width="400" alt="La carte d’aperçu du message 7 : le nom de sa marque, la question et le début de la réponse de l’assistant" src="docs/screenshots/fr/preview.png">

**Aperçu**<br>
Votre message et le début de la réponse, sans quitter l’endroit où vous lisez.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="Le filtre ★ activé : seuls les carrés marqués 5, 7 et 8 restent dans la bande" src="docs/screenshots/fr/marks.png">

**Marques et ★**<br>
Cinq couleurs pour marquer un message, et un nom si vous voulez. ★ n’affiche que les messages marqués.

</td>
<td width="50%">

<img width="400" alt="Sous une réponse, ↑ #3 · 10:42" src="docs/screenshots/fr/time.png">

**Numéro et heure**<br>
Sous chaque réponse : le message auquel elle répond, et l’heure à laquelle vous l’avez envoyé.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="Le menu du carré 7 : Message #7, Marquer, Donner un nom…, Retirer la marque et Réutiliser" src="docs/screenshots/fr/reuse.png">

**Réutiliser**<br>
Votre message revient dans la zone où vous écrivez. Rien n’est envoyé.

</td>
<td width="50%">

<img width="400" alt="Un petit trait après le carré 2 pour un compactage, et deux points après le 3, là où commence la journée d’aujourd’hui" src="docs/screenshots/fr/days.png">

**Jours et compactages**<br>
Deux points pour un nouveau jour, un petit trait pour un compactage.

</td>
</tr>
<tr>
<td colspan="2">

<img width="400" alt="Le menu du trait après le carré 5, là où le contexte a été compacté : Rappeler ce qui est marqué (1)" src="docs/screenshots/fr/remember.png">

**Rappeler ce qui est marqué**<br>
Après un compactage, vos messages marqués reviennent dans la zone où vous écrivez. Rien n’est envoyé.

</td>
</tr>
</table>

## Installation · v0.10.1

**Vous avez déjà Waypoints ?** S’il vient de npm, lancez plutôt `opencode plugin update opencode-waypoints`. S’il vient d’un tag GitHub ou d’une copie locale, retirez-le d’abord : la commande utilisée avec `remove` au lieu de `add`, ou son chemin dans `opencode.json(c)`.

```sh
opencode plugin add opencode-waypoints
```

Activez-le quand OpenCode Desktop le demande ; il ne requiert aucune autorisation particulière. Ou, pour épingler cette version :

```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.10.1
```

<details>
<summary><strong>Dossier local, ZIP ou à la main</strong></summary>

1. Décompressez le [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.10.1.zip) dans un dossier permanent ou clonez le dépôt. L’extension compilée est incluse ; aucune installation avec npm n’est nécessaire.

   ```sh
   git clone --branch v0.10.1 https://github.com/itsfinidi/opencode-waypoints.git
   ```

2. Dans ce dossier, lancez l’installateur (Node.js 24 ou plus récent). Vérifiez l’aperçu et confirmez.

   ```sh
   node scripts/install.mjs
   ```

   Il conserve vos autres extensions et commentaires, n’ajoute jamais de seconde copie, remplace une autre entrée de Waypoints et enregistre une copie `.waypoints-backup-<date>` à côté du fichier qu’il modifie.

   **À la main, ou sans Node.js :** ajoutez le chemin absolu du dossier contenant `package.json` à `plugins` dans `~/.config/opencode/opencode.json` ou `~/.config/opencode/opencode.jsonc` (`~` désigne votre dossier personnel). Gardez les entrées existantes. Remplacez le chemin de l’exemple par le vôtre.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-waypoints"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-waypoints` | `/Users/alex/tools/opencode-waypoints` | `C:/tools/opencode-waypoints` |

3. Redémarrez OpenCode Desktop si la bande n’apparaît pas, puis activez l’extension quand il le demande. Un second dossier contenant les mêmes fichiers s’est chargé sans nouvelle demande ; si les fichiers changent, OpenCode Desktop peut le redemander. Pour mettre à jour, remplacez l’ancien chemin au lieu de charger deux copies. L’identifiant de l’extension est `opencode-waypoints`.

</details>

<details>
<summary><a name="desktop-2-5-1"></a><strong>OpenCode Desktop 2.5.1</strong></summary>

OpenCode Desktop 2.6 ne charge plus Waypoints 0.2.1 ni les versions précédentes, et Waypoints 0.10 ne se charge pas dans OpenCode Desktop 2.5.1. Dans cette version, retirez toute autre entrée de Waypoints, fixez la version 0.2.1 avec **une seule** de ces commandes et ne mettez pas cette entrée à jour :

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

</details>

<details>
<summary><strong>Mettre à jour ou désinstaller</strong></summary>

Une entrée globale ajoute l’extension à toutes les fenêtres. Pour désinstaller, remplacez `add` par `remove` dans la commande utilisée ; pour une copie locale, retirez son chemin de `opencode.json(c)`.

Une entrée GitHub reste sur son tag. Pour passer à une version plus récente, retirez-la puis ajoutez le nouveau tag.

Une entrée npm reste sur la version installée jusqu’à ce que vous la mettiez à jour :

```sh
opencode plugin update opencode-waypoints
```

Si vous utilisiez une copie locale, retirez d’abord son chemin de `opencode.json(c)`. Après une mise à jour, OpenCode Desktop peut redemander s’il faut activer l’extension ; la fenêtre ne mentionne que l’interface et l’accès en lecture seule dont dispose toute extension.

</details>

## Utilisation

- **Cliquez** sur un carré pour aller à son message.
- **↩** vous ramène en arrière.
- **Laissez le pointeur** sur un carré pour en voir un aperçu.
- **Faites un clic droit** sur un carré ou sur l’un de vos messages pour le marquer ou le réutiliser. Faites un clic droit sur une réponse pour marquer le message auquel elle répond.
- **La palette de commandes** propose les six commandes de Waypoints.

<details>
<summary><strong>Guide complet : bande, numéros, marques, Réutiliser, rappeler, chercher, compactage, jours</strong></summary>

#### La bande

Ouvrez une session où vous avez envoyé au moins deux messages. La bande est une rangée de carrés au milieu de l’en-tête de la session, le message le plus ancien en premier. Quand elle n’y tient pas (un titre long, le panneau latéral ouvert dans une petite fenêtre, les onglets à gauche), elle se place à côté des boutons de l’en-tête, avec moins de carrés si nécessaire. Dans une fenêtre étroite, c’est une colonne sur le bord droit de la fenêtre. Le carré du message que vous lisez est mis en évidence ; les carrés colorés sont des marques. Une longue session est abrégée comme la pagination d’un tableau : la bande montre le premier message, le dernier et ceux qui entourent celui que vous lisez, avec **…** à la place des autres. Cliquez sur un **…** pour voir les messages qu’il cache ; la molette de la souris ne fait pas défiler la bande, ni la conversation tant que le pointeur est sur un carré. La bande suit de nouveau votre lecture quand vous faites défiler la conversation. Les points d’un **…** prennent les couleurs des marques qu’il cache. Laissez le pointeur dessus pour voir combien de messages marqués et de compactages il contient et, dans une session de plusieurs jours, les dates qu’il couvre.

- **Aller à un message :** cliquez sur un carré. La conversation va à ce message, même s’il se trouve loin en arrière, dans une partie de l’historique pas encore chargée. Le carré clignote pendant que Waypoints cherche le message ; s’il ne peut pas l’atteindre en quelques secondes, un bref avis le signale.
- **Revenir en arrière :** après un saut, **↩** apparaît au début de la bande. Il vous ramène au début du message que vous lisiez, pas à l’endroit exact de l’écran. Il retient les 20 derniers sauts de chaque session jusqu’à la fermeture de la fenêtre.
- **Aperçu :** laissez le pointeur sur un carré pour voir le numéro, l’heure, le début de votre message et le nombre de pièces jointes. La carte affiche aussi le début de la réponse si OpenCode l’a chargée ou si Waypoints en garde encore l’extrait en mémoire. Pour les anciens messages, il faudra parfois d’abord vous y rendre. Si sa marque a un nom, il apparaît en premier.
- **Clavier :** lancez **Waypoints: aller à la bande** depuis la palette de commandes. Utilisez ensuite les touches fléchées, **Début** et **Fin** pour passer d’un carré à l’autre et **Entrée** pour aller au message. Waypoints dessine son propre contour autour du carré sélectionné au clavier.

#### Numéros et heure

Le numéro est la position du message parmi les vôtres dans cette session, à partir de 1. Il ne change pas quand un historique plus ancien se charge ni quand le contexte est compacté. Si vous annulez des messages puis envoyez autre chose, les messages annulés sont supprimés et leurs numéros sont réutilisés.

Sous chaque réponse, **↑ #7 · 16:37** indique auquel de vos messages elle répond et à quelle heure vous l’avez envoyé, selon l’horloge de cet ordinateur ; un autre jour, il affiche aussi la date, et une autre année, l’année. Faites un clic droit sur l’un de vos messages : son menu affiche son numéro, **Message #7**. Un message qui ne contient que des pièces jointes compte. Un message encore en file d’attente ne compte pas : il apparaît comme un carré estompé, sans numéro, jusqu’à ce qu’il soit transmis.

#### Marques

Faites un clic droit sur un carré et choisissez l’une des cinq couleurs sous **Marquer**. Dans la conversation, faites un clic droit sur l’un de vos messages et choisissez une option comme **Marquer en rouge**. Le carré prend cette couleur. Choisissez **Retirer la marque** dans l’un ou l’autre menu pour l’effacer. Quand une session a des marques, **★**, à la fin de la bande, n’affiche que les messages marqués ; cliquez de nouveau dessus pour les voir tous. Un lecteur d’écran reçoit aussi la couleur : **Message 7, marqué en rouge**.

Faites un clic droit sur une réponse pour marquer le message auquel elle répond : c’est la même marque, sur le même carré. Les options apparaissent quand OpenCode a chargé les deux. Pour noter à quoi sert une marque, faites un clic droit sur son carré et choisissez **Donner un nom…** : 60 caractères au maximum, comme « Décision : utiliser le cache ». Le nom apparaît en premier dans la carte d’aperçu, et un lecteur d’écran le reçoit après la couleur. **Changer le nom…** le modifie, et l’enregistrer vide le retire. Une nouvelle couleur garde le nom ; **Retirer la marque** efface les deux. Les noms sont enregistrés avec les marques, sur cet ordinateur.

Les marques sont conservées par session et suivent le message, pas son numéro. OpenCode Desktop les enregistre sur cet ordinateur pour toutes ses fenêtres, et elles ne sont pas copiées dans une session créée par bifurcation. Les marques faites avec Waypoints 0.2 ne sont pas reprises dans les versions suivantes.

#### Réutiliser

Le menu d’un carré et celui de vos messages dans la conversation proposent aussi **Réutiliser**. Le texte de ce message est inséré à l’endroit du curseur dans la zone où vous écrivez, qui reçoit le focus : vous pouvez le modifier avant de l’envoyer. Si ce que vous aviez écrit ne se termine pas par une espace ou un saut de ligne, un saut de ligne est inséré avant le texte. Waypoints n’envoie jamais rien et ne remplace ni n’efface jamais ce que vous aviez écrit. Les pièces jointes ne sont pas copiées ; pour un message qui en avait, l’option devient **Réutiliser (sans pièces jointes)**. Pour une commande, vous retrouvez ce que vous aviez tapé. Si le message ne peut pas être lu, un bref avis le signale.

Cela ne fonctionne que dans la session affichée : dans le menu d’un carré, l’option est grisée quand elle n’est pas utilisable. Un message qui ne contient que des pièces jointes n’a pas de texte à réutiliser : son menu dans la conversation n’a pas cette option, et dans le menu de son carré elle est grisée. Quand les paramètres sont ouverts, la bande de l’en-tête n’est pas affichée ; là où la bande est sur le bord de la fenêtre, l’option du menu d’un carré ne fait rien tant que les paramètres sont ouverts.

#### Rappeler ce qui est marqué

Après un compactage, l’agent garde un résumé, et ce que vous avez décidé n’y figure pas forcément. Faites un clic droit sur le trait court où le contexte a été compacté et choisissez **Rappeler ce qui est marqué (2)** : les messages que vous avez marqués avant lui vont dans la zone où vous écrivez, après une ligne qui dit « Garde à l’esprit ces messages que j’ai envoyés plus tôt : », chacun avec son numéro, le nom de sa marque s’il en a un, et son texte. Le nombre entre parenthèses indique combien il y en a. Vous pouvez modifier le texte avant de l’envoyer : Waypoints n’envoie jamais rien et ne remplace ni n’efface ce que vous aviez écrit. L’option n’est là que si quelque chose est marqué avant ce trait. **Waypoints: rappeler ce qui est marqué**, dans la palette de commandes, prend tous les messages marqués de la session.

Les pièces jointes ne sont pas copiées, et un message qui n’a que des pièces jointes est repris par le nom de sa marque. Au plus, les 20 derniers messages marqués sont repris, et jusqu’à 2 000 caractères de chacun ; si quelque chose est omis, un bref avis le dit. Si l’un des messages ne peut pas être lu, aucun n’est repris.

#### Chercher un message

Lancez **Waypoints: chercher un message…** depuis la palette de commandes et saisissez un mot ou un numéro : la liste ne garde que les messages qui le contiennent. Choisissez-en un pour y aller. Waypoints cherche dans le nom de la marque et dans les 280 premiers caractères de chaque message, pas dans les réponses.

#### Compactage

Un court trait entre deux carrés indique où le contexte a été compacté. Laissez le pointeur dessus pour voir si le compactage était automatique ou manuel, et quand. Tant qu’un compactage est en cours, son trait est estompé. Le compactage ne change jamais un numéro.

#### Jours

Deux points entre deux carrés (un trait en pointillé dans une fenêtre étroite) indiquent où commence un nouveau jour, selon l’horloge de cet ordinateur. Laissez le pointeur dessus pour voir le jour. Une session qui tient en une journée n’en a aucun.

</details>

<details>
<summary><strong>Paramètres et commandes</strong></summary>

Ouvrez **Paramètres › Waypoints** : **Ctrl+,** ouvre les paramètres sous Linux (dans OpenCode Desktop 2.6.1, l’engrenage de la barre supérieure de la fenêtre aussi), et **Waypoints** est une page de leur colonne de gauche. Elle contient deux interrupteurs :

- **Afficher la bande des messages**
- **Afficher le numéro sur chaque message** active ou désactive **↑ #7 · 16:37** sous les réponses.

Dans la palette de commandes (**Ctrl+K** sous Linux) :

- **Waypoints: afficher ou masquer la bande**
- **Waypoints: revenir en arrière**
- **Waypoints: aller à la bande** donne le focus à la bande pour la parcourir au clavier.
- **Waypoints: chercher un message…** ouvre une liste de vos messages pour chercher et y aller.
- **Waypoints: rappeler ce qui est marqué** place vos messages marqués dans la zone où vous écrivez.
- **Waypoints: diagnostic** indique quelles parties de l’application l’extension a trouvées. Joignez son texte à un rapport de bogue.

Aucune commande n’a de raccourci. Attribuez-en un dans **Paramètres › Raccourcis**.

</details>

<details>
<summary><strong>Ce que Waypoints ne fait pas</strong></summary>

- Il ne modifie jamais une session. Il n’envoie rien, n’annule rien, ne crée aucune bifurcation et ne supprime rien. **Réutiliser** et **Waypoints: rappeler ce qui est marqué** ne font que placer du texte dans la zone où vous écrivez ; c’est à vous de l’envoyer.
- Il n’effectue aucune requête réseau de lui-même. Il lit les messages sur le serveur OpenCode auquel appartient la session, et rien d’autre.
- Il n’affiche ni bande ni numéros dans les sessions de sous-agents, ni bande dans les sessions comptant moins de deux messages de votre part.
- Dans le terminal, il n’a ni aperçu, ni noms pour les marques, ni **Réutiliser**, ni rappel de ce qui est marqué, ni numéro ni heure sous les réponses.

</details>

<details>
<summary><strong>Compatibilité, limites et vérifications</strong></summary>

Vérifié sous Linux avec un profil jetable et des sessions d’exemple auxquelles répondait un faux modèle : une extension auxiliaire et l’interface d’inspection de l’application elle-même ont exécuté une série de vérifications dans la vraie application, d’abord avec OpenCode Desktop 2.6.1, puis de nouveau avec 2.6.4, 2.6.6, 2.6.7 et 2.7.0 ; celles de cette version ont tourné avec 2.7.0, et celles de l’emplacement de la bande aussi avec 2.6.1 et 2.6.7. Elles couvrent la bande dans l’en-tête de la session (avec un titre long, avec le panneau latéral ouvert, avec les onglets à gauche, avec un long brouillon, pendant que l’agent pose une question et dans une fenêtre qui devient étroite puis de nouveau large), les paramètres sans rien par-dessus, le saut vers des messages chargés et non chargés, deux sauts vers le même message, le retour en arrière, le clavier, les marques depuis les deux menus et après un redémarrage, le marquage depuis une réponse, le nom d’une marque (saisi, collé, modifié, retiré et après un redémarrage), le filtre **★**, **↑ #7** sous les réponses avec l’heure du message auquel elles répondent (aujourd’hui, et la date un autre jour, en anglais et en espagnol), **Réutiliser** depuis les deux menus (ce que vous aviez écrit reste, le texte va sur une ligne à part, rien n’est envoyé, et l’option pour un message avec une pièce jointe), **Réutiliser** avec les paramètres ouverts, le rappel de ce qui est marqué depuis le trait de compactage et depuis la palette de commandes (ce que vous aviez écrit reste, rien n’est envoyé), la recherche d’un message dans une session de 230, le compactage, l’annulation suivie d’un nouvel envoi, les messages en file d’attente, un message ne contenant qu’une pièce jointe, les sessions de sous-agents, deux jours dans une même session, les changements rapides de session, les deux interrupteurs, les six commandes, toutes présentes dans la palette de commandes, dont une choisie depuis celle-ci, les thèmes clair et sombre, la fluidité du défilement dans des sessions de 230 et 3 000 messages, l’installation du paquet depuis un registre npm local jetable avec sa fenêtre de consentement, et le chargement d’un dossier local indiqué dans `opencode.json`, ajouté à la main et avec l’installateur. En ligne de commande, `opencode plugin update` et `opencode plugin remove` ont aussi été essayés avec ce registre. La version 0.6.0 a aussi été installée depuis npm et depuis son tag GitHub dans un profil jetable, en vérifiant la fenêtre de consentement et la bande. Les gestes étaient simulés, et non faits par une personne. Des tests automatisés simulent l’application pour tout le reste.

Non vérifié : l’usage quotidien dans un vrai profil, les sessions auxquelles répond un vrai modèle, Windows, macOS, plusieurs serveurs, les langues écrites de droite à gauche, un lecteur d’écran, les sessions créées par bifurcation, l’application exécutant une copie mise à jour, et les thèmes autres que le clair et le sombre de l’application. Sous Windows et macOS, seuls les tests automatisés s’exécutent.

L’interface des extensions d’OpenCode Desktop est encore expérimentale, et Waypoints lit les messages par l’API du serveur lui-même, qui n’en fait pas partie. Après une mise à jour d’OpenCode, une partie peut cesser de fonctionner : cette partie se masque, le reste continue de fonctionner, et **Waypoints: diagnostic** indique laquelle. L’interface de l’extension existe en anglais, espagnol, français, allemand, italien, portugais (Brésil), chinois simplifié, japonais et coréen, et suit la langue de l’application. Les guides dans les langues autres que l’anglais, dont celui-ci, ont été traduits sans relecture par un locuteur natif ; les corrections sont les bienvenues.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

</details>

## Dans le terminal

Dans le terminal d’OpenCode (OpenCode 2.6.6 ou une version ultérieure), Waypoints affiche les mêmes numéros sous forme de grille dans la barre latérale. L’installation ci-dessus suffit.

<img width="100%" alt="Une session d’exemple dans le terminal d’OpenCode. Dans la barre latérale à droite, sous Context, la grille de Waypoints : 1 à 3 sous « hier » et 4 à 10 sous « aujourd’hui », avec le 5 sur fond vert, le 7 sur fond violet et une fine barre après le 5, là où le contexte a été compacté" src="docs/screenshots/fr/terminal.png">

- **Cliquez** sur un numéro, ou tapez `/wp 7`, pour aller au message 7.
- **Faites un clic droit** sur un numéro, ou tapez `/wp-mark 7`, pour le marquer.
- **★** n’affiche que les numéros marqués ; **↩** vous ramène en arrière.

<details>
<summary><strong>Le terminal : installation, utilisation et limites</strong></summary>

#### Installation

Chacune des méthodes ci-dessus place Waypoints dans `opencode.json`, d’où OpenCode Desktop et tous les terminaux connectés à ce serveur OpenCode le chargent. Pour ne l’avoir que dans le terminal, indiquez plutôt le chemin d’une copie locale (voir **Dossier local, ZIP ou à la main**) dans `plugins` de `~/.config/opencode/cli.json` :

```json
{
  "plugins": ["/home/alex/tools/opencode-waypoints"]
}
```

#### Utilisation

La grille se trouve dans la barre latérale, sous **Context**, le message le plus ancien en premier, avec les numéros qu’affiche OpenCode Desktop. Son en-tête indique **Waypoints · 230** dès que la liste complète des messages de la session est connue. Un numéro marqué prend pour fond la couleur de sa marque. Dans une session de plusieurs jours, le nom de chaque jour est au-dessus de ses numéros. Une fine barre entre deux numéros indique où le contexte a été compacté : laissez le pointeur dessus pour voir si le compactage était automatique ou manuel, et quand. Un message qui n’a que des pièces jointes est en gris ; un message en file d’attente est un point gris, sans numéro. Quand les numéros ne tiennent pas tous, la grille les montre par pages, avec toujours le premier et le dernier message : cliquez sur **‹** pour les messages précédents et sur **›** pour les suivants. Laissez le pointeur sur une flèche pour voir lesquels elle montre. Les sessions de sous-agents n’ont pas de grille.

- **Aller à un message :** cliquez sur un numéro, ou tapez `/wp 7` dans la zone où vous écrivez. Vous pouvez aussi taper des mots, comme `/wp cache` : Waypoints va au message qui les contient au début, ou en affiche la liste s’il y en a plusieurs.
- **Marquer :** faites un clic droit sur un numéro, ou tapez `/wp-mark 7`. Une boîte de dialogue affiche l’heure et le début du message, les cinq couleurs et **Retirer la marque**.
- **★** dans l’en-tête n’affiche que les numéros marqués ; cliquez de nouveau dessus pour les voir tous.
- **↩** dans l’en-tête vous ramène au numéro de votre saut précédent, ou à la fin de la conversation après votre premier saut.
- **Ctrl+P** liste les commandes du terminal : **Waypoints: aller au message…** et **Waypoints: marquer un message…** demandent le numéro, et la première accepte aussi des mots ; **Waypoints: revenir en arrière**, **Waypoints: afficher ou masquer la grille** et **Waypoints: diagnostic** n’en demandent aucun.

Les textes suivent la langue définie par votre système (`LC_ALL`, `LC_MESSAGES` ou `LANG`). Les mots propres au terminal, comme **Jump to message**, sont en anglais.

#### Limites

- À 120 colonnes ou moins, le terminal masque sa barre latérale, et la grille avec elle. Appuyez sur **Ctrl+X**, puis sur **B**, pour l’afficher. Le terminal enregistre ce choix dans son `cli.json` et le garde pour toutes les sessions, même dans une fenêtre plus large : appuyez sur les mêmes touches pour le changer. `/wp 7` et `/wp-mark 7` fonctionnent aussi quand la barre latérale est masquée.
- Impossible d’aller à un message qui n’a que des pièces jointes : un clic sur son numéro ouvre à la place **Jump to message** du terminal, avec un bref avis. Waypoints fait de même chaque fois qu’il ne peut pas être sûr d’arriver au bon message.
- **↩** ne connaît que les sauts faits avec Waypoints, pas les défilements faits à la main.
- Les marques posées dans le terminal sont conservées sur l’ordinateur où il tourne, séparément de celles d’OpenCode Desktop : un numéro marqué dans l’un ne l’est pas dans l’autre.
- Pas d’aperçu, pas de noms pour les marques, pas de **Réutiliser**, pas de rappel de ce qui est marqué, pas de numéro ni d’heure sous les réponses, et le message que vous lisez n’est pas mis en évidence.
- Il faut OpenCode 2.6.6 ou une version ultérieure dans le terminal.
- Avec Waypoints dans `opencode.json`, le terminal le charge aussi, y compris quand une mise à jour apporte la partie terminal, et sans demander : le terminal n’a pas de boîte de dialogue de consentement pour les extensions. **Waypoints: afficher ou masquer la grille** masque la grille.

Vérifié dans le terminal d’OpenCode 2.7.0 sous Linux, lancé sans écran dans un profil jetable, avec des sessions d’exemple auxquelles répondait un faux modèle : la grille dans des sessions de 2, 30 et 230 messages, les clics et `/wp` vers le début, le milieu et la fin, le premier saut dans un terminal tout juste ouvert, dans une session avec des réponses en markdown et un résumé de compactage, la palette de commandes ouverte juste après un saut (elle reste ouverte), un saut choisi dans la palette de commandes, un message n’ayant qu’une pièce jointe, des marques posées par clic droit et par `/wp-mark` qui restent après un redémarrage, **★**, **↩**, la barre de compactage et son texte, les noms des jours, les flèches et leur texte, un terminal étroit et un terminal de faible hauteur, une session de sous-agent, des messages en file d’attente, Waypoints dans `opencode.json`, dans `cli.json` et installé depuis un registre npm local jetable, une copie locale (ZIP ou dépôt cloné) dans l’un ou l’autre fichier, les textes en espagnol, `/wp` avec des mots (un message, plusieurs, aucun), et le fait qu’aucune session n’est modifiée. La version 0.6.0 a aussi été installée depuis npm et depuis son tag GitHub, en vérifiant la grille, des sauts par clic et **Waypoints: diagnostic**, ainsi que `opencode plugin remove` pour npm. Les clics et les touches ont été simulés. Non vérifié : Windows, macOS, un vrai modèle, un serveur sur un autre ordinateur et les thèmes autres que celui par défaut.

</details>

## Projet

[Journal des modifications](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Contribuer](CONTRIBUTING.md) · [Sécurité](SECURITY.md) · [Licence MIT](LICENSE)

[![Contributeurs](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

<details>
<summary><strong>Activité</strong></summary>

[Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

</details>

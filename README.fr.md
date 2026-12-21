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
> **Waypoints 0.5 nécessite OpenCode Desktop 2.6.1 ou une version ultérieure.** Avec OpenCode Desktop 2.5.1, [restez sur Waypoints 0.2.1](#desktop-2-5-1).

Une extension non officielle pour OpenCode Desktop : un carré numéroté par message envoyé, et la question posée il y a une heure n’est plus qu’à un clic. Waypoints ne fait que lire votre session : il n’envoie, n’annule et ne supprime jamais rien.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/fr/hero-dark.png">
  <img width="100%" alt="Une session d’exemple dans OpenCode Desktop avec la bande de carrés numérotés sur le bord droit de la fenêtre : ↩ en haut, les carrés 5 et 7 marqués en vert et en violet, un trait après le 5 là où le contexte a été compacté, des points de suspension à la place du 8 et du 9, puis le 10 et ★. Sous chaque réponse, ↑ #4 · 10:42 indique le message auquel elle répond et l’heure de son envoi" src="docs/screenshots/fr/hero-light.png">
</picture>

<table>
<tr>
<td width="50%">

<img width="400" alt="La bande après un saut, avec le carré ↩ en haut" src="docs/screenshots/fr/jump.png">

**Aller et revenir**<br>
Cliquez sur un carré pour aller à ce message ; ↩ vous ramène.

</td>
<td width="50%">

<img width="400" alt="La carte d’aperçu du message 7 : la question et le début de la réponse de l’assistant" src="docs/screenshots/fr/preview.png">

**Aperçu**<br>
Votre message et le début de la réponse, sans quitter l’endroit où vous lisez.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="Le filtre ★ activé : seuls les carrés marqués 5, 7 et 8 restent dans la bande" src="docs/screenshots/fr/marks.png">

**Marques et ★**<br>
Cinq couleurs pour marquer un message. ★ n’affiche que les messages marqués.

</td>
<td width="50%">

<img width="400" alt="Sous deux réponses, ↑ #1 · 10:42 et ↑ #2 · 10:42" src="docs/screenshots/fr/time.png">

**Numéro et heure**<br>
Sous chaque réponse : le message auquel elle répond, et l’heure à laquelle vous l’avez envoyé.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="Le menu du carré 7 : Message #7, Marquer, Retirer la marque et Réutiliser" src="docs/screenshots/fr/reuse.png">

**Réutiliser**<br>
Votre message revient dans la zone où vous écrivez. Rien n’est envoyé.

</td>
<td width="50%">

<img width="400" alt="Un trait plein après le carré 2 pour un compactage, et un trait en pointillé après le 3, là où commence la journée d’aujourd’hui" src="docs/screenshots/fr/days.png">

**Jours et compactages**<br>
Un trait en pointillé pour un nouveau jour, un trait plein pour un compactage.

</td>
</tr>
</table>

## Installation · v0.5.0

**Vous avez déjà Waypoints ?** Retirez-le d’abord : `opencode plugin remove opencode-waypoints` pour npm, la commande utilisée avec `remove` au lieu de `add` pour un tag GitHub, ou son chemin de `opencode.json(c)` pour une copie locale. Ensuite :

```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.5.0
```

Activez-le quand OpenCode Desktop le demande ; il ne requiert aucune autorisation particulière. **npm :** bientôt disponible (la dernière version sur npm est encore la 0.4.0).

<details>
<summary><strong>Dossier local, ZIP ou à la main</strong></summary>

1. Décompressez le [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.5.0.zip) dans un dossier permanent ou clonez le dépôt. L’extension compilée est incluse ; aucune installation avec npm n’est nécessaire.

   ```sh
   git clone --branch v0.5.0 https://github.com/itsfinidi/opencode-waypoints.git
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

OpenCode Desktop 2.6 ne charge plus Waypoints 0.2.1 ni les versions précédentes, et Waypoints 0.5 ne se charge pas dans OpenCode Desktop 2.5.1. Dans cette version, retirez toute autre entrée de Waypoints, fixez la version 0.2.1 avec **une seule** de ces commandes et ne mettez pas cette entrée à jour :

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

</details>

<details>
<summary><strong>Mettre à jour ou désinstaller</strong></summary>

Une entrée globale ajoute l’extension à toutes les fenêtres. Pour désinstaller, remplacez `add` par `remove` dans la commande utilisée ; pour une copie locale, retirez son chemin de `opencode.json(c)`.

Une entrée GitHub reste sur son tag. Pour passer à une version plus récente, retirez-la puis ajoutez le nouveau tag.

Une entrée npm reste sur la version installée jusqu’à ce que vous la mettiez à jour. La version 0.5.0 n’est pas encore sur npm : pour l’instant, cette commande laisse l’entrée en 0.4.0 ; elle la passera en 0.5.0 une fois celle-ci publiée sur npm.

```sh
opencode plugin update opencode-waypoints
```

Pour avoir la 0.5.0 dès aujourd’hui, retirez l’entrée npm et ajoutez celle de GitHub :

```sh
opencode plugin remove opencode-waypoints
opencode plugin add github:itsfinidi/opencode-waypoints#v0.5.0
```

Si vous utilisiez une copie locale, retirez d’abord son chemin de `opencode.json(c)`. Après une mise à jour, OpenCode Desktop peut redemander s’il faut activer l’extension ; la fenêtre ne mentionne que l’interface et l’accès en lecture seule dont dispose toute extension.

</details>

## Utilisation

- **Cliquez** sur un carré pour aller à son message.
- **↩** vous ramène en arrière.
- **Laissez le pointeur** sur un carré pour en voir un aperçu.
- **Faites un clic droit** sur un carré ou sur l’un de vos messages pour le marquer ou le réutiliser.
- **La palette de commandes** propose les quatre commandes de Waypoints.

<details>
<summary><strong>Guide complet : bande, numéros, marques, Réutiliser, compactage, jours</strong></summary>

#### La bande

Ouvrez une session où vous avez envoyé au moins deux messages. La bande est une colonne étroite sur le bord droit de la fenêtre, le message le plus ancien en haut. Elle a sa propre colonne : elle ne recouvre jamais la conversation, le panneau latéral ni les paramètres. Le carré du message que vous lisez est mis en évidence ; les carrés colorés sont des marques. Une longue session est abrégée comme la pagination d’un tableau : la bande montre le premier message, le dernier et ceux qui entourent celui que vous lisez, avec **…** à la place des autres. Cliquez sur un **…** pour voir les messages qu’il cache ; la molette de la souris ne fait pas défiler la bande. La bande suit de nouveau votre lecture quand vous faites défiler la conversation. Un **…** montre ce qu’il cache : ses points prennent les couleurs des marques, un trait plein signale un compactage et un trait en pointillé un changement de jour. Laissez le pointeur dessus pour voir combien de messages marqués et de compactages il contient et, dans une session de plusieurs jours, les dates qu’il couvre.

- **Aller à un message :** cliquez sur un carré. La conversation va à ce message, même s’il se trouve loin en arrière, dans une partie de l’historique pas encore chargée. Le carré clignote pendant que Waypoints cherche le message ; s’il ne peut pas l’atteindre en quelques secondes, un bref avis le signale.
- **Revenir en arrière :** après un saut, un carré **↩** apparaît en haut de la bande. Il vous ramène au début du message que vous lisiez, pas à l’endroit exact de l’écran. Il retient les 20 derniers sauts de chaque session jusqu’à la fermeture de la fenêtre.
- **Aperçu :** laissez le pointeur sur un carré pour voir le numéro, l’heure, le début de votre message et le nombre de pièces jointes. La carte affiche aussi le début de la réponse si OpenCode l’a chargée ou si Waypoints en garde encore l’extrait en mémoire. Pour les anciens messages, il faudra parfois d’abord vous y rendre.
- **Clavier :** lancez **Waypoints: aller à la bande** depuis la palette de commandes. Utilisez ensuite les touches fléchées, **Début** et **Fin** pour passer d’un carré à l’autre et **Entrée** pour aller au message. Waypoints dessine son propre contour autour du carré sélectionné au clavier.

#### Numéros et heure

Le numéro est la position du message parmi les vôtres dans cette session, à partir de 1. Il ne change pas quand un historique plus ancien se charge ni quand le contexte est compacté. Si vous annulez des messages puis envoyez autre chose, les messages annulés sont supprimés et leurs numéros sont réutilisés.

Sous chaque réponse, **↑ #7 · 16:37** indique auquel de vos messages elle répond et à quelle heure vous l’avez envoyé, selon l’horloge de cet ordinateur ; un autre jour, il affiche aussi la date, et une autre année, l’année. Faites un clic droit sur l’un de vos messages : son menu affiche son numéro, **Message #7**. Un message qui ne contient que des pièces jointes compte. Un message encore en file d’attente ne compte pas : il apparaît comme un carré estompé, sans numéro, jusqu’à ce qu’il soit transmis.

#### Marques

Faites un clic droit sur un carré et choisissez l’une des cinq couleurs sous **Marquer**. Dans la conversation, faites un clic droit sur l’un de vos messages et choisissez une option comme **Marquer en rouge**. Le carré prend cette couleur. Choisissez **Retirer la marque** dans l’un ou l’autre menu pour l’effacer. Quand une session a des marques, un carré **★** en bas de la bande n’affiche que les messages marqués ; cliquez de nouveau dessus pour les voir tous.

Les marques sont conservées par session et suivent le message, pas son numéro. OpenCode Desktop les enregistre sur cet ordinateur pour toutes ses fenêtres, et elles ne sont pas copiées dans une session créée par bifurcation. Les marques faites avec Waypoints 0.2 ne sont pas reprises dans les versions suivantes.

#### Réutiliser

Le menu d’un carré et celui de vos messages dans la conversation proposent aussi **Réutiliser**. Le texte de ce message est inséré à l’endroit du curseur dans la zone où vous écrivez, qui reçoit le focus : vous pouvez le modifier avant de l’envoyer. Si ce que vous aviez écrit ne se termine pas par une espace ou un saut de ligne, un saut de ligne est inséré avant le texte. Waypoints n’envoie jamais rien et ne remplace ni n’efface jamais ce que vous aviez écrit. Les pièces jointes ne sont pas copiées ; pour un message qui en avait, l’option devient **Réutiliser (sans pièces jointes)**. Pour une commande, vous retrouvez ce que vous aviez tapé. Si le message ne peut pas être lu, un bref avis le signale.

Cela ne fonctionne que dans la session affichée : dans le menu d’un carré, l’option est grisée quand elle n’est pas utilisable. Un message qui ne contient que des pièces jointes n’a pas de texte à réutiliser : son menu dans la conversation n’a pas cette option, et dans le menu de son carré elle est grisée. Quand les paramètres sont ouverts, l’option du menu d’un carré ne fait rien ; fermez d’abord les paramètres.

#### Compactage

Un court trait entre deux carrés indique où le contexte a été compacté. Laissez le pointeur dessus pour voir si le compactage était automatique ou manuel, et quand. Tant qu’un compactage est en cours, son trait est estompé. Le compactage ne change jamais un numéro.

#### Jours

Un trait en pointillé entre deux carrés indique où commence un nouveau jour, selon l’horloge de cet ordinateur. Laissez le pointeur dessus pour voir le jour. Une session qui tient en une journée n’en a aucun.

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
- **Waypoints: diagnostic** indique quelles parties de l’application l’extension a trouvées. Joignez son texte à un rapport de bogue.

Aucune commande n’a de raccourci. Attribuez-en un dans **Paramètres › Raccourcis**.

</details>

<details>
<summary><strong>Ce que Waypoints ne fait pas</strong></summary>

- Il ne modifie jamais une session. Il n’envoie rien, n’annule rien, ne crée aucune bifurcation et ne supprime rien. **Réutiliser** ne fait que placer du texte dans la zone où vous écrivez ; c’est à vous de l’envoyer.
- Il n’effectue aucune requête réseau de lui-même. Il lit les messages sur le serveur OpenCode auquel appartient la session, et rien d’autre.
- Il n’affiche ni bande ni numéros dans les sessions de sous-agents, ni bande dans les sessions comptant moins de deux messages de votre part.
- Il ne fonctionne pas dans le terminal.

</details>

<details>
<summary><strong>Compatibilité, limites et vérifications</strong></summary>

Vérifié sous Linux avec un profil jetable et des sessions d’exemple auxquelles répondait un faux modèle : une extension auxiliaire et l’interface d’inspection de l’application elle-même ont exécuté une série de vérifications dans la vraie application, d’abord avec OpenCode Desktop 2.6.1, puis de nouveau avec 2.6.4 et 2.6.6 ; celles de cette version ont tourné avec 2.6.6. Elles couvrent la bande à côté du panneau latéral et des paramètres, le saut vers des messages chargés et non chargés, deux sauts vers le même message, le retour en arrière, le clavier, les marques depuis les deux menus et après un redémarrage, le filtre **★**, **↑ #7** sous les réponses avec l’heure du message auquel elles répondent (aujourd’hui, et la date un autre jour, en anglais et en espagnol), **Réutiliser** depuis les deux menus (ce que vous aviez écrit reste, le texte va sur une ligne à part, rien n’est envoyé, et l’option pour un message avec une pièce jointe), **Réutiliser** avec les paramètres ouverts, le compactage, l’annulation suivie d’un nouvel envoi, les messages en file d’attente, un message ne contenant qu’une pièce jointe, les sessions de sous-agents, deux jours dans une même session, les changements rapides de session, les deux interrupteurs, les quatre commandes, toutes présentes dans la palette de commandes, dont une choisie depuis celle-ci, les thèmes clair et sombre, la fluidité du défilement dans des sessions de 230 et 3 000 messages, l’installation du paquet depuis un registre npm local jetable avec sa fenêtre de consentement, et le chargement d’un dossier local indiqué dans `opencode.json`, ajouté à la main et avec l’installateur. En ligne de commande, `opencode plugin update` et `opencode plugin remove` ont aussi été essayés avec ce registre. Les gestes étaient simulés, et non faits par une personne. Des tests automatisés simulent l’application pour tout le reste.

Non vérifié : l’usage quotidien dans un vrai profil, les sessions auxquelles répond un vrai modèle, Windows, macOS, plusieurs serveurs, les langues écrites de droite à gauche, les sessions créées par bifurcation, l’installation depuis GitHub, l’application exécutant une copie mise à jour, et les thèmes autres que le clair et le sombre de l’application. Sous Windows et macOS, seuls les tests automatisés s’exécutent.

L’interface des extensions d’OpenCode Desktop est encore expérimentale, et Waypoints lit les messages par l’API du serveur lui-même, qui n’en fait pas partie. Après une mise à jour d’OpenCode, une partie peut cesser de fonctionner : cette partie se masque, le reste continue de fonctionner, et **Waypoints: diagnostic** indique laquelle. L’interface de l’extension existe en anglais, espagnol, français, allemand, italien, portugais (Brésil), chinois simplifié, japonais et coréen, et suit la langue de l’application. Les guides dans les langues autres que l’anglais, dont celui-ci, ont été traduits sans relecture par un locuteur natif ; les corrections sont les bienvenues.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

</details>

## Projet

[Journal des modifications](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Contribuer](CONTRIBUTING.md) · [Sécurité](SECURITY.md) · [Licence MIT](LICENSE)

[![Contributeurs](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

<details>
<summary><strong>Activité</strong></summary>

[Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

</details>

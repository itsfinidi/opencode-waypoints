<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>Un carré numéroté pour chaque message envoyé. Cliquez sur un carré pour y revenir.</strong></p>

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
> **Waypoints 0.4 nécessite OpenCode Desktop 2.6.1 ou une version ultérieure.** OpenCode Desktop 2.6 ne charge plus Waypoints 0.2.1 ni les versions précédentes. Si vous restez sur OpenCode Desktop 2.5.1, restez sur Waypoints 0.2.1 : la dernière partie de l’installation, plus bas, explique comment.

Longue session, et ce que vous avez demandé il y a une heure se trouve quelque part tout en haut ? Cette extension non officielle pour OpenCode Desktop ajoute une colonne de carrés numérotés sur le bord droit de la fenêtre, un par message envoyé. Cliquez sur un carré et la conversation saute à ce message. Sous chaque réponse, **↑ #7 · 16:37** donne le numéro du message auquel elle répond et l’heure à laquelle vous l’avez envoyé : « le 7 » désigne donc la même chose aux deux endroits. Waypoints ne fait que lire votre session : il n’envoie, n’annule et ne supprime jamais rien. Si vous le lui demandez, il peut aussi remettre l’un de vos messages dans la zone où vous écrivez.

![Une session d’exemple au thème sombre avec la bande de carrés numérotés sur le bord droit de la fenêtre : le carré ↩ en haut, trois carrés marqués, des points de suspension à la place de deux messages, le carré ★ et ↑ #4 sous une réponse](docs/screenshots/en.png)

*Session d’exemple. Le carré mis en évidence est le message en cours de lecture ; les carrés colorés sont des marques.*

## Installation · v0.4.0

### Desktop

Choisissez **une seule commande**. Une entrée globale dans `opencode.json(c)` ajoute le plugin à toutes les fenêtres. Si vous utilisiez une copie locale, retirez d’abord son chemin de `opencode.json(c)`.

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (figé sur cette version)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.4.0
```

OpenCode Desktop demande s’il faut activer l’extension la première fois qu’il la charge, et peut le redemander après une mise à jour. Waypoints ne demande aucune autorisation particulière : la fenêtre ne mentionne que l’interface et l’accès en lecture seule dont dispose toute extension.

Pour désinstaller, remplacez `add` par `remove` dans la commande utilisée. L’entrée npm reste sur la version installée jusqu’à ce que vous la mettiez à jour :

```sh
opencode plugin update opencode-waypoints
```

Pour passer une entrée GitHub à une version plus récente, retirez-la puis ajoutez la nouvelle étiquette.

### Alternative locale

1. Décompressez le [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.4.0.zip) dans un dossier permanent ou clonez le dépôt. Le plugin compilé est inclus ; aucune installation avec npm n’est nécessaire.

   ```sh
   git clone --branch v0.4.0 https://github.com/itsfinidi/opencode-waypoints.git
   ```

2. Dans ce dossier, lancez l’installateur (Node.js 24 ou plus récent). Vérifiez l’aperçu et confirmez.

   ```sh
   node scripts/install.mjs
   ```

   Il conserve vos autres extensions et commentaires, n’ajoute jamais de seconde copie, remplace une autre entrée de Waypoints et enregistre une copie `.waypoints-backup-<date>` à côté du fichier qu’il modifie.

   **À la main, ou sans Node.js :** ajoutez le chemin absolu du dossier contenant `package.json` à `plugins` dans `~/.config/opencode/opencode.json` ou `~/.config/opencode/opencode.jsonc` (`~` désigne votre dossier personnel). Gardez les entrées existantes. Remplacez le chemin de l’exemple par le vôtre.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-waypoints"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-waypoints` | `/Users/alex/tools/opencode-waypoints` | `C:/tools/opencode-waypoints` |

3. Redémarrez OpenCode Desktop si la bande n’apparaît pas, puis activez l’extension quand il le demande. Un second dossier contenant les mêmes fichiers s’est chargé sans nouvelle demande ; si les fichiers changent, OpenCode Desktop peut le redemander. Pour mettre à jour, remplacez l’ancien chemin au lieu de charger deux copies. L’identifiant du plugin est `opencode-waypoints`.

### OpenCode Desktop 2.5.1

Waypoints 0.4 ne se charge pas dans OpenCode Desktop 2.5.1. Dans cette version, retirez toute autre entrée de Waypoints, fixez la version 0.2.1 avec **une seule** de ces commandes et ne mettez pas cette entrée à jour :

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

## Utilisation

### La bande

Ouvrez une session où vous avez envoyé au moins deux messages. La bande est une colonne étroite sur le bord droit de la fenêtre, le message le plus ancien en haut. Elle a sa propre colonne : elle ne recouvre jamais la conversation, le panneau latéral ni les paramètres. Le carré du message que vous lisez est mis en évidence. Une longue session est coupée comme les numéros de page d’un tableau : la bande montre le premier message, le dernier et ceux qui entourent celui que vous lisez, avec **…** à la place des autres. Cliquez sur un **…** pour voir les messages qu’il cache ; la molette de la souris ne fait pas défiler la bande. La bande suit de nouveau votre lecture quand vous faites défiler la conversation. Un **…** montre ce qu’il cache : ses points prennent la couleur des marques, un trait plein signale un compactage et un trait en pointillé un changement de jour. Laissez le pointeur dessus pour voir combien de messages marqués et de compactages il contient et, dans une session de plusieurs jours, les dates qu’il couvre.

- **Aller à un message :** cliquez sur un carré. La conversation va à ce message, même s’il se trouve loin en arrière, dans une partie de l’historique pas encore chargée. Le carré clignote pendant que Waypoints cherche le message ; s’il ne peut pas l’atteindre en quelques secondes, un bref avis le signale.
- **Revenir en arrière :** après un saut, un carré **↩** apparaît en haut de la bande. Il vous ramène au début du message que vous lisiez, pas à l’endroit exact de l’écran. Il retient les 20 derniers sauts de chaque session jusqu’à la fermeture de la fenêtre.
- **Aperçu :** survolez un carré pour voir le numéro, l’heure, le début de votre message et le nombre de pièces jointes. La carte affiche aussi le début de la réponse si OpenCode l’a chargée ou si Waypoints en garde un extrait en mémoire. Pour les anciens messages, vous devrez parfois d’abord vous rendre sur le message.
- **Clavier :** lancez **Waypoints: aller à la bande** depuis la palette de commandes. Utilisez ensuite les touches fléchées, **Début** et **Fin** pour passer d’un carré à l’autre et **Entrée** pour aller au message. Waypoints dessine son propre anneau autour du carré sur lequel se trouve le clavier.

### Numéros

Le numéro est la position du message parmi les vôtres dans cette session, à partir de 1. Il ne change pas quand un historique plus ancien se charge ni quand le contexte est compacté. Si vous annulez des messages puis envoyez autre chose, les messages annulés sont supprimés et leurs numéros sont réutilisés.

Sous chaque réponse, **↑ #7 · 16:37** indique à quel message de votre part elle répond et à quelle heure vous l’avez envoyé ; un autre jour, il affiche aussi la date, et une autre année, l’année. Faites un clic droit sur l’un de vos messages : son menu affiche son numéro, **Message #7**. Un message qui ne contient que des pièces jointes compte. Un message encore en file d’attente ne compte pas : il apparaît comme un carré estompé, sans numéro, jusqu’à ce qu’il soit remis.

### Marques

Faites un clic droit sur un carré et choisissez l’une des cinq couleurs sous **Marquer**. Dans la conversation, faites un clic droit sur l’un de vos messages et choisissez une ligne comme **Marquer en rouge**. Le carré prend cette couleur. Choisissez **Retirer la marque** dans l’un ou l’autre menu pour l’effacer. Quand une session a des marques, un carré **★** en bas de la bande n’affiche que les messages marqués ; cliquez de nouveau dessus pour les voir tous.

Les marques sont conservées par session et suivent le message, pas son numéro. OpenCode Desktop les enregistre sur cet ordinateur pour toutes ses fenêtres, et elles ne sont pas copiées dans une session créée par bifurcation. Les marques faites avec Waypoints 0.2 ne sont pas reprises dans la 0.4.

Le menu d’un carré et celui de vos messages dans la conversation proposent aussi **Réutiliser** : le texte de ce message est placé à l’endroit du curseur dans la zone où vous écrivez, et le clavier y passe, pour que vous puissiez le modifier avant de l’envoyer. Rien n’est jamais envoyé, et ce que vous aviez déjà écrit n’est jamais effacé. Les pièces jointes ne sont pas copiées ; pour un message qui en avait, la ligne indique **Réutiliser (sans pièces jointes)**. Pour une commande, vous retrouvez ce que vous aviez tapé. Cela ne fonctionne que dans la session affichée : dans le menu d’un carré, la ligne est grisée quand elle n’est pas utilisable, par exemple quand les paramètres sont ouverts. Un message qui ne contient que des pièces jointes n’a pas de texte à réutiliser. Si le message ne peut pas être lu, un bref avis le signale.

### Compactage

Un court trait entre deux carrés indique où le contexte a été compacté. Laissez le pointeur dessus pour voir si le compactage était automatique ou manuel, et quand. Pendant un compactage en cours, son trait est estompé. Le compactage ne change jamais un numéro.

### Jours

Un trait en pointillé entre deux carrés indique où commence un nouveau jour, selon l’horloge de cet ordinateur. Laissez le pointeur dessus pour voir le jour. Une session qui tient en une journée n’en a aucun.

## Paramètres et commandes

Ouvrez **Paramètres › Waypoints** : **Ctrl+,** ouvre les paramètres sous Linux (dans OpenCode Desktop 2.6.1, l’engrenage de la barre supérieure de la fenêtre aussi), et **Waypoints** est une page de leur colonne de gauche. Elle contient deux interrupteurs :

- **Afficher la bande des messages**
- **Afficher le numéro sur chaque message** active ou désactive **↑ #7 · 16:37** sous les réponses.

Dans la palette de commandes (**Ctrl+K** sous Linux) :

- **Waypoints: afficher ou masquer la bande**
- **Waypoints: revenir en arrière**
- **Waypoints: aller à la bande** place le clavier sur la bande.
- **Waypoints: diagnostic** indique quelles parties de l’application le plugin a trouvées. Joignez son texte à un rapport de bogue.

Aucune commande n’a de raccourci. Attribuez-en un dans **Paramètres › Raccourcis**.

## Ce que Waypoints ne fait pas

- Il ne modifie jamais une session. Il n’envoie rien, n’annule rien, ne crée aucune bifurcation et ne supprime rien.
- Il n’effectue aucune requête réseau de lui-même. Il lit les messages sur le serveur OpenCode auquel appartient la session, et rien d’autre.
- Il n’affiche ni bande ni numéros dans les sessions de sous-agents, ni bande dans les sessions comptant moins de deux messages de votre part.
- Il ne fonctionne pas dans le terminal.

## Compatibilité et limites

Vérifié sous Linux avec OpenCode Desktop 2.6.1 et un profil jetable, avec des sessions d’exemple auxquelles répondait un faux modèle : un plugin auxiliaire et l’interface d’inspection de l’application elle-même ont exécuté une série de vérifications dans la vraie application. Elles couvrent la bande à côté du panneau latéral et des paramètres, le saut vers des messages chargés et non chargés, deux sauts vers le même message, le retour en arrière, le clavier, les marques depuis les deux menus et après un redémarrage, le filtre **★**, **↑ #7** sous les réponses, le compactage, l’annulation suivie d’un nouvel envoi, les messages en file d’attente, un message ne contenant qu’une pièce jointe, les sessions de sous-agents, deux jours dans une même session, les changements rapides de session, les deux interrupteurs, les quatre commandes, toutes présentes dans la palette de commandes, dont une choisie depuis celle-ci, les thèmes clair et sombre, la fluidité du défilement dans des sessions de 230 et 3000 messages, l’installation du paquet depuis un registre npm local jetable avec sa fenêtre de consentement, et le chargement d’un dossier local indiqué dans `opencode.json`, ajouté à la main et avec l’installateur. En ligne de commande, `opencode plugin update` et `opencode plugin remove` ont aussi été essayés avec ce registre. Les gestes étaient simulés, pas la main d’une personne. Des tests automatisés simulent l’application pour tout le reste. Les vérifications dans l’application ont été relancées avec OpenCode Desktop 2.6.4 et 2.6.6.

Non vérifié : l’usage quotidien dans un vrai profil, les sessions auxquelles répond un vrai modèle, Windows, macOS, plusieurs serveurs, les langues écrites de droite à gauche, les sessions créées par bifurcation, l’installation depuis GitHub, l’application exécutant une copie mise à jour, et les thèmes autres que le clair et le sombre de l’application. Sous Windows et macOS, seuls les tests automatisés s’exécutent.

L’interface des extensions d’OpenCode Desktop est encore expérimentale, et Waypoints lit les messages par l’API du serveur lui-même, qui n’en fait pas partie. Après une mise à jour d’OpenCode, une partie peut cesser de fonctionner : cette partie se masque, le reste continue de fonctionner, et **Waypoints: diagnostic** indique laquelle. L’interface du plugin existe en anglais, espagnol, français, allemand, italien, portugais (Brésil), chinois simplifié, japonais et coréen, et suit la langue de l’application.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## Activité du projet

[Journal des modifications](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## Contributeurs

[![Contributeurs](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)

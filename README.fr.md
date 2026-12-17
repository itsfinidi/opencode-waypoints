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
> **Waypoints 0.2.1 et les versions précédentes ne fonctionnent pas dans OpenCode Desktop 2.6.** Cette version de l’application ne charge plus les extensions construites comme Waypoints : la bande n’apparaît donc pas. Elles fonctionnent toujours dans OpenCode Desktop 2.5.1. Une version pour la 2.6 est en préparation.

Longue session, et ce que vous avez demandé il y a une heure se trouve quelque part tout en haut ? Cette extension non officielle pour OpenCode Desktop place une bande de carrés numérotés à côté de la conversation, un par message envoyé. Cliquez sur un carré et la conversation saute à ce message. Le même numéro figure à côté du message lui-même : « le 7 » désigne donc la même chose aux deux endroits. Waypoints ne fait que lire votre session : il n’envoie, n’annule et ne supprime jamais rien.

![Une session avec la bande de carrés numérotés à gauche, coupée par des points de suspension, deux carrés marqués et l’aperçu d’un message](docs/screenshots/en.png)

*Session d’exemple. Le carré mis en évidence est le message en cours de lecture ; les carrés colorés sont des marques.*

## Installation · v0.2.1

### Desktop

Choisissez **une seule commande**. Une entrée globale dans `opencode.json(c)` ajoute le plugin à toutes les fenêtres. Si vous utilisiez une copie locale, retirez d’abord son chemin de `opencode.json(c)`.

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (figé sur cette version)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

Pour désinstaller, remplacez `add` par `remove` dans la commande utilisée. L’entrée npm reste sur la version installée jusqu’à ce que vous la mettiez à jour :

```sh
opencode plugin update opencode-waypoints
```

Pour passer une entrée GitHub à une version plus récente, retirez-la puis ajoutez la nouvelle étiquette.

### Alternative locale

1. Décompressez le [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.2.1.zip) dans un dossier permanent ou clonez le dépôt. Le plugin compilé est inclus ; aucune installation avec npm n’est nécessaire.

   ```sh
   git clone --branch v0.2.1 https://github.com/itsfinidi/opencode-waypoints.git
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

3. Redémarrez OpenCode Desktop si la bande n’apparaît pas. Pour mettre à jour, remplacez l’ancien chemin au lieu de charger deux copies. L’identifiant du plugin est `opencode-waypoints`.

## Utilisation

### La bande

Ouvrez une session où vous avez envoyé au moins deux messages. La bande apparaît à gauche de la conversation, centrée, le message le plus ancien en haut. Le carré du message que vous lisez est mis en évidence. Une longue session est coupée comme les numéros de page d’un tableau : la bande montre le premier message, le dernier et ceux qui entourent celui que vous lisez, avec **…** à la place des autres. Cliquez sur un **…**, ou tournez la molette au-dessus de la bande, pour voir les messages qu’il cache ; la bande suit de nouveau votre lecture quand vous faites défiler la conversation. Un **…** montre ce qu’il cache : ses points prennent la couleur des marques, un trait plein signale un compactage et un trait en pointillé un changement de jour. Laissez le pointeur dessus pour voir combien de messages marqués et de compactages il contient et, dans une session de plusieurs jours, les dates qu’il couvre.

- **Aller à un message :** cliquez sur un carré. Le message se place en haut de la conversation, même s’il se trouve loin en arrière, dans une partie de l’historique pas encore chargée. Cliquez de nouveau sur le carré, ou appuyez sur **Esc**, pour annuler un saut qui cherche encore le message. Tourner la molette l’annule aussi.
- **Revenir en arrière :** après un saut, un carré **↩** apparaît en haut de la bande. Il vous ramène à l’endroit où vous lisiez, à la même hauteur. Il retient les 20 derniers sauts de chaque session jusqu’à la fermeture de la fenêtre.
- **Aperçu :** laissez le pointeur sur un carré pour voir le numéro du message, son heure, votre texte et, si cette partie de la session est chargée, le début de la réponse.
- **Clavier :** la bande constitue un seul arrêt dans l’ordre de tabulation. Utilisez les touches fléchées, **Home** et **End** pour passer d’un carré à l’autre et **Enter** pour aller au message.

### Numéros

Le numéro est la position du message parmi les vôtres dans cette session, à partir de 1. Il ne change pas quand un historique plus ancien se charge ni quand le contexte est compacté. Si vous annulez des messages puis envoyez autre chose, les messages annulés sont supprimés et leurs numéros sont réutilisés.

Les messages qui ne contiennent que des pièces jointes et ceux issus d’une commande `/` comptent. Les commandes shell (`!`), les messages encore en file d’attente et tout ce que l’application a écrit elle-même ne comptent pas. Un message en file d’attente apparaît comme un carré en pointillés, sans numéro, jusqu’à ce qu’il soit remis.

### Marques

Faites un clic droit sur un carré, ou placez-y le focus et appuyez sur la touche de menu contextuel ou sur **Shift+F10**, puis choisissez l’une des cinq couleurs. Le carré et le numéro du message prennent cette couleur. Choisissez **Retirer la marque** dans le même menu pour l’effacer. Quand une session a des marques, un carré **★** en bas de la bande n’affiche que les messages marqués ; cliquez de nouveau dessus pour les voir tous.

Les marques sont conservées par session et suivent le message, pas son numéro. Elles sont enregistrées avec les réglages d’OpenCode Desktop sur cet ordinateur et ne sont pas copiées dans une session créée par bifurcation.

### Compactage

Un court trait entre deux carrés indique où le contexte a été compacté. Laissez le pointeur dessus pour voir si le compactage était automatique ou manuel, et quand. Le compactage ne change jamais un numéro.

### Jours

Un trait en pointillé entre deux carrés indique où commence un nouveau jour, selon l’horloge de cet ordinateur. Laissez le pointeur dessus pour voir la date. Une session qui tient en une journée n’en a aucun.

## Paramètres et commandes

Dans **Paramètres → Préférences**, sous **Waypoints** :

- **Afficher la bande des messages**
- **Afficher le numéro sur chaque message**

Dans la palette de commandes :

- **Waypoints: afficher ou masquer la bande**
- **Waypoints: revenir en arrière**
- **Waypoints: diagnostic** indique quelles parties de l’application le plugin a trouvées. Joignez son texte à un rapport de bogue.

Aucune commande n’a de raccourci. Attribuez-en un dans **Paramètres → Raccourcis**.

## Ce que Waypoints ne fait pas

- Il ne modifie jamais une session. Il n’envoie rien, n’annule rien, ne crée aucune bifurcation et ne supprime rien.
- Il n’effectue aucune requête réseau de lui-même. Il lit les messages sur le serveur OpenCode auquel appartient la session, et rien d’autre.
- Il n’affiche pas de bande dans les sessions de sous-agents, dans les fenêtres de moins de 768 px de large ni dans les sessions comptant moins de deux messages de votre part.
- Il ne fonctionne pas dans le terminal.

## Compatibilité et limites

Vérifié sous Linux avec OpenCode Desktop 2.5.1 et un profil jetable : un plugin auxiliaire a exécuté une série de vérifications dans la vraie application, avec des sessions d’exemple auxquelles répondait un faux modèle. Elles couvrent le saut vers des messages chargés et non chargés, deux sauts vers le même message, le retour en arrière, la conservation des marques après un rechargement, le compactage, l’annulation suivie d’un nouvel envoi, les messages en file d’attente, les sessions de sous-agents, le panneau latéral, une fenêtre étroite, les deux réglages, la fonction expérimentale **Nouvelle chronologie** et la désactivation du plugin. Les gestes étaient des événements simulés, pas la main d’une personne. Des tests automatisés simulent l’application pour tout le reste.

Non vérifié : les traits de changement de jour et ce que montre un **…** (que seuls les tests automatisés couvrent), l’usage quotidien dans un vrai profil, les sessions auxquelles répond un vrai modèle, Windows, macOS, les thèmes clairs, les langues écrites de droite à gauche, les serveurs distants, les sessions créées par bifurcation et toute version d’OpenCode autre que la 2.5.1. Sous Windows et macOS, seuls les tests automatisés s’exécutent.

OpenCode n’offre aucun moyen public de faire défiler la conversation jusqu’à un message ni de dessiner à côté d’elle. Waypoints s’appuie sur la structure interne de l’application pour la bande, les numéros et le saut. Après une mise à jour d’OpenCode, une partie peut cesser de fonctionner : cette partie se masque, le reste continue de fonctionner, et **Waypoints: diagnostic** indique laquelle. L’interface du plugin existe en anglais, espagnol, français, allemand, italien, portugais (Brésil), chinois simplifié, japonais et coréen, et suit la langue de l’application.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## Activité du projet

[Journal des modifications](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## Contributeurs

[![Contributeurs](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)

# Démarrer

Pour essayer sans rien installer, voir la [version courte](version-courte.md).

## Ce qu'il faut

- Un agent capable de lire des fichiers et des images. Le modèle est écrit pour Claude Code (`CLAUDE.md`, skills, sous-agent).
- Git, et Node.js pour les scripts.
- Un dépôt **privé**, ou un simple dossier local.

## Installer le modèle

1. Copiez le contenu de `template/` dans un nouveau dossier, hors de ce dépôt, sans oublier `.claude/` et `.gitignore`.
2. Lancez `git init`. Si vous ajoutez un dépôt distant, vérifiez qu'il est privé.
3. Copiez `donnees.exemple.js` vers `donnees.js`, lancez `node tools/data.mjs check` pour vérifier l'installation, puis remplacez la famille fictive par la vôtre (voir [Outils](outils.md)).
4. Relisez `CLAUDE.md` et adaptez-le : ces règles seront lues à chaque session. Choisissez notamment si l'agent garde [une copie des documents ou seulement leur référence](methode.md#garder-une-copie-ou-seulement-la-référence) ; sinon, il vous le demandera.

Par défaut, `.gitignore` exclut `Sources/`, `donnees.js`, les deux documents générés et `edits/` (vos fichiers de modification). Ces fichiers n'ont alors **aucune sauvegarde par Git** : prévoyez-en une autre. Si votre dépôt est privé et que vous voulez les suivre, retirez ces lignes en connaissance de cause.

**Cela ne rend pas le dépôt partageable.** `A-FAIRE.md` et, dans `docs/`, `etat.md`, `pistes.md`, `ou-chercher.md`, `courriers.md` et `erreurs.md` sont suivis par Git et contiendront eux aussi des noms et des lieux. Les skills de sites que vous créerez aussi.

## Avant la première session

Parlez à votre famille. Notez ce que chacun sait, en indiquant qui l'a dit et quand : ce sont des témoignages, donc des sources. Posez la question [avant de montrer un nom ou une réponse possible](methode.md#interroger-la-famille). Dans le projet d'origine, les proches ont corrigé des erreurs qu'aucun acte en ligne n'aurait montrées.

Déposez vos documents (livret de famille, photos, actes) dans `Sources/_A-trier/`.

## La première session

Commencez petit, avec une seule question :

> Lis CLAUDE.md, puis regarde les documents dans Sources/_A-trier. Dis-moi ce qu'ils prouvent, ce qu'ils suggèrent seulement, et propose la prochaine question à résoudre. Ne modifie rien pour l'instant.

Ensuite, avancez une génération à la fois, en partant du présent. Pour chaque couple, cherchez d'abord le mariage : il nomme en général les quatre parents. Puis les naissances, puis les décès.

En fin de session, demandez un bilan (skill `bilan`). Il sert à ne pas refaire les mêmes erreurs.

## Qui fait quoi

| L'agent | Vous |
|---|---|
| Cherche, lit, transcrit, cite | Vous connectez et acceptez les conditions des sites |
| Résume les conditions qui limitent les outils automatiques | Choisissez, site par site, de les suivre strictement ou d'accepter le risque |
| Signale les doutes et contradictions | Confirmez les identités récentes auprès de la famille |
| Prépare les courriers | Relisez et envoyez |
| Signale un sujet délicat | Décidez s'il doit être écrit |
| Garde une copie ou la référence des documents | Choisissez lequel des deux |
| Tient les pistes à jour | Décidez de toute publication |

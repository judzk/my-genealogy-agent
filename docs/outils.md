# Outils

Les scripts sont dans `template/tools/`. Ils n'ont besoin que de Node.js et ont été testés sous Windows avec Node 24 et sous macOS avec Node 26.

| Commande | Rôle |
|---|---|
| `node tools/data.mjs check` | Refuse les données incohérentes et signale les invraisemblances |
| `node tools/data.mjs docs` | Génère `docs/ancetres.md` et `docs/sources.md` |
| `node tools/data.mjs registers <texte>` | Liste les registres déjà utilisés |
| `node tools/data.mjs backup` | Copie `donnees.js` dans `sauvegardes/` |
| `node tools/apply.mjs <modification.mjs>` | Sauvegarde, modifie, contrôle, et restaure si le contrôle échoue |
| `node tools/blind.mjs S1 S2` ou `<nombre>` | Prépare une relecture à l'aveugle |

## Ce que `check` refuse

Une affirmation sans niveau ou sans source, un fait « prouvé » sans acte, un témoignage appuyé sur une simple piste, une filiation incohérente avec la numérotation, un identifiant en double, une date mal formée, une image absente, une référence vers une personne, une source ou un lieu inconnus, un lieu sans coordonnées, une personne vivante dans `highlights`.

Il **signale sans bloquer** les invraisemblances, comme une mort avant la naissance ou un parent trop jeune, un mariage enregistré chez un seul des deux époux, et les doublons possibles (même nom, naissances compatibles, ou baptême dans les trois mois qui suivent la naissance) : un acte peut surprendre et être vrai. Sans date de décès, il se sert de l'inhumation.

Il vérifie qu'un acte est cité, pas que l'acte dit bien ce qu'on lui fait dire. Un mariage dont le conjoint n'est pas renseigné (`spouse`) n'est pas contrôlé chez l'autre époux. Les doublons ne sont cherchés qu'entre des fiches qui ont une naissance ou un baptême daté : sans date, l'absence d'avertissement ne prouve rien.

## La lignée incertaine

Dans `docs/ancetres.md`, la dernière colonne ajoute « lignée incertaine depuis N » quand la filiation de l'ancêtre N, plus bas dans la lignée, est une hypothèse. Une phrase en tête donne le nombre de lignes concernées. Le niveau de chaque lien ne change pas, et un lien fondé sur un témoignage ne déclenche pas la marque.

## Modifier les données

Écrivez un petit fichier dans `edits/` (ignoré par Git), relisez-le, puis passez-le à `apply.mjs`. Avec la famille fictive du modèle :

```js
export default ({ P, addPerson, event }) => {
  const id = addPerson({ sosa: [4], surname: 'MODÈLE', given: 'Zéphyr', sex: 'M', nameLevel: 'testimony', nameSources: ['S2'] });
  P('I2').father = { id, level: 'testimony', sources: ['S2'] };
  event(id, { type: 'occupation', text: 'Horloger.', level: 'testimony', sources: ['S2'] });
};
```

- Ce fichier est du code exécuté avec vos droits : ne lancez que ce que vous avez relu.
- `living` vaut `false` par défaut. Écrivez `living: true` pour une personne vivante.
- Le niveau vaut `proven` par défaut ; le contrôle le refuse si aucun acte n'est cité.

## Format de `donnees.js`

Des commentaires sont possibles avant `window.FAMILY = `. Après, c'est du JSON strict, terminé par `;`. Voir [`donnees.exemple.js`](../template/donnees.exemple.js).

| Champ | Valeurs |
|---|---|
| `level` | `proven`, `testimony`, `hypothesis` |
| `kind` (source) | `record`, `testimony`, `lead` |
| `type` (événement) | `birth`, `baptism`, `marriage`, `death`, `burial`, `occupation`, `residence`, `military`, `other` |
| `date` | `1890-03-12`, `1890-03`, `1890`, `~1890`, `<1890`, `>1890` |

Identifiants : `I12` pour une personne, `S34` pour une source, `P5` pour un lieu. `story` (récit) et `highlights` (faits marquants) sont facultatifs et peuvent rester vides : ils alimentent une application de visualisation qui n'est pas dans ce dépôt.

## Relecture à l'aveugle

- `blind.mjs` s'appuie sur le nommage `AAAA-MM-JJ Type - NOM Prénom - Lieu.jpg`. Avec un autre format, le nom d'une personne peut apparaître dans la liste.
- Donnez au relecteur la liste et le dossier d'images, pas le chemin de la clé. Rien ne l'empêche techniquement de l'ouvrir : l'aveugle repose sur la consigne.
- Supprimez ensuite les copies, qui restent dans le dossier temporaire du système.

## Tests

Depuis la racine de ce dépôt : `node --test tests/tools.test.mjs`. Ils utilisent la famille fictive, dans un dossier temporaire.

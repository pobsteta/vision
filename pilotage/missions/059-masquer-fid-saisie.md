# Mission 059 — Masquer le `fid` dans le formulaire de « Saisie terrain »

> Fiche rédigée par Claude (orchestrateur) le 7 décembre 2026, sur demande de Pascal du même jour : « Dans la couche de saisie
> "Saisie terrain", le fid est affiché en grisé sur le formulaire, peux-tu le masquer ? ». Une mission = une phrase = une branche = une PR.

## Mission

**En une phrase :** dans `vision.qgz`, le champ `fid` de la couche « Saisie terrain » n'apparaît plus dans le formulaire de saisie de
QField (widget d'édition `Hidden`), sans rien changer à la table ni à la clé.

## Réalisation

- `outils/projet-modele.mjs`, `maplayerSaisie()` : widget du `fid` en `<editWidget type="Hidden">` ; la colonne reste dans la table,
  sa contrainte et son caractère non éditable sont gardés. Mettre `docs/spec.md` § 5 (tableau des champs) en accord.
- Régénérer `vision.qgz` avec `node outils/projet-modele.mjs` (déterministe, `vision_id` par défaut inchangé) ; **ne pas** laisser de
  `saisie.gpkg` modifié dans le commit s'il n'a pas changé de contenu logique (restaurer comme en 058).
- Tests rouges d'abord (widget `Hidden` du `fid`, les autres champs inchangés) ; tout `node --test` vert (les 2 rouges `pyproj`
  préexistants exceptés, à signaler).

## L'Homme

- **Agent :** `dev`, puis `relecteur`.
- **Ce qui ne lui est pas demandé :** la table des codes des forêts (060) ; le plugin (pas de changement de version) ; les autres champs.

## Harnais

- **Peut :** `outils/projet-modele.mjs`, `vision.qgz`, `docs/spec.md` § 5, tests.
- **Ne doit pas :** affaiblir un test ; toucher à `main`.

## Terrain

- **Échantillon que Pascal vérifiera :** sur le Samsung, après copie du nouveau `vision.qgz`, la saisie d'un point n'affiche plus le `fid`.

## Qui veille, qui tranche

- **Relecteur :** `relecteur`, puis Pascal. Critère d'arrêt : 3 allers-retours.
- **Qui tranche :** Pascal (PR).

## Statut (ajout du 7 décembre 2026)

- **En relecture.** Réalisée par le `dev` (tests rouges c5ab25e, réalisation 311d03f) : `fid` en widget `Hidden` dans `vision.qgz` ; `docs/spec.md` § 5 (tableau des champs) en accord (vérifié par l'archiviste). Le README ne décrit pas le formulaire : rien à changer. 1 219 verts à la réalisation, 2 rouges `pyproj` préexistants.
- **Reste** : relecture (`relecteur`), PR vers `main` (Pascal) ; essai sur le Samsung après copie du nouveau `vision.qgz` (le `fid` n'apparaît plus à la saisie).

## Clôture (7 décembre 2026)

- Fusionnée sur `main` (PR #76), clôturée par Pascal (« Tout est parfait. Tu peux tout clôturer »). Essai du formulaire sur le Samsung non rapporté.

# Mission 058 — Forêts publiques (© ONF) au-dessus des Parcelles forestières (© ONF)

> Fiche rédigée par Claude (orchestrateur) le 3 décembre 2026, sur demande de Pascal du même jour (« que la couche ONF soit au-dessus
> de la couche parcelle »), précisée par Pascal : il s'agit, dans le groupe « ONF Cache » de `vision.qgz`, de placer « Forêts publiques
> (© ONF) » au-dessus de « Parcelles forestières (© ONF) ». Une mission = une phrase = une branche = une PR.

## Mission

**En une phrase :** dans `vision.qgz`, l'ordre du groupe « ONF Cache » devient, du dessus au dessous : Points de secours (© ONF),
Forêts publiques (© ONF), Parcelles forestières (© ONF) — dans l'arbre des couches comme dans l'ordre de rendu.

## Réalisation

- Ordre de `COUCHES_ONF` dans `outils/projet-modele.mjs` (et son commentaire « Du dessus au dessous ») ; régénérer `vision.qgz`
  avec `node outils/projet-modele.mjs` (déterministe, `vision_id` par défaut inchangé).
- Tests rouges d'abord : `tests/couches-onf-projet-modele.test.mjs` (arbre et ordre de rendu) et ce qui en dépend
  (`tests/outil-projet-modele.test.mjs`…). Tout `node --test` vert.
- Vérifier que le plugin ne dépend pas de l'ordre des couches du groupe (il les trouve par marque `vision/cache`, `vision/couche`).

## L'Homme

- **Agent :** `dev`, puis `relecteur`.
- **Ce qui ne lui est pas demandé :** la place des couches importées d'un zip ; les styles ; la version du plugin (pas de changement de plugin).

## Harnais

- **Peut :** `outils/projet-modele.mjs`, `vision.qgz`, tests.
- **Ne doit pas :** affaiblir un test ; toucher à `main`.

## Terrain

- **Échantillon que Pascal vérifiera :** sur le Samsung, après copie du nouveau `vision.qgz`, les contours des forêts publiques
  passent au-dessus des parcelles forestières.

## Qui veille, qui tranche

- **Relecteur :** `relecteur`, puis Pascal. Critère d'arrêt : 3 allers-retours.
- **Qui tranche :** Pascal (PR).

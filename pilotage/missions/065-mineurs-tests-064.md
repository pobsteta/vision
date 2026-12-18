# Mission 065 — Trois mineurs des tests de la 064

> Fiche rédigée par Claude (orchestrateur) le 18 décembre 2026, sur la demande de Pascal (« corrige les trois mineurs des
> tests de la 064 », même jour). Mineurs relevés par le `relecteur` de la 064 (journal du 18 décembre 2026). Équipe : `dev`
> puis `relecteur`, comme la 064. Une mission = une phrase = une branche = une PR.

## Mission

**En une phrase :** les tests de la 064 prouvent ce qu'ils annoncent : l'affectation des deux contextes à `contexteImport(id)`
est figée par un test, le titre périmé du test de `fuite-couches-049` est corrigé, et les messages recueillis par `monde()` dans
`contexte-import-064` sont vérifiés.

## Réalisation

1. **a)** `tests/contexte-import-064.test.mjs` (ou le test de forme le plus proche) : un test fige, dans `zipRecu` de
   `plugin/Vision.qml`, que le contexte du fichier seul et celui du zip sont chacun obtenus par `contexteImport(id)` (aujourd'hui,
   seuls le nombre d'appels et les arguments de `importerZip(cz)` / `importerFichier(cf)` sont vérifiés).
2. **b)** `tests/fuite-couches-049.test.mjs:293` : le titre dit encore « importerZip et demarrerProjet » ; il doit dire ce que le test
   vérifie depuis la 064 (`contexteImport`, donc les deux imports, et `demarrerProjet`). Assertions inchangées.
3. **c)** `tests/contexte-import-064.test.mjs` : la variable `msgs` de `monde()` est remplie mais jamais vérifiée ; chaque test du cas 8
   vérifie les messages attendus (textes exacts produits par la logique : « Couche retirée : … », « Copie effacée : … », « La copie …
   sert encore à … », « Copie conservée sur l'appareil : … »), ou `msgs` est retirée si un test n'en a pas l'usage.

## L'Homme

- **Agent :** `dev` (sonnet), puis `relecteur` (opus).
- **Ce qui ne lui est pas demandé :** toucher à `plugin/` (aucun changement de code ni de version : le plugin reste 0.16.1) ; affaiblir
  un test ; réécrire le journal.

## Harnais

- **Peut :** `tests/contexte-import-064.test.mjs`, `tests/fuite-couches-049.test.mjs`, cette fiche.
- **Ne doit pas :** toucher à `plugin/`, à `main`, à un texte validé.

## Terrain

Aucun : tests seuls, plugin inchangé.

## Qui veille, qui tranche

- **Relecteur :** `relecteur`. Critère d'arrêt : 3 allers-retours.
- **Qui tranche :** Pascal (PR).

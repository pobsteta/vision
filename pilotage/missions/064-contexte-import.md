# Mission 064 — Un seul contexte d'import dans Vision.qml

> Fiche rédigée par Claude (orchestrateur) le 18 décembre 2026, sur la demande de Pascal (« termine les 3 points restés
> ouverts », même jour) : mineur d) du relecteur de la 063, mise en commun reportée par Pascal à la fusion de la 063.
> Équipe : celle de la 063 (`dev` puis `relecteur`), sur l'ordre de Pascal. Une mission = une phrase = une branche = une PR.

## Constat

`plugin/Vision.qml` prépare deux fois le même objet de services pour la logique : dans `zipRecu` pour `Logique.importerZip`
et pour `Logique.importerFichier` (environ 25 lignes recopiées). Les deux copies diffèrent déjà (`libererCouche` passé tel quel
d'un côté, enveloppé de l'autre) et divergeront à la prochaine mission qui ajoute un service.

## Mission

**En une phrase :** une seule fonction de `Vision.qml` prépare les services communs aux deux imports (zip et fichier seul),
sans rien changer au comportement ; on y ajoute pour le zip seulement ce qui lui est propre (`octets`, `lireTexte`,
`retirerLeZipDeLaCarte`, `nomZip`) et pour le fichier seul `nomFichier`, `retirerLeFichierDeLaCarte`.

## Réalisation

- **Code** : une fonction (par exemple `contexteImport(id, …)`) dans `plugin/Vision.qml` ; `zipRecu` l'utilise pour les deux
  voies. Le fichier seul n'est **toujours jamais lu en mémoire** : ni `octets` ni `lireTexte` dans son contexte.
- **Tests** : les tests existants qui figent la forme actuelle (objet littéral dans `zipRecu`, deux occurrences de
  `libererCouche: libererCouche,`, enveloppe de `libererCouche`) sont **adaptés à la nouvelle forme sans rien affaiblir** : ce qu'ils
  prouvaient (chaque service passé, aucune lecture en mémoire pour le fichier seul) doit rester prouvé. Chaque test modifié est
  nommé dans le rendu, avec ce qu'il prouvait avant et après.
- **Tests de non-régression du cas 8** (écart vu à l'essai de la 063, non reproduit) : sous Node, les enchaînements import d'un zip
  et d'un fichier de même nom de base, dans les deux ordres, retrait des couches dans les deux ordres, réimport du fichier : à la
  fin, aucune copie ni GeoPackage ne reste. Un cas où `rmFile` refuse d'effacer la copie : le message le dit (« Fichiers restés… »
  ou le message existant d'`effacerCopie`), la copie reste, le registre est à jour.
- **Version du plugin : 0.16.1** (comportement inchangé).

## L'Homme

- **Agent :** `dev` (sonnet), puis `relecteur` (opus).
- **Ce qui ne lui est pas demandé :** changer un comportement ou un texte ; toucher à la logique (`vision-logique.mjs`) sauf si un
  test de non-régression du cas 8 révèle un défaut (alors : s'arrêter et remonter) ; la casse Android.

## Harnais

- **Peut :** `plugin/Vision.qml`, `plugin/metadata.txt`, `tests/`, `README.md` (version si un test l'exige), `pilotage/missions/064-…`.
- **Ne doit pas :** affaiblir un test ; toucher à `main` ; changer un texte validé.

## Terrain

- **Échantillon que Pascal vérifiera :** sur le Samsung, plugin 0.16.1 : un zip (`Serre_EA2026`) et un fichier seul s'importent
  et se retirent comme en 0.16.0.

## Qui veille, qui tranche

- **Relecteur :** `relecteur`, puis Pascal. Critère d'arrêt : 3 allers-retours.
- **Qui tranche :** Pascal (PR).

## Statut (ajout du 18 décembre 2026, réalisation par `dev`)

- **Réalisée, en attente de relecture** (branche `mission/064-contexte-import`). Tests d'abord (commit f2fda45, `tests/contexte-import-064.test.mjs`, 11 tests), puis le code. Plugin **0.16.1** (`metadata.txt`, `VERSION`, README ; seule la valeur change dans les tests qui figent la version).
- **Fait** : `contexteImport(id)` dans `plugin/Vision.qml` prépare les 22 services communs ; `zipRecu` l'appelle pour les deux voies et y ajoute `nomFichier` + `retirerLeFichierDeLaCarte` (fichier seul) ou `nomZip`, `octets`, `lireTexte`, `retirerLeZipDeLaCarte` (zip). Le contexte commun n'a ni `octets` ni `lireTexte`. `libererCouche` est désormais passé tel quel aux deux voies (l'enveloppe du fichier seul ne faisait qu'écarter une valeur de retour que la fonction ne rend pas). Aucun texte ni comportement changé.
- **Cas 8** : sept tests (quatre ordres d'import/retrait, réimport du fichier, `zip` indéfini et `fichier` nul, `rmFile` qui refuse) : tous verts, aucun défaut de la logique ; l'écart de la 063 n'est pas reproduit.
- **Tests adaptés, sans rien affaiblir** : `bibliotheque-052` (bibliothèque passée : cherchée dans `zipRecu` avant, dans `contexteImport` après) ; `lecture-formats-dev` (`tablesGpkg` branché) et `style-gpkg-047` (`styleGpkg` branché) : idem ; `retrait-nettoyage` (`existe` branché : avant sur l'appel `importerZip`, après sur `contexteImport`, et en plus `importerZip` et `importerFichier` reçoivent ce contexte) ; `fichier-seul-063` (enveloppe de `retirerLeFichierDeLaCarte` : forme littérale remplacée par l'affectation `cf.retirerLeFichierDeLaCarte = …`, même corps) ; `fuite-couches-049` (deux `libererCouche: libererCouche,` : avant importerZip + démarrage, après contexteImport + démarrage, donc le fichier seul est couvert aussi ; non modifié).

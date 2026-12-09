# Mission 061 — Forêts publiques sans étiquette, table des codes retirée, règle UG retirée

> Fiche rédigée par Claude (orchestrateur) le 9 décembre 2026, sur demande de Pascal du même jour : « Peux-tu supprimer l'affichage
> du code forêt ccod_frt sur la couche Forêt ONF, elle ne doit rien afficher. Supprime aussi le fichier csv et donc la jointure.
> Vérifie que dans le README.md que tout est à jour et qu'on ne fait plus référence aux UG et que la façon de mettre à jour le projet
> et le plugin est juste ». **Revient sur les missions 057 et 060** (codes courts des forêts) ; ne les efface pas de la mémoire.
> Une mission = une phrase = une branche = une PR.

## Décisions de Pascal (9 décembre 2026)

- **Forêts publiques (© ONF)** : **aucune étiquette** (ni code court, ni `iidtn_frt`). Symbole et couleurs inchangés.
- **Table des codes retirée** : le CSV `plugin/donnees/codes_forets_onf.csv`, le module généré `plugin/vision-codes-forets.mjs`, la
  jointure (`get_feature` vers la couche-table `codes_forets` de `vision.qgz`), le remplissage à l'ouverture (060), l'import d'un CSV de
  codes par zip (057), et la table livrée dans `projet-vision.zip`.
- **Un `.csv` dans un zip, même avec `ID_NAT_FRT` et `CODE_FRT`** : **ignoré sans message**, comme tout autre fichier non pris en
  charge. Aucun nouveau texte affiché. Un `codes_forets.gpkg` déjà présent sur un appareil reste, inutilisé (pas d'effacement).
- **Règle de style « UG » retirée partout** (réponse de Pascal : « Retirer la règle UG partout ») : la règle par nom UG du plugin
  (`plugin/vision-styles.mjs`, `CHAMPS_CODE.UG`, motif `^ug…`), et ses mentions dans le README, la spec § 5, `docs/preparer-son-zip.md`
  et le brief (par un **ajout daté**, le brief n'est pas réécrit). Une couche nommée `UG` prend désormais le style par défaut de QGIS
  (ou la règle par champs si elle s'applique). **Le style `RDF_UG` de la bibliothèque reste** (25 styles, inchangé). Parcelles, FRT et
  ProdBois / Relevés inchangés.

## Mission

**En une phrase :** la couche « Forêts publiques (© ONF) » n'affiche plus aucune étiquette, la table des codes des forêts (CSV,
module, jointure, import, livraison) disparaît du plugin et du projet modèle, et la règle de style UG disparaît du plugin et de la doc.

## Réalisation

- **Style des forêts** : l'étiquette est désactivée dans le style adapté `FOR_PUBL_FR` (`plugin/empaqueter.mjs` `adapterStyleOnf`,
  puis régénérer `plugin/vision-styles-onf.mjs` par `node plugin/empaqueter.mjs --styles-onf`) : `labelsEnabled="0"` (ou retrait des
  `<labeling>`), le `.qml` source de Pascal (`docs/referentiels/brut/onf/RDF_FRT.qml`) n'est **jamais modifié**. Le cache ONF écrit
  ce style à côté du GeoPackage : vérifier qu'un cache déjà présent reprend le nouveau style (ou dire dans le rendu ce qu'il faut faire).
- **`vision.qgz`** (`outils/projet-modele.mjs`) : plus de `maplayer` des codes, plus d'expression `get_feature`, étiquette absente
  sur les forêts ; régénérer `vision.qgz` (`vision_id` inchangé, `saisie.gpkg` intact, comme la 058).
- **`projet-vision.zip`** (`outils/zips-projet-modele.mjs`) : plus de `codes_forets.gpkg` ; la mise à jour (`vision.qgz` seul) inchangée.
- **Plugin** : retirer de `plugin/vision-logique.mjs` et `plugin/Vision.qml` tout le code 057/060 (reconnaissance du CSV, contrôle,
  bascule, reprise, remplissage, `coucheDesCodes`, gardes propres à la table) ; retirer `vision-codes-forets.mjs` de `FICHIERS_PLUGIN`
  et la commande `--codes-forets`. Garder ce qui sert encore au cache ONF.
- **Workflows** : `release-projet-modele.yml` ne surveille plus `plugin/donnees/**` ; notes de release sans la table des codes.
  `release-plugin.yml` : ajouter le déclencheur de la branche de mission pour la préversion `plugin-essai` (README § 4), à retirer avant fusion.
- **Tests** rouges d'abord : la forêt n'a pas d'étiquette ; aucun fichier ni aucune référence `codes_forets` dans le plugin, `vision.qgz`
  et `projet-vision.zip` ; un CSV à `ID_NAT_FRT;CODE_FRT` dans un zip est ignoré sans ligne de message ; une couche `UG` ne prend plus
  de règle du manuel. Supprimer `tests/codes-forets-057.test.mjs` et `tests/codes-forets-livres-060.test.mjs` est permis **parce que la
  fonction est retirée** ; aucun autre test n'est affaibli. La garde « aucune donnée de l'ONF dans le dépôt » est **gardée** (et
  renforcée : plus d'exemption pour `plugin/donnees/`).
- **Version du plugin : 0.14.0** (`plugin/metadata.txt` et `VERSION`), README § 3 aligné (`tests/readme.test.mjs`).
- **Mémoire** (par l'`archiviste` après le `dev`) : README (retrait de la section « Mettre à jour les codes des forêts », du `.csv`
  des formats, de la ligne UG du tableau des styles et des exemples UG ; **vérifier que « Mettre le projet à jour », « Installer le
  plugin » et « Mettre à jour un appareil déjà en service » sont justes** contre les workflows et `outils/`), `docs/spec.md`
  (§§ 3.1, 3.3, 3.6, 4, 5 : ajouts datés), `docs/referentiels/codes-forets-onf.md` (bandeau « retiré le 9 décembre 2026 »),
  `docs/preparer-son-zip.md`, ADR 0010 (amendement daté), `docs/brief.md` (ajout daté sur UG).

## L'Homme

- **Agent :** `dev`, puis `archiviste`, puis `relecteur`.
- **Ce qui ne lui est pas demandé :** toucher aux parcelles et aux points de secours ; retirer `RDF_UG` de la bibliothèque ; effacer
  `codes_forets.gpkg` sur les appareils ; réécrire le journal.

## Harnais

- **Peut :** `plugin/`, `outils/`, `tests/`, `vision.qgz`, `.github/workflows/`, `docs/`, `README.md`.
- **Ne doit pas :** afficher un nouveau texte ; affaiblir un test hors des deux fichiers de la fonction retirée ; modifier les `.qml`
  bruts de Pascal ; toucher à `main`.

## Terrain

- **Échantillon que Pascal vérifiera :** sur le Samsung, après mise à jour du plugin 0.14.0 et copie du nouveau `vision.qgz`, puis un
  nouveau cache ONF : la forêt de la Serre s'affiche sans aucune étiquette ; un zip `UG.shp` s'affiche au style par défaut.

## Qui veille, qui tranche

- **Relecteur :** `relecteur`, puis Pascal. Critère d'arrêt : 3 allers-retours.
- **Qui tranche :** Pascal (PR).

## Statut (ajout du 9 décembre 2026)

- **En relecture.** Réalisée par le `dev` (tests rouges c35fa05, réalisation 8f1fc27) : plugin 0.14.0, forêts publiques sans étiquette, table des codes retirée, règle UG retirée du plugin.
- **Mémoire à jour** le 9 décembre 2026 (archiviste) : README (sections 1, 2, 3, 4 : zips, mise à jour du projet et du plugin, ordre, passage à la 0.14.0, plus de codes des forêts ni d'UG) ; `docs/spec.md` §§ 3.1, 3.3, 3.6, 4, 5 (ajouts datés ; ligne UG du tableau § 5 barrée) ; `docs/preparer-son-zip.md` ; `docs/referentiels/codes-forets-onf.md` (bandeau) ; ADR 0010 (amendement daté) ; `docs/brief.md` (ajout daté).
- **Reste ouvert** : relecture (`relecteur`) puis PR (Pascal) ; retirer de `release-plugin.yml` le déclencheur de la branche de mission avant fusion ; `CLAUDE.md` à corriger par Pascal (lignes qui citent UG, proposées par l'orchestrateur) ; essai sur le Samsung (forêt sans étiquette après un nouveau cache ; mise à jour du plugin par la même adresse ; un cache déjà présent perd-il l'ancienne étiquette sans être refait ? non prouvé).

## Statut (ajout du 9 décembre 2026, clôture)

- **Terminée.** PR #80 fusionnée sur `main` (732bd07) ; releases `plugin-v0.14.0` et `projet-modele` publiées le 9 décembre 2026. Pascal : « tout est ok » après l'essai sur le Samsung ; mission clôturée.
- **Gardé pour mémoire** : détail de l'essai non rapporté (forêt sans étiquette avant et après un nouveau cache, UG.shp au style par défaut) ; `CLAUDE.md` cite encore UG (styles du manuel, cas de test de référence), à corriger par Pascal s'il le souhaite.

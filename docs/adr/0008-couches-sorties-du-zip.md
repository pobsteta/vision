# ADR 0008 — Couches sorties du zip, avec leur style écrit à côté

- **Date :** 2026-11-04
- **Statut :** **acceptée par Pascal le 4 novembre 2026**, après la critique du
  `contradicteur` et l'essai du prototype n° 3 (voie `saveVectorLayerAs`)
- **Proposée par :** Claude (orchestrateur)
- **Tranchée par :** Pascal
- **Amende :** ADR 0003 (lecture dans le zip par `/vsizip/`)

## La décision en une phrase

Le plugin ne lit plus les couches **dans** le zip : il sort chaque couche à charger (tous ses
fichiers : `.shp`, `.shx`, `.dbf`, `.prj`, `.cpg`, ou le `.geojson`, le `.gpkg`, le `.tif`)
dans `<dossier du projet>/cerf-imports/<nom du zip>/`, écrit **à côté et avant le
chargement** le `.qml` du style (celui du zip s'il existe, sinon celui de la règle du
manuel), puis la charge depuis le disque ; QGIS applique alors ce style tout seul.

## Contexte

- QField 4.3.7 n'offre à un plugin aucune fonction pour poser un style sur une couche
  (`setRenderer`, `setLabeling`, `loadNamedStyle` non exposés à QML : dev de la 010,
  acquéreur, dev de la 023, d'après les sources de QField et de QGIS).
- QGIS charge au constructeur de la couche le style par défaut : un `.qml` de même nom
  **à côté d'un fichier sur disque**, ou la table `layer_styles` d'un GeoPackage.
- Prototype n° 2 sur le Samsung de Pascal (fiche 023, 4 novembre 2026) : couche sortie du zip
  avec son `.qml` écrit avant : couleurs **et** étiquettes (1a, 1b oui) ; couche lue en
  `/vsizip/` avec le `.qml` dans le zip : **style par défaut** (2 non) ; GeoPackage
  `layer_styles` : oui (3a, 3b) ; `.qml` écrit après le chargement : ignoré (4) ; style gardé
  à la réouverture, couche rechargée depuis le disque (5).
- Le prototype n'a extrait que des entrées **stockées** ; les zips réels sont compressés
  (deflate) : il faut un décompresseur en JavaScript (mission 026).

## Ce qui change

1. **Import** : copie du zip dans `cerf-imports/` (inchangé, sous nom provisoire : 014) ;
   lecture de son répertoire ; pour chaque couche retenue, extraction de ses fichiers dans
   `cerf-imports/<nom du zip>/` (dossier remplacé en entier à un réimport réussi) ;
   `.qml` écrit à côté ; contrôles (012) sur la couche ouverte depuis le disque ; ajout à la
   carte.
2. **Registre** (ADR 0003) : `chemin` relatif au fichier extrait, plus `chemin_vsi`.
3. **Réouverture** : rechargement depuis les fichiers extraits ; le zip n'est plus relu.
4. **Retrait** : effacement des fichiers extraits de la couche (ADR 0007 à étendre au
   dossier `cerf-imports/<nom du zip>/` et aux extensions des couches et du `.qml`).
5. **Lecture seule** : inchangée (couches posées `readOnly`).

## Le crible FRANCE

| Lettre | Question | Réponse | Ce que ça coûte | Prêts à payer ? |
|---|---|---|---|---|
| **F**rugale | Plus simple ? | Seule voie prouvée pour les couleurs du manuel ; un mécanisme de QGIS, pas de code de rendu. | Un extracteur (inflate) écrit pour Cerf. | à trancher par Pascal |
| **R**esponsable | Qui fait quoi ? | Le plugin seul ; JFC ne change rien à ses zips. | — | oui |
| **A**nticiper | Imprévu ? | Zip compressé non lisible tant que la 026 n'est pas livrée ; GeoTIFF lourd à extraire ; place doublée (zip + fichiers) ; extraction interrompue. | Place sur l'appareil ; temps d'import. | à mesurer (critère 1 : 2 min) |
| **N**ovateur | Idées écoutées ? | Quatre voies essayées (pose directe, `.qml` dans le zip, `.qml` voisin, `layer_styles`). | — | — |
| **C**oût | Dépense inutile ? | Effacer le zip après extraction réussie réduirait la place (à trancher). | — | à trancher |
| **É**cologique | Réutilisation ? | Extracteur et pose du style réutilisables par d'autres plugins QField. | — | — |

## Valeurs sacrifiées

- **Place sur l'appareil** : zip et fichiers extraits (sauf si le zip est effacé après
  extraction).
- **Temps d'import** sur les gros GeoTIFF : à mesurer avec le zip `lourd` (critère 7).

## Questions ouvertes (pour Pascal, après la critique)

1. Garder ou effacer la copie du zip après une extraction réussie ?
2. GeoTIFF de 200 Mo : extraire aussi, ou le lire dans le zip sans style (pas de `.qml` pour
   un raster dans le manuel) ?
3. GeoPackage : extraire le fichier et écrire `layer_styles`, ou un `.qml` voisin ?

## Question de contrôle

On saura que la décision tient quand le zip `Serre_EA2026` de JFC, compressé, importé hors
ligne, montre UG, Parcelles et FRT aux couleurs du mail de JFC en 2 minutes au plus, et les
garde à la réouverture du projet.

## Critique du contradicteur et arbitrages de Pascal (4 novembre 2026)

Critique : voie plus simple vue dans QField 4.3.7, `LayerUtils.saveVectorLayerAs(layer,
filePath, driverName, filterExpression)` : ouvrir la couche en `/vsizip/` (GDAL décompresse),
la contrôler (012), la réécrire dans `cerf-imports/`, écrire le `.qml` à côté, la charger ;
`.qml` voisin inopérant pour un GeoPackage à plusieurs tables (QGIS cherche `<fichier>.qml`) ;
retrait et réimport sans listage ni renommage dans l'API des plugins (dossier neuf par import,
liste des fichiers au registre, ADR 0007 à étendre à `.qml`, `-wal`, `-shm`, `.aux.xml`) ;
`.qml` du zip à contrôler par le plugin avant de l'écrire (QGIS le charge en silence) ; `.qml`
à côté du zip : voie vue, non retenue (un style par zip).

Arbitrages de Pascal :
1. **Essai court d'abord** de la voie `saveVectorLayerAs` sur le Samsung (prototype n° 3,
   mission 027) ; la mission 026 (inflate) attend son résultat.
2. **Garder la copie du zip** dans `cerf-imports/` (réparation, réimport).
3. **GeoTIFF : restent lus dans le zip**, style par défaut, en tranche 1.
4. **GeoPackage à plusieurs tables : une table par fichier**, chacune avec son `.qml` voisin.

L'ADR reste **proposée** jusqu'au résultat du prototype n° 3.

## Décision finale (Pascal, 4 novembre 2026, après le prototype n° 3)

Prototype n° 3 sur le Samsung (fiche 027) : Shapefile, GeoPackage à deux tables et GeoJSON
**compressés**, ouverts en `/vsizip/`, réécrits par `LayerUtils.saveVectorLayerAs` dans
`cerf-imports/…`, `.qml` écrit à côté avant le chargement : couleurs, étiquettes et accents
justes ; annexes effaçables. **La voie retenue est celle-ci** pour les vecteurs : la couche est
contrôlée (012) depuis `/vsizip/`, réécrite en GeoPackage (une table par fichier), stylée par son
`.qml` voisin, chargée en lecture seule. Les GeoTIFF restent lus dans le zip. La copie du zip est
gardée. La mission 026 (décompresseur) est **abandonnée**. Valeur sacrifiée ajoutée : la
fidélité au format d'origine (un Shapefile devient un GeoPackage). À faire : amender l'ADR 0003,
l'ADR 0007 (effacement des `.gpkg`, `.qml` et annexes dans `cerf-imports/`) et la spec § 3.3.

## Arbitrages du 4 novembre 2026 (mission 032 : messages et ancien .qml)

Ajout daté ; rien ci-dessus n'est modifié. Les textes des messages ne sont pas recopiés ici :
source unique, spec § 4 et § 5.

1. **Ancien `.qml` voisin effacé avant l'écriture**, puis on vérifie qu'il a disparu, qu'il y
   ait ou non un style à poser (sinon un `.qml` d'un import précédent s'appliquerait en silence).
   Refus et avertissements qui en découlent : spec § 5.
2. **Nom dans les messages** : le chemin complet tel qu'il est dans le zip, pour tous les
   contrôles et tous les avertissements : spec § 4.
3. **GeoPackage dont les tables ne sont pas lisibles, ou sans table vecteur** : refus, jamais
   ouvert sans `layername`, jamais ignoré en silence : spec § 4. La façon de lire les tables
   hors ligne reste à l'étude (mission 030) ; elle n'est pas tranchée ici.

## Note datée (4 novembre 2026, ajout accepté par Pascal)

« Ce qui change » n° 1 décrit la voie par extraction, non retenue ; pour la voie retenue
(`saveVectorLayerAs`), le remplacement du dossier au réimport reste ouvert (mission 014, ADR 0007
amendée).

## Note du 5 novembre 2026 (ajout, rien n'est effacé)

Le `.qml` posé dans le zip n'est **pas pris en charge pour l'instant** : QField ne lit pas dans
`/vsizip/` avec `FileUtils.readFileContent`, le plugin ne peut donc pas lire ce `.qml`, applique la
règle du manuel et avertit (reporté, non abandonné, Pascal, 5 novembre 2026 ; état réel : spec § 5).
Cela précise la phrase de « La décision en une phrase » (« celui du zip s'il existe, sinon celui de la
règle du manuel ») et la ligne de la critique « `.qml` du zip à contrôler par le plugin avant de
l'écrire » : l'une et l'autre restent l'intention visée, non l'état actuel. Le texte d'origine est conservé plus haut.

## Amendement du 26 novembre 2026 (mission 014, décisions de Pascal ; ajout, rien n'est effacé)

Tranche la question laissée ouverte dans la note du 4 novembre 2026 et corrige « Ce qui change » n° 1
(« dossier remplacé en entier à un réimport réussi »), qui décrivait la voie par extraction. Pour la voie
`saveVectorLayerAs`, au réimport :

1. Le remplacement se fait **fichier par fichier** : chaque couche réimportée réécrit son `.gpkg`.
2. Les **annexes** `-wal`, `-shm`, `.aux.xml` d'une couche gardée sont **effacées avant sa réécriture**.
3. Si une annexe **résiste** à l'effacement, la couche est **gardée telle quelle** (rechargée depuis son
   ancienne copie).
4. Le **dossier vide est laissé** en place (variante B) : aucune fonction sûre ne l'efface
   (`removeDataset` ouvre une boîte de confirmation ; `removeFolder` et `FileUtils.deleteFiles` sont
   dangereux). Preuve : `docs/referentiels/effacer-dossier-qfield.md`.

Voir aussi l'amendement du même jour de l'ADR 0007. Le texte d'origine est conservé plus haut.

## Amendement du 18 décembre 2026 (mission 063, fichier seul ; ajout, rien n'est effacé)

**Statut : proposé par l'orchestrateur, accepté par Pascal le 18 décembre 2026** (rangement `_fichiers/` et registre de sorte « fichier » compris). Décidé par Pascal le
même jour : l'import d'un fichier seul, sans zip, entre dans le périmètre, par **un seul bouton**
(« Ajouter un zip ou un fichier ») qui trie par l'extension. Détail et textes : spec § 3.7.

**La décision en une phrase** : un `.geojson`, `.json`, `.gpkg`, `.tif` ou `.tiff` choisi seul est traité
**comme un zip qui ne contiendrait que lui** : même voie `saveVectorLayerAs` pour les vecteurs (ouverts sur
le disque au lieu de `/vsizip/`), même `.qml` voisin, même lecture seule ; le GeoTIFF est lu dans sa copie.
Le Shapefile reste en zip seulement.

**Ce qui change**

1. **Import** : copie du fichier dans `vision-imports/` par le sélecteur (inchangé) ; tri par l'extension ;
   couches vecteur réécrites dans `vision-imports/_fichiers/<nom du fichier>/` (dossier réservé, comme
   `_cache-onf`).
2. **Registre** (amende l'ADR 0003) : entrée de sorte « fichier », `{ fichier, couche, chemin, … }`, sans `zip`.
3. **Retrait** (amende l'ADR 0007) : mêmes effacements que pour un zip ; la copie du fichier est effacée quand
   plus aucune couche ne s'en sert.
4. **Mémoire** : le fichier n'est jamais lu en mémoire par le plugin ; le plafond de 100 Mo du zip ne
   s'applique pas.

**Le crible FRANCE**

| Lettre | Question | Réponse | Ce que ça coûte | Prêts à payer ? |
|---|---|---|---|---|
| **F**rugale | Plus simple ? | Réutilise toute la chaîne du zip ; pas de nouveau mécanisme. Un seul bouton. | Une branche par extension, une sorte de registre. | oui (Pascal, un seul bouton) |
| **R**esponsable | Qui fait quoi ? | L'agent n'a plus à zipper un GeoJSON ou un GeoTIFF reçu seul. | — | oui |
| **A**nticiper | Imprévu ? | Nom sans extension rendu par certains fournisseurs Android ; gros GeoTIFF copié par Android ; Shapefile choisi seul. | Messages clairs ; essai sur le Samsung. | à mesurer |
| **N**ovateur | Idées écoutées ? | Deux boutons écartés (Pascal) ; sélection de plusieurs fichiers écartée (le sélecteur n'en prend qu'un). | — | — |
| **C**oût | Dépense inutile ? | Garder la copie d'origine double la place d'un vecteur (comme pour le zip). | Place sur l'appareil. | oui : copie gardée (Pascal, 18 décembre 2026) |
| **É**cologique | Réutilisation ? | Même code d'ouverture, de contrôle et de style que le zip. | — | — |

**Valeurs sacrifiées** : le Shapefile seul (refusé, il reste en zip) ; la place d'une copie d'origine gardée.

**Question de contrôle** : on saura que la décision tient quand un `.geojson` ProdBois, un `.gpkg` de deux
tables et un GeoTIFF de 200 Mo, choisis un à un hors ligne sur le Samsung, s'affichent aux couleurs du manuel
(style par défaut pour le GeoTIFF) et reviennent à la réouverture du projet (spec § 6, critère 11).

Le texte d'origine est conservé plus haut.

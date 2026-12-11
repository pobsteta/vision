# Mission 062 — Tiges sans coordonnées valables retirées à l'import

> Fiche rédigée par Claude (orchestrateur) le 11 décembre 2026, sur l'issue
> [pobsteta/vision#84](https://github.com/pobsteta/vision/issues/84) de Pascal (même jour) : « Import de fichier points sans
> coordonnées plante l'application. Les 2 fichiers suivants contiennent des tiges sans coordonnées ou avec des coordonnées
> obsolètes : négatives, égale à 0 ou vide. Prends en compte ces cas en supprimant les tiges lors de l'import. »
> Les deux zips joints (`POUIVIGN_ProdBoisProduction_2027_BF_geojson.zip`, `POUIVIGN_2027_p11_p24_p28_BF_geojson.zip`) n'ont
> **pas pu être téléchargés** depuis la session (proxy : 403 sur les pièces jointes de GitHub) : les cas sont reconstitués
> d'après le texte de l'issue. Une mission = une phrase = une branche = une PR.

## Constat (lu dans le code, non reproduit sur le Samsung)

Le contrôle n° 5 (vraisemblance, `plugin/vision-controles.mjs`) juge l'**emprise de toute la couche**, lue sur la couche ouverte
dans le zip, avant la réécriture. Une seule tige à `(0, 0)`, à des coordonnées négatives en Lambert 93 ou sans géométrie suffit
à sortir l'emprise de la France métropolitaine : **toute la couche est refusée** (« Coordonnées incohérentes : système mal
déclaré ? »). Si l'application se ferme vraiment (plantage natif de GDAL ou QGIS), la cause n'est pas visible sans les fichiers :
non prouvé.

## Décision prise par l'orchestrateur, à confirmer par Pascal à la PR

« Négatives » ne peut pas être pris à la lettre en WGS84 : la longitude est négative à l'ouest de Greenwich (Bretagne, Pays de la
Loire, Aquitaine…), ces tiges sont bonnes. La règle retenue est donc celle du projet : **une tige est retirée si sa géométrie est
absente ou vide, ou si, reprojetée en EPSG:2154, elle tombe hors de l'emprise de vraisemblance** (`EMPRISE_VRAISEMBLANCE`). Cela
couvre 0, vide, et négatif en Lambert 93 ; en WGS84, (0, 0) et les latitudes négatives.

## Mission

**En une phrase :** à l'import d'une couche de **points** (tous formats vecteur du zip), les points sans coordonnées valables sont
retirés de la copie GeoPackage, la couche est chargée avec les autres et l'agent lit combien ont été retirés ; si aucun ne reste,
la couche est refusée comme aujourd'hui.

## Réalisation

- **Filtre à la réécriture** : `LayerUtils.saveVectorLayerAs(couche, chemin, "GPKG", expressionFiltre)` (QField 4.3.7,
  `qflayerutils.h` l. 254, `.cpp` l. 719-724 : `request.setFilterExpression`, lu par la mission 053,
  `docs/referentiels/cache-zone-qfield.md`). Expression construite en JavaScript pur (testable sous Node), avec l'authid lu de la
  couche, sans variable de contexte de couche, par exemple
  `with_variable('g', transform($geometry, '<authid>', 'EPSG:2154'), @g IS NOT NULL AND NOT is_empty(@g) AND x_min(@g) >= …)`.
- **Contrôle n° 5 sur la copie** pour une couche de points : ouverte dans le zip, contrôles 1 à 4 inchangés ; réécrite filtrée ;
  la copie est décrite et contrôlée (vraisemblance sur son emprise) ; nombre retiré = entités de la source − entités de la copie
  (comptage par itérateur, `compterEntites`). Couches de lignes et de polygones, GeoTIFF : **inchangés**.
- **Textes** (nouveaux, à valider par Pascal à la PR) : avertissement « `<couche>` : N point(s) sans coordonnées valables
  retiré(s) » ; si la copie n'a plus aucun point alors que la source en avait : refus avec le message existant
  `MESSAGE_INCOHERENT` (une couche tout entière hors de France reste un système mal déclaré). Une copie refusée est effacée comme
  les autres refus.
- **Tests rouges d'abord**, sous Node, sans QField : GeoJSON de points avec un point à `[0, 0]`, un à `[-5, -5]` en EPSG:2154, un
  sans géométrie (`"geometry": null`), un à `"coordinates": []`, et des points bons ; un point à longitude négative en WGS84 en
  Bretagne doit **rester** ; couche tout entière à (0, 0) refusée ; couche propre : aucun avertissement, rien de changé ; Vision.qml
  passe bien l'expression en 4ᵉ argument. Aucun test existant affaibli.
- **Version du plugin : 0.15.0** (`plugin/metadata.txt`, `VERSION` s'il existe, README aligné si un test l'exige).

## L'Homme

- **Agent :** `dev`, puis `relecteur`.
- **Ce qui ne lui est pas demandé :** filtrer les lignes et polygones ; lire le texte du GeoJSON (sur l'appareil, `lireTexte`
  rend `null`) ; toucher au cache ONF ; réécrire le journal.

## Harnais

- **Peut :** `plugin/`, `tests/`, `docs/spec.md` (ajout daté § 4), `pilotage/` (fiche, kanban, journal en ajout seul).
- **Ne doit pas :** affaiblir un test ; toucher à `main` ; mettre une donnée réelle de l'ONF ou de JFC dans le dépôt.

## Terrain

- **Échantillon que Pascal vérifiera :** sur le Samsung, plugin 0.15.0, les deux zips de l'issue n° 84 s'importent ; les tiges
  bonnes sont sur le fond IGN, le message dit combien ont été retirées ; l'application ne se ferme pas. Le 4ᵉ argument de
  `saveVectorLayerAs` n'est **pas prouvé sur le Samsung**.

## Qui veille, qui tranche

- **Relecteur :** `relecteur`, puis Pascal. Critère d'arrêt : 3 allers-retours.
- **Qui tranche :** Pascal (PR, textes, règle « négatives »).

## Statut (ajout du 11 décembre 2026, réalisation par `dev`)

- **Réalisée, en attente de relecture** (branche `claude/loving-meitner-4k5osx`). Tests rouges d'abord (commit 9e054a5), puis réalisation. Plugin **0.15.0** (`metadata.txt`, `VERSION`, README ; les 14 tests qui figent la version 0.14.0 passent à 0.15.0, seule la valeur change).
- **Fait** : filtre à la réécriture (`expressionPointsValables` dans `vision-controles.mjs`, 4ᵉ argument de `saveVectorLayerAs` dans `Vision.qml`), contrôle n° 5 jugé sur la copie filtrée pour une couche de points (marque `sansVraisemblance`, jamais pour lignes, polygones, GeoTIFF), comptage complet par `compterEntites(…, Infinity)` (service `nombreEntites`), copie refusée effacée, `docs/spec.md` § 4 (ajout daté).
- **Textes nouveaux** : « `<chemin>` : N point(s) sans coordonnées valables retiré(s) » ; refus total : « `<chemin>` : Coordonnées incohérentes : système mal déclaré ? » (message existant) ; « `<chemin>` : points illisibles, couche refusée » et « `<chemin>` : copie illisible après filtrage des points, couche refusée » (cas d'erreur de comptage).
- **Non prouvé** : le 4ᵉ argument de `saveVectorLayerAs` sur le Samsung ; l'expression QGIS (`with_variable`, `transform`, `is_empty`, `x_min`…) jamais évaluée par QGIS ici ; le plantage de l'issue n° 84 (zips non lus) ; une couche de points dont **toutes** les tiges n'ont pas de géométrie est de type « sans géométrie » côté QGIS et suit l'ancien chemin (refus n° 5 de la couche entière).

## Ajout du 11 décembre 2026 : les deux zips de l'issue lus, décisions de Pascal

- **Ce que contiennent les zips** (lus par l'orchestrateur, non versés au dépôt : données réelles) : un GeoJSON chacun, **sans membre
  `crs`** (WGS84), 198 et 200 tiges (`Point`) **plus 2 polygones** « Polygone du chantier » (`typeMarker` `POLY_CHANT`) dans le même
  fichier ; une seule tige fautive, `[-1, -1]`. La couche est donc **mêlée** (points et polygones) : QGIS ne la voit pas comme une couche
  de points, la réalisation ci-dessus ne s'y applique pas (ancien chemin, refus n° 5). Cause probable du plantage : couche de type
  géométrique inconnu dans QField (non prouvé).
- **Décision de Pascal (11 décembre 2026) : « Tiges seules ».** D'une couche mêlée qui contient des points, seuls les points sont
  importés ; les autres objets sont écartés et une ligne le dit (texte à valider par Pascal à la PR).
- **Décision de Pascal (11 décembre 2026) : filtre « si besoin seulement ».** Le contrôle n° 5 se fait d'abord sur la couche du zip,
  comme avant la mission ; le filtre n'est appliqué que si ce contrôle échoue sur une couche de points. Une couche propre suit
  exactement l'ancien chemin (réserve R1 du relecteur levée).
- **Réalisation demandée** : couche du zip de type géométrique autre que point, ligne, polygone : rouvrir la source avec
  `|geometrytype=Point` (paramètre d'URI du fournisseur OGR de QGIS, **non prouvé sur le Samsung**) ; si des points s'y trouvent, c'est
  cette couche qui est contrôlée et copiée, et le nombre d'objets écartés (source − points) est dit. Cas de test : fabriqué, de la même
  forme que les zips de l'issue (points WGS84, une tige à `[-1, -1]`, deux polygones), sans donnée réelle.

## Statut (ajout du 11 décembre 2026, aller-retour 1/3, réalisation par `dev`)

- **Réalisé** : tests rouges (commit « aller-retour 1 »), puis code. (1) Couche de type géométrique inconnu : rouverte avec `|geometrytype=Point` (`vuePointsDeLaCouche`) ; si elle a des points, elle seule est contrôlée et copiée ; ligne « `<chemin>` : N objet(s) autre(s) que des points écarté(s), seules les tiges sont importées » ; sans point, vue illisible ou service `nombreEntites` absent : ancien chemin. (2) Filtre « si besoin seulement » : contrôles 1 à 5 comme avant ; seul un refus n° 5 d'une couche de points ouvre le filtre (copie filtrée, contrôle sur la copie, retirés comptés). Une couche propre : `reecrireCouche` sans 4ᵉ argument (test).
- **Non prouvé** : `|geometrytype=Point` dans QField sur le Samsung ; le 4ᵉ argument de `saveVectorLayerAs` et l'expression ; que QGIS rende bien un type géométrique inconnu (`null` après `Styles.geometrieDe`) pour le GeoJSON mêlé ; le plantage de l'issue.
- **Limite** : l'étendue d'une couche ignore les géométries absentes ; une tige sans géométrie seule ne déclenche donc pas le filtre (elle reste dans la copie, sans coordonnées). Une tige à `[-1, -1]` ou `(0, 0)` le déclenche, et les sans-géométrie sont alors retirées avec elle.

## Ajout du 11 décembre 2026 (soir) : décision de Pascal sur les tiges sans géométrie

- **« Oui, retire aussi les tiges sans géométrie »** : une tige sans géométrie (ou à géométrie vide) est retirée même quand le reste de
  la couche est propre. Le filtre « si besoin seulement » se déclenche donc aussi quand la couche de points contient au moins une tige
  sans géométrie ; une couche sans aucune tige fautive suit toujours l'ancien chemin.

## Statut (ajout du 11 décembre 2026, aller-retour 2/3, réalisation par `dev`)

- **Réalisé** (tests rouges d'abord) : (1) service `compterSansGeometrie` = `LayerUtils.createFeatureIteratorFromExpression(couche, '$geometry IS NULL OR is_empty($geometry)')` ; la couche de points qui en a au moins une passe par le filtre, même propre ; sans tige fautive : ancien chemin, aucun 4ᵉ argument ; service absent : comportement de l'aller-retour 1. (2) Cas « une tige sans géométrie seule » et `"coordinates": []` rétablis : « 1 point(s) sans coordonnées valables retiré(s) ». (3) R2 : dans une couche mêlée, les tiges sans géométrie sont comptées dans les deux couches (zip et vue Point), car on ne sait pas si OGR les laisse dans la vue ; celles absentes de la vue sont ajoutées aux retirées et déduites des écartés. (4) R3 : un seul `controlerSansPlanter` par couche (le refus n° 5 ne vient qu'après les contrôles 1 à 4 ; il rend désormais ses avertissements).
- **Lu dans les sources de QField 4.3.7, jamais essayé sur le Samsung** : `createFeatureIteratorFromExpression` (`qflayerutils.h` l. 239, `.cpp` l. 659-667), même classe d'itérateur que `createFeatureIterator` (prouvé, mission 038) ; l'expression elle-même ; `|geometrytype=Point` ; le 4ᵉ argument de `saveVectorLayerAs`.
- **Limite** : une entité sans géométrie d'un polygone d'une couche mêlée n'est pas distinguable d'une tige : elle est comptée tige.

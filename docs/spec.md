# Vision — spécification, tranche 1

> **Note du 5 novembre 2026** : le projet s'appelle Vision depuis cette date (`docs/adr/` n° 0009). Les décisions datées d'avant ce jour ont été prises sous son nom d'origine ; seul le nom a changé, pas le sens.

> Rédigée par Claude (orchestrateur) le 2 novembre 2026 à partir de `docs/brief.md`
> (arbitrages de Pascal du même jour). Critiquée par le `contradicteur` le même jour ;
> arbitrages de Pascal reportés (§ 9). **Statut : validée par Pascal le 2 novembre 2026
> (porte n° 1).** Ce qui manque s'écrit « à fournir ». Les décisions structurantes sont dans
> `docs/adr/`.

## 1. Parcours de l'agent sur le terrain

Un seul projet `vision.qgz` par appareil, pour toutes les forêts de l'agent (§ 9, n° 3).

| # | Geste | Ce que fait Vision | Réseau |
|---|---|---|---|
| 0 | Une fois par appareil : installer le plugin par son URL et copier `vision.qgz`. | QField installe le plugin d'application (ADR 0001). | oui |
| 1 | Au bureau ou la veille : copier le zip sur l'appareil ; ouvrir le projet sur la zone du jour. | Les tuiles XYZ consultées sont mises en cache (ADR 0002). | oui |
| 2 | Sur le terrain : ouvrir `vision.qgz`. | Le plugin reconnaît un projet Vision (`vision_id`, § 3.3) et recharge les couches de son registre. | non |
| 3 | Toucher le bouton Vision (barre d'outils des plugins), puis « Ajouter un zip » dans le panneau Vision qui s'ouvre. *Amendement du 18 décembre 2026 (mission 063, accepté par Pascal) : le bouton devient « Ajouter un zip ou un fichier » (§ 3.7).* | Ouvre le sélecteur de fichiers Android. | non |
| 4 | Choisir le zip. *Amendement du 18 décembre 2026 (mission 063, accepté par Pascal) : ou un fichier seul `.geojson`, `.json`, `.gpkg`, `.tif`, `.tiff` (§ 3.7).* | Copie le zip (§ 3.3), en liste le contenu (prototype n° 1). Pour un fichier seul : le copie et le traite comme un zip qui ne contiendrait que lui (§ 3.7). | non |
| 5 | Rien à cocher (Pascal, 4 novembre 2026) : toutes les couches du zip sont chargées ; une couche se retire ensuite dans le panneau Vision (étape 7). | Pour chaque couche du zip : contrôles (§ 4), chargement en lecture seule, style (§ 5), inscription au registre **après chaque couche**. Un message par couche refusée. | non |
| 6 | Regarder la carte. | Couches aux couleurs du manuel, étiquettes essence/diamètre sur ProdBois. | non |
| 7 | Retirer une couche, depuis le panneau du plugin (ou le menu de la couche, si QField le permet à un plugin). | Retire la couche de la carte et du registre. La copie du zip est effacée quand plus aucune couche ne s'en sert **si QField le permet** ; sinon elle reste et son nom est affiché (§ 9, n° 2). | non |
| 8 | Fermer, rouvrir le projet, ou redémarrer l'appareil. | Étape 2 : tout revient. | non |

*Ajout du 25 novembre 2026 (mission 053, ADR 0010)* : avant de partir, **avec réseau**, l'agent peut mettre en cache les couches
ONF (forêts, parcelles, points de rencontre des secours) de la zone du jour par un bouton du panneau ; sans réseau, ce cache
revient à l'ouverture comme les couches des zips. Détail : § 3.6.

Contraintes de geste : gants et soleil. Boutons d'au moins 9 mm de côté, textes
contrastés, pas de geste fin (valeur à confirmer sur l'appareil par l'`afficheur`).
Le plugin n'affiche pas son bouton hors d'un projet Vision.

## 2. Livrables

1. `vision.qgz` : projet modèle vide de données métier, en Lambert 93 (EPSG:2154), avec
   les cinq fonds XYZ (ADR 0002, § 3.4), la variable de projet `vision_id` (§ 3.3) et la couche
   de saisie « Saisie terrain » (§ 3.5), avec son GeoPackage vide `saisie.gpkg`.
2. Le plugin QField d'application, en zip installable par URL (ADR 0001), sous
   GPL-3.0-or-later (ADR 0006), code entièrement écrit pour Vision.
3. `docs/convention-zip.md` : une page, plus l'annexe des styles (§ 5).
4. `docs/notice-jfc.md` : trois pages ; préparer le zip depuis QGIS (ProdBois, Relevés,
   Canopée), le copier sur l'appareil ; récupérer `saisie.gpkg` au retour du terrain.
5. Trois zips de recette : `Serre_EA2026` (à fournir par JFC), `piege` et `lourd` (§ 6).

## 3. Données manipulées

### 3.1 Le zip d'entrée

- Le geste porte sur **un zip**, pas sur un dossier (le « ou un dossier » du brief n'est
  pas retenu en tranche 1 : le choix d'un dossier n'est pas acquis sous Android 11 et
  plus).
  *Amendement du 18 décembre 2026 (mission 063, accepté par Pascal) : le geste porte sur
  un zip **ou sur un fichier seul** GeoJSON, GeoPackage ou GeoTIFF, sans zip (§ 3.7). Le dossier
  reste exclu. Le Shapefile reste en zip seulement.*
- Contient une ou plusieurs couches, à la racine ou dans des sous-dossiers.
- Formats, extensions sans tenir compte de la casse :
  - GeoJSON (`.geojson`, `.json`) ; **mission 044 (plugin 0.4.1, Pascal, 5 novembre 2026)** : un
    `.json` qui n'est pas du GeoJSON est **écarté**, pas refusé, avec la ligne
    « `<chemin dans le zip>` : pas une couche GeoJSON, ignoré » (`plugin/vision-logique.mjs`,
    `importerZip`). Si le contenu est lisible (version de développement), il est jugé par
    `estGeoJson` ; sur l'appareil, le contenu d'un `.json` du zip n'est pas lisible
    (`FileUtils.readFileContent` ne lit pas en `/vsizip/`, § 5, `plugin/Vision.qml`) : le plugin
    tente de l'ouvrir et, si QField ne l'ouvre pas, l'écarte de la même façon. Un `.json` qui
    s'ouvre est une couche normale (contrôles § 4, réécriture, style) ; un `.geojson` illisible
    reste **refusé** « illisible ». Un zip qui ne contient que des `.json` écartés donne le
    message « Aucune couche GeoJSON, Shapefile, GeoPackage ou GeoTIFF dans x.zip. » suivi de ces
    lignes. *Trace (5 novembre 2026, plugin 0.4.0) : le `.json` qui ne s'ouvrait pas était
    refusé « `<chemin dans le zip>` : illisible ».*
  - GeoPackage (`.gpkg`, une couche par table) ;
  - Shapefile : **obligatoires** `.shp`, `.shx`, `.dbf`, `.prj` ; **conseillé** `.cpg` ;
  - GeoTIFF (`.tif`, `.tiff`), **rangé dans le zip sans compression** (`zip -0`) ou en
    SOZip, pour une lecture rapide (§ 9, n° 6).
- **Taille du zip : 100 Mo au plus** (100 000 000 octets, `PLAFOND_LISTAGE_OCTETS`), décision de Pascal du
  6 novembre 2026 (mission 052, plugin 0.6.0, § 11 n° 1). *Trace : 10 Mo (10 000 000 octets) jusqu'au plugin 0.5.0,
  décision n° 6 du 3 novembre 2026.* Au-delà, ou si la taille est inconnue, le zip est refusé en bloc (§ 4).
  *Risque mémoire (6 novembre 2026, voir § 11 n° 1) : le plugin lit le zip entier en mémoire d'un seul appel
  (`FileUtils.readFileContent` puis conversion en tableau d'octets, `plugin/Vision.qml` l. 404), sur la copie déjà
  écrite dans `vision-imports/` ; à 100 Mo, environ 200 Mo au pic sur le fil de l'interface, plus 100 Mo sur le disque.
  Tenue non prouvée.*
- **Un `.csv` reconnu par son en-tête n'est pas une couche** (*ajout du 30 novembre 2026, mission 057, plugin 0.12.0, décision de Pascal ; § 3.6*) : un `.csv` dont la première ligne porte les colonnes
  `ID_NAT_FRT` et `CODE_FRT` (sans tenir compte de la casse, BOM et fins de ligne CRLF tolérés, séparateur `,` ou `;`) est la **table des codes des forêts de l'ONF**, pas une couche : il ne passe pas par les
  contrôles du § 4 (ni vraisemblance, ni système de coordonnées), n'est pas copié dans `vision-imports/<zip>/`, n'entre pas au registre et ne compte pas parmi les couches affichées ; il est traité par
  le § 3.6. Reconnu **par l'en-tête, pas par le nom**. Un `.csv` qui n'a qu'une des deux colonnes est refusé (texte clair, § 3.6) ; tout autre `.csv` reste ignoré en silence. Un zip peut ne contenir que ce CSV. *Ajout du 7 décembre 2026 (mission 060, plugin 0.13.0) : ce CSV n'est plus nécessaire pour avoir les codes des forêts publiques, que le plugin livre lui-même (§ 3.6) ; un CSV de zip reste la voie d'une table plus récente et **remplace toujours** la table en place.*
  *Ajout du 9 décembre 2026 (mission 061, plugin 0.14.0, décision de Pascal ; corrige, sans l'effacer, l'ajout du 30 novembre 2026 ci-dessus) : la table des codes des forêts est **retirée**. Un `.csv`, même avec les colonnes `ID_NAT_FRT` et `CODE_FRT`, n'est plus reconnu : il est **ignoré sans message**, comme tout autre fichier non pris en charge, et n'est jamais refusé. Aucun nouveau texte n'est affiché.*
- Les `.qml` servent aux styles (§ 5). Les `.qmd` (métadonnées QGIS, livrées par ProdBois)
  ne sont pas des styles : ignorés en silence. Les fichiers annexes (`.tfw`, `.aux.xml`, `.sbn`,
  `.sbx`, `.qix`) sont lus avec leur couche, sans message. Tout autre fichier est ignoré
  en silence.
- Les vecteurs sont ouverts dans le zip par `/vsizip/`, contrôlés, puis réécrits en
  GeoPackage dans `vision-imports/` (§ 3.3, ADR 0003 amendée par l'ADR 0008, 4 novembre 2026) ;
  les GeoTIFF restent lus dans le zip. Une couche illisible ne fait pas échouer les autres.
  **Format affiché** : quel que soit le format d'entrée (GeoJSON, Shapefile, GeoPackage), la
  couche chargée est un **GeoPackage** en lecture seule, une table par fichier ; seul le
  GeoTIFF garde son format.
- Noms accentués dans un zip fait par l'explorateur Windows (codage CP437) : à tester au
  prototype n° 1 ; la notice conseille un zip fait par QGIS ou 7-Zip.

### 3.2 Les sources métier

| Source | Format attendu | Champs connus | État |
|---|---|---|---|
| Export ProdBois | GeoJSON 2008 **avec membre `crs` = `urn:ogc:def:crs:OGC:1.3:CRS84`** (WGS84, longitude puis latitude), points ; un fichier par tri, suffixe `_DE` (tiges désignées) ou `_Res` (réserve), accompagné d'un `.qmd` de QGIS (métadonnées, système EPSG:4326, pas de style) | `idTige`, `idFicheBois`, `idFoncFb`, `typeTige` (« Réservée »…), **`essence`** (code, ex. `ALT`), **`diametre`** (entier, cm), `color`, `typeReserve`, `chargesExploit`, `destination`, `qualiteArbre`, `qualiteBois`, `hautBois`, `nomLot`, `nbTige`, `caracBio`, `observation`, `idLR`, `nomCli`, `devolution` | **reçu** le 2 novembre 2026 : `Serre_EA2026_p5_13_30_Res.geojson` (5 points) et les `.qmd` de `_Res` et `_DE` ; le GeoJSON `_DE` reste **à fournir** |
| Relevés | à fournir | à fournir | à fournir |
| UG, Parcelles, FRT | Shapefile (cas de test) ou GeoPackage | champ du code : à fournir | à fournir |
| Canopée | Shapefile | à fournir | à fournir |

Ces référentiels sont à rassembler par l'`acquereur` (§ 8).

### 3.3 Registre et copies (ADR 0003)

- **Identifiant de projet** : une variable de projet `vision_id` (UUID) écrite dans
  `vision.qgz` par QGIS ; le plugin la lit, ne l'écrit jamais. Le plugin n'agit que si elle
  existe. **Un seul `vision.qgz` par appareil** : pas de consigne de changer `vision_id`.
- **Registre** : dans les réglages de QField (`Settings`), clé `vision/<vision_id>`, valeur
  JSON : liste de `{ zip, couche, chemin: "<zip sans .zip>/<couche>.gpkg", style, ajoutee_le, qml? }` pour un vecteur ; un GeoTIFF et les anciennes entrées gardent `chemin_vsi` (GeoTIFF : lu dans le zip), **chemins relatifs** au dossier des
  copies. Écrit après chaque couche chargée. Le registre s'accumule d'une forêt
  à l'autre ; l'agent retire ce qui ne sert plus.
- **Copies** : dans **`<dossier du projet>/vision-imports/`** (repli § 9 n° 1, appliqué par
  Pascal le 3 novembre 2026 : QField 4.3.7 refuse à un plugin de lire un fichier hors du
  dossier projet, vu à l'essai du squelette). Vision n'est pas utilisé avec QFieldCloud ;
  les copies disparaissent si le projet est supprimé de QField.
- **Nom de zip au registre** : un nom simple, sans `/` ni `..` ; une entrée qui ne
  l'est pas (registre trafiqué) est retirée du registre sans qu'aucun fichier soit effacé ;
  un `vision_id` qui n'est pas un UUID fait refuser le projet, et rien n'est écrit ni effacé
  (Pascal, 3 novembre 2026, sur proposition des tests de la mission 007).
- **Zip réimporté sous le même nom** : la nouvelle copie remplace l'ancienne ; les couches
  vecteur sont **réécrites** (ADR 0008) ; les GeoTIFF du registre qui en viennent sont
  rechargés. **Dossier `vision-imports/<nom du zip>/`** (mission 014, décisions de Pascal du
  26 novembre 2026) : les fichiers des couches disparues du zip sont effacés, ceux des couches
  gardées sont réécrits ; avant la réécriture d'une couche gardée, ses annexes `-wal`, `-shm` et
  `.aux.xml` sont effacées (jamais son `.gpkg`). Si une annexe refuse de s'effacer, **la couche
  n'est pas réécrite** (ancienne copie et registre inchangés, couche rechargée sur la carte depuis l'ancienne copie, en lecture seule) et la ligne « Fichiers restés
  sur l'appareil : … » la nomme. **Limite : dossier vide laissé** (décision de Pascal du
  26 novembre 2026) : le plugin n'efface jamais de dossier, ni au retrait de la dernière couche ni
  au réimport, et n'en dit rien. Raison : la seule voie, `platformUtilities.removeDataset` de
  QField v4.3.8, existe mais ouvre à chaque appel une boîte de confirmation en anglais
  (`docs/referentiels/effacer-dossier-qfield.md`) ; `removeFolder` et `FileUtils.deleteFiles`,
  récursifs, sont écartés comme dangereux. **Ancien `.qml`** : effacé avant l'écriture de la
  nouvelle copie, voir § 5.
- **Zip absent à l'ouverture** (carte SD retirée, copie effacée) : ne vaut plus que pour les
  **GeoTIFF** et les anciennes entrées (`chemin_vsi`) : l'entrée **reste** au registre ; un
  message unique dit « 2 couches n'ont pas pu être rechargées : zip absent » ; l'agent peut
  les retirer. Pour un **vecteur**, le message est « copie absente (réimporter le zip) ».
- **Amendement du 4 novembre 2026 (ADR 0008, décision de Pascal)** :
  - **Vecteurs réécrits** : à l'import, chaque couche vecteur est ouverte en `/vsizip/`,
    contrôlée (§ 4), réécrite par `saveVectorLayerAs` en GeoPackage dans
    `vision-imports/<nom du zip>/` (une table par fichier), son `.qml` écrit à côté (§ 5), puis
    chargée. **Pour l'agent** : un Shapefile (ou un GeoJSON) apparaît comme un GeoPackage, en
    lecture seule ; les couleurs et étiquettes du manuel sont posées par ce `.qml`. Un
    GeoPackage à plusieurs tables donne un fichier par table.
  - **Copie du zip gardée**, avec les fichiers réécrits : la **place prise** est celle du zip
    plus celle des couches (à peu près le double pour les vecteurs). Le zip réimporté remplace
    la couche réécrite. Les GeoTIFF restent lus dans le zip, style par défaut.
  - **Retrait** : efface aussi les `.gpkg`, `.qml` et annexes (`-wal`, `-shm`, `.aux.xml`) de
    la couche, toujours et seulement dans `vision-imports/` (ADR 0007 amendée).
- **Cache de zone ONF (mission 053, plugin 0.7.0, 25 et 26 novembre 2026 ; § 3.6, ADR 0010 amendée, forme R2 de
  `docs/referentiels/cache-zone-qfield.md` § 4)** :
  - **Entrée au registre** : même clé `vision/<vision_id>`, une entrée par couche du cache, de **sorte « cache »** :
    `{ cache: "onf", couche, chemin: "<horodatage>/<couche>.gpkg" (**mode groupe : `actuel/<couche>.gpkg`**), emprise, date (ISO), objets }`, sans `zip`. La clé d'une entrée est
    (sorte, zip, couche) : une entrée de zip n'a pas de `cache`, les deux ne se confondent jamais. Le `chemin` est relatif à
    `vision-imports/_cache-onf/`. Une entrée de cache non saine est retirée du registre sans effacer de fichier ; un registre
    illisible fait refuser le cache (il n'est jamais remplacé).
  - **Dossier réservé** : `vision-imports/_cache-onf/<AAAAMMJJTHHMMSSZ>/` (génération de travail) et, en **mode groupe** (§ 3.6),
    `vision-imports/_cache-onf/actuel/` (trois GeoPackage à noms fixes, lus par les couches du groupe « ONF Cache » de `vision.qgz`) ; les fichiers de
    la génération et les sauvegardes `.avant.gpkg` sont effacés une fois le cache inscrit, le dossier de génération reste, vide.
    *Ajout du 30 novembre 2026 (mission 057, plugin 0.12.0) : `actuel/` contient **aussi** `codes_forets.gpkg`, la table des codes des forêts de l'ONF (§ 3.6), à nom fixe, sans géométrie, **hors du registre** ; ses fichiers de travail (`<horodatage>/codes_forets.csv`, `.gpkg`, `.avant.gpkg`) sont effacés une fois la bascule faite. Le plugin ne la touche que par sa garde propre `peutToucherCodes` : ni le cache ONF ni « Vider le cache ONF » ne la lisent, la remplacent ou l'effacent.* *Ajout du 7 décembre 2026 (mission 060, plugin 0.13.0) : à l'ouverture, le plugin y écrit la table publique qu'il embarque si elle est absente ou vide (§ 3.6).* Le plugin n'écrit ni n'efface dans ce dossier que des fichiers à ses noms
    (`<couche>.gml|.gfs|.gpkg|.qml`) ; `dernier-echec.txt` y est écrasé à chaque échec du cache (diagnostic).
    *Ajout du 9 décembre 2026 (mission 061, plugin 0.14.0 ; corrige, sans l'effacer, les ajouts des 30 novembre et 7 décembre 2026 ci-dessus) : `actuel/` ne porte plus que les trois GeoPackage du cache ; `codes_forets.gpkg` n'est plus créé, ni rempli, ni livré par `projet-vision.zip`. Un `codes_forets.gpkg` déjà présent sur un appareil **reste, inutilisé** : le plugin ne le lit plus et ne l'efface pas.*
  - **Nom réservé** : un zip nommé **`_cache-onf.zip`** (casse ignorée) est refusé : « `_cache-onf.zip` : nom réservé par Vision
    (cache ONF), rien n'est importé. » (texte validé par Pascal, fiche 053).
  - **Marques** de couche : `vision/cache` = `onf` et `vision/couche` ; le plugin retrouve le cache par ces marques (repli : l'identifiant `ONF_Cache_<couche>_…`), jamais par le
    nom.
  - **Registre partagé** : la clé `vision/<vision_id>` est commune à tous les projets Vision d'un appareil (constaté à l'essai du 26 novembre 2026) ;
    voir § 3.6 et § 11 n° 12.
  - **Limites connues** : dossiers de génération vides laissés sur l'appareil (le seul effacement de dossier de QField, `removeDataset`, ouvre une boîte de confirmation : non utilisé, voir § 3.3 ; acceptée par Pascal, 26 novembre 2026) ; une
    version plus ancienne du plugin (< 0.7.0) retirerait les entrées du cache du registre (« douteuses ») sans effacer les fichiers.
- **QField désinstallé ou appareil perdu** : registre et copies disparaissent. Accepté :
  les couches sont en lecture seule, le zip d'origine reste chez JFC.

### 3.4 Fonds de carte (ADR 0002)

| Fond | Couche Géoplateforme | Format | Clé |
|---|---|---|---|
| Cadastre | `CADASTRALPARCELS.PARCELLAIRE_EXPRESS` (PNG transparent, jeu `PM`) | PNG | non |
| Plan IGN v2 | `GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2` | PNG | non |
| OpenStreetMap | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` (hors Géoplateforme) | PNG | non |
| OpenTopoMap | `https://tile.opentopomap.org/{z}/{x}/{y}.png` (hors Géoplateforme) | PNG | non |
| BD ORTHO | `ORTHOIMAGERY.ORTHOPHOTOS` | JPEG | non |
| SCAN 25 | seulement si JFC confirme licence et clé ONF | — | voir ci-dessous |

Mission 045 (arbitrages de Pascal, 5 novembre 2026 ; référentiel `docs/referentiels/fonds-osm-cadastre.md`).
**Ordre dans l'arbre, du dessus au dessous** : Cadastre, Plan IGN v2, OpenStreetMap, OpenTopoMap, BD ORTHO ;
« Saisie terrain » reste au-dessus du groupe. **Visibles au départ** : Cadastre et Plan IGN v2 ; les trois
autres sont décochés. Le **cadastre est au-dessus de tous les fonds** et visible par défaut.

- **OpenStreetMap et OpenTopoMap : en ligne seulement** (la politique de l'OSMF interdit l'usage hors ligne
  sur `tile.openstreetmap.org`). Ils **sortent du critère n° 5 (J+2)**, qui ne vaut que pour les fonds IGN
  (Cadastre, Plan IGN v2, BD ORTHO). Le README le dit à l'agent.
- **Zoom maximal par fond** : 19 pour le cadastre, le Plan IGN v2 et la BD ORTHO ; **19 pour OpenStreetMap,
  non vérifié (référentiel : « mémoire »), à mesurer sur le Samsung** ; **13 pour OpenTopoMap**, valeur la plus
  prudente des sources (17 wiki OSM, 15 site, 13 ticket GitHub), à mesurer sur l'appareil par Pascal.
- **Cadastre, jeu de matrices** : `PM_0_19` est le jeu annoncé par le GetCapabilities (limites de 0 à 19) ;
  l'URL utilise `TILEMATRIXSET=PM` (mesuré : 200 aux zooms 15 et 19, 404 au zoom 20). Ne pas « corriger » l'URL
  en `PM_0_19`.
- **Attribution par fond** : « © IGN » (cadastre compris, décision de Pascal), « © les contributeurs
  d'OpenStreetMap », « © les contributeurs d'OpenStreetMap, SRTM | © OpenTopoMap (CC-BY-SA) ».
- Domaines OSM et OpenTopoMap non mesurables depuis l'environnement de développement (politique réseau) :
  URL non testées en HTTP, à vérifier sur le Samsung.

- Zoom maximal de chaque couche XYZ (par fond, voir ci-dessus) fixé à la limite annoncée par la Géoplateforme (à
  fournir par l'`acquereur`), pour éviter les tuiles vides.
- Attribution (« © IGN » pour les fonds IGN) affichée, selon la licence des données (à vérifier par
  l'`acquereur`).
- SCAN 25 : la clé se placerait dans l'URL, donc dans le `.qgz`. Si le SCAN 25 entre, le
  mécanisme est à décrire dans une ADR ; **aucune clé dans le dépôt**.
- Fond embarqué de repli : **pas en tranche 1**, sauf si l'essai à J+2 (critère 5) échoue
  (§ 9, n° 5). **Mission 046 (Pascal, 5 novembre 2026) : lancée sans attendre cet essai, voie B.**
  Un fichier `basemap.mbtiles` (MBTiles, pas GeoPackage) est fabriqué sur PC par QFieldSync à partir du thème de carte
  « Fond embarqué » de `vision.qgz` (Plan IGN v2 + Cadastre ; ni OpenStreetMap ni OpenTopoMap), **zoom 13 à 17**, tuiles de
  256 px, puis **seul ce fichier** est copié à côté de `vision.qgz` sur l'appareil (pas de projet empaqueté : `vision_id`,
  `saisie.gpkg`, `vision-imports/` intacts). Réglages : `outils/projet-modele.mjs` ; mode d'emploi : README ; étude :
  `docs/referentiels/fond-embarque-qfieldsync.md`. **Décision D1 (Pascal, 5 novembre 2026) : `vision.qgz` ne déclare
  pas la couche `basemap.mbtiles`** (QField affiche « Unable to load some layers » à chaque ouverture tant que le fichier
  manque) ; le **plugin Vision** l'ajoute s'il le trouve à côté du projet (**mission 048**, puce suivante). Licence de la rastérisation : non tranchée (CGU non lues).
  **Ajout du 5 novembre 2026 (mission 051, archiviste ; rien n'est effacé).** La phrase « pas en tranche 1, sauf si
  l'essai à J+2 échoue » ci-dessus est **dépassée par les faits** : le fond embarqué est livré (mission 046, fabrication
  par QFieldSync ; mission 048, chargement par le plugin 0.4.3), sans attendre l'essai. **L'essai à J+2 du critère 5
  (§ 6) reste à passer** : aucun résultat rapporté à ce jour ; l'essai global de Pascal du 5 novembre (« tout est testé
  et ok », fond embarqué compris) ne donne pas ce détail.
- **Fond embarqué `basemap.mbtiles`** (mission 048, plugin 0.4.3, 5 novembre 2026 ; arbitrage de Pascal : variante A).
  À l'ouverture de `vision.qgz` (même moment que la recharge du registre), si `basemap.mbtiles` est à côté du projet et
  que le projet ne porte pas déjà une couche marquée `vision/fond=embarque` (la source d'une couche n'est pas lisible en QML : seule la marque compte), le plugin le charge par GDAL (`LayerUtils.loadRasterLayer`, QField v4.3.7) comme
  couche raster « Fond embarqué (hors ligne) », cochée, sans entrée au registre des imports. Absent : rien, aucun
  message (pas de couche déclarée dans `vision.qgz`, donc pas de page « Unable to load some layers »). Présent mais
  illisible : « Fond embarqué (basemap.mbtiles) : fichier illisible, il n'est pas affiché. » Place : celle de
  `insertLayerAtOptimalPlacement` (QGIS `qgslayertreeutils.cpp` l. 534-720), sous les vecteurs et **au-dessus** des
  fonds XYZ, sans déplacement (QML ne voit aucune API de l'arbre) : il recouvre les fonds en ligne sur son emprise ;
  pour voir la BD ORTHO, le décocher. QField ne réécrit pas le projet ouvert dans les sources lues (la couche n'est
  pas gardée au `.qgz`). Ordre réel et affichage en mode avion : **non prouvés**, à voir à l'essai sur le Samsung.

### 3.5 Couche de saisie (amendement du 3 novembre 2026)

- **Fichier** : `saisie.gpkg`, à côté de `vision.qgz` (même dossier), chemin relatif dans le
  projet. Une table `saisie_terrain`, géométrie **Point**, **EPSG:2154**, vide à la
  livraison.
- **Couche** : nommée « Saisie terrain », **modifiable**, au-dessus du groupe « Fonds de
  carte ». Les couches importées restent en lecture seule (§ 3.3).
- **Champs** :

  | Champ | Type | Saisie | Remarque |
  |---|---|---|---|
  | `fid` | entier, clé | automatique | clé du GeoPackage ; **masqué dans le formulaire** (widget `Hidden`, mission 059) |
  | `essence` | texte | libre | texte libre en tranche 1 (pas de liste de valeurs sans référentiel ONF ; Pascal, 3 novembre 2026) |
  | `diametre` | entier (cm) | libre, ≥ 0 | centimètres entiers (Pascal, 3 novembre 2026) |
  | `remarque` | texte | libre, facultatif | |
  | `date` | date et heure | **automatique** à la création (`now()`), modifiable | |

- **Champs facultatifs** : `essence`, `diametre` et `remarque` peuvent rester vides (pas de
  NOT NULL) : avec des gants, l'agent pose d'abord le point et remplit ensuite (Pascal,
  3 novembre 2026).
- **Contrainte** : `"diametre" IS NULL OR "diametre" >= 0`, posée comme contrainte QGIS
  **bloquante** (force forte) sur le champ dans `vision.qgz` : QField refuse un diamètre
  négatif mais laisse poser un point sans diamètre (Pascal, 3 novembre 2026 ; dans QGIS,
  `"diametre" >= 0` seul juge un diamètre vide faux).
- **Style** : celui de la règle ProdBois / Relevés (§ 5), puisque la couche a `essence`
  et `diametre` ; enregistré dans `vision.qgz`, pas appliqué par le plugin.
- **Retour au bureau** : copie de `saisie.gpkg` (câble USB ou partage de QField) ; pas de
  QFieldCloud, pas d'export par le plugin.
- **Mise à jour du projet modèle** : une nouvelle version de `vision.qgz` ne doit **pas**
  écraser un `saisie.gpkg` déjà rempli sur l'appareil ; le zip du projet modèle et la
  notice le disent (à préciser par la mission qui livre la couche).
  **Décision de Pascal du 4 novembre 2026** (mission 028, `pilotage/journal.md`) : la mise à
  jour du projet se fait par **copie de `vision.qgz` à la main** (câble USB), à partir de
  `projet-vision-mise-a-jour.zip`, sans flashcode.
  *Ajout du 11 décembre 2026 (adresses retirées du README, annotations de Pascal)* : zip de mise à jour,
  `https://github.com/pobsteta/vision/releases/download/projet-modele/projet-vision-mise-a-jour.zip` ;
  préversion d'essai du plugin (écrasée à chaque envoi d'une branche d'essai),
  `https://github.com/pobsteta/vision/releases/download/plugin-essai/plugin-vision.zip`.

### 3.6 Couches ONF : cache de zone et groupe « ONF Cache » (mission 053, ADR 0010 amendée le 26 novembre 2026)

> Source des décisions : [`docs/adr/0010-couches-onf-wfs-et-cache-de-zone.md`](adr/0010-couches-onf-wfs-et-cache-de-zone.md)
> (acceptée le 25 novembre 2026, **amendée le 26 novembre 2026** : WFS retiré, groupe « ONF Cache »). Textes affichés validés mot pour mot : fiche
> [`pilotage/missions/053-couches-onf-wfs.md`](../pilotage/missions/053-couches-onf-wfs.md) ; ils ne sont **pas recopiés ici**. Le code les porte dans
> `TEXTES_CACHE_ONF` (`plugin/vision-logique.mjs`), relus dans la fiche par un test. Preuves, lignes de code lues et protocoles d'essai :
> [`docs/referentiels/cache-zone-qfield.md`](referentiels/cache-zone-qfield.md) (§§ 14, 15, 15 bis). Le service et sa mesure :
> [`docs/referentiels/onf-wfs.md`](referentiels/onf-wfs.md).

- **Service** : `http://ws.carmencarto.fr/WFS/105/ONF_Forets` (MapServer 7.0.0, **http seulement**), trois couches de métropole en EPSG:2154 :
  `FOR_PUBL_FR` (forêts publiques), `PARC_PUBL_FR` (parcelles forestières), `PRS_FR` (points de rencontre des secours). `DT_FR`, `ATE_FR` et
  `RB_FR` ne sont pas utilisées. **`vision.qgz` ne contient aucune couche WFS** (Pascal, 26 novembre 2026 : hors réseau, elles donnaient la page
  « Impossible de charger certaines couches ») ; seul le plugin interroge le service, en `GetFeature` WFS **1.0.0** (version prouvée sur le Samsung).
  Un ancien `vision.qgz` garde son groupe « ONF » WFS tant qu'il n'est pas remplacé.
- **Groupe « ONF Cache » de `vision.qgz`** (sous « Saisie terrain », au-dessus de « Fonds de carte ») : trois couches `ogr` à **chemins fixes**
  `vision-imports/_cache-onf/actuel/<couche>.gpkg` (`FOR_PUBL_FR`, `PARC_PUBL_FR`, `PRS_FR`), nommées « Forêts publiques (© ONF) », « Parcelles
  forestières (© ONF) », « Points de secours (© ONF) », lecture seule, marques `vision/cache=onf` et `vision/couche`, groupe coché. Seuils : parcelles
  et points visibles en deçà du **1:50 000** ; **forêts à toutes les échelles** (Pascal, 26 novembre 2026). Réglages : `outils/projet-modele.mjs`.
- **GeoPackage vides** : `projet-vision.zip` (première installation) en contient trois, vides, aux champs réels du service ; la mise à jour
  (`projet-vision-mise-a-jour.zip`) reste `vision.qgz` seul (garde-fou testé). Le plugin crée ceux qui manquent à l'ouverture de tout projet Vision.
- **Cache de zone** : bouton du panneau « Mettre en cache les couches ONF de cette zone ».
  - *Amendement du 30 novembre 2026 (mission 056, plugin 0.11.0, décision de Pascal) : la zone n'est plus l'emprise visible mais **un carré de 30 km de côté centré sur le centre de la carte, quel que soit le zoom** (`screenToCoordinate` du centre de l'écran, repli centre de `visibleExtent`, reprojeté en EPSG:2154) ; plus de refus « zone trop grande » (`coteMax` et `zoneTropGrande` retirés) ; plafond **15 000 objets par couche** (`MAXFEATURES` = 15 001), contrôle de complétude inchangé (≤ 15 000). Les lignes ci-dessous (« quatre coins », 20 km, 5 000) sont l'état du 25 novembre 2026. **Tranché par Pascal le 30 novembre 2026** : le texte « trop d'objets » est « Trop d'objets dans cette zone (plus de 15 000 parcelles) : le cache ONF n'est pas mis à jour, l'ancien est gardé. » (le nom de la couche varie) ; un carré qui déborde de la France est **réduit à l'intersection avec `EMPRISE_VRAISEMBLANCE`** (c'est l'emprise réduite qui part en BBOX et au registre), et refusé « hors France » seulement si le centre de la carte est hors de cette emprise (ou sur son bord). **Non prouvé** : `screenToCoordinate` du centre sur le Samsung ; temps et mémoire à 15 000 objets.*
  - **Zone** : l'emprise visible de la carte (quatre coins, carte tournée comprise), reprojetée en EPSG:2154. **Plafonds (Pascal, 25 novembre 2026)** :
    **20 km de côté au plus** (`coteMax`) et **5 000 objets par couche au plus** (`objetsMax`) ; au-delà, refus avec demande de zoomer, jamais de zone
    rognée. Une emprise hors de France métropolitaine ou illisible est refusée.
  - **Requêtes** : `GetFeature` + `BBOX`, `MAXFEATURES` = plafond + 1, par couche. **Contrôle de complétude obligatoire** : fin de collection
    présente, aucune exception, UTF-8, nombre d'objets ≤ 5 000.
  - **Génération puis bascule** : GML écrit dans `vision-imports/_cache-onf/<horodatage>/`, lu avec un schéma `.gfs` (EPSG:2154 et type de
    géométrie imposés : MultiPolygon pour forêts et parcelles, Point pour les points), réécrit en GeoPackage. En **mode groupe**, la **bascule par
    renommage** met chaque `actuel/<couche>.gpkg` de côté (`.avant.gpkg`) et y place le nouveau, puis `reload()` ; le plugin contrôle ce que la couche
    affiche, et au moindre écart rétablit l'ancien par renommages inverses (texte d'échec validé). Aucune couche n'est ajoutée ni retirée de la carte.
  - **Une seule zone, tout ou rien** : un nouveau cache remplace le précédent seulement si les trois couches passent tous les contrôles ; sinon
    l'ancien reste affiché. **Retour arrière incomplet** : le registre est vidé des entrées du cache, une note de reprise est gardée ; à l'ouverture
    suivante les sauvegardes `.avant.gpkg` sont remises à `actuel/` avant toute création de fichier vide, et « Cache ONF illisible… » le dit.
  - **Couche du projet invalide au moment du bouton** (fichier absent créé à l'instant, fichier illisible) : le cache est posé à `actuel/` et le texte
    validé « Cache ONF prêt : fermez puis rouvrez le projet pour l'afficher. » le dit ; la couche invalide le lit à la réouverture (**essayé sur le
    Samsung le 26 novembre 2026, point B du temps 4**).
  - **Mode ancien** (ancien `vision.qgz`, ou une couche du groupe manquante) : comportement du 25 novembre 2026, couches **en tête de liste** (un plugin
    ne peut pas ranger une couche dans un groupe), style écrit en `.qml` voisin. **Migration** : à la première ouverture du nouveau `vision.qgz`, un cache
    en génération est basculé vers `actuel/` (essai 6c, réussi).
  - **Réouverture** : le cache revient sans réseau, depuis `actuel/` et le registre. La ligne « Cache ONF du JJ/MM/AAAA : … » du panneau donne la date et
    les nombres. Une couche du cache illisible : texte validé, le cache n'est pas affiché ; le refaire avec réseau.
- **Vider le cache ONF (mission 054, plugin 0.10.0, 26 novembre 2026)** : preuve et lignes lues dans
  [`docs/referentiels/vider-cache-onf.md`](referentiels/vider-cache-onf.md) ; textes validés mot pour mot dans la fiche
  [`pilotage/missions/054-vider-cache-onf.md`](../pilotage/missions/054-vider-cache-onf.md), portés par `TEXTES_VIDER_CACHE_ONF` (`plugin/vision-logique.mjs`), non recopiés ici.
  **Statut : code livré et testé hors ligne ; la bascule vers du vide n'est pas encore essayée sur le Samsung** (essai prévu a-e, même référentiel § 4).
  - **Bouton** du panneau, visible seulement quand un cache ONF est inscrit au registre ; grisé pendant un cache en cours et pendant un vidage ; aucun texte pendant le vidage.
  - **Confirmation** dans le panneau, sans fenêtre bloquante : une question et deux boutons séparés (« Non, garder » en haut, « Oui, vider » en dessous) ;
    elle se referme seule au bout de **15 secondes** ; sans toucher sur « Oui », rien n'est vidé.
  - **Mode groupe** (`vision.qgz` actuel) : vider **ne retire aucune couche et n'efface pas `actuel/`** (un chemin fixe sans fichier ferait la page « Impossible de
    charger certaines couches » à l'ouverture suivante). Le plugin écrit **trois GeoPackage vides** (0 objet, EPSG:2154) dans une génération neuve, les met aux chemins fixes
    `actuel/<couche>.gpkg` par la **même bascule par renommage que le cache** (contrôle de ce que la couche affiche, retours arrière), puis `reload()`, sort le cache du
    registre (les entrées de zips restent) et efface les `.avant.gpkg`. Les trois couches restent dans la légende, vides. Jamais `removeMapLayer` sur ces couches.
    Refus avant toute écriture si une note de reprise est en attente ou si un `-wal` traîne à côté des GeoPackage actuels.
  - **Mode ancien** (ancien `vision.qgz`) : fichiers mis de côté (`.avant.gpkg`), couches du plugin retirées de la carte par `removeMapLayer` (point de non-retour),
    registre purgé, fichiers effacés. Un fichier qui résiste n'annule rien : le message nomme les « Fichiers restés sur l'appareil ».
  - **Refus** : mode ancien avec un registre qui pointe `actuel/` (retour à l'ancien `vision.qgz` après le groupe) : texte d'échec, **rien n'est effacé** (ces fichiers sont attendus par
    le nouveau projet) ; registre illisible, note de reprise en attente : même texte d'échec. **Retour arrière incomplet** : même texte d'échec, détail dans `dernier-echec.txt`
    (limite : « l'ancien est gardé » y est inexact ; à l'ouverture suivante, « Cache ONF illisible… » de la 053).
  - **Jamais touchés** : `vision-imports/<zip>/` et les entrées de zips du registre, `saisie.gpkg`, `vision.qgz`, fonds de carte, couches WFS d'un ancien projet, `dernier-echec.txt`.
    Tout effacement passe par les gardes du cache (`_cache-onf/` seulement) ; aucune fonction de dossier. Le **dossier de génération vide reste** (limite acceptée plus haut).
    Le registre étant commun aux projets Vision d'un appareil (§ 11 n° 12), vider le cache d'un projet le sort du registre pour les autres.
  - **Ensuite** : la ligne « Cache ONF du… » disparaît et le **rappel de la 055** dit « Cache ONF absent… » (`TEXTES_RAPPEL.absent`, aucun texte neuf) ; un nouveau cache reste possible (avec réseau).
- **Mise à jour d'un appareil en service (consigne, Pascal, 26 novembre 2026)** : (1) **plugin** d'abord ; (2) **ouvrir le projet une fois** (le
  plugin crée les trois GeoPackage vides) ; (3) **copier le nouveau `vision.qgz`** ; (4) ouvrir le projet (le cache existant est migré) et **cocher
  « ONF Cache »** dans la légende : QField réapplique par-dessus le `.qgz` l'état de légende gardé par chemin de projet (`QfProjectInfo`,
  `qfprojectinfo.cpp` l. 256-277 et 587-601, QField 4.3.8), les nouveaux groupes y sont décochés ; aucune correction possible côté `.qgz`. Dans un autre
  ordre : page « Impossible de charger certaines couches » une fois, couches invalides jusqu'à la réouverture.
- **Styles** : ceux de Pascal (`RDF_FRT`, `RDF_Parc`, `Point_de_rencontre_des_secours_en_frt`), **adaptés aux champs réels du service** par génération
  (`plugin/vision-styles-onf.mjs`) : forêts étiquetées par `iidtn_frt`, parcelles par `ccod_prf`, formulaire des points sur ses vrais champs. Les `.qml`
  d'origine restent intacts dans `docs/referentiels/brut/onf/`. La bibliothèque `plugin/styles/` n'est pas touchée.
- **Attribution** « © ONF » : dans le nom des trois couches (le plugin ne peut pas poser les droits d'une couche, `cache-zone-qfield.md` § 12) et dans
  `<rights>` des couches de `vision.qgz`.
- **Licence** : accord de l'ONF **rapporté par Pascal, sans pièce écrite** (décision du 25 novembre 2026). Licence des fiches de métadonnées : non lue.
- **Le cache n'est pas un zip** : son entrée au registre et le nom réservé `_cache-onf.zip` sont au § 3.3. **Aucune clé ; aucune couche de l'ONF dans
  le dépôt** : seules des pièces d'essai (captures, GetCapabilities, comptes rendus) y sont versées.
- **Limites acceptées (Pascal, 26 novembre 2026)** : un **dossier de génération vide** reste à chaque cache (le seul effacement de dossier de QField, `removeDataset`, ouvre une boîte de confirmation : non utilisé, § 3.3) ; en **mode ancien**, les **styles du cache peuvent manquer** (essai 6a ; limite transitoire, réparée par la copie du nouveau `vision.qgz` ;
  cause non cherchée) et l'ordre des trois couches y est celui d'`addMapLayer` ; après une mise à jour, « ONF Cache » est décoché (consigne ci-dessus) ;
  un retour à l'ancien `vision.qgz` après le passage au groupe laisse les couches sans style.
- **Contradiction constatée à l'essai (registre partagé)** : le registre est clé par `vision_id`. Deux projets Vision sur un même appareil (cas de
  l'essai : `projet-vision`, `_1`, `_2`) **partagent donc le registre** : le panneau du projet neuf listait six couches du zip de l'ancien projet, et
  le cache de l'un remplace celui de l'autre. C'est contraire à la règle « un seul `vision.qgz` par appareil » (§ 3.3) : la règle est tenue par
  consigne, rien dans le code ne l'impose. Voir § 11 n° 12.
- **Non prouvé à ce jour** : les flèches SVG (`arrows/Arrow_01.svg`) du style des points ; la tenue d'une zone proche des plafonds (20 km, 5 000
  objets ; *30 novembre 2026 : plafonds remplacés par 30 km et 15 000 objets, mission 056 : temps et mémoire à 15 000 objets non prouvés*). **Limite acceptée, non diagnostiquée, aucun essai attendu** (Pascal, 26 novembre 2026) : styles du cache absents en mode ancien (point C du temps 4). Voir § 11 n° 10.

- **Codes courts des forêts (mission 057, plugin 0.12.0, décisions de Pascal du 30 novembre 2026 ; complétée par la mission 060, plugin 0.13.0, décisions du 7 décembre 2026, voir « Alimentation » et « Table vide » ci-dessous)** *(ajout daté ; il corrige, sans l'effacer, la ligne « Styles » ci-dessus : « forêts étiquetées par `iidtn_frt` » vaut toujours pour un ancien `vision.qgz` et pour le style écrit par le plugin, plus pour la couche des forêts de `vision.qgz` actuel)*. Preuves, lignes lues et plan de tests : [`docs/referentiels/codes-forets-onf.md`](referentiels/codes-forets-onf.md) (§§ 1-10). Fiche : [`pilotage/missions/057-codes-forets-onf.md`](../pilotage/missions/057-codes-forets-onf.md).
  - **Étiquette de la couche « Forêts publiques (© ONF) » de `vision.qgz`** : `coalesce(attribute(get_feature('codes_forets','ID_NAT_FRT',upper("iidtn_frt")),'CODE_FRT'),"iidtn_frt")`. Le code court s'affiche ; **sans table, ou pour une forêt absente de la table, l'identifiant `iidtn_frt` reste affiché**, sans erreur. Pas de jointure vectorielle (voie (c) du référentiel).
  - **Table `codes_forets`** (colonnes `ID_NAT_FRT`, `CODE_FRT` seulement ; identifiants gardés en majuscules) : GeoPackage à `vision-imports/_cache-onf/actuel/codes_forets.gpkg`, **couche sans géométrie, lecture seule, déclarée dans `vision.qgz` hors de l'arbre de la légende** (jamais cochable ni visible). Contenu de `actuel/` : § 3.3.
  - **Alimentation** : par un **CSV reconnu par son en-tête** dans un zip importé (§ 3.1), par le plugin pour la table publique livrée (**corrigé le 7 décembre 2026, mission 060 : « jamais par le dépôt » du 30 novembre ne vaut plus pour elle** ; voir « Table livrée » ci-dessous). Aucune donnée de l'ONF dans `vision.qgz` ni dans `Vision.qml` ; tests sur un CSV inventé, sauf le test qui fige l'empreinte du CSV versé. **Contrôle tout ou rien** (identifiants uniques, codes non vides, nombre de colonnes constant ; un seul motif dit, au plus un numéro de ligne) : au moindre défaut, la table précédente est gardée. Le plugin écrit un CSV normalisé, le relit, le réécrit en GeoPackage dans une génération puis **bascule par renommage** (mêmes retours arrière que le cache) et recharge la table : **l'étiquette suit sans rouvrir le projet**. Date de la table = date de l'import.
  - **Table vide** : créée par le plugin à l'ouverture de tout projet Vision si elle manque **et si le plugin n'a pas de table à y mettre** (sinon, voir ci-dessous) ; `projet-vision.zip` la livre désormais remplie (mission 060) ; jamais dans `projet-vision-mise-a-jour.zip`.
  - **Table livrée (mission 060, plugin 0.13.0, décision de Pascal du 7 décembre 2026)** : le dépôt public porte **seulement** `ID_NAT_FRT;CODE_FRT` des forêts de régime AS et DO (17 125 lignes), dans `plugin/donnees/codes_forets_onf.csv` ; les forêts de régime PR (noms de particuliers) et les colonnes de libellés et de régime n'y sont pas. QField ne laisse pas un plugin lire un fichier de son dossier : le plugin embarque la table dans un module **généré**, `plugin/vision-codes-forets.mjs` (`node plugin/empaqueter.mjs --codes-forets` ; un test le compare au CSV). À l'ouverture, si `codes_forets.gpkg` est **absent ou vide**, le plugin y écrit cette table par le **même chemin** que l'import d'un CSV de zip (contrôles, tout ou rien, bascule par renommage) ; une table **non vide** n'est jamais écrasée ; **aucun texte nouveau** pour l'agent (silence). `projet-vision.zip` livre la table déjà remplie ; un zip contenant un CSV de codes la **remplace toujours**. Référentiel : `docs/referentiels/codes-forets-onf.md` § « décision du 7 décembre 2026 ».
  - **Textes** : ceux du § 7 du référentiel sont validés par Pascal mot pour mot ; ils sont portés par `TEXTES_CODES_FRT` et `messageCodesForetsReussi` (`plugin/vision-logique.mjs`), non recopiés ici. **Trois textes ajoutés restent « À valider »** (repérés par ce commentaire dans le code) : ligne à trop de colonnes, identifiant vide, plusieurs CSV de codes dans un même zip.
  - **Mode ancien** (ancien `vision.qgz`, sans la couche-table) : l'identifiant reste affiché, aucun texte neuf ; la copie du nouveau `vision.qgz` règle cela (consigne de mise à jour ci-dessus).
  - **Non prouvé (Samsung, QField 4.3.8)** : `get_feature` affiché à l'écran et son temps de dessin ; `saveVectorLayerAs` d'une table sans géométrie (le **repli GML sans géométrie n'est pas codé**) ; ouverture d'un CSV par `LayerUtils.loadVectorLayer` et lecture du CSV réel de 1,4 Mo ; *(mission 060, 7 décembre 2026 : temps de la première ouverture avec remplissage, import par QML d'un module de 326 Ko, appareil neuf sans `projet-vision.zip` dont les étiquettes ne viennent qu'à la réouverture)* ; couche-table hors de l'arbre dans QField ; casse réelle de `iidtn_frt` (l'expression compare `upper(...)`). Les tests sont des tests de logique sur un faux QField : un vert ne prouve rien sur l'appareil.

  *Ajout du 9 décembre 2026 (mission 061, plugin 0.14.0, décisions de Pascal du même jour ; **annule** les codes courts ci-dessus, missions 057 et 060, sans les effacer) : la couche « Forêts publiques (© ONF) » n'affiche **aucune étiquette** (ni code court, ni `iidtn_frt`) ; symbole et couleurs inchangés (style adapté `FOR_PUBL_FR` du plugin, étiquette désactivée ; le `.qml` brut de Pascal n'est pas modifié). Sont retirés : `plugin/donnees/codes_forets_onf.csv`, `plugin/vision-codes-forets.mjs`, la couche-table `codes_forets` et l'expression `get_feature` de `vision.qgz`, le remplissage à l'ouverture, l'import d'un CSV de codes par zip, la table livrée dans `projet-vision.zip`. Un cache ONF déjà fait garde peut-être l'ancienne étiquette tant qu'il n'est pas refait : **non prouvé**, à vérifier sur le Samsung.*

### 3.7 Fichier seul, sans zip (amendement du 18 décembre 2026, mission 063, ADR 0008 amendée)

> **Statut : proposé par l'orchestrateur, accepté par Pascal le 18 décembre 2026** (section entière, rangement
> et registre compris). Décisions de Pascal du même jour : l'import d'un fichier seul entre dans le périmètre ;
> **un seul bouton**, qui trie par l'extension ; copie d'origine gardée ; aucun plafond de taille ; les quatre
> textes de message. Code à venir (mission 063).

**Principe** : un fichier seul est traité **comme un zip qui ne contiendrait que lui**. Même parcours,
mêmes contrôles (§ 4), même style (§ 5), même registre (§ 3.3), même retour à la réouverture, même
lecture seule. Seule change la façon d'ouvrir la couche : sur le disque, et non en `/vsizip/`.

- **Bouton** : « Ajouter un zip » devient **« Ajouter un zip ou un fichier »**. Le même sélecteur
  Android (`getFile`, type `*/*`) copie le fichier choisi dans `vision-imports/`, puis le plugin trie
  par l'extension, sans tenir compte de la casse :

  | Extension | Traitement |
  |---|---|
  | `.zip` | inchangé (§ 3.1). |
  | `.geojson`, `.json` | couche vecteur : ouverte depuis la copie, contrôlée (§ 4 ; un GeoJSON sans membre `crs` est lu en WGS84), réécrite en GeoPackage avec son `.qml` (§ 5). Un `.json` qui n'est pas du GeoJSON est écarté, comme dans un zip. |
  | `.gpkg` | une couche par table vecteur, comme un GeoPackage du zip (style de `layer_styles` s'il y en a un, § 5, sinon la règle du manuel) ; chaque table réécrite dans son GeoPackage. |
  | `.tif`, `.tiff` | GeoTIFF lu **directement dans sa copie**, sans réécriture, style par défaut (comme dans un zip). |
  | `.shp`, `.shx`, `.dbf`, `.prj`, `.cpg` | **refusé** : un Shapefile est fait de plusieurs fichiers, le sélecteur Android n'en prend qu'un. |
  | autre, ou nom sans extension | **refusé** (certains fournisseurs Android, comme Drive ou les messageries, rendent un nom sans extension). |

- **Nom de la couche** : le nom du fichier sans son extension (`Parcelles.geojson` donne `Parcelles`) ;
  pour un GeoPackage, le nom de chaque table, comme dans un zip. La règle de style du § 5 s'applique sur ce nom.
- **Rangement** : la copie du fichier est `vision-imports/<nom du fichier>` ; les couches
  réécrites vont dans `vision-imports/_fichiers/<nom du fichier>/<couche>.gpkg`, avec leur `.qml`. Le dossier
  **`_fichiers`** est réservé, comme `_cache-onf` (§ 3.3) : un zip nommé `_fichiers.zip` est refusé.
  Ainsi `Serre.geojson` et `Serre.zip` ne se mêlent jamais.
- **Registre** : entrée de **sorte « fichier »**, `{ fichier: "<nom du fichier>", couche, chemin,
  style, ajoutee_le, qml? }`, sans `zip`, comme le cache ONF a sa sorte « cache ». La clé d'une entrée
  devient (sorte, zip ou fichier, couche). Une entrée de fichier non saine est retirée du registre sans
  effacer de fichier (même règle qu'une entrée de zip).
- **Taille** : le plafond de 100 Mo (§ 3.1, `PLAFOND_LISTAGE_OCTETS`) existe parce que le plugin lit **le zip
  entier en mémoire** pour en lire le répertoire. Un fichier seul **n'est jamais lu en mémoire** par le plugin :
  GDAL l'ouvre sur le disque. **Aucun plafond** pour un fichier seul (**décidé par Pascal le 18 décembre 2026**) (un GeoTIFF de 200 Mo passe),
  à prouver sur le Samsung. *Ajout du 18 décembre 2026 (essai de la mission 063, plugin 0.16.0) : **prouvé** sur le Samsung, un
  GeoTIFF de 200 Mo copié par le sélecteur, affiché et rechargé à la réouverture.*
- **Copie d'origine** : **gardée** (**décidé par Pascal le 18 décembre 2026**), comme la copie du zip (ADR 0008,
  arbitrage n° 2), pour la réparation et le réimport. Place prise : à peu près le double pour un vecteur ; la place simple pour un GeoTIFF.
- **Réimport sous le même nom** : comme un zip (§ 3.3) : la copie est remplacée, les couches réécrites.
- **Retrait** : comme pour un zip : `.gpkg`, `.qml`, annexes (`-wal`, `-shm`, `.aux.xml`) de la couche, puis la
  copie du fichier quand plus aucune couche ne s'en sert (ADR 0007) ; jamais de dossier (§ 3.3).
- **Réouverture** : la couche revient depuis son GeoPackage réécrit (vecteur) ou depuis sa copie (GeoTIFF).
  Copie absente : mêmes messages qu'aujourd'hui, avec « réimporter le fichier » au lieu de « réimporter le zip ».
- **Panneau** : la ligne d'une couche montre son fichier d'origine entre parenthèses, comme pour un zip.
- **Messages nouveaux** (textes **validés mot pour mot par Pascal le 18 décembre 2026**) :
  - « `<nom>` : un Shapefile se donne en zip (.shp, .shx, .dbf, .prj ensemble) ; rien n'est importé. »
  - « `<nom>` : format non pris en charge (zip, GeoJSON, GeoPackage ou GeoTIFF) ; rien n'est importé. »
  - « `<nom>` : pas une couche GeoJSON ; rien n'est importé. » (`.json` écarté)
  - « `_fichiers.zip` : nom réservé par Vision, rien n'est importé. »
  Dans tous ces cas, la copie faite par le sélecteur est effacée.
- **Hors ligne** : le choix d'un fichier déjà sur l'appareil ne demande pas de réseau ; un fichier pris dans
  Drive ou une messagerie, si.

  *Ajout du 18 décembre 2026 (mission 063, réalisation ; précisions de code ; aucun texte neuf pour l'agent, hors la phrase de garde « Nom de fichier douteux au registre : aucun fichier effacé. », sœur de celle du zip, que le panneau n'atteint pas) : (1) entrée d'un GeoTIFF seul : `chemin` = le nom du fichier (copie dans `vision-imports/`), `couche` = son nom sans extension ; une entrée de fichier n'est saine que si `chemin` est exactement `_fichiers/<fichier>/<couche>.gpkg` (vecteur) ou le fichier lui-même (GeoTIFF). (2) Un `.json` seul n'étant jamais lu en mémoire, il est **ouvert d'abord** par GDAL : s'il ne s'ouvre pas, c'est le texte « pas une couche GeoJSON » (la lecture du contenu du zip, mission 044, n'a pas lieu d'être). (3) Un nom de fichier qui porte « \| » (séparateur d'URI de couche de QGIS) n'est pas pris : il reçoit le texte « format non pris en charge ». (4) Réouverture, copie absente d'un fichier seul : « copie absente (réimporter le fichier) » (même phrase que pour le zip).*

  *Ajout du 18 décembre 2026 (mission 063, aller-retour 1/3, décisions de Pascal) : (5) textes de `Vision.qml` reformulés : « Aucun zip ni fichier choisi. » et « Le projet a changé pendant le choix du fichier : rien n'est importé. ». (6) Un nom dont la base, sans l'extension, n'est pas un nom simple (vide, « . », « .. » : `..geojson`, `..GPKG`, `.tif`) est refusé au tri avec le texte « format non pris en charge », copie effacée.*

## 4. Contrôles à l'import (ADR 0004)

Dans l'ordre, pour chaque couche du zip ; le premier qui échoue arrête la couche :

*Ajout du 30 novembre 2026 (mission 057, plugin 0.12.0) : un `.csv` reconnu par son en-tête (`ID_NAT_FRT` et `CODE_FRT`, § 3.1) **n'est pas une couche** et ne passe par aucun des contrôles ci-dessous (ni vraisemblance, ni système de coordonnées) ; il a ses propres contrôles, tout ou rien (§ 3.6 : identifiants uniques, codes non vides, lignes complètes), dont les textes sont validés par Pascal (`TEXTES_CODES_FRT`, `plugin/vision-logique.mjs`). Un refus de la table ne fait pas échouer les couches du zip, et inversement. Ajout du 7 décembre 2026 (mission 060, plugin 0.13.0) : la table publique livrée par le plugin passe par ces mêmes contrôles, sans texte pour l'agent.*

*Ajout du 9 décembre 2026 (mission 061, plugin 0.14.0 ; corrige, sans l'effacer, l'ajout ci-dessus) : plus de contrôle propre au CSV des codes des forêts ; un `.csv` est ignoré sans message (§ 3.1). Les « trois textes de refus » de la table, validés le 30 novembre 2026, ne sont plus affichés.*

1. **Shapefile incomplet** : `.prj` absent → refus « Serre EA/réf/Parcelles.shp : fichier .prj
   manquant, système de coordonnées inconnu » (le nom est le chemin complet dans le zip, voir
   plus bas). `.shx` ou `.dbf` absent → refus
   « UG.shp : fichier .shx manquant, couche non chargée » (même forme pour `.dbf` ; Pascal,
   4 novembre 2026). `.cpg` absent → chargement avec avertissement « accents peut-être mal
   lus ». Un Shapefile vide sans `.prj` est refusé (contrôle 1 avant le contrôle 4).
2. **Lecture** : la source ne s'ouvre pas → refus « illisible ».
3. **Système invalide** (GeoTIFF sans géoréférencement, `.prj` illisible) → refus
   « système de coordonnées inconnu ».
4. **Couche vide** → avertissement, chargée quand même, **sans** contrôle d'emprise.
5. **Vraisemblance** : l'emprise de la couche, reprojetée en EPSG:2154 (bords densifiés),
   doit être **contenue** dans l'emprise de la terre ferme de France métropolitaine en
   Lambert 93, élargie de 10 km : **X 89 101 → 1 252 436, Y 6 036 555 → 7 120 480** (mesuré avec
   PROJ 9.8.1 par la mission 002, `docs/referentiels/emprise-metropole.json` ; retenu par
   Pascal le 2 novembre 2026). Limite acceptée : Jersey et Genève sont dans le rectangle. Sinon refus : « Coordonnées
   incohérentes : système mal déclaré ? ». **Toute erreur de reprojection vaut refus.**
   Couvre le GeoJSON en Lambert 93 lu en WGS84 et l'inversion des axes.

**Pas de chargement forcé** : l'agent ne peut pas passer outre un refus (§ 9, n° 7).

**Nom de la couche dans les messages** : chaque refus et chaque avertissement (tous les
contrôles ci-dessus, tous les avertissements) commence par le **chemin complet de la couche,
avec son extension, tel qu'il est dans le zip** : « FRT.shp : … » à la racine,
« Serre EA/réf/Parcelles.shp : … » dans des dossiers ; pour une table de GeoPackage,
« d/Serre.gpkg/Releves : … » (chemin du `.gpkg`, puis `/table`) ; un zip peut en contenir
plusieurs et deux dossiers peuvent porter des fichiers de même nom (Pascal, 4 novembre 2026,
qui précise l'arbitrage du même jour sur le nom avec extension).

**GeoPackage sans table lisible** (Pascal, 4 novembre 2026) :
- tables illisibles → refus « `<chemin>.gpkg` : tables illisibles, couche non
  chargée » (exemple : « dossier/a.gpkg : tables illisibles, couche non chargée »). Ce message
  couvre aussi la liste des tables impossible à obtenir et le GeoPackage à **table attributaire
  seule** (sans géométrie) (Pascal, 4 novembre 2026, « oui aux trois ») ;
- aucune table vecteur → refus « `<chemin>.gpkg` : aucune table vecteur, couche non chargée ».
  Accepté tel quel (Pascal, 5 novembre 2026) mais **probablement inatteignable** : la requête de
  lecture exige la couche 0 que la sonde ouvre (QGIS `qgsogrprovider.cpp` l. 4513-4523).
- Dans les deux cas, le fichier n'est **jamais ouvert sans `layername`** (QGIS ouvrirait la
  première table en silence) et n'est **jamais ignoré en silence** ; les autres couches du zip
  sont traitées. Ce n'est pas le contrôle 1 (qui vise le Shapefile incomplet).
- **Lecture des tables, tranchée** (mission 024, plugin 0.4.0) : voie 1 du prototype n° 4, une
  requête `SELECT … FROM gpkg_contents` sur le GeoPackage, hors ligne. **Pas encore prouvée sur
  l'appareil** (Samsung) : `essai-tables-z.zip` reste à essayer ; en cas d'échec, « tables
  illisibles ».
  *Ajout du 5 novembre 2026 (mission 051) : Pascal a déclaré « tout est testé et ok » après ses essais sur le Samsung
  avec Vision 0.5.0, dont `essai-tables-z.zip` et `essai-gpkg-style.zip` (journal du 5 novembre). Le **détail par essai
  n'a pas été rapporté** (voie `SELECT` réussie ou repli, avertissements vus) : la voie reste donc écrite « pas encore
  prouvée » ici et au § 5, jusqu'à ce que Pascal rapporte le détail.*

**Zip trop lourd** (texte du code, `messageListageRefuse`, `plugin/vision-logique.mjs`) : « `<zip>` : `<n>` Mo,
au-delà du plafond de 100 Mo pour lister un zip ; zip non lu », ou, la taille étant inconnue, « `<zip>` : taille de la
copie inconnue, zip non lu (plafond de 100 Mo pour lister un zip) ». Plugin 0.6.0 (mission 052, 6 novembre 2026) :
seul le nombre change, 10 devient 100 ; *trace : « 10 Mo » jusqu'à la 0.5.0*.

**Zip sans aucune couche** : le message est « Aucune couche GeoJSON, Shapefile, GeoPackage ou GeoTIFF dans
`<nom du zip>`. » (Pascal, 4 novembre 2026 ; texte du code, `plugin/vision-logique.mjs`).
Un zip déjà importé qui n'a plus aucune couche lisible n'est pas vidé : « aucune couche lisible dans
`<nom du zip>`, rien changé ».

**Deux couches de même nom dans deux dossiers du zip** (`a/UG.geojson`, `b/UG.geojson`) : elles
donneraient la même copie `vision-imports/<zip sans .zip>/UG.gpkg` et le même `UG.qml`. C'est le refus
de la seconde (décision n° 4 du plan de la mission 008, validée par Pascal le 3 novembre 2026) qui
empêche cette collision : « `<chemin de la seconde>` : nom de couche en double dans le zip (déjà
pris par `<chemin de la première>`) ». Texte : `plugin/vision-logique.mjs`, fonction `importerZip` ; test : `tests/controles-branchement.test.mjs`.

**Refus à la copie dans `vision-imports/`** (après les contrôles ci-dessus, avant le `.qml`, § 5).
Textes de `plugin/vision-logique.mjs`, fonction `copierEtStyler` (ils font foi, pas la spec) ; le nom en tête suit la règle ci-dessus :
- « `<chemin>` : nom non écrivable dans vision-imports/, couche refusée » ;
- « `<chemin>` : copie impossible (écriture refusée par QField), couche refusée » ;
- « `<chemin>` : copie écrite hors de vision-imports/, couche refusée » ;
- « `<chemin>` : copie illisible après réécriture, couche refusée ».

**Points sans coordonnées valables (mission 062, 11 décembre 2026, issue n° 84 ; règle à confirmer par Pascal à la PR).**
Pour une couche de **points** (tout format vecteur du zip), une tige est retirée de la copie GeoPackage si sa géométrie est
absente ou vide, ou si, reprojetée en EPSG:2154, elle tombe hors de l'emprise de vraisemblance (contrôle n° 5). « Négatives » n'est
pas pris à la lettre : en WGS84 une longitude négative est bonne (Bretagne). Les contrôles 1 à 4 se jugent sur la couche du zip ; le
n° 5, sur la **copie filtrée**. Textes (à valider) : « `<chemin>` : N point(s) sans coordonnées valables retiré(s) » (couche chargée) ;
si plus aucun point ne reste, « `<chemin>` : Coordonnées incohérentes : système mal déclaré ? » (couche refusée, copie effacée).
Lignes, polygones et GeoTIFF : inchangés. **Non prouvé sur le Samsung** : le 4e argument de `saveVectorLayerAs` (filtre) et son expression.
**Ajout du 11 décembre 2026 (décisions de Pascal).** Le filtre n'est appliqué que si le contrôle n° 5 échoue sur une couche de points :
une couche propre suit l'ancien chemin (copie sans filtre). Une couche vecteur du zip de type géométrique inconnu (GeoJSON mêlé : tiges
et polygones) est rouverte avec `|geometrytype=Point` (**non prouvé sur le Samsung**) ; si elle a des points, seuls ceux-ci sont contrôlés
et copiés, et la ligne « `<chemin>` : N objet(s) autre(s) que des points écarté(s), seules les tiges sont importées » (texte à valider) le dit.
Sans point : ancien chemin.
**Aller-retour 2 (décision de Pascal).** Une tige sans géométrie (ou à géométrie vide) est retirée même si le reste de la couche est propre :
le filtre s'ouvre aussi quand un itérateur à expression (`$geometry IS NULL OR is_empty($geometry)`, **non prouvé sur le Samsung**) en trouve au
moins une. Dans une couche mêlée, ces tiges comptent parmi les points retirés, pas parmi les objets écartés ; une entité sans géométrie d'un
polygone n'est pas distinguable d'une tige et compte comme tige.
Texte : `plugin/vision-logique.mjs` (`copierEtStyler`) ; test : `tests/points-sans-coordonnees-062.test.mjs`.

## 5. Styles (annexe de la convention du zip)

**Ordre en vigueur depuis le plugin 0.6.0 (mission 052, 6 novembre 2026)** : style enregistré dans le GeoPackage →
**bibliothèque de styles** (nom exact, ci-dessous) → règle par nom → règle par champs → style par défaut. *Trace de l'ordre
du 5 novembre 2026 :*
Ordre de priorité (en vigueur depuis le plugin 0.4.2, mission 047, 5 novembre 2026) : **style enregistré dans le
GeoPackage** → règle par nom → règle par champs → style par défaut de QGIS. *Avant la 0.4.2 (gardé pour mémoire) :
règle par nom → règle par champs → style par défaut.* L'ordre visé, une fois le `.qml` du zip lisible, est : style du
GeoPackage → `.qml` du zip → règle par nom → règle par champs → défaut (le style du GeoPackage est un style que
l'agent a choisi dans QGIS, comme un `.qml` ; **priorité sur la règle du manuel proposée par l'orchestrateur,
confirmée par Pascal le 5 novembre 2026**).

**Bibliothèque de styles modèles** (mission 052, plugin 0.6.0, Pascal, 6 novembre 2026). Le dossier
`plugin/styles/` du dépôt contient 25 `.qml` **fournis par Pascal** (source, jamais modifiés ; liste des noms : le dossier lui-même, et [`preparer-son-zip.md`](preparer-son-zip.md) § 3).
Ils sont livrés avec le plugin, **embarqués dans un module JavaScript**
`plugin/vision-bibliotheque.mjs` (`{ nom du fichier sans .qml : texte }`), **généré** par `plugin/empaqueter.mjs`
(`node plugin/empaqueter.mjs --bibliotheque`), versionné dans le dépôt, et comparé au dossier par
`tests/bibliotheque-052.test.mjs` (aucune divergence possible). Raison : le plugin ne peut pas lire un fichier de son
propre dossier, `FileUtils.readFileContent` refusant tout chemin hors du dossier du projet (QField 4.3.7,
`qffileutils.cpp` l. 620-628) ; l'embarquer dans un module est la voie des autres modules du plugin (`import`).
- **Correspondance par nom exact** : le nom de la couche (sans extension ; pour une table de GeoPackage, le nom de la
  table), casse et accents ignorés comme les règles du manuel, doit être égal au nom d'un style. Ni préfixe ni
  sous-chaîne : `RDF_UG_2026` ne prend pas `RDF_UG`.
- **Ordre** : style enregistré dans le GeoPackage (047) → **bibliothèque** → règle du manuel (nom, champs) → style par
  défaut. Une couche qui a une entrée de la bibliothèque ne consulte plus un `.qml` du zip (de toute façon non lisible,
  ci-dessous). Une ligne `layer_styles` illisible garde son comportement (règle du manuel et avertissement).
- Le style retenu est contrôlé comme les autres (`qmlValide` : racine `<qgis>`, `<renderer-v2>`), écrit à côté de la
  copie (ADR 0008), l'ancien `.qml` effacé avant (mission 032). Illisible : règle du manuel et l'avertissement existant
  « .qml illisible, style du manuel appliqué » (aucun nouveau texte). Registre : `style: "bibliotheque"`.
- **Six styles de raster** (`D50`, `G`, `MNH`, `VAT`, `compoRVB`, `mnh_classe_res10m`, reconnus à `<rasterrenderer>` sans
  `<renderer-v2>`) : dans la bibliothèque, **non appliqués pour l'instant**. Jamais posés sur un vecteur (une couche
  vecteur nommée `MNH` garde sa règle ou le style par défaut), et un GeoTIFF reste lu dans le zip **sans style**
  (ADR 0008). Mission à part plus tard.
- **Constat, à trancher avec JFC** (non modifié) : `RDF_UG`, `RDF_Parc` et `RDF_FRT` étiquettent par `CCOD_UG`,
  `CCOD_PRF` et `CCOD_FRT`, alors que les règles du manuel utilisent les champs provisoires `CODE_UG`, `CODE_PARC` et
  `CODE_FRT` (question à JFC, § 11 n° 8).
- Pas encore essayé sur l'appareil : `plugin-essai` 0.6.0 (un zip avec `RDF_UG.geojson` ou `.shp` ; une couche `UG` garde
  la règle du manuel ; un zip de 50 Mo est lu). Le module pèse environ 0,9 Mo (chargé à chaque démarrage du plugin).

**Style enregistré dans un GeoPackage du zip** (mission 047, plugin 0.4.2, 5 novembre 2026). QGIS écrit le style
d'une couche dans la table `layer_styles` du GeoPackage (« Enregistrer le style dans la base de données »). Pour chaque
table vecteur d'un GeoPackage du zip, **avant** la réécriture, le plugin lit `styleQML` de la ligne où
`f_table_name` = la table, celle dont `useAsDefault` est vrai, sinon la plus récente (ordre de QGIS,
`qgsogrutils.cpp` `loadStoredStyle` : `ORDER BY CASE WHEN useAsDefault THEN 1 ELSE 2 END, update_time DESC` ; seule la
première ligne est lue). La lecture passe par une couche OGR filtrée `|subset=SELECT styleQML FROM layer_styles WHERE …`,
la même voie que la liste des tables (§ 4, mission 024), sans réseau ; **elle n'est pas prouvée sur l'appareil**
(Samsung : `essai-gpkg-style.zip` ; essai global de Pascal du 5 novembre 2026, « tout est testé et ok », détail non rapporté : voir § 4). Le style lu est écrit comme `<table>.qml` à côté de la copie réécrite, à la place
de celui de la règle du manuel (même mécanisme que l'amendement du 4 novembre ci-dessous : effacement de l'ancien
`.qml`, écriture avant le chargement, mêmes refus et avertissements). Le registre garde `style: "gpkg"`.
- **Aucune table `layer_styles`, ou aucune ligne pour la table** : règle du manuel comme avant, **sans message**.
  Limite : l'absence de la table ne se distingue pas d'une requête qui ne s'ouvre pas ; dans les deux cas, règle du manuel sans message.
- **Une ligne existe mais ne se lit pas** : règle du manuel, avec l'avertissement existant « .qml illisible, style du
  manuel appliqué » (aucun nouveau texte).
- **`styleQML` vide, ou qui n'est pas du XML QGIS** (mêmes garde-fous qu'un `.qml` : non vide, racine `<qgis>`,
  `<renderer-v2>`) : règle du manuel et le même avertissement.
- Un nom de table avec « `|` », retour à la ligne, nul ou « `\` » n'est pas interrogé : règle du manuel.
- Un `.qml` du zip (non lisible pour l'instant, voir ci-dessous) n'est plus consulté pour une table qui a une ligne dans `layer_styles`.

**`.qml` posé dans le zip : non pris en charge pour l'instant** (Pascal, 5 novembre 2026).
`FileUtils.readFileContent` de QField (4.3.7, `qffileutils.cpp` l. 620-636), la fonction qui lit un
fichier texte, ne lit pas dans `/vsizip/` (les couches du zip, elles, sont lues par GDAL) : le plugin tente la lecture, n'obtient rien, traite le `.qml` comme illisible, applique
la règle du manuel et avertit « UG.shp : .qml illisible, style du manuel appliqué ». Un `.qml`
valide du zip n'est donc jamais appliqué. La surcharge par `.qml` du zip est **reportée, non
abandonnée** : l'ordre visé reste `.qml` du zip → règle par nom → règle par champs → défaut.
*Texte d'origine (3 novembre 2026), devenu faux pour la lecture, gardé pour mémoire : le `.qml` du
zip est lu, contrôlé, puis écrit à côté de la copie réécrite.* Le mécanisme d'écriture à côté de la
copie (amendement ci-dessous) vaut pour le `.qml` de la règle du manuel.

**Amendement du 4 novembre 2026 (ADR 0008)** : pour un vecteur, le plugin **écrit le `.qml`
retenu** (celui de la règle du manuel ; celui du zip, contrôlé, quand sa lecture sera possible) **à côté du GeoPackage réécrit,
avant le chargement** ; QGIS l'applique alors seul, et le garde à la réouverture. Un `.qml`
écrit après le chargement serait ignoré. Une table, un `.qml` (`UG.qml` à côté de la table `UG`).
Un GeoTIFF lu dans le zip n'a pas de style du manuel.

**Ancien `.qml` voisin** (Pascal, 4 novembre 2026) : avant toute écriture, le plugin **efface
l'ancien `.qml`** à côté de la copie (un `.qml` resté d'un import précédent s'appliquerait en
silence), **puis vérifie qu'il a disparu**, qu'il y ait ou non un style à poser.
- Il ne s'efface pas → couche **refusée** : « `<chemin>` : ancien style (.qml) impossible à
  effacer, couche refusée ».
- L'écriture rate ou est interrompue → le `.qml` est effacé et la couche est **chargée avec le
  style par défaut**, avec l'avertissement « style non écrit, couche chargée avec le style par
  défaut ».
- Le `.qml` mal écrit ne s'efface pas non plus → couche **refusée** : « `<chemin>` : style (.qml)
  mal écrit et impossible à effacer, couche refusée ».
Le nom de ces messages suit la règle du § 4 (chemin complet dans le zip). Les textes sont ceux du
code de la mission 010 (`plugin/vision-logique.mjs`, `copierEtStyler`, commit d7f9f2e).

Le motif s'applique au nom de la couche sans extension, sans tenir compte de la casse ni
des accents.

**Règles par nom réservées aux polygones** : une couche nommée UG, Parcelles ou FRT mais
ponctuelle ou linéaire, sans les champs `essence` et `diametre` (sinon elle prend le style
ProdBois, sans avertissement), garde le style par défaut, avec l'avertissement « nom reconnu mais
pas un polygone » (Pascal, 4 novembre 2026). **Champs `essence` et `diametre`** reconnus
sans tenir compte de la casse ni des accents (`diamètre`, Pascal, 4 novembre 2026) (`ESSENCE`, `Diametre`…) ; l'étiquette utilise le nom réel
du champ (Pascal, 4 novembre 2026). **GeoPackage** : le nom comparé aux motifs est celui de
la **table** (un `Serre.gpkg` avec les tables `UG` et `Parcelles` donne deux couches
stylées ; le `.qml` d'une table porte son nom, `UG.qml`). **`.qml` vide ou illisible** : il
est ignoré, la règle par nom (ou le style par défaut) s'applique, avec l'avertissement
« .qml illisible, style du manuel appliqué » (Pascal, 4 novembre 2026).

| Règle | Motif | Géométrie | Symbole | Étiquette |
|---|---|---|---|---|
| ~~UG~~ | ~~`^ug([_\- ].*)?$`~~ | ~~polygone~~ | ~~contour seul `#0000FF`, 0,6 mm, opacité 100 %, sans remplissage~~ | ~~champ du code UG, police taille **10 pt**, couleur `#0000FF`~~ **Règle retirée le 9 décembre 2026 (mission 061, décision de Pascal) : ligne gardée barrée comme trace ; une couche nommée UG prend le style par défaut de QGIS (ou la règle par champs).** |
| Parcelles | `^parcelles?([_\- ].*)?$` | polygone | contour seul `#FF8C00`, 1 mm, opacité 100 %, sans remplissage | champ du code parcelle, police taille **15 pt**, couleur `#FF8C00` |
| FRT | `^frt([_\- ].*)?$` | polygone | contour seul `#008B8B`, 0,6 mm, opacité 100 %, sans remplissage | champ du code FRT, police taille **10 pt**, couleur `#008B8B` |
| ProdBois / Relevés | toute couche ponctuelle ayant les champs `essence` **et** `diametre` | point | cercle noir plein, 2 mm | `"essence" \|\| '\n' \|\| "diametre"`, police taille 8 pt, noire, liseré blanc |

*Ajout du 9 décembre 2026 (mission 061, plugin 0.14.0, décision de Pascal : « Retirer la règle UG partout ») : le plugin n'applique plus de règle du manuel par nom « UG » (`CHAMPS_CODE.UG` et le motif `^ug…` sont retirés de `plugin/vision-styles.mjs`). Parcelles, FRT et ProdBois / Relevés sont inchangés. Le style `RDF_UG` de la bibliothèque (25 styles) reste, avec sa règle d'égalité de nom entière. Dans les phrases de ce § 5 qui citent UG (exemples `UG.shp`, `UG.qml`, table `UG`, champ `CODE_UG`), lire l'état d'avant la 0.14.0 : elles sont gardées comme trace, la règle ne s'applique plus.*

Source : **les couleurs et les tailles de police sont celles du mail de JFC**, à
respecter telles quelles (Pascal, 2 novembre 2026) ; il n'existe pas d'autre référence des
styles. La couleur de chaque couche vaut pour le contour **et** pour l'étiquette. Le
contour seul, les épaisseurs, le symbole et l'étiquette des points, les motifs de noms ont
été proposés par Claude et retenus par Pascal le 2 novembre 2026. **Famille de police** :
celle que nomme le mail de JFC ; le mail n'est pas dans le dépôt, à y verser
(`docs/sources/`) ; à défaut, la police par défaut de QField. Les noms des champs de code
restent à lire dans les fichiers de JFC.

**Étiquette ProdBois** : avec `||`, l'étiquette disparaît si un des deux champs est vide.
Question posée à JFC (§ 9, n° 8) : `concat("essence", '\n', "diametre")` lui convient-il ?
En attendant sa réponse, l'expression du mail est gardée.

## 6. Critères d'acceptation

Protocole retenu par Pascal (brief, arbitrage 7). Chacun est un test de recette ; ceux
marqués « (auto, logique seule) » ont aussi un test automatique sur la logique du plugin
(ADR 0005), l'appel à QField restant vérifié en recette.

1. Mode avion, `vision.qgz` déjà ouvert, zip `Serre_EA2026` déjà copié : **du toucher sur le
   bouton du plugin** à l'affichage des 4 couches stylées, **≤ 2 min, médiane de 3
   essais**, copie du zip par Android comprise, sur **smartphone Samsung** (Pascal,
   2 novembre 2026 ; modèle et version de QField notés le jour de la recette).
2. Couleurs et étiquettes du § 5 présentes sans aucun réglage. (auto, logique seule)
3. Superposition au fond IGN **à moins de 5 m** d'un repère connu (repère à fournir par
   JFC).
4. Après **redémarrage de l'appareil**, les 4 couches reviennent. (auto, logique seule)
5. Fond IGN (Cadastre, Plan IGN v2, BD ORTHO ; **pas OpenStreetMap ni OpenTopoMap**, en ligne seulement) visible hors ligne sur une zone parcourue **la veille, puis à J+2** (le cache
   de QGIS expire par défaut au bout de 24 h). Échec à J+2 → fond embarqué de repli.
   *Ajout du 26 novembre 2026 (bilan n° 2, archiviste) : la parenthèse « 24 h » est une **hypothèse** (ADR 0002), non une mesure. **Mesuré** : le serveur IGN annonce `max-age=1814400`, soit 21 jours, pour Plan IGN v2 et BD ORTHO (`docs/referentiels/fonds-ign.md`, tableau des en-têtes). **Non mesuré** : la durée réellement appliquée par le cache de QField/QGIS sur l'appareil ; seul l'essai à J+2 la dira. En attendant, ne pas tenir 24 h ni 21 jours pour acquis.*
6. Zip `piege`, chaque piège donne un message clair et aucune couche n'est chargée de
   travers : GeoJSON en Lambert 93 **sans membre `crs`** ; Shapefile sans `.prj` ; GeoTIFF
   sans géoréférencement ; couche au nom non reconnu (chargée avec le style par défaut) ;
   couche vide (avertissement). (auto, logique seule)
7. Zip `lourd` : un GeoTIFF de 200 Mo rangé sans compression et un GeoPackage de deux
   couches ; temps d'affichage mesuré et noté (§ 9, n° 6).
8. Retirer une couche : elle ne revient pas à la réouverture. (auto, logique seule)
9. Projet sans `vision_id` : le plugin n'affiche pas son bouton et ne fait rien. (auto,
   logique seule)
10. Mode avion, `vision.qgz` ouvert : ajouter trois points dans « Saisie terrain » avec
    essence et diamètre ; ils s'affichent au style ProdBois, `date` est remplie seule ;
    après redémarrage de l'appareil ils sont toujours là ; `saisie.gpkg` copié sur un PC
    s'ouvre dans QGIS avec les trois points en Lambert 93. (§ 3.5 ; amendement du
    3 novembre 2026)
11. *Amendement du 18 décembre 2026 (mission 063, accepté par Pascal)* : mode avion, `vision.qgz` ouvert, par
    « Ajouter un zip ou un fichier » : un `.geojson` (ProdBois), un `.gpkg` de deux tables et un GeoTIFF de
    200 Mo, choisis un à un, s'affichent aux couleurs du § 5 (style par défaut pour le GeoTIFF) et reviennent
    après redémarrage de l'appareil ; un `.shp` seul et un fichier sans extension donnent le message du § 3.7.
    (auto, logique seule, sauf le GeoTIFF de 200 Mo, à mesurer sur le Samsung)
    *Résultat du 18 décembre 2026 (Pascal, Samsung, plugin-essai 0.16.0, fichiers fictifs, contrôlé par adb) : **réussi**,
    11 cas sur 11 (`.geojson` ProdBois, `.gpkg` de deux tables, GeoTIFF de 200 Mo, refus `.shp` seul, sans extension et
    `.json` non GeoJSON sans copie restée, zip et fichier de même nom de base côte à côte, réouverture, retrait). Écart non
    reproduit : une copie restée au premier retrait d'un fichier (journal du 18 décembre 2026). Non-régression sur
    `Serre_EA2026` : **réussie** (zip importé, couches affichées comme avant, Pascal, même jour).*

## 7. Hors périmètre (tranche 1)

Saisie dans les couches importées (la saisie se fait dans « Saisie terrain », § 3.5) ;
synchronisation QFieldCloud de ces couches ; outil
bureau pour fabriquer le zip ; import d'un dossier (seul le zip est pris ; *amendement du
18 décembre 2026, mission 063, accepté par Pascal : le zip ou un fichier seul GeoJSON, GeoPackage, GeoTIFF, § 3.7 ;
le dossier reste exclu*) ; lien direct
avec ProdBois, Relevés ou Canopée ; outre-mer ; sorties pour la commission et les
affouagistes ; cadastre, MNH, pentes ; chargement forcé d'une couche refusée ; fond
embarqué (sauf échec à J+2).

## 8. Besoins en référentiels (pour l'`acquereur`)

1. Schéma réel de l'export ProdBois, de Relevés, de Canopée, des couches UG, Parcelles,
   FRT (noms et types de champs, système de coordonnées).
2. Le mail de JFC (couleurs, tailles, famille de police), à verser dans `docs/sources/`.
3. URL XYZ exactes des deux fonds sur `data.geopf.fr`, zoom maximal, en-têtes de cache,
   licence et attribution ; conditions d'accès au SCAN 25.
4. Emprise de la terre ferme de France métropolitaine en Lambert 93, calculée avec PROJ
   (§ 4).
5. API des plugins QField (version minimale, sélecteur de fichiers, `/vsizip/`, listage
   d'un zip, effacement d'un fichier, `Settings`, variables de projet, menu de la
   couche) : à confirmer par le prototype n° 1.

## 9. Arbitrages de Pascal sur la critique de la spec (2 novembre 2026)

1. Si le plugin ne peut pas lister le zip hors du dossier projet : le zip est posé
   **dans** le dossier projet (retour sur l'arbitrage 6 du brief ; pas de QFieldCloud avec
   Vision), et l'on demande à QField d'exposer le listage d'un zip aux plugins.
2. Si l'effacement d'un `.zip` est impossible : la copie reste sur l'appareil, son nom
   est affiché (valeur sacrifiée : la place).
   Au retrait d'une couche, si un fichier réécrit de la couche (`.gpkg`, `.qml`, `-wal`, `-shm`,
   `.aux.xml`) ne peut pas être effacé : « Fichiers restés sur l'appareil : <noms>. » (noms des
   fichiers réellement restés ; arbitrage de Pascal, 4 novembre 2026, mission 031). Même ligne
   au réimport d'un zip, pour une couche sortie du registre dont un fichier résiste. Si le service
   `existe` est absent (retrait comme réimport), aucun fichier de couche n'est effacé et le message
   dit : « Effacement non vérifiable : fichiers peut-être restés. » (la copie du zip garde sa règle :
   effacée à la dernière couche).
3. **Un seul `vision.qgz` par appareil** pour toutes les forêts.
4. Licence **GPL-3.0-or-later** ; aucune ligne recopiée de `qfield-layer-loader` ni de
   `qfield_addLayer` ; **le code est à Pascal**.
5. Pas de fond embarqué en tranche 1 ; essai à J+2 dans la recette ; s'il échoue, on le
   prépare.
   *Ajout du 5 novembre 2026 (mission 051) : cet arbitrage est dépassé par les missions 046 et 048 (fond
   embarqué livré sans attendre l'essai, décision de Pascal du 5 novembre 2026) ; voir § 3.4. L'essai à J+2 reste
   à passer et à rapporter.*
6. Recette avec un GeoTIFF de 200 Mo et un GeoPackage ; GeoTIFF rangé dans le zip sans
   compression.
7. Pas de chargement forcé d'une couche refusée (valeur sacrifiée : l'autonomie de
   l'agent).
8. Demander à JFC si `concat("essence", '\n', "diametre")` lui convient.

## 10. Résultat du prototype n° 1 (Pascal, Samsung, 3 novembre 2026)

Essai de la mission 004 suivant `tests/recette/prototype-1.md` (branche
`mission/004-prototype-1`) : **oui aux questions 1 à 4**, et aux autres.

- **Q1 lister** : la copie faite **hors du dossier projet** (bouton A) est listée,
  9 entrées sur 9. Le code de QField 4.3.7 laissait prévoir un refus : écart noté au
  journal. → le repli de la spec § 9 n° 1 **ne s'applique pas** ; l'arbitrage 6 du brief
  tient (copies hors du dossier projet).
- **Q2 copier** : oui.
- **Q3 effacer** : `FileUtils.deleteFiles` refuse le `.zip`, `platformUtilities.rmFile`
  l'efface, « zip absent ». → le repli § 9 n° 2 **ne s'applique pas**, mais l'effacement
  dépend de `rmFile`, fonction sans contrôle que QField annonce vouloir déplacer : ADR à
  trancher par Pascal.
- **Q4 module `.mjs`** : chargé dans QField (5 et `vision-prototype-1`). → ADR 0005
  confirmée.

### Correction du 3 novembre 2026 (essai du squelette, mission 008)

Le résultat Q1 ci-dessus est **faux** : à l'essai du squelette (plugin 0.1.0, QField v4.3.7,
Samsung de Pascal), la lecture d'une copie hors du dossier projet est **refusée** (0 octet),
comme le prévoyait le code de QField (`readFileContent`, `qffileutils.cpp` L620-628). La
copie listée à l'essai du prototype était vraisemblablement celle du bouton B, dans le
projet. → le repli § 9 n° 1 **s'applique** (validé par Pascal le 3 novembre 2026) ; les
autres résultats (Q2 à Q4) tiennent.

## 11. Questions ouvertes (à trancher par Pascal)

> Section ouverte le 5 novembre 2026 (mission 051, archiviste), à la suite du bilan n° 1. **Aucune de ces questions
> n'est tranchée** : l'archiviste les range pour qu'un successeur les trouve ; la décision est à Pascal, qui la
> note dans une ligne datée sous la question (ajout, pas d'effacement).

1. **Plafond du zip** : le plugin refuse en bloc un zip de plus de 100 000 000 octets
   (`PLAFOND_LISTAGE_OCTETS`, `plugin/vision-logique.mjs`, README § 3). **Tranché par Pascal le 6 novembre 2026
   (mission 052, plugin 0.6.0) : 100 Mo.** *Trace : la question posée le 5 novembre 2026 était « garder 10 Mo (décision
   n° 6 du 3 novembre 2026), relever ou changer de méthode (les zips lourds de la recette, critère 7 et § 9 n° 6) ».*
   Le zip `lourd` de 200 Mo de la recette (critère 7) reste au-delà du plafond ; changer de méthode reste ouvert.
   *Risque mémoire, 6 novembre 2026 : le plugin lit le zip entier en mémoire d'un seul appel (`FileUtils.readFileContent`
   puis conversion en tableau d'octets, `plugin/Vision.qml` l. 404), sur la copie déjà écrite dans `vision-imports/` ;
   à 100 Mo, environ 200 Mo au pic sur le fil de l'interface, plus 100 Mo sur le disque. À prouver sur le Samsung
   (zips de 50 puis 95 Mo). La piste « lire seulement l'index du zip » reste ouverte. Rien n'est tranché ici.*
2. **Mission 014 (registre complet)** : que devient le dossier `vision-imports/<nom du zip>/` une fois vide, et que
   devient-il au réimport ? *Trace : la question posée le 5 novembre 2026 était « l'effacer ? » et « remplacer le dossier
   entier au réimport » (ADR 0007 amendée, ADR 0008 note du 4 novembre ; § 3.3).*
   **Tranché par Pascal le 26 novembre 2026, après la preuve de QField v4.3.8 : le dossier vide est LAISSÉ** (limite
   écrite au § 3.3 : QField n'expose aucune fonction d'effacement de dossier sans boîte de confirmation ni risque ; preuve
   dans `docs/referentiels/effacer-dossier-qfield.md`). Au retrait comme au réimport, le plugin efface les **fichiers** de la
   couche (`.gpkg`, `.qml`, et les annexes `-wal`, `-shm`, `.aux.xml`) et jamais le dossier. *Historique : le même jour, la
   première décision était « dossier vide effacé, dossier entier remplacé au réimport » ; elle est remplacée par celle-ci.*
   Mission 014 fusionnée avec la 013 (preuve avant code).
3. **Mission 013 (tests du registre complet)** : « Validé » depuis le 2 novembre 2026, jamais lancée ; ses tests portent sur le registre
   de la 014 (aucune PR). Faire, fusionner avec la 014 ou abandonner ? *À trancher par Pascal.*
   *Tranché par Pascal le 26 novembre 2026 : fusionnée avec la 014 (tests d'acceptation du testeur d'abord).*
4. **Mission 015 (panneau pour gants et soleil)** : « Validé » depuis le 2 novembre 2026 ; le panneau existe
   (`plugin/Panneau.qml`) sans que la fiche ait été reprise ; les cases de choix des couches prévues au § 1 n'existent pas
   (README § 3). Reprendre, découper ou abandonner ? *À trancher par Pascal.*
   *Tranché par Pascal le 26 novembre 2026 : abandonnée ; le panneau actuel suffit, les cases de choix des couches du § 1 ne sont plus attendues.*
5. **Mission 017 (convention du zip)** : « Validé » depuis le 2 novembre 2026 ; le contenu est aujourd'hui réparti entre
   § 3.1, § 4, § 5 et README § 3. Écrire la page unique pour JFC (avec les annexes), ou déclarer la spec et le README
   suffisants ? *À trancher par Pascal.*
   *Tranché par Pascal le 26 novembre 2026 : page unique « préparer son zip » pour JFC, avec la notice de la 018.*
6. **Message « préparer le hors ligne »** : idée de l'orchestrateur (rappeler à l'agent, avant de partir, d'ouvrir la
   zone du jour pour remplir le cache des fonds IGN, critère 5), **non décidée**, aucun texte validé. *À trancher par Pascal.*
   *Tranché par Pascal le 26 novembre 2026 : oui, rappel avant le terrain (fonds IGN et cache ONF de la zone du jour) ; texte et moment proposés par le dev, validés par Pascal avant tout code.*
7. **Essais de recette non rapportés** (d'ici le 12 novembre, décision du bilan n° 1) : critères 1, 3, 5 (veille et J+2),
   7 et 10 du § 6, détail des essais de lecture des tables et du style de GeoPackage (§ 4, § 5). Ce ne sont pas des
   décisions mais des résultats attendus de Pascal.
   *Ajout du 26 novembre 2026 (bilan n° 2) : échéance du 12 novembre dépassée ; **nouvelle échéance 3 décembre 2026, Pascal** (bilan n° 2).*
8. **Réponses attendues de JFC** (voir `docs/brief.md`, « À fournir avant la spec ») : Serre_EA2026, champs `CODE_UG`,
   `CODE_PARC`, `CODE_FRT`, licence SCAN 25, licence du fond IGN embarqué.
   *Ajout du 26 novembre 2026 (bilan n° 2) : propriétaire **Pascal** (relance auprès de JFC) ; échéance **3 décembre 2026**.*
   *Limites acceptées de la mission 054 (retrait du cache ONF), datées du 26 novembre 2026 (bilan n° 2) : (a) **échec tardif en mode ancien** (ancien `vision.qgz`) : si l'écriture du registre échoue, ou si le retrait de la carte lève une exception, après le retrait des couches du cache, les fichiers et le registre sont remis en place mais les couches ne reviennent sur la carte qu'à la réouverture du projet, alors que le message dit « rien n'est changé » ; non testé (relecture de la 054) ; (b) **bouton caché pour un cache incomplet** : « Vider le cache ONF » n'apparaît que si les trois couches du cache sont inscrites au registre ; un cache partiel (une ou deux couches) ne peut pas être vidé depuis le panneau. Acceptées, non corrigées.*
9. **Libération des couches de travail (mission 053, 25 novembre 2026)** : QML ne peut ni `deleteLater()` ni `destroy()` une
   couche ouverte par le plugin (Qt 6.10.3 cache `deleteLater` à QML, `destroy()` refuse un objet en `CppOwnership` :
   `docs/referentiels/cache-zone-qfield.md` § 10). Les couches de travail du cache (GML ouverts) et celles des imports de zip ne sont
   donc jamais libérées avant la fermeture de QField : fuite de mémoire bornée. Cela touche aussi la mission 049 (« fuite des
   couches »), sans effet sur l'appareil. **Mission à proposer à Pascal** (seule voie lue : `addMapLayer` puis `removeMapLayer`, non
   essayée). *À trancher par Pascal.*
10. **Couches ONF : essais restants (mission 053)** : flèches SVG du style des points, tenue d'une zone proche des plafonds (20 km, 5 000
    objets ; *30 novembre 2026 : désormais 30 km et 15 000 objets, mission 056, non prouvé*), fond embarqué qui peut passer au-dessus du cache en mode ancien
    (§ 3.4). Résultats attendus de Pascal. *Closes le 26 novembre 2026 : `.qml` voisin du cache en mode ancien (point C du temps 4 : accepté, transitoire, sans recherche de plus, Pascal) ; affichage des couches WFS du projet (WFS retiré) ; rangement du cache dans
    un groupe (voie C4 prouvée, groupe « ONF Cache ») ; seuil des forêts du cache (toutes échelles) ; double affichage cache + WFS (sans objet).*
11. **Annulation du cache** : le cache n'a pas de bouton d'annulation (texte non validé) ; l'écran reste figé le temps de
    l'écriture (quelques secondes). *À trancher par Pascal si cela gêne.*
    *Ajout du 26 novembre 2026 : **le retrait du cache** (et non l'annulation d'un cache en cours) est fermé par la mission 054, bouton « Vider le cache ONF » (§ 3.6, plugin 0.10.0, essai Samsung à faire). L'annulation d'un cache en cours reste ouverte, telle qu'écrite ci-dessus.*
12. **Registre partagé entre projets Vision d'un appareil (mission 053, 26 novembre 2026)** : deux projets Vision sur un même appareil partagent le
    registre (`vision_id` identique) : couches de zips d'un projet listées dans l'autre, cache de l'un remplacé par celui de l'autre. Contraire à la
    règle « un seul `vision.qgz` par appareil » (§ 3.3), tenue par consigne seulement. Imposer la règle dans le code, ou changer de clé ? *À trancher
    par Pascal.*
    *Tranché par Pascal le 26 novembre 2026 : laisser tel quel ; la règle « un seul vision.qgz par appareil » reste tenue par consigne (README à rendre plus explicite).*

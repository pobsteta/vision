# Vision

Vision est un projet QField modèle (`vision.qgz`) pour toute unité territoriale de métropole, avec les fonds IGN en flux. Un plugin QField, écrit pour Vision, permet à l'agent d'ajouter sur le terrain, depuis un zip, les couches dont il a besoin, affichées aux couleurs du manuel.

**Version courante** : version publiée = la release « latest » (`releases/latest/download/plugin-vision.zip`, section 2) ; numéro de la branche = `version=` dans [`plugin/metadata.txt`](plugin/metadata.txt), seule source. Le seul numéro écrit dans ce README est celui de la phrase « Le plugin X (sur `main`) » de la section 3, exigé par `tests/readme.test.mjs` : il se met à jour à chaque montée de version, le test le rappelle.

Ce qu'on construit, pour qui : [`docs/brief.md`](docs/brief.md). Le détail du comportement : [`docs/spec.md`](docs/spec.md).

Adresses vérifiées le 4 novembre 2026 (lecture de l'API GitHub) sous l'ancien nom du dépôt : à partir de la version 0.5.0, publiée à la fusion de la mission 050, les quatre releases existent et portent les fichiers cités.

## 1. Installer le projet sur le téléphone (QField)

À faire **une seule fois par appareil**, avec du réseau.

1. Ouvre QField.
2. Sur l'écran d'accueil, touche « Projets et jeux de données locaux ».
3. Touche le bouton d'actions en bas à droite (« Import Actions »), puis « Import URL ».
4. Colle l'adresse suivante, ou touche l'icône QR code du champ et vise le flashcode ci-dessous (le même, `flashcode-projet.png`, est aussi joint à la release) :
   `https://github.com/pobsteta/vision/releases/download/projet-modele/projet-vision.zip`

   <img src="docs/flashcodes/flashcode-projet.svg" width="200" alt="Flashcode de l'adresse du projet Vision (projet-vision.zip)">

5. Ouvre le projet **`vision.qgz`**.

Le zip contient `vision.qgz` et `saisie.gpkg` (la couche « Saisie terrain », vide).

### Les fonds de carte

`vision.qgz` contient cinq fonds, dans le groupe « Fonds de carte », du dessus au dessous :

| Fond | Affiché au départ | Hors ligne |
|---|---|---|
| **Cadastre** (parcelles, transparent, Géoplateforme IGN) | oui | à vérifier (critère n° 5, la veille puis J+2) |
| **Plan IGN v2** | oui | à vérifier (critère n° 5, la veille puis J+2) |
| **OpenStreetMap** | non, à cocher | **non : en ligne seulement** |
| **OpenTopoMap** (carte topographique) | non, à cocher | **non : en ligne seulement** |
| **BD ORTHO** (photo aérienne IGN) | non, à cocher | à vérifier (critère n° 5, la veille puis J+2) |

- **OpenStreetMap et OpenTopoMap ne marchent qu'avec du réseau.** La politique de l'OpenStreetMap Foundation interdit l'usage hors ligne de ses tuiles : ne compte pas sur ces deux fonds sans réseau, ni le lendemain. Leurs serveurs peuvent aussi refuser des tuiles (la politique de l'OSMF exige un User-Agent qui identifie l'application ; non vérifié avec QField).
- **Fonds IGN hors ligne : pas encore prouvé.** Le cache des tuiles de QGIS peut expirer, et l'essai du critère n° 5 (la veille, puis J+2) n'a pas encore été passé sur le Samsung. Ne pars pas sur le terrain en comptant sur ces fonds sans réseau avant d'avoir fait cet essai. Un fond embarqué se prépare sur PC avec QFieldSync (section suivante, mission 046).
- Le cadastre se superpose au fond affiché. Pour voir la BD ORTHO, coche-la : le cadastre reste au-dessus.
- Zoom maximal : 19 (cadastre, Plan IGN v2, BD ORTHO ; OpenStreetMap 19, **non vérifié, à mesurer sur le Samsung**), 13 pour OpenTopoMap (valeur la plus prudente des sources, à mesurer). Aucune clé n'est nécessaire. Les attributions (« © IGN », « © les contributeurs d'OpenStreetMap », OpenTopoMap) sont dans les propriétés de chaque couche.
- Le critère « fond visible hors ligne la veille et à J+2 » ne vaut que pour les fonds IGN.

Voir [`docs/spec.md`](docs/spec.md) § 3.4.

### Préparer un fond embarqué de l'UT (PC, QFieldSync)

Pour travailler sans réseau sur une UT, on fabrique sur un PC un fichier `basemap.mbtiles` (Plan IGN v2 et cadastre, de l'emprise de l'UT) avec l'extension QGIS **QFieldSync**. Seul ce fichier va sur le Samsung ; `vision.qgz`, `saisie.gpkg`, `vision-imports/` et le registre ne sont pas touchés. **OpenStreetMap et OpenTopoMap n'y sont pas** (en ligne seulement).

> **État de la mission 046.** Le projet modèle contient le thème de carte « Fond embarqué » et les réglages QFieldSync. **Décision D1 de Pascal (5 novembre 2026) : `vision.qgz` ne déclare pas la couche `basemap.mbtiles`** (QField affiche « Unable to load some layers » à chaque ouverture si le fichier d'une couche manque). C'est le **plugin Vision** (0.4.3, mission 048) qui ajoute le fond s'il le trouve à côté du projet. Les étapes 1 à 4 ci-dessous produisent le fichier, les étapes 5 à 7 le mettent en place. **Pas encore prouvé sur le Samsung** : l'essai reste à faire.
>
> **Ne choisis pas le thème « Fond embarqué » dans QField.** QField propose, de mémoire (à vérifier sur le Samsung), les thèmes de carte du projet dans son panneau des couches ; si l'agent choisit ce thème sur le terrain, la couche « Saisie terrain » et les couches importées sont masquées. Ce thème ne sert qu'à QFieldSync, sur PC.

1. **Installer QFieldSync** dans QGIS sur PC (menu Extensions, Installer/Gérer les extensions, chercher « QFieldSync »). Il faut le module Processing activé. Après installation, l'écran de configuration doit proposer « Tiles min zoom level » et « Tiles max zoom level » (une version plus ancienne a d'autres réglages : à vérifier).
2. **Ouvrir `vision.qgz`** dans QGIS, depuis un dossier **sans caractères spéciaux** dans son chemin (accents, espaces, symboles : QFieldSync refuse sinon, `check_files_have_unsupported_characters`), et **avec du réseau** (les tuiles sont téléchargées chez l'IGN pendant la fabrication ; sans réseau le fond sort vide, sans message). Avant de produire, **vérifier que le groupe « Fonds de carte » est coché** : le thème « Fond embarqué » le recoche à son application (`has-checked-group-info`, QGIS 3a92eb3), mais un groupe décoché donnerait un fond vide.
3. **Choisir l'emprise de l'UT** : dans les réglages QFieldSync du projet (Projet > Propriétés > « QField »), groupe « Base Map », vérifier : type « Map theme », thème **Fond embarqué**, tuile **256**, zoom min **13**, zoom max **17** (déjà réglés par le projet modèle), puis donner l'emprise de l'UT dans « Area of interest » (ou, sans emprise donnée, zoomer la carte sur l'UT : QFieldSync prend alors l'emprise affichée). Une emprise plus grande que l'UT coûte du temps et de la place.
4. **Produire** : « Package for QField », avec un dossier de sortie **différent** de celui de `vision.qgz` (QFieldSync le refuse sinon). QFieldSync fabrique tout le projet empaqueté : on **ne prend que le fichier `basemap.mbtiles`** du dossier produit et on jette le reste. Surtout **ne copie jamais le `saisie.gpkg` produit** (il est vide) sur celui du téléphone.
5. **Copier `basemap.mbtiles`** par câble USB dans le dossier du projet du Samsung, à côté de `vision.qgz` (même dossier que `saisie.gpkg`), en remplaçant celui d'une autre UT.
6. **Rouvrir le projet** : le plugin ajoute alors la couche « Fond embarqué (hors ligne) », cochée, en lecture seule, sans entrée dans la liste des couches importées ; elle revient à chaque réouverture tant que le fichier est là. Sans fichier : rien ne se passe, aucun message. Fichier illisible : « Fond embarqué (basemap.mbtiles) : fichier illisible, il n'est pas affiché. »
7. **Vérifier en mode avion** : zoomer sur l'UT ; le fond embarqué et les couches importées par-dessus doivent s'afficher. **Le fond embarqué recouvre les fonds en ligne sur son emprise** : pour voir la BD ORTHO, le décocher. QField le place sous les couches vecteur et au-dessus des fonds en ligne ; cet ordre réel sera vu à l'essai sur le Samsung.

- **Taille attendue (estimation, non mesurée)** : pour 10 km sur 10 km, au zoom max 17 (environ 0,8 m par pixel), environ 2 300 tuiles au niveau 17 et un tiers de plus pour les niveaux 13 à 16. D'après les tuiles du Plan IGN v2 mesurées par la mission 001, le Plan IGN seul fait de l'ordre de **35 à 90 Mo** ; le cadastre en ajoute (non mesuré). Un zoom 18 coûte environ quatre fois plus, un zoom 19 seize fois (JFC a parlé de 700 Mo, ce qui correspond au zoom 19, hypothèse à lui demander). À confirmer sur un essai réel : taille et durée à noter.
- Au-delà du zoom 17, QField agrandit les tuiles (image floue) ; les fonds en ligne gardent le zoom 19.
- **Licence : non tranchée.** Les conditions d'utilisation de cartes.gouv.fr (CGU) n'ont pas été lues, et rien n'a été lu sur l'usage hors ligne de tuiles IGN ni sur le cadastre : les lire (ou demander à l'IGN) avant de diffuser un fond embarqué. Garder l'attribution « © IGN ».
- Détail et sources : [`docs/referentiels/fond-embarque-qfieldsync.md`](docs/referentiels/fond-embarque-qfieldsync.md) ; réglages : `outils/projet-modele.mjs`.

Voir [`docs/spec.md`](docs/spec.md) § 3.4.

### Mettre le projet à jour

**N'importe pas le zip de mise à jour avec « Import URL »** : QField le décompresserait dans un dossier neuf, donc dans un autre projet, sans les points déjà saisis.

1. Télécharge `projet-vision-mise-a-jour.zip` sur l'ordinateur, dans la même release `projet-modele` :
   `https://github.com/pobsteta/vision/releases/download/projet-modele/projet-vision-mise-a-jour.zip`
2. Décompresse-le : il ne contient que `vision.qgz`.
3. Branche le téléphone par câble USB.
4. Copie `vision.qgz` dans le dossier du projet du téléphone, en remplaçant l'ancien.
5. Ne recopie **jamais** un `saisie.gpkg` vide par-dessus un `saisie.gpkg` rempli.

Voir [`docs/spec.md`](docs/spec.md) § 3.5.

## 2. Installer le plugin Vision

À faire une fois par appareil, avec du réseau.

1. Dans QField : Paramètres, Plugins, « Install plugin from URL ».
2. Colle l'adresse stable, ou touche l'icône QR code du champ et vise le flashcode ci-dessous (le même, `flashcode-plugin.png`, est aussi joint à la release du plugin) :
   `https://github.com/pobsteta/vision/releases/latest/download/plugin-vision.zip`

   <img src="docs/flashcodes/flashcode-plugin.svg" width="200" alt="Flashcode de l'adresse du plugin Vision (plugin-vision.zip)">

3. Valide, puis active le plugin si QField le demande.

À savoir :

- **Ne renomme pas le zip** : QField nomme le dossier du plugin d'après le nom du zip.
- Si tu as déjà l'ancien plugin du projet, celui d'avant son changement de nom (dossier `plugin-` suivi de l'ancien nom ; ADR 0009), **désinstalle-le une fois** avant, pour ne pas avoir deux boutons.
- Le bouton Vision de la barre d'outils **n'apparaît que dans un projet Vision**, c'est-à-dire un projet qui a la variable `vision_id` (c'est le cas de `vision.qgz`). Dans un autre projet, il reste caché.
- Pour tester une version pas encore publiée : préversion `plugin-essai`, `https://github.com/pobsteta/vision/releases/download/plugin-essai/plugin-vision.zip` (adresse d'essai, jamais « latest »).

## 3. Charger un zip avec plusieurs couches

**Tu prépares un zip ?** Lis d'abord [`docs/preparer-son-zip.md`](docs/preparer-son-zip.md) : formats, plafond, noms de couches et styles, messages de refus, en une page.

Le plugin 0.13.0 (sur `main`) fait ce qui suit. *(Correction du 7 décembre 2026, à lire avec la phrase : le test `tests/readme.test.mjs` impose cette formule ; « sur `main` » vaut **à la fusion de la PR de la mission 060, en relecture** ; d'ici là `main` est en 0.12.0 (PR #73, 30 novembre 2026) (l'ancienne mention « la 0.10.0 reste la version de `main` » est retirée). Texte posé avec la mission 057 (0.12.0), qui contient la 056 (0.11.0).)* Pas plus.

### Ce que le plugin lit aujourd'hui

Extensions sans tenir compte de la casse, à la racine du zip ou dans des dossiers :

- **GeoJSON** : fichiers `.geojson`, et fichiers `.json`, tentés comme GeoJSON. *Plugin 0.4.1 (mission 044, 5 novembre 2026) : un `.json` du zip qui ne s'ouvre pas, ou dont le contenu lisible n'est pas du GeoJSON, est **écarté** avec la ligne « `<chemin dans le zip>` : pas une couche GeoJSON, ignoré » ; ce n'est pas un refus et les autres couches sont chargées. Un `.json` qui s'ouvre est une couche comme les autres. Un `.geojson` illisible reste refusé (« : illisible »). Trace : sur l'appareil, le plugin ne peut pas lire le contenu d'un `.json` du zip (5 novembre 2026) ; avec le plugin 0.4.0, un `.json` qui ne s'ouvrait pas était refusé « : illisible ».*
- **Shapefile** (lecture confirmée sur l'appareil avec le plugin 0.4.0, 5 novembre 2026) : le `.shp` avec, dans le même dossier et sous le même nom, `.shx`, `.dbf`, `.prj` (obligatoires) et `.cpg` (conseillé). Un `.prj`, `.shx` ou `.dbf` absent fait refuser la couche ; un `.cpg` absent donne l'avertissement « accents peut-être mal lus ».
- **GeoPackage** (`.gpkg`) : **une couche par table vecteur**. Le plugin lit la liste des tables dans le fichier, sans réseau. Cette lecture n'est pas encore prouvée sur le téléphone (zip d'essai `essai-tables-z.zip` à essayer) : si elle échoue, ou si le GeoPackage n'a qu'une table attributaire sans géométrie, il est refusé (« tables illisibles »), il n'est jamais ignoré sans message.
- **GeoTIFF** (`.tif`, `.tiff`) : lu dans le zip, sans copie, avec le style par défaut de QGIS. Range-le dans le zip **sans compression** (`zip -0`) pour une lecture rapide.
- Un zip sans aucune couche de ces quatre formats donne le message « Aucune couche GeoJSON, Shapefile, GeoPackage ou GeoTIFF dans <nom du zip>. ».
- Shapefile, GeoJSON et GeoPackage sont copiés en GeoPackage dans `vision-imports/` : une couche Shapefile apparaît donc comme un GeoPackage.
- **Un `.csv` dont l'en-tête porte `ID_NAT_FRT` et `CODE_FRT`** (mission 057, plugin 0.12.0) n'est **pas une couche** : c'est la table des codes des forêts de l'ONF (marche à suivre : « Mettre à jour les codes des forêts », plus bas). Un `.csv` qui n'a **qu'une** des deux colonnes est refusé (« la colonne … manque ») ; tout autre `.csv` passe sans message (rien n'est fait). Depuis la 0.13.0 (mission 060), les codes des forêts publiques sont **déjà livrés** par le plugin et le projet : ce CSV n'est plus nécessaire que pour une table plus récente.

### Combien de couches

Un zip peut en contenir **autant qu'on veut** : chaque GeoJSON, chaque Shapefile, chaque table de GeoPackage et chaque GeoTIFF est une couche. Toutes les couches du zip sont chargées ; il n'y a pas de case à cocher dans la version actuelle (la spec § 1 en prévoit).

Les limites réelles :

- **Le zip entier doit peser 100 Mo au plus** (100 000 000 octets : `PLAFOND_LISTAGE_OCTETS` dans `plugin/vision-logique.mjs`). C'est la taille du fichier `.zip`, pas du contenu décompressé. Au-delà, le zip est refusé en bloc. *Plugin 0.6.0 (mission 052, décision de Pascal, 6 novembre 2026) : le plafond était de 10 Mo jusqu'à la 0.5.0 ; un zip de 50 Mo devrait se lire (pas encore essayé sur le téléphone).*
- **Deux couches de même nom** (`a/UG.geojson` et `b/UG.shp`, ou une table `UG` de GeoPackage) : la seconde est refusée, la première est chargée.
- **Ignorés sans message** : dossier `__MACOSX`, fichiers `._*` (zips faits sur Mac), `.qmd`, et tout autre fichier. Les fichiers annexes (`.tfw`, `.aux.xml`, `.qix`, `.sbn`, `.sbx`) vont avec leur couche, sans message.
- Une couche refusée n'empêche pas les autres.

### Étapes

1. Mets le zip sur le téléphone, dans n'importe quel dossier (par exemple Téléchargements). Pas besoin de réseau pour l'import.
2. Ouvre `vision.qgz`.
3. Touche le bouton Vision de la barre d'outils des plugins : le panneau Vision s'ouvre. Touche « Ajouter un zip ».
4. Choisis ton zip dans le sélecteur de fichiers Android. Autorise l'accès au stockage si Android le demande.
5. Lis le message du panneau : une ligne par couche refusée ou avertie, qui commence par le **chemin complet de la couche dans le zip**, avec son extension : `FRT.shp : …` à la racine, `Serre EA/réf/Parcelles.shp : …` dans des dossiers, `d/Serre.gpkg/Releves : …` pour une table de GeoPackage.
6. Regarde la carte. Les couches sont **en lecture seule**. Le plugin copie les couches vecteur en GeoPackage dans `vision-imports/` (dossier du projet), avec leur style ; les GeoTIFF restent lus dans la copie du zip.

### Retrouver et retirer

- **Réouverture** : ferme et rouvre le projet, ou redémarre le téléphone, les couches reviennent (sans réseau).
- **Retrait** : dans le panneau Vision, touche « Retirer » en face de la couche. La couche quitte la carte et le registre. Le plugin essaie d'effacer ses fichiers (`.gpkg`, `.qml`), vérifie, puis dit ce qui reste : « Fichiers restés sur l'appareil : … ». La copie du zip est effacée quand plus aucune couche ne s'en sert ; sinon, ou si l'effacement échoue : « Copie conservée sur l'appareil : … ».
- **Réimporter un zip sous le même nom** : il remplace l'ancien. Les couches de l'ancien zip qui ne sont plus dans le nouveau sont retirées, et leurs fichiers effacés (`.gpkg`, `.qml`, et les annexes `-wal`, `-shm`, `.aux.xml`). Pour une couche gardée, ses annexes sont effacées avant la réécriture ; si l'une résiste, la couche est gardée telle quelle (ancienne copie et registre inchangés) et le message nomme le fichier resté.
- **Dossier d'un zip** : `vision-imports/<nom du zip>/` est **laissé, vide**, quand sa dernière couche est retirée (QField n'offre pas d'effacement de dossier sûr : spec § 3.3 et § 11 n° 2). Il est réutilisé à l'import suivant.

### Les styles du manuel

Le plugin choisit le style dans cet ordre : le **style enregistré dans le GeoPackage** du zip (table `layer_styles`, voir plus bas), puis la **bibliothèque de styles** du plugin (voir plus bas), puis la règle par **nom de la couche** (sans extension, sans tenir compte de la casse ni des accents), puis la règle par champs, puis le style par défaut de QGIS. Un `.qml` posé dans le zip n'est **pas pris en charge pour l'instant** (voir plus bas).

| Couche | Nom reconnu (exemples) | Géométrie | Champ de l'étiquette |
|---|---|---|---|
| UG | `UG`, `ug_2026`, `UG-nord` | polygone | `CODE_UG` |
| Parcelles | `Parcelles`, `parcelle`, `Parcelles_A` | polygone | `CODE_PARC` |
| FRT | `FRT`, `frt 3` | polygone | `CODE_FRT` |
| ProdBois / Relevés | n'importe quel nom | point, avec les champs `essence` **et** `diametre` | essence puis diamètre (8 pt, liseré blanc) |

Couleurs, épaisseurs et tailles de police : [`docs/spec.md`](docs/spec.md) § 5.

- Les champs de code `CODE_UG`, `CODE_PARC` et `CODE_FRT` sont **provisoires** (casse libre). **Sans ce champ, la couleur s'applique mais aucune étiquette ne s'affiche.**
- Un nom reconnu mais en point ou en ligne (sans les champs `essence` et `diametre`) garde le style par défaut, avec un avertissement.
- **Un `.qml` posé dans le zip (`UG.qml` à côté de `UG.shp`, etc.) n'est pas pris en charge pour l'instant** : la fonction de QField qui lit un fichier texte (`FileUtils.readFileContent`) ne lit pas à l'intérieur d'un zip (les couches du zip, elles, sont bien lues par GDAL en `/vsizip/`), donc le plugin n'obtient jamais le contenu du `.qml`. La règle du manuel s'applique, avec l'avertissement « UG.shp : .qml illisible, style du manuel appliqué » (nom de la **couche**, pas du `.qml`). La surcharge par `.qml` est **reportée**, non abandonnée (décision de Pascal, 5 novembre 2026 ; détail : [`docs/spec.md`](docs/spec.md) § 5).
- Un GeoTIFF garde le style par défaut de QGIS.
- **Bibliothèque de styles** (*plugin 0.6.0, mission 052, 6 novembre 2026 ; pas encore essayée sur le téléphone*). Le plugin embarque 25 styles QGIS fournis par Pascal (dossier [`plugin/styles/`](plugin/styles/), embarqués dans le module `plugin/vision-bibliotheque.mjs`, généré à l'empaquetage). **Règle de correspondance : le nom de la couche (sans extension, casse et accents ignorés) doit être égal, en entier, au nom d'un style** : `RDF_UG.geojson`, `rdf_ug.shp` ou la table `RDF_UG` d'un GeoPackage prennent le style `RDF_UG` ; `RDF_UG_2026` ou `UG` ne le prennent pas. Un style de la bibliothèque passe **après** le style enregistré dans le GeoPackage et **avant** la règle du manuel ; il est écrit à côté de la copie (`RDF_UG.qml`) et revient à la réouverture. Si le style de la bibliothèque est illisible, la règle du manuel s'applique avec l'avertissement « `<chemin>` : .qml illisible, style du manuel appliqué ». Les 25 styles : `Bornes`, `D50`, `G`, `MNH`, `PPE`, `PPI`, `PPR`, `ParcCad`, `RDF_FRT`, `RDF_Parc`, `RDF_UG`, `VAT`, `arbre_bio`, `captages_eau`, `compoRVB`, `env_bdn_enjeu`, `env_bdn_observation`, `mnh_classe_res10m`, `reserves`, `stag_zonages`, `tiges_2024`, `tiges_2025`, `tiges_2026`, `voie_grumiers`, `voie_non_grumiers`.
  - **Six sont des styles de raster** (`D50`, `G`, `MNH`, `VAT`, `compoRVB`, `mnh_classe_res10m`) : ils sont dans la bibliothèque mais **ne sont pas appliqués pour l'instant** (jamais sur une couche vecteur, et un GeoTIFF reste lu dans le zip, sans style : ADR 0008). Une mission à part les traitera plus tard.
  - Constat, non modifié : les styles `RDF_UG`, `RDF_Parc` et `RDF_FRT` étiquettent par les champs `CCOD_UG`, `CCOD_PRF` et `CCOD_FRT`, alors que les règles du manuel utilisent les champs provisoires `CODE_UG`, `CODE_PARC` et `CODE_FRT` ([`docs/spec.md`](docs/spec.md) § 5, question à JFC).
- **Style enregistré dans un GeoPackage** (*plugin 0.4.2, mission 047, 5 novembre 2026*). Quand tu enregistres le style d'une couche dans QGIS avec « Enregistrer le style dans la base de données » (« Enregistrer comme style par défaut »), il est écrit dans la table `layer_styles` du `.gpkg`. Pour chaque table d'un GeoPackage du zip, le plugin lit ce style, sans réseau, et le garde **à la place** de la règle du manuel : la table `UG` d'un `Serre.gpkg` stylée par toi n'est plus bleue, elle garde ton style. S'il y a plusieurs styles pour la table, le plugin prend celui « par défaut », sinon le plus récent. Sans `layer_styles`, ou sans ligne pour la table, la règle du manuel s'applique comme avant, sans message. Si le style est vide ou n'est pas du XML QGIS, la règle du manuel s'applique avec l'avertissement « `<chemin>` : .qml illisible, style du manuel appliqué ». **Cette lecture n'est pas encore prouvée sur le téléphone** (même voie que la liste des tables : requête `SELECT` sur le GeoPackage) ; zip d'essai `essai-gpkg-style.zip`, plus bas.
- **Fond embarqué `basemap.mbtiles`** (*plugin 0.4.3, mission 048, 5 novembre 2026 ; pas encore prouvé sur le téléphone*) : voir les étapes 5 à 7 de « Préparer un fond embarqué de l'UT » plus haut. Détail technique : `docs/spec.md` § 3.4.

### Les couches de l'ONF (forêts, parcelles, points de secours)

*Mission 053, 25 et 26 novembre 2026 ; plugin 0.7.0. Le détail et les décisions : [`docs/spec.md`](docs/spec.md) § 3.6 et [ADR 0010](docs/adr/0010-couches-onf-wfs-et-cache-de-zone.md) (amendée le 26 novembre 2026).*

`vision.qgz` contient un groupe **« ONF Cache »** (sous « Saisie terrain », au-dessus des fonds de carte) avec trois couches du service public de l'ONF, aux styles fournis par Pascal : « Forêts publiques (© ONF) », « Parcelles forestières (© ONF) », « Points de secours (© ONF) ». **Il n'y a plus de couche en ligne (WFS) dans le projet** : ces trois couches se remplissent par le **cache**, que tu fais avec réseau avant de partir.

- **Prépare ta zone avant de partir.** Avec réseau, cadre ta zone du jour, touche le bouton Vision, puis **« Mettre en cache les couches ONF de cette zone »**. Le plugin enregistre sur le téléphone les trois couches de cette zone ; elles s'affichent dans le groupe « ONF Cache » et reviennent à chaque ouverture du projet, même en mode avion. Le panneau affiche « Cache ONF du JJ/MM/AAAA : … » (les nombres d'objets). Tant que le cache n'est pas fait, le groupe est vide.
- **Zoom** : les parcelles et les points de secours n'apparaissent qu'en zoomant (en deçà du 1:50 000) ; les forêts sont visibles à toutes les échelles.
- **Un carré de 30 km de côté, centré sur le centre de la carte, quel que soit le zoom** (plugin 0.11.0, décision de Pascal du 30 novembre 2026, mission 056) : plus besoin de choisir le zoom, plus de refus « zone trop grande ». **15 000 objets par couche au plus** ; au-delà, le plugin refuse et garde l'ancien cache (texte du refus validé par Pascal le 30 novembre 2026). Un carré qui déborde de la France (frontière, littoral) est **réduit à la partie française** (emprise de vraisemblance, décision de Pascal du 30 novembre 2026) ; la carte dont le centre est hors de France métropolitaine est refusée. **Non prouvé** : le centre de la carte sur le Samsung ; le temps et la mémoire à 15 000 objets. Détail : [spec § 3.6](docs/spec.md).
- **Une seule zone à la fois** : un nouveau cache remplace l'ancien, mais seulement s'il réussit en entier ; sinon l'ancien est gardé et un message le dit. Si le message est « Cache ONF prêt : fermez puis rouvrez le projet pour l'afficher. », ferme puis rouvre le projet.
- **Vider le cache** (plugin 0.10.0, mission 054, 26 novembre 2026) : bouton Vision, puis **« Vider le cache ONF »** (visible seulement quand un cache existe), puis **« Oui, vider »** (la question se referme seule après 15 secondes). Les trois couches restent dans la légende, vides ; les zips importés et la saisie ne sont pas touchés ; il faudra du réseau pour refaire un cache. Détail : [spec § 3.6](docs/spec.md).
- **Ces couches sont en lecture seule.** Un zip nommé `_cache-onf.zip` est refusé : nom réservé par Vision.
- **Le service de l'ONF n'est joignable qu'en http** (pas de https) : c'est normal, et ses données sont publiques. Aucune clé n'est nécessaire.

**Mettre à jour un appareil déjà en service** (il a déjà un projet Vision et, peut-être, un cache de l'ancienne version). **Respecte cet ordre** :

1. **Mets à jour le plugin** d'abord.
2. **Ouvre le projet une fois** (le plugin prépare les trois fichiers vides du cache).
3. **Copie le nouveau `vision.qgz`** (câble USB, en remplaçant l'ancien : voir les notes de la release « Projet modèle Vision »).
4. **Rouvre le projet, puis coche « ONF Cache » dans la légende.** QField réapplique l'ancien état de la légende (il garde l'état de chaque projet) : le nouveau groupe arrive décoché. Ton ancien cache est repris dans « ONF Cache » à cette ouverture.

Dans un autre ordre (nouveau `vision.qgz` avant le plugin), la page « Impossible de charger certaines couches » s'affiche une fois et les couches ONF restent vides jusqu'à la réouverture du projet.

**Limites connues** (acceptées par Pascal) :

- Chaque cache laisse sur le téléphone un dossier vide dans `vision-imports/_cache-onf/` : sans conséquence, sans moyen de l'effacer depuis Vision.
- Avec l'**ancien** `vision.qgz` (avant la copie du nouveau), le cache s'affiche en tête de liste et peut perdre ses couleurs ; la copie du nouveau `vision.qgz` règle cela.
- **Un seul projet Vision par appareil** : deux projets Vision sur le même téléphone partagent la liste des couches ajoutées et le cache (le cache de l'un remplace celui de l'autre). Si tu en as essayé plusieurs, garde-en un.
- Pas encore prouvé sur le téléphone : les flèches des points de secours, une zone proche des plafonds.
- Source et mesures du service : [`docs/referentiels/onf-wfs.md`](docs/referentiels/onf-wfs.md).

### Mettre à jour les codes des forêts (plugin 0.12.0, mission 057, décisions de Pascal du 30 novembre 2026 ; livraison avec le plugin 0.13.0, mission 060, décision du 7 décembre 2026)

La couche « Forêts publiques (© ONF) » affiche le **code court** de chaque forêt (`CODE_FRT`) à la place de son identifiant. Le plugin le lit dans une table de correspondance (`ID_NAT_FRT`, `CODE_FRT`) gardée sur le téléphone, qui vient d'un fichier CSV de l'ONF.

**Depuis la 0.13.0, aucun zip n'est nécessaire pour les forêts publiques.** *(Corrige, sans l'effacer, « Ce CSV n'est jamais dans le dépôt » de la 0.12.0.)* Le dépôt public porte la table des forêts publiques seulement (régimes AS et DO, colonnes `ID_NAT_FRT;CODE_FRT`, 17 125 lignes : `plugin/donnees/codes_forets_onf.csv` ; forêts privées et libellés exclus, ils portent des noms de particuliers). Le plugin l'embarque et **remplit la table à l'ouverture du projet si elle est vide** (sans message) ; `projet-vision.zip` la livre déjà remplie. Une table non vide n'est jamais écrasée. **Un zip avec un CSV de codes la remplace toujours** : c'est la voie d'une table plus récente (marche à suivre ci-dessous).

**Changer la table livrée dans le dépôt** (nouvel export de l'ONF ; pour le mainteneur, pas pour l'agent) :

1. Ne garde que `ID_NAT_FRT;CODE_FRT` des forêts de régime AS et DO, et remplace `plugin/donnees/codes_forets_onf.csv` (aucune ligne PR, aucun libellé).
2. Régénère le module embarqué : `node plugin/empaqueter.mjs --codes-forets` (le fichier `plugin/vision-codes-forets.mjs` est généré, ne pas le modifier à la main).
3. Mets à jour l'**empreinte sha256 figée** dans `tests/codes-forets-livres-060.test.mjs` : le test échoue tant qu'elle n'est pas changée (c'est voulu).
4. Monte la version du plugin (`plugin/metadata.txt`), lance `node --test`, ouvre une PR. Détail : [`docs/referentiels/codes-forets-onf.md`](docs/referentiels/codes-forets-onf.md) § 11.

**Mettre à jour les codes avec un zip** (table plus récente que celle du plugin, ou forêts hors AS et DO) :

1. **Prépare le zip** : mets le CSV de l'ONF (exemple d'en-tête inventé : `ID_NAT_FRT;CODE_FRT;…`, une ligne `F99999Z;ESSAI&B;…`) (par exemple `Export_forets_actives.csv`, séparateur `;`, première ligne `ID_NAT_FRT;CODE_FRT;…`) dans un zip. Le plugin reconnaît le fichier **à son en-tête** (les colonnes `ID_NAT_FRT` et `CODE_FRT`), pas à son nom. Un seul CSV de codes par zip ; il peut voyager avec d'autres couches. Voir [`docs/preparer-son-zip.md`](docs/preparer-son-zip.md).
2. **Copie le zip sur le téléphone**, comme n'importe quel zip (section « Étapes » plus haut).
3. **Importe-le** dans le panneau Vision, **sans réseau** : aucun réseau n'est nécessaire.
4. **Lis le message** du panneau : « Codes des forêts ONF : 17 709 forêts (table du JJ/MM/AAAA). » (la date est celle de l'import ; avec une table déjà présente : « …, à la place de la précédente (… forêts). »). Les étiquettes des forêts changent **sans rouvrir le projet**. **Exception :** sur un appareil qui vient de recevoir le nouveau `vision.qgz` (table des codes créée à l'instant), la couche des codes n'est lue qu'à la **réouverture suivante** du projet : l'étiquette apparaît alors.
5. **En cas de refus** (colonne absente, ligne tronquée, code ou identifiant vide, identifiant en double, plusieurs CSV de codes dans un zip) : le message dit le motif et « La table précédente est gardée ». C'est tout ou rien.

À savoir :

- Le CSV n'est **pas une couche** : il n'est pas affiché comme couche, ne passe pas par le contrôle d'emprise et n'entre pas au registre.
- **Ni le cache ONF ni « Vider le cache ONF » ne touchent la table.** Seul un nouvel import la remplace.
- Sans table, ou pour une forêt absente de la table, la forêt garde son **identifiant** (comme avant). Depuis la 0.13.0 la table est livrée remplie (plugin à l'ouverture si vide, et zip de première installation) ; elle n'est vide que si l'écriture échoue. Avec un **ancien `vision.qgz`**, l'identifiant reste affiché : copie le nouveau `vision.qgz` (consigne de mise à jour plus haut).
- **Non prouvé sur le Samsung** : l'étiquette (`get_feature`) à l'écran sous QField 4.3.8 ; l'écriture d'une table sans géométrie (le repli GML n'est pas codé) ; la lecture du CSV de 1,4 Mo ; la casse de `iidtn_frt`. Depuis la 0.13.0, non prouvés non plus : le temps de la première ouverture avec remplissage, l'import d'un module de 326 Ko, et un appareil neuf sans `projet-vision.zip` (étiquettes à la réouverture). Trois textes de refus attendent la validation de Pascal. Détail : [`docs/referentiels/codes-forets-onf.md`](docs/referentiels/codes-forets-onf.md) et [spec § 3.6](docs/spec.md).

### Systèmes de coordonnées

- Un GeoJSON sans membre `crs` est lu en **WGS84 (CRS84)**, comme le veut la RFC 7946. Un GeoJSON avec un membre `crs` est lu dans ce système.
- Toute couche est reprojetée en Lambert 93 (EPSG:2154), puis son emprise doit tomber en France métropolitaine.
- **Un GeoJSON en Lambert 93 sans membre `crs` est refusé** : « Coordonnées incohérentes : système mal déclaré ? ». Ajoute le membre `crs`, ou exporte en WGS84.

### Messages de refus

Le texte exact de chaque refus et avertissement est dans [`docs/spec.md`](docs/spec.md) § 4. Le plugin ne permet pas de forcer le chargement d'une couche refusée.

### Zip d'essai

Un zip de démonstration (données fictives, aux noms du manuel : UG, Parcelles, FRT, ProdBois, tout en GeoJSON) est dans la préversion `essai-manuel` :

`https://github.com/pobsteta/vision/releases/download/essai-manuel/essai-manuel-geojson.zip`

<img src="docs/flashcodes/flashcode-essai-manuel-geojson.svg" width="200" alt="Flashcode de l'adresse de essai-manuel-geojson.zip">

`essai-manuel.zip`, de la même préversion, porte les mêmes couches avec UG, Parcelles et FRT en Shapefile :

`https://github.com/pobsteta/vision/releases/download/essai-manuel/essai-manuel.zip`

<img src="docs/flashcodes/flashcode-essai-manuel.svg" width="200" alt="Flashcode de l'adresse de essai-manuel.zip">

`essai-gpkg-style.zip`, de la même préversion (données fictives, mission 047), contient un GeoPackage de deux tables : `Parcelles`, avec un style enregistré (contour vert épais), doit le garder ; `UG`, sans style enregistré, prend le bleu du manuel :

`https://github.com/pobsteta/vision/releases/download/essai-manuel/essai-gpkg-style.zip`

(adresse d'essai : son flashcode est dans les notes de la préversion `essai-manuel`.)

## 4. Pour les développeurs

- Brief : [`docs/brief.md`](docs/brief.md). Spécification : [`docs/spec.md`](docs/spec.md). Décisions d'architecture : [`docs/adr/`](docs/adr/) (index : [`docs/adr/README.md`](docs/adr/README.md)).
- Code du plugin : [`plugin/`](plugin/). Les plans [`plugin/PLAN.md`](plugin/PLAN.md), [`plugin/PLAN-012.md`](plugin/PLAN-012.md) et [`outils/PLAN-021.md`](outils/PLAN-021.md) sont de l'**historique périmé** (bandeau en tête) : la référence est la spec.
- Tests : `node --test` à la racine (commande dans [`.claude/test-command`](.claude/test-command)). **Deux échecs attendus sans Python/pyproj** : « le script se relance sans argument (contour versé)… » et « le script sort en erreur si l'empreinte du contour diffère » (`tests/emprise.test.mjs`) lancent [`outils/emprise.py`](outils/emprise.py), qui importe `pyproj` (`ModuleNotFoundError`). Pour les faire passer : Python 3.12 puis `pip install -r outils/requirements.txt` (`pyproj==3.8.0`). Ces deux tests ne concernent pas le plugin (ils contrôlent l'emprise de la métropole, outil de référence) ; les autres tests passent sans rien installer. Constat du 26 novembre 2026 : 1137 réussis, 2 échecs, sans pyproj.
- Méthode de travail, rôles, sources de vérité : [`CLAUDE.md`](CLAUDE.md). Mémoire du projet : [`pilotage/journal.md`](pilotage/journal.md) (ajout seul).
- Aucune clé ni donnée de l'ONF dans le dépôt. Licence du plugin : GPL-3.0-or-later.

### Publier une version (lu dans `.github/workflows/`)

1. Monter la version à **deux endroits**, qui doivent rester égaux : `version=` dans [`plugin/metadata.txt`](plugin/metadata.txt) et la constante `VERSION` de [`plugin/vision-logique.mjs`](plugin/vision-logique.mjs) (la release lit `metadata.txt`).
2. Branche de mission : un push déclenche [`release-plugin.yml`](.github/workflows/release-plugin.yml) **seulement s'il touche `plugin/**`, `tests/**` ou ce workflow lui-même** (clé `paths` du fichier), et qui écrase la préversion `plugin-essai` (jamais « latest »), pour l'essai sur le Samsung avant fusion. Le déclencheur de branche est écrit dans le workflow : une nouvelle branche de mission doit y être ajoutée.
3. Fusion de la PR dans `main` : release `plugin-v<version>` (« latest », adresse stable `releases/latest/download/plugin-vision.zip`), **seulement si `plugin/` a changé** dans le push ([`outils/decider-release.mjs`](outils/decider-release.mjs)) ; refusée (workflow rouge) si l'étiquette existe déjà, d'où la montée de version. Lancement manuel possible sur `main`.
4. Projet modèle : [`release-projet-modele.yml`](.github/workflows/release-projet-modele.yml), sur `main` quand `vision.qgz`, `saisie.gpkg`, `outils/projet-modele.mjs`, `outils/zips-projet-modele.mjs` ou son propre fichier (`release-projet-modele.yml`) changent (clé `paths` du workflow) : release à étiquette fixe `projet-modele` (`projet-vision.zip`, `projet-vision-mise-a-jour.zip`), recréée à chaque fois ; lancement manuel sur une autre branche : préversion `projet-modele-essai`.
5. Zips d'essai : [`release-essai-manuel.yml`](.github/workflows/release-essai-manuel.yml), préversion à étiquette fixe `essai-manuel` (jamais « latest »). Chaque publication lance d'abord `node --test`, génère les flashcodes et les contrôle par décodage. [`release-prototype.yml`](.github/workflows/release-prototype.yml) est de l'historique : ne pas relancer (ADR 0009).

### Versions de référence

| Quoi | Version | Source |
|---|---|---|
| QField | 4.3.7 (Samsung de Pascal ; sources lues pour toute API de plugin) | [ADR 0003](docs/adr/0003-zip-et-registre.md), [ADR 0008](docs/adr/0008-couches-sorties-du-zip.md), [spec § 3.3](docs/spec.md) |
| QGIS | commit `3a92eb3`, celui qu'embarque QField 4.3.7 | commentaires de [`plugin/vision-logique.mjs`](plugin/vision-logique.mjs) l. 17, 47, 57 ; fiches [034](pilotage/missions/034-crs-valide.md) et [038](pilotage/missions/038-compter-entites.md) |
| QFieldSync (extension QGIS, fond embarqué sur PC) | **non épinglé** : version réelle à noter lors du premier essai | [référentiel](docs/referentiels/fond-embarque-qfieldsync.md) § 6 n° 4 (points non vérifiés) |
| Node.js | 22 | workflows de release (`node-version`) |
| Python | 3.12 ; `pyproj==3.8.0` | workflows ; [`outils/requirements.txt`](outils/requirements.txt) |

### Prérequis des outils (poste de développement)

- **Tests** : Node.js 22 et `node --test`, sans dépendance à installer ; `node:sqlite` est employé par l'outil du projet modèle ([`outils/projet-modele.mjs`](outils/projet-modele.mjs)).
- **Flashcodes** ([`outils/flashcodes.mjs`](outils/flashcodes.mjs)) : `qrencode` (génération) et `zbarimg`, paquet `zbar-tools` (contrôle par décodage) ; les workflows les installent par `apt`. Sans eux, les tests de flashcodes ne les exigent que si `VISION_FLASHCODES_EXIGER=1` (variable posée par les workflows).
- **Emprise de la métropole** ([`outils/emprise.py`](outils/emprise.py)) : Python 3.12 et `pip install -r outils/requirements.txt` (`pyproj==3.8.0`, qui apporte PROJ).
- **Mesure des fonds IGN** ([`outils/mesure-fonds.sh`](outils/mesure-fonds.sh)) : `curl` et un accès à `data.geopf.fr`.
- **Fond embarqué** : QGIS et son extension QFieldSync, sur PC (voir § 1).

### Services externes

| Service | Pour quoi | Source de l'adresse et des limites |
|---|---|---|
| Géoplateforme IGN (`data.geopf.fr`) | Plan IGN v2, BD ORTHO, cadastre (XYZ, sans clé) | [`docs/referentiels/fonds-ign.md`](docs/referentiels/fonds-ign.md), [`docs/referentiels/fonds-osm-cadastre.md`](docs/referentiels/fonds-osm-cadastre.md) |
| OpenStreetMap (`tile.openstreetmap.org`) | fond en ligne seulement (politique de l'OSMF) | [`docs/referentiels/fonds-osm-cadastre.md`](docs/referentiels/fonds-osm-cadastre.md), [spec § 3.4](docs/spec.md) |
| OpenTopoMap (`tile.opentopomap.org`) | fond en ligne seulement | idem |
| ONF (`ws.carmencarto.fr`, WFS en http, sans clé) | forêts publiques, parcelles forestières, points de rencontre des secours (cache de zone, groupe « ONF Cache ») | [`docs/referentiels/onf-wfs.md`](docs/referentiels/onf-wfs.md), [spec § 3.6](docs/spec.md), [ADR 0010](docs/adr/0010-couches-onf-wfs-et-cache-de-zone.md) |
| GitHub (dépôt `pobsteta/vision`, Releases, Actions) | code, publication des zips et flashcodes | workflows ci-dessus |

SCAN 25 : pas branché (licence et clé de l'ONF à confirmer par JFC ; aucune clé dans le dépôt). Les couches WFS publiques de l'ONF (ci-dessus) n'ont rien à voir avec le SCAN 25.

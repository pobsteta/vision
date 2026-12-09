# Vision

Vision est un projet QField modèle (`vision.qgz`) pour toute unité territoriale de métropole, avec les fonds IGN en flux. Un plugin QField, écrit pour Vision, permet à l'agent d'ajouter sur le terrain, depuis un zip, les couches dont il a besoin, affichées aux couleurs du manuel.

Ce qu'on construit, pour qui : [`docs/brief.md`](docs/brief.md). Le détail du comportement : [`docs/spec.md`](docs/spec.md). Numéro de version du plugin : `version=` dans [`plugin/metadata.txt`](plugin/metadata.txt), seule source (la version publiée est la release « latest »).

## 1. Installer le projet sur le téléphone (QField)

À faire **une seule fois par appareil**, avec du réseau.

1. Ouvre QField.
2. Sur l'écran d'accueil, touche « Projets et jeux de données locaux ».
3. Touche le bouton d'actions en bas à droite (« Import Actions »), puis « Import URL ».
4. Colle l'adresse suivante, ou touche l'icône QR code du champ et vise le flashcode ci-dessous :
   `https://github.com/pobsteta/vision/releases/download/projet-modele/projet-vision.zip`

   <img src="docs/flashcodes/flashcode-projet.svg" width="200" alt="Flashcode de l'adresse du projet Vision (projet-vision.zip)">

5. Ouvre le projet **`vision.qgz`**.

Le zip contient `vision.qgz`, `saisie.gpkg` (couche « Saisie terrain », vide) et les trois GeoPackage vides du cache ONF (`vision-imports/_cache-onf/actuel/`), qui évitent la page « Impossible de charger certaines couches » à la première ouverture.

### Les fonds de carte

`vision.qgz` contient cinq fonds, dans le groupe « Fonds de carte » :

| Fond | Affiché au départ | Hors ligne |
|---|---|---|
| **Cadastre** (parcelles, transparent, Géoplateforme IGN) | oui | à vérifier (critère n° 5, la veille puis J+2) |
| **Plan IGN v2** | oui | à vérifier (critère n° 5, la veille puis J+2) |
| **OpenStreetMap** | non, à cocher | **non : en ligne seulement** |
| **OpenTopoMap** (carte topographique) | non, à cocher | **non : en ligne seulement** |
| **BD ORTHO** (photo aérienne IGN) | non, à cocher | à vérifier (critère n° 5, la veille puis J+2) |

- **OpenStreetMap et OpenTopoMap ne marchent qu'avec du réseau** : la politique de l'OpenStreetMap Foundation interdit l'usage hors ligne de ses tuiles. Leurs serveurs peuvent aussi refuser des tuiles (la politique exige un User-Agent qui identifie l'application ; non vérifié avec QField).
- **Fonds IGN hors ligne : pas encore prouvé.** Le cache des tuiles de QGIS peut expirer et l'essai du critère n° 5 n'a pas été passé sur le Samsung. Ne pars pas sur le terrain en comptant sur ces fonds sans réseau avant cet essai ; le fond embarqué (voir plus bas) est la voie prévue.
- Le cadastre se superpose au fond affiché ; pour voir la BD ORTHO, coche-la, le cadastre reste au-dessus.
- Zoom maximal : 19 (cadastre, Plan IGN v2, BD ORTHO ; OpenStreetMap 19, **non vérifié, à mesurer sur le Samsung**), 13 pour OpenTopoMap (à mesurer). Aucune clé n'est nécessaire.

Voir [`docs/spec.md`](docs/spec.md) § 3.4.

### Préparer un fond embarqué de l'UT (PC, QFieldSync)

Pour travailler sans réseau sur une UT, on fabrique sur un PC un fichier `basemap.mbtiles` avec l'extension QGIS QFieldSync, puis on le copie à côté de `vision.qgz` : le plugin l'ajoute. **Pas encore prouvé sur le Samsung.** **Ne choisis pas le thème de carte « Fond embarqué » dans QField** (à vérifier sur le Samsung) : il masquerait la couche « Saisie terrain » et les couches importées.

Procédure pas à pas, taille, licence : [`docs/fond-embarque.md`](docs/fond-embarque.md).

### Mettre le projet à jour

**N'importe pas le zip de mise à jour avec « Import URL »** : QField le décompresserait dans un dossier neuf, donc dans un autre projet, sans les points déjà saisis.

1. Télécharge `projet-vision-mise-a-jour.zip` sur l'ordinateur :
   `https://github.com/pobsteta/vision/releases/download/projet-modele/projet-vision-mise-a-jour.zip`
2. Décompresse-le : il ne contient que `vision.qgz` (il ne peut rien écraser).
3. Branche le téléphone par câble USB.
4. Copie `vision.qgz` dans le dossier du projet du téléphone, en remplaçant l'ancien.
5. Ne recopie **jamais** un `saisie.gpkg` vide par-dessus un `saisie.gpkg` rempli, ni les GeoPackage du cache ONF de `projet-vision.zip` par-dessus un cache rempli.

**Ordre** : si la nouvelle version change aussi le plugin, **mets à jour le plugin avant de copier `vision.qgz`** (section 2).

L'adresse ne change pas d'une version à l'autre ; le zip de mise à jour n'a pas de flashcode (QField l'importerait dans un dossier neuf).

Voir [`docs/spec.md`](docs/spec.md) § 3.5.

## 2. Installer le plugin Vision

À faire une fois par appareil, avec du réseau.

1. Dans QField : Paramètres, Plugins, « Install plugin from URL ».
2. Colle l'adresse stable, ou touche l'icône QR code du champ et vise le flashcode ci-dessous :
   `https://github.com/pobsteta/vision/releases/latest/download/plugin-vision.zip`

   <img src="docs/flashcodes/flashcode-plugin.svg" width="200" alt="Flashcode de l'adresse du plugin Vision (plugin-vision.zip)">

3. Valide, puis active le plugin si QField le demande.

### Mettre à jour le plugin déjà installé

1. Avec du réseau, refais **exactement le même geste** : Paramètres, Plugins, « Install plugin from URL », même adresse stable. La réinstallation remplace la version en place (d'après le code de QField ; **à vérifier sur le Samsung** pour une vraie montée de version, ainsi que la façon de lire le numéro installé). En attendant, ferme et rouvre le projet après la mise à jour.
2. **Ensuite seulement**, copie le nouveau `vision.qgz` s'il a changé (section 1). Ordre : **plugin, puis `vision.qgz`**.

### À savoir

- **Ne renomme pas le zip** : QField nomme le dossier du plugin d'après le nom du zip.
- Si tu as l'ancien plugin du projet, celui d'avant son changement de nom (dossier `plugin-` suivi de l'ancien nom ; ADR 0009), **désinstalle-le une fois** avant, pour ne pas avoir deux boutons.
- Le bouton Vision de la barre d'outils **n'apparaît que dans un projet Vision**, c'est-à-dire qui a la variable `vision_id` (c'est le cas de `vision.qgz`).
- Pour tester une version pas encore publiée : préversion `plugin-essai`, `https://github.com/pobsteta/vision/releases/download/plugin-essai/plugin-vision.zip` (adresse d'essai, écrasée à chaque envoi d'une branche d'essai).

## 3. Charger un zip avec plusieurs couches

**Tu prépares un zip ?** Lis d'abord [`docs/preparer-son-zip.md`](docs/preparer-son-zip.md) : formats, plafond, noms de couches et styles, messages de refus, en une page.

Le plugin 0.14.0 (sur `main`) fait ce qui suit. Pas plus.

### Ce que le plugin lit

Extensions sans tenir compte de la casse, à la racine du zip ou dans des dossiers :

- **GeoJSON** : fichiers `.geojson`, et fichiers `.json`, tentés comme GeoJSON. Un `.json` qui ne s'ouvre pas, ou qui n'est pas du GeoJSON, est **écarté** avec la ligne « `<chemin dans le zip>` : pas une couche GeoJSON, ignoré » ; ce n'est pas un refus, les autres couches sont chargées. Un `.geojson` illisible est refusé (« : illisible »).
- **Shapefile** (lecture confirmée sur l'appareil) : le `.shp` avec, dans le même dossier et sous le même nom, `.shx`, `.dbf`, `.prj` (obligatoires) et `.cpg` (conseillé). Un `.prj`, `.shx` ou `.dbf` absent fait refuser la couche ; un `.cpg` absent donne l'avertissement « accents peut-être mal lus ».
- **GeoPackage** (`.gpkg`) : **une couche par table vecteur**. Cette lecture des tables n'est pas encore prouvée sur le téléphone (zip d'essai `essai-gpkg-style.zip`, plus bas) : si elle échoue, ou si le GeoPackage n'a qu'une table sans géométrie, il est refusé (« tables illisibles »), jamais ignoré sans message.
- **GeoTIFF** (`.tif`, `.tiff`) : lu dans le zip, sans copie, avec le style par défaut de QGIS. Range-le dans le zip **sans compression** (`zip -0`) pour une lecture rapide.
- Un zip sans aucune couche de ces formats donne : « Aucune couche GeoJSON, Shapefile, GeoPackage ou GeoTIFF dans <nom du zip>. ».

### Combien de couches

Un zip peut en contenir **autant qu'on veut** : chaque GeoJSON, chaque Shapefile, chaque table de GeoPackage et chaque GeoTIFF est une couche. Toutes sont chargées ; il n'y a pas de case à cocher.

- **Le zip entier doit peser 100 Mo au plus** (100 000 000 octets, `PLAFOND_LISTAGE_OCTETS` dans `plugin/vision-logique.mjs`), taille du fichier `.zip` et non du contenu décompressé. Au-delà, le zip est refusé en bloc. Un zip de 50 Mo devrait se lire (pas encore essayé sur le téléphone).
- **Deux couches de même nom** : la seconde est refusée, la première est chargée.
- **Ignorés sans message** : dossier `__MACOSX`, fichiers `._*`, `.qmd`, et tout autre fichier. Les fichiers annexes (`.tfw`, `.aux.xml`, `.qix`, `.sbn`, `.sbx`) vont avec leur couche.
- Une couche refusée n'empêche pas les autres.

### Étapes

1. Mets le zip sur le téléphone, dans n'importe quel dossier (par exemple Téléchargements). Pas besoin de réseau.
2. Ouvre `vision.qgz`.
3. Touche le bouton Vision de la barre d'outils des plugins, puis « Ajouter un zip ».
4. Choisis ton zip dans le sélecteur de fichiers Android. Autorise l'accès au stockage si Android le demande.
5. Lis le message du panneau : une ligne par couche refusée ou avertie, qui commence par le **chemin complet de la couche dans le zip**, avec son extension (`FRT.shp : …`, `Serre EA/réf/Parcelles.shp : …`, `d/Serre.gpkg/Releves : …`).
6. Regarde la carte. Les couches sont **en lecture seule**. Le plugin copie les couches vecteur en GeoPackage dans `vision-imports/` (dossier du projet), avec leur style ; une couche Shapefile apparaît donc comme un GeoPackage. Les GeoTIFF restent lus dans la copie du zip.

### Retrouver et retirer

- **Réouverture** : ferme et rouvre le projet, ou redémarre le téléphone, les couches reviennent (sans réseau).
- **Retrait** : dans le panneau Vision, touche « Retirer » en face de la couche. Elle quitte la carte et le registre ; le plugin efface ses fichiers, vérifie, puis dit ce qui reste : « Fichiers restés sur l'appareil : … ». La copie du zip est effacée quand plus aucune couche ne s'en sert ; sinon, ou si l'effacement échoue : « Copie conservée sur l'appareil : … ».
- **Réimporter un zip sous le même nom** : il remplace l'ancien. Les couches de l'ancien zip absentes du nouveau sont retirées, fichiers effacés. Si un fichier d'une couche gardée résiste à l'effacement, la couche est gardée telle quelle et le message nomme le fichier resté.
- **Dossier d'un zip** : `vision-imports/<nom du zip>/` est **laissé, vide**, quand sa dernière couche est retirée ; il est réutilisé à l'import suivant (spec § 3.3).

### Les styles

Le plugin choisit le style dans cet ordre : le **style enregistré dans le GeoPackage** du zip, puis la **bibliothèque de styles** du plugin, puis la règle du manuel par **nom de la couche** (sans extension, casse et accents ignorés), puis la règle par champs, puis le style par défaut de QGIS.

| Couche | Nom reconnu (exemples) | Géométrie | Champ de l'étiquette |
|---|---|---|---|
| Parcelles | `Parcelles`, `parcelle`, `Parcelles_A` | polygone | `CODE_PARC` |
| FRT | `FRT`, `frt 3` | polygone | `CODE_FRT` |
| ProdBois / Relevés | n'importe quel nom | point, avec les champs `essence` **et** `diametre` | essence puis diamètre (8 pt, liseré blanc) |

Couleurs, épaisseurs et tailles de police : [`docs/spec.md`](docs/spec.md) § 5.

- Les champs de code `CODE_PARC` et `CODE_FRT` sont **provisoires** (casse libre). **Sans ce champ, la couleur s'applique mais aucune étiquette ne s'affiche.**
- **Un `.qml` posé dans le zip n'est pas pris en charge pour l'instant** : QField ne sait pas lire un fichier texte à l'intérieur d'un zip. La règle du manuel s'applique, avec l'avertissement « Parcelles.shp : .qml illisible, style du manuel appliqué » (nom de la **couche**). Surcharge par `.qml` reportée : [`docs/spec.md`](docs/spec.md) § 5.
- Un GeoTIFF garde le style par défaut de QGIS.
- Bibliothèque de 25 styles (nom de la couche égal au nom du style), style enregistré dans un GeoPackage, messages « .qml illisible » : [`docs/styles.md`](docs/styles.md). Ni l'un ni l'autre n'est encore prouvé sur le téléphone.
- **Fond embarqué `basemap.mbtiles`** : voir « Préparer un fond embarqué de l'UT » (section 1) ; pas encore prouvé sur le téléphone. Détail : [`docs/spec.md`](docs/spec.md) § 3.4.

### Les couches de l'ONF (forêts, parcelles, points de secours)

Détail et décisions : [`docs/spec.md`](docs/spec.md) § 3.6 et [ADR 0010](docs/adr/0010-couches-onf-wfs-et-cache-de-zone.md).

`vision.qgz` contient un groupe **« ONF Cache »** (sous « Saisie terrain », au-dessus des fonds de carte) avec trois couches du service public de l'ONF : « Forêts publiques (© ONF) », « Parcelles forestières (© ONF) », « Points de secours (© ONF) ». Elles se remplissent par le **cache**, que tu fais avec réseau avant de partir.

- **Prépare ta zone avant de partir.** Avec réseau, cadre ta zone du jour, touche le bouton Vision, puis **« Mettre en cache les couches ONF de cette zone »**. Les trois couches de cette zone sont enregistrées sur le téléphone, s'affichent dans « ONF Cache » et reviennent à chaque ouverture du projet, même en mode avion. Le panneau affiche « Cache ONF du JJ/MM/AAAA : … ». Tant que le cache n'est pas fait, le groupe est vide.
- Les forêts publiques n'ont **aucune étiquette**.
- **Zoom** : les parcelles et les points de secours n'apparaissent qu'en zoomant (en deçà du 1:50 000) ; les forêts sont visibles à toutes les échelles.
- **Un carré de 30 km de côté, centré sur le centre de la carte, quel que soit le zoom.** **15 000 objets par couche au plus** ; au-delà, le plugin refuse et garde l'ancien cache. Un carré qui déborde de la France est **réduit à la partie française** ; une carte dont le centre est hors de France métropolitaine est refusée. **Non prouvé** : le centre de la carte sur le Samsung ; le temps et la mémoire à 15 000 objets.
- **Une seule zone à la fois** : un nouveau cache remplace l'ancien, mais seulement s'il réussit en entier ; sinon l'ancien est gardé et un message le dit. Si le message est « Cache ONF prêt : fermez puis rouvrez le projet pour l'afficher. », ferme puis rouvre le projet.
- **Vider le cache** : bouton Vision, **« Vider le cache ONF »** (visible seulement quand un cache existe), puis **« Oui, vider »** (la question se referme seule après 15 secondes). Les trois couches restent dans la légende, vides ; les zips importés et la saisie ne sont pas touchés ; il faudra du réseau pour refaire un cache.
- **Ces couches sont en lecture seule.** Un zip nommé `_cache-onf.zip` est refusé : nom réservé par Vision.
- Le service de l'ONF n'est joignable qu'en http : c'est normal, ses données sont publiques. Aucune clé n'est nécessaire.

**Mettre à jour un appareil déjà en service.** Respecte cet ordre :

1. **Mets à jour le plugin** (section 2).
2. **Ouvre le projet une fois** (le plugin prépare les trois fichiers vides du cache).
3. **Copie le nouveau `vision.qgz`** (section 1, « Mettre le projet à jour »). Ne copie jamais `saisie.gpkg` ni les GeoPackage du cache.
4. **Rouvre le projet, puis coche « ONF Cache » dans la légende** : QField garde l'état de la légende de chaque projet, un groupe nouveau pour cet appareil arrive décoché. Ton ancien cache y est repris.

Dans un autre ordre (nouveau `vision.qgz` avant le plugin), la page « Impossible de charger certaines couches » s'affiche une fois et les couches ONF restent vides jusqu'à la réouverture du projet.

**Limites connues** :

- Chaque cache laisse sur le téléphone un dossier vide dans `vision-imports/_cache-onf/`, sans conséquence.
- Avec l'**ancien** `vision.qgz`, le cache s'affiche en tête de liste et peut perdre ses couleurs ; la copie du nouveau règle cela.
- **Un seul projet Vision par appareil** : deux projets Vision sur le même téléphone partagent la liste des couches ajoutées et le cache.
- Pas encore prouvé sur le téléphone : les flèches des points de secours, une zone proche des plafonds.
- Source et mesures du service : [`docs/referentiels/onf-wfs.md`](docs/referentiels/onf-wfs.md).

### Systèmes de coordonnées

- Un GeoJSON sans membre `crs` est lu en **WGS84 (CRS84)**, comme le veut la RFC 7946. Avec un membre `crs`, il est lu dans ce système.
- Toute couche est reprojetée en Lambert 93 (EPSG:2154), puis son emprise doit tomber en France métropolitaine.
- **Un GeoJSON en Lambert 93 sans membre `crs` est refusé** : « Coordonnées incohérentes : système mal déclaré ? ». Ajoute le membre `crs`, ou exporte en WGS84.

### Messages de refus

Le texte exact de chaque refus et avertissement est dans [`docs/spec.md`](docs/spec.md) § 4. Le plugin ne permet pas de forcer le chargement d'une couche refusée.

### Zips d'essai

Données fictives, dans la préversion `essai-manuel`. Zip aux noms du manuel (Parcelles, FRT, ProdBois, plus une couche de polygones sans règle, au style par défaut de QGIS), tout en GeoJSON :

`https://github.com/pobsteta/vision/releases/download/essai-manuel/essai-manuel-geojson.zip`

<img src="docs/flashcodes/flashcode-essai-manuel-geojson.svg" width="200" alt="Flashcode de l'adresse de essai-manuel-geojson.zip">

`essai-manuel.zip` : mêmes couches, avec FRT en Shapefile :

`https://github.com/pobsteta/vision/releases/download/essai-manuel/essai-manuel.zip`

<img src="docs/flashcodes/flashcode-essai-manuel.svg" width="200" alt="Flashcode de l'adresse de essai-manuel.zip">

`essai-gpkg-style.zip` : un GeoPackage de deux tables ; `Parcelles`, avec un style enregistré (contour vert épais), doit le garder ; l'autre, sans style enregistré ni règle du manuel, prend le style par défaut de QGIS (flashcode dans les notes de la préversion) :

`https://github.com/pobsteta/vision/releases/download/essai-manuel/essai-gpkg-style.zip`

## 4. Pour les développeurs

- Brief : [`docs/brief.md`](docs/brief.md). Spécification : [`docs/spec.md`](docs/spec.md). Décisions d'architecture : [`docs/adr/`](docs/adr/) (index : [`docs/adr/README.md`](docs/adr/README.md)).
- Code du plugin : [`plugin/`](plugin/). Les plans [`plugin/PLAN.md`](plugin/PLAN.md), [`plugin/PLAN-012.md`](plugin/PLAN-012.md) et [`outils/PLAN-021.md`](outils/PLAN-021.md) sont de l'**historique périmé** : la référence est la spec.
- Tests : `node --test` à la racine (commande dans [`.claude/test-command`](.claude/test-command)). **Deux échecs attendus sans Python/pyproj** : « le script se relance sans argument (contour versé)… » et « le script sort en erreur si l'empreinte du contour diffère » (`tests/emprise.test.mjs`) lancent [`outils/emprise.py`](outils/emprise.py), qui importe `pyproj`. Pour les faire passer : Python 3.12 puis `pip install -r outils/requirements.txt`. Ils ne concernent pas le plugin.
- Méthode de travail, rôles, sources de vérité : [`CLAUDE.md`](CLAUDE.md). Mémoire du projet : [`pilotage/journal.md`](pilotage/journal.md) (ajout seul).
- Aucune clé ni donnée de l'ONF dans le dépôt. Licence du plugin : GPL-3.0-or-later.

### Publier une version (lu dans `.github/workflows/`)

1. Monter la version à **deux endroits**, qui doivent rester égaux : `version=` dans [`plugin/metadata.txt`](plugin/metadata.txt) et la constante `VERSION` de [`plugin/vision-logique.mjs`](plugin/vision-logique.mjs). Mettre aussi à jour la phrase « Le plugin X (sur `main`) » de la section 3 de ce README (exigée par `tests/readme.test.mjs`).
2. Branche de mission : un push déclenche [`release-plugin.yml`](.github/workflows/release-plugin.yml) **seulement s'il touche `plugin/**`, `tests/**` ou ce workflow** ; il écrase la préversion `plugin-essai` (jamais « latest »), pour l'essai sur le Samsung avant fusion. Les branches déclencheuses sont **listées dans le workflow** (clé `branches`) : déclencheurs temporaires, à retirer avant ou à la fusion de la mission.
3. Fusion de la PR dans `main` : release `plugin-v<version>` (« latest », adresse stable `releases/latest/download/plugin-vision.zip`), **seulement si `plugin/` a changé** ([`outils/decider-release.mjs`](outils/decider-release.mjs)) ; refusée (workflow rouge) si l'étiquette existe déjà, d'où la montée de version. Lancement manuel possible sur `main`.
4. Projet modèle : [`release-projet-modele.yml`](.github/workflows/release-projet-modele.yml), sur `main` quand un des fichiers de la clé `paths` du workflow change : release à étiquette fixe `projet-modele` (`projet-vision.zip` ; `projet-vision-mise-a-jour.zip`, `vision.qgz` seul), supprimée puis recréée à chaque fois, jamais « latest » ; lancement manuel sur une autre branche : préversion `projet-modele-essai`.
5. Zips d'essai : [`release-essai-manuel.yml`](.github/workflows/release-essai-manuel.yml), préversion à étiquette fixe `essai-manuel` (jamais « latest »). Chaque publication lance d'abord `node --test`, génère les flashcodes et les contrôle par décodage. [`release-prototype.yml`](.github/workflows/release-prototype.yml) est de l'historique : ne pas relancer (ADR 0009).

### Versions de référence

| Quoi | Version | Source |
|---|---|---|
| QField | 4.3.7 (Samsung de Pascal ; sources lues pour toute API de plugin) | [ADR 0003](docs/adr/0003-zip-et-registre.md), [ADR 0008](docs/adr/0008-couches-sorties-du-zip.md), [spec § 3.3](docs/spec.md) |
| QGIS | commit `3a92eb3`, celui qu'embarque QField 4.3.7 | commentaires de [`plugin/vision-logique.mjs`](plugin/vision-logique.mjs) l. 17, 47, 57 ; fiches [034](pilotage/missions/034-crs-valide.md) et [038](pilotage/missions/038-compter-entites.md) |
| QFieldSync (extension QGIS, fond embarqué sur PC) | **non épinglé** : version réelle à noter lors du premier essai | [référentiel](docs/referentiels/fond-embarque-qfieldsync.md) § 6 n° 4 |
| Node.js | 22 | workflows de release (`node-version`) |
| Python | 3.12 ; `pyproj==3.8.0` | workflows ; [`outils/requirements.txt`](outils/requirements.txt) |

### Prérequis des outils (poste de développement)

- **Tests** : Node.js 22 et `node --test`, sans dépendance à installer ; `node:sqlite` est employé par l'outil du projet modèle ([`outils/projet-modele.mjs`](outils/projet-modele.mjs)).
- **Flashcodes** ([`outils/flashcodes.mjs`](outils/flashcodes.mjs)) : `qrencode` (génération) et `zbarimg`, paquet `zbar-tools` (contrôle par décodage) ; les workflows les installent par `apt`. Sans eux, les tests de flashcodes ne les exigent que si `VISION_FLASHCODES_EXIGER=1`.
- **Emprise de la métropole** ([`outils/emprise.py`](outils/emprise.py)) : Python 3.12 et `pip install -r outils/requirements.txt`.
- **Mesure des fonds IGN** ([`outils/mesure-fonds.sh`](outils/mesure-fonds.sh)) : `curl` et un accès à `data.geopf.fr`.
- **Fond embarqué** : QGIS et son extension QFieldSync, sur PC (voir section 1).

### Services externes

| Service | Pour quoi | Source de l'adresse et des limites |
|---|---|---|
| Géoplateforme IGN (`data.geopf.fr`) | Plan IGN v2, BD ORTHO, cadastre (XYZ, sans clé) | [`docs/referentiels/fonds-ign.md`](docs/referentiels/fonds-ign.md), [`docs/referentiels/fonds-osm-cadastre.md`](docs/referentiels/fonds-osm-cadastre.md) |
| OpenStreetMap (`tile.openstreetmap.org`) | fond en ligne seulement (politique de l'OSMF) | [`docs/referentiels/fonds-osm-cadastre.md`](docs/referentiels/fonds-osm-cadastre.md), [spec § 3.4](docs/spec.md) |
| OpenTopoMap (`tile.opentopomap.org`) | fond en ligne seulement | idem |
| ONF (`ws.carmencarto.fr`, WFS en http, sans clé) | forêts publiques, parcelles forestières, points de secours (cache de zone, groupe « ONF Cache ») | [`docs/referentiels/onf-wfs.md`](docs/referentiels/onf-wfs.md), [spec § 3.6](docs/spec.md), [ADR 0010](docs/adr/0010-couches-onf-wfs-et-cache-de-zone.md) |
| GitHub (dépôt `pobsteta/vision`, Releases, Actions) | code, publication des zips et flashcodes | workflows ci-dessus |

SCAN 25 : pas branché (licence et clé de l'ONF à confirmer par JFC ; aucune clé dans le dépôt).

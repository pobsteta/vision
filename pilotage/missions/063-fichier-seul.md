# Mission 063 — Fichier seul, sans zip

> Fiche rédigée par Claude (orchestrateur) le 18 décembre 2026, d'après l'amendement accepté par Pascal le même jour
> (PR #86 : `docs/spec.md` § 3.7, § 6 critère 11 ; `docs/adr/0008-couches-sorties-du-zip.md`, amendement du
> 18 décembre 2026). La spec § 3.7 est la **source unique** du comportement et des textes : rien n'est recopié ici.
> Une mission = une phrase = une branche = une PR.

## Mission

**En une phrase :** par un seul bouton « Ajouter un zip ou un fichier », l'agent importe un `.geojson`, `.json`,
`.gpkg`, `.tif` ou `.tiff` seul, traité comme un zip qui ne contiendrait que lui ; un Shapefile seul ou un fichier
d'un autre format est refusé avec les textes validés du § 3.7.

## Réalisation

- **Panneau** (`plugin/Panneau.qml`) : le libellé du bouton devient « Ajouter un zip ou un fichier » ; la ligne d'une
  couche montre son fichier d'origine entre parenthèses, comme pour un zip.
- **Tri par l'extension** (`plugin/Vision.qml`, `zipRecu` et suivants ; logique pure dans `plugin/vision-logique.mjs`) :
  `.zip` inchangé ; `.geojson`, `.json`, `.gpkg`, `.tif`, `.tiff` vers le nouveau chemin ; tout le reste (`.shp` et ses
  compagnons, autre extension, nom sans extension) refusé, copie effacée.
- **Fichier seul** : **jamais lu en mémoire** par le plugin (ni `readFileContent` ni plafond de 100 Mo) ; ouvert sur le
  disque, mêmes contrôles (§ 4, dont la tige sans coordonnées de la 062), même réécriture `saveVectorLayerAs`, même `.qml`
  voisin (§ 5), GeoTIFF lu dans sa copie. Réutiliser la chaîne de `importerZip` plutôt que la dupliquer.
- **Rangement** : couches réécrites dans `vision-imports/_fichiers/<nom du fichier>/<couche>.gpkg` ; `_fichiers` est un
  dossier réservé comme `_cache-onf` (`estDossierReserve`) ; `_fichiers.zip` refusé avec son texte.
- **Registre** : sorte « fichier » `{ fichier, couche, chemin, style, ajoutee_le, qml? }`, sans `zip` ; clé (sorte, zip ou
  fichier, couche) ; entrée non saine retirée sans effacer de fichier ; rechargement à l'ouverture, retrait (copie du
  fichier effacée quand plus aucune couche ne s'en sert, ADR 0007), réimport sous le même nom : comme pour un zip.
  **Les entrées de zip et de cache existantes restent lues telles quelles** (aucune migration).
- **Tests rouges d'abord**, sous Node, sans QField : un cas par ligne du tableau du § 3.7 ; les quatre textes au mot près ;
  `Serre.geojson` et `Serre.zip` importés l'un après l'autre sans se mêler ; GeoTIFF seul rechargé à la réouverture ;
  retrait de la dernière couche d'un fichier qui efface sa copie ; `_fichiers.zip` refusé ; une entrée de fichier
  trafiquée (nom avec `/` ou `..`) retirée sans effacement ; un fichier seul de plus de 100 Mo **n'est pas refusé** ;
  registre d'avant la mission (zip, cache) relu sans changement. Aucun test existant affaibli.
- **Version du plugin : 0.16.0** (`plugin/metadata.txt`, README aligné si un test l'exige) ; README : le geste « Ajouter
  un zip » devient « Ajouter un zip ou un fichier ».

## L'Homme

- **Agent :** `dev` (sonnet), puis `relecteur` (opus).
- **Ce qui ne lui est pas demandé :** prendre plusieurs fichiers à la fois ; accepter un Shapefile seul ; un `.qml` posé à
  côté du fichier ; toucher au cache ONF ; changer le plafond du zip ; réécrire le journal.

## Harnais

- **Peut :** `plugin/`, `tests/`, `README.md`, `docs/spec.md` (ajout daté au § 3.7 seulement, pour un écart constaté),
  `pilotage/` (fiche, kanban, journal en ajout seul).
- **Ne doit pas :** affaiblir un test ; changer un des quatre textes validés ; toucher à `main` ; mettre une donnée réelle de
  l'ONF ou de JFC dans le dépôt.

## Terrain

- **Échantillon que Pascal vérifiera (critère 11)** : sur le Samsung, plugin 0.16.0, mode avion : un `.geojson` ProdBois, un
  `.gpkg` de deux tables et un GeoTIFF de 200 Mo, choisis un à un, s'affichent aux couleurs du manuel (style par défaut pour
  le GeoTIFF) et reviennent après redémarrage ; un `.shp` seul et un fichier sans extension donnent leur message ; le zip
  `Serre_EA2026` s'importe toujours (pas de régression).
- **Non prouvé d'avance** : nom rendu par le sélecteur pour un fichier pris dans Drive ou une messagerie ; tenue de la copie
  d'un GeoTIFF de 200 Mo par Android.

## Qui veille, qui tranche

- **Relecteur :** `relecteur`, puis Pascal. Critère d'arrêt : 3 allers-retours.
- **Qui tranche :** Pascal (PR, tout écart à la spec § 3.7, tout nouveau texte).

## Statut (ajout du 18 décembre 2026, réalisation par `dev`)

- **Réalisée, en attente de relecture** (branche `mission/063-fichier-seul`). Tests rouges d'abord (commit a20bdd1, `tests/fichier-seul-063.test.mjs`, 31 tests), puis réalisation. Plugin **0.16.0** (`metadata.txt`, `VERSION`, README ; les 15 fichiers de test qui figent la version 0.15.0 passent à 0.16.0, seule la valeur change).
- **Fait** : tri par l'extension (`trierSelection`) ; `importerFichier` = la chaîne d'`importerZip` avec une origine « fichier » (même fonction interne, `fichierSeul` vrai : jamais d'`octets`, de `lireTexte` ni de plafond) ; rangement `_fichiers/<fichier>/<couche>.gpkg` (garde d'écriture `peutEcrireCopie` étendue, `_fichiers` réservé, `_fichiers.zip` refusé) ; registre de sorte « fichier » (clé sorte, origine, couche ; entrée saine stricte) ; retrait (copie du fichier effacée à la dernière couche) ; réouverture (vecteur depuis son GeoPackage, GeoTIFF depuis sa copie, marque `vision/fichier`) ; panneau (bouton, ligne) ; README ; ajout daté au § 3.7.
- **Textes** : les quatre textes du § 3.7, mot pour mot (`messageShapefileSeul`, `messageFormatNonPris`, `messageJsonNonGeojson`, `messageZipReserve`). Une seule phrase de garde neuve, jamais atteinte par le panneau : « Nom de fichier douteux au registre : aucun fichier effacé. » (sœur de celle du zip).
- **Non prouvé** : tout ce que dit la fiche (« Terrain ») ; que GDAL n'ouvre pas, comme vecteur, un `.json` qui n'est pas du GeoJSON mais d'un autre dialecte JSON (le texte « pas une couche GeoJSON » repose sur l'échec de l'ouverture) ; l'ouverture d'un `.geojson`/`.gpkg` par `LayerUtils.loadVectorLayer` sur un chemin du disque (le chemin de la copie, jamais essayé sans `/vsizip/` sur le Samsung) ; le réimport d'un GeoTIFF dont la couche est encore ouverte au moment où le sélecteur écrase la copie.
- **Limites vues** : le message « Aucun zip choisi. » (annulation du sélecteur) et « Le projet a changé pendant le choix du zip » gardent le mot « zip » (textes hors des quatre validés : à voir avec Pascal) ; un nom de fichier portant « | » reçoit le texte « format non pris en charge ».

## Statut (ajout du 18 décembre 2026, aller-retour 1/3)

- **Fait** (tests rouges d'abord, commit séparé) : (1) « Aucun zip ni fichier choisi. » et « Le projet a changé pendant le choix du fichier : rien n'est importé. » (`Vision.qml`), figés par un test ; (2) `estNomDeFichierSeul` exige un nom de base simple : `..geojson`, `..GPKG`, `.tif` refusés au tri (texte 2), `a.geojson` accepté ; (3) ajout daté au § 3.7.
- **Non fait, décidé par Pascal** : mise en commun du contexte d'import de `Vision.qml` (reportée) ; casse Android ; collision `Serre.gpkg.zip`.


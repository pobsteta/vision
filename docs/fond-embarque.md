# Préparer un fond embarqué de l'UT (PC, QFieldSync)

Page pour qui prépare une UT sur PC. Pour travailler sans réseau sur une UT, on fabrique sur un PC un fichier `basemap.mbtiles` (Plan IGN v2 et cadastre, emprise de l'UT) avec l'extension QGIS **QFieldSync**. Seul ce fichier va sur le Samsung. OpenStreetMap et OpenTopoMap n'y sont pas. `vision.qgz` ne déclare pas la couche : c'est le plugin qui l'ajoute s'il trouve le fichier à côté du projet. **Pas encore prouvé sur le Samsung.**

Le détail et les sources sont dans [`referentiels/fond-embarque-qfieldsync.md`](referentiels/fond-embarque-qfieldsync.md) ; le comportement du plugin dans [`spec.md`](spec.md) § 3.4 ; les réglages du projet dans [`../outils/projet-modele.mjs`](../outils/projet-modele.mjs). En cas de doute, la spec et le code font foi, pas cette page. Retour au [README](../README.md) (section 1).

**Ne choisis pas le thème de carte « Fond embarqué » dans QField** (à vérifier sur le Samsung) : il masquerait la couche « Saisie terrain » et les couches importées. Il ne sert qu'à QFieldSync, sur PC.

## Les étapes

1. **Installer QFieldSync** dans QGIS (Extensions, Installer/Gérer les extensions). Le module Processing doit être activé ; l'écran de configuration doit proposer « Tiles min zoom level » et « Tiles max zoom level ».
2. **Ouvrir `vision.qgz`** dans QGIS, depuis un dossier **sans caractères spéciaux** dans son chemin (accents, espaces, symboles), et **avec du réseau** (sans réseau le fond sort vide, sans message). Vérifier que le groupe « Fonds de carte » est coché.
3. **Choisir l'emprise de l'UT** : Projet > Propriétés > « QField », groupe « Base Map » : type « Map theme », thème **Fond embarqué**, tuile **256**, zoom min **13**, zoom max **17** (déjà réglés), puis l'emprise dans « Area of interest » (ou, sans emprise donnée, zoomer la carte sur l'UT). Une emprise plus grande que l'UT coûte du temps et de la place.
4. **Produire** : « Package for QField », avec un dossier de sortie **différent** de celui de `vision.qgz`. On **ne prend que `basemap.mbtiles`** du dossier produit. Surtout **ne copie jamais le `saisie.gpkg` produit** (il est vide) sur celui du téléphone.
5. **Copier `basemap.mbtiles`** par câble USB dans le dossier du projet du Samsung, à côté de `vision.qgz`, en remplaçant celui d'une autre UT.
6. **Rouvrir le projet** : la couche « Fond embarqué (hors ligne) » apparaît, cochée, en lecture seule, à chaque réouverture tant que le fichier est là. Sans fichier : rien, aucun message. Fichier illisible : « Fond embarqué (basemap.mbtiles) : fichier illisible, il n'est pas affiché. »
7. **Vérifier en mode avion** : zoomer sur l'UT. Le fond embarqué recouvre les fonds en ligne sur son emprise : pour voir la BD ORTHO, le décocher.

## À savoir

- **Taille (estimation, non mesurée)** : pour 10 km sur 10 km, au zoom 17, de l'ordre de 35 à 90 Mo pour le Plan IGN seul ; un zoom 18 coûte environ quatre fois plus, un zoom 19 seize fois. Au-delà du zoom 17, QField agrandit les tuiles (image floue).
- **Licence : non tranchée.** Les conditions d'utilisation de cartes.gouv.fr n'ont pas été lues : les lire (ou demander à l'IGN) avant de diffuser un fond embarqué. Garder l'attribution « © IGN ».
- **Version de QFieldSync** : non épinglée, à noter lors du premier essai (README, « Versions de référence »).

*Source des étapes : le texte de la section « Préparer un fond embarqué de l'UT » du README, déplacé ici tel quel. Propriétaire : Pascal.*

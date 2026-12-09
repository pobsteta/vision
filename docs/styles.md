# Les styles des couches ajoutées par zip

Page de détail. Le README ([section 3](../README.md), « Les styles ») garde la règle du manuel en bref ; cette page garde le reste, dont l'ordre de priorité. Les couleurs, épaisseurs et tailles de police sont dans [`spec.md`](spec.md) § 5 ; le côté « que mettre dans le zip » dans [`preparer-son-zip.md`](preparer-son-zip.md) § 3. En cas de doute, la spec et le code font foi, pas cette page.

Le plugin choisit le style dans cet ordre : le **style enregistré dans le GeoPackage** du zip, puis la **bibliothèque de styles** du plugin, puis la règle du manuel par **nom de la couche** (sans extension, casse et accents ignorés), puis la règle par champs, puis le style par défaut de QGIS.

## La bibliothèque de styles

Pas encore essayée sur le téléphone. Le plugin embarque 25 styles QGIS fournis par Pascal ([`../plugin/styles/`](../plugin/styles/)).

**Règle de correspondance : le nom de la couche (sans extension, casse et accents ignorés) doit être égal, en entier, au nom d'un style** : `RDF_Parc.geojson`, `rdf_parc.shp` ou la table `RDF_Parc` d'un GeoPackage prennent le style `RDF_Parc` ; `RDF_Parc_2026` ou `Parcelles` ne le prennent pas. Il passe **après** le style enregistré dans le GeoPackage et **avant** la règle du manuel ; il est écrit à côté de la copie (`RDF_Parc.qml`) et revient à la réouverture. S'il est illisible, la règle du manuel s'applique avec l'avertissement « `<chemin>` : .qml illisible, style du manuel appliqué ».

Les noms des styles, vecteur et raster, sont listés une seule fois, dans [`preparer-son-zip.md`](preparer-son-zip.md) § 3 (un test les compare à la bibliothèque).

- **Six sur les 25 sont des styles de raster** : ils ne sont **pas appliqués pour l'instant** (un GeoTIFF reste lu dans le zip, sans style : [ADR 0008](adr/0008-couches-sorties-du-zip.md)).
- `RDF_Parc` et `RDF_FRT` étiquettent par `CCOD_PRF` et `CCOD_FRT`, alors que les règles du manuel utilisent `CODE_PARC` et `CODE_FRT` ([`spec.md`](spec.md) § 5).

## Le style enregistré dans un GeoPackage

Quand tu enregistres le style d'une couche dans QGIS avec « Enregistrer le style dans la base de données » (« Enregistrer comme style par défaut »), il est écrit dans la table `layer_styles` du `.gpkg`. Le plugin le lit et le garde **à la place** de la règle du manuel : la table `Parcelles` d'un `Serre.gpkg` stylée par toi garde ton style.

- S'il y a plusieurs styles pour la table, le plugin prend celui « par défaut », sinon le plus récent.
- Sans `layer_styles` ou sans ligne pour la table, la règle du manuel s'applique, sans message.
- Style vide ou qui n'est pas du XML QGIS : règle du manuel, avec l'avertissement « `<chemin>` : .qml illisible, style du manuel appliqué ».
- **Cette lecture n'est pas encore prouvée sur le téléphone** (zip d'essai `essai-gpkg-style.zip`, voir « Zips d'essai » dans le [README](../README.md), section 3).

## Le `.qml` posé dans le zip

Il n'est pas pris en charge pour l'instant : QField ne sait pas lire un fichier texte à l'intérieur d'un zip. La règle du manuel s'applique. Surcharge par `.qml` reportée : [`spec.md`](spec.md) § 5.

## Le reste

- Un GeoTIFF garde le style par défaut de QGIS.
- Un nom reconnu mais en point ou en ligne (sans les champs `essence` et `diametre`) garde le style par défaut, avec un avertissement.
- Les champs de code `CODE_PARC` et `CODE_FRT` sont **provisoires** (casse libre ; à confirmer par JFC d'après ses fichiers). **Question à JFC : quels sont les vrais noms de champs ?** **Sans ce champ, la couleur s'applique mais aucune étiquette ne s'affiche.**

*Source : le texte de la section « Les styles » du README, déplacé ici. Propriétaire : Pascal.*

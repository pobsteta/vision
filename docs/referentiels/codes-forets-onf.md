# Codes des forêts de l'ONF (CODE_FRT) sur la couche « Forêts publiques (© ONF) » : preuve avant code (mission 057, temps 1)

> **Retiré le 9 décembre 2026 (mission 061, décision de Pascal).** La couche « Forêts publiques (© ONF) » n'affiche plus aucune étiquette ; le CSV des codes, le module généré, la jointure `get_feature`, le remplissage et l'import par zip du CSV sont retirés du plugin 0.14.0 et du projet modèle. **Ce référentiel est gardé comme trace** (preuves de la mission 057, livraison de la 060) : il ne décrit plus le comportement actuel. Voir `docs/spec.md` § 3.6 (ajout du 9 décembre 2026) et l'ADR 0010 (amendement du 9 décembre 2026).

- **Rédigé par le `dev` le 30 novembre 2026**, depuis le commit 341294e (fiche `pilotage/missions/057-codes-forets-onf.md`). Aucune ligne de plugin, ni de spec, ni d'ADR modifiée.
- **Décision éclairée :** comment afficher le code court `CODE_FRT` (CSV de l'ONF, jamais dans le dépôt) sur la couche `FOR_PUBL_FR` (champ `iidtn_frt`), **hors ligne**, et remplacer ce CSV par un nouveau zip. Tranche : **Pascal** (façon, textes).
- **Sources lues** (téléchargées le 30 novembre 2026, rien d'essayé sur appareil). `QF` = QField **v4.3.8** (étiquette du dépôt) ; `QG` = QGIS **3a92eb3** (le commit que `vcpkg/ports/qgis/portfile.cmake` l. 1 de QField v4.3.8 fixe, le même que `cache-zone-qfield.md` § 14) ; `GD` = GDAL **v3.12.0** (la version de GDAL réellement embarquée par QField 4.3.8 n'est **pas** vérifiée : « non prouvé » pour tout ce qui suit sur `GD`).
- **Convention :** « prouvé » = lu dans le code, fichier et lignes cités ; « non prouvé » = à essayer sur le Samsung (sonde au temps 2) ; rien n'est dit « marche » sans l'un des deux.

## 0. Les données et ce qu'elles imposent

- CSV `ID_NAT_FRT;CODE_FRT;LIBELLE_STRICT;LIBELLE_USAGE;REGIME`, UTF-8 **avec BOM**, CRLF, `;`, 17 709 lignes, `CODE_FRT` pouvant contenir `&` (`ESSAI&B`) (fiche). **Le champ du service est `iidtn_frt`, en minuscules** (`plugin/vision-logique.mjs` l. 1564) ; la clé du CSV est `ID_NAT_FRT` en majuscules. La **casse des valeurs** (`F99999Z` côté service ?) n'est pas lue dans le dépôt : **non prouvé**. Les deux voies de comparaison ci-dessous comparent des chaînes **exactement** (voir 1.2 et 3.2) : la clé du côté forêts doit donc passer par `upper(...)`.
- Le style actuel étiquette déjà par une **expression** (`isExpression="1"`, `plugin/styles/RDF_FRT.qml` l. 229) dont le texte est le nom de champ ; `plugin/empaqueter.mjs` l. 110 le remplace par `iidtn_frt`. Étiquettes visibles seulement à 1:50 000 et plus fin (`scaleMin="50000"`, `scaleVisibility="1"`, même fichier) : peu de forêts à l'écran quand l'étiquette est calculée.
- Lire un texte dans un zip du projet existe déjà : `Vision.qml` l. 148-155 (`FileUtils.readFileContent("/vsizip/…")`), écrire un fichier l. 165-170, réécrire une couche en GeoPackage l. 158-163 (`LayerUtils.saveVectorLayerAs`, `QF src/core/utils/qflayerutils.cpp` l. 675-731 : nom de table = nom du fichier, `CreateOrOverwriteFile`, **sans** contrôle de chemin). Bascule par `renameFile` et `reload()` : `cache-zone-qfield.md` §§ 14.1-14.2 (prouvé sur le Samsung, § 15 bis).

## 1. Voie (a) : table à chemin fixe dans `vision.qgz` + jointure vectorielle QGIS

Montage : table GeoPackage sans géométrie `vision-imports/_cache-onf/actuel/codes_forets.gpkg` (couche « codes_forets »), déclarée dans `vision.qgz` ; jointure sur `FOR_PUBL_FR` (`ID_NAT_FRT` ← `iidtn_frt`) ; champ joint `codes_forets_CODE_FRT` (préfixe par défaut = nom de la couche jointe + `_`, `QG src/core/vector/qgsvectorlayerjoinbuffer.cpp` l. 238-285) ; étiquette dessus.

### 1.1 QField applique-t-il les jointures d'un `.qgz` ? **Oui (prouvé)**
- QField ouvre le projet par `QgsProject::read` avec les seuls drapeaux `DontLoadProjectStyles | DontLoad3DViews` (`QF src/app/qgismobileapp.cpp` l. 623 ; `mProject = QgsProject::instance()` l. 244) : **pas** de `DontResolveLayers`.
- `QgsVectorLayer::readXml` relit `<vectorjoins>` (`QG qgsvectorlayer.cpp` l. 2063 ; `qgsvectorlayerjoinbuffer.cpp` l. 349-389), `QgsProject` résout la couche jointe après chargement (`qgsproject.cpp` l. 1989 et `resolveReferences` l. 2486 ; `qgsvectorlayer.cpp` l. 2543). Aucun code de QField ne retire ni ne filtre les jointures (recherche de `join`, `QgsVectorLayerJoin` dans `QF src` : rien).
- Le champ joint est un champ de la couche (`QgsVectorLayer::updateFields` l. 4786-4788), donc disponible pour l'étiquette **et** pour la fiche d'objet de QField (champs auto-générés).

### 1.2 Pièges lus
1. **Cache mémoire de la jointure périmé après une bascule (prouvé).** Avec `memoryCache="1"`, la jointure copie la table dans un `QHash` (`joinbuffer.cpp` l. 135-209) **une fois** (`cacheDirty` vrai au départ, faux ensuite, `qgsvectorlayerjoininfo.h` l. 244 ; relue seulement si `cacheDirty`, `createJoinCaches` l. 288-297, appelé à la construction de chaque source d'objets, `qgsvectorlayerfeatureiterator.cpp` l. 54-55). `cacheDirty` ne repasse à vrai que sur les signaux `layerModified` ou `updatedFields` de la couche jointe (`joinbuffer.cpp` l. 514-562). Or `couche.reload()` (celui de la bascule, `qgsvectorlayer.cpp` l. 437-447) ne fait que `reloadData()` puis `updateFields()`, et `updatedFields` n'est émis que **si la liste des champs a changé** (l. 4928-4931) : un nouveau CSV de mêmes colonnes ne change rien. **Après un nouveau zip, l'étiquette garderait l'ancienne table jusqu'à la réouverture du projet.** Contournements : (i) `memoryCache="0"` (alors lecture directe, 2 ci-dessous) ; (ii) appeler `couche.layerModified()` depuis QML (un signal est appelable comme une méthode en QML) : **non prouvé** ; (iii) consigne « rouvrir le projet », sans preuve que l'agent le fasse.
2. **Sans cache mémoire, une requête par objet affiché** (`qgsvectorlayerfeatureiterator.cpp` l. 1062-1075 et 1180-1240 : filtre `"ID_NAT_FRT"='…'`, `LIMIT 1`), sans index (QField ne passe pas d'option de couche à l'écriture GeoPackage, `qflayerutils.cpp` l. 706-707). Mesure de l'ordre de grandeur sur le poste de l'équipe (SQLite pur, table de 17 709 lignes inventées, `python3`, 30 novembre 2026) : 0,33 ms par recherche sans index, soit 0,017 s pour 30 forêts et 1,6 s pour 5 000 (plafond du cache) ; avec le cache mémoire, construction de 17 709 entrées en 0,02 s. **Téléphone : non mesuré** (compter un ordre de grandeur de plus, à mesurer).
3. **Comparaison exacte, sensible à la casse** (clé du `QHash` : `toString()`, l. 175 ; SQL `=`, l. 1203). Si `iidtn_frt` n'a pas la casse de `ID_NAT_FRT`, aucune jointure ne se fait, sans erreur. Corriger demanderait un champ virtuel `upper("iidtn_frt")` comme champ cible de la jointure (QGIS le prévoit, `qgsvectorlayerfeatureiterator.cpp` l. 1086-1100) : un cas de plus, **non prouvé** sur QField.
4. **Une valeur sans correspondance donne NULL, sans erreur** (`addJoinedAttributesCached` l. 1149-1165) : étiquette vide, donc à doubler d'un repli (`coalesce`).

### 1.3 Mode ancien (ancien `vision.qgz`, sans le groupe « ONF Cache »)
**La jointure est impossible (prouvé).** Le plugin ne peut ni ajouter une jointure (`QgsVectorLayer::addJoin`, `qgsvectorlayer.h` l. 707, n'est pas `Q_INVOKABLE`, et `QgsVectorLayerJoinInfo` n'est pas exposé à QML : aucun `Q_GADGET` ni `Q_INVOKABLE` dans `qgsvectorlayerjoininfo.h`), ni changer l'étiquette d'une couche existante (`setLabeling`, `qgsvectorlayer.h` l. 1646, idem). Le mode ancien garde l'étiquette `iidtn_frt` : la consigne d'ordre déjà écrite (`cache-zone-qfield.md` § 14.3 : plugin d'abord, puis le nouveau `vision.qgz`) s'applique.

### 1.4 Mise à jour sans réseau
Plugin : écrire le nouveau GeoPackage dans une génération, bascule par renommage, `reload()` (voir § 0). Hors réseau : possible (aucun appel réseau). **Mais** voir 1.2 n° 1 : la table est bien remplacée, **l'étiquette ne suit pas** sans contournement.

### 1.5 Coût, risques, autres
- Table à l'ouverture : si le fichier manque, QField affiche en plein écran « Unable to load some layers » (`cache-zone-qfield.md` § 14.3) : même garde que le cache (fichier vide livré dans `projet-vision.zip`, créé par le plugin s'il manque, jamais dans la mise à jour de `vision.qgz`).
- Jointure + couche lecture seule : aucun risque d'édition (`readOnly="1"`, jointure non éditable : `editable="0"`).
- Changement de `vision.qgz` et **nouvelle consigne** (le projet modèle doit être mis à jour sur l'appareil). Les groupes décochés après mise à jour (`cache-zone-qfield.md` § 15 bis) : même consigne déjà écrite.

## 2. Voie (b) : champ `ccod_frt` écrit dans le GeoPackage du cache à sa génération

- **Faisable en logique pure (non prouvé sur appareil) :** le plugin relit sa propre réponse GML avant l'écrire en GeoPackage ; il y ajoute un élément `<ccod_frt>` par forêt (et le champ au `.gfs`, `vision-logique.mjs` l. 1897-1902) d'après un dictionnaire lu du CSV (`lireTexte`, l. 148). Le `&` est à échapper en `&amp;` dans ce GML (à tester). Les champs du cache sont fixés par `CACHE_ONF` (`vision-logique.mjs` l. 1563-1568) et par le GeoPackage vide livré (`outils/projet-modele.mjs` l. 331-340) : il faut y ajouter `ccod_frt`, donc un nouveau schéma pour tous les appareils.
- **Mode ancien : oui** (le plugin pose lui-même le style adapté et peut y mettre `ccod_frt`).
- **Pas de table, pas de jointure, pas de couche de plus dans `vision.qgz`** (hors le champ au schéma vide) : le moins de pièces mobiles côté QGIS ; le code est dans le GeoPackage, lisible aussi dans la fiche d'objet.
- **Défaut de fond : un nouveau CSV n'agit qu'au cache suivant, qui exige le réseau.** Le cas d'essai de la fiche (second zip, CSV modifié, étiquette changée **hors réseau**) **ne passe pas**. Un cache fait avant l'import du CSV reste sans code. Pour y remédier il faudrait réécrire en place le GeoPackage du cache (écriture sur un fichier ouvert, écartée au § 14.2 : perd le tout ou rien).

## 3. Voie (c) : étiquette par expression `get_feature` / `attribute` sur une couche-table

Montage : même table et même chemin que (a), **sans jointure** ; étiquette (expression de la couche forêts) :
`coalesce(attribute(get_feature('codes_forets','ID_NAT_FRT',upper("iidtn_frt")),'CODE_FRT'), "iidtn_frt")`.

### 3.1 QField évalue-t-il `get_feature` dans une étiquette ? **Oui, à ce qui se lit (prouvé en lecture, pas à l'écran)**
- QField affiche les étiquettes par le moteur de QGIS (rien dans `QF src` ne le remplace). `get_feature(layer, attribut, valeur)` : `qgsexpressionfunction.cpp` l. 7181-7247 (enregistrement l. 10497-10510 ; `attribute(feature, 'nom')` : `fcnAttribute` l. 2125). Elle prend la couche **par identifiant puis par nom** dans `QgsProject::instance()` (`qgsexpressionutils.cpp` l. 134-146), et QField n'y met pas d'autre projet (`qgismobileapp.cpp` l. 244).
- Appel depuis le fil de dessin : la couche est touchée sur le fil du projet par `invokeMethod(…, BlockingQueuedConnection)` (`qgsexpressionutils.cpp` l. 201-261 et 356-374) ; l'interface de QField n'attend pas le dessin, donc pas d'interblocage à la lecture. **Non prouvé** à l'écran du Samsung.

### 3.2 Ce que la lecture donne
1. **Pas de cache périmé :** à chaque dessin, `get_feature` reconstruit une source d'objets sur la table (`QgsVectorLayerFeatureSource( vl )`, `qgsexpressionutils.cpp` l. 356-374) et relit le fichier ; le cache de `get_feature` (`qgsexpressionfunction.cpp` l. 7226-7232) vit dans le contexte d'**un** dessin. Après `reload()` de la table (§ 0), le dessin suivant lit le nouveau fichier : **le cas « second zip, étiquette changée, hors réseau » est tenu** (prouvé en lecture).
2. **Coût :** une requête par forêt **distincte étiquetée** (clé de cache `getfeature:<couche>:<champ>:<valeur>`, l. 7226), sans index (mêmes chiffres qu'en 1.2 n° 2) ; étiquettes limitées à 1:50 000 et plus fin (§ 0), donc quelques dizaines de requêtes de ~0,3 ms (poste) par dessin : probablement acceptable, **non mesuré sur téléphone**. Le pire cas (5 000 forêts étiquetées) ne se produit pas à cette échelle, sauf zone extrême.
3. **Comparaison exacte** : même piège de casse que 1.2 n° 3, mais ici corrigeable **dans l'expression** par `upper()` (sans champ virtuel).
4. **Valeur sans correspondance, table absente ou invalide** : `get_feature` rend NULL (l. 7187-7191), `attribute(NULL, …)` rend NULL, et le `coalesce` replie sur `iidtn_frt` : **dégradation sans erreur** (identique à aujourd'hui) à vérifier à l'écran (non prouvé).
5. **Seulement l'étiquette** : la fiche d'objet n'affiche pas le code (pas de champ joint). Si Pascal le veut aussi, c'est la voie (a).

### 3.3 Mode ancien
L'étiquette est celle du **style adapté du plugin** (`vision-styles-onf.mjs`, posée par le plugin sur les couches qu'il ajoute) : elle peut porter l'expression, qui trouve la table par son **nom** si une couche de ce nom est dans le projet. Dans l'ancien `vision.qgz` il n'y en a pas : il faudrait que le plugin ajoute la table lui-même (`addMapLayer`, comme les couches du cache en mode ancien) et la rajoute à chaque ouverture. **Possible, non prouvé, et plus de code** : recommandation du § 6 : pas de code en mode ancien (consigne de mise à jour du `vision.qgz`, comme pour la jointure).

## 4. Comparaison

| Critère | (a) jointure `.qgz` | (b) champ dans le cache | (c) étiquette `get_feature` |
|---|---|---|---|
| QField applique la fonction du `.qgz` | oui (prouvé, 1.1) | sans objet | oui en lecture (prouvé, 3.1), écran non prouvé |
| Nouveau CSV pris **hors réseau** | table oui ; **étiquette périmée jusqu'à la réouverture** (prouvé, 1.2) | **non** (cache suivant, réseau) | **oui** (prouvé en lecture, 3.2) |
| Mode ancien | non (prouvé, 1.3) | oui | non sans code de plus (3.3) |
| Code visible dans la fiche d'objet | oui | oui | non |
| Coût sur 17 709 lignes | 0,02 s de cache mémoire (poste) | lecture + remplacement des textes à chaque cache | ~0,3 ms par forêt étiquetée (poste), non mesuré sur téléphone |
| Pièces dans `vision.qgz` | table + jointure + étiquette | un champ au schéma vide | table + étiquette |
| Pièges propres | casse, cache mémoire | casse, `&amp;`, schéma changé pour tous | casse (corrigée dans l'expression), perf à mesurer |

## 5. Si je tiens, qui paie ? Si je plie, qui paie ? (fiche n° 14)

- **Tenir « hors ligne, un nouveau zip change l'étiquette » :** exclut (b) (réseau). Prix : la table dans `vision.qgz`, un fichier de plus dans le zip de première installation, la consigne d'ordre de mise à jour (déjà connue), et pas de code en mode ancien. Payé par Pascal (une consigne) et l'équipe (un peu de code), **pas par l'agent sur le terrain**.
- **Plier sur (b) :** l'agent qui reçoit un CSV corrigé sur le terrain, sans réseau, voit un code **faux** sans le savoir (justesse des données). Prix lourd : je ne plie pas en silence.
- **Plier sur (a) avec cache mémoire** : même défaut, plus discret (le code change à la réouverture seulement). Si (a) est choisie, ne pas prétendre « hors ligne, immédiat ».

## 6. Façon recommandée

**Voie (c) : table à chemin fixe `vision-imports/_cache-onf/actuel/codes_forets.gpkg` (couche « codes_forets », colonnes `ID_NAT_FRT`, `CODE_FRT`), déclarée dans `vision.qgz` et étiquette de `FOR_PUBL_FR` par `coalesce(attribute(get_feature('codes_forets','ID_NAT_FRT',upper("iidtn_frt")),'CODE_FRT'),"iidtn_frt")`.**

Pourquoi : c'est la seule voie dont la lecture prouve que le nouveau zip change l'étiquette hors réseau sans réouverture (rechargement par `reload()` déjà éprouvé) ; la casse se corrige dans l'expression ; la table absente ou le code inconnu retombent sur l'identifiant affiché aujourd'hui, **sans erreur**. Variante à garder si Pascal veut le code dans la fiche d'objet : (a) avec `memoryCache="0"` (prix : une requête par objet, non mesurée) ou avec la consigne « rouvrir le projet ».

Montage proposé pour le temps 2 :
1. **Reconnaissance** par l'en-tête (`ID_NAT_FRT` et `CODE_FRT`, sans casse, BOM et CRLF tolérés), lecture du texte par le plugin (`lireTexte`) et **validation en JavaScript** (pur, testé) : identifiants uniques, codes non vides, nombre de colonnes constant. Pas de dépendance à la version de GDAL de QField.
2. Écriture dans une génération `_cache-onf/<horodatage>/` d'un CSV **normalisé** (UTF-8 sans BOM, LF, virgule, tout entre guillemets, `"` doublés), relu comme couche texte (`LayerUtils.loadVectorLayer`), réécrit en GeoPackage (`saveVectorLayerAs`, table `codes_forets`), puis **bascule par renommage** et `reload()` de la table, ancienne table gardée tant que le tout n'est pas passé. (Si on lisait le CSV brut par GDAL : `;` détecté `GD ogr/ogrsf_frmts/csv/ogrcsvdatasource.cpp` l. 846-851, BOM retiré `ogrcsvlayer.cpp` l. 166-171 : non prouvé pour la version de QField ; la normalisation évite d'en dépendre.)
3. **Le CSV ne passe pas par le contrôle de vraisemblance** et ne compte pas comme couche affichée (fiche).
4. Dossier `_cache-onf/actuel/` réservé par la spec § 3.3 : les gardes du cache (`peutToucherCache`, `peutRenommerCache`) l'acceptent déjà ; **il faudra vérifier que « Vider le cache ONF » (mission 054) ne retire ni ne vide `codes_forets.gpkg`** (il ne manipule que les trois noms de couche, `vider-cache-onf.md` l. 17-45 : à tester). Variante : un dossier à part, mais alors un nouveau nom réservé à écrire en spec.

### Non prouvé (liste)
- Étiquette `get_feature` effectivement affichée sur le Samsung (QField 4.3.8), son temps de dessin avec la vraie table.
- `saveVectorLayerAs` d'une couche **sans géométrie** (CSV) en GeoPackage, et couche texte ouverte par `LayerUtils.loadVectorLayer` (lecture : aucun refus dans le code ; essai : non). Repli : GML sans géométrie + `.gfs` (voie déjà prouvée pour les GeoPackage vides, `cache-zone-qfield.md` § 11), avec `&amp;`.
- Table **vide** à créer si elle manque (appareils en service) : CSV d'en-tête seul puis réécriture ; non essayé.
- Casse réelle de `iidtn_frt` dans le service (aucun échantillon au dépôt).
- Couche-table sans géométrie dans `vision.qgz` : visible ou non dans la légende de QField ; page « Unable to load some layers » absente tant que le fichier existe (même mécanisme que § 14.3, prouvé pour le cache).
- Rien sur la version de GDAL de QField 4.3.8.

## 7. Textes (validés par Pascal le 30 novembre 2026, mot pour mot)

Réussite (date = date de l'import : le CSV ne porte pas de date) :
- Première table : « Codes des forêts ONF : 17 709 forêts (table du 30/11/2026). »
- Remplacement : « Codes des forêts ONF : 17 709 forêts (table du 30/11/2026), à la place de la précédente (17 650 forêts). »

CSV illisible ou incomplet (rien n'est changé ; la table précédente est gardée, ou, s'il n'y en a pas, les forêts gardent leur identifiant) :
- Colonne absente : « Codes des forêts ONF : la colonne CODE_FRT manque dans « Export.csv ». La table précédente est gardée. » (idem `ID_NAT_FRT`)
- Fichier vide ou sans forêt : « Codes des forêts ONF : « Export.csv » ne contient aucune forêt. La table précédente est gardée. »
- Ligne tronquée : « Codes des forêts ONF : ligne 12 incomplète (3 colonnes au lieu de 5). La table précédente est gardée. »
- Code vide : « Codes des forêts ONF : ligne 12, le code CODE_FRT est vide. La table précédente est gardée. »
- Identifiant en double : « Codes des forêts ONF : l'identifiant F99999Z apparaît deux fois (lignes 12 et 40). La table précédente est gardée. »
- Écriture impossible : « Codes des forêts ONF : enregistrement impossible. La table précédente est gardée. »
- Trop de colonnes (texte ajouté au temps 2, validé par Pascal le 30 novembre 2026) : « Codes des forêts ONF : ligne 12 inattendue (7 colonnes au lieu de 5). La table précédente est gardée. »
- Identifiant vide (idem) : « Codes des forêts ONF : ligne 12, l'identifiant ID_NAT_FRT est vide. La table précédente est gardée. »
- Plusieurs CSV de codes dans un zip (idem) : « Codes des forêts ONF : plusieurs fichiers de codes dans le zip (« a.csv », « b.csv »). La table précédente est gardée. »
- Retour arrière incomplet, à l'ouverture suivante si la sauvegarde ne peut toujours pas revenir : le texte « enregistrement impossible » ci-dessus (déjà validé, aucun texte neuf) ; si elle revient, aucun texte. Note de reprise : réglages, clé du registre + `/reprise-codes`.

(Un seul motif est dit : le premier trouvé ; au plus un numéro de ligne.)

## 8. Plan de tests (temps 2, rouges d'abord ; aucune donnée de l'ONF au dépôt)

**Jeu inventé** (écrit par le test, ~8 forêts : `ID_NAT_FRT` `FTEST01A`…, codes `TESTA`, `TEST&B`, `AB&CD`, libellés avec `é`, `;` et `"` entre guillemets). Variantes générées par le test depuis le même contenu :

| Cas | Attendu |
|---|---|
| nominal : BOM + CRLF + `;` | table de N entrées, `TEST&B` rendu **tel quel** (`&` non échappé dans la table) |
| sans BOM / LF seul / dernière ligne sans fin de ligne / ligne vide finale | même résultat |
| en-tête en minuscules ou colonnes dans un autre ordre, colonnes en plus | reconnu ; `CODE_FRT` lu par nom, pas par position |
| espaces autour des valeurs | décidé au temps 2 : retirés ; test écrit |
| `;` ou saut de ligne entre guillemets dans un libellé | ligne non coupée |
| en-tête sans `CODE_FRT` ; fichier vide ; en-tête seul | refus, texte exact du § 7, ancienne table intacte |
| identifiant en double ; code vide ; ligne à 3 colonnes | refus, numéro de ligne exact, ancienne table intacte |
| un `.csv` sans l'en-tête attendu dans le zip | **pas** pris pour la table (reconnu par l'en-tête, pas par le nom) |
| deux CSV reconnus dans un même zip | refus clair (texte à proposer) |
| 17 709 lignes **générées** par le test | validation et normalisation sous un seuil (à fixer, ex. 2 s) |
| normalisation → CSV de sortie | UTF-8 sans BOM, LF, `"` doublés, `&` et accents intacts, relue = entrée |
| bascule : renommage refusé au milieu | renommages inverses, ancienne table gardée (même doublure que la 053) |
| `-wal` à côté de l'ancienne table | bascule refusée, texte du cache |
| `vision.qgz` (projet-modele) | la couche-table existe au chemin fixe, **non** dans l'arbre cochable ; l'étiquette de `FOR_PUBL_FR` contient l'expression du § 6, avec `&quot;` correctement échappés dans le XML ; **aucune** donnée de l'ONF dans le `.qgz` ni dans le zip |
| mise à jour (`projet-vision-mise-a-jour.zip`) | ne contient pas la table (garde existante) |
| « Vider le cache ONF » | ne touche pas la table (à confirmer) |
| `get_feature` : un test **QGIS réel** n'existe pas dans l'équipe ; le test d'expression se limite à la **forme** de l'expression (parenthèses, guillemets, `upper`) | l'effet à l'écran est à l'échantillon terrain |

**Échantillon terrain (Pascal, Samsung, hors réseau)** : import d'un zip contenant `Export_forets_actives.csv` ; message du § 7 ; la forêt de la Serre (zip `Serre_EA2026`, zone en cache) étiquetée par son code court (à comparer au CSV de Pascal) ; un forêt dont le code contient `&` étiquetée avec le `&` ; second zip avec un CSV modifié (un code changé) : étiquette changée **sans rouvrir le projet** ; zip au CSV cassé : message du § 7, étiquette d'avant intacte ; ancien `vision.qgz` : étiquette `iidtn_frt` comme avant.

## 9. Questions à Pascal

1. Voie (c) acceptée ? (ou (a) si le code doit aussi paraître dans la fiche d'objet, avec « rouvrir le projet » ou une requête par objet.)
2. Dossier : `_cache-onf/actuel/` (aucun nouveau nom réservé ; « vider » à vérifier) ou un dossier à part ?
3. Colonnes gardées dans la table : `ID_NAT_FRT` et `CODE_FRT` seulement (recommandé), ou aussi le libellé ?
4. Textes du § 7, mot pour mot ; la « date de la table » est-elle la date de l'import ?
5. Mode ancien : on garde l'identifiant, avec la consigne de mise à jour du `vision.qgz` (recommandé) ?

## 10. Temps 2 : réalisé (30 novembre 2026, branche `mission/057-codes-forets-onf`)

Décisions de Pascal du 30 novembre 2026 : (1) voie (c), sans jointure ; (2) `_cache-onf/actuel/codes_forets.gpkg`, que « Vider le cache ONF » et le cache ONF ne touchent pas ; (3) colonnes `ID_NAT_FRT` et `CODE_FRT` seulement ; (4) textes du § 7 validés, date = date de l'import ; (5) mode ancien : l'identifiant, aucun texte neuf.

**Fait.** `plugin/vision-logique.mjs` (section « codes courts des forêts ») : reconnaissance par l'en-tête (`reconnaitreCodesForets`), contrôle tout ou rien (`analyserCodesForets`), CSV normalisé (`csvCodesForets`), import par bascule (`importerCodesForets`), table vide à l'ouverture (`creerCodesForetsVide`, appelée par `demarrerProjet`), traitement dans `importerZip` (un CSV de codes n'est pas une couche : ni vraisemblance, ni registre, ni copie), garde propre `peutToucherCodes` (ni `peutToucherCache` ni `peutRenommerCache` ne la reconnaissent). `plugin/Vision.qml` : `coucheDesCodes` et les services de bascule passés à `importerZip`. `outils/projet-modele.mjs` : couche-table `codes_forets` (sans géométrie, lecture seule, **hors de l'arbre**), étiquette de `FOR_PUBL_FR` du **projet** = expression du § 6, `ecrireGpkgCodesVide`. `vision.qgz` régénéré. Version 0.12.0.

**Textes ajoutés, non prévus au § 7 (à valider par Pascal, repérés « À valider » dans le code)** : ligne à trop de colonnes (« ligne N inattendue (k colonnes au lieu de m) ») ; identifiant vide (« ligne N, l'identifiant ID_NAT_FRT est vide ») ; plusieurs CSV de codes dans un zip.

**Écarts de spec / ADR / périmètre (non corrigés, à arbitrer)** :
- `docs/spec.md` § 3.3 (dossier réservé `_cache-onf/actuel/` : y ajouter `codes_forets.gpkg`), § 3.1 et § 4 (un `.csv` reconnu par son en-tête est la table des codes, pas une couche), § 3.6 (étiquette des forêts), README (version 0.12.0 : le test `readme.test.mjs` « la version du plugin annoncée est celle de plugin/metadata.txt » est rouge tant que le README dit 0.10.0). ADR 0010 : rien de contraire, à compléter.
- **`outils/zips-projet-modele.mjs` (hors périmètre de la fiche, non modifié)** : le zip de première installation doit contenir `vision-imports/_cache-onf/actuel/codes_forets.gpkg` (`ecrireGpkgCodesVide`, prêt), sinon la page « Impossible de charger certaines couches » apparaît une fois à la première ouverture (le plugin crée ensuite la table). Changement à faire : ajouter ce chemin à `verifierPremiereInstallation` et à `fabriquerZips`, et son test ; la mise à jour reste `vision.qgz` seul.
- Tests existants modifiés (nécessaires, aucun affaibli) : les constantes de version (0.10.0 vers 0.12.0) ; `cache-onf-groupe-053` (deux assertions « rien n'est écrit » ignorent la table des codes, désormais créée à l'ouverture) ; `couches-onf-projet-modele` (l'étiquette des forêts du projet est l'expression des codes, le corps du style reste celui du plugin) ; `projet-modele` (la table des codes est la seule couche du projet hors de l'arbre).

**Non prouvé (inchangé, à essayer sur le Samsung)** : `get_feature` affiché à l'écran et son temps de dessin ; `saveVectorLayerAs` d'une table sans géométrie (la voie de repli GML sans géométrie + `.gfs` n'est PAS codée) ; ouverture d'un CSV (`LayerUtils.loadVectorLayer`, format `csv`) et d'un CSV d'en-tête seul (table vide) ; couche-table hors de l'arbre dans QField ; casse réelle de `iidtn_frt`. Les tests sont des tests de logique sur un faux QField : un vert ne prouve rien sur l'appareil.

**Trace du 30 novembre 2026 (archiviste, corrige sans effacer le § 10 ci-dessus)** : l'écart « `outils/zips-projet-modele.mjs` non modifié » est **levé** (commit 4fcfea1) : `projet-vision.zip` contient désormais `vision-imports/_cache-onf/actuel/codes_forets.gpkg` (table vide), la mise à jour reste `vision.qgz` seul. Les écarts de `docs/spec.md` (§§ 3.1, 3.3, 3.6, 4), de l'ADR 0010 et du README sont repris dans ces documents (ajouts datés). Reste à arbitrer : les trois textes « À valider ».

## 11. Décision du 7 décembre 2026 (mission 060) : la table des forêts publiques est livrée avec le plugin et le projet

*Ajout daté, sans effacer ce qui précède : **il corrige la décision du 30 novembre 2026** (« le CSV n'entre pas dans le dépôt public », en tête du fichier et § 10) pour la seule table décrite ici. Fiche : `pilotage/missions/060-codes-forets-livres.md`.*

- **Décision de Pascal (7 décembre 2026)** : verser au dépôt public **seulement** les colonnes `ID_NAT_FRT;CODE_FRT` des forêts de régime **AS et DO** (forêts publiques), soit **17 125 lignes**, dans `plugin/donnees/codes_forets_onf.csv` (UTF-8 avec BOM, CRLF, `;`). Tiré de l'export reçu de Pascal le 7 décembre 2026 (17 709 lignes) ; l'export d'origine n'est pas versé.
- **Exclus, et pourquoi** : les forêts de régime **PR** (584 lignes) et les colonnes de **libellés** et de régime, car le dépôt est **public** et ces libellés portent des **noms de particuliers**. Des tests (deux colonnes seulement, 17 125 lignes, empreinte sha256 figée) interdisent toute ligne PR et toute colonne de libellé dans le CSV versé.
- **Embarquement** : QField ne laisse pas un plugin lire un fichier de son propre dossier (`plugin/empaqueter.mjs`, voir la 052). Le CSV est donc recopié dans un module JavaScript **généré**, `plugin/vision-codes-forets.mjs` (ne pas le modifier à la main). Régénérer : `node plugin/empaqueter.mjs --codes-forets` ; un test compare le module au CSV. Le module fait partie de `FICHIERS_PLUGIN` : il voyage dans `plugin-vision.zip`.
- **Remplissage à l'ouverture** : si `codes_forets.gpkg` est absent ou **vide**, le plugin y écrit la table embarquée par le **même chemin** que l'import d'un CSV de zip (§ 10 : contrôles tout ou rien, bascule par renommage, rechargement). Une table **non vide** n'est jamais écrasée. Aucun texte nouveau pour l'agent (silence) ; un échec ne laisse qu'une ligne de diagnostic.
- **Projet** : `projet-vision.zip` livre `codes_forets.gpkg` **déjà rempli** ; `projet-vision-mise-a-jour.zip` reste sans table.
- **Un zip avec un CSV de codes la remplace toujours** (057 inchangée). C'est la voie d'une table plus récente que celle du plugin.
- **Remplacer le CSV versé** (nouvel export de l'ONF) : ne verser que `ID_NAT_FRT;CODE_FRT` des régimes AS et DO ; régénérer le module (`node plugin/empaqueter.mjs --codes-forets`) ; **mettre à jour l'empreinte sha256 figée** dans `tests/codes-forets-livres-060.test.mjs` (le test échoue tant qu'elle n'est pas changée : c'est voulu, il empêche qu'une ligne PR ou un libellé se glisse dans le dépôt) ; monter la version du plugin. Le projet modèle n'est republié par `release-projet-modele.yml` que si l'un de ses fichiers surveillés change (le workflow surveille `plugin/donnees/**` et les modules du plugin dont dépend le zip, commit 3acbeb9).
- **Non prouvé (Samsung)** : le temps de la première ouverture avec remplissage ; l'import par QML d'un module de 326 Ko ; un appareil neuf sans `projet-vision.zip` (la couche des codes n'est lue qu'à la réouverture : étiquettes à la réouverture).
- **Garde de l'ancien nom** (`tests/garde-nom-050.test.mjs`) : les deux fichiers de données sont exemptés (le mot s'y trouve par hasard dans des codes) ; **à valider par Pascal**.
- Exemples d'écriture dans cette documentation : valeurs **inventées** (`F99999Z`, `ESSAI&B`) ; aucune valeur réelle du CSV n'est recopiée dans la mémoire.

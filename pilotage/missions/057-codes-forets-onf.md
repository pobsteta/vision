# Mission 057 — Code court des forêts (ccod_frt) sur la couche « Forêts publiques (© ONF) »

> Fiche rédigée par Claude (orchestrateur) le 30 novembre 2026, sur demande de Pascal du même jour : faire le lien entre `id_nat_frt`
> et `ccod_frt` à partir de l'export ONF `Export_forets_actives.csv`, pour afficher le `ccod_frt` sur la couche forêts de l'ONF, et
> pouvoir le mettre à jour quand le CSV change. Décision de Pascal : **le CSV n'entre pas dans le dépôt (public) ; il est posé sur le
> téléphone dans un zip**, importé par le plugin. Une mission = une phrase = une branche = une PR.

## Mission

**En une phrase :** le plugin reconnaît dans un zip importé la table des forêts de l'ONF (CSV `ID_NAT_FRT;CODE_FRT;…`), la garde dans
`vision-imports/`, et la couche « Forêts publiques (© ONF) » affiche et étiquette le `ccod_frt` de chaque forêt, hors ligne ; un nouveau zip
avec un nouveau CSV remplace l'ancienne table.

## Données (lues par l'orchestrateur, aucune copie dans le dépôt)

- `Export_forets_actives.csv` : UTF-8 **avec BOM**, fins de ligne **CRLF**, séparateur `;`, 17 709 lignes + en-tête
  `ID_NAT_FRT;CODE_FRT;LIBELLE_STRICT;LIBELLE_USAGE;REGIME`. `ID_NAT_FRT` unique (ex. inventé `F99999Z`), `CODE_FRT` jamais vide, peut contenir `&`
  (ex. inventé `ESSAI&B`). Régimes : AS, DO, PR.
- La couche `FOR_PUBL_FR` du cache porte `iidtn_frt` (même forme que `ID_NAT_FRT`, à vérifier sans casse) ; le style d'origine `RDF_FRT.qml`
  étiquetait `CCOD_FRT`, champ absent du service (spec § 3.6, `docs/referentiels/onf-wfs.md`).
- **Aucune donnée réelle dans le dépôt** : les tests utilisent un petit CSV inventé (même forme : BOM, CRLF, `&`).

## Temps 1 : preuve avant code (aucune ligne de plugin)

Le dev propose, preuves lues dans QField 4.3.8 / QGIS à l'appui, **la façon de lier** et l'écrit dans `docs/referentiels/codes-forets-onf.md`.
Piste préférée par l'orchestrateur, à confirmer ou réfuter : même schéma que le groupe « ONF Cache » — une table à **chemin fixe**
`vision-imports/_cache-onf/actuel/codes_forets.gpkg` déclarée dans `vision.qgz` (`outils/projet-modele.mjs`), **jointure vectorielle** QGIS
`iidtn_frt` = `ID_NAT_FRT` sur la couche forêts, étiquette sur le champ joint ; le plugin crée la table vide à l'ouverture si elle manque
et la remplace à l'import par la **bascule par renommage** déjà éprouvée. Questions : QField applique-t-il les jointures d'un `.qgz` ?
le mode ancien (ancien `vision.qgz`) ? Autre piste à comparer : champ `ccod_frt` écrit dans le GeoPackage du cache à sa génération
(mais alors un nouveau CSV n'agit qu'au cache suivant, avec réseau).

## Temps 2 : réalisation (après accord de Pascal sur la façon et les textes)

- Reconnaissance du CSV **par son en-tête** (`ID_NAT_FRT` et `CODE_FRT`, sans casse, BOM et CRLF tolérés), pas par son nom ; contrôles :
  identifiants uniques, codes non vides ; en cas d'échec, message clair et l'ancienne table est gardée (tout ou rien).
- Le CSV ne passe pas par le contrôle de vraisemblance (table sans géométrie) ; il ne compte pas comme couche affichée.
- Textes **proposés**, à valider par Pascal mot pour mot : réussite (ex. « Codes des forêts ONF : 17 709 forêts (table du JJ/MM/AAAA). »),
  CSV illisible ou incomplet.
- Tests rouges d'abord ; version du plugin à suivre celle de la 056.

## L'Homme

- **Agent :** `dev`, puis `relecteur`.
- **Ce qui ne lui est pas demandé :** la 056 ; les parcelles (`PARC_PUBL_FR`) ; verser le CSV réel au dépôt.

## Harnais

- **Peut :** `plugin/`, `outils/projet-modele.mjs`, `docs/referentiels/codes-forets-onf.md`, tests ; signale les écarts de spec et d'ADR.
- **Ne doit pas :** verser une donnée de l'ONF au dépôt ; affaiblir un test ; afficher un texte non validé ; toucher à `main`.

## Terrain

- **Échantillon que Pascal vérifiera :** sur le Samsung, hors réseau, import d'un zip contenant `Export_forets_actives.csv`, puis la forêt de la
  Serre (zip `Serre_EA2026`) étiquetée par son code court ; un second zip avec un CSV modifié change l'étiquette.

## Qui veille, qui tranche

- **Relecteur :** `relecteur`, puis Pascal. Critère d'arrêt : 3 allers-retours.
- **Qui tranche :** Pascal (façon de lier, textes, PR).

## Statut (ajout du 30 novembre 2026)

- **Temps 1 et temps 2 réalisés** sur la branche `mission/057-codes-forets-onf` (plugin 0.12.0, qui contient la 056 fusionnée). **Décisions de Pascal du 30 novembre 2026** : voie (c) `get_feature` sans jointure ; table `codes_forets` à `vision-imports/_cache-onf/actuel/codes_forets.gpkg`, hors de l'arbre, que ni le cache ONF ni « Vider le cache ONF » ne touchent ; colonnes `ID_NAT_FRT` et `CODE_FRT` ; textes du § 7 du référentiel validés ; mode ancien : l'identifiant ; table vide créée à l'ouverture et livrée dans `projet-vision.zip`. Détail : `docs/referentiels/codes-forets-onf.md` § 10.
- **Mémoire à jour** le 30 novembre 2026 : README (marche à suivre), `docs/spec.md` §§ 3.1, 3.3, 3.6, 4, ADR 0010 (amendement daté), `docs/preparer-son-zip.md`.
- **Reste ouvert** : validation par Pascal des trois textes ajoutés (« À valider » : trop de colonnes, identifiant vide, plusieurs CSV de codes) ; relecture (`relecteur`) puis PR vers `main` (Pascal) ; **échantillon terrain sur le Samsung, hors réseau**, non fait : `get_feature` à l'écran (QField 4.3.8), `saveVectorLayerAs` d'une table sans géométrie (repli GML non codé), lecture du CSV de 1,4 Mo, casse de `iidtn_frt`.

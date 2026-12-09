# ADR 0010 — Couches ONF : WFS en ligne et cache de zone sur le mobile

- **Date :** 2026-11-25
- **Statut :** **acceptée par Pascal le 25 novembre 2026** (« je valide le reste »)
- **Amendée le 26 novembre 2026** (WFS retiré, groupe « ONF Cache ») : voir l'amendement en fin de page, qui prévaut.
- **Proposée par :** Claude (orchestrateur)
- **Tranchée par :** Pascal
- **Mission :** 053 (`pilotage/missions/053-couches-onf-wfs.md`)
- **N'amende aucune ADR** ; s'appuie sur l'ADR 0003 (registre) et l'ADR 0008 (couches écrites sur le disque avec
  leur style à côté).

## La décision en une phrase

Les forêts publiques, les parcelles forestières et les points de rencontre des secours de l'ONF viennent du
service WFS `http://ws.carmencarto.fr/WFS/105/ONF_Forets` : en ligne, par trois couches WFS d'un groupe « ONF »
de `vision.qgz` ; sans réseau, par un **cache de zone** que l'agent fait avec réseau depuis le panneau Vision
(les trois couches sur l'emprise de sa carte, écrites en GeoPackage dans `vision-imports/_cache-onf/` avec leur
style à côté), et qui revient à chaque réouverture.

## Contexte

- Demande de Pascal (25 novembre 2026) : ajouter ce service et ses trois couches, aux styles qu'il a fournis
  (`docs/referentiels/brut/onf/`). Le terrain est sans réseau (brief) : un WFS seul y serait vide.
- Mesure n° 1 (GitHub Actions, 25 novembre 2026, `docs/referentiels/brut/onf/mesure-2026-11-25.md`) : toute la
  métropole pèse 687 Mo et demande 47 min (408 400 parcelles, 505 Mo, 36 min) : une copie nationale embarquée
  n'est pas livrable. Le service sert WFS 1.0.0, 1.1.0 et 2.0.0, en EPSG:2154, http seulement.
- Sonde sur le Samsung de Pascal (QField 4.3.8, essais n° 1 à 4, journal du 25 novembre) : `GetFeature` + `BBOX`
  en http répond en moins d'une seconde sur une zone de travail (161 parcelles, 242 Ko, 0,2 s) ; le GML est lu par
  QField, accents justes ; réécrit en GeoPackage sans perte ; relu sans réseau. Défauts : système inconnu, type de
  géométrie variable, libération des couches impossible en QML (Qt 6.10.3).
- Prototype du cache (plugin 0.7.0 d'essai) validé par Pascal sur le Samsung, en ligne et hors ligne.
- Accord de l'ONF pour cet usage : rapporté par Pascal, sans pièce écrite (décision de Pascal).

## Ce qui est décidé

1. **En ligne** : groupe « ONF » dans `vision.qgz`, entre « Saisie terrain » et les fonds, trois couches WFS en
   lecture seule, nommées comme celles du cache (« Forêts publiques (© ONF) », « Parcelles forestières (© ONF) »,
   « Points de secours (© ONF) » : « en ligne » écarté par Pascal, trop long), requêtes limitées à l'emprise visible, WFS **1.0.0 fixée** (`version='1.0.0'` : version prouvée sur le Samsung ;
   sans clé, QGIS négocie, forme jamais mesurée) ; ordre points, parcelles, forêts (points au-dessus des polygones) ;
   forêts en deçà du 1:250 000 (sans seuil, la carte dézoomée demanderait les 177 Mo de forêts de métropole :
   Pascal, 25 novembre 2026), parcelles et points en deçà du 1:50 000 ; hors du thème « Fond embarqué ». Les couches
   du cache gardent leurs seuils (forêts toujours visibles : une zone de 20 km au plus).
2. **Sans réseau** : bouton « Mettre en cache les couches ONF de cette zone » ; emprise visible (quatre coins si la
   carte est tournée) de 20 km de côté au plus, 5 000 objets par couche au plus ; requêtes `GetFeature` WFS 1.0.0 +
   `BBOX` ; contrôle de complétude obligatoire ; système EPSG:2154 et type de géométrie imposés par un `.gfs` écrit
   à côté du GML ; GeoPackage et `.qml` voisin dans `vision-imports/_cache-onf/<horodatage>/` ; **une seule zone**,
   remplacement tout ou rien (l'ancien cache est gardé en cas d'échec) ; inscription au registre (sorte « cache ») ;
   couches en tête de liste (un plugin ne peut pas ranger une couche dans un groupe), en lecture seule.
3. **Styles** : ceux de Pascal, adaptés aux champs réels du service par génération (forêts étiquetées par
   `iidtn_frt`, parcelles par `ccod_prf`, formulaire des points sur ses vrais champs) ; les `.qml` d'origine restent
   intacts.
4. **Attribution** « © ONF » : dans le nom des couches du cache (le plugin ne peut pas poser `rights`) ; dans
   l'attribution des couches WFS de `vision.qgz`.
5. **Textes** affichés : ceux validés par Pascal (fiche 053), mot pour mot.

## Options écartées

- **WFS seul** : vide sans réseau, contraire au brief.
- **Copie nationale embarquée** (premier choix de Pascal, abandonné le 25 novembre 2026) : 687 Mo, 47 min de
  fabrication, mise à jour lourde.
- **Couche WFS filtrée réécrite par QGIS** (voie A) : écran figé pendant le téléchargement, cache incomplet sans
  signe visible ; gardée en repli documenté (`docs/referentiels/cache-zone-qfield.md`).
- **Cache rangé dans le groupe « ONF »** (voie C4) : non prouvée, non examinée jusqu'au bout.

## Le crible FRANCE

| Lettre | Question | Réponse | Ce que ça coûte | Prêts à payer ? |
|---|---|---|---|---|
| **F**rugale | Plus simple ? | Mécanismes de QGIS et GDAL (`.gfs`, `.qml` voisin, `saveVectorLayerAs`) ; pas de copie nationale. | Code du cache dans le plugin (requêtes, contrôles, registre). | oui (Pascal, 25 novembre 2026) |
| **R**esponsable | Qui fait quoi ? | L'agent met en cache avec réseau, avant de partir ; l'ONF tient le service. | Un geste de plus pour l'agent. | oui (Pascal, 25 novembre 2026) |
| **A**nticiper | Imprévu ? | Service indisponible ou modifié (champs, http) ; zone plus grande que 20 km ; cache oublié avant le départ ; mémoire non libérée (Qt). | Message clair, ancien cache gardé ; zone limitée. | oui (Pascal, 25 novembre 2026) |
| **N**ovateur | Idées écoutées ? | Copie nationale, WFS seul, voie A, voie C4 examinées ; sonde avant le prototype. | — | — |
| **C**oût | Dépense inutile ? | Pas de fabrication nationale ni de stockage lourd. | — | — |
| **É**cologique | Réutilisation ? | Données publiques de l'ONF, service existant ; formats ouverts (GML, GeoPackage). | — | — |

## Valeurs sacrifiées

- **Le rangement** : le cache s'affiche en tête de liste, hors du groupe « ONF ».
- **L'étendue sans réseau** : une seule zone de 20 km au plus.
- **La mémoire** : les couches de travail ne sont pas libérées avant la fermeture de QField (Qt 6.10.3) ; mission
  à part proposée.
- **La preuve écrite de l'accord de l'ONF** : décision de Pascal.

## Ce qui reste à prouver

- Affichage des couches WFS de `vision.qgz` dans QField 4.3.8 sur le Samsung, avec réseau.
- Tenue d'une zone proche des plafonds (20 km, 5 000 objets) sur l'appareil.

## Amendement du 26 novembre 2026 : groupe « ONF Cache » (voie C4) et retrait du WFS

> Ajout daté (règle du sommier) : le texte ci-dessus n'est pas modifié ; il dit ce qui a été décidé le 25 novembre 2026.
> **Là où il se contredit avec cet amendement, l'amendement prévaut.** Décisions de Pascal du 25 et du 26 novembre 2026 (journal),
> mission 053, étape 3. Preuves : `docs/referentiels/cache-zone-qfield.md` §§ 14, 15 et 15 bis.

**Ce qui change**

1. **Le WFS est retiré de `vision.qgz`** (Pascal, 26 novembre 2026). Raison : à l'essai du temps 3 sur le Samsung, en mode avion, l'ouverture du
   projet affichait la page « Impossible de charger certaines couches » nommant les trois couches WFS (test 3). Le cache, fait avec réseau, est la
   **seule source ONF du projet**. Le point 1 de « Ce qui est décidé » (couches WFS en ligne, seuil du 1:250 000) ne vaut plus ; la version WFS
   1.0.0 reste celle des requêtes du cache. Un agent doit donc mettre sa zone en cache, avec réseau, pour voir l'ONF. Le plugin n'a jamais dépendu des
   couches WFS du projet. Un ancien `vision.qgz` garde son groupe « ONF » WFS tant qu'il n'est pas remplacé.
2. **Groupe « ONF Cache » (voie C4, voie 1 du § 14 de la pièce)** : `vision.qgz` porte un groupe « ONF Cache » avec trois couches à **chemin fixe**
   `vision-imports/_cache-onf/actuel/<couche>.gpkg` (mêmes noms « … (© ONF) », styles adaptés, lecture seule). Le plugin remplit ces fichiers par
   **bascule par renommage** (actuel mis de côté, nouveau à sa place, `reload()`, contrôle de ce qui s'affiche, renommages inverses au moindre écart :
   le tout ou rien est gardé). Cela remplace « couches en tête de liste » et lève la valeur sacrifiée « le rangement » ; l'option écartée « cache rangé
   dans le groupe (voie C4) » est **prouvée** (sonde du 25 novembre, essais 1 à 6 du 26 novembre).
3. **GeoPackage vides** : livrés dans `projet-vision.zip` (première installation) seulement, jamais dans la mise à jour ; créés par le plugin à
   l'ouverture de tout projet Vision s'ils manquent. **Mode ancien gardé** (ancien `vision.qgz` : cache en tête de liste, comme avant). **Migration**
   d'un cache en génération vers `actuel/` à la première ouverture du nouveau projet. **Reprise après un retour arrière incomplet** : sauvegardes
   `.avant.gpkg` remises à `actuel/` à l'ouverture suivante.
4. **Seuils** : forêts du cache visibles à toutes les échelles (Pascal, 26 novembre 2026) ; parcelles et points en deçà du 1:50 000.
5. **Texte validé** (fiche 053) « Cache ONF prêt : fermez puis rouvrez le projet pour l'afficher. », quand une couche du projet était invalide au
   moment du bouton.
6. **Consigne de mise à jour d'un appareil en service** : plugin d'abord, ouvrir le projet une fois, puis copier le nouveau `vision.qgz`, puis cocher
   « ONF Cache » dans la légende (QField réapplique l'ancien état de la légende, `QfProjectInfo`, QField 4.3.8). Dans l'autre ordre : page d'erreur
   une fois, couches invalides jusqu'à la réouverture.

**Limites acceptées par Pascal (26 novembre 2026)** : un dossier de génération vide laissé par chaque cache ; styles absents du cache **en mode
ancien**, transitoires (réparés par la copie du nouveau `vision.qgz`, aucune recherche de plus) ; groupe décoché après mise à jour (consigne, aucun
code). **Constatée à l'essai, non tranchée** : le registre est partagé entre plusieurs projets Vision d'un même appareil (même `vision_id`), ce qui
contredit la règle « un seul `vision.qgz` par appareil » (spec § 3.3) : le cache d'un projet remplace celui d'un autre dans le registre.

**Valeurs sacrifiées, mises à jour** : « le rangement » n'est plus sacrifié ; s'ajoutent le WFS en ligne (retiré) et la propreté du dossier du cache
(dossiers de génération vides). **Reste à prouver** : la tenue d'une zone proche
des plafonds. **Limite acceptée, non diagnostiquée, aucun essai attendu** (Pascal, 26 novembre 2026) : le `.qml` voisin en mode ancien (point C du temps 4) ; l'essai des couches WFS du projet n'a plus d'objet.

**Pièces** : `docs/referentiels/brut/onf/essai-c4-2026-11-26/` (tests 1 à 6), `docs/referentiels/brut/onf/essai-temps4-2026-11-26/` (points A et B).

## Amendement du 30 novembre 2026 : carré de 30 km centré sur la carte, 15 000 objets (mission 056)

Ajout daté, sur décision de Pascal (30 novembre 2026) ; il corrige, sans les effacer, la décision n° 2 (« emprise visible de 20 km de côté au plus, 5 000 objets par couche »), la ligne « Anticiper » (« zone plus grande que 20 km »), la valeur sacrifiée « une seule zone de 20 km au plus » et le « reste à prouver » (« zone proche des plafonds (20 km, 5 000 objets) »).

- **Décision** : le bouton du cache prend **toujours un carré de 30 km de côté centré sur le centre de la carte**, quel que soit le zoom (`screenToCoordinate` du centre de l'écran, repli centre de `visibleExtent`, reprojeté en EPSG:2154). Plus de refus « zone trop grande ». **Plafond de 15 000 objets par couche** (`MAXFEATURES` = 15 001). Plugin 0.11.0. Les forêts du cache restent visibles à toutes les échelles (le « 20 km au plus » du point 1 devient 30 km).
- **Tranché par Pascal le 30 novembre 2026** : le texte « trop d'objets » de la fiche 056 est validé ; un carré qui déborde de la France est réduit à l'intersection avec `EMPRISE_VRAISEMBLANCE` (BBOX et registre portent l'emprise réduite), refusé « hors France » seulement si le centre est hors de l'emprise ou sur son bord.
- **Non prouvé** : `screenToCoordinate` du centre sur le Samsung ; temps de téléchargement et mémoire à 15 000 objets par couche.
- Références : `pilotage/missions/056-cache-onf-30-km.md`, `docs/spec.md` § 3.6.

## Amendement du 30 novembre 2026 : table des codes des forêts à côté du cache (mission 057)

Ajout daté, sur décision de Pascal (30 novembre 2026). **Pas d'ADR neuve** : la décision ne change ni le service, ni le cache de zone, ni le groupe « ONF Cache » ; elle ajoute **une table de correspondance voisine** dans le même dossier réservé, avec les mêmes mécanismes (chemin fixe déclaré dans `vision.qgz`, bascule par renommage, `reload()`). Elle n'efface rien de ce qui précède.

- **Décision** : le code court des forêts (`CODE_FRT`) est affiché par l'étiquette `coalesce(attribute(get_feature('codes_forets','ID_NAT_FRT',upper("iidtn_frt")),'CODE_FRT'),"iidtn_frt")` de la couche « Forêts publiques (© ONF) » de `vision.qgz`. La table `codes_forets` (`ID_NAT_FRT`, `CODE_FRT`) est un GeoPackage **sans géométrie** à `vision-imports/_cache-onf/actuel/codes_forets.gpkg`, déclarée **hors de l'arbre** de la légende. Pas de jointure vectorielle.
- **Alimentation** : un CSV de l'ONF reconnu **par son en-tête** dans un zip importé ; **jamais dans le dépôt** (données de l'ONF) ; contrôle tout ou rien ; bascule par renommage ; l'étiquette suit sans rouvrir le projet. **Indépendante du cache** : ni le cache ONF (bouton) ni « Vider le cache ONF » (mission 054) ne la touchent ; seul un import de zip la remplace. Table vide créée à l'ouverture et livrée dans le zip de première installation. Mode ancien : identifiant gardé. Plugin 0.12.0.
- **Ce que cet amendement précise, sans rien effacer** : partout où le texte de l'ADR ou de la spec (§ 3.3, § 3.6) décrit `actuel/` comme portant les trois GeoPackage du cache (« noms fixes »), lire désormais **une quatrième entrée**, `codes_forets.gpkg`, hors registre, protégée par sa garde propre (`peutToucherCodes`) ; les gardes du cache ne la reconnaissent pas.
- **Valeur sacrifiée** : le dépôt public ne porte pas la table (la mise à jour des codes dépend d'un zip posé sur le téléphone par JFC ou Pascal) ; l'étiquette dépend de `get_feature`, **non prouvé à l'écran sous QField 4.3.8**.
- **Non prouvé** : `get_feature` affiché sur le Samsung ; `saveVectorLayerAs` d'une table sans géométrie (repli GML non codé) ; lecture du CSV réel de 1,4 Mo ; casse de `iidtn_frt`.
- Références : `docs/referentiels/codes-forets-onf.md` (§§ 1-10), `docs/spec.md` § 3.1, § 3.3, § 3.6, `pilotage/missions/057-codes-forets-onf.md`.

## Amendement du 7 décembre 2026 : la table des codes des forêts publiques est livrée avec le plugin et le projet (mission 060)

Ajout daté, sur décision de Pascal (7 décembre 2026). **Pas d'ADR neuve** : le service, le cache de zone, le groupe « ONF Cache » et la voie (c) de l'amendement du 30 novembre 2026 ne changent pas. **Il corrige, sans l'effacer, la décision « jamais dans le dépôt » et la « valeur sacrifiée » de l'amendement du 30 novembre 2026.**

- **Décision** : le dépôt public porte la table `ID_NAT_FRT;CODE_FRT` des forêts de régime **AS et DO** seulement (17 125 lignes, `plugin/donnees/codes_forets_onf.csv`). Les forêts de régime PR et les colonnes de libellés et de régime sont **exclues** : le dépôt est public et ces libellés portent des noms de particuliers.
- **Livraison** : le plugin (0.13.0) embarque la table dans un module généré (`plugin/vision-codes-forets.mjs`, `node plugin/empaqueter.mjs --codes-forets`) et **remplit `codes_forets.gpkg` à l'ouverture s'il est absent ou vide**, par le même chemin que l'import d'un CSV de zip, sans texte pour l'agent ; `projet-vision.zip` la livre remplie. Une table non vide n'est jamais écrasée ; **un zip avec un CSV de codes la remplace toujours**.
- **Remplacer le CSV versé** exige de régénérer le module et de mettre à jour l'empreinte sha256 figée dans `tests/codes-forets-livres-060.test.mjs`.
- **Valeur sacrifiée** : la table du dépôt vieillit comme tout export (les forêts créées ou renommées après l'export ne sont à jour que par un zip ou une nouvelle version du plugin) ; les forêts privées gardent leur identifiant.
- **Non prouvé** : temps de la première ouverture avec remplissage sur le Samsung ; import QML d'un module de 326 Ko ; appareil neuf sans `projet-vision.zip`.
- Références : `docs/referentiels/codes-forets-onf.md` § 11, `docs/spec.md` § 3.6, `pilotage/missions/060-codes-forets-livres.md`.

## Amendement du 9 décembre 2026 : table des codes des forêts retirée, forêts sans étiquette (mission 061)

Ajout daté, sur décision de Pascal (9 décembre 2026). **Annule, sans les effacer, les amendements du 30 novembre 2026 (mission 057) et du 7 décembre 2026 (mission 060).** Le service, le cache de zone, le groupe « ONF Cache » et ses chemins fixes restent comme décidés.

- **Décision** : la couche « Forêts publiques (© ONF) » n'affiche **aucune étiquette** (ni code court, ni `iidtn_frt`) ; symbole et couleurs inchangés. La table des codes (`codes_forets.gpkg`), son CSV (`plugin/donnees/codes_forets_onf.csv`), le module généré (`plugin/vision-codes-forets.mjs`), la jointure `get_feature` de `vision.qgz`, le remplissage à l'ouverture, l'import d'un CSV de codes par zip et la livraison dans `projet-vision.zip` sont **retirés** (plugin 0.14.0). Un `.csv` dans un zip est ignoré sans message.
- **Conséquence** : `actuel/` ne porte plus que les trois GeoPackage du cache. Un `codes_forets.gpkg` déjà présent sur un appareil reste, inutilisé (rien ne l'efface).
- **Valeur sacrifiée** : le code court des forêts à l'écran ; en échange, plus de donnée de l'ONF dans le dépôt, plus de table à tenir à jour, moins de code sur l'appareil.
- **Non prouvé** : qu'un cache déjà présent perde l'ancienne étiquette sans être refait (le style est écrit à côté du GeoPackage par le cache).
- Références : `docs/spec.md` § 3.1, § 3.3, § 3.6, `pilotage/missions/061-retrait-codes-forets-et-regle-ug.md`.

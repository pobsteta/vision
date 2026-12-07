# Mission 060 — Codes des forêts publiques livrés avec le plugin et le projet, sans zip

> Fiche rédigée par Claude (orchestrateur) le 7 décembre 2026, sur demande de Pascal du même jour : « Pour l'affichage des forêts
> publiques, peux-tu faire afficher le ccod_frt en joignant le fichier csv Export forets actives.csv, que tu déposeras aussi sur le
> dépôt github pour qu'il soit automatiquement disponible sans avoir besoin de le mettre dans le zip soi-même ? ».
> **Revient sur la décision du 30 novembre 2026** (fiche 057 : « le CSV n'entre pas dans le dépôt public »). Une mission = une phrase = une branche = une PR.

## Décisions de Pascal (7 décembre 2026)

- **Ce qui est versé au dépôt (public)** : seulement `ID_NAT_FRT;CODE_FRT` des forêts de régime **AS et DO** (forêts publiques), soit
  17 125 lignes. Les 584 lignes de régime PR (forêts privées, dont des noms de particuliers) et les colonnes de libellés et de régime
  **ne sont pas versées**. Fichier préparé par l'orchestrateur : `plugin/donnees/codes_forets_onf.csv` (UTF-8 avec BOM, CRLF, `;`,
  sha256 `d9bff7ec…2ac8`), tiré de `Export_forets_actives.csv` reçu de Pascal le 7 décembre 2026 (17 709 lignes, identifiants uniques,
  codes non vides, aucun guillemet).
- **Livraison** : par le plugin **et** par le projet. Le plugin embarque la table et remplit `codes_forets.gpkg` à l'ouverture
  s'il est vide ; `projet-vision.zip` la livre déjà remplie. Un zip contenant un CSV de codes (057) la remplace toujours.

## Mission

**En une phrase :** sans aucun zip, la couche « Forêts publiques (© ONF) » s'étiquette par le code court des forêts publiques, grâce
à la table livrée avec le plugin (remplie à l'ouverture si elle est vide) et avec le projet modèle (table déjà remplie).

## Réalisation (le mécanisme 057 est gardé : voie (c) `get_feature`, table `_cache-onf/actuel/codes_forets.gpkg`, bascule)

- **Embarquer** : QField ne laisse pas un plugin lire un fichier de son propre dossier (`plugin/empaqueter.mjs`, commentaire de la
  052). Même schéma que `vision-bibliotheque.mjs` : un module JavaScript **généré** depuis `plugin/donnees/codes_forets_onf.csv`
  (commande de régénération, test qui le compare au CSV), ajouté à `FICHIERS_PLUGIN`.
- **Remplir à l'ouverture** : si la table `codes_forets` est vide (ou vient d'être créée vide), le plugin y écrit la table embarquée
  par le **même chemin** que l'import d'un CSV de zip (contrôles, tout ou rien, bascule par renommage) ; une table **non vide** n'est
  jamais écrasée (elle peut venir d'un zip plus récent). Ne pas ralentir l'ouverture quand la table est déjà remplie (contrôle
  léger : table non vide). Message à l'ouverture : **aucun nouveau texte affiché sans validation de Pascal** ; proposer un texte
  (ou le silence) dans le rendu.
- **Projet modèle** : `outils/zips-projet-modele.mjs` livre `codes_forets.gpkg` **rempli** depuis le même CSV (plus vide) dans
  `projet-vision.zip` ; la mise à jour de `vision.qgz` seul reste sans table (inchangé).
- **Tests** rouges d'abord. La garde « aucune donnée de l'ONF » de `tests/codes-forets-057.test.mjs` (l. 552-557) est **à adapter,
  pas à supprimer** : elle doit continuer d'interdire des données réelles dans `Vision.qml`, `vision-logique.mjs` et `vision.qgz`, et
  autoriser seulement `plugin/donnees/` et le module généré. Ajouter un test qui interdit toute ligne de régime PR et toute colonne
  de libellé dans le CSV versé.
- Version du plugin : 0.13.0. Mémoire à mettre en accord : `docs/spec.md` (§§ 3.6, 4), `docs/referentiels/codes-forets-onf.md`
  (§ « décision du 7 décembre »), README (marche à suivre « mettre à jour les codes »), `docs/preparer-son-zip.md`, ADR 0010
  (amendement daté) — par l'`archiviste` après le `dev`.

## L'Homme

- **Agent :** `dev`, puis `archiviste`, puis `relecteur`.
- **Ce qui ne lui est pas demandé :** les parcelles ; la fiche d'objet ; les forêts privées ; verser le CSV d'origine.

## Harnais

- **Peut :** `plugin/`, `outils/`, tests, `vision.qgz` si nécessaire ; **ajout de l'orchestrateur du 7 décembre 2026** : déclencheurs et notes de `.github/workflows/release-projet-modele.yml` (sans quoi un nouveau CSV n'atteint pas `projet-vision.zip`), à valider par Pascal.
- **Ne doit pas :** verser une ligne PR ni un libellé ; affaiblir un test ; afficher un texte non validé ; toucher à `main`.

## Terrain

- **Échantillon que Pascal vérifiera :** sur le Samsung, hors réseau, après mise à jour du plugin seul (table vide sur l'appareil),
  la forêt de la Serre s'étiquette par son code court sans aucun zip de codes ; un zip avec un CSV modifié change toujours l'étiquette.

## Qui veille, qui tranche

- **Relecteur :** `relecteur`, puis Pascal. Critère d'arrêt : 3 allers-retours.
- **Qui tranche :** Pascal (texte éventuel, PR).

## Statut (ajout du 7 décembre 2026)

- **En relecture.** Réalisée par le `dev` (tests rouges 64ab3cd, réalisation dd39330) : plugin 0.13.0, module généré `plugin/vision-codes-forets.mjs`, remplissage à l'ouverture si la table est vide, `projet-vision.zip` livré avec la table remplie. 1 240 verts à la réalisation, 2 rouges `pyproj` préexistants.
- **Mémoire à jour** le 7 décembre 2026 (archiviste) : `docs/spec.md` §§ 3.1, 3.3, 3.6, 4 ; `docs/referentiels/codes-forets-onf.md` § 11 ; README (version 0.13.0, marche à suivre) ; `docs/preparer-son-zip.md` ; ADR 0010 (amendement daté) ; en-tête de `outils/zips-projet-modele.mjs`.
- **Reste ouvert** : relecture (`relecteur`) puis PR (Pascal) ; validation par Pascal de l'exemption des deux fichiers de données dans `tests/garde-nom-050.test.mjs` ; échantillon terrain sur le Samsung (plugin seul, hors réseau, table vide) ; ~~`release-projet-modele.yml` ne surveille pas `plugin/donnees/`~~ corrigé le 7 décembre 2026 (3acbeb9 : le workflow surveille `plugin/donnees/**` et les modules dont dépend le zip ; toute modification de `plugin/vision-logique.mjs` republie donc le projet modèle, à valider par Pascal).
- **Relecture du 7 décembre 2026** : prête avec réserves, aucun bloquant ; réserves levées par le `dev` (b1b90f8, 32f1a42, a2c6139), dont l'exemption de l'ancien nom réduite à une seule ligne de code. Reste à trancher par Pascal : déclencheurs du workflow ; exemption étroite ; nouvelle tentative de remplissage à chaque ouverture si l'écriture échoue sur l'appareil (non bornée, à chronométrer à l'essai).

## Clôture (7 décembre 2026)

- Fusionnée sur `main` (PR #76), plugin-v0.13.0 et projet-modele publiés ; sur le Samsung, la Serre affiche son code court (installation neuve). Clôturée par Pascal. Non rapportés : temps du remplissage d'une table vide par le plugin, zip de codes modifié.

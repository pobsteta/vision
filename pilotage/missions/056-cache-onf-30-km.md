# Mission 056 — Cache ONF : un carré de 30 km centré sur la carte, quel que soit le zoom

> Fiche rédigée par Claude (orchestrateur) le 30 novembre 2026, sur décision de Pascal du même jour (« passe l'emprise à 30 km
> autour du centre de la vue quel que soit le zoom » ; précisé : **carré de 30 km de côté**, plafond monté à **15 000 objets par
> couche**). Cette demande lève, pour ce point, le gel des nouvelles fonctions du bilan n° 2. Une mission = une phrase = une branche = une PR.

## Mission

**En une phrase :** le bouton « Mettre en cache les couches ONF de cette zone » télécharge toujours un carré de 30 km de côté
centré sur le centre de la carte, quel que soit le zoom, pour que l'agent n'ait plus à deviner le bon zoom avant le terrain.

## Ce qui change (ADR 0010, spec § 3.6)

- **Zone** : centre de l'écran (`screenToCoordinate` du centre, carte tournée comprise ; repli : centre de `visibleExtent`), reprojeté en
  EPSG:2154, puis carré de 30 000 m de côté (± 15 000 m). Plus de refus « zone trop grande » : `TEXTES_CACHE_ONF.zoneTropGrande` est retiré.
- **Plafond** : `objetsMax` passe de 5 000 à **15 000** (MAXFEATURES = 15 001). Contrôle de complétude inchangé.
- **Vraisemblance** : le carré doit rester dans l'emprise de la France métropolitaine. **Tranché par Pascal le 30 novembre 2026** : un carré qui
  déborde (frontière, littoral) est **ramené à l'emprise de vraisemblance** (intersection) ; refus « hors France » seulement si le centre est hors de l'emprise ou sur son bord.
- **Texte « trop d'objets »** : « zoomez » n'a plus de sens. Texte **validé par Pascal le 30 novembre 2026**, mot pour mot :
  « Trop d'objets dans cette zone (plus de 15 000 parcelles) : le cache ONF n'est pas mis à jour, l'ancien est gardé. »
- **Version** du plugin : 0.11.0.

## L'Homme

- **Agent :** `dev`, puis `relecteur`.
- **Ce qui ne lui est pas demandé :** la mission 057 (codes des forêts) ; changer la bascule, le registre ou le vidage.

## Harnais

- **Peut :** `plugin/vision-logique.mjs`, `plugin/Vision.qml`, `plugin/metadata.txt`, tests ; signale les écarts de spec et d'ADR à l'archiviste (ne les modifie pas).
- **Ne doit pas :** affaiblir un test existant (les tests de la 053 qui fixent 20 km et 5 000 sont **mis à jour** à la nouvelle décision, citée) ;
  afficher un texte non validé sans le marquer « proposé » ; toucher à `main`.
- **Tests d'abord** : calcul du carré depuis un centre (Lambert 93 et WGS84), rotation sans effet sur le carré, plafond 15 000, refus hors France.

## Terrain

- **Échantillon que Pascal vérifiera :** sur le Samsung, à n'importe quel zoom (même très zoomé), le cache couvre ± 15 km autour du centre ;
  temps de téléchargement et tenue mémoire d'un massif dense (non prouvé à ce jour : écrire « non prouvé »).

## Qui veille, qui tranche

- **Relecteur :** `relecteur`, puis Pascal. Critère d'arrêt : 3 allers-retours.
- **Qui tranche :** Pascal (texte et débord de frontière tranchés le 30 novembre 2026 ; PR).

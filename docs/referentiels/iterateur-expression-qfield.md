# Itérateur à expression et filtre de copie dans QField 4.3.7 (mission 062)

Lu dans les sources de QField v4.3.7 (11 décembre 2026). **Rien de ceci n'est prouvé sur le Samsung.**

- `LayerUtils.createFeatureIteratorFromExpression(couche, expression)` : `qflayerutils.h` l. 239 ; `qflayerutils.cpp` l. 659-667
  (`QgsFeatureRequest(QgsExpression(expression))`, contexte d'expression de la couche). Même classe `QfFeatureIterator` que
  `createFeatureIterator` (prouvé, mission 038). Usage : compter les tiges sans géométrie, `$geometry IS NULL OR is_empty($geometry)`.
- `LayerUtils.saveVectorLayerAs(couche, chemin, pilote, filtre)` : `qflayerutils.h` l. 254 ; `.cpp` l. 719-724 (`setFilterExpression`).
  L'appel à 3 arguments est prouvé ; le 4ᵉ non.
- `|geometrytype=Point` (paramètre d'URI OGR de QGIS) : non lu dans les sources de QField, non prouvé.

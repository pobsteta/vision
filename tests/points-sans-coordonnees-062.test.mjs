// SPDX-License-Identifier: GPL-3.0-or-later
// Mission 062 : à l'import d'une couche de POINTS, les points sans coordonnées valables (géométrie absente ou vide,
// ou hors de l'emprise de vraisemblance une fois en EPSG:2154) sont retirés de la copie GeoPackage ; l'agent lit combien.
// Couche tout entière hors de France : refusée (MESSAGE_INCOHERENT). Lignes, polygones, GeoTIFF : inchangés.
//
// QField est SIMULÉ. Ces tests ne prouvent PAS que le 4e argument de LayerUtils.saveVectorLayerAs filtre vraiment
// (lu dans qflayerutils.cpp l. 719-724, jamais essayé sur le Samsung), ni que l'expression QGIS est évaluée comme ici.
// Coordonnées : x = Est, y = Nord en EPSG:2154 (mètres) ; lon puis lat en EPSG:4326 (degrés).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ecrireZip } from './recette/essai/zip-ecrire.mjs';
import * as L from '../plugin/vision-logique.mjs';
import * as C from '../plugin/vision-controles.mjs';

const ID = 'd98bf4b8-0fac-4dac-85cf-58e6701aceeb';
const PROJET = '/storage/emulated/0/Android/data/ch.opengis.qfield/files/Imported Projects/Serre';
const COPIES = `${PROJET}/vision-imports`;
const zipDe = (...noms) => ecrireZip(noms.map((nom) => ({ nom: Buffer.from(nom, 'utf8'), donnees: Buffer.from('x'), stocke: true, utf8: true })));

// Points de test. Géométries : { x, y } ; null (« geometry »: null) ; { vide: true } (« coordinates »: []).
const BON = { x: 600000, y: 6500000 };
const ZERO = { x: 0, y: 0 };
const NEGATIF = { x: -5, y: -5 };
const SANS = null;
const VIDE = { vide: true };

// « Reprojection » de test vers EPSG:2154 : l'identité pour 2154 ; pour 4326, une approximation GROSSIÈRE (centrée sur
// 2,5 ° E, 46,5 ° N), seulement pour que (0 ; 0) et les latitudes négatives sortent du rectangle et que la Bretagne y reste.
function versLambert(x, y, authid) {
  if (authid === 'EPSG:2154') return { x, y };
  return { x: 600000 + (x - 2.5) * 75000, y: 6600000 + (y - 46.5) * 111000 };
}

// Évalue l'expression de filtre telle que la construit le plugin : on lit les bornes dans son texte (elles viennent de
// EMPRISE_VRAISEMBLANCE) et l'authid de transform(), puis on applique la règle de la fiche. Ce n'est PAS le moteur de QGIS.
function evaluer(expression, geom) {
  if (geom === null || geom.vide === true) return false;
  const authid = /transform\(\$geometry, '([^']+)', 'EPSG:2154'\)/.exec(expression)[1];
  const b = (nom, op) => Number(new RegExp(nom + '\\(@g\\) ' + op + ' (-?\\d+(?:\\.\\d+)?)').exec(expression)[1]);
  const p = versLambert(geom.x, geom.y, authid);
  return p.x >= b('x_min', '>=') && p.x <= b('x_max', '<=') && p.y >= b('y_min', '>=') && p.y <= b('y_max', '<=');
}

function coucheDe(authid, geoms, geometrie = 'point') {
  return { isValid: true, authid, geoms, geometrie };
}

// Le monde simulé : la couche du zip (par nom), le « disque » (copies et .qml), le journal des appels.
function monde(sources, { sansService = [] } = {}) {
  const journal = [];
  const disque = new Map();
  const reecritures = [];
  const effaces = [];
  const stock = {};
  const ctx = {
    visionId: ID, dossierProjet: PROJET, nomZip: 'x.zip',
    octets: zipDe(...Object.keys(sources).map((n) => n + '.geojson')),
    reglages: { value: (k, d) => (k in stock ? stock[k] : d), setValue: (k, v) => { stock[k] = v; } },
    maintenant: () => new Date('2026-12-11T10:00:00Z'),
    ouvrirCouche: (source, nom) => {
      journal.push('ouvrir ' + source);
      // Vue « Point » d'une couche mêlée (paramètre d'URI OGR |geometrytype=Point) : couche fournie par la source, ou invalide.
      if (source.endsWith('|geometrytype=Point')) return sources[nom].vue || { isValid: false };
      if (source.startsWith('/vsizip/')) return sources[nom];
      const chemin = source.split('|')[0];
      return disque.get(chemin) || { isValid: false };
    },
    infosCouche: (l) => ({ geometrie: l.geometrie, champs: [] }),
    decrireCouche: (l) => {
      const vues = l.geoms.filter((g) => g !== null && g.vide !== true);
      const xs = vues.map((g) => g.x); const ys = vues.map((g) => g.y);
      return {
        lisible: true,
        systeme: { valide: true, epsg: Number(l.authid.split(':')[1]), authid: l.authid, crs: { authid: l.authid } },
        nbEntites: Math.min(1, l.geoms.length),
        emprise: vues.length === 0 ? { xmin: 0, ymin: 0, xmax: 0, ymax: 0 }
          : { xmin: Math.min(...xs), ymin: Math.min(...ys), xmax: Math.max(...xs), ymax: Math.max(...ys) },
      };
    },
    controlerCouche: (d) => {
      journal.push('controler ' + d.nom);
      return C.controlerAvecDetail(d, {
        reprojeter: (emprise, epsg, crs, authid) => C.reprojeterEmprise(emprise, epsg, (x, y) => versLambert(x, y, authid), crs),
      });
    },
    nombreEntites: (l) => l.geoms.length,
    // Mission 062 (aller-retour 2) : entités sans géométrie ou à géométrie vide, toutes comptées (-1 si illisible).
    compterSansGeometrie: (l) => { journal.push('sansgeometrie'); return l.geoms.filter((g) => g === null || g.vide === true).length; },
    filtrePoints: (authid) => C.expressionPointsValables(authid),
    reecrireCouche: (l, cible, filtre) => {
      journal.push('reecrire ' + cible);
      reecritures.push({ cible, filtre, couche: l });
      const gardees = typeof filtre === 'string' ? l.geoms.filter((g) => evaluer(filtre, g)) : l.geoms.slice();
      disque.set(cible, { isValid: true, authid: l.authid, geoms: gardees, geometrie: l.geometrie });
      return cible;
    },
    ecrireFichier: (chemin) => { disque.set(chemin, 'texte'); return true; },
    existe: (chemin) => disque.has(chemin),
    effacerFichier: (chemin) => { effaces.push(chemin); disque.delete(chemin); return true; },
    ajouterALaCarte: (c, nom, source) => { journal.push('ajouter ' + nom); },
  };
  for (const s of sansService) delete ctx[s];
  return { ctx, journal, disque, reecritures, effaces };
}

const AVERT = (nom, n) => `${nom}.geojson : ${n} point(s) sans coordonnées valables retiré(s)`;

test('EPSG:2154 : (0 ; 0), (-5 ; -5), sans géométrie et coordonnées vides sont retirés de la copie ; les bons restent ; avertissement avec le nombre', () => {
  const w = monde({ p: coucheDe('EPSG:2154', [BON, ZERO, { x: 700000, y: 6600000 }, NEGATIF, SANS, VIDE, BON]) });
  const r = L.importerZip(w.ctx);
  assert.deepEqual(r.chargees.map((c) => c.couche), ['p']);
  assert.deepEqual(r.refusees, []);
  assert.equal(w.disque.get(`${COPIES}/x/p.gpkg`).geoms.length, 3, 'les 3 bons points restent dans la copie');
  assert.deepEqual(r.avertissements, [AVERT('p', 4)]);
  assert.ok(r.message.split('\n').includes(AVERT('p', 4)), r.message);
  assert.deepEqual(L.lireRegistre(w.ctx.reglages, ID).map((e) => e.couche), ['p']);
  assert.ok(w.journal.includes('ajouter p'));
});

test('la copie est filtrée par une expression en 4e argument : authid de la couche, bornes de EMPRISE_VRAISEMBLANCE', () => {
  const w = monde({ p: coucheDe('EPSG:2154', [BON, ZERO]) });
  L.importerZip(w.ctx);
  assert.equal(w.reecritures.length, 1);
  const f = w.reecritures[0].filtre;
  assert.equal(typeof f, 'string');
  const R = C.EMPRISE_VRAISEMBLANCE;
  assert.ok(f.includes("transform($geometry, 'EPSG:2154', 'EPSG:2154')"), f);
  for (const v of [R.xmin, R.xmax, R.ymin, R.ymax]) assert.ok(f.includes(String(v)), `${v} dans ${f}`);
  assert.ok(f.includes('is_empty'), f);
  assert.ok(f.includes('IS NOT NULL'), f);
  assert.ok(!/@layer|@project|@qgis/.test(f), 'aucune variable de contexte de couche');
});

test('WGS84 : un point à longitude NÉGATIVE en Bretagne reste ; (0 ; 0) et une latitude négative sont retirés', () => {
  const bretagne = { x: -3.0, y: 48.0 };
  const w = monde({ p: coucheDe('EPSG:4326', [bretagne, { x: 0, y: 0 }, { x: 2.3, y: -10 }, { x: 2.3, y: 48.8 }]) });
  const r = L.importerZip(w.ctx);
  const copie = w.disque.get(`${COPIES}/x/p.gpkg`);
  assert.deepEqual(copie.geoms, [bretagne, { x: 2.3, y: 48.8 }]);
  assert.deepEqual(r.avertissements, [AVERT('p', 2)]);
  assert.ok(w.reecritures[0].filtre.includes("transform($geometry, 'EPSG:4326', 'EPSG:2154')"));
});

test('couche entièrement à (0 ; 0) : refusée avec le message existant, rien à la carte ni au registre, copie effacée', () => {
  const w = monde({ p: coucheDe('EPSG:2154', [ZERO, ZERO, ZERO]) });
  const r = L.importerZip(w.ctx);
  assert.deepEqual(r.chargees, []);
  assert.equal(r.refusees.length, 1);
  assert.equal(r.refusees[0].message.split('\n')[0], `p.geojson : ${C.MESSAGE_INCOHERENT}`);
  assert.ok(!w.journal.some((j) => j.startsWith('ajouter')));
  assert.deepEqual(L.lireRegistre(w.ctx.reglages, ID), []);
  assert.deepEqual(r.avertissements, []);
  assert.ok(!w.disque.has(`${COPIES}/x/p.gpkg`), 'la copie refusée est effacée');
  assert.ok(!w.disque.has(`${COPIES}/x/p.qml`));
  assert.ok(w.effaces.includes(`${COPIES}/x/p.gpkg`));
});

test('couche de points propre : jamais le 4e argument (copie sans filtre), un seul contrôle, sur la couche du zip', () => {
  const w = monde({ p: coucheDe('EPSG:2154', [BON, { x: 700000, y: 6600000 }]) });
  const r = L.importerZip(w.ctx);
  assert.equal(w.reecritures.length, 1);
  assert.equal(w.reecritures[0].filtre, undefined);
  assert.equal(w.journal.filter((j) => j.startsWith('controler')).length, 1);
  assert.deepEqual(r.chargees.map((c) => c.couche), ['p']);
});

test('couche propre : aucun avertissement, tous les points gardés', () => {
  const w = monde({ p: coucheDe('EPSG:2154', [BON, { x: 700000, y: 6600000 }]) });
  const r = L.importerZip(w.ctx);
  assert.deepEqual(r.chargees.map((c) => c.couche), ['p']);
  assert.deepEqual(r.avertissements, []);
  assert.ok(!/retiré/.test(r.message), r.message);
  assert.equal(w.disque.get(`${COPIES}/x/p.gpkg`).geoms.length, 2);
});

test('couche de points vide : « couche vide » une seule fois, chargée comme avant', () => {
  const w = monde({ p: coucheDe('EPSG:2154', []) });
  const r = L.importerZip(w.ctx);
  assert.deepEqual(r.chargees.map((c) => c.couche), ['p']);
  assert.deepEqual(r.avertissements, ['p.geojson : couche vide']);
});

test('points hors de France mais bons voisins : la couche mal déclarée (système faux) n\'est pas « réparée » : tous hors rectangle = refus', () => {
  // Axes inversés en 2154 : tous les points sont hors du rectangle.
  const w = monde({ p: coucheDe('EPSG:2154', [{ x: 6500000, y: 600000 }, { x: 6600000, y: 700000 }]) });
  const r = L.importerZip(w.ctx);
  assert.deepEqual(r.chargees, []);
  assert.equal(r.refusees[0].message.split('\n')[0], `p.geojson : ${C.MESSAGE_INCOHERENT}`);
});

test('lignes et polygones : inchangés (copie sans filtre, contrôle 5 sur la couche du zip)', () => {
  for (const geometrie of ['ligne', 'polygone']) {
    const bon = monde({ p: coucheDe('EPSG:2154', [BON, BON], geometrie) });
    const r = L.importerZip(bon.ctx);
    assert.deepEqual(r.chargees.map((c) => c.couche), ['p'], geometrie);
    assert.equal(bon.reecritures[0].filtre, undefined, geometrie);
    assert.equal(bon.journal.filter((j) => j.startsWith('controler')).length, 1, geometrie);
    const mauvais = monde({ p: coucheDe('EPSG:2154', [BON, ZERO], geometrie) });
    const r2 = L.importerZip(mauvais.ctx);
    assert.deepEqual(r2.chargees, [], geometrie);
    assert.equal(r2.refusees[0].message.split('\n')[0], `p.geojson : ${C.MESSAGE_INCOHERENT}`, geometrie);
    assert.deepEqual(mauvais.reecritures, [], geometrie + ' : refusée avant toute réécriture');
  }
});

test('services nouveaux absents (filtrePoints, nombreEntites) ou authid inutilisable : comportement d\'avant (contrôle 5 sur la source)', () => {
  for (const manquant of ['filtrePoints', 'nombreEntites']) {
    const w = monde({ p: coucheDe('EPSG:2154', [BON, ZERO]) }, { sansService: [manquant] });
    const r = L.importerZip(w.ctx);
    assert.deepEqual(r.chargees, [], manquant);
    assert.equal(r.refusees[0].message.split('\n')[0], `p.geojson : ${C.MESSAGE_INCOHERENT}`, manquant);
  }
  const w = monde({ p: coucheDe('EPSG:2154', [BON, ZERO]) });
  w.ctx.filtrePoints = () => null;
  assert.deepEqual(L.importerZip(w.ctx).chargees, []);
});

test('copie illisible après filtrage (nombre de la copie introuvable) : refus, jamais « aucun point retiré »', () => {
  const w = monde({ p: coucheDe('EPSG:2154', [BON, ZERO]) });
  const compte = w.ctx.nombreEntites;
  w.ctx.nombreEntites = (l) => (l.geometrie === 'point' && l.geoms.length === 1 ? -1 : compte(l));
  const r = L.importerZip(w.ctx);
  assert.deepEqual(r.chargees, []);
  assert.match(r.refusees[0].message, /^p\.geojson : /);
  assert.ok(!w.disque.has(`${COPIES}/x/p.gpkg`));
});

test('un zip : la couche de points filtrée et un voisin de polygones, chacun à sa règle', () => {
  const w = monde({ p: coucheDe('EPSG:2154', [BON, ZERO]), q: coucheDe('EPSG:2154', [BON], 'polygone') });
  const r = L.importerZip(w.ctx);
  assert.deepEqual(r.chargees.map((c) => c.couche), ['p', 'q']);
  assert.deepEqual(r.avertissements, [AVERT('p', 1)]);
});

// ---------------------------------------------------------------- vision-controles.mjs
test('expressionPointsValables : authid sain requis (jamais d\'injection dans l\'expression), sinon null', () => {
  assert.equal(typeof C.expressionPointsValables('EPSG:4326'), 'string');
  assert.equal(typeof C.expressionPointsValables(' EPSG:2154 '), 'string');
  for (const mauvais of ['', '  ', undefined, null, 42, "EPSG:4326'), 1=1 --", 'EPSG:', 'EPSG:43 26', "x'y"]) {
    assert.equal(C.expressionPointsValables(mauvais), null, String(mauvais));
  }
});

test('contrôle 5 : sansVraisemblance saute seulement le 5 ; 1 à 4 restent ; aucun point valable sur des points lus = refus 5', () => {
  const base = { nom: 'p.geojson', format: 'geojson', fichiers: ['p.geojson'], lisible: true, systeme: { valide: true, epsg: 2154, authid: 'EPSG:2154' }, nbEntites: 1, emprise: { xmin: 0, ymin: 0, xmax: 0, ymax: 0 } };
  const nul = { reprojeter: (e) => e };
  assert.equal(C.controlerCouche(base, nul).charge, false, 'sans la marque : refusée comme avant');
  assert.equal(C.controlerCouche({ ...base, sansVraisemblance: true }, nul).charge, true);
  assert.equal(C.controlerCouche({ ...base, sansVraisemblance: true, lisible: false }, nul).controle, 2);
  assert.equal(C.controlerCouche({ ...base, sansVraisemblance: true, systeme: { valide: false, epsg: 0 } }, nul).controle, 3);
  const aucun = C.controlerCouche({ ...base, nbEntites: 0, nbSource: 3 }, nul);
  assert.equal(aucun.charge, false);
  assert.equal(aucun.controle, 5);
  assert.equal(aucun.message, `p.geojson : ${C.MESSAGE_INCOHERENT}`);
  const vide = C.controlerCouche({ ...base, nbEntites: 0, nbSource: 0 }, nul);
  assert.equal(vide.charge, true);
  assert.deepEqual(vide.avertissements, ['p.geojson : couche vide']);
});

test('compterEntites : plafond facultatif (1 par défaut, inchangé) ; Infinity compte tout', () => {
  const it = (n) => () => { let i = 0; return { hasNext: () => i < n, next: () => { i++; }, close: () => {} }; };
  assert.deepEqual(L.compterEntites({}, it(5)), { lisible: true, nbEntites: 1 });
  assert.deepEqual(L.compterEntites({}, it(5), Infinity), { lisible: true, nbEntites: 5 });
  assert.deepEqual(L.compterEntites({}, it(0), Infinity), { lisible: true, nbEntites: 0 });
});

// ---------------------------------------------------------------- Vision.qml et version
test('Vision.qml : passe le filtre en 4e argument de saveVectorLayerAs (3 arguments sans filtre) et branche les deux services', () => {
  const qml = readFileSync(new URL('../plugin/Vision.qml', import.meta.url), 'utf8');
  assert.match(qml, /LayerUtils\.saveVectorLayerAs\(couche, cible, "GPKG", filtre\)/);
  assert.match(qml, /LayerUtils\.saveVectorLayerAs\(couche, cible, "GPKG"\)/);
  assert.match(qml, /filtrePoints: function \(authid\) \{ return Controles\.expressionPointsValables\(authid\); \}/);
  assert.match(qml, /nombreEntites: nombreEntites/);
  assert.match(qml, /Logique\.compterEntites\(couche, function \(l\) \{ return LayerUtils\.createFeatureIterator\(l\); \}, Infinity\)/);
});

test('version du plugin : 0.15.0 (constante, metadata.txt)', () => {
  assert.equal(L.VERSION, '0.15.0');
  assert.match(readFileSync(new URL('../plugin/metadata.txt', import.meta.url), 'utf8'), /^version=0\.15\.0$/m);
});

// ---------------------------------------------------------------- couche mêlée : « Tiges seules » (décision de Pascal, 11 décembre 2026)
// Fabriquée de la même forme que les zips de l'issue n° 84 (GeoJSON WGS84 sans crs, points + 2 polygones, une tige à [-1, -1]) ;
// aucune donnée réelle. Franche-Comté vers 5,9 ; 47,26.
const POLY = (x, y) => ({ x, y, poly: true });
const TIGES = [{ x: 5.9, y: 47.26 }, { x: 5.91, y: 47.27 }, { x: 5.92, y: 47.25 }];
// `nulles` : tiges sans géométrie dans la couche du zip ; `nullesDansVue` : OGR les laisse-t-il dans la vue Point (inconnu : les deux cas).
function melee(tiges, polygones = [POLY(5.9, 47.26), POLY(5.95, 47.3)], vue = true, nulles = [], nullesDansVue = false) {
  const l = coucheDe('EPSG:4326', tiges.concat(nulles, polygones), null);
  if (vue) l.vue = coucheDe('EPSG:4326', nullesDansVue ? tiges.concat(nulles) : tiges, 'point');
  return l;
}
const ECARTES = (nom, n) => `${nom}.geojson : ${n} objet(s) autre(s) que des points écarté(s), seules les tiges sont importées`;

test('couche mêlée (type inconnu) : rouverte avec |geometrytype=Point ; la tige à [-1 ; -1] est retirée, les 2 polygones écartés, une couche chargée', () => {
  const w = monde({ p: melee(TIGES.concat([{ x: -1, y: -1 }])) });
  const r = L.importerZip(w.ctx);
  assert.deepEqual(r.chargees.map((c) => c.couche), ['p']);
  assert.deepEqual(r.refusees, []);
  assert.ok(w.journal.includes(`ouvrir /vsizip/${COPIES}/x.zip/p.geojson|geometrytype=Point`), w.journal.join('\n'));
  assert.deepEqual(r.avertissements, [AVERT('p', 1), ECARTES('p', 2)]);
  assert.deepEqual(w.disque.get(`${COPIES}/x/p.gpkg`).geoms, TIGES);
  assert.ok(w.reecritures[0].couche.geometrie === 'point', 'la copie est faite depuis la vue Point');
  assert.ok(w.reecritures[0].filtre.includes("transform($geometry, 'EPSG:4326', 'EPSG:2154')"));
  assert.ok(r.message.split('\n').includes(ECARTES('p', 2)), r.message);
});

test('couche mêlée dont les tiges sont toutes bonnes : copie sans filtre, seule la ligne des objets écartés', () => {
  const w = monde({ p: melee(TIGES) });
  const r = L.importerZip(w.ctx);
  assert.deepEqual(r.chargees.map((c) => c.couche), ['p']);
  assert.equal(w.reecritures[0].filtre, undefined);
  assert.deepEqual(r.avertissements, [ECARTES('p', 2)]);
});

test('couche mêlée sans aucun point (vue vide), vue illisible ou service de comptage absent : ancien chemin, couche du zip copiée, aucune ligne d\'écart', () => {
  const sans = monde({ p: melee([], [POLY(5.9, 47.26)]) });
  const r1 = L.importerZip(sans.ctx);
  assert.equal(sans.reecritures[0].couche.geometrie, null, 'copie faite depuis la couche du zip');
  assert.deepEqual(r1.avertissements, []);
  const illisible = monde({ p: melee(TIGES, undefined, false) });
  const r2 = L.importerZip(illisible.ctx);
  assert.equal(illisible.reecritures[0].couche.geometrie, null);
  assert.deepEqual(r2.avertissements, []);
  const mute = monde({ p: melee(TIGES) }, { sansService: ['nombreEntites'] });
  L.importerZip(mute.ctx);
  assert.equal(mute.reecritures[0].couche.geometrie, null);
  assert.ok(!mute.journal.some((j) => j.endsWith('|geometrytype=Point')));
});

test('couche mêlée dont toutes les tiges sont à (0 ; 0) : refusée avec le message existant, copie effacée', () => {
  const w = monde({ p: melee([{ x: 0, y: 0 }, { x: 0, y: 0 }]) });
  const r = L.importerZip(w.ctx);
  assert.deepEqual(r.chargees, []);
  assert.equal(r.refusees[0].message.split('\n')[0], `p.geojson : ${C.MESSAGE_INCOHERENT}`);
  assert.ok(!w.disque.has(`${COPIES}/x/p.gpkg`));
});

test('lignes et polygones typés : jamais rouverts en vue Point', () => {
  for (const geometrie of ['ligne', 'polygone']) {
    const w = monde({ p: coucheDe('EPSG:2154', [BON], geometrie) });
    L.importerZip(w.ctx);
    assert.ok(!w.journal.some((j) => j.endsWith('|geometrytype=Point')), geometrie);
  }
});

test('GeoPackage mêlé : le paramètre est ajouté après |layername=', () => {
  const w = monde({ T: melee(TIGES) });
  w.ctx.octets = zipDe('d/S.gpkg');
  w.ctx.tablesGpkg = (src, entree) => ({ 'd/S.gpkg': ['T'] })[entree];
  L.importerZip(w.ctx);
  assert.ok(w.journal.some((j) => j === `ouvrir /vsizip/${COPIES}/x.zip/d/S.gpkg|layername=T|geometrytype=Point`), w.journal.join('\n'));
});

// ---------------------------------------------------------------- aller-retour 2 : tiges sans géométrie retirées même si le reste est propre
test('couche de points propre sauf UNE tige sans géométrie : filtre déclenché, tige retirée, « 1 point(s) … retiré(s) »', () => {
  const w = monde({ p: coucheDe('EPSG:2154', [BON, SANS, { x: 700000, y: 6600000 }]) });
  const r = L.importerZip(w.ctx);
  assert.deepEqual(r.chargees.map((c) => c.couche), ['p']);
  assert.equal(typeof w.reecritures[0].filtre, 'string');
  assert.equal(w.disque.get(`${COPIES}/x/p.gpkg`).geoms.length, 2);
  assert.deepEqual(r.avertissements, [AVERT('p', 1)]);
});

test('idem pour une tige à « coordinates »: [] (géométrie vide)', () => {
  const w = monde({ p: coucheDe('EPSG:2154', [BON, VIDE]) });
  const r = L.importerZip(w.ctx);
  assert.equal(typeof w.reecritures[0].filtre, 'string');
  assert.deepEqual(r.avertissements, [AVERT('p', 1)]);
});

test('un seul contrôle par couche (la ligne de diagnostic n\'est pas écrite deux fois), que le filtre vienne du n° 5 ou des tiges sans géométrie', () => {
  for (const geoms of [[BON, ZERO], [BON, SANS]]) {
    const w = monde({ p: coucheDe('EPSG:2154', geoms) });
    L.importerZip(w.ctx);
    // contrôle de la couche du zip + contrôle de la copie : deux « controler » au plus, jamais trois
    assert.ok(w.journal.filter((j) => j === 'controler p.geojson').length <= 2, w.journal.join('\n'));
  }
  const w = monde({ p: coucheDe('EPSG:2154', [BON, ZERO]) });
  let sansFiltre = 0;
  const c = w.ctx.controlerCouche;
  w.ctx.controlerCouche = (d) => { if (d.format !== 'gpkg') sansFiltre++; return c(d); };
  L.importerZip(w.ctx);
  assert.equal(sansFiltre, 1, 'la couche du zip n\'est contrôlée qu\'une fois');
});

test('service compterSansGeometrie absent : une tige sans géométrie seule ne déclenche rien (comportement de l\'aller-retour 1)', () => {
  const w = monde({ p: coucheDe('EPSG:2154', [BON, SANS]) }, { sansService: ['compterSansGeometrie'] });
  const r = L.importerZip(w.ctx);
  assert.equal(w.reecritures[0].filtre, undefined);
  assert.deepEqual(r.avertissements, []);
});

test('couche mêlée : une tige sans géométrie laissée dans la vue Point déclenche le filtre ; comptée parmi les retirées, pas parmi les écartés', () => {
  const w = monde({ p: melee(TIGES, undefined, true, [SANS], true) });
  const r = L.importerZip(w.ctx);
  assert.equal(typeof w.reecritures[0].filtre, 'string');
  assert.deepEqual(w.disque.get(`${COPIES}/x/p.gpkg`).geoms, TIGES);
  assert.deepEqual(r.avertissements, [AVERT('p', 1), ECARTES('p', 2)]);
});

test('couche mêlée : une tige sans géométrie exclue de la vue Point par OGR est comptée parmi les retirées, pas parmi les écartés, sans filtre', () => {
  const w = monde({ p: melee(TIGES, undefined, true, [SANS, VIDE], false) });
  const r = L.importerZip(w.ctx);
  assert.equal(w.reecritures[0].filtre, undefined);
  assert.deepEqual(r.avertissements, [AVERT('p', 2), ECARTES('p', 2)]);
});

test('Vision.qml : compterSansGeometrie par createFeatureIteratorFromExpression (non prouvé sur le Samsung), expression exportée par vision-controles', () => {
  const qml = readFileSync(new URL('../plugin/Vision.qml', import.meta.url), 'utf8');
  assert.match(qml, /compterSansGeometrie: compterSansGeometrie/);
  assert.match(qml, /LayerUtils\.createFeatureIteratorFromExpression\(l, Controles\.EXPRESSION_SANS_GEOMETRIE\)/);
  assert.equal(C.EXPRESSION_SANS_GEOMETRIE, '$geometry IS NULL OR is_empty($geometry)');
});

test('compterSansGeometrie qui lève, ou rend -1, sur une couche propre : chargée, aucun « retiré », copie sans 4e argument', () => {
  const pannes = { 'qui lève': () => { throw new Error('itérateur'); }, 'qui rend -1': () => -1 };
  for (const [quoi, panne] of Object.entries(pannes)) {
    const w = monde({ p: coucheDe('EPSG:2154', [BON, { x: 700000, y: 6600000 }]) });
    w.ctx.compterSansGeometrie = panne;
    const r = L.importerZip(w.ctx);
    assert.deepEqual(r.chargees.map((c) => c.couche), ['p'], quoi);
    assert.ok(!/retiré/.test(r.message), quoi + ' : ' + r.message);
    assert.deepEqual(r.avertissements, [], quoi);
    assert.equal(w.reecritures.length, 1, quoi);
    assert.equal(w.reecritures[0].filtre, undefined, quoi);
  }
});

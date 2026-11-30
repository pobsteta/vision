// Mission 056 : cache ONF, un carré de 30 km de côté centré sur le centre de la carte, quel que soit le zoom.
// Décision de Pascal, 30 novembre 2026 (carré de 30 km, 15 000 objets par couche, plus de refus « zone trop grande »).
// Coordonnées : EPSG:2154 (Lambert 93), x est puis y nord, en mètres ; WGS84 en lon/lat (ordre explicite, pyproj always_xy).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import * as L from '../plugin/vision-logique.mjs';
import { EMPRISE_VRAISEMBLANCE } from '../plugin/vision-controles.mjs';

const lire = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const pyproj = spawnSync('python3', ['-I', '-c', 'import pyproj'], { encoding: 'utf8' }).status === 0;

// Point de la Serre (massif de référence) : lon/lat WGS84 et x/y Lambert 93 (mêmes valeurs que tests/cache-onf-053).
const SERRE = { lon: 5.585, lat: 47.185, x: 895717, y: 6679283 };

test('constantes : côté fixe de 30 000 m, plafond de 15 000 objets par couche, MAXFEATURES = 15 001', () => {
  assert.equal(L.CACHE_ONF.cote, 30000);
  assert.equal(L.CACHE_ONF.objetsMax, 15000);
  assert.ok(L.CACHE_ONF.coteMax === undefined);
  assert.ok(L.TEXTES_CACHE_ONF.zoneTropGrande === undefined);
  assert.match(L.cacheUrlGetFeature('FOR_PUBL_FR', { xmin: 0, ymin: 0, xmax: 1, ymax: 1 }), /&MAXFEATURES=15001$/);
});

test('carré : 30 km de côté (± 15 000 m) autour du centre en Lambert 93, x est puis y nord', () => {
  const c = L.cacheCarreAutourDuCentre({ x: SERRE.x, y: SERRE.y });
  assert.deepEqual(c, { xmin: SERRE.x - 15000, ymin: SERRE.y - 15000, xmax: SERRE.x + 15000, ymax: SERRE.y + 15000 });
  assert.equal(c.xmax - c.xmin, 30000);
  assert.equal(c.ymax - c.ymin, 30000);
});

test('carré : centre illisible (absent, non fini) : null', () => {
  for (const c of [null, undefined, {}, { x: NaN, y: 1 }, { x: 1, y: Infinity }, { x: 'a', y: 1 }, { x: 1 }]) {
    assert.equal(L.cacheCarreAutourDuCentre(c), null, JSON.stringify(c));
  }
});

test('carré : le même quel que soit le zoom et la rotation (seul le centre compte)', () => {
  // Une carte très zoomée (200 m) ou très dézoomée (80 km), tournée ou non, a le même centre : le carré ne dépend que de lui.
  const centre = (largeur, angle) => {
    const a = (angle * Math.PI) / 180;
    const coins = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([dx, dy]) => ({
      x: SERRE.x + (largeur / 2) * (dx * Math.cos(a) - dy * Math.sin(a)),
      y: SERRE.y + (largeur / 2) * (dx * Math.sin(a) + dy * Math.cos(a)) }));
    const e = L.cacheEmpriseDesPoints(coins);
    return { x: (e.xmin + e.xmax) / 2, y: (e.ymin + e.ymax) / 2 };
  };
  const ref = L.cacheCarreAutourDuCentre({ x: SERRE.x, y: SERRE.y });
  for (const [largeur, angle] of [[200, 0], [200, 37], [80000, 0], [80000, 123]]) {
    const c = L.cacheCarreAutourDuCentre(centre(largeur, angle));
    for (const k of ['xmin', 'ymin', 'xmax', 'ymax']) assert.ok(Math.abs(c[k] - ref[k]) < 1e-6, `${largeur} m, ${angle}° : ${k}`);
  }
});

test('point du terrain : centre en WGS84 (lon/lat) reprojeté par pyproj en Lambert 93, puis carré de 30 km centré au bon endroit', { skip: !pyproj && 'pyproj absent' }, () => {
  const script = `from pyproj import Transformer\nt = Transformer.from_crs('EPSG:4326', 'EPSG:2154', always_xy=True)\nx, y = t.transform(${SERRE.lon}, ${SERRE.lat})\nprint(f'{x:.3f} {y:.3f}')`;
  const r = spawnSync('python3', ['-I', '-c', script], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const [x, y] = r.stdout.trim().split(' ').map(Number);
  const c = L.cacheCarreAutourDuCentre({ x, y });
  assert.ok(Math.abs((c.xmin + c.xmax) / 2 - SERRE.x) <= 1 && Math.abs((c.ymin + c.ymax) / 2 - SERRE.y) <= 1, JSON.stringify(c));
  assert.equal(L.cacheJugerEmprise(c, EMPRISE_VRAISEMBLANCE).ok, true);
});

test('vraisemblance : carré entièrement en France, inchangé ; centre hors de France, refusé', () => {
  const r = L.cacheJugerEmprise(L.cacheCarreAutourDuCentre({ x: SERRE.x, y: SERRE.y }), EMPRISE_VRAISEMBLANCE);
  assert.equal(r.ok, true);
  assert.equal(r.emprise.xmax - r.emprise.xmin, 30000);
  // Centre à Madrid (Lambert 93 approximatif) : hors de France.
  const hors = L.cacheJugerEmprise(L.cacheCarreAutourDuCentre({ x: 300000, y: 4500000 }), EMPRISE_VRAISEMBLANCE);
  assert.equal(hors.refus, 'hors-france');
  assert.equal(hors.message, L.TEXTES_CACHE_ONF.horsFrance);
  assert.equal(L.cacheJugerEmprise(L.cacheCarreAutourDuCentre(null), EMPRISE_VRAISEMBLANCE).refus, 'illisible');
});

// Pascal, 30 novembre 2026 : un carré qui déborde de la France est RÉDUIT à l'emprise de vraisemblance (intersection), pas refusé.
// Règle : refus « hors France » seulement si le centre est hors de l'emprise (ou sur son bord, intersection dégénérée).
test('débord (Pascal, 30 novembre 2026) : le carré est ramené à l\'emprise de vraisemblance ; c\'est l\'emprise réduite qui sort', () => {
  const v = EMPRISE_VRAISEMBLANCE;
  const milieu = (v.xmin + v.xmax) / 2;
  // Centre à 10 km du bord nord : le carré va de ymax - 25 000 à ymax (au lieu de ymax + 5 000).
  const nord = L.cacheJugerEmprise(L.cacheCarreAutourDuCentre({ x: milieu, y: v.ymax - 10000 }), v);
  assert.equal(nord.ok, true);
  assert.deepEqual(nord.emprise, { xmin: milieu - 15000, ymin: v.ymax - 25000, xmax: milieu + 15000, ymax: v.ymax });
  // Coin sud-ouest : réduit des deux côtés.
  const coin = L.cacheJugerEmprise(L.cacheCarreAutourDuCentre({ x: v.xmin + 5000, y: v.ymin + 2000 }), v);
  assert.equal(coin.ok, true);
  assert.deepEqual(coin.emprise, { xmin: v.xmin, ymin: v.ymin, xmax: v.xmin + 20000, ymax: v.ymin + 17000 });
  // Jamais plus grande que 30 km, toujours contenue dans l'emprise de vraisemblance.
  for (const e of [nord.emprise, coin.emprise]) {
    assert.ok(e.xmax - e.xmin <= 30000 && e.ymax - e.ymin <= 30000);
    assert.ok(e.xmin >= v.xmin && e.xmax <= v.xmax && e.ymin >= v.ymin && e.ymax <= v.ymax);
  }
  // Le BBOX envoyé est celui de l'emprise réduite.
  assert.match(L.cacheUrlGetFeature('FOR_PUBL_FR', nord.emprise), new RegExp(`BBOX=${Math.floor(milieu - 15000)},${v.ymax - 25000},${Math.ceil(milieu + 15000)},${v.ymax}&`));
  // Centre juste hors de l'emprise, ou exactement sur son bord (intersection plate) : refusé.
  for (const c of [{ x: milieu, y: v.ymax + 1 }, { x: v.xmin - 1, y: 6500000 }, { x: milieu, y: v.ymax }]) {
    assert.equal(L.cacheJugerEmprise(L.cacheCarreAutourDuCentre(c), v).refus, 'hors-france', JSON.stringify(c));
  }
});

test('débord : l\'emprise réduite est celle enregistrée au registre (cachePreparer)', () => {
  const v = EMPRISE_VRAISEMBLANCE;
  const milieu = (v.xmin + v.xmax) / 2;
  const p = L.cachePreparer({ visionId: '11111111-2222-4333-8444-555555555555', dossierProjet: '/storage/emulated/0/Android/data/ch.opengis.qfield/files/projet',
    emprise: L.cacheCarreAutourDuCentre({ x: milieu, y: v.ymax - 10000 }), vraisemblance: v, maintenant: () => new Date(Date.UTC(2026, 10, 30)) });
  assert.equal(p.ok, true, p.message);
  assert.equal(p.emprise.ymax, v.ymax);
  assert.equal(p.emprise.ymin, v.ymax - 25000);
});

test('texte « trop d\'objets » : validé par Pascal le 30 novembre 2026, la couche en cause est nommée, plus de marqueur « proposé »', () => {
  assert.equal(L.messageTropDObjets('PARC_PUBL_FR'),
    "Trop d'objets dans cette zone (plus de 15 000 parcelles) : le cache ONF n'est pas mis à jour, l'ancien est gardé.");
  assert.ok(!/zoom/i.test(L.messageTropDObjets('FOR_PUBL_FR')));
  assert.ok(!/PROPOSÉ|À VALIDER/.test(lire('plugin/vision-logique.mjs')), 'marqueur proposé retiré');
  assert.ok(lire('plugin/vision-logique.mjs').includes('validé par Pascal le 30 novembre 2026'));
});

test('15 000 objets acceptés, 15 001 refusés (nombre d\'objets d\'une réponse)', () => {
  const membre = '<gml:featureMember><ms:PRS_FR><ms:llib_prs>x</ms:llib_prs></ms:PRS_FR></gml:featureMember>\n';
  const texte = (n) => '<?xml version=\'1.0\' encoding="UTF-8" ?>\n<wfs:FeatureCollection>' + membre.repeat(n) + '</wfs:FeatureCollection>\n';
  assert.equal(L.cacheJugerReponse('PRS_FR', { statut: 200, texte: texte(15000) }).ok, true);
  const trop = L.cacheJugerReponse('PRS_FR', { statut: 200, texte: texte(15001) });
  assert.equal(trop.refus, 'trop');
  assert.equal(trop.message, L.messageTropDObjets('PRS_FR'));
});

test('Vision.qml : le centre de l\'écran (screenToCoordinate), repli centre de visibleExtent, reprojeté en 2154, carré par la logique', () => {
  const q = lire('plugin/Vision.qml');
  const f = q.slice(q.indexOf('function empriseCarteCache()'), q.indexOf('// Bouton « Mettre en cache'));
  for (const a of ['screenToCoordinate(Qt.point(w / 2, h / 2))', 'visibleExtent', 'GeometryUtils.reprojectPoint', 'Logique.cacheCarreAutourDuCentre']) {
    assert.ok(f.includes(a), `absent : ${a}`);
  }
  assert.ok(!f.includes('cacheEmpriseDesPoints'), 'plus de boîte des quatre coins');
  assert.ok(q.includes('"Logique.cachePreparer') || q.includes('Logique.cachePreparer'));
});

test('version du plugin : 0.12.0 (constante, metadata.txt)', () => {
  assert.equal(L.VERSION, '0.12.0');
  assert.match(lire('plugin/metadata.txt'), /^version=0\.12\.0$/m);
});

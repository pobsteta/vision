// SPDX-License-Identifier: GPL-3.0-or-later
// Mission 063 (spec § 3.7, ADR 0008 amendée) : un fichier seul (.geojson, .json, .gpkg, .tif, .tiff) est traité comme un zip qui
// ne contiendrait que lui. Un Shapefile seul ou un fichier d'un autre format est refusé avec les textes validés par Pascal.
// Aucune donnée réelle : tout est inventé. QField est SIMULÉ : un vert ne prouve rien sur le Samsung (échantillon terrain de la fiche).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ecrireZip } from './recette/essai/zip-ecrire.mjs';
import * as L from '../plugin/vision-logique.mjs';
import * as S from '../plugin/vision-styles.mjs';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const lire = (f) => readFileSync(join(RACINE, f), 'utf8');
const ID = 'd98bf4b8-0fac-4dac-85cf-58e6701aceeb';
const PROJET = '/storage/emulated/0/Android/data/ch.opengis.qfield/files/Imported Projects/Serre';
const COPIES = `${PROJET}/vision-imports`;
const OK = { charge: true, controle: null, message: null, avertissements: [] };

// ---------------------------------------------------------------------------------------------- les quatre textes (au mot près)
const T1 = (n) => `${n} : un Shapefile se donne en zip (.shp, .shx, .dbf, .prj ensemble) ; rien n'est importé.`;
const T2 = (n) => `${n} : format non pris en charge (zip, GeoJSON, GeoPackage ou GeoTIFF) ; rien n'est importé.`;
const T3 = (n) => `${n} : pas une couche GeoJSON ; rien n'est importé.`;
const T4 = "_fichiers.zip : nom réservé par Vision, rien n'est importé.";

test('les quatre textes du § 3.7 sont dans la spec, mot pour mot', () => {
  const spec = lire('docs/spec.md');
  for (const t of [T1('`<nom>`'), T2('`<nom>`'), T3('`<nom>`'), '`_fichiers.zip` : nom réservé par Vision, rien n\'est importé.']) {
    assert.ok(spec.includes('« ' + t + ' »') || spec.includes(t), t);
  }
});

test('tri par l\'extension, un cas par ligne du tableau du § 3.7 (casse indifférente)', () => {
  for (const n of ['Serre.zip', 'SERRE.ZIP', 'a b.Zip']) assert.deepEqual(L.trierSelection(n), { voie: 'zip' }, n);
  for (const n of ['a.geojson', 'a.GeoJSON', 'a.json', 'A.JSON', 'a.gpkg', 'a.GPKG', 'a.tif', 'a.TIF', 'a.tiff', 'a.Tiff', 'Serre EA 2026.geojson', 'a.b.c.tif']) {
    assert.deepEqual(L.trierSelection(n), { voie: 'fichier' }, n);
  }
  for (const n of ['a.shp', 'a.SHP', 'a.shx', 'a.dbf', 'a.prj', 'a.cpg', 'A.PRJ']) {
    assert.deepEqual(L.trierSelection(n), { voie: 'refus', message: T1(n) }, n);
  }
  // Autre extension, ou nom sans extension (certains fournisseurs Android, comme Drive ou les messageries, en rendent un).
  for (const n of ['a.xlsx', 'a.csv', 'a.qml', 'a.kml', 'photo.jpg', 'a.shp.xml', 'a.qix', 'Serre', 'Serre_EA2026', 'a.', '.geojson', '.tif', '.zip', 'a/b.geojson', '..', '']) {
    assert.deepEqual(L.trierSelection(n), { voie: 'refus', message: T2(n) }, JSON.stringify(n));
  }
});

test('« _fichiers.zip » est refusé avec son texte, dès le tri (rien n\'est lu) ; le cache ONF garde son message', () => {
  assert.deepEqual(L.trierSelection('_fichiers.zip'), { voie: 'refus', message: T4 });
  assert.equal(L.trierSelection('_FICHIERS.ZIP').voie, 'refus');
  assert.equal(L.trierSelection('_FICHIERS.ZIP').message, "_FICHIERS.ZIP : nom réservé par Vision, rien n'est importé.");
  assert.equal(L.messageZipReserve('_fichiers.zip'), T4);
  assert.equal(L.messageZipReserve('_cache-onf.zip'), "_cache-onf.zip : nom réservé par Vision (cache ONF), rien n'est importé.");
  assert.equal(L.trierSelection('_cache-onf.zip').voie, 'zip', 'le refus du cache ONF reste celui d\'importerZip');
  assert.ok(L.estDossierReserve('_fichiers') && L.estDossierReserve('_FICHIERS') && L.estDossierReserve('_cache-onf'));
  assert.ok(!L.estDossierReserve('Serre') && !L.estDossierReserve('fichiers'));
  assert.equal(L.NOM_DOSSIER_FICHIERS, '_fichiers');
});

test('importerZip refuse « _fichiers.zip » avant toute lecture, avec le texte validé', () => {
  const r = L.importerZip({ visionId: ID, dossierProjet: PROJET, nomZip: '_fichiers.zip', octets: ecrireZip([]), reglages: faussesReglages() });
  assert.equal(r.message, T4);
  assert.deepEqual(r.chargees, []);
});

// ---------------------------------------------------------------------------------------------- le monde simulé
function faussesReglages(init = {}) {
  const m = new Map(Object.entries(init));
  return { value: (c, d) => (m.has(c) ? m.get(c) : d), setValue: (c, v) => m.set(c, v), ecritures: m };
}

function couche(extra = {}) {
  return { isValid: true, readOnly: false, geometrie: 'polygone', champs: [], deleteLater() {}, ...extra };
}

// sources : { '<chemin ou chemin|layername=table>': couche } pour les fichiers choisis. disque : copies réécrites et .qml.
function monde({ sources = {}, tables = {}, styles = undefined, reglages = faussesReglages(), disque = new Map(), retire = [] } = {}) {
  const journal = [];
  const ajouts = [];
  const reecritures = [];
  const effaces = [];
  const ctx = {
    visionId: ID, dossierProjet: PROJET, nomFichier: 'Serre.geojson', reglages, styles,
    // Un fichier seul n'est JAMAIS lu en mémoire : ni octets, ni lireTexte.
    lireTexte: () => { throw new Error('le fichier seul ne doit jamais être lu en mémoire (lireTexte)'); },
    maintenant: () => new Date('2026-12-18T10:00:00.000Z'),
    ouvrirCouche: (source, nom, format) => {
      journal.push({ ouvrir: source, format });
      if (source.includes('/vsizip/')) return { isValid: false };
      const [chemin] = source.split('|');
      if (source in sources) return sources[source];
      if (disque.has(chemin) && typeof disque.get(chemin) === 'object') return couche({ ...disque.get(chemin) });
      return { isValid: false };
    },
    tablesGpkg: (source, entree) => { journal.push({ tables: source, entree }); return source in tables ? tables[source] : null; },
    styleGpkg: (source, table) => { journal.push({ style: source, table }); return { etat: 'absent' }; },
    infosCouche: (l) => ({ geometrie: l.geometrie, champs: l.champs }),
    decrireCouche: (l, format) => ({ lisible: true, systeme: { valide: true, epsg: 2154, authid: 'EPSG:2154' }, nbEntites: format === 'tif' ? -1 : 1, emprise: { xmin: 600000, ymin: 6500000, xmax: 600100, ymax: 6500100 } }),
    controlerCouche: (d) => { journal.push({ controler: d.nom, format: d.format, fichiers: d.fichiers }); return OK; },
    reecrireCouche: (l, cible) => { reecritures.push(cible); disque.set(cible, { geometrie: l.geometrie, champs: l.champs }); return cible; },
    ecrireFichier: (chemin, texte) => { disque.set(chemin, texte); return true; },
    effacerFichier: (chemin) => { effaces.push(chemin); return disque.delete(chemin); },
    existe: (chemin) => disque.has(chemin),
    ajouterALaCarte: (c, nom, source, origine, fichier) => { ajouts.push({ c, nom, source, origine, fichier }); },
    retirerLeFichierDeLaCarte: (f) => retire.push(f),
    platformUtilities: { rmFile: (chemin) => { effaces.push(chemin); return disque.delete(chemin); } },
  };
  // Non énumérable : l'étalement { ...ctx } d'un test de zip ne le lit pas ; toute lecture directe lève.
  Object.defineProperty(ctx, 'octets', { enumerable: false, get() { throw new Error('le fichier seul ne doit jamais être lu en mémoire (octets)'); } });
  return { ctx, journal, ajouts, reecritures, effaces, disque, reglages, retire };
}

// ---------------------------------------------------------------------------------------------- GeoJSON seul
test('GeoJSON seul : ouvert sur le disque (jamais en /vsizip/), contrôlé, réécrit dans _fichiers/<fichier>/, inscrit sans « zip »', () => {
  const w = monde({ sources: { [`${COPIES}/Serre.geojson`]: couche() } });
  const r = L.importerFichier(w.ctx);
  assert.deepEqual(r.chargees.map((c) => c.couche), ['Serre']);
  assert.equal(r.message, '1 couche chargée : Serre');
  assert.deepEqual(w.reecritures, [`${COPIES}/_fichiers/Serre.geojson/Serre.gpkg`]);
  assert.ok(w.journal.some((j) => j.ouvrir === `${COPIES}/Serre.geojson`), 'ouvert dans sa copie');
  assert.ok(!w.journal.some((j) => j.ouvrir && j.ouvrir.includes('/vsizip/')));
  assert.ok(w.journal.some((j) => j.controler === 'Serre.geojson' && j.format === 'geojson'), 'le contrôle porte le nom du fichier');
  assert.deepEqual(L.lireRegistre(w.reglages, ID), [{ fichier: 'Serre.geojson', couche: 'Serre', chemin: '_fichiers/Serre.geojson/Serre.gpkg', style: 'defaut', ajoutee_le: '2026-12-18T10:00:00.000Z' }]);
  assert.equal(w.ajouts.length, 1);
  assert.equal(w.ajouts[0].c.readOnly, true, 'lecture seule');
  assert.equal(w.ajouts[0].source, `${COPIES}/_fichiers/Serre.geojson/Serre.gpkg`);
  assert.equal(w.ajouts[0].origine, 'Serre.geojson');
  assert.equal(w.ajouts[0].fichier, true, 'la couche est marquée fichier, pas zip');
  assert.ok(!('zip' in L.lireRegistre(w.reglages, ID)[0]));
});

test('mêmes contrôles, même style : un GeoJSON de tiges (essence, diametre) reçoit le style ProdBois, écrit en .qml à côté de la copie', () => {
  const w = monde({ styles: S, sources: { [`${COPIES}/Serre.geojson`]: couche({ geometrie: 'point', champs: ['essence', 'diametre'] }) } });
  const r = L.importerFichier(w.ctx);
  assert.deepEqual(r.chargees.map((c) => c.style), ['ProdBois']);
  assert.equal(typeof w.disque.get(`${COPIES}/_fichiers/Serre.geojson/Serre.qml`), 'string', '.qml écrit à côté du .gpkg');
  assert.equal(L.lireRegistre(w.reglages, ID)[0].style, 'ProdBois');
});

test('une couche refusée par un contrôle (§ 4) : rien au registre ni à la carte, message du contrôle', () => {
  const w = monde({ sources: { [`${COPIES}/Serre.geojson`]: couche() } });
  w.ctx.controlerCouche = () => ({ charge: false, controle: 5, message: 'Serre.geojson : Coordonnées incohérentes : système mal déclaré ?', avertissements: [] });
  const r = L.importerFichier(w.ctx);
  assert.deepEqual(r.chargees, []);
  assert.match(r.message, /^Aucune couche chargée depuis Serre\.geojson\nSerre\.geojson : Coordonnées incohérentes/);
  assert.deepEqual(L.lireRegistre(w.reglages, ID), []);
  assert.deepEqual(w.ajouts, []);
});

test('jamais lu en mémoire : ni octets, ni lireTexte, ni plafond de 100 Mo (un fichier de 250 Mo n\'est pas refusé)', () => {
  const w = monde({ sources: { [`${COPIES}/Gros.tif`]: couche() } });
  w.ctx.nomFichier = 'Gros.tif';
  w.ctx.taille = 250000000; // information qu'un appelant pourrait passer : ignorée
  assert.ok(250000000 > L.PLAFOND_LISTAGE_OCTETS);
  const r = L.importerFichier(w.ctx);
  assert.deepEqual(r.chargees.map((c) => c.couche), ['Gros']);
  assert.ok(!/100 Mo|plafond|trop gros|volumineux/i.test(r.message), r.message);
  assert.deepEqual(L.trierSelection('Gros.tif'), { voie: 'fichier' }, 'le tri ne connaît aucune taille');
});

// ---------------------------------------------------------------------------------------------- .json
test('.json qui est du GeoJSON : ouvert sans lecture du contenu, chargé comme un .geojson', () => {
  const w = monde({ sources: { [`${COPIES}/Tiges.json`]: couche() } });
  w.ctx.nomFichier = 'Tiges.json';
  const r = L.importerFichier(w.ctx);
  assert.deepEqual(r.chargees.map((c) => c.couche), ['Tiges']);
  assert.equal(L.lireRegistre(w.reglages, ID)[0].chemin, '_fichiers/Tiges.json/Tiges.gpkg');
});

test('.json qui n\'est pas du GeoJSON (ne s\'ouvre pas) : texte validé, rien n\'est importé ni inscrit', () => {
  for (const ouvrir of [() => null, () => ({ isValid: false }), () => { throw new Error('GDAL'); }]) {
    const w = monde();
    w.ctx.nomFichier = 'config.json';
    w.ctx.ouvrirCouche = ouvrir;
    const r = L.importerFichier(w.ctx);
    assert.equal(r.message, T3('config.json'));
    assert.deepEqual(r.chargees, []);
    assert.deepEqual(L.lireRegistre(w.reglages, ID), []);
    assert.deepEqual(w.ajouts, []);
    assert.deepEqual(w.reecritures, []);
  }
});

test('.geojson illisible : refusé « illisible » comme dans un zip (pas le texte du .json)', () => {
  const w = monde();
  w.ctx.controlerCouche = (d) => ({ charge: false, controle: 2, message: d.nom + ' : illisible', avertissements: [] });
  const r = L.importerFichier(w.ctx);
  assert.match(r.message, /Serre\.geojson : illisible/);
  assert.ok(!r.message.includes('pas une couche GeoJSON'));
});

// ---------------------------------------------------------------------------------------------- GeoPackage seul
test('GeoPackage seul de deux tables : une couche par table, source « <copie>|layername=<table> », chaque table réécrite dans son .gpkg', () => {
  const copie = `${COPIES}/Releves.gpkg`;
  const w = monde({
    tables: { [copie]: ['Arbres', 'Zones'] },
    sources: { [`${copie}|layername=Arbres`]: couche({ geometrie: 'point' }), [`${copie}|layername=Zones`]: couche() },
  });
  w.ctx.nomFichier = 'Releves.gpkg';
  const r = L.importerFichier(w.ctx);
  assert.deepEqual(r.chargees.map((c) => c.couche), ['Arbres', 'Zones']);
  assert.equal(r.message, '2 couches chargées : Arbres, Zones');
  assert.deepEqual(w.reecritures, [`${COPIES}/_fichiers/Releves.gpkg/Arbres.gpkg`, `${COPIES}/_fichiers/Releves.gpkg/Zones.gpkg`]);
  assert.deepEqual(L.lireRegistre(w.reglages, ID).map((e) => [e.fichier, e.couche, e.chemin]), [
    ['Releves.gpkg', 'Arbres', '_fichiers/Releves.gpkg/Arbres.gpkg'], ['Releves.gpkg', 'Zones', '_fichiers/Releves.gpkg/Zones.gpkg']]);
  // Les tables et le style enregistré se lisent dans la copie, pas en /vsizip/.
  assert.ok(w.journal.some((j) => j.tables === copie && j.entree === 'Releves.gpkg'));
  assert.ok(w.journal.filter((j) => j.style).every((j) => j.style === copie), 'styleGpkg lit la copie');
  assert.ok(w.journal.some((j) => j.controler === 'Releves.gpkg/Arbres'), 'nom affiché : <fichier>/<table>');
});

test('GeoPackage seul sans table vecteur, ou aux tables illisibles : refusé, comme dans un zip', () => {
  const copie = `${COPIES}/Vide.gpkg`;
  for (const [tables, attendu] of [[{ [copie]: [] }, /aucune table vecteur/], [{}, /tables illisibles/]]) {
    const w = monde({ tables });
    w.ctx.nomFichier = 'Vide.gpkg';
    const r = L.importerFichier(w.ctx);
    assert.deepEqual(r.chargees, []);
    assert.match(r.message, attendu);
    assert.deepEqual(L.lireRegistre(w.reglages, ID), []);
  }
});

// ---------------------------------------------------------------------------------------------- GeoTIFF seul
test('GeoTIFF seul : lu dans sa copie (raster), sans réécriture, style par défaut, inscrit avec chemin = le fichier', () => {
  for (const nom of ['Ortho.tif', 'Ortho.TIFF']) {
    const w = monde({ sources: { [`${COPIES}/${nom}`]: couche({ geometrie: null }) } });
    w.ctx.nomFichier = nom;
    const r = L.importerFichier(w.ctx);
    assert.deepEqual(r.chargees.map((c) => c.couche), ['Ortho'], nom);
    assert.deepEqual(w.reecritures, [], 'pas de réécriture');
    assert.ok(w.journal.some((j) => j.ouvrir === `${COPIES}/${nom}` && j.format === 'tif'), 'ouvert comme raster');
    assert.deepEqual(L.lireRegistre(w.reglages, ID), [{ fichier: nom, couche: 'Ortho', chemin: nom, style: 'defaut', ajoutee_le: '2026-12-18T10:00:00.000Z' }]);
    assert.equal(w.ajouts[0].source, `${COPIES}/${nom}`);
    assert.equal(w.ajouts[0].fichier, true);
    assert.equal(w.ajouts[0].c.readOnly, false, 'pas de readOnly sur un raster');
  }
});

// ---------------------------------------------------------------------------------------------- Serre.geojson et Serre.zip
const zipDe = (...noms) => ecrireZip(noms.map((nom) => ({ nom: Buffer.from(nom, 'utf8'), donnees: Buffer.from('x'), stocke: true, utf8: true })));

test('Serre.geojson puis Serre.zip (qui contient Serre.geojson) : deux entrées, deux dossiers, jamais mêlés ; retrait de l\'un sans toucher à l\'autre', () => {
  const w = monde({ sources: { [`${COPIES}/Serre.geojson`]: couche() } });
  L.importerFichier(w.ctx);
  const ctxZip = {
    ...w.ctx, nomZip: 'Serre.zip', octets: zipDe('Serre.geojson'), nomFichier: undefined,
    lireTexte: () => null,
    ouvrirCouche: (source, nom) => { w.journal.push({ ouvrir: source }); return source.startsWith('/vsizip/') ? couche() : (w.disque.has(source.split('|')[0]) ? couche() : { isValid: false }); },
    retirerLeZipDeLaCarte: (z) => w.retire.push('zip ' + z),
  };
  delete ctxZip.nomFichier;
  const r = L.importerZip(ctxZip);
  assert.deepEqual(r.chargees.map((c) => c.couche), ['Serre']);
  const reg = L.lireRegistre(w.reglages, ID);
  assert.equal(reg.length, 2);
  assert.deepEqual(reg.map((e) => e.zip || e.fichier), ['Serre.geojson', 'Serre.zip']);
  assert.equal(reg[0].chemin, '_fichiers/Serre.geojson/Serre.gpkg');
  assert.equal(reg[1].chemin, 'Serre/Serre.gpkg');
  assert.ok(!('fichier' in reg[1]) && !('zip' in reg[0]));
  // Réimporter l'un ne retire pas l'entrée de l'autre ; chaque import retire de la carte sa propre origine, comme un zip.
  L.importerFichier(w.ctx);
  assert.deepEqual(w.retire, ['Serre.geojson', 'zip Serre.zip', 'Serre.geojson']);
  assert.equal(L.lireRegistre(w.reglages, ID).length, 2, 'réimport du fichier : une entrée de fichier, une de zip');
  const retrait = L.retirerCouche({ visionId: ID, dossierProjet: PROJET, fichier: 'Serre.geojson', couche: 'Serre', reglages: w.reglages, existe: w.ctx.existe, effacerFichier: w.ctx.effacerFichier, platformUtilities: w.ctx.platformUtilities });
  assert.match(retrait.message, /^Couche retirée : Serre\./);
  assert.deepEqual(L.lireRegistre(w.reglages, ID).map((e) => e.zip), ['Serre.zip']);
  assert.ok(w.disque.has(`${COPIES}/Serre/Serre.gpkg`), 'le gpkg du zip est intact');
});

test('réimport sous le même nom : la copie est remplacée, les couches retirées de la carte puis rechargées, les anciennes tables absentes sortent du registre', () => {
  const copie = `${COPIES}/Releves.gpkg`;
  const w = monde({ tables: { [copie]: ['A', 'B'] }, sources: { [`${copie}|layername=A`]: couche(), [`${copie}|layername=B`]: couche() } });
  w.ctx.nomFichier = 'Releves.gpkg';
  L.importerFichier(w.ctx);
  assert.deepEqual(L.lireRegistre(w.reglages, ID).map((e) => e.couche), ['A', 'B']);
  const w2 = { ...w.ctx, tablesGpkg: (s) => (s === copie ? ['A'] : null) };
  const r = L.importerFichier(w2);
  assert.deepEqual(r.chargees.map((c) => c.couche), ['A']);
  assert.deepEqual(w.retire, ['Releves.gpkg', 'Releves.gpkg'], 'retiré de la carte à chaque import, comme un zip');
  assert.deepEqual(L.lireRegistre(w.reglages, ID).map((e) => e.couche), ['A']);
  assert.ok(!w.disque.has(`${COPIES}/_fichiers/Releves.gpkg/B.gpkg`), 'la copie de la table disparue est effacée');
});

// ---------------------------------------------------------------------------------------------- retrait
function inscrireFichier(w, e) { L.inscrire(w.reglages, ID, { ajoutee_le: '2026-12-18T10:00:00.000Z', style: 'defaut', ...e }); }

test('retrait de la dernière couche d\'un fichier : .gpkg, .qml, annexes puis la copie du fichier sont effacés, jamais un dossier', () => {
  const w = monde();
  const d = `${COPIES}/_fichiers/Serre.geojson`;
  for (const f of [`${COPIES}/Serre.geojson`, `${d}/Serre.gpkg`, `${d}/Serre.qml`, `${d}/Serre.gpkg-wal`, `${d}/Serre.gpkg-shm`, `${d}/Serre.gpkg.aux.xml`]) w.disque.set(f, 'x');
  inscrireFichier(w, { fichier: 'Serre.geojson', couche: 'Serre', chemin: '_fichiers/Serre.geojson/Serre.gpkg' });
  const r = L.retirerCouche({ visionId: ID, dossierProjet: PROJET, fichier: 'Serre.geojson', couche: 'Serre', reglages: w.reglages, existe: w.ctx.existe, effacerFichier: w.ctx.effacerFichier, platformUtilities: w.ctx.platformUtilities });
  assert.equal(r.efface, true);
  assert.match(r.message, /Copie effacée : Serre\.geojson$/);
  assert.deepEqual([...w.disque.keys()], []);
  assert.deepEqual(L.lireRegistre(w.reglages, ID), []);
  assert.ok(w.effaces.every((c) => /\.(gpkg|qml|gpkg-wal|gpkg-shm|aux\.xml|geojson)$/.test(c)), 'que des fichiers');
});

test('retrait d\'une couche d\'un GeoPackage de deux tables : la copie du fichier est gardée tant qu\'une couche s\'en sert', () => {
  const w = monde();
  const d = `${COPIES}/_fichiers/R.gpkg`;
  for (const f of [`${COPIES}/R.gpkg`, `${d}/A.gpkg`, `${d}/B.gpkg`]) w.disque.set(f, 'x');
  inscrireFichier(w, { fichier: 'R.gpkg', couche: 'A', chemin: '_fichiers/R.gpkg/A.gpkg' });
  inscrireFichier(w, { fichier: 'R.gpkg', couche: 'B', chemin: '_fichiers/R.gpkg/B.gpkg' });
  const base = { visionId: ID, dossierProjet: PROJET, fichier: 'R.gpkg', reglages: w.reglages, existe: w.ctx.existe, effacerFichier: w.ctx.effacerFichier, platformUtilities: w.ctx.platformUtilities };
  const r1 = L.retirerCouche({ ...base, couche: 'A' });
  assert.equal(r1.efface, false);
  assert.match(r1.message, /La copie R\.gpkg sert encore à 1 couche\./);
  assert.ok(w.disque.has(`${COPIES}/R.gpkg`) && w.disque.has(`${d}/B.gpkg`) && !w.disque.has(`${d}/A.gpkg`));
  const r2 = L.retirerCouche({ ...base, couche: 'B' });
  assert.equal(r2.efface, true);
  assert.deepEqual([...w.disque.keys()], []);
});

test('retrait d\'un GeoTIFF seul : seule sa copie est effacée (pas de .gpkg à chercher)', () => {
  const w = monde();
  w.disque.set(`${COPIES}/Ortho.tif`, 'x');
  inscrireFichier(w, { fichier: 'Ortho.tif', couche: 'Ortho', chemin: 'Ortho.tif' });
  const r = L.retirerCouche({ visionId: ID, dossierProjet: PROJET, fichier: 'Ortho.tif', couche: 'Ortho', reglages: w.reglages, existe: w.ctx.existe, effacerFichier: w.ctx.effacerFichier, platformUtilities: w.ctx.platformUtilities });
  assert.equal(r.efface, true);
  assert.deepEqual(w.effaces, [`${COPIES}/Ortho.tif`]);
});

test('retrait : une entrée de fichier dont le nom est trafiqué (« / », « .. ») n\'efface rien', () => {
  for (const f of ['../x.geojson', 'a/b.geojson', '..', 'x.zip']) {
    const w = monde();
    w.disque.set(`${COPIES}/${f}`, 'x');
    inscrireFichier(w, { fichier: f, couche: 'x', chemin: '_fichiers/' + f + '/x.gpkg' });
    const r = L.retirerCouche({ visionId: ID, dossierProjet: PROJET, fichier: f, couche: 'x', reglages: w.reglages, existe: w.ctx.existe, effacerFichier: w.ctx.effacerFichier, platformUtilities: w.ctx.platformUtilities });
    assert.equal(r.efface, false, f);
    assert.deepEqual(w.effaces, [], f);
  }
});

// ---------------------------------------------------------------------------------------------- réouverture
function chargeur(journal, { absents = [] } = {}) {
  return (source, nom, zip, fichier) => {
    journal.push({ source, nom, zip, fichier });
    return absents.includes(source) ? null : { isValid: true, readOnly: false, deleteLater() {} };
  };
}

test('réouverture : une couche vecteur de fichier revient de son GeoPackage, un GeoTIFF de sa copie, avec la marque « fichier »', () => {
  const reg = [
    { fichier: 'Serre.geojson', couche: 'Serre', chemin: '_fichiers/Serre.geojson/Serre.gpkg', style: 'defaut', ajoutee_le: '2026-12-18T10:00:00.000Z' },
    { fichier: 'Ortho.tif', couche: 'Ortho', chemin: 'Ortho.tif', style: 'defaut', ajoutee_le: '2026-12-18T10:00:00.000Z' },
  ];
  const reglages = faussesReglages({ [`vision/${ID}`]: JSON.stringify(reg) });
  const journal = [];
  const rechargees = [];
  const chargerCouche = (s, n, z, f) => { const c = chargeur(journal)(s, n, z, f); rechargees.push(c); return c; };
  const r = L.demarrerProjet({ variables: { vision_id: ID }, reglages, dossierProjet: PROJET, existe: () => true, chargerCouche });
  assert.deepEqual(journal, [
    { source: `${COPIES}/_fichiers/Serre.geojson/Serre.gpkg|layername=Serre`, nom: 'Serre', zip: undefined, fichier: 'Serre.geojson' },
    { source: `${COPIES}/Ortho.tif`, nom: 'Ortho', zip: undefined, fichier: 'Ortho.tif' },
  ]);
  assert.equal(rechargees[0].readOnly, true, 'vecteur en lecture seule');
  assert.equal(rechargees[1].readOnly, false, 'raster : pas de readOnly');
  assert.deepEqual(r.rechargees, [{ fichier: 'Serre.geojson', couche: 'Serre' }, { fichier: 'Ortho.tif', couche: 'Ortho' }]);
  assert.equal(r.message, '');
  assert.deepEqual(JSON.parse(reglages.ecritures.get(`vision/${ID}`)), reg, 'registre inchangé');
});

test('réouverture, copie absente ou illisible : messages d\'aujourd\'hui avec « réimporter le fichier » ; les zips gardent « réimporter le zip »', () => {
  const reg = [
    { fichier: 'Serre.geojson', couche: 'Serre', chemin: '_fichiers/Serre.geojson/Serre.gpkg', style: 'defaut', ajoutee_le: '2026-12-18T10:00:00.000Z' },
    { fichier: 'Ortho.tif', couche: 'Ortho', chemin: 'Ortho.tif', style: 'defaut', ajoutee_le: '2026-12-18T10:00:00.000Z' },
    { fichier: 'Abime.gpkg', couche: 'A', chemin: '_fichiers/Abime.gpkg/A.gpkg', style: 'defaut', ajoutee_le: '2026-12-18T10:00:00.000Z' },
    { zip: 'Z.zip', couche: 'z', chemin: 'Z/z.gpkg', style: 'defaut', ajoutee_le: '2026-12-18T10:00:00.000Z' },
  ];
  const reglages = faussesReglages({ [`vision/${ID}`]: JSON.stringify(reg) });
  const presents = new Set([`${COPIES}/_fichiers/Abime.gpkg/A.gpkg`]);
  const r = L.demarrerProjet({ variables: { vision_id: ID }, reglages, dossierProjet: PROJET, existe: (c) => presents.has(c),
    chargerCouche: () => null });
  assert.deepEqual(r.absentes, [
    { fichier: 'Serre.geojson', couche: 'Serre', copie: true }, { fichier: 'Ortho.tif', couche: 'Ortho', copie: true }, { zip: 'Z.zip', couche: 'z', copie: true }]);
  assert.deepEqual(r.illisibles, [{ fichier: 'Abime.gpkg', couche: 'A' }]);
  const lignes = r.message.split('\n');
  assert.ok(lignes.includes("2 couches n'ont pas pu être rechargées : copie absente (réimporter le fichier)"), r.message);
  assert.ok(lignes.includes("1 couche n'a pas pu être rechargée : copie absente (réimporter le zip)"), r.message);
  assert.ok(lignes.includes("1 couche n'a pas pu être rechargée : illisible (A)"), r.message);
});

test('entrées de fichier non saines : retirées du registre sans rien effacer ni charger', () => {
  const ok = { fichier: 'Bon.geojson', couche: 'Bon', chemin: '_fichiers/Bon.geojson/Bon.gpkg', style: 'defaut', ajoutee_le: 'x' };
  const mauvaises = [
    { ...ok, fichier: '../x.geojson', chemin: '_fichiers/../x.geojson/Bon.gpkg' },
    { ...ok, fichier: 'a/b.geojson', chemin: '_fichiers/a/b.geojson/Bon.gpkg' },
    { ...ok, fichier: 'x.zip', chemin: '_fichiers/x.zip/Bon.gpkg' },
    { ...ok, fichier: 'x.shp', chemin: '_fichiers/x.shp/Bon.gpkg' },
    { ...ok, fichier: 'sans-extension', chemin: '_fichiers/sans-extension/Bon.gpkg' },
    { ...ok, chemin: '_fichiers/Autre.geojson/Bon.gpkg' },
    { ...ok, chemin: '../vision-imports/_fichiers/Bon.geojson/Bon.gpkg' },
    { ...ok, chemin: '_fichiers/Bon.geojson/Bon.gpkg|layername=x' },
    { ...ok, chemin: '_fichiers/Bon.geojson/Autre.gpkg' },
    { ...ok, chemin: 'Bon.geojson' },
    { ...ok, couche: '' },
    { ...ok, zip: 'Z.zip' },
    { fichier: 'Ortho.tif', couche: 'Ortho', chemin: 'Autre.tif', style: 'defaut', ajoutee_le: 'x' },
    { fichier: 'Ortho.tif', couche: 'Ortho', chemin: '../Ortho.tif', style: 'defaut', ajoutee_le: 'x' },
  ];
  const reglages = faussesReglages({ [`vision/${ID}`]: JSON.stringify([ok, ...mauvaises]) });
  const journal = [];
  const effaces = [];
  const r = L.demarrerProjet({ variables: { vision_id: ID }, reglages, dossierProjet: PROJET, existe: () => true, chargerCouche: chargeur(journal),
    effacerFichier: (c) => effaces.push(c), platformUtilities: { rmFile: (c) => effaces.push(c) } });
  assert.equal(r.douteuses, mauvaises.length);
  assert.match(r.message, new RegExp(`${mauvaises.length} entrées douteuses retirées du registre \\(aucun fichier effacé\\)`));
  assert.deepEqual(journal.map((j) => j.nom), ['Bon']);
  assert.deepEqual(effaces, []);
  assert.deepEqual(JSON.parse(reglages.ecritures.get(`vision/${ID}`)), [ok]);
});

test('registre d\'avant la mission (zip, GeoTIFF de zip, cache ONF) : relu tel quel, aucune migration', () => {
  const reg = [
    { zip: 'Serre.zip', couche: 'UG', chemin: 'Serre/UG.gpkg', style: 'defaut', ajoutee_le: '2026-11-05T00:00:00.000Z' },
    { zip: 'Serre.zip', couche: 'Ortho', chemin_vsi: 'Serre.zip/img/Ortho.tif', style: 'defaut', ajoutee_le: '2026-11-05T00:00:00.000Z' },
    { cache: 'onf', couche: 'FOR_PUBL_FR', chemin: 'actuel/FOR_PUBL_FR.gpkg', emprise: [0, 0, 1, 1], date: '2026-11-30T00:00:00.000Z', objets: 3 },
  ];
  const brut = JSON.stringify(reg);
  const reglages = faussesReglages({ [`vision/${ID}`]: brut });
  const journal = [];
  const r = L.demarrerProjet({ variables: { vision_id: ID }, reglages, dossierProjet: PROJET, existe: () => true, chargerCouche: chargeur(journal), chargerCache: () => null });
  assert.deepEqual(journal.map((j) => j.source).slice(0, 2), [`${COPIES}/Serre/UG.gpkg|layername=UG`, `/vsizip/${COPIES}/Serre.zip/img/Ortho.tif`]);
  assert.deepEqual(r.rechargees, [{ zip: 'Serre.zip', couche: 'UG' }, { zip: 'Serre.zip', couche: 'Ortho' }]);
  assert.equal(r.douteuses, 0);
  assert.equal(L.lireRegistre(reglages, ID).length, 3);
  assert.deepEqual(JSON.parse(reglages.ecritures.get(`vision/${ID}`)), reg);
  assert.deepEqual(L.entreesDesZips(reg).map((e) => e.zip), ['Serre.zip', 'Serre.zip']);
});

test('panneau : les entrées de fichier figurent avec les couches ajoutées (pas le cache) ; clé du registre = (sorte, zip ou fichier, couche)', () => {
  const f = { fichier: 'Serre.geojson', couche: 'Serre', chemin: '_fichiers/Serre.geojson/Serre.gpkg' };
  const z = { zip: 'Serre.zip', couche: 'Serre', chemin: 'Serre/Serre.gpkg' };
  const c = { cache: 'onf', couche: 'PRS_FR', chemin: 'actuel/PRS_FR.gpkg' };
  assert.deepEqual(L.entreesDesZips([f, c, z]), [f, z]);
  const reglages = faussesReglages();
  L.inscrire(reglages, ID, f);
  L.inscrire(reglages, ID, z);
  L.inscrire(reglages, ID, { ...f, style: 'ProdBois' });
  assert.equal(L.lireRegistre(reglages, ID).length, 2);
  assert.equal(L.lireRegistre(reglages, ID)[0].style, 'ProdBois');
  assert.deepEqual(L.retirer(reglages, ID, { fichier: 'Serre.geojson', couche: 'Serre' }), { retiree: true, zipInutile: true });
  assert.deepEqual(L.lireRegistre(reglages, ID), [z]);
  assert.equal(L.fichierUtilise(reglages, ID, 'Serre.geojson'), false);
  assert.equal(L.zipUtilise(reglages, ID, 'Serre.zip'), true);
});

// ---------------------------------------------------------------------------------------------- écriture
test('garde d\'écriture : _fichiers/<fichier>/<couche>.gpkg ou .qml seulement', () => {
  const ok = (c) => L.peutEcrireCopie(`${COPIES}/${c}`, COPIES);
  assert.ok(ok('_fichiers/Serre.geojson/Serre.gpkg') && ok('_fichiers/Serre.geojson/Serre.qml') && ok('Serre/UG.gpkg'));
  for (const c of ['_fichiers/Serre.geojson/a/b.gpkg', '_fichiers/Serre.geojson', 'autre/Serre.geojson/x.gpkg', '_fichiers/../x.gpkg', '_fichiers/x.zip/x.gpkg',
    '_fichiers/Serre.geojson/x.tif', '_fichiers/Serre.geojson/x|y.gpkg', '_fichiers//x.gpkg', '_fichiers/Serre.geojson/.gpkg']) assert.ok(!ok(c), c);
  assert.deepEqual(L.cheminsDeLaCopie(PROJET, 'Serre.geojson', 'Serre', true), {
    relatif: '_fichiers/Serre.geojson/Serre.gpkg', gpkg: `${COPIES}/_fichiers/Serre.geojson/Serre.gpkg`, qml: `${COPIES}/_fichiers/Serre.geojson/Serre.qml` });
  assert.equal(L.cheminsDeLaCopie(PROJET, 'Serre.zip', 'UG').relatif, 'Serre/UG.gpkg', 'zip inchangé');
});

test('nom de fichier non simple (« | », « / », « .. », ni extension d\'un fichier seul) : importerFichier ne charge rien', () => {
  for (const n of ['a|b.geojson', 'a/b.geojson', '..', 'x.shp', 'x.zip', 'sans-extension', '']) {
    const w = monde({ sources: { [`${COPIES}/${n}`]: couche() } });
    w.ctx.nomFichier = n;
    const r = L.importerFichier(w.ctx);
    assert.deepEqual(r.chargees, [], JSON.stringify(n));
    assert.deepEqual(w.reecritures, []);
    assert.deepEqual(L.lireRegistre(w.reglages, ID), []);
    assert.deepEqual(w.ajouts, []);
  }
});

// ---------------------------------------------------------------------------------------------- version, panneau, bridge, README
test('version du plugin : 0.16.1 (mission 063), constante et metadata.txt', () => {
  assert.equal(L.VERSION, '0.16.1');
  assert.match(lire('plugin/metadata.txt'), /^version=0\.16\.1$/m);
});

test('panneau : bouton « Ajouter un zip ou un fichier » ; la ligne d\'une couche montre son fichier d\'origine entre parenthèses', () => {
  const p = lire('plugin/Panneau.qml');
  assert.ok(p.includes('text: "Ajouter un zip ou un fichier"'));
  assert.ok(!p.includes('text: "Ajouter un zip"'));
  assert.match(p, /\(" \+ \(modelData\.zip !== undefined \? modelData\.zip : modelData\.fichier\) \+ "\)"/);
  assert.match(p, /panneau\.vision\.retirer\(modelData\.zip, modelData\.couche, modelData\.fichier\)/);
});

test('Vision.qml : le tri passe par Logique.trierSelection, la copie refusée est effacée, le fichier seul n\'est jamais lu en mémoire', () => {
  const q = lire('plugin/Vision.qml');
  const recu = q.slice(q.indexOf('function zipRecu'), q.indexOf('Connections {'));
  assert.match(recu, /Logique\.trierSelection\(nom\)/);
  assert.match(recu, /voie === "refus"[\s\S]*Logique\.effacerCopie\(platformUtilities, chemin, dossier\)[\s\S]*message\(/);
  const iFichier = recu.indexOf('Logique.importerFichier(');
  const iTaille = recu.indexOf('const taille = tailleFichier');
  assert.ok(iFichier > 0 && iFichier < iTaille, 'le fichier seul est traité avant toute lecture du zip');
  const voie = recu.slice(recu.indexOf('tri.voie === "fichier"'), iTaille);
  assert.ok(voie.length > 0 && !/readFileContent|tailleFichier|listageSur|octetsDe/.test(voie), 'aucune lecture en mémoire sur la voie du fichier seul');
  assert.match(q, /\.retirerLeFichierDeLaCarte = function \(f\) \{ vision\.retirerLeFichierDeLaCarte\(f\); \};/);
  assert.match(q, /function retirer\(zip, couche, fichier\)/);
  assert.match(q, /vision\/fichier/);
});

test('README : le geste « Ajouter un zip » devient « Ajouter un zip ou un fichier »', () => {
  const r = lire('README.md');
  assert.ok(r.includes('« Ajouter un zip ou un fichier »'));
  assert.ok(!r.includes('puis « Ajouter un zip ».'));
  assert.match(r, /\.geojson.*\.gpkg.*\.tif/s);
  assert.match(r, /Shapefile.*zip/s);
});

// ---------------------------------------------------------------------------------------------- aller-retour 1/3
test('textes de Vision.qml validés par Pascal le 18 décembre 2026 (mot pour mot)', () => {
  const q = lire('plugin/Vision.qml');
  assert.ok(q.includes('message("Aucun zip ni fichier choisi.");'));
  assert.ok(q.includes('message("Le projet a changé pendant le choix du fichier : rien n\'est importé.");'));
  assert.ok(!q.includes('"Aucun zip choisi."') && !q.includes('pendant le choix du zip'));
});

test('nom dont la base, sans l\'extension, n\'est pas un nom simple (« ..geojson », « ..GPKG », « .tif ») : refusé au tri avec le texte 2', () => {
  for (const n of ['..geojson', '..GPKG', '.tif', '...tiff']) {
    assert.deepEqual(L.trierSelection(n), { voie: 'refus', message: T2(n) }, n);
    assert.equal(L.estNomDeFichierSeul(n), false, n);
  }
  assert.deepEqual(L.trierSelection('a.geojson'), { voie: 'fichier' });
  assert.deepEqual(L.trierSelection('a..geojson'), { voie: 'fichier' });
});

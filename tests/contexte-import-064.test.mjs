// Mission 064 : un seul contexte d'import dans Vision.qml (forme du QML) et non-régression du cas 8 de la 063
// (zip et fichier seul de même nom de base : import et retrait dans tous les ordres, aucune copie ni GeoPackage ne reste).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as L from '../plugin/vision-logique.mjs';
import { ecrireZip } from './recette/essai/zip-ecrire.mjs';

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ID = 'd98bf4b8-0fac-4dac-85cf-58e6701aceeb';
const PROJET = '/storage/emulated/0/Android/data/ch.opengis.qfield/files/Imported Projects/projet-vision_3';
const COPIES = `${PROJET}/vision-imports`;
const OK = { charge: true, controle: null, message: null, avertissements: [] };
const ZIP = 'essai-manuel-geojson.zip';
const FIC = 'essai-manuel-geojson.geojson';
const BASE = 'essai-manuel-geojson';
const COUCHES_ZIP = ['FRT.geojson', 'Essai_p5_13_30_Res.geojson', 'UG.geojson', 'Parcelles.geojson'];

function monde({ rmFileRefuse = false } = {}) {
  const m = new Map();
  const reglages = { value: (c, d) => (m.has(c) ? m.get(c) : d), setValue: (c, v) => m.set(c, v) };
  const disque = new Map();
  const msgs = [];
  const couche = () => ({ isValid: true, readOnly: false, geometrie: 'polygone', champs: [], deleteLater() {} });
  const base = {
    visionId: ID, dossierProjet: PROJET, reglages, maintenant: () => new Date('2026-12-18T12:19:00Z'),
    ouvrirCouche: (s) => ((s.startsWith('/vsizip/') || disque.has(s.split('|')[0])) ? couche() : { isValid: false }),
    tablesGpkg: () => null, styleGpkg: () => ({ etat: 'absent' }),
    infosCouche: (l) => ({ geometrie: l.geometrie, champs: l.champs }),
    decrireCouche: () => ({ lisible: true, systeme: { valide: true, epsg: 2154, authid: 'EPSG:2154' }, nbEntites: 1, emprise: { xmin: 600000, ymin: 6500000, xmax: 600100, ymax: 6500100 } }),
    controlerCouche: () => OK,
    reecrireCouche: (l, c) => { disque.set(c, 'gpkg'); return c; },
    ecrireFichier: (c, t) => { disque.set(c, t); return true; },
    effacerFichier: (c) => disque.delete(c),
    existe: (c) => disque.has(c),
    ajouterALaCarte: () => {}, retirerLeFichierDeLaCarte: () => {}, retirerLeZipDeLaCarte: () => {},
    platformUtilities: { rmFile: (c) => (rmFileRefuse && c.endsWith('.geojson') ? false : disque.delete(c)) },
  };
  const importZip = () => {
    disque.set(`${COPIES}/${ZIP}`, 'zip');
    const r = L.importerZip({ ...base, nomZip: ZIP, lireTexte: () => null,
      octets: ecrireZip(COUCHES_ZIP.map((n) => ({ nom: Buffer.from(n), donnees: Buffer.from('x'), stocke: true, utf8: true }))) });
    msgs.push(r.message);
    return r;
  };
  const importFic = () => {
    disque.set(`${COPIES}/${FIC}`, 'geojson');
    const r = L.importerFichier({ ...base, nomFichier: FIC });
    msgs.push(r.message);
    return r;
  };
  const retrait = (o) => {
    const r = L.retirerCouche({ visionId: ID, dossierProjet: PROJET, reglages, existe: base.existe, effacerFichier: base.effacerFichier, platformUtilities: base.platformUtilities, ...o });
    msgs.push(r.message);
    return r;
  };
  const coucheZip = () => L.lireRegistre(reglages, ID).filter((e) => e.zip === ZIP).map((e) => e.couche);
  const retirerZip = () => { for (const c of coucheZip()) retrait({ zip: ZIP, couche: c }); };
  const retirerFic = (o = {}) => retrait({ fichier: FIC, couche: BASE, ...o });
  const restes = () => [...disque.keys()].map((k) => k.replace(`${COPIES}/`, ''));
  return { disque, msgs, importZip, importFic, retrait, coucheZip, retirerZip, retirerFic, restes, reglages };
}

// ------------------------------------------------------------------------------------------ cas 8 (non-régression)
// Messages exacts produits par la logique (importer*, retirerCouche, effacerCopie), dans l'ordre des appels de monde().
const MSG_IMPORT_ZIP = '4 couches chargées : FRT, Essai_p5_13_30_Res, UG, Parcelles';
const MSG_IMPORT_FIC = `1 couche chargée : ${BASE}`;
const MSG_RETRAIT_FIC = `Couche retirée : ${BASE}. Copie effacée : ${FIC}`;
const MSG_RETRAITS_ZIP = [
  `Couche retirée : FRT. La copie ${ZIP} sert encore à 3 couches.`,
  `Couche retirée : Essai_p5_13_30_Res. La copie ${ZIP} sert encore à 2 couches.`,
  `Couche retirée : UG. La copie ${ZIP} sert encore à 1 couche.`,
  `Couche retirée : Parcelles. Copie effacée : ${ZIP}`,
];
test('cas 8 : zip, fichier, retrait du zip puis du fichier : aucune copie ni GeoPackage ne reste, registre vide', () => {
  const w = monde();
  w.importZip(); w.importFic();
  assert.ok(w.coucheZip().length > 0);
  assert.ok(w.restes().includes(ZIP) && w.restes().includes(FIC));
  w.retirerZip(); w.retirerFic();
  assert.deepEqual(w.msgs, [MSG_IMPORT_ZIP, MSG_IMPORT_FIC, ...MSG_RETRAITS_ZIP, MSG_RETRAIT_FIC]);
  assert.deepEqual(w.restes(), []);
  assert.deepEqual(L.lireRegistre(w.reglages, ID), []);
});

test('cas 8 : zip, fichier, retrait du fichier puis du zip : aucune copie ni GeoPackage ne reste, registre vide', () => {
  const w = monde();
  w.importZip(); w.importFic();
  w.retirerFic(); w.retirerZip();
  assert.deepEqual(w.msgs, [MSG_IMPORT_ZIP, MSG_IMPORT_FIC, MSG_RETRAIT_FIC, ...MSG_RETRAITS_ZIP]);
  assert.deepEqual(w.restes(), []);
  assert.deepEqual(L.lireRegistre(w.reglages, ID), []);
});

test('cas 8 : fichier, zip, retrait du zip puis du fichier : aucune copie ni GeoPackage ne reste, registre vide', () => {
  const w = monde();
  w.importFic(); w.importZip();
  w.retirerZip(); w.retirerFic();
  assert.deepEqual(w.msgs, [MSG_IMPORT_FIC, MSG_IMPORT_ZIP, ...MSG_RETRAITS_ZIP, MSG_RETRAIT_FIC]);
  assert.deepEqual(w.restes(), []);
  assert.deepEqual(L.lireRegistre(w.reglages, ID), []);
});

test('cas 8 : fichier, zip, retrait du fichier puis du zip : aucune copie ni GeoPackage ne reste, registre vide', () => {
  const w = monde();
  w.importFic(); w.importZip();
  w.retirerFic(); w.retirerZip();
  assert.deepEqual(w.msgs, [MSG_IMPORT_FIC, MSG_IMPORT_ZIP, MSG_RETRAIT_FIC, ...MSG_RETRAITS_ZIP]);
  assert.deepEqual(w.restes(), []);
  assert.deepEqual(L.lireRegistre(w.reglages, ID), []);
});

test('cas 8 : le fichier réimporté deux fois n\'a qu\'une entrée ; son retrait ne laisse rien', () => {
  const w = monde();
  w.importFic(); w.importFic();
  assert.equal(L.lireRegistre(w.reglages, ID).filter((e) => e.fichier === FIC).length, 1);
  w.retirerFic();
  assert.deepEqual(w.msgs, [MSG_IMPORT_FIC, MSG_IMPORT_FIC, MSG_RETRAIT_FIC]);
  assert.deepEqual(w.restes(), []);
  assert.deepEqual(L.lireRegistre(w.reglages, ID), []);
});

test('cas 8 : retrait du fichier avec `zip` indéfini ou `fichier` nul, comme le panneau les passe', () => {
  const w = monde();
  w.importZip(); w.importFic();
  w.retirerFic({ zip: undefined });
  assert.deepEqual(w.msgs, [MSG_IMPORT_ZIP, MSG_IMPORT_FIC, MSG_RETRAIT_FIC]);
  assert.ok(!w.restes().includes(FIC), 'la copie du fichier est effacée, celle du zip reste');
  assert.ok(w.restes().includes(ZIP));
  const v = monde();
  v.importFic();
  const r = v.retirerFic({ zip: undefined, fichier: null });
  assert.equal(r.message, `Couche absente du registre : ${BASE}.`);
  assert.deepEqual(v.msgs, [MSG_IMPORT_FIC, r.message]);
  assert.match(r.message, /Couche absente du registre/, 'fichier nul : la couche d\'un zip de ce nom n\'existe pas, rien n\'est effacé à tort');
  assert.ok(v.restes().includes(FIC));
});

test('cas 8 : rmFile refuse d\'effacer la copie : le message le dit, la copie reste, le registre est à jour', () => {
  const w = monde({ rmFileRefuse: true });
  w.importFic();
  const r = w.retirerFic();
  assert.equal(r.efface, false);
  assert.equal(r.message, `Couche retirée : ${BASE}. Copie conservée sur l'appareil : ${FIC}`);
  assert.deepEqual(w.msgs, [MSG_IMPORT_FIC, r.message]);
  assert.ok(w.restes().includes(FIC), 'la copie reste');
  assert.ok(!w.restes().some((x) => x.endsWith('.gpkg')), 'le GeoPackage de la couche est effacé');
  assert.deepEqual(L.lireRegistre(w.reglages, ID), []);
});

// ------------------------------------------------------------------------------------------ forme de Vision.qml
const qml = readFileSync(resolve(RACINE, 'plugin/Vision.qml'), 'utf8');
const code = qml.split('\n').filter((x) => !/^\s*\/\//.test(x)).join('\n');
const fonction = (nom) => {
  const m = new RegExp(`function ${nom}\\([\\s\\S]*?\\n  \\}\\n`).exec(code);
  assert.ok(m, `${nom} présent dans Vision.qml`);
  return m[0];
};
const COMMUNS = ['visionId', 'dossierProjet', 'reglages', 'styles', 'bibliotheque', 'infosCouche', 'reecrireCouche', 'nombreEntites',
  'compterSansGeometrie', 'filtrePoints', 'ecrireFichier', 'effacerFichier', 'existe', 'ouvrirCouche', 'libererCouche', 'coucheDuProjet',
  'tablesGpkg', 'styleGpkg', 'decrireCouche', 'controlerCouche', 'ajouterALaCarte', 'maintenant'];

test('Vision.qml : une seule fonction contexteImport prépare les services communs, une seule fois', () => {
  assert.equal((code.match(/function contexteImport\(/g) || []).length, 1);
  const c = fonction('contexteImport');
  for (const k of COMMUNS) assert.match(c, new RegExp(`\\b${k}:`), `service commun « ${k} » dans contexteImport`);
  assert.match(c, /libererCouche: libererCouche,/);
  assert.match(c, /Styles/);
  assert.match(c, /Bibliotheque\.BIBLIOTHEQUE/);
  // Aucune recopie : ces services ne sont plus écrits dans zipRecu.
  const z = fonction('zipRecu');
  for (const k of ['reecrireCouche', 'ouvrirCouche', 'libererCouche', 'tablesGpkg', 'styleGpkg', 'ajouterALaCarte', 'filtrePoints']) {
    assert.ok(!new RegExp(`\\b${k}:`).test(z), `${k} n'est plus recopié dans zipRecu`);
  }
});

test('Vision.qml : zipRecu appelle contexteImport pour les deux voies, importerZip et importerFichier', () => {
  const z = fonction('zipRecu');
  assert.equal((z.match(/contexteImport\(/g) || []).length, 2);
  assert.match(z, /Logique\.importerFichier\(/);
  assert.match(z, /Logique\.importerZip\(/);
});

test('Vision.qml : le contexte du fichier seul et celui du zip sont chacun obtenus par contexteImport(id)', () => {
  const z = fonction('zipRecu');
  assert.match(z, /const cf = contexteImport\(id\);/, 'contexte du fichier seul : contexteImport(id)');
  assert.match(z, /const cz = contexteImport\(id\);/, 'contexte du zip : contexteImport(id)');
  assert.match(z, /Logique\.importerFichier\(cf\)/, 'le contexte cf est celui d\'importerFichier');
  assert.match(z, /Logique\.importerZip\(cz\)/, 'le contexte cz est celui d\'importerZip');
  // cf et cz ne reçoivent que les compléments propres à leur voie, jamais un service commun recopié.
  for (const [v, cle] of [['cf', 'nomFichier'], ['cz', 'nomZip']]) {
    assert.match(z, new RegExp(`\\b${v}\\.${cle} = nom;`), `${v}.${cle}`);
  }
  assert.ok(z.indexOf('const cf = contexteImport(id);') < z.indexOf('Logique.importerFichier(cf)'), 'cf obtenu avant son import');
  assert.ok(z.indexOf('const cz = contexteImport(id);') < z.indexOf('Logique.importerZip(cz)'), 'cz obtenu avant son import');
});

test('Vision.qml : le fichier seul n\'a ni octets ni lireTexte ; le zip a octets, lireTexte, nomZip et retirerLeZipDeLaCarte', () => {
  const z = fonction('zipRecu');
  const iF = z.indexOf('Logique.importerFichier(');
  const iTaille = z.indexOf('const taille = tailleFichier');
  const voieFichier = z.slice(z.indexOf('tri.voie === "fichier"'), iTaille);
  assert.ok(iF > 0 && iF < iTaille);
  assert.match(voieFichier, /nomFichier/);
  assert.match(voieFichier, /\.retirerLeFichierDeLaCarte = function \(f\) \{ vision\.retirerLeFichierDeLaCarte\(f\); \};/);
  assert.ok(!/octets|lireTexte|readFileContent|retirerLeZipDeLaCarte|nomZip/.test(voieFichier), 'rien du zip, aucune lecture en mémoire');
  assert.ok(!/octets|lireTexte/.test(fonction('contexteImport')), 'le contexte commun ne lit rien en mémoire');
  const voieZip = z.slice(iTaille);
  assert.match(voieZip, /nomZip/);
  assert.match(voieZip, /octets/);
  assert.match(voieZip, /lireTexte/);
  assert.match(voieZip, /\.retirerLeZipDeLaCarte = function \(zip\) \{ vision\.retirerLeZipDeLaCarte\(zip\); \};/);
});

test('version du plugin : 0.16.1 (mission 064), constante et metadata.txt', () => {
  assert.equal(L.VERSION, '0.16.1');
  assert.match(readFileSync(resolve(RACINE, 'plugin/metadata.txt'), 'utf8'), /^version=0\.16\.1$/m);
});

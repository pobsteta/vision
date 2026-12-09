// SPDX-License-Identifier: GPL-3.0-or-later
// Mission 061 (décisions de Pascal, 9 décembre 2026) : la couche « Forêts publiques (© ONF) » n'affiche AUCUNE étiquette ; la table des codes
// des forêts (057 et 060 : CSV, module généré, couche-table et expression get_feature de vision.qgz, import par zip, remplissage à l'ouverture,
// table livrée dans projet-vision.zip) est retirée ; la règle de style par nom « UG » est retirée (le style RDF_UG de la bibliothèque reste).
// Aucune donnée de l'ONF ici : tout est inventé. L'API de QField est simulée : un vert ne prouve rien sur le Samsung (échantillon terrain de la fiche).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import * as L from '../plugin/vision-logique.mjs';
import * as S from '../plugin/vision-styles.mjs';
import { STYLES_ONF } from '../plugin/vision-styles-onf.mjs';
import { BIBLIOTHEQUE } from '../plugin/vision-bibliotheque.mjs';
import { FICHIERS_PLUGIN } from '../plugin/empaqueter.mjs';
import { ecrireQgs } from '../outils/projet-modele.mjs';
import * as ZIPS from '../outils/zips-projet-modele.mjs';
import { ecrireZip } from './recette/essai/zip-ecrire.mjs';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const lire = (f) => readFileSync(join(RACINE, f), 'utf8');
const suivis = () => execFileSync('git', ['ls-files', '-z'], { cwd: RACINE, encoding: 'utf8' }).split('\0').filter(Boolean);

// .qgs du vision.qgz versé au dépôt.
function qgsDuDepot() {
  const zip = readFileSync(join(RACINE, 'vision.qgz'));
  let e = zip.length - 22;
  while (e >= 0 && zip.readUInt32LE(e) !== 0x06054b50) e--;
  let p = zip.readUInt32LE(e + 16);
  for (let i = 0, n = zip.readUInt16LE(e + 10); i < n; i++) {
    const meth = zip.readUInt16LE(p + 10), taille = zip.readUInt32LE(p + 20);
    const lf = zip.readUInt16LE(p + 28), lx = zip.readUInt16LE(p + 30), lc = zip.readUInt16LE(p + 32), loc = zip.readUInt32LE(p + 42);
    const nom = zip.toString('utf8', p + 46, p + 46 + lf);
    const debut = loc + 30 + zip.readUInt16LE(loc + 26) + zip.readUInt16LE(loc + 28);
    if (/\.qgs$/.test(nom)) { const brut = zip.subarray(debut, debut + taille); return (meth === 8 ? inflateRawSync(brut) : brut).toString('utf8'); }
    p += 46 + lf + lx + lc;
  }
  throw new Error('vision.qgz : aucun .qgs');
}
const couche = (qgs, nom) => {
  const m = new RegExp('<maplayer [^>]*>(?:(?!</maplayer>)[\\s\\S])*?<layername>' + nom.replace(/[()©]/g, '\\$&') + '</layername>[\\s\\S]*?</maplayer>').exec(qgs);
  assert.ok(m, 'couche « ' + nom + ' » absente');
  return m[0];
};

// ------------------------------------------------------------------------------------------ 1. forêts sans étiquette
test('style des forêts publiques : aucune étiquette (labelsEnabled="0", plus de bloc <labeling>) ; symbole inchangé ; parcelles toujours étiquetées', () => {
  const frt = STYLES_ONF.FOR_PUBL_FR;
  assert.match(/<qgis [^>]*>/.exec(frt)[0], / labelsEnabled="0"/);
  assert.ok(!/<labeling[ >]/.test(frt));
  assert.ok(!/fieldName="(iidtn_frt|CCOD_FRT)"/.test(frt) && !/<text-style/.test(frt), "plus de style de texte (étiquette)");
  assert.ok(/<renderer-v2/.test(frt), 'le symbole est toujours là');
  assert.match(STYLES_ONF.PARC_PUBL_FR, /<labeling type="simple">/);
  assert.match(/<qgis [^>]*>/.exec(STYLES_ONF.PARC_PUBL_FR)[0], / labelsEnabled="1"/);
});

test('le .qml brut de Pascal garde son étiquette (jamais modifié) : seul le style adapté du plugin n\'en a plus', () => {
  const brut = lire('docs/referentiels/brut/onf/RDF_FRT.qml');
  assert.match(brut, /<labeling type="simple">/);
  assert.match(/<qgis [^>]*>/.exec(brut)[0], / labelsEnabled="1"/);
  assert.equal(lire('plugin/styles/RDF_FRT.qml'), brut, 'la bibliothèque (052) garde aussi le .qml de Pascal tel quel');
});

for (const [nom, source] of [['généré (ecrireQgs)', () => ecrireQgs()], ['versé au dépôt (vision.qgz)', qgsDuDepot]]) {
  test('vision.qgz ' + nom + ' : « Forêts publiques (© ONF) » sans étiquette ni expression ; parcelles et saisie toujours étiquetées', () => {
    const qgs = source();
    const f = couche(qgs, 'Forêts publiques (© ONF)');
    assert.match(f, / labelsEnabled="0"/);
    assert.ok(!/<labeling[ >]/.test(f), 'aucun bloc d\'étiquette sur les forêts');
    assert.ok(!/get_feature|iidtn_frt|attribute\(/.test(f));
    assert.match(f, /readOnly="1"/, 'toujours en lecture seule');
    assert.match(f, /vision\/couche" value="FOR_PUBL_FR"/, 'marque lue par le plugin gardée');
    assert.match(couche(qgs, 'Parcelles forestières (© ONF)'), /<labeling type="simple">/);
    assert.match(couche(qgs, 'Saisie terrain'), /<labeling type="simple">/);
  });
}

test('vision.qgz versé : vision_id inchangé, mêmes couches que le modèle généré', () => {
  const qgs = qgsDuDepot();
  assert.match(qgs, /<value>d98bf4b8-0fac-4dac-85cf-58e6701aceeb<\/value>/);
  assert.equal(qgs.replace(/\r/g, ''), ecrireQgs().replace(/\r/g, ''));
});

// ------------------------------------------------------------------------------------------ 2. la table des codes n'existe plus
test('aucun fichier de la table des codes : ni CSV, ni module généré, ni dossier plugin/donnees', () => {
  for (const f of ['plugin/donnees/codes_forets_onf.csv', 'plugin/vision-codes-forets.mjs', 'tests/codes-forets-057.test.mjs', 'tests/codes-forets-livres-060.test.mjs']) {
    assert.equal(existsSync(join(RACINE, f)), false, f);
  }
  assert.equal(existsSync(join(RACINE, 'plugin', 'donnees')), false);
  assert.ok(!FICHIERS_PLUGIN.includes('vision-codes-forets.mjs'));
  assert.ok(!suivis().some((f) => /codes[_-]forets|^plugin\/donnees\//i.test(f) && !/^(docs|pilotage)\//.test(f) && f !== 'tests/retrait-codes-forets-061.test.mjs'), 'fichier suivi relatif aux codes des forêts');
});

test('aucune référence à la table des codes dans le plugin, les outils, les workflows et le projet modèle', () => {
  const MOTIF = /codes_forets|codes-forets|CodesForets|CODES_FRT|ID_NAT_FRT|get_feature|coucheDesCodes|coucheCodes|codesEmbarques|vision\/codes/;
  const fichiers = suivis().filter((f) => /^(plugin\/[^/]+\.(mjs|qml|txt)|outils\/[^/]+\.mjs|\.github\/workflows\/[^/]+\.yml)$/.test(f));
  assert.ok(fichiers.length > 10);
  for (const f of fichiers) {
    const t = lire(f);
    // Les commentaires de la 061 elle-même (« mission 061 ») peuvent dire ce qui a été retiré, jamais le code.
    const codeSeul = t.split('\n').filter((l) => !/^\s*(\/\/|#)/.test(l)).join('\n');
    assert.ok(!MOTIF.test(codeSeul), f + ' : ' + (MOTIF.exec(codeSeul) || [''])[0]);
  }
  for (const [nom, qgs] of [['généré', ecrireQgs()], ['versé', qgsDuDepot()]]) {
    assert.ok(!/codes_forets|get_feature|Codes_codes_forets|vision\/codes|No geometry/.test(qgs), 'vision.qgz ' + nom);
  }
});

test('l\'API retirée n\'existe plus : plugin (logique) et outils', async () => {
  for (const nom of ['CODES_FRT', 'TEXTES_CODES_FRT', 'analyserCodesForets', 'reconnaitreCodesForets', 'importerCodesForets', 'remplirCodesForets', 'creerCodesForetsVide',
    'codesForetsSourceProjet', 'codesForetsChemins', 'expressionEtiquetteCodes', 'peutToucherCodes', 'csvCodesForets', 'messageCodesForetsReussi']) {
    assert.equal(L[nom], undefined, nom);
  }
  const M = await import('../outils/projet-modele.mjs');
  for (const nom of ['ecrireGpkgCodes', 'ecrireGpkgCodesVide']) assert.equal(M[nom], undefined, nom);
  assert.equal(ZIPS.CHEMIN_CODES_VIDE, undefined);
});

test('projet-vision.zip : saisie.gpkg, vision.qgz et les trois GeoPackage vides du cache, plus aucune table des codes ; la mise à jour reste vision.qgz seul', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'vision-061-'));
  try {
    const r = ZIPS.fabriquerZips(tmp, RACINE);
    const noms = ZIPS.nomsDuZip(readFileSync(r.premiereInstallation)).sort();
    assert.deepEqual(noms, ['saisie.gpkg', 'vision.qgz', ...L.CACHE_ONF.couches.map((c) => `vision-imports/_cache-onf/actuel/${c.couche}.gpkg`)].sort());
    assert.ok(!noms.some((n) => /codes/i.test(n)));
    assert.deepEqual(ZIPS.nomsDuZip(readFileSync(r.miseAJour)), ['vision.qgz']);
    // Un zip qui porterait encore la table est refusé à la vérification.
    const avecTable = ecrireZip(['vision.qgz', 'saisie.gpkg', ...noms.filter((n) => n.startsWith('vision-imports/')), 'vision-imports/_cache-onf/actuel/codes_forets.gpkg']
      .map((n) => ({ nom: Buffer.from(n), donnees: Buffer.from('x'), stocke: false, utf8: true })));
    assert.throws(() => ZIPS.verifierPremiereInstallation(avecTable), /doit contenir/);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

test('workflows : release-projet-modele.yml ne surveille plus plugin/donnees et ne parle plus de la table ; release-plugin.yml ne déclenche plus la branche de la mission (retirée avant fusion)', () => {
  const pm = lire('.github/workflows/release-projet-modele.yml');
  assert.ok(!/plugin\/donnees|codes_forets|table des codes/.test(pm));
  assert.match(pm, /'plugin\/vision-logique\.mjs'/);
  assert.match(pm, /'plugin\/vision-styles-onf\.mjs'/);
  assert.doesNotMatch(lire('.github/workflows/release-plugin.yml'), /claude\/busy-pascal-yklaiy/);
});

// ------------------------------------------------------------------------------------------ 3. un .csv dans un zip est ignoré, sans message
const ID = 'd98bf4b8-0fac-4dac-85cf-58e6701aceeb';
const PROJET = '/storage/emulated/0/Android/data/ch.opengis.qfield/files/Imported Projects/Serre';
const GJ = '{"type":"FeatureCollection","features":[]}';
const CSV_ONF = '﻿ID_NAT_FRT;CODE_FRT;LIBELLE_STRICT\r\nFTEST01A;TESTA;Forêt de Test\r\n'; // inventé, forme de l'ancien export
const zipDe = (membres) => ecrireZip(membres.map(([nom, d]) => ({ nom: Buffer.from(nom, 'utf8'), donnees: Buffer.from(d, 'utf8'), stocke: false, utf8: true })));
function monde(membres, infos = {}) {
  const journal = [];
  const m = new Map();
  const textes = Object.fromEntries(membres);
  const ctx = {
    visionId: ID, dossierProjet: PROJET, nomZip: 'x.zip', octets: zipDe(membres),
    reglages: { value: (k, d) => (m.has(k) ? m.get(k) : d), setValue: (k, v) => m.set(k, v) },
    maintenant: () => new Date('2026-12-09T10:00:00Z'),
    ouvrirCouche: (source, nom) => { journal.push('ouvrir ' + source); return { source, name: nom, isValid: true, readOnly: false }; },
    decrireCouche: () => ({ lisible: true }),
    controlerCouche: (d) => { journal.push('controler ' + d.nom); return { charge: true, avertissements: [] }; },
    reecrireCouche: (c, cible) => { journal.push('reecrire ' + cible); return cible; },
    ecrireFichier: (chemin) => { journal.push('ecrire ' + chemin); return true; },
    existe: () => false,
    effacerFichier: (chemin) => { journal.push('effacer ' + chemin); return true; },
    ajouterALaCarte: (c, nom, source) => { journal.push('ajouter ' + source); },
    styles: S,
    infosCouche: (c) => infos[c.name] || { geometrie: 'polygone', champs: [] },
    lireTexte: (z, chemin) => { journal.push('lire ' + chemin); return Object.prototype.hasOwnProperty.call(textes, chemin) ? textes[chemin] : null; },
  };
  return { ctx, journal };
}

test('zip : un .csv à ID_NAT_FRT;CODE_FRT seul est ignoré comme tout fichier non pris en charge ; aucune ligne sur les codes, rien lu ni écrit', () => {
  const { ctx, journal } = monde([['Export.csv', CSV_ONF]]);
  const r = L.importerZip(ctx);
  assert.match(r.message, /^Aucune couche GeoJSON, Shapefile, GeoPackage ou GeoTIFF dans x\.zip\./);
  assert.ok(!/csv|code|forêt/i.test(r.message.split('\n').slice(1).join('\n')), r.message);
  assert.equal(r.codes, undefined);
  assert.deepEqual(r.chargees, []);
  assert.deepEqual(journal, [], 'le .csv n\'est même pas lu');
});

test('zip : un .csv (même complet, ou à une seule des deux colonnes) à côté d\'une couche : la couche est chargée, le .csv ne produit aucune ligne', () => {
  const sans = monde([['Zone.geojson', GJ]]);
  const rSans = L.importerZip(sans.ctx);
  for (const csv of [CSV_ONF, 'ID_NAT_FRT;REGIME\r\nF1;DO\r\n', 'CODE_FRT;REGIME\r\nA;DO\r\n', 'a;b\r\n1;2\r\n']) {
    const w = monde([['Zone.geojson', GJ], ['Export.csv', csv]]);
    const r = L.importerZip(w.ctx);
    assert.deepEqual(r.chargees.map((c) => c.couche), ['Zone']);
    assert.equal(r.codes, undefined);
    assert.equal(r.message, rSans.message, 'même message qu\'avec la couche seule : le .csv est muet');
    assert.ok(!w.journal.some((l) => /csv|codes/i.test(l)), w.journal.join(' | '));
  }
});

// ------------------------------------------------------------------------------------------ 4. la règle UG est retirée
test('règle UG retirée : un polygone nommé UG (toutes casses) prend le style par défaut, sans règle, sans avertissement ; ni champ de code, ni style', () => {
  for (const nom of ['UG', 'ug', 'Ug', 'UG_serre', 'UG-1', 'UG 2', 'ug_']) {
    assert.deepEqual(S.reconnaitre({ nom, geometrie: 'polygone', champs: ['CODE_UG'] }), { regle: null, source: 'defaut', avertissement: null }, nom);
    assert.deepEqual(S.reconnaitre({ nom, geometrie: 'point', champs: [] }), { regle: null, source: 'defaut', avertissement: null }, nom + ' point');
  }
  assert.equal(S.styleDe('UG', { champCode: 'CODE_UG' }), null);
  assert.equal(S.champCodeDe('UG'), null);
  assert.deepEqual(Object.keys(S.CHAMPS_CODE), ['Parcelles', 'FRT']);
  // Les deux autres règles du manuel et ProdBois restent.
  assert.equal(S.reconnaitre({ nom: 'Parcelles', geometrie: 'polygone', champs: [] }).regle, 'Parcelles');
  assert.equal(S.reconnaitre({ nom: 'FRT_serre', geometrie: 'polygone', champs: [] }).regle, 'FRT');
  assert.equal(S.reconnaitre({ nom: 'x', geometrie: 'point', champs: ['essence', 'diametre'] }).regle, 'ProdBois');
});

test('import d\'un zip UG.shp / UG.geojson : couche chargée au style par défaut, aucun .qml écrit, registre « defaut »', () => {
  for (const nom of ['UG.geojson', 'UG_serre.geojson']) {
    const ecrits = [];
    const w = monde([[nom, GJ]]);
    w.ctx.ecrireFichier = (chemin, texte) => { ecrits.push(chemin); return true; };
    const r = L.importerZip(w.ctx);
    assert.equal(r.chargees.length, 1, r.message);
    assert.equal(r.chargees[0].style, 'defaut');
    assert.deepEqual(ecrits, [], 'pas de .qml : le style par défaut de QGIS');
    assert.deepEqual(r.avertissements, []);
    assert.equal(L.lireRegistre(w.ctx.reglages, ID)[0].style, 'defaut');
  }
});

test('le style RDF_UG de la bibliothèque reste (25 styles) et s\'applique encore à une couche RDF_UG', () => {
  assert.equal(Object.keys(BIBLIOTHEQUE).length, 25);
  assert.ok(typeof BIBLIOTHEQUE.RDF_UG === 'string' && S.qmlValide(BIBLIOTHEQUE.RDF_UG));
  assert.equal(S.styleDeBibliotheque('RDF_UG', BIBLIOTHEQUE).nom, 'RDF_UG');
  const ecrits = [];
  const w = monde([['RDF_UG.geojson', GJ]]);
  w.ctx.bibliotheque = BIBLIOTHEQUE;
  w.ctx.ecrireFichier = (chemin, texte) => { ecrits.push({ chemin, texte }); return true; };
  const r = L.importerZip(w.ctx);
  assert.equal(r.chargees[0].style, 'bibliotheque');
  assert.equal(ecrits[0].texte, BIBLIOTHEQUE.RDF_UG);
});

// ------------------------------------------------------------------------------------------ 5. version
test('version du plugin : 0.14.0 (constante et metadata.txt)', () => {
  assert.equal(L.VERSION, '0.14.0');
  assert.match(lire('plugin/metadata.txt'), /^version=0\.14\.0$/m);
  assert.match(lire('README.md'), /Le plugin 0\.14\.0 \(sur `main`\)/);
});

// ------------------------------------------------------------------------------------------ 6. garde : aucune donnée de l'ONF dans le dépôt
// Remplace celle de la 060 (qui exemptait plugin/donnees/ et le module généré) : plus aucune exemption.
test('garde : aucun CSV ni export de l\'ONF dans le dépôt, aucune ligne « identifiant de forêt ; code » hors tests/ et journal', () => {
  const fichiers = suivis();
  assert.deepEqual(fichiers.filter((x) => /\.csv$/i.test(x) && !x.startsWith('tests/')), []);
  assert.ok(!fichiers.some((x) => /Export_forets_actives/i.test(x)));
  const LIGNE = /(^|[\r\n])F\d{5}[A-Z];[^;\r\n]{1,20}([\r\n;]|$)/;
  for (const f of fichiers.filter((x) => !x.startsWith('tests/') && x !== 'pilotage/journal.md')) {
    const tampon = readFileSync(join(RACINE, f));
    if (tampon.includes(0)) continue; // binaire (zip, image, base)
    assert.ok(!LIGNE.test(tampon.toString('utf8')), 'ligne de la table des forêts dans ' + f);
  }
  assert.ok(!LIGNE.test(qgsDuDepot()), 'vision.qgz');
  assert.ok(!LIGNE.test(JSON.stringify(STYLES_ONF)));
  const dossierPlugin = readdirSync(join(RACINE, 'plugin'));
  assert.ok(!dossierPlugin.includes('donnees'));
});

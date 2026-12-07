// SPDX-License-Identifier: GPL-3.0-or-later
// Mission 060 : les codes des forêts publiques (CODE_FRT) livrés avec le plugin et avec le projet modèle, sans zip.
// Décisions de Pascal du 7 décembre 2026 (fiche pilotage/missions/060-codes-forets-livres.md) : table publique de deux colonnes
// (ID_NAT_FRT;CODE_FRT, forêts AS et DO, 17 125 lignes) versée à plugin/donnees/codes_forets_onf.csv ; le plugin l'embarque dans un module
// généré et remplit codes_forets.gpkg à l'ouverture s'il est vide, par le MÊME chemin que l'import d'un CSV de zip (057) ; une table non
// vide n'est jamais écrasée ; aucun texte nouveau à l'agent. Les faux ci-dessous ne prouvent rien sur le Samsung (échantillon terrain).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import * as L from '../plugin/vision-logique.mjs';
import { FICHIERS_PLUGIN, genererCodesForets, empaqueter } from '../plugin/empaqueter.mjs';
import { ecrireGpkgCodes } from '../outils/projet-modele.mjs';
import { nomsDuZip } from '../outils/zips-projet-modele.mjs';

const ici = dirname(fileURLToPath(import.meta.url));
const lire = (f) => readFileSync(join(ici, '..', f), 'utf8');
const CSV = lire('plugin/donnees/codes_forets_onf.csv');

const ID = '6f1c2a4e-8b3d-4e5f-9a7b-1c2d3e4f5a6b';
const PROJET = '/sdcard/QField/vision';
const ACTUEL = PROJET + '/vision-imports/_cache-onf/actuel/codes_forets.gpkg';
const DATE = new Date(2026, 11, 7, 9, 0, 0);
const H = L.cacheHorodatage(DATE);

// ---------------------------------------------------------------------------------------------- le CSV versé (public)
test('CSV versé : deux colonnes ID_NAT_FRT;CODE_FRT seulement, aucun libellé, aucun régime, aucune ligne de plus de deux colonnes', () => {
  const lignes = CSV.replace(/^﻿/, '').split('\r\n');
  assert.equal(lignes[0], 'ID_NAT_FRT;CODE_FRT');
  assert.equal(lignes[lignes.length - 1], '', 'fin de fichier par CRLF');
  assert.ok(!/LIBELLE|REGIME|\bPR\b/i.test(lignes[0]));
  for (let i = 1; i < lignes.length - 1; i++) {
    const c = lignes[i].split(';');
    assert.equal(c.length, 2, 'ligne ' + (i + 1) + ' : ' + c.length + ' colonnes');
    assert.match(c[0], /^F\d{5}[A-Z]$/, 'identifiant ligne ' + (i + 1));
    assert.ok(c[1] !== '' && !/["\r\n]/.test(c[1]));
  }
  assert.ok(CSV.startsWith('﻿'), 'UTF-8 avec BOM');
  assert.ok(!/(^|[^\r])\n/.test(CSV), 'CRLF partout');
});

test('CSV versé : 17 125 forêts publiques (régimes AS et DO), identifiants uniques, lu sans erreur par l\'analyse de la 057', () => {
  const a = L.analyserCodesForets(CSV, 'codes_forets_onf.csv');
  assert.equal(a.ok, true, a.message);
  assert.equal(a.nombre, 17125);
  assert.equal(L.reconnaitreCodesForets(CSV), 'table');
});

test('CSV versé : l\'empreinte de la livraison du 7 décembre 2026 (aucune ligne PR ni libellé n\'a pu s\'y glisser)', () => {
  assert.equal(createHash('sha256').update(readFileSync(join(ici, '..', 'plugin/donnees/codes_forets_onf.csv'))).digest('hex'),
    'd9bff7ec0de3fc1a5112cfe18bd29fc0b8274f614b4061c76e6584335a312ac8');
});

// ---------------------------------------------------------------------------------------------- le module généré
test('module généré plugin/vision-codes-forets.mjs : identique à ce que genererCodesForets() produit, et au CSV versé', async () => {
  assert.equal(lire('plugin/vision-codes-forets.mjs'), genererCodesForets());
  const m = await import('../plugin/vision-codes-forets.mjs');
  assert.equal(m.CODES_FORETS_ONF, CSV, 'texte du CSV, BOM et CRLF compris');
  assert.match(lire('plugin/vision-codes-forets.mjs'), /^\/\/ SPDX-License-Identifier: GPL-3\.0-or-later/);
  assert.match(lire('plugin/vision-codes-forets.mjs'), /FICHIER GÉNÉRÉ/);
  assert.ok(!/^import /m.test(lire('plugin/vision-codes-forets.mjs')), 'module pur, sans import');
});

test('module généré : embarqué dans plugin-vision.zip (QField ne lit pas le dossier du plugin), le dossier donnees/ n\'y est pas', () => {
  assert.ok(FICHIERS_PLUGIN.includes('vision-codes-forets.mjs'));
  assert.ok(!FICHIERS_PLUGIN.some((f) => f.startsWith('donnees')));
  const d = mkdtempSync(join(tmpdir(), 'vision-060-'));
  try {
    const r = empaqueter(d);
    const noms = nomsDuZip(readFileSync(r.chemin));
    assert.ok(noms.includes('vision-codes-forets.mjs'));
    assert.ok(!noms.some((n) => /\.csv$/i.test(n)));
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('Vision.qml : importe le module et le passe à l\'ouverture (demarrerProjet), sans le lire dans le dossier du plugin', () => {
  const q = lire('plugin/Vision.qml');
  assert.match(q, /import "vision-codes-forets\.mjs" as CodesForets/);
  const i = q.indexOf('Logique.demarrerProjet(');
  const corps = q.substring(i, q.indexOf('servicesCache()));', i));
  assert.match(corps, /codesEmbarques:\s*CodesForets\.CODES_FORETS_ONF/);
});

test('version du plugin : 0.13.0 (mission 060), constante et metadata.txt', () => {
  assert.equal(L.VERSION, '0.13.0');
  assert.match(lire('plugin/metadata.txt'), /^version=0\.13\.0$/m);
});

// ---------------------------------------------------------------------------------------------- projet-vision.zip : table remplie
test('ecrireGpkgCodes : GeoPackage « attributes », table codes_forets (fid, ID_NAT_FRT, CODE_FRT) remplie dans l\'ordre du CSV', () => {
  const d = mkdtempSync(join(tmpdir(), 'vision-060-'));
  try {
    // Identifiants inventés (forme F99xxxZ), absents de la table publique : aucun vrai identifiant de l'ONF dans les tests.
    const entrees = [{ id: 'F99001Z', code: 'ESSAI&B' }, { id: 'F99002Z', code: 'AUTRE' }];
    for (const e of entrees) assert.ok(!CSV.includes(e.id + ';'), e.id + ' est dans le CSV versé');
    const f = join(d, 'codes_forets.gpkg');
    ecrireGpkgCodes(f, entrees);
    const db = new DatabaseSync(f, { readOnly: true });
    try {
      assert.deepEqual(db.prepare('SELECT table_name, data_type FROM gpkg_contents').all().map((x) => ({ ...x })), [{ table_name: 'codes_forets', data_type: 'attributes' }]);
      assert.deepEqual(db.prepare('PRAGMA table_info(codes_forets)').all().map((x) => x.name), ['fid', 'ID_NAT_FRT', 'CODE_FRT']);
      assert.deepEqual(db.prepare('SELECT ID_NAT_FRT AS id, CODE_FRT AS code FROM codes_forets ORDER BY fid').all().map((x) => ({ ...x })), entrees);
      assert.equal(db.prepare('SELECT count(*) AS n FROM gpkg_geometry_columns').get().n, 0);
      assert.equal(db.prepare('PRAGMA journal_mode').get().journal_mode, 'delete');
    } finally { db.close(); }
  } finally { rmSync(d, { recursive: true, force: true }); }
});

// ---------------------------------------------------------------------------------------------- remplissage à l'ouverture (faux QField)
const PETIT = '﻿ID_NAT_FRT;CODE_FRT\r\nF99001A;ESSAI&A\r\nf99002b;ESSAI&B\r\nF99003C;TROIS\r\n';

function faux({ panne = {}, table = null, projet = 'valide' } = {}) {
  const disque = new Map();
  const journal = [];
  if (table !== null) disque.set(ACTUEL, { n: table, champs: ['ID_NAT_FRT', 'CODE_FRT'] });
  const couche = projet === 'absente' ? null : {
    isValid: projet === 'valide' && table !== null, n: table || 0, rechargements: 0, fichier: ACTUEL, fields: { names: ['fid', 'ID_NAT_FRT', 'CODE_FRT'] },
    reload() {
      this.rechargements++;
      if (!this.isValid) return;
      const x = disque.get(this.fichier);
      if (!x) { this.isValid = false; this.n = 0; } else this.n = x.n;
    },
  };
  const ctx = {
    visionId: ID, dossierProjet: PROJET, horodatage: H, date: DATE,
    ecrireFichier(chemin, texte) { journal.push('écrit ' + chemin); disque.set(chemin, texte); return true; },
    effacerFichier(chemin) { journal.push('effacé ' + chemin); disque.delete(chemin); return true; },
    existe: (chemin) => disque.has(chemin),
    ouvrirCouche(uri, nom) {
      journal.push('ouvert ' + uri);
      const d = disque.get(uri.split('|')[0]);
      if (d === undefined) return { isValid: false };
      if (typeof d === 'string') {
        const lignes = d.split('\n').filter((x) => x !== '');
        return { isValid: true, n: lignes.length - 1, fields: { names: lignes[0].replace(/"/g, '').split(',') }, nom };
      }
      return { isValid: true, n: d.n, fields: { names: d.champs }, nom };
    },
    creerIterateur(l) { let i = 0; return { hasNext: () => i < l.n, next: () => { i++; return {}; }, close() {} }; },
    reecrireCouche(l, cible) { journal.push('réécrit ' + cible); if (panne.reecrire) return ''; disque.set(cible, { n: l.n, champs: [].concat(l.fields.names) }); return cible; },
    renommer(de, vers) {
      journal.push('renommé ' + de + ' -> ' + vers);
      if (!disque.has(de)) return false;
      disque.set(vers, disque.get(de)); disque.delete(de); return true;
    },
    recharger(l) { l.reload(); },
    coucheCodes: () => couche,
    codesEmbarques: PETIT,
  };
  return { ctx, disque, journal, couche };
}

const demarrer = (f) => {
  const reglages = new Map();
  return L.demarrerProjet(Object.assign(f.ctx, {
    variables: { vision_id: ID }, dossierProjet: PROJET,
    reglages: { value: (k, d) => (reglages.has(k) ? reglages.get(k) : d), setValue: (k, v) => reglages.set(k, v) },
    chargerCouche: () => null, maintenant: () => DATE,
  }));
};

test('ouverture, table absente : la table embarquée est écrite à actuel/ (3 forêts), sans texte pour l\'agent', () => {
  const f = faux({ table: null });
  const r = demarrer(f);
  assert.equal(f.disque.get(ACTUEL).n, 3);
  assert.equal(r.codes.rempli, true);
  assert.equal(r.codes.nombre, 3);
  assert.ok(!/Codes des forêts/.test(r.message), 'aucun texte nouveau : ' + r.message);
  assert.ok(!f.disque.has(PROJET + '/vision-imports/_cache-onf/' + H + '/codes_forets.csv'), 'CSV de travail effacé');
});

test('ouverture, table vide (appareil en service après mise à jour du plugin seul) : remplie, couche du projet rechargée, aucun texte', () => {
  const f = faux({ table: 0 });
  const r = demarrer(f);
  assert.equal(f.disque.get(ACTUEL).n, 3);
  assert.equal(f.couche.n, 3, 'la couche du projet affiche la nouvelle table');
  assert.ok(f.couche.rechargements >= 1);
  assert.equal(r.codes.rempli, true);
  assert.ok(!/Codes des forêts/.test(r.message));
});

test('ouverture, table vide mais couche du projet absente (ancien vision.qgz) : remplie quand même, par une lecture du fichier', () => {
  const f = faux({ table: 0, projet: 'absente' });
  demarrer(f);
  assert.equal(f.disque.get(ACTUEL).n, 3);
});

test('ouverture, table NON vide : jamais écrasée, rien n\'est écrit, renommé ni ouvert pour elle (ouverture non ralentie)', () => {
  const f = faux({ table: 7 });
  const r = demarrer(f);
  assert.equal(f.disque.get(ACTUEL).n, 7);
  assert.deepEqual(f.journal.filter((x) => x.includes('codes_forets')), []);
  assert.equal(r.codes.rempli, false);
});

test('ouverture, table non vide et couche du projet absente : lue une fois pour le savoir, jamais écrasée', () => {
  const f = faux({ table: 7, projet: 'absente' });
  demarrer(f);
  assert.equal(f.disque.get(ACTUEL).n, 7);
  assert.ok(!f.journal.some((x) => /^(écrit|renommé|réécrit|effacé)/.test(x) && x.includes('codes_forets')), f.journal.join(' | '));
});

test('ouverture, table issue d\'un zip plus récent (autre nombre de lignes) : gardée telle quelle', () => {
  const f = faux({ table: 12000 });
  demarrer(f);
  assert.equal(f.disque.get(ACTUEL).n, 12000);
});

test('ouverture, écriture refusée : table vide gardée ou créée, aucun texte pour l\'agent, une note de diagnostic', () => {
  const f = faux({ table: 0, panne: { reecrire: true } });
  const r = demarrer(f);
  assert.equal(f.disque.get(ACTUEL).n, 0, 'ancienne table (vide) intacte');
  assert.equal(r.codes.rempli, false);
  assert.ok(!/Codes des forêts/.test(r.message), 'silence : ' + r.message);
  assert.ok(r.cache.notes.some((x) => /codes des forêts/.test(x)), JSON.stringify(r.cache && r.cache.notes));
});

test('ouverture, table absente et écriture refusée : la table vide est créée comme avant (057), silence', () => {
  const f = faux({ table: null, panne: { reecrire: true } });
  const r = demarrer(f);
  assert.equal(r.codes.rempli, false);
  assert.ok(!/Codes des forêts/.test(r.message));
});

test('ouverture sans table embarquée (ctx.codesEmbarques absent) : comportement de la 057 inchangé (table vide créée)', () => {
  const f = faux({ table: null });
  delete f.ctx.codesEmbarques;
  demarrer(f);
  assert.deepEqual(f.disque.get(ACTUEL), { n: 0, champs: ['ID_NAT_FRT', 'CODE_FRT'] });
});

test('table embarquée illisible (contrôles de la 057) : refus silencieux, rien d\'écrit sur la table', () => {
  const f = faux({ table: 0 });
  f.ctx.codesEmbarques = '﻿ID_NAT_FRT;CODE_FRT\r\nF1;A\r\nF1;B\r\n';
  const r = demarrer(f);
  assert.equal(f.disque.get(ACTUEL).n, 0);
  assert.equal(r.codes.rempli, false);
  assert.ok(!/Codes des forêts/.test(r.message));
});

test('le même chemin que l\'import d\'un zip : la table embarquée passe par importerCodesForets (bascule par renommage)', () => {
  const f = faux({ table: 0 });
  demarrer(f);
  assert.ok(f.journal.some((x) => /^renommé .*codes_forets\.gpkg -> .*codes_forets\.avant\.gpkg$/.test(x)), f.journal.join(' | '));
  assert.ok(f.journal.some((x) => /^renommé .*codes_forets\.gpkg -> .*\/actuel\/codes_forets\.gpkg$/.test(x)));
});

test('un CSV de zip remplace toujours la table embarquée (057 gardée)', () => {
  const f = faux({ table: 0 });
  demarrer(f);
  const r = L.importerCodesForets(Object.assign({}, f.ctx, { texte: '﻿ID_NAT_FRT;CODE_FRT\r\nF77001A;UN\r\nF77002B;DEUX\r\n', nomFichier: 'Export.csv', horodatage: L.cacheHorodatage(new Date(2026, 11, 8, 9, 0, 0)) }));
  assert.equal(r.ok, true, r.message);
  assert.equal(r.precedente, 3);
  assert.equal(f.disque.get(ACTUEL).n, 2);
});

test('vrai CSV embarqué : 17 125 forêts écrites à l\'ouverture, temps de la logique pure sous 5 s sur le poste', async () => {
  const { CODES_FORETS_ONF } = await import('../plugin/vision-codes-forets.mjs');
  const f = faux({ table: 0 });
  f.ctx.codesEmbarques = CODES_FORETS_ONF;
  const t0 = Date.now();
  const r = demarrer(f);
  const ms = Date.now() - t0;
  assert.equal(r.codes.rempli, true);
  assert.equal(r.codes.nombre, 17125);
  assert.equal(f.disque.get(ACTUEL).n, 17125);
  assert.ok(ms < 5000, ms + ' ms');
});

// Réserve de relecture : en reprise bloquée, l'objet de remplissage n'a pas de champ `note` ; aucune note « undefined » ne doit entrer au diagnostic.
test('ouverture, reprise en cours (renommage refusé) : aucune note indéfinie ni vide dans les notes de diagnostic', () => {
  const f = faux({ table: null });
  const AVANT = PROJET + '/vision-imports/_cache-onf/' + H + '/codes_forets.avant.gpkg';
  f.disque.set(AVANT, { n: 3, champs: ['ID_NAT_FRT', 'CODE_FRT'] });
  const reglages = new Map([[L.cleRegistre(ID) + '/reprise-codes', JSON.stringify({ horodatage: H })]]);
  const rn = f.ctx.renommer;
  f.ctx.renommer = (de, vers) => (vers === ACTUEL ? false : rn(de, vers));
  const r = L.demarrerProjet(Object.assign(f.ctx, {
    variables: { vision_id: ID }, dossierProjet: PROJET,
    reglages: { value: (k, d) => (reglages.has(k) ? reglages.get(k) : d), setValue: (k, v) => reglages.set(k, v) },
    chargerCouche: () => null, maintenant: () => DATE,
  }));
  assert.equal(r.codes.raison, 'reprise en cours');
  assert.ok(r.cache.notes.length > 0);
  for (const n of r.cache.notes) assert.ok(typeof n === 'string' && n !== '', 'note invalide : ' + String(n));
});

test('remplirCodesForets, table illisible au comptage : raison exacte (pas « table non vide »), rien n\'est touché', () => {
  const f = faux({ table: 5 });
  f.ctx.creerIterateur = () => { throw new Error('iterateur en panne'); };
  const r = L.remplirCodesForets(Object.assign(f.ctx, { horodatage: H }));
  assert.equal(r.rempli, false);
  assert.equal(r.raison, 'table illisible ou non vide : non touchée');
  assert.equal(r.note, '', 'jamais à l\'écran ni en note');
  assert.equal(f.disque.get(ACTUEL).n, 5);
  assert.deepEqual(f.journal.filter((x) => /^(écrit|renommé|réécrit|effacé)/.test(x)), []);
});

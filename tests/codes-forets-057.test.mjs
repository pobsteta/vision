// SPDX-License-Identifier: GPL-3.0-or-later
// Mission 057, temps 2 : codes courts des forêts de l'ONF (CODE_FRT) sur la couche « Forêts publiques (© ONF) ».
// Contrat : docs/referentiels/codes-forets-onf.md (§ 6 à 8 ; décisions de Pascal du 30 novembre 2026 : voie (c), dossier
// _cache-onf/actuel/, colonnes ID_NAT_FRT et CODE_FRT seulement, textes du § 7, mode ancien sans code). Aucune donnée de l'ONF :
// tout le CSV ci-dessous est INVENTÉ (même forme que l'export : BOM, CRLF, « ; », « & »). Un vert ne prouve rien sur le Samsung
// (faux QField) : l'effet à l'écran (get_feature dans l'étiquette, saveVectorLayerAs d'une table sans géométrie) est à l'échantillon terrain.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { inflateRawSync } from 'node:zlib';
import * as L from '../plugin/vision-logique.mjs';
import { STYLES_ONF } from '../plugin/vision-styles-onf.mjs';
import { ecrireQgs, ecrireGpkgCodesVide } from '../outils/projet-modele.mjs';
import { ecrireZip } from './recette/essai/zip-ecrire.mjs';

const ici = dirname(fileURLToPath(import.meta.url));
const lire = (f) => readFileSync(join(ici, '..', f), 'utf8');

const ID = '6f1c2a4e-8b3d-4e5f-9a7b-1c2d3e4f5a6b';
const PROJET = '/sdcard/QField/vision';
const IMPORTS = PROJET + '/vision-imports';
const CACHE = IMPORTS + '/_cache-onf';
const ACTUEL = CACHE + '/actuel/codes_forets.gpkg';
const DATE = new Date(2026, 10, 30, 9, 0, 0);
const H = L.cacheHorodatage(DATE);
const GEN = CACHE + '/' + H;
const TABLE_ACTUELLE = ACTUEL;

// ---------------------------------------------------------------------------------------------- CSV inventé
const ENTETE = ['ID_NAT_FRT', 'CODE_FRT', 'LIBELLE_STRICT', 'LIBELLE_USAGE', 'REGIME'];
const LIGNES = [
  ['FTEST01A', 'TESTA', 'Forêt domaniale de Test', 'Test', 'DO'],
  ['FTEST02B', 'TEST&B', 'Forêt communale; des « Essais »', 'Essais', 'AS'],
  ['FTEST03C', 'AB&CD', 'Bois d\'essai', 'Essai', 'PR'],
  ['FTEST04D', 'ZED', 'Forêt de Zed', 'Zed', 'DO'],
];
function csv({ bom = true, eol = '\r\n', entete = ENTETE, lignes = LIGNES, finale = true, sep = ';' } = {}) {
  const champ = (v) => (/[;"\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v);
  const l = [entete.join(sep)].concat(lignes.map((r) => r.map(champ).join(sep)));
  return (bom ? '﻿' : '') + l.join(eol) + (finale ? eol : '');
}
const ATTENDU = LIGNES.map((r) => ({ id: r[0], code: r[1] }));
const REFUS_FIN = ' La table précédente est gardée.';

// ---------------------------------------------------------------------------------------------- analyse du CSV
test('reconnaissance par l\'en-tête : table, incomplet, autre', () => {
  assert.equal(L.reconnaitreCodesForets(csv()), 'table');
  assert.equal(L.reconnaitreCodesForets(csv({ entete: ENTETE.map((x) => x.toLowerCase()) })), 'table', 'sans casse');
  assert.equal(L.reconnaitreCodesForets(csv({ entete: ['CODE_FRT', 'REGIME', 'ID_NAT_FRT'], lignes: [] })), 'table', 'ordre libre');
  assert.equal(L.reconnaitreCodesForets('ID_NAT_FRT;REGIME\r\nF1;DO\r\n'), 'incomplet');
  assert.equal(L.reconnaitreCodesForets('CODE_FRT;REGIME\r\nF1;DO\r\n'), 'incomplet');
  assert.equal(L.reconnaitreCodesForets('nom;valeur\r\na;1\r\n'), null);
  assert.equal(L.reconnaitreCodesForets(''), null);
  assert.equal(L.reconnaitreCodesForets('﻿'), null);
});

test('nominal : BOM + CRLF + « ; » : N entrées, « & » tel quel, identifiants en majuscules', () => {
  const r = L.analyserCodesForets(csv(), 'Export_forets_actives.csv');
  assert.equal(r.ok, true);
  assert.equal(r.nombre, 4);
  assert.deepEqual(r.entrees, ATTENDU);
  assert.equal(r.entrees[1].code, 'TEST&B');
});

for (const [nom, opts] of [
  ['sans BOM', { bom: false }], ['LF seul', { eol: '\n' }], ['CR seul', { eol: '\r' }], ['dernière ligne sans fin de ligne', { finale: false }],
  ['séparateur virgule', { sep: ',' }],
]) {
  test('même résultat : ' + nom, () => {
    const r = L.analyserCodesForets(csv(opts), 'x.csv');
    assert.equal(r.ok, true, JSON.stringify(r));
    assert.deepEqual(r.entrees, ATTENDU);
  });
}

test('lignes vides (au milieu, à la fin) ignorées ; en-tête en minuscules, colonnes dans un autre ordre, colonnes en plus', () => {
  const t = 'code_frt;extra;id_nat_frt\r\nTESTA;x;ftest01a\r\n\r\nTEST&B;y;FTEST02B\r\n\r\n';
  const r = L.analyserCodesForets(t, 'x.csv');
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual(r.entrees, [{ id: 'FTEST01A', code: 'TESTA' }, { id: 'FTEST02B', code: 'TEST&B' }]);
});

test('espaces autour des valeurs retirés ; « ; » et saut de ligne entre guillemets ne coupent pas la ligne', () => {
  const t = 'ID_NAT_FRT;CODE_FRT;LIBELLE_STRICT\r\n  FTEST01A ; TESTA ;"a;b\r\nc ""d"""\r\nFTEST02B;ZED;z\r\n';
  const r = L.analyserCodesForets(t, 'x.csv');
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual(r.entrees, [{ id: 'FTEST01A', code: 'TESTA' }, { id: 'FTEST02B', code: 'ZED' }]);
});

test('refus : colonne CODE_FRT ou ID_NAT_FRT absente (texte validé)', () => {
  const a = L.analyserCodesForets('ID_NAT_FRT;REGIME\r\nF1;DO\r\n', 'Export.csv');
  assert.equal(a.ok, false);
  assert.equal(a.message, 'Codes des forêts ONF : la colonne CODE_FRT manque dans « Export.csv ».' + REFUS_FIN);
  const b = L.analyserCodesForets('CODE_FRT;REGIME\r\nF1;DO\r\n', 'Export.csv');
  assert.equal(b.message, 'Codes des forêts ONF : la colonne ID_NAT_FRT manque dans « Export.csv ».' + REFUS_FIN);
});

test('refus : fichier sans forêt (en-tête seul, ou lignes vides)', () => {
  for (const t of ['ID_NAT_FRT;CODE_FRT\r\n', '﻿ID_NAT_FRT;CODE_FRT', 'ID_NAT_FRT;CODE_FRT\r\n\r\n\r\n']) {
    const r = L.analyserCodesForets(t, 'Export.csv');
    assert.equal(r.ok, false);
    assert.equal(r.message, 'Codes des forêts ONF : « Export.csv » ne contient aucune forêt.' + REFUS_FIN);
  }
});

test('refus : ligne incomplète, numéro de ligne exact (en-tête = ligne 1)', () => {
  const t = csv({ lignes: [LIGNES[0], LIGNES[1], ['FTEST03C', 'AB&CD', 'x']] }); // 3 colonnes au lieu de 5, ligne 4
  const r = L.analyserCodesForets(t, 'Export.csv');
  assert.equal(r.ok, false);
  assert.equal(r.message, 'Codes des forêts ONF : ligne 4 incomplète (3 colonnes au lieu de 5).' + REFUS_FIN);
});

test('refus : guillemet non fermé = ligne incomplète', () => {
  const t = 'ID_NAT_FRT;CODE_FRT\r\nFTEST01A;TESTA\r\nFTEST02B;"TEST\r\nFTEST03C;AB\r\n';
  const r = L.analyserCodesForets(t, 'Export.csv');
  assert.equal(r.ok, false);
  assert.match(r.message, /^Codes des forêts ONF : ligne 3 incomplète \(\d colonne/);
  assert.ok(r.message.endsWith(REFUS_FIN));
});

test('refus : ligne avec trop de colonnes (texte à valider par Pascal)', () => {
  const r = L.analyserCodesForets('ID_NAT_FRT;CODE_FRT\r\nFTEST01A;TESTA;x\r\n', 'Export.csv');
  assert.equal(r.ok, false);
  assert.equal(r.message, 'Codes des forêts ONF : ligne 2 inattendue (3 colonnes au lieu de 2).' + REFUS_FIN);
});

test('refus : code vide (ou fait d\'espaces), numéro de ligne exact', () => {
  for (const vide of ['', '   ']) {
    const r = L.analyserCodesForets(csv({ lignes: [LIGNES[0], ['FTEST02B', vide, 'x', 'y', 'DO']] }), 'Export.csv');
    assert.equal(r.ok, false);
    assert.equal(r.message, 'Codes des forêts ONF : ligne 3, le code CODE_FRT est vide.' + REFUS_FIN);
  }
});

test('refus : identifiant en double (même en changeant la casse), les deux lignes sont dites', () => {
  const r = L.analyserCodesForets(csv({ lignes: [LIGNES[0], LIGNES[1], ['ftest01a', 'AUTRE', 'x', 'y', 'DO']] }), 'Export.csv');
  assert.equal(r.ok, false);
  assert.equal(r.message, 'Codes des forêts ONF : l\'identifiant FTEST01A apparaît deux fois (lignes 2 et 4).' + REFUS_FIN);
});

test('refus : identifiant vide', () => {
  const r = L.analyserCodesForets(csv({ lignes: [['', 'TESTA', 'x', 'y', 'DO']] }), 'Export.csv');
  assert.equal(r.ok, false);
  assert.equal(r.message, 'Codes des forêts ONF : ligne 2, l\'identifiant ID_NAT_FRT est vide.' + REFUS_FIN);
});

test('17 709 lignes générées : analyse et normalisation sous 2 s, sans perte', () => {
  const lignes = [];
  for (let i = 0; i < 17709; i++) lignes.push(['F' + String(i).padStart(5, '0') + 'I', 'C' + i + '&A', 'Forêt ' + i, 'Usage', 'DO']);
  const t = csv({ lignes });
  const debut = Date.now();
  const r = L.analyserCodesForets(t, 'Export.csv');
  const n = L.csvCodesForets(r.entrees);
  assert.ok(Date.now() - debut < 2000, 'trop lent : ' + (Date.now() - debut) + ' ms');
  assert.equal(r.nombre, 17709);
  assert.equal(n.split('\n').length, 17709 + 2); // en-tête + lignes + fin de ligne finale
});

test('CSV normalisé : UTF-8 sans BOM, LF, virgule, tout entre guillemets, « " » doublés, « & » et accents intacts ; relu = entrée', () => {
  const entrees = [{ id: 'F1', code: 'A&B' }, { id: 'F2', code: 'dit "oui"; é' }];
  const n = L.csvCodesForets(entrees);
  assert.equal(n, '"ID_NAT_FRT","CODE_FRT"\n"F1","A&B"\n"F2","dit ""oui""; é"\n');
  assert.ok(!n.includes('\r') && !n.includes('﻿'));
  const r = L.analyserCodesForets(n, 'x.csv');
  assert.equal(r.ok, true);
  assert.deepEqual(r.entrees, entrees);
  assert.equal(L.csvCodesForets([]), '"ID_NAT_FRT","CODE_FRT"\n');
});

// ---------------------------------------------------------------------------------------------- textes validés
test('textes de réussite (§ 7) : date de l\'import, remplacement', () => {
  assert.equal(L.messageCodesForetsReussi(17709, DATE, 0), 'Codes des forêts ONF : 17 709 forêts (table du 30/11/2026).');
  assert.equal(L.messageCodesForetsReussi(17709, DATE, 17650), 'Codes des forêts ONF : 17 709 forêts (table du 30/11/2026), à la place de la précédente (17 650 forêts).');
  assert.equal(L.messageCodesForetsReussi(1, DATE, 0), 'Codes des forêts ONF : 1 forêt (table du 30/11/2026).');
  assert.equal(L.TEXTES_CODES_FRT.echecLocal, 'Codes des forêts ONF : enregistrement impossible.' + REFUS_FIN);
});

// ---------------------------------------------------------------------------------------------- chemins et gardes
test('chemins : table à chemin fixe _cache-onf/actuel/codes_forets.gpkg ; source du projet relative', () => {
  assert.equal(L.CODES_FRT.table, 'codes_forets');
  assert.deepEqual(L.CODES_FRT.colonnes, ['ID_NAT_FRT', 'CODE_FRT']);
  assert.equal(L.codesForetsSourceProjet(), './vision-imports/_cache-onf/actuel/codes_forets.gpkg|layername=codes_forets');
  const p = L.codesForetsChemins(PROJET, H);
  assert.equal(p.actuel, ACTUEL);
  assert.equal(p.nouveau, GEN + '/codes_forets.gpkg');
  assert.equal(p.sauvegarde, GEN + '/codes_forets.avant.gpkg');
  assert.equal(p.csv, GEN + '/codes_forets.csv');
  assert.equal(L.codesForetsChemins('', H), null);
  assert.equal(L.codesForetsChemins(PROJET, 'pas-un-horodatage'), null);
});

test('gardes : le cache ONF et « Vider le cache ONF » ne touchent jamais la table des codes ; la table a sa garde', () => {
  for (const f of ['codes_forets.gpkg', 'codes_forets.avant.gpkg', 'codes_forets.csv']) {
    for (const d of ['actuel', H]) {
      assert.equal(L.peutToucherCache(`${CACHE}/${d}/${f}`, IMPORTS), false, 'peutToucherCache ' + d + '/' + f);
      assert.equal(L.peutRenommerCache(`${CACHE}/${d}/${f}`, IMPORTS), false, 'peutRenommerCache ' + d + '/' + f);
    }
  }
  assert.ok(!L.CACHE_ONF.couches.some((c) => c.couche === 'codes_forets'));
  assert.equal(L.peutToucherCodes(ACTUEL, IMPORTS), true);
  assert.equal(L.peutToucherCodes(`${GEN}/codes_forets.gpkg`, IMPORTS), true);
  assert.equal(L.peutToucherCodes(`${GEN}/codes_forets.avant.gpkg`, IMPORTS), true);
  assert.equal(L.peutToucherCodes(`${GEN}/codes_forets.csv`, IMPORTS), true);
  assert.equal(L.peutToucherCodes(`${CACHE}/actuel/codes_forets.csv`, IMPORTS), false, 'actuel : le GeoPackage seul');
  assert.equal(L.peutToucherCodes(`${CACHE}/actuel/FOR_PUBL_FR.gpkg`, IMPORTS), false);
  assert.equal(L.peutToucherCodes(`${CACHE}/${H}/FOR_PUBL_FR.gpkg`, IMPORTS), false);
  assert.equal(L.peutToucherCodes(`${IMPORTS}/codes_forets.gpkg`, IMPORTS), false);
  assert.equal(L.peutToucherCodes(`${CACHE}/../codes_forets.gpkg`, IMPORTS), false);
  assert.equal(L.peutToucherCodes(`${CACHE}/actuel/codes_forets.gpkg|layername=codes_forets`, IMPORTS), false);
  assert.equal(L.peutToucherCodes(`${CACHE}/pas-un-horodatage/codes_forets.gpkg`, IMPORTS), false);
});

// ---------------------------------------------------------------------------------------------- faux QField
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
      if (!x) { this.isValid = false; this.n = 0; } else if (!panne.reloadSansEffet) this.n = x.n;
    },
  };
  const ctx = {
    visionId: ID, dossierProjet: PROJET, horodatage: H, date: DATE,
    ecrireFichier(chemin, texte) { journal.push('écrit ' + chemin); if (panne.ecrire === chemin) return false; disque.set(chemin, texte); return true; },
    effacerFichier(chemin) { journal.push('effacé ' + chemin); disque.delete(chemin); return true; },
    existe: (chemin) => disque.has(chemin),
    ouvrirCouche(uri, nom) {
      journal.push('ouvert ' + uri);
      const fichier = uri.split('|')[0];
      const d = disque.get(fichier);
      if (d === undefined) return { isValid: false };
      if (typeof d === 'string') { // un CSV : lignes non vides moins l'en-tête
        const lignes = d.split('\n').filter((x) => x !== '');
        return { isValid: panne.csvIllisible !== true, n: panne.csvNombre !== undefined ? panne.csvNombre : lignes.length - 1, fields: { names: lignes[0].replace(/"/g, '').split(',') }, nom };
      }
      return { isValid: true, n: panne.gpkgNombre !== undefined ? panne.gpkgNombre : d.n, fields: { names: d.champs }, nom };
    },
    creerIterateur(l) { let i = 0; return { hasNext: () => i < l.n, next: () => { i++; return {}; }, close() {} }; },
    reecrireCouche(l, cible) { journal.push('réécrit ' + cible); if (panne.reecrire) return ''; disque.set(cible, { n: l.n, champs: [].concat(l.fields.names) }); return cible; },
    renommer(de, vers) {
      journal.push('renommé ' + de + ' -> ' + vers);
      if ((panne.renommerRate || []).includes(vers)) return false;
      if (!disque.has(de)) return false;
      disque.set(vers, disque.get(de)); disque.delete(de); return true;
    },
    recharger(l) { l.reload(); },
    coucheCodes: () => couche,
  };
  return { ctx, disque, journal, couche };
}
const entrante = (t = csv()) => ({ texte: t, nomFichier: 'Export_forets_actives.csv' });

// ---------------------------------------------------------------------------------------------- import de la table
test('import nominal, première table : écrite à actuel/, CSV de travail effacé, message validé', () => {
  const f = faux({ table: null });
  const r = L.importerCodesForets(Object.assign(f.ctx, entrante()));
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.message, 'Codes des forêts ONF : 4 forêts (table du 30/11/2026).');
  assert.equal(r.nombre, 4);
  assert.deepEqual(f.disque.get(ACTUEL), { n: 4, champs: ['ID_NAT_FRT', 'CODE_FRT'] });
  assert.deepEqual([...f.disque.keys()], [ACTUEL], 'rien d\'autre ne reste sur le disque (CSV, génération, sauvegarde effacés)');
  const ecrit = f.journal.filter((x) => x.startsWith('réécrit '));
  assert.deepEqual(ecrit, ['réécrit ' + GEN + '/codes_forets.gpkg'], 'écrit dans la génération, jamais directement sur actuel/');
});

test('le CSV de travail est normalisé et porte le « & » tel quel (relu par la couche)', () => {
  const f = faux({ table: null });
  let vu = null;
  const ouvrir = f.ctx.ouvrirCouche;
  f.ctx.ouvrirCouche = (uri, nom) => { if (uri.endsWith('.csv')) vu = f.disque.get(uri); return ouvrir(uri, nom); };
  L.importerCodesForets(Object.assign(f.ctx, entrante()));
  assert.equal(vu, L.csvCodesForets(ATTENDU));
  assert.ok(vu.includes('"TEST&B"') && !vu.includes('﻿') && !vu.includes('\r'));
});

test('remplacement : la table précédente est comptée, mise de côté puis effacée ; la couche du projet est rechargée', () => {
  const f = faux({ table: 3 });
  const r = L.importerCodesForets(Object.assign(f.ctx, entrante()));
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.message, 'Codes des forêts ONF : 4 forêts (table du 30/11/2026), à la place de la précédente (3 forêts).');
  assert.equal(f.disque.get(ACTUEL).n, 4);
  assert.equal(f.couche.rechargements, 1);
  assert.equal(f.couche.n, 4, 'la couche du projet affiche la nouvelle table');
  assert.deepEqual([...f.disque.keys()], [ACTUEL]);
  const rn = f.journal.filter((x) => x.startsWith('renommé '));
  assert.deepEqual(rn, ['renommé ' + ACTUEL + ' -> ' + GEN + '/codes_forets.avant.gpkg', 'renommé ' + GEN + '/codes_forets.gpkg -> ' + ACTUEL]);
});

test('toute écriture, renommage ou effacement reste sous la garde de la table (_cache-onf/actuel ou génération, codes_forets.*)', () => {
  const f = faux({ table: 3 });
  L.importerCodesForets(Object.assign(f.ctx, entrante()));
  for (const j of f.journal) {
    const m = /^(écrit|effacé|réécrit|ouvert) ([^|]+)/.exec(j);
    if (m) assert.equal(L.peutToucherCodes(m[2], IMPORTS), true, j);
    const n = /^renommé (.+) -> (.+)$/.exec(j);
    if (n) { assert.equal(L.peutToucherCodes(n[1], IMPORTS), true, j); assert.equal(L.peutToucherCodes(n[2], IMPORTS), true, j); }
  }
});

for (const [nom, csvTexte, attendu] of [
  ['colonne manquante', 'ID_NAT_FRT;REGIME\r\nF1;DO\r\n', 'Codes des forêts ONF : la colonne CODE_FRT manque dans « Export_forets_actives.csv ».' + REFUS_FIN],
  ['code vide', csv({ lignes: [['F1', '', 'x', 'y', 'DO']] }), 'Codes des forêts ONF : ligne 2, le code CODE_FRT est vide.' + REFUS_FIN],
  ['identifiant en double', csv({ lignes: [LIGNES[0], LIGNES[0]] }), 'Codes des forêts ONF : l\'identifiant FTEST01A apparaît deux fois (lignes 2 et 3).' + REFUS_FIN],
]) {
  test('CSV refusé (' + nom + ') : message validé, rien n\'est écrit, l\'ancienne table est intacte', () => {
    const f = faux({ table: 3 });
    const r = L.importerCodesForets(Object.assign(f.ctx, { texte: csvTexte, nomFichier: 'Export_forets_actives.csv' }));
    assert.equal(r.ok, false);
    assert.equal(r.message, attendu);
    assert.deepEqual(f.journal, [], 'aucune écriture ni renommage');
    assert.deepEqual(f.disque.get(ACTUEL), { n: 3, champs: ['ID_NAT_FRT', 'CODE_FRT'] });
  });
}

test('écriture du CSV de travail refusée : message « enregistrement impossible », ancienne table intacte, rien ne traîne', () => {
  const f = faux({ table: 3, panne: { ecrire: GEN + '/codes_forets.csv' } });
  const r = L.importerCodesForets(Object.assign(f.ctx, entrante()));
  assert.equal(r.ok, false);
  assert.equal(r.message, L.TEXTES_CODES_FRT.echecLocal);
  assert.deepEqual([...f.disque.keys()], [ACTUEL]);
  assert.equal(f.disque.get(ACTUEL).n, 3);
});

test('CSV de travail relu avec un autre nombre de lignes : refus, ancienne table intacte, génération effacée', () => {
  const f = faux({ table: 3, panne: { csvNombre: 2 } });
  const r = L.importerCodesForets(Object.assign(f.ctx, entrante()));
  assert.equal(r.ok, false);
  assert.equal(r.message, L.TEXTES_CODES_FRT.echecLocal);
  assert.deepEqual([...f.disque.keys()], [ACTUEL]);
  assert.equal(f.disque.get(ACTUEL).n, 3);
});

test('réécriture en GeoPackage refusée (saveVectorLayerAs rend ""): refus, ancienne table intacte', () => {
  const f = faux({ table: 3, panne: { reecrire: true } });
  const r = L.importerCodesForets(Object.assign(f.ctx, entrante()));
  assert.equal(r.ok, false);
  assert.equal(r.message, L.TEXTES_CODES_FRT.echecLocal);
  assert.deepEqual([...f.disque.keys()], [ACTUEL]);
});

test('GeoPackage relu avec un autre nombre d\'objets : refus, ancienne table intacte', () => {
  const f = faux({ table: 3, panne: { gpkgNombre: 1 } });
  const r = L.importerCodesForets(Object.assign(f.ctx, entrante()));
  assert.equal(r.ok, false);
  assert.equal(f.disque.get(ACTUEL).n, 3);
  assert.deepEqual([...f.disque.keys()], [ACTUEL]);
});

test('bascule : premier renommage refusé (actuel mis de côté) : rien n\'a changé', () => {
  const f = faux({ table: 3, panne: { renommerRate: [GEN + '/codes_forets.avant.gpkg'] } });
  const r = L.importerCodesForets(Object.assign(f.ctx, entrante()));
  assert.equal(r.ok, false);
  assert.equal(r.message, L.TEXTES_CODES_FRT.echecLocal);
  assert.equal(f.disque.get(ACTUEL).n, 3);
  assert.equal(f.couche.n, 3);
});

test('bascule : second renommage refusé : renommage inverse, l\'ancienne table est remise à actuel/', () => {
  const f = faux({ table: 3 });
  // le refus ne vise que le renommage « nouveau -> actuel » : le retour (sauvegarde -> actuel) est aussi vers actuel, on le laisse passer après le premier refus
  let refuse = true;
  const rn = f.ctx.renommer;
  f.ctx.renommer = (de, vers) => { if (vers === ACTUEL && de.endsWith('codes_forets.gpkg') && refuse) { refuse = false; f.journal.push('renommé REFUSÉ ' + de + ' -> ' + vers); return false; } return rn(de, vers); };
  const r = L.importerCodesForets(Object.assign(f.ctx, entrante()));
  assert.equal(r.ok, false);
  assert.equal(r.message, L.TEXTES_CODES_FRT.echecLocal);
  assert.equal(f.disque.get(ACTUEL).n, 3, 'ancienne table revenue');
  assert.ok(!f.disque.has(GEN + '/codes_forets.avant.gpkg'));
});

test('couche du projet rechargée mais affichant une autre table : retour arrière, ancienne table gardée', () => {
  const f = faux({ table: 3, panne: { reloadSansEffet: true } });
  const r = L.importerCodesForets(Object.assign(f.ctx, entrante()));
  assert.equal(r.ok, false);
  assert.equal(r.message, L.TEXTES_CODES_FRT.echecLocal);
  assert.equal(f.disque.get(ACTUEL).n, 3, 'ancienne table remise à actuel/');
  assert.equal(f.couche.n, 3);
});

test('journal SQLite (-wal) à côté de la table actuelle : refus avant toute écriture', () => {
  const f = faux({ table: 3 });
  f.disque.set(ACTUEL + '-wal', 'journal');
  const r = L.importerCodesForets(Object.assign(f.ctx, entrante()));
  assert.equal(r.ok, false);
  assert.equal(r.message, L.TEXTES_CODES_FRT.echecLocal);
  assert.deepEqual(f.journal, []);
});

test('service absent (renommer) : refus sans écriture', () => {
  const f = faux({ table: 3 });
  delete f.ctx.renommer;
  const r = L.importerCodesForets(Object.assign(f.ctx, entrante()));
  assert.equal(r.ok, false);
  assert.deepEqual(f.journal, []);
});

test('ancien vision.qgz (pas de couche-table au projet) : la table est écrite quand même, pour le nouveau vision.qgz', () => {
  const f = faux({ table: null, projet: 'absente' });
  const r = L.importerCodesForets(Object.assign(f.ctx, entrante()));
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(f.disque.get(ACTUEL).n, 4);
});

test('couche-table invalide (fichier créé à l\'instant) : table écrite, pas de reload sur une couche invalide', () => {
  const f = faux({ table: null, projet: 'invalide' });
  const r = L.importerCodesForets(Object.assign(f.ctx, entrante()));
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(f.couche.rechargements, 0);
});

// ---------------------------------------------------------------------------------------------- table vide à l'ouverture
test('ouverture : table vide créée à actuel/ si elle manque (appareils en service), jamais sur un fichier existant', () => {
  const f = faux({ table: null });
  const r = L.creerCodesForetsVide(f.ctx);
  assert.equal(r, '', 'créée');
  assert.deepEqual(f.disque.get(ACTUEL), { n: 0, champs: ['ID_NAT_FRT', 'CODE_FRT'] });
  assert.ok(!f.disque.has(GEN + '/codes_forets.csv'), 'CSV de travail effacé');
  const g = faux({ table: 7 });
  assert.equal(L.creerCodesForetsVide(g.ctx), 'fichier déjà présent');
  assert.equal(g.disque.get(ACTUEL).n, 7);
  assert.deepEqual(g.journal, []);
});

test('ouverture : création refusée = raison rendue, jamais d\'exception', () => {
  const f = faux({ table: null, panne: { reecrire: true } });
  assert.match(L.creerCodesForetsVide(f.ctx), /GeoPackage non écrit/);
  assert.ok(!f.disque.has(ACTUEL));
});

test('demarrerProjet crée la table vide absente (nouvel appareil ou appareil en service)', () => {
  const f = faux({ table: null });
  const reglages = new Map();
  const r = L.demarrerProjet(Object.assign(f.ctx, {
    variables: { vision_id: ID }, dossierProjet: PROJET,
    reglages: { value: (k, d) => (reglages.has(k) ? reglages.get(k) : d), setValue: (k, v) => reglages.set(k, v) },
    chargerCouche: () => null, maintenant: () => DATE,
  }));
  assert.equal(r.actif, true);
  assert.ok(f.disque.has(ACTUEL), 'table créée');
});

// ---------------------------------------------------------------------------------------------- dans un zip importé
const zip = (membres) => ecrireZip(membres.map(([nom, donnees]) => ({ nom: Buffer.from(nom, 'utf8'), donnees: Buffer.from(donnees, 'utf8'), stocke: false, utf8: true })));
function ctxZip(f, membres, nomZip = 'Codes.zip') {
  const textes = Object.fromEntries(membres);
  const reglages = new Map();
  return Object.assign(f.ctx, {
    visionId: ID, dossierProjet: PROJET, nomZip, octets: zip(membres),
    reglages: { value: (k, d) => (reglages.has(k) ? reglages.get(k) : d), setValue: (k, v) => reglages.set(k, v) },
    lireTexte: (z, entree) => (entree in textes ? textes[entree] : null),
    maintenant: () => DATE,
  });
}

test('zip : un CSV de codes seul = importé comme table, message de réussite, aucune « couche » ; registre inchangé', () => {
  const f = faux({ table: null });
  const ctx = ctxZip(f, [['Export_forets_actives.csv', csv()]]);
  const r = L.importerZip(ctx);
  assert.equal(r.message, 'Codes des forêts ONF : 4 forêts (table du 30/11/2026).');
  assert.deepEqual(r.chargees, []);
  assert.equal(r.codes.ok, true);
  assert.equal(f.disque.get(ACTUEL).n, 4);
  assert.equal(ctx.reglages.value(L.cleRegistre(ID), ''), '', 'rien au registre des zips');
});

test('zip : CSV reconnu dans un sous-dossier, nom sans importance (reconnu par l\'en-tête)', () => {
  const f = faux({ table: null });
  const r = L.importerZip(ctxZip(f, [['dossier/liste_quelconque.CSV', csv({ sep: ',' })]]));
  assert.equal(r.codes.ok, true, r.message);
  assert.equal(f.disque.get(ACTUEL).n, 4);
});

test('zip : un .csv qui n\'a pas l\'en-tête attendu n\'est PAS pris pour la table (message habituel du zip sans couche)', () => {
  const f = faux({ table: 3 });
  const r = L.importerZip(ctxZip(f, [['autre.csv', 'nom;valeur\r\na;1\r\n']]));
  assert.match(r.message, /^Aucune couche GeoJSON, Shapefile, GeoPackage ou GeoTIFF dans Codes\.zip\./);
  assert.equal(r.codes, undefined);
  assert.equal(f.disque.get(ACTUEL).n, 3);
  assert.deepEqual(f.journal, []);
});

test('zip : CSV incomplet = refus validé, table précédente gardée, pas de « Aucune couche »', () => {
  const f = faux({ table: 3 });
  const r = L.importerZip(ctxZip(f, [['Export.csv', 'ID_NAT_FRT;REGIME\r\nF1;DO\r\n']]));
  assert.equal(r.message, 'Codes des forêts ONF : la colonne CODE_FRT manque dans « Export.csv ».' + REFUS_FIN);
  assert.equal(r.codes.ok, false);
  assert.equal(f.disque.get(ACTUEL).n, 3);
});

test('zip : deux CSV de codes = refus (texte à valider par Pascal), rien d\'écrit', () => {
  const f = faux({ table: 3 });
  const r = L.importerZip(ctxZip(f, [['a.csv', csv()], ['b.csv', csv()]]));
  assert.equal(r.message, 'Codes des forêts ONF : plusieurs fichiers de codes dans le zip (« a.csv », « b.csv »).' + REFUS_FIN);
  assert.deepEqual(f.journal, []);
  assert.equal(f.disque.get(ACTUEL).n, 3);
});

test('zip avec CSV et couches : le traitement des couches continue (ici : services absents = message habituel), la ligne des codes s\'ajoute', () => {
  const f = faux({ table: null });
  const r = L.importerZip(ctxZip(f, [['UG.geojson', '{"type":"FeatureCollection","features":[]}'], ['Export.csv', csv()]]));
  assert.match(r.message, /Contrôles d'import indisponibles/);
  assert.ok(r.message.split('\n').includes('Codes des forêts ONF : 4 forêts (table du 30/11/2026).'), r.message);
  assert.equal(f.disque.get(ACTUEL).n, 4);
});

test('zip sans CSV : comportement inchangé (pas de clé codes, aucun service de codes appelé)', () => {
  const f = faux({ table: 3 });
  const r = L.importerZip(ctxZip(f, [['UG.geojson', '{"type":"FeatureCollection","features":[]}']]));
  assert.equal(r.codes, undefined);
  assert.deepEqual(f.journal, []);
});

// ---------------------------------------------------------------------------------------------- vision.qgz (projet modèle)
const QGS = ecrireQgs();
const decoder = (s) => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

test('vision.qgz : la couche-table « codes_forets » est déclarée, au chemin fixe, sans géométrie, lecture seule, hors de l\'arbre', () => {
  const m = /<maplayer [^>]*>(?:(?!<\/maplayer>)[\s\S])*?<layername>codes_forets<\/layername>[\s\S]*?<\/maplayer>/.exec(QGS);
  assert.ok(m, 'maplayer codes_forets absent');
  assert.match(m[0], /geometry="No geometry"/);
  assert.match(m[0], /readOnly="1"/);
  assert.match(m[0], /<datasource>\.\/vision-imports\/_cache-onf\/actuel\/codes_forets\.gpkg\|layername=codes_forets<\/datasource>/);
  assert.match(m[0], /<provider encoding="UTF-8">ogr<\/provider>/);
  assert.ok(!/<layer-tree-layer [^>]*codes_forets/.test(QGS), 'la table n\'est pas dans l\'arbre cochable');
  assert.equal(L.codesForetsSourceProjet(), './vision-imports/_cache-onf/actuel/codes_forets.gpkg|layername=codes_forets');
});

test('vision.qgz : l\'étiquette de FOR_PUBL_FR est l\'expression get_feature avec repli sur iidtn_frt ; les deux autres couches inchangées', () => {
  const attendue = L.expressionEtiquetteCodes();
  assert.equal(attendue, 'coalesce(attribute(get_feature(\'codes_forets\',\'ID_NAT_FRT\',upper("iidtn_frt")),\'CODE_FRT\'),"iidtn_frt")');
  const couche = /<maplayer [^>]*>(?:(?!<\/maplayer>)[\s\S])*?<layername>Forêts publiques \(© ONF\)<\/layername>[\s\S]*?<\/maplayer>/.exec(QGS)[0];
  const champs = [...couche.matchAll(/<text-style [^>]*?fieldName="([^"]*)"/g)].map((x) => decoder(x[1]));
  assert.deepEqual(champs, [attendue]);
  assert.match(couche, /<text-style [^>]*isExpression="1"[^>]*fieldName="coalesce\(attribute\(get_feature\('codes_forets','ID_NAT_FRT',upper\(&quot;iidtn_frt&quot;\)\),'CODE_FRT'\),&quot;iidtn_frt&quot;\)"/);
  const parcelles = /<maplayer [^>]*>(?:(?!<\/maplayer>)[\s\S])*?<layername>Parcelles forestières \(© ONF\)<\/layername>[\s\S]*?<\/maplayer>/.exec(QGS)[0];
  assert.ok(!parcelles.includes('get_feature'));
});

test('vision.qgz : le XML reste bien formé (guillemets de l\'expression échappés dans l\'attribut)', () => {
  const attrs = [...QGS.matchAll(/ fieldName="([^"]*)"/g)].map((x) => x[1]);
  for (const a of attrs) assert.ok(!/[<]/.test(a) && !/&(?!quot;|apos;|amp;|lt;|gt;)/.test(a), 'attribut mal échappé : ' + a);
});

test('mode ancien : le style du plugin garde l\'identifiant (aucun get_feature), aucune donnée de l\'ONF dans le style ni le projet', () => {
  assert.ok(!STYLES_ONF.FOR_PUBL_FR.includes('get_feature'));
  assert.match(STYLES_ONF.FOR_PUBL_FR, /fieldName="iidtn_frt"/);
  for (const t of [QGS, lire('plugin/vision-logique.mjs'), lire('plugin/Vision.qml')]) {
    assert.ok(!/MASDOR|F01101I/.test(t), 'donnée réelle de l\'ONF repérée');
  }
});

test('table vide livrée (première installation) : GeoPackage « attributes », table codes_forets (ID_NAT_FRT, CODE_FRT), 0 ligne', () => {
  const d = mkdtempSync(join(tmpdir(), 'vision-codes-'));
  try {
    const f = join(d, 'codes_forets.gpkg');
    ecrireGpkgCodesVide(f);
    const db = new DatabaseSync(f, { readOnly: true });
    try {
      assert.deepEqual(db.prepare('SELECT table_name, data_type FROM gpkg_contents').all().map((x) => ({ ...x })), [{ table_name: 'codes_forets', data_type: 'attributes' }]);
      assert.deepEqual(db.prepare('PRAGMA table_info(codes_forets)').all().map((x) => x.name), ['fid', 'ID_NAT_FRT', 'CODE_FRT']);
      assert.equal(db.prepare('SELECT COUNT(*) AS n FROM codes_forets').get().n, 0);
      assert.equal(db.prepare('SELECT COUNT(*) AS n FROM gpkg_geometry_columns').get().n, 0);
    } finally { db.close(); }
  } finally { rmSync(d, { recursive: true, force: true }); }
});

// ---------------------------------------------------------------------------------------------- Vision.qml, version
test('Vision.qml : services de la table des codes passés à importerZip et à l\'ouverture (couche trouvée par sa marque)', () => {
  const q = lire('plugin/Vision.qml');
  assert.match(q, /function coucheDesCodes\(/);
  assert.match(q, /vision\/codes/);
  const i = q.indexOf('Logique.importerZip({');
  const corps = q.substring(i, q.indexOf('});', i));
  for (const s of ['creerIterateur', 'renommer', 'recharger', 'coucheCodes']) assert.match(corps, new RegExp(s + ':'), s);
});

test('version du plugin : 0.13.0 (mission 057), constante et metadata.txt', () => {
  assert.equal(L.VERSION, '0.13.0');
  assert.match(lire('plugin/metadata.txt'), /^version=0\.13\.0$/m);
});

// Mission 060 (décision de Pascal du 7 décembre 2026, qui revient sur celle du 30 novembre) : le seul CSV de l'ONF versé est la table publique
// plugin/donnees/codes_forets_onf.csv (deux colonnes, forêts AS et DO) ; l'export d'origine n'entre jamais ; aucune donnée réelle hors de
// plugin/donnees/ et du module généré plugin/vision-codes-forets.mjs.
test('aucun CSV ni donnée de l\'ONF dans le dépôt, sauf la table publique plugin/donnees/codes_forets_onf.csv et son module généré', async () => {
  const { execFileSync } = await import('node:child_process');
  const racine = join(ici, '..');
  const fichiers = execFileSync('git', ['ls-files'], { cwd: racine, encoding: 'utf8' }).split('\n').filter(Boolean);
  assert.deepEqual(fichiers.filter((x) => /\.csv$/i.test(x) && !x.startsWith('tests/')), ['plugin/donnees/codes_forets_onf.csv']);
  assert.ok(!fichiers.some((x) => /Export_forets_actives/i.test(x)));
  // Garde de valeur réelle : AUCUN identifiant de la table publique (tous, pas seulement le premier) n'apparaît ailleurs que dans les deux fichiers
  // permis (et tests/, qui n'emploie que des identifiants inventés) : ni dans un fichier texte suivi par git, ni dans le .qgs de vision.qgz.
  const permis = ['plugin/donnees/codes_forets_onf.csv', 'plugin/vision-codes-forets.mjs'];
  const ids = new Set(lire('plugin/donnees/codes_forets_onf.csv').split(/\r?\n/).slice(1).filter((l) => l !== '').map((l) => l.split(';')[0]));
  assert.equal(ids.size, 17125);
  for (const id of ids) assert.match(id, /^F\d{5}[A-Z]$/);
  const trouves = (texte) => [...texte.matchAll(/F\d{5}[A-Z]/g)].map((m) => m[0]).filter((x) => ids.has(x));
  // Exception connue et assumée : pilotage/journal.md est en ajout seul ; deux lignes historiques du 30 novembre 2026 (mission 057) citent
  // F01101I et F08582B. Seules ces deux identifiants sont tolérés, et seulement dans ce fichier ; tout autre identifiant y serait refusé.
  const TOLERES_JOURNAL = new Set(['F01101I', 'F08582B']);
  for (const f of fichiers.filter((x) => !permis.includes(x) && !x.startsWith('tests/'))) {
    const tampon = readFileSync(join(racine, f));
    if (tampon.includes(0)) continue; // fichier binaire (zip, image, base) : non lu comme texte
    let t = trouves(tampon.toString('utf8'));
    if (f === 'pilotage/journal.md') t = t.filter((x) => !TOLERES_JOURNAL.has(x));
    assert.deepEqual(t, [], 'donnée réelle de l\'ONF dans ' + f);
  }
  // Le projet modèle livré : le .qgs contenu dans vision.qgz (zip : on lit l'entrée .qgs).
  const zip = readFileSync(join(racine, 'vision.qgz'));
  let e = zip.length - 22;
  while (e >= 0 && zip.readUInt32LE(e) !== 0x06054b50) e--;
  assert.ok(e >= 0, 'vision.qgz : fin de répertoire introuvable');
  let p = zip.readUInt32LE(e + 16);
  let qgs = null;
  for (let i = 0, n = zip.readUInt16LE(e + 10); i < n; i++) {
    const meth = zip.readUInt16LE(p + 10), taille = zip.readUInt32LE(p + 20);
    const lf = zip.readUInt16LE(p + 28), lx = zip.readUInt16LE(p + 30), lc = zip.readUInt16LE(p + 32), loc = zip.readUInt32LE(p + 42);
    const nom = zip.toString('utf8', p + 46, p + 46 + lf);
    const debut = loc + 30 + zip.readUInt16LE(loc + 26) + zip.readUInt16LE(loc + 28);
    if (/\.qgs$/.test(nom)) { const brut = zip.subarray(debut, debut + taille); qgs = (meth === 8 ? inflateRawSync(brut) : brut).toString('utf8'); }
    p += 46 + lf + lx + lc;
  }
  assert.ok(qgs && qgs.length > 1000, 'vision.qgz : aucun .qgs lu');
  assert.deepEqual(trouves(qgs), [], 'donnée réelle de l\'ONF dans le .qgs de vision.qgz');
  assert.deepEqual(trouves(QGS), [], 'donnée réelle de l\'ONF dans le .qgs généré');
});

// ---------------------------------------------------------------------------------------------- retour arrière incomplet : note de reprise
// Comme le cache ONF (reprendreBascule) : si la sauvegarde ne peut pas être remise à actuel/, une note de reprise est gardée ; à l'ouverture
// suivante, codes_forets.avant.gpkg est remise à actuel/ AVANT toute création de table vide. Texte : celui déjà validé « enregistrement impossible ».
const AVANT = GEN + '/codes_forets.avant.gpkg';
function fauxAvecReglages(opts) {
  const f = faux(opts);
  const reglages = new Map();
  f.ctx.reglages = { value: (k, d) => (reglages.has(k) ? reglages.get(k) : d), setValue: (k, v) => reglages.set(k, v) };
  f.reglages = reglages;
  return f;
}
const CLE_REPRISE = () => L.cleRegistre(ID) + '/reprise-codes';
// Refuse tout renommage VERS actuel/ : le second renommage de la bascule et le retour arrière échouent.
const refuserVersActuel = (f) => { const rn = f.ctx.renommer; f.ctx.renommer = (de, vers) => (vers === ACTUEL ? false : rn(de, vers)); };

test('les deux renommages échouent : la sauvegarde est gardée, une note de reprise est écrite, l\'échec est dit (texte validé)', () => {
  const f = fauxAvecReglages({ table: 3 });
  refuserVersActuel(f);
  const r = L.importerCodesForets(Object.assign(f.ctx, entrante()));
  assert.equal(r.ok, false);
  assert.equal(r.message, L.TEXTES_CODES_FRT.echecLocal);
  assert.ok(!f.disque.has(ACTUEL), 'actuel/ est vide');
  assert.equal(f.disque.get(AVANT).n, 3, 'la sauvegarde de l\'ancienne table n\'est PAS effacée');
  assert.deepEqual(JSON.parse(f.reglages.get(CLE_REPRISE())), { horodatage: H });
});

test('retour arrière complet : aucune note de reprise', () => {
  const f = fauxAvecReglages({ table: 3, panne: { reloadSansEffet: true } });
  L.importerCodesForets(Object.assign(f.ctx, entrante()));
  assert.equal(f.reglages.has(CLE_REPRISE()), false);
});

function incomplet() {
  const f = fauxAvecReglages({ table: 3 });
  const rn = f.ctx.renommer;
  refuserVersActuel(f);
  L.importerCodesForets(Object.assign(f.ctx, entrante()));
  f.ctx.renommer = rn; // l'appareil va mieux à la réouverture
  f.journal.length = 0;
  return f;
}
function rouvrirCodes(f) {
  return L.demarrerProjet(Object.assign(f.ctx, {
    variables: { vision_id: ID }, dossierProjet: PROJET, chargerCouche: () => null, maintenant: () => DATE,
  }));
}

test('ouverture suivante : la sauvegarde est remise à actuel/ AVANT toute création de table vide ; note effacée ; aucun texte', () => {
  const f = incomplet();
  const r = rouvrirCodes(f);
  assert.equal(f.disque.get(ACTUEL).n, 3, 'l\'ancienne table est revenue (pas une table vide)');
  assert.ok(!f.disque.has(AVANT));
  assert.equal(f.reglages.get(CLE_REPRISE()), '');
  assert.ok(!r.message.includes('Codes des forêts ONF'), r.message);
  const iRenom = f.journal.findIndex((x) => x === 'renommé ' + AVANT + ' -> ' + ACTUEL);
  assert.ok(iRenom >= 0, 'renommage de reprise');
  assert.ok(!f.journal.some((x, i) => i < iRenom && /codes_forets\.csv/.test(x)), 'aucune création de table vide avant la reprise');
});

test('ouverture suivante, renommage encore refusé : pas de table vide créée par-dessus, note gardée, échec dit (texte validé)', () => {
  const f = incomplet();
  refuserVersActuel(f);
  const r = rouvrirCodes(f);
  assert.ok(!f.disque.has(ACTUEL), 'aucune table vide créée');
  assert.equal(f.disque.get(AVANT).n, 3);
  assert.deepEqual(JSON.parse(f.reglages.get(CLE_REPRISE())), { horodatage: H });
  assert.ok(r.message.split('\n').includes(L.TEXTES_CODES_FRT.echecLocal), r.message);
});

test('reprise : actuel/ déjà présent ET sauvegarde présente : rien n\'est écrasé, note close', () => {
  const f = incomplet();
  f.disque.set(ACTUEL, { n: 9, champs: ['ID_NAT_FRT', 'CODE_FRT'] });
  rouvrirCodes(f);
  assert.equal(f.disque.get(ACTUEL).n, 9);
  assert.equal(f.disque.get(AVANT).n, 3, 'sauvegarde laissée');
  assert.equal(f.reglages.get(CLE_REPRISE()), '');
});

test('reprise : note illisible = close sans rien renommer', () => {
  const f = fauxAvecReglages({ table: 3 });
  f.reglages.set(CLE_REPRISE(), 'pas du json');
  rouvrirCodes(f);
  assert.equal(f.reglages.get(CLE_REPRISE()), '');
  assert.ok(!f.journal.some((x) => x.startsWith('renommé')));
});

test('sans note de reprise : aucun renommage à l\'ouverture', () => {
  const f = fauxAvecReglages({ table: 3 });
  rouvrirCodes(f);
  assert.ok(!f.journal.some((x) => x.startsWith('renommé')));
});

test('textes ajoutés : validés par Pascal le 30 novembre 2026, plus de marqueur « à valider » dans le plugin', () => {
  const src = lire('plugin/vision-logique.mjs');
  assert.ok(!/À valider par Pascal|sauf les trois marqués/.test(src));
  assert.match(src, /validés par Pascal le 30 novembre 2026/);
});

test('reconnaissance par la première ligne seulement : un gros CSV sans en-tête de codes est écarté sans être analysé en entier', () => {
  const gros = 'nom;valeur\r\n' + 'a;1\r\n'.repeat(200000);
  const debut = Date.now();
  assert.equal(L.reconnaitreCodesForets(gros), null);
  assert.ok(Date.now() - debut < 100, 'trop lent : ' + (Date.now() - debut) + ' ms');
  assert.equal(L.reconnaitreCodesForets('\r\n\r\nID_NAT_FRT;CODE_FRT\r\nF1;A\r\n'), 'table', 'lignes vides en tête tolérées');
});

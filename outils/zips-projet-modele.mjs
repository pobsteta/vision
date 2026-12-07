#!/usr/bin/env node
// Mission 021 : fabrique les deux zips du projet modèle (décision de Pascal n° 1, 3 novembre 2026).
//   projet-vision-mise-a-jour.zip = vision.qgz seul : MISE À JOUR, par copie de vision.qgz à la main (câble USB)
//                                 dans le dossier du projet (mission 028 : QField importe un zip dans un dossier
//                                 neuf, sans les points saisis). Sans saisie.gpkg : ne peut rien écraser.
//   projet-vision.zip             = PREMIÈRE INSTALLATION, une seule fois par appareil (un saisie.gpkg ou un cache rempli recopié serait perdu) :
//                                   - vision.qgz ;
//                                   - saisie.gpkg vide ;
//                                   - trois GeoPackage vides du cache ONF, vision-imports/_cache-onf/actuel/<couche>.gpkg, les chemins fixes du
//                                     groupe « ONF Cache » de vision.qgz (mission 053, étape 3 ; sans eux QField affiche « Impossible de charger
//                                     certaines couches ») ;
//                                   - la table des codes des forêts publiques, vision-imports/_cache-onf/actuel/codes_forets.gpkg, REMPLIE depuis
//                                     plugin/donnees/codes_forets_onf.csv (mission 057 : table vide ; mission 060, 7 décembre 2026 : remplie, AS et DO).
//                                 La mise à jour n'a JAMAIS ces fichiers : ils écraseraient un cache rempli ou une table plus récente (garde : verifierMiseAJour).
// Déterministe (dates MS-DOS fixes, ordre fixe). Écrit pour Vision, sans dépendance.
// Usage : node outils/zips-projet-modele.mjs <dossier-de-sortie> [dossier-des-sources (défaut : racine du dépôt)]
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ecrireZip } from '../tests/recette/essai/zip-ecrire.mjs';
import { CACHE_ONF, CODES_FRT, analyserCodesForets } from '../plugin/vision-logique.mjs';
import { ecrireGpkgCacheVide, ecrireGpkgCodes } from './projet-modele.mjs';

// Racine du dépôt (le CSV public des codes des forêts est versé à plugin/donnees/, mission 060), indépendante du dossier des sources.
const RACINE_DEPOT = fileURLToPath(new URL('..', import.meta.url));

export const ZIP_MISE_A_JOUR = 'projet-vision-mise-a-jour.zip';
export const ZIP_PREMIERE_INSTALLATION = 'projet-vision.zip';
export const NOM_QGZ = 'vision.qgz', NOM_GPKG = 'saisie.gpkg';

// Chemins, dans le zip de première installation, des GeoPackage vides du cache ONF (ceux de vision.qgz, relatifs au dossier du projet).
export const CHEMINS_CACHE_VIDES = CACHE_ONF.couches.map((c) => `vision-imports/${CACHE_ONF.dossier}/${CACHE_ONF.actuel}/${c.couche}.gpkg`);

// Mission 057 : table des codes des forêts de l'ONF, remplie depuis la 060 (même dossier réservé), chemin fixe lu par vision.qgz ; jamais dans la mise à jour.
export const CHEMIN_CODES_VIDE = `vision-imports/${CACHE_ONF.dossier}/${CACHE_ONF.actuel}/${CODES_FRT.table}.gpkg`;

const entree = (nom, donnees) => ({ nom: Buffer.from(nom, 'utf8'), donnees, stocke: false, utf8: true });

// Noms des membres d'un zip (répertoire central), pour le garde-fou.
export function nomsDuZip(buf) {
  let fin = buf.length - 22;
  while (fin >= 0 && buf.readUInt32LE(fin) !== 0x06054b50) fin--;
  if (fin < 0) throw new Error('pas un zip (fin de répertoire introuvable)');
  const n = buf.readUInt16LE(fin + 10); let p = buf.readUInt32LE(fin + 16); const noms = [];
  for (let i = 0; i < n; i++) {
    const lf = buf.readUInt16LE(p + 28), lx = buf.readUInt16LE(p + 30), lc = buf.readUInt16LE(p + 32);
    noms.push(buf.toString('utf8', p + 46, p + 46 + lf)); p += 46 + lf + lx + lc;
  }
  return noms;
}

// Garde-fou : le zip de mise à jour ne doit JAMAIS contenir saisie.gpkg (même dans un sous-dossier).
export function verifierMiseAJour(buf) {
  const noms = nomsDuZip(buf);
  if (noms.some((n) => /(^|\/)saisie\.gpkg$/i.test(n))) throw new Error(`${ZIP_MISE_A_JOUR} contient saisie.gpkg : il écraserait les points saisis sur l'appareil`);
  if (noms.length !== 1 || noms[0] !== NOM_QGZ) throw new Error(`${ZIP_MISE_A_JOUR} doit contenir vision.qgz seul, trouvé : ${JSON.stringify(noms)}`);
}
export function verifierPremiereInstallation(buf) {
  const noms = nomsDuZip(buf).sort();
  const attendus = [NOM_QGZ, NOM_GPKG, ...CHEMINS_CACHE_VIDES, CHEMIN_CODES_VIDE].sort();
  if (noms.length !== attendus.length || attendus.some((n, i) => noms[i] !== n)) throw new Error(`${ZIP_PREMIERE_INSTALLATION} doit contenir vision.qgz, saisie.gpkg les trois GeoPackage vides du cache ONF (${CHEMINS_CACHE_VIDES.join(', ')}) et la table vide des codes des forêts (${CHEMIN_CODES_VIDE}), trouvé : ${JSON.stringify(noms)}`);
}

// Les trois GeoPackage vides du cache, fabriqués à la demande (déterministes à SQLite près, comme saisie.gpkg), rien n'est versé au dépôt.
function gpkgCachesVides() {
  const d = mkdtempSync(join(tmpdir(), 'vision-cache-vide-'));
  try {
    const caches = CACHE_ONF.couches.map((c, i) => {
      const f = join(d, c.couche + '.gpkg');
      ecrireGpkgCacheVide(f, c.couche);
      return entree(CHEMINS_CACHE_VIDES[i], readFileSync(f));
    });
    const codes = join(d, CODES_FRT.table + '.gpkg');
    // Mission 060 : la table publique des forêts (plugin/donnees/codes_forets_onf.csv), contrôlée comme à l'import ; refus = pas de zip.
    const a = analyserCodesForets(readFileSync(join(RACINE_DEPOT, 'plugin', 'donnees', 'codes_forets_onf.csv'), 'utf8'), 'codes_forets_onf.csv');
    if (!a.ok) throw new Error(`plugin/donnees/codes_forets_onf.csv : ${a.message}`);
    ecrireGpkgCodes(codes, a.entrees);
    return caches.concat([entree(CHEMIN_CODES_VIDE, readFileSync(codes))]);
  } finally { rmSync(d, { recursive: true, force: true }); }
}

export function fabriquerZips(sortie, sources) {
  const qgz = readFileSync(join(sources, NOM_QGZ)), gpkg = readFileSync(join(sources, NOM_GPKG));
  const miseAJour = ecrireZip([entree(NOM_QGZ, qgz)]);
  const premiere = ecrireZip([entree(NOM_QGZ, qgz), entree(NOM_GPKG, gpkg), ...gpkgCachesVides()]);
  verifierMiseAJour(miseAJour); verifierPremiereInstallation(premiere);
  mkdirSync(sortie, { recursive: true });
  const a = join(sortie, ZIP_MISE_A_JOUR), b = join(sortie, ZIP_PREMIERE_INSTALLATION);
  writeFileSync(a, miseAJour); writeFileSync(b, premiere);
  return { miseAJour: a, premiereInstallation: b };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [, , sortie, sources = fileURLToPath(new URL('..', import.meta.url))] = process.argv;
  if (!sortie) { console.error('Usage : node outils/zips-projet-modele.mjs <dossier-de-sortie> [dossier-des-sources]'); process.exit(2); }
  const r = fabriquerZips(sortie, sources);
  console.log(`écrit : ${r.miseAJour}\nécrit : ${r.premiereInstallation}`);
}

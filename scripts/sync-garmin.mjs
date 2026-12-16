// Récupère les séances course / vélo / natation avec ta clé API personnelle Garmin,
// les chiffre (AES-256-GCM) et les dépose dans data/. Rien n'est écrit en clair.
import { webcrypto as c, randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const { GARMIN_API_KEY: KEY, ALLURE_CLE: PASS } = process.env;
const BASE = process.env.GARMIN_BASE || 'https://personal.connectapi.garmin.com', DIR = process.env.DATA_DIR || 'data';
const DAYS = +(process.env.JOURS || 365), MAX = +(process.env.MAX || 60), PAUSE = +(process.env.PAUSE ?? 1200);
if (!KEY || !PASS) { console.log('GARMIN_API_KEY ou ALLURE_CLE absent : synchronisation ignorée.'); process.exit(0); }
if (PASS.trim().length < 20) { console.error('ALLURE_CLE doit faire au moins 20 caractères.'); process.exit(1); }

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function call(path, o = {}) {
  for (let i = 0; ; i++) {
    const r = await fetch(BASE + path, { ...o, signal: AbortSignal.timeout(60000) });
    if (r.ok) return r;
    if ((r.status === 429 || r.status >= 500) && i < 3) { await sleep((+r.headers.get('retry-after') || 15 * (i + 1)) * 1000); continue; }
    throw new Error(`Garmin a répondu ${r.status}${r.status === 401 ? ' : clé expirée ou supprimée, crée-en une nouvelle' : ''}`);
  }
}
await mkdir(DIR, { recursive: true });
let x; try { x = JSON.parse(await readFile(`${DIR}/index.json`, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
const fresh = () => ({ v: 1, sel: randomBytes(16).toString('base64'), tours: 600000, test: '', fichiers: [] });
async function keys(x) {
  const raw = await c.subtle.importKey('raw', new TextEncoder().encode(PASS.trim()), 'PBKDF2', false, ['deriveKey']);
  const p = { name: 'PBKDF2', hash: 'SHA-256', salt: Buffer.from(x.sel, 'base64'), iterations: x.tours };
  return { aes: await c.subtle.deriveKey(p, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
    mac: await c.subtle.deriveKey({ ...p, salt: Buffer.concat([p.salt, Buffer.from('nom')]) }, raw, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign']) };
}
const seal = async (k, d) => { const iv = randomBytes(12); return Buffer.concat([iv, Buffer.from(await c.subtle.encrypt({ name: 'AES-GCM', iv }, k, d))]); };
x ??= fresh(); let k = await keys(x);
if (x.test) { const t = Buffer.from(x.test, 'base64'); try { await c.subtle.decrypt({ name: 'AES-GCM', iv: t.subarray(0, 12) }, k.aes, t.subarray(12)); } catch { console.log('Nouvelle clé de chiffrement : tout est repris à zéro.'); x = fresh(); k = await keys(x); } }
if (!x.test) x.test = (await seal(k.aes, Buffer.from('allure'))).toString('base64');

const token = (await (await call('/personalapitoken-service/personal-api/personal-api-key/token', { method: 'POST', headers: { Accept: '*/*', Authorization: `ApiKey ${KEY.trim()}` } })).text()).trim();
const H = { Authorization: `Bearer ${token}` }, since = new Date(Date.now() - DAYS * 864e5).toISOString().slice(0, 10), todo = [];
for (let s = 0; ; s += 100) {
  const L = await (await call(`/activitylist-service/activities/search/activities?start=${s}&limit=100&startDate=${since}`, { headers: { ...H, Accept: 'application/json' } })).json();
  if (!Array.isArray(L)) throw new Error('Réponse Garmin inattendue');
  for (const a of L) if (/run|cycl|bik|ride|swim|multi_sport|triathlon/i.test(a.activityType?.typeKey || '') && /^\d+$/.test(String(a.activityId))) todo.push(String(a.activityId));
  if (L.length < 100) break;
}
const have = new Set(x.fichiers); let n = 0, ko = 0;
for (const id of todo) {
  const name = Buffer.from(await c.subtle.sign('HMAC', k.mac, Buffer.from(id))).toString('hex').slice(0, 32);
  if (have.has(name)) continue; if (n + ko >= MAX) break;
  try {
    const b = Buffer.from(await (await call(`/download-service/files/activity/${id}`, { headers: { ...H, Accept: 'application/zip, application/octet-stream' } })).arrayBuffer());
    if (!b.length) throw new Error('fichier vide');
    await writeFile(`${DIR}/${name}.bin`, await seal(k.aes, b)); x.fichiers.push(name); have.add(name); n++;
  } catch (e) { ko++; console.log(`Une séance n’a pas pu être récupérée (${e.message}). Nouvel essai au prochain passage.`); }
  await sleep(PAUSE);
}
await writeFile(`${DIR}/index.json`, JSON.stringify(x));
console.log(`${n} séance(s) ajoutée(s), ${x.fichiers.length} au total.`);

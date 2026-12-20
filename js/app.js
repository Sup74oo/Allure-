{
const $ = s => document.querySelector(s), view = $('#view'), H = 3600e3, DAY = 24 * H;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inClaude = () => !!(window.claude && window.claude.use);
const I = (p, c = '') => `<svg class="i ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const ICO = {
  run: '<circle cx="15" cy="4.2" r="1.8"/><path d="M6 10l3.5-3 4 .8-2.6 5.2 3.6 2.8-.8 5.2M10.600 13.600l-1.800 3.400H4.500M13.500 7.800l2.500 3h3.500"/>',
  bike: '<circle cx="5.500" cy="16.500" r="3.700"/><circle cx="18.500" cy="16.500" r="3.700"/><path d="M5.500 16.500L9 9.500h6.500l3 7M9 9.500l3.500 7L15.500 9.500M14 6h2l-.5 3.500M7.500 7h3"/>',
  swim: '<circle cx="18" cy="8" r="2"/><path d="M3 14l5.500-4L7 7.500l5-1.500 4 7M2 18c1.700 0 1.700 1.500 3.500 1.500S7.200 18 9 18s1.700 1.500 3.500 1.500S14.300 18 16 18s1.700 1.500 3.500 1.500S20.600 18 22 18"/>',
  rec: '<path d="M12 20.500C5 16 3 12.500 3 9a4.500 4.500 0 0 1 9-1.200A4.500 4.500 0 0 1 21 9c0 3.500-2 7-9 11.500z"/>', act: '<path d="M4 6h16M4 12h16M4 18h10"/>', stat: '<path d="M5 20v-7M12 20V4M19 20v-10"/>',
  cal: '<rect x="3.500" y="5" width="17" height="15.500" rx="3"/><path d="M3.500 10h17M8 3v4M16 3v4M8.500 15l2.300 2.200 4.500-4.200"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.500 4-6 8-6s7 1.500 8 6"/>', plus: '<path d="M12 5v14M5 12h14"/>', back: '<path d="M15 5l-7 7 7 7"/>', chev: '<path d="M9 5l7 7-7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  warn: '<path d="M12 4l9 16H3zM12 10v4.500M12 17.300v.1"/>', up: '<path d="M12 16V4M7 8.500L12 4l5 4.500M4 16v4h16v-4"/>', down: '<path d="M12 4v12M7 11.500l5 4.500 5-4.500M4 18v2h16v-2"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', watch: '<rect x="7" y="7" width="10" height="10" rx="3"/><path d="M9 7l.6-4h4.800L15 7M9 17l.6 4h4.800l.6-4"/>', pen: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>',
};
const SP = { run: 'Course à pied', bike: 'Vélo', swim: 'Natation' };

/* ---------- styles ---------- */
const STY = { clair: ['Clair', 'Sobre et lumineux, le style d’origine'], piste: ['Piste', 'Brique, couloirs blancs, lettres de stade'], carte: ['Randonnée', 'Courbes de niveau, vert forêt, jaune balise'], bassin: ['Bassin', 'Turquoise, carrelage et ligne d’eau'], dossard: ['Dossard', 'Rose vif, traits noirs, gros chiffres'] };
const FONT = { piste: 'Barlow+Condensed:wght@500;600;700;800', carte: 'Overpass:wght@400;600;700;800', bassin: 'Lexend:wght@400;500;600;700', dossard: 'Archivo:wdth,wght@100..125,400..900' };
function setStyle(k) {
  if (!STY[k]) k = 'clair'; document.documentElement.dataset.style = k; try { localStorage.setItem('allure-style', k); } catch (e) { /* facultatif */ }
  if (FONT[k] && !document.getElementById('f-' + k)) document.head.append(Object.assign(document.createElement('link'), { id: 'f-' + k, rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=${FONT[k]}&display=swap` }));
}
try { setStyle(localStorage.getItem('allure-style')); } catch (e) { setStyle('clair'); }
const styleSheet = () => sheet('Style de l’app', `<p class="mut">Touche un style pour l’essayer. Tu peux changer quand tu veux.</p><div class="sty">${Object.entries(STY).map(([k, [n, t]]) => `<button data-st="${k}" aria-pressed="${document.documentElement.dataset.style === k}"><i class="pv ${k}" aria-hidden="true"><u></u><s></s><s></s></i><span><b>${n}</b><small>${t}</small></span>${I(ICO.check)}</button>`).join('')}</div>`);

/* ---------- formats ---------- */
const n1 = (x, d = 1) => x.toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const pad = x => String(x).padStart(2, '0');
const dur = s => { s = Math.round(s || 0); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h} h ${pad(m)}` : `${m} min ${pad(s % 60)}`; };
const mmss = s => { s = Math.round(s); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
const dist = (m, sp) => m == null ? '–' : sp === 'swim' && m < 10000 ? `${n1(Math.round(m), 0)} m` : `${n1(m / 1000, m < 1e5 ? 2 : 0)} km`;
const speed = (v, sp) => !v || !isFinite(v) ? ['–', ''] : sp === 'bike' ? [n1(v * 3.6), 'km/h'] : sp === 'swim' ? [mmss(100 / v), '/100 m'] : [mmss(1000 / v), '/km'];
const D = (t, o) => new Date(t).toLocaleDateString('fr-FR', o), cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const hour = t => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const day0 = t => new Date(t).setHours(0, 0, 0, 0);
const when = t => { const k = Math.round((day0(t) - day0(Date.now())) / DAY); return `${k === 0 ? 'aujourd’hui' : k === 1 ? 'demain' : k === -1 ? 'hier' : D(t, { weekday: 'short', day: 'numeric', month: Math.abs(k) > 6 ? 'short' : undefined })} à ${hour(t)}`; };
const autoName = a => { const h = new Date(a.start).getHours(); return `${{ run: 'Course', bike: 'Sortie vélo', swim: 'Natation' }[a.sport]} ${h < 11 ? 'du matin' : h < 14 ? 'de midi' : h < 18 ? 'de l’après-midi' : 'du soir'}`; };

/* ---------- état ---------- */
let db, prof = null, plan = null, rep = null, wkPlan = null, lieu = null, acts = [], tab = 'recup', cur = null, filter = 'all', metric = 'moving', wkSel = 11, map = null, busy = false;
const sorted = () => acts.sort((a, b) => b.start - a.start);
const fail = e => { console.error(e); toast(e && e.code === 'quota_exceeded' ? 'Espace de stockage plein' : 'Enregistrement impossible. Réessaie dans un instant.'); };
const saveAct = a => db.set('activites', a.id, a);

let tt;
function toast(t, label, fn) {
  const e = $('#toast'); e.replaceChildren(Object.assign(document.createElement('span'), { textContent: t }));
  if (label) { const b = Object.assign(document.createElement('button'), { textContent: label }); b.onclick = () => { e.classList.remove('on'); fn(); }; e.append(b); }
  e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), label ? 7000 : 3500);
}
let backTo = null, locked = false;
function sheet(title, html, lock) {
  const s = $('#sheet'); $('#toast').classList.remove('on'); if (s.hidden) backTo = document.activeElement; locked = !!lock;
  s.innerHTML = `<div class="sh" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h2>${esc(title)}</h2>${lock ? '' : `<button class="x" data-a="close" aria-label="Fermer">${I(ICO.x)}</button>`}</header>${html}</div>`;
  s.hidden = false; document.body.style.overflow = 'hidden'; const f = s.querySelector('button'); if (f) f.focus({ preventScroll: true });
  return s.firstElementChild;
}
function closeSheet() { if (rmap) { rmap.remove(); rmap = null; } if (gw != null) { navigator.geolocation.clearWatch(gw); gw = null; } $('#sheet').hidden = true; $('#sheet').innerHTML = ''; document.body.style.overflow = ''; locked = false; if (backTo && backTo.isConnected) backTo.focus({ preventScroll: true }); }

/* ---------- doublons : une nouvelle activité n'en remplace jamais une autre ---------- */
function twin(a) {
  if (a.route) return acts.find(b => b.route && b.thumb === a.thumb && Math.abs((a.dist || 0) - (b.dist || 0)) < 20);
  return acts.find(b => {
    if (b.route || b.demo || b.sport !== a.sport) return false;
    const la = (a.elapsed || a.moving || 60) * 1e3, lb = (b.elapsed || b.moving || 60) * 1e3;
    return (Math.min(a.start + la, b.start + lb) - Math.max(a.start, b.start)) / Math.min(la, lb) > .7;
  });
}
async function addActivity(raw, extra = {}) {
  const { pts = [], ...a } = raw;
  if (a.start == null) { a.start = Date.now(); }
  a.thumb = Parse.thumb(pts); a.gps = !!a.thumb; a.n = pts.length;
  const tw = twin(a);
  if (tw) { // même séance vue par deux sources : on complète les champs vides, sans rien écraser
    let ch = false;
    for (const k of ['dist', 'moving', 'elapsed', 'asc', 'hrAvg', 'hrMax', 'cal', 'pwAvg', 'cadAvg', 'pool']) if (tw[k] == null && a[k] != null) { tw[k] = a[k]; ch = true; }
    if (!tw.gps && a.gps || !tw.n && a.n) { await db.set('traces', tw.id, Parse.pack(pts)); tw.gps = a.gps; tw.thumb = a.thumb; tw.n = a.n; ch = true; }
    if (ch) await saveAct(tw);
    return { dup: tw, completed: ch };
  }
  a.id = 'a' + Math.round(a.start).toString(36) + a.sport[0] + Math.random().toString(36).slice(2, 6);
  a.name = a.name || autoName(a); a.added = Date.now(); Object.assign(a, extra); a.laps = (a.laps || []).slice(0, 300);
  for (const k of Object.keys(a)) if (a[k] == null || Number.isNaN(a[k])) delete a[k];
  if (pts.length) await db.set('traces', a.id, Parse.pack(pts));
  await saveAct(a); acts.push(a); sorted();
  return { act: a };
}

async function importFiles(files) {
  if (busy || !files.length) return; busy = true;
  sheet('Import en cours', '<p class="mut" id="imsg">Lecture…</p><div class="pbar"><i id="ibar"></i></div><p class="sm mut">Garde l’app ouverte. Un export complet, Santé ou Strava, peut prendre quelques minutes.</p>', true);
  const prog = (t, p) => { const m = $('#imsg'); if (m) { m.textContent = t; $('#ibar').style.width = Math.round(Math.min(1, p) * 100) + '%'; } };
  const R = { add: [], dup: 0, other: 0, bad: 0, err: [] };
  for (const f of files) {
    try {
      prog(f.name, 0);
      if (/\.json$/i.test(f.name)) { R.add.push(...await restore(await f.text(), prog)); continue; }
      const save = async a => { let r; try { r = await addActivity(a, a.notes ? { notes: a.notes } : {}); } catch (e) { throw { store: e }; } r.act ? R.add.push(r.act) : R.dup++; };
      const L = await Parse.file(f, f.name, { tick: prog, each: async a => { R.strava = true; await save(a); }, known: a => { R.strava = true; const t = twin(a); return !!t && (t.gps || !!t.n || !a.file); }, skip: a => { const t = twin(a); return !!(t && t.gps); } });
      for (let i = 0; i < L.length; i++) {
        if (L.length > 1) prog('Enregistrement', i / L.length);
        if (L[i].dupe) { R.dup++; continue; } if (L[i].bad) { R.bad++; continue; } if (L[i].sport === 'other') { R.other++; continue; }
        const r = await addActivity(L[i]); r.act ? R.add.push(r.act) : R.dup++;
      }
    } catch (e) { console.error(e); R.err.push(`${f.name} : ${e.code ? 'enregistrement impossible' : e.message || 'illisible'}`); }
  }
  if (R.strava) await db.set('meta', 'strava', { vu: Date.now() }).catch(() => {});
  busy = false; closeSheet();
  if (files.length && R.add.length === 1 && !R.err.length && !R.dup) { open(R.add[0].id); toast('Activité ajoutée'); return; }
  render();
  if (!R.add.length && R.dup === 1 && !R.err.length && !R.other) return toast('Cette activité est déjà enregistrée');
  const row = (a, b) => b ? `<div><span>${a}</span><b class="num">${b}</b></div>` : '';
  sheet('Import terminé', `<div class="rows">${row('Activités ajoutées', R.add.length || '0')}${row('Déjà enregistrées', R.dup)}${row('Autres sports, ignorés', R.other)}${row('Illisibles', R.bad)}</div>${R.err.length ? `<p class="foot">${R.err.map(esc).join('<br>')}</p>` : ''}<div class="btns"><button class="btn" data-a="close">OK</button></div>`);
}

/* ---------- sauvegarde ---------- */
async function backup() {
  toast('Préparation de la sauvegarde…');
  const tr = {}; for (const a of acts) if (a.n) tr[a.id] = await db.get('traces', a.id);
  if (plan) for (const s of allS()) if (s.route) tr[s.route.k] = await db.get('traces', s.route.k);
  await saveFile(`Allure-sauvegarde-${D(Date.now(), { year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-')}.json`, JSON.stringify({ app: 'allure', v: 1, prof, plan, rep, lieu, acts, traces: tr }), 'application/json');
}
async function restore(s, prog) {
  const o = JSON.parse(s); if (o.app !== 'allure' || !Array.isArray(o.acts)) throw new Error('ce n’est pas une sauvegarde Allure');
  const out = [];
  for (let i = 0; i < o.acts.length; i++) {
    const a = o.acts[i]; prog('Restauration', i / o.acts.length);
    if (!SP[a.sport] || !/^a[\w-]{3,60}$/.test(a.id) || acts.some(b => b.id === a.id) || twin(a)) continue;
    if (a.thumb && !/^[\d, -]+$/.test(a.thumb)) delete a.thumb;
    if (o.traces && o.traces[a.id]) await db.set('traces', a.id, o.traces[a.id]);
    await saveAct(a); acts.push(a); out.push(a);
  }
  if (!prof && o.prof) { prof = o.prof; await db.set('meta', 'profil', prof); }
  if (!plan && o.plan && Array.isArray(o.plan.w) && Plan.TYPES[o.plan.c && o.plan.c.type] && o.plan.w.every(w => Plan.PHASES[w.ph] && /^\d{4}-\d\d-\d\d$/.test(w.d) && w.s.every(s => /^\w+$/.test(s.id) && /^\d{4}-\d\d-\d\d$/.test(s.d) && (s.sp === 'rec' || SP[s.sp])))) { for (const s of o.plan.w.flatMap(w => w.s)) if (s.route) { if (/^r\w{4,20}$/.test(s.route.k) && o.traces && o.traces[s.route.k]) await db.set('traces', s.route.k, o.traces[s.route.k]); else delete s.route; } plan = o.plan; await savePlan(); }
  if (!lieu && o.lieu && isFinite(o.lieu.la) && isFinite(o.lieu.lo) && Array.isArray(o.lieu.spots) && o.lieu.spots.every(s => isFinite(s.km) && isFinite(s.dz) && isFinite(s.len))) { lieu = o.lieu; await db.set('meta', 'lieu', lieu); }
  if (!rep && Reprise.valid(o.rep)) { rep = o.rep; await db.set('meta', 'reprise', rep); }
  sorted(); return out;
}
function crc(u) { let c = ~0; for (const b of u) { c ^= b; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return ~c >>> 0; }
function zipOne(name, text) { // petite archive sans compression : les artefacts Claude n'enregistrent pas les .gpx seuls
  const n = new TextEncoder().encode(name), d = new TextEncoder().encode(text), c = crc(d), h = new Uint8Array(30 + n.length), z = new Uint8Array(46 + n.length), e = new Uint8Array(22);
  const w = (u, o, v, l) => { const x = new DataView(u.buffer); l === 2 ? x.setUint16(o, v, true) : x.setUint32(o, v, true); };
  w(h, 0, 0x04034b50); w(h, 4, 20, 2); w(h, 6, 0x800, 2); w(h, 12, 0x5821, 2); w(h, 14, c); w(h, 18, d.length); w(h, 22, d.length); w(h, 26, n.length, 2); h.set(n, 30);
  w(z, 0, 0x02014b50); w(z, 4, 20, 2); w(z, 6, 20, 2); w(z, 8, 0x800, 2); w(z, 14, 0x5821, 2); w(z, 16, c); w(z, 20, d.length); w(z, 24, d.length); w(z, 28, n.length, 2); z.set(n, 46);
  w(e, 0, 0x06054b50); w(e, 8, 1, 2); w(e, 10, 1, 2); w(e, 12, z.length); w(e, 16, h.length + d.length); return new Blob([h, d, z, e]);
}
async function saveFile(name, text, type) {
  if (inClaude()) {
    const dl = await window.claude.use('downloads'); if (!dl) return toast('Enregistrement de fichier indisponible ici');
    const gpx = /\.gpx$/.test(name);
    try { await dl.save({ filename: gpx ? name.replace(/gpx$/, 'zip') : name, data: gpx ? zipOne(name, text) : text }); toast(gpx ? 'Fichier enregistré : le GPX est dans l’archive ZIP' : 'Fichier enregistré'); }
    catch (e) { if (e.code !== 'declined') toast('Le fichier n’a pas pu être enregistré'); }
    return;
  }
  const f = new File([text], name, { type });
  if (/iPhone|iPad|Android/.test(navigator.userAgent) || navigator.standalone) try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

/* ---------- questionnaire ---------- */
const pick = (k, q, o, multi, opt) => ({ k, q, o, multi, opt });
const QUIZ = [
  { h: 'Bienvenue dans Allure', p: 'Quelques questions pour évaluer ton niveau et adapter tes temps de repos. Deux minutes suffisent.', q: [
    pick('sports', 'Quels sports pratiques-tu ?', [['run', 'Course à pied'], ['bike', 'Vélo'], ['swim', 'Natation']], true),
    pick('objectif', 'Quel est ton objectif ?', [['forme', 'Rester en forme'], ['progres', 'Progresser'], ['epreuve', 'Préparer une épreuve'], ['reprise', 'Reprendre le sport']])] },
  { h: 'Toi', p: 'Pour estimer ta fréquence cardiaque maximale et tes besoins.', q: [
    { k: 'naissance', q: 'Année de naissance', num: [1920, 2020], ph: '1985' },
    pick('sexe', 'Sexe', [['F', 'Femme'], ['H', 'Homme'], ['N', 'Je préfère ne pas répondre']]),
    { k: 'poids', q: 'Poids (facultatif)', num: [30, 250], u: 'kg', opt: true }] },
  { h: 'Ton entraînement', p: 'En moyenne, sur les trois derniers mois.', q: [
    pick('freq', 'Séances par semaine', [[0, 'Moins d’une'], [1, '1 à 2'], [2, '3 à 4'], [3, '5 à 6'], [4, '7 ou plus']]),
    pick('volume', 'Temps de sport par semaine', [[0, 'Moins de 1 h 30'], [1, '1 h 30 à 3 h'], [2, '3 à 6 h'], [3, '6 à 10 h'], [4, 'Plus de 10 h']]),
    pick('anciennete', 'Tu t’entraînes régulièrement depuis', [[0, 'Moins de 6 mois'], [1, '6 mois à 2 ans'], [2, '2 à 5 ans'], [3, 'Plus de 5 ans']])] },
  { h: 'Tes repères', p: 'Choisis ce qui se rapproche le plus de ta forme actuelle.', q: [
    { ...pick('perf_run', 'Ton temps sur 10 km', [[0, 'Plus de 1 h 05'], [1, '55 min à 1 h 05'], [2, '45 à 55 min'], [3, '38 à 45 min'], [4, 'Moins de 38 min'], [-1, 'Je ne sais pas']]), s: 'run' },
    { ...pick('perf_bike', 'Ta moyenne à vélo, 2 h sur le plat', [[0, 'Moins de 20 km/h'], [1, '20 à 25 km/h'], [2, '25 à 30 km/h'], [3, '30 à 35 km/h'], [4, 'Plus de 35 km/h'], [-1, 'Je ne sais pas']]), s: 'bike' },
    { ...pick('perf_swim', 'Ton allure en crawl sur 400 m', [[0, 'Plus de 2:30 /100 m'], [1, '2:00 à 2:30'], [2, '1:40 à 2:00'], [3, '1:25 à 1:40'], [4, 'Moins de 1:25'], [-1, 'Je ne sais pas']]), s: 'swim' }] },
  { h: 'Cœur et sommeil', p: 'Ta montre affiche ces valeurs. Laisse vide si tu ne les connais pas.', q: [
    { k: 'fcrepos', q: 'Fréquence cardiaque au repos', num: [30, 110], u: 'bpm', opt: true }, { k: 'fcmax', q: 'Fréquence cardiaque maximale', num: [120, 230], u: 'bpm', opt: true },
    pick('sommeil', 'Tu dors en moyenne', [[5.5, 'Moins de 6 h'], [6.4, '6 à 7 h'], [7.5, '7 à 8 h'], [8.5, 'Plus de 8 h']])] },
  { h: 'Ta santé', p: 'Coche ce qui te concerne. Ces réponses servent seulement à adapter les conseils.', q: [
    pick('sante', 'En ce moment', [['blessure', 'Douleur ou blessure en cours'], ['reprise', 'Reprise après plus d’un mois d’arrêt'], ['coeur', 'Problème cardiaque ou hypertension'], ['thorax', 'Douleur à la poitrine, malaise ou essoufflement anormal à l’effort'], ['rien', 'Rien de tout cela']], true)] },
];
let qi = 0, qa = {};
const qs = () => QUIZ[qi].q.filter(q => !q.s || (qa.sports || []).includes(q.s));
function quiz() {
  const st = QUIZ[qi]; $('#tabs').hidden = true;
  view.innerHTML = `<div class="quiz"><div class="prog" role="progressbar" aria-valuemin="1" aria-valuemax="${QUIZ.length}" aria-valuenow="${qi + 1}" aria-label="Étape ${qi + 1} sur ${QUIZ.length}"><i style="width:${(qi + 1) / QUIZ.length * 100}%"></i></div><h1>${st.h}</h1><p>${st.p}</p>${qs().map(q => `<div class="q">${q.o
    ? `<p id="l-${q.k}">${q.q}${q.multi ? ' <span class="mut sm">plusieurs choix</span>' : ''}</p><div class="opts" role="${q.multi ? 'group' : 'radiogroup'}" aria-labelledby="l-${q.k}">${q.o.map(([v, t]) => `<button role="${q.multi ? 'checkbox' : 'radio'}" aria-checked="${q.multi ? (qa[q.k] || []).includes(v) : qa[q.k] === v}" data-q="${q.k}" data-v="${v}">${t}${I(ICO.check)}</button>`).join('')}</div>`
    : `<label for="i-${q.k}">${q.q}</label><div class="in"><input type="number" inputmode="numeric" id="i-${q.k}" data-n="${q.k}" min="${q.num[0]}" max="${q.num[1]}" value="${qa[q.k] ?? ''}" placeholder="${q.ph || ''}">${q.u ? `<span>${q.u}</span>` : ''}</div>`}</div>`).join('')}
  <div class="btns ${qi || prof ? 'two' : ''}">${qi ? '<button class="btn sec" data-a="qback">Retour</button>' : prof ? '<button class="btn sec" data-a="qcancel">Annuler</button>' : ''}<button class="btn" data-a="qnext">${qi === QUIZ.length - 1 ? 'Voir mon niveau' : 'Continuer'}</button></div></div>`;
}
function qcheck() {
  for (const q of qs()) {
    const v = qa[q.k];
    if (q.num) { if (v == null) { if (!q.opt) return `Indique : ${q.q.toLowerCase()}`; } else if (v < q.num[0] || v > q.num[1]) return `${q.q.replace(' (facultatif)', '')} : valeur entre ${q.num[0]} et ${q.num[1]}`; }
    else if (v == null || q.multi && !v.length) return `Réponds à : ${q.q.replace(/ \?$/, '')}`;
  }
  if (qi === 4 && qa.fcrepos && qa.fcmax && qa.fcmax - qa.fcrepos < 50) return 'Vérifie tes deux fréquences cardiaques';
}
async function qnext() {
  const e = qcheck(); if (e) return toast(e); $('#toast').classList.remove('on');
  if (qi < QUIZ.length - 1) { qi++; if (!qs().length) qi++; quiz(); scrollTo(0, 0); view.focus({ preventScroll: true }); return; }
  const p = { ...qa, fait: Date.now() }; try { await db.set('meta', 'profil', p); } catch (x) { return fail(x); }
  prof = p; const l = Coach.level(p); scrollTo(0, 0);
  view.innerHTML = `<div class="quiz"><p class="mut" style="margin-top:8vh">Ton niveau estimé</p><h1 style="font-size:44px;margin-top:6px">${l.n}</h1>${lvl(l)}<p>${l.t}</p><div class="rows" style="margin-top:24px"><div><span>Fréquence max${p.fcmax ? '' : ' estimée'}</span><b>${Coach.hrMax(p)} bpm</b></div><div><span>Temps de repos</span><b>${['Allongés', 'Un peu allongés', 'Raccourcis', 'Courts'][l.k]}</b></div></div>${Coach.warnings(p).map(warn).join('')}<p class="foot">Estimation tirée de tes réponses. Tu peux refaire le questionnaire depuis ton profil.</p><div class="btns"><button class="btn" data-a="start">Commencer</button></div></div>`;
}
const lvl = l => `<div class="lvl" role="img" aria-label="Niveau ${l.k + 1} sur 4">${[0, 1, 2, 3].map(i => `<i class="${i <= l.k ? 'on' : ''}"></i>`).join('')}</div>`;
const warn = w => `<div class="warn ${w.s ? 's' : ''}">${I(ICO.warn)}<p>${esc(w.t)}</p></div>`;

/* ---------- écrans ---------- */
const TABS = [['recup', 'Récup', 'rec'], ['plan', 'Plan', 'cal'], ['ajout', 'Ajouter', 'plus'], ['activites', 'Activités', 'act'], ['bilan', 'Bilan', 'stat']];
function nav() {
  $('#tabs').hidden = false;
  $('#tabs').innerHTML = TABS.map(([k, t, i]) => k === 'ajout' ? `<button class="add" data-a="add" aria-label="Ajouter une activité"><span>${I(ICO[i])}</span></button>` : `<button data-t="${k}" ${!cur && (tab === k || tab === 'reprise' && k === 'plan') ? 'aria-current="page"' : ''}>${I(ICO[i])}${t}</button>`).join('');
}
function row(a) {
  return `<button class="act ${a.sport}" data-o="${a.id}"><div class="th">${a.thumb ? `<svg class="t" viewBox="0 0 100 100" aria-hidden="true"><polyline points="${esc(a.thumb)}"/></svg>` : I(ICO[a.sport])}</div><div><b>${esc(a.name)}</b><span>${a.route ? 'Parcours importé' : cap(D(a.start, { weekday: 'short', day: 'numeric', month: 'short' }))}${a.demo ? ', exemple' : ''}</span></div><div class="r"><b class="num">${dist(a.dist, a.sport)}</b><span class="num">${a.route ? '' : dur(a.moving)}</span></div></button>`;
}
const phase = (w, now = Date.now()) => now < w.easy ? 'repos' : now < w.end ? 'facile' : 'pret';
function advHtml(a, w) {
  let last = ''; return `<ul class="card adv">${Coach.advice(a, w, prof).map(x => { const s = x.q === last ? '' : `<small>${x.q}</small>`; last = x.q; return `<li>${s}<h3>${esc(x.t)}</h3><p>${esc(x.x)}</p></li>`; }).join('')}</ul>`;
}
function steps(w) {
  const p = phase(w), li = (k, t, d) => `<li class="${k} ${p === k ? 'now' : ''}"><span><i class="dot"></i>${t}</span><span class="num">${d}</span></li>`;
  return `<ul class="steps">${w.easy > w.from ? li('repos', 'Repos', `jusqu’à ${when(w.easy).replace(/^aujourd’hui à /, '')}`) : ''}${li('facile', 'Séance facile', `dès ${when(w.easy).replace(/^aujourd’hui à /, '')}`)}${li('pret', 'Séance intense', `dès ${when(w.end).replace(/^aujourd’hui à /, '')}`)}</ul>`;
}
const stop = () => (prof.sante || []).includes('thorax');
const real = () => acts.filter(a => !a.route);
const EMPTY = () => `<div class="card" style="text-align:center;padding:30px 20px"><div class="run" style="color:var(--blue)">${I(ICO.watch).replace('ic ', 'ic " style="width:64px;height:64px')}</div><h2 style="margin:14px 0 6px">Ajoute ta première activité</h2><p class="mut">Importe une séance de ta montre : Allure calcule ton temps de repos et te conseille pour récupérer plus vite.</p><div class="btns"><button class="btn" data-a="add">Importer une activité</button><button class="btn sec" data-a="demo">Voir avec des exemples</button></div></div>`;

const V = {
  recup() {
    const l = Coach.level(prof), R = real(), head = `<div class="head"><div><h1>Récupération</h1><p class="mut">Niveau ${l.n.toLowerCase()}</p></div></div>`;
    if (!R.length) return head + Coach.warnings(prof).map(warn).join('') + (rep ? repCard() : '') + EMPTY() + nextSession();
    const W = Coach.windows(acts, prof), a = R[0], w = W.get(a.id), wk = Coach.week(acts, prof);
    if (!w) return head + EMPTY();
    const now = Date.now(), p = phase(w), left = Math.max(0, (w.end - now) / H), done = Math.min(1, Math.max(0, (now - w.from) / (w.end - w.from || 1))), C = 2 * Math.PI * 80;
    if (stop()) return head + `<section class="card hero repos"><h2>Consulte avant de reprendre</h2><p class="mut">Les durées de repos sont en pause tant que ce symptôme est signalé. Après l’avis de ton médecin, mets à jour le questionnaire dans ton profil.</p></section>${Coach.warnings(prof).map(warn).join('')}<h2>Ta dernière séance</h2><div class="list">${row(a)}</div>${acts.some(x => x.demo) ? DEMO : ''}`;
    return head + `<section class="card hero ${p}"><div class="ring"><svg viewBox="0 0 180 180" aria-hidden="true"><circle class="bg" cx="90" cy="90" r="80"/><circle class="fg" cx="90" cy="90" r="80" stroke-dasharray="${Math.max(.1, done * C)} ${C}"/></svg><div><b class="num">${p === 'pret' ? '100 %' : Coach.hm(Math.max(1, left))}</b><small>${p === 'pret' ? 'récupéré' : 'avant une séance intense'}</small></div></div><h2>${{ repos: 'Repos', facile: 'Séance facile possible', pret: 'Tu es prêt à repartir' }[p]}</h2><p class="mut">${Coach.next(prof, p)}</p>${p === 'pret' ? '' : steps(w)}</section>${Coach.warnings(prof, wk).map(warn).join('')}
    ${rep ? `<h2>Ma reprise</h2>${repCard()}` : (prof.sante || []).includes('blessure') ? repEntry() : ''}${nextSession()}<h2>Ta dernière séance</h2><div class="list">${row(a)}</div>${p === 'pret' ? '' : `<h2>Récupérer plus vite</h2>${advHtml(a, w)}`}
    <h2>Charge sur 7 jours</h2><div class="rows"><div><span>Charge cumulée</span><b class="num">${wk.w7}</b></div><div><span>Moyenne hebdomadaire du mois</span><b class="num">${wk.base}</b></div></div><p class="foot">100 équivaut à une heure à allure soutenue. Ces repères ne remplacent pas un avis médical : en cas de douleur, de fièvre ou de fatigue inhabituelle, repose-toi et consulte.</p>${acts.some(x => x.demo) ? DEMO : ''}`;
  },
  activites() {
    const L = acts.filter(a => filter === 'all' || a.sport === filter), G = new Map();
    for (const a of L) { const k = D(a.start, { month: 'long', year: 'numeric' }); G.has(k) ? G.get(k).push(a) : G.set(k, [a]); }
    return `<div class="head"><div><h1>Activités</h1><p class="mut">${acts.length} enregistrée${acts.length > 1 ? 's' : ''}</p></div></div>${acts.length ? `<div class="chips">${[['all', 'Toutes'], ...Object.entries(SP)].map(([k, t]) => `<button class="chip" data-f="${k}" aria-pressed="${filter === k}">${t}</button>`).join('')}</div>${L.length ? [...G].map(([k, g]) => { const r = g.filter(a => !a.route); return `<div class="month"><h2>${cap(k)}</h2><span class="mut sm num">${r.length ? dur(r.reduce((s, a) => s + (a.moving || 0), 0)) : ''}</span></div><div class="list">${g.map(row).join('')}</div>`; }).join('') : `<p class="mut" style="padding:20px 4px">Aucune activité en ${SP[filter].toLowerCase()} pour l’instant.</p>`}${acts.some(x => x.demo) ? DEMO : ''}` : EMPTY()}`;
  },
  bilan() {
    const R = real(); if (!R.length) return `<div class="head"><h1>Bilan</h1></div>${EMPTY()}`;
    const mon = new Date(); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7);
    const val = a => metric === 'charge' ? Coach.load(a, prof).v : a[metric] || 0, W = [];
    for (let i = 11; i >= 0; i--) { const s = new Date(mon); s.setDate(s.getDate() - 7 * i); const e = new Date(s); e.setDate(e.getDate() + 7); const A = R.filter(a => a.start >= s && a.start < e); W.push({ s, A, v: { run: 0, bike: 0, swim: 0 } }); A.forEach(a => W.at(-1).v[a.sport] += val(a)); }
    const tot = w => w.v.run + w.v.bike + w.v.swim, mx = Math.max(1, ...W.map(tot)), f = x => metric === 'moving' ? dur(x) : metric === 'dist' ? `${n1(x / 1000)} km` : Math.round(x), s = W[wkSel], y = new Date().getFullYear(), Y = R.filter(a => new Date(a.start).getFullYear() === y);
    const best = (sp, t, g, u) => { const A = R.filter(a => a.sport === sp && g(a)); if (!A.length) return ''; const a = A.reduce((m, x) => g(x) > g(m) ? x : m); return `<button data-o="${a.id}"><span>${t}</span><b class="num">${u(a)}</b></button>`; };
    const sp = a => a.dist / a.moving, pace = a => speed(sp(a), a.sport).join(' ');
    const recs = best('run', 'Plus longue course', a => a.dist, a => dist(a.dist, 'run')) + best('run', 'Allure la plus rapide, 5 km et plus', a => a.dist >= 4900 && a.moving && sp(a), pace) + best('bike', 'Plus longue sortie vélo', a => a.dist, a => dist(a.dist, 'bike')) + best('bike', 'Plus gros dénivelé à vélo', a => a.asc, a => `${n1(a.asc, 0)} m`) + best('swim', 'Plus longue nage', a => a.dist, a => dist(a.dist, 'swim'));
    return `<div class="head"><h1>Bilan</h1></div><div class="chips">${[['moving', 'Temps'], ['dist', 'Distance'], ['charge', 'Charge']].map(([k, t]) => `<button class="chip" data-m="${k}" aria-pressed="${metric === k}">${t}</button>`).join('')}</div>
    <section class="card"><p class="mut sm">Semaine du ${D(s.s, { day: 'numeric', month: 'long' })}</p><p style="font-size:30px;font-weight:700;letter-spacing:-.02em" class="num">${f(tot(s))}</p><p class="mut sm">${s.A.length} séance${s.A.length > 1 ? 's' : ''}</p><div class="bars">${W.map((w, i) => `<button data-w="${i}" aria-pressed="${i === wkSel}" aria-label="Semaine du ${D(w.s, { day: 'numeric', month: 'long' })} : ${f(tot(w))}">${['swim', 'bike', 'run'].map(k => w.v[k] ? `<i class="${k}" style="height:${w.v[k] / mx * 92}%"></i>` : '').join('')}<em></em></button>`).join('')}</div><div class="axis"><span>${D(W[0].s, { day: 'numeric', month: 'short' })}</span><span>cette semaine</span></div><div class="key">${Object.keys(SP).filter(k => R.some(a => a.sport === k)).map(k => `<span class="${k}"><i></i>${SP[k]}</span>`).join('')}</div></section>
    <h2>${y}</h2><div class="rows">${Object.keys(SP).map(k => { const A = Y.filter(a => a.sport === k); return A.length ? `<div><span>${SP[k]}<br><span class="mut sm">${A.length} séance${A.length > 1 ? 's' : ''}, ${dur(A.reduce((q, a) => q + (a.moving || 0), 0))}</span></span><b class="num">${dist(A.reduce((q, a) => q + (a.dist || 0), 0), k)}</b></div>` : ''; }).join('') || '<div>Aucune séance cette année</div>'}</div>${recs ? `<h2>Records</h2><div class="rows">${recs}</div>` : ''}`;
  },
  profil() {
    const l = Coach.level(prof), cl = db.kind === 'claude';
    return `<div class="head"><h1>Profil</h1></div><section class="card"><p class="mut sm">Niveau estimé</p><p style="font-size:30px;font-weight:700;letter-spacing:-.02em">${l.n}</p>${lvl(l)}<p class="mut">${l.t}</p><div class="btns"><button class="btn sec" data-a="redo">Refaire le questionnaire</button></div></section>
    <h2>Apparence</h2><div class="rows"><button data-a="style"><span>Style de l’app</span><b>${STY[document.documentElement.dataset.style][0]} ${I(ICO.chev).replace('ic ', 'ic" style="display:inline;vertical-align:-4px')}</b></button></div>
    <h2>Blessure</h2><div class="rows"><button data-t="reprise"><span>Reprise après blessure</span><b>${rep ? repOn() ? `Étape ${rep.i + 1} sur ${rep.st.length}` : 'Terminée' : ''} ${I(ICO.chev).replace('ic ', 'ic" style="display:inline;vertical-align:-4px')}</b></button></div>
    <h2>Repères cardiaques</h2><div class="rows"><div><span>Fréquence max${prof.fcmax ? '' : ' (estimée)'}</span><b class="num">${Coach.hrMax(prof)} bpm</b></div><div><span>Au repos${prof.fcrepos ? '' : ' (estimée)'}</span><b class="num">${Coach.hrRest(prof)} bpm</b></div></div>
    <h2>Montres et données</h2><div class="rows"><button data-a="garmin"><span>Synchronisation Garmin</span>${I(ICO.chev)}</button><button data-a="strava"><span>Importer de Strava</span>${I(ICO.chev)}</button><button data-a="add"><span>Importer des fichiers</span>${I(ICO.chev)}</button><button data-a="backup" ${acts.length ? '' : 'disabled'}><span>Sauvegarder toutes mes activités</span>${I(ICO.down)}</button></div><p class="foot">${cl ? 'Tes activités sont enregistrées dans l’espace privé de cette page, lié à ton compte Claude.' : 'Tes activités restent sur cet appareil. Fais une sauvegarde de temps en temps : elle se restaure par « Importer des fichiers ».'}</p>`;
  },
};
const DEMO = '<div class="btns"><button class="btn sec" data-a="undemo">Retirer les exemples</button></div>';

/* ---------- plan d'entraînement ---------- */
const JR = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'], dstr = (s, o) => Plan.at(s).toLocaleDateString('fr-FR', o);
const savePlan = () => db.set('meta', 'plan', plan), today = () => Plan.iso(new Date());
const allS = () => plan.w.flatMap(w => w.s), findS = id => allS().find(s => s.id === id);
const sDone = (s, T) => s.ok === true || s.ok !== false && T.has(s.id);
const PICO = { rec: '<circle cx="12" cy="4.500" r="1.800"/><path d="M12 8v6M5 10.500c3 .5 4-2.500 7-2.500s4 3 7 2.500M4 19c3 0 5-5 8-5s5 5 8 5"/>', flag: '<path d="M6 21V4M6 5c4-2.500 7 2.500 12 0v9c-5 2.500-8-2.500-12 0"/>' };
const sMeta = s => `${s.up ? `+${n1(s.up, 0)} m, ` : ''}${Plan.hm(s.m * 60)}${s.km ? `, ${s.race ? '' : 'env. '}${s.sp === 'swim' && s.km < 10 ? `${n1(s.km * 1000, 0)} m` : `${n1(s.km)} km`}` : ''}`;
function sRow(s, T, day = true) {
  const ok = sDone(s, T), miss = !ok && s.d < today();
  return `<button class="act ses ${SP[s.sp] ? s.sp : 'rec'} ${s.race ? 'race' : ''}" data-s="${esc(s.id)}"><div class="th">${I(s.race ? PICO.flag : ICO[s.sp] && SP[s.sp] ? ICO[s.sp] : PICO.rec)}</div><div><span>${day ? cap(dstr(s.d, { weekday: 'long', day: 'numeric', month: 'short' })) : ''}${s.d === today() ? ', aujourd’hui' : ''}</span><b>${esc(s.n)}</b><span class="num">${s.race ? 'Jour de course' : sMeta(s)}${s.sp === 'rec' ? ', récupération active' : ''}</span></div><div class="r">${ok ? `<span class="done">${I(ICO.check)}<span class="vh">Faite</span></span>` : miss ? '<span>Passée</span>' : I(ICO.chev)}</div></button>`;
}
function nextSession() {
  if (!plan || stop()) return ''; const T = Plan.track(plan, acts), s = allS().filter(x => x.d >= today() && !sDone(x, T) && !(repOn() && x.sp === 'run')).sort((a, b) => a.d < b.d ? -1 : 1)[0];
  return s ? `<h2>Prochaine séance du plan</h2><div class="list">${sRow(s, T)}</div>` : '';
}
// Séance exigeante prévue alors que la récupération n'est pas finie ce jour-là
function tired(s) {
  if (s.sp === 'rec' || s.race || !(s.e >= 6 || s.L)) return null; const a = real()[0]; if (!a) return null;
  if (Plan.track(plan, acts).has(s.id)) return null;
  const w = Coach.windows(acts, prof).get(a.id), t = Plan.at(s.d).getTime() + 6 * H; return w && s.d >= today() && t < w.end ? w : null;
}
V.plan = () => {
  const head = t => `<div class="head"><div><h1>Plan</h1>${t ? `<p class="mut">${t}</p>` : ''}</div></div>`;
  if (stop()) return `${head('')}${Coach.warnings(prof).map(warn).join('')}<p class="foot">Le plan reprendra après l’avis de ton médecin, une fois le questionnaire mis à jour dans ton profil.</p>`;
  if (!plan) return `${head('')}<div class="card" style="text-align:center;padding:30px 20px"><div style="color:var(--blue)">${I(PICO.flag).replace('ic ', 'ic " style="width:60px;height:60px')}</div><h2 style="margin:14px 0 6px">Prépare ta prochaine course</h2><p class="mut">Donne la date et les caractéristiques de ta course. Allure construit tes semaines selon ton niveau : 3 entraînements au maximum et 2 séances de récupération active.</p><div class="btns"><button class="btn" data-a="planform">Créer mon plan</button></div></div>${rep ? `<h2>Ma reprise</h2>${repCard()}` : repEntry()}${placeCard()}`;
  const c = plan.c, T = Plan.track(plan, acts), left = Plan.diff(today(), c.date), W = plan.w, cw = W.findIndex(w => today() >= w.d && today() <= Plan.add(w.d, 6));
  if (wkPlan == null || !W[wkPlan]) wkPlan = cw >= 0 ? cw : today() < W[0].d ? 0 : W.length - 1;
  const w = W[wkPlan], vol = x => x.s.filter(s => s.sp !== 'rec' && !s.race).reduce((q, s) => q + s.m, 0), mx = Math.max(1, ...W.map(vol)), tr = w.s.filter(s => s.sp !== 'rec' && !s.race), past = allS().filter(s => s.d <= today()), ok = past.filter(s => sDone(s, T)).length;
  const al = w.s.map(s => [s, tired(s)]).find(x => x[1]);
  return `${head(esc(c.nom))}<section class="card"><div class="race"><div><p class="big num">${left > 0 ? `J-${left}` : left === 0 ? 'C’est le jour J' : 'Course passée'}</p><p class="mut">${cap(dstr(c.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</p></div></div>
  <dl class="stats" style="margin-top:16px;grid-template-columns:repeat(2,minmax(0,1fr))"><div><dt>${Plan.TYPES[c.type].n}</dt><dd class="num" style="font-size:21px">${c.type === 'tri' ? `${n1(c.km)} + ${n1(c.kmV)} + ${n1(c.kmC)}` : c.type === 'nage' ? `${n1(c.km * 1000, 0)} <small>m</small>` : n1(c.km)}${c.type === 'nage' ? '' : ' <small>km</small>'}${c.asc ? ` <small>+${n1(c.asc, 0)} m</small>` : ''}</dd></div><div><dt>${c.but ? 'Objectif' : 'Temps estimé'}</dt><dd class="num" style="font-size:21px">${Plan.hm(c.but || plan.pred)}</dd></div></dl>
  <div class="bars pl" style="grid-template-columns:repeat(${W.length},minmax(0,1fr));gap:${W.length > 20 ? 2 : 4}px">${W.map((x, i) => `<button data-pw="${i}" class="${x.ph}" aria-pressed="${i === wkPlan}" aria-label="Semaine du ${dstr(x.d, { day: 'numeric', month: 'long' })}, ${Plan.PHASES[x.ph]}, ${Plan.hm(vol(x) * 60)}"><i style="height:${Math.max(6, vol(x) / mx * 92)}%"></i><em ${i === cw ? 'class="cw"' : ''}></em></button>`).join('')}</div><div class="key">${[...new Set(W.map(x => x.ph))].map(k => `<span class="${k}"><i></i>${Plan.PHASES[k]}</span>`).join('')}</div></section>
  ${repOn() ? `${warn({ t: 'Reprise en cours : laisse de côté les séances de course de ce plan et suis tes étapes. Garde le vélo, la natation et le renforcement qui ne font pas mal.' })}<h2>Ma reprise</h2>${repCard()}` : rep ? repCard() : ''}${plan.warn.map(t => warn({ t })).join('')}
  <div class="wnav"><button data-pw="${wkPlan - 1}" ${wkPlan ? '' : 'disabled'} aria-label="Semaine précédente">${I(ICO.back)}</button><div><h2>${wkPlan === cw ? 'Cette semaine' : `Semaine du ${dstr(w.d, { day: 'numeric', month: 'short' })}`}</h2><p class="mut sm">${Plan.PHASES[w.ph]}${w.light ? ', semaine allégée' : ''}${tr.length ? `, ${Plan.hm(vol(w) * 60)} d’entraînement` : ''}</p></div><button data-pw="${wkPlan + 1}" ${wkPlan < W.length - 1 ? '' : 'disabled'} aria-label="Semaine suivante">${I(ICO.chev)}</button></div>
  ${al ? warn({ t: `Ta récupération ne sera pas finie pour « ${al[0].n} » (${dstr(al[0].d, { weekday: 'long' })}). Ouvre la séance pour la décaler ou l’alléger.` }) : ''}
  ${w.s.length ? `<div class="list">${w.s.map(s => sRow(s, T)).join('')}</div>` : '<p class="card mut">Plus rien de prévu cette semaine. Le plan commence lundi.</p>'}
  ${rep ? '' : repEntry()}${placeCard()}${past.length ? `<h2>Suivi</h2><p class="foot" style="margin-top:0">${ok} séance${ok > 1 ? 's' : ''} faite${ok > 1 ? 's' : ''} sur ${past.length} prévue${past.length > 1 ? 's' : ''} à ce jour.</p>` : ''}
  <div class="btns"><button class="btn sec" data-a="planics">Ajouter à mon calendrier</button><button class="btn sec" data-a="planform">Modifier la course ou mes jours</button><button class="btn danger" data-a="plandel">Supprimer le plan</button></div><p class="foot">Les séances se cochent seules quand tu importes l’activité. Ce plan donne des repères : en cas de douleur ou de fatigue inhabituelle, repose-toi et consulte.</p>`;
};
function sesSheet(id) {
  const s = findS(id); if (!s) return; const T = Plan.track(plan, acts), a = T.get(s.id), ok = sDone(s, T), e = s.x && Plan.EX[s.x], w = tired(s), hr = (s.e >= 6 || s.L) && !s.race;
  sheet(s.n, `<p class="mut">${cap(dstr(s.d, { weekday: 'long', day: 'numeric', month: 'long' }))}, ${sMeta(s)}${s.e ? `, effort ${s.e} sur 10` : ''}</p>${w ? warn({ t: `D’après ta dernière séance, tu seras prêt pour un effort intense ${when(w.end)}. Décale cette séance ou fais-la en version facile.` }) : ''}${repOn() && s.sp === 'run' ? warn({ t: 'Tu es en reprise après blessure : suis plutôt ton étape du jour.' }) : ''}
  ${e ? `<p style="margin:14px 0">${e.t}</p><ul class="card adv">${e.x.map(x => `<li><h3>${x[0]}</h3><small>${x[1]}</small><p>${x[2]}</p></li>`).join('')}</ul>` : `<ul class="card adv" style="margin-top:14px">${(s.st || []).map(x => `<li><small>${esc(x[0])}</small><p style="color:var(--ink);font-size:16px">${esc(x[1])}</p></li>`).join('')}</ul>`}
  ${s.route ? `<h2>Parcours choisi</h2><div class="rows"><button data-a="rshow" data-id="${esc(s.id)}"><span>${esc(s.route.n)}</span><b class="num">${n1(s.route.T / 1000)} km, +${n1(s.route.U, 0)} m</b></button></div>` : ''}
  ${a ? `<h2>Activité liée</h2><div class="list">${row(a)}</div>` : ''}<div class="btns"><button class="btn ${ok ? 'sec' : ''}" data-sd="${esc(s.id)}">${ok ? 'Marquer comme non faite' : 'Marquer comme faite'}</button>${['run', 'bike'].includes(s.sp) && !s.race && !ok && penteOf(s) ? `<button class="btn sec" data-a="hfind" data-id="${esc(s.id)}">Choisir une côte, environ ${penteOf(s)} %</button>` : ''}${['run', 'bike'].includes(s.sp) && !s.race && !ok ? `<button class="btn sec" data-a="rfind" data-id="${esc(s.id)}">${s.route ? 'Trouver un autre parcours' : 'Trouver un parcours'}</button>` : ''}${hr && !ok && s.d >= today() ? `<button class="btn sec" data-se="${esc(s.id)}">Passer en version facile</button>` : ''}</div>${s.race || ok ? '' : `<div class="q"><label for="sm">Déplacer la séance</label><input type="date" id="sm" data-sm="${esc(s.id)}" value="${s.d}" min="${today()}" max="${Plan.add(plan.w.at(-1).d, 6)}"></div>`}`);
}
async function moveS(id, d) {
  const s = findS(id); if (!/^\d{4}-\d\d-\d\d$/.test(d) || d === s.d) return; const w = plan.w.find(x => d >= x.d && d <= Plan.add(x.d, 6));
  if (!w || d < today()) return toast('Choisis une date à venir, dans la durée du plan'); if (d === plan.c.date) return toast('C’est le jour de ta course');
  if (s.sp !== 'rec' && w.s.filter(x => x !== s && x.sp !== 'rec').length >= 3) return toast('Cette semaine a déjà 3 entraînements');
  if (s.sp !== 'rec' && w.s.some(x => x !== s && x.sp !== 'rec' && x.d === d)) return toast('Un entraînement est déjà prévu ce jour-là');
  const old = plan.w.find(x => x.s.includes(s)), od = s.d; old.s = old.s.filter(x => x !== s); s.d = d; w.s.push(s); w.s.sort((a, b) => a.d < b.d ? -1 : 1);
  try { await savePlan(); } catch (e) { w.s = w.s.filter(x => x !== s); s.d = od; old.s.push(s); return fail(e); }
  wkPlan = plan.w.indexOf(w); closeSheet(); render(); toast(`Séance déplacée au ${dstr(d, { weekday: 'long', day: 'numeric', month: 'long' })}`);
}
function planForm() {
  const c = plan ? plan.c : null, T = Plan.TYPES, ty = c ? c.type : { run: 'route', bike: 'velo', swim: 'nage' }[(prof.sports || [])[0]] || 'route', J = c ? c.jours : [1, 3, 6], sp = c ? c.sports : prof.sports || ['run'], h = c && c.but ? c.but : 0;
  sheet(c ? 'Modifier le plan' : 'Ta course', `<form id="pf" novalidate><div class="q"><label for="p-n">Nom de la course</label><input type="text" id="p-n" maxlength="60" value="${c ? esc(c.nom) : ''}" placeholder="Semi d’Annecy"></div><div class="q"><label for="p-d">Date</label><input type="date" id="p-d" min="${Plan.add(today(), 1)}" value="${c ? c.date : ''}"></div>
  <div class="q"><label for="p-t">Type de course</label><select id="p-t">${Object.entries(T).map(([k, v]) => `<option value="${k}" ${k === ty ? 'selected' : ''}>${v.n}</option>`).join('')}</select></div><div class="q"><label for="p-p">Distance</label><select id="p-p"></select></div><div id="p-c"></div>
  <div class="q" id="p-ab"><label for="p-a">Dénivelé positif</label><div class="in"><input type="number" inputmode="numeric" id="p-a" min="0" max="15000" value="${c && c.asc ? c.asc : ''}" placeholder="Facultatif"><span>m</span></div></div>
  <div class="q"><p>Temps visé <span class="mut sm">facultatif</span></p><div class="btns two" style="margin:0"><div class="in"><input type="number" inputmode="numeric" id="p-h" aria-label="Heures" min="0" max="30" value="${h ? Math.floor(h / 3600) : ''}"><span>h</span></div><div class="in"><input type="number" inputmode="numeric" id="p-m" aria-label="Minutes" min="0" max="59" value="${h ? Math.round(h % 3600 / 60) : ''}"><span>min</span></div></div></div>
  <div class="q" id="p-sb"><p>Sports à mêler dans le plan</p><div class="chips2" id="p-s">${Object.entries(SP).map(([k, v]) => `<button type="button" class="chip" data-ps="${k}" aria-pressed="${sp.includes(k)}">${v}</button>`).join('')}</div></div>
  <div class="q"><p>Jours d’entraînement <span class="mut sm">2 ou 3 jours</span></p><div class="chips2 days">${JR.map((d, i) => `<button type="button" class="chip" data-pj="${i}" aria-label="${d}" aria-pressed="${J.includes(i)}">${d.slice(0, 3)}</button>`).join('')}</div></div>
  <div class="q"><label for="p-l">Jour de la sortie longue</label><select id="p-l"></select></div><p class="foot" style="margin:10px 4px 0">Deux séances de récupération active (étirements, stretching, renforcement) sont placées les autres jours.</p><div class="btns"><button class="btn">${c ? 'Recalculer le plan' : 'Créer mon plan'}</button></div></form>`);
  const v = k => $('#p-' + k).value.trim(), on = k => [...document.querySelectorAll(`#pf [data-${k}][aria-pressed=true]`)].map(b => b.dataset[k]);
  const fld = (k, l, x) => `<div class="q"><label for="p-${k}">${l}</label><div class="in"><input type="number" inputmode="decimal" step="any" id="p-${k}" min="0.1" max="400" value="${x ?? ''}"><span>km</span></div></div>`;
  const cust = () => { const t = v('t'), o = v('p') === 'x', k = c && c.type === t ? c : {}; $('#p-c').innerHTML = !o ? '' : t === 'tri' ? fld('k1', 'Natation', k.km) + fld('k2', 'Vélo', k.kmV) + fld('k3', 'Course à pied', k.kmC) : fld('k1', 'Distance exacte', k.km); };
  const type = () => { const t = v('t'), D = T[t].d, i = c && c.type === t ? D.findIndex(x => x[1] === c.km && (t !== 'tri' || x[2] === c.kmV && x[3] === c.kmC)) : Math.min(1, D.length - 1); $('#p-p').innerHTML = D.map((x, j) => `<option value="${j}" ${j === i ? 'selected' : ''}>${x[0]}</option>`).join('') + `<option value="x" ${i < 0 ? 'selected' : ''}>Autre distance</option>`; $('#p-ab').hidden = t === 'nage'; $('#p-sb').hidden = t === 'tri'; cust(); };
  const days = () => { const J = on('pj').map(Number), cur = $('#p-l').value === '' ? (c ? c.jourLong : 6) : +$('#p-l').value; $('#p-l').innerHTML = J.map(j => `<option value="${j}" ${j === (J.includes(cur) ? cur : J.at(-1)) ? 'selected' : ''}>${JR[j]}</option>`).join(''); };
  type(); days(); $('#p-t').onchange = type; $('#p-p').onchange = cust;
  $('#pf').onclick = e => { const b = e.target.closest('[data-ps],[data-pj]'); if (!b) return; const up = b.getAttribute('aria-pressed') !== 'true'; if (b.dataset.pj && up && on('pj').length >= 3) return toast('3 jours d’entraînement au maximum'); b.setAttribute('aria-pressed', up); if (b.dataset.pj) days(); };
  $('#pf').onsubmit = async e => {
    e.preventDefault(); const t = v('t'), D = T[t].d[v('p')], km = D ? D[1] : +v('k1'), J = on('pj').map(Number), but = (+v('h') || 0) * 3600 + (+v('m') || 0) * 60, date = v('d');
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || date <= today()) return toast('Indique une date de course à venir'); if (Plan.diff(today(), date) > 730) return toast('Choisis une course dans les deux ans');
    const q = { type: t, date, nom: v('n') || T[t].n, km, asc: t === 'nage' ? 0 : Math.max(0, +v('a') || 0), but: but || null, sports: on('ps'), jours: J, jourLong: +v('l') };
    if (t === 'tri') { q.kmV = D ? D[2] : +v('k2'); q.kmC = D ? D[3] : +v('k3'); }
    if (!(km > 0) || t === 'tri' && !(q.kmV > 0 && q.kmC > 0)) return toast('Indique la distance'); if (km > { route: 110, trail: 180, velo: 400, nage: 30, tri: 10 }[t]) return toast('Vérifie la distance, elle paraît trop longue'); if (J.length < 2) return toast('Choisis au moins 2 jours d’entraînement');
    const est = Plan.estimate(q, Plan.refs(prof, acts)); if (but && (but < est * .4 || but > est * 4)) return toast('Vérifie le temps visé');
    try { await replan(q); } catch (x) { return fail(x); } closeSheet(); go('plan');
  };
}

/* ---------- reprise après blessure ---------- */
const RU = { lcc: 'https://lacliniqueducoureur.com/pages/programmes-de-retour-de-blessure-a-telecharger/' };
const saveRep = () => db.set('meta', 'reprise', rep), repOn = () => !!rep && rep.i < rep.st.length, repWait = () => rep && rep.log.length && !rep.log.at(-1).v ? rep.log.at(-1) : null;
const repDay = () => rep.next && rep.next > today() ? rep.next : today(), repWhen = d => d === today() ? 'Aujourd’hui' : d === Plan.add(today(), 1) ? 'Demain' : cap(dstr(d, { weekday: 'long', day: 'numeric', month: 'long' }));
const weeks = () => Math.max(1, Math.round((rep.st.length - rep.i) / rep.c.freq));
function repCard(full) { // carte d'état : préparation, bilan du matin à donner, ou prochaine étape
  if (!rep) return ''; const e = repWait(), s = rep.st[rep.i], l = rep.log.at(-1);
  if (!rep.pret && !e) return `${l && l.doc ? warn({ s: 1, t: 'Ta blessure réagit mal à la reprise. Fais le point avec ton médecin ou ton kiné avant de recourir.' }) : ''}<section class="card"><p class="mut sm">Reprise après blessure</p><h2 style="margin:4px 0 6px">${l && l.doc ? 'Course en pause' : 'Pas encore prêt à courir'}</h2><p class="mut">Continue le renforcement et un sport sans impact, si c’est indolore. ${l && l.doc ? `Refais le test avant de recourir, pas avant ${repWhen(repDay()).toLowerCase()}.` : 'Refais le test dans deux ou trois jours.'}</p><div class="btns"><button class="btn" data-a="reptest">Refaire le test</button>${full ? '' : '<button class="btn sec" data-t="reprise">Voir ma reprise</button>'}</div></section>`;
  if (!s) return `<section class="card"><p class="mut sm">Reprise après blessure</p><h2 style="margin:4px 0 6px">Reprise terminée</h2><p class="mut">Tu cours ${rep.c.cible} min et tu as retrouvé l’allure et les côtes. Augmente ensuite ton volume d’environ 10 % par semaine au plus.</p><div class="btns"><button class="btn" data-a="${plan ? 'repplan' : 'planform'}">${plan ? 'Recalculer mon plan' : 'Créer mon plan d’entraînement'}</button><button class="btn sec" data-a="repdel">Fermer la reprise</button></div></section>`;
  if (e) { const early = e.j >= today(); return `<section class="card"><p class="mut sm">${title0(e.i)}, ${e.j === today() ? 'faite aujourd’hui' : `le ${dstr(e.j, { weekday: 'long', day: 'numeric' })}`}</p><h2 style="margin:4px 0 6px">${early ? 'Verdict demain matin' : 'Comment ça va depuis la séance ?'}</h2><p class="mut">${early ? 'C’est la réaction du lendemain qui décide de la suite. Reviens demain, après tes premiers pas.' : 'Pense à tes premiers pas ce matin, comparés à ton état avant la séance.'}</p>${early ? (full ? '' : '<div class="btns"><button class="btn sec" data-t="reprise">Voir ma reprise</button></div>') : `<div class="opts" style="margin-top:14px;background:var(--fill)">${['Comme avant, ou mieux', 'Un peu plus douloureux ou raide', 'Nettement plus douloureux ou raide'].map((t, i) => `<button data-rm="${i}">${t}${I(ICO.chev)}</button>`).join('')}</div>`}</section>`; }
  const d = repDay(), j = l && l.v ? Reprise.TXT[l.v] : null;
  return `<section class="card run"><p class="mut sm">${repWhen(d)}, étape ${rep.i + 1} sur ${rep.st.length}</p><h2 style="margin:4px 0 4px;font-size:26px">${esc(Reprise.title(s))}</h2><p class="mut">${esc(Reprise.sub(s))}${s.k === 'mc' || s.k === 'c' ? `. ${Reprise.total(s)} min en tout, avec 5 min de marche avant et après.` : ''}</p><div class="pbar" role="img" aria-label="${rep.i} étapes faites sur ${rep.st.length}"><i style="width:${rep.i / rep.st.length * 100}%"></i></div>${j && full ? `<p class="sm" style="margin-top:12px"><b>${j[0]}.</b> ${j[1]}</p>` : ''}<div class="btns">${d > today() ? '' : '<button class="btn" data-a="repgo">Lancer la séance guidée</button>'}${s.g && !inClaude() ? '<button class="btn sec" data-a="rephill">Choisir une côte</button>' : ''}<button class="btn sec" data-a="replog">Je l’ai faite, noter la douleur</button>${full ? '' : '<button class="btn sec" data-t="reprise">Voir ma reprise</button>'}${full && l && l.skip ? '<button class="btn sec" data-a="repskip">Très facile : sauter une étape</button>' : ''}</div></section>`;
}
const title0 = i => rep.st[i] ? esc(Reprise.title(rep.st[i])) : 'Séance';
const repEntry = () => rep ? '' : `<h2>Après une blessure</h2><div class="rows"><button data-a="repform"><span>Reprendre la course en douceur<br><span class="mut sm">Marche et course, guidées par ta douleur</span></span>${I(ICO.chev)}</button></div>`;
V.reprise = () => {
  const bar = `<div class="bar"><button data-t="plan">${I(ICO.back)}Plan</button></div>`, head = `${bar}<div class="head"><div><h1>Reprise</h1>${rep ? `<p class="mut">${Reprise.ZONES[rep.c.zone].n}, progression ${rep.own ? 'personnelle' : Reprise.LV[rep.lv].n.toLowerCase()}</p>` : ''}</div></div>`;
  if (stop()) return head + Coach.warnings(prof).map(warn).join('');
  if (!rep) return `${head}<section class="card"><h2 style="margin:0 0 6px">Recourir sans rechuter</h2><p class="mut">Tu alternes marche et course, puis tu cours un peu plus à chaque étape. Ta douleur pendant la séance et le lendemain matin décide si tu avances, répètes ou recules.</p><div class="btns"><button class="btn" data-a="repform">Commencer</button></div></section>${repSrc()}`;
  const Z = Reprise.ZONES[rep.c.zone], S = rep.st, P = []; S.forEach((s, i) => { const t = Reprise.STAGE[s.k]; P.length && P.at(-1).t === t ? P.at(-1).L.push(i) : P.push({ t, L: [i] }); });
  const cross = [(prof.sports || []).includes('bike') && 'vélo souple', (prof.sports || []).includes('swim') && 'natation', 'course dans l’eau'].filter(Boolean);
  return `${head}${repCard(true)}
  <h2>Les règles</h2><ul class="card adv"><li><h3>${rep.c.kind === 'os' ? 'Aucune douleur sur l’os' : '2 sur 10 au maximum'}</h3><p>${rep.c.kind === 'os' ? 'Après une fracture de fatigue, arrête-toi dès que la zone fait mal.' : 'Une gêne légère est acceptable. À 3, répète l’étape. À 4 ou plus, arrête-toi et recule.'}</p></li><li><h3>Le lendemain matin compte autant</h3><p>Plus de douleur, de raideur ou de gonflement qu’avant la séance : c’était trop.</p></li><li><h3>Peu, mais souvent</h3><p>${rep.c.freq} séances courtes par semaine${rep.c.freq < 5 || rep.c.kind === 'os' ? ', avec un jour entre deux' : ''}. Cours sur le plat, à une allure où tu peux parler.</p></li><li><h3>${Z.n}</h3><p>${Z.t}</p></li></ul>
  <h2>Renforcement</h2><ul class="card adv">${Z.x.map(k => Reprise.X[k]).map(x => `<li><h3>${x[0]}</h3><small>${x[1]}</small><p>${x[2]}</p></li>`).join('')}</ul><p class="foot">2 ou 3 fois par semaine, à 2 sur 10 de douleur au maximum${rep.c.kind === 'os' || rep.c.kind === 'chir' ? ', avec l’accord de ton kiné' : ''}. Les autres jours : ${cross.join(', ').replace(/, ([^,]*)$/, ' ou $1')}, 20 à 40 min si c’est indolore.</p>
  <h2>Les étapes</h2>${P.map((g, n) => `<details ${g.L.includes(rep.i) ? 'open' : ''}><summary>${g.L.at(-1) < rep.i ? `<span style="color:var(--ok);display:grid">${I(ICO.check)}</span>` : ''}<span>${g.t}<br><span class="mut sm" style="font-weight:400">${g.L.length} étape${g.L.length > 1 ? 's' : ''}</span></span>${I(ICO.chev)}</summary><ol class="rst" start="${g.L[0] + 1}">${g.L.map(i => `<li ${i === rep.i ? 'class="now" aria-current="step"' : i < rep.i ? 'class="mut"' : ''}>${esc(Reprise.title(S[i]))}<span class="mut sm">${S[i].k === 'mc' ? ', ' + esc(Reprise.sub(S[i])).replace(' entre chaque', '') : ''}</span></li>`).join('')}</ol></details>`).join('')}<p class="foot">${repOn() ? `Encore environ ${weeks()} semaine${weeks() > 1 ? 's' : ''} si tout se passe bien. ` : ''}Compte plus long si tu dois répéter des étapes.</p>
  ${rep.log.length ? `<h2>Mes séances</h2><div class="rows">${rep.log.slice(-12).reverse().map(e => `<div><span>${title0(e.i)}<br><span class="mut sm">${cap(dstr(e.j, { weekday: 'short', day: 'numeric', month: 'short' }))}${e.v ? `, ${Reprise.TXT[e.v][0].toLowerCase()}` : ''}</span></span><b class="num">${e.d}/10</b></div>`).join('')}</div>` : ''}
  ${repSrc()}<div class="btns"><button class="btn sec" data-a="repform">Modifier ma reprise</button><button class="btn danger" data-a="repdel">Arrêter la reprise</button></div>`;
};
const repSrc = () => `<h2>Sources</h2><div class="rows"><a href="${RU.lcc}" target="_blank" rel="noopener"><span>La Clinique Du Coureur<br><span class="mut sm">Programmes officiels de retour de blessure</span></span></a><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7740062/" target="_blank" rel="noopener"><span>Esculier, Maggs et Dubois, 2020<br><span class="mut sm">Douleur du genou : 2 sur 10 au maximum</span></span></a><a href="https://link.springer.com/article/10.1007/s40279-024-02051-y" target="_blank" rel="noopener"><span>George et coll., 2024<br><span class="mut sm">Critères de reprise après une fracture de fatigue</span></span></a></div><p class="foot">Les étapes sont calculées par Allure. Ce n’est pas un programme de La Clinique Du Coureur, et l’app n’est pas liée à elle. Ces repères ne remplacent pas un diagnostic : si tu as un kiné ou un médecin, ses consignes passent avant.</p>`;
let rq = null;
const rOpts = (k, L, multi) => `<div class="opts" role="${multi ? 'group' : 'radiogroup'}">${L.map(([v, t, s]) => `<button type="button" role="${multi ? 'checkbox' : 'radio'}" aria-checked="${multi ? rq[k].includes(v) : rq[k] === v}" data-rk="${k}" data-rv="${v}"><span>${t}${s ? `<br><span class="mut sm" style="font-weight:400">${s}</span>` : ''}</span>${I(ICO.check)}</button>`).join('')}</div>`;
function repForm() {
  const c = rep ? rep.c : {}; rq = { zone: c.zone, kind: c.kind, arret: c.arret, cible: c.cible || 45, freq: c.freq || 4, prog: rep && rep.own ? 'own' : 'app', flags: [], ready: [], own: rep && rep.own ? rep.st.slice(0, rep.p1) : null }; repStep(0);
}
function repStep(n) {
  rq.n = n; const R = Reprise, H = t => `<p class="mut">${t}</p>`, q = (t, h) => `<div class="q"><p>${t}</p>${h}</div>`, nx = t => `<div class="btns ${n ? 'two' : ''}">${n ? '<button class="btn sec" data-a="repback">Retour</button>' : ''}<button class="btn" data-a="repnext">${t}</button></div>`, chips = (k, L) => `<div class="chips2">${L.map(([v, t]) => `<button type="button" class="chip" data-rk="${k}" data-rv="${v}" aria-pressed="${rq[k] === v}">${t}</button>`).join('')}</div>`;
  const S = [
    () => ['Ta blessure', q('Où as-tu mal ?', chips('zone', Object.entries(R.ZONES).map(([k, z]) => [k, z.n]))) + q('Quel type de blessure ?', rOpts('kind', Object.entries(R.KINDS).map(([k, x]) => [k, x.n, x.s]))) + q('Depuis quand ne cours-tu plus ?', chips('arret', R.ARRET.map((t, i) => [i, t]))) + nx('Continuer')],
    () => ['Signes à vérifier', H('As-tu un de ces signes en ce moment ?') + `<div style="margin-top:14px">${rOpts('flags', R.FLAGS, true)}</div>` + nx('Continuer')],
    () => ['Es-tu prêt à courir ?', H('Coche ce qui est vrai aujourd’hui. Arrête un test dès qu’il fait mal.') + `<div style="margin-top:14px">${rOpts('ready', R.READY(rq.kind), true)}</div>` + nx(rq.test ? 'Valider' : 'Continuer')],
    () => ['Ton programme', q('Ta sortie habituelle avant la blessure', chips('cible', [[30, '30 min'], [45, '45 min'], [60, '1 h'], [75, '1 h 15 ou plus']])) + q('Séances par semaine', chips('freq', [[3, '3'], [4, '4'], [5, '5']])) + `<p class="foot" style="margin:8px 4px 0">La Clinique Du Coureur conseille 4 à 6 séances courtes. Garde 3 si tu débutes ou si la zone est sensible.</p>` + q('Programme de marche et course', rOpts('prog', [['app', 'Calculé par Allure', `Progression ${R.LV[R.level(rq)].n.toLowerCase()}, selon ta blessure`], ['own', 'Coller un programme', 'Le PDF de La Clinique Du Coureur ou celui de ton kiné']])) + nx(rq.prog === 'own' ? 'Continuer' : rep ? 'Enregistrer' : 'Créer ma reprise')],
    () => ['Coller un programme', `<p class="mut">Les tableaux de La Clinique Du Coureur sont sous droits réservés : Allure ne les contient pas. Tu peux y mettre ton exemplaire, il reste sur cet appareil.</p><ol class="rst" style="margin:12px 0 0"><li><a class="link" href="${RU.lcc}" target="_blank" rel="noopener">Ouvre la page officielle</a> et télécharge le PDF.</li><li>Copie les lignes d’un programme.</li><li>Colle-les ici, ou écris une étape par ligne.</li></ol><div class="q"><label for="r-own">Étapes</label><textarea id="r-own" rows="6" maxlength="20000" placeholder="6x (3'C / 2'M)&#10;25' continues">${rq.txt ? esc(rq.txt) : ''}</textarea></div><p class="foot">C : course, M : marche. Le nombre est en minutes.</p><div id="r-prev" aria-live="polite"></div>${nx(rep ? 'Enregistrer' : 'Créer ma reprise')}`],
  ];
  const [t, h] = S[n](); sheet(t, h); $('.sh').scrollTop = 0;
  if (n === 4) { const T = $('#r-own'); if (!rq.txt && rq.own) T.value = rq.own.map(s => s.k === 'mc' ? `${s.n}x (${String(s.r).replace('.', ',')}'C / ${String(s.w).replace('.', ',')}'M)` : `${s.m}' continues`).join('\n'); T.oninput = () => { rq.txt = T.value; rq.own = R.parse(T.value); repPrev(); }; if (T.value && !rq.own) rq.own = R.parse(T.value); repPrev(); }
}
function repPrev() { const L = rq.own || [], e = $('#r-prev'); if (!e) return; e.innerHTML = !L.length ? ($('#r-own').value.trim() ? '<p class="foot">Aucune étape reconnue pour l’instant.</p>' : '') : `<h2>${L.length} étape${L.length > 1 ? 's' : ''} lue${L.length > 1 ? 's' : ''}</h2>${Reprise.mixed(L) ? `${warn({ t: 'L’ordre semble mélangé, ce qui arrive en copiant un tableau. Vérifie la liste avec ton PDF, ou range-la de la plus facile à la plus longue.' })}<div class="btns"><button class="btn sec" data-a="repsort">Ranger les étapes</button></div>` : ''}<ol class="rst card" style="margin-top:12px;padding-left:44px">${L.map(s => `<li>${Reprise.title(s)}${s.k === 'mc' ? `<span class="mut sm">, ${Reprise.sub(s).replace(' entre chaque', '')}</span>` : ''}</li>`).join('')}</ol>`; }
function repStopSheet() {
  const m = rq.flags.includes('mollet'); sheet('Consulte avant de courir', `${warn({ s: 1, t: m ? 'Un mollet gonflé, chaud et douloureux peut être une phlébite : consulte aujourd’hui. Si tu es essoufflé ou si tu as mal à la poitrine, appelle le 15 ou le 112.' : 'Ce signe demande un avis médical avant toute reprise de la course.' })}<p class="mut" style="margin-top:14px">Un médecin ou un kiné confirmera le diagnostic et te dira quand recommencer. ${rep ? 'Ta reprise est en pause : refais le test ensuite.' : 'Reviens créer ta reprise ensuite.'}</p><div class="btns"><button class="btn" data-a="close">J’ai compris</button></div>`);
}
async function repNext() {
  const R = Reprise, n = rq.n;
  if (n === 0) { if (!rq.zone) return toast('Choisis la zone douloureuse'); if (!rq.kind) return toast('Choisis le type de blessure'); if (rq.arret == null) return toast('Indique depuis quand tu ne cours plus'); rq.ready = []; return repStep(1); }
  if (n === 1) { if (!rq.flags.length) return toast('Coche un signe, ou « Rien de tout cela »'); if (!rq.flags.includes('rien')) { if (rq.test && rep.pret) { const o = { ...rep }; rep.pret = false; try { await saveRep(); } catch (e) { rep = o; return fail(e); } render(); } return repStopSheet(); } return repStep(2); }
  const pret = R.READY(rq.kind).every(([k]) => rq.ready.includes(k));
  if (n === 2) { if (!rq.test) return repStep(3); const o = { ...rep }; rep.pret = pret; try { await saveRep(); } catch (e) { rep = o; return fail(e); } closeSheet(); go('reprise'); return toast(pret ? 'Tu peux commencer, en douceur' : 'Pas encore : réessaie dans deux ou trois jours'); }
  if (n === 3 && rq.prog === 'own') return repStep(4);
  if (n === 4 && !(rq.own || []).length) return toast('Colle ou écris au moins une étape');
  if (n === 3 && rep && !rep.own && ['zone', 'kind', 'arret', 'cible'].every(k => rep.c[k] === rq[k])) { const o = structuredClone(rep); rep.c.freq = rq.freq; rep.pret = pret; try { await saveRep(); } catch (e) { rep = o; return fail(e); } closeSheet(); go('reprise'); return toast('Reprise mise à jour'); }
  const old = rep; rep = { ...R.build({ zone: rq.zone, kind: rq.kind, arret: rq.arret, cible: rq.cible, freq: rq.freq }, n === 4 ? rq.own : null), pret };
  try { await saveRep(); } catch (e) { rep = old; return fail(e); } closeSheet(); go('reprise'); if (old && old.log.length) toast('Nouvelle reprise créée', 'Annuler', async () => { rep = old; try { await saveRep(); } catch (e) { fail(e); } render(); });
}
function repLog(note) {
  rq = { d: null, boite: null, j: today() }; const s = rep.st[rep.i]; if (!s) return;
  sheet('Après la séance', `<p class="mut">${esc(Reprise.title(s))}${note ? `. ${note}` : ''}</p><div class="q"><p id="rd">Douleur la plus forte pendant la séance</p><div class="rpe" role="group" aria-labelledby="rd" style="grid-template-columns:repeat(11,minmax(0,1fr));margin-top:0">${[...Array(11).keys()].map(i => `<button type="button" data-rd="${i}" aria-pressed="false">${i}</button>`).join('')}</div><p class="foot" style="margin:6px 4px 0">0 : aucune douleur. 10 : la pire imaginable.</p></div><div class="q"><p>As-tu boité, ou la zone a-t-elle gonflé ?</p>${rOpts('boite', [[0, 'Non'], [1, 'Oui']])}</div><div class="q"><label for="r-j">Date</label><input type="date" id="r-j" value="${today()}" max="${today()}" min="${rep.log.length ? Plan.add(rep.log.at(-1).j, 1) : Plan.add(today(), -14)}"></div><div class="btns"><button class="btn" data-a="repsave">Enregistrer</button></div>`);
}
async function repSave() {
  const j = $('#r-j').value, l = rep.log.at(-1); if (rq.d == null) return toast('Note ta douleur, de 0 à 10'); if (rq.boite == null) return toast('Réponds à la question sur la boiterie');
  if (!/^\d{4}-\d\d-\d\d$/.test(j) || j > today() || l && j <= l.j) return toast(l && l.j === j ? 'Une séance est déjà notée ce jour-là' : 'Vérifie la date');
  const o = structuredClone(rep), e = { i: rep.i, d: rq.d, boite: rq.boite === 1, j }; rep.log.push(e); rep.log = rep.log.slice(-200); delete rep.next; if (e.boite || e.d >= 6) { e.am = 0; repApply(e); }
  try { await saveRep(); } catch (x) { rep = o; return fail(x); } closeSheet(); go('reprise'); e.v ? repVerdict(e) : toast(j === today() ? 'Noté. Le verdict vient demain matin' : 'Noté. Dis-nous comment ça va depuis');
}
function repApply(e) { const z = Reprise.judge(rep, e); e.v = z.v; e.doc = z.doc; e.skip = z.skip; rep.i = Math.min(rep.st.length, z.to); rep.next = Plan.add(e.j, z.rest); if (z.doc) rep.pret = false; }
async function repMorning(k) { const o = structuredClone(rep), e = repWait(); if (!e) return; e.am = k; repApply(e); try { await saveRep(); } catch (x) { rep = o; return fail(x); } render(); scrollTo(0, 0); repVerdict(e); }
function repVerdict(e) {
  const t = Reprise.TXT[e.v], s = rep.st[rep.i], first = e.i === 0 && rep.i === 0 && e.v !== 'ok' && e.v !== 'meme';
  sheet(t[0], `<p>${first ? 'Garde quelques jours de marche et de renforcement avant de refaire la première étape.' : t[1]}</p>${e.doc ? warn({ s: 1, t: 'Fais le point avec ton médecin ou ton kiné avant de recourir.' }) : ''}${s ? `<div class="rows" style="margin-top:14px"><div><span>Prochaine étape</span><b>${esc(Reprise.title(s))}</b></div><div><span>Pas avant</span><b>${repWhen(repDay())}</b></div></div>` : '<p class="mut" style="margin-top:10px">C’était la dernière étape. Bravo.</p>'}<div class="btns"><button class="btn" data-a="close">OK</button></div>`);
}
// Minuteur : calé sur l'horloge, il reste juste même si l'écran s'est éteint
let tm = null;
function timer() {
  const s = rep.st[rep.i], S = Reprise.segs(s); let z = 0; const E = S.map(x => z += x[1]); tm = { S, E, at: Date.now(), off: 0, run: true, k: -1, n: 0, beep: 0 };
  try { tm.ac = new (window.AudioContext || window.webkitAudioContext)(); tm.ac.resume(); } catch (e) { /* sans son */ }
  sheet(Reprise.title(s), `<div class="tmr" id="tmr"><p class="mut" id="t-l"></p><p class="big2 num" id="t-v"></p><p class="tk" id="t-k" aria-live="assertive"></p><div class="pbar"><i id="t-b"></i></div><p class="mut sm num" id="t-n"></p></div><div class="btns two"><button class="btn" data-a="tpause" id="t-p">Pause</button><button class="btn sec" data-a="tskip">Passer</button></div><div class="btns"><button class="btn danger" data-a="tstop">Terminer</button></div><p class="foot">${esc(s.t ? s.t + ' ' : '')}Garde l’écran allumé pour entendre les signaux. Arrête-toi si la douleur ${rep.c.kind === 'os' ? 'apparaît sur l’os' : 'dépasse 3 sur 10'}.</p>`, true);
  wake(); tm.iv = setInterval(tick, 250); tick();
}
const wake = () => { if (navigator.wakeLock && tm && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(w => { if (tm) tm.wl = w; else w.release(); }).catch(() => {}); };
const tNow = () => (tm.off + (tm.run ? Date.now() - tm.at : 0)) / 1000;
function bip(f, d, w = 0) { const c = tm && tm.ac; if (!c) return; try { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + w; o.frequency.value = f; g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d); } catch (e) { /* sans son */ } }
function tick() {
  if (!tm) return; const t = tNow(), { S, E } = tm, k = E.findIndex(e => t < e); if (k < 0) return timerEnd(true);
  const left = Math.ceil(E[k] - t), r = S[k][0] === 'r';
  if (k !== tm.k) { const f = tm.k < 0; tm.k = k; tm.beep = 0; $('#tmr').className = 'tmr ' + (r ? 'r' : 'w'); $('#t-k').textContent = r ? 'Cours' : 'Marche'; $('#t-l').textContent = S[k][2]; const x = S[k + 1]; $('#t-n').textContent = x ? `Ensuite : ${x[0] === 'r' ? 'course' : 'marche'}, ${mmss(x[1])}` : 'Dernière partie'; if (!f) { bip(r ? 1050 : 620, .5); if (navigator.vibrate) navigator.vibrate(r ? [200, 100, 200] : 400); } }
  if (tm.run && left <= 3 && tm.beep !== left) { tm.beep = left; bip(820, .12); }
  $('#t-v').textContent = mmss(left); $('#t-b').style.width = t / E.at(-1) * 100 + '%';
}
function timerOff() { if (!tm) return; clearInterval(tm.iv); if (tm.wl) tm.wl.release().catch(() => {}); if (tm.ac) { const c = tm.ac; setTimeout(() => c.close().catch(() => {}), 900); } tm = null; }
function timerEnd(full) { if (full) { bip(1050, .25); bip(1050, .25, .35); bip(1300, .6, .7); } const ran = full || tm.k >= 1; timerOff(); closeSheet(); if (ran) repLog(full ? '' : 'Séance écourtée : note la douleur qui t’a arrêté, s’il y en a eu une'); }

/* ---------- choisir une côte selon sa pente ---------- */
const GTXT = { 3: 'Montées longues en endurance ou à allure course. Effort 4 à 6 sur 10.', 5: 'Côtes longues de 2 à 5 min, effort soutenu. 6 à 7 sur 10.', 8: 'Côtes courtes de 45 s à 1 min 30, effort fort. 7 à 8 sur 10.', 10: 'Puissance : 20 à 45 s, effort très fort. 8 à 9 sur 10.', 12: 'Marche rapide en trail, ou sprints de 10 à 15 s.' };
let hill = null;
const penteOf = s => s.pente || (/Côtes courtes/.test(s.n) ? 8 : /Côtes longues|Force et cadence|Montées à allure/.test(s.n) ? 5 : 0);
const repOf = s => { const m = /(\d+) × (?:(\d+) min)?(?: ?(\d+)(?: s)?)?/.exec((s.st || []).map(x => x[1]).join(' ')); return m ? { n: +m[1], t: (+m[2] || 0) * 60 + (+m[3] || 0) } : null; };
// Vitesse en montée estimée : allure 10 km freinée par la pente ; à vélo, vitesse ascensionnelle selon le niveau
const upSpeed = (g, sp, e) => { const R = Plan.refs(prof, acts); return sp === 'bike' ? [500, 650, 850, 1050][R.k] / 3600 / (g / 100) : 10000 / R.t10 * (e >= 7 ? 1.05 : .92) / (1 + g * .045); };
async function hills(o) {
  if (inClaude() || !lieu) return placeSheet(); if (busy) return; o.sp = o.sp || 'run';
  if (!(lieu.cotes && lieu.cotes[o.sp])) {
    busy = true; const prog = progress('Mesure des pentes', 'Environ 20 secondes, une seule fois pour ce lieu.');
    try { const c = await Lieu.climbs(lieu, o.sp, prog); lieu.cotes = { ...lieu.cotes, [o.sp]: c }; await db.set('meta', 'lieu', lieu); busy = false; } catch (e) { busy = false; console.error(e); closeSheet(); return toast('Mesure impossible pour l’instant. Réessaie dans quelques minutes.'); }
  }
  const s = o.s && findS(o.s); hill = { ...o, g: o.g || (s && penteOf(s)) || 5, rec: s ? penteOf(s) : 0, rep: s ? repOf(s) : null, e: s ? s.e : 7 }; hillList();
}
function hillFit(c) { // durée d'une montée et nombre de montées pour la séance
  const v = upSpeed(c.g, hill.sp, hill.e), t = c.len / v, r = hill.rep;
  if (!r || !r.t) return { n: Math.max(3, Math.min(12, Math.round(150 / c.dz))), t, txt: `Montée en ${tsec(t)} environ` };
  if (t >= r.t * .8) return { n: r.n, t, max: r.t * v, txt: t > r.t * 1.3 ? `${r.n} montées sur un tronçon de ${Math.round(r.t * v / 10) * 10} m` : `${r.n} montées de ${tsec(t)} environ` };
  const k = Math.min(6, Math.ceil(r.t / t)); return { n: Math.min(20, r.n * k), t, txt: `Courte (${tsec(t)}) : ${k} montées par répétition` };
}
const tsec = t => { t = Math.max(5, Math.round(t / 5) * 5); return t < 60 ? `${t} s` : `${Math.floor(t / 60)} min${t % 60 ? ' ' + pad(t % 60) : ''}`; };
function hillList() {
  if (rmap) { rmap.remove(); rmap = null; } const A = lieu.cotes[hill.sp], L = A.filter(c => c.k === hill.g), G = Lieu.GRADES, has = k => A.some(c => c.k === k), near = G.filter(x => has(x[0])).sort((a, b) => Math.abs(a[0] - hill.g) - Math.abs(b[0] - hill.g))[0], top = A.reduce((m, c) => Math.max(m, c.g), 0);
  sheet('Choisir une côte', `${hill.rec ? `<p class="mut">Pente conseillée pour cette séance : environ ${hill.rec} %${hill.rep ? `, ${hill.rep.n} répétitions de ${tsec(hill.rep.t)}` : ''}.</p>` : ''}<div class="q" style="margin-top:12px"><p id="hg">Pente moyenne</p><div class="chips2" role="group" aria-labelledby="hg">${G.map(x => `<button class="chip" data-hg="${x[0]}" aria-pressed="${x[0] === hill.g}" ${has(x[0]) ? '' : 'style="opacity:.55"'}>${x[3]}</button>`).join('')}</div></div><p class="foot" style="margin:10px 4px 14px">${GTXT[hill.g]}</p>
  ${L.length ? `<div class="list">${L.map(c => { const f = hillFit(c); return `<button class="act ${hill.sp}" data-hi="${A.indexOf(c)}"><div class="th pct num">${n1(c.g, 0)} %</div><div><b style="white-space:normal">${esc(c.n)}</b><span>${c.s ? esc(c.s) + ', ' : ''}à ${n1(c.km)} km</span><span>${f.txt}</span></div><div class="r"><b class="num">${c.dz} m</b><span class="num">sur ${c.len} m</span></div></button>`; }).join('')}</div>` : `<div class="card"><p>Aucune côte régulière à cette pente dans ton rayon${lieu.km ? ` de ${lieu.km} km` : ''}.${top ? ` La plus raide trouvée fait ${n1(top, 0)} %.` : ''}</p>${near ? `<div class="btns"><button class="btn sec" data-hg="${near[0]}">Voir les côtes à ${near[3]}</button></div>` : ''}</div>`}
  ${hill.sp === 'run' ? `<p class="foot">Autre solution : un tapis de course réglé à ${hill.g} %.</p>` : ''}<p class="foot">Pente mesurée sur les chemins avec le relief IGN. Durées estimées d’après ton niveau. Vérifie l’accès sur place. © OpenStreetMap, IGN.</p>`);
}
function hillOpen(i) { const c = lieu.cotes[hill.sp][i], f = hillFit(c); routeSheet(Lieu.repeats(c, f.n, f.max), { sp: hill.sp, s: hill.s }); }

/* ---------- lieu et parcours ---------- */
let rmap = null, found = null, rcur = null, gw = null;
const n0 = x => n1(x, 0);
// Une côte par pente, la plus intéressante de chaque catégorie
const bestHills = () => Lieu.GRADES.map(x => lieu.cotes.run.find(c => c.k === x[0])).filter(Boolean);
const placeCard = () => {
  if (!lieu) return `<h2>Mon lieu d’entraînement</h2><div class="card"><p class="mut">Indique où tu t’entraînes : Allure cherche des parcours à suivre, repère les côtes autour de toi et adapte le plan à ton relief.</p><div class="btns"><button class="btn" data-a="place">Indiquer mon lieu</button></div></div>`;
  const K = Lieu.known(lieu);
  return `<h2>Autour de ${esc(lieu.n)}</h2><div class="rows"><div><span>${cap(Lieu.flat(lieu.dpk))}</span><b class="num">${n0(lieu.dpk)} m par km</b></div>${lieu.cotes && lieu.cotes.run && lieu.cotes.run.length ? bestHills().map(c => `<button data-hb="${lieu.cotes.run.indexOf(c)}"><span>${esc(c.n)}<br><span class="mut sm">${c.s ? esc(c.s) + ', ' : ''}à ${n1(c.km)} km, ${c.dz} m sur ${c.len} m</span></span><b class="num">${n1(c.g, 0)} %</b></button>`).join('') : lieu.spots.slice(0, 4).map((s, i) => `<button data-sp="${i}"><span>${esc(s.n)}<br><span class="mut sm">${s.s ? esc(s.s) + ', ' : ''}à ${n1(s.km)} km</span></span><b class="num">${s.dz} m<br><span class="mut sm">sur ${s.len} m</span></b></button>`).join('')}</div><p class="foot">${lieu.cotes && lieu.cotes.run && lieu.cotes.run.length ? 'La meilleure côte pour chaque pente' : 'Les plus belles côtes repérées'} dans ton rayon${lieu.km ? ` de ${lieu.km} km` : ''}, à vol d’oiseau.</p>${K.length ? `<div class="rows" style="margin-top:12px">${K.map(k => `<a href="${k.u}" target="_blank" rel="noopener"><span>${k.n}<br><span class="mut sm">${k.t}</span></span><b class="num">${k.km} km</b></a>`).join('')}</div>` : ''}<div class="btns"><button class="btn" data-a="hfree">Choisir une côte selon sa pente</button></div><div class="btns two"><button class="btn sec" data-a="rfree">Chercher un parcours</button><button class="btn sec" data-a="place">Changer de lieu</button></div>`;
};
function placeSheet() {
  if (inClaude()) return sheet('Mon lieu d’entraînement', '<p>La recherche d’adresse, de côtes et de parcours utilise les cartes de l’IGN et d’OpenStreetMap. Claude bloque ces services à l’intérieur de ses pages.</p><p style="margin-top:10px">Elle fonctionne dans la version hébergée sur ton GitHub.</p><div class="btns"><button class="btn" data-a="close">OK</button></div>');
  let pick = lieu ? { la: lieu.la, lo: lieu.lo, n: lieu.n } : null, km = lieu ? lieu.km : 20, t = 0, seq = 0;
  const el = sheet('Mon lieu d’entraînement', `<div class="q" style="margin-top:0"><label for="l-q">Adresse ou ville</label><input type="text" id="l-q" autocomplete="street-address" value="${lieu ? esc(lieu.n) : ''}" placeholder="12 rue de la Mairie, Nantes"></div><div class="opts" id="l-r" hidden style="margin-top:10px"></div><div class="btns" style="margin-top:10px"><button class="btn sec" id="l-g">Utiliser ma position</button></div>
  <div class="q"><p>Jusqu’où peux-tu aller pour trouver des côtes ?</p><div class="chips2">${[[0, 'À pied'], [10, '10 km'], [20, '20 km'], [40, '40 km']].map(([k, v]) => `<button type="button" class="chip" data-lk="${k}" aria-pressed="${k === km}">${v}</button>`).join('')}</div></div><div class="btns"><button class="btn" id="l-ok">Analyser le relief</button></div><p class="foot">Ton lieu reste sur cet appareil. Les points à calculer sont envoyés à l’IGN et au serveur d’itinéraires d’OpenStreetMap (FOSSGIS).</p>`);
  const R = $('#l-r'), show = L => { R.hidden = !L.length; R.replaceChildren(...L.map(a => { const b = document.createElement('button'), s = document.createElement('span'), m = document.createElement('span'); s.textContent = a.n; m.className = 'mut sm'; m.textContent = a.c; s.append(document.createElement('br'), m); b.append(s); b.onclick = () => { pick = { la: a.la, lo: a.lo, n: a.n }; $('#l-q').value = a.n; R.hidden = true; }; return b; })); };
  $('#l-q').oninput = e => { pick = null; clearTimeout(t); const q = e.target.value.trim(), k = ++seq; if (q.length < 3) return show([]); t = setTimeout(async () => { try { const L = await Lieu.address(q); if (k === seq && R.isConnected) show(L); } catch (x) { if (k === seq) toast('Recherche d’adresse indisponible, vérifie ta connexion'); } }, 350); };
  $('#l-g').onclick = () => { if (!navigator.geolocation) return toast('Position indisponible sur cet appareil'); toast('Recherche de ta position…'); navigator.geolocation.getCurrentPosition(async g => { const p = { la: g.coords.latitude, lo: g.coords.longitude }, a = await Lieu.reverse(p); pick = { ...p, n: a && a.city ? `${a.street ? a.street + ', ' : ''}${a.city}` : 'Ma position' }; if ($('#l-q')) { $('#l-q').value = pick.n; show([]); toast('Position trouvée'); } }, e => toast(e.code === 1 ? 'Autorise la localisation pour ce site dans les réglages' : 'Position introuvable, saisis une adresse'), { enableHighAccuracy: true, timeout: 15000 }); };
  el.addEventListener('click', e => { const b = e.target.closest('[data-lk]'); if (b) { km = +b.dataset.lk; for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); } });
  $('#l-ok').onclick = async () => {
    if (busy) return; if (!pick) return toast('Choisis une adresse dans la liste'); busy = true; const prog = progress('Analyse de ton secteur', 'Environ une minute. Garde l’app ouverte.');
    try { const z = await Lieu.analyse(pick, km, prog); await db.set('meta', 'lieu', z); lieu = z; busy = false; closeSheet(); if (plan && !stop()) { await replan({ ...plan.c }); toast('Plan adapté à ton relief'); } go('plan'); }
    catch (e) { busy = false; console.error(e); closeSheet(); toast(e && e.code ? 'Enregistrement impossible' : 'Analyse impossible pour l’instant. Réessaie dans quelques minutes.'); }
  };
}
function progress(t, s) { sheet(t, `<p class="mut" id="imsg">Préparation…</p><div class="pbar"><i id="ibar"></i></div><p class="sm mut">${s}</p>`, true); return (m, p) => { const e = $('#imsg'); if (e) { e.textContent = m; $('#ibar').style.width = Math.round(Math.min(1, p) * 100) + '%'; } }; }
async function findRoutes(o) {
  if (inClaude() || !lieu) return placeSheet(); if (busy) return; busy = true; const prog = progress('Recherche de parcours', 'Une dizaine de secondes par parcours.');
  try { const L = await Lieu.search(lieu, o, prog); busy = false; found = { o, L }; routeList(); } catch (e) { busy = false; console.error(e); closeSheet(); toast('Recherche impossible pour l’instant. Réessaie dans quelques minutes.'); }
}
function verdict(r, o) { const d = r.T / 1000, a = Math.abs(d / o.km - 1) < .15, m = (o.up || 0) - r.U; return !o.up || m <= o.up * .15 ? a ? 'Correspond à ta séance' : d > o.km ? 'Un peu plus long que prévu' : 'Un peu plus court que prévu' : `Il manque ${n0(m)} m de montée`; }
function routeList() {
  if (rmap) { rmap.remove(); rmap = null; } const { o, L } = found, g = L.length ? Math.min(...L.map(r => (o.up || 0) - r.U)) : 0;
  sheet('Parcours proposés', `<p class="mut">${SP[o.sp]}, ${n1(o.km)} km${o.up ? ` et ${n0(o.up)} m de montée` : ''}</p>${L.length ? `<div class="list" style="margin-top:12px">${L.map((r, i) => `<button class="act ${o.sp}" data-ri="${i}"><div class="th"><svg class="t" viewBox="0 0 100 100" aria-hidden="true"><polyline points="${Parse.thumb(r.pts)}"/></svg></div><div><b style="white-space:normal">${r.k === 'spot' ? `${esc(r.n)}${r.laps > 1 ? `, ${r.laps} ${r.rep ? 'montées' : 'tours'}` : ''}` : esc(r.n)}</b><span>${r.k === 'spot' ? `Départ à ${n1(r.far)} km` : 'Depuis chez toi'}</span><span>${verdict(r, o)}</span></div><div class="r"><b class="num">${n1(r.T / 1000)} km</b><span class="num">+${n0(r.U)} m</span></div></button>`).join('')}</div>` : '<p class="card" style="margin-top:12px">Aucun parcours de cette longueur ici. Essaie une autre distance ou élargis ton rayon.</p>'}${o.up && g > o.up * .15 && o.sp === 'run' ? `<div class="warn">${I(ICO.warn)}<p>Aucun parcours n’atteint tout à fait ${n0(o.up)} m. Pour compléter : ${esc(Lieu.equiv(g, lieu.spots.filter(s => s.km <= 8).sort((a, b) => b.dz - a.dz)[0]))}.</p></div>` : ''}<p class="foot">Tracés calculés automatiquement : vérifie sur place les accès, la circulation et les propriétés privées. © OpenStreetMap, IGN.</p>`);
}
// Fiche d'un parcours : carte, profil, position en direct, export GPX
function routeSheet(r, o) {
  rcur = { r, o }; const P = r.full || (r.full = Lieu.full(r)), T = P.at(-1).d, E = P.map(p => p.e), lo = Math.min(...E), hi = Math.max(lo + 20, ...E), st = Math.max(1, Math.floor(P.length / 400));
  const pt = P.filter((_, i) => i % st === 0 || i === P.length - 1).map(p => `${(p.d / T * 600).toFixed(1)},${(86 - (p.e - lo) / (hi - lo) * 78).toFixed(1)}`).join(' '), A = P[0], s = o && o.s && findS(o.s);
  sheet(r.k === 'spot' ? r.n : r.n, `<div class="${o.sp}"><div class="mapbox" style="margin-top:0"><div id="rmap" style="height:100%"></div><button class="fs" data-a="rme">Me situer</button></div><dl class="stats card" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div><dt>Distance</dt><dd class="num">${n1(r.T / 1000)} <small>km</small></dd></div><div><dt>Dénivelé positif</dt><dd class="num">${n0(r.U)} <small>m</small></dd></div>${r.hill ? `<div><dt>Pente moyenne</dt><dd class="num">${n1(r.g)} <small>%</small></dd></div><div><dt>Passage le plus raide</dt><dd class="num">${n1(r.max, 0)} <small>%</small></dd></div>` : ''}</dl>
  ${r.hill ? `<div class="card laps"><div><h3>${r.laps} montée${r.laps > 1 ? 's' : ''}</h3><p class="mut sm">${n0(r.asc)} m sur ${n0(r.up1)} m à chaque fois</p></div><button class="x" data-a="hless" aria-label="Une montée de moins" ${r.laps > 1 ? '' : 'disabled'}>−</button><button class="x" data-a="hmore" aria-label="Une montée de plus" ${r.laps < 30 ? '' : 'disabled'}>+</button></div>` : r.laps > 1 ? `<p class="foot">${r.rep ? 'Aller-retour' : 'Boucle'} de ${n1(r.dist / 1000)} km et ${n0(r.asc)} m de montée, à faire ${r.laps} fois. La trace contient toutes les répétitions.${r.rep ? ' Ajoute quelques kilomètres faciles pour compléter la distance.' : ''}</p>` : ''}<div class="card ch" style="margin-top:12px"><header><h3>Profil</h3><span class="mut sm num">${n0(lo)} à ${n0(Math.max(...E))} m</span></header><svg viewBox="0 0 600 90" preserveAspectRatio="none" role="img" aria-label="Profil du parcours"><polygon points="0,90 ${pt} 600,90" style="fill:var(--c);opacity:.16"/><polyline points="${pt}" style="fill:none;stroke:var(--c);stroke-width:2.2" vector-effect="non-scaling-stroke"/></svg></div>
  <div class="btns">${s && !(s.route && s.route.k === r.key) ? '<button class="btn" data-a="rpick">Choisir pour cette séance</button>' : ''}<button class="btn ${s && !(s.route && s.route.k === r.key) ? 'sec' : ''}" data-a="rgpx">Enregistrer la trace GPX</button><a class="btn sec" href="https://maps.apple.com/?daddr=${A.la.toFixed(5)},${A.lo.toFixed(5)}&dirflg=d" target="_blank" rel="noopener">Aller au point de départ</a>${r.hill && !r.key ? '<button class="btn sec" data-a="hlist">Voir les autres côtes</button>' : found && !r.key ? '<button class="btn sec" data-a="rlist">Voir les autres parcours</button>' : ''}</div><p class="foot">Pour être guidé au poignet : importe le GPX dans Garmin Connect (Parcours), ou dans une app de guidage pour Apple Watch.</p></div>`);
  const g = P.map(p => [p.la, p.lo]); rmap = L.map('rmap', { zoomControl: false }); rmap.attributionControl.setPrefix(false); L.tileLayer(LAY[lay][1], { maxZoom: 18, attribution: LAY[lay][2] + ', © OpenStreetMap' }).addTo(rmap);
  L.polyline(g, { color: '#fff', weight: 8, opacity: .9 }).addTo(rmap); const ci = document.createElement('i'); ci.style.color = 'var(--c)'; $('#rmap').append(ci); const col = getComputedStyle(ci).color; ci.remove(); const l = L.polyline(g, { color: col, weight: 4.5 }).addTo(rmap);
  L.circleMarker(g[0], { radius: 8, color: '#fff', weight: 3, fillColor: '#1a9e55', fillOpacity: 1 }).addTo(rmap).bindTooltip('Départ'); rmap.fitBounds(l.getBounds(), { padding: [24, 24] });
}
function hillLaps(k) { const { r, o } = rcur; r.laps = Math.max(1, Math.min(30, r.laps + k)); r.T = r.dist * r.laps; r.U = r.asc * r.laps; r.full = null; const y = $('.sh').scrollTop; if (rmap) { rmap.remove(); rmap = null; } routeSheet(r, o); $('.sh').scrollTop = y; const b = $(`[data-a=${k < 0 ? 'hless' : 'hmore'}]`); if (b && !b.disabled) b.focus({ preventScroll: true }); }
async function savedRoute(id) { const s = findS(id); if (!s || !s.route) return; try { const pts = Parse.unpack(await db.get('traces', s.route.k)); if (!pts.length) return toast('Parcours introuvable'); routeSheet({ k: s.route.t, n: s.route.n, T: s.route.T, U: s.route.U, dist: s.route.T, asc: s.route.U, laps: 1, key: s.route.k, full: pts, pts }, { sp: s.sp, km: s.km, s: s.id }); } catch (e) { fail(e); } }
function freeForm() {
  sheet('Chercher un parcours', `<form id="rf" novalidate><div class="q" style="margin-top:0"><label for="r-s">Sport</label><select id="r-s"><option value="run">Course à pied</option><option value="bike">Vélo</option></select></div><div class="btns two" style="margin:0"><div class="q"><label for="r-k">Distance</label><div class="in"><input type="number" inputmode="decimal" id="r-k" min="2" max="200" value="10"><span>km</span></div></div><div class="q"><label for="r-u">Montée</label><div class="in"><input type="number" inputmode="numeric" id="r-u" min="0" max="5000" placeholder="0"><span>m</span></div></div></div><div class="q"><label for="r-g">Pente de la côte</label><select id="r-g"><option value="">Peu importe, je veux un parcours</option>${Lieu.GRADES.map(x => `<option value="${x[0]}">${x[3]}, montées répétées</option>`).join('')}</select></div><div class="btns"><button class="btn">Chercher</button></div></form>`);
  $('#rf').onsubmit = e => { e.preventDefault(); const km = +$('#r-k').value, sp = $('#r-s').value, g = +$('#r-g').value; if (g) return hills({ sp, g }); if (!(km >= 2) || km > (sp === 'run' ? 60 : 200)) return toast(`Distance entre 2 et ${sp === 'run' ? 60 : 200} km`); findRoutes({ sp, km, up: Math.max(0, +$('#r-u').value || 0) }); };
}
async function replan(c) {
  const old = plan, np = Plan.build(c, prof, acts, undefined, lieu);
  if (old) { const keep = new Map(); for (const s of old.w.flatMap(w => w.s)) if (s.d < today()) { const m = Plan.monday(s.d); keep.has(m) ? keep.get(m).push(s) : keep.set(m, [s]); } // le passé reste tel quel
    let n = 0; for (const [m, S] of [...keep].sort()) { S.forEach(s => { s.id = 'p' + n++; }); const w = np.w.find(x => x.d === m); if (w) w.s = [...S, ...w.s]; else { const ow = old.w.find(x => x.d === m); np.w.push({ d: m, ph: ow ? ow.ph : 'base', s: S }); } } np.w.sort((a, b) => a.d < b.d ? -1 : 1);
    for (const w of np.w) { let k = w.s.filter(s => s.sp !== 'rec' && s.d < today()).length; if (k) w.s = w.s.filter(s => s.d < today() || s.sp === 'rec' || s.race || ++k <= 3); } }
  plan = np; try { await savePlan(); } catch (x) { plan = old; throw x; } wkPlan = null;
}

function render() {
  if (map) { map.remove(); map = null; }
  if (!prof) return quiz();
  nav(); if (cur) { const a = acts.find(x => x.id === cur); if (a) return detail(a); cur = null; }
  view.innerHTML = V[tab]();
  const hd = view.querySelector('.head'); if (hd && tab !== 'profil') hd.insertAdjacentHTML('beforeend', `<button class="x pf" data-t="profil" aria-label="Profil et réglages">${I(ICO.me)}</button>`);
}
function open(id) { cur = id; if (location.hash !== '#' + id) { history.pushState(null, '', '#' + id); } render(); scrollTo(0, 0); view.focus({ preventScroll: true }); }
function go(t) { tab = t; cur = null; history.replaceState(null, '', '#' + t); render(); scrollTo(0, 0); }
function route() { const h = location.hash.slice(1); if (V[h]) { tab = h; cur = null; } else cur = acts.some(a => a.id === h) ? h : null; render(); }
addEventListener('popstate', route);

/* ---------- détail ---------- */
async function detail(a) {
  const w = a.route ? null : Coach.windows(acts, prof).get(a.id), v = a.moving ? a.dist / a.moving : 0, s = speed(v, a.sport);
  const st = (t, x, u = '') => x == null || x === '–' ? '' : `<div><dt>${t}</dt><dd class="num">${x}${u ? ` <small>${u}</small>` : ''}</dd></div>`;
  const dd = dist(a.dist, a.sport).split(/ (?=k?m$)/);
  view.innerHTML = `<div class="bar"><button data-a="back">${I(ICO.back)}Retour</button><button data-a="edit">Modifier</button></div>
  <div class="${a.sport}"><h1 style="font-size:29px">${esc(a.name)}</h1><p class="mut" style="margin-top:4px">${SP[a.sport]}${a.route ? ', parcours sans horaires' : `, ${D(a.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} à ${hour(a.start)}`}</p>
  ${a.gps ? `<div class="mapbox"><div id="map"></div><button class="fs" data-a="full" aria-label="Agrandir la carte">${I(ICO.full)}</button><button class="ly" data-a="layer">Plan IGN</button></div><p class="mapnote" id="mapnote" hidden></p>` : '<div style="height:16px"></div>'}
  <dl class="card stats">${st('Distance', ...(a.dist ? dd : [null]))}${st('Temps', a.moving ? dur(a.moving) : null)}${st(a.sport === 'bike' ? 'Vitesse moyenne' : 'Allure moyenne', ...s)}${st('Dénivelé positif', a.sport === 'swim' || a.asc == null ? null : n1(a.asc, 0), 'm')}${st('Cœur moyen', a.hrAvg, 'bpm')}${st('Cœur max', a.hrMax, 'bpm')}${st('Puissance', a.pwAvg, 'W')}${st(a.sport === 'run' ? 'Cadence' : 'Cadence', a.cadAvg || null, a.sport === 'run' ? 'pas/min' : a.sport === 'bike' ? 'tr/min' : 'cycles/min')}${st('Calories', a.cal || null, 'kcal')}${st('Charge', w && w.load.v)}</dl>
  ${a.route ? '' : `<section class="card"><h3>Comment as-tu ressenti l’effort ?</h3><p class="mut sm">1 très facile, 10 effort maximal</p><div class="rpe">${Array.from({ length: 10 }, (_, i) => `<button data-r="${i + 1}" aria-pressed="${a.rpe === i + 1}" aria-label="${i + 1} sur 10">${i + 1}</button>`).join('')}</div></section>`}
  ${w && stop() ? `<h2>Récupération</h2>${Coach.warnings(prof).slice(0, 1).map(warn).join('')}` : w ? `<h2>Récupération conseillée</h2><section class="card"><p style="font-size:30px;font-weight:700;letter-spacing:-.02em">${Coach.hm(w.hours)}</p><p class="mut">avant une nouvelle séance intense. Estimé d’après : ${w.load.how}${w.carry ? ', fatigue de la séance précédente' : ''}.</p>${steps(w)}</section>${Date.now() - w.end < 0 || Date.now() - a.added < DAY ? `<h2>Récupérer plus vite</h2>${advHtml(a, w)}` : ''}` : ''}
  <div id="charts"></div><div id="splits"></div>${a.notes ? `<h2>Notes</h2><p class="card" style="white-space:pre-wrap">${esc(a.notes)}</p>` : ''}
  <div class="btns"><button class="btn" data-a="gpx" ${a.gps ? '' : 'disabled'}>${I(ICO.down)}Exporter en GPX</button><button class="btn danger" data-a="del">Supprimer</button></div>${a.gps ? '' : '<p class="foot">Pas de trace GPS pour cette séance, donc pas d’export GPX.</p>'}</div>`;
  if (!a.n) { if (a.laps && a.laps.length > 1) splits(a, []); return; }
  let P; try { P = Parse.unpack(await db.get('traces', a.id)); } catch (e) { return fail(e); }
  if (cur !== a.id || !view.isConnected) return;
  a.gps && drawMap(a, P); charts(a, P); splits(a, P);
}
const ign = (l, s, f) => `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${l}&STYLE=normal&FORMAT=image/${f}&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}`;
const LAY = [['Plan IGN', ign('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', 0, 'png'), '© IGN'], ['Satellite', ign('ORTHOIMAGERY.ORTHOPHOTOS', 0, 'jpeg'), '© IGN'], ['OpenStreetMap', 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>']];
let lay = 0, tiles = null, marker = null;
function setLayer() {
  if (tiles) tiles.remove(); const [n, u, at] = LAY[lay]; let ko = 0, ok = 0;
  tiles = L.tileLayer(u, { maxZoom: 18, attribution: at }).on('tileload', () => { ok++; const m = $('#mapnote'); if (m) m.hidden = true; }).on('tileerror', () => { if (!ok && ++ko > 1) { const m = $('#mapnote'); if (m) { m.hidden = false; m.textContent = inClaude() ? 'Dans Claude, la carte montre le tracé sans fond de plan. Les rues et le relief s’affichent dans la version hébergée sur GitHub.' : 'Fond de carte indisponible, vérifie ta connexion.'; } } }).addTo(map);
  const b = $('.mapbox .ly'); if (b) b.textContent = n;
}
function drawMap(a, P) {
  const g = P.filter(p => p.la != null).map(p => [p.la, p.lo]); if (g.length < 2) return;
  map = L.map('map', { zoomControl: false, scrollWheelZoom: false, attributionControl: true }); map.attributionControl.setPrefix(false);
  const c = getComputedStyle($('#map')).getPropertyValue('--c'), col = document.createElement('i'); col.style.color = 'var(--c)'; $('#map').append(col); const rgb = getComputedStyle(col).color; col.remove();
  L.polyline(g, { color: '#fff', weight: 8, opacity: .9 }).addTo(map); const line = L.polyline(g, { color: rgb, weight: 4.500 }).addTo(map);
  L.circleMarker(g.at(-1), { radius: 7, color: '#fff', weight: 3, fillColor: '#111', fillOpacity: 1 }).addTo(map).bindTooltip('Arrivée'); L.circleMarker(g[0], { radius: 7, color: '#fff', weight: 3, fillColor: '#1a9e55', fillOpacity: 1 }).addTo(map).bindTooltip('Départ');
  marker = L.circleMarker(g[0], { radius: 8, color: '#fff', weight: 3, fillColor: rgb, fillOpacity: 1, opacity: 0 }).setStyle({ fillOpacity: 0 }).addTo(map);
  map.fitBounds(line.getBounds(), { padding: [26, 26] }); map._fit = line.getBounds(); setLayer();
}
// Courbes le long de la distance ; le doigt déplace le point sur la carte.
function charts(a, P) {
  const N = P.length; if (N < 10 || !(P.at(-1).d > 0)) return;
  const v = P.map((p, i) => { if (p.t == null) return null; let j = i, k = i; while (j > 0 && P[i].t - P[j].t < 15000) j--; while (k < N - 1 && P[k].t - P[i].t < 15000) k++; const dt = (P[k].t - P[j].t) / 1000, dd = P[k].d - P[j].d; return dt > 0 && dt < 180 ? dd / dt : null; });
  const tv = P.map(p => p.t), S = [];
  if (a.sport !== 'swim' && P.filter(p => p.e != null).length > N / 2) S.push(['Altitude', P.map(p => p.e), x => `${Math.round(x)} m`, 'var(--mut)']);
  if (P.filter(p => p.h).length > N / 4) S.push(['Fréquence cardiaque', P.map(p => p.h || null), x => `${Math.round(x)} bpm`, 'var(--red)']);
  if (tv.filter(t => t != null).length > N / 2) S.push([a.sport === 'bike' ? 'Vitesse' : 'Allure', v, x => speed(x, a.sport).join(' '), 'var(--c)']);
  if (a.sport === 'bike' && P.filter(p => p.w != null).length > N / 4) S.push(['Puissance', P.map((_, i) => { const q = P.slice(Math.max(0, i - 8), i + 8).filter(p => p.w != null); return q.length ? q.reduce((s, p) => s + p.w, 0) / q.length : null; }), x => `${Math.round(x)} W`, 'var(--blue)']);
  if (!S.length) return;
  const X = 600, Y = 96, T = P.at(-1).d, el = $('#charts');
  el.innerHTML = `<h2>Déroulé</h2><section class="card">${S.map(([n, y, f, c], k) => {
    const st = Math.max(1, Math.floor(N / 300)), q = []; for (let i = 0; i < N; i += st) { const z = y.slice(i, i + st).filter(x => x != null); if (z.length) q.push([P[i].d / T * X, z.reduce((s, x) => s + x, 0) / z.length]); }
    const o = q.map(x => x[1]).sort((m, n) => m - n), tr = n === 'Allure' || n === 'Vitesse' ? .02 : 0; let lo = o[Math.floor(o.length * tr)], hi = o[Math.ceil((o.length - 1) * (1 - tr))]; if (hi - lo < 1e-6 || n === 'Altitude' && hi - lo < 20) hi = lo + (n === 'Altitude' ? 20 : 1);
    const pt = q.map(([x, z]) => `${x.toFixed(1)},${(Y - 4 - (Math.max(lo, Math.min(hi, z)) - lo) / (hi - lo) * (Y - 12)).toFixed(1)}`).join(' ');
    const avg = n === 'Fréquence cardiaque' ? `moy. ${a.hrAvg || f(o.reduce((s, x) => s + x, 0) / o.length)}, max ${a.hrMax || Math.round(hi)}` : n === 'Altitude' ? `${Math.round(lo)} à ${Math.round(hi)} m` : n === 'Puissance' ? `moy. ${a.pwAvg} W` : `moy. ${speed(a.dist / a.moving, a.sport).join(' ')}`;
    return `<div class="ch"><header><h3>${n}</h3><span class="mut sm num" data-k="${k}" data-d="${esc(avg)}">${esc(avg)}</span></header><svg viewBox="0 0 ${X} ${Y}" preserveAspectRatio="none" role="img" aria-label="${n} : ${esc(avg)}"><polygon points="0,${Y} ${pt} ${X},${Y}" style="fill:${c};opacity:.13"/><polyline points="${pt}" style="fill:none;stroke:${c};stroke-width:2.200" vector-effect="non-scaling-stroke"/><line y1="0" y2="${Y}" x1="-9" x2="-9" style="stroke:var(--ink);stroke-width:1.500" vector-effect="non-scaling-stroke"/></svg></div>`;
  }).join('')}<div class="axis"><span>0</span><span id="cx"></span><span>${dist(T, a.sport)}</span></div></section>`;
  const svgs = [...el.querySelectorAll('svg')], move = e => {
    const r = svgs[0].getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), d = x * T; let lo = 0, hi = N - 1; while (lo < hi) { const m = lo + hi >> 1; P[m].d < d ? lo = m + 1 : hi = m; }
    svgs.forEach(s => { const l = s.querySelector('line'); l.setAttribute('x1', x * X); l.setAttribute('x2', x * X); });
    S.forEach(([, y, f], k) => { el.querySelector(`[data-k="${k}"]`).textContent = y[lo] == null ? '–' : f(y[lo]); }); $('#cx').textContent = `à ${dist(d, a.sport)}`;
    if (marker && map && P[lo].la != null) marker.setLatLng([P[lo].la, P[lo].lo]).setStyle({ opacity: 1, fillOpacity: 1 });
  }, stop = () => { svgs.forEach(s => { const l = s.querySelector('line'); l.setAttribute('x1', -9); l.setAttribute('x2', -9); }); el.querySelectorAll('[data-k]').forEach(s => { s.textContent = s.dataset.d; }); $('#cx').textContent = ''; if (marker && map) marker.setStyle({ opacity: 0, fillOpacity: 0 }); };
  svgs.forEach(s => { s.onpointerdown = s.onpointermove = move; s.onpointerleave = s.onpointercancel = stop; });
}
function splits(a, P) {
  const u = { run: 1000, bike: 5000, swim: 100 }[a.sport], q = P.filter(p => p.t != null && p.d != null); let R = [];
  if (q.length > 10 && q.at(-1).d > u) {
    let t0 = q[0].t, nx = u, pause = 0; const end = q.at(-1).d;
    for (let i = 1; i < q.length; i++) {
      const dt = q[i].t - q[i - 1].t, dd = q[i].d - q[i - 1].d; if (dt > 10000 && dd / dt * 1000 < .3) pause += dt;
      while (q[i].d >= nx) { const t = q[i].t - (dd ? (q[i].d - nx) / dd * dt : 0); R.push([`${a.sport === 'swim' ? nx : nx / 1000}`, u / ((t - t0 - pause) / 1000)]); t0 = t; pause = 0; nx += u; }
    }
    const rest = end - (nx - u); if (rest > u * .2) R.push([a.sport === 'swim' ? String(Math.round(end)) : n1(end / 1000), rest / ((q.at(-1).t - t0 - pause) / 1000)]);
  } else R = (a.laps || []).filter(l => l.d > 20 && l.t > 5).map((l, i) => [i + 1, l.d / l.t]);
  R = R.filter(r => r[1] > 0 && isFinite(r[1])); if (R.length < 2) return;
  const mx = Math.max(...R.map(r => r[1])), more = R.length > 40;
  $('#splits').innerHTML = `<h2>${q.length > 10 ? { run: 'Par kilomètre', bike: 'Par tranche de 5 km', swim: 'Par 100 m' }[a.sport] : 'Par tour'}</h2><section class="card num">${R.slice(0, 40).map(([k, x]) => `<div class="split"><span>${k}</span><i style="width:${Math.max(6, x / mx * 100)}%"></i><span>${speed(x, a.sport).join(' ')}</span></div>`).join('')}${more ? `<p class="mut sm">Les 40 premiers sur ${R.length}</p>` : ''}</section>`;
}

/* ---------- feuilles ---------- */
const how = (i, t, b) => `<details><summary>${I(ICO[i])}${t}${I(ICO.chev)}</summary>${b}</details>`;
function addSheet() {
  sheet('Ajouter une activité', `<button class="btn" data-a="choose">${I(ICO.up)}Choisir des fichiers</button><p class="foot">FIT, GPX, TCX, ZIP ou sauvegarde Allure. Tu peux en choisir plusieurs : rien n’est remplacé et les doublons sont repérés.</p>
  ${how('watch', 'Montre Garmin', `<ol><li>Sur connect.garmin.com, ouvre l’activité.</li><li>Touche la roue dentée, puis « Exporter le fichier » pour le FIT, ou « Exporter au format GPX ».</li><li>Choisis ce fichier ici, sans le décompresser.</li></ol><p><button class="link" data-a="garmin">Activer la synchronisation automatique</button></p>`)}
  ${how('rec', 'Apple Watch', '<ol><li>Ouvre l’app Santé et touche ta photo en haut à droite.</li><li>Touche « Exporter toutes les données de santé », puis « Enregistrer dans Fichiers ».</li><li>Choisis ici l’archive ZIP : toutes tes courses, sorties vélo et nages arrivent d’un coup.</li></ol><p class="mut sm">Pour une seule séance, une app comme HealthFit exporte un fichier FIT ou GPX, courbe cardiaque comprise.</p>')}
  ${how('act', 'Strava', '<p>Importe tout ton historique avec l’archive de ton compte.</p><p><button class="btn sec" data-a="strava">Importer de Strava</button></p>')}
  ${how('pen', 'Saisir à la main', '<p><button class="btn sec" data-a="manual">Nouvelle séance sans fichier</button></p>')}`);
}
function form(a) {
  const n = !a, t = a ? a.start : Date.now(), d = new Date(t);
  sheet(n ? 'Nouvelle séance' : 'Modifier', `<form id="f"><div class="q"><label for="f-s">Sport</label><select id="f-s">${Object.entries(SP).map(([k, v]) => `<option value="${k}" ${a && a.sport === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div><div class="q"><label for="f-n">Nom</label><input type="text" id="f-n" maxlength="80" value="${a ? esc(a.name) : ''}" placeholder="Facultatif"></div>${n ? `<div class="btns two" style="margin-top:0"><div class="q"><label for="f-d">Date</label><input type="date" id="f-d" value="${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}"></div><div class="q"><label for="f-h">Début</label><input type="time" id="f-h" value="${pad(Math.max(0, d.getHours() - 1))}:${pad(d.getMinutes())}"></div><div class="q"><label for="f-m">Durée (min)</label><input type="number" inputmode="decimal" id="f-m" min="1" max="2880" step="any"></div><div class="q"><label for="f-k">Distance (km)</label><input type="number" inputmode="decimal" id="f-k" min="0" max="2000" step="any" placeholder="Facultatif"></div><div class="q"><label for="f-c">Cœur moyen</label><input type="number" inputmode="numeric" id="f-c" min="40" max="230" placeholder="Facultatif"></div></div>` : ''}<div class="q"><label for="f-o">Notes</label><textarea id="f-o" rows="3" maxlength="3000" placeholder="Sensations, matériel, météo…">${a ? esc(a.notes || '') : ''}</textarea></div><div class="btns"><button class="btn">Enregistrer</button></div></form>`);
  $('#f').onsubmit = async e => {
    e.preventDefault(); const g = k => $('#f-' + k).value.trim();
    try {
      if (n) {
        const m = +g('m'), st = new Date(`${g('d')}T${g('h') || '12:00'}`).getTime(); if (!(m > 0) || isNaN(st)) return toast('Indique la date et la durée');
        const r = await addActivity({ sport: g('s'), name: g('n') || null, start: st, moving: m * 60, elapsed: m * 60, dist: +g('k') * 1000 || null, hrAvg: +g('c') || null, src: 'Saisie' }, g('o') ? { notes: g('o') } : {});
        closeSheet(); r.act ? open(r.act.id) : toast('Une séance existe déjà à ce moment-là');
      } else { const sp = a.sport; Object.assign(a, { sport: g('s'), name: g('n') || autoName({ ...a, sport: g('s') }), notes: g('o') }); if (sp !== a.sport && SP[sp]) a.fixed = true; await saveAct(a); closeSheet(); render(); }
    } catch (x) { fail(x); }
  };
}

/* ---------- Strava : archive officielle du compte, seule voie qui permet de garder l'historique ---------- */
async function stravaSheet() {
  const c = await db.get('meta', 'strava').catch(() => null), n = acts.filter(a => a.src === 'Strava').length;
  sheet('Importer de Strava', `${c ? `<div class="rows" style="margin-bottom:14px"><div><span>Dernier import</span><b>${cap(D(c.vu, { day: 'numeric', month: 'long', year: 'numeric' }))}</b></div><div><span>Séances venues de Strava</span><b class="num">${n}</b></div></div>` : '<p class="mut">Récupère tout ton historique : tracés, cœur, noms et descriptions. C’est gratuit, même sans abonnement Strava.</p>'}
  <ul class="card adv" style="margin-top:14px"><li><small>1</small><h3>Demande ton archive</h3><p>Ouvre <a class="link" style="padding:0" href="https://www.strava.com/account" target="_blank" rel="noopener">strava.com, Mon compte</a> dans Safari ou sur un ordinateur, pas dans l’app Strava. Sous « Télécharger votre compte », touche « Commencer », puis « Demander ». Laisse la partie « Supprimer » de côté.</p></li><li><small>2</small><h3>Attends l’e-mail</h3><p>Strava envoie un lien, parfois après quelques heures. Enregistre le fichier ZIP dans Fichiers, sans l’ouvrir.</p></li><li><small>3</small><h3>Choisis le ZIP ici</h3><p>Seuls la course, le vélo et la natation sont gardés. Les séances déjà dans Allure ne sont pas ajoutées deux fois.</p></li></ul>
  <div class="btns"><button class="btn" data-a="choose">${I(ICO.up)}Choisir l’archive Strava</button></div>
  <h2>Tes prochaines séances</h2><div class="rows"><button data-a="garmin"><span>Garmin<br><span class="mut sm">Arrivée automatique, sans passer par Strava</span></span>${I(ICO.chev)}</button><button data-a="add"><span>Apple Watch ou une seule séance<br><span class="mut sm">Export Santé, ou « Exporter l’original » sur strava.com</span></span>${I(ICO.chev)}</button></div>
  <p class="foot">Tu peux aussi refaire une archive Strava de temps en temps : seules les nouvelles séances s’ajoutent. La connexion directe n’est pas proposée, car les règles de Strava interdisent à une app reliée de garder tes séances plus de 7 jours.</p>`);
}

/* ---------- synchronisation Garmin : fichiers chiffrés déposés par l'action GitHub ---------- */
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function garminSheet(msg) {
  if (inClaude()) return sheet('Synchronisation Garmin', '<p>La synchronisation automatique fonctionne dans la version hébergée sur ton GitHub : une tâche y récupère tes séances Garmin toutes les deux heures. Elle ne peut pas tourner depuis Claude.</p><p class="mut" style="margin-top:10px">Ici, importe les fichiers FIT ou GPX de Garmin Connect.</p><div class="btns"><button class="btn" data-a="add">Importer des fichiers</button></div>');
  const c = await db.get('meta', 'garmin') || {};
  sheet('Synchronisation Garmin', `${msg ? `<div class="warn">${I(ICO.warn)}<p>${esc(msg)}</p></div>` : ''}${c.cle && c.ok ? `<div class="rows"><div><span>État</span><b>Active</b></div><div><span>Dernière vérification</span><b>${c.vu ? when(c.vu) : '–'}</b></div><div><span>Séances reçues</span><b class="num">${(c.faits || []).length}</b></div></div><div class="btns"><button class="btn" data-a="syncnow">Synchroniser maintenant</button><button class="btn danger" data-a="syncoff">Désactiver sur cet appareil</button></div>`
    : `<p class="mut">Tes séances sont récupérées par GitHub, chiffrées avec une clé que toi seul connais, puis ajoutées ici.</p><details open><summary>${I(ICO.pen)}Mise en place, une seule fois${I(ICO.chev)}</summary><ol><li>Sur connect.garmin.com : Paramètres, Compte, « Personal API Token », puis « Create Key ». Copie la clé.</li><li>Dans ton dépôt GitHub : Settings, Secrets and variables, Actions. Crée <b>GARMIN_API_KEY</b> avec cette clé.</li><li>Crée aussi <b>ALLURE_CLE</b> avec la clé de chiffrement ci-dessous.</li><li>Onglet Actions, « Allure », « Run workflow ». Attends la fin, puis touche « Activer ».</li></ol></details><div class="q"><label for="g-k">Clé de chiffrement</label><input type="text" id="g-k" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(c.cle || '')}" placeholder="Colle ou génère ta clé"></div><div class="btns two"><button class="btn sec" data-a="genkey">Générer</button><button class="btn" data-a="syncon">Activer</button></div><p class="foot">Garde cette clé dans tes mots de passe : il faut la même sur chaque appareil.</p>`}`);
}
async function sync(manual) {
  const c = await db.get('meta', 'garmin'); if (!c || !c.cle || busy) return; busy = true; let add = 0, bad = 0;
  try {
    const r = await fetch('data/index.json?' + Date.now(), { cache: 'no-store' });
    if (r.status === 404) throw new Error('Aucune donnée trouvée. Lance l’action « Allure » sur GitHub, attends la fin, puis réessaie.');
    if (!r.ok) throw new Error('GitHub ne répond pas, réessaie plus tard.');
    const x = await r.json(), k0 = await crypto.subtle.importKey('raw', new TextEncoder().encode(c.cle), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b64(x.sel), iterations: x.tours }, k0, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const open_ = async u => { const u8 = new Uint8Array(u); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8.slice(0, 12) }, key, u8.slice(12)); };
    try { await open_(b64(x.test)); } catch (e) { throw new Error('La clé de chiffrement ne correspond pas à celle enregistrée sur GitHub.'); }
    const seen = new Set(c.faits || []), todo = x.fichiers.filter(f => /^[0-9a-f]{20,64}$/.test(f) && !seen.has(f));
    if (manual && todo.length) toast(`${todo.length} séance${todo.length > 1 ? 's' : ''} à récupérer…`);
    for (const f of todo) {
      const q = await fetch(`data/${f}.bin`); if (!q.ok) { bad++; continue; }
      try { for (const a of await Parse.file(new Blob([await open_(await q.arrayBuffer())]), f)) if (a.sport !== 'other') { const z = await addActivity(a); if (z.act) add++; } seen.add(f); }
      catch (e) { console.error(e); if (e.code || e.name === 'QuotaExceededError') throw e; seen.add(f); bad++; }
    }
    await db.set('meta', 'garmin', { ...c, ok: true, vu: Date.now(), faits: [...seen] }); busy = false;
    if (add) { $('#sheet').hidden && render(); toast(`${add} nouvelle${add > 1 ? 's' : ''} séance${add > 1 ? 's' : ''} Garmin`); } else if (manual) toast(bad ? `${bad} fichier${bad > 1 ? 's' : ''} illisible${bad > 1 ? 's' : ''}` : 'Tout est à jour');
    if (manual) { closeSheet(); render(); }
  } catch (e) { busy = false; console.error(e); if (manual) garminSheet(e instanceof TypeError ? 'Connexion impossible. Vérifie ton réseau.' : e.message); }
}

/* ---------- exemples ---------- */
async function demo() {
  if (busy) return; busy = true; const now = Date.now(), mk = (sport, ago, km, v, la, lo, r, hb, e0, up, name, rpe) => {
    const pts = [], N = Math.round(km * 1000 / v / 5), s = Math.round((now - ago * H) / 1000) * 1000; let d = 0;
    for (let i = 0; i <= N; i++) { const u = i / N, th = u * 2 * Math.PI, q = r * (1 + .28 * Math.sin(3 * th + 1) + .12 * Math.cos(7 * th)); const p = { la: la + q * Math.sin(th), lo: lo + q * 1.45 * Math.cos(th), e: sport === 'swim' ? null : e0 + up * (1 - Math.cos(th)) / 2 + 6 * Math.sin(th * 5), t: s + i * 5000, h: Math.round(hb - 22 * Math.exp(-i / 40) + 7 * Math.sin(th * 4) + 6 * u), d: null }; pts.push(p); }
    for (let i = 1; i < pts.length; i++) d += Parse.hav(pts[i - 1], pts[i]); const k = km * 1000 / d; let z = 0; pts.forEach((p, i) => { if (i) z += Parse.hav(pts[i - 1], p) * k; p.d = z; });
    return Parse.finish({ sport, name, start: s, moving: N * 5, elapsed: N * 5, pts, src: 'Exemple', cal: Math.round(N * 5 / 3600 * 620), rpe });
  };
  try {
    for (const x of [mk('run', 4, 12.400, 3.150, 45.899, 6.129, .0125, 158, 447, 70, 'Sortie longue au bord du lac', 7), mk('swim', 52, 1.800, .850, 45.893, 6.142, .0016, 138, 0, 0, 'Nage en eau libre', 5), mk('bike', 100, 58, 7.400, 45.840, 6.170, .062, 142, 450, 620, 'Tour du lac', 6), mk('run', 172, 8, 3.300, 45.905, 6.120, .0082, 150, 450, 30, 'Footing', 4), mk('bike', 290, 42, 7.100, 45.860, 6.120, .046, 138, 450, 380, 'Sortie vallonnée', 5), mk('run', 410, 10, 3.400, 45.901, 6.125, .0102, 160, 448, 45, '10 km en tempo', 8)]) await addActivity(x, { demo: true, rpe: x.rpe });
  } catch (e) { fail(e); } busy = false; go('recup');
}

/* ---------- actions ---------- */
const A = {
  close: closeSheet, repform: repForm, repback: () => repStep(rq.n - 1), repnext: repNext, replog: () => repLog(), repsave: repSave, repgo: timer, rephill: () => hills({ sp: 'run', g: rep.st[rep.i].g }),
  reptest() { rq = { ...rep.c, flags: [], ready: [], test: 1 }; repStep(1); }, repsort() { rq.own = Reprise.sort(rq.own); repPrev(); }, async repplan() { try { await replan({ ...plan.c }); } catch (e) { return fail(e); } go('plan'); toast('Plan recalculé à partir d’aujourd’hui'); },
  async repskip() { const o = structuredClone(rep); rep.i++; rep.log.at(-1).skip = false; try { await saveRep(); } catch (e) { rep = o; return fail(e); } render(); toast('Étape sautée'); },
  async repdel() { const o = rep; try { await db.del('meta', 'reprise'); } catch (e) { return fail(e); } rep = null; go('plan'); toast('Reprise arrêtée', 'Annuler', async () => { rep = o; try { await saveRep(); } catch (e) { fail(e); } render(); }); },
  tpause() { if (tm.run) tm.off += Date.now() - tm.at; else tm.at = Date.now(); tm.run = !tm.run; $('#t-p').textContent = tm.run ? 'Pause' : 'Reprendre'; }, tskip() { tm.off = tm.E[Math.max(0, tm.k)] * 1000 + 5; tm.at = Date.now(); tick(); }, tstop: () => timerEnd(false),
  add: addSheet, planform: planForm, place: placeSheet, hfree: () => hills({ sp: 'run' }), hfind: d => hills({ sp: findS(d.id).sp, s: d.id }), hlist: hillList,
  hless: () => hillLaps(-1), hmore: () => hillLaps(1), rfree: freeForm, rlist: routeList, rshow: d => savedRoute(d.id),
  rfind(d) { const s = findS(d.id); if (!lieu || inClaude()) return placeSheet(); const km = s.km || Math.round(s.m * 60 / (s.sp === 'bike' ? 144 : Plan.refs(prof, acts).t10 / 10 * 1.2)); findRoutes({ sp: s.sp, km: Math.max(3, km), up: s.up || (/ôte/.test(s.n) ? Math.max(80, km * 15) : 0), s: s.id }); },
  async rpick() { const { r, o } = rcur, s = findS(o.s), k = 'r' + Date.now().toString(36), old = s.route; try { await db.set('traces', k, Parse.pack(r.full, 3000)); s.route = { k, n: r.hill ? `${r.n}, côte à ${n1(r.g, 0)} %, ${r.laps} montée${r.laps > 1 ? 's' : ''}` : r.k === 'spot' ? `${r.n}${r.laps > 1 ? `, ${r.laps} ${r.rep ? 'montées' : 'tours'}` : ''}` : r.n, t: r.k, T: Math.round(r.T), U: r.U }; await savePlan(); if (old) await db.del('traces', old.k); } catch (e) { s.route = old; return fail(e); } closeSheet(); render(); sesSheet(s.id); toast('Parcours ajouté à ta séance'); },
  rgpx() { const { r, o } = rcur; saveFile(`Parcours ${r.n} ${n1(r.T / 1000)} km`.replace(/,/g, '.').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').slice(0, 70) + '.gpx', Parse.toGpx({ name: `${r.n}, ${n1(r.T / 1000)} km`, sport: o.sp, route: true }, r.full.map(p => ({ ...p, t: null }))), 'application/gpx+xml').catch(fail); },
  rme() { if (!navigator.geolocation) return toast('Position indisponible'); if (gw != null) return; let m = null; toast('Recherche de ta position…'); gw = navigator.geolocation.watchPosition(g => { if (!rmap) return; const p = [g.coords.latitude, g.coords.longitude]; if (!m) { m = L.circleMarker(p, { radius: 9, color: '#fff', weight: 3, fillColor: '#0a7cff', fillOpacity: 1 }).addTo(rmap); rmap.setView(p, 15); } else m.setLatLng(p); }, () => { gw = null; toast('Position introuvable'); }, { enableHighAccuracy: true }); }, style: styleSheet, planics: () => saveFile('Allure-plan.ics', Plan.ics(plan), 'text/calendar').catch(fail),
  async plandel() { const o = plan; try { await db.del('meta', 'plan'); } catch (e) { return fail(e); } plan = null; wkPlan = null; render(); scrollTo(0, 0); toast('Plan supprimé', 'Annuler', async () => { plan = o; try { await savePlan(); } catch (e) { fail(e); } render(); }); }, demo, backup: () => backup().catch(fail), qnext, qback() { qi--; if (!qs().length) qi--; quiz(); scrollTo(0, 0); }, qcancel: render, start: () => go('recup'),
  redo() { qa = { ...prof }; qi = 0; quiz(); scrollTo(0, 0); }, choose: () => $('#file').click(), manual: () => form(null), edit: () => form(acts.find(a => a.id === cur)),
  back() { cur = null; history.replaceState(null, '', '#' + tab); render(); scrollTo(0, 0); },
  async gpx() { const a = acts.find(x => x.id === cur); try { await saveFile(`${D(a.start, { year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-')} ${a.name.normalize('NFC').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').trim()}`.slice(0, 80) + '.gpx', Parse.toGpx(a, Parse.unpack(await db.get('traces', a.id))), 'application/gpx+xml'); } catch (e) { fail(e); } },
  async del() {
    const a = acts.find(x => x.id === cur); let tr; try { tr = a.n ? await db.get('traces', a.id) : null; await db.del('activites', a.id); if (tr) await db.del('traces', a.id); } catch (e) { return fail(e); }
    acts = acts.filter(x => x !== a); A.back(); toast('Activité supprimée', 'Annuler', async () => { try { if (tr) await db.set('traces', a.id, tr); await saveAct(a); acts.push(a); sorted(); render(); } catch (e) { fail(e); } });
  },
  async undemo() { try { for (const a of acts.filter(x => x.demo)) { await db.del('activites', a.id); await db.del('traces', a.id); acts = acts.filter(x => x !== a); } } catch (e) { fail(e); } render(); },
  full() { const b = $('.mapbox'), f = b.classList.toggle('full'); document.body.style.overflow = f ? 'hidden' : ''; b.querySelector('.fs').innerHTML = I(f ? ICO.x : ICO.full); b.querySelector('.fs').setAttribute('aria-label', f ? 'Réduire la carte' : 'Agrandir la carte'); $('#tabs').hidden = f; if (map) { map.invalidateSize(); map.fitBounds(map._fit, { padding: [30, 30] }); } },
  layer() { if (map) { lay = (lay + 1) % LAY.length; setLayer(); } }, garmin: () => garminSheet(), strava: stravaSheet,
  genkey() { const c = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(200)); $('#g-k').value = [...r].filter(x => x < 248).slice(0, 24).map(x => c[x % 31]).join('').replace(/(.{6})(?=.)/g, '$1-'); if (navigator.clipboard) navigator.clipboard.writeText($('#g-k').value).then(() => toast('Clé générée et copiée'), () => toast('Clé générée, copie-la')); },
  async syncon() { const k = $('#g-k').value.trim(); if (k.length < 20) return toast('La clé doit faire au moins 20 caractères'); const c = await db.get('meta', 'garmin') || {}; await db.set('meta', 'garmin', { ...c, cle: k }); sync(true); }, syncnow: () => sync(true),
  async syncoff() { await db.del('meta', 'garmin'); closeSheet(); toast('Synchronisation désactivée. Tes activités sont conservées.'); },
};
document.addEventListener('click', async e => {
  if (e.target.id === 'sheet' && !locked) return closeSheet();
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.a) return A[d.a] && A[d.a](d);
  if (d.hg) { hill.g = +d.hg; return hillList(); } if (d.hi) return hillOpen(+d.hi); if (d.hb) { hill = { sp: 'run', g: lieu.cotes.run[+d.hb].k, rec: 0, rep: null, e: 7 }; return hillOpen(+d.hb); }
  if (d.rm) return repMorning(+d.rm); if (d.rd) { rq.d = +d.rd; for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); return; }
  if (d.rk) {
    const k = d.rk, v = typeof rq[k] === 'number' || ['arret', 'cible', 'freq', 'boite'].includes(k) ? +d.rv : d.rv, at = b.hasAttribute('aria-pressed') ? 'aria-pressed' : 'aria-checked';
    if (Array.isArray(rq[k])) { const s = new Set(rq[k]); s.has(v) ? s.delete(v) : s.add(v); if (k === 'flags') rq[k] = v === 'rien' && s.has(v) ? ['rien'] : [...s].filter(x => x !== 'rien' || v === 'rien'); else rq[k] = [...s]; } else rq[k] = v;
    for (const o of b.parentNode.children) o.setAttribute(at, Array.isArray(rq[k]) ? rq[k].includes(o.dataset.rv) : String(rq[k]) === o.dataset.rv);
    if (k === 'prog') { const n = $('[data-a=repnext]'); n.textContent = v === 'own' ? 'Continuer' : rep ? 'Enregistrer' : 'Créer ma reprise'; } return;
  }
  if (d.ri) return routeSheet(found.L[+d.ri], found.o);
  if (d.sp) { const s = lieu.spots[+d.sp]; return findRoutes({ sp: 'run', km: 10, up: Math.round(Math.max(150, s.dz * 4) / 10) * 10 }); }
  if (d.t) return go(d.t); if (d.o) { if (!$('#sheet').hidden) closeSheet(); return open(d.o); }
  if (d.st) { setStyle(d.st); for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); db.set('meta', 'style', { k: d.st }).catch(fail); return; }
  if (d.s) return sesSheet(d.s); if (d.pw) { wkPlan = +d.pw; const y = scrollY; render(); scrollTo(0, y); return; }
  if (d.sd || d.se) { const s = findS(d.sd || d.se), o = { ...s }; if (d.sd) s.ok = !sDone(s, Plan.track(plan, acts)); else { s.m = Math.max(25, Math.round(s.m * .6 / 5) * 5); delete s.km; delete s.L; s.e = 3; s.n += ', version facile'; s.st = [['Séance', `${s.m} min très faciles, sans accélération. Arrête-toi si la fatigue augmente.`]]; } try { await savePlan(); } catch (x) { for (const k in s) delete s[k]; Object.assign(s, o); return fail(x); } closeSheet(); render(); return toast(d.se ? 'Séance allégée' : s.ok ? 'Séance faite, bravo' : 'Séance à faire'); }
  if (d.f) { filter = d.f; render(); } if (d.m) { metric = d.m; render(); } if (d.w) { wkSel = +d.w; render(); }
  if (d.r) { const a = acts.find(x => x.id === cur), y = scrollY; a.rpe = a.rpe === +d.r ? null : +d.r; try { await saveAct(a); } catch (x) { fail(x); } render(); scrollTo(0, y); }
  if (d.q) {
    const q = QUIZ[qi].q.find(x => x.k === d.q), v = q.o.find(o => String(o[0]) === d.v)[0];
    if (q.multi) { let s = new Set(qa[d.q] || []); s.has(v) ? s.delete(v) : s.add(v); if (v === 'rien' && s.has('rien')) s = new Set(['rien']); else if (v !== 'rien') s.delete('rien'); qa[d.q] = [...s]; } else qa[d.q] = v;
    for (const o of b.parentNode.children) { const w = q.o.find(x => String(x[0]) === o.dataset.v)[0]; o.setAttribute('aria-checked', q.multi ? qa[d.q].includes(w) : qa[d.q] === w); }
  }
});
document.addEventListener('input', e => { const k = e.target.dataset.n; if (k) qa[k] = e.target.value === '' ? null : +e.target.value; });
document.addEventListener('change', e => { if (e.target.dataset.sm) moveS(e.target.dataset.sm, e.target.value); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden && !locked) closeSheet(); });
$('#file').onchange = e => { const f = [...e.target.files]; e.target.value = ''; importFiles(f); };
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); if (prof) importFiles([...e.dataTransfer.files]); });

async function boot() {
  try {
    db = await Store.open(); const [p, l, pl, st] = await Promise.all([db.get('meta', 'profil'), db.all('activites'), db.get('meta', 'plan'), db.get('meta', 'style')]); lieu = await db.get('meta', 'lieu') || null; const rp = await db.get('meta', 'reprise'); rep = Reprise.valid(rp) ? rp : null; if (st) setStyle(st.k);
    prof = p || null; plan = pl || null; acts = l; sorted(); route();
    if (db.kind === 'local') {
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      if ('serviceWorker' in navigator && location.protocol === 'https:' && !inClaude()) navigator.serviceWorker.register('sw.js').catch(() => {});
      sync(false);
    }
  } catch (e) {
    console.error(e); $('#bootmsg').textContent = 'Tes données ne sont pas accessibles pour l’instant.';
    const b = Object.assign(document.createElement('button'), { className: 'btn', textContent: 'Réessayer' }); b.onclick = () => { b.remove(); $('#bootmsg').textContent = 'Nouvelle tentative…'; boot(); }; $('.boot').append(b);
  }
}
let seen = Date.now(); document.addEventListener('visibilitychange', () => { if (tm) { wake(); if (tm.ac) tm.ac.resume().catch(() => {}); return tick(); } if (document.visibilityState !== 'visible' || !db || !prof) return; if (Date.now() - seen > 15 * 60e3) { seen = Date.now(); if (!cur && $('#sheet').hidden && !$('#tabs').hidden) render(); if (db.kind === 'local') sync(false); } });
boot();
}

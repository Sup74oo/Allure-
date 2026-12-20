// Reprise après blessure : alternance marche et course, guidée par la douleur.
// La progression est calculée ici à partir de principes publiés (douleur à 2 sur 10 au maximum, volume avant
// intensité puis dénivelé, séances courtes et fréquentes). Les tableaux de La Clinique Du Coureur sont protégés :
// ils ne sont pas dans l'app, mais on peut coller son propre exemplaire, qui reste sur l'appareil.
(function (root) {
  const KINDS = {
    surcharge: { n: 'Douleur venue petit à petit', s: 'Tendon, genou, périostite, aponévrose' },
    aigue: { n: 'Blessure soudaine', s: 'Entorse, élongation, déchirure' },
    os: { n: 'Fracture de fatigue', s: 'Confirmée ou suspectée' },
    chir: { n: 'Opération ou fracture', s: 'Reprise après chirurgie ou plâtre' },
  };
  const X = {
    mollet: ['Montées sur pointes', '3 × 12, lentement', 'Monte en 2 s, descends en 3 s. Sur deux jambes, puis sur une.'], iso: ['Pointe de pied tenue', '4 × 30 s', 'Debout, talons décollés. Calme souvent un tendon sensible.'],
    squat: ['Squats partiels', '3 × 10', 'Descends jusqu’à la limite du confort, genoux dans l’axe.'], marche: ['Descente de marche', '3 × 8 par jambe', 'Pose le talon au sol lentement, bassin horizontal.'],
    pont: ['Pont fessier', '3 × 12', 'Serre les fessiers en haut, 2 s.'], abd: ['Levées de jambe sur le côté', '3 × 12 par côté', 'Allongé, jambe tendue, pied à plat.'], lat: ['Planche latérale', '3 × 20 s par côté', 'Sur les genoux si besoin.'],
    tib: ['Relevés d’orteils dos au mur', '3 × 15', 'Talons au sol, ramène les pieds vers toi.'], orteil: ['Pied court', '3 × 10 de 5 s', 'Rapproche l’avant-pied du talon sans plier les orteils.'], eq: ['Équilibre sur une jambe', '3 × 40 s par jambe', 'Ferme les yeux si c’est facile.'],
    ischio: ['Pont, talons éloignés', '3 × 8', 'Éloigne les talons des fesses, monte le bassin sans douleur.'], bird: ['Bird dog', '3 × 8 par côté', 'À quatre pattes, bras et jambe opposés, dos immobile.'], planche: ['Planche', '3 × 25 s', 'Corps aligné, ventre serré.'], fente: ['Fentes arrière', '3 × 8 par jambe', 'Petite amplitude au début.'],
  };
  const ZONES = {
    genou: { n: 'Genou', x: ['squat', 'marche', 'abd', 'pont'], t: 'Fais de petits pas rapides, autour de 170 à 190 par minute. Marche dans les descentes et les escaliers au début.' },
    achille: { n: 'Tendon d’Achille ou mollet', x: ['iso', 'mollet', 'squat', 'eq'], t: 'Évite les côtes, les sprints et les chaussures très plates au début. Compare la raideur de chaque matin.' },
    tibia: { n: 'Tibia', x: ['mollet', 'tib', 'orteil', 'abd'], t: 'Une douleur précise sur l’os, que tu peux couvrir d’un doigt, demande un avis médical avant de courir.' },
    pied: { n: 'Pied', x: ['orteil', 'mollet', 'eq', 'tib'], t: 'Les premiers pas du matin sont ton repère : ils ne doivent pas devenir plus douloureux.' },
    cheville: { n: 'Cheville', x: ['eq', 'mollet', 'tib', 'marche'], t: 'Reste sur un sol régulier avant de retrouver les sentiers.' },
    hanche: { n: 'Hanche ou fessier', x: ['abd', 'pont', 'lat', 'fente'], t: 'Une douleur à l’aine qui persiste demande un avis médical avant de courir.' },
    cuisse: { n: 'Cuisse', x: ['ischio', 'pont', 'squat', 'fente'], t: 'Garde les accélérations pour la toute fin de la reprise.' },
    dos: { n: 'Dos', x: ['bird', 'planche', 'lat', 'pont'], t: 'Une douleur qui descend dans la jambe demande un avis avant de courir.' },
    autre: { n: 'Autre', x: ['squat', 'mollet', 'pont', 'planche'], t: 'Compare toujours avec ton état habituel avant la séance.' },
  };
  const ARRET = ['Moins de 2 semaines', '2 à 4 semaines', '1 à 2 mois', 'Plus de 2 mois'];
  const FLAGS = [['os', 'Douleur précise sur un os, au toucher'], ['nuit', 'Douleur la nuit ou au repos'], ['gonfle', 'Articulation gonflée, chaude ou rouge'], ['mollet', 'Mollet gonflé, chaud et douloureux'], ['nerf', 'Engourdissement ou perte de force'], ['rien', 'Rien de tout cela']];
  const READY = k => [...(k === 'os' || k === 'chir' ? [['med', 'Mon médecin ou mon kiné m’a autorisé à recourir']] : []), ['marche', k === 'os' ? 'Je marche 30 min sans aucune douleur' : 'Je marche 30 min sans boiter, douleur à 2 sur 10 au maximum'], ['escal', 'Je monte et descends les escaliers normalement'], ['saut', k === 'os' ? 'Je fais 10 petits sauts sur la jambe blessée sans douleur' : 'Je fais 10 petits sauts sur la jambe blessée, douleur à 2 sur 10 au maximum']];
  const LV = { doux: { n: 'Très douce', k: 32, t: 4, w: 2 }, normal: { n: 'Modérée', k: 22, t: 6, w: 1 }, rapide: { n: 'Courte', k: 11, t: 14, w: 1 } };
  const level = c => c.kind === 'os' || c.kind === 'chir' || c.arret >= 3 ? 'doux' : c.arret === 0 ? 'rapide' : 'normal';

  // De quelques minutes de course fractionnée à 30 min d'affilée
  function walkrun(lv) {
    const L = LV[lv], R = [1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 15], out = [], N = L.k - 1, r0 = lv === 'rapide' ? 2 : 0;
    for (let i = 0; i < N; i++) {
      const p = i / (N - 1), T = L.t + (30 - L.t) * p, r = R[r0 + Math.min(R.length - 1 - r0, Math.floor(Math.pow(p, 1.25) * (R.length - r0)))];
      const w = L.w === 2 && p < .4 ? 2 : 1, l = out.at(-1); let n = Math.max(2, Math.round(T / r));
      if (l) { const a = l.n * l.r; while (n > 2 && n * r > a + Math.max(2, a * .18)) n--; if (l.r === r && l.w === w && n <= l.n) n = l.n + 1; }
      if (n * r <= 30) out.push({ k: 'mc', n, r, w });
    }
    out.push({ k: 'c', m: 30 }); return out;
  }
  function after(c, lv) { // volume, puis allure, puis terrain et côtes : une seule nouveauté à la fois
    const o = [], two = lv === 'doux'; for (let t = 35; t <= c.cible; t += 5) o.push({ k: 'c', m: t }, { k: 'c', m: 30 });
    const S = [['al', 'Lignes droites', 30, '4 × 20 s souples et rapides à la fin, retour en marchant.'], ['al', 'Petites accélérations', 35, '6 × 1 min un peu plus vite que ton footing, 2 min faciles entre chaque.'], ['te', 'Terrain varié', 30, 'Chemin ou sentier facile, sans côte raide.'], ['co', 'Côtes douces', 30, '5 × 45 s en montée à 3 ou 5 %, descente en marchant.', 3], ['co', 'Côtes plus marquées', 35, '6 × 45 s en montée à 5 ou 8 %, descente en trottinant.', 5]];
    for (const [k, n, m, t, g] of S) for (let i = 0; i < (two ? 2 : 1); i++) o.push({ k, n, m, t, ...(g ? { g } : {}) });
    return o;
  }
  const build = (c, own) => { const lv = level(c), a = own && own.length ? own : walkrun(lv); return { v: 1, c, lv, own: !!(own && own.length), p1: a.length, st: [...a, ...after(c, lv)], i: 0, log: [], cree: Date.now() }; };
  const mn = x => x % 1 ? `${Math.floor(x) ? Math.floor(x) + ' min ' : ''}30${Math.floor(x) ? '' : ' s'}` : `${x} min`;
  const title = s => s.k === 'mc' ? `${s.n} × ${mn(s.r)} de course` : s.k === 'c' ? `${s.m} min de course continue` : s.n;
  const sub = s => s.k === 'mc' ? `${mn(s.w)} de marche entre chaque` : s.k === 'c' ? 'À allure de footing, en pouvant parler' : s.t;
  const runMin = s => s.k === 'mc' ? s.n * s.r : s.m, total = s => 10 + (s.k === 'mc' ? s.n * s.r + (s.n - 1) * s.w : s.m);
  function segs(s) { // pour le minuteur, en secondes
    const o = [['w', 300, 'Échauffement']]; if (s.k === 'mc') for (let i = 0; i < s.n; i++) { o.push(['r', s.r * 60, `Course ${i + 1} sur ${s.n}`]); if (i < s.n - 1) o.push(['w', s.w * 60, 'Récupération']); } else o.push(['r', s.m * 60, s.n || 'Course continue']);
    return [...o, ['w', 300, 'Retour au calme']];
  }
  const STAGE = { mc: 'Marche et course', c: 'Course continue', al: 'Retour de l’allure', te: 'Retour du terrain varié', co: 'Retour des côtes' };

  // Décision après la séance et le lendemain matin. d : douleur 0 à 10 ; am : 0 rien de plus, 1 un peu plus, 2 nettement plus ; boite : boiterie ou gonflement
  function judge(r, e) {
    const os = r.c.kind === 'os', last = r.log.filter(x => x !== e && x.v).slice(-2), gap = r.c.freq >= 5 && !os ? 1 : 2;
    let v = e.boite || e.d >= 6 || os && (e.d >= 3 || e.am > 0) ? 'stop' : e.d >= 4 || e.am === 2 || os && e.d >= 1 ? 'recul' : e.d === 3 || e.am === 1 ? 'meme' : 'ok';
    const bad = x => x.v === 'stop' || x.v === 'recul', doc = v === 'stop' || v === 'recul' && last.some(bad) || v === 'meme' && last.length === 2 && last.every(x => x.v !== 'ok');
    const to = v === 'ok' ? e.i + 1 : v === 'meme' ? e.i : Math.max(0, e.i - (v === 'stop' ? 2 : 1));
    return { v, doc, to, rest: v === 'ok' ? gap : v === 'meme' ? gap + 1 : v === 'recul' ? 3 : 4, skip: v === 'ok' && !os && r.c.kind !== 'chir' && e.i + 2 < r.p1 && e.d === 0 && last.length > 0 && last.at(-1).v === 'ok' && last.at(-1).d === 0 };
  }
  const TXT = {
    ok: ['Bien toléré', 'Tu passes à l’étape suivante.'], meme: ['Un peu trop', 'Refais la même étape après un jour de repos de plus.'],
    recul: ['Trop pour l’instant', 'Reviens à l’étape précédente après deux jours de repos complets de course.'], stop: ['Arrête de courir quelques jours', 'Recule de deux étapes et ne recours pas avant que la marche soit redevenue normale.'],
  };

  // Lit un programme collé : « 5x (2'C / 1'M) », « 15' (1'C/1'M) », « 30' continues »
  function parse(t) {
    const s = String(t).replace(/[’‘′`´]/g, "'").replace(/[×✕]/g, 'x').replace(/\u00a0/g, ' ').slice(0, 20000), u = "\\s*(?:'|min(?:utes?)?|mn)?\\s*(?:de\\s+)?", N = '(\\d+(?:[.,]5)?)', C = 'c(?:ourse|ourir|ouru)?', M = 'm(?:arche|archer)?', o = [];
    const re = new RegExp(`(\\d+)\\s*x\\s*\\(?\\s*${N}${u}${C}\\s*[/+,-]\\s*${N}${u}${M}\\b|(\\d+)\\s*(?:'|min)\\s*\\(\\s*${N}${u}${C}\\s*[/+,-]\\s*${N}${u}${M}\\b|(\\d+)\\s*(?:'|min(?:utes?)?|mn)\\s*(?:de\\s+)?(?:course\\s+)?(?:continue?s?\\b|non[- ]?stop|en continu|c(?:ourse)?\\b(?!\\s*[/+,-]\\s*\\d))`, 'gi'), f = x => +String(x).replace(',', '.');
    for (const m of s.matchAll(re)) {
      if (m[7]) { const k = +m[7]; if (k >= 1 && k <= 120) o.push({ k: 'c', m: k }); continue; }
      const r = f(m[2] || m[5]), w = f(m[3] || m[6]), n = m[1] ? +m[1] : Math.round(+m[4] / (r + w));
      if (n === 1 && r > 0) o.push({ k: 'c', m: Math.round(r) || 1 }); else if (n > 1 && n <= 60 && r > 0 && r <= 60 && w > 0 && w <= 20) o.push({ k: 'mc', n, r, w });
    }
    return o.slice(0, 80);
  }
  const key = s => s.k === 'c' ? [s.m, 1] : [s.r, s.n], sort = L => L.slice().sort((a, b) => key(a)[0] - key(b)[0] || key(a)[1] - key(b)[1]);
  const mixed = L => L.some((s, i) => i && key(s)[0] < key(L[i - 1])[0]);

  const num = (x, a, b) => typeof x === 'number' && x >= a && x <= b;
  const valid = r => !!r && r.v === 1 && r.c && KINDS[r.c.kind] && ZONES[r.c.zone] && num(r.c.arret, 0, 3) && num(r.c.freq, 3, 5) && num(r.c.cible, 30, 75) && LV[r.lv] && Array.isArray(r.st) && r.st.length < 200 && r.st.every(s => STAGE[s.k] && (s.k === 'mc' ? num(s.n, 2, 60) && num(s.r, .5, 60) && num(s.w, .5, 20) : num(s.m, 1, 120))) && num(r.i, 0, r.st.length) && num(r.p1, 1, r.st.length) && Array.isArray(r.log) && r.log.every(e => num(e.i, 0, r.st.length) && num(e.d, 0, 10) && /^\d{4}-\d\d-\d\d$/.test(e.j) && (!e.v || TXT[e.v])) && (!r.next || /^\d{4}-\d\d-\d\d$/.test(r.next));
  root.Reprise = { KINDS, ZONES, ARRET, FLAGS, READY, LV, STAGE, TXT, X, level, build, title, sub, runMin, total, segs, judge, parse, sort, mixed, valid };
})(typeof self !== 'undefined' ? self : globalThis);

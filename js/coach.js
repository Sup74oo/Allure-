// Niveau sportif, charge d'une séance, durée de récupération et conseils.
// Ce sont des repères d'entraînement, pas un avis médical.
(function (root) {
  const H = 3600e3;
  const LEVELS = [
    { k: 0, n: 'Débutant', f: 1.35, rest: 68, t: 'Ton corps a besoin de plus de temps entre deux séances. La régularité compte plus que l’intensité.' },
    { k: 1, n: 'Intermédiaire', f: 1.1, rest: 62, t: 'Tu as de bonnes bases. Alterner séances faciles et séances plus dures te fera progresser.' },
    { k: 2, n: 'Confirmé', f: .9, rest: 56, t: 'Tu encaisses bien la charge. La qualité de ta récupération devient ton principal levier.' },
    { k: 3, n: 'Expert', f: .75, rest: 50, t: 'Tu récupères vite, mais tes volumes sont élevés : surveille la fatigue qui s’accumule.' }];
  const age = p => p.naissance ? new Date().getFullYear() - p.naissance : 35;
  function level(p) {
    const perf = ['run', 'bike', 'swim'].filter(s => (p.sports || []).includes(s) && p['perf_' + s] >= 0).map(s => p['perf_' + s] * 25);
    let sc = .35 * (p.freq ?? 1) * 25 + .25 * (p.volume ?? 1) * 25 + .4 * (p.anciennete ?? 1) * 33.3, w = 1;
    if (perf.length) {
      const bonus = (p.sexe === 'F' ? 8 : 0) + Math.max(0, age(p) - 40) * .5;
      sc = .65 * sc + .35 * Math.min(100, Math.max(...perf) + bonus);
    }
    if ((p.sante || []).includes('reprise')) sc -= 12;
    sc = Math.round(Math.max(0, Math.min(100, sc)));
    return { ...LEVELS[sc < 25 ? 0 : sc < 50 ? 1 : sc < 75 ? 2 : 3], score: sc };
  }
  const hrMax = p => p.fcmax || Math.round(208 - .7 * age(p));
  const hrRest = p => p.fcrepos || level(p).rest;

  const trimp = (r, sx) => { const k = sx === 'F' ? [.86, 1.67] : [.64, 1.92]; return r * k[0] * Math.exp(k[1] * r); };
  // Charge : 100 = une heure au seuil. Cœur (TRIMP de Banister) et ressenti (Foster) combinés.
  function load(a, p) {
    const min = (a.moving || 0) / 60; if (!min || a.route) return { v: 0, r: null, how: '' };
    const M = hrMax(p), R = hrRest(p); let hr = null, r = null;
    if (a.hrAvg) { r = Math.max(.05, Math.min(1, (a.hrAvg - R) / (M - R))); hr = min * trimp(r, p.sexe) / (60 * trimp(.86, p.sexe)) * 100; }
    const feel = a.rpe ? min * a.rpe / 420 * 100 : null;
    if (hr != null && feel != null) return { v: Math.round(hr * .65 + feel * .35), r, how: 'fréquence cardiaque et ressenti' };
    if (hr != null) return { v: Math.round(hr), r, how: 'fréquence cardiaque' };
    if (feel != null) return { v: Math.round(feel), r: null, how: 'ressenti' };
    return { v: Math.round(min * 5 / 420 * 100), r: null, how: 'durée seule, note ton ressenti pour affiner' };
  }
  const intensity = (a, l) => { const x = a.rpe ? a.rpe / 10 : l.r != null ? l.r : .55; return x >= .8 ? 2 : x >= .65 ? 1 : 0; };

  function ownHours(a, p) {
    const l = load(a, p); if (!l.v) return 0;
    let h = 8 + .26 * l.v;
    h *= level(p).f * ({ run: 1.1, bike: .88, swim: .82 }[a.sport] || 1) * [.92, 1, 1.15][intensity(a, l)];
    const g = age(p); h *= g >= 60 ? 1.2 : g >= 50 ? 1.12 : g >= 40 ? 1.05 : 1;
    if (p.sommeil && p.sommeil < 6.5) h *= 1.1;
    if ((p.sante || []).includes('blessure')) h *= 1.2;
    if (a.sport === 'run' && a.dist > 25000) h += (a.dist / 1000 - 25) * 3; // casse musculaire des très longues sorties
    if (a.sport === 'run' && a.asc > 500) h *= 1.1;
    return Math.max(6, Math.min(168, h));
  }
  const endOf = a => a.start + (a.elapsed || a.moving || 0) * 1000;
  // Fenêtre de récupération de chaque séance, en reportant la moitié de la fatigue restante.
  function windows(acts, p) {
    const s = acts.filter(a => !a.route && a.start && a.moving).sort((a, b) => a.start - b.start), o = new Map(); let until = 0;
    for (const a of s) {
      const left = Math.max(0, (until - a.start) / H), e = endOf(a), h = Math.min(192, ownHours(a, p) + left * .5), l = load(a, p);
      const rest = l.v < 30 ? 0 : h * (l.v > 90 ? .45 : .35), end = Math.max(until, e + h * H);
      o.set(a.id, { from: e, hours: Math.round((end - e) / H), easy: e + rest * H, end, load: l, carry: left > 1, zone: intensity(a, l) });
      until = end;
    }
    return o;
  }
  function week(acts, p, now = Date.now()) {
    const D = 24 * H, L = (a, b) => acts.filter(x => !x.route && x.start > now - a * D && x.start <= now - b * D).reduce((s, x) => s + load(x, p).v, 0);
    const first = Math.min(...acts.filter(a => !a.route).map(a => a.start)), w7 = L(7, 0), base = L(28, 0) / 4;
    return { w7, base: Math.round(base), ratio: now - first > 21 * D && base > 20 && [[14, 7], [21, 14], [28, 21]].filter(([a, b]) => L(a, b) > 0).length >= 2 ? w7 / base : null };
  }

  const hm = h => h >= 48 ? `${Math.round(h / 24 * 2) / 2} jours`.replace('.', ',') : `${Math.round(h)} h`;
  const fr = (n, d = 1) => n.toFixed(d).replace('.', ',').replace(/,0$/, '');
  function advice(a, w, p) {
    const A = [], l = w.load.v, hrs = (a.moving || 0) / 3600, kg = p.poids, S = p.sante || [], hard = l >= 80 || w.zone === 2, heart = S.includes('coeur') || S.includes('thorax');
    const add = (q, t, x) => A.push({ q, t, x });
    const run = a.sport === 'run', sw = a.sport === 'swim', bk = a.sport === 'bike';
    add('Tout de suite', 'Redescends en douceur', run ? '5 à 10 min de marche ou de trot très lent, jusqu’à retrouver une respiration calme.' : bk ? '10 min de pédalage souple, petit braquet, sans forcer.' : '100 à 200 m de nage très souple, dos ou brasse.');
    const li = Math.max(.4, hrs * .75);
    add('Dans les 2 heures', `Bois environ ${fr(li)} L, par petites gorgées`, `Eau avec un repas ou une collation salée${hrs > 1.5 ? ', ou boisson de récupération' : ''}. ${sw ? 'On transpire aussi dans l’eau, même sans le sentir. ' : ''}Adapte à ta soif et à la chaleur : inutile de te forcer.`);
    if (l >= 45 || hrs >= 1) {
      const pr = kg ? `${Math.round(kg * .3)} g de protéines` : '20 à 30 g de protéines';
      const gl = kg ? `${Math.round(kg * (hrs > 1.5 ? 1 : .7) / 5) * 5} g de glucides` : 'une bonne portion de glucides';
      add('Dans les 2 heures', 'Mange pour reconstruire', `Vise ${pr} et ${gl}. Exemple : riz ou pâtes avec œufs, poisson ou légumineuses, puis un fruit et un laitage.`);
    } else add('Au prochain repas', 'Un repas normal suffit', 'Une source de protéines, des féculents et des légumes : la séance n’exige rien de plus.');
    add('Ce soir', hard ? 'Vise 8 à 9 h de sommeil' : 'Vise 7 à 9 h de sommeil', `C’est le levier le plus efficace.${p.sommeil && p.sommeil < 7 ? ` Tu dors d’habitude moins de ${p.sommeil < 6 ? 6 : 7} h : couche-toi 30 à 60 min plus tôt ce soir.` : ''} Évite l’alcool, qui freine la réparation musculaire.`);
    if (hard && !heart) add('Aujourd’hui ou demain', 'Bain frais, si tu aimes ça', '10 min dans une eau à 10–15 °C peuvent réduire les courbatures. Jamais seul, et pas après une séance de musculation.');
    else if (hard) add('Aujourd’hui ou demain', 'Jambes surélevées', '10 à 15 min allongé, jambes contre un mur. Évite les bains froids sans l’accord de ton médecin.');
    if (hard || run) add('Demain', 'Automassage léger', `5 à 10 min au rouleau sur ${sw ? 'le dos et les épaules' : run ? 'les mollets, quadriceps et fessiers' : 'les quadriceps, fessiers et le bas du dos'}, sans chercher la douleur. Pas d’étirements intenses sur des muscles courbaturés.`);
    if (l >= 45) add(w.hours > 40 ? 'Demain et après-demain' : 'Demain', 'Bouge sans impact', `${run ? '20 à 30 min de vélo tranquille, de nage souple ou de marche' : bk ? '20 à 30 min de marche ou de nage souple' : '20 à 30 min de marche ou de vélo tranquille'}. Tu dois pouvoir parler sans être essoufflé.`);
    return A;
  }
  function warnings(p, wk) {
    const S = p.sante || [], W = [];
    if (S.includes('thorax')) W.push({ s: 1, t: 'Tu as signalé une douleur à la poitrine, un malaise ou un essoufflement anormal à l’effort. Consulte un médecin avant de reprendre. Si cela se produit maintenant, appelle le 15 ou le 112.' });
    else if (S.includes('coeur')) W.push({ s: 1, t: 'Tu as signalé un problème cardiaque ou de tension : fais valider l’intensité de tes séances par ton médecin.' });
    if (S.includes('blessure')) W.push({ t: 'Blessure en cours : tes durées de repos sont allongées. Si la douleur augmente pendant l’effort ou persiste, arrête et consulte.' });
    if (wk && wk.ratio > 1.5) W.push({ t: `Ta charge des 7 derniers jours dépasse de ${Math.round((wk.ratio - 1) * 100)} % ta moyenne du mois. Lève le pied quelques jours.` });
    return W;
  }
  function next(p, phase) {
    const M = hrMax(p), e = Math.round(M * .75);
    return phase === 'repos' ? 'Pas de séance pour l’instant. Marche et mobilité douce sont bienvenues.'
      : phase === 'facile' ? `Séance facile possible : 30 à 45 min, cœur sous ${e} bpm, en aisance respiratoire.`
        : 'Tu peux refaire une séance intense, si tu te sens bien et sans courbatures marquées.';
  }
  root.Coach = { LEVELS, level, hrMax, hrRest, load, windows, week, advice, warnings, next, endOf, hm };
})(typeof self !== 'undefined' ? self : globalThis);

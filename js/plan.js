// Plan d'entraînement : au plus 3 entraînements et 2 récupérations actives par semaine.
// Les séances sont calculées d'après la course, le niveau et les activités récentes.
(function (root) {
  const C = () => root.Coach, DAYMS = 864e5;
  const p2 = x => String(x).padStart(2, '0'), iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const at = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const add = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };
  const diff = (a, b) => Math.round((at(b) - at(a)) / DAYMS), wd = s => (at(s).getDay() + 6) % 7, monday = s => add(s, -wd(s));
  const r5 = x => Math.max(5, Math.round(x / 5) * 5), cl = (x, a, b) => Math.max(a, Math.min(b, x));

  // distances : [libellé, km] ; triathlon : [libellé, nage km, vélo km, course km]
  const TYPES = {
    route: { n: 'Course sur route', sp: 'run', d: [['5 km', 5], ['10 km', 10], ['Semi-marathon', 21.1], ['Marathon', 42.2]] },
    trail: { n: 'Trail', sp: 'run', d: [['15 km', 15], ['25 km', 25], ['42 km', 42], ['60 km', 60]] },
    velo: { n: 'Course à vélo', sp: 'bike', d: [['50 km', 50], ['100 km', 100], ['130 km', 130], ['180 km', 180]] },
    nage: { n: 'Natation', sp: 'swim', d: [['750 m', .75], ['1 500 m', 1.5], ['3 km', 3], ['5 km', 5]] },
    tri: { n: 'Triathlon', sp: 'tri', d: [['S : 750 m, 20 km, 5 km', .75, 20, 5], ['M : 1,5 km, 40 km, 10 km', 1.5, 40, 10], ['L : 1,9 km, 90 km, 21,1 km', 1.9, 90, 21.1], ['XXL : 3,8 km, 180 km, 42,2 km', 3.8, 180, 42.2]] },
  };
  const PHASES = { base: 'Bases', dev: 'Développement', spe: 'Spécifique', aff: 'Affûtage', course: 'Semaine de course', apres: 'Récupération' };

  const fr1 = x => String(Math.round(x * 10) / 10).replace('.', ',');
  /* ---------- allures de référence ---------- */
  function refs(p, acts, now = Date.now()) {
    const k = C().level(p).k, b = (s, t, d) => p['perf_' + s] >= 0 ? t[p['perf_' + s]] : d[k];
    const A = sp => acts.filter(a => a.sport === sp && !a.route && !a.demo && a.dist && a.moving && a.start > now - 90 * DAYMS);
    let t10 = b('run', [70, 60, 50, 41.5, 36], [70, 60, 50, 41.5]) * 60;
    for (const a of A('run')) if (a.dist >= 4000 && a.dist / a.moving < 6.4) t10 = Math.min(t10, a.moving * Math.pow(10000 / a.dist, 1.06));
    return { k, t10, vb: b('bike', [18, 22.5, 27.5, 32, 36], [19, 23, 27, 31]), s100: b('swim', [165, 135, 110, 92, 80], [160, 135, 110, 92]) };
  }
  const runT = (R, km, up = 0) => R.t10 * Math.pow(Math.max(.5, km + up / 100) / 10, 1.06);
  const bikeT = (R, km, up = 0) => km / R.vb * 3600 + up / [900, 1150, 1500, 1900][R.k] * 3600;
  const swimT = (R, km) => km * 10 * R.s100 * Math.pow(Math.max(.1, km) / .4, .04);
  function estimate(c, R) {
    if (c.type === 'tri') return swimT(R, c.km) + bikeT(R, c.kmV, c.asc) + runT(R, c.kmC) * 1.08 + [480, 360, 300, 240][R.k];
    return c.type === 'velo' ? bikeT(R, c.km, c.asc) : c.type === 'nage' ? swimT(R, c.km) : runT(R, c.km, c.asc);
  }
  const ideal = c => {
    if (c.type === 'tri') return c.kmC <= 5 ? 8 : c.kmC <= 10 ? 12 : c.kmC <= 22 ? 18 : 26;
    if (c.type === 'velo') return c.km <= 60 ? 6 : c.km <= 110 ? 10 : 14;
    if (c.type === 'nage') return c.km <= 1 ? 6 : c.km <= 2 ? 8 : 12;
    const e = c.km + (c.asc || 0) / 100; return e <= 6 ? 5 : e <= 13 ? 8 : e <= 26 ? 12 : e <= 48 ? 16 : 22;
  };

  /* ---------- récupération active ---------- */
  const EX = {
    etir: { n: 'Étirements', m: 20, x: [['Mollets contre un mur', '2 × 30 s par jambe', 'Jambe arrière tendue, talon au sol.'], ['Quadriceps debout', '2 × 30 s par jambe', 'Talon vers la fesse, genoux serrés, bassin droit.'], ['Ischio-jambiers, jambe posée', '2 × 30 s par jambe', 'Dos plat, penche-toi depuis les hanches.'], ['Fessiers, cheville sur le genou', '2 × 30 s par côté', 'Allongé, ramène la cuisse vers toi.'], ['Fléchisseurs de hanche en fente', '2 × 30 s par côté', 'Genou arrière au sol, pousse le bassin vers l’avant.'], ['Posture de l’enfant', '1 min', 'Respire lentement, relâche le dos.']], t: 'Étire sans douleur, en soufflant. Arrête-toi à une tension légère.' },
    mob: { n: 'Mobilité et stretching', m: 20, x: [['Cercles de hanches et de chevilles', '10 par sens', 'Amplitude progressive.'], ['Chat-vache', '10 répétitions', 'À quatre pattes, arrondis puis creuse le dos.'], ['Fente avec rotation du buste', '6 par côté', 'Main au sol, l’autre vers le plafond.'], ['Balancements de jambe', '10 par jambe', 'D’avant en arrière, puis sur le côté.'], ['Chien tête en bas, talons alternés', '1 min', 'Plie un genou puis l’autre.'], ['Ouverture d’épaules au sol', '8 par côté', 'Allongé sur le côté, ouvre le bras derrière toi.']], t: 'Enchaîne deux fois, sans à-coups. Tu dois finir plus souple, pas fatigué.' },
    yoga: { n: 'Stretching doux et respiration', m: 25, x: [['Respiration ventrale', '3 min', 'Inspire 4 s, souffle 6 s.'], ['Torsion allongée', '1 min par côté', 'Épaules au sol.'], ['Papillon assis', '1 min 30', 'Plantes de pieds jointes, dos long.'], ['Pigeon allongé', '1 min par côté', 'Version au sol si tes hanches sont raides.'], ['Sphinx', '1 min', 'Sur les avant-bras, sans pincer le bas du dos.'], ['Jambes contre le mur', '5 min', 'Relâche complètement les jambes.']], t: 'Séance calme, idéale le lendemain de la sortie longue.' },
    renfoA: { n: 'Renforcement jambes et gainage', m: 30, x: [['Squats', '3 × 12', 'Talons au sol, genoux dans l’axe des pieds.'], ['Fentes arrière', '3 × 8 par jambe', 'Buste droit, descends lentement.'], ['Montées sur pointes', '3 × 15', 'Sur une marche, descente en 3 s.'], ['Pont fessier', '3 × 12', 'Serre les fessiers en haut, 2 s.'], ['Planche', '3 × 30 s', 'Corps aligné, ventre serré.']], t: '45 s de repos entre les séries. Garde 2 ou 3 répétitions en réserve.' },
    renfoB: { n: 'Renforcement haut du corps et tronc', m: 30, x: [['Pompes, sur les genoux si besoin', '3 × 8', 'Corps gainé, coudes à 45°.'], ['Nageur au sol', '3 × 10', 'Sur le ventre, lève bras et jambe opposés.'], ['Planche latérale', '3 × 20 s par côté', 'Bassin haut.'], ['Rowing avec élastique ou bouteilles', '3 × 12', 'Tire les coudes vers l’arrière.'], ['Bird dog', '3 × 8 par côté', 'À quatre pattes, bras et jambe opposés, sans bouger le bassin.']], t: '45 s de repos entre les séries. Le geste propre passe avant le nombre.' },
    renfoC: { n: 'Renforcement équilibre et stabilité', m: 25, x: [['Équilibre sur une jambe', '3 × 40 s par jambe', 'Ferme les yeux si c’est facile.'], ['Montées sur marche', '3 × 10 par jambe', 'Pousse avec le talon.'], ['Pont fessier sur une jambe', '3 × 8 par jambe', 'Bassin horizontal.'], ['Chaise contre un mur', '3 × 30 s', 'Cuisses presque à l’horizontale.'], ['Dead bug', '3 × 8 par côté', 'Bas du dos collé au sol.']], t: 'Excellente prévention des blessures. Arrête tout exercice douloureux.' },
    veille: { n: 'Mobilité légère', m: 10, x: [['Cercles de hanches et de chevilles', '10 par sens', 'Tout en douceur.'], ['Balancements de jambe', '10 par jambe', 'Petite amplitude.'], ['Respiration ventrale', '3 min', 'Inspire 4 s, souffle 6 s.']], t: 'Juste de quoi te sentir délié. Prépare tes affaires et couche-toi tôt.' },
  };

  /* ---------- séances ---------- */
  function maker(c, p, R, Z) {
    const M = C().hrMax(p), z = (a, b) => `${Math.round(M * a)} à ${Math.round(M * b)} bpm`, q = [.7, .85, 1, 1.15][R.k];
    const pace = f => { const s = Math.round(R.t10 / 10 * f / 5) * 5; return `${Math.floor(s / 60)}:${p2(s % 60)} /km`; };
    const sw = f => { const s = Math.round(R.s100 * f); return `${Math.floor(s / 60)}:${p2(s % 60)} /100 m`; };
    const n = (x, u, a = 2) => Math.max(a, Math.round(x * q * (.8 + .4 * u)));
    const S = (sp, n, m, st, o = {}) => ({ sp, n, m: r5(m), st, ...o });
    const easyV = 10000 / R.t10 / 1.3, kmRun = m => Math.round(m * 60 * easyV / 1000), kmBike = m => Math.round(m / 60 * R.vb * .92 / 5) * 5;
    const pr = estimate(c, R), goal = c.but ? Math.max(c.but, pr * .95) : pr, run = c.type === 'route' || c.type === 'trail';
    const rp = f => { const s = Math.round(goal / c.km); return c.type === 'route' ? `${Math.floor(s / 60)}:${p2(s % 60)} /km` : f; };
    const hilly = (c.asc || 0) / Math.max(1, c.type === 'tri' ? c.kmV : c.km) > 10;
    // Dénivelé : ce que la course demande, ce que ton secteur permet, et où aller chercher le reste
    const climb = Z ? Z.spots.filter(s => s.km <= 8 && s.dz >= 15).sort((a, b) => b.dz - a.dz)[0] : null, best = Z ? Z.spots.filter(s => s.km <= Math.max(1, Z.km)) [0] : null;
    const relief = (sp, v, km, out) => { // out : { go: sortie en relief, f: montée en charge progressive, ph }
      const want = r5((c.asc || 0) / Math.max(.5, (sp === 'bike' && c.type === 'tri' ? bikeT(R, c.kmV, c.asc) : goal) / 3600) * v / 60); if (want < 30) return {};
      const tgt = r5(Math.min(want, v / 60 * (sp === 'bike' ? 900 : 500)) * out.f);
      if (!Z) return { up: tgt, st: [['Dénivelé', `Cherche environ ${tgt} m de montée${sp === 'run' ? ' et marche dans les pentes raides' : ''}. Indique ton lieu dans l’onglet Plan pour trouver un parcours.`]] };
      const home = r5(Z.dpk * km); if (home >= tgt * .8) return { up: tgt, st: [['Dénivelé', `${tgt} m de montée, faisables autour de chez toi.`]] };
      if (out.go && best && best.dz >= 20) return { up: tgt, away: 1, st: [['Sortie en relief', `Vise ${tgt} m de montée du côté de ${best.n}, à ${Math.round(best.km)} km à vol d’oiseau (côte de ${best.dz} m). Touche « Trouver un parcours » pour la boucle à suivre.`]] };
      const miss = out.rest ? 0 : r5(Math.min((tgt - home) * .5, [60, 100, 150, 200][R.k])); return { up: home, st: [['Dénivelé', `Reste près de chez toi : environ ${home} m de montée.`], ...(miss >= 40 && sp === 'run' ? [['Pour compenser', `Ajoute environ ${miss} m, en fin de séance et sans forcer : ${root.Lieu ? root.Lieu.equiv(miss, climb) : `${miss} m de côtes`}.`]] : [])] };
    };
    // Pente conseillée selon l'effort : courte et raide pour la puissance, longue et modérée pour l'endurance de force
    const where = g => { const L = Z && Z.cotes && Z.cotes.run || [], c = L.filter(x => x.k === g && x.km <= Math.max(8, Z.km)).sort((a, b) => a.km - b.km)[0]; return [...(c ? [['Où', `Côte à ${fr1(c.g)} % près de ${c.n}, à ${fr1(c.km)} km : ${c.dz} m de montée sur ${c.len} m. Touche « Choisir une côte » pour en comparer d’autres.`]] : where0)]; };
    const where0 = climb ? [['Où', `Côte près de ${climb.n}${climb.s ? `, ${climb.s}` : ''}, à ${String(climb.km).replace('.', ',')} km : ${climb.dz} m de montée sur ${climb.len} m. Si elle est trop courte, enchaîne deux montées par répétition.`]] : Z && Z.spots[0] ? [['Où', `Pas de vraie côte près de chez toi : utilise un pont, un escalier ou un tapis à 8 %, ou va vers ${Z.spots[0].n} (${Math.round(Z.spots[0].km)} km).`]] : [];
    const easy = `Allure ${pace(1.38)} à ${pace(1.24)}, ${z(.65, .76)}. Tu dois pouvoir parler.`;
    return {
      easy(sp, m) {
        if (sp === 'run') return S('run', 'Footing facile', m, [['Séance', `${r5(m)} min en aisance. ${easy}`], ['Pour finir', '4 lignes droites de 15 s, souples et rapides, retour en marchant.']], { km: kmRun(m), e: 4 });
        if (sp === 'bike') return S('bike', 'Vélo en endurance', m * 1.25, [['Séance', `${r5(m * 1.25)} min à allure facile, ${z(.62, .74)}, 85 à 95 tours par minute.`], ['Intérêt', 'Tu développes ton endurance sans l’impact de la course.']], { km: kmBike(m * 1.25), e: 4 });
        const d = Math.max(400, Math.round(m * 60 / (R.s100 * 1.25) * 100 / 200) * 200);
        return S('swim', 'Natation en endurance', m, [['Échauffement', '200 m souples, nages au choix.'], ['Séance', `Environ ${d} m au total, par blocs de 200 m à ${sw(1.14)}, 20 s de repos.`], ['Retour au calme', '100 m sur le dos.']], { km: d / 1000, e: 4 });
      },
      quality(sp, ph, u, i) {
        if (sp === 'run') {
          const w = ['Échauffement', '15 min de footing facile, puis 3 accélérations progressives.'], f = ['Retour au calme', '10 min très faciles.'];
          if (ph === 'aff') return S('run', 'Rappel de vitesse', 40, [w, ['Séance', `4 × 2 min à ${c.type === 'route' ? rp('') : pace(1.04)}, 2 min de trot entre chaque.`], f], { e: 6 });
          if (ph === 'base') {
            if (i % 2 || hilly) { const r = n(8, u, 5); return S('run', 'Côtes courtes', 25 + r * 2.5, [w, ['Séance', `${r} × 45 s en côte à effort soutenu, descente en trottinant.`], ['Pente conseillée', 'Environ 8 %, ou 5 % en allongeant un peu la montée.'], ...where(8), f], { e: 7, pente: 8 }); }
            const r = n(14, u, 8); return S('run', 'Fractionné 30/30', 25 + r, [w, ['Séance', `${r} × 30 s vite (${pace(.92)}), 30 s de trot.`], f], { e: 7 });
          }
          if (ph === 'dev') {
            if (i % 2) { const r = n(5, u, 3); return S('run', 'Fractionné long', 25 + r * 5.5, [w, ['Séance', `${r} × 3 min à ${pace(.97)}, 2 min 30 de trot.`], f], { e: 8 }); }
            const t = r5(8 * q * (.9 + .4 * u)); return S('run', 'Séance au seuil', 25 + 3 * (t + 3), [w, ['Séance', `3 × ${t} min à ${pace(1.05)}, ${z(.83, .89)}, 3 min de trot.`], f], { e: 7 });
          }
          if (c.type === 'trail') { const r = n(5, u, 3); return S('run', 'Côtes longues', 25 + r * 7, [w, ['Séance', `${r} × 3 min 30 en montée à l’effort de course, descente souple en travaillant le pied.`], ['Astuce', 'Alterne course et marche rapide dans les parties raides.'], ['Pente conseillée', 'Environ 5 %, jusqu’à 8 % pour un trail très raide.'], ...where(5), f], { e: 7, pente: 5 }); }
          if (c.type === 'route' && c.km > 12) { const t = c.km > 30 ? r5(15 * q * (.8 + .4 * u)) : r5(10 * q * (.9 + .4 * u)); return S('run', 'Allure course', 25 + 3 * (t + 3), [w, ['Séance', `3 × ${t} min à ton allure de course (${rp('')}), 3 min de trot.`], f], { e: 7 }); }
          const r = n(5, u, 3); return S('run', 'Allure course', 25 + r * 6.5, [w, ['Séance', `${r} × 4 min à ${c.type === 'route' ? `ton allure de course (${rp('')})` : pace(1.04)}, 2 min 30 de trot.`], f], { e: 8 });
        }
        if (sp === 'bike') {
          const w = ['Échauffement', '15 min faciles, avec 3 × 1 min en cadence rapide.'], f = ['Retour au calme', '10 min en moulinant.'];
          if (ph === 'aff') return S('bike', 'Rappel de rythme', 50, [w, ['Séance', '3 × 4 min à l’allure de course, 4 min faciles.'], f], { e: 6 });
          if (ph === 'base') { const r = n(4, u, 3); return S('bike', 'Force et cadence', 25 + r * 8, [w, ['Séance', `${r} × 5 min en légère montée ou gros braquet, 55 à 65 tours par minute, ${z(.75, .84)}. 3 min souples entre chaque.`], ['Attention', 'Si tes genoux sont sensibles, reste à 80 tours par minute.'], f], { e: 6, pente: 5 }); }
          const t = r5((ph === 'dev' ? 10 : 15) * q * (.9 + .3 * u)); return S('bike', ph === 'dev' ? 'Seuil à vélo' : hilly ? 'Montées à allure course' : 'Allure course à vélo', 25 + 3 * (t + 5), [w, ['Séance', `3 × ${t} min ${ph === 'dev' ? `soutenues, ${z(.83, .9)}` : `à l’effort de course${hilly ? ', en montée si possible' : ''}, ${z(.78, .87)}`}. 5 min faciles entre chaque.`], f], { e: 7 });
        }
        const w = ['Échauffement', '200 m souples, puis 4 × 50 m en éducatifs (rattrapé, poings fermés).'], f = ['Retour au calme', '100 m sur le dos.'], o = c.type === 'tri' || c.type === 'nage' && c.km >= 1.5;
        if (ph === 'aff') return S('swim', 'Nage : rappel de rythme', 30, [w, ['Séance', `6 × 50 m à ${sw(.97)}, 20 s de repos.`], f], { km: .8, e: 5 });
        if (ph === 'base') { const r = n(10, u, 6); return S('swim', 'Technique et vitesse', (500 + r * 50) / 100 * R.s100 * 1.35 / 60, [w, ['Séance', `${r} × 50 m à ${sw(.96)}, 20 s de repos. Concentre-toi sur l’allonge et la respiration.`], f], { km: (500 + r * 50) / 1000, e: 6 }); }
        const L = ph === 'dev' ? 100 : 200, r = n(ph === 'dev' ? 8 : 5, u, 3), d = 500 + r * L;
        return S('swim', ph === 'dev' ? 'Séries de 100 m' : 'Allure course dans l’eau', d / 100 * R.s100 * 1.3 / 60, [w, ['Séance', `${r} × ${L} m à ${sw(ph === 'dev' ? 1 : 1.04)}, ${L === 100 ? 20 : 30} s de repos.`], ...(o && ph === 'spe' ? [['Eau libre', 'Lève les yeux toutes les 8 à 10 respirations pour t’orienter. En eau libre, ne nage jamais seul.']] : []), f], { km: d / 1000, e: 7 });
      },
      long(sp, v, ph, brick, out) {
        if (sp === 'swim') { const d = Math.round(v / 100) * 100; return S('swim', 'Nage longue', d / 100 * R.s100 * 1.2 / 60, [['Échauffement', '200 m souples.'], ['Séance', `${d} m au total, par blocs de ${d >= 2000 ? 500 : 200} m à ${sw(1.1)}, 20 s de repos.`], ['Repère', 'Régularité avant vitesse : le dernier bloc doit être aussi rapide que le premier.']], { km: d / 1000, e: 5, L: 1 }); }
        const eat = v >= 75 ? [['Ravitaillement', `Bois régulièrement et prends ${v >= 150 ? '60' : '30 à 60'} g de glucides par heure après 45 min. Teste ce que tu mangeras le jour de la course.`]] : [];
        if (sp === 'bike') {
          const b = brick ? [['Enchaînement', `Pose le vélo et pars courir ${brick} min dans la foulée, à allure facile. Les jambes lourdes au début sont normales.`]] : [];
          const g = hilly ? relief('bike', v, kmBike(v), out) : {}; b.unshift(...(g.st || []));
          return S('bike', brick ? 'Vélo puis course' : 'Sortie longue à vélo', v + (brick || 0), [['Séance', `${r5(v)} min de vélo en endurance, ${z(.62, .76)}.${ph === 'spe' && !brick ? ' Place 2 × 20 min à l’allure de course au milieu.' : ''}`], ...b, ...eat], { km: kmBike(v), e: 5, L: 1, brick: !!brick, up: g.up, away: g.away });
        }
        const tr = c.type === 'trail', g = tr || c.type === 'route' && hilly ? relief('run', v, kmRun(v), out) : {};
        return S('run', tr ? 'Sortie longue en nature' : 'Sortie longue', v, [['Séance', `${r5(v)} min en endurance. ${easy}`], ...(g.st || []), ...(ph === 'spe' && c.type === 'route' && c.km > 12 && v >= 70 ? [['Au milieu', `2 × ${r5(v * .13)} min à ton allure de course (${rp('')}).`]] : []), ...eat], { km: kmRun(v), e: 5, L: 1, up: g.up, away: g.away });
      },
      rec(k) { const e = EX[k]; return { sp: 'rec', n: e.n, m: e.m, x: k }; }, run,
    };
  }

  // départ : plus longue séance habituelle (6 dernières semaines), sinon valeur du niveau ; minutes, ou mètres en natation
  function longStart(sp, acts, R, now) {
    const a = acts.filter(x => x.sport === sp && !x.route && !x.demo && x.start > now - 42 * DAYMS).map(x => sp === 'swim' ? x.dist || 0 : (x.moving || 0) / 60).sort((x, y) => y - x);
    const d = { run: [35, 50, 65, 80], bike: [60, 80, 105, 130], swim: [600, 1000, 1600, 2200] }[sp][R.k];
    return a.length >= 3 ? cl(a[1], d * .7, d * 2.2) : d;
  }
  function longPeak(sp, c, R, goal) {
    if (sp === 'swim') { const d = c.km * 1000; return cl(d < 1500 ? d * 1.6 : d < 3000 ? d * 1.25 : d * .85, 800, 4500); }
    if (sp === 'bike') { const t = (c.type === 'tri' ? bikeT(R, c.kmV, c.asc) : goal) / 60; return cl(t * (t < 120 ? 1.15 : .85), 75, 300); }
    if (c.type === 'trail') return cl(goal / 60 * (goal < 7200 ? 1.1 : .7), 65, 240);
    const km = c.type === 'tri' ? c.kmC : c.km, v = km <= 6 ? 60 : km <= 12 ? 85 : km <= 25 ? 120 : 165;
    return Math.min(v, 180);
  }

  // Les récupérations vont au lendemain des grosses séances, jamais un jour d'entraînement.
  function layout(c) {
    const D = [...new Set(c.jours)].sort((a, b) => a - b).slice(0, 3), L = D.includes(c.jourLong) ? c.jourLong : D.at(-1);
    const gap = (a, b) => Math.min((a - b + 7) % 7, (b - a + 7) % 7), rest = D.filter(d => d !== L).sort((a, b) => gap(b, L) - gap(a, L));
    const free = [0, 1, 2, 3, 4, 5, 6].filter(d => !D.includes(d)), r1 = free.includes((L + 1) % 7) ? (L + 1) % 7 : free[0];
    const r2 = free.filter(d => d !== r1).sort((a, b) => (gap(b, r1) >= 2) - (gap(a, r1) >= 2) || D.includes((b + 6) % 7) - D.includes((a + 6) % 7) || gap(b, r1) - gap(a, r1))[0];
    return { long: L, q: rest[0], e: rest[1], r1, r2 };
  }

  function build(c, p, acts, today = iso(new Date()), Z = null) {
    const now = at(today).getTime(), R = refs(p, acts, now), pred = estimate(c, R), goal = c.but || pred, mk = maker(c, p, R, Z), tri = c.type === 'tri', main = TYPES[c.type].sp;
    const raceMon = monday(c.date), avail = diff(monday(today), raceMon) / 7 + 1, N = Math.min(32, avail), start = add(raceMon, -(N - 1) * 7);
    const want = ideal(c), big = tri ? c.kmC > 10 : c.type === 'nage' ? c.km >= 5 : goal > 2.6 * 3600, tp = Math.min(N - 1, N < 5 ? 1 : big ? 2 : 1);
    const pre = Math.max(0, N - 1 - tp), nSpe = Math.round(pre * .3), nDev = Math.round(pre * .35), nBase = pre - nSpe - nDev;
    const lay = layout(c), mix = (tri ? [] : c.sports.filter(s => s !== main)), W = [], warn = [], cyc = R.k === 0 ? 3 : 4;
    const cur = {}, peak = {}, top = {}; for (const s of tri ? ['run', 'bike'] : [main]) { peak[s] = longPeak(s, c, R, goal); cur[s] = Math.min(longStart(s, acts, R, now), peak[s]); top[s] = 0; }
    let id = 0; const put = (w, d, s, day = add(w.d, d)) => { if (day >= today && day < (w.ph === 'apres' ? '9999' : c.date)) w.s.push({ id: 's' + id++, d: day, ...s }); };
    const renfo = ['renfoA', 'renfoC', 'renfoB'], soft = ['etir', 'mob', 'yoga'];
    for (let i = 0; i < N; i++) {
      const ph = i === N - 1 ? 'course' : i >= pre ? 'aff' : i < nBase ? 'base' : i < nBase + nDev ? 'dev' : 'spe';
      const w = { d: add(start, i * 7), ph, s: [] }, idx = ph === 'base' ? i / Math.max(1, nBase - 1) : ph === 'dev' ? (i - nBase) / Math.max(1, nDev - 1) : (i - nBase - nDev) / Math.max(1, nSpe - 1);
      w.light = i < pre && i > 0 && (i + 1) % cyc === 0 && i < pre - 1; W.push(w);
      if (ph === 'course') {
        const r = wd(c.date), D = [lay.q, lay.e, lay.long].filter(x => x != null && x <= r - 2).sort((a, b) => a - b).slice(0, 2), m2 = tri ? ['swim', 'run'] : [main, main];
        D.forEach((d, j) => put(w, d, j === 0 ? mk.quality(tri ? 'run' : main, 'aff', 0, 0) : mk.easy(tri ? 'swim' : main, 25)));
        if (r >= 1) put(w, r - 1, mk.rec('veille'));
        const o = [0, 1, 2, 3, 4, 5, 6].find(d => d < r - 1 && !D.includes(d)); if (o != null) put(w, o, mk.rec('mob'));
        w.s.push({ id: 's' + id++, d: c.date, sp: main === 'tri' ? 'swim' : main, race: 1, n: c.nom, m: Math.round(goal / 60), km: tri ? Math.round((c.km + c.kmV + c.kmC) * 10) / 10 : c.km, st: raceTips(c, goal, p) });
        w.s.sort((a, b) => a.d < b.d ? -1 : 1); continue;
      }
      const f = w.light ? .68 : ph === 'aff' ? (tp === 2 && i === pre ? .7 : .5) : 1;
      const Ls = tri ? (i % 2 ? 'run' : 'bike') : main, v = cur[Ls] * f;
      if (i < pre && !w.light) top[Ls] = Math.max(top[Ls], cur[Ls]);
      const brick = tri && Ls === 'bike' && (ph === 'spe' || ph === 'dev') && !w.light ? (ph === 'spe' ? 20 : 15) : 0;
      put(w, lay.long, mk.long(Ls, v, w.light ? 'base' : ph, brick, { go: !w.light && ph !== 'aff' && (ph === 'spe' || (tri ? i >> 1 : i) % 2 === 1), rest: w.light || ph === 'aff', f: Math.min(1, .5 + .55 * i / Math.max(1, pre - 1)) * (w.light || ph === 'aff' ? .7 : 1) }));
      const u = w.light ? 0 : Math.max(0, Math.min(1, idx || 0));
      if (tri) {
        if (lay.q != null) put(w, lay.q, w.light ? mk.easy(Ls === 'bike' ? 'run' : 'bike', 35) : mk.quality(Ls === 'bike' ? 'run' : 'bike', ph, u, i >> 1));
        if (lay.e != null) put(w, lay.e, w.light ? mk.easy('swim', 35) : mk.quality('swim', ph, u, i));
      } else {
        if (lay.q != null) put(w, lay.q, w.light ? mk.easy(main, 35) : mk.quality(main, ph, u, i));
        // 3e séance : un autre sport si tu en as choisi ; en phase spécifique, une semaine sur deux dans ton sport
        const x = mix.length && !(ph === 'spe' && i % 2) ? mix[i % mix.length] : main;
        if (lay.e != null) put(w, lay.e, mk.easy(x, cl(([35, 42, 50, 55][R.k]) * (ph === 'aff' ? .7 : w.light ? .8 : 1) * (1 + .2 * u), 25, 70)));
      }
      put(w, lay.r1, mk.rec(soft[i % 3]));
      put(w, lay.r2, mk.rec(ph === 'aff' ? 'mob' : renfo[i % 3]));
      w.s.sort((a, b) => a.d < b.d ? -1 : 1);
      if (!w.light && i < pre) cur[Ls] = Math.min(peak[Ls], cur[Ls] * (tri ? 1.14 : 1.09));
    }
    const a = { d: add(raceMon, 7), ph: 'apres', s: [] }; put(a, 1, mk.rec('yoga')); put(a, 3, mk.rec('etir')); put(a, 5, mk.easy(tri || main === 'run' ? (tri || mix.includes('swim') ? 'swim' : mix.includes('bike') ? 'bike' : 'run') : main, 30)); W.push(a);

    const left = diff(today, c.date), wk = Math.floor(left / 7);
    if (wk < want * .75) warn.push(`Préparation courte : il te reste ${wk < 1 ? 'moins d’une semaine' : `${wk} semaine${wk > 1 ? 's' : ''}`}, alors qu’il en faudrait plutôt ${want}. ${wk < want * .4 ? 'Choisis une distance plus courte si tu peux, ou vise simplement de finir.' : 'Vise de finir en bonne forme plutôt qu’un temps.'}`);
    const short = Object.keys(peak).filter(s => top[s] < peak[s] * .75); if (short.length && wk >= want * .75) warn.push('Ta sortie longue part de bas : le plan l’allonge prudemment et restera sous la durée idéale. Pars lentement le jour de la course.');
    if (c.but && c.but < pred * .92) warn.push(`Ton objectif est ambitieux : d’après tes repères, ${C2(pred)} serait plus réaliste aujourd’hui. Les allures d’entraînement restent calées sur ton niveau actuel.`);
    if (Z && (c.asc || 0) / (tri ? c.kmV : c.km) > Z.dpk * 1.3 && (c.type === 'trail' || (c.asc || 0) > 150)) { const a = W.flatMap(w => w.s).filter(s => s.away).length; warn.push(`Ta course monte plus que ton secteur (${Math.round(c.asc / (tri ? c.kmV : c.km))} m par km, contre ${Math.round(Z.dpk)} près de chez toi). ${a ? `Le plan regroupe le dénivelé sur ${a} sortie${a > 1 ? 's' : ''} en relief et compense le reste près de chez toi.` : 'Le plan compense avec des côtes répétées, des escaliers ou du tapis incliné. Élargis ton rayon pour ajouter des sorties en relief.'}`); }
    if (tri && c.kmC > 10 || c.type === 'route' && c.km > 30 || c.type === 'trail' && goal > 5 * 3600) warn.push('Trois entraînements par semaine permettent de finir cette distance, pas d’y viser un grand chrono.');
    if ((p.sante || []).includes('blessure')) warn.push('Blessure en cours : remplace toute séance douloureuse par du vélo souple ou de la nage, et demande l’avis d’un professionnel avant les séances rapides.');
    if ((p.sante || []).includes('coeur')) warn.push('Problème cardiaque signalé : montre ce plan à ton médecin avant de commencer, surtout les séances rapides.');
    return { v: 1, c, pred: Math.round(pred), cree: Date.now(), warn, w: W };
  }
  const C2 = s => { s = Math.round(s / 60); return s >= 60 ? `${Math.floor(s / 60)} h ${p2(s % 60)}` : `${s} min`; };
  function raceTips(c, goal, p) {
    const o = [['Avant', 'Petit-déjeuner connu, 3 h avant. Rien de nouveau : ni chaussures, ni nourriture.']], s = goal / c.km, pc = `${Math.floor(s / 60)}:${p2(Math.floor(s % 60))} /km`;
    if (c.type === 'route') o.push(['Allure', `Vise ${pc}. Pars 5 s par km plus lentement sur le premier quart, accélère à la fin si tu es bien.`]);
    else if (c.type === 'trail') o.push(['Allure', 'Gère à l’effort : marche dans les montées raides, garde des jambes pour les descentes.']);
    else if (c.type === 'velo') o.push(['Allure', 'Reste à l’abri dans un groupe et monte à ton rythme, jamais au-dessus du seuil en début de parcours.']);
    else if (c.type === 'nage') o.push(['Allure', 'Les 200 premiers mètres en retenue, puis installe ton rythme.']);
    else o.push(['Allure', 'Nage en aisance, garde de la réserve à vélo : la course à pied décide de ton résultat.']);
    if (goal > 4500) o.push(['Ravitaillement', 'Bois à chaque ravitaillement et prends 30 à 60 g de glucides par heure, dès la première heure.']);
    return o;
  }

  /* ---------- suivi : une activité importée coche la séance du même sport, à un jour près ---------- */
  function track(plan, acts) {
    const S = plan.w.flatMap(w => w.s).filter(s => s.sp !== 'rec'), used = new Set(), o = new Map(), A = acts.filter(a => !a.route && !a.demo).map(a => ({ a, d: iso(new Date(a.start)) }));
    for (const tol of [0, 1]) for (const s of S) {
      if (o.has(s.id) || s.ok === false) continue;
      const m = A.find(x => !used.has(x.a.id) && x.a.sport === s.sp && Math.abs(diff(s.d, x.d)) <= tol); if (m) { o.set(s.id, m.a); used.add(m.a.id); }
    }
    return o;
  }
  function ics(plan) {
    const e = s => String(s).replace(/[\;,]/g, '\\$&').replace(/\n/g, '\\n'), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Allure//FR', 'CALSCALE:GREGORIAN'], st = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
    const fold = l => { const o = []; let x = ''; for (const ch of l) { if (new TextEncoder().encode(x + ch).length > 73) { o.push(x); x = ' '; } x += ch; } return [...o, x].join('\r\n'); };
    for (const s of plan.w.flatMap(w => w.s)) L.push('BEGIN:VEVENT', `UID:${plan.cree}-${s.id}@allure`, `DTSTAMP:${st}`, `DTSTART;VALUE=DATE:${s.d.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${add(s.d, 1).replace(/-/g, '')}`, 'TRANSP:TRANSPARENT', `SUMMARY:${e(`${s.n}, ${C2(s.m * 60)}`)}`, `DESCRIPTION:${e((s.x && EX[s.x] ? EX[s.x].x.map(x => `${x[0]} : ${x[1]}`) : (s.st || []).map(x => `${x[0]} : ${x[1]}`)).join('\n'))}`, 'END:VEVENT');
    return [...L, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
  }
  root.Plan = { TYPES, PHASES, EX, build, track, ics, refs, estimate, iso, at, add, diff, wd, monday, layout, hm: C2 };
})(typeof self !== 'undefined' ? self : globalThis);

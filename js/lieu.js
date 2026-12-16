// Lieu d'entraînement : adresse, relief, recherche de côtes et de parcours à suivre.
// Adresses et altitudes : Géoplateforme IGN. Itinéraires : Valhalla (FOSSGIS / OpenStreetMap), secours IGN à pied.
(function (root) {
  const hav = (a, b) => root.Parse.hav(a, b), rad = Math.PI / 180, sleep = ms => new Promise(r => setTimeout(r, ms));
  const off = (p, b, m) => ({ la: p.la + m * Math.cos(b) / 111195, lo: p.lo + m * Math.sin(b) / (111195 * Math.cos(p.la * rad)) });
  const f5 = x => +x.toFixed(5), next = {};
  // Respecte les limites publiques : 1 requête/s chez FOSSGIS, 5/s chez l'IGN
  async function get(url, gap) {
    const h = new URL(url).host;
    for (let i = 0; ; i++) {
      const t = Math.max(Date.now(), next[h] || 0); next[h] = t + gap; await sleep(t - Date.now());
      const c = new AbortController(), k = setTimeout(() => c.abort(), 20000);
      try { const r = await fetch(url, { signal: c.signal }); if (r.ok) return await r.json(); if (r.status === 400 || r.status === 404) throw Object.assign(new Error('aucun résultat'), { stop: 1 }); throw new Error('HTTP ' + r.status); }
      catch (e) { if (e.stop || i >= 2) throw e; await sleep(1200 * (i + 1)); } finally { clearTimeout(k); }
    }
  }
  const GP = 'https://data.geopf.fr/';
  async function address(q) {
    const r = await get(`${GP}geocodage/search?q=${encodeURIComponent(q)}&limit=6`, 250);
    return (r.features || []).filter(f => f.geometry).map(f => ({ n: f.properties.label, c: f.properties.type === 'municipality' ? `${f.properties.postcode}, ${(f.properties.context || '').split(', ')[1] || ''}` : f.properties.context || '', la: f.geometry.coordinates[1], lo: f.geometry.coordinates[0] }));
  }
  async function reverse(p) {
    try { const f = (await get(`${GP}geocodage/reverse?lon=${f5(p.lo)}&lat=${f5(p.la)}&index=address&limit=1`, 250)).features[0].properties; return { city: f.city, street: f.street || f.name }; } catch (e) { /* aucune adresse à proximité : on prend la commune */ }
    try { const c = await get(`https://geo.api.gouv.fr/communes?lat=${f5(p.la)}&lon=${f5(p.lo)}&fields=nom&format=json`, 200); return c[0] ? { city: c[0].nom, street: '' } : null; } catch (e) { return null; }
  }
  async function heights(P, tick) {
    const jobs = []; let done = 0;
    for (let i = 0; i < P.length; i += 100) {
      const q = P.slice(i, i + 100);
      jobs.push(get(`${GP}altimetrie/1.0/calcul/alti/rest/elevation.json?lon=${q.map(p => f5(p.lo)).join('|')}&lat=${q.map(p => f5(p.la)).join('|')}&resource=ign_rge_alti_wld&delimiter=|&zonly=true`, 230).then(r => { if (tick) tick(++done / Math.ceil(P.length / 100)); return r.elevations.map(z => z > -500 ? z : null); }));
    }
    return (await Promise.all(jobs)).flat();
  }

  /* ---------- sites où la course est interdite : jamais proposés ni traversés ---------- */
  // Abbaretz, site du Bois Vert : promenade seule sur le sentier balisé (arsenic, terrains instables). Préfecture 2019, rappel DREAL mai 2026.
  const BANNED = [{ la: 47.5625, lo: -1.5442, r: 520 }];
  const banned = p => BANNED.some(b => hav(b, p) < b.r);
  const around = W => BANNED.filter(b => W.some(p => hav(b, p) < 60000)).map(b => [...Array(13)].map((_, i) => { const q = off(b, i % 12 * Math.PI / 6, b.r); return [f5(q.lo), f5(q.la)]; }));

  /* ---------- itinéraires ---------- */
  function poly6(s) { const o = []; let i = 0, la = 0, lo = 0; const n = () => { let r = 0, k = 0, b; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << k; k += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; }; while (i < s.length) { la += n(); lo += n(); o.push({ la: la / 1e6, lo: lo / 1e6 }); } return o; }
  let down = false;
  async function route(W, sp, hills) {
    if (!down || sp === 'bike') try {
      const opt = sp === 'bike' ? { bicycle: { bicycle_type: 'Road', use_hills: hills, use_roads: .35, avoid_bad_surfaces: .6 } } : { pedestrian: { use_hills: hills, walkway_factor: .85, alley_factor: 3, use_tracks: .8, max_hiking_difficulty: 3 } };
      const q = { locations: W.map((p, i) => ({ lat: f5(p.la), lon: f5(p.lo), type: i && i < W.length - 1 ? 'through' : 'break' })), costing: sp === 'bike' ? 'bicycle' : 'pedestrian', costing_options: opt, directions_type: 'none', units: 'kilometers' }, ex = around(W); if (ex.length) q.exclude_polygons = ex;
      const r = await get('https://valhalla1.openstreetmap.de/route?json=' + encodeURIComponent(JSON.stringify(q)), 1150);
      const p = r.trip.legs.flatMap(l => poly6(l.shape)); if (p.length > 3) { if (p.some(banned)) throw Object.assign(new Error('zone interdite'), { stop: 1, ban: 1 }); return p; }
    } catch (e) { if (sp === 'bike' || e.ban) throw e; if (!e.stop) down = true; }
    const x = p => `${f5(p.lo)},${f5(p.la)}`, r = await get(`${GP}navigation/itineraire?resource=bdtopo-osrm&profile=pedestrian&optimization=shortest&start=${x(W[0])}&end=${x(W.at(-1))}&intermediates=${W.slice(1, -1).map(x).join('|')}&geometryFormat=geojson&getSteps=false&distanceUnit=meter`, 230);
    const g = r.geometry.coordinates.map(c => ({ la: c[1], lo: c[0] })); if (g.some(banned)) throw new Error('zone interdite'); return g;
  }
  // Retire les petits allers-retours autour des points de passage
  function trim(P) {
    for (let i = 1; i < P.length - 1; i++) {
      let k = 0; while (i - k - 1 >= 0 && i + k + 1 < P.length && hav(P[i - k - 1], P[i + k + 1]) < 6) k++;
      if (k > 0) { P.splice(i - k + 1, 2 * k); i = Math.max(0, i - k); }
    }
    return P;
  }
  // Points réguliers, altitude, dénivelé cumulé (seuil 4 m pour ignorer le bruit)
  async function measure(P) {
    let d = 0; P.forEach((p, i) => { if (i) d += hav(P[i - 1], p); p.d = d; });
    const st = Math.max(30, d / 280), S = []; let k = 1;
    for (let x = 0; x < d; x += st) { while (k < P.length - 1 && P[k].d < x) k++; const a = P[k - 1], b = P[k], u = b.d > a.d ? (x - a.d) / (b.d - a.d) : 0; S.push({ la: a.la + (b.la - a.la) * u, lo: a.lo + (b.lo - a.lo) * u, d: x }); }
    S.push({ la: P.at(-1).la, lo: P.at(-1).lo, d });
    let z = await heights(S), l = null; z = z.map(v => v == null ? l : (l = v)); const f = z.find(v => v != null) ?? 0; z = z.map(v => v ?? f);
    z = z.map((v, i) => (v + z[Math.max(0, i - 1)] + z[Math.min(z.length - 1, i + 1)]) / 3);
    S.forEach((p, i) => { p.e = z[i]; });
    k = 0; for (const p of P) { while (k < S.length - 2 && S[k + 1].d < p.d) k++; const a = S[k], b = S[k + 1], u = b.d > a.d ? Math.min(1, Math.max(0, (p.d - a.d) / (b.d - a.d))) : 0; p.e = a.e + (b.e - a.e) * u; }
    let ref = z[0], up = 0; for (const v of z) { if (v - ref >= 4) { up += v - ref; ref = v; } else if (v < ref) ref = v; }
    return { pts: P, dist: d, asc: Math.round(up) };
  }
  // part du parcours faite deux fois : une belle boucle en a peu
  function twice(P) { const s = new Set(); let t = 0, n = 0; for (let i = 1; i < P.length; i++) { const a = f5(P[i - 1].la) + ',' + f5(P[i - 1].lo), b = f5(P[i].la) + ',' + f5(P[i].lo), k = a < b ? a + b : b + a, d = hav(P[i - 1], P[i]); n += d; if (s.has(k)) t += d; s.add(k); } return n ? 2 * t / n : 0; }

  const ring = (h, b, R) => { const c = off(h, b, R); return [h, ...[90, 180, 270].map(x => off(c, b + Math.PI + x * rad, R)), h]; };
  async function loop(h, b, m, sp, hills) {
    let R = m / (2 * Math.PI * 1.28), P = null, l = 0;
    for (let i = 0; i < 2; i++) { P = trim(await route(ring(h, b, R), sp, hills)); l = 0; for (let k = 1; k < P.length; k++) l += hav(P[k - 1], P[k]); if (Math.abs(l / m - 1) < .12) break; R *= Math.max(.5, Math.min(1.8, m / l)); }
    return P;
  }

  /* ---------- relief : repère les pentes autour du lieu ---------- */
  async function analyse(h, km, tick) {
    const r = Math.max(6, km) * 1000, N = 38, st = 2 * r / (N - 1), G = []; tick('Lecture du relief IGN', 0);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) G.push({ la: h.la + (y * st - r) / 111195, lo: h.lo + (x * st - r) / (111195 * Math.cos(h.la * rad)), x, y });
    const z = await heights(G, p => tick('Lecture du relief IGN', p * .45)); G.forEach((g, i) => { g.z = z[i]; });
    for (const g of G) { let m = 0; if (g.z != null) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = g.y + dy >= 0 && g.y + dy < N && g.x + dx >= 0 && g.x + dx < N ? G[(g.y + dy) * N + g.x + dx] : null; if (q && q.z != null) m = Math.max(m, Math.abs(q.z - g.z)); } g.r = m; g.k = hav(h, g); }
    const val = (dz, k) => dz * (1 - .35 * Math.min(1, k / r)), C = [], sep = Math.max(1500, r / 6);
    for (const g of G.filter(g => g.k <= r && g.r > 12 && !banned(g)).sort((a, b) => val(b.r, b.k) - val(a.r, a.k))) { if (C.length >= 6) break; if (C.every(c => hav(c, g) > sep)) C.push(g); }
    const near = G.filter(g => g.k <= 3500 && g.r > 8 && !banned(g)).sort((a, b) => b.r - a.r)[0]; if (near && C.every(c => hav(c, near) > 1200)) C.push(near); // la meilleure pente à portée de chez toi
    // Maille fine à moins de 7 km : une butte isolée passe entre les points de la grande grille (1 km d'écart pour un rayon de 20 km)
    if (st > 400) {
      const M = 41, u = 350, D = []; for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) D.push({ la: h.la + (y - 20) * u / 111195, lo: h.lo + (x - 20) * u / (111195 * Math.cos(h.la * rad)) });
      const dz = await heights(D, p => tick('Recherche des buttes proches', .45 + .1 * p)); D.forEach((g, i) => { g.z = dz[i]; });
      D.forEach((g, i) => { let m = 0; const x = i % M, y = (i - x) / M; if (g.z != null) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = x + a >= 0 && x + a < M && D[(y + b) * M + x + a]; if (q && q.z != null) m = Math.max(m, g.z - q.z); } g.r = m; g.k = hav(h, g); });
      let n = 0; for (const g of D.filter(g => g.r > 14 && !banned(g)).sort((a, b) => b.r - a.r)) { if (n >= 4) break; if (C.every(c => hav(c, g) > 1200)) { C.push({ ...g, fine: 1 }); n++; } }
    }
    const spots = [];
    for (let i = 0; i < C.length; i++) {
      tick('Recherche des meilleures côtes', .55 + .22 * i / C.length);
      const n = 13, s = C[i].fine ? 110 : 260, F = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) F.push({ la: C[i].la + (y - 6) * s / 111195, lo: C[i].lo + (x - 6) * s / (111195 * Math.cos(C[i].la * rad)) });
      const Z = await heights(F); F.forEach((p, j) => { p.z = Z[j]; }); const Q = [];
      for (const a of F) for (const b of F) { if (a.z == null || b.z == null || b.z - a.z < 12 || banned(a) || banned(b)) continue; const d = hav(a, b); if (d < (C[i].fine ? 120 : 250) || d > 1100) continue; const g = (b.z - a.z) / d; if (g > .03) Q.push({ a, b, d, dz: b.z - a.z, v: (b.z - a.z) * Math.min(1, g / .09) }); }
      Q.sort((a, b) => b.v - a.v); const A = Q[0]; if (!A) continue; const B = Q.find(q => hav(q.a, A.a) > 450 && hav(q.b, A.b) > 350 && q.v > A.v * .5);
      const xy = p => [f5(p.la), f5(p.lo)], X = []; // montées voisines plus raides ou plus douces, pour couvrir plusieurs pentes
      for (const t of [.12, .08, .05]) { const q = Q.filter(q => q.dz >= 12 && [A, B, ...X].every(o => !o || hav(q.a, o.a) > 250 || hav(q.b, o.b) > 250)).sort((x, y) => Math.abs(x.dz / x.d - t) - Math.abs(y.dz / y.d - t) || y.dz - x.dz)[0]; if (q) X.push(q); }
      spots.push({ m: X.map(q => [xy(q.a), xy(q.b)]), a: xy(A.a), b: xy(A.b), c: B ? xy(B.a) : null, e: B ? xy(B.b) : null, dz: Math.round(A.dz), len: Math.round(A.d / 10) * 10, km: Math.round(hav(h, A.a) / 100) / 10 });
    }
    const O = spots.filter((s, i) => spots.findIndex(t => hav({ la: t.a[0], lo: t.a[1] }, { la: s.a[0], lo: s.a[1] }) < 900) === i).sort((a, b) => val(b.dz, b.km * 1000) - val(a.dz, a.km * 1000)).slice(0, 6);
    for (const s of O) { const q = await reverse({ la: s.b[0], lo: s.b[1] }); s.n = q && q.city ? q.city : 'Secteur vallonné'; s.s = q && q.street || ''; }
    let dpk = null; const bear = dirs(h, G, 1600);
    for (let i = 0; i < 2; i++) { tick('Essai de boucles près de chez toi', .78 + .06 * i); try { const m = await measure(await loop(h, bear[i], 10000, 'run', .9)); dpk = Math.max(dpk || 0, m.asc / (m.dist / 1000)); } catch (e) { /* on garde l'autre essai */ } }
    if (dpk == null) { const L = G.filter(g => g.k < 3000).map(g => g.r); dpk = L.length ? L.reduce((s, x) => s + x, 0) / L.length / (st / 1000) * .55 : 10; }
    const q = h.n ? null : await reverse(h), res = { la: h.la, lo: h.lo, n: h.n || (q ? `${q.street ? q.street + ', ' : ''}${q.city}` : 'Ma position'), km, dpk: Math.round(dpk * 10) / 10, dir: bear.map(b => Math.round(b / rad)), spots: O, t: Date.now() };
    try { res.cotes = { run: await climbs(res, 'run', (t, p) => tick(t, .9 + .1 * p)) }; } catch (e) { /* mesuré plus tard, à la demande */ }
    return res;
  }
  // directions classées selon le relief traversé
  function dirs(h, G, R) { return [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const b = i * Math.PI / 4, c = off(h, b, R), L = G.filter(g => hav(c, g) < R * 1.3); return { b, v: L.length ? L.reduce((s, g) => s + g.r, 0) / L.length : 0 }; }).sort((a, b) => b.v - a.v).map(x => x.b); }

  const P = a => ({ la: a[0], lo: a[1] });

  /* ---------- côtes classées par pente, mesurée le long des chemins ---------- */
  const GRADES = [[3, 2.5, 4, '3 %'], [5, 4, 6.5, '5 %'], [8, 6.5, 9, '8 %'], [10, 9, 11.5, '10 %'], [12, 11.5, 30, '12 % et +']];
  const gradeOf = g => (GRADES.find(x => g >= x[1] && g < x[2]) || [0])[0];
  async function sampled(path) {
    let d = 0; path.forEach((p, i) => { if (i) d += hav(path[i - 1], p); p.d = d; }); const S = []; let k = 1, st = Math.max(20, d / 600);
    for (let x = 0; x <= d; x += st) { while (k < path.length - 1 && path[k].d < x) k++; const a = path[k - 1], b = path[k], u = b.d > a.d ? (x - a.d) / (b.d - a.d) : 0; S.push({ la: a.la + (b.la - a.la) * u, lo: a.lo + (b.lo - a.lo) * u, d: x }); }
    const z = await heights(S); if (z.some(v => v == null)) return [];
    return S.map((p, i) => ({ ...p, e: (z[Math.max(0, i - 1)] + z[i] + z[Math.min(z.length - 1, i + 1)]) / 3 }));
  }
  // Proximité avec la pente demandée : 1 si la moyenne tombe juste, 0,2 en bord de plage
  const near = (g, k, lo, hi) => k >= 12 && g >= k ? 1 : 1 - .8 * Math.min(1, Math.abs(g - k) / (g < k ? k - lo : hi - k));
  // Meilleure montée régulière d'une trace pour une plage de pente donnée
  function steady(S, lo, hi, k) {
    let best = null;
    for (let i = 0; i < S.length - 3; i++) {
      let top = S[i].e;
      for (let j = i + 1; j < S.length; j++) {
        const L = S[j].d - S[i].d; if (L > 2000 || top - S[j].e > 2) break; top = Math.max(top, S[j].e); if (L < 80) continue;
        const dz = S[j].e - S[i].e, g = dz / L * 100; if (g < lo || g >= hi || dz < 6) continue; const w = dz * near(g, k, lo, hi); if (best && w <= best.w) continue;
        let ok = 0, n = 0, mx = 0; for (let a = i, b = i; b <= j; b++) { while (S[b].d - S[a].d > 62) a++; if (S[b].d - S[a].d < 38) continue; const q = (S[b].e - S[a].e) / (S[b].d - S[a].d) * 100; n++; if (q >= lo - 2.5 && q <= hi + 3) ok++; mx = Math.max(mx, q); }
        if (n && ok / n >= .7) best = { w, dz, g, len: L, max: Math.max(mx, g), P: S.slice(i, j + 1) };
      }
    }
    return best;
  }
  async function climbs(z, sp, tick) {
    const out = [], h = { la: z.la, lo: z.lo }; let fails = 0;
    for (let i = 0; i < z.spots.length; i++) {
      tick('Mesure des pentes sur les chemins', i / z.spots.length); const s = z.spots[i], W = [s.a, s.b, ...(s.c ? [s.c, s.e] : []), ...(s.m || []).flat(), s.a].map(P);
      try {
        const S = await sampled(await route(W, sp, 1)), B = S.slice().reverse().map(p => ({ ...p, d: S.at(-1).d - p.d }));
        for (const [k, lo, hi] of GRADES) for (const c of [steady(S, lo, hi, k), steady(B, lo, hi, k)]) if (c && !c.P.some(banned)) out.push({ k, n: s.n, s: s.s, km: Math.round(hav(h, c.P[0]) / 100) / 10, dz: Math.round(c.dz), len: Math.round(c.len / 10) * 10, g: Math.round(c.g * 10) / 10, max: Math.round(c.max), p: c.P.map(p => [f5(p.la), f5(p.lo), Math.round(p.e * 10) / 10]) });
      } catch (e) { fails++; }
    }
    if (z.spots.length && fails === z.spots.length) throw new Error('itinéraires indisponibles');
    const R = [], far = Math.max(8, z.km), v = c => c.dz * (1 - .4 * Math.min(1, c.km / far));
    for (const [k, lo, hi] of GRADES) R.push(...out.filter(c => c.k === k).sort((a, b) => v(b) * near(b.g, k, lo, hi) - v(a) * near(a.g, k, lo, hi)).filter((c, i, A) => A.findIndex(q => hav(P(q.p[0]), P(c.p[0])) < 200 || hav(P(q.p.at(-1)), P(c.p.at(-1))) < 120) === i).slice(0, 5));
    return R;
  }
  // Transforme une côte en parcours de montées répétées ; max : longueur utile par montée
  function repeats(c, laps, max) {
    let U = c.p.map(p => ({ la: p[0], lo: p[1], e: p[2], d: 0 })); U.forEach((p, i) => { if (i) p.d = U[i - 1].d + hav(U[i - 1], p); });
    if (max && U.at(-1).d > max * 1.3) { // séance courte : le tronçon dont la pente colle le mieux à la moyenne
      let b = null; for (let i = 0; i < U.length; i++) { const j = U.findIndex(p => p.d - U[i].d >= max * .97); if (j < 0) break; const x = Math.abs((U[j].e - U[i].e) / (U[j].d - U[i].d) * 100 - c.g); if (!b || x < b.x) b = { x, i, j }; }
      if (b) { const o = U[b.i].d; U = U.slice(b.i, b.j + 1).map(p => ({ ...p, d: p.d - o })); }
    } const L = U.at(-1).d, pts = [...U, ...U.slice(0, -1).reverse().map(p => ({ ...p, d: 2 * L - p.d }))], asc = Math.round(U.at(-1).e - U[0].e);
    return { k: 'spot', rep: 1, hill: 1, n: c.n, s: c.s, far: c.km, g: Math.round((U.at(-1).e - U[0].e) / L * 1000) / 10, max: c.max, up1: Math.round(L), pts, dist: 2 * L, asc, laps, T: 2 * L * laps, U: asc * laps };
  }

  // Cherche des parcours : boucles depuis chez toi, boucle par les côtes proches, secteurs vallonnés en voiture
  async function search(z, o, tick) {
    const m = o.km * 1000, sp = o.sp, want = o.up || 0, out = [], h = { la: z.la, lo: z.lo }, hilly = want / o.km > 8, B = z.dir.map(d => d * rad), errs = [];
    const jobs = [], J = (t, f) => jobs.push([t, f]), reach = z.spots.filter(s => s.km * 1000 < m / (sp === 'bike' ? 2.7 : 2.9)).sort((a, b) => b.dz - a.dz);
    const B3 = [B[0], B.find(b => Math.abs(Math.sin((b - B[0]) / 2)) > .6) ?? B[1], hilly ? B[2] : B[7]];
    B3.slice(0, hilly ? 2 : 3).forEach((b, i) => J('Boucles depuis chez toi', async () => ({ k: 'home', n: `Boucle ${['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'][Math.round(b / (Math.PI / 4)) % 8]}`, ...(await measure(await loop(h, b, m, sp, hilly ? 1 : .4))) })));
    if (hilly && reach.length) J('Boucle par les côtes proches', async () => { const S = reach.slice(0, 2).sort((a, b) => Math.atan2(a.a[1] - h.lo, a.a[0] - h.la) - Math.atan2(b.a[1] - h.lo, b.a[0] - h.la)), W = [h, ...S.flatMap(s => [P(s.a), P(s.b)]), h]; const x = await measure(await route(W, sp, 1)); return { k: 'home', n: `Par ${S.map(s => s.n).filter((n, i, a) => a.indexOf(n) === i).join(' et ')}`, ...x }; });
    if (hilly) for (const s of z.spots.filter(s => s.km <= Math.max(1, z.km)).slice(0, 3)) J('Secteurs vallonnés', async () => {
      const W = [P(s.a), P(s.b), ...(s.c ? [P(s.c), P(s.e)] : []), P(s.a)], x = await measure(await route(W, sp, 1));
      if (x.asc / x.dist * m < want * .85) { // pas assez raide : montées répétées sur la meilleure côte
        const y = await measure(await route([P(s.a), P(s.b), P(s.a)], sp, 1)); if (y.asc > 15 && y.asc / y.dist > x.asc / x.dist * 1.1) { const l = Math.max(2, Math.min(15, Math.round(Math.min(m / y.dist, want / y.asc)))); return { k: 'spot', rep: 1, n: s.n, s: s.s, far: s.km, dz: s.dz, len: s.len, ...y, laps: l }; }
      }
      const l = Math.max(1, Math.min(12, Math.round(Math.min(m / x.dist, want / Math.max(10, x.asc) * 1.1)) || 1)); return { k: 'spot', n: s.n, s: s.s, far: s.km, dz: s.dz, len: s.len, ...x, laps: l };
    });
    for (let i = 0; i < jobs.length; i++) { tick(jobs[i][0], i / jobs.length); try { const r = await jobs[i][1](); r.laps = r.laps || 1; r.T = r.dist * r.laps; r.U = r.asc * r.laps; r.tw = r.k === 'home' ? twice(r.pts) : 0; if (r.T > m * (r.rep ? .25 : .45) && r.T < m * 1.7) out.push(r); } catch (e) { errs.push(e); } }
    if (!out.length && errs.length) throw errs[0];
    const sc = r => Math.abs(r.T / m - 1) * 1.2 + (want > 30 ? Math.min(1.5, Math.max(0, 1 - r.U / want) * 1.3 + Math.max(0, r.U / want - 1.35) * .5) : r.U / o.km / 60000) + r.tw * .6 + (r.k === 'spot' ? .08 : 0);
    out.forEach(r => { r.sc = sc(r); }); out.sort((a, b) => a.sc - b.sc);
    return out.filter((r, i) => !out.slice(0, i).some(q => q.k === r.k && Math.abs(q.T - r.T) < 150 && Math.abs(q.U - r.U) < 8)).slice(0, 5);
  }
  // Répète la boucle pour la trace à suivre
  const full = r => { const o = []; for (let i = 0; i < r.laps; i++) for (const p of i ? r.pts.slice(1) : r.pts) o.push({ ...p, d: p.d + i * r.dist }); return o; };
  // Équivalents quand il manque du dénivelé
  const equiv = (m, s) => `${s ? `${Math.max(1, Math.round(m / s.dz))} montées de la côte de ${s.n} (${s.dz} m), ` : ''}${Math.round(m / 3 / 5) * 5} étages d’escalier ou ${Math.max(5, Math.round(m / 9.3 / 5) * 5)} min de marche rapide sur tapis à 8 %`;
  const flat = d => d < 8 ? 'terrain plat' : d < 15 ? 'terrain peu vallonné' : d < 25 ? 'terrain vallonné' : 'terrain très vallonné';

  // Sites connus des traileurs, affichés s'ils sont dans ton rayon (position : commune)
  const KNOWN = [
    { la: 47.5615, lo: -1.5436, n: 'Terril d’Abbaretz, en marchant', t: '121 m d’altitude et 209 marches jusqu’au sommet. Promenade seulement, sur le sentier balisé : course et VTT y sont interdits (arsenic dans les sols, terrains instables). L’app ne le propose donc pas pour tes séances.', u: 'https://www.loire-atlantique.gouv.fr/Publications/Communiques-de-Presse/L-Etat-prend-des-mesures-de-securite-pour-restreindre-l-acces-au-site-du-Bois-vert-a-Abbaretz' },
    { la: 48.696, lo: 2.164, n: 'Station de trail de Bures-sur-Yvette', t: 'Parcours balisés depuis le stade Louis Chabrat, dont un de 32 km avec plus de 550 m de dénivelé. Marches en bois pour les répétitions.', u: 'https://www.onpiste.com/en/explorer/routes/meridon-chevreuse-1636' },
    { la: 48.366, lo: 2.505, n: 'Circuit des 25 bosses, Trois Pignons', t: 'Environ 16 km et 800 m de dénivelé dans les rochers de Fontainebleau. Très technique : compte bien plus de temps que d’habitude.', u: 'https://www.ffrandonnee.fr/s-informer/actualites/seine-et-marne-un-parcours-sportif-les-trois-pignons-a-fontainebleau' },
    { la: 47.608, lo: -1.745, n: 'Circuit de la Fée Carabosse, vallée du Don', t: 'Départ à la chapelle des Lieux Saints. 17 km et environ 290 m de dénivelé.', u: 'https://www.visugpx.com/topos/ABMsIcIOUF' },
    { la: 47.645, lo: -1.820, n: 'Guémené-Penfao, la vallée du Don', t: 'Grande boucle de 26 km et environ 580 m de dénivelé, sur les crêtes rocheuses.', u: 'https://www.visugpx.com/topos/H4fOom6CpN' },
    { la: 47.316, lo: -1.406, n: 'Sentier des Coteaux et des Coulées, Mauves-sur-Loire', t: '11 km et environ 250 m de dénivelé entre la Loire et les vallons, à faire deux fois pour une sortie longue.', u: 'https://admin-rando.loire-atlantique.fr/api/fr/treks/10250/sentier-des-coteaux-et-des-coulees.pdf' }];
  const known = z => KNOWN.map(k => ({ ...k, km: Math.round(hav(z, k) / 1000) })).filter(k => k.km <= Math.max(z.km, 10) * 1.3).sort((a, b) => a.km - b.km);
  root.Lieu = { address, reverse, analyse, search, full, equiv, flat, known, trim, poly6, measure, banned, climbs, repeats, steady, GRADES, gradeOf };
})(typeof self !== 'undefined' ? self : globalThis);

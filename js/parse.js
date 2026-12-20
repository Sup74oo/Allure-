// Lecture des fichiers d'activité : FIT (Garmin), GPX, TCX, ZIP et export « Santé » d'Apple.
// Chaque activité lue : {sport,name,start,elapsed,moving,dist,asc,hrAvg,hrMax,cal,pwAvg,cadAvg,pool,src,laps,pts}
// pts : [{la,lo,e,t,h,c,w,d}] ; t en ms, d en mètres.
(function (root) {
  const R = 6371008.8, rad = Math.PI / 180;
  function hav(a, b) {
    const x = Math.sin((b.la - a.la) * rad / 2), y = Math.sin((b.lo - a.lo) * rad / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(x * x + Math.cos(a.la * rad) * Math.cos(b.la * rad) * y * y)));
  }
  const num = v => { if (v == null || v === '') return null; const n = +v; return isFinite(n) ? n : null; };
  const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;

  function sportFrom(s) {
    s = (s || '').toLowerCase();
    if (/swim|natation|nage|piscine/.test(s)) return 'swim';
    if (/cycl|bik|ride|v[ée]lo|vtt|cyclisme/.test(s)) return 'bike';
    if (/run|course|jog|trail/.test(s)) return 'run';
    if (/walk|hik|march|randon|ski|row|yoga|strength|muscu|paddl|kayak|golf|tennis|foot|soccer|elliptic|transition/.test(s)) return 'other';
    return null;
  }

  // Dénivelé positif : altitude lissée, puis seuil de 3 m pour ignorer le bruit du GPS.
  function ascent(pts) {
    const e = pts.filter(p => p.e != null).map(p => p.e);
    if (e.length < 5) return null;
    const s = e.map((_, i) => mean(e.slice(Math.max(0, i - 3), i + 4)));
    let ref = s[0], up = 0;
    for (const v of s) { if (v - ref >= 3) { up += v - ref; ref = v; } else if (v < ref) ref = v; }
    return Math.round(up);
  }

  // Complète ce que le fichier ne donne pas.
  function finish(a) {
    const p = a.pts = (a.pts || []).filter(x => x.la != null || x.d != null || x.h != null);
    const hasD = p.some(x => x.d != null);
    let d = 0, last = null;
    for (const x of p) {
      if (hasD) { if (x.d == null) x.d = d; else if (x.d < d) x.d = d; d = x.d; }
      else { if (x.la != null) { if (last && !x.brk) d += hav(last, x); last = x; } x.d = d; }
    }
    const timed = p.filter(x => x.t != null);
    if (a.start == null && timed.length) a.start = timed[0].t;
    if (a.dist == null || a.dist === 0) a.dist = d || a.dist || null;
    if (a.elapsed == null && timed.length > 1) a.elapsed = (timed.at(-1).t - timed[0].t) / 1000;
    if (a.moving == null && timed.length > 1) {
      let m = 0;
      for (let i = 1; i < timed.length; i++) {
        const dt = (timed[i].t - timed[i - 1].t) / 1000, dd = timed[i].d - timed[i - 1].d;
        if (dt > 0 && dt < 120 && dd / dt > 0.3) m += dt;
      }
      a.moving = m || a.elapsed;
    }
    if (a.moving == null) a.moving = a.elapsed;
    if (a.asc == null) a.asc = ascent(p);
    const h = p.map(x => x.h).filter(x => x > 30);
    if (a.hrAvg == null && h.length) a.hrAvg = Math.round(mean(h));
    if (a.hrMax == null && h.length) a.hrMax = h.reduce((m, x) => Math.max(m, x), 0);
    const w = p.map(x => x.w).filter(x => x != null);
    if (a.pwAvg == null && w.length) a.pwAvg = Math.round(mean(w)) || null;
    if (!a.sport) {
      const v = a.moving ? a.dist / a.moving : 0;
      a.sport = !v ? 'run' : v > 4.9 ? 'bike' : 'run'; a.guessed = true;
    }
    a.laps = a.laps || [];
    return a;
  }

  /* ---------- FIT ---------- */
  const T = { 0: [1, 'u', 0xFF], 1: [1, 'i', 0x7F], 2: [1, 'u', 0xFF], 3: [2, 'i', 0x7FFF], 4: [2, 'u', 0xFFFF], 5: [4, 'i', 0x7FFFFFFF], 6: [4, 'u', 0xFFFFFFFF], 7: [1, 's'], 8: [4, 'f'], 9: [8, 'f'], 10: [1, 'u', 0], 11: [2, 'u', 0], 12: [4, 'u', 0], 13: [1, 'u', 0xFF] };
  const EPOCH = 631065600000;
  function fit(buf) {
    const v = new DataView(buf), u8 = new Uint8Array(buf);
    const msgs = { session: [], lap: [], record: [], sport: [] }, want = { 18: 'session', 19: 'lap', 20: 'record', 12: 'sport' };
    let base = 0, ok = false;
    while (base + 12 <= u8.length) {
      const hs = u8[base];
      if (hs < 12 || String.fromCharCode(...u8.slice(base + 8, base + 12)) !== '.FIT') break;
      ok = true;
      let o = base + hs; const end = Math.min(u8.length, o + v.getUint32(base + 4, true));
      const defs = {}; let ts = null;
      try {
        while (o < end) {
          const b = u8[o++]; let local, off = null;
          if (b & 0x80) { local = (b >> 5) & 3; off = b & 31; }
          else if (b & 0x40) {
            local = b & 15; const le = u8[o + 1] === 0, g = v.getUint16(o + 2, le), n = u8[o + 4]; o += 5;
            const f = []; for (let i = 0; i < n; i++, o += 3) f.push([u8[o], u8[o + 1], u8[o + 2] & 31]);
            let dev = 0; if (b & 0x20) { const k = u8[o++]; for (let i = 0; i < k; i++, o += 3) dev += u8[o + 1]; }
            defs[local] = { g, le, f, dev }; continue;
          } else local = b & 15;
          const D = defs[local]; if (!D) throw new Error('FIT');
          const name = want[D.g], m = {};
          for (const [id, size, bt] of D.f) {
            if (name || id === 253) {
              const t = T[bt] || T[13];
              if (t[1] === 's') { let s = u8.subarray(o, o + size), z = s.indexOf(0); if (z >= 0) s = s.subarray(0, z); m[id] = new TextDecoder().decode(s); }
              else if (size >= t[0]) {
                let x;
                if (t[1] === 'f') x = t[0] === 4 ? v.getFloat32(o, D.le) : v.getFloat64(o, D.le);
                else x = t[0] === 1 ? (t[1] === 'u' ? u8[o] : v.getInt8(o)) : t[0] === 2 ? (t[1] === 'u' ? v.getUint16(o, D.le) : v.getInt16(o, D.le)) : (t[1] === 'u' ? v.getUint32(o, D.le) : v.getInt32(o, D.le));
                if (x !== t[2] && !Number.isNaN(x)) m[id] = x;
              }
            }
            o += size;
          }
          o += D.dev;
          if (m[253] != null) ts = m[253];
          else if (off != null && ts != null) { ts = ts + ((off - (ts & 31)) & 31); m[253] = ts; }
          if (name) msgs[name].push(m);
        }
      } catch (e) { if (!msgs.record.length && !msgs.session.length) throw new Error('Fichier FIT illisible'); }
      base = end + 2;
    }
    if (!ok) throw new Error('Ce n’est pas un fichier FIT valide');
    const ms = x => x == null ? null : x * 1000 + EPOCH, semi = 180 / 2147483648;
    const pts = msgs.record.map(r => {
      const g = r[0] != null && r[1] != null, alt = r[78] ?? r[2];
      return { la: g ? r[0] * semi : null, lo: g ? r[1] * semi : null, e: alt != null ? alt / 5 - 500 : null, t: ms(r[253]), h: r[3] ?? null, c: r[4] ?? null, w: r[7] ?? null, d: r[5] != null ? r[5] / 100 : null };
    });
    let ss = msgs.session;
    if (!ss.length) { if (!pts.length) throw new Error('Ce fichier FIT ne contient pas d’activité'); ss = [{}]; }
    const names = { 1: 'run', 2: 'bike', 5: 'swim', 21: 'bike' };
    return ss.map((s, i) => {
      const t0 = ms(s[2]), t1 = t0 != null && s[7] ? t0 + s[7] * 1 + 2000 : null, multi = ss.length > 1;
      const inS = x => !multi || (x >= t0 - 1000 && x <= t1);
      const P = pts.filter(p => inS(p.t)).map(p => ({ ...p }));
      if (multi) { const z = P.find(p => p.d != null); if (z) { const k = z.d; P.forEach(p => { if (p.d != null) p.d -= k; }); } }
      const sp = s[5] ?? msgs.sport[0]?.[0];
      const cadK = sp === 1 ? 2 : 1;
      P.forEach(p => { if (p.c != null) p.c *= cadK; });
      return finish({
        sport: sp == null ? null : names[sp] || 'other', sub: s[6], name: msgs.sport.length === 1 && !multi ? msgs.sport[0][3] : null, start: t0,
        elapsed: s[7] != null ? s[7] / 1000 : null, moving: s[8] != null ? s[8] / 1000 : null, dist: s[9] != null ? s[9] / 100 : null,
        cal: s[11] ?? null, hrAvg: s[16] ?? null, hrMax: s[17] ?? null, cadAvg: s[18] != null ? s[18] * cadK : null, pwAvg: s[20] ?? null, asc: s[22] ?? null,
        pool: s[44] != null ? s[44] / 100 : null, src: 'FIT', pts: P,
        laps: msgs.lap.filter(l => inS(ms(l[2]))).map(l => ({ d: (l[9] || 0) / 100, t: (l[8] ?? l[7] ?? 0) / 1000, h: l[15] ?? null })),
      });
    });
  }

  /* ---------- GPX / TCX ---------- */
  const kids = (n, name) => [...n.getElementsByTagName('*')].filter(x => x.localName === name);
  const txt = (n, name) => { for (const x of n.getElementsByTagName('*')) if (x.localName === name) return x.textContent.trim(); return null; };
  const doc = s => { const d = new DOMParser().parseFromString(s.replace(/^﻿/, '').trim(), 'application/xml'); if (d.getElementsByTagName('parsererror').length) throw new Error('Fichier XML abîmé ou incomplet'); return d; };
  function gpxPoint(n, brk) {
    const p = { la: num(n.getAttribute('lat')), lo: num(n.getAttribute('lon')), e: null, t: null, h: null, c: null, w: null, d: null, brk };
    for (const x of n.getElementsByTagName('*')) {
      const v = x.textContent.trim();
      switch (x.localName.toLowerCase()) {
        case 'ele': p.e = num(v); break;
        case 'time': { const t = Date.parse(v); if (!isNaN(t)) p.t = t; break; }
        case 'hr': case 'heartrate': p.h = num(v); break;
        case 'cad': case 'cadence': p.c = num(v); break;
        case 'power': case 'pwr': case 'powerinwatts': p.w = num(v); break;
      }
    }
    return p;
  }
  function gpx(s) {
    const d = doc(s), out = [];
    const read = (trk, tag) => {
      const pts = [];
      const segs = tag === 'trkpt' ? kids(trk, 'trkseg') : [trk];
      segs.forEach((g, i) => kids(g, tag).forEach((n, j) => pts.push(gpxPoint(n, i > 0 && j === 0))));
      const ok = pts.filter(p => p.la != null && p.lo != null && Math.abs(p.la) <= 90 && Math.abs(p.lo) <= 180);
      if (ok.length < 2) return;
      const type = [...trk.children].find(x => x.localName === 'type'), nm = [...trk.children].find(x => x.localName === 'name');
      const name = nm ? nm.textContent.trim() : null;
      let sport = sportFrom(type && type.textContent) || sportFrom(name);
      if (sport === 'other' && !(type && sportFrom(type.textContent))) sport = null;
      const a = finish({ sport, name, src: 'GPX', pts: ok });
      if (!ok.some(p => p.t != null)) a.route = true;
      out.push(a);
    };
    kids(d, 'trk').forEach(t => read(t, 'trkpt'));
    if (!out.length) kids(d, 'rte').forEach(t => read(t, 'rtept'));
    if (!out.length) throw new Error('Aucun parcours dans ce fichier GPX');
    return out;
  }
  function tcx(s) {
    const out = kids(doc(s), 'Activity').map(n => {
      const L = kids(n, 'Lap'), pts = [], laps = []; let el = 0, dist = 0, cal = 0, hm = null;
      for (const l of L) {
        const t = num(txt(l, 'TotalTimeSeconds')) || 0, dd = num(txt(l, 'DistanceMeters')) || 0;
        const ha = kids(l, 'AverageHeartRateBpm')[0], hx = kids(l, 'MaximumHeartRateBpm')[0];
        el += t; dist += dd; cal += num(txt(l, 'Calories')) || 0;
        if (hx) hm = Math.max(hm || 0, num(txt(hx, 'Value')) || 0);
        laps.push({ d: dd, t, h: ha ? num(txt(ha, 'Value')) : null });
        for (const p of kids(l, 'Trackpoint')) {
          const h = kids(p, 'HeartRateBpm')[0], t = Date.parse(txt(p, 'Time'));
          pts.push({ la: num(txt(p, 'LatitudeDegrees')), lo: num(txt(p, 'LongitudeDegrees')), e: num(txt(p, 'AltitudeMeters')), t: isNaN(t) ? null : t, h: h ? num(txt(h, 'Value')) : null, c: num(txt(p, 'Cadence')), w: num(txt(p, 'Watts')), d: num(txt(p, 'DistanceMeters')) });
        }
      }
      const st = Date.parse(txt(n, 'Id'));
      return finish({ sport: sportFrom(n.getAttribute('Sport')), start: isNaN(st) ? null : st, moving: el || null, dist: dist || null, cal: cal || null, hrMax: hm, laps, src: 'TCX', pts });
    });
    if (!out.length) throw new Error('Aucune activité dans ce fichier TCX');
    return out;
  }

  /* ---------- ZIP lu par morceaux : un export Santé peut dépasser 1 Go une fois décompressé ---------- */
  async function zip(blob) {
    const tail = Math.min(blob.size, 66000), tb = await blob.slice(blob.size - tail).arrayBuffer(), tv = new DataView(tb);
    let e = -1; for (let i = tail - 22; i >= 0; i--) if (tv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('Archive ZIP illisible');
    let size = tv.getUint32(e + 12, true), off = tv.getUint32(e + 16, true);
    const big = (v, o) => v.getUint32(o, true) + v.getUint32(o + 4, true) * 4294967296;
    if (off === 0xFFFFFFFF || size === 0xFFFFFFFF || tv.getUint16(e + 10, true) === 0xFFFF) {
      if (e >= 20 && tv.getUint32(e - 20, true) === 0x07064b50) {
        const p = big(tv, e - 12), z = new DataView(await blob.slice(p, p + 56).arrayBuffer()); size = big(z, 40); off = big(z, 48);
      }
    }
    const cb = await blob.slice(off, off + size).arrayBuffer(), v = new DataView(cb), list = [];
    for (let o = 0; o + 46 <= cb.byteLength && v.getUint32(o, true) === 0x02014b50;) {
      const n = v.getUint16(o + 28, true), x = v.getUint16(o + 30, true), k = v.getUint16(o + 32, true);
      let cs = v.getUint32(o + 20, true), us = v.getUint32(o + 24, true), lo = v.getUint32(o + 42, true);
      for (let q = o + 46 + n; q + 4 <= o + 46 + n + x;) {
        const id = v.getUint16(q, true), len = v.getUint16(q + 2, true);
        if (id === 1) { let r = q + 4; if (us === 0xFFFFFFFF) { us = big(v, r); r += 8; } if (cs === 0xFFFFFFFF) { cs = big(v, r); r += 8; } if (lo === 0xFFFFFFFF) lo = big(v, r); }
        q += 4 + len;
      }
      list.push({ name: new TextDecoder().decode(new Uint8Array(cb, o + 46, n)), method: v.getUint16(o + 10, true), cs, us, lo });
      o += 46 + n + x + k;
    }
    const stream = async (f, tick) => {
      const h = new DataView(await blob.slice(f.lo, f.lo + 30).arrayBuffer()), s = f.lo + 30 + h.getUint16(26, true) + h.getUint16(28, true);
      let r = blob.slice(s, s + f.cs).stream(), seen = 0;
      if (tick) r = r.pipeThrough(new TransformStream({ transform(c, k) { seen += c.length; tick(seen / f.cs); k.enqueue(c); } }));
      return f.method === 0 ? r : r.pipeThrough(new DecompressionStream('deflate-raw'));
    };
    return { list, stream, read: async f => new Response(await stream(f)).arrayBuffer() };
  }

  /* ---------- Export de l'app Santé (Apple Watch) ---------- */
  const attrs = s => { const o = {}; s.replace(/([\w:]+)="([^"]*)"/g, (_, k, v) => { o[k] = v.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); }); return o; };
  const adate = s => Date.parse((s || '').replace(/^(\S+) (\S+) ([+-]\d\d)(\d\d)$/, '$1T$2$3:$4'));
  const meters = (v, u) => v == null ? null : +v * ({ km: 1000, mi: 1609.344, m: 1, yd: .9144, ft: .3048, cm: .01 }[(u || 'km').toLowerCase()] || 1);
  function workout(x) {
    const head = attrs(x.slice(0, x.indexOf('>') + 1));
    const a = { sport: sportFrom((head.workoutActivityType || '').replace('HKWorkoutActivityType', '')) || 'other', start: adate(head.startDate), src: 'Apple Santé', laps: [], pts: [] };
    const end = adate(head.endDate);
    a.elapsed = (end - a.start) / 1000;
    a.moving = head.duration ? +head.duration * ({ min: 60, s: 1, sec: 1, hr: 3600, h: 3600 }[head.durationUnit] || 60) : a.elapsed;
    if (+head.totalDistance > 0) a.dist = meters(head.totalDistance, head.totalDistanceUnit);
    if (+head.totalEnergyBurned > 0) a.cal = Math.round(+head.totalEnergyBurned * (/kj/i.test(head.totalEnergyBurnedUnit) ? .239 : 1));
    for (const m of x.match(/<WorkoutStatistics [^>]*>/g) || []) {
      const s = attrs(m);
      if (/HeartRate$/.test(s.type)) { if (s.average) a.hrAvg = Math.round(+s.average); if (s.maximum) a.hrMax = Math.round(+s.maximum); }
      else if (/Distance(WalkingRunning|Cycling|Swimming)$/.test(s.type) && +s.sum > 0) a.dist = meters(s.sum, s.unit);
      else if (/ActiveEnergyBurned$/.test(s.type) && s.sum) a.cal = Math.round(+s.sum * (/kj/i.test(s.unit) ? .239 : 1));
      else if (/(RunningPower|CyclingPower)$/.test(s.type) && s.average) a.pwAvg = Math.round(+s.average);
    }
    for (const m of x.match(/<MetadataEntry [^>]*>/g) || []) {
      const s = attrs(m), q = /^([\d.]+)\s*(\w+)/.exec(s.value || '');
      if (s.key === 'HKElevationAscended' && q) a.asc = Math.round(meters(q[1], q[2]));
      if (s.key === 'HKLapLength' && q) a.pool = meters(q[1], q[2]);
    }
    a.routes = (x.match(/<FileReference [^>]*>/g) || []).map(m => attrs(m).path.split('/').pop());
    return a;
  }
  async function health(z, o) {
    const main = z.list.filter(f => /\.xml$/i.test(f.name) && !/cda/i.test(f.name)).sort((a, b) => b.us - a.us)[0];
    if (!main) throw new Error('Export Santé incomplet');
    const rd = (await z.stream(main, p => o.tick && o.tick('Lecture de l’export Santé', p))).pipeThrough(new TextDecoderStream()).getReader();
    const found = []; let buf = '';
    for (;;) {
      const { value, done } = await rd.read(); if (done) break;
      buf += value;
      for (;;) {
        const i = buf.indexOf('<Workout '); if (i < 0) { buf = buf.slice(-10); break; }
        const g = buf.indexOf('>', i); if (g < 0) { buf = buf.slice(i); break; }
        let e = g + 1;
        if (buf[g - 1] !== '/') { e = buf.indexOf('</Workout>', g); if (e < 0) { buf = buf.slice(i); break; } }
        const a = workout(buf.slice(i, e)); buf = buf.slice(e);
        if (a.sport !== 'other' && !isNaN(a.start)) found.push(a);
      }
    }
    const by = new Map(z.list.filter(f => /\.gpx$/i.test(f.name)).map(f => [f.name.split('/').pop(), f]));
    const out = [];
    for (let i = 0; i < found.length; i++) {
      const a = found[i]; if (o.tick) o.tick('Lecture des parcours', i / found.length);
      if (!o.skip || !o.skip(a)) for (const r of a.routes) {
        const f = by.get(r); if (!f) continue;
        try { for (const g of gpx(new TextDecoder().decode(await z.read(f)))) a.pts.push(...g.pts); } catch (e) { /* tracé vide : on garde la séance */ }
      }
      delete a.routes; a.pts.forEach(p => { p.d = null; });
      out.push(finish(a));
    }
    return out;
  }

  /* ---------- Archive de compte Strava : activities.csv et dossier activities/ ---------- */
  function csv(s) {
    const R = []; let r = [], c = '', q = false;
    for (let i = 0; i < s.length; i++) { const x = s[i]; if (q) { if (x === '"') { if (s[i + 1] === '"') { c += x; i++; } else q = false; } else c += x; } else if (x === '"') q = true; else if (x === ',') { r.push(c); c = ''; } else if (x === '\n') { r.push(c); R.push(r); r = []; c = ''; } else if (x !== '\r') c += x; }
    if (c || r.length) { r.push(c); R.push(r); } return R;
  }
  // « Dec 20, 2026, 9:12:03 AM » ou « 20 déc. 2026 à 09:12:03 », toujours en temps universel
  const MO = [/^jan/, /^f[eé]v|^feb/, /^mar/, /^a[vp]r/, /^mai|^may/, /^juin|^jun/, /^juil|^jul/, /^ao[uû]|^aug/, /^sep/, /^oct/, /^nov/, /^d[eé]c/];
  function sdate(t) {
    t = String(t || '').toLowerCase().replace(/[\u00a0\u202f]/g, ' '); const h = /(\d{1,2}):(\d\d)(?::(\d\d))?\s*(am|pm)?/.exec(t), iso = /(\d{4})-(\d\d)-(\d\d)/.exec(t); if (!h) return null;
    let H = +h[1]; if (h[4]) H = H % 12 + (h[4] === 'pm' ? 12 : 0); let y, m, d;
    if (iso) [y, m, d] = [+iso[1], iso[2] - 1, +iso[3]]; else { const w = (t.match(/[a-zéûà]+/g) || []).map(x => MO.findIndex(r => r.test(x))).find(x => x >= 0), n = t.slice(0, h.index).match(/\d+/g) || []; m = w; y = +n.find(x => x.length === 4); d = +n.find(x => x.length < 3); }
    const o = Date.UTC(y, m, d, H, +h[2], +(h[3] || 0)); return isNaN(o) || m == null ? null : o;
  }
  const dec1 = v => { v = String(v ?? '').replace(/[\s\u00a0\u202f]/g, ''); return num(/^-?\d+,\d+$/.test(v) ? v.replace(',', '.') : v); };
  async function strava(z, idx, o) {
    const [head, ...L] = csv((await new Response(await z.stream(idx)).text()).replace(/^\ufeff/, '')), root_ = idx.name.replace(/activities\.csv$/i, ''), by = new Map(z.list.map(f => [f.name, f])), out = [];
    // Les titres de colonnes suivent la langue du compte : on cherche le titre, sinon la place habituelle
    const at = (re, last, pos) => { const I = head.map((h, i) => re.test(h.trim()) ? i : -1).filter(i => i >= 0); return I.length ? last ? I.at(-1) : I[0] : pos; };
    const C = { date: at(/^(activity date|date de l.activité)$/i, 0, 1), name: at(/^(activity name|nom de l.activité)$/i, 0, 2), type: at(/^(activity type|type d.activité)$/i, 0, 3), desc: at(/^(activity description|description.*)$/i, 0, 4), file: at(/^(filename|nom (du|de) fichier)$/i, 0, 12), el: at(/^(elapsed time|temps écoulé)$/i, 1, 15), mv: at(/^(moving time|(temps|durée) de déplacement)$/i, 1, 16), dist: at(/^distance$/i, 1, 17), asc: at(/^(elevation gain|dénivelé positif)$/i, 1, 20) };
    const R = L.filter(r => r.length > 4);
    for (let i = 0; i < R.length; i++) {
      const r = R[i], ty = sportFrom(r[C.type]), st = sdate(r[C.date]), el = dec1(r[C.el]); if (o.tick) o.tick(`Strava : ${i + 1} sur ${R.length}`, i / R.length);
      const meta = { sport: ty, name: (r[C.name] || '').trim().slice(0, 80) || null, start: st, elapsed: el, moving: dec1(r[C.mv]) || el, dist: dec1(r[C.dist]), asc: dec1(r[C.asc]), src: 'Strava' }, note = (r[C.desc] || '').trim().slice(0, 3000), fn = (r[C.file] || '').trim(), f = fn && by.get(root_ + fn);
      if (ty === 'other') { out.push({ sport: 'other' }); continue; }
      const sent = async a => { if (note) a.notes = note; if (o.each) await o.each(a); else out.push(a); };
      if (st != null && ty && o.known && o.known({ ...meta, file: !!f })) { out.push({ dupe: true }); continue; }
      try {
        if (f) { const A = (await file(new Blob([await z.read(f)]), f.name, {})).filter(a => !a.route); if (!A.length) throw new Error('vide');
          for (const a of A) { if (A.length === 1) { if (ty) a.sport = ty; else if (a.src === 'GPX') a.sport = 'other'; if (meta.name) a.name = meta.name; for (const k of ['start', 'elapsed', 'moving', 'dist', 'asc']) if (a[k] == null) a[k] = meta[k]; } a.src = 'Strava'; if (a.sport === 'other') out.push({ sport: 'other' }); else await sent(a); } continue; }
        throw new Error('sans fichier');
      } catch (e) { if (e.store) throw e.store; if (ty && st != null && meta.moving > 0) await sent(finish({ ...meta, pts: [] })); else out.push({ bad: true }); } // sans tracé lisible, on garde au moins le résumé
    }
    return out;
  }

  /* ---------- Entrée unique ---------- */
  async function file(blob, name, o = {}) {
    const h = new Uint8Array(await blob.slice(0, 600).arrayBuffer());
    if (h[0] === 0x50 && h[1] === 0x4B) {
      const z = await zip(blob), sv = z.list.find(f => /(^|\/)activities\.csv$/i.test(f.name) && !/__MACOSX/.test(f.name)); if (sv) return strava(z, sv, o);
      const xml = z.list.some(f => /\.xml$/i.test(f.name) && !/cda/i.test(f.name));
      if (xml) return health(z, o);
      const L = z.list.filter(f => /\.(fit|gpx|tcx|zip|gz)$/i.test(f.name) && !/__MACOSX/.test(f.name)), out = []; let err = null;
      if (!L.length) throw new Error('Aucune activité dans cette archive');
      for (let i = 0; i < L.length; i++) { if (o.tick && L.length > 1) o.tick('Lecture de l’archive', i / L.length); try { out.push(...await file(new Blob([await z.read(L[i])]), L[i].name, o)); } catch (e) { err = e; } }
      if (!out.length && err) throw err;
      return out;
    }
    if (h[0] === 0x1F && h[1] === 0x8B) return file(await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).blob(), name, o);
    if (String.fromCharCode(...h.slice(8, 12)) === '.FIT') return fit(await blob.arrayBuffer());
    const s = await blob.text();
    if (/<gpx[\s>]/i.test(s.slice(0, 5000))) return gpx(s);
    if (/<TrainingCenterDatabase/i.test(s.slice(0, 5000))) return tcx(s);
    if (/<HealthData/.test(s.slice(0, 20000)) || /<Workout /.test(s)) return health({ list: [{ name: 'x.xml', us: 1 }], stream: async () => blob.stream() }, o);
    throw new Error('Format non reconnu. Formats acceptés : FIT, GPX, TCX, ZIP');
  }

  /* ---------- Écriture GPX ---------- */
  const xe = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
  function toGpx(a, pts) {
    const ty = { run: 'running', bike: 'cycling', swim: 'swimming' }[a.sport] || 'other';
    const L = ['<?xml version="1.0" encoding="UTF-8"?>', '<gpx version="1.1" creator="Allure" xmlns="http://www.topografix.com/GPX/1/1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1" xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">',
      `<metadata><name>${xe(a.name)}</name>${a.route ? '' : `<time>${new Date(a.start).toISOString()}</time>`}</metadata>`, `<trk><name>${xe(a.name)}</name><type>${ty}</type><trkseg>`];
    for (const p of pts) {
      if (p.la == null) continue;
      const x = (p.w != null ? `<power>${p.w}</power>` : '') + (p.h != null || p.c != null ? `<gpxtpx:TrackPointExtension>${p.h != null ? `<gpxtpx:hr>${p.h}</gpxtpx:hr>` : ''}${p.c != null ? `<gpxtpx:cad>${Math.min(254, Math.round(p.c / (a.sport === 'run' && p.c > 120 ? 2 : 1)))}</gpxtpx:cad>` : ''}</gpxtpx:TrackPointExtension>` : '');
      L.push(`<trkpt lat="${p.la.toFixed(6)}" lon="${p.lo.toFixed(6)}">${p.e != null ? `<ele>${p.e.toFixed(1)}</ele>` : ''}${p.t != null ? `<time>${new Date(p.t).toISOString()}</time>` : ''}${x ? `<extensions>${x}</extensions>` : ''}</trkpt>`);
    }
    L.push('</trkseg></trk></gpx>'); return L.join('\n');
  }

  /* ---------- Trace compacte (écarts successifs codés en texte) ---------- */
  const K = { la: 1e6, lo: 1e6, e: 10, t: 1e-3, h: 1, c: 1, w: 1, d: 1 };
  function enc(a) {
    let s = '', p = 0;
    for (const x of a) { if (x == null) { s += '~'; continue; } let v = x - p; p = x; v = v < 0 ? -v * 2 - 1 : v * 2; while (v >= 32) { s += String.fromCharCode(v % 32 + 32 + 59); v = Math.floor(v / 32); } s += String.fromCharCode(v + 59); }
    return s;
  }
  function dec(s) {
    const o = []; let p = 0, v = 0, m = 1;
    for (let i = 0; i < s.length; i++) { if (s[i] === '~') { o.push(null); continue; } const c = s.charCodeAt(i) - 59; if (c >= 32) { v += (c - 32) * m; m *= 32; } else { v += c * m; p += v % 2 ? -(v + 1) / 2 : v / 2; o.push(p); v = 0; m = 1; } }
    return o;
  }
  function pack(pts, max = 9000) {
    const k = Math.ceil(pts.length / max), q = k > 1 ? pts.filter((_, i) => i % k === 0 || i === pts.length - 1) : pts, o = { n: q.length };
    for (const f in K) if (q.some(p => p[f] != null)) o[f] = enc(q.map(p => p[f] == null ? null : Math.round(p[f] * K[f])));
    return max > 500 && JSON.stringify(o).length > 230000 ? pack(pts, Math.floor(max * .7)) : o;
  }
  function unpack(o) {
    const r = Array.from({ length: o ? o.n : 0 }, () => ({ la: null, lo: null, e: null, t: null, h: null, c: null, w: null, d: null }));
    if (o) for (const f in K) if (o[f]) dec(o[f]).forEach((v, i) => { if (v != null) r[i][f] = f === 't' ? Math.round(v * 1000) : v / K[f]; });
    return r;
  }
  // Silhouette du parcours pour les vignettes : au plus 70 points dans un carré de 100.
  function thumb(pts) {
    const g = pts.filter(p => p.la != null); if (g.length < 2) return null;
    const k = Math.max(1, Math.floor(g.length / 70)), q = g.filter((_, i) => i % k === 0 || i === g.length - 1), c = Math.cos(g[0].la * rad);
    const X = q.map(p => p.lo * c), Y = q.map(p => -p.la), x0 = Math.min(...X), y0 = Math.min(...Y), w = Math.max(...X) - x0, h = Math.max(...Y) - y0, s = 84 / (Math.max(w, h) || 1e-6);
    return q.map((_, i) => `${Math.round((X[i] - x0) * s + 50 - w * s / 2)},${Math.round((Y[i] - y0) * s + 50 - h * s / 2)}`).join(' ');
  }
  root.Parse = { file, fit, gpx, tcx, toGpx, pack, unpack, thumb, finish, hav };
})(typeof self !== 'undefined' ? self : globalThis);

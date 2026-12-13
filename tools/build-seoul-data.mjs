// 서울 25개 자치구 보행 선형 데이터 생성 (GitHub Actions 또는 로컬에서 실행)
// 사용: node tools/build-seoul-data.mjs [출력폴더=_site/data] [--no-elev] [--only=강남구,종로구]
// 출처: OpenStreetMap(ODbL) via Overpass API, 고도: Open-Meteo Elevation API
import fs from 'node:fs/promises';
import path from 'node:path';

const OUT = process.argv.find(a => !a.startsWith('--') && a !== process.argv[0] && a !== process.argv[1]) || '_site/data';
const NO_ELEV = process.argv.includes('--no-elev');
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const OVP = (process.env.OVERPASS_URLS || 'https://overpass-api.de/api/interpreter,https://overpass.kumi.systems/api/interpreter').split(',');
const ELEV = process.env.ELEV_URL || 'https://api.open-meteo.com/v1/elevation';

const GU = ['종로구','중구','용산구','성동구','광진구','동대문구','중랑구','성북구','강북구','도봉구','노원구','은평구','서대문구','마포구','양천구','강서구','구로구','금천구','영등포구','동작구','관악구','서초구','강남구','송파구','강동구'];
const KIND_CODE = { sidewalk: 0, plaza: 1, park: 2, trail: 3, steps: 4, indoor: 5 };
const UNPAVED = /^(unpaved|dirt|earth|ground|gravel|fine_gravel|grass|mud|sand|wood|woodchips|compacted|pebblestone|rock)$/;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function spaceKind(t) {
  const h = t.highway || '', nm = (t.name || '') + (t['name:ko'] || '');
  if (h === 'steps') return 'steps';
  if (!/^(footway|pedestrian|path)$/.test(h)) return 'sidewalk';
  if (t.footway === 'sidewalk') return 'sidewalk';
  if (t.sac_scale || t.trail_visibility || UNPAVED.test(t.surface || '') || /둘레길|등산|숲길|탐방로|오솔길/.test(nm)) return 'trail';
  if (h === 'pedestrian') return 'plaza';
  return 'park';
}
function hav(a, b) { const R = 6371000, t = Math.PI / 180, dl = (b[0] - a[0]) * t, dn = (b[1] - a[1]) * t, x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }
const plen = g => { let s = 0; for (let i = 1; i < g.length; i++) s += hav(g[i - 1], g[i]); return s; };

const WAYQ = a => `way["highway"="steps"]["indoor"!~"."](${a});way["highway"~"^(footway|pedestrian|path)$"]["footway"!~"^(crossing|access_aisle)$"]["indoor"!~"."]["tunnel"!~"."](${a});way["highway"~"^(primary|secondary|tertiary|unclassified|residential|living_street)$"]["sidewalk"~"^(both|left|right|yes)$"]["tunnel"!~"."](${a});`;

async function overpass(gu) {
  const q = `[out:json][timeout:300];area["name"="서울특별시"]["admin_level"="4"]->.s;rel(area.s)["boundary"="administrative"]["admin_level"="6"]["name"="${gu}"];map_to_area->.a;(${WAYQ('area.a')});out geom;`;
  let lastErr;
  for (let attempt = 0; attempt < 6; attempt++) {
    const url = OVP[attempt % OVP.length];
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'robot-env-data-builder' }, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(330000) });
      if (r.status === 429 || r.status >= 500) throw new Error('HTTP ' + r.status);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      if (!j.elements || !j.elements.length) throw new Error('0 elements');
      return j;
    } catch (e) { lastErr = e; console.warn(`  ${gu} 재시도 ${attempt + 1}: ${e.message}`); await sleep(15000 * (attempt + 1)); }
  }
  throw new Error(`${gu} Overpass 실패: ${lastErr && lastErr.message}`);
}

function build(js) {
  const ways = js.elements.filter(e => e.type === 'way' && e.geometry && e.nodes && e.geometry.length === e.nodes.length && e.nodes.length > 1);
  const cnt = {}; ways.forEach(w => w.nodes.forEach(n => cnt[n] = (cnt[n] || 0) + 1));
  const segs = [];
  ways.forEach(w => {
    let st = 0;
    for (let i = 1; i < w.nodes.length; i++) {
      if (i === w.nodes.length - 1 || cnt[w.nodes[i]] > 1) {
        const ids = w.nodes.slice(st, i + 1), g = w.geometry.slice(st, i + 1).map(p => [p.lat, p.lon]), len = plen(g);
        if (len > 0.3) segs.push({ w, ids, g, len });
        st = i;
      }
    }
  });
  return segs;
}

async function elevation(nodes) { // nodes: Map(id -> [lat,lon])
  const ids = [...nodes.keys()], el = new Map();
  for (let i = 0; i < ids.length; i += 100) {
    const ch = ids.slice(i, i + 100);
    const url = `${ELEV}?latitude=${ch.map(k => nodes.get(k)[0].toFixed(5)).join(',')}&longitude=${ch.map(k => nodes.get(k)[1].toFixed(5)).join(',')}`;
    for (let a = 0; a < 5; a++) {
      try { const r = await fetch(url, { signal: AbortSignal.timeout(30000) }); if (r.status === 429) throw new Error('429'); const j = await r.json(); ch.forEach((k, x) => el.set(k, j.elevation[x])); break; }
      catch (e) { await sleep(5000 * (a + 1)); }
    }
    await sleep(+(process.env.EGAP??150)); // Open-Meteo 무료 한도(분당 600회) 아래로
  }
  return el;
}

const r5 = x => Math.round(x * 1e5) / 1e5;
await fs.mkdir(OUT, { recursive: true });
const index = { v: 1, built: new Date().toISOString().slice(0, 10), source: 'OpenStreetMap contributors (ODbL) · Overpass API · Open-Meteo Elevation', elev: !NO_ELEV, gu: [] };
for (const gu of GU) {
  if (ONLY.length && !ONLY.includes(gu)) continue;
  const t0 = Date.now();
  console.log(`▶ ${gu}`);
  const js = await overpass(gu);
  const pieces = build(js);
  const nodes = new Map(); pieces.forEach(p => { nodes.set(p.ids[0], p.g[0]); nodes.set(p.ids[p.ids.length - 1], p.g[p.g.length - 1]); });
  const el = NO_ELEV ? new Map() : await elevation(nodes);
  const names = [], nameIdx = new Map();
  const nm = s => { if (!s) return -1; if (!nameIdx.has(s)) { nameIdx.set(s, names.length); names.push(s); } return nameIdx.get(s); };
  const bb = [90, 180, -90, -180];
  const rows = pieces.map(p => {
    const t = p.w.tags || {}, road = !/^(footway|pedestrian|path)$/.test(t.highway || '');
    const wRaw = parseFloat(String((road ? (t['sidewalk:width'] || t['sidewalk:both:width'] || t['sidewalk:left:width'] || t['sidewalk:right:width']) : (t.width || t.est_width)) || '').replace(',', '.'));
    const w = wRaw > 0.3 && wRaw < 10 ? Math.round(wRaw * 10) / 10 : null;
    let s = null, sSrc = 0;
    if (t.incline) { const m = String(t.incline).match(/-?\d+(\.\d+)?/); if (m && /%/.test(t.incline)) { s = Math.abs(+m[0]); sSrc = 1; } }
    if (s == null) { const a = el.get(p.ids[0]), b = el.get(p.ids[p.ids.length - 1]); if (a != null && b != null) { s = Math.round(Math.abs(a - b) / Math.max(p.len, 1) * 1000) / 10; sSrc = 2; } }
    const flat = []; p.g.forEach(([la, lo]) => { flat.push(r5(la), r5(lo)); bb[0] = Math.min(bb[0], la); bb[1] = Math.min(bb[1], lo); bb[2] = Math.max(bb[2], la); bb[3] = Math.max(bb[3], lo); });
    return [p.w.id, p.ids[0], p.ids[p.ids.length - 1], KIND_CODE[spaceKind(t)], Math.max(1, Math.round(p.len)), w, s, sSrc, road ? 1 : 0, nm(t.name || t['name:ko'] || ''), flat];
  });
  const file = `gu-${GU.indexOf(gu) + 1}.json`;
  await fs.writeFile(path.join(OUT, file), JSON.stringify({ v: 1, gu, names, segs: rows }));
  index.gu.push({ name: gu, file, n: rows.length, bbox: bb.map(r5) });
  console.log(`  ${rows.length.toLocaleString()}개 구간 · ${((Date.now() - t0) / 1000).toFixed(0)}초`);
  await sleep(+(process.env.GAP??5000)); // Overpass 예의상 간격
}
if (ONLY.length) { try { const old = JSON.parse(await fs.readFile(path.join(OUT, 'index.json'), 'utf8')); const keep = old.gu.filter(g => !ONLY.includes(g.name)); index.gu = [...keep, ...index.gu].sort((a, b) => GU.indexOf(a.name) - GU.indexOf(b.name)); } catch (e) {} }
await fs.writeFile(path.join(OUT, 'index.json'), JSON.stringify(index));
console.log(`완료: ${index.gu.length}개 구 · ${index.gu.reduce((a, g) => a + g.n, 0).toLocaleString()}개 구간 → ${OUT}`);

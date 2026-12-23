// Daily carry refresh: BIS policy rates + FRED (Fed) → validate → data/carry.json.
// Run with `FRED_API_KEY=… node scripts/carry/update.mjs` (Node 20+). Exit code 1 = keep the previous file.
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { BIS_BULK, BIS_URL, FRED_ECB, FRED_IDS, bisSeries, bulkRow, buildCarry, validateCarry, validateOverrides } from './core.mjs';
import { fromApi } from '../macro/core.mjs';

const OUT = new URL('../../data/carry.json', import.meta.url);
const MANUAL = new URL('../../data/manual.json', import.meta.url);
const KEY = process.env.FRED_API_KEY;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(label, url, as = 'text', tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return as === 'json' ? await res.json() : as === 'bytes' ? Buffer.from(await res.arrayBuffer()) : await res.text();
    } catch (e) { last = e; if (i < tries - 1) await sleep(5000 * (i + 1)); }
  }
  throw new Error(`${label}: ${last.message}`); // label only: the FRED URL carries the key
}

// Backup source: the full daily file (about 4 MB zipped, 480 MB of CSV), read line by line with `unzip`.
async function bisBulk(start) {
  const dir = await mkdtemp(join(tmpdir(), 'cbpol-')), zip = join(dir, 'cbpol.zip');
  try {
    await writeFile(zip, await get('BIS (archivo completo)', BIS_BULK, 'bytes'));
    const p = spawn('unzip', ['-p', zip], { stdio: ['ignore', 'pipe', 'inherit'] });
    const fin = new Promise((ok, no) => { p.on('error', no); p.on('close', c => (c === 0 ? ok() : no(new Error(`BIS (archivo completo): unzip salió con ${c}`)))); });
    fin.catch(() => {});
    const out = {};
    for await (const l of createInterface({ input: p.stdout, crlfDelay: Infinity })) { const r = bulkRow(l, start); if (r) (out[r[0]] = out[r[0]] || []).push([r[1], r[2]]); }
    await fin;
    for (const k in out) out[k].sort((a, b) => (a[0] < b[0] ? -1 : 1));
    return out;
  } finally { await rm(dir, { recursive: true, force: true }); }
}

async function tasasBis(start) {
  try { return bisSeries(await get('BIS', BIS_URL(start))); }
  catch (e) { console.warn(`${e.message}. Se usa el archivo completo del BIS.`); return bisBulk(start); }
}

async function main() {
  if (!KEY) throw new Error('Falta el secreto FRED_API_KEY');
  const today = new Date().toISOString().slice(0, 10);
  const start = `${+today.slice(0, 4) - 10}-01-01`; // enough history to find when each current level started
  const bis = await tasasBis(start);
  const fred = {};
  const deFred = async id => fromApi(await get(id, `https://api.stlouisfed.org/fred/series/observations?series_id=${id}&api_key=${KEY}&file_type=json&observation_start=${start}`, 'json'));
  for (const id of FRED_IDS) fred[id] = await deFred(id);
  try { fred[FRED_ECB] = await deFred(FRED_ECB); } catch (e) { console.warn(`${e.message}. El euro queda con el dato del BIS.`); }
  const overrides = JSON.parse(await readFile(MANUAL, 'utf8')).tasas || {};
  const ovErr = validateOverrides(overrides);
  if (ovErr.length) { console.error('data/manual.json tiene errores:\n- ' + ovErr.join('\n- ')); process.exit(1); }

  const next = buildCarry({ bis, fred, overrides });
  const problems = validateCarry(next, today);
  if (problems.length) { console.error('Validación fallida; se conserva el archivo anterior:\n- ' + problems.join('\n- ')); process.exit(1); }

  let prev = null; try { prev = JSON.parse(await readFile(OUT, 'utf8')); } catch { /* first run */ }
  if (prev && JSON.stringify(prev) === JSON.stringify(next)) { console.log('Sin cambios.'); return; }
  await writeFile(OUT, JSON.stringify(next));
  console.log(`Actualizado: ${next.cb.map(b => `${b.ccy} ${b.tasa}`).join(' · ')}`);
}

main().catch(e => { console.error('Error:', e.message); process.exit(1); });

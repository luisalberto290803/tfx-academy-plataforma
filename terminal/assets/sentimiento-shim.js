/*
 * dash-shim.js — runtime mínimo para correr la sección "Sentimiento de mercado" fuera de Claude.
 * Implementa solo lo que usa la página: dash.calc, dash.draw y dash.data.
 *  - dash.data(id) devuelve {status: 'loading' | 'ok' | 'error', data}. id puede ser un dataset o un cálculo.
 *  - dash.calc(name, {inputs, fn}) declara un valor derivado. fn recibe los arrays de sus inputs.
 *  - dash.draw(name, fn) dibuja cada elemento [data-draw="name"] y se vuelve a llamar al cargar datos o al cambiar el ancho.
 * Los datos llegan como JSON desde el bucket privado (data/sentimiento.json); el código de la página convierte con +valor.
 */
(function () {
  const cfg = window.DASH_DATASETS || {};
  const store = {};           // id -> {status, data}
  const calcs = {};           // name -> {inputs, fn}
  const memo = {};            // name -> {status, data}
  const draws = {};           // name -> fn
  for (const id of Object.keys(cfg)) store[id] = {status: 'loading', data: null};

  const data = (id) => {
    if (store[id]) return store[id];
    const c = calcs[id];
    if (!c) return {status: 'error', data: null, error: 'unknown source ' + id};
    if (memo[id]) return memo[id];
    const ins = (c.inputs || []).map(data);
    if (ins.some((r) => r.status === 'error')) return (memo[id] = {status: 'error', data: null});
    if (ins.some((r) => r.status !== 'ok')) return {status: 'loading', data: null};
    try {
      return (memo[id] = {status: 'ok', data: c.fn(...ins.map((r) => r.data))});
    } catch (e) {
      console.error('calc ' + id, e);
      return (memo[id] = {status: 'error', data: null, error: String(e)});
    }
  };

  const visible = (el) => !el.closest('[hidden]');
  const runDraw = (el) => {
    const fn = draws[el.dataset.draw];
    if (!fn || !visible(el)) return;
    try { fn(el); } catch (e) { console.error('draw ' + el.dataset.draw, e); }
  };
  const drawAll = () => document.querySelectorAll('[data-draw]').forEach((el) => {
    if (el.parentElement && el.parentElement.closest('[data-draw]')) return; // un dibujo dentro de otro no se llama
    runDraw(el);
  });

  let widthTimer = null, lastW = 0;
  const onResize = () => {
    clearTimeout(widthTimer);
    widthTimer = setTimeout(() => { if (window.innerWidth !== lastW) { lastW = window.innerWidth; drawAll(); } }, 150);
  };

  window.dash = {
    calc: (name, spec) => { calcs[name] = spec; },
    draw: (name, fn) => {
      if (fn === undefined) { document.querySelectorAll(`[data-draw="${name}"]`).forEach(runDraw); return; } // dash.draw(name): vuelve a dibujar
      draws[name] = typeof fn === 'function' ? fn : (el) => (fn.update || fn.mount)(el);
    },
    data,
    redraw: drawAll
  };

  // Varios datasets salen del mismo archivo JSON (key = la parte que les toca): se descarga una sola vez.
  // vacio = valor a usar si el archivo todavía no existe (404), por ejemplo antes de aprobar los primeros motivos.
  const archivos = {};
  const bajar = (url) => archivos[url] || (archivos[url] = fetch(url, {cache: 'no-cache'}).then(async (res) => {
    if (res.status === 404) return {noExiste: true};
    if (!res.ok) throw new Error(res.status + ' ' + url);
    return {json: await res.json()};
  }));
  const load = async (id, {url, key, vacio}) => {
    try {
      const r = await bajar(url);
      if (r.noExiste) {
        if (vacio === undefined) throw new Error('404 ' + url);
        store[id] = {status: 'ok', data: vacio};
        return;
      }
      const v = key ? r.json[key] : r.json;
      if (v === undefined) throw new Error('falta ' + key + ' en ' + url);
      store[id] = {status: 'ok', data: v};
    } catch (e) {
      console.error('dataset ' + id, e);
      store[id] = {status: 'error', data: null};
    }
  };

  document.addEventListener('DOMContentLoaded', async () => {
    lastW = window.innerWidth;
    drawAll();
    await Promise.all(Object.entries(cfg).map(([id, c]) => load(id, c)));
    for (const k of Object.keys(memo)) delete memo[k];
    drawAll();
    document.querySelectorAll('.dash-skeleton').forEach((el) => el.classList.remove('dash-skeleton'));
    requestAnimationFrame(() => document.dispatchEvent(new Event('tfx-listo'))); // la plataforma quita la animación de carga
    window.addEventListener('resize', onResize);
  });
})();

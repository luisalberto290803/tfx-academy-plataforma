/*
 * sentimiento-barra.js: franja superior de la sección "Sentimiento de mercado".
 * La sección es una página aparte y no carga app.js, así que aquí se repite lo justo para que la franja se vea igual
 * que en el resto de la terminal: próximo dato, cinta de cotizaciones, modo día y brillo de los paneles.
 * Si cambia nextPill() o tapeItems() en app.js, hay que cambiarlo también aquí.
 */
(function () {
  const $ = (id) => document.getElementById(id), raiz = document.documentElement;

  // Modo día y noche
  const btn = $('themeBtn'), mq = matchMedia('(prefers-color-scheme: dark)');
  const tema = () => { const a = raiz.getAttribute('data-theme'); return a === 'light' || a === 'dark' ? a : mq.matches ? 'dark' : 'light'; };
  const rotulo = () => { const d = tema() === 'dark'; btn.setAttribute('aria-label', d ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'); btn.setAttribute('aria-pressed', String(d)); };
  btn.addEventListener('click', () => {
    const n = tema() === 'dark' ? 'light' : 'dark';
    raiz.setAttribute('data-theme', n);
    try { localStorage.setItem('tfx-theme', n); } catch (e) { /* sin almacenamiento */ }
    rotulo();
  });
  mq.addEventListener('change', rotulo);
  rotulo();

  const json = (n) => fetch('data/' + n + '.json', {cache: 'no-cache'}).then((r) => (r.ok ? r.json() : null)).catch(() => null);

  // Próximo dato de alto impacto
  const NOMBRE = {cpi: 'CPI', ppi: 'PPI', nfp: 'Nóminas no agrícolas (NFP)', fomc: 'Decisión de tasas FOMC', gdp: 'PIB', pce: 'PCE', retail: 'Ventas minoristas', ism: 'ISM manufactura', nmi: 'ISM servicios', lei: 'LEI Conference Board', jolts: 'Vacantes JOLTS', eci: 'Costo del empleo', umich: 'Sentimiento UMich', claims: 'Solicitudes iniciales', un: 'Tasa de desempleo'};
  const RELOJ = '<svg viewBox="0 0 24 24" aria-hidden="true" class="ic"><circle cx="12" cy="13" r="8"></circle><path d="M12 9v4l2.5 2.5M9 2h6"></path></svg>';
  const proximo = (eventos) => {
    const el = $('nextPill'), n = eventos.filter((e) => e.major && Date.parse(e.t) > Date.now()).sort((a, b) => Date.parse(a.t) - Date.parse(b.t))[0];
    el.hidden = !n;
    if (!n) return;
    const ms = Date.parse(n.t) - Date.now(), d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4);
    const s = document.createElement('span');
    s.textContent = `${NOMBRE[n.key] || n.name} en ${d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`}`;
    el.innerHTML = RELOJ;
    el.append(s);
  };
  json('calendar').then((c) => { if (c && c.events) { proximo(c.events); setInterval(() => proximo(c.events), 60000); } });

  // Cinta: último cierre y cambio del día de las divisas mayores, y las cifras macro
  Promise.all([json('mkt-live'), json('macro'), json('vol')]).then(([mk, S, V]) => {
    const it = [], L = (mk && mk.live) || {};
    S = S || {}; V = V || {};
    for (const p of ['EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD', 'XAUUSD']) {
      const r = L[p];
      if (!r || r.length < 2) continue;
      const c = r[r.length - 1][4], pv = r[r.length - 2][4];
      it.push([p, c.toFixed(c >= 20 ? 2 : c >= 2 ? 3 : 4), (c / pv - 1) * 100]);
    }
    const m = (k, v, f) => { if (v != null && v !== '') it.push([k, f(+v), null]); };
    const pc = (n) => (v) => v.toFixed(n) + '%';
    m('FED FUNDS', S.ff, pc(2)); m('UST 2A', S.d2, pc(2)); m('UST 10A', S.d10, pc(2)); m('CPI A/A', S.cpi_yy, pc(1)); m('DESEMPLEO', S.unrate, pc(1));
    m('ISM MANUF.', S.pmi, (v) => v.toFixed(1)); m('VIX', V.vix, (v) => v.toFixed(2)); m('S&P 500', V.spx, (v) => v.toLocaleString('es-MX', {maximumFractionDigits: 0}));
    m('SESGO TFX', S.composite, (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2) + ' / ±2');
    if (!it.length) return;
    const nodo = (cl, t, tag) => { const e = document.createElement(tag || 'span'); if (cl) e.className = cl; e.textContent = t; return e; };
    const el = $('tape');
    for (let v = 0; v < 2; v++) for (const [k, x, ch] of it) {   // dos vueltas: la cinta se repite sin corte
      const tk = nodo('tk', '');
      tk.append(nodo('tl', k), nodo('', x, 'b'));
      if (ch != null) tk.append(nodo(ch >= 0 ? 'u' : 'd', `${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch).toFixed(2)}%`, 'i'));
      el.append(tk);
    }
    el.style.setProperty('--tape-d', Math.max(40, it.length * 5) + 's');
    el.parentNode.setAttribute('aria-label', 'Cotizaciones y datos macro: ' + it.map(([k, x]) => k + ' ' + x).join(', '));
    el.parentNode.hidden = false;
  });

  // Brillo que sigue al cursor en los paneles
  document.addEventListener('pointermove', (e) => {
    const p = e.target.closest && e.target.closest('.panel');
    if (!p) return;
    const r = p.getBoundingClientRect(), z = parseFloat(getComputedStyle(p.closest('main')).zoom) || 1;
    p.style.setProperty('--mx', (e.clientX - r.left) / z + 'px');
    p.style.setProperty('--my', (e.clientY - r.top) / z + 'px');
  }, {passive: true});
})();

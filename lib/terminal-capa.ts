// Terminal integrada: capa que la plataforma pone sobre la terminal sin tocar su código.
// - Menú lateral de la sala (Inicio, Terminal con sus módulos, Ideas y reportes, Mi cuenta) y tarjeta del plan.
// - La barra de la terminal queda como franja: próximo dato, buscador, Simple/Pro, modo día y cinta de precios.
// - Colores, letra y reglas del sistema de diseño (Schibsted Grotesk, Ónix, sin mayúsculas espaciadas,
//   sin puntos que laten, sube = dorado y baja = azul frío; verde y rojo solo en la cinta de precios).
// Diseño de referencia: lienzo "Plataforma TFX Academy", tablero Terminal integrada.

import { traductor, type Idioma } from "./idioma";

export const CAPA_CSS = `
@font-face{font-family:"Schibsted Grotesk";src:url(/fuentes/schibsted-grotesk-latin.woff2) format("woff2");font-weight:400 900;font-display:swap;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:"Schibsted Grotesk";src:url(/fuentes/schibsted-grotesk-latin-ext.woff2) format("woff2");font-weight:400 900;font-display:swap;unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}

html.tfx-int{--f-body:"Schibsted Grotesk",Arial,sans-serif;--f-mono:"Schibsted Grotesk",Arial,sans-serif;--f-head:"Schibsted Grotesk",Arial,sans-serif;--f-num:"Schibsted Grotesk",Arial,sans-serif;--lado:250px}
html.tfx-int[data-theme="dark"]{
  --bg:#000;--panel:#111111;--ink:#f2f2f2;--muted:#9e9886;--line:#2a2418;--soft:#050504;
  --accent:#FFD248;--accent-soft:rgba(255,210,72,.12);--hot:#FFD248;--hot-soft:rgba(255,210,72,.12);
  --cool:#8EA9FF;--cool-soft:rgba(142,169,255,.14);--flat:#1c1a14;--gold:#FFD248;--warm:#FFD248;--warm-soft:rgba(255,210,72,.12);
  --i-surface-2:#050504;--i-text-2:#c9c3b1;--i-wash:rgba(255,210,72,.12);--i-on-gold:#000;color-scheme:dark}
html.tfx-int[data-theme="light"]{
  --bg:#F7F6F2;--panel:#FFFFFF;--ink:#0F0D05;--muted:#5C5647;--line:#E4DFD2;--soft:#EFEDE6;
  --accent:#684E00;--accent-soft:rgba(104,78,0,.08);--hot:#684E00;--hot-soft:rgba(104,78,0,.08);
  --cool:#0754C1;--cool-soft:rgba(7,84,193,.08);--flat:#ebe8df;--gold:#684E00;--warm:#684E00;--warm-soft:rgba(104,78,0,.08);
  --i-surface-2:#EFEDE6;--i-text-2:#4A4538;--i-wash:rgba(104,78,0,.08);--i-on-gold:#fff;color-scheme:light}

/* Reglas del sistema: nada en mayúsculas espaciadas, nada que lata, sin grano ni adornos de fondo */
html.tfx-int body *{text-transform:none!important;letter-spacing:normal!important}
html.tfx-int body{font-family:var(--f-body);margin:0}
html.tfx-int h1 em,html.tfx-int h2 em{color:var(--gold);-webkit-text-stroke:0}
html.tfx-int svg text{font-family:var(--f-num)}
/* Sin cifras de ancho fijo: en Schibsted Grotesk separan los puntos y las comas y parecen de otra letra */
html.tfx-int body *{font-feature-settings:normal!important;font-variant-numeric:normal!important}
html.tfx-int .k{font-family:var(--f-body);font-size:13px}
html.tfx-int .panel>.k,html.tfx-int .regime>.k{font-size:14px;font-weight:600;opacity:1}
html.tfx-int .panel:not(.regime)>.k{color:var(--gold)}
html.tfx-int .hk{font:600 14px var(--f-body);color:var(--gold)}
html.tfx-int body::after,html.tfx-int #fx,html.tfx-int .progress,html.tfx-int #cur,html.tfx-int #intro,
html.tfx-int .sh::before,html.tfx-int .sh::after,html.tfx-int .regime::after,html.tfx-int .site-foot{display:none!important}
html.tfx-int .nextpill::before,html.tfx-int .fresh i,html.tfx-int .tv-dot.on,html.tfx-int .tv-live i,html.tfx-int .tvc-s.on .tvc-d,
html.tfx-int .brand svg path{animation:none!important}
html.tfx-int .nextpill::before{display:none}
html.tfx-int .eyebrow{font:600 15px var(--f-body);color:var(--gold)}
html.tfx-int .eyebrow::before{display:none}
html.tfx-int h1{font:700 clamp(30px,3.4vw,44px)/1.05 var(--f-body)}
html.tfx-int h2,html.tfx-int h3{font-family:var(--f-body)}
html.tfx-int .sh{border-bottom:0;padding-bottom:4px}
html.tfx-int .panel{border-radius:16px}

/* Menú lateral de la sala */
#tfxLado{position:fixed;left:0;top:0;bottom:0;width:var(--lado);z-index:40;box-sizing:border-box;padding:22px 14px;display:flex;flex-direction:column;gap:24px;
  background:var(--panel);border-right:1px solid var(--line);font-family:var(--f-body);overflow-y:auto}
#tfxLado .marca{display:flex;align-items:center;gap:10px;padding:0 8px;color:var(--ink);text-decoration:none;font-weight:700;font-size:17px}
#tfxLado .marca svg{width:24px;height:28px;flex:none}
#tfxLado .cabeza{display:flex;align-items:center;justify-content:space-between;gap:8px}
#tfxLado .plegar{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:9px;border:1px solid transparent;background:transparent;color:var(--muted);cursor:pointer;padding:0}
#tfxLado .plegar:hover{color:var(--ink);background:var(--soft)}
#tfxLado .plegar svg{transition:transform .25s ease}
#tfxLado,html.tfx-int body,#tfxCarga{transition:width .25s ease,padding-left .25s ease,left .25s ease}
html.tfx-int.tfx-corto{--lado:62px}
html.tfx-corto #tfxLado{padding:22px 8px;align-items:center;overflow:hidden}
html.tfx-corto #tfxLado .cabeza{flex-direction:column;gap:14px}
html.tfx-corto #tfxLado .marca{padding:0}
html.tfx-corto #tfxLado .marca span,html.tfx-corto #tfxLado nav,html.tfx-corto #tfxLado .sub,html.tfx-corto #tfxLado .plan,html.tfx-corto #tfxLado .salir{display:none}
html.tfx-corto #tfxLado .plegar svg{transform:scaleX(-1)}
@media (prefers-reduced-motion:reduce){#tfxLado,html.tfx-int body,#tfxCarga,#tfxLado .plegar svg{transition:none}}
#tfxLado nav{display:flex;flex-direction:column;gap:2px}
#tfxLado nav>a{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 12px;border-radius:10px;text-decoration:none;font-size:15px;font-weight:600;color:var(--i-text-2)}
#tfxLado nav>a:hover{background:var(--soft);color:var(--ink)}
#tfxLado nav>a.on{color:var(--gold);background:var(--i-wash)}
#tfxLado nav>a small{color:var(--muted);font-size:13px}
#tfxLado .sub{display:flex;flex-direction:column;gap:2px;margin:2px 0 6px 12px;padding-left:10px;border-left:1px solid var(--line)}
#tfxLado .sub button{all:unset;cursor:pointer;padding:8px 10px;border-radius:8px;font:600 14px var(--f-body);color:var(--i-text-2)}
#tfxLado .sub button:hover{color:var(--ink);background:var(--soft)}
#tfxLado .sub button[aria-current="true"]{color:var(--i-on-gold);background:var(--gold)}
#tfxLado .sub button:focus-visible,#tfxLado a:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
#tfxLado .plan{margin-top:auto;border:1px solid var(--line);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:4px}
#tfxLado .plan span{font-size:13px;font-weight:600;color:var(--muted)}
#tfxLado .plan b{font-weight:700;color:var(--ink)}
#tfxLado .plan .cuenta{margin-top:4px;font-size:13px;font-weight:600;color:var(--gold);text-decoration:none}
#tfxLado .plan .cuenta:hover{text-decoration:underline}
#tfxLado .salir{margin:10px 0 0}
#tfxLado .salir button{width:100%;background:transparent;border:1px solid var(--line);border-radius:10px;padding:10px 12px;color:var(--muted);font:600 14px "Schibsted Grotesk",Arial,sans-serif;cursor:pointer;text-align:left}
#tfxLado .salir button:hover{color:var(--ink);border-color:var(--line-strong)}

#tfxLado .idioma{display:inline-flex;gap:2px;margin:0;padding:3px;border:1px solid var(--line);border-radius:999px;align-self:flex-start;flex:none}
#tfxLado .idioma button{min-width:34px;height:30px;border:0;border-radius:999px;padding:0 8px;background:transparent;color:var(--muted);font:600 13px var(--f-body);cursor:pointer}
#tfxLado .idioma button[aria-pressed="true"]{background:var(--gold);color:var(--i-on-gold)}
#tfxLado .nota{margin:0;padding:0 8px;font:13px/1.5 var(--f-body);color:var(--muted)}
html.tfx-corto #tfxLado .idioma,html.tfx-corto #tfxLado .nota{display:none}

/* La barra de la terminal queda como franja arriba del contenido */
html.tfx-int body{padding-left:var(--lado)}
html.tfx-int .top{background:var(--i-surface-2);border-bottom:1px solid var(--line);backdrop-filter:none;-webkit-backdrop-filter:none}
html.tfx-int .top .brand,html.tfx-int #groups{display:none!important}
html.tfx-int .top-in{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding-block:10px;max-width:none}
html.tfx-int .tools{display:flex;align-items:center;gap:10px;flex:1;min-width:0;order:2}
html.tfx-int .nextpill{order:-1;margin-right:auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:500 15px var(--f-body);color:var(--i-text-2);background:none;border:0;padding:0}
html.tfx-int .themebtn{order:3}
html.tfx-int .tvwbtn{order:2}
html.tfx-int #menu{display:flex;justify-content:flex-start;background:none;border:0;border-top:1px solid var(--line);border-radius:0;gap:6px;padding:10px 24px;max-width:none;zoom:var(--ui)}
html.tfx-int #menu.solo{display:none}
html.tfx-int #menu a{font:600 14px var(--f-body);color:var(--i-text-2);border:1px solid var(--line);padding:6px 12px}
html.tfx-int #menu a.on{background:var(--gold);color:var(--i-on-gold);border-color:var(--gold)}
html.tfx-int #lvl button[aria-pressed="true"]{background:var(--gold);color:var(--i-on-gold)}
html.tfx-int .tk b{font-size:14px}
html.tfx-int main{max-width:none}

/* Animación de carga: el rayo se dibuja mientras llegan los datos; se va sola con el evento tfx-listo */
#tfxCarga{position:fixed;top:0;right:0;bottom:0;left:var(--lado);z-index:35;display:grid;place-items:center;background:var(--bg);transition:opacity .35s ease,visibility .35s}
#tfxCarga.fuera{opacity:0;visibility:hidden}
#tfxCarga div{display:flex;flex-direction:column;align-items:center;gap:18px;font:600 15px var(--f-body);color:var(--i-text-2)}
#tfxCarga svg{width:54px;height:62px;overflow:visible}
#tfxCarga path{fill:none;stroke:var(--gold);stroke-width:2;stroke-linejoin:round;stroke-dasharray:90;stroke-dashoffset:90;animation:tfxRayo 1.4s ease-in-out infinite}
#tfxCarga .barra{width:160px;height:3px;border-radius:2px;background:var(--line);overflow:hidden}
#tfxCarga .barra i{display:block;height:100%;width:40%;background:var(--gold);border-radius:2px;animation:tfxBarra 1.2s ease-in-out infinite}
@keyframes tfxRayo{0%{stroke-dashoffset:90}55%{stroke-dashoffset:0}100%{stroke-dashoffset:-90}}
@keyframes tfxBarra{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}
@media (prefers-reduced-motion:reduce){#tfxCarga path{animation:none;stroke-dashoffset:0}#tfxCarga .barra i{animation:none;width:100%}}

/* Aviso de riesgo al pie */
.tfx-riesgo{margin:32px 0 24px;padding:14px clamp(16px,2.4vw,32px) 0;border-top:1px solid var(--line);font:13px/1.6 var(--f-body);color:var(--muted)}

/* Celular y tabletas: el menú pasa arriba, en una sola línea que se desliza */
@media (max-width:999px){
  html.tfx-int{--lado:0px}
  #tfxLado{position:static;width:auto;flex-direction:row;flex-wrap:nowrap;align-items:center;gap:12px;padding:10px 14px;overflow-x:auto;border-right:0;border-bottom:1px solid var(--line)}
  #tfxLado nav,#tfxLado .sub{flex-direction:row;flex:none;margin:0;padding:0;border:0}
  #tfxLado nav>a{padding:8px 10px;white-space:nowrap}
  #tfxLado nav>a small{display:none}
  #tfxLado .marca{font-size:0;gap:0;padding:0}
  #tfxLado .marca span,#tfxLado .plegar{display:none}
  html.tfx-corto #tfxLado nav,html.tfx-corto #tfxLado .sub{display:flex}
  html.tfx-corto #tfxLado{padding:10px 14px}
  #tfxLado .sub button{white-space:nowrap}
  #tfxLado .plan,#tfxLado .nota{display:none}
  html.tfx-corto #tfxLado .idioma{display:inline-flex}
}
`;

// Corre antes que la terminal. Sincroniza el modo día/noche con el de la plataforma y conecta el menú lateral
// con los grupos de la terminal (que siguen existiendo, ocultos, con su memoria del último módulo abierto).
export const capaJs = (idioma: Idioma) => {
  const t = traductor(idioma);
  return `
(function(){
  var d=document.documentElement;d.classList.add('tfx-int','nointro');
  var t=null;try{t=localStorage.getItem('tfx-tema')||localStorage.getItem('tfx-theme');}catch(e){}
  if(t!=='light'&&t!=='dark')t='dark';
  try{if(localStorage.getItem('tfx-lado')==='corto')d.classList.add('tfx-corto');}catch(e){}
  d.setAttribute('data-theme',t);try{localStorage.setItem('tfx-theme',t);localStorage.setItem('tfx-tema',t);sessionStorage.setItem('tfx-intro','1');}catch(e){}
  new MutationObserver(function(){var v=d.getAttribute('data-theme');if(v==='light'||v==='dark')try{localStorage.setItem('tfx-tema',v);}catch(e){}}).observe(d,{attributes:true,attributeFilter:['data-theme']});
  function listo(){
    var lado=document.getElementById('tfxLado');if(!lado)return;
    var pl=document.getElementById('tfxPlegar');
    function etiqueta(){var c=d.classList.contains('tfx-corto');pl.setAttribute('aria-expanded',String(!c));pl.setAttribute('aria-label',c?'${t("Mostrar menú", "Show menu")}':'${t("Ocultar menú", "Hide menu")}');pl.title=c?'${t("Mostrar menú", "Show menu")}':'${t("Ocultar menú", "Hide menu")}';}
    if(pl){etiqueta();pl.addEventListener('click',function(){var c=d.classList.toggle('tfx-corto');try{localStorage.setItem('tfx-lado',c?'corto':'');}catch(e){}etiqueta();setTimeout(function(){window.dispatchEvent(new Event('resize'));},260);});}
    var menu=document.getElementById('menu'),cinta=document.querySelector('.top .tape');
    if(menu&&cinta)cinta.insertAdjacentElement('afterend',menu);
    var enSent=/sentimiento\.html$/.test(location.pathname),PRIMERO={hoy:'hoy',contexto:'resumen',catalizadores:'catalizador',mercado:'distribucion',tv:'tv'};
    lado.querySelectorAll('[data-ir]').forEach(function(b){b.addEventListener('click',function(){
      var ir=b.getAttribute('data-ir');
      if(ir==='sentimiento'){if(!enSent)location.href='/terminal/sentimiento.html';return;}
      if(enSent){location.href='/terminal#'+(PRIMERO[ir]||'hoy');return;}
      var g=document.querySelector('#groups [data-g="'+ir+'"]');if(g)g.click();
    });});
    function marcar(){
      var a=document.querySelector('#groups [aria-current="true"]'),g=enSent?'sentimiento':a?a.getAttribute('data-g'):'hoy';
      lado.querySelectorAll('[data-ir]').forEach(function(b){var on=b.getAttribute('data-ir')===g;b.setAttribute('aria-current',String(on));});

    }
    var grupos=document.getElementById('groups');
    if(grupos)new MutationObserver(marcar).observe(grupos,{subtree:true,attributes:true,attributeFilter:['aria-current']});
    marcar();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',listo);else listo();
  function quitar(){var c=document.getElementById('tfxCarga');if(!c||c.classList.contains('fuera'))return;c.classList.add('fuera');setTimeout(function(){c.remove();},400);}
  document.addEventListener('tfx-listo',quitar);setTimeout(quitar,25000);
})();
`;
};

export const cargando = (idioma: Idioma) => `<div id="tfxCarga" role="status" aria-live="polite"><div><svg viewBox="0 0 30 34" aria-hidden="true"><path d="M24 2 6 18h9l-9 14 18-17h-9z"></path></svg><span class="barra"><i></i></span><span>${traductor(idioma)("Cargando la terminal", "Loading the terminal")}</span></div></div>`;

const RAYO = `<svg viewBox="0 0 30 34" aria-hidden="true"><path d="M24 2 6 18h9l-9 14 18-17h-9z" fill="none" stroke="var(--gold)" stroke-width="2" stroke-linejoin="round"></path></svg>`;

function escapar(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);
}

export function menuLateral(plan: string, conPortal: boolean, idioma: Idioma): string {
  const t = traductor(idioma);
  const modulos = [
    ["hoy", t("Hoy", "Today")],
    ["contexto", t("Contexto", "Context")],
    ["catalizadores", t("Catalizadores", "Catalysts")],
    ["mercado", t("Mercado", "Market")],
    ["sentimiento", t("Sentimiento", "Sentiment")],
    ["tv", "TV"],
  ]
    .map(([g, nombre]) => `<button type="button" data-ir="${g}" aria-current="false">${nombre}</button>`)
    .join("");
  void conPortal;
  const selector = `<form class="idioma" action="/idioma" method="post" role="group" aria-label="${t("Idioma", "Language")}">${(["es", "en"] as const)
    .map((k) => `<button type="submit" name="idioma" value="${k}" lang="${k}" aria-pressed="${k === idioma}" aria-label="${k === "es" ? "Español" : "English"}">${k.toUpperCase()}</button>`)
    .join("")}</form>`;
  const portal = `<a class="cuenta" href="/cuenta">${t("Administrar mi plan", "Manage my plan")}</a>`;
  return `<aside id="tfxLado" aria-label="${t("Menú de la sala", "Room menu")}">
<div class="cabeza"><a class="marca" href="/inicio">${RAYO}<span>TFX Academy</span></a><button type="button" id="tfxPlegar" class="plegar" aria-controls="tfxLado" aria-expanded="true" aria-label="${t("Ocultar menú", "Hide menu")}" title="${t("Ocultar menú", "Hide menu")}"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 4v16" stroke="currentColor" stroke-width="1.8"/><path d="m15.5 10-2 2 2 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
<nav aria-label="${t("Menú del miembro", "Member menu")}">
<a href="/inicio">${t("Inicio", "Home")}</a>
<a href="#hoy" data-seccion="terminal" class="on" onclick="return false">Terminal<small aria-hidden="true">▾</small></a>
<div class="sub" role="group" aria-label="${t("Módulos de la terminal", "Terminal modules")}">${modulos}</div>
<a href="/academia">${t("Academia", "Academy")}</a>
<a href="/ideas">${t("Ideas y reportes", "Ideas and reports")}</a>
<a href="/comunidad">${t("Comunidad", "Community")}</a>
<a href="/cuenta">${t("Mi cuenta", "My account")}</a>
</nav>
${selector}${t("", `<p class="nota">The terminal's content is still in Spanish. We're working on the English version.</p>`)}
<div class="plan"><span>${t("Tu plan · activo", "Your plan · active")}</span><b>${escapar(plan)}</b>${portal}</div>
<form class="salir" action="/salir" method="post"><button type="submit">${t("Cerrar sesión", "Sign out")}</button></form>
</aside>`;
}

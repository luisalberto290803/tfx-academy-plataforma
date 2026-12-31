// Terminal integrada: capa que la plataforma pone sobre la terminal sin tocar su código.
// - Menú lateral de la sala (Inicio, Terminal con sus módulos, Ideas y reportes, Mi cuenta) y tarjeta del plan.
// - La barra de la terminal queda como franja: próximo dato, buscador, modo día y cinta de precios.
// - Colores, letra y reglas del sistema de diseño (Schibsted Grotesk, Ónix, sin mayúsculas espaciadas,
//   sin puntos que laten). Guía 2027: sin verde, rojo ni azul; lo que sube va lleno, lo que baja va hueco,
//   lo neutral es una raya; el dorado queda para la serie, el nivel de hoy y la palabra clave del título.
// Diseño de referencia: lienzo "Plataforma TFX Academy", tablero Terminal integrada.

import { traductor, type Idioma } from "./idioma";

export const CAPA_CSS = `
@font-face{font-family:"Schibsted Grotesk";src:url(/fuentes/schibsted-grotesk-latin.woff2) format("woff2");font-weight:400 900;font-display:swap;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:"Schibsted Grotesk";src:url(/fuentes/schibsted-grotesk-latin-ext.woff2) format("woff2");font-weight:400 900;font-display:swap;unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}

html.tfx-int{--f-body:"Schibsted Grotesk",Arial,sans-serif;--f-mono:"Schibsted Grotesk",Arial,sans-serif;--f-head:"Schibsted Grotesk",Arial,sans-serif;--f-num:"Schibsted Grotesk",Arial,sans-serif;--lado:250px}
html.tfx-int[data-theme="dark"]{
  --bg:#000;--panel:#111111;--ink:#FFFFFF;--muted:#A8A39A;--line:rgba(255,236,190,.2);--soft:rgba(255,240,205,.07);
  --accent:#FFD248;--accent-soft:rgba(255,255,255,.12);--hot:#FFD248;--hot-soft:rgba(255,210,72,.14);
  --cool:#A89C7C;--cool-soft:rgba(168,156,124,.16);--flat:rgba(255,240,205,.07);--gold:#FFD248;--gold-hi:#FFD248;--warm:#FFD248;--warm-soft:rgba(255,210,72,.14);
  --gain:#FFD248;--loss:#8F846A;--gain-soft:rgba(255,255,255,.12);--loss-soft:rgba(168,156,124,.14);--navy:#111111;--sel-bg:#FFD248;--sel-ink:#140C00;
  --i-surface-2:transparent;--i-text-2:#DDD7C8;--i-wash:rgba(255,255,255,.15);--i-on-gold:#140C00;--i-act:rgba(255,255,255,.15);--i-gris:#8E8B85;
  --i-card:rgba(255,240,205,.075);--i-cb:rgba(255,236,190,.22);--i-lado:rgba(12,10,6,.72);--i-hueca:#2A2417;--i-hueca-b:#A89C7C;--i-banda:rgba(255,240,205,.075);--i-brillo:rgba(255,246,218,.3);--i-halo:.5;--i-aguja:#FFF9E8;--i-corte:#17130A;--i-aguja-luz:rgba(255,226,140,.55);
  --r1:#262320;--r2:#3A3222;--r3:#54461F;--r4:#745C12;--r5:#987700;--i-fondo:url(/estilo/noche2.webp);--i-rejilla:rgba(255,226,160,.05);--i-boton:rgba(255,210,72,.07);--i-boton-b:rgba(255,210,72,.5);
  --s1:#FFD248;--s2:#FFFFFF;--s3:#A89C7C;--s4:#CBA30B;--s5:#8E8B85;--s6:#E8DDBE;--s7:#987700;--s8:#6E685A;color-scheme:dark}
html.tfx-int[data-theme="light"]{
  --bg:#F9F8F6;--panel:#FFFFFF;--ink:#140C00;--muted:#666158;--line:rgba(20,12,0,.18);--soft:rgba(20,12,0,.045);
  --accent:#684E00;--accent-soft:rgba(20,12,0,.07);--hot:#684E00;--hot-soft:rgba(104,78,0,.12);
  --cool:#8F897E;--cool-soft:rgba(20,12,0,.07);--flat:rgba(20,12,0,.045);--gold:#684E00;--gold-hi:#987700;--warm:#684E00;--warm-soft:rgba(104,78,0,.12);
  --gain:#987700;--loss:#A39E94;--gain-soft:rgba(20,12,0,.1);--loss-soft:rgba(20,12,0,.05);--navy:#111111;--sel-bg:#FFD248;--sel-ink:#140C00;
  --i-surface-2:transparent;--i-text-2:#3B3527;--i-wash:rgba(20,12,0,.1);--i-on-gold:#140C00;--i-act:rgba(20,12,0,.1);--i-gris:#757067;
  --i-card:rgba(255,255,255,.78);--i-cb:rgba(20,12,0,.16);--i-lado:rgba(255,255,255,.7);--i-hueca:#FFFFFF;--i-hueca-b:#140C00;--i-banda:rgba(255,255,255,.78);--i-brillo:rgba(255,255,255,.55);--i-halo:.55;--i-aguja:#140C00;--i-corte:#FFFFFF;--i-aguja-luz:rgba(104,78,0,.18);
  --r1:#EBE4D2;--r2:#E3D6AC;--r3:#DAC47E;--r4:#C5A545;--r5:#987700;--i-fondo:url(/estilo/dia2.webp);--i-rejilla:rgba(104,78,0,.055);--i-boton:rgba(255,210,72,.22);--i-boton-b:rgba(104,78,0,.45);
  --s1:#684E00;--s2:#140C00;--s3:#987700;--s4:#807C73;--s5:#CBA30B;--s6:#3B3527;--s7:#A08B4E;--s8:#A39E94;color-scheme:light}

/* Reglas del sistema: nada en mayúsculas espaciadas, nada que lata, sin grano ni adornos de fondo */
html.tfx-int body *{text-transform:none!important;letter-spacing:normal!important}
html.tfx-int body{font-family:var(--f-body);margin:0;background:linear-gradient(180deg,transparent 900px,var(--bg) 1490px) 0 0/100% 1500px no-repeat,var(--i-fondo) 0 0/100% 1500px no-repeat,var(--bg)}
html.tfx-int body{position:relative;isolation:isolate}
html.tfx-int body::before{content:"";position:absolute;inset:0 0 auto;height:1300px;max-height:100%;z-index:-1;opacity:1;animation:none;pointer-events:none;
  background:linear-gradient(var(--i-rejilla) 1px,transparent 1px) 0 0/48px 48px,linear-gradient(90deg,var(--i-rejilla) 1px,transparent 1px) 0 0/48px 48px,url(/estilo/grano.png);
  -webkit-mask-image:linear-gradient(#000 45%,transparent);mask-image:linear-gradient(#000 45%,transparent)}
html.tfx-int h1 em,html.tfx-int h2 em{color:var(--gold);-webkit-text-stroke:0}
html.tfx-int svg text{font-family:var(--f-num)}
/* Sin cifras de ancho fijo: en Schibsted Grotesk separan los puntos y las comas y parecen de otra letra */
html.tfx-int body *{font-feature-settings:normal!important;font-variant-numeric:normal!important}
html.tfx-int .k{font-family:var(--f-body);font-size:13px}
html.tfx-int .panel>.k,html.tfx-int .regime>.k{font-size:14px;font-weight:600;opacity:1}
html.tfx-int .panel>.k{color:var(--muted);font-weight:700}
html.tfx-int .hk{font:700 14px var(--f-body);color:var(--muted)}
html.tfx-int body::after,html.tfx-int #fx,html.tfx-int .progress,html.tfx-int #cur,html.tfx-int #intro,
html.tfx-int .sh::before,html.tfx-int .sh::after,html.tfx-int .regime::after,html.tfx-int .site-foot{display:none!important}
html.tfx-int .nextpill::before,html.tfx-int .fresh i,html.tfx-int .tv-dot.on,html.tfx-int .tv-live i,html.tfx-int .tvc-s.on .tvc-d,
html.tfx-int .brand svg path{animation:none!important}
html.tfx-int .nextpill::before{display:none}
html.tfx-int .eyebrow{font:700 16px var(--f-body);color:var(--ink)}
html.tfx-int .eyebrow::before{display:none}
html.tfx-int h1{font:500 clamp(36px,4.4vw,60px)/1.04 var(--f-body);letter-spacing:-.03em!important}
html.tfx-int h2,html.tfx-int h3,html.tfx-int .hoy-h2,html.tfx-int .big{font-family:var(--f-body);font-weight:500;letter-spacing:-.02em!important}
html.tfx-int .sh{border-bottom:0;padding-bottom:4px}
html.tfx-int .panel{border-radius:20px;background:var(--i-card);border:1px solid var(--i-cb);box-shadow:none}
html.tfx-int .panel .panel,html.tfx-int .panel dialog{background:var(--soft)}
html.tfx-int .idea,html.tfx-int .projbox,html.tfx-int .se-fx{border-left:1px solid var(--i-cb)}
html.tfx-int .idea .tag{font-weight:700;color:var(--muted)}

/* El dorado queda para la serie, el nivel de hoy y la palabra del título: etiquetas, enlaces y estados van en blanco y gris */
html.tfx-int .mk-kick,html.tfx-int .rep-d,html.tfx-int .tvc-h,html.tfx-int .pinread .pr-t,html.tfx-int .drv li .ev,html.tfx-int .nextpill,html.tfx-int .tvc-c,html.tfx-int .sx-sort,html.tfx-int .chip .star,
html.tfx-int .tvwbtn,html.tfx-int .rep-md a,html.tfx-int .rchg,html.tfx-int #esGrid tr.cur td:first-child,html.tfx-int .comp .sc,html.tfx-int .po-tile::after{color:var(--ink)}
html.tfx-int .up,html.tfx-int .hot,html.tfx-int .gain,html.tfx-int .warm,html.tfx-int .th1{color:var(--ink)}
html.tfx-int .dn,html.tfx-int .cold,html.tfx-int .loss,html.tfx-int .coolc,html.tfx-int .th2{color:var(--i-text-2)}
html.tfx-int .tk i.u{color:var(--ink)}html.tfx-int .tk i.d{color:var(--muted)}
html.tfx-int .mk-reg.hot,html.tfx-int .mk-reg.cold{color:var(--ink)}

/* Estados: vela llena = arriba, vela hueca = abajo, raya = neutral. Sin fondo de color */
html.tfx-int #sentimiento .is{min-width:0;padding:2px 0;font-size:13px}
html.tfx-int :is(.badge,.is,.cydir,.poex,.esv,.p2,.p1,.p0,.m1,.m2,.side):not([hidden]){display:inline-flex!important;align-items:center;justify-content:flex-start;gap:7px;background:none;border:0;padding:2px 0;color:var(--ink);font-weight:500;white-space:nowrap}
html.tfx-int :is(.badge,.is,.cydir,.poex,.esv,.p2,.p1,.p0,.m1,.m2,.side)::before{content:"";flex:none;width:11px;height:16px;
  background:linear-gradient(var(--ink) 0 0) 50% 50%/8px 9px no-repeat,linear-gradient(var(--ink) 0 0) 50% 50%/1.5px 100% no-repeat}
html.tfx-int :is(.badge.dn,.is.cold,.badge.cold,.cydir.sell,.poex.lo,.m1,.m2)::before{
  background:linear-gradient(var(--i-hueca) 0 0) 50% 50%/6px 7px no-repeat,linear-gradient(var(--i-hueca-b) 0 0) 50% 50%/9px 10px no-repeat,linear-gradient(var(--i-hueca-b) 0 0) 50% 50%/1.5px 100% no-repeat}
html.tfx-int :is(.badge.fl,.is.flat,.badge.flat,.cydir.none,.poex.md,.esv.no,.esv.wk,.p0,.side.C)::before{background:linear-gradient(var(--muted) 0 0) 50% 50%/9px 2px no-repeat}
html.tfx-int :is(.badge.fl,.is.flat,.badge.flat,.cydir.none,.poex.md,.esv.no,.p0,.side.C){color:var(--muted);font-weight:400}

/* Barra del régimen: cinco piezas de vidrio separadas. La de hoy es oro con luz y una aguja luminosa marca el puntaje exacto */
html.tfx-int .lvl5.lab{font-size:14px;line-height:1.25;opacity:1;color:var(--muted);text-align:center}
html.tfx-int .lvl5.lab span.on,html.tfx-int .gscale span.on{color:var(--ink);font-weight:700}
html.tfx-int .gauge,html.tfx-int #veredicto .gauge{--n1:20%;--n2:40%;--n3:60%;--n4:80%;position:relative;height:18px;margin-block:8px 4px;border:0;border-radius:999px;background:none;box-shadow:none;isolation:isolate}
html.tfx-int #veredicto .gauge{--n1:30%;--n2:45%;--n3:55%;--n4:70%}
html.tfx-int .gauge::before{content:"";position:absolute;inset:0;border-radius:999px;--a:var(--r1);--b:var(--r2);--c:var(--r3);--d:var(--r4);--e:var(--r5);
  background:linear-gradient(180deg,var(--i-brillo),transparent 42%,rgba(0,0,0,.16)),linear-gradient(90deg,var(--a) 0 var(--n1),var(--b) 0 var(--n2),var(--c) 0 var(--n3),var(--d) 0 var(--n4),var(--e) 0);
  box-shadow:inset 0 0 0 1px var(--i-cb);
  --m:linear-gradient(90deg,#000 0 calc(var(--n1) - 2px),transparent 0 calc(var(--n1) + 2px),#000 0 calc(var(--n2) - 2px),transparent 0 calc(var(--n2) + 2px),#000 0 calc(var(--n3) - 2px),transparent 0 calc(var(--n3) + 2px),#000 0 calc(var(--n4) - 2px),transparent 0 calc(var(--n4) + 2px),#000 0);-webkit-mask:var(--m);mask:var(--m)}
html.tfx-int .gauge.n0::before{--a:#FFD248}html.tfx-int .gauge.n1::before{--b:#FFD248}html.tfx-int .gauge.n2::before{--c:#FFD248}html.tfx-int .gauge.n3::before{--d:#FFD248}html.tfx-int .gauge.n4::before{--e:#FFD248}
html.tfx-int .gauge[class*=" n"]::after{content:"";position:absolute;z-index:-1;inset-block:-6px;left:var(--n,0%);width:20%;border-radius:999px;background:#FFD248;opacity:var(--i-halo);filter:blur(16px)}
html.tfx-int .gauge.n1{--n:20%}html.tfx-int .gauge.n2{--n:40%}html.tfx-int .gauge.n3{--n:60%}html.tfx-int .gauge.n4{--n:80%}
html.tfx-int .gauge>i{position:absolute;top:-8px;bottom:-8px;width:4px;height:auto;margin:0 0 0 -2px;border:0;border-radius:999px;background:var(--i-aguja);transform:none;z-index:2;box-shadow:0 0 0 3px var(--i-corte),0 0 18px 4px var(--i-aguja-luz)}
html.tfx-int .gscale{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;font-size:14px;line-height:1.25;color:var(--muted);text-align:center}
html.tfx-int .pbar{border-radius:4px}html.tfx-int .pbar .hot{background:var(--hot)}html.tfx-int .pbar .mid{background:var(--i-gris)}html.tfx-int .pbar .cold{background:var(--i-hueca);box-shadow:inset 0 0 0 1px var(--i-hueca-b)}
html.tfx-int .fig.m{background:var(--soft)}html.tfx-int .fig.m span{color:var(--muted)}html.tfx-int .fig.m b{color:var(--ink)}
html.tfx-int .imp{background:var(--soft);border:1px solid var(--i-cb);border-radius:999px}
html.tfx-int .ck.warn .ic,html.tfx-int .ck.warn em{color:var(--ink)}
/* La tarjeta del régimen usa el mismo vidrio que las demás */
:root:root.tfx-int .regime{--ink:inherit;--muted:inherit;--line:inherit;--soft:inherit;--flat:inherit;--accent:inherit;--accent-soft:inherit;--panel:inherit;color:var(--ink);border:1px solid var(--i-cb);background:var(--i-card);box-shadow:none}
:root:root.tfx-int .regime .lvl5.lab span.on{color:var(--ink)}
html.tfx-int .hoy-reg .hoy-p,html.tfx-int .hoy-reg .hoy-small{opacity:1}
/* Botones, filtros y tablas */
html.tfx-int .chip,html.tfx-int .gsel{border-radius:999px;border-color:var(--i-cb);color:var(--ink);background-color:transparent}
html.tfx-int .gsel option{background:var(--panel);color:var(--ink)}
html.tfx-int tbody tr:hover{background:var(--soft);box-shadow:none}
html.tfx-int tr.here td,html.tfx-int tr.sel td{background:var(--i-act)!important}
html.tfx-int .po-tile:hover,html.tfx-int .panel:hover,html.tfx-int .panel.lift:hover{border-color:var(--ink);box-shadow:none;transform:none}
html.tfx-int .po-split,html.tfx-int .stk{border:1px solid var(--i-hueca-b)}
html.tfx-int .po-split{background:var(--i-hueca)}html.tfx-int .po-split .l{background:var(--ink);border-right:0}
html.tfx-int .se-off{background:var(--i-hueca)}html.tfx-int .se-neu{background:var(--i-gris)}html.tfx-int .se-on{background:var(--hot)}
html.tfx-int #veredicto{--hot:inherit;--hot-soft:inherit;--cool:inherit;--cool-soft:inherit}
html.tfx-int .tv-ch.on{background:var(--i-act);border-color:var(--ink);box-shadow:none}html.tfx-int .tv-ch:hover{box-shadow:none;transform:none;border-color:var(--ink)}
html.tfx-int .rep-it.on::before{display:none}html.tfx-int .tvn-it{border-left:1px solid var(--line)}
html.tfx-int .tv-live,html.tfx-int .tv-live.off{color:var(--ink);border-color:var(--i-cb)}

html.tfx-int .po-tile,html.tfx-int .drv li,html.tfx-int .rc,html.tfx-int .fi-tile{background:var(--soft);border-color:var(--i-cb);border-radius:14px}
html.tfx-int .po-tv{font-size:clamp(24px,2.3vw,34px);color:var(--ink)}
html.tfx-int .po-ib,html.tfx-int .po-zoom{background:transparent;border-color:var(--i-cb);border-radius:999px}
html.tfx-int .blk .v,html.tfx-int .gh b{color:var(--ink)!important}
html.tfx-int td b[style*="--accent"]{color:var(--muted)!important;font-weight:500}
html.tfx-int .fresh,html.tfx-int .stamp{border-radius:999px;border-color:var(--i-cb);background:transparent;color:var(--muted)}
html.tfx-int .fresh.ok{color:var(--ink)}
html.tfx-int .legend .sw.se-off{box-shadow:inset 0 0 0 1px var(--i-hueca-b)}
html.tfx-int .sx-chip{border-radius:999px}

/* Botones en dorado: lo elegido va lleno; las acciones llevan contorno y letra dorados */
:root.tfx-int[data-theme] .chip[aria-pressed="true"],:root.tfx-int[data-theme] .chip.on,:root.tfx-int[data-theme] #menu a.on,:root.tfx-int[data-theme] .chip.primary{background:linear-gradient(180deg,#FFDD73,#FFD248 45%,#F2BE2B);border-color:#FFD248;color:#140C00;font-weight:600;box-shadow:0 0 20px rgba(255,200,60,.28)}
:root.tfx-int[data-theme] :is(.po-ib,.tvwbtn,.rep-up,.cmdbtn,.themebtn,.totop,.po-zoom){background:var(--i-boton);border:1px solid var(--i-boton-b);color:var(--gold);box-shadow:none}
:root.tfx-int[data-theme] .po-zoom button{color:var(--gold);background:transparent;border-color:var(--i-boton-b)}
:root.tfx-int[data-theme] :is(.po-ib,.tvwbtn,.rep-up,.cmdbtn,.themebtn,.totop):hover,:root.tfx-int[data-theme] .po-zoom button:hover{background:#FFD248;border-color:#FFD248;color:#140C00}
html.tfx-int .chip:hover{border-color:var(--gold)}

/* Menú lateral de la sala */
#tfxLado{position:fixed;left:0;top:0;bottom:0;width:var(--lado);z-index:40;box-sizing:border-box;padding:22px 14px;display:flex;flex-direction:column;gap:24px;
  background:var(--i-lado);border-right:1px solid var(--line);font-family:var(--f-body);overflow-y:auto}
#tfxLado .marca{display:flex;align-items:center;gap:10px;padding:0 8px;color:var(--ink);text-decoration:none;font-weight:700;font-size:17px}
#tfxLado .marca small{display:block;font-size:15px;font-weight:400;color:var(--muted)}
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
#tfxLado nav>a{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 12px;border-radius:10px;text-decoration:none;font-size:16px;font-weight:500;color:var(--ink)}
#tfxLado nav>a:hover{background:var(--soft);color:var(--ink)}
#tfxLado nav>a.on{font-weight:700}
#tfxLado nav>a small{color:var(--muted);font-size:13px}
#tfxLado .sub{display:flex;flex-direction:column;gap:2px;margin:2px 0 6px 12px;padding-left:10px;border-left:1px solid var(--line)}
#tfxLado .sub button{all:unset;cursor:pointer;padding:8px 10px;border-radius:8px;font:500 15px var(--f-body);color:var(--ink)}
#tfxLado .sub button:hover{color:var(--ink);background:var(--soft)}
#tfxLado .sub button[aria-current="true"]{color:var(--ink);background:var(--i-act);font-weight:700}
#tfxLado .sub button:focus-visible,#tfxLado a:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
#tfxLado .plan{margin-top:auto;border:1px solid var(--line);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:4px}
#tfxLado .plan span{font-size:13px;font-weight:600;color:var(--muted)}
#tfxLado .plan b{font-weight:700;color:var(--ink)}
#tfxLado .plan .cuenta{margin-top:4px;font-size:13px;font-weight:600;color:var(--ink);text-decoration:none}
#tfxLado .plan .cuenta:hover{text-decoration:underline}
#tfxLado .salir{margin:10px 0 0}
#tfxLado .salir button{width:100%;background:transparent;border:1px solid var(--line);border-radius:10px;padding:10px 12px;color:var(--muted);font:600 14px "Schibsted Grotesk",Arial,sans-serif;cursor:pointer;text-align:left}
#tfxLado .salir button:hover{color:var(--ink);border-color:var(--line-strong)}

#tfxLado .idioma{display:inline-flex;gap:2px;margin:0;padding:3px;border:1px solid var(--line);border-radius:999px;align-self:flex-start;flex:none}
#tfxLado .idioma button{min-width:34px;height:30px;border:0;border-radius:999px;padding:0 8px;background:transparent;color:var(--muted);font:600 13px var(--f-body);cursor:pointer}
#tfxLado .idioma button[aria-pressed="true"]{background:var(--i-act);color:var(--ink)}
#tfxLado .nota{margin:0;padding:0 8px;font:13px/1.5 var(--f-body);color:var(--muted)}
html.tfx-corto #tfxLado .idioma,html.tfx-corto #tfxLado .nota{display:none}

/* La barra de la terminal queda como franja arriba del contenido */
html.tfx-int body{padding-left:var(--lado)}
html.tfx-int .top{background:transparent;border-bottom:1px solid var(--line);backdrop-filter:none;-webkit-backdrop-filter:none;transition:background .2s}
/* Al bajar, la franja se vuelve sólida para que el contenido no se lea por debajo. Sin backdrop-filter: movería el botón flotante de TradingView */
html.tfx-int.tfx-baja .top{background:var(--panel);box-shadow:0 12px 30px -18px rgba(0,0,0,.6)}
html.tfx-int .top .brand,html.tfx-int #groups{display:none!important}
html.tfx-int .top-in{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding-block:10px;max-width:none}
html.tfx-int .tools{display:flex;align-items:center;gap:10px;flex:1;min-width:0;order:2}
html.tfx-int .nextpill{order:-1;margin-right:auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:500 15px var(--f-body);color:var(--i-text-2);background:none;border:0;padding:0}
html.tfx-int .themebtn{order:3}
html.tfx-int .tvwbtn{order:2}
html.tfx-int #menu{display:flex;justify-content:flex-start;background:none;border:0;border-top:1px solid var(--line);border-radius:0;gap:6px;padding:10px 24px;max-width:none;zoom:var(--ui)}
html.tfx-int #menu.solo{display:none}
html.tfx-int #menu a{font:500 15px var(--f-body);color:var(--ink);border:1px solid var(--i-cb);border-radius:999px;padding:8px 15px}
html.tfx-int .tk b{font-size:14px}
html.tfx-int main{max-width:none}

/* Animación de carga: el rayo se dibuja mientras llegan los datos; se va sola con el evento tfx-listo */
#tfxCarga{position:fixed;top:0;right:0;bottom:0;left:var(--lado);z-index:35;display:grid;place-items:center;background:var(--bg);transition:opacity .35s ease,visibility .35s}
#tfxCarga.fuera{opacity:0;visibility:hidden}
#tfxCarga div{display:flex;flex-direction:column;align-items:center;gap:18px;font:600 15px var(--f-body);color:var(--i-text-2)}
#tfxCarga svg{width:54px;height:62px;overflow:visible}
#tfxCarga path{fill:none;stroke:var(--gold);stroke-width:7;stroke-linejoin:round;stroke-dasharray:90;stroke-dashoffset:90;animation:tfxRayo 1.4s ease-in-out infinite}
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
  html.tfx-int .top{min-width:0}
  html.tfx-int #menu{box-sizing:border-box;min-width:0;width:calc(100vw / var(--ui,1));max-width:100%;overflow-x:auto;padding:10px 14px}
  html.tfx-int #menu a{flex:none}
  html.tfx-corto #tfxLado .idioma{display:inline-flex}
}
@media (max-width:560px){html.tfx-int .lvl5.lab,html.tfx-int .gscale{font-size:11px;gap:4px;letter-spacing:-.02em!important}}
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
  function baja(){d.classList.toggle('tfx-baja',window.scrollY>6);}
  window.addEventListener('scroll',baja,{passive:true});baja();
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

export const cargando = (idioma: Idioma) => `<div id="tfxCarga" role="status" aria-live="polite"><div><svg viewBox="-4 -6 172 238" aria-hidden="true"><path pathLength="90" d="M160 2 L24 82 L71 121 Q77 127 72 134 L4 223 L144 131 L97 92 Q91 86 96 79 Z"></path></svg><span class="barra"><i></i></span><span>${traductor(idioma)("Cargando la terminal", "Loading the terminal")}</span></div></div>`;

const RAYO = `<svg viewBox="-1.5 -3.5 167 233" aria-hidden="true"><path d="M160 2 L24 82 L71 121 Q77 127 72 134 L4 223 L144 131 L97 92 Q91 86 96 79 Z" fill="var(--gold)"></path></svg>`;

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
<div class="cabeza"><a class="marca" href="/inicio">${RAYO}<span>TFX Academy<small>Terminal</small></span></a><button type="button" id="tfxPlegar" class="plegar" aria-controls="tfxLado" aria-expanded="true" aria-label="${t("Ocultar menú", "Hide menu")}" title="${t("Ocultar menú", "Hide menu")}"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 4v16" stroke="currentColor" stroke-width="1.8"/><path d="m15.5 10-2 2 2 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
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

/* Iconos animados por temática: cambian según el calendario o el evento principal del kiosko. */
(function () {
  'use strict';
  var T = window.TEC; if (!T) return;
  var H = T.H, $ = T.$;
  var i, a;

  var svg = function (key, body) { return '<svg class="ticon ti-' + key + '" viewBox="0 0 120 120" aria-hidden="true">' + body + '</svg>'; };
  var spark = function (x, y, r, cls, fill) {
    var k = r * 0.22;
    return '<path class="' + cls + '" fill="' + fill + '" d="M' + x + ' ' + (y - r) + 'Q' + (x + k) + ' ' + (y - k) + ' ' + (x + r) + ' ' + y + 'Q' + (x + k) + ' ' + (y + k) + ' ' + x + ' ' + (y + r) +
      'Q' + (x - k) + ' ' + (y + k) + ' ' + (x - r) + ' ' + y + 'Q' + (x - k) + ' ' + (y - k) + ' ' + x + ' ' + (y - r) + 'Z"/>';
  };
  var ring = function (n, fn) { var s = ''; for (i = 0; i < n; i++) s += fn(i * 360 / n, i); return s; };

  var ART = {
    /* clásico: destellos > pan > cerveza > montaña, cambian cada 10 s */
    base: function () {
      var around = spark(104, 22, 12, 'ti-twinkle', '#fff3dc') + spark(14, 30, 9, 'ti-twinkle ti-d2', '#e3c08a') + spark(108, 70, 7, 'ti-twinkle ti-d1', '#c98a62');
      var slide = function (n, body) { return '<g class="tslide s' + n + '">' + body + '</g>'; };
      var stars = spark(54, 64, 44, 'ti-pulse', '#e3c08a') + spark(54, 64, 22, 'ti-pulse ti-d1', '#fff3dc') + spark(96, 30, 18, 'ti-twinkle', '#fff3dc') + spark(24, 24, 11, 'ti-twinkle ti-d2', '#e3c08a') + spark(97, 94, 10, 'ti-twinkle ti-d1', '#c98a62');
      var steam = [40, 60, 80].map(function (x, n) { return '<path class="ti-steam ti-d' + n + '" d="M' + x + ' 42q-9-9 0-17t0-17" stroke="#fff8ea" stroke-width="5" fill="none" stroke-linecap="round"/>'; }).join('');
      var bread = steam + '<g class="ti-bob"><ellipse cx="60" cy="82" rx="48" ry="31" fill="#c7823f"/><path d="M17 76Q28 50 60 50T103 76Q82 94 60 94T17 76Z" fill="#f3d9a6"/><path d="M60 52Q42 68 34 90M60 52Q56 74 58 93M60 52Q76 70 84 90M60 52Q30 58 20 74M60 52Q90 58 101 74" stroke="#c7823f" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>' + around;
      var beer = '<path d="M82 54h8a15 18 0 0 1 0 36h-8" stroke="#fff3dc" stroke-width="8" fill="none"/><rect x="28" y="42" width="56" height="70" rx="10" fill="#e8a93a"/><path d="M42 56v42M56 56v42M70 56v42" stroke="#f6c766" stroke-width="5" stroke-linecap="round"/>' +
        [[40, 100, 4], [57, 104, 3], [72, 98, 5]].map(function (c, n) { return '<circle class="ti-rise ti-d' + n + '" cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="#fff3dc"/>'; }).join('') +
        '<g class="ti-bounce"><circle cx="38" cy="40" r="14" fill="#fff8ea"/><circle cx="57" cy="33" r="18" fill="#fff8ea"/><circle cx="76" cy="40" r="13" fill="#fff8ea"/></g>' + around;
      var hill = '<circle class="ti-sunrise" cx="86" cy="42" r="17" fill="#ffd98e"/><path d="M2 106L46 40L90 106Z" fill="#b09b84"/><path d="M46 40L32 61l9-3 5 7 6-8 9 4Z" fill="#fff8ea"/><path d="M42 106L82 60L118 106Z" fill="#7d6956"/><path d="M0 106H120" stroke="#e3c08a" stroke-width="5" stroke-linecap="round"/>' +
        '<g class="ti-cloud"><ellipse cx="30" cy="28" rx="20" ry="8" fill="#fff" opacity=".85"/><ellipse cx="40" cy="22" rx="12" ry="8" fill="#fff" opacity=".85"/></g>' + around;
      return slide(0, stars) + slide(1, bread) + slide(2, beer) + slide(3, hill);
    },
    /* fiestas patrias: bandera ondeando */
    patrias: function () {
      return '<rect x="16" y="14" width="6" height="96" rx="3" fill="#e8d3a8"/><circle cx="19" cy="12" r="6" fill="#f4c95d"/><g class="ti-wave">' +
        '<path d="M22 22q14-8 28 0v46q-14-8-28 0z" fill="#0f7a3f"/><path d="M50 22q14 8 28 0v46q-14 8-28 0z" fill="#fff"/><path d="M78 22q14-8 28 0v46q-14-8-28 0z" fill="#c8102e"/><circle cx="64" cy="48" r="7" fill="#9a6b2f"/></g>';
    },
    /* Día de Muertos: flor de cempasúchil */
    muertos: function () {
      var petals = function (n, rx, ry, off, fill) { return ring(n, function (g) { return '<ellipse cx="60" cy="' + (60 - off) + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" transform="rotate(' + g + ' 60 60)"/>'; }); };
      return '<g class="ti-spin">' + petals(14, 11, 22, 32, '#ff8c1a') + '</g><g class="ti-spin ti-rev">' + petals(10, 10, 18, 21, '#ffb02e') + '</g><g class="ti-pulse">' + petals(8, 8, 12, 10, '#ffd43b') + '<circle cx="60" cy="60" r="9" fill="#d9480f"/></g>';
    },
    /* Navidad: árbol con luces */
    navidad: function () {
      var lights = [[60, 36, '#ff5d5d'], [48, 54, '#ffd43b'], [72, 56, '#74c0fc'], [38, 76, '#74c0fc'], [60, 72, '#ff5d5d'], [82, 78, '#ffd43b'], [50, 90, '#ffd43b'], [74, 92, '#ff5d5d']];
      return '<rect x="52" y="96" width="16" height="18" rx="2" fill="#8a5a3b"/><path d="M60 16L86 52H74L96 78H82L104 100H16L38 78H24L46 52H34Z" fill="#2e7d4f"/>' +
        lights.map(function (l, n) { return '<circle class="ti-blink ti-d' + (n % 3) + '" cx="' + l[0] + '" cy="' + l[1] + '" r="5" fill="' + l[2] + '"/>'; }).join('') + spark(60, 16, 15, 'ti-pulse', '#ffe066');
    },
    /* Año Nuevo: fuegos artificiales */
    ano: function () {
      var burst = function (x, y, r, color, cls) { return '<g class="ti-burst ' + cls + '" style="transform-origin:' + x + 'px ' + y + 'px">' + ring(10, function (g) { return '<path d="M' + x + ' ' + (y - r * 0.35) + 'V' + (y - r) + '" stroke="' + color + '" stroke-width="5" stroke-linecap="round" transform="rotate(' + g + ' ' + x + ' ' + y + ')"/>'; }) + '</g>'; };
      return burst(44, 52, 36, '#ffd43b', '') + burst(88, 36, 24, '#ff6b9d', 'ti-d1') + burst(80, 86, 28, '#74c0fc', 'ti-d2');
    },
    /* feria: rueda de la fortuna */
    feria: function () {
      var colors = ['#ff6b6b', '#ffd43b', '#69db7c', '#74c0fc'];
      return '<path d="M60 56L34 112M60 56L86 112M28 112H92" stroke="#e8d3a8" stroke-width="6" fill="none" stroke-linecap="round"/><g class="ti-spin" style="transform-origin:60px 56px"><circle cx="60" cy="56" r="42" fill="none" stroke="#fff3dc" stroke-width="4"/>' +
        ring(8, function (g, n) { return '<g transform="rotate(' + g + ' 60 56)"><path d="M60 56V14" stroke="#fff3dc" stroke-width="2.5"/><circle cx="60" cy="14" r="8" fill="' + colors[n % 4] + '"/></g>'; }) + '</g><circle cx="60" cy="56" r="7" fill="#c98a62"/>';
    },
    /* concierto: notas musicales */
    concierto: function () {
      return '<g class="ti-bounce"><path d="M40 90V38l46-12v50" stroke="#fff3dc" stroke-width="7" fill="none" stroke-linejoin="round"/><path d="M40 50l46-12" stroke="#fff3dc" stroke-width="7"/><ellipse cx="29" cy="91" rx="15" ry="11" fill="#e3c08a"/><ellipse cx="75" cy="78" rx="15" ry="11" fill="#e3c08a"/></g>' +
        '<g class="ti-bounce ti-d1"><path d="M101 112V84q10 3 12 13" stroke="#ff8fab" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="94" cy="111" r="8" fill="#ff8fab"/></g>' + spark(18, 28, 12, 'ti-twinkle', '#ffd43b');
    },
    /* deportivo: bandera de meta */
    deportivo: function () {
      var s = '', r, c;
      for (r = 0; r < 3; r++) for (c = 0; c < 4; c++) s += '<rect x="' + (26 + c * 20) + '" y="' + (20 + r * 18) + '" width="20" height="18" fill="' + ((r + c) % 2 ? '#222' : '#fff') + '"/>';
      return '<rect x="18" y="14" width="7" height="98" rx="3" fill="#e8d3a8"/><g class="ti-wave">' + s + '</g>';
    },
    /* cultural: máscaras de teatro */
    cultural: function () {
      var mask = function (x, y, fill, mouth) { return '<path d="M' + x + ' ' + y + 'h50v28q0 30-25 38q-25-8-25-38z" fill="' + fill + '"/><circle cx="' + (x + 15) + '" cy="' + (y + 22) + '" r="5" fill="#2e2a27"/><circle cx="' + (x + 35) + '" cy="' + (y + 22) + '" r="5" fill="#2e2a27"/><path d="M' + (x + 13) + ' ' + (y + mouth[0]) + 'q12 ' + mouth[1] + ' 24 0" stroke="#2e2a27" stroke-width="5" fill="none" stroke-linecap="round"/>'; };
      return '<g class="ti-swing ti-rev">' + mask(58, 38, '#c98a62', [50, -14]) + '</g><g class="ti-swing">' + mask(14, 16, '#f0dcb8', [40, 16]) + '</g>';
    },
    /* gastronómico: tarro con burbujas */
    gastro: function () {
      return '<path d="M86 48h8a16 18 0 0 1 0 36h-8" stroke="#fff3dc" stroke-width="8" fill="none"/><rect x="26" y="36" width="62" height="74" rx="10" fill="#e8a93a"/>' +
        [[42, 96, 5], [60, 100, 4], [74, 94, 6], [52, 98, 3]].map(function (b, n) { return '<circle class="ti-rise ti-d' + (n % 3) + '" cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '" fill="#fff3dc"/>'; }).join('') +
        '<g class="ti-bounce"><circle cx="38" cy="34" r="15" fill="#fff8ea"/><circle cx="58" cy="28" r="18" fill="#fff8ea"/><circle cx="78" cy="35" r="14" fill="#fff8ea"/></g>';
    }
  };

  /* piezas de la animación extra de cada tema */
  var fall = function (pts, shape) { return pts.map(function (p, n) { return '<g transform="translate(' + p[0] + ' ' + p[1] + ')"><g class="ti-fall ti-d' + (n % 3) + '">' + shape(n) + '</g></g>'; }).join(''); };
  var pop = function (x, y, r, color, cls) { return '<g class="ti-burst ' + cls + '" style="transform-origin:' + x + 'px ' + y + 'px">' + ring(8, function (g) { return '<path d="M' + x + ' ' + (y - r * 0.4) + 'V' + (y - r) + '" stroke="' + color + '" stroke-width="4" stroke-linecap="round" transform="rotate(' + g + ' ' + x + ' ' + y + ')"/>'; }) + '</g>'; };
  var EXTRA = {
    /* cohetes tricolor y confeti */
    patrias: function () { var c = ['#0f7a3f', '#ffffff', '#c8102e']; return { over: pop(96, 96, 22, '#ff4d5e', 'ti-d1') + pop(52, 100, 18, '#35c46b', 'ti-d2') + fall([[40, 4], [66, 0], [92, 6], [112, 14], [8, 70], [76, 74]], function (n) { return '<rect width="6" height="9" rx="1" fill="' + c[n % 3] + '"/>'; }) }; },
    /* velas encendidas y pétalos cayendo */
    muertos: function () {
      var candle = function (x, cls) { return '<rect x="' + x + '" y="92" width="12" height="26" rx="2" fill="#f6efe2"/><path d="M' + (x + 6) + ' 92v-5" stroke="#5a4636" stroke-width="2"/><g class="ti-flame ' + cls + '"><path d="M' + (x + 6) + ' 70q9 11 0 18q-9-7 0-18z" fill="#ffb02e"/><circle cx="' + (x + 6) + '" cy="83" r="3" fill="#fff3a0"/></g>'; };
      return { over: candle(0, '') + candle(108, 'ti-d1') + fall([[24, 2], [92, 8], [58, -6], [8, 36], [110, 34]], function () { return '<ellipse rx="4" ry="7" fill="#ff9f1c"/>'; }) };
    },
    /* nevada */
    navidad: function () { return { over: fall([[14, 6], [34, 28], [96, 4], [110, 40], [10, 62], [86, 22], [24, -4], [104, 70], [72, 0]], function (n) { return '<circle r="' + (n % 2 ? 3 : 4) + '" fill="#fff"/>'; }) }; },
    /* brindis */
    ano: function () {
      var glass = function (x, cls) { return '<g class="ti-clink ' + cls + '"><path d="M' + x + ' 76h18q0 24-9 24t-9-24z" fill="#ffe9a8" stroke="#fff" stroke-width="2"/><path d="M' + (x + 9) + ' 100v15M' + (x + 1) + ' 116h16" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>'; };
      return { over: glass(6, '') + glass(28, 'ti-rev') + spark(27, 66, 10, 'ti-twinkle', '#fff3a0') };
    },
    /* globos que suben */
    feria: function () {
      var b = function (x, color, cls) { return '<g class="ti-float ' + cls + '"><ellipse cx="' + x + '" cy="92" rx="10" ry="13" fill="' + color + '"/><path d="M' + x + ' 105q-5 7 0 14" stroke="#fff3dc" stroke-width="1.5" fill="none"/></g>'; };
      return { over: b(9, '#ff6b9d', '') + b(112, '#74c0fc', 'ti-d2') + b(104, '#ffd43b', 'ti-d1') };
    },
    /* ecualizador */
    concierto: function () { var c = ['#74c0fc', '#69db7c', '#ffd43b', '#ff8fab']; return { over: c.map(function (col, n) { return '<rect class="ti-eq ti-d' + (n % 3) + '" x="' + (40 + n * 9) + '" y="96" width="6" height="22" rx="2" fill="' + col + '"/>'; }).join('') }; },
    /* balón rodando */
    deportivo: function () { return { over: '<g class="ti-roll"><circle cx="40" cy="102" r="14" fill="#fff" stroke="#222" stroke-width="2"/><path d="M40 94l8 6-3 9h-10l-3-9z" fill="#222"/><path d="M40 94v-6M48 100l5-2M45 109l3 6M35 109l-3 6M32 100l-5-2" stroke="#222" stroke-width="2"/></g>' }; },
    /* reflector de escenario */
    cultural: function () { return { under: '<path class="ti-beam" d="M60 -8L22 120H98Z" fill="#ffe680" opacity=".3"/>', over: spark(100, 22, 11, 'ti-twinkle', '#ffe680') + spark(18, 100, 9, 'ti-twinkle ti-d2', '#fff3dc') }; },
    /* taco */
    gastro: function () { return { shift: -12, over: '<g class="ti-bob"><circle cx="84" cy="94" r="8" fill="#5cb85c"/><circle cx="96" cy="89" r="8" fill="#e5533d"/><circle cx="108" cy="95" r="8" fill="#5cb85c"/><path d="M70 116a26 28 0 0 1 52 0z" fill="#f2c14e" stroke="#c98a2e" stroke-width="2"/></g>' }; }
  };

  function icon(key) {
    var k = ART[key] ? key : 'base', art = ART[k](), x = EXTRA[k] ? EXTRA[k]() : null;
    if (x) {
      if (k === 'muertos') art = '<g transform="translate(60 54) scale(.84) translate(-60 -60)">' + art + '</g>';
      if (x.shift) art = '<g transform="translate(' + x.shift + ' 0)">' + art + '</g>';
      art = (x.under || '') + art + (x.over || '');
    }
    return svg(k, art);
  }

  /* encabezado: sustituye el icono, salvo que exista un logo propio cargado en Gestión > Sitio */
  H.themed = function (key) {
    a = $('.brand'); if (!a) return;
    var old = a.querySelector('svg');
    if (old && old.classList.contains('ti-' + key)) return;
    var box = document.createElement('div'); box.innerHTML = icon(key);
    if (old) a.replaceChild(box.firstChild, old); else a.insertBefore(box.firstChild, a.firstChild);
    if (H.refreshBrand) H.refreshBrand();
  };
  H.heroIcon = function (key) { return '<div class="hero-icon">' + icon(key) + '</div>'; };

  /* el icono clásico alterna destellos, pan, cerveza y montaña */
  var slide = 0, root = document.documentElement;
  root.setAttribute('data-slide', 0);
  setInterval(function () { slide = (slide + 1) % 4; root.setAttribute('data-slide', slide); }, 10000);

  var splash = $('.splash-logo');
  if (splash) { var b = document.createElement('div'); b.className = 'splash-logo'; b.innerHTML = icon(T.iconKey()); splash.parentNode.replaceChild(b, splash); }
  H.themed(T.iconKey());
  T.icon = icon;
})();

/* Mapa interactivo ligero (sin librerías) + ilustraciones generadas.
   Usa mosaicos de OpenStreetMap cuando hay internet; sin internet muestra un mapa esquemático
   con los mismos marcadores, así la demostración nunca se queda en blanco. */
(function () {
  'use strict';
  var uid = 0;
  var PAL = [
    ['#ffd89b', '#f6a15a', '#c8553d', '#7a2e2a'],
    ['#bfe3f2', '#f7e6c4', '#6aa56b', '#2e6b4a'],
    ['#f9c784', '#e8734a', '#8c3b3b', '#4a2a3a'],
    ['#cfe8d5', '#e7f0c3', '#8ab661', '#3e7d4f'],
    ['#f2d7ee', '#f7b7a3', '#b86a6a', '#6a3a4a'],
    ['#d3e0f5', '#f0e1c8', '#9a7b5a', '#5a4632']
  ];

  function hash(s) { s = String(s); var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

  /* ---------- Iconos Material (Android) ---------- */
  var EMO = {
    'ℹ': 'info', '←': 'arrow_back', '→': 'chevron_right', '↗': 'chevron_right', '↺': 'restart_alt', '⌄': 'keyboard_arrow_down',
    '☀': 'wb_sunny', '♡': 'favorite_border', '♥': 'favorite', '⚕': 'medical_services', '⚙': 'settings', '⚠': 'warning',
    '⛰': 'landscape', '⛶': 'fullscreen', '✅': 'check', '✕': 'close', '✨': 'auto_awesome', '➕': 'add', '⬇': 'download', '⭐': 'star',
    '🌄': 'landscape', '🌎': 'public', '🌐': 'public', '🍞': 'bakery_dining', '🍻': 'sports_bar', '🎡': 'celebration', '🎤': 'music_note',
    '🎪': 'festival', '🎭': 'theater_comedy', '🎯': 'my_location', '🏁': 'sports_score', '🏛': 'account_balance', '🏜': 'terrain',
    '🏠': 'home', '🏢': 'business', '🏪': 'store', '🐎': 'pool', '👤': 'person', '💙': 'favorite', '💬': 'chat', '📄': 'article',
    '📅': 'event', '📊': 'bar_chart', '📍': 'place', '📘': 'thumb_up', '📞': 'call', '📷': 'photo_camera', '📸': 'photo_camera', '💆': 'spa', '🍽': 'restaurant',
    '🔎': 'search', '🔗': 'link', '🕒': 'schedule', '🖨': 'print', '🗂': 'folder', '🗑': 'delete', '🗓': 'event', '🗺': 'map',
    '🚶': 'directions_walk', '🛍': 'storefront', '🛏': 'hotel', '🥾': 'hiking', '🧭': 'explore', '🧮': 'calculate', '🧳': 'luggage',
    '‹': 'chevron_left', '›': 'chevron_right', '📲': 'install_mobile', '🎨': 'palette', '🌙': 'dark_mode'
  };
  function iconPath(k) { var n = EMO[k] || k; return (window.ICONS || {})[n]; }
  function svg(k, cls) {
    var d = iconPath(k); if (!d) return '';
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  var EMORE = new RegExp('(' + Object.keys(EMO).sort(function (a, b) { return b.length - a.length; }).map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')️?', 'g');
  var EMOSTRIP = new RegExp(EMORE.source + '\\s*', 'g');
  /* Convierte emojis del HTML en íconos SVG, sin tocar etiquetas, textarea ni option */
  function E(html) {
    var parts = String(html).split(/(<textarea[\s\S]*?<\/textarea>|<option[\s\S]*?<\/option>|<script[\s\S]*?<\/script>|<[^>]+>)/);
    for (var i = 0; i < parts.length; i++) {
      var s = parts[i];
      if (i % 2 === 0) parts[i] = s.replace(EMORE, function (m, k) { return svg(k); });
      else if (s.indexOf('<option') === 0) parts[i] = s.replace(EMOSTRIP, '');
    }
    return parts.join('');
  }
  (function () {
    var d = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
    if (!d || !d.set) return;
    Object.defineProperty(Element.prototype, 'innerHTML', { get: d.get, configurable: true, set: function (v) { d.set.call(this, typeof v === 'string' ? E(v) : v); } });
  })();

  function scene(seed, emoji) {
    var p = PAL[seed % PAL.length], id = 'g' + (++uid), o = (seed * 13) % 50, ip = iconPath(emoji);
    return '<svg class="scene" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p[0] + '"/><stop offset="1" stop-color="' + p[1] + '"/></linearGradient></defs>' +
      '<rect width="400" height="240" fill="url(#' + id + ')"/>' +
      '<circle cx="' + (300 - o) + '" cy="' + (60 + o / 2) + '" r="' + (28 + o / 4) + '" fill="#fff" opacity=".55"/>' +
      '<path d="M0 170 Q 90 ' + (110 + o) + ' 190 160 T 400 150 V240 H0Z" fill="' + p[2] + '" opacity=".9"/>' +
      '<path d="M0 200 Q 120 ' + (150 + o / 2) + ' 240 195 T 400 185 V240 H0Z" fill="' + p[3] + '"/>' +
      (ip ? '<g transform="translate(160 78) scale(3.33)" fill="#fff" fill-opacity=".94"><path d="' + ip + '"/></g>' : '') + '</svg>';
  }

  /* Paisaje animado de respaldo para el hero (se muestra siempre; el video lo cubre si existe). */
  function heroSVG(h) {
    h = h || {};
    var sky = h.sky || ['#2e2a27', '#8a5a3c', '#ecd2a4'], far = h.far || '#8a3a3a', mid = h.mid || '#5a2a3a', near = h.near || '#2f4a3a', ground = h.ground || '#162a20', sun = h.sun || '#fff4cf';
    return '<svg class="hero-art" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<defs>' +
      '<linearGradient id="hsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sky[0] + '"/><stop offset=".45" stop-color="' + sky[1] + '"/><stop offset="1" stop-color="' + sky[2] + '"/></linearGradient>' +
      '<radialGradient id="hsun"><stop offset="0" stop-color="#fff6d6"/><stop offset=".4" stop-color="#ffd27a" stop-opacity=".9"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<rect width="1600" height="900" fill="url(#hsky)"/>' +
      '<g class="stars" fill="#fff"><circle cx="200" cy="90" r="2"/><circle cx="520" cy="150" r="1.6"/><circle cx="880" cy="70" r="2"/><circle cx="1240" cy="130" r="1.8"/><circle cx="1480" cy="60" r="2"/><circle cx="700" cy="40" r="1.5"/></g>' +
      '<circle class="sun" cx="1120" cy="470" r="260" fill="url(#hsun)"/><circle cx="1120" cy="470" r="70" fill="' + sun + '"/>' +
      '<g class="cloud c1" fill="#fff" opacity=".35"><ellipse cx="300" cy="230" rx="140" ry="26"/><ellipse cx="380" cy="212" rx="90" ry="22"/></g>' +
      '<g class="cloud c2" fill="#fff" opacity=".28"><ellipse cx="1000" cy="170" rx="170" ry="28"/><ellipse cx="1080" cy="150" rx="100" ry="22"/></g>' +
      '<g class="cloud c3" fill="#fff" opacity=".22"><ellipse cx="640" cy="320" rx="120" ry="20"/></g>' +
      '<g class="birds" stroke="#2e2a27" stroke-width="3" fill="none" stroke-linecap="round"><path d="M0 0q14 -14 28 0q14 -14 28 0"/><path d="M60 24q10 -10 20 0q10 -10 20 0"/><path d="M-40 30q8 -8 16 0q8 -8 16 0"/></g>' +
      '<path class="m1" d="M0 640 L220 470 L360 560 L560 380 L760 560 L960 430 L1180 600 L1400 450 L1600 580 V900 H0Z" fill="' + far + '" opacity=".85"/>' +
      '<path class="m2" d="M0 700 L260 560 L420 650 L700 470 L980 660 L1260 540 L1600 690 V900 H0Z" fill="' + mid + '"/>' +
      '<path class="m3" d="M0 780 Q 300 700 600 760 T 1200 740 T 1600 770 V900 H0Z" fill="' + near + '"/>' +
      '<g fill="#1f3a2c"><path d="M120 780q-4 -70 8 -110q12 40 8 110z"/><path d="M80 790q-30 -50 -26 -90q22 30 34 90z"/><path d="M170 790q30 -50 26 -90q-22 30 -34 90z"/>' +
      '<path d="M1380 790q-4 -70 8 -110q12 40 8 110z"/><path d="M1340 800q-30 -50 -26 -90q22 30 34 90z"/><path d="M1430 800q30 -50 26 -90q-22 30 -34 90z"/></g>' +
      '<path d="M0 830 Q 400 790 800 830 T 1600 820 V900 H0Z" fill="' + ground + '"/></svg>';
  }

  /* ---------------- Mapa ---------------- */
  function MiniMap(el, o) {
    o = o || {};
    this.el = el; this.z = o.z || 14; this.c = { lat: o.lat || 32.5725, lon: o.lon || -116.6255 };
    this.minZ = 9; this.maxZ = 18; this.onTap = null; this.tiles = {}; this.pins = []; this.lines = [];
    this.ptrs = {}; this.nptr = 0; this.moved = false; this.lw = 0; this.ok = 0; this.bad = 0; this.w = 0; this.h = 0;
    el.classList.add('mm');
    el.innerHTML = '<div class="mm-bg"></div><div class="mm-tiles"></div><svg class="mm-lines"></svg><div class="mm-pins"></div>' +
      '<div class="mm-ctl"><button type="button" data-z="1" aria-label="+">+</button><button type="button" data-z="-1" aria-label="−">−</button></div>' +
      '<div class="mm-attr">© OpenStreetMap</div><div class="mm-off" hidden></div>';
    this.tl = el.querySelector('.mm-tiles'); this.pl = el.querySelector('.mm-pins');
    this.sv = el.querySelector('.mm-lines'); this.off = el.querySelector('.mm-off');
    var self = this;
    el.querySelector('.mm-ctl').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (b) self.zoomBy(parseInt(b.dataset.z, 10));
    });
    el.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.pin') || e.target.closest('.mm-ctl')) return;
      self.ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; self.nptr++;
      self.moved = false; self.sx = e.clientX; self.sy = e.clientY;
      if (self.nptr === 2) self.pd = self.dist();
    });
    el.addEventListener('pointermove', function (e) {
      var prev = self.ptrs[e.pointerId]; if (!prev) return;
      var p = { x: e.clientX, y: e.clientY }; self.ptrs[e.pointerId] = p;
      if (self.nptr === 1) {
        if (!self.moved && Math.hypot(p.x - self.sx, p.y - self.sy) < 6) return;
        if (!self.moved) { self.moved = true; try { el.setPointerCapture(e.pointerId); } catch (x) {} }
        self.pan(p.x - prev.x, p.y - prev.y);
      } else if (self.nptr === 2) {
        self.moved = true;
        var d = self.dist(), r = d / (self.pd || d), m = self.mid();
        if (r > 1.5) { self.zoomBy(1, m); self.pd = d; } else if (r < 0.66) { self.zoomBy(-1, m); self.pd = d; }
      }
    });
    var up = function (e) {
      if (!self.ptrs[e.pointerId]) return;
      delete self.ptrs[e.pointerId]; self.nptr = Math.max(0, self.nptr - 1);
      if (self.nptr === 0 && !self.moved && self.onTap && e.type === 'pointerup') {
        var r = el.getBoundingClientRect(), g = self.fromScreen(e.clientX - r.left, e.clientY - r.top);
        self.onTap(g.lat, g.lon);
      }
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', function (e) {
      e.preventDefault(); var now = Date.now(); if (now - self.lw < 220) return; self.lw = now;
      var r = el.getBoundingClientRect(); self.zoomBy(e.deltaY < 0 ? 1 : -1, { x: e.clientX - r.left, y: e.clientY - r.top });
    }, { passive: false });
    el.addEventListener('dblclick', function (e) {
      if (e.target.closest('.pin') || e.target.closest('.mm-ctl')) return;
      var r = el.getBoundingClientRect(); self.zoomBy(1, { x: e.clientX - r.left, y: e.clientY - r.top });
    });
    if (window.ResizeObserver) { this.ro = new ResizeObserver(function () { self.render(); }); this.ro.observe(el); }
  }
  var P = MiniMap.prototype;
  P.dist = function () { var k = Object.keys(this.ptrs), a = this.ptrs[k[0]], b = this.ptrs[k[1]]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  P.mid = function () {
    var k = Object.keys(this.ptrs), a = this.ptrs[k[0]], b = this.ptrs[k[1]], r = this.el.getBoundingClientRect();
    return { x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top };
  };
  P.proj = function (lat, lon, z) {
    z = z == null ? this.z : z; var s = 256 * Math.pow(2, z), sin = Math.sin(lat * Math.PI / 180);
    return { x: (lon + 180) / 360 * s, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * s };
  };
  P.unproj = function (x, y, z) {
    z = z == null ? this.z : z; var s = 256 * Math.pow(2, z), n = Math.PI - 2 * Math.PI * y / s;
    return { lat: 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))), lon: x / s * 360 - 180 };
  };
  P.size = function () { var r = this.el.getBoundingClientRect(); this.w = r.width; this.h = r.height; };
  P.toScreen = function (lat, lon) { var p = this.proj(lat, lon), c = this.proj(this.c.lat, this.c.lon); return { x: p.x - c.x + this.w / 2, y: p.y - c.y + this.h / 2 }; };
  P.fromScreen = function (x, y) { var c = this.proj(this.c.lat, this.c.lon); return this.unproj(c.x + x - this.w / 2, c.y + y - this.h / 2); };
  P.pan = function (dx, dy) { var c = this.proj(this.c.lat, this.c.lon); this.c = this.unproj(c.x - dx, c.y - dy); this.render(); };
  P.setView = function (lat, lon, z) { this.c = { lat: lat, lon: lon }; if (z) this.z = Math.max(this.minZ, Math.min(this.maxZ, z)); this.render(); };
  P.zoomBy = function (dz, pt) {
    var nz = Math.max(this.minZ, Math.min(this.maxZ, this.z + dz)); if (nz === this.z) return;
    this.size(); pt = pt || { x: this.w / 2, y: this.h / 2 };
    var g = this.fromScreen(pt.x, pt.y); this.z = nz; var p = this.proj(g.lat, g.lon);
    this.c = this.unproj(p.x - (pt.x - this.w / 2), p.y - (pt.y - this.h / 2)); this.render();
  };
  P.fit = function (pts, pad) {
    this.size(); pad = pad == null ? 70 : pad; if (!pts.length) return;
    if (pts.length === 1) { this.setView(pts[0].lat, pts[0].lon, 15); return; }
    var minLa = 90, maxLa = -90, minLo = 180, maxLo = -180;
    pts.forEach(function (p) { minLa = Math.min(minLa, p.lat); maxLa = Math.max(maxLa, p.lat); minLo = Math.min(minLo, p.lon); maxLo = Math.max(maxLo, p.lon); });
    var z = this.maxZ;
    for (; z > this.minZ; z--) {
      var a = this.proj(maxLa, minLo, z), b = this.proj(minLa, maxLo, z);
      if ((b.x - a.x) <= this.w - 2 * pad && (b.y - a.y) <= this.h - 2 * pad) break;
    }
    var a2 = this.proj(maxLa, minLo, z), b2 = this.proj(minLa, maxLo, z);
    this.z = z; this.c = this.unproj((a2.x + b2.x) / 2, (a2.y + b2.y) / 2, z); this.render();
  };
  /* pins: [{id,lat,lon,emoji,color,label,cls,on}] */
  P.setPins = function (pins) {
    this.pl.innerHTML = ''; this.pins = pins; this.groups = {}; var self = this;
    pins.forEach(function (p) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pin ' + (p.cls || '');
      b.style.setProperty('--c', p.color || '#8a5a3c'); b.setAttribute('aria-label', p.label || '');
      b.innerHTML = '<span class="pin-dot"><b>' + (iconPath(p.emoji) ? svg(p.emoji) : p.emoji) + '</b></span>' + (p.star ? '<span class="pin-star">★</span>' : '') + (p.tag ? '<span class="pin-tag">' + p.tag + '</span>' : '');
      b.addEventListener('click', function (e) { e.stopPropagation(); if (self.onGroup && p.items && p.items.length > 1) self.onGroup(p.items); else if (p.on) p.on(p); });
      if (self.onGroup) b.title = p.label || '';
      self.pl.appendChild(b); p.el = b;
    });
    this.render();
  };
  P.setLines = function (lines) { this.lines = lines || []; this.render(); };
  P.render = function () {
    this.size(); if (!this.w || !this.h) return;
    var w = this.w, h = this.h, z = this.z, c = this.proj(this.c.lat, this.c.lon), left = c.x - w / 2, top = c.y - h / 2;
    var n = Math.pow(2, z), need = {}, self = this;
    var x0 = Math.floor(left / 256), x1 = Math.floor((left + w) / 256), y0 = Math.floor(top / 256), y1 = Math.floor((top + h) / 256);
    for (var tx = x0; tx <= x1; tx++) for (var ty = y0; ty <= y1; ty++) {
      if (ty < 0 || ty >= n) continue;
      var key = z + '/' + tx + '/' + ty; need[key] = 1;
      var img = this.tiles[key];
      if (!img) {
        img = document.createElement('img'); img.className = 'mm-tile'; img.alt = ''; img.draggable = false; img.decoding = 'async';
        img.onload = function () { self.ok++; this.classList.add('ready'); self.updOff(); };
        img.onerror = function () { self.bad++; this.style.display = 'none'; self.updOff(); };
        img.src = 'https://tile.openstreetmap.org/' + z + '/' + (((tx % n) + n) % n) + '/' + ty + '.png';
        this.tl.appendChild(img); this.tiles[key] = img;
      }
      img.style.transform = 'translate(' + Math.round(tx * 256 - left) + 'px,' + Math.round(ty * 256 - top) + 'px)';
    }
    Object.keys(this.tiles).forEach(function (k) { if (!need[k]) { var im = self.tiles[k]; if (im.parentNode) im.parentNode.removeChild(im); delete self.tiles[k]; } });
    if (this.onGroup) { this.cluster(w, h); this.drawLines(w, h, ''); this.bgPos(left, top); return; }
    /* separación: si dos iconos se enciman, el de menor prioridad se corre al hueco libre más cercano */
    var placed = [], leads = '', GAP = 27;
    var rank = function (p) { var c = p.cls || ''; return c.indexOf('sel') > -1 ? 2 : c.indexOf('promo') > -1 ? 1 : 0; };
    var free = function (x, y) { return placed.every(function (q) { return Math.abs(q.x - x) >= GAP || Math.abs(q.y - y) >= GAP + 3; }); };
    this.pins.slice().sort(function (a, b) { return rank(b) - rank(a); }).forEach(function (p) {
      var s = self.toScreen(p.lat, p.lon);
      if (s.x < -60 || s.x > w + 60 || s.y < -80 || s.y > h + 60) { p.el.style.display = 'none'; return; }
      var x = s.x, y = s.y, found = free(x, y);
      for (var r = 1; !found && r <= 4; r++) for (var k = 0; !found && k < r * 8; k++) {
        var a = -Math.PI / 2 + k * Math.PI / (r * 4), tx = s.x + Math.cos(a) * r * GAP, ty = s.y + Math.sin(a) * r * (GAP + 3);
        if (free(tx, ty)) { x = tx; y = ty; found = true; }
      }
      placed.push({ x: x, y: y });
      if (x !== s.x || y !== s.y) leads += '<path d="M' + s.x.toFixed(1) + ' ' + s.y.toFixed(1) + 'L' + x.toFixed(1) + ' ' + (y - 6).toFixed(1) + '" stroke="' + (p.color || '#8a5a3c') + '" stroke-width="2" opacity=".85"/><circle cx="' + s.x.toFixed(1) + '" cy="' + s.y.toFixed(1) + '" r="3.5" fill="' + (p.color || '#8a5a3c') + '" stroke="#fff" stroke-width="1.5"/>';
      p.el.style.display = ''; p.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      p.el.style.zIndex = rank(p) === 2 ? 200 : (rank(p) === 1 ? 100 + Math.round(y / 100) : Math.round(y / 10));
    });
    this.drawLines(w, h, leads); this.bgPos(left, top);
  };
  P.drawLines = function (w, h, extra) {
    var self = this;
    this.sv.setAttribute('viewBox', '0 0 ' + w + ' ' + h); this.sv.setAttribute('width', w); this.sv.setAttribute('height', h);
    var g = '';
    this.lines.forEach(function (ln) {
      var d = ln.pts.map(function (q, i) { var s = self.toScreen(q.lat, q.lon); return (i ? 'L' : 'M') + s.x.toFixed(1) + ' ' + s.y.toFixed(1); }).join('');
      g += '<path d="' + d + '" fill="none" stroke="' + (ln.color || '#8a5a3c') + '" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 11" opacity=".95"/>';
      g += '<path d="' + d + '" fill="none" stroke="' + (ln.color || '#8a5a3c') + '" stroke-width="2" opacity=".55"/>';
    });
    this.sv.innerHTML = g + extra;
  };
  /* fondo esquemático desplazable (cuadrícula) cuando no hay mosaicos */
  P.bgPos = function (left, top) { this.el.firstChild.style.backgroundPosition = (-left % 64).toFixed(0) + 'px ' + (-top % 64).toFixed(0) + 'px'; };
  /* agrupación: los puntos cercanos se unen en uno con el número de opciones; al tocar o acercar el cursor se abre la lista */
  P.cluster = function (w, h) {
    var self = this, R = 36, groups = [], used = {};
    var rank = function (p) { var c = p.cls || ''; return c.indexOf('sel') > -1 ? 2 : c.indexOf('promo') > -1 ? 1 : 0; };
    var put = function (el, x, y, z) { el.style.display = ''; el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; el.style.zIndex = z; };
    this.pins.slice().sort(function (a, b) { return rank(b) - rank(a); }).forEach(function (p) {
      var s = self.toScreen(p.lat, p.lon); p.el.style.display = 'none';
      if (s.x < -40 || s.x > w + 40 || s.y < -40 || s.y > h + 40) return;
      if (rank(p) === 2) { put(p.el, s.x, s.y, 200); return; }
      var g = groups.filter(function (q) { return Math.hypot(q.x - s.x, q.y - s.y) < R; })[0];
      if (g) g.m.push(p); else groups.push({ x: s.x, y: s.y, m: [p] });
    });
    groups.forEach(function (g) {
      if (g.m.length === 1) { put(g.m[0].el, g.x, g.y, rank(g.m[0]) ? 100 : 10); return; }
      var items = [], colors = [], key = g.m.map(function (p) { return p.id; }).join('|');
      g.m.forEach(function (p) { items = items.concat(p.items || []); if (colors.indexOf(p.color) < 0) colors.push(p.color); });
      var b = self.groups[key];
      if (!b) {
        b = self.groups[key] = document.createElement('button'); b.type = 'button'; b.className = 'pin cluster';
        var step = 360 / colors.length;
        b.innerHTML = '<span class="pin-dot" style="background:conic-gradient(' + colors.map(function (c, i) { return c + ' ' + (i * step) + 'deg ' + ((i + 1) * step) + 'deg'; }).join(',') + (colors.length === 1 ? ',' + colors[0] + ' 0deg' : '') + ')"><b>' + items.length + '</b></span>';
        var timer, open = function () { clearTimeout(timer); self.onGroup(b._items, b._pts); };
        b.addEventListener('click', function (e) { e.stopPropagation(); open(); });
        b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') timer = setTimeout(open, 300); });
        b.addEventListener('pointerleave', function () { clearTimeout(timer); });
      }
      b._items = items; b._pts = g.m; b.setAttribute('aria-label', items.length + ' opciones'); if (!b.parentNode) self.pl.appendChild(b);
      used[key] = 1; put(b, g.x, g.y, g.m.some(rank) ? 101 : 20);
    });
    Object.keys(this.groups).forEach(function (k) { if (!used[k] && self.groups[k].parentNode) self.groups[k].parentNode.removeChild(self.groups[k]); });
  };
  P.updOff = function () {
    if (this.ok === 0 && this.bad >= 3) { this.off.hidden = false; this.off.textContent = (window.TecMap.offMsg || 'Mapa esquemático (sin internet)'); }
    else this.off.hidden = true;
  };
  P.destroy = function () { if (this.ro) this.ro.disconnect(); };

  window.TecMap = { MiniMap: MiniMap, scene: scene, heroSVG: heroSVG, hash: hash, offMsg: '', E: E, ic: svg };
})();

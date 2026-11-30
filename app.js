/* Kiosko turístico Tecate Pueblo Mágico – aplicación (sin dependencias, funciona desde archivo local) */
(function () {
  'use strict';
  var D = window.TEC_DATA, M = window.TecMap, MiniMap = M.MiniMap;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var q = new URLSearchParams(location.search);
  ['.tools', '#attract'].forEach(function (sel) { var el = $(sel); el.innerHTML = el.innerHTML; }); // emojis estáticos -> íconos

  var S = {
    lang: store.get('tec_lang', 'es'), font: store.get('tec_font', 0), dark: store.get('tec_dark', null),
    themeMode: store.get('tec_theme', 'auto'), over: store.get('tec_over', {}), site: store.get('tec_site', null) || JSON.parse(JSON.stringify(D.site)),
    sponsor: store.get('tec_sponsor', { on: false, name: '', tagline: '', primary: '#0b6e99', accent: '#f59f00', useColors: true, msg: '', logo: '', start: '', end: '' }),
    custom: store.get('tec_custom', { places: [], events: [] }),
    trip: store.get('tec_trip', { p: [], e: [] }),
    clicks: {}, pclicks: {}, admin: false,
    map: { cats: {}, q: '', sel: null, showEv: false, region: false, trip: false, view: null },
    ex: { cats: {}, q: '' },
    ev: { month: null, day: null, org: 'all', kind: 'all', cat: 'all' },
    route: 'dia', pick: null,
    draft: { name: '', cat: 'comercio', tier: 'basic', desc: '', phone: '', lat: null, lon: null },
    edraft: { title: '', date: '', endDate: '', time: '10:00', place: 'parque', cat: 'cultura', price: 0, mass: false, org: 'municipal', kind: 'feria', attendance: 1000, theme: '' },
    tierSel: 'destacado', calc: { basic: 150, destacado: 40, premium: 10, patrocinador: 3 }
  };
  var _ = function (es, en) { return S.lang === 'en' ? en : es; };
  var L = function (o) { return o && typeof o === 'object' ? (o[S.lang] || o.es) : (o || ''); };

  /* ---------- datos ---------- */
  var okStatus = function (x) { return !x.status || x.status === 'approved'; };
  var withOver = function (p) { var o = S.over[p.id]; return o ? Object.assign({}, p, o) : p; };
  var places = function (all) { var l = D.places.concat(S.custom.places).map(withOver); return all ? l : l.filter(okStatus); };
  var events = function (all) {
    var l = D.events.concat(S.custom.events); if (!all) l = l.filter(okStatus);
    return l.sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });
  };
  var place = function (id) { return places().filter(function (p) { return p.id === id; })[0]; };
  var placeAny = function (id) { return places(true).filter(function (p) { return p.id === id; })[0]; };
  var nf = function () { return ''; };
  /* Ganchos que completan los módulos community.js y admin.js */
  var H = {
    stars: nf, footer: nf, brandLogo: nf, placeAbout: nf, placeEnd: nf, eventExtra: nf, eventInfo: nf, act: nf, admin: nf, onIdle: nf, fotos: null,
    auth: function () { return null; },
    placeInfo: function (p) {
      return '<dl>' + (p.hours ? '<dt>🕒 ' + _('Horario', 'Hours') + '</dt><dd>' + esc(p.hours) + '</dd>' : '') + (p.phone ? '<dt>📞 ' + _('Teléfono', 'Phone') + '</dt><dd>' + esc(p.phone) + '</dd>' : '') +
        '<dt>📍 ' + _('Ubicación', 'Location') + '</dt><dd>' + p.lat.toFixed(4) + ', ' + p.lon.toFixed(4) + '</dd></dl>';
    }
  };
  function promoActive(p) { var r = p.promo; return !!(r && r.on && (!r.until || r.until >= D.today)); }
  function promoTheme(p) { return promoActive(p) && (p.promo.themes || []).indexOf(activeTheme().id) > -1; }
  function promoRank(p) { return promoTheme(p) ? 0 : promoActive(p) ? 1 : 2; }
  function promoBadge(p) {
    if (promoTheme(p)) return '<span class="badge promo">⭐ ' + esc(L(activeTheme().name)) + '</span>';
    return promoActive(p) ? '<span class="badge promo">⭐ ' + _('Promovido', 'Promoted') + '</span>' : '';
  }
  var evt = function (id) { return events().filter(function (e) { return e.id === id; })[0]; };
  var cat = function (id) { return D.cats.filter(function (c) { return c.id === id; })[0] || D.cats[D.cats.length - 1]; };
  var tier = function (id) { return D.tiers.filter(function (t) { return t.id === id; })[0] || D.tiers[0]; };
  var kind = function (id) { return D.eventKinds.filter(function (k) { return k.id === id; })[0] || D.eventKinds[0]; };
  var endOf = function (e) { return e.endDate || e.date; };
  var pd = function (s) { var a = s.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var loc = function () { return S.lang === 'en' ? 'en-US' : 'es-MX'; };
  var dfmt = function (s, o) { return pd(s).toLocaleDateString(loc(), o); };
  var money = function (n) { return n ? '$' + Number(n).toLocaleString('es-MX') + ' MXN' : _('Gratis', 'Free'); };
  var hav = function (a, b) {
    var r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r;
    var x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  };
  var evOn = function (list, day) { return list.filter(function (e) { return e.date <= day && endOf(e) >= day; }); };
  var track = function (p) { S.clicks[p.cat] = (S.clicks[p.cat] || 0) + 1; S.pclicks[p.id] = (S.pclicks[p.id] || 0) + 1; };
  var saveCustom = function () { store.set('tec_custom', S.custom); };
  var saveTrip = function () { store.set('tec_trip', S.trip); updTrip(); };

  function toast(msg) {
    var t = $('#toast'); t.innerHTML = esc(msg); t.hidden = false; t.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); setTimeout(function () { t.hidden = true; }, 250); }, 2600);
  }

  /* ---------- piezas de interfaz ---------- */
  function catName(id) { return L(cat(id).name); }
  function orgBadge(e) { return e.mass ? '<span class="badge org-' + e.org + '">' + (e.org === 'municipal' ? '🏛️ ' + _('Ayuntamiento', 'City Hall') : '🏢 ' + _('Privado', 'Private')) + '</span>' : ''; }
  function tierBadge(p) {
    var h = promoBadge(p);
    if (p.tier === 'destacado' || p.tier === 'premium' || p.tier === 'patrocinador') h += '<span class="badge t-' + p.tier + '">' + esc(L(tier(p.tier).name)) + '</span>';
    if (p.custom) h += '<span class="badge new">' + _('NUEVO', 'NEW') + '</span>';
    else if (p.demo) h += '<span class="badge demo">' + _('EJEMPLO', 'SAMPLE') + '</span>';
    return h;
  }
  function placeCard(p) {
    var c = cat(p.cat), fav = S.trip.p.indexOf(p.id) > -1;
    return '<article class="card" tabindex="0" role="button" data-act="openPlace" data-id="' + p.id + '">' +
      '<div class="card-art">' + sceneFor(p, 0) + '<div class="badges">' + tierBadge(p) + '</div>' +
      '<button class="heart' + (fav ? ' on' : '') + '" data-act="favPlace" data-id="' + p.id + '" aria-label="' + _('Guardar en mi itinerario', 'Save to my itinerary') + '">' + (fav ? '♥' : '♡') + '</button></div>' +
      '<div class="card-body"><span class="chip-cat" style="--c:' + c.color + '">' + c.icon + ' ' + esc(L(c.name)) + '</span>' + H.stars('p:' + p.id) + '<h3>' + esc(L(p.name)) + '</h3><p>' + esc(L(p.desc)) + '</p></div></article>';
  }
  function evArt(e, icon) {
    return (e.photo && /^data:image\//.test(e.photo)) ? '<img class="scene photo" src="' + e.photo + '" alt="">' : M.scene(M.hash(e.id), icon);
  }
  function dateBox(e) {
    var a = pd(e.date), b = pd(endOf(e)), multi = e.date !== endOf(e);
    return '<div class="datebox"><b>' + (multi ? a.getDate() + '–' + b.getDate() : a.getDate()) + '</b><span>' + a.toLocaleDateString(loc(), { month: 'short' }).replace('.', '') + '</span></div>';
  }
  function eventCard(e) {
    var c = cat(e.cat), pl = place(e.place), icon = e.mass ? kind(e.kind).icon : c.icon;
    return '<article class="card ev' + (e.mass ? ' mass' : '') + '" tabindex="0" role="button" data-act="openEvent" data-id="' + e.id + '">' +
      '<div class="card-art">' + evArt(e, icon) + dateBox(e) + '<div class="badges">' + orgBadge(e) + (e.demo && !e.custom ? '<span class="badge demo">' + _('EJEMPLO', 'SAMPLE') + '</span>' : '') + '</div></div>' +
      '<div class="card-body"><span class="chip-cat" style="--c:' + (e.mass ? '#C2255C' : c.color) + '">' + icon + ' ' + (e.mass ? esc(L(kind(e.kind).name)) : esc(L(c.name))) + '</span>' +
      '<h3>' + esc(L(e.title)) + '</h3><p class="meta">🕒 ' + e.time + ' · 📍 ' + esc(pl ? L(pl.name) : '') + '</p><p class="price">' + money(e.price) + '</p></div></article>';
  }
  function chips(items, current, act, multi) {
    return items.map(function (i) {
      var on = multi ? current[i.id] : current === i.id;
      return '<button class="chip' + (on ? ' on' : '') + '" data-act="' + act + '" data-id="' + i.id + '"' + (i.color ? ' style="--c:' + i.color + '"' : '') + '>' + (i.icon ? i.icon + ' ' : '') + esc(i.label) + '</button>';
    }).join('');
  }
  function catChips(current, act) {
    return chips(D.cats.map(function (c) { return { id: c.id, icon: c.icon, color: c.color, label: L(c.name) }; }), current, act, true);
  }
  function filterPlaces(st, includeRegion) {
    var ids = Object.keys(st.cats), qq = (st.q || '').toLowerCase().trim();
    return places().filter(function (p) {
      if (!includeRegion && p.zone === 'region') return false;
      if (ids.length && !st.cats[p.cat]) return false;
      if (st.promoOnly && !promoActive(p)) return false;
      if (qq) { var hay = (L(p.name) + ' ' + L(p.desc) + ' ' + (p.tags || []).join(' ') + ' ' + catName(p.cat)).toLowerCase(); if (hay.indexOf(qq) < 0) return false; }
      return true;
    }).sort(function (a, b) {
      var w = { patrocinador: 0, premium: 1, destacado: 2, basic: 3, publico: 4 };
      return (promoRank(a) - promoRank(b)) || (w[a.tier] - w[b.tier]) || L(a.name).localeCompare(L(b.name));
    });
  }
  function sceneFor(p, i) {
    var ph = p.photos || [];
    if (ph.length && i < ph.length && /^data:image\//.test(ph[i])) return '<img class="scene photo" src="' + ph[i] + '" alt="">';
    var c = cat(p.cat), extra = ['', '🌄', '📸', '✨'];
    return M.scene(M.hash(p.id) + i * 3, i ? extra[i % 4] : c.icon);
  }

  /* ---------- itinerario ---------- */
  var tripHas = function (k, id) { return S.trip[k].indexOf(id) > -1; };
  function tripToggle(k, id) {
    var i = S.trip[k].indexOf(id);
    if (i > -1) { S.trip[k].splice(i, 1); toast(_('Quitado de tu itinerario', 'Removed from your itinerary')); }
    else { S.trip[k].push(id); toast(_('Guardado en tu itinerario 🧳', 'Saved to your itinerary 🧳')); }
    saveTrip();
  }
  function updTrip() {
    var n = S.trip.p.length + S.trip.e.length, c = $('#trip-count');
    c.textContent = n; c.hidden = !n;
  }
  function tripStops() { return S.trip.p.map(place).filter(Boolean); }
  function renderTrip() {
    var stops = tripStops(), evs = S.trip.e.map(evt).filter(Boolean), km = 0, h = '';
    $('#drawer-title').textContent = _('Mi itinerario', 'My itinerary');
    if (!stops.length && !evs.length) {
      h = '<div class="empty">🧳<p>' + _('Aún no guardas nada. Toca el corazón ♡ en cualquier lugar o evento.', 'Nothing saved yet. Tap the heart ♡ on any place or event.') + '</p></div>';
    } else {
      h += '<ol class="trip-list">' + stops.map(function (p, i) {
        var d = i ? hav(stops[i - 1], p) : 0; km += d;
        return '<li><span class="num">' + (i + 1) + '</span><div><b>' + esc(L(p.name)) + '</b><small>' + catName(p.cat) + (i ? ' · ' + d.toFixed(1) + ' km' : '') + '</small></div>' +
          '<button class="mini" data-act="openPlace" data-id="' + p.id + '">↗</button><button class="mini" data-act="favPlace" data-id="' + p.id + '" aria-label="x">✕</button></li>';
      }).join('') + '</ol>';
      if (stops.length > 1) h += '<p class="trip-km">≈ ' + km.toFixed(1) + ' km ' + _('en línea recta', 'as the crow flies') + '</p>';
      if (evs.length) h += '<h3>' + _('Eventos guardados', 'Saved events') + '</h3><ul class="trip-ev">' + evs.map(function (e) {
        return '<li><div><b>' + esc(L(e.title)) + '</b><small>' + dfmt(e.date, { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + e.time + '</small></div>' +
          '<button class="mini" data-act="openEvent" data-id="' + e.id + '">↗</button><button class="mini" data-act="favEvent" data-id="' + e.id + '">✕</button></li>';
      }).join('') + '</ul>';
      h += '<div class="drawer-actions"><button class="btn" data-act="tripSort">🧭 ' + _('Ordenar por cercanía', 'Sort by proximity') + '</button>' +
        '<button class="btn" data-act="tripMap">🗺️ ' + _('Ver en el mapa', 'View on map') + '</button>' +
        '<button class="btn" data-act="tripPrint">🖨️ ' + _('Imprimir', 'Print') + '</button>' +
        '<button class="btn ghost" data-act="tripClear">' + _('Vaciar', 'Clear') + '</button></div>';
    }
    $('#drawer-body').innerHTML = h + (H.tripExtra ? H.tripExtra() : '');
  }
  function openTrip() { renderTrip(); $('#drawer').hidden = false; requestAnimationFrame(function () { $('#drawer').classList.add('open'); }); }
  function closeTrip() { var d = $('#drawer'); d.classList.remove('open'); setTimeout(function () { d.hidden = true; }, 250); }

  /* ---------- modal ---------- */
  function openModal(html) { $('#modal-body').innerHTML = html; $('#modal').hidden = false; }
  function closeModal() { $('#modal').hidden = true; $('#modal-body').innerHTML = ''; }

  /* ---------- ruteo ---------- */
  var main = $('#main'), maps = [];
  var NAV = [
    ['home', '', '🏠', 'Inicio', 'Home'], ['mapa', 'mapa', '🗺️', 'Mapa', 'Map'], ['eventos', 'eventos', '📅', 'Eventos', 'Events'],
    ['explorar', 'explorar', '🧭', 'Explorar', 'Explore'], ['fotos', 'fotos', '📸', 'Fotos', 'Photos'], ['rutas', 'rutas', '🚶', 'Rutas', 'Routes'],
    ['membresias', 'membresias', '🏪', 'Comercios', 'Business'], ['viaje', 'viaje', '🧳', 'Mi viaje', 'My trip']
  ];
  function renderNav(active) {
    var h = NAV.map(function (n) {
      return '<a href="#/' + n[1] + '" class="' + (n[0] === active ? 'on' : '') + '"><i>' + n[2] + '</i><span>' + _(n[3], n[4]) + '</span></a>';
    }).join('');
    $('#nav-top').innerHTML = h; $('#nav-bottom').innerHTML = h;
  }
  function destroyMaps() { maps.forEach(function (m) { m.destroy(); }); maps = []; }
  var VIEWS = { '': rHome, mapa: rMap, eventos: rEvents, explorar: rExplore, rutas: rRoutes, membresias: rMembers, gestion: rAdmin, lugar: rPlace, evento: rEvent, fotos: function () { if (H.fotos) H.fotos(); } };
  function route() {
    var parts = location.hash.replace(/^#\/?/, '').split('/'), name = parts[0] || '', id = decodeURIComponent(parts[1] || '');
    var fn = VIEWS[name] || rHome;
    destroyMaps(); mp = null;
    if (name !== 'mapa') S.map.routeLine = null;
    document.body.className = 'v-' + (name || 'home');
    renderNav(name === 'lugar' ? 'explorar' : name === 'evento' ? 'eventos' : name);
    try { fn(id); } catch (err) { main.innerHTML = '<div class="empty">⚠️<p>' + esc(err.message) + '</p></div>'; if (window.console) console.error(err); }
    if (name !== '' && sponsorActive()) main.insertAdjacentHTML('beforeend', '<div class="wrap sp-strip">' + sponsorChip('strip') + '</div>');
    if (name !== '') main.insertAdjacentHTML('beforeend', M.E(H.footer(false)));
    window.scrollTo(0, 0); onScroll();
  }
  function go(h) { if (location.hash === h) route(); else location.hash = h; }
  function onScroll() { $('#top').classList.toggle('solid', window.scrollY > 40 || !document.body.classList.contains('v-home')); }

  /* ================= TEMAS Y PATROCINIO ================= */
  var themeById = function (id) { return D.themes.filter(function (t) { return t.id === id; })[0] || D.themes[0]; };
  function addDays(day, n) { var d = pd(day); d.setDate(d.getDate() + n); return iso(d); }
  function inRange(r, day) {
    if (!r) return false; var md = day.slice(5);
    return r[0] <= r[1] ? (md >= r[0] && md <= r[1]) : (md >= r[0] || md <= r[1]);
  }
  function sponsorActive() {
    var s = S.sponsor; if (!s.on || !s.name) return false;
    if (s.start && D.today < s.start) return false; if (s.end && D.today > s.end) return false; return true;
  }
  function activeMassEvent() {
    return events().filter(function (e) { return e.mass && endOf(e) >= D.today && e.date <= addDays(D.today, 10); })[0];
  }
  function activeTheme() {
    if (S.themeMode !== 'auto') return themeById(S.themeMode);
    var ev = events().filter(function (e) { return e.mass && e.theme && e.date <= addDays(D.today, 3) && endOf(e) >= D.today; })[0];
    if (ev) return themeById(ev.theme);
    return D.themes.filter(function (t) { return inRange(t.range, D.today); })[0] || D.themes[0];
  }
  /* icono animado: tema forzado > evento principal en curso (o en 3 días) > temporada del calendario */
  function iconKey() {
    if (S.themeMode !== 'auto') return S.themeMode;
    var ev = events().filter(function (e) { return e.mass && e.date <= addDays(D.today, 3) && endOf(e) >= D.today; })[0];
    if (ev) return ev.theme && ev.theme !== 'base' ? ev.theme : ev.kind;
    return activeTheme().id;
  }
  function shade(h, a) {
    var n = parseInt(h.slice(1), 16), f = function (c) { return Math.max(0, Math.min(255, Math.round(c * (1 + a)))); };
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(function (x) { return f(x).toString(16).padStart(2, '0'); }).join('');
  }
  function applyTheme() {
    var t = activeTheme(), c = t.colors, sp = sponsorActive() && S.sponsor.useColors, r = document.documentElement.style;
    var prim = sp ? S.sponsor.primary : c.primary;
    r.setProperty('--terra', prim); r.setProperty('--terra-d', shade(prim, -0.25));
    r.setProperty('--ochre', sp ? S.sponsor.accent : c.accent); r.setProperty('--night', c.night);
    document.documentElement.setAttribute('data-theme', t.id);
    var m = $('meta[name=theme-color]'); if (m) m.setAttribute('content', prim);
    if (H.themed) H.themed(iconKey());
  }
  var rnd = function (i) { var x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
  function picado(cols) {
    var h = '<svg class="picado" viewBox="0 0 1600 150" preserveAspectRatio="none" aria-hidden="true"><path d="', pts = [], i;
    for (i = 0; i <= 32; i++) pts.push((i * 50) + ' ' + (10 + 34 * Math.sin(Math.PI * i / 32)));
    h += 'M' + pts.join('L') + '" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>';
    for (i = 0; i < 16; i++) {
      var x = 20 + i * 98, y = 10 + 34 * Math.sin(Math.PI * (x + 40) / 1600), col = cols[i % cols.length];
      h += '<g class="flag" style="--d:' + (i % 5) * 0.35 + 's;transform-origin:' + (x + 40) + 'px ' + y + 'px"><path d="M' + x + ' ' + y + 'h80v66l-10 -12l-10 12l-10 -12l-10 12l-10 -12l-10 12l-10 -12l-10 12z" fill="' + col + '"/>' +
        '<circle cx="' + (x + 40) + '" cy="' + (y + 26) + '" r="9" fill="#fff" fill-opacity=".5"/><path d="M' + (x + 16) + ' ' + (y + 42) + 'l5 -8l5 8l-5 8z M' + (x + 54) + ' ' + (y + 42) + 'l5 -8l5 8l-5 8z" fill="#fff" fill-opacity=".5"/></g>';
    }
    return h + '</svg>';
  }
  function particles(cls, n, cols) {
    var h = '';
    for (var i = 0; i < n; i++) {
      h += '<i class="' + cls + '" style="left:' + (rnd(i) * 100).toFixed(1) + '%;--s:' + (4 + rnd(i + 50) * 8).toFixed(1) + 'px;--t:' + (7 + rnd(i + 90) * 9).toFixed(1) + 's;--d:-' + (rnd(i + 20) * 14).toFixed(1) + 's;--x:' + ((rnd(i + 70) - 0.5) * 120).toFixed(0) + 'px;' + (cols ? 'background:' + cols[i % cols.length] + ';' : '') + '"></i>';
    }
    return h;
  }
  function lights() {
    var h = '<svg class="lights" viewBox="0 0 1600 90" preserveAspectRatio="none" aria-hidden="true"><path d="', pts = [], cols = ['#ff4d4d', '#ffd43b', '#51cf66', '#4dabf7'], i;
    for (i = 0; i <= 32; i++) pts.push((i * 50) + ' ' + (14 + 26 * Math.sin(Math.PI * i / 32)));
    h += 'M' + pts.join('L') + '" fill="none" stroke="#12351f" stroke-width="3"/>';
    for (i = 1; i < 32; i++) h += '<circle class="bulb" style="--d:' + (i % 4) * 0.4 + 's" cx="' + (i * 50) + '" cy="' + (14 + 26 * Math.sin(Math.PI * i / 32) + 12) + '" r="8" fill="' + cols[i % 4] + '"/>';
    return h + '</svg>';
  }
  function fireworks() {
    var h = '', spots = [[18, 22, 0], [62, 14, 1.4], [84, 30, 2.6]];
    spots.forEach(function (s, k) {
      var cols = ['#ffd43b', '#ff6b6b', '#74c0fc'], c = cols[k % 3];
      h += '<svg class="fw" style="left:' + s[0] + '%;top:' + s[1] + '%;--d:' + s[2] + 's" viewBox="-50 -50 100 100" aria-hidden="true"><g stroke="' + c + '" stroke-width="2.4" stroke-linecap="round">';
      for (var i = 0; i < 16; i++) { var a = i * Math.PI / 8; h += '<line x1="' + (12 * Math.cos(a)).toFixed(1) + '" y1="' + (12 * Math.sin(a)).toFixed(1) + '" x2="' + (30 * Math.cos(a)).toFixed(1) + '" y2="' + (30 * Math.sin(a)).toFixed(1) + '"/>'; }
      h += '</g></svg>';
    });
    return h;
  }
  function decoHTML(t) {
    var h = '';
    (t.deco || []).forEach(function (d) {
      if (d === 'picado') h += picado(t.picado);
      if (d === 'snow') h += particles('flake', 44);
      if (d === 'lights') h += lights();
      if (d === 'petals') h += particles('petal', 26, t.petals);
      if (d === 'confetti') h += particles('conf', 48, ['#ffd43b', '#ff6b6b', '#74c0fc', '#b197fc', '#69db7c']);
      if (d === 'fireworks') h += fireworks();
    });
    return h;
  }
  function sponsorChip(cls) {
    var s = S.sponsor;
    return '<div class="sponsor-chip ' + (cls || '') + '">' + (s.logo ? '<img src="' + s.logo + '" alt="' + esc(s.name) + '">' : '<span class="sp-ic">' + M.ic('volunteer_activism') + '</span>') +
      '<span><small>' + _('Con el patrocinio de', 'Sponsored by') + '</small><b>' + esc(s.name) + '</b>' + (s.tagline ? '<em>' + esc(s.tagline) + '</em>' : '') + '</span></div>';
  }

  /* ================= INICIO: solo mensaje de bienvenida con video hero ================= */
  function rHome() {
    var t = activeTheme(), sp = sponsorActive(), ev = activeMassEvent();
    var h1 = t.h1[S.lang] || t.h1.es, lead = (sp && S.sponsor.msg) ? S.sponsor.msg : L(t.lead);
    main.innerHTML =
      '<section class="hero themed" data-theme="' + t.id + '"><div class="hero-media">' + M.heroSVG(t.hero) +
      '<video id="hero-video" muted loop playsinline autoplay preload="auto"></video></div>' +
      '<div class="hero-shade"></div><div class="deco" aria-hidden="true">' + decoHTML(t) + '</div>' +
      '<div class="hero-content">' + (H.brandLogo() || (H.heroIcon ? H.heroIcon(iconKey()) : '')) + 
      '<h1>' + esc(h1[0]) + ' <span>' + esc(h1[1]) + '</span></h1><div class="leadrow"><p class="eyebrow">' + esc(L(t.eyebrow)) + '</p><p class="lead">' + esc(lead) + '</p></div>' +
      (ev ? '<a class="ribbon" href="#/evento/' + ev.id + '"><span class="rb-ic">' + M.ic('festival') + '</span><span><small>' + _('Evento masivo en Tecate', 'Mass event in Tecate') + '</small><b>' + esc(L(ev.title)) + '</b></span><span class="rb-go">' + M.ic('chevron_right') + '</span></a>' : '') +
      (sp ? sponsorChip('') : '') + '</div></section>';
    playHero($('#hero-video'), t);
  }
  /* video de internet > video animado local del tema > video local clásico > ilustración animada */
  function playHero(v, t) {
    if (!v) return;
    var remote = (S.site || {}).heroVideo || '', list = /^https:\/\//.test(remote) ? [remote] : [], n = 0, timer;
    list.push('media/' + t.video); if (t.video !== 'hero.mp4') list.push('media/hero.mp4');
    function next() {
      clearTimeout(timer); if (!v.isConnected) return;
      v.classList.remove('on');
      if (n >= list.length) { v.removeAttribute('src'); v.load(); return; }
      v.src = list[n++]; v.load();
      var p = v.play && v.play(); if (p && p.catch) p.catch(function () {});
      timer = setTimeout(function () { if (v.readyState < 3) next(); }, 7000);
    }
    v.muted = true;
    v.addEventListener('playing', function () { clearTimeout(timer); v.classList.add('on'); });
    v.addEventListener('error', next);
    next();
  }

  /* ---------- selector de tema ---------- */
  function mdLabel(md) { var a = md.split('-'); return new Date(2026, +a[0] - 1, +a[1]).toLocaleDateString(loc(), { day: 'numeric', month: 'short' }); }
  function openThemes() {
    var act = activeTheme(), h = '<h2>' + M.ic('palette') + ' ' + _('Tema visual', 'Visual theme') + '</h2><p class="hint">' + _('El tema automático cambia solo según la fecha (fiestas patrias, Día de Muertos, Navidad, Año Nuevo) y los eventos masivos con tema. También puedes forzar uno para presentaciones.', 'The automatic theme changes by date (Independence Day, Day of the Dead, Christmas, New Year) and themed mass events. You can also force one for presentations.') + '</p><div class="theme-grid">';
    h += '<button class="theme-card' + (S.themeMode === 'auto' ? ' on' : '') + '" data-act="setTheme" data-id="auto"><span class="th-prev" style="background:linear-gradient(135deg,#888,#ccc)">' + M.ic('auto_awesome') + '</span><b>' + _('Automático', 'Automatic') + '</b><small>' + _('Hoy: ', 'Today: ') + esc(L(act.name)) + '</small></button>';
    D.themes.forEach(function (t) {
      h += '<button class="theme-card' + (S.themeMode === t.id ? ' on' : '') + '" data-act="setTheme" data-id="' + t.id + '"><span class="th-prev" style="background:linear-gradient(160deg,' + t.hero.sky[0] + ',' + t.hero.sky[1] + ' 60%,' + t.hero.sky[2] + ')">' + M.ic(t.icon) + '</span><b>' + esc(L(t.name)) + '</b><small>' + (t.range ? mdLabel(t.range[0]) + ' – ' + mdLabel(t.range[1]) : _('Todo el año', 'All year')) + '</small></button>';
    });
    openModal(h + '</div>' + (sponsorActive() ? '<p class="hint">' + _('Patrocinio activo: ', 'Active sponsorship: ') + esc(S.sponsor.name) + '</p>' : ''));
  }

  /* ---------- modo oscuro ---------- */
  function isDark() { return S.dark == null ? !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) : S.dark === 'dark'; }
  function applyDark() { document.documentElement.setAttribute('data-mode', isDark() ? 'dark' : 'light'); }

  /* ---------- instalar como app (PWA) ---------- */
  var deferredInstall = null;
  var standalone = function () { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone; };
  function showInstall() {
    if (deferredInstall) { deferredInstall.prompt(); deferredInstall.userChoice.then(function () { deferredInstall = null; }); return; }
    var file = location.protocol === 'file:';
    openModal('<h2>' + M.ic('install_mobile') + ' ' + _('Instalar como app', 'Install as app') + '</h2>' +
      (file ? '<p class="warn">' + M.ic('warning') + ' ' + _('Estás abriendo la página desde un archivo local. Los navegadores solo permiten instalar apps desde https:// o desde http://localhost. Publica la carpeta en un hosting con HTTPS o usa INICIAR-SERVIDOR.bat en la computadora.', 'You are opening the page from a local file. Browsers only allow installing apps from https:// or http://localhost. Publish the folder on an HTTPS host or run INICIAR-SERVIDOR.bat on the computer.') + '</p>' : '') +
      '<ol class="steps-txt"><li><b>Android (Chrome / Edge):</b> ' + _('menú ⋮ → “Instalar app” o “Agregar a la pantalla principal”.', 'menu ⋮ → “Install app” or “Add to Home screen”.') + '</li>' +
      '<li><b>iPhone / iPad (Safari):</b> ' + _('botón Compartir → “Agregar a inicio”.', 'Share button → “Add to Home Screen”.') + '</li>' +
      '<li><b>' + _('Computadora', 'Computer') + ' (Chrome / Edge):</b> ' + _('ícono de instalar en la barra de direcciones.', 'install icon in the address bar.') + '</li></ol>' +
      '<p class="hint">' + _('Una vez instalada se abre a pantalla completa, como una app, y recuerda tus lugares guardados.', 'Once installed it opens full screen like an app and remembers your saved places.') + '</p>');
  }

  /* ================= EXPLORAR ================= */
  function rExplore() {
    main.innerHTML = '<div class="wrap"><div class="page-head"><h1>🧭 ' + _('Explorar lugares', 'Explore places') + '</h1><p>' + _('Filtra por categoría y abre la página de cada lugar.', 'Filter by category and open each place page.') + '</p></div>' +
      '<div class="toolbar"><input type="search" id="exq" value="' + esc(S.ex.q) + '" placeholder="' + _('Buscar…', 'Search…') + '" aria-label="' + _('Buscar', 'Search') + '"><div class="chips" id="excats"></div></div><div class="grid" id="exgrid"></div></div>';
    var draw = function () {
      $('#excats').innerHTML = catChips(S.ex.cats, 'exCat');
      var list = filterPlaces(S.ex, true);
      $('#exgrid').innerHTML = list.length ? list.map(placeCard).join('') : '<div class="empty">🔎<p>' + _('Sin resultados. Prueba otra búsqueda.', 'No results. Try another search.') + '</p></div>';
    };
    draw(); S.exDraw = draw;
    $('#exq').addEventListener('input', function (e) { S.ex.q = e.target.value; var g = $('#exgrid'); var list = filterPlaces(S.ex, true); g.innerHTML = list.length ? list.map(placeCard).join('') : '<div class="empty">🔎<p>' + _('Sin resultados.', 'No results.') + '</p></div>'; });
  }

  /* ================= MAPA ================= */
  var mp = null;
  /* panel simple del mapa: 4 categorías de turismo y, dentro de cada una, filtro por tipo */
  var byCat = function (c) { return function (p) { return p.cat === c; }; };
  var MAPG = [
    { id: 'aventura', icon: '🥾', color: '#2E7D4F', name: ['Aventura y naturaleza', 'Adventure and nature'], types: [
      ['aventura', 'Aventura', 'Adventure', byCat('aventura')], ['experiencias', 'Ranchos y albercas', 'Ranches and pools', byCat('experiencias')]] },
    { id: 'conocer', icon: '🏛', color: '#7B4FA3', name: ['Cultura y fotografía', 'Culture and photo'], types: [
      ['cultura', 'Cultura', 'Culture', byCat('cultura')], ['foto', 'Fotografía', 'Photo spots', function (p) { return p.cat === 'foto' || !!p.spot; }],
      ['eventos', 'Sedes de eventos', 'Event venues', byCat('eventos')], ['info', 'Servicios', 'Services', byCat('info')]] },
    { id: 'sabores', icon: '🍽', color: '#a0522d', name: ['Comer, comprar y hotel', 'Eat, shop and stay'], types: [
      ['gastronomia', 'Gastronomía', 'Food and drink', byCat('gastronomia')], ['comercio', 'Compras', 'Shopping', byCat('comercio')], ['hospedaje', 'Hospedaje', 'Lodging', byCat('hospedaje')]] },
    { id: 'bienestar', icon: '💆', color: '#1B7F8C', name: ['Salud y bienestar', 'Health and wellness'], types: [
      ['medico', 'Turismo médico', 'Medical tourism', byCat('medico')], ['spa', 'Spa', 'Spa', byCat('spa')]] }
  ];
  var mapGroup = function () { return MAPG.filter(function (g) { return g.id === S.map.group; })[0]; };
  var mapType = function (g) { return g && g.types.filter(function (t) { return t[0] === S.map.type; })[0]; };
  var inGroup = function (g) { return function (p) { return g.types.some(function (t) { return t[3](p); }); }; };
  function mapPlaces() {
    var g = mapGroup(), l = filterPlaces(S.map, g ? true : S.map.region), t = mapType(g);
    return g ? l.filter(t ? t[3] : inGroup(g)) : l;
  }
  function mapPanel() {
    var cur = mapGroup(), all = places();
    var h = '<div class="mgrid">' + MAPG.map(function (g) {
      var on = cur === g;
      return '<button class="mcat' + (on ? ' on' : '') + '" style="--c:' + g.color + '" data-act="mGroup" data-id="' + g.id + '" aria-pressed="' + on + '"><i>' + g.icon + '</i><span>' + _(g.name[0], g.name[1]) + '</span><small>' + all.filter(inGroup(g)).length + '</small></button>';
    }).join('') + '</div>';
    if (cur) {
      var chip = function (id, label, n) { var on = (mapType(cur) ? S.map.type : '') === id; return '<button class="mtype' + (on ? ' on' : '') + '" style="--c:' + cur.color + '" data-act="mType" data-id="' + id + '" aria-pressed="' + on + '">' + label + ' <small>' + n + '</small></button>'; };
      h += '<div class="mtypes">' + chip('', _('Todos', 'All'), all.filter(inGroup(cur)).length) + cur.types.filter(function (t) { return all.some(t[3]); }).map(function (t) { return chip(t[0], _(t[1], t[2]), all.filter(t[3]).length); }).join('') +
        '<button class="mtype clear" data-act="mGroup" data-id="all">✕ ' + _('Ver todo el mapa', 'Show the whole map') + '</button></div>';
    }
    return h;
  }
  function setMapGroup(id, type) {
    var same = !type && type !== '' && S.map.group === id; // tocar la categoría activa la quita
    S.map.group = (id === 'all' || same) ? null : id; S.map.type = type || ''; S.map.cats = {}; S.map.sel = null; S.map.routeLine = null; S.map.trip = false; S.map.region = false; S.map.promoOnly = false;
    S.map.showEv = S.map.type === 'eventos'; $('#mapcard').hidden = true; mapRefresh(false);
    if (!mp) return;
    var list = mapPlaces();
    if (!S.map.group) mp.setView(D.center.lat, D.center.lon, 15);
    else if (list.length) {
      var near = list.filter(function (p) { return p.zone !== 'region'; }); if (!near.length) near = list; // la región se ve con Ajustar o alejando
      if (near.length > 1) mp.fit(near, 70); else mp.setView(near[0].lat, near[0].lon, 16);
    } else toast(_('Aún no hay lugares de este tipo', 'No places of this type yet'));
  }
  function rMap() {
    main.innerHTML = '<div class="mapview"><aside class="mapside"><h1>' + _('¿Qué quieres hacer?', 'What do you want to do?') + '</h1><div class="mcats" id="mcats"></div>' +
      '<input type="search" id="mq" value="' + esc(S.map.q) + '" placeholder="' + _('Buscar lugar…', 'Search place…') + '" aria-label="' + _('Buscar', 'Search') + '">' +
      '<div class="rows" id="mrows"></div></aside>' +
      '<div class="mapwrap"><div id="map"></div>' +
      '<div class="maptools"><button class="chip" data-act="mFit">🎯 ' + _('Ajustar', 'Fit') + '</button>' +
      '<button class="chip" id="t-ev" data-act="mEv">📅 ' + _('Eventos', 'Events') + '</button>' +
      '<button class="chip" id="t-trip" data-act="mTrip">🧳 ' + _('Mi ruta', 'My route') + '</button>' +
      '</div>' +
      '<div id="mapcard" hidden></div><div id="pickbar" hidden></div></div></div>';
    var v = S.map.view || { lat: D.center.lat, lon: D.center.lon, z: 15 };
    mp = new MiniMap($('#map'), v); maps.push(mp); S.map.view = null; mp.onGroup = showGroup; $('#map').classList.add('mm-dots');
    M.offMsg = _('Mapa esquemático (sin internet). Los lugares siguen disponibles.', 'Schematic map (offline). Places are still available.');
    $('#mq').addEventListener('input', function (e) { S.map.q = e.target.value; mapRefresh(false); });
    if (S.pick) {
      $('#pickbar').hidden = false; $('#pickbar').innerHTML = '📍 ' + _('Toca el mapa para fijar la ubicación', 'Tap the map to set the location') + ' <button class="btn" data-act="cancelPick">' + _('Cancelar', 'Cancel') + '</button>';
      mp.onTap = function (la, lo) {
        S.pick.lat = la; S.pick.lon = lo; S.pick = null; toast('📍 ' + la.toFixed(5) + ', ' + lo.toFixed(5)); go('#/gestion');
      };
    }
    mapRefresh(true);
    if (S.map.sel) showMapCard(S.map.sel);
  }
  function mapRefresh(fit) {
    if (!mp) return;
    var box = $('#mcats'), tr = box.querySelector('.mtypes'), x = tr ? tr.scrollLeft : 0; box.innerHTML = mapPanel(); tr = box.querySelector('.mtypes'); if (tr) tr.scrollLeft = x;
    ['ev', 'reg', 'trip', 'promo'].forEach(function (k) { var b = $('#t-' + k), key = { ev: 'showEv', reg: 'region', trip: 'trip', promo: 'promoOnly' }[k]; if (b) b.classList.toggle('on', !!S.map[key]); });
    var list = mapPlaces();
    $('#mrows').innerHTML = list.map(function (p) {
      var c = cat(p.cat);
      return '<button class="row' + (S.map.sel === p.id ? ' on' : '') + '" data-act="selPlace" data-id="' + p.id + '"><i style="--c:' + c.color + '">' + c.icon + '</i><span><b>' + esc(L(p.name)) + '</b><small>' + esc(L(c.name)) + '</small></span>' + (promoActive(p) ? '<span class="rowstar">★</span>' : '') + '</button>';
    }).join('') || '<div class="empty small">🔎</div>';
    var pins = list.map(function (p) {
      var c = cat(p.cat), sel = S.map.sel === p.id;
      return { id: p.id, lat: p.lat, lon: p.lon, emoji: c.icon, color: c.color, label: L(p.name), cls: (sel ? 'sel ' : '') + (tripHas('p', p.id) ? 'trip ' : '') + (promoTheme(p) ? 'promo themed' : promoActive(p) ? 'promo' : ''), star: promoActive(p), tag: sel ? esc(L(p.name)) : '', on: function () { selectPlace(p.id, true); },
        items: [{ name: L(p.name), sub: L(c.name), color: c.color, star: promoActive(p), on: function () { selectPlace(p.id, true); } }] };
    });
    if (S.map.showEv) {
      var lim = iso(new Date(Date.now() + 30 * 864e5));
      /* un punto por sede, con el número de eventos */
      var venues = {};
      events().filter(function (e) { return endOf(e) >= D.today && e.date <= lim; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; })
        .forEach(function (e) { if (place(e.place)) (venues[e.place] = venues[e.place] || []).push(e); });
      Object.keys(venues).forEach(function (pid) {
        var list = venues[pid], pl = place(pid), mass = list.some(function (e) { return e.mass; }), color = mass ? '#C2255C' : '#555';
        pins.push({ id: 'ev' + pid, lat: pl.lat + 0.0005, lon: pl.lon + 0.0006, emoji: '📅', color: color, label: list.length + ' ' + _('eventos en ', 'events at ') + L(pl.name), cls: 'evpin', tag: '', on: function () { showEventCard(list[0].id); },
          items: list.map(function (e) { return { name: L(e.title), sub: dfmt(e.date, { day: 'numeric', month: 'short' }) + ' · ' + e.time + ' · ' + L(pl.name), color: e.mass ? '#C2255C' : '#555', ev: true, on: function () { showEventCard(e.id); } }; }) });
      });
    }
    mp.setPins(pins);
    var lines = [];
    if (S.map.trip) { var st = tripStops(); if (st.length > 1) lines.push({ pts: st, color: '#8a5a3c' }); }
    if (S.map.routeLine) lines.push(S.map.routeLine);
    mp.setLines(lines);
  }
  function selectPlace(id, fly) {
    var p = place(id); if (!p) return;
    S.map.sel = id; track(p);
    if (fly && mp) mp.setView(p.lat, p.lon, Math.max(mp.z, 15));
    mapRefresh(false); showMapCard(id);
  }
  function showMapCard(id) {
    var p = place(id), c = $('#mapcard'); if (!p || !c) return;
    var cc = cat(p.cat);
    c.hidden = false;
    c.innerHTML = '<button class="modal-x" data-act="hideCard" aria-label="x">✕</button><div class="mc-art">' + sceneFor(p, 0) + '</div><div class="mc-body"><span class="chip-cat" style="--c:' + cc.color + '">' + cc.icon + ' ' + esc(L(cc.name)) + '</span> ' + tierBadge(p) +
      '<h3>' + esc(L(p.name)) + '</h3><p>' + esc(L(p.desc)) + '</p>' +
      '<div class="mc-act"><button class="btn primary" data-act="openPlace" data-id="' + p.id + '">📄 ' + _('Abrir página del lugar', 'Open place page') + '</button>' +
      '<button class="btn" data-act="favPlace" data-id="' + p.id + '">' + (tripHas('p', p.id) ? '♥ ' + _('Guardado', 'Saved') : '♡ ' + _('Guardar', 'Save')) + '</button></div></div>';
  }
  /* lista de ubicaciones agrupadas en un mismo punto */
  var group = [];
  function showGroup(items, pts) {
    var c = $('#mapcard'); if (!c) return;
    group = items; c.hidden = false;
    var spread = pts && mp && mp.z < mp.maxZ && pts.some(function (q) { return hav(q, pts[0]) > 0.03; });
    c.innerHTML = '<button class="modal-x" data-act="hideCard" aria-label="x">✕</button><div class="glist"><h3>' + items.length + ' ' + _('opciones aquí', 'options here') + '</h3><ul>' +
      items.map(function (it, i) { return '<li><button data-act="mPick" data-id="' + i + '"><i class="gdot' + (it.ev ? ' ev' : '') + '" style="--c:' + it.color + '"></i><span><b>' + esc(it.name) + '</b><small>' + esc(it.sub) + '</small></span>' + (it.star ? '<em>★</em>' : '') + '</button></li>'; }).join('') + '</ul>' +
      (spread ? '<button class="btn" data-act="mZoomGroup">🎯 ' + _('Acercar para separarlos', 'Zoom in to separate') + '</button>' : '') + '</div>';
    S.groupPts = pts || null;
  }
  function showEventCard(id) {
    var e = evt(id), c = $('#mapcard'); if (!e || !c) return;
    c.hidden = false;
    c.innerHTML = '<button class="modal-x" data-act="hideCard" aria-label="x">✕</button><div class="mc-art">' + M.scene(M.hash(e.id), e.mass ? kind(e.kind).icon : cat(e.cat).icon) + dateBox(e) + '</div><div class="mc-body">' + orgBadge(e) +
      '<h3>' + esc(L(e.title)) + '</h3><p>🕒 ' + e.time + ' · ' + money(e.price) + '</p><p>' + esc(L(e.desc)) + '</p>' +
      '<div class="mc-act"><button class="btn primary" data-act="openEvent" data-id="' + e.id + '">📄 ' + _('Abrir página del evento', 'Open event page') + '</button></div></div>';
  }

  /* ================= PÁGINA DE LUGAR (post) ================= */
  var TIPS = {
    aventura: [['Lleva agua, gorra y calzado cómodo.', 'Bring water, a hat and comfortable shoes.'], ['Sal temprano: el sol pega fuerte al mediodía.', 'Start early: the midday sun is strong.'], ['Respeta los senderos y llévate tu basura.', 'Stay on trails and take your trash with you.']],
    experiencias: [['Ideal para ir en familia o en grupo.', 'Great for families or groups.'], ['Reserva con anticipación en fines de semana.', 'Book ahead on weekends.'], ['Lleva protector solar y ropa fresca.', 'Bring sunscreen and light clothing.']],
    gastronomia: [['Prueba la especialidad de la casa.', 'Try the house specialty.'], ['Pregunta por productos de temporada.', 'Ask about seasonal products.'], ['Compra pan para llevar: se acaba temprano.', 'Buy bread to go: it sells out early.']],
    comercio: [['Apoya a productores y artesanos locales.', 'Support local makers and artisans.'], ['Pregunta por envíos y paquetes de regalo.', 'Ask about shipping and gift packs.'], ['Acepta pesos; consulta si recibe dólares.', 'Pesos accepted; ask about dollars.']],
    medico: [['Pide un presupuesto por escrito antes de tu cita.', 'Ask for a written quote before your appointment.'], ['Pregunta por atención en inglés y paquetes para visitantes.', 'Ask about English service and visitor packages.'], ['Lleva identificación y tus estudios previos.', 'Bring ID and previous test results.']],
    cultura: [['Revisa el calendario: hay actividades gratuitas.', 'Check the calendar: many activities are free.'], ['Lleva a los niños, hay talleres para todas las edades.', 'Bring the kids: workshops for all ages.'], ['Pregunta por visitas guiadas.', 'Ask about guided visits.']],
    hospedaje: [['Reserva con tiempo en puentes y eventos masivos.', 'Book early on long weekends and big events.'], ['Pregunta por estacionamiento.', 'Ask about parking.'], ['Algunos incluyen desayuno de pan de rancho.', 'Some include ranch bread breakfast.']],
    info: [['Pide un mapa impreso y recomendaciones.', 'Ask for a printed map and recommendations.'], ['Aquí encuentras información de eventos.', 'Get information on events here.'], ['Horarios pueden variar en días festivos.', 'Hours may vary on holidays.']],
    eventos: [['Llega con anticipación; el estacionamiento se llena.', 'Arrive early; parking fills up.'], ['Usa transporte compartido cuando sea posible.', 'Use ride-sharing when possible.'], ['Consulta el programa oficial antes de salir.', 'Check the official program before heading out.']]
  };
  function directions(p) { return 'https://www.google.com/maps/dir/?api=1&destination=' + p.lat + ',' + p.lon; }
  function rPlace(id) {
    var p = place(id); if (!p) { main.innerHTML = '<div class="empty">🔎<p>' + _('Lugar no encontrado', 'Place not found') + '</p></div>'; return; }
    track(p);
    var c = cat(p.cat), tips = TIPS[p.cat] || TIPS.info, here = events().filter(function (e) { return e.place === p.id && endOf(e) >= D.today; }).slice(0, 4);
    var near = places().filter(function (o) { return o.id !== p.id && o.zone !== 'region' && p.zone !== 'region'; })
      .map(function (o) { return { p: o, d: hav(p, o) }; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 3);
    var nph = (p.photos && p.photos.length) ? Math.min(p.photos.length, 8) : 4, thumbs = '';
    for (var gi = 0; gi < nph; gi++) thumbs += '<button class="thumb' + (gi === 0 ? ' on' : '') + '" data-act="gal" data-id="' + p.id + '" data-i="' + gi + '" aria-label="' + _('Foto', 'Photo') + ' ' + (gi + 1) + '">' + sceneFor(p, gi) + '</button>';
    main.innerHTML = '<article class="post"><div class="post-hero" id="gal-main">' + sceneFor(p, 0) + '<div class="post-shade"></div>' +
      '<div class="post-title wrap"><a class="crumb" href="#/explorar">← ' + _('Explorar', 'Explore') + '</a><div><span class="chip-cat light">' + c.icon + ' ' + esc(L(c.name)) + '</span> ' + tierBadge(p) + (p.spot ? '<span class="badge spot">📸 ' + _('Spot de foto', 'Photo spot') + '</span>' : '') + '</div><h1>' + esc(L(p.name)) + '</h1>' + H.stars('p:' + p.id, true) + '</div></div>' +
      '<div class="wrap post-grid"><div class="post-main">' +
      '<div class="gal" id="gal">' + thumbs + '</div>' +
      (p.photos && p.photos.length ? '' : '<p class="hint">📷 ' + _('Fotos ilustrativas. El comercio puede subir sus propias fotos desde el panel de gestión.', 'Illustrative photos. The business can upload its own photos from the management panel.') + '</p>') +
      '<h2>' + _('Acerca de este lugar', 'About this place') + '</h2><p class="lede">' + esc(L(p.desc)) + '</p>' + H.placeAbout(p) +
      '<h2>' + _('Qué esperar', 'What to expect') + '</h2><ul class="ticks">' + tips.map(function (t) { return '<li>' + esc(_(t[0], t[1])) + '</li>'; }).join('') + '</ul>' + H.placeEnd(p) +
      (here.length ? '<h2>📅 ' + _('Próximos eventos aquí', 'Upcoming events here') + '</h2><div class="grid two">' + here.map(eventCard).join('') + '</div>' : '') +
      '<h2>📍 ' + _('Cerca de aquí', 'Nearby') + '</h2><div class="grid">' + near.map(function (n) { return placeCard(n.p); }).join('') + '</div>' +
      '</div><aside class="post-side"><div class="info-card">' +
      '<h3>' + _('Información', 'Information') + '</h3>' + H.placeInfo(p) +
      '<div class="stack"><button class="btn primary" data-act="favPlace" data-id="' + p.id + '" id="favbtn">' + (tripHas('p', p.id) ? '♥ ' + _('En mi itinerario', 'In my itinerary') : '♡ ' + _('Agregar a mi itinerario', 'Add to my itinerary')) + '</button>' +
      '<a class="btn" target="_blank" rel="noopener" href="' + directions(p) + '">🧭 ' + _('Cómo llegar', 'Directions') + '</a>' +
      '<button class="btn" data-act="seeOnMap" data-id="' + p.id + '">🗺️ ' + _('Ver en el mapa', 'See on map') + '</button></div></div>' +
      '<div class="mini-map" id="pmap"></div></aside></div></article>';
    var m = new MiniMap($('#pmap'), { lat: p.lat, lon: p.lon, z: 15 }); maps.push(m);
    m.setPins([{ id: p.id, lat: p.lat, lon: p.lon, emoji: c.icon, color: c.color, label: L(p.name), cls: 'sel', tag: esc(L(p.name)), on: function () {} }]);
  }

  /* ================= EVENTOS / CALENDARIO ================= */
  function filteredEvents() {
    var f = S.ev;
    return events().filter(function (e) {
      if (f.org === 'mass' && !e.mass) return false;
      if (f.org === 'municipal' && !(e.mass && e.org === 'municipal')) return false;
      if (f.org === 'privado' && !(e.mass && e.org === 'privado')) return false;
      if (f.kind !== 'all' && e.kind !== f.kind) return false;
      if (f.cat !== 'all' && e.cat !== f.cat) return false;
      return true;
    });
  }
  function rEvents() {
    var f = S.ev, base = f.month ? new Date(f.month) : new Date(); base = new Date(base.getFullYear(), base.getMonth(), 1); f.month = base.getTime();
    var list = filteredEvents(), start = new Date(base); start.setDate(1 - base.getDay());
    var wd = []; for (var i = 0; i < 7; i++) { var d0 = new Date(2023, 0, 1 + i); wd.push(d0.toLocaleDateString(loc(), { weekday: 'short' }).replace('.', '')); }
    var cells = '';
    for (var k = 0; k < 42; k++) {
      var d = new Date(start); d.setDate(start.getDate() + k); var ds = iso(d), evs = evOn(list, ds), other = d.getMonth() !== base.getMonth();
      var mass = evs.some(function (e) { return e.mass; });
      cells += '<button class="day' + (other ? ' other' : '') + (ds === D.today ? ' today' : '') + (ds === f.day ? ' sel' : '') + (mass ? ' hasmass' : '') + '" data-act="pickDay" data-d="' + ds + '"><span>' + d.getDate() + '</span><em>' +
        evs.slice(0, 4).map(function (e) { return '<i class="' + (e.mass ? 'm' : '') + '" style="background:' + (e.mass ? '#C2255C' : cat(e.cat).color) + '"></i>'; }).join('') + '</em></button>';
    }
    var shown = f.day ? evOn(list, f.day) : list.filter(function (e) { return endOf(e) >= D.today; }).slice(0, 18);
    var title = f.day ? dfmt(f.day, { weekday: 'long', day: 'numeric', month: 'long' }) : _('Próximos eventos', 'Upcoming events');
    var orgs = [{ id: 'all', label: _('Todos', 'All') }, { id: 'mass', icon: '🎪', label: _('Masivos', 'Mass events') }, { id: 'municipal', icon: '🏛️', label: _('Ayuntamiento', 'City Hall') }, { id: 'privado', icon: '🏢', label: _('Privados', 'Private') }];
    var kinds = [{ id: 'all', label: _('Todos los tipos', 'All types') }].concat(D.eventKinds.map(function (k) { return { id: k.id, icon: k.icon, label: L(k.name) }; }));
    main.innerHTML = '<div class="wrap"><div class="page-head"><h1>📅 ' + _('Calendario de eventos', 'Events calendar') + '</h1><p>' + _('Eventos del pueblo y eventos masivos organizados por el Ayuntamiento y por empresas privadas.', 'Local events and mass events organized by City Hall and private companies.') + '</p></div>' +
      '<div class="filters"><div class="chips">' + chips(orgs, f.org, 'evOrg', false) + '</div><div class="chips">' + chips(kinds, f.kind, 'evKind', false) + '</div>' +
      '<select id="evcat" aria-label="' + _('Categoría', 'Category') + '"><option value="all">' + _('Todas las categorías', 'All categories') + '</option>' + D.cats.filter(function (c) { return c.id !== 'info'; }).map(function (c) { return '<option value="' + c.id + '"' + (f.cat === c.id ? ' selected' : '') + '>' + c.icon + ' ' + esc(L(c.name)) + '</option>'; }).join('') + '</select></div>' +
      '<div class="cal-grid"><section class="cal"><div class="cal-head"><button class="btn" data-act="calPrev" aria-label="‹">‹</button><h2>' + (function (s) { return s.charAt(0).toUpperCase() + s.slice(1); })(base.toLocaleDateString(loc(), { month: 'long', year: 'numeric' }).replace(' de ', ' ')) + '</h2><button class="btn" data-act="calNext" aria-label="›">›</button><button class="btn ghost" data-act="calToday">' + _('Hoy', 'Today') + '</button></div>' +
      '<div class="wd">' + wd.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div><div class="days">' + cells + '</div>' +
      '<p class="legend"><i class="m"></i> ' + _('Evento masivo', 'Mass event') + ' &nbsp; <i></i> ' + _('Evento local', 'Local event') + '</p></section>' +
      '<section class="evlist"><div class="sec-head"><h2>' + esc(title) + '</h2>' + (f.day ? '<button class="link" data-act="pickDay" data-d="' + f.day + '">' + _('Ver próximos', 'See upcoming') + '</button>' : '') + '</div>' +
      (shown.length ? '<div class="stackcards">' + shown.map(eventRow).join('') + '</div>' : '<div class="empty">🗓️<p>' + _('No hay eventos con estos filtros.', 'No events match these filters.') + '</p></div>') + '</section></div></div>';
    $('#evcat').addEventListener('change', function (e) { f.cat = e.target.value; rEvents(); });
  }
  function eventRow(e) {
    var pl = place(e.place), icon = e.mass ? kind(e.kind).icon : cat(e.cat).icon;
    return '<article class="erow' + (e.mass ? ' mass' : '') + '" tabindex="0" role="button" data-act="openEvent" data-id="' + e.id + '">' + dateBox(e) +
      '<div class="erow-body"><div>' + orgBadge(e) + '</div><h3>' + icon + ' ' + esc(L(e.title)) + '</h3><p>🕒 ' + e.time + ' · 📍 ' + esc(pl ? L(pl.name) : '') + ' · ' + money(e.price) + '</p></div>' +
      '<button class="heart' + (tripHas('e', e.id) ? ' on' : '') + '" data-act="favEvent" data-id="' + e.id + '" aria-label="' + _('Guardar', 'Save') + '">' + (tripHas('e', e.id) ? '♥' : '♡') + '</button></article>';
  }

  /* ================= PÁGINA DE EVENTO ================= */
  function icsDate(s, t) { return s.replace(/-/g, '') + (t ? 'T' + t.replace(':', '') + '00' : ''); }
  function downloadICS(e) {
    var pl = place(e.place), multi = e.date !== endOf(e), end = pd(endOf(e)); end.setDate(end.getDate() + 1);
    var l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tecate Pueblo Magico//Kiosko//ES', 'BEGIN:VEVENT', 'UID:' + e.id + '@tecate-kiosko', 'DTSTAMP:' + icsDate(D.today, '00:00'),
      multi ? 'DTSTART;VALUE=DATE:' + icsDate(e.date) : 'DTSTART:' + icsDate(e.date, e.time),
      multi ? 'DTEND;VALUE=DATE:' + icsDate(iso(end)) : 'DTEND:' + icsDate(e.date, pad(Math.min(23, parseInt(e.time, 10) + 2)) + ':' + e.time.slice(3)),
      'SUMMARY:' + L(e.title).replace(/[,;]/g, ' '), 'LOCATION:' + (pl ? L(pl.name).replace(/[,;]/g, ' ') + ' Tecate B.C.' : 'Tecate B.C.'), 'DESCRIPTION:' + L(e.desc).replace(/[,;]/g, ' '), 'END:VEVENT', 'END:VCALENDAR'];
    download(l.join('\r\n'), 'evento-tecate.ics', 'text/calendar');
    toast('📅 ' + _('Archivo de calendario descargado', 'Calendar file downloaded'));
  }
  function download(text, name, type) {
    var b = new Blob([text], { type: type + ';charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function rEvent(id) {
    var e = evt(id); if (!e) { main.innerHTML = '<div class="empty">🔎<p>' + _('Evento no encontrado', 'Event not found') + '</p></div>'; return; }
    var pl = place(e.place), c = cat(e.cat), icon = e.mass ? kind(e.kind).icon : c.icon, multi = e.date !== endOf(e);
    var more = events().filter(function (o) { return o.id !== e.id && o.place === e.place && endOf(o) >= D.today; }).slice(0, 3);
    main.innerHTML = '<article class="post event"><div class="post-hero">' + evArt(e, icon) + '<div class="post-shade"></div>' +
      '<div class="post-title wrap"><a class="crumb" href="#/eventos">← ' + _('Calendario', 'Calendar') + '</a><div>' + orgBadge(e) + ' <span class="chip-cat light">' + icon + ' ' + esc(e.mass ? L(kind(e.kind).name) : L(c.name)) + '</span></div><h1>' + esc(L(e.title)) + '</h1></div></div>' +
      '<div class="wrap post-grid"><div class="post-main"><div class="facts">' +
      '<div><small>' + _('Cuándo', 'When') + '</small><b>' + (multi ? dfmt(e.date, { day: 'numeric', month: 'short' }) + ' – ' + dfmt(endOf(e), { day: 'numeric', month: 'short', year: 'numeric' }) : dfmt(e.date, { weekday: 'long', day: 'numeric', month: 'long' })) + '</b></div>' +
      '<div><small>' + _('Hora', 'Time') + '</small><b>' + e.time + '</b></div><div><small>' + _('Entrada', 'Admission') + '</small><b>' + money(e.price) + '</b></div>' +
      (e.attendance ? '<div><small>' + _('Asistencia esperada', 'Expected attendance') + '</small><b>' + Number(e.attendance).toLocaleString('es-MX') + '</b></div>' : '') + '</div>' +
      '<h2>' + _('Sobre el evento', 'About the event') + '</h2><p class="lede">' + esc(L(e.desc)) + '</p>' +
      (e.mass ? '<h2>' + _('Organiza', 'Organized by') + '</h2><p>' + (e.org === 'municipal' ? _('Gobierno Municipal de Tecate. Evento abierto al público con apoyo de Protección Civil y Seguridad Pública.', 'Tecate Municipal Government. Open to the public with Civil Protection and Public Safety support.') : _('Organizador privado. Consulta boletos, políticas de acceso y reembolsos con la producción.', 'Private organizer. Check tickets, entry and refund policies with the producer.')) + '</p>' : '') +
      '<h2>' + _('Recomendaciones', 'Tips') + '</h2><ul class="ticks">' + (TIPS.eventos).map(function (t) { return '<li>' + esc(_(t[0], t[1])) + '</li>'; }).join('') + '</ul>' +
      H.eventExtra(e) + (more.length ? '<h2>📅 ' + _('Más eventos en esta sede', 'More events at this venue') + '</h2><div class="grid two">' + more.map(eventCard).join('') + '</div>' : '') +
      '</div><aside class="post-side"><div class="info-card"><h3>' + _('Sede', 'Venue') + '</h3>' +
      (pl ? '<p><b>' + esc(L(pl.name)) + '</b><br><small>' + esc(L(pl.desc)) + '</small></p><button class="btn" data-act="openPlace" data-id="' + pl.id + '">📄 ' + _('Página de la sede', 'Venue page') + '</button>' : '') +
      H.eventInfo(e) + '<div class="stack"><button class="btn primary" data-act="ics" data-id="' + e.id + '">📅 ' + _('Agregar a mi calendario', 'Add to my calendar') + '</button>' +
      '<button class="btn" data-act="favEvent" data-id="' + e.id + '">' + (tripHas('e', e.id) ? '♥ ' + _('Guardado', 'Saved') : '♡ ' + _('Guardar en mi itinerario', 'Save to my itinerary')) + '</button>' +
      (pl ? '<a class="btn" target="_blank" rel="noopener" href="' + directions(pl) + '">🧭 ' + _('Cómo llegar', 'Directions') + '</a><button class="btn" data-act="seeOnMap" data-id="' + pl.id + '">🗺️ ' + _('Ver en el mapa', 'See on map') + '</button>' : '') + '</div></div>' +
      (pl ? '<div class="mini-map" id="pmap"></div>' : '') + '</aside></div></article>';
    if (pl) {
      var m = new MiniMap($('#pmap'), { lat: pl.lat, lon: pl.lon, z: 15 }); maps.push(m);
      m.setPins([{ id: pl.id, lat: pl.lat, lon: pl.lon, emoji: icon, color: e.mass ? '#C2255C' : c.color, label: L(pl.name), cls: 'sel', tag: esc(L(pl.name)), on: function () {} }]);
    }
  }

  /* ================= RUTAS ================= */
  function rRoutes() {
    var r = D.routes.filter(function (x) { return x.id === S.route; })[0] || D.routes[0];
    var stops = r.stops.map(place).filter(Boolean);
    main.innerHTML = '<div class="wrap"><div class="page-head"><h1>🚶 ' + _('Rutas sugeridas', 'Suggested routes') + '</h1><p>' + _('Elige una ruta y agrégala completa a tu itinerario.', 'Pick a route and add it all to your itinerary.') + '</p></div>' +
      '<div class="route-tabs">' + D.routes.map(function (x) { return '<button class="rt' + (x.id === r.id ? ' on' : '') + '" style="--c:' + x.color + '" data-act="selRoute" data-id="' + x.id + '"><i>' + x.icon + '</i><b>' + esc(L(x.name)) + '</b><small>≈ ' + x.hours + ' h</small></button>'; }).join('') + '</div>' +
      '<div class="route-grid"><div><h2>' + esc(L(r.name)) + '</h2><p class="lede">' + esc(L(r.desc)) + '</p><ol class="steps">' +
      stops.map(function (p, i) { var c = cat(p.cat); return '<li><span class="num" style="background:' + c.color + '">' + (i + 1) + '</span><button class="stepbtn" data-act="openPlace" data-id="' + p.id + '"><b>' + esc(L(p.name)) + '</b><small>' + c.icon + ' ' + esc(L(c.name)) + '</small></button></li>'; }).join('') +
      '</ol><div class="stack"><button class="btn primary" data-act="routeAdd" data-id="' + r.id + '">🧳 ' + _('Agregar ruta a mi itinerario', 'Add route to my itinerary') + '</button><button class="btn" data-act="routeMap" data-id="' + r.id + '">🗺️ ' + _('Ver en el mapa grande', 'Open in big map') + '</button></div></div>' +
      '<div class="mini-map tall" id="rmap"></div></div></div>';
    var m = new MiniMap($('#rmap'), { lat: D.center.lat, lon: D.center.lon, z: 14 }); maps.push(m);
    m.setPins(stops.map(function (p, i) { var c = cat(p.cat); return { id: p.id, lat: p.lat, lon: p.lon, emoji: String(i + 1), color: c.color, label: L(p.name), cls: '', tag: esc(L(p.name)), on: function () { go('#/lugar/' + p.id); } }; }));
    m.setLines([{ pts: stops, color: r.color }]); m.fit(stops, 70);
  }

  /* ================= MEMBRESÍAS ================= */
  function rMembers() {
    var tiers = D.tiers.filter(function (t) { return t.id !== 'publico'; });
    var feats = {
      basic: [['Ficha con nombre, giro y teléfono', 'Listing with name, type and phone'], ['Pin en el mapa', 'Map pin'], ['3 fotos', '3 photos']],
      destacado: [['Todo lo básico', 'Everything in Basic'], ['Galería de 15 fotos', '15-photo gallery'], ['Enlaces a redes sociales', 'Social media links'], ['Eventos propios en el calendario', 'Own events on the calendar'], ['Posición preferente', 'Priority placement']],
      premium: [['Todo lo destacado', 'Everything in Featured'], ['Video y ficha bilingüe', 'Video and bilingual page'], ['Banner en portada', 'Home banner'], ['Estadísticas mensuales', 'Monthly stats']],
      patrocinador: [['Todo lo premium', 'Everything in Premium'], ['Módulo propio y campañas', 'Own module and campaigns'], ['Presencia en el tótem físico', 'Presence on the physical kiosk'], ['Eventos masivos destacados', 'Highlighted mass events']]
    };
    var price = { basic: 600, destacado: 3600, premium: 9000, patrocinador: 24000 };
    main.innerHTML = '<div class="wrap"><div class="page-head"><h1>🏪 ' + _('Membresías para comercios', 'Business memberships') + '</h1><p>' + _('Un nivel básico para todos y niveles superiores para destacar. Cuotas propuestas, sujetas a validación del municipio.', 'A basic tier for everyone and higher tiers to stand out. Proposed fees, subject to municipal validation.') + '</p></div>' +
      '<div class="tiers">' + tiers.map(function (t) {
        return '<div class="tier' + (t.id === 'destacado' ? ' pop' : '') + '"><h3>' + esc(L(t.name)) + '</h3><p class="amt">' + (t.min === 0 ? _('Gratis a', 'Free to') + ' $' + t.max : '$' + t.min.toLocaleString('es-MX') + ' – $' + t.max.toLocaleString('es-MX')) + '<small> ' + _('MXN / año', 'MXN / year') + '</small></p><ul class="ticks">' +
          feats[t.id].map(function (f) { return '<li>' + esc(_(f[0], f[1])) + '</li>'; }).join('') + '</ul><button class="btn' + (S.tierSel === t.id ? ' primary' : '') + '" data-act="tierSel" data-id="' + t.id + '">' + _('Ver vista previa', 'Preview') + '</button></div>';
      }).join('') + '</div>' +
      '<div class="two-col"><section class="panel"><h2>' + _('Vista previa de tu ficha', 'Your listing preview') + '</h2><div id="tierprev"></div></section>' +
      '<section class="panel"><h2>🧮 ' + _('Calculadora de ingresos', 'Revenue calculator') + '</h2><div id="calc"></div></section></div></div>';
    var drawPrev = function () {
      var t = tier(S.tierSel), demo = { id: 'prev', cat: 'gastronomia', tier: S.tierSel, name: { es: 'Tu negocio aquí', en: 'Your business here' }, desc: { es: 'Así se verá tu ficha para los visitantes.', en: 'This is how visitors will see your listing.' }, demo: true, lat: 0, lon: 0 };
      $('#tierprev').innerHTML = '<div class="grid one">' + placeCard(demo) + '</div><p class="hint">📸 ' + (t.photos || 3) + ' ' + _('fotos incluidas', 'photos included') + '</p>';
    };
    var drawCalc = function () {
      var total = 0, h = tiers.map(function (t) {
        var n = S.calc[t.id], sub = n * price[t.id]; total += sub;
        return '<label class="crow"><span>' + esc(L(t.name)) + '<small>$' + price[t.id].toLocaleString('es-MX') + '</small></span><input type="range" min="0" max="300" value="' + n + '" data-calc="' + t.id + '"><b>' + n + '</b></label>';
      }).join('');
      var cost = 40000;
      $('#calc').innerHTML = h + '<div class="total"><small>' + _('Ingreso anual estimado', 'Estimated annual revenue') + '</small><b>$' + total.toLocaleString('es-MX') + ' MXN</b><small>' + _('Cubre', 'Covers') + ' ' + (total / cost).toFixed(1) + '× ' + _('el costo anual de la versión completa (≈ $40,000)', 'the yearly cost of the full version (≈ $40,000)') + '</small></div>';
    };
    drawPrev(); drawCalc(); S.drawPrev = drawPrev; S.drawCalc = drawCalc;
  }

  /* ================= GESTIÓN (demo de panel municipal) ================= */
  function rAdmin() { H.admin(); }
  function themePanel() {
    var sp = S.sponsor, cur = activeTheme();
    var opts = '<option value="auto"' + (S.themeMode === 'auto' ? ' selected' : '') + '>' + _('Automático (por fecha y eventos)', 'Automatic (by date and events)') + '</option>' + D.themes.map(function (t) { return '<option value="' + t.id + '"' + (S.themeMode === t.id ? ' selected' : '') + '>' + esc(L(t.name)) + '</option>'; }).join('');
    return '<section class="panel wide"><h2>🎨 ' + _('Tema visual y patrocinio', 'Visual theme and sponsorship') + '</h2><div class="two-col tight"><div>' +
      '<label>' + _('Tema de la app', 'App theme') + '<select data-bind="root.themeMode">' + opts + '</select></label>' +
      '<p class="hint">' + _('Hoy se muestra: ', 'Showing today: ') + '<b>' + esc(L(cur.name)) + '</b>. ' + _('Los temas por fecha son fiestas patrias, Día de Muertos, Navidad y Año Nuevo. Un evento masivo con tema también cambia la app mientras ocurre.', 'Date themes are Independence Day, Day of the Dead, Christmas and New Year. A themed mass event also changes the app while it takes place.') + '</p></div><div>' +
      '<label class="chk"><input type="checkbox" data-bind="sponsor.on"' + (sp.on ? ' checked' : '') + '> ' + _('Patrocinio activo', 'Sponsorship active') + '</label>' +
      '<label>' + _('Marca o empresa patrocinadora', 'Sponsor brand') + '<input data-bind="sponsor.name" value="' + esc(sp.name) + '"></label>' +
      '<label>' + _('Lema', 'Tagline') + '<input data-bind="sponsor.tagline" value="' + esc(sp.tagline) + '"></label>' +
      '<label>' + _('Mensaje de bienvenida (opcional)', 'Welcome message (optional)') + '<textarea data-bind="sponsor.msg" rows="2">' + esc(sp.msg) + '</textarea></label>' +
      '<div class="row2"><label>' + _('Color principal', 'Primary color') + '<input type="color" data-bind="sponsor.primary" value="' + sp.primary + '"></label><label>' + _('Color de acento', 'Accent color') + '<input type="color" data-bind="sponsor.accent" value="' + sp.accent + '"></label></div>' +
      '<label class="chk"><input type="checkbox" data-bind="sponsor.useColors"' + (sp.useColors ? ' checked' : '') + '> ' + _('Usar los colores de la marca en toda la app', 'Use brand colors across the app') + '</label>' +
      '<div class="row2"><label>' + _('Inicia', 'Starts') + '<input type="date" data-bind="sponsor.start" value="' + sp.start + '"></label><label>' + _('Termina', 'Ends') + '<input type="date" data-bind="sponsor.end" value="' + sp.end + '"></label></div>' +
      '<label>' + _('Logo (PNG o JPG, máx. 300 KB)', 'Logo (PNG or JPG, max 300 KB)') + '<input type="file" accept="image/*" data-logo></label>' +
      (sp.logo ? '<div class="logo-row"><img class="logo-prev" src="' + sp.logo + '" alt="logo"><button class="btn ghost" data-act="clearLogo">' + _('Quitar logo', 'Remove logo') + '</button></div>' : '') +
      '<div class="stack"><button class="btn primary" data-act="saveSponsor">' + _('Guardar y ver en Inicio', 'Save and view on Home') + '</button><button class="btn ghost" data-act="offSponsor">' + _('Desactivar patrocinio', 'Turn off sponsorship') + '</button></div></div></div></section>';
  }
  function adminBind(e) {
    var t = e.target, b = t.getAttribute && t.getAttribute('data-bind'); if (!b) return;
    var p = b.split('.'), obj = p[0] === 'root' ? S : S[p[0]], v = t.type === 'checkbox' ? t.checked : t.type === 'number' ? +t.value : t.value;
    obj[p[1]] = v;
    if (p[0] === 'sponsor') store.set('tec_sponsor', S.sponsor);
    if (p[1] === 'themeMode') store.set('tec_theme', v);
    if (e.type === 'change' && (p[0] === 'sponsor' || p[1] === 'themeMode')) applyTheme();
  }
  /* ---------- modo atracción ---------- */
  var idleSec = q.has('idle') ? +q.get('idle') : 150, idleT = null, attractI = null;
  function resetIdle() { clearTimeout(idleT); if (idleSec > 0) idleT = setTimeout(startAttract, idleSec * 1000); }
  function startAttract() {
    H.onIdle();
    if (!$('#modal').hidden) return;
    var items = places().filter(function (p) { return p.tier !== 'basic' && p.zone !== 'region'; }).map(function (p) { return { t: L(p.name), s: L(p.desc), c: cat(p.cat).icon, seed: M.hash(p.id) }; })
      .concat(events().filter(function (e) { return e.mass && endOf(e) >= D.today; }).map(function (e) { return { t: L(e.title), s: dfmt(e.date, { day: 'numeric', month: 'long' }) + ' · ' + orgText(e), c: kind(e.kind).icon, seed: M.hash(e.id) }; }));
    var i = 0, el = $('#attract'), sl = $('#attract-slide');
    $('#attract-touch').textContent = _('Toca para comenzar', 'Touch to start');
    var show = function () { var it = items[i++ % items.length]; sl.classList.remove('in'); setTimeout(function () { sl.innerHTML = M.scene(it.seed, it.c) + '<div class="attract-text"><h2>' + esc(it.t) + '</h2><p>' + esc(it.s) + '</p></div>'; sl.classList.add('in'); }, 250); };
    el.hidden = false; show(); attractI = setInterval(show, 6000);
  }
  function orgText(e) { return e.org === 'municipal' ? _('Ayuntamiento', 'City Hall') : _('Privado', 'Private'); }
  function stopAttract() { if ($('#attract').hidden) return false; $('#attract').hidden = true; clearInterval(attractI); return true; }

  /* ---------- acciones ---------- */
  function act(a, el, ev) {
    var id = el.getAttribute('data-id');
    switch (a) {
      case 'openPlace': go('#/lugar/' + id); break;
      case 'openEvent': go('#/evento/' + id); break;
      case 'favPlace': ev.stopPropagation(); tripToggle('p', id); refreshFav(); break;
      case 'favEvent': ev.stopPropagation(); tripToggle('e', id); refreshFav(); break;
      case 'closeModal': closeModal(); break;
      case 'openSettings': openSettings(); break;
      case 'closePop': closePop(); break;
      case 'toggleDark': S.dark = isDark() ? 'light' : 'dark'; store.set('tec_dark', S.dark); applyDark(); renderSettings(); break;
      case 'setLang': S.lang = id; store.set('tec_lang', S.lang); applyLang(); route(); renderSettings(); break;
      case 'setFont': S.font = +id; store.set('tec_font', S.font); applyFont(); renderSettings(); break;
      case 'toggleFull': if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); closePop(); break;
      case 'openThemes': closePop(); openThemes(); break;
      case 'showInstall': closePop(); showInstall(); break;
      case 'goAdmin': closePop(); go('#/gestion'); break;
      case 'mPromo': S.map.promoOnly = !S.map.promoOnly; mapRefresh(false); break;
      case 'setTheme': S.themeMode = id; store.set('tec_theme', id); applyTheme(); closeModal(); toast('🎨 ' + _('Tema aplicado', 'Theme applied')); if (location.hash.replace(/^#\/?/, '') === '') route(); break;
      case 'saveSponsor': store.set('tec_sponsor', S.sponsor); applyTheme(); toast('✅ ' + _('Guardado. Mira el resultado en Inicio.', 'Saved. See the result on Home.')); go('#/'); break;
      case 'offSponsor': S.sponsor.on = false; store.set('tec_sponsor', S.sponsor); applyTheme(); rAdmin(); break;
      case 'clearLogo': S.sponsor.logo = ''; store.set('tec_sponsor', S.sponsor); rAdmin(); break;
      case 'closeTrip': closeTrip(); break;
      case 'goMass': S.ev.org = 'mass'; S.ev.kind = 'all'; S.ev.day = null; go('#/eventos'); break;
      case 'goCat': if (id === 'eventos') { S.ev.org = 'mass'; go('#/eventos'); } else { S.ex.cats = {}; S.ex.cats[id] = 1; S.ex.q = ''; go('#/explorar'); } break;
      case 'scrollMore': ev.preventDefault(); $('#home-more').scrollIntoView({ behavior: 'smooth' }); break;
      case 'exCat': S.ex.cats[id] ? delete S.ex.cats[id] : (S.ex.cats[id] = 1); $('#excats').innerHTML = catChips(S.ex.cats, 'exCat'); S.exDraw(); break;
      case 'mPick': var it = group[+id]; if (it) it.on(); break;
      case 'mZoomGroup': if (mp && S.groupPts) { $('#mapcard').hidden = true; mp.fit(S.groupPts, 70); } break;
      case 'mGroup': setMapGroup(id); break;
      case 'mType': setMapGroup(S.map.group, id); break;
      case 'mCat': S.map.cats[id] ? delete S.map.cats[id] : (S.map.cats[id] = 1); mapRefresh(false); break;
      case 'selPlace': selectPlace(id, true); break;
      case 'hideCard': $('#mapcard').hidden = true; S.map.sel = null; mapRefresh(false); break;
      case 'mFit': if (mp) { mp.fit(mapPlaces(), 60); } break;
      case 'mEv': S.map.showEv = !S.map.showEv; mapRefresh(false); break;
      case 'mReg': S.map.region = !S.map.region; mapRefresh(false); if (mp) { if (S.map.region) mp.fit(mapPlaces(), 60); else mp.setView(D.center.lat, D.center.lon, 15); } break;
      case 'mTrip': S.map.trip = !S.map.trip; if (S.map.trip && tripStops().length < 2) toast(_('Guarda al menos 2 lugares con ♡ para ver tu ruta', 'Save at least 2 places with ♡ to see your route')); mapRefresh(false); if (S.map.trip && mp && tripStops().length > 1) mp.fit(tripStops(), 70); break;
      case 'cancelPick': S.pick = null; go('#/gestion'); break;
      case 'gal': var gi = +el.getAttribute('data-i'), pp = place(id); $('#gal-main').firstChild.outerHTML = sceneFor(pp, gi); $$('.thumb').forEach(function (t, i) { t.classList.toggle('on', i === gi); }); break;
      case 'seeOnMap': var sp = place(id); S.map.sel = id; S.map.view = { lat: sp.lat, lon: sp.lon, z: 16 }; S.map.group = null; S.map.cats = {}; S.map.q = ''; if (sp.zone === 'region') S.map.region = true; go('#/mapa'); break;
      case 'social': toast('🔗 ' + _('Enlace de ejemplo: aquí irá el perfil de ', 'Sample link: the business ') + el.getAttribute('data-n') + _(' del comercio', ' profile will go here')); break;
      case 'pickDay': var dd0 = el.getAttribute('data-d'); S.ev.day = (S.ev.day === dd0) ? null : dd0; rEvents(); break;
      case 'calPrev': var m1 = new Date(S.ev.month); S.ev.month = new Date(m1.getFullYear(), m1.getMonth() - 1, 1).getTime(); rEvents(); break;
      case 'calNext': var m2 = new Date(S.ev.month); S.ev.month = new Date(m2.getFullYear(), m2.getMonth() + 1, 1).getTime(); rEvents(); break;
      case 'calToday': S.ev.month = Date.now(); S.ev.day = D.today; rEvents(); break;
      case 'evOrg': S.ev.org = id; S.ev.day = null; rEvents(); break;
      case 'evKind': S.ev.kind = id; S.ev.day = null; rEvents(); break;
      case 'ics': downloadICS(evt(id)); break;
      case 'selRoute': S.route = id; rRoutes(); break;
      case 'routeAdd': D.routes.filter(function (r) { return r.id === id; })[0].stops.forEach(function (sid) { if (!tripHas('p', sid)) S.trip.p.push(sid); }); saveTrip(); toast('🧳 ' + _('Ruta agregada a tu itinerario', 'Route added to your itinerary')); break;
      case 'routeMap': var rr = D.routes.filter(function (r) { return r.id === id; })[0], rs = rr.stops.map(place); S.map.group = null; S.map.cats = {}; S.map.q = ''; S.map.region = true; S.map.routeLine = { pts: rs, color: rr.color }; S.map.view = null; go('#/mapa'); setTimeout(function () { if (mp) mp.fit(rs, 80); }, 60); break;
      case 'tierSel': S.tierSel = id; $$('.tier .btn').forEach(function (b) { b.classList.toggle('primary', b.getAttribute('data-id') === id); }); S.drawPrev(); break;
      case 'login': S.admin = true; rAdmin(); break;
      case 'logout': S.admin = false; rAdmin(); break;
      case 'pickLoc': S.pick = S.draft; S.map.routeLine = null; go('#/mapa'); break;
      case 'delPlace': S.custom.places = S.custom.places.filter(function (p) { return p.id !== id; }); saveCustom(); rAdmin(); break;
      case 'delEvent': S.custom.events = S.custom.events.filter(function (p) { return p.id !== id; }); saveCustom(); rAdmin(); break;
      case 'resetDemo': S.custom = { places: [], events: [] }; S.trip = { p: [], e: [] }; saveCustom(); saveTrip(); S.clicks = {}; toast('↺ ' + _('Demostración restablecida', 'Demo reset')); rAdmin(); break;
      case 'csv': var rows = [['id', 'nombre', 'categoria', 'nivel', 'lat', 'lon', 'telefono', 'horario']].concat(places().map(function (p) { return [p.id, L(p.name), p.cat, p.tier, p.lat, p.lon, p.phone || '', p.hours || '']; }));
        download('﻿' + rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n'), 'padron-tecate.csv', 'text/csv'); toast('⬇️ ' + _('Padrón exportado', 'Directory exported')); break;
      case 'tripSort':
        var st = tripStops(); if (st.length > 2) { var ord = [st.shift()]; while (st.length) { var last = ord[ord.length - 1], bi = 0, bd = 1e9; st.forEach(function (s, i) { var dd = hav(last, s); if (dd < bd) { bd = dd; bi = i; } }); ord.push(st.splice(bi, 1)[0]); } S.trip.p = ord.map(function (p) { return p.id; }); saveTrip(); } renderTrip(); break;
      case 'tripMap': closeTrip(); S.map.trip = true; S.map.view = null; S.map.group = null; S.map.cats = {}; S.map.q = ''; go('#/mapa'); setTimeout(function () { if (mp && tripStops().length) mp.fit(tripStops(), 80); }, 60); break;
      case 'tripPrint': document.body.classList.add('print-trip'); window.print(); setTimeout(function () { document.body.classList.remove('print-trip'); }, 500); break;
      case 'tripClear': S.trip = { p: [], e: [] }; saveTrip(); renderTrip(); refreshFav(); break;
      default: H.act(a, el, ev, id);
    }
  }
  function refreshFav() {
    var v = location.hash.replace(/^#\/?/, '').split('/')[0];
    if (v === 'mapa') { mapRefresh(false); if (S.map.sel) showMapCard(S.map.sel); }
    else if (v === 'lugar' || v === 'evento' || v === 'explorar' || v === '' || v === 'eventos' || v === 'rutas') {
      var y = window.scrollY, hid = decodeURIComponent(location.hash.split('/')[2] || ''); route(); window.scrollTo(0, y);
    }
    if (!$('#drawer').hidden) renderTrip();
  }

  /* ---------- ajustes: un solo botón con todos los controles ---------- */
  function openSettings() { $('#pop').hidden = false; renderSettings(); }
  function closePop() { $('#pop').hidden = true; }
  var ic = function (n) { return M.ic(n); };
  function popRow(icon, label, action, extra, sub, id) {
    return '<button class="pop-row" data-act="' + action + '"' + (id != null ? ' data-id="' + id + '"' : '') + '><i>' + icon + '</i><span>' + label + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + (extra || '') + '</button>';
  }
  function segRow(icon, label, opts, cur, action) {
    return '<div class="pop-row seg"><i>' + icon + '</i><span>' + label + '</span><div class="segs">' + opts.map(function (o) {
      return '<button class="' + (String(o[0]) === String(cur) ? 'on' : '') + '" data-act="' + action + '" data-id="' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div></div>';
  }
  function renderSettings() {
    var a = H.auth(), d = isDark(), h = '<div class="pop-back" data-act="closePop"></div><div class="pop-card" role="dialog" aria-label="' + _('Ajustes', 'Settings') + '">' +
      '<div class="pop-head"><b>' + ic('settings') + ' ' + _('Ajustes', 'Settings') + '</b><button class="modal-x" data-act="closePop" aria-label="x">✕</button></div>' +
      '<div class="pop-sec"><small>' + _('Apariencia', 'Appearance') + '</small>' +
      popRow(ic(d ? 'light_mode' : 'dark_mode'), _('Modo oscuro', 'Dark mode'), 'toggleDark', '<em class="sw' + (d ? ' on' : '') + '"></em>') +
      segRow(ic('language'), _('Idioma', 'Language'), [['es', 'ES'], ['en', 'EN']], S.lang, 'setLang') +
      segRow(ic('text_increase'), _('Tamaño de letra', 'Text size'), [[0, 'A'], [1, 'A+'], [2, 'A++']], S.font, 'setFont') +
      popRow(ic('palette'), _('Tema visual', 'Visual theme'), 'openThemes', '<em>' + ic('chevron_right') + '</em>', esc(L(activeTheme().name))) +
      popRow(ic('fullscreen'), _('Pantalla completa', 'Full screen'), 'toggleFull') +
      (standalone() ? '' : popRow(ic('install_mobile'), _('Instalar como app', 'Install as app'), 'showInstall', '<em>' + ic('chevron_right') + '</em>')) + '</div>' +
      '<div class="pop-sec"><small>' + _('Cuenta y avisos', 'Account and alerts') + '</small>' +
      (H.settingsExtra ? H.settingsExtra() : '') +
      popRow(ic('event'), _('Avisos de eventos', 'Event alerts'), 'subscribe', '<em>' + ic('chevron_right') + '</em>', _('Opcional · no necesitas registrarte para usar la app', 'Optional · you do not need to sign up to use the app')) +
      (a ? popRow(ic('settings'), _('Panel de gestión', 'Management panel'), 'goAdmin', '<em>' + ic('chevron_right') + '</em>', esc(a.email || (a.role === 'admin' ? _('Administrador', 'Administrator') : ''))) + popRow(ic('close'), _('Cerrar sesión', 'Sign out'), 'adLogout') :
        popRow(ic('person'), _('Acceso comercios y Ayuntamiento', 'Business and City Hall access'), 'goAdmin', '<em>' + ic('chevron_right') + '</em>', _('Con PIN o correo', 'With PIN or email'))) + '</div>' +
      (H.settingsMore ? H.settingsMore() : '') +
      '<p class="pop-foot">Tecate Pueblo Mágico · ' + _('versión de demostración', 'demo version') + '</p></div>';
    $('#pop').innerHTML = h;
  }

  /* ---------- eventos globales ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]'); resetIdle();
    if (!el) return; act(el.getAttribute('data-act'), el, e);
  });
  document.addEventListener('keydown', function (e) {
    resetIdle();
    if (e.key === 'Escape') { if (!$('#pop').hidden) closePop(); else if (!$('#modal').hidden) closeModal(); else if (!$('#drawer').hidden) closeTrip(); else stopAttract(); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.card[data-act],.erow[data-act]')) { e.preventDefault(); e.target.click(); }
  });
  ['pointerdown', 'wheel', 'touchstart'].forEach(function (n) {
    document.addEventListener(n, function () { resetIdle(); }, { passive: true });
  });
  $('#attract').addEventListener('pointerdown', function () { stopAttract(); go('#/'); });
  document.addEventListener('input', function (e) {
    adminBind(e);
    var k = e.target.getAttribute && e.target.getAttribute('data-calc');
    if (k && S.drawCalc) {
      S.calc[k] = +e.target.value; var pos = $$('input[data-calc]').indexOf(e.target); S.drawCalc();
      var again = $$('input[data-calc]')[pos]; if (again) again.focus();
    }
  });
  document.addEventListener('change', function (e) {
    adminBind(e);
    if (e.target.hasAttribute && e.target.hasAttribute('data-logo')) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      if (f.size > 300 * 1024) { toast(_('El logo pesa más de 300 KB', 'Logo is over 300 KB')); return; }
      var r = new FileReader(); r.onload = function () { S.sponsor.logo = r.result; store.set('tec_sponsor', S.sponsor); toast('✅ ' + _('Logo cargado', 'Logo loaded')); rAdmin(); }; r.readAsDataURL(f);
    }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.getAttribute('data-form'); if (!f) return; e.preventDefault();
    if (f === 'search') { S.ex.q = $('#hq').value; S.ex.cats = {}; go('#/explorar'); }
    if (H.submit) H.submit(f, e);
  });
  window.addEventListener('hashchange', route);
  window.addEventListener('scroll', onScroll, { passive: true });
  $('#btn-trip').addEventListener('click', openTrip);
  $('#btn-settings').addEventListener('click', openSettings);
  function applyLang() { document.documentElement.lang = S.lang; var bs = $('[data-t="brandSub"]'); if (bs) bs.textContent = _('Pueblo Mágico', 'Magical Town'); $('#splash-msg').textContent = _('Preparando tu experiencia…', 'Preparing your experience…'); }
  function applyFont() { document.documentElement.style.fontSize = (100 + S.font * 12) + '%'; }

  /* ---------- arranque con pantalla de carga ---------- */
  applyLang(); applyFont(); updTrip(); applyDark(); applyTheme(); if (H.syncUser) H.syncUser();
  if (window.matchMedia) { var mq = matchMedia('(prefers-color-scheme: dark)'); if (mq.addEventListener) mq.addEventListener('change', function () { if (S.dark == null) applyDark(); }); }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredInstall = e; });
  window.addEventListener('appinstalled', function () { deferredInstall = null; toast('✅ ' + _('App instalada', 'App installed')); });
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) { navigator.serviceWorker.register('sw.js').catch(function () {}); }
  var steps = [_('Cargando mapa…', 'Loading map…'), _('Cargando eventos…', 'Loading events…'), _('Cargando lugares…', 'Loading places…'), _('¡Listo!', 'Ready!')];
  var prog = 0, bar = $('#splash-bar'), msg = $('#splash-msg'), fast = q.has('fast');
  function finish() {
    document.body.classList.remove('loading'); $('#shell').hidden = false; route();
    $('#splash').classList.add('done'); setTimeout(function () { $('#splash').hidden = true; }, 700); resetIdle();
  }
  window.TEC = { S: S, D: D, M: M, $: $, $$: $$, esc: esc, _: _, L: L, store: store, toast: toast, openModal: openModal, closeModal: closeModal, go: go, route: route,
    places: places, events: events, place: place, placeAny: placeAny, evt: evt, cat: cat, tier: tier, kind: kind, pd: pd, iso: iso, dfmt: dfmt, money: money, loc: loc,
    placeCard: placeCard, eventCard: eventCard, sceneFor: sceneFor, evArt: evArt, promoActive: promoActive, promoTheme: promoTheme, activeTheme: activeTheme, applyTheme: applyTheme,
    themePanel: themePanel, themeById: themeById, iconKey: iconKey, directions: directions, hav: hav, download: download, VIEWS: VIEWS, H: H, main: main, saveCustom: saveCustom,
    closeTrip: closeTrip, openTrip: openTrip, saveTrip: saveTrip, refreshFav: refreshFav, tripStops: tripStops,
    chips: chips, closePop: closePop, renderSettings: renderSettings, endOf: endOf, openThemes: openThemes, track: track, tripHas: tripHas, withOver: withOver };
  function boot() { if (fast) finish(); else {
    var tm = setInterval(function () {
      prog += 1; bar.style.width = Math.min(100, prog * 25) + '%'; msg.textContent = steps[Math.min(prog - 1, 3)] || steps[3];
      if (prog >= 4) { clearInterval(tm); setTimeout(finish, 450); }
    }, 480);
  } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

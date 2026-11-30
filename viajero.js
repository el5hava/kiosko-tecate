/* Viajero: cuenta gratuita de visitante + planificador avanzado de visita (solo registrados), compartir por WhatsApp/QR, calendario y plan compartido. */
(function () {
  'use strict';
  var T = window.TEC; if (!T) return;
  var S = T.S, D = T.D, M = T.M, H = T.H, $ = T.$, esc = T.esc, _ = T._, L = T.L, store = T.store, toast = T.toast;
  var ic = function (n) { return M.ic(n); };
  var pad = function (n) { return String(n).padStart(2, '0'); };

  /* ---------- almacenamiento y sesión ---------- */
  var sess = {
    get: function () { try { return JSON.parse(sessionStorage.getItem('tec_vis') || localStorage.getItem('tec_vis') || 'null'); } catch (e) { return null; } },
    set: function (v, remember) {
      try { sessionStorage.removeItem('tec_vis'); localStorage.removeItem('tec_vis'); if (v) (remember ? localStorage : sessionStorage).setItem('tec_vis', JSON.stringify(v)); } catch (e) {}
    }
  };
  S.users = store.get('tec_users', []);
  S.vis = sess.get();
  S.vtab = 'up'; S.vtries = { n: 0, until: 0 }; S.vShared = null;
  var saveUsers = function () { store.set('tec_users', S.users); };
  var userOf = function (email) { return S.users.filter(function (u) { return u.email === email; })[0]; };
  var cur = function () { return S.vis ? userOf(S.vis.email) : null; };
  function plan() {
    var u = cur(); if (!u) return null;
    if (!u.plan) u.plan = { name: '', start: D.today, n: 1, items: [] };
    return u.plan;
  }
  var savePlan = function () { saveUsers(); };

  /* ---------- PIN con hash (SHA-256 con sal) ---------- */
  var newSalt = function () { return Math.random().toString(36).slice(2) + Date.now().toString(36); };
  function hashPin(pin, salt) {
    try {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin)).then(function (b) {
        return Array.prototype.map.call(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, '0'); }).join('');
      });
    } catch (e) { var h = 5381, s = salt + pin; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return Promise.resolve('f' + h); }
  }
  var okMail = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); };
  var okPin = function (p) { return /^\d{4,6}$/.test(p); };
  var locked = function () { return Date.now() < S.vtries.until; };
  function failTry() {
    S.vtries.n++;
    if (S.vtries.n >= 5) { S.vtries.until = Date.now() + 60000; S.vtries.n = 0; toast(_('Demasiados intentos. Espera 1 minuto.', 'Too many attempts. Wait 1 minute.')); }
    else toast(_('Correo o PIN incorrecto', 'Wrong email or PIN'));
  }
  function startSession(u, remember) {
    S.vis = { email: u.email, name: u.name }; sess.set(S.vis, remember); S.vRemember = !!remember; S.vtries.n = 0;
    toast('✅ ' + _('Bienvenido, ', 'Welcome, ') + u.name.split(' ')[0]);
  }
  function logout(silent) {
    S.vis = null; sess.set(null); syncUser();
    if (!silent) toast(_('Sesión cerrada', 'Signed out'));
    if (!/^#\/gestion/.test(location.hash)) T.route();
  }

  /* ---------- utilidades de fechas y lugares ---------- */
  var dayDate = function (p, i) { var d = T.pd(p.start); d.setDate(d.getDate() + i); return T.iso(d); };
  var dayLabel = function (p, i) { return T.dfmt(dayDate(p, i), { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, function (c) { return c.toUpperCase(); }); };
  var itemName = function (it) { var o = it.k === 'e' ? T.evt(it.id) : T.place(it.id); return o ? L(o.name || o.title) : ''; };
  var itemObj = function (it) { return it.k === 'e' ? T.evt(it.id) : T.place(it.id); };
  var SLOTS = ['09:00', '11:00', '13:30', '16:00', '18:30'];
  function nextTime(p, day) {
    var used = p.items.filter(function (i) { return i.day === day; }).map(function (i) { return i.time; });
    for (var i = 0; i < SLOTS.length; i++) if (used.indexOf(SLOTS[i]) < 0) return SLOTS[i];
    return '20:00';
  }
  function sorted(p) {
    return p.items.map(function (it, i) { return { it: it, i: i }; }).filter(function (x) { return itemObj(x.it); })
      .sort(function (a, b) { return a.it.day - b.it.day || (a.it.time < b.it.time ? -1 : a.it.time > b.it.time ? 1 : 0); });
  }
  function kmOfDay(p, day) {
    var pts = sorted(p).filter(function (x) { return x.it.day === day && x.it.k === 'p'; }).map(function (x) { return T.place(x.it.id); }), km = 0;
    for (var i = 1; i < pts.length; i++) km += T.hav(pts[i - 1], pts[i]); return km;
  }
  function addItem(p, k, id, day, time) {
    if (p.items.some(function (i) { return i.k === k && i.id === id && i.day === day; })) return false;
    p.items.push({ k: k, id: id, day: day, time: time || nextTime(p, day), note: '' }); return true;
  }

  /* ---------- texto, enlace y QR para compartir ---------- */
  var b64 = {
    enc: function (s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
    dec: function (s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }
  };
  function packPlan(p) { return b64.enc(JSON.stringify({ n: p.name.slice(0, 50), s: p.start, d: p.n, i: p.items.map(function (i) { return [i.k, i.id, i.day, i.time, (i.note || '').slice(0, 60)]; }) })); }
  function unpackPlan(code) {
    try {
      var o = JSON.parse(b64.dec(code)); if (!o || !Array.isArray(o.i)) return null;
      return { name: String(o.n || '').slice(0, 50), start: /^\d{4}-\d{2}-\d{2}$/.test(o.s) ? o.s : D.today, n: Math.min(7, Math.max(1, +o.d || 1)),
        items: o.i.slice(0, 60).map(function (r) { return { k: r[0] === 'e' ? 'e' : 'p', id: String(r[1]), day: Math.max(0, +r[2] || 0), time: /^\d{2}:\d{2}$/.test(r[3]) ? r[3] : '09:00', note: String(r[4] || '').slice(0, 60) }; }) };
    } catch (e) { return null; }
  }
  function shareUrl(p) { return location.href.split('#')[0] + '#/plan/' + packPlan(p); }
  function planText(p, withLink) {
    var t = '🧳 ' + (p.name || _('Mi viaje a Tecate Pueblo Mágico', 'My trip to Tecate Magical Town')) + '\n', rows = sorted(p), d;
    for (d = 0; d < p.n; d++) {
      var r = rows.filter(function (x) { return x.it.day === d; }); if (!r.length) continue;
      t += '\n' + dayLabel(p, d) + '\n' + r.map(function (x) { return '• ' + x.it.time + ' ' + itemName(x.it) + (x.it.note ? ' (' + x.it.note + ')' : ''); }).join('\n') + '\n';
    }
    return t + (withLink ? '\n' + shareUrl(p) : '');
  }
  function qrSvg(text) {
    if (typeof qrcode !== 'function') return '';
    try { var q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); } catch (e) { return ''; }
  }
  function openQR(url, title) {
    var svg = qrSvg(url), long = !svg;
    T.openModal('<h2>' + ic('qr_code') + ' ' + _('Llévalo en tu celular', 'Take it on your phone') + '</h2>' +
      (long ? '<p>' + _('El plan es muy largo para un código QR. Usa "Copiar" o WhatsApp.', 'The plan is too long for a QR code. Use "Copy" or WhatsApp.') + '</p>' :
        '<p>' + _('Escanea con la cámara de tu celular para abrir ', 'Scan with your phone camera to open ') + '<b>' + esc(title) + '</b>.</p><div class="qrbox">' + svg + '</div>') +
      '<p class="hint">' + (/^https?:/.test(location.protocol) && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? _('El enlace funciona en cualquier celular con internet.', 'The link works on any phone with internet.') :
        _('Demostración local: el QR solo abre en un celular cuando la página está publicada en internet (por ejemplo GitHub Pages).', 'Local demo: the QR only opens on a phone once the site is published online (for example GitHub Pages).')) + '</p>');
  }
  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { toast('✅ ' + _('Copiado', 'Copied')); }, fallback);
    else fallback();
    function fallback() { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('✅ ' + _('Copiado', 'Copied')); } catch (e) { toast(_('No se pudo copiar', 'Could not copy')); } ta.remove(); }
  }

  /* ---------- calendario (.ics) del plan ---------- */
  function icsStamp(day, time) { return day.replace(/-/g, '') + 'T' + (time || '09:00').replace(':', '') + '00'; }
  function planICS(p) {
    var l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tecate Pueblo Magico//Mi viaje//ES'];
    sorted(p).forEach(function (x, n) {
      var o = itemObj(x.it), date = dayDate(p, x.it.day), h = parseInt(x.it.time, 10), end = pad(Math.min(23, h + 1)) + x.it.time.slice(2);
      l.push('BEGIN:VEVENT', 'UID:viaje' + n + '-' + Date.now() + '@tecate-kiosko', 'DTSTAMP:' + icsStamp(D.today, '00:00'), 'DTSTART:' + icsStamp(date, x.it.time), 'DTEND:' + icsStamp(date, end),
        'SUMMARY:' + itemName(x.it).replace(/[,;\n]/g, ' '), 'LOCATION:' + (x.it.k === 'p' ? itemName(x.it).replace(/[,;\n]/g, ' ') + ' Tecate B.C.' : 'Tecate B.C.'), 'DESCRIPTION:' + (x.it.note || '').replace(/[,;\n]/g, ' '), 'END:VEVENT');
    });
    l.push('END:VCALENDAR'); T.download(l.join('\r\n'), 'mi-viaje-tecate.ics', 'text/calendar');
  }

  /* ---------- vistas ---------- */
  function benefits() {
    var b = [['calendar_month', 'Plan por días con horarios y notas', 'Day-by-day plan with times and notes'], ['auto_awesome', 'Genera un itinerario con un toque (aventura, salud, fotos…)', 'Build an itinerary in one tap (adventure, health, photos…)'],
      ['qr_code', 'Compártelo por WhatsApp o QR para llevarlo en tu celular', 'Share it by WhatsApp or QR to take it on your phone'], ['event', 'Expórtalo a tu calendario y guarda tu viaje en tu cuenta', 'Export to your calendar and keep your trip in your account']];
    return '<ul class="vben">' + b.map(function (x) { return '<li>' + ic(x[0]) + '<span>' + _(x[1], x[2]) + '</span></li>'; }).join('') + '</ul>';
  }
  function gateHTML(msg) {
    var up = S.vtab === 'up';
    return '<div class="wrap narrow vgate"><div class="page-head"><h1>🧳 ' + _('Mi viaje', 'My trip') + '</h1><p>' + (msg || _('Planifica tu visita a Tecate día por día. Es gratis y solo necesitas registrarte para estas funciones; todo lo demás de la app es libre.', 'Plan your Tecate visit day by day. It is free and you only need an account for these features; the rest of the app stays open.')) + '</p></div>' +
      '<div class="seg-tabs"><button class="' + (up ? 'on' : '') + '" data-act="vTab" data-id="up">' + _('Crear cuenta', 'Create account') + '</button><button class="' + (up ? '' : 'on') + '" data-act="vTab" data-id="in">' + _('Ya tengo cuenta', 'I have an account') + '</button></div>' +
      (up ? '<form data-form="vregister" class="vform"><label>' + _('Nombre', 'Name') + '<input name="name" required maxlength="40" autocomplete="name"></label><label>' + _('Correo', 'Email') + '<input type="email" name="email" required maxlength="80" autocomplete="email"></label>' +
        '<label>' + _('PIN de 4 a 6 números', '4 to 6 digit PIN') + '<input type="password" name="pin" required inputmode="numeric" pattern="\\d{4,6}" maxlength="6" autocomplete="new-password"></label>' +
        '<label class="chk"><input type="checkbox" name="alerts" checked> ' + _('Quiero recibir avisos de eventos (opcional)', 'I want event alerts (optional)') + '</label>' +
        '<label class="chk"><input type="checkbox" name="consent" required> ' + _('Acepto el ', 'I accept the ') + '<button type="button" class="link" data-act="privacy">' + _('aviso de privacidad', 'privacy notice') + '</button></label>' +
        '<label class="chk"><input type="checkbox" name="remember"> ' + _('Mantener mi sesión en este dispositivo (no marques en un kiosko público)', 'Keep me signed in on this device (do not tick on a public kiosk)') + '</label>' +
        '<button class="btn primary" type="submit">' + _('Crear cuenta gratis', 'Create free account') + '</button></form>' :
        '<form data-form="vlogin" class="vform"><label>' + _('Correo', 'Email') + '<input type="email" name="email" required autocomplete="email"></label><label>PIN<input type="password" name="pin" required inputmode="numeric" maxlength="6" autocomplete="current-password"></label>' +
        '<label class="chk"><input type="checkbox" name="remember"> ' + _('Mantener mi sesión en este dispositivo', 'Keep me signed in on this device') + '</label><button class="btn primary" type="submit">' + _('Entrar', 'Sign in') + '</button></form>') +
      benefits() + '<p class="hint">' + _('Demostración: la cuenta y el plan se guardan solo en este navegador. En el sitio real se conectan a un servidor y a un inicio de sesión con Google o correo.', 'Demo: your account and plan are stored only in this browser. On the real site they connect to a server and Google/email sign-in.') + '</p></div>';
  }

  function dayBlock(p, d, rows) {
    var evs = T.events().filter(function (e) { var dd = dayDate(p, d); return e.date <= dd && T.endOf(e) >= dd && !p.items.some(function (i) { return i.k === 'e' && i.id === e.id && i.day === d; }); }).slice(0, 4);
    var km = kmOfDay(p, d), places = T.places();
    return '<section class="vday"><h3>' + ic('today') + ' ' + _('Día ', 'Day ') + (d + 1) + ' · ' + esc(dayLabel(p, d)) + (km ? '<small>≈ ' + km.toFixed(1) + ' km</small>' : '') + '</h3>' +
      (rows.length ? '<ul class="vitems">' + rows.map(function (x) {
        var c = x.it.k === 'p' ? T.cat(T.place(x.it.id).cat) : null;
        return '<li><input type="time" class="vtime" value="' + esc(x.it.time) + '" data-vf="time" data-i="' + x.i + '" aria-label="' + _('Hora', 'Time') + '"><div class="vmain"><button class="stepbtn" data-act="' + (x.it.k === 'e' ? 'openEvent' : 'openPlace') + '" data-id="' + esc(x.it.id) + '"><b>' + (c ? c.icon + ' ' : '📅 ') + esc(itemName(x.it)) + '</b></button>' +
          '<input class="vnote" value="' + esc(x.it.note) + '" maxlength="60" placeholder="' + _('Nota (opcional)', 'Note (optional)') + '" data-vf="note" data-i="' + x.i + '"></div>' +
          '<button class="mini" data-act="vRm" data-id="' + x.i + '" aria-label="' + _('Quitar', 'Remove') + '">✕</button></li>';
      }).join('') + '</ul>' : '<p class="hint">' + _('Sin paradas todavía.', 'No stops yet.') + '</p>') +
      '<div class="vadd"><select data-vsel="' + d + '" aria-label="' + _('Agregar lugar', 'Add place') + '"><option value="">+ ' + _('Agregar un lugar…', 'Add a place…') + '</option>' +
      places.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(L(x.name)) + '</option>'; }).join('') + '</select>' +
      (evs.length ? '<div class="vevs"><small>' + _('Eventos ese día:', 'Events that day:') + '</small>' + evs.map(function (e) { return '<button class="chip" data-act="vAddEv" data-id="' + esc(e.id) + '" data-d="' + d + '">+ ' + esc(L(e.title)) + '</button>'; }).join('') + '</div>' : '') + '</div></section>';
  }

  function plannerHTML() {
    var u = cur(), p = plan(), rows = sorted(p), d, days = '', saved = S.trip.p.length + S.trip.e.length;
    for (d = 0; d < p.n; d++) days += dayBlock(p, d, rows.filter(function (x) { return x.it.day === d; }));
    return '<div class="wrap vplan"><div class="page-head"><h1>🧳 ' + _('Mi viaje', 'My trip') + '</h1><p>' + _('Hola, ', 'Hi, ') + '<b>' + esc(u.name.split(' ')[0]) + '</b>. ' + _('Arma tu visita día por día.', 'Build your visit day by day.') + '</p></div>' +
      '<div class="vcard vsetup"><label>' + _('Nombre del viaje', 'Trip name') + '<input data-vf="name" value="' + esc(p.name) + '" maxlength="50" placeholder="' + _('Ej. Fin de semana en Tecate', 'E.g. Weekend in Tecate') + '"></label>' +
      '<label>' + _('Fecha de inicio', 'Start date') + '<input type="date" data-vf="start" value="' + p.start + '" min="' + D.today + '"></label>' +
      '<label>' + _('Días', 'Days') + '<select data-vf="n">' + [1, 2, 3, 4, 5, 6, 7].map(function (n) { return '<option value="' + n + '"' + (n === p.n ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="vcard"><b>' + ic('auto_awesome') + ' ' + _('Generar con un toque', 'Generate in one tap') + '</b><div class="vchips">' + D.routes.map(function (r) { return '<button class="chip" data-act="vGen" data-id="' + r.id + '">' + r.icon + ' ' + esc(L(r.name)) + '</button>'; }).join('') +
      '<button class="chip" data-act="vGen" data-id="saved"' + (saved ? '' : ' disabled') + '>🧳 ' + _('Mis guardados ♡', 'My saved ♡') + ' (' + saved + ')</button></div></div>' +
      days + '<div class="vcard vacts"><button class="btn primary" data-act="vWA">' + ic('share') + ' WhatsApp</button><button class="btn" data-act="vQR">' + ic('qr_code') + ' ' + _('Código QR', 'QR code') + '</button>' +
      '<button class="btn" data-act="vCopy">' + ic('content_copy') + ' ' + _('Copiar', 'Copy') + '</button>' + (navigator.share ? '<button class="btn" data-act="vNative">' + ic('share') + ' ' + _('Compartir…', 'Share…') + '</button>' : '') +
      '<button class="btn" data-act="vICS">' + ic('event') + ' ' + _('Calendario (.ics)', 'Calendar (.ics)') + '</button><button class="btn" data-act="vMap">' + ic('map') + ' ' + _('Ver en el mapa', 'View on map') + '</button>' +
      '<button class="btn" data-act="vSort">' + ic('route') + ' ' + _('Ordenar por cercanía', 'Sort by proximity') + '</button><button class="btn" data-act="vPrint">' + ic('print') + ' ' + _('Imprimir', 'Print') + '</button>' +
      '<button class="btn ghost" data-act="vClear">' + _('Vaciar plan', 'Clear plan') + '</button></div>' +
      '<div class="vcard vacct"><small>' + esc(u.email) + '</small><div class="stack"><button class="btn ghost" data-act="vOut">' + _('Cerrar sesión', 'Sign out') + '</button><button class="btn ghost" data-act="vDelAsk">' + _('Borrar mi cuenta', 'Delete my account') + '</button></div></div></div>';
  }

  function rViaje() {
    if (!S.vis || !cur()) { S.vis = null; T.main.innerHTML = gateHTML(); return; }
    T.main.innerHTML = plannerHTML();
  }

  /* plan compartido: se puede ver sin cuenta; guardarlo y editarlo exige cuenta */
  function rPlan(code) {
    var p = unpackPlan(code); S.vShared = p ? code : null;
    if (!p) { T.main.innerHTML = '<div class="empty">🔎<p>' + _('Este plan no es válido', 'This plan is not valid') + '</p></div>'; return; }
    var rows = sorted(p), d, h = '';
    for (d = 0; d < p.n; d++) {
      var r = rows.filter(function (x) { return x.it.day === d; });
      h += '<section class="vday"><h3>' + ic('today') + ' ' + _('Día ', 'Day ') + (d + 1) + ' · ' + esc(dayLabel(p, d)) + '</h3>' + (r.length ? '<ul class="vitems ro">' + r.map(function (x) {
        return '<li><span class="vtime">' + x.it.time + '</span><div class="vmain"><button class="stepbtn" data-act="' + (x.it.k === 'e' ? 'openEvent' : 'openPlace') + '" data-id="' + esc(x.it.id) + '"><b>' + esc(itemName(x.it)) + '</b></button>' + (x.it.note ? '<small>' + esc(x.it.note) + '</small>' : '') + '</div></li>';
      }).join('') + '</ul>' : '<p class="hint">—</p>') + '</section>';
    }
    T.main.innerHTML = '<div class="wrap narrow vplan"><div class="page-head"><h1>🧳 ' + esc(p.name || _('Plan compartido', 'Shared plan')) + '</h1><p>' + _('Alguien compartió este viaje contigo.', 'Someone shared this trip with you.') + '</p></div>' + h +
      '<div class="vcard vacts"><button class="btn primary" data-act="vSaveShared">' + ic('bookmark_add') + ' ' + _('Guardar en mi cuenta', 'Save to my account') + '</button><button class="btn" data-act="vICSShared">' + ic('event') + ' ' + _('Calendario (.ics)', 'Calendar (.ics)') + '</button></div>' +
      '<p class="hint">' + _('Para guardar y editar este plan necesitas una cuenta gratuita.', 'To save and edit this plan you need a free account.') + '</p></div>';
  }
  T.VIEWS.viaje = rViaje; T.VIEWS.plan = rPlan;

  /* ---------- ganchos: cajón de itinerario y ajustes ---------- */
  H.tripExtra = function () {
    return '<div class="vpromo">' + (S.vis ? '<b>' + ic('calendar_month') + ' ' + _('Planificador avanzado', 'Advanced planner') + '</b><p class="hint">' + _('Organiza tu viaje por días y horarios, compártelo y llévalo en tu celular.', 'Organize your trip by days and times, share it and take it on your phone.') + '</p><button class="btn primary" data-act="vOpen">' + _('Abrir Mi viaje', 'Open My trip') + '</button>' :
      '<b>' + ic('lock') + ' ' + _('Más funciones con cuenta gratuita', 'More with a free account') + '</b><p class="hint">' + _('Plan por días, generación automática, WhatsApp, QR y calendario. Regístrate para usarlas.', 'Day-by-day plan, auto-generation, WhatsApp, QR and calendar. Sign up to use them.') + '</p><button class="btn primary" data-act="vOpen">' + _('Crear cuenta gratis', 'Create free account') + '</button>') + '</div>';
  };
  H.settingsExtra = function () {
    var row = function (icon, label, act, sub) { return '<button class="pop-row" data-act="' + act + '"><i>' + ic(icon) + '</i><span>' + label + (sub ? '<small>' + sub + '</small>' : '') + '</span><em>' + ic('chevron_right') + '</em></button>'; };
    return row('luggage', S.vis ? _('Mi viaje (planificador)', 'My trip (planner)') : _('Regístrate gratis', 'Sign up free'), 'vOpen', S.vis ? esc(S.vis.email) : _('Guarda lugares, rutas y arma tu viaje', 'Save places, routes and plan your trip')) + (S.vis ? row('logout', _('Cerrar sesión de visitante', 'Sign out (visitor)'), 'vOut') : '');
  };
  /* compartir un lugar o evento (abierto para todos) */
  function pageUrl(kind, id) { return location.href.split('#')[0] + '#/' + kind + '/' + id; }
  function shareBar(kind, id, title) {
    var u = pageUrl(kind, id);
    var route = kind === 'lugar' && T.place(id) ? '<button class="btn primary" data-act="vQRGo" data-id="' + esc(id) + '">' + ic('qr_code') + ' ' + _('Cómo llegar: QR a tu celular', 'Directions: QR to your phone') + '</button>' : '';
    var invite = member() ? '' : '<p class="vhint">' + _('¿Quieres guardar lugares y armar tu viaje?', 'Want to save places and plan your trip?') + ' <button class="link" data-act="vOpen">' + _('Crea tu cuenta gratis', 'Create a free account') + '</button></p>';
    return '<div class="sharebar">' + route + '<a class="btn" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=' + encodeURIComponent(title + ' - Tecate Pueblo Mágico ' + u) + '">' + ic('share') + ' WhatsApp</a>' +
      '<button class="btn" data-act="vQRPage" data-id="' + kind + '/' + esc(id) + '" data-n="' + esc(title) + '">' + ic('qr_code') + ' ' + _('QR de esta página', 'QR of this page') + '</button></div>' + invite;
  }
  var prevAbout = H.placeAbout, prevEvx = H.eventExtra;
  H.placeAbout = function (p) { return prevAbout(p) + shareBar('lugar', p.id, L(p.name)); };
  H.eventExtra = function (e) { return shareBar('evento', e.id, L(e.title)) + prevEvx(e); };
  var qrPage = function (el, ev, id) { openQR(location.href.split('#')[0] + '#/' + id, el.getAttribute('data-n') || ''); };

  /* ---------- visitante (lo indispensable) y registrado (funciones ampliadas) ---------- */
  function member() { return !!(S.vis || H.auth()); }
  T.isMember = member;
  function syncUser() { document.documentElement.setAttribute('data-user', member() ? 'member' : 'guest'); }
  var prevFooter = H.footer;
  H.footer = function (compact) {
    syncUser();
    return prevFooter(compact).replace('<div class="fact">', '<div class="fact"><button class="flink" data-act="vBiz">' + ic('storefront') + ' ' + _('Anuncia tu negocio aquí', 'List your business here') + '</button>');
  };
  function openHelp() {
    T.openModal('<h2>' + ic('emergency') + ' ' + _('Ayuda y emergencias', 'Help and emergencies') + '</h2>' +
      '<div class="stack"><a class="btn primary wide" href="tel:911">' + ic('call') + ' 911 · ' + _('Emergencias', 'Emergency') + '</a><a class="btn wide" href="tel:089">' + ic('call') + ' 089 · ' + _('Denuncia anónima', 'Anonymous report') + '</a>' +
      (T.place('modulo') ? '<button class="btn wide" data-act="vModulo">' + ic('info') + ' ' + _('Módulo de información turística', 'Tourist information booth') + '</button>' : '') +
      '<button class="btn wide" data-act="contact" data-id="eco">' + ic('business') + ' ' + esc(L(S.site.contacts.eco.name)) + '</button><button class="btn wide" data-act="contact" data-id="imacte">' + ic('theater_comedy') + ' ' + esc(L(S.site.contacts.imacte.name)) + '</button></div>');
  }
  function openBiz() {
    T.openModal('<h2>' + ic('storefront') + ' ' + _('Aparece en el kiosko', 'Get listed on the kiosk') + '</h2><p>' + _('Deja 3 datos y te contactamos para poner tu negocio o servicio en el mapa. También puedes patrocinar eventos y temporadas.', 'Leave 3 details and we will contact you to put your business or service on the map. You can also sponsor events and seasons.') + '</p>' +
      '<form data-form="vbiz" class="vform"><label>' + _('Nombre del negocio o servicio', 'Business or service name') + '<input name="biz" required maxlength="80"></label>' +
      '<label>' + _('WhatsApp o teléfono', 'WhatsApp or phone') + '<input name="tel" type="tel" required maxlength="20" inputmode="tel"></label>' +
      '<label>' + _('Tu nombre', 'Your name') + '<input name="name" required maxlength="40"></label>' +
      '<label class="chk"><input type="checkbox" name="consent" required> ' + _('Acepto que me contacten y el ', 'I agree to be contacted and the ') + '<button type="button" class="link" data-act="privacy">' + _('aviso de privacidad', 'privacy notice') + '</button></label>' +
      '<button class="btn primary" type="submit">' + _('Quiero aparecer', 'List my business') + '</button></form>' +
      '<p><button class="link" data-act="vPlans">' + _('Ver planes de membresía', 'See membership plans') + '</button></p>');
  }
  function sendBiz(form) {
    var fd = new FormData(form), g = function (k, n) { return String(fd.get(k) || '').trim().slice(0, n); }, biz = g('biz', 80), tel = g('tel', 20), name = g('name', 40);
    if (!biz || !name || tel.replace(/\D/g, '').length < 7) { toast(_('Revisa el nombre y el teléfono', 'Check the name and phone')); return; }
    S.sugs.push({ id: 'g' + Date.now(), name: '🏪 ' + biz, text: 'Quiere aparecer en el kiosko. Contacto: ' + name + ' · ' + tel, email: '', date: D.today });
    store.set('tec_sugs', S.sugs);
    T.openModal('<h2>' + ic('check') + ' ' + _('¡Listo!', 'Done!') + '</h2><p>' + _('Recibimos tu solicitud. Si quieres adelantar, crea tu cuenta de comercio y llena tu perfil con fotos y horarios.', 'We got your request. To get ahead, create your business account and fill in your profile.') + '</p><div class="stack"><button class="btn primary" data-act="vProfile">' + _('Crear mi perfil de comercio', 'Create my business profile') + '</button><button class="btn ghost" data-act="closeModal">' + _('Terminar', 'Finish') + '</button></div>');
  }
  /* rutas y spots de foto: solo registrados */
  [['rutas', 'Regístrate gratis para ver las rutas sugeridas y armar tu viaje.', 'Sign up free to see suggested routes and plan your trip.'], ['fotos', 'Regístrate gratis para ver los spots de foto y su ruta.', 'Sign up free to see photo spots and their route.']].forEach(function (x) {
    var open = T.VIEWS[x[0]];
    T.VIEWS[x[0]] = function (id) { if (member()) open(id); else { S.pendingView = x[0]; T.main.innerHTML = gateHTML(_(x[1], x[2])); } };
  });

  /* enlaces de ayuda, negocios y contacto: dentro del engrane */
  H.settingsMore = function () {
    var row = function (icon, label, act, id) { return '<button class="pop-row" data-act="' + act + '"' + (id ? ' data-id="' + id + '"' : '') + '><i>' + ic(icon) + '</i><span>' + label + '</span><em>' + ic('chevron_right') + '</em></button>'; };
    var c = S.site.contacts, logos = (S.site.gov || []).map(function (g) { return g.img && /^data:image\//.test(g.img) ? '<img src="' + g.img + '" alt="' + esc(g.name) + '">' : ''; }).join('');
    return '<div class="pop-sec"><small>' + _('Ayuda y contacto', 'Help and contact') + '</small>' + row('emergency', _('Ayuda y emergencias', 'Help and emergencies'), 'vHelp') + row('storefront', _('Anuncia tu negocio', 'List your business'), 'vBiz') +
      row('business', esc(L(c.eco.name)), 'vContact', 'eco') + row('theater_comedy', 'IMACTE', 'vContact', 'imacte') + row('info', _('Aviso de privacidad', 'Privacy notice'), 'vPrivacy') + '</div>' + (logos ? '<div class="pop-logos">' + logos + '</div>' : '');
  };
  H.syncUser = syncUser;

  var prevIdle = H.onIdle;
  var remembered = function () { try { return localStorage.getItem('tec_vis') !== null; } catch (e) { return false; } };
  H.onIdle = function () { if (prevIdle) prevIdle(); if (S.vis && !remembered()) { logout(true); if (/^#\/(viaje|plan)/.test(location.hash)) T.go('#/'); } };

  /* ---------- acciones ---------- */
  function fromRoute(p, id) {
    var stops;
    if (id === 'saved') {
      stops = S.trip.p.slice();
      S.trip.e.forEach(function (eid) { var e = T.evt(eid); if (!e) return; var di = Math.round((T.pd(e.date) - T.pd(p.start)) / 864e5); addItem(p, 'e', eid, di >= 0 && di < p.n ? di : 0, e.time); });
    } else { var r = D.routes.filter(function (x) { return x.id === id; })[0]; stops = r ? r.stops.slice() : []; }
    var per = Math.max(1, Math.ceil(stops.length / p.n)), added = 0;
    stops.forEach(function (sid, i) { if (T.place(sid) && addItem(p, 'p', sid, Math.min(p.n - 1, Math.floor(i / per)))) added++; });
    return added;
  }
  var ACT = {
    vQRPage: qrPage,
    vQRGo: function (el, ev, id) { var p = T.place(id); if (p) openQR(T.directions(p), _('cómo llegar a ', 'directions to ') + L(p.name)); },
    vContact: function (el, ev, id) { T.closePop(); prevAct('contact', el, ev, id); },
    vPrivacy: function (el, ev, id) { T.closePop(); prevAct('privacy', el, ev, id); },
    vHelp: function () { T.closePop(); openHelp(); }, vBiz: function () { T.closePop(); openBiz(); },
    vModulo: function () { T.closeModal(); T.go('#/lugar/modulo'); },
    vPlans: function () { T.closeModal(); T.go('#/membresias'); },
    vProfile: function () { T.closeModal(); S.loginTab = 'merchant'; T.go('#/gestion'); },
    vOpen: function () { S.pendingView = null; T.closePop(); T.closeTrip(); T.closeModal(); T.go('#/viaje'); },
    vTab: function (el, ev, id) { S.vtab = id; T.route(); },
    vOut: function () { T.closePop(); logout(); },
    vDelAsk: function () { T.openModal('<h2>' + _('¿Borrar tu cuenta?', 'Delete your account?') + '</h2><p>' + _('Se eliminarán tu cuenta y tu plan de este dispositivo. No se puede deshacer.', 'Your account and plan will be removed from this device. This cannot be undone.') + '</p><div class="stack"><button class="btn primary" data-act="vDel">' + _('Sí, borrar', 'Yes, delete') + '</button><button class="btn ghost" data-act="closeModal">' + _('Cancelar', 'Cancel') + '</button></div>'); },
    vDel: function () { var em = S.vis && S.vis.email; S.users = S.users.filter(function (u) { return u.email !== em; }); saveUsers(); S.subs = (S.subs || []).filter(function (s) { return s.email !== em; }); store.set('tec_subs', S.subs); T.closeModal(); logout(true); T.go('#/'); toast(_('Cuenta eliminada', 'Account deleted')); },
    vGen: function (el, ev, id) { var p = plan(); if (!p) return; var n = fromRoute(p, id); savePlan(); rViaje(); toast(n ? '✨ ' + n + _(' paradas agregadas', ' stops added') : _('Esas paradas ya estaban en tu plan', 'Those stops were already in your plan')); },
    vAddEv: function (el, ev, id) { var p = plan(), d = +el.getAttribute('data-d'), e = T.evt(id); addItem(p, 'e', id, d, e && e.time); savePlan(); rViaje(); },
    vRm: function (el, ev, id) { var p = plan(); p.items.splice(+id, 1); savePlan(); rViaje(); },
    vSort: function () {
      var p = plan(); for (var d = 0; d < p.n; d++) {
        var rows = sorted(p).filter(function (x) { return x.it.day === d && x.it.k === 'p'; }), pts = rows.map(function (x) { return x.it; });
        if (pts.length < 3) continue; var times = pts.map(function (i) { return i.time; }), left = pts.slice(), ord = [left.shift()];
        while (left.length) { var last = T.place(ord[ord.length - 1].id), bi = 0, bd = 1e9; left.forEach(function (it, i) { var dd = T.hav(last, T.place(it.id)); if (dd < bd) { bd = dd; bi = i; } }); ord.push(left.splice(bi, 1)[0]); }
        ord.forEach(function (it, i) { it.time = times[i]; });
      } savePlan(); rViaje(); toast('🧭 ' + _('Ordenado por cercanía', 'Sorted by proximity'));
    },
    vClear: function () { var p = plan(); p.items = []; savePlan(); rViaje(); },
    vWA: function () { window.open('https://wa.me/?text=' + encodeURIComponent(planText(plan(), true)), '_blank', 'noopener'); },
    vCopy: function () { copyText(planText(plan(), true)); },
    vNative: function () { var p = plan(); navigator.share({ title: p.name || 'Tecate', text: planText(p, false), url: shareUrl(p) }).catch(function () {}); },
    vQR: function () { var p = plan(); openQR(shareUrl(p), p.name || _('tu viaje', 'your trip')); },
    vICS: function () { planICS(plan()); },
    vMap: function () { var p = plan(), ids = []; sorted(p).forEach(function (x) { if (x.it.k === 'p' && ids.indexOf(x.it.id) < 0) ids.push(x.it.id); }); if (ids.length < 2) { toast(_('Agrega al menos 2 lugares', 'Add at least 2 places')); return; } S.trip.p = ids; T.saveTrip(); S.map.trip = true; S.map.view = null; S.map.group = null; S.map.cats = {}; S.map.q = ''; T.go('#/mapa'); },
    vPrint: function () { document.body.classList.add('print-viaje'); window.print(); setTimeout(function () { document.body.classList.remove('print-viaje'); }, 500); },
    vICSShared: function () { var p = unpackPlan(S.vShared); if (p) planICS(p); },
    vSaveShared: function () {
      var sp = unpackPlan(S.vShared); if (!sp) return;
      if (!cur()) { S.pendingShared = S.vShared; S.vtab = 'up'; T.main.innerHTML = gateHTML(_('Crea tu cuenta gratuita para guardar este plan y editarlo.', 'Create your free account to save and edit this plan.')); return; }
      var u = cur(); u.plan = sp; savePlan(); toast('✅ ' + _('Plan guardado en tu cuenta', 'Plan saved to your account')); T.go('#/viaje');
    }
  };
  var prevAct = H.act;
  H.act = function (a, el, ev, id) { if (ACT[a]) ACT[a](el, ev, id); else prevAct(a, el, ev, id); };

  /* ---------- formularios: registro e inicio de sesión ---------- */
  function afterAuth() { if (S.pendingShared) { var sp = unpackPlan(S.pendingShared); S.pendingShared = null; if (sp && !(plan().items.length)) cur().plan = sp, saveUsers(); } var to = '#/' + (S.pendingView || 'viaje'); S.pendingView = null; syncUser(); if (location.hash === to) T.route(); else T.go(to); }
  function register(form) {
    var fd = new FormData(form), name = String(fd.get('name') || '').trim().slice(0, 40), email = String(fd.get('email') || '').trim().toLowerCase(), pin = String(fd.get('pin') || '');
    if (!name) { toast(_('Escribe tu nombre', 'Enter your name')); return; }
    if (!okMail(email)) { toast(_('Escribe un correo válido', 'Enter a valid email')); return; }
    if (!okPin(pin)) { toast(_('El PIN debe tener de 4 a 6 números', 'PIN must be 4 to 6 digits')); return; }
    if (userOf(email)) { toast(_('Ese correo ya tiene cuenta. Inicia sesión.', 'That email already has an account. Sign in.')); S.vtab = 'in'; T.route(); return; }
    var salt = newSalt(), remember = !!fd.get('remember'), alerts = !!fd.get('alerts');
    hashPin(pin, salt).then(function (hash) {
      var u = { email: email, name: name, salt: salt, hash: hash, date: D.today, plan: { name: '', start: D.today, n: 1, items: [] } };
      S.users.push(u); saveUsers();
      if (alerts && !(S.subs || []).some(function (s) { return s.email === email; })) { S.subs = S.subs || []; S.subs.push({ id: 's' + Date.now(), email: email, name: name, interests: [], lang: S.lang, date: D.today, consent: true }); store.set('tec_subs', S.subs); }
      startSession(u, remember); afterAuth();
    });
  }
  function signIn(form) {
    if (locked()) { toast(_('Espera un momento e intenta de nuevo', 'Wait a moment and try again')); return; }
    var fd = new FormData(form), email = String(fd.get('email') || '').trim().toLowerCase(), pin = String(fd.get('pin') || ''), u = userOf(email), remember = !!fd.get('remember');
    if (!u) { failTry(); return; }
    hashPin(pin, u.salt).then(function (hash) { if (hash === u.hash) { startSession(u, remember); afterAuth(); } else failTry(); });
  }
  var prevSubmit = H.submit;
  H.submit = function (f, e) {
    if (f === 'vbiz') sendBiz(e.target); else if (f === 'vregister') register(e.target); else if (f === 'vlogin') signIn(e.target); else if (prevSubmit) prevSubmit(f, e);
  };

  /* ---------- edición en línea (fecha, nombre, hora, nota, agregar lugar) ---------- */
  document.addEventListener('change', function (e) {
    var t = e.target, vf = t.getAttribute && t.getAttribute('data-vf'), sel = t.getAttribute && t.getAttribute('data-vsel');
    if (!vf && sel == null) return; var p = plan(); if (!p) return;
    if (sel != null) { if (t.value) { addItem(p, 'p', t.value, +sel); savePlan(); rViaje(); } return; }
    if (vf === 'name') { p.name = t.value.slice(0, 50); savePlan(); return; }
    if (vf === 'note') { p.items[+t.getAttribute('data-i')].note = t.value.slice(0, 60); savePlan(); return; }
    if (vf === 'time') { if (/^\d{2}:\d{2}$/.test(t.value)) { p.items[+t.getAttribute('data-i')].time = t.value; savePlan(); rViaje(); } return; }
    if (vf === 'start') { if (/^\d{4}-\d{2}-\d{2}$/.test(t.value)) { p.start = t.value; savePlan(); rViaje(); } return; }
    if (vf === 'n') { p.n = Math.min(7, Math.max(1, +t.value || 1)); p.items.forEach(function (i) { if (i.day >= p.n) i.day = p.n - 1; }); savePlan(); rViaje(); }
  });

  syncUser();
  T.viajero = { cur: cur, plan: plan, qrSvg: qrSvg, openQR: openQR, shareUrl: shareUrl, packPlan: packPlan, unpackPlan: unpackPlan };
})();

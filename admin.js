/* Gestión: acceso por PIN / correo, panel por rol, formularios de comercio y evento, aprobaciones, promociones, sitio y logos.
   NOTA: en esta demostración todo se guarda en el navegador de esta computadora. Un sitio real debe usar un servidor
   (Google / correo / WordPress) para autenticar y guardar. */
(function () {
  'use strict';
  var T = window.TEC; if (!T) return;
  var S = T.S, D = T.D, M = T.M, H = T.H, $ = T.$, $$ = T.$$, esc = T.esc, _ = T._, L = T.L, store = T.store, toast = T.toast, links = T.links;
  var ic = function (n) { return M.ic(n); };

  /* ---------- almacenamiento con aviso de espacio ---------- */
  function persist(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function saveAll() {
    var ok = persist('tec_custom', S.custom) && persist('tec_over', S.over);
    if (!ok) toast(_('No hay espacio en este navegador: usa menos fotos o más pequeñas.', 'No space left in this browser: use fewer or smaller photos.'));
    return ok;
  }
  var sget = function (k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } };
  var sset = function (k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  /* ---------- estado ---------- */
  S.admin = store.get('tec_admin', null);          // { salt, hash, email }
  S.accounts = store.get('tec_accounts', []);      // comercios: { email, name, salt, hash, date }
  S.auth = sget('tec_auth');                       // sesión: { role, email, name }
  S.adTab = 'resumen'; S.adView = 'list'; S.loginTab = 'admin'; S.tries = { n: 0, until: 0 };
  var isAdmin = function () { return !!(S.auth && S.auth.role === 'admin'); };
  H.auth = function () { return S.auth; };
  H.onIdle = function () { if (S.auth) logout(true); };
  function logout(idle) { S.auth = null; sset('tec_auth', null); S.adView = 'list'; if (/gestion/.test(location.hash)) { if (idle) T.go('#/'); else render(); } }

  /* ---------- PIN con hash (SHA-256 con sal) ---------- */
  var newSalt = function () { return Math.random().toString(36).slice(2) + Date.now().toString(36); };
  function hashPin(pin, salt) {
    try {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin)).then(function (b) {
        return Array.prototype.map.call(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, '0'); }).join('');
      });
    } catch (e) { var h = 5381, s = salt + pin; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return Promise.resolve('f' + h); }
  }
  var okPin = function (p) { return /^\d{4,8}$/.test(p); };
  function locked() { return Date.now() < S.tries.until; }
  function fail() {
    S.tries.n++; if (S.tries.n >= 5) { S.tries.until = Date.now() + 60000; S.tries.n = 0; toast(_('Demasiados intentos. Espera 1 minuto.', 'Too many attempts. Wait 1 minute.')); }
    else toast(_('PIN o correo incorrecto', 'Wrong PIN or email'));
  }
  function login(a) { S.auth = a; sset('tec_auth', a); S.tries.n = 0; S.adTab = 'resumen'; S.adView = 'list'; toast('✅ ' + _('Sesión iniciada', 'Signed in')); render(); }

  /* ---------- modelos de formulario ---------- */
  var newPlace = function () {
    return { id: '', name: '', nameEn: '', cat: 'comercio', desc: '', descEn: '', addr: '', hours: '', phone: '', whatsapp: '', email: '', web: '', fb: '', ig: '', tiktok: '', price: '', langs: ['es'], pay: [], amen: [],
      hl: [{ t: '', d: '' }, { t: '', d: '' }, { t: '', d: '' }], offer: { title: '', text: '', until: '' }, photos: [], video: '', lat: null, lon: null,
      spot: { on: false, best: '', tip: '' }, tier: 'basic', promo: { on: false, until: '', plan: 'mapa', themes: [], amount: 0, label: '' }, promoRequest: false };
  };
  var newEvent = function () {
    return { id: '', title: '', titleEn: '', desc: '', cat: 'cultura', mass: false, org: isAdmin() ? 'municipal' : 'privado', kind: 'feria', date: '', endDate: '', time: '10:00', place: '', price: 0,
      tickets: '', organizer: '', contact: '', photo: '', theme: '', attendance: 0, schedule: '' };
  };
  S.pf = newPlace(); S.ef = newEvent();

  function loadPlace(p) {
    var f = newPlace(), c = JSON.parse(JSON.stringify(p));
    f.id = p.id; f.name = L2(c.name, 'es'); f.nameEn = L2(c.name, 'en'); f.desc = L2(c.desc, 'es'); f.descEn = L2(c.desc, 'en');
    ['cat', 'addr', 'hours', 'phone', 'whatsapp', 'email', 'web', 'fb', 'ig', 'tiktok', 'price', 'video', 'lat', 'lon', 'tier'].forEach(function (k) { if (c[k] != null) f[k] = c[k]; });
    ['langs', 'pay', 'amen', 'photos'].forEach(function (k) { if (c[k]) f[k] = c[k]; });
    if (c.hl && c.hl.length) { f.hl = c.hl.concat([{ t: '', d: '' }, { t: '', d: '' }, { t: '', d: '' }]).slice(0, 3); }
    if (c.offer) f.offer = Object.assign(f.offer, c.offer);
    if (c.spot) f.spot = { on: true, best: L2(c.spot.best, 'es'), tip: L2(c.spot.tip, 'es') };
    if (c.promo) f.promo = Object.assign(f.promo, c.promo);
    f.promoRequest = !!c.promoRequest;
    if (f.name === f.nameEn) f.nameEn = ''; if (f.desc === f.descEn) f.descEn = '';
    return f;
  }
  function L2(o, l) { return o && typeof o === 'object' ? (o[l] || o.es || '') : (o || ''); }
  var bi = function (es, en) { return { es: es || '', en: en || es || '' }; };

  /* construye el lugar a partir del formulario (también para la vista previa) */
  function buildPlace(f, preview) {
    var p = {
      name: bi(f.name.trim(), f.nameEn.trim()), desc: bi(f.desc.trim(), f.descEn.trim()), cat: f.cat, lat: +f.lat, lon: +f.lon, addr: f.addr.trim(), hours: f.hours.trim(), phone: f.phone.trim(),
      whatsapp: f.whatsapp.trim(), email: f.email.trim(), web: f.web.trim(), fb: f.fb.trim(), ig: f.ig.trim(), tiktok: f.tiktok.trim(), price: f.price, langs: f.langs, pay: f.pay, amen: f.amen,
      hl: f.hl.filter(function (x) { return x.t.trim(); }), offer: f.offer.title.trim() ? f.offer : null, photos: f.photos, video: f.video.trim(), tags: [],
      spot: f.spot.on ? { best: bi(f.spot.best.trim() || 'Hora dorada', ''), tip: bi(f.spot.tip.trim() || 'Comparte tu foto con ' + (S.site.hashtag || '#TecatePuebloMagico'), '') } : null
    };
    if (isAdmin()) { p.tier = f.tier; p.promo = f.promo.on ? { on: true, until: f.promo.until, plan: f.promo.plan, themes: f.promo.themes, amount: +f.promo.amount || 0, label: f.promo.label } : { on: false }; p.promoRequest = false; }
    else p.promoRequest = !!f.promoRequest;
    if (preview) { p.id = 'prev'; p.tier = p.tier || 'basic'; p.custom = true; if (!p.lat) { p.lat = D.center.lat; p.lon = D.center.lon; } }
    return p;
  }

  /* ---------- helpers de formulario ---------- */
  var getPath = function (path) { return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, S); };
  function setPath(path, v) { var p = path.split('.'), o = S; for (var i = 0; i < p.length - 1; i++) o = o[p[i]]; o[p[p.length - 1]] = v; }
  var fld = function (label, path, opts) {
    opts = opts || {}; var v = getPath(path);
    return '<label class="' + (opts.cls || '') + '">' + label + '<input ' + (opts.type ? 'type="' + opts.type + '" ' : '') + (opts.ph ? 'placeholder="' + esc(opts.ph) + '" ' : '') + (opts.max ? 'maxlength="' + opts.max + '" ' : '') + (opts.req ? 'required ' : '') + (opts.step ? 'step="' + opts.step + '" ' : '') + 'data-f="' + path + '" value="' + esc(v == null ? '' : v) + '"></label>';
  };
  var area = function (label, path, rows, max, req) { return '<label>' + label + '<textarea rows="' + rows + '" maxlength="' + max + '" ' + (req ? 'required ' : '') + 'data-f="' + path + '">' + esc(getPath(path) || '') + '</textarea></label>'; };
  var sel = function (label, path, list) { var v = getPath(path); return '<label>' + label + '<select data-f="' + path + '">' + list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>'; };
  var chk = function (label, path) { return '<label class="chk"><input type="checkbox" data-f="' + path + '"' + (getPath(path) ? ' checked' : '') + '> ' + label + '</label>'; };
  var tog = function (path, list) {
    var cur = getPath(path) || [];
    return '<div class="chips">' + list.map(function (o) { return '<button type="button" class="chip' + (cur.indexOf(o[0]) > -1 ? ' on' : '') + '" data-act="adTog" data-path="' + path + '" data-v="' + o[0] + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
  };
  var fs = function (title, body) { return '<fieldset class="fs"><legend>' + title + '</legend>' + body + '</fieldset>'; };
  var catOpts = function () { return D.cats.filter(function (c) { return c.id !== 'eventos'; }).map(function (c) { return [c.id, L(c.name)]; }); };

  /* ---------- compresión de imágenes ---------- */
  function compress(file, max, q, png) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () {
        var im = new Image();
        im.onload = function () {
          var k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
          var g = c.getContext('2d'); if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(im, 0, 0, c.width, c.height);
          res(png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', q));
        };
        im.onerror = rej; im.src = fr.result;
      };
      fr.onerror = rej; fr.readAsDataURL(file);
    });
  }
  function photosHTML() {
    var ph = S.pf.photos;
    return ph.map(function (u, i) { return '<div class="ph"><img src="' + u + '" alt=""><button type="button" class="mini" data-act="adPhotoDel" data-i="' + i + '" aria-label="x">✕</button></div>'; }).join('') || '<p class="hint">' + _('Aún sin fotos. Sube hasta 6.', 'No photos yet. Upload up to 6.') + '</p>';
  }

  /* ---------- vista general ---------- */
  function render() { if (!S.auth) loginView(); else panel(); }
  H.admin = render;

  /* ---------- acceso ---------- */
  function loginView() {
    var t = S.loginTab, a = S.admin;
    var body = '';
    if (t === 'admin') {
      body = !a ? '<p>' + _('Primera vez: crea el PIN del Ayuntamiento. Guárdalo bien; controla todo el panel.', 'First time: create the City Hall PIN. Keep it safe; it controls the whole panel.') + '</p>' +
        '<form data-form="adSetup"><label>' + _('Correo del administrador (opcional)', 'Administrator email (optional)') + '<input type="email" name="email" maxlength="80"></label>' +
        '<label>' + _('PIN (4 a 8 números)', 'PIN (4 to 8 digits)') + '<input type="password" name="pin" inputmode="numeric" pattern="\\d{4,8}" maxlength="8" required autocomplete="new-password"></label>' +
        '<label>' + _('Repite el PIN', 'Repeat PIN') + '<input type="password" name="pin2" inputmode="numeric" pattern="\\d{4,8}" maxlength="8" required autocomplete="new-password"></label>' +
        '<button class="btn primary big" type="submit">' + ic('check') + ' ' + _('Crear PIN y entrar', 'Create PIN and sign in') + '</button></form>' :
        '<p>' + _('Ingresa el PIN de administrador.', 'Enter the administrator PIN.') + '</p><form data-form="adLogin"><label>PIN<input type="password" name="pin" inputmode="numeric" pattern="\\d{4,8}" maxlength="8" required autocomplete="current-password" autofocus></label>' +
        '<button class="btn primary big" type="submit">' + ic('check') + ' ' + _('Entrar', 'Sign in') + '</button></form>';
    } else {
      body = '<p>' + _('Entra con el correo y el PIN de tu comercio.', 'Sign in with your business email and PIN.') + '</p><form data-form="mLogin"><label>' + _('Correo', 'Email') + '<input type="email" name="email" required maxlength="80" autocomplete="username"></label>' +
        '<label>PIN<input type="password" name="pin" inputmode="numeric" pattern="\\d{4,8}" maxlength="8" required autocomplete="current-password"></label><button class="btn primary big" type="submit">' + ic('check') + ' ' + _('Entrar', 'Sign in') + '</button></form>' +
        '<details class="reg"><summary>' + _('Crear cuenta de comercio', 'Create business account') + '</summary><form data-form="mReg"><label>' + _('Nombre del comercio', 'Business name') + '<input name="name" required maxlength="60"></label>' +
        '<label>' + _('Correo', 'Email') + '<input type="email" name="email" required maxlength="80" autocomplete="username"></label><label>' + _('PIN (4 a 8 números)', 'PIN (4 to 8 digits)') + '<input type="password" name="pin" inputmode="numeric" pattern="\\d{4,8}" maxlength="8" required autocomplete="new-password"></label>' +
        '<label>' + _('Repite el PIN', 'Repeat PIN') + '<input type="password" name="pin2" inputmode="numeric" pattern="\\d{4,8}" maxlength="8" required autocomplete="new-password"></label>' +
        '<p class="hint">' + _('Lo que publiques será revisado por el Ayuntamiento antes de verse en la app.', 'What you publish is reviewed by City Hall before it shows in the app.') + '</p><button class="btn" type="submit">' + _('Crear cuenta', 'Create account') + '</button></form></details>';
    }
    T.main.innerHTML = '<div class="wrap narrow"><div class="login"><div class="lock">' + ic('settings') + '</div><h1>' + _('Gestión de la app', 'App management') + '</h1>' +
      '<div class="seg-tabs"><button class="' + (t === 'admin' ? 'on' : '') + '" data-act="adLoginTab" data-id="admin">' + ic('account_balance') + ' ' + _('Ayuntamiento', 'City Hall') + '</button><button class="' + (t === 'merchant' ? 'on' : '') + '" data-act="adLoginTab" data-id="merchant">' + ic('store') + ' ' + _('Comercio', 'Business') + '</button></div>' +
      body + '<p class="hint">' + ic('info') + ' ' + _('Demostración local: PIN y correo se guardan en este navegador. En el sitio real el acceso se conecta a cuentas de Google o de correo.', 'Local demo: PIN and email are stored in this browser. On the real site, access connects to Google or email accounts.') + '</p></div></div>';
  }
  function doSetup(f) {
    var fd = new FormData(f), pin = fd.get('pin'), em = String(fd.get('email') || '').trim();
    if (!okPin(pin) || pin !== fd.get('pin2')) { toast(_('Los PIN no coinciden o no tienen 4 a 8 números', 'PINs do not match or are not 4 to 8 digits')); return; }
    var salt = newSalt(); hashPin(pin, salt).then(function (h) { S.admin = { salt: salt, hash: h, email: em }; store.set('tec_admin', S.admin); login({ role: 'admin', email: em || 'admin' }); });
  }
  function doAdLogin(f) {
    if (locked()) { toast(_('Espera un momento e intenta de nuevo', 'Wait a moment and try again')); return; }
    var pin = new FormData(f).get('pin'); hashPin(pin, S.admin.salt).then(function (h) { if (h === S.admin.hash) login({ role: 'admin', email: S.admin.email || 'admin' }); else fail(); });
  }
  function doMLogin(f) {
    if (locked()) { toast(_('Espera un momento e intenta de nuevo', 'Wait a moment and try again')); return; }
    var fd = new FormData(f), em = String(fd.get('email')).trim().toLowerCase(), a = S.accounts.filter(function (x) { return x.email === em; })[0];
    if (!a) { fail(); return; } hashPin(fd.get('pin'), a.salt).then(function (h) { if (h === a.hash) login({ role: 'merchant', email: a.email, name: a.name }); else fail(); });
  }
  function doMReg(f) {
    var fd = new FormData(f), em = String(fd.get('email')).trim().toLowerCase(), pin = fd.get('pin'), name = String(fd.get('name')).trim().slice(0, 60);
    if (!links.mail(em)) { toast(_('Correo no válido', 'Invalid email')); return; }
    if (!okPin(pin) || pin !== fd.get('pin2')) { toast(_('Los PIN no coinciden o no tienen 4 a 8 números', 'PINs do not match or are not 4 to 8 digits')); return; }
    if (S.accounts.some(function (a) { return a.email === em; })) { toast(_('Ese correo ya tiene cuenta', 'That email already has an account')); return; }
    var salt = newSalt(); hashPin(pin, salt).then(function (h) { S.accounts.push({ email: em, name: name, salt: salt, hash: h, date: D.today }); store.set('tec_accounts', S.accounts); login({ role: 'merchant', email: em, name: name }); });
  }

  /* ---------- panel ---------- */
  var statusBadge = function (st) { var m = { pending: ['Pendiente', 'Pending', 'st-pending'], rejected: ['Rechazado', 'Rejected', 'st-rej'] }[st]; return m ? '<span class="badge ' + m[2] + '">' + _(m[0], m[1]) + '</span>' : '<span class="badge st-ok">' + _('Aprobado', 'Approved') + '</span>'; };
  var myPlaces = function () { return isAdmin() ? T.places(true) : T.places(true).filter(function (p) { return p.owner === S.auth.email; }); };
  var myEvents = function () { return isAdmin() ? T.events(true) : T.events(true).filter(function (e) { return e.owner === S.auth.email; }); };
  var pendingN = function () { return T.places(true).filter(function (p) { return p.status === 'pending'; }).length + T.events(true).filter(function (e) { return e.status === 'pending'; }).length; };

  function panel() {
    var adm = isAdmin(), tabs = adm ?
      [['resumen', 'Resumen', 'bar_chart'], ['lugares', 'Lugares', 'store'], ['eventos', 'Eventos', 'event'], ['aprob', 'Aprobaciones', 'check'], ['promos', 'Promociones', 'star'], ['comentarios', 'Comentarios', 'chat'], ['avisos', 'Avisos', 'event'], ['sitio', 'Sitio y logos', 'palette'], ['cuentas', 'Cuentas', 'person'], ['datos', 'Datos', 'folder']] :
      [['resumen', 'Mi comercio', 'bar_chart'], ['lugares', 'Mis lugares', 'store'], ['eventos', 'Mis eventos', 'event'], ['comentarios', 'Comentarios', 'chat']];
    var pn = pendingN(), nav = tabs.map(function (t) {
      return '<button class="' + (S.adTab === t[0] ? 'on' : '') + '" data-act="adTab" data-id="' + t[0] + '">' + ic(t[2]) + ' <span>' + _(t[1], tr(t[1])) + '</span>' + (t[0] === 'aprob' && pn ? '<em class="dot">' + pn + '</em>' : '') + '</button>';
    }).join('');
    var body = ({ resumen: tResumen, lugares: tLugares, eventos: tEventos, aprob: tAprob, promos: tPromos, comentarios: tComentarios, avisos: tAvisos, sitio: tSitio, cuentas: tCuentas, datos: tDatos }[S.adTab] || tResumen)();
    T.main.innerHTML = '<div class="wrap"><div class="page-head adhead"><div><h1>' + ic('settings') + ' ' + _('Gestión', 'Management') + '</h1><p>' + ic('person') + ' ' + esc(S.auth.name || S.auth.email) + ' · ' + (adm ? _('Administrador (Ayuntamiento)', 'Administrator (City Hall)') : _('Comercio', 'Business')) + '</p></div>' +
      '<button class="btn" data-act="adLogout">' + ic('close') + ' ' + _('Cerrar sesión', 'Sign out') + '</button></div><div class="adtabs">' + nav + '</div><div class="adbody">' + body + '</div></div>';
    if (S.adTab === 'lugares' && S.adView === 'form') updPreview();
  }
  function tr(es) { return ({ 'Resumen': 'Summary', 'Lugares': 'Places', 'Eventos': 'Events', 'Aprobaciones': 'Approvals', 'Promociones': 'Promotions', 'Comentarios': 'Comments', 'Avisos': 'Alerts', 'Sitio y logos': 'Site and logos', 'Cuentas': 'Accounts', 'Datos': 'Data', 'Mi comercio': 'My business', 'Mis lugares': 'My places', 'Mis eventos': 'My events' })[es] || es; }

  /* ---- Resumen ---- */
  function tResumen() {
    var adm = isAdmin(), pl = T.places(true), pls = myPlaces(), evs = T.events(true);
    if (!adm) {
      var rows = pls.map(function (p) { var r = T.community.ratingOf('p:' + p.id); return '<li><span>' + esc(L(p.name)) + ' ' + statusBadge(p.status) + '</span><small>' + (r ? T.community.starStr(r.avg) + ' ' + r.avg.toFixed(1) : _('sin calificaciones', 'no ratings')) + '</small></li>'; }).join('');
      return '<div class="kpis"><div><b>' + pls.length + '</b><small>' + _('Mis lugares', 'My places') + '</small></div><div><b>' + myEvents().length + '</b><small>' + _('Mis eventos', 'My events') + '</small></div><div><b>' + pls.filter(function (p) { return p.status === 'pending'; }).length + '</b><small>' + _('En revisión', 'Under review') + '</small></div></div>' +
        '<div class="panel"><h2>' + _('Haz crecer tu perfil', 'Grow your profile') + '</h2><p>' + _('Agrega fotos, ofertas, horarios y servicios para que los visitantes te encuentren. Tu perfil aparece en el mapa y en la página de tu lugar.', 'Add photos, offers, hours and services so visitors can find you. Your profile shows on the map and on your place page.') + '</p><div class="stack row-btns"><button class="btn primary" data-act="adNewPlace">' + ic('add') + ' ' + _('Agregar mi comercio o lugar', 'Add my business or place') + '</button><button class="btn" data-act="adNewEvent">' + ic('event') + ' ' + _('Publicar un evento', 'Publish an event') + '</button></div>' +
        (rows ? '<ul class="trip-ev">' + rows + '</ul>' : '') + '</div>';
    }
    var money = pl.reduce(function (a, p) { return a + ((p.promo && p.promo.on && p.promo.amount) ? +p.promo.amount : 0); }, 0), promoN = pl.filter(T.promoActive).length;
    var clickSum = Object.keys(S.clicks).reduce(function (a, k) { return a + S.clicks[k]; }, 0), max = 1; Object.keys(S.clicks).forEach(function (k) { max = Math.max(max, S.clicks[k]); });
    var bars = D.cats.map(function (c) { var n = S.clicks[c.id] || 0; return '<div class="bar-row"><span>' + c.icon + ' ' + esc(L(c.name)) + '</span><div><i style="width:' + (n / max * 100) + '%;background:' + c.color + '"></i></div><b>' + n + '</b></div>'; }).join('');
    return '<div class="kpis"><div><b>' + T.places().length + '</b><small>' + _('Lugares publicados', 'Published places') + '</small></div><div><b>' + pendingN() + '</b><small>' + _('Por aprobar', 'To approve') + '</small></div><div><b>' + T.events().length + '</b><small>' + _('Eventos', 'Events') + '</small></div>' +
      '<div><b>' + promoN + '</b><small>' + _('Promociones activas', 'Active promotions') + '</small></div><div><b>$' + money.toLocaleString('es-MX') + '</b><small>' + _('Pagos de promoción registrados', 'Promotion payments logged') + '</small></div><div><b>' + S.subs.length + '</b><small>' + _('Suscriptores a avisos', 'Alert subscribers') + '</small></div><div><b>' + T.allComments().length + '</b><small>' + _('Comentarios', 'Comments') + '</small></div><div><b>' + clickSum + '</b><small>' + _('Consultas en esta sesión', 'Views this session') + '</small></div></div>' +
      '<div class="two-col"><section class="panel"><h2>' + ic('bar_chart') + ' ' + _('Consultas por categoría (esta sesión)', 'Views by category (this session)') + '</h2>' + bars + '</section>' +
      '<section class="panel"><h2>' + ic('add') + ' ' + _('Accesos rápidos', 'Quick actions') + '</h2><div class="stack"><button class="btn primary" data-act="adNewPlace">' + ic('store') + ' ' + _('Agregar comercio o lugar', 'Add business or place') + '</button><button class="btn" data-act="adNewEvent">' + ic('event') + ' ' + _('Agregar evento', 'Add event') + '</button><button class="btn" data-act="adTab" data-id="sitio">' + ic('palette') + ' ' + _('Logos, contacto y temas', 'Logos, contact and themes') + '</button></div></section></div>';
  }

  /* ---- Lugares ---- */
  function tLugares() { return S.adView === 'form' ? placeForm() : placeList(); }
  function placeList() {
    var list = myPlaces(), adm = isAdmin();
    return '<div class="sec-head"><h2>' + _('Lugares y comercios', 'Places and businesses') + ' (' + list.length + ')</h2><button class="btn primary" data-act="adNewPlace">' + ic('add') + ' ' + _('Nuevo', 'New') + '</button></div>' +
      '<div class="tbl"><table><thead><tr><th>' + _('Lugar', 'Place') + '</th><th>' + _('Categoría', 'Category') + '</th><th>' + _('Estado', 'Status') + '</th><th>' + _('Promoción', 'Promotion') + '</th><th></th></tr></thead><tbody>' +
      list.map(function (p) {
        var c = T.cat(p.cat), custom = !!p.custom;
        return '<tr><td><b>' + esc(L(p.name)) + '</b>' + (p.spot ? ' <span class="badge spot">' + ic('photo_camera') + '</span>' : '') + (p.demo ? '<small> ' + _('ejemplo', 'sample') + '</small>' : '') + '</td><td>' + c.icon + ' ' + esc(L(c.name)) + '</td><td>' + statusBadge(p.status) + '</td><td>' + (T.promoActive(p) ? '<span class="badge promo">⭐ ' + _('activa', 'active') + '</span>' : (p.promoRequest ? '<span class="badge st-pending">' + _('solicitada', 'requested') + '</span>' : '—')) + '</td>' +
          '<td class="acts"><button class="mini" title="' + _('Editar', 'Edit') + '" data-act="adEditPlace" data-id="' + p.id + '">' + ic('settings') + '</button><button class="mini" title="' + _('Vista previa', 'Preview') + '" data-act="adPreview" data-id="' + p.id + '">' + ic('search') + '</button>' + (custom ? '<button class="mini" title="' + _('Eliminar', 'Delete') + '" data-act="adDelPlace" data-id="' + p.id + '">' + ic('delete') + '</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' + (adm ? '<p class="hint">' + _('Puedes editar también los lugares de ejemplo para completar su perfil.', 'You can also edit the sample places to complete their profile.') + '</p>' : '');
  }
  function placeForm() {
    var f = S.pf, adm = isAdmin(), editing = !!f.id;
    var themeChips = tog('pf.promo.themes', D.themes.map(function (t) { return [t.id, L(t.name)]; }));
    var promo = adm ?
      fs(ic('star') + ' ' + _('Membresía y promoción (pago)', 'Membership and promotion (payment)'), sel(_('Nivel de membresía', 'Membership tier'), 'pf.tier', D.tiers.filter(function (t) { return t.id !== 'publico'; }).map(function (t) { return [t.id, L(t.name)]; })) +
        chk(_('Promoción activa en el mapa', 'Promotion active on the map'), 'pf.promo.on') +
        '<div class="row2">' + sel(_('Plan pagado', 'Paid plan'), 'pf.promo.plan', [['mapa', _('Pin destacado en el mapa', 'Highlighted map pin')], ['tema', _('Tema de temporada', 'Seasonal theme')], ['portada', _('Portada y mapa', 'Home and map')]]) + fld(_('Pagado hasta', 'Paid until'), 'pf.promo.until', { type: 'date' }) + '</div>' +
        '<div class="row2">' + fld(_('Monto pagado (MXN)', 'Amount paid (MXN)'), 'pf.promo.amount', { type: 'number' }) + fld(_('Nota o folio', 'Note or receipt'), 'pf.promo.label', { max: 60 }) + '</div>' +
        '<p class="hint">' + _('Temas en los que participa (se resalta en el mapa cuando el tema esté activo):', 'Themes it takes part in (highlighted on the map when the theme is active):') + '</p>' + themeChips) :
      fs(ic('star') + ' ' + _('Promoción', 'Promotion'), '<p class="hint">' + _('Tu nivel es Básico. Para destacar en el mapa o participar en temas de temporada, solicita una promoción: el Ayuntamiento confirma el pago y la activa.', 'Your tier is Basic. To stand out on the map or join seasonal themes, request a promotion: City Hall confirms the payment and activates it.') + '</p>' + chk(_('Quiero solicitar promoción', 'I want to request a promotion'), 'pf.promoRequest'));
    var form = '<form data-form="adPlace" class="bigform">' +
      fs(ic('store') + ' ' + _('Datos básicos', 'Basics'), fld(_('Nombre', 'Name'), 'pf.name', { req: 1, max: 80 }) + fld(_('Nombre en inglés (opcional)', 'Name in English (optional)'), 'pf.nameEn', { max: 80 }) + sel(_('Categoría', 'Category'), 'pf.cat', catOpts()) +
        area(_('Descripción', 'Description'), 'pf.desc', 4, 700, true) + area(_('Descripción en inglés (opcional)', 'English description (optional)'), 'pf.descEn', 3, 700)) +
      fs(ic('place') + ' ' + _('Ubicación en el mapa', 'Map location'), fld(_('Dirección o referencia', 'Address or landmark'), 'pf.addr', { max: 120 }) +
        '<div class="loc">' + ic('my_location') + ' <b>' + (f.lat ? (+f.lat).toFixed(5) + ', ' + (+f.lon).toFixed(5) : _('Sin ubicación', 'No location')) + '</b><button type="button" class="btn" data-act="adPick">' + ic('map') + ' ' + _('Elegir en el mapa', 'Pick on map') + '</button></div>') +
      fs(ic('call') + ' ' + _('Contacto y redes sociales', 'Contact and social media'), '<div class="row2">' + fld(_('Teléfono', 'Phone'), 'pf.phone', { max: 25 }) + fld('WhatsApp', 'pf.whatsapp', { max: 25, ph: '52 665 123 4567' }) + '</div>' +
        '<div class="row2">' + fld(_('Correo público', 'Public email'), 'pf.email', { type: 'email', max: 80 }) + fld(_('Sitio web', 'Website'), 'pf.web', { max: 120, ph: 'https://' }) + '</div>' +
        '<div class="row2">' + fld('Facebook', 'pf.fb', { max: 120, ph: _('usuario o enlace', 'username or link') }) + fld('Instagram', 'pf.ig', { max: 120, ph: '@usuario' }) + '</div>' + fld('TikTok', 'pf.tiktok', { max: 80, ph: '@usuario' }) +
        '<div class="row2">' + fld(_('Horario', 'Hours'), 'pf.hours', { max: 80, ph: 'Lun–Sáb 9:00–18:00' }) + sel(_('Rango de precio', 'Price range'), 'pf.price', [['', '—'], ['$', '$'], ['$$', '$$'], ['$$$', '$$$'], ['$$$$', '$$$$']]) + '</div>') +
      fs(ic('check') + ' ' + _('Servicios', 'Services'), '<p class="hint">' + _('Servicios', 'Amenities') + '</p>' + tog('pf.amen', T.AMEN.map(function (a) { return [a[0], _(a[1], a[2])]; })) + '<p class="hint">' + _('Idiomas', 'Languages') + '</p>' + tog('pf.langs', [['es', 'Español'], ['en', 'English']]) + '<p class="hint">' + _('Formas de pago', 'Payment methods') + '</p>' + tog('pf.pay', T.PAY.map(function (a) { return [a[0], _(a[1], a[2])]; }))) +
      fs(ic('photo_camera') + ' ' + _('Experiencia de visita: más contenido de tu local', 'Visit experience: more content about your place'),
        '<p class="hint">' + _('Lo que ofrece (hasta 3 destacados)', 'What it offers (up to 3 highlights)') + '</p>' + [0, 1, 2].map(function (i) { return '<div class="row2">' + fld(_('Título', 'Title') + ' ' + (i + 1), 'pf.hl.' + i + '.t', { max: 50 }) + fld(_('Descripción corta', 'Short description'), 'pf.hl.' + i + '.d', { max: 140 }) + '</div>'; }).join('') +
        '<p class="hint">' + _('Oferta o promoción para visitantes (opcional)', 'Offer for visitors (optional)') + '</p><div class="row2">' + fld(_('Título de la oferta', 'Offer title'), 'pf.offer.title', { max: 60 }) + fld(_('Vigente hasta', 'Valid until'), 'pf.offer.until', { type: 'date' }) + '</div>' + fld(_('Detalle', 'Details'), 'pf.offer.text', { max: 160 }) +
        fld(_('Enlace a video (YouTube, Facebook…)', 'Video link (YouTube, Facebook…)'), 'pf.video', { max: 160, ph: 'https://' }) +
        '<label>' + _('Fotos (hasta 6; se reducen automáticamente)', 'Photos (up to 6; automatically resized)') + '<input type="file" accept="image/*" multiple data-photos></label><div class="phgrid" id="pf-photos">' + photosHTML() + '</div>') +
      fs(ic('photo_camera') + ' ' + _('Spot de fotografía', 'Photo spot'), chk(_('Es un spot de foto para Instagram', 'It is an Instagram photo spot'), 'pf.spot.on') + '<div class="row2">' + fld(_('Mejor momento', 'Best time'), 'pf.spot.best', { max: 60, ph: _('Hora dorada, amanecer…', 'Golden hour, sunrise…') }) + fld(_('Consejo para la foto', 'Photo tip'), 'pf.spot.tip', { max: 140 }) + '</div>') +
      promo +
      '<div class="stack row-btns"><button class="btn primary big" type="submit">' + ic('check') + ' ' + (adm ? _('Guardar y publicar', 'Save and publish') : _('Enviar para revisión', 'Submit for review')) + '</button><button type="button" class="btn ghost" data-act="adCancel">' + _('Cancelar', 'Cancel') + '</button></div></form>';
    return '<div class="sec-head"><h2>' + (editing ? _('Editar lugar', 'Edit place') : _('Nuevo lugar o comercio', 'New place or business')) + '</h2></div><div class="formgrid"><div>' + form + '</div><aside class="prevcol"><h3>' + _('Así se verá', 'How it will look') + '</h3><div class="grid one" id="pf-prev"></div><p class="hint">' + _('La página completa del lugar mostrará galería, ofertas, servicios, contacto y comentarios.', 'The full place page shows gallery, offers, services, contact and comments.') + '</p></aside></div>';
  }
  function updPreview() { var el = $('#pf-prev'); if (el) { var p = buildPlace(S.pf, true); el.innerHTML = T.placeCard(p); } }
  function savePlace() {
    var f = S.pf, adm = isAdmin();
    if (!f.name.trim() || !f.desc.trim()) { toast(_('Completa nombre y descripción', 'Fill in name and description')); return; }
    if (!f.lat || !f.lon) { f.lat = D.center.lat + (Math.random() - 0.5) * 0.004; f.lon = D.center.lon + (Math.random() - 0.5) * 0.004; toast(_('Sin ubicación elegida: se colocó cerca del centro', 'No location picked: placed near the center')); }
    var p = buildPlace(f, false), isBase = D.places.some(function (x) { return x.id === f.id; }), msg;
    if (f.id && isBase) { delete p.tags; S.over[f.id] = p; msg = _('Perfil actualizado', 'Profile updated'); }
    else if (f.id) {
      var i = S.custom.places.map(function (x) { return x.id; }).indexOf(f.id), old = S.custom.places[i] || {};
      p.id = f.id; p.owner = old.owner; p.custom = true; p.status = adm ? (old.status || 'approved') : 'pending'; if (!adm) { p.tier = old.tier || 'basic'; p.promo = old.promo; } else p.status = old.status === 'rejected' ? 'approved' : (old.status || 'approved');
      if (i > -1) S.custom.places[i] = p; else S.custom.places.push(p); msg = _('Cambios guardados', 'Changes saved');
    } else {
      p.id = 'c' + Date.now(); p.owner = S.auth.email; p.custom = true; p.tier = adm ? f.tier : 'basic'; p.status = adm ? 'approved' : 'pending'; S.custom.places.push(p);
      msg = adm ? _('Publicado en el mapa', 'Published on the map') : _('Enviado: el Ayuntamiento lo revisará', 'Sent: City Hall will review it');
    }
    if (saveAll()) toast('✅ ' + msg);
    S.pf = newPlace(); S.adView = 'list'; render();
  }

  /* ---- Eventos ---- */
  function tEventos() { return S.adView === 'eform' ? eventForm() : eventList(); }
  function eventList() {
    var list = myEvents().filter(function (e) { return isAdmin() || e.custom; });
    return '<div class="sec-head"><h2>' + _('Eventos', 'Events') + ' (' + list.length + ')</h2><button class="btn primary" data-act="adNewEvent">' + ic('add') + ' ' + _('Nuevo evento', 'New event') + '</button></div><div class="tbl"><table><thead><tr><th>' + _('Evento', 'Event') + '</th><th>' + _('Fecha', 'Date') + '</th><th>' + _('Tipo', 'Type') + '</th><th>' + _('Estado', 'Status') + '</th><th></th></tr></thead><tbody>' +
      list.map(function (e) {
        return '<tr><td><b>' + esc(L(e.title)) + '</b></td><td>' + e.date + (e.endDate && e.endDate !== e.date ? ' → ' + e.endDate : '') + '</td><td>' + (e.mass ? '<span class="badge org-' + e.org + '">' + (e.org === 'municipal' ? _('Masivo · Ayuntamiento', 'Mass · City Hall') : _('Masivo · Privado', 'Mass · Private')) + '</span>' : _('Local', 'Local')) + '</td><td>' + statusBadge(e.status) + '</td><td class="acts">' +
          (e.custom ? '<button class="mini" data-act="adEditEvent" data-id="' + e.id + '">' + ic('settings') + '</button><button class="mini" data-act="adDelEvent" data-id="' + e.id + '">' + ic('delete') + '</button>' : '<small>' + _('ejemplo', 'sample') + '</small>') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function eventForm() {
    var f = S.ef, adm = isAdmin(), venues = adm ? T.places() : T.places(true).filter(function (p) { return p.owner === S.auth.email; });
    if (!f.place && venues.length) f.place = venues[0].id;
    var venueOpts = venues.map(function (p) { return [p.id, L(p.name)]; });
    return '<div class="sec-head"><h2>' + (f.id ? _('Editar evento', 'Edit event') : _('Nuevo evento', 'New event')) + '</h2></div><form data-form="adEvent" class="bigform narrowform">' +
      fs(ic('event') + ' ' + _('El evento', 'The event'), fld(_('Título', 'Title'), 'ef.title', { req: 1, max: 90 }) + fld(_('Título en inglés (opcional)', 'Title in English (optional)'), 'ef.titleEn', { max: 90 }) + area(_('Descripción', 'Description'), 'ef.desc', 4, 700, true) +
        sel(_('Categoría', 'Category'), 'ef.cat', catOpts()) + chk(_('Es un evento masivo (feria, concierto, deportivo…)', 'It is a mass event (fair, concert, sports…)'), 'ef.mass') +
        '<div class="row2">' + (adm ? sel(_('Organiza', 'Organizer type'), 'ef.org', [['municipal', _('Ayuntamiento', 'City Hall')], ['privado', _('Privado', 'Private')]]) : '') + sel(_('Tipo de evento masivo', 'Mass event type'), 'ef.kind', D.eventKinds.map(function (k) { return [k.id, L(k.name)]; })) + '</div>' + fld(_('Nombre del organizador', 'Organizer name'), 'ef.organizer', { max: 80 })) +
      fs(ic('schedule') + ' ' + _('Cuándo y dónde', 'When and where'), '<div class="row2">' + fld(_('Inicia', 'Starts'), 'ef.date', { type: 'date', req: 1 }) + fld(_('Termina (si dura varios días)', 'Ends (if multi-day)'), 'ef.endDate', { type: 'date' }) + '</div><div class="row2">' + fld(_('Hora', 'Time'), 'ef.time', { type: 'time' }) + sel(_('Sede', 'Venue'), 'ef.place', venueOpts) + '</div>' +
        (venueOpts.length ? '' : '<p class="hint">' + _('Primero agrega tu lugar en la pestaña Lugares para poder elegirlo como sede.', 'First add your place in the Places tab to choose it as venue.') + '</p>') +
        '<p class="hint">' + _('Si la sede no está en la lista, agrégala primero como lugar.', 'If the venue is not listed, add it first as a place.') + '</p>') +
      fs(ic('sell') + ' ' + _('Entrada y contacto', 'Admission and contact'), '<div class="row2">' + fld(_('Precio (MXN, 0 = gratis)', 'Price (MXN, 0 = free)'), 'ef.price', { type: 'number' }) + fld(_('Asistencia esperada', 'Expected attendance'), 'ef.attendance', { type: 'number' }) + '</div>' +
        fld(_('Enlace de boletos o informes', 'Tickets / info link'), 'ef.tickets', { max: 160, ph: 'https://' }) + fld(_('Contacto (correo o teléfono)', 'Contact (email or phone)'), 'ef.contact', { max: 80 })) +
      fs(ic('article') + ' ' + _('Programa y cartel', 'Program and poster'), area(_('Programa (una actividad por línea)', 'Program (one activity per line)'), 'ef.schedule', 4, 600) +
        '<label>' + _('Cartel o imagen del evento', 'Event poster or image') + '<input type="file" accept="image/*" data-evphoto></label><div id="ef-photo">' + (f.photo ? '<div class="ph wide"><img src="' + f.photo + '" alt=""><button type="button" class="mini" data-act="adEvPhotoDel">✕</button></div>' : '') + '</div>') +
      (adm ? fs(ic('palette') + ' ' + _('Tema visual', 'Visual theme'), sel(_('Tema de la app mientras ocurre el evento', 'App theme while the event takes place'), 'ef.theme', [['', _('Ninguno', 'None')]].concat(D.themes.map(function (t) { return [t.id, L(t.name)]; })))) : '<p class="hint">' + ic('info') + ' ' + _('El Ayuntamiento revisará tu evento antes de publicarlo.', 'City Hall will review your event before publishing.') + '</p>') +
      '<div class="stack row-btns"><button class="btn primary big" type="submit">' + ic('check') + ' ' + (adm ? _('Publicar en el calendario', 'Publish on calendar') : _('Enviar para revisión', 'Submit for review')) + '</button><button type="button" class="btn ghost" data-act="adCancel">' + _('Cancelar', 'Cancel') + '</button></div></form>';
  }
  function saveEvent() {
    var f = S.ef, adm = isAdmin();
    if (!f.title.trim() || !f.desc.trim() || !f.date) { toast(_('Completa título, descripción y fecha', 'Fill in title, description and date')); return; }
    if (!f.place) { toast(_('Elige una sede', 'Choose a venue')); return; }
    var mass = !!f.mass, e = { title: bi(f.title.trim(), f.titleEn.trim()), desc: bi(f.desc.trim(), ''), cat: mass ? 'eventos' : f.cat, place: f.place, time: f.time || '10:00', price: +f.price || 0, date: f.date, endDate: (f.endDate && f.endDate >= f.date) ? f.endDate : f.date,
      tickets: f.tickets.trim(), organizer: f.organizer.trim(), contact: f.contact.trim(), photo: f.photo, schedule: f.schedule, custom: true };
    if (mass) { e.mass = true; e.org = adm ? f.org : 'privado'; e.kind = f.kind; e.attendance = +f.attendance || 0; } if (adm && f.theme) e.theme = f.theme;
    var i = f.id ? S.custom.events.map(function (x) { return x.id; }).indexOf(f.id) : -1;
    if (i > -1) { var old = S.custom.events[i]; e.id = f.id; e.owner = old.owner; e.status = adm ? 'approved' : 'pending'; S.custom.events[i] = e; }
    else { e.id = 'ce' + Date.now(); e.owner = S.auth.email; e.status = adm ? 'approved' : 'pending'; S.custom.events.push(e); }
    if (saveAll()) toast('✅ ' + (adm ? _('Publicado en el calendario', 'Published on the calendar') : _('Enviado: el Ayuntamiento lo revisará', 'Sent: City Hall will review it')));
    S.ef = newEvent(); S.adView = 'list'; render();
  }
  function loadEvent(e) {
    var f = newEvent(); f.id = e.id; f.title = L2(e.title, 'es'); f.titleEn = L2(e.title, 'en') === f.title ? '' : L2(e.title, 'en'); f.desc = L2(e.desc, 'es');
    ['cat', 'mass', 'org', 'kind', 'date', 'endDate', 'time', 'place', 'price', 'tickets', 'organizer', 'contact', 'photo', 'theme', 'attendance', 'schedule'].forEach(function (k) { if (e[k] != null) f[k] = e[k]; });
    if (f.mass) f.cat = 'cultura'; return f;
  }

  /* ---- Aprobaciones ---- */
  function tAprob() {
    var pp = T.places(true).filter(function (p) { return p.status === 'pending'; }), pe = T.events(true).filter(function (e) { return e.status === 'pending'; });
    var req = T.places(true).filter(function (p) { return p.promoRequest && !T.promoActive(p); });
    var li = function (kind, id, title, sub) { return '<li><div><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></div><button class="mini" data-act="adPreview" data-k="' + kind + '" data-id="' + id + '">' + ic('search') + '</button><button class="btn" data-act="adApprove" data-k="' + kind + '" data-id="' + id + '">' + ic('check') + ' ' + _('Aprobar', 'Approve') + '</button><button class="btn ghost" data-act="adReject" data-k="' + kind + '" data-id="' + id + '">' + _('Rechazar', 'Reject') + '</button></li>'; };
    return '<div class="two-col"><section class="panel"><h2>' + _('Lugares por aprobar', 'Places to approve') + ' (' + pp.length + ')</h2>' + (pp.length ? '<ul class="trip-ev aprob">' + pp.map(function (p) { return li('p', p.id, L(p.name), (p.owner || '') + ' · ' + L(T.cat(p.cat).name)); }).join('') + '</ul>' : '<p class="hint">' + _('Nada pendiente.', 'Nothing pending.') + '</p>') + '</section>' +
      '<section class="panel"><h2>' + _('Eventos por aprobar', 'Events to approve') + ' (' + pe.length + ')</h2>' + (pe.length ? '<ul class="trip-ev aprob">' + pe.map(function (e) { return li('e', e.id, L(e.title), (e.owner || '') + ' · ' + e.date); }).join('') + '</ul>' : '<p class="hint">' + _('Nada pendiente.', 'Nothing pending.') + '</p>') + '</section></div>' +
      '<section class="panel"><h2>' + ic('star') + ' ' + _('Solicitudes de promoción', 'Promotion requests') + ' (' + req.length + ')</h2>' + (req.length ? '<ul class="trip-ev">' + req.map(function (p) { return '<li><div><b>' + esc(L(p.name)) + '</b><small>' + esc(p.owner || '') + '</small></div><button class="btn" data-act="adPromo" data-id="' + p.id + '">' + _('Registrar pago y activar', 'Log payment and activate') + '</button></li>'; }).join('') + '</ul>' : '<p class="hint">' + _('Sin solicitudes.', 'No requests.') + '</p>') + '</section>';
  }

  /* ---- Promociones ---- */
  function tPromos() {
    var list = T.places(true).slice().sort(function (a, b) { return (T.promoActive(b) ? 1 : 0) - (T.promoActive(a) ? 1 : 0); }), total = 0;
    var rows = list.map(function (p) {
      var r = p.promo || {}, act = T.promoActive(p); if (r.on && r.amount) total += +r.amount;
      return '<tr><td><b>' + esc(L(p.name)) + '</b></td><td>' + (act ? '<span class="badge promo">⭐ ' + _('Activa', 'Active') + '</span>' : (r.on ? '<span class="badge st-rej">' + _('Vencida', 'Expired') + '</span>' : '—')) + '</td><td>' + esc(r.plan || '—') + '</td><td>' + (r.until || '—') + '</td><td>' + ((r.themes || []).map(function (t) { return esc(L(T.themeById(t).name)); }).join(', ') || '—') + '</td><td>' + (r.amount ? '$' + Number(r.amount).toLocaleString('es-MX') : '—') + '</td><td class="acts"><button class="mini" data-act="adPromo" data-id="' + p.id + '">' + ic('settings') + '</button></td></tr>';
    }).join('');
    return '<div class="sec-head"><h2>' + _('Promociones y temas', 'Promotions and themes') + '</h2><span class="badge st-ok">' + _('Total registrado: ', 'Logged total: ') + '$' + total.toLocaleString('es-MX') + ' MXN</span></div><p class="hint">' + _('Los lugares con promoción activa se muestran primero y resaltados en el mapa. Si participan en el tema activo (por ejemplo Navidad), reciben un distintivo especial.', 'Places with an active promotion show first and highlighted on the map. If they take part in the active theme (e.g. Christmas), they get a special badge.') + '</p>' +
      '<div class="tbl"><table><thead><tr><th>' + _('Lugar', 'Place') + '</th><th>' + _('Estado', 'Status') + '</th><th>Plan</th><th>' + _('Hasta', 'Until') + '</th><th>' + _('Temas', 'Themes') + '</th><th>' + _('Pago', 'Payment') + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function promoModal(id) {
    var p = T.placeAny(id); if (!p) return; var r = Object.assign({ on: true, until: '', plan: 'mapa', themes: [], amount: 0, label: '' }, p.promo || {}); if (!p.promo || !p.promo.on) r.on = true;
    T.openModal('<h2>' + ic('star') + ' ' + esc(L(p.name)) + '</h2><form data-form="adPromoSave" data-id="' + p.id + '"><label class="chk"><input type="checkbox" name="on"' + (r.on ? ' checked' : '') + '> ' + _('Promoción activa', 'Promotion active') + '</label>' +
      '<div class="row2"><label>' + _('Plan', 'Plan') + '<select name="plan">' + [['mapa', _('Pin destacado en el mapa', 'Highlighted map pin')], ['tema', _('Tema de temporada', 'Seasonal theme')], ['portada', _('Portada y mapa', 'Home and map')]].map(function (o) { return '<option value="' + o[0] + '"' + (r.plan === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label><label>' + _('Pagado hasta', 'Paid until') + '<input type="date" name="until" value="' + esc(r.until) + '"></label></div>' +
      '<div class="row2"><label>' + _('Monto (MXN)', 'Amount (MXN)') + '<input type="number" name="amount" min="0" value="' + (r.amount || 0) + '"></label><label>' + _('Nota o folio', 'Note or receipt') + '<input name="label" maxlength="60" value="' + esc(r.label || '') + '"></label></div>' +
      '<fieldset class="intr"><legend>' + _('Temas en los que participa', 'Themes it takes part in') + '</legend>' + D.themes.map(function (t) { return '<label class="chk"><input type="checkbox" name="th" value="' + t.id + '"' + ((r.themes || []).indexOf(t.id) > -1 ? ' checked' : '') + '> ' + esc(L(t.name)) + '</label>'; }).join('') + '</fieldset><button class="btn primary" type="submit">' + _('Guardar', 'Save') + '</button></form>');
  }
  function savePromo(form) {
    var fd = new FormData(form), id = form.getAttribute('data-id'), p = T.placeAny(id); if (!p) return;
    var promo = { on: !!fd.get('on'), plan: fd.get('plan'), until: fd.get('until') || '', amount: +fd.get('amount') || 0, label: String(fd.get('label') || ''), themes: fd.getAll('th') };
    var i = S.custom.places.map(function (x) { return x.id; }).indexOf(id);
    if (i > -1) { S.custom.places[i].promo = promo; S.custom.places[i].promoRequest = false; } else { S.over[id] = Object.assign({}, S.over[id] || {}, { promo: promo, promoRequest: false }); }
    saveAll(); T.closeModal(); toast('✅ ' + _('Promoción guardada', 'Promotion saved')); render();
  }

  /* ---- Comentarios ---- */
  function tComentarios() {
    var adm = isAdmin(), mine = {}; myPlaces().forEach(function (p) { mine['p:' + p.id] = 1; }); myEvents().forEach(function (e) { mine['e:' + e.id] = 1; });
    var list = T.allComments().filter(function (c) { return adm || mine[c.t]; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var nameOf = function (t) { var k = t.slice(0, 1), id = t.slice(2), o = k === 'p' ? T.placeAny(id) : T.events(true).filter(function (e) { return e.id === id; })[0]; return o ? L(o.name || o.title) : t; };
    return '<div class="sec-head"><h2>' + _('Comentarios de visitantes', 'Visitor comments') + ' (' + list.length + ')</h2></div>' +
      (list.length ? '<ul class="trip-ev cm">' + list.map(function (c) {
        var hid = S.cHidden.indexOf(c.id) > -1;
        return '<li class="' + (hid ? 'hid' : '') + '"><div><b>' + esc(c.name || _('Visitante', 'Visitor')) + '</b> · <small>' + esc(nameOf(c.t)) + ' · ' + (c.rating ? T.community.starStr(c.rating) : '') + '</small><p>' + esc(c.text) + '</p></div>' +
          (adm ? '<button class="mini" data-act="' + (hid ? 'adCmShow' : 'adCmHide') + '" data-id="' + c.id + '" title="' + (hid ? 'Mostrar' : 'Ocultar') + '">' + ic(hid ? 'search' : 'close') + '</button>' + (c.demo ? '' : '<button class="mini" data-act="adCmDel" data-id="' + c.id + '">' + ic('delete') + '</button>') : '') + '</li>';
      }).join('') + '</ul>' : '<p class="hint">' + _('Aún no hay comentarios.', 'No comments yet.') + '</p>') +
      (adm ? '<section class="panel"><h2>' + ic('photo_camera') + ' ' + _('Solicitudes de negocios y sugerencias', 'Business requests and suggestions') + ' (' + S.sugs.length + ')</h2>' + (S.sugs.length ? '<ul class="trip-ev">' + S.sugs.map(function (g) { return '<li><div><b>' + esc(g.name) + '</b><small>' + esc(g.email || '') + ' · ' + g.date + '</small><p>' + esc(g.text) + '</p></div><button class="mini" data-act="adSugDel" data-id="' + g.id + '">' + ic('delete') + '</button></li>'; }).join('') + '</ul>' : '<p class="hint">' + _('Sin solicitudes.', 'No requests.') + '</p>') + '</section>' : '');
  }

  /* ---- Avisos (suscriptores) ---- */
  function tAvisos() {
    var iname = function (k) { var r = T.INTERESTS.filter(function (x) { return x[0] === k; })[0]; return r ? _(r[1], r[2]) : k; };
    return '<div class="sec-head"><h2>' + _('Suscriptores a avisos de eventos', 'Event alert subscribers') + ' (' + S.subs.length + ')</h2><div class="stack row-btns"><button class="btn" data-act="adSubCsv">' + ic('download') + ' CSV</button><button class="btn" data-act="adSubCopy">' + ic('link') + ' ' + _('Copiar correos', 'Copy emails') + '</button><button class="btn primary" data-act="adSubMail">' + ic('event') + ' ' + _('Redactar aviso', 'Write alert') + '</button></div></div>' +
      '<p class="hint">' + _('El registro es opcional para los visitantes. Para enviar avisos en masa usa Google Workspace, Mailchimp u otra herramienta con estos correos (CSV).', 'Sign-up is optional for visitors. To send bulk alerts use Google Workspace, Mailchimp or another tool with these emails (CSV).') + '</p>' +
      (S.subs.length ? '<div class="tbl"><table><thead><tr><th>' + _('Correo', 'Email') + '</th><th>' + _('Nombre', 'Name') + '</th><th>' + _('Intereses', 'Interests') + '</th><th>' + _('Fecha', 'Date') + '</th><th></th></tr></thead><tbody>' + S.subs.map(function (s) { return '<tr><td>' + esc(s.email) + '</td><td>' + esc(s.name) + '</td><td>' + esc(s.interests.map(iname).join(', ') || '—') + '</td><td>' + s.date + '</td><td class="acts"><button class="mini" data-act="adSubDel" data-id="' + s.id + '">' + ic('delete') + '</button></td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="hint">' + _('Aún no hay suscriptores.', 'No subscribers yet.') + '</p>');
  }

  /* ---- Sitio y logos ---- */
  function tSitio() {
    var st = S.site, c = st.contacts;
    var gov = st.gov.map(function (g, i) {
      return '<div class="govrow"><div class="gprev">' + (g.img ? '<img src="' + g.img + '" alt="">' : '<span class="logo-ph">' + ic('account_balance') + '</span>') + '</div><div class="gfields">' + fld(_('Nombre', 'Name'), 'site.gov.' + i + '.name', { max: 60 }) +
        '<label>' + _('Logo (PNG/JPG, se reduce solo)', 'Logo (PNG/JPG, auto-resized)') + '<input type="file" accept="image/*" data-up="gov:' + i + '"></label></div><button class="mini" data-act="adGovDel" data-i="' + i + '" aria-label="x">' + ic('delete') + '</button></div>';
    }).join('');
    var cf = function (k, lbl) {
      return fs(ic('call') + ' ' + lbl, fld(_('Nombre en español', 'Name in Spanish'), 'site.contacts.' + k + '.name.es', { max: 90 }) + fld(_('Nombre en inglés', 'Name in English'), 'site.contacts.' + k + '.name.en', { max: 90 }) +
        '<div class="row2">' + fld(_('Correo', 'Email'), 'site.contacts.' + k + '.email', { type: 'email', max: 80 }) + fld(_('Teléfono', 'Phone'), 'site.contacts.' + k + '.phone', { max: 25 }) + '</div><div class="row2">' + fld(_('Sitio web', 'Website'), 'site.contacts.' + k + '.web', { max: 120, ph: 'https://' }) + fld(_('Dirección', 'Address'), 'site.contacts.' + k + '.address', { max: 120 }) + '</div>');
    };
    return '<div class="two-col"><section class="panel"><h2>' + ic('palette') + ' ' + _('Logo de Tecate Pueblo Mágico', 'Tecate Pueblo Mágico logo') + '</h2><p class="hint">' + _('Aparece en el encabezado y en la bienvenida.', 'Shows in the header and on the welcome screen.') + '</p><div class="gprev big">' + (st.brandLogo ? '<img src="' + st.brandLogo + '" alt="">' : '<span class="hint">' + _('Usando el logo predeterminado', 'Using the default logo') + '</span>') + '</div>' +
      '<label>' + _('Subir logo', 'Upload logo') + '<input type="file" accept="image/*" data-up="brand"></label>' + (st.brandLogo ? '<button class="btn ghost" data-act="adBrandDel">' + _('Quitar logo', 'Remove logo') + '</button>' : '') + fld(_('Hashtag oficial', 'Official hashtag'), 'site.hashtag', { max: 40 }) + '</section>' +
      '<section class="panel"><h2>' + ic('account_balance') + ' ' + _('Logos del pie de página', 'Footer logos') + '</h2><p class="hint">' + _('Logos del Ayuntamiento, Desarrollo Económico, IMACTE u otros aliados.', 'Logos of City Hall, Economic Development, IMACTE or other partners.') + '</p>' + gov +
      (st.gov.length < 6 ? '<button class="btn" data-act="adGovAdd">' + ic('add') + ' ' + _('Agregar logo', 'Add logo') + '</button>' : '') + fld(_('Nombre del Ayuntamiento (créditos)', 'City Hall name (credits)'), 'site.govName.es', { max: 80 }) + '</section></div>' +
      '<div class="two-col">' + cf('eco', _('Contacto: Desarrollo Económico', 'Contact: Economic Development')) + cf('imacte', _('Contacto: IMACTE', 'Contact: IMACTE')) + '</div>' +
      '<section class="panel wide">' + T.themePanel() + '</section>';
  }

  /* ---- Cuentas ---- */
  function tCuentas() {
    var rows = S.accounts.map(function (a) { var n = T.places(true).filter(function (p) { return p.owner === a.email; }).length; return '<tr><td>' + esc(a.name) + '</td><td>' + esc(a.email) + '</td><td>' + n + '</td><td>' + a.date + '</td><td class="acts"><button class="mini" title="' + _('Nuevo PIN', 'New PIN') + '" data-act="adAcctReset" data-id="' + esc(a.email) + '">' + ic('restart_alt') + '</button><button class="mini" data-act="adAcctDel" data-id="' + esc(a.email) + '">' + ic('delete') + '</button></td></tr>'; }).join('');
    return '<div class="two-col"><section class="panel"><h2>' + ic('person') + ' ' + _('Cuentas de comercios', 'Business accounts') + ' (' + S.accounts.length + ')</h2>' + (rows ? '<div class="tbl"><table><thead><tr><th>' + _('Comercio', 'Business') + '</th><th>' + _('Correo', 'Email') + '</th><th>' + _('Lugares', 'Places') + '</th><th>' + _('Alta', 'Joined') + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="hint">' + _('Aún no hay cuentas.', 'No accounts yet.') + '</p>') + '</section>' +
      '<section class="panel"><h2>' + _('Dar de alta un comercio', 'Create a business account') + '</h2><form data-form="adAcct"><label>' + _('Nombre del comercio', 'Business name') + '<input name="name" required maxlength="60"></label><label>' + _('Correo', 'Email') + '<input type="email" name="email" required maxlength="80"></label><p class="hint">' + _('Se genera un PIN de 6 números que verás una sola vez; entrégalo al comercio.', 'A 6-digit PIN is generated and shown once; hand it to the business.') + '</p><button class="btn primary" type="submit">' + _('Crear cuenta', 'Create account') + '</button></form>' +
      '<hr><h3>' + _('Cambiar PIN de administrador', 'Change administrator PIN') + '</h3><form data-form="adPinChange"><label>' + _('PIN actual', 'Current PIN') + '<input type="password" name="old" inputmode="numeric" maxlength="8" required></label><label>' + _('PIN nuevo (4 a 8 números)', 'New PIN (4 to 8 digits)') + '<input type="password" name="pin" inputmode="numeric" maxlength="8" required></label><button class="btn" type="submit">' + _('Cambiar PIN', 'Change PIN') + '</button></form></section></div>';
  }
  function newAcctPin(em, name, cb) {
    var pin = String(Math.floor(100000 + Math.random() * 900000)), salt = newSalt();
    hashPin(pin, salt).then(function (h) { var i = S.accounts.map(function (a) { return a.email; }).indexOf(em); var rec = { email: em, name: name, salt: salt, hash: h, date: D.today }; if (i > -1) S.accounts[i] = rec; else S.accounts.push(rec); store.set('tec_accounts', S.accounts); T.openModal('<h2>' + ic('check') + ' ' + _('PIN generado', 'PIN generated') + '</h2><p>' + esc(name) + ' · ' + esc(em) + '</p><p class="bigpin">' + pin + '</p><p class="hint">' + _('Cópialo ahora: no se vuelve a mostrar.', 'Copy it now: it will not be shown again.') + '</p>'); render(); });
  }

  /* ---- Datos ---- */
  function tDatos() {
    return '<div class="two-col"><section class="panel"><h2>' + ic('download') + ' ' + _('Exportar', 'Export') + '</h2><div class="stack"><button class="btn" data-act="adCsvPlaces">' + ic('download') + ' ' + _('Padrón de lugares (CSV para Google Sheets)', 'Places directory (CSV for Google Sheets)') + '</button><button class="btn" data-act="adBackup">' + ic('folder') + ' ' + _('Respaldo completo (JSON)', 'Full backup (JSON)') + '</button></div></section>' +
      '<section class="panel"><h2>' + ic('delete') + ' ' + _('Limpiar', 'Clean up') + '</h2><p class="hint">' + _('Útil antes de cada presentación.', 'Useful before each presentation.') + '</p><div class="stack"><button class="btn" data-act="adClean">' + _('Borrar lo que se agregó (lugares, eventos, comentarios, avisos)', 'Delete what was added (places, events, comments, alerts)') + '</button><button class="btn ghost" data-act="adWipe">' + _('Restablecer TODO (incluye PIN, logos y cuentas)', 'Reset EVERYTHING (includes PIN, logos and accounts)') + '</button></div></section></div>';
  }
  function confirmModal(msg, key) {
    T.openModal('<h2>' + ic('warning') + ' ' + _('¿Confirmar?', 'Confirm?') + '</h2><p>' + msg + '</p><div class="stack row-btns"><button class="btn primary" data-act="adYes" data-id="' + key + '">' + _('Sí, continuar', 'Yes, continue') + '</button><button class="btn ghost" data-act="closeModal">' + _('Cancelar', 'Cancel') + '</button></div>');
  }
  function csvPlaces() {
    var rows = [['id', 'nombre', 'categoria', 'nivel', 'estado', 'lat', 'lon', 'telefono', 'whatsapp', 'correo', 'web', 'instagram', 'facebook', 'horario', 'promocion_activa', 'promocion_hasta']].concat(T.places(true).map(function (p) {
      return [p.id, L(p.name), p.cat, p.tier, p.status || 'approved', p.lat, p.lon, p.phone || '', p.whatsapp || '', p.email || '', p.web || '', p.ig || '', p.fb || '', p.hours || '', T.promoActive(p) ? 'si' : 'no', (p.promo && p.promo.until) || ''];
    }));
    T.download('﻿' + rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n'), 'padron-tecate.csv', 'text/csv');
  }

  /* ---------- previsualización de un lugar o evento ---------- */
  function previewModal(k, id) {
    if (k === 'e') { var e = T.events(true).filter(function (x) { return x.id === id; })[0]; if (e) T.openModal('<div class="grid one">' + T.eventCard(e) + '</div><p class="hint">' + esc(L(e.desc)) + '</p>'); return; }
    var p = T.placeAny(id); if (p) T.openModal('<div class="grid one">' + T.placeCard(p) + '</div><p class="lede">' + esc(L(p.desc)) + '</p>' + (p.photos && p.photos.length ? '<div class="phgrid">' + p.photos.map(function (u) { return '<div class="ph"><img src="' + u + '" alt=""></div>'; }).join('') + '</div>' : ''));
  }

  /* ---------- acciones ---------- */
  var cb = {};
  var ACT = {
    adLoginTab: function (el, ev, id) { S.loginTab = id; render(); },
    adLogout: function () { T.closePop(); logout(false); T.go('#/'); toast(_('Sesión cerrada', 'Signed out')); },
    adTab: function (el, ev, id) { S.adTab = id; S.adView = 'list'; render(); },
    adNewPlace: function () { S.pf = newPlace(); S.adTab = 'lugares'; S.adView = 'form'; render(); },
    adEditPlace: function (el, ev, id) { var p = T.placeAny(id); if (!p) return; S.pf = loadPlace(p); S.adTab = 'lugares'; S.adView = 'form'; render(); },
    adCancel: function () { S.adView = 'list'; S.pf = newPlace(); S.ef = newEvent(); render(); },
    adPick: function () { S.pick = S.pf; S.map.routeLine = null; T.go('#/mapa'); },
    adTog: function (el) {
      var path = el.getAttribute('data-path'), v = el.getAttribute('data-v'), arr = getPath(path) || [], i = arr.indexOf(v);
      if (i > -1) arr.splice(i, 1); else arr.push(v); setPath(path, arr); el.classList.toggle('on', i < 0); if (/^pf\./.test(path)) updPreview();
    },
    adPhotoDel: function (el) { S.pf.photos.splice(+el.getAttribute('data-i'), 1); $('#pf-photos').innerHTML = photosHTML(); updPreview(); },
    adPreview: function (el, ev, id) { previewModal(el.getAttribute('data-k') || 'p', id); },
    adDelPlace: function (el, ev, id) { cb.del = function () { S.custom.places = S.custom.places.filter(function (p) { return p.id !== id; }); delete S.over[id]; saveAll(); T.closeModal(); render(); }; confirmModal(_('Se eliminará este lugar.', 'This place will be deleted.'), 'del'); },
    adNewEvent: function () { S.ef = newEvent(); S.adTab = 'eventos'; S.adView = 'eform'; render(); },
    adEditEvent: function (el, ev, id) { var e = T.events(true).filter(function (x) { return x.id === id; })[0]; if (!e) return; S.ef = loadEvent(e); S.adTab = 'eventos'; S.adView = 'eform'; render(); },
    adDelEvent: function (el, ev, id) { cb.del = function () { S.custom.events = S.custom.events.filter(function (e) { return e.id !== id; }); saveAll(); T.closeModal(); render(); }; confirmModal(_('Se eliminará este evento.', 'This event will be deleted.'), 'del'); },
    adEvPhotoDel: function () { S.ef.photo = ''; $('#ef-photo').innerHTML = ''; },
    adApprove: function (el, ev, id) { setStatus(el.getAttribute('data-k'), id, 'approved'); },
    adReject: function (el, ev, id) { setStatus(el.getAttribute('data-k'), id, 'rejected'); },
    adPromo: function (el, ev, id) { promoModal(id); },
    adCmHide: function (el, ev, id) { S.cHidden.push(id); store.set('tec_chidden', S.cHidden); render(); },
    adCmShow: function (el, ev, id) { S.cHidden = S.cHidden.filter(function (x) { return x !== id; }); store.set('tec_chidden', S.cHidden); render(); },
    adCmDel: function (el, ev, id) { S.comments = S.comments.filter(function (c) { return c.id !== id; }); store.set('tec_comments', S.comments); render(); },
    adSugDel: function (el, ev, id) { S.sugs = S.sugs.filter(function (g) { return g.id !== id; }); store.set('tec_sugs', S.sugs); render(); },
    adSubDel: function (el, ev, id) { S.subs = S.subs.filter(function (s) { return s.id !== id; }); store.set('tec_subs', S.subs); render(); },
    adSubCsv: function () {
      var rows = [['correo', 'nombre', 'intereses', 'idioma', 'fecha']].concat(S.subs.map(function (s) { return [s.email, s.name, s.interests.join('|'), s.lang, s.date]; }));
      T.download('﻿' + rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n'), 'suscriptores-tecate.csv', 'text/csv');
    },
    adSubCopy: function () { var t = S.subs.map(function (s) { return s.email; }).join(', '); if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast('✅ ' + _('Correos copiados', 'Emails copied')); }, function () {}); },
    adSubMail: function () {
      T.openModal('<h2>' + ic('event') + ' ' + _('Redactar aviso', 'Write alert') + '</h2><form data-form="adCompose"><label>' + _('Asunto', 'Subject') + '<input name="s" required maxlength="100"></label><label>' + _('Mensaje', 'Message') + '<textarea name="b" rows="5" required maxlength="800"></textarea></label><p class="hint">' + _('Se abre tu programa de correo con los destinatarios en copia oculta (CCO). Con muchos suscriptores usa mejor una herramienta de envío masivo.', 'Your email app opens with recipients in BCC. With many subscribers use a bulk-mail tool instead.') + '</p><button class="btn primary" type="submit">' + _('Abrir en mi correo', 'Open in my email') + '</button></form>');
    },
    adGovAdd: function () { S.site.gov.push({ name: _('Nuevo logo', 'New logo'), img: '' }); T.saveSite(); render(); },
    adGovDel: function (el) { S.site.gov.splice(+el.getAttribute('data-i'), 1); T.saveSite(); render(); },
    adBrandDel: function () { S.site.brandLogo = ''; T.saveSite(); H.refreshBrand(); render(); },
    adAcctDel: function (el, ev, id) { cb.del = function () { S.accounts = S.accounts.filter(function (a) { return a.email !== id; }); store.set('tec_accounts', S.accounts); T.closeModal(); render(); }; confirmModal(_('Se eliminará la cuenta (sus lugares se conservan).', 'The account will be deleted (its places are kept).'), 'del'); },
    adAcctReset: function (el, ev, id) { var a = S.accounts.filter(function (x) { return x.email === id; })[0]; if (a) newAcctPin(a.email, a.name); },
    adCsvPlaces: csvPlaces,
    adBackup: function () { T.download(JSON.stringify({ custom: S.custom, over: S.over, comments: S.comments, hidden: S.cHidden, subs: S.subs, site: S.site, date: D.today }, null, 1), 'respaldo-tecate.json', 'application/json'); },
    adClean: function () { cb.del = function () { S.custom = { places: [], events: [] }; S.over = {}; S.comments = []; S.cHidden = []; S.subs = []; S.sugs = []; S.trip = { p: [], e: [] }; S.clicks = {}; ['tec_custom', 'tec_over', 'tec_comments', 'tec_chidden', 'tec_subs', 'tec_sugs', 'tec_trip'].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} }); T.closeModal(); toast('↺ ' + _('Contenido borrado', 'Content deleted')); render(); }; confirmModal(_('Se borrará todo lo agregado en este navegador (no el PIN ni los logos).', 'Everything added in this browser will be deleted (not the PIN or logos).'), 'del'); },
    adWipe: function () { cb.del = function () { try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} location.hash = '#/'; location.reload(); }; confirmModal(_('Se borrará TODO, incluido el PIN de administrador, los logos y las cuentas.', 'EVERYTHING will be deleted, including the administrator PIN, logos and accounts.'), 'del'); },
    adYes: function (el, ev, id) { if (cb[id]) cb[id](); }
  };
  function setStatus(k, id, st) {
    if (k === 'p') {
      var i = S.custom.places.map(function (p) { return p.id; }).indexOf(id); if (i > -1) S.custom.places[i].status = st;
    } else { var j = S.custom.events.map(function (e) { return e.id; }).indexOf(id); if (j > -1) S.custom.events[j].status = st; }
    saveAll(); toast(st === 'approved' ? '✅ ' + _('Publicado', 'Published') : _('Rechazado', 'Rejected')); render();
  }
  var prevAct = H.act;
  H.act = function (a, el, ev, id) { if (ACT[a]) ACT[a](el, ev, id); else prevAct(a, el, ev, id); };

  /* ---------- formularios ---------- */
  var prevSubmit = H.submit;
  H.submit = function (f, e) {
    var form = e.target;
    switch (f) {
      case 'adSetup': doSetup(form); break;
      case 'adLogin': doAdLogin(form); break;
      case 'mLogin': doMLogin(form); break;
      case 'mReg': doMReg(form); break;
      case 'adPlace': savePlace(); break;
      case 'adEvent': saveEvent(); break;
      case 'adPromoSave': savePromo(form); break;
      case 'adAcct': { var fd = new FormData(form), em = String(fd.get('email')).trim().toLowerCase(); if (!links.mail(em)) { toast(_('Correo no válido', 'Invalid email')); break; } newAcctPin(em, String(fd.get('name')).trim().slice(0, 60)); break; }
      case 'adPinChange': { var d = new FormData(form), np = d.get('pin'); if (!okPin(np)) { toast(_('El PIN debe tener 4 a 8 números', 'PIN must be 4 to 8 digits')); break; }
        hashPin(d.get('old'), S.admin.salt).then(function (h) { if (h !== S.admin.hash) { fail(); return; } var salt = newSalt(); hashPin(np, salt).then(function (h2) { S.admin.salt = salt; S.admin.hash = h2; store.set('tec_admin', S.admin); toast('✅ ' + _('PIN actualizado', 'PIN updated')); form.reset(); }); }); break; }
      case 'adCompose': { var c = new FormData(form), bcc = S.subs.map(function (s) { return s.email; }).join(','); window.location.href = 'mailto:?bcc=' + encodeURIComponent(bcc.slice(0, 1500)) + '&subject=' + encodeURIComponent(c.get('s')) + '&body=' + encodeURIComponent(c.get('b')); break; }
      default: if (prevSubmit) prevSubmit(f, e);
    }
  };

  /* ---------- enlace de campos (data-f) ---------- */
  function onField(e) {
    var t = e.target, f = t.getAttribute && t.getAttribute('data-f'); if (!f) return;
    var v = t.type === 'checkbox' ? t.checked : t.type === 'number' ? (t.value === '' ? '' : +t.value) : t.value;
    try { setPath(f, v); } catch (x) { return; }
    if (/^pf\./.test(f)) updPreview();
    if (/^site\./.test(f) && e.type === 'change') { T.saveSite(); H.refreshBrand(); }
    if (f === 'pf.cat' || f === 'pf.promo.on') { /* sin re-render para no perder el foco */ }
  }
  document.addEventListener('input', onField); document.addEventListener('change', onField);

  /* ---------- subida de imágenes ---------- */
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || t.type !== 'file' || !t.files || !t.files.length) return;
    if (t.hasAttribute('data-photos')) {
      var room = 6 - S.pf.photos.length, files = [].slice.call(t.files, 0, Math.max(0, room));
      if (!files.length) { toast(_('Máximo 6 fotos', 'Maximum 6 photos')); return; }
      Promise.all(files.map(function (f) { return compress(f, 900, 0.7); })).then(function (list) { list.forEach(function (u) { S.pf.photos.push(u); }); $('#pf-photos').innerHTML = photosHTML(); updPreview(); toast('✅ ' + list.length + ' ' + _('foto(s) agregada(s)', 'photo(s) added')); }).catch(function () { toast(_('No se pudo leer la imagen', 'Could not read the image')); });
    } else if (t.hasAttribute('data-evphoto')) {
      compress(t.files[0], 1000, 0.72).then(function (u) { S.ef.photo = u; $('#ef-photo').innerHTML = '<div class="ph wide"><img src="' + u + '" alt=""><button type="button" class="mini" data-act="adEvPhotoDel">✕</button></div>'; });
    } else if (t.hasAttribute('data-up')) {
      var k = t.getAttribute('data-up'); compress(t.files[0], 420, 0, true).then(function (u) {
        if (k === 'brand') S.site.brandLogo = u; else S.site.gov[+k.split(':')[1]].img = u;
        T.saveSite(); H.refreshBrand(); toast('✅ ' + _('Logo guardado', 'Logo saved')); render();
      }).catch(function () { toast(_('No se pudo leer la imagen', 'Could not read the image')); });
    }
  });
})();

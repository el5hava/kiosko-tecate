/* Comunidad: pie de página, logos, contacto, comentarios, spots de foto, avisos de eventos y perfil ampliado del lugar. */
(function () {
  'use strict';
  var T = window.TEC; if (!T) return;
  var S = T.S, D = T.D, M = T.M, H = T.H, $ = T.$, esc = T.esc, _ = T._, L = T.L, store = T.store, toast = T.toast;
  var ic = function (n) { return M.ic(n); };

  /* ---------- estado ---------- */
  S.comments = store.get('tec_comments', []);
  S.cHidden = store.get('tec_chidden', []);
  S.subs = store.get('tec_subs', []);
  S.sugs = store.get('tec_sugs', []);
  var defSite = JSON.parse(JSON.stringify(D.site));
  S.site = Object.assign({}, defSite, S.site || {});
  S.site.contacts = Object.assign({}, defSite.contacts, S.site.contacts || {});
  var saveSite = function () { store.set('tec_site', S.site); };

  /* ---------- enlaces seguros (solo http/https, wa.me, tel, mailto) ---------- */
  var links = {
    url: function (u) { u = String(u || '').trim(); if (!u) return ''; if (/^https?:\/\/[^\s]+$/i.test(u)) return u; if (/^[\w-]+(\.[\w-]+)+(\/[^\s]*)?$/i.test(u)) return 'https://' + u; return ''; },
    ig: function (v) { v = String(v || '').trim(); if (/^https?:\/\//i.test(v)) return links.url(v); v = v.replace(/^@/, ''); return /^[\w.]{1,30}$/.test(v) ? 'https://www.instagram.com/' + v : ''; },
    fb: function (v) { v = String(v || '').trim(); if (/^https?:\/\//i.test(v)) return links.url(v); return /^[\w.\-]{3,60}$/.test(v) ? 'https://www.facebook.com/' + v : ''; },
    tt: function (v) { v = String(v || '').trim(); if (/^https?:\/\//i.test(v)) return links.url(v); v = v.replace(/^@/, ''); return /^[\w.]{2,30}$/.test(v) ? 'https://www.tiktok.com/@' + v : ''; },
    wa: function (v) { var d = String(v || '').replace(/\D/g, ''); return d.length >= 8 ? 'https://wa.me/' + d : ''; },
    tel: function (v) { var d = String(v || '').replace(/[^\d+]/g, ''); return d.length >= 7 ? 'tel:' + d : ''; },
    mail: function (v) { v = String(v || '').trim(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? 'mailto:' + v : ''; }
  };
  T.links = links;
  var ext = function (href, label, icon, cls) { return '<a class="btn ' + (cls || '') + '" target="_blank" rel="noopener noreferrer" href="' + esc(href) + '">' + ic(icon) + ' ' + label + '</a>'; };

  /* ---------- servicios del lugar ---------- */
  var AMEN = [['wifi', 'Wi‑Fi', 'Wi‑Fi'], ['parking', 'Estacionamiento', 'Parking'], ['access', 'Accesible', 'Accessible'], ['pets', 'Mascotas bienvenidas', 'Pet friendly'],
    ['terrace', 'Terraza o jardín', 'Terrace or garden'], ['family', 'Ideal para familias', 'Family friendly'], ['book', 'Acepta reservaciones', 'Reservations'],
    ['delivery', 'Servicio a domicilio', 'Delivery'], ['ac', 'Aire acondicionado', 'Air conditioning'], ['pool', 'Alberca', 'Pool'], ['tour', 'Visitas guiadas', 'Guided tours'], ['en', 'Atención en inglés', 'English service']];
  var PAY = [['cash', 'Efectivo', 'Cash'], ['card', 'Tarjeta', 'Card'], ['usd', 'Dólares', 'US dollars']];
  T.AMEN = AMEN; T.PAY = PAY;
  var labelOf = function (list, k) { var r = list.filter(function (x) { return x[0] === k; })[0]; return r ? _(r[1], r[2]) : k; };

  /* ---------- comentarios y calificaciones (leer es libre; opinar pide cuenta) ---------- */
  var allComments = function () { return D.comments.concat(S.comments); };
  var commentsOf = function (t) { return allComments().filter(function (c) { return c.t === t && S.cHidden.indexOf(c.id) < 0; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }); };
  function ratingOf(t) {
    var l = commentsOf(t).filter(function (c) { return c.rating; }); if (!l.length) return null;
    return { avg: l.reduce(function (a, c) { return a + c.rating; }, 0) / l.length, n: l.length };
  }
  var starStr = function (v) { var n = Math.round(v), s = ''; for (var i = 1; i <= 5; i++) s += i <= n ? '★' : '☆'; return s; };
  T.commentsOf = commentsOf; T.allComments = allComments;
  H.stars = function (t, big) {
    var r = ratingOf(t); if (!r) return '';
    return '<span class="stars' + (big ? ' big' : '') + '"><b>' + starStr(r.avg) + '</b> <small>' + r.avg.toFixed(1) + ' (' + r.n + ')</small></span>';
  };
  function commentsHTML(t) {
    var list = commentsOf(t), r = ratingOf(t), name = (S.vis && S.vis.name) || store.get('tec_myname', '');
    return '<section class="comments" id="comments" data-t="' + t + '"><h2>' + ic('chat') + ' ' + _('Comentarios de visitantes', 'Visitor comments') + (r ? ' <span class="stars"><b>' + starStr(r.avg) + '</b> <small>' + r.avg.toFixed(1) + ' (' + r.n + ')</small></span>' : '') + '</h2>' +
      (T.isMember && !T.isMember() ? '<div class="vinvite"><span>' + _('Crea tu cuenta gratis para dejar tu opinión y calificar.', 'Create a free account to rate and comment.') + '</span><button class="btn primary" data-act="vOpen">' + _('Crear cuenta gratis', 'Create free account') + '</button></div>' :
        '<form class="cform" data-form="comment" data-t="' + t + '" autocomplete="off"><div class="rate" role="group" aria-label="' + _('Calificación', 'Rating') + '">' +
      [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" class="star" data-act="cmRate" data-id="' + n + '" aria-label="' + n + '">☆</button>'; }).join('') + '<input type="hidden" name="rating" value="0"></div>' +
      '<input name="name" maxlength="40" placeholder="' + _('Tu nombre (opcional)', 'Your name (optional)') + '" value="' + esc(name) + '">' +
      '<textarea name="text" maxlength="500" rows="3" required placeholder="' + _('Cuéntanos tu experiencia…', 'Tell us about your experience…') + '"></textarea>' +
      '<div class="cform-foot"><small>' + _('Los comentarios pasan por revisión del Ayuntamiento si se reportan.', 'Comments may be reviewed by City Hall if reported.') + '</small><button class="btn primary" type="submit">' + ic('chat') + ' ' + _('Publicar', 'Post') + '</button></div></form>') +
      (list.length ? '<ul class="clist">' + list.map(function (c) {
        return '<li><div class="cmeta"><b>' + esc(c.name || _('Visitante', 'Visitor')) + '</b>' + (c.rating ? ' <span class="stars"><b>' + starStr(c.rating) + '</b></span>' : '') + '<small>' + T.dfmt(c.date, { day: 'numeric', month: 'short', year: 'numeric' }) + (c.demo ? ' · ' + _('ejemplo', 'sample') : '') + '</small></div><p>' + esc(c.text) + '</p></li>';
      }).join('') + '</ul>' : '<p class="hint">' + _('Sé la primera persona en comentar.', 'Be the first to comment.') + '</p>') + '</section>';
  }
  function postComment(form) {
    if (T.isMember && !T.isMember()) return;
    var t = form.getAttribute('data-t'), fd = new FormData(form), text = String(fd.get('text') || '').trim().slice(0, 500), name = String(fd.get('name') || '').trim().slice(0, 40), rating = +fd.get('rating') || 0;
    if (text.length < 3) { toast(_('Escribe un comentario', 'Write a comment')); return; }
    if (Date.now() - (S.lastComment || 0) < 20000) { toast(_('Espera unos segundos antes de comentar de nuevo', 'Please wait a few seconds before commenting again')); return; }
    S.lastComment = Date.now();
    S.comments.push({ id: 'u' + Date.now(), t: t, name: name, rating: rating, text: text, date: D.today });
    store.set('tec_comments', S.comments); if (name) store.set('tec_myname', name);
    var sec = $('#comments'); if (sec) sec.outerHTML = M.E(commentsHTML(t));
    var hs = $('.post-title .stars'), sh = H.stars(t, true);
    if (hs) hs.outerHTML = M.E(sh); else if (sh) { var h1 = $('.post-title h1'); if (h1) h1.insertAdjacentHTML('afterend', M.E(sh)); }
    toast('✅ ' + _('¡Gracias por tu comentario!', 'Thanks for your comment!'));
  }

  /* ---------- información ampliada del lugar (perfil del comercio) ---------- */
  H.placeAbout = function (p) {
    var h = '', offerOk = p.offer && p.offer.title && (!p.offer.until || p.offer.until >= D.today);
    if (T.promoTheme(p)) h += '<div class="promo-note">⭐ ' + _('Participa en el tema ', 'Takes part in the theme ') + '<b>' + esc(L(T.activeTheme().name)) + '</b></div>';
    else if (T.promoActive(p)) h += '<div class="promo-note">⭐ ' + _('Lugar promovido en el mapa', 'Place promoted on the map') + '</div>';
    if (offerOk) h += '<div class="offer"><span>' + ic('sell') + '</span><div><b>' + esc(p.offer.title) + '</b>' + (p.offer.text ? '<p>' + esc(p.offer.text) + '</p>' : '') + (p.offer.until ? '<small>' + _('Vigente hasta ', 'Valid until ') + T.dfmt(p.offer.until, { day: 'numeric', month: 'long' }) + '</small>' : '') + '</div></div>';
    var hl = (p.hl || []).filter(function (x) { return x && x.t; });
    if (hl.length) h += '<h2>' + _('Lo que ofrece', 'What it offers') + '</h2><div class="hl-grid">' + hl.map(function (x) { return '<div class="hl"><b>' + esc(x.t) + '</b><p>' + esc(x.d || '') + '</p></div>'; }).join('') + '</div>';
    if ((p.amen || []).length) h += '<div class="amen">' + p.amen.map(function (k) { return '<span>' + ic('check') + ' ' + esc(labelOf(AMEN, k)) + '</span>'; }).join('') + '</div>';
    if (p.spot) h += spotBox(p);
    var v = links.url(p.video); if (v) h += '<p>' + ext(v, _('Ver video', 'Watch video'), 'article') + '</p>';
    return h;
  }
  H.placeEnd = function (p) { return commentsHTML('p:' + p.id); };
  H.placeInfo = function (p) {
    var rows = '';
    if (p.hours) rows += '<dt>' + ic('schedule') + ' ' + _('Horario', 'Hours') + '</dt><dd>' + esc(p.hours) + '</dd>';
    if (p.addr) rows += '<dt>' + ic('place') + ' ' + _('Dirección', 'Address') + '</dt><dd>' + esc(p.addr) + '</dd>';
    if (p.phone) rows += '<dt>' + ic('call') + ' ' + _('Teléfono', 'Phone') + '</dt><dd>' + esc(p.phone) + '</dd>';
    if (p.price) rows += '<dt>' + _('Precio', 'Price') + '</dt><dd>' + esc(p.price) + '</dd>';
    if ((p.langs || []).length) rows += '<dt>' + ic('language') + ' ' + _('Idiomas', 'Languages') + '</dt><dd>' + p.langs.map(function (k) { return k === 'es' ? 'Español' : 'English'; }).join(', ') + '</dd>';
    if ((p.pay || []).length) rows += '<dt>' + _('Formas de pago', 'Payment') + '</dt><dd>' + p.pay.map(function (k) { return esc(labelOf(PAY, k)); }).join(', ') + '</dd>';
    rows += '<dt>' + ic('my_location') + ' ' + _('Ubicación', 'Location') + '</dt><dd>' + p.lat.toFixed(4) + ', ' + p.lon.toFixed(4) + '</dd>';
    var b = '', c = links.tel(p.phone), w = links.wa(p.whatsapp), m = links.mail(p.email), u = links.url(p.web), f = links.fb(p.fb), i = links.ig(p.ig), tk = links.tt(p.tiktok);
    if (c) b += '<a class="soc" href="' + esc(c) + '">' + ic('call') + ' ' + _('Llamar', 'Call') + '</a>';
    if (w) b += '<a class="soc" target="_blank" rel="noopener noreferrer" href="' + esc(w) + '">' + ic('chat') + ' WhatsApp</a>';
    if (m) b += '<a class="soc" href="' + esc(m) + '">' + ic('event') + ' ' + _('Correo', 'Email') + '</a>';
    if (u) b += '<a class="soc" target="_blank" rel="noopener noreferrer" href="' + esc(u) + '">' + ic('public') + ' Web</a>';
    if (f) b += '<a class="soc" target="_blank" rel="noopener noreferrer" href="' + esc(f) + '">' + ic('thumb_up') + ' Facebook</a>';
    if (i) b += '<a class="soc" target="_blank" rel="noopener noreferrer" href="' + esc(i) + '">' + ic('photo_camera') + ' Instagram</a>';
    if (tk) b += '<a class="soc" target="_blank" rel="noopener noreferrer" href="' + esc(tk) + '">' + ic('music_note') + ' TikTok</a>';
    if (!b && p.social) b = [['Facebook', 'thumb_up'], ['Instagram', 'photo_camera'], ['WhatsApp', 'chat'], ['Web', 'public']].map(function (s) { return '<button class="soc" data-act="social" data-n="' + s[0] + '">' + ic(s[1]) + ' ' + s[0] + '</button>'; }).join('');
    return '<dl>' + rows + '</dl>' + (b ? '<div class="social">' + b + '</div>' : '');
  };

  /* ---------- eventos: contacto, boletos, programa ---------- */
  H.eventExtra = function (e) {
    var h = '', sch = String(e.schedule || '').split('\n').filter(function (x) { return x.trim(); });
    if (sch.length) h += '<h2>' + _('Programa', 'Program') + '</h2><ul class="ticks">' + sch.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    return h + commentsHTML('e:' + e.id);
  };
  H.eventInfo = function (e) {
    var b = '', t = links.url(e.tickets), m = links.mail(e.contact), c = links.tel(e.contact);
    if (e.organizer) b += '<p><small>' + _('Organiza', 'Organizer') + '</small><br><b>' + esc(e.organizer) + '</b></p>';
    var btns = '';
    if (t) btns += ext(t, _('Boletos / informes', 'Tickets / info'), 'sell', 'primary');
    if (m) btns += '<a class="btn" href="' + esc(m) + '">' + ic('event') + ' ' + _('Contacto', 'Contact') + '</a>'; else if (c) btns += '<a class="btn" href="' + esc(c) + '">' + ic('call') + ' ' + _('Contacto', 'Contact') + '</a>';
    return b + (btns ? '<div class="stack">' + btns + '</div>' : '');
  };

  /* ---------- spots de foto para Instagram ---------- */
  var tagUrl = function () { var t = String(S.site.hashtag || '#TecatePuebloMagico').replace(/^#/, ''); return 'https://www.instagram.com/explore/tags/' + encodeURIComponent(t) + '/'; };
  function spotBox(p) {
    return '<div class="spot-box"><h3>' + ic('photo_camera') + ' ' + _('Spot para fotos', 'Photo spot') + '</h3><p><b>' + _('Mejor momento: ', 'Best time: ') + '</b>' + esc(L(p.spot.best)) + '</p><p>' + esc(L(p.spot.tip)) + '</p>' +
      '<div class="spot-act"><button class="btn" data-act="copyTag">' + ic('link') + ' ' + esc(S.site.hashtag) + '</button>' + ext(tagUrl(), _('Ver en Instagram', 'See on Instagram'), 'photo_camera') + '</div></div>';
  }
  H.fotos = function () {
    var list = T.places().filter(function (p) { return p.spot; });
    T.main.innerHTML = '<div class="wrap"><div class="page-head"><h1>' + ic('photo_camera') + ' ' + _('Spots para fotos', 'Photo spots') + '</h1><p>' + _('Los mejores lugares de Tecate para tus fotos. Etiqueta ', 'The best places in Tecate for your photos. Tag ') + '<b>' + esc(S.site.hashtag) + '</b>' + _(' y compártelas en Instagram.', ' and share them on Instagram.') + '</p>' +
      '<div class="stack row-btns"><button class="btn primary" data-act="routeMap" data-id="fotos">' + ic('map') + ' ' + _('Ruta de fotos en el mapa', 'Photo route on the map') + '</button><button class="btn" data-act="copyTag">' + ic('link') + ' ' + _('Copiar hashtag', 'Copy hashtag') + '</button>' + ext(tagUrl(), _('Ver fotos en Instagram', 'See photos on Instagram'), 'photo_camera') + '<button class="btn ghost" data-act="sugSpot">' + ic('add') + ' ' + _('Sugerir un spot', 'Suggest a spot') + '</button></div></div>' +
      '<div class="grid">' + list.map(function (p) {
        var c = T.cat(p.cat);
        return '<article class="card spotcard" tabindex="0" role="button" data-act="openPlace" data-id="' + p.id + '"><div class="card-art">' + T.sceneFor(p, 0) + '<div class="badges"><span class="badge spot">' + ic('schedule') + ' ' + esc(L(p.spot.best)) + '</span></div></div>' +
          '<div class="card-body"><span class="chip-cat" style="--c:' + c.color + '">' + c.icon + ' ' + esc(L(c.name)) + '</span>' + H.stars('p:' + p.id) + '<h3>' + esc(L(p.name)) + '</h3><p>' + esc(L(p.spot.tip)) + '</p></div></article>';
      }).join('') + '</div><p class="demo-note">' + _('Los spots de ejemplo se marcan como EJEMPLO. El Ayuntamiento y los comercios pueden agregar más desde el panel de gestión.', 'Sample spots are marked SAMPLE. City Hall and businesses can add more from the management panel.') + '</p></div>';
  };
  function copyTag() {
    var t = S.site.hashtag || '#TecatePuebloMagico';
    var done = function () { toast('✅ ' + _('Hashtag copiado: ', 'Hashtag copied: ') + t); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done);
    else { var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done(); }
  }
  function suggestSpot() {
    T.openModal('<h2>' + ic('add') + ' ' + _('Sugerir un spot de foto', 'Suggest a photo spot') + '</h2><p class="hint">' + _('Cuéntanos dónde está y por qué es buen lugar. No necesitas registrarte; el Ayuntamiento lo revisará.', 'Tell us where it is and why it is a good place. No sign-up needed; City Hall will review it.') + '</p>' +
      '<form data-form="suggest"><label>' + _('Nombre del lugar', 'Place name') + '<input name="name" required maxlength="80"></label><label>' + _('¿Dónde está y qué lo hace especial?', 'Where is it and what makes it special?') + '<textarea name="text" rows="3" required maxlength="400"></textarea></label>' +
      '<label>' + _('Tu correo (opcional)', 'Your email (optional)') + '<input type="email" name="email" maxlength="80"></label><button class="btn primary" type="submit">' + _('Enviar sugerencia', 'Send suggestion') + '</button></form>');
  }

  /* ---------- pie de página, logos y contacto ---------- */
  function logoItem(g) {
    return g.img && /^data:image\//.test(g.img) ? '<img class="flogo" src="' + g.img + '" alt="' + esc(g.name) + '">' : '<span class="logo-ph">' + ic('account_balance') + '<b>' + esc(g.name) + '</b></span>';
  }
  H.footer = function (compact) {
    var st = S.site, c = st.contacts;
    return '<footer class="sitefoot' + (compact ? ' compact' : '') + '"><div class="wrap"><div class="flogos">' + (st.gov || []).map(logoItem).join('') + '</div>' +
      '<div class="fcols"><div class="fcontact"><small>' + _('Contacto', 'Contact') + '</small><button class="flink" data-act="contact" data-id="eco">' + ic('business') + ' ' + esc(L(c.eco.name)) + '</button><button class="flink" data-act="contact" data-id="imacte">' + ic('theater_comedy') + ' ' + esc(L(c.imacte.name)) + '</button></div>' +
      '<div class="fact"><button class="flink" data-act="subscribe">' + ic('event') + ' ' + _('Recibe avisos de eventos', 'Get event alerts') + '</button><button class="flink" data-act="privacy">' + ic('info') + ' ' + _('Aviso de privacidad', 'Privacy notice') + '</button></div></div>' +
      '<p class="fcopy">© ' + new Date().getFullYear() + ' ' + esc(L(st.govName)) + ' · Tecate Pueblo Mágico</p></div></footer>';
  };
  H.brandLogo = function () { var u = S.site.brandLogo; return u && /^data:image\//.test(u) ? '<img class="hero-logo" src="' + u + '" alt="Tecate Pueblo Mágico">' : ''; };
  function applyBrand() {
    var a = $('.brand'), u = S.site.brandLogo; if (!a) return;
    var old = a.querySelector('.brand-img'); if (old) old.remove();
    var svg = a.querySelector('svg');
    if (u && /^data:image\//.test(u)) { if (svg) svg.style.display = 'none'; var im = document.createElement('img'); im.className = 'brand-img'; im.src = u; im.alt = 'Tecate'; a.insertBefore(im, a.firstChild); }
    else if (svg) svg.style.display = '';
  }
  H.refreshBrand = applyBrand; applyBrand();
  function openContact(id) {
    var c = S.site.contacts[id]; if (!c) return;
    var rows = '', m = links.mail(c.email), t = links.tel(c.phone), u = links.url(c.web);
    if (m) rows += '<p><a class="btn wide" href="' + esc(m) + '">' + ic('event') + ' ' + esc(c.email) + '</a></p>';
    if (t) rows += '<p><a class="btn wide" href="' + esc(t) + '">' + ic('call') + ' ' + esc(c.phone) + '</a></p>';
    if (u) rows += '<p>' + ext(u, esc(c.web), 'public', 'wide') + '</p>';
    if (c.address) rows += '<p>' + ic('place') + ' ' + esc(c.address) + '</p>';
    T.openModal('<h2>' + ic(id === 'eco' ? 'business' : 'theater_comedy') + ' ' + esc(L(c.name)) + '</h2>' + (rows || '<p class="hint">' + _('Aún no hay datos de contacto.', 'No contact details yet.') + '</p>') +
      (c.demo ? '<p class="hint">' + _('Datos de ejemplo: el administrador los configura en Gestión > Sitio.', 'Sample details: the administrator sets them in Management > Site.') + '</p>' : ''));
  }
  function openPrivacy() {
    T.openModal('<h2>' + ic('info') + ' ' + _('Aviso de privacidad (demostración)', 'Privacy notice (demo)') + '</h2><p>' + _('Para usar la app no necesitas registrarte ni dar datos personales. Si decides suscribirte a avisos de eventos, tu correo y tus intereses se usan solo para enviarte esos avisos y puedes pedir su baja en cualquier momento.', 'You do not need to sign up or share personal data to use the app. If you subscribe to event alerts, your email and interests are used only to send you those alerts, and you can opt out at any time.') + '</p><p class="hint">' + _('En esta demostración los datos se guardan solo en este dispositivo. El aviso definitivo lo redacta el Ayuntamiento.', 'In this demo, data is stored only on this device. The final notice is written by City Hall.') + '</p>');
  }

  /* ---------- avisos de eventos (opcional) ---------- */
  var INTERESTS = [['mass', 'Eventos masivos', 'Mass events'], ['municipal', 'Eventos del Ayuntamiento', 'City Hall events'], ['concierto', 'Conciertos', 'Concerts'], ['feria', 'Ferias', 'Fairs'], ['deportivo', 'Deportivos', 'Sports'],
    ['cultural', 'Cultura', 'Culture'], ['gastro', 'Gastronomía', 'Food'], ['aventura', 'Aventura', 'Adventure'], ['foto', 'Spots de foto', 'Photo spots']];
  T.INTERESTS = INTERESTS;
  function openSubscribe() {
    T.openModal('<h2>' + ic('event') + ' ' + _('Avisos de eventos', 'Event alerts') + '</h2><p>' + _('Recibe avisos de ferias, conciertos y eventos de Tecate. ', 'Get alerts about fairs, concerts and events in Tecate. ') + '<b>' + _('Es opcional: puedes ver toda la app sin registrarte.', 'It is optional: you can use the whole app without signing up.') + '</b></p>' +
      '<form data-form="subscribe"><label>' + _('Correo', 'Email') + '<input type="email" name="email" required maxlength="80" autocomplete="email"></label><label>' + _('Nombre (opcional)', 'Name (optional)') + '<input name="name" maxlength="40"></label>' +
      '<fieldset class="intr"><legend>' + _('¿Qué te interesa?', 'What are you interested in?') + '</legend>' + INTERESTS.map(function (i) { return '<label class="chk"><input type="checkbox" name="i" value="' + i[0] + '"> ' + _(i[1], i[2]) + '</label>'; }).join('') + '</fieldset>' +
      '<label class="chk"><input type="checkbox" name="consent" required> ' + _('Acepto recibir avisos y el ', 'I agree to receive alerts and the ') + '<button type="button" class="link" data-act="privacy">' + _('aviso de privacidad', 'privacy notice') + '</button></label>' +
      '<div class="stack"><button class="btn primary" type="submit">' + _('Suscribirme', 'Subscribe') + '</button><button type="button" class="btn ghost" data-act="unsub">' + _('Darme de baja con este correo', 'Unsubscribe this email') + '</button></div></form>' +
      '<p class="hint">' + _('Demostración: tu registro se guarda en este dispositivo. En el sitio real se conecta a una lista de correo del Ayuntamiento.', 'Demo: your sign-up is stored on this device. On the real site it connects to a City Hall mailing list.') + '</p>');
  }
  function subscribe(form) {
    var fd = new FormData(form), email = String(fd.get('email') || '').trim().toLowerCase();
    if (!links.mail(email)) { toast(_('Escribe un correo válido', 'Enter a valid email')); return; }
    var rec = { id: 's' + Date.now(), email: email, name: String(fd.get('name') || '').trim().slice(0, 40), interests: fd.getAll('i'), lang: S.lang, date: D.today, consent: true };
    var i = S.subs.map(function (s) { return s.email; }).indexOf(email); if (i > -1) rec.id = S.subs[i].id, S.subs[i] = rec; else S.subs.push(rec);
    store.set('tec_subs', S.subs); T.closeModal(); toast('✅ ' + _('¡Listo! Te avisaremos de los eventos.', 'Done! We will let you know about events.'));
  }

  /* ---------- acciones y formularios ---------- */
  var ACT = {
    subscribe: function () { T.closePop(); openSubscribe(); },
    contact: function (el, ev, id) { openContact(id); },
    privacy: openPrivacy, copyTag: copyTag, sugSpot: suggestSpot,
    unsub: function (el) {
      var f = el.closest('form'), em = String(new FormData(f).get('email') || '').trim().toLowerCase(), n = S.subs.length;
      S.subs = S.subs.filter(function (s) { return s.email !== em; }); store.set('tec_subs', S.subs);
      toast(n !== S.subs.length ? _('Te diste de baja', 'You have been unsubscribed') : _('Ese correo no estaba suscrito', 'That email was not subscribed'));
    },
    cmRate: function (el, ev, id) {
      var f = el.closest('form'), v = +id; f.querySelector('input[name=rating]').value = v;
      [].forEach.call(f.querySelectorAll('.star'), function (b, i) { b.textContent = i < v ? '★' : '☆'; b.classList.toggle('on', i < v); });
    }
  };
  var prevAct = H.act;
  H.act = function (a, el, ev, id) { if (ACT[a]) ACT[a](el, ev, id); else prevAct(a, el, ev, id); };
  H.submit = function (f, e) {
    var form = e.target;
    if (f === 'comment') postComment(form);
    else if (f === 'subscribe') subscribe(form);
    else if (f === 'suggest') {
      var fd = new FormData(form); S.sugs.push({ id: 'g' + Date.now(), name: String(fd.get('name') || '').slice(0, 80), text: String(fd.get('text') || '').slice(0, 400), email: String(fd.get('email') || '').slice(0, 80), date: D.today });
      store.set('tec_sugs', S.sugs); T.closeModal(); toast('✅ ' + _('¡Gracias! Revisaremos tu sugerencia.', 'Thanks! We will review your suggestion.'));
    }
  };
  T.saveSite = saveSite;
  T.community = { starStr: starStr, ratingOf: ratingOf, applyBrand: applyBrand };
})();

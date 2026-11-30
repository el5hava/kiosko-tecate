/* Datos de DEMOSTRACIÓN del kiosko turístico de Tecate.
   Los comercios y eventos son EJEMPLOS (demo:true). Las ubicaciones son aproximadas.
   Para el sitio real, estos datos vendrán de una hoja de Google Sheets / WordPress. */
window.TEC_DATA = (function () {
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var plus = function (n) { var d = new Date(today); d.setDate(d.getDate() + n); return d; };

  var center = { lat: 32.5725, lon: -116.6255 };

  var cats = [
    { id: 'aventura',     icon: '🥾', color: '#2E7D4F', name: { es: 'Aventura', en: 'Adventure' } },
    { id: 'experiencias', icon: '🐎', color: '#E08A1E', name: { es: 'Ranchos y albercas', en: 'Ranches & pools' } },
    { id: 'gastronomia',  icon: '🍞', color: '#8C4A2F', name: { es: 'Gastronomía', en: 'Food & drink' } },
    { id: 'spa',          icon: '💆', color: '#3f7f7c', name: { es: 'Spa y bienestar', en: 'Spa & wellness' } },
    { id: 'comercio',     icon: '🛍️', color: '#D1495B', name: { es: 'Comercio', en: 'Shopping' } },
    { id: 'medico',       icon: '⚕️', color: '#1B7F9E', name: { es: 'Turismo médico', en: 'Medical tourism' } },
    { id: 'cultura',      icon: '🎭', color: '#7B4FA3', name: { es: 'Cultura', en: 'Culture' } },
    { id: 'hospedaje',    icon: '🛏️', color: '#3F5BA9', name: { es: 'Hospedaje', en: 'Lodging' } },
    { id: 'foto',         icon: '📸', color: '#E1306C', name: { es: 'Spots de foto', en: 'Photo spots' } },
    { id: 'info',         icon: '📍', color: '#5C6B73', name: { es: 'Servicios', en: 'Services' } },
    { id: 'eventos',      icon: '🎪', color: '#C2255C', name: { es: 'Eventos masivos', en: 'Mass events' } }
  ];

  var eventKinds = [
    { id: 'feria',     icon: '🎡', name: { es: 'Feria', en: 'Fair' } },
    { id: 'concierto', icon: '🎤', name: { es: 'Concierto', en: 'Concert' } },
    { id: 'deportivo', icon: '🏁', name: { es: 'Deportivo', en: 'Sports' } },
    { id: 'cultural',  icon: '🎭', name: { es: 'Cultural', en: 'Cultural' } },
    { id: 'gastro',    icon: '🍻', name: { es: 'Gastronómico', en: 'Food festival' } }
  ];

  var tiers = [
    { id: 'publico',       name: { es: 'Sitio público', en: 'Public site' }, min: 0, max: 0 },
    { id: 'basic',         name: { es: 'Pueblo Mágico Básico', en: 'Basic' }, min: 0, max: 600, photos: 3 },
    { id: 'destacado',     name: { es: 'Destacado', en: 'Featured' }, min: 2400, max: 4800, photos: 15 },
    { id: 'premium',       name: { es: 'Experiencia Premium', en: 'Premium experience' }, min: 6000, max: 12000, photos: 30 },
    { id: 'patrocinador',  name: { es: 'Gran comercio / Patrocinador', en: 'Major business / Sponsor' }, min: 18000, max: 36000, photos: 50 }
  ];

  var places = [
    { id: 'parque', cat: 'cultura', tier: 'publico', lat: 32.5718, lon: -116.6255,
      name: { es: 'Parque Miguel Hidalgo', en: 'Miguel Hidalgo Park' },
      desc: { es: 'El corazón del pueblo: kiosco, bancas, sombra y eventos culturales todo el año.', en: 'The heart of town: bandstand, benches, shade and cultural events all year.' },
      hours: '24 h', phone: '', tags: ['plaza', 'centro'], demo: false },
    { id: 'garita', cat: 'info', tier: 'publico', lat: 32.5762, lon: -116.6270,
      name: { es: 'Cruce fronterizo Tecate', en: 'Tecate border crossing' },
      desc: { es: 'Referencia de acceso para visitantes de California. Único Pueblo Mágico en la frontera con Estados Unidos.', en: 'Access point for visitors from California. The only Pueblo Mágico on the U.S. border.' },
      hours: '', phone: '', tags: ['frontera'], demo: false },
    { id: 'modulo', cat: 'info', tier: 'publico', lat: 32.5722, lon: -116.6240,
      name: { es: 'Módulo de Información Turística', en: 'Tourist Information Booth' },
      desc: { es: 'Mapas impresos, orientación y registro de visitantes. (Ubicación de ejemplo)', en: 'Printed maps, guidance and visitor sign-in. (Sample location)' },
      hours: '9:00 – 18:00', phone: '665 000 0000', tags: ['informes'], demo: true },
    { id: 'panaderia', cat: 'gastronomia', tier: 'destacado', lat: 32.5710, lon: -116.6262,
      name: { es: 'Panadería La Espiga', en: 'La Espiga Bakery' },
      desc: { es: 'Pan de rancho horneado en leña, empanadas y café de olla.', en: 'Wood-fired ranch bread, pastries and spiced coffee.' },
      hours: '6:30 – 20:00', phone: '665 000 0001', tags: ['pan', 'café'], demo: true, social: 1 },
    { id: 'cerveceria', cat: 'gastronomia', tier: 'premium', lat: 32.5698, lon: -116.6228,
      name: { es: 'Cervecería Artesanal Cuchumá', en: 'Cuchumá Craft Brewery' },
      desc: { es: 'Cervezas artesanales de la región, recorrido de elaboración y terraza.', en: 'Regional craft beers, brewing tour and terrace.' },
      hours: '13:00 – 22:00', phone: '665 000 0002', tags: ['cerveza', 'terraza'], demo: true, social: 1 },
    { id: 'restaurante', cat: 'gastronomia', tier: 'basic', lat: 32.5726, lon: -116.6280,
      name: { es: 'Cocina de Frontera', en: 'Frontera Kitchen' },
      desc: { es: 'Cocina baja-mexicana con ingredientes del valle.', en: 'Baja-Mexican cuisine with valley ingredients.' },
      hours: '8:00 – 21:00', phone: '665 000 0003', tags: ['comida'], demo: true },
    { id: 'mercado', cat: 'comercio', tier: 'basic', lat: 32.5705, lon: -116.6285,
      name: { es: 'Mercado Artesanal del Pueblo', en: 'Town Artisan Market' },
      desc: { es: 'Artesanías, dulces típicos y productos locales de emprendedores tecatenses.', en: 'Crafts, local sweets and products from Tecate entrepreneurs.' },
      hours: '10:00 – 19:00', phone: '', tags: ['artesanías'], demo: true },
    { id: 'plaza', cat: 'comercio', tier: 'patrocinador', lat: 32.5668, lon: -116.6210,
      name: { es: 'Plaza Comercial Tecate Centro', en: 'Tecate Centro Shopping Plaza' },
      desc: { es: 'Tiendas, servicios y estacionamiento. Aliado de la marca Pueblo Mágico.', en: 'Shops, services and parking. Pueblo Mágico brand partner.' },
      hours: '10:00 – 21:00', phone: '665 000 0004', tags: ['tiendas', 'estacionamiento'], demo: true, social: 1 },
    { id: 'rancho', cat: 'experiencias', tier: 'premium', lat: 32.5440, lon: -116.6420,
      name: { es: 'Rancho El Mezquite', en: 'El Mezquite Ranch' },
      desc: { es: 'Día de rancho: desayuno campestre, ordeña, huerto y paseo en carreta.', en: 'Ranch day: country breakfast, milking, garden and wagon ride.' },
      hours: '9:00 – 18:00', phone: '665 000 0005', tags: ['rancho', 'familia'], demo: true, social: 1 },
    { id: 'alberca', cat: 'experiencias', tier: 'destacado', lat: 32.5560, lon: -116.6130,
      name: { es: 'Balneario Los Álamos', en: 'Los Álamos Pools' },
      desc: { es: 'Albercas con sombra, asadores y área de juegos para familias.', en: 'Shaded pools, grills and a play area for families.' },
      hours: '10:00 – 19:00', phone: '665 000 0006', tags: ['alberca', 'familia'], demo: true, social: 1 },
    { id: 'spa1', cat: 'spa', tier: 'destacado', lat: 32.5668, lon: -116.6362,
      name: { es: 'Spa Agua de Roca', en: 'Agua de Roca Spa' },
      desc: { es: 'Masajes, faciales y circuito de agua caliente y fría.', en: 'Massages, facials and a hot and cold water circuit.' },
      hours: '10:00 – 19:00', phone: '665 000 0020', tags: ['spa', 'masaje'], demo: true, social: 1 },
    { id: 'spa2', cat: 'spa', tier: 'basic', lat: 32.5548, lon: -116.6065,
      name: { es: 'Temazcal y Bienestar del Valle', en: 'Valley Temazcal & Wellness' },
      desc: { es: 'Temazcal guiado y sesiones de relajación al aire libre.', en: 'Guided temazcal and outdoor relaxation sessions.' },
      hours: '9:00 – 18:00', phone: '665 000 0021', tags: ['temazcal', 'bienestar'], demo: true },
    { id: 'cabalgata', cat: 'aventura', tier: 'destacado', lat: 32.5500, lon: -116.5980,
      name: { es: 'Cabalgatas del Valle', en: 'Valley Horseback Rides' },
      desc: { es: 'Paseos a caballo al amanecer y al atardecer con guía local.', en: 'Sunrise and sunset horseback rides with a local guide.' },
      hours: '8:00 – 18:00', phone: '665 000 0007', tags: ['caballos'], demo: true, social: 1 },
    { id: 'cuchuma', cat: 'aventura', tier: 'publico', lat: 32.5470, lon: -116.5900,
      name: { es: 'Cerro Cuchumá', en: 'Cuchumá Mountain' },
      desc: { es: 'Montaña emblemática, sagrada para el pueblo kumiai. Senderismo con vistas al valle. (Ubicación aproximada)', en: 'Emblematic mountain, sacred to the Kumeyaay people. Hiking with valley views. (Approximate location)' },
      hours: 'Amanecer – atardecer', phone: '', tags: ['senderismo', 'cerro'], demo: false },
    { id: 'sendero', cat: 'aventura', tier: 'destacado', lat: 32.5530, lon: -116.6000,
      name: { es: 'Cuchumá Aventura – Guías', en: 'Cuchumá Adventure – Guides' },
      desc: { es: 'Guías certificados para senderismo, ciclismo de montaña y campamento.', en: 'Certified guides for hiking, mountain biking and camping.' },
      hours: '6:00 – 17:00', phone: '665 000 0008', tags: ['senderismo', 'bici'], demo: true, social: 1 },
    { id: 'rumorosa', cat: 'aventura', tier: 'publico', zone: 'region', lat: 32.5395, lon: -116.0640,
      name: { es: 'La Rumorosa – Mirador', en: 'La Rumorosa – Overlook' },
      desc: { es: 'Mirador sobre el desierto y paisaje de rocas gigantes. (Ubicación aproximada, a más de una hora)', en: 'Overlook above the desert with giant rock formations. (Approximate location, over an hour away)' },
      hours: '', phone: '', tags: ['mirador', 'ruta'], demo: false },
    { id: 'clinica', cat: 'medico', tier: 'destacado', lat: 32.5690, lon: -116.6300,
      name: { es: 'Clínica Dental Frontera', en: 'Frontera Dental Clinic' },
      desc: { es: 'Odontología general y estética con atención en español e inglés.', en: 'General and cosmetic dentistry in Spanish and English.' },
      hours: '9:00 – 18:00', phone: '665 000 0009', tags: ['dental'], demo: true, social: 1 },
    { id: 'centromed', cat: 'medico', tier: 'premium', lat: 32.5650, lon: -116.6180,
      name: { es: 'Centro Médico Tecate Salud', en: 'Tecate Salud Medical Center' },
      desc: { es: 'Consulta, estudios y cirugía ambulatoria con paquetes para visitantes.', en: 'Consultations, tests and outpatient surgery with visitor packages.' },
      hours: '24 h', phone: '665 000 0010', tags: ['médico'], demo: true, social: 1 },
    { id: 'hotel', cat: 'hospedaje', tier: 'premium', lat: 32.5730, lon: -116.6235,
      name: { es: 'Hotel Casa Magia', en: 'Casa Magia Hotel' },
      desc: { es: 'Hotel boutique frente al parque con desayuno de pan de rancho.', en: 'Boutique hotel near the park with ranch bread breakfast.' },
      hours: '24 h', phone: '665 000 0011', tags: ['hotel'], demo: true, social: 1 },
    { id: 'posada', cat: 'hospedaje', tier: 'basic', lat: 32.5600, lon: -116.6320,
      name: { es: 'Posada del Valle', en: 'Valley Inn' },
      desc: { es: 'Habitaciones sencillas y jardín, ideal para escapadas de fin de semana.', en: 'Simple rooms and a garden, ideal for weekend getaways.' },
      hours: '24 h', phone: '665 000 0012', tags: ['posada'], demo: true },
    { id: 'cultura', cat: 'cultura', tier: 'basic', lat: 32.5735, lon: -116.6275,
      name: { es: 'Casa de la Cultura', en: 'Cultural Center' },
      desc: { es: 'Talleres, exposiciones y muestra de historia local y cultura kumiai. (Ejemplo)', en: 'Workshops, exhibitions and local history and Kumeyaay culture. (Sample)' },
      hours: '10:00 – 18:00', phone: '665 000 0013', tags: ['museo', 'talleres'], demo: true },
    { id: 'recinto', cat: 'eventos', tier: 'publico', lat: 32.5640, lon: -116.6330,
      name: { es: 'Recinto Ferial Tecate', en: 'Tecate Fairgrounds' },
      desc: { es: 'Sede de ferias, conciertos y eventos masivos con estacionamiento amplio. (Ubicación de ejemplo)', en: 'Venue for fairs, concerts and mass events with large parking. (Sample location)' },
      hours: 'Según evento', phone: '', tags: ['feria', 'concierto'], demo: true },
    { id: 'unidad', cat: 'eventos', tier: 'publico', lat: 32.5760, lon: -116.6180,
      name: { es: 'Unidad Deportiva', en: 'Sports Complex' },
      desc: { es: 'Estadio, pista y canchas para torneos y carreras. (Ubicación de ejemplo)', en: 'Stadium, track and courts for tournaments and races. (Sample location)' },
      hours: 'Según evento', phone: '', tags: ['deporte'], demo: true }
  ];


  /* ---- Spots de fotografía (ejemplos; se agregan más desde el panel de gestión con "Es un spot de foto") ---- */
  var spot = function (id, lat, lon, es, en, desEs, desEn, bestEs, bestEn, tipEs, tipEn) {
    return { id: id, cat: 'foto', tier: 'publico', lat: lat, lon: lon, name: { es: es, en: en }, desc: { es: desEs, en: desEn },
      hours: '', phone: '', tags: ['foto', 'instagram'], demo: true,
      spot: { best: { es: bestEs, en: bestEn }, tip: { es: tipEs, en: tipEn } } };
  };
  places.push(
    spot('sp1', 32.5721, -116.6252, 'Fuente y kiosco del parque (ejemplo)', 'Park fountain and bandstand (sample)', 'Encuadre clásico del centro con árboles y luz suave.', 'Classic downtown frame with trees and soft light.', 'Atardecer', 'Sunset', 'Párate de espaldas al sol y usa el kiosco como marco.', 'Stand with your back to the sun and use the bandstand as a frame.'),
    spot('sp2', 32.5712, -116.6270, 'Mural urbano del centro (ejemplo)', 'Downtown mural (sample)', 'Muro con colores fuertes, ideal para retratos y moda.', 'Bold-colored wall, ideal for portraits and fashion.', 'Mañana (luz lateral)', 'Morning (side light)', 'Evita el mediodía: las sombras son muy duras.', 'Avoid midday: shadows are harsh.'),
    spot('sp3', 32.5500, -116.5950, 'Atardecer frente al Cuchumá (ejemplo)', 'Sunset facing Cuchumá (sample)', 'Vista abierta del cerro con cielo naranja al final del día.', 'Open view of the mountain with an orange sky at the end of the day.', 'Hora dorada', 'Golden hour', 'Llega 30 minutos antes y lleva lámpara para el regreso.', 'Arrive 30 minutes early and bring a flashlight for the way back.'),
    spot('sp4', 32.5470, -116.6180, 'Campo del valle al amanecer (ejemplo)', 'Valley field at dawn (sample)', 'Campo abierto con niebla ligera en las mañanas frescas.', 'Open field with light mist on cool mornings.', 'Amanecer', 'Sunrise', 'Usa un lente largo para comprimir el paisaje.', 'Use a long lens to compress the landscape.'),
    spot('sp5', 32.5430, -116.6400, 'Portón del rancho (ejemplo)', 'Ranch gate (sample)', 'Portón rústico con madera y plantas, muy fotogénico.', 'Rustic gate with wood and plants, very photogenic.', 'Media tarde', 'Mid-afternoon', 'Pide permiso al rancho antes de entrar a fotografiar.', 'Ask the ranch for permission before shooting inside.')
  );
  var spotOf = { parque: ['Atardecer y noche', 'Sunset and night', 'Busca las luces del kiosco al caer la noche.', 'Look for the bandstand lights at dusk.'],
    cuchuma: ['Amanecer', 'Sunrise', 'Sube temprano; la vista al valle es lo mejor.', 'Go up early; the valley view is the highlight.'],
    rumorosa: ['Atardecer', 'Sunset', 'Las rocas gigantes se ven mejor con luz baja.', 'The giant rocks look best in low light.'] };
  places.forEach(function (p) { var o = spotOf[p.id]; if (o) p.spot = { best: { es: o[0], en: o[1] }, tip: { es: o[2], en: o[3] } }; });

  /* ---- Promociones de ejemplo (pago registrado por el Ayuntamiento): se ven resaltadas en el mapa ---- */
  var promos = {
    panaderia: { themes: ['navidad', 'ano'], plan: 'mapa' }, cerveceria: { themes: ['patrias', 'muertos'], plan: 'tema' },
    rancho: { themes: ['muertos', 'navidad'], plan: 'tema' }, hotel: { themes: ['ano', 'navidad'], plan: 'mapa' }
  };
  places.forEach(function (p) { var r = promos[p.id]; if (r) p.promo = { on: true, until: '2027-12-31', plan: r.plan, themes: r.themes, amount: 0, label: '', demo: true }; });

  var ev = function (id, cat, place, time, price, es, en, desEs, desEn) {
    return { id: id, cat: cat, place: place, time: time, price: price, title: { es: es, en: en }, desc: { es: desEs, en: desEn }, demo: true };
  };

  var oneOffs = [
    [2,  ev('e1', 'cultura', 'parque', '19:00', 0, 'Noche de música en el Parque Hidalgo', 'Music night at Hidalgo Park', 'Música en vivo con artistas locales bajo el kiosco.', 'Live music by local artists at the bandstand.')],
    [4,  ev('e2', 'aventura', 'sendero', '07:00', 250, 'Senderismo al Cerro Cuchumá', 'Cuchumá Mountain hike', 'Ruta guiada de dificultad media, 4 horas. Lleva agua y gorra.', 'Guided medium-difficulty hike, 4 hours. Bring water and a hat.')],
    [6,  ev('e3', 'gastronomia', 'parque', '11:00', 0, 'Feria del Pan de Rancho', 'Ranch Bread Fair', 'Panaderos del pueblo con degustación y concurso.', 'Local bakers with tastings and a contest.')],
    [8,  ev('e4', 'experiencias', 'cabalgata', '17:30', 350, 'Cabalgata al atardecer', 'Sunset horseback ride', 'Paseo de dos horas con guía y bebida de bienvenida.', 'Two-hour ride with guide and welcome drink.')],
    [10, ev('e5', 'medico', 'centromed', '09:00', 0, 'Brigada de salud para visitantes', 'Visitor health day', 'Chequeo gratuito y orientación sobre paquetes de turismo médico.', 'Free check-ups and guidance on medical tourism packages.')],
    [13, ev('e6', 'gastronomia', 'cerveceria', '18:00', 200, 'Cata de cerveza artesanal', 'Craft beer tasting', 'Cinco estilos regionales con maridaje de quesos.', 'Five regional styles paired with cheeses.')],
    [15, ev('e7', 'experiencias', 'alberca', '11:00', 180, 'Día de alberca y rancho en familia', 'Family pool & ranch day', 'Acceso a albercas, comida y actividades para niños.', 'Pool access, lunch and kids activities.')],
    [19, ev('e8', 'cultura', 'parque', '20:00', 0, 'Cine bajo las estrellas', 'Cinema under the stars', 'Proyección al aire libre. Trae tu silla.', 'Open-air screening. Bring your chair.')],
    [23, ev('e9', 'comercio', 'mercado', '10:00', 0, 'Tianguis de emprendedores', 'Entrepreneurs market', 'Más de 40 puestos de productos hechos en Tecate.', 'Over 40 stalls of Tecate-made products.')],
    [27, ev('e10', 'aventura', 'parque', '07:00', 300, 'Carrera 10K Pueblo Mágico', 'Pueblo Mágico 10K run', 'Salida y meta en el Parque Hidalgo.', 'Start and finish at Hidalgo Park.')],
    [31, ev('e11', 'cultura', 'cultura', '17:00', 0, 'Muestra de cultura kumiai', 'Kumeyaay culture showcase', 'Exposición, cantos y artesanías con participación de la comunidad.', 'Exhibit, songs and crafts with community participation.')],
    [38, ev('e12', 'medico', 'clinica', '09:00', 0, 'Jornada dental para visitantes', 'Dental day for visitors', 'Valoración gratuita y paquetes de limpieza.', 'Free evaluation and cleaning packages.')]
  ];

  var events = [];
  oneOffs.forEach(function (o) {
    var e = o[1]; e.date = iso(plus(o[0])); events.push(e);
  });

  // Eventos masivos: org = 'municipal' (Ayuntamiento) o 'privado'; endDate para varios días
  var mass = function (id, off, days, org, kind, place, time, price, att, es, en, desEs, desEn) {
    var e = ev(id, 'eventos', place, time, price, es, en, desEs, desEn);
    e.mass = true; e.org = org; e.kind = kind; e.attendance = att;
    e.date = iso(plus(off)); e.endDate = iso(plus(off + days - 1));
    return e;
  };
  events.push(
    mass('m1', 12, 4, 'municipal', 'feria', 'recinto', '16:00', 0, 15000,
      'Feria del Pan y la Cerveza Tecate', 'Tecate Bread & Beer Fair',
      'Cuatro días de feria organizada por el Ayuntamiento: panaderos, cerveceros artesanales, juegos mecánicos y música.',
      'Four-day fair run by the City: bakers, craft brewers, rides and music.'),
    mass('m2', 20, 2, 'privado', 'concierto', 'recinto', '20:00', 450, 8000,
      'Concierto Noches del Valle', 'Valley Nights Concert',
      'Concierto masivo organizado por productora privada con artistas regionales y nacionales. Boletos en taquilla.',
      'Large concert by a private promoter with regional and national acts. Tickets at the box office.'),
    mass('m3', 28, 1, 'municipal', 'deportivo', 'unidad', '07:00', 0, 3000,
      'Torneo Municipal de Atletismo', 'City Athletics Meet',
      'Competencias para todas las edades organizadas por el Instituto del Deporte municipal.',
      'All-ages competitions organized by the municipal sports institute.'),
    mass('m4', 35, 3, 'privado', 'deportivo', 'unidad', '09:00', 150, 5000,
      'Copa Frontera de Fútbol', 'Frontera Football Cup',
      'Torneo privado binacional de fútbol con equipos de Baja California y California.',
      'Private binational football tournament with teams from Baja California and California.'),
    mass('m5', 45, 2, 'municipal', 'cultural', 'parque', '18:00', 0, 6000,
      'Festival Pueblo Mágico', 'Pueblo Mágico Festival',
      'Festival cultural del Ayuntamiento con danza, música, gastronomía y artesanos de Tecate.',
      'City cultural festival with dance, music, food and Tecate artisans.')
  );
  // Eventos recurrentes (sábados y domingos) para los próximos 60 días
  for (var n = 0; n < 60; n++) {
    var d = plus(n);
    if (d.getDay() === 6) {
      var t = ev('rs' + n, 'comercio', 'mercado', '10:00', 0, 'Tianguis artesanal del sábado', 'Saturday artisan market', 'Artesanías, antojitos y música ambiental.', 'Crafts, street food and background music.');
      t.date = iso(d); events.push(t);
    }
    if (d.getDay() === 0) {
      var s = ev('rd' + n, 'gastronomia', 'panaderia', '08:00', 0, 'Domingo de pan y café', 'Bread & coffee Sunday', 'Pan recién horneado y café de olla en el centro.', 'Fresh-baked bread and spiced coffee downtown.');
      s.date = iso(d); events.push(s);
    }
  }
  events.sort(function (a, b) { return (a.date + a.time) < (b.date + b.time) ? -1 : 1; });

  var routes = [
    { id: 'dia', icon: '☀️', hours: 5, color: '#D1495B', stops: ['modulo', 'parque', 'panaderia', 'mercado', 'cerveceria'],
      name: { es: 'Un día en el centro', en: 'A day downtown' },
      desc: { es: 'Camina el centro: información, parque, pan de rancho, artesanías y cerveza artesanal.', en: 'Walk downtown: info booth, park, ranch bread, crafts and craft beer.' } },
    { id: 'aventura', icon: '⛰️', hours: 8, color: '#2E7D4F', stops: ['sendero', 'cuchuma', 'cabalgata', 'alberca'],
      name: { es: 'Aventura en el Cuchumá', en: 'Cuchumá adventure' },
      desc: { es: 'Senderismo por la mañana, caballos al mediodía y albercas para cerrar el día.', en: 'Morning hike, midday horseback and pools to end the day.' } },
    { id: 'salud', icon: '💙', hours: 16, color: '#1B7F9E', stops: ['centromed', 'clinica', 'hotel', 'rancho'],
      name: { es: 'Turismo médico y descanso', en: 'Medical tourism & rest' },
      desc: { es: 'Consulta, hospedaje cómodo y un día de rancho para recuperarte.', en: 'Appointments, comfortable lodging and a ranch day to recover.' } },
    { id: 'rumorosa', icon: '🏜️', hours: 7, color: '#E08A1E', stops: ['parque', 'rumorosa'],
      name: { es: 'Mirador de La Rumorosa', en: 'La Rumorosa overlook' },
      desc: { es: 'Salida desde el centro hacia el mirador del desierto. Ruta de día completo.', en: 'Leave downtown for the desert overlook. Full-day trip.' } }
  ];

  routes.push({ id: 'fotos', icon: '📸', hours: 3, color: '#E1306C', stops: ['sp2', 'sp1', 'sp4', 'sp5', 'sp3'],
    name: { es: 'Ruta de fotos para Instagram', en: 'Instagram photo route' },
    desc: { es: 'Cinco spots para tu feed, del centro al atardecer frente al cerro. Etiqueta #TecatePuebloMagico.', en: 'Five spots for your feed, from downtown to sunset by the mountain. Tag #TecatePuebloMagico.' } });

  var site = {
    heroVideo: 'https://res.cloudinary.com/do7c0dwvx/video/upload/v1779475717/TECATE_fi1ht1.mp4',   // video de fondo del inicio; sin internet se usa el de la carpeta media
    brandLogo: '',
    govName: { es: 'Ayuntamiento de Tecate', en: 'Tecate City Hall' },
    gov: [ { name: 'Ayuntamiento de Tecate', img: '' }, { name: 'Desarrollo Económico', img: '' }, { name: 'IMACTE', img: '' } ],
    hashtag: '#TecatePuebloMagico',
    contacts: {
      eco: { name: { es: 'Dirección de Desarrollo Económico', en: 'Economic Development Office' }, email: 'desarrollo.economico@ejemplo.gob.mx', phone: '', web: '', address: '', demo: true },
      imacte: { name: { es: 'IMACTE · Instituto Municipal de Arte y Cultura de Tecate', en: 'IMACTE · Municipal Institute of Art and Culture of Tecate' }, email: 'imacte@ejemplo.gob.mx', phone: '', web: '', address: '', demo: true }
    }
  };
  var comments = [
    { id: 'cm1', t: 'p:panaderia', name: 'Visitante (ejemplo)', rating: 5, text: 'El pan de rancho recién horneado es increíble. Llegamos temprano y valió la pena.', date: iso(plus(-6)), demo: true },
    { id: 'cm2', t: 'p:cuchuma', name: 'Excursionista (ejemplo)', rating: 4, text: 'Vista espectacular. Lleven agua y salgan temprano.', date: iso(plus(-12)), demo: true },
    { id: 'cm3', t: 'p:sp3', name: 'Fotógrafa (ejemplo)', rating: 5, text: 'La mejor luz al atardecer. Ideal para fotos en Instagram.', date: iso(plus(-3)), demo: true }
  ];

  /* Temas: se activan solos por fecha (range = 'MM-DD' inicio/fin), por un evento masivo con tema,
     por selección manual o por patrocinio. video = archivo dentro de /media. */
  var themes = [
    { id: 'base', icon: 'landscape', range: null, video: 'hero.mp4', deco: [],
      name: { es: 'Tecate clásico', en: 'Classic Tecate' },
      colors: { primary: '#8a5a3c', dark: '#66412b', accent: '#c9a36b', night: '#2e2a27' },
      hero: { sky: ['#37332f', '#8b6a51', '#e6d1ac'], far: '#9a8774', mid: '#6f5d4e', near: '#51493a', ground: '#2b251f', sun: '#fff2d4' },
      eyebrow: { es: 'Pueblo Mágico en la frontera', en: 'Pueblo Mágico on the border' },
      h1: { es: ['Bienvenido a', 'Tecate'], en: ['Welcome to', 'Tecate'] },
      lead: { es: 'Pan de rancho, cerveza artesanal, montañas y cultura kumiai. Que disfrutes tu visita.', en: 'Ranch bread, craft beer, mountains and Kumeyaay culture. Enjoy your visit.' } },
    { id: 'patrias', icon: 'flag', range: ['09-01', '09-17'], video: 'hero-patrias.mp4', deco: ['picado'],
      picado: ['#0f7a3f', '#ffffff', '#c8102e'],
      name: { es: 'Fiestas Patrias', en: 'Independence Day' },
      colors: { primary: '#0f7a3f', dark: '#0a5a2e', accent: '#c8102e', night: '#0a3d2a' },
      hero: { sky: ['#0a3d2a', '#c8102e', '#fff0d0'], far: '#14532d', mid: '#0f3d24', near: '#0b2a1a', ground: '#071c11', sun: '#fff4d6' },
      eyebrow: { es: 'Fiestas Patrias', en: 'Independence Day' },
      h1: { es: ['¡Viva', 'México!'], en: ['Viva', 'México!'] },
      lead: { es: 'Tecate celebra la Independencia. Disfruta la música, la comida y el ambiente de nuestro pueblo.', en: 'Tecate celebrates Independence. Enjoy the music, the food and the spirit of our town.' } },
    { id: 'muertos', icon: 'local_florist', range: ['10-25', '11-03'], video: 'hero-muertos.mp4', deco: ['picado', 'petals'],
      picado: ['#e8590c', '#8a2be2', '#f06595', '#ffd43b'], petals: ['#ff8c1a', '#ffb347', '#ffd43b'],
      name: { es: 'Día de Muertos', en: 'Day of the Dead' },
      colors: { primary: '#d9480f', dark: '#a53606', accent: '#8a2be2', night: '#1c0b3a' },
      hero: { sky: ['#1c0b3a', '#8a2be2', '#ffa24b'], far: '#5b2a86', mid: '#3b1a5a', near: '#200f34', ground: '#120820', sun: '#ffd8a0' },
      eyebrow: { es: 'Tradición viva', en: 'Living tradition' },
      h1: { es: ['Día de', 'Muertos'], en: ['Day of the', 'Dead'] },
      lead: { es: 'Ofrendas, flores de cempasúchil y recuerdos. Recorre Tecate y honra la memoria de quienes nos acompañan.', en: 'Offerings, marigolds and memories. Walk through Tecate and honor those who walk with us.' } },
    { id: 'navidad', icon: 'ac_unit', range: ['12-08', '12-26'], video: 'hero-navidad.mp4', deco: ['snow', 'lights'],
      name: { es: 'Navidad', en: 'Christmas' },
      colors: { primary: '#c0392b', dark: '#962d22', accent: '#2e7d32', night: '#0b1d3a' },
      hero: { sky: ['#0b1d3a', '#2a5ca8', '#cfe6fa'], far: '#c8def4', mid: '#a0bcda', near: '#1f4a3a', ground: '#ebf4fc', sun: '#fffbe6' },
      eyebrow: { es: 'Temporada navideña', en: 'Holiday season' },
      h1: { es: ['Feliz', 'Navidad'], en: ['Merry', 'Christmas'] },
      lead: { es: 'Posadas, luces y pan de rancho calientito. Te damos la bienvenida a Tecate.', en: 'Posadas, lights and warm ranch bread. Welcome to Tecate.' } },
    { id: 'ano', icon: 'celebration', range: ['12-27', '01-02'], video: 'hero-ano.mp4', deco: ['confetti', 'fireworks'],
      name: { es: 'Año Nuevo', en: 'New Year' },
      colors: { primary: '#7a3fb5', dark: '#5b2d8a', accent: '#e0a030', night: '#05051a' },
      hero: { sky: ['#05051a', '#2b1a6b', '#7a3fb5'], far: '#1a1a40', mid: '#0d0d2a', near: '#060612', ground: '#04040c', sun: '#ffdc78' },
      eyebrow: { es: 'Nuevo comienzo', en: 'A new beginning' },
      h1: { es: ['Feliz', 'Año Nuevo'], en: ['Happy', 'New Year'] },
      lead: { es: 'Que este año te traiga aventuras, sabores y buenos encuentros en Tecate.', en: 'May this year bring you adventures, flavors and good company in Tecate.' } }
  ];

  return { center: center, cats: cats, themes: themes, eventKinds: eventKinds, site: site, comments: comments, tiers: tiers, places: places, events: events, routes: routes, today: iso(today) };
})();

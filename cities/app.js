(() => {
  'use strict';
  const DEMO = false;
  const editions = window.CityEditions || {};
  const catalogs = {
    ...editions,
    ...(window.CITY_PLAYER_CATALOG ? { chicago: window.CITY_PLAYER_CATALOG } : {}),
  };
  const cityForPack = (id) => Object.values(catalogs).find((c) => c.packs.some((p) => p.id === id));
  const cityById = (id) => (Object.hasOwn(catalogs, id) ? catalogs[id] : null);
  // The public store loads one city's pack details and map when they are needed.
  const details = window.CityDetails || { ready: () => true, load: async () => {} };
  // One key for a set of cities. The server makes the same key, so keep the two alike.
  const firstCities = ['krakow', 'vienna', 'chicago', 'new-york'];
  const inOrder = (ids) => ids.length < 3 && ids.every((id) => firstCities.includes(id))
    ? firstCities.filter((id) => ids.includes(id)) : [...ids].sort();
  const setOf = (id) => {
    if (!id || cityById(id)) return id ? [id] : [];
    return id.includes('_') ? id.split('_') : id.split(/-(?=krakow|vienna|chicago|new-york)/);
  };
  const cityPath = () => '/cities/' + C.id + '/' + (trip ? '?trip=' + trip : '');
  const playPath = () => '/cities/play/' + C.id + '/';
  let captureController = null;
  const top = document.querySelector('#top'),
    screen = document.querySelector('#screen'),
    foot = document.querySelector('#foot');
  const esc = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x],
    );
  const safe = (v) => {
    try {
      const u = new URL(v, location.href);
      return (
        DEMO
          ? /^data:image\/(png|jpeg);base64,/.test(v)
          : SideQuestStore.ownImage(u) && ['http:', 'https:'].includes(u.protocol)
      )
        ? esc(v)
        : '';
    } catch {
      return '';
    }
  };
  const icons = {
    lock: '<rect x="5" y="10" width="14" height="12" rx="3"/><path d="M8 10V6a4 4 0 0 1 8 0v4M12 15v3"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
    key: '<circle cx="8" cy="8" r="5"/><path d="m12 12 9 9m-5-5 3-3m0 6 3-3"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    pin: '<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    camera:
      '<path d="M4 7h4l2-3h4l2 3h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="14" r="4"/>',
    book: '<path d="M3 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-4H3Zm18 0h-6a3 3 0 0 0-3 3v14a4 4 0 0 1 4-4h5Z"/>',
    map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Zm6-3v15m6-12v15"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    arrow: '<path d="M19 12H5m6 6-6-6 6-6"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    spark: '<path d="m12 2 2.5 7.5 7.5 2.5-7.5 2.5-2.5 7.5-2.5-7.5L2 12l7.5-2.5Z"/>',
  };
  const icon = (n) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (icons[n] || icons.spark) +
    '</svg>';
  const asset = (p) => safe(p);
  const img = (path, alt = '', cls = '') =>
    path && safe(path)
      ? '<img class="' + cls + '" src="' + asset(path) + '" alt="' + esc(alt) + '">'
      : '<div class="thumb" aria-hidden="true">' + icon('map') + '</div>';
  const urlParams = new URLSearchParams(DEMO ? '' : location.search);
  // Only an explicit, supported city landing can select a presentation. The choice
  // never sets a price, entitlement, family plan, ad consent, or saved preference.
  const journey = window.SideQuestJourneys;
  const trip = !DEMO && SideQuestStore.landing.test(location.pathname)
    && cityById(SideQuestStore.city())
    && !location.hash && !['order','orderId','cancelled','city'].some(k => urlParams.has(k))
    ? journey?.select(urlParams) : '';
  const initialLocator = /^#claim=([0-9a-f]{64})$/.exec(location.hash)?.[1] || '';
  // An ad page has already shown the city, so its button opens the prices directly.
  const openPlans = !DEMO && urlParams.get('plans') === '1';
  // Which look of an ad page a visitor saw, photo or app art. It labels the page, not the person.
  const isLook = (value) => /^(photo|art)\.(couples|families|unhurried|friends|photo)$/.test(value);
  let adLook = DEMO ? '' : urlParams.get('look') || '';
  try {
    if (isLook(adLook)) localStorage.setItem('sq-ad-look', adLook);
    else adLook = localStorage.getItem('sq-ad-look') || '';
  } catch {}
  const requestedCity = DEMO ? 'chicago' : urlParams.get('city') || SideQuestStore.city();
  let C = cityById(requestedCity) || editions.krakow || catalogs.chicago;
  const landingCity = C.id;
  const requestedSet = setOf(requestedCity);
  if (requestedSet.length > 1 && requestedSet.every(cityById)) {
    C = cityById(requestedSet[0]);
    try {
      const previous = localStorage.getItem('sq-bundle-start');
      if (requestedSet.includes(previous)) C = cityById(previous);
    } catch {}
  }
  const attrKeys = [
    'gclid',
    'gbraid',
    'wbraid',
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_content',
    'utm_term',
  ];
  let attribution = Object.fromEntries(
    attrKeys
      .map((k) => [k, urlParams.get(k)])
      .filter(([, v]) => typeof v === 'string' && v.length <= 512 && v.length > 0),
  );
  // No click identifier is sent until the customer explicitly opts in. Remove from the address bar to avoid leaking it through shared links.
  if (!DEMO && location.search) {
    const u = new URL(location.href);
    for (const key of [...u.searchParams.keys()])
      if (!['order', 'orderId', 'cancelled', 'city'].includes(key)) u.searchParams.delete(key);
    if (trip) u.searchParams.set('trip', trip);
    history.replaceState(null, '', u.pathname + u.search);
  }
  function checkoutRetry(reset = false) {
    let key;
    try {
      if (!reset) key = localStorage.getItem('sq-city-checkout');
    } catch {}
    if (/^[a-f0-9]{64}$/.test(key)) return key;
    key = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join(
      '',
    );
    try {
      localStorage.setItem('sq-city-checkout', key);
    } catch {}
    return key;
  }
  let state = {
    marketing: false,
    view: 'loading',
    user: null,
    locator: initialLocator,
    purchase: requestedSet.length > 1 ? requestedCity : C.id,
    personal: null,
    drafts: [],
    offers: [],
    plans: null,
    oneReceipt: false,
    families: [],
    tier: 'STANDARD_SINGLE',
    retry: checkoutRetry(),
    email: '',
    orderId: urlParams.get('order') || urlParams.get('orderId') || '',
    packs: new Map(),
    cities: [],
    picked: [],
    openCity: null,
    packId: null,
    questId: null,
    photo: null,
    consent: false,
    busy: false,
    reflection: '',
    error: '',
  };
  let poll = null,
    version = 0,
    expiry;
  function detachCapture() {
    const old = captureController;
    captureController = null;
    return old?.destroy();
  }
  const timedOut = () => {
    detachCapture();
    CityMemories.setOwner(null);
    state.drafts = [];
    clearTimeout(expiry);
    state.packs.clear();
    state.cities = [];
    state.user = null;
    state.photo = null;
    state.reflection = '';
    state.email = '';
    state.consent = state.marketing = false;
    attribution = {};
    state.families = [];
    state.personal = null;
    emailView();
  };
  function watchExpiry() {
    clearTimeout(expiry);
    if (DEMO || !state.user) return;
    const remaining = Number(state.user.expires) - Date.now();
    if (!Number.isFinite(remaining) || remaining <= 0) return timedOut();
    expiry = setTimeout(watchExpiry, Math.min(86400000, remaining));
  }
  function pathTo(path) {
    if (!DEMO) history.replaceState(null, '', path);
  }
  function preload(src) {
    if (!src) return;
    const image = new Image();
    image.src = src;
    return image
      .decode()
      .then(() => image)
      .catch(() => null);
  }

  const formatPrice = (c) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: C.currency.toUpperCase() }).format(c / 100);
  const btn = (label, action, cls = 'primary', more = '') =>
    '<button type="button" class="' +
    cls +
    '" data-action="' +
    action +
    '" ' +
    more +
    '>' +
    label +
    '</button>';
  const back = (action, label = 'Back') => btn(icon('arrow') + ' ' + esc(label), action, 'quiet back');
  const lockline = () =>
    '<div class="trust">' +
    icon('lock') +
    '<span>Your City Edition belongs to your verified email. A shared link does not unlock it.</span></div>';
  const card = (inner) => '<section class="card form-card">' + inner + '</section>';
  const disc = (n) => '<div class="icon-disc">' + icon(n) + '</div>';
  const issue = () => '<div class="issue" id="form-error" role="alert">' + esc(state.error) + '</div>';
  const tabs = (selected) =>
    '<nav class="tabs" aria-label="City Edition navigation">' +
    [
      ['library', 'Explore', 'map'],
      ['journal', 'Journal', 'book'],
      ['account', 'Account', 'user'],
    ]
      .map(([a, l, i]) =>
        btn(
          icon(i) + '<span>' + l + '</span>',
          a,
          selected === a ? 'active' : '',
          'aria-current="' + (selected === a ? 'page' : 'false') + '"',
        ),
      )
      .join('') +
    '</nav>';
  const publicPack = (p) =>
    '<article class="pack-tile">' +
    img(expanded() && p.preview ? p.preview[0].heroUrl : p.coverUrl) +
    '<div class="label"><div class="eyebrow">' +
    (p.scope === 'citywide' ? 'Citywide' : 'Local') +
    '</div><h3>' +
    esc(p.heroTitle) +
    '</h3><span class="meta">10 quests</span></div></article>';
  function layout(view, html, readyImages = []) {
    detachCapture();
    version++;
    clearTimeout(poll);
    poll = null;
    state.view = view;
    screen.dataset.view = view;
    const signedIn = String(Boolean(state.user)) + ':' + state.oneReceipt;
    if (top.dataset.signedIn !== signedIn) {
      top.dataset.signedIn = signedIn;
      top.innerHTML =
        '<button type="button" class="brand" data-action="' +
        (state.user ? 'library' : 'landing') +
        '" aria-label="SideQuest home"><img src="/cities/assets/logo.png" alt="SideQuest"><span class="tag">City<br>Editions</span></button>' +
        (state.user
          ? btn(icon('user') + ' Account', 'account', 'quiet')
          : state.oneReceipt ? '' : btn('My library', 'recover', 'quiet'));
    }
    // Transfer the already decoded elements in one DOM operation. A second
    // request for private, no-store artwork could otherwise show a blank frame.
    const template = document.createElement('template');
    template.innerHTML = html;
    for (const node of template.content.querySelectorAll('img')) {
      const src = node.getAttribute('src');
      const i = readyImages.findIndex((image) => image && image.getAttribute('src') === src);
      if (i < 0) continue;
      const [image] = readyImages.splice(i, 1);
      image.className = node.className;
      image.alt = node.alt;
      node.replaceWith(image);
    }
    screen.replaceChildren(template.content);
    if (!foot.firstChild)
      foot.innerHTML =
        '<div class="footer"><a href="https://tinysidequest.com/support/" target="_blank" rel="noopener noreferrer">Support</a><a href="https://tinysidequest.com/privacy/" target="_blank" rel="noopener noreferrer">Privacy</a><a href="https://tinysidequest.com/terms/" target="_blank" rel="noopener noreferrer">Terms</a></div>';
    window.scrollTo(0, 0);
    screen.focus({ preventScroll: true });
  }
  function toast(msg) {
    let el = document.querySelector('#toast');
    el.textContent = msg;
    el.style.display = 'block';
    setTimeout(() => {
      el.style.display = 'none';
    }, 2600);
  }
  function setError(msg) {
    state.error = msg;
    let el = document.querySelector('#form-error');
    if (el) el.textContent = msg;
    else toast(msg);
  }
  function busy(on) {
    state.busy = on;
    document.querySelectorAll('button[type=submit],#photo,#photo-selfie').forEach((b) => {
      b.disabled = on;
    });
  }
  // BEGIN HTTP TRANSPORT
  async function network(method, path, body) {
    const response = await SideQuestStore.fetch(path, {
      method,
      headers: {
        ...(method === 'POST' ? { 'content-type': 'application/json', 'x-city-request': '1' } : {}),
        ...(state.user ? { 'x-city-account': state.user.id } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const e = new Error(
        response.status === 401
          ? path === '/auth/verify'
            ? 'Invalid or expired code.'
            : 'Sign in to continue.'
          : response.status === 404
            ? 'That purchase isn’t available for this account.'
            : typeof data.message === 'string'
              ? data.message
              : typeof data.error === 'string'
                ? data.error
                : 'Something went wrong. Please try again.',
      );
      e.status = response.status;
      throw e;
    }
    return data;
  }
  const api = network;
  // END HTTP TRANSPORT
  function scopeFor(city) {
    try {
      return localStorage.getItem('area:' + city.id) === 'local' ? 'local' : 'citywide';
    } catch {
      return 'citywide';
    }
  }
  const owns = (id) => state.cities.some((c) => c.cityId === id);
  const scopeName = (p) => (p.scope === 'citywide' ? 'Citywide' : 'Local');
  const packMeta = (id) => cityForPack(id)?.packs.find((p) => p.id === id);
  const packName = (p) => packMeta(p.id)?.heroTitle || p.heroTitle || p.title;
  const editionCount = (c) => c.packs.reduce((n, p) => n + (p.count || 10), 0);
  const selectedCities = () => {
    if (!state.plans) return state.offers.find((o) => o.cityId === state.purchase)?.cityIds || [C.id];
    const ids = setOf(state.purchase);
    return ids.length && ids.every(cityById) ? ids : [C.id];
  };
  const currentTitle = () =>
    selectedCities()
      .map((id) => cityById(id).title)
      .join(' + ');
  const editionName = (name, plural = false) =>
    name + (name.endsWith(' City') ? '' : ' City') + (plural ? ' Editions' : ' Edition');
  const expanded = () => Boolean(state.plans) || state.offers.some((o) => o.expanded);
  // The public store sells every published city, too many sets to list. It sends its
  // plans, the choice is priced here, and the server works out the price again.
  function planOffer(plan, cityIds) {
    const ids = inOrder(cityIds);
    return { ...plan, cityIds: ids, cityId: ids.join(ids.length < 3 && ids.every((id) => firstCities.includes(id)) ? '-' : '_'),
      cityName: ids.map((id) => cityById(id).title).join(' + '), currency: 'USD', expanded: true };
  }
  const plan = (tier) => state.plans.find((p) => p.tier === tier);
  const availableCities = () => state.plans
    ? Object.values(catalogs).sort((a, b) => a.title.localeCompare(b.title, 'en'))
    : Object.values(expanded() ? catalogs : editions).filter((c) => baseOffer(c.id));
  const libraryTitle = () => state.cities.map((c) => c.cityName).join(' + ') || C.title;
  const areaText = (c, p) => CityCoverage.areas(c.id, p.scope).map(esc).join(' · ');
  const baseOffer = (id) => state.plans
    ? cityById(id) && planOffer(plan('STANDARD_SINGLE'), [id])
    : state.offers.find((o) => (o.cityId || 'chicago') === id && o.tier === 'STANDARD_SINGLE');
  const isBundle = (o) => (o.cities ?? o.cityIds?.length) > 1;
  const isCustom = (o) => o.tier.startsWith('CUSTOM_');
  const choiceKey = (o) => (isBundle(o) ? o.cityId : o.tier);
  function options() {
    if (state.plans) return owns(C.id) ? [] : state.plans.map((p) => planOffer(p, [C.id]));
    return state.offers.filter(
      (o) =>
        ((o.cityId || 'chicago') === C.id || (isBundle(o) && o.cityIds.includes(C.id))) &&
        !(o.cityIds || [C.id]).some(owns),
    );
  }
  function areaPanel(p) {
    return (
      CityCoverage.render(C.id, p.scope) +
      '<div class="area-info"><h2>' +
      esc(p.heroTitle) +
      '</h2><p class="where">' +
      areaText(C, p) +
      '</p>' +
      '<p class="metrics">' +
      icon('clock') +
      esc(p.duration) +
      ' per quest</p>' +
      '<p class="metrics">' +
      icon('map') +
      p.plan +
      (p.travel ? ' · ' + p.travel : '') +
      '</p></div>'
    );
  }
  function activity(p) {
    return (
      '<div class="example"><figure>' +
      img(p.sampleUrl || p.coverUrl) +
      '<figcaption>' +
      esc(p.title) +
      '</figcaption>' +
      img('/cities/assets/logo.png', '', 'photo-mark') +
      '</figure><div><span class="eyebrow">' +
      scopeName(p) +
      ' quest</span><p>' +
      esc(p.activity) +
      '</p></div></div>'
    );
  }
  function compare(group, renderer) {
    return (
      '<div class="compare ' +
      group +
      '">' +
      C.packs
        .map(
          (p) =>
            '<div data-scope-panel="' +
            p.scope +
            '" aria-hidden="' +
            (p.scope !== scopeFor(C)) +
            '">' +
            renderer(p) +
            '</div>',
        )
        .join('') +
      '</div>'
    );
  }
  function switchScope(scope) {
    if (!C.packs.some((p) => p.scope === scope)) return;
    try {
      localStorage.setItem('area:' + C.id, scope);
    } catch {}
    screen
      .querySelectorAll('[data-scope-panel]')
      .forEach((el) => el.setAttribute('aria-hidden', el.dataset.scopePanel !== scope));
    screen
      .querySelectorAll('[data-action=scope]')
      .forEach((el) => el.setAttribute('aria-pressed', el.dataset.scope === scope));
  }
  function packImages(next) {
    return Promise.all(
      next.id === 'chicago'
        ? [
            '/cities/assets/chicago.jpg',
            ...next.packs.flatMap((p) => p.preview.map((q) => q.heroUrl)),
            ...next.packs.map((p) => p.preview[0].heroUrl),
          ].map(preload)
        : next.packs.flatMap((p) => [preload(p.coverUrl), preload(p.sampleUrl || p.coverUrl), preload('/cities/assets/logo.png')]),
    );
  }
  async function changeCity(id) {
    const next = availableCities().find((c) => c.id === id),
      ticket = ++version;
    if (!next) return;
    await details.load(id);
    if (ticket !== version) return;
    const media = trip && !owns(id) ? [await preload(journey.picture(trip))] : await packImages(next);
    if (ticket !== version) return;
    C = next;
    state.tier = 'STANDARD_SINGLE';
    landing(media);
    document.querySelector('#city-picker')?.focus({ preventScroll: true });
  }
  const offline = () => layout(
    'error',
    card('<h1>Can’t connect right now.</h1><p>Check your connection, then reload this page.</p>'),
  );
  // City names match however they are typed: without accents or commas, by state, country or nickname.
  const fold = (value) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const searchText = (c) => fold([c.title, c.country, c.id === 'new-york' ? 'NYC Manhattan' : '', guide?.get(c.id).words].filter(Boolean).join(' '));
  const cityResults = () => availableCities().map(c => btn(esc(c.title) + (c.id === C.id ? icon('check') : ''),
    'city', 'result', 'data-city="' + c.id + '"')).join('') + '<p role="status" hidden>No cities found</p>';
  const searchField = '<label class="field"><input type="search" placeholder="Search cities" aria-label="Search cities" autocomplete="off" enterkeyhint="search"></label>';
  function filterCities(box, query) {
    for (const el of box.querySelectorAll('[data-city]'))
      el.hidden = !searchText(cityById(el.dataset.city)).includes(query);
    const none = box.querySelector('[role=status]');
    if (none) none.hidden = !!box.querySelector('[data-city]:not([hidden])');
  }

  // Choosing from every published city. Search stays on top. Under it come the popular cities
  // with their art, then regions, and states or countries where a region holds many cities.
  // The same finder opens a city (/cities/ and "Change city") or picks two or five to buy.
  const guide = window.CityGuide;
  const MANY = 12;
  const finder = { region: '', place: '', query: '', shown: 20 };
  const finderBox = () => screen.querySelector('.city-finder');
  const picking = () => state.view === 'selection';
  const plural = (n) => n + (n === 1 ? ' city' : ' cities');
  const whereabouts = (c) => { // "Athens, Georgia" already names its state.
    const { state: s, country } = guide.get(c.id);
    return s && !c.title.endsWith(', ' + s) ? s + ', ' + country : country;
  };
  const picture = (src, cls = '') => '<img class="' + cls + '" src="' + asset(src) + '" alt="" loading="lazy" decoding="async">';
  const art = (id, cls = '') => picture(guide.get(id).art, (cls + (guide.get(id).tall ? ' tall' : '')).trim());
  const mark = '<span class="mark">' + icon('check') + '</span>';
  // The app's Discover card: gold frame, the city's own art, its name in white at the bottom right.
  function cityCard(c, { poster = false, name = c.title, note = '', action = picking() ? 'pick-city' : 'city' } = {}) {
    const yours = action === 'city' && owns(c.id);
    return btn((poster ? picture(guide.poster(c.id)) : art(c.id)) + '<span class="name">' + esc(name) +
      (note ? '<small>' + esc(note) + '</small>' : '') + '</span>' + mark, action,
      'city-card' + (poster ? ' poster' : '') + (yours ? ' yours' : ''),
      'data-city="' + c.id + '" aria-label="' + esc(c.title + ', ' + whereabouts(c) + (yours ? ', in your library' : '') + (note ? ', ' + note : '')) + '"' +
      (action === 'pick-city' ? ' aria-pressed="' + state.picked.includes(c.id) + '"' : ''));
  }
  const cityCards = (cities, options) => '<div class="city-cards">' + cities.map((c) => cityCard(c, options?.(c))).join('') + '</div>';
  function findCities(cities, text) {
    const query = fold(text), typed = query.split(' ');
    const rank = (c) => {
      const title = fold(c.title), words = title.split(' '), g = guide.get(c.id);
      const all = [...words, ...fold([g.words, g.state, g.country].join(' ')).split(' ')];
      if (title === query || fold(c.title.split(',')[0]) === query) return 0;
      if (title.startsWith(query)) return 1;
      if (words.some((w) => w.startsWith(query))) return 2;
      if (fold(g.place).startsWith(query)) return 3;
      if (typed.every((t) => all.some((w) => w.startsWith(t)))) return 4;
      return query.length > 2 && title.includes(query) ? 5 : 9;
    };
    return cities.map((c) => [rank(c), c]).filter(([r]) => r < 9).sort((a, b) => a[0] - b[0]).map(([, c]) => c);
  }
  function resultRow(c) {
    const on = picking() ? state.picked.includes(c.id) : owns(c.id);
    return btn(art(c.id, 'mini') + '<span>' + esc(c.title) + '<small>' + esc(whereabouts(c)) + '</small></span>' + mark,
      picking() ? 'pick-city' : 'city', 'result' + (on && !picking() ? ' yours' : ''), 'data-city="' + c.id + '"' + (picking() ? ' aria-pressed="' + on + '"' : ''));
  }
  function drawFinder(focus = false) {
    const box = finderBox(), body = box.querySelector('.finder-body'), status = box.querySelector('.finder-status');
    const cities = availableCities().filter((c) => !picking() || !owns(c.id));
    const inRegion = (name) => cities.filter((c) => guide.get(c.id).region === name);
    const head = (title, n) => '<div class="finder-head">' + back('finder-back') + '<h2 tabindex="-1">' + esc(title) + '</h2><span>' + plural(n) + '</span></div>';
    status.textContent = '';
    if (fold(finder.query)) {
      const found = findCities(cities, finder.query);
      status.textContent = found.length ? plural(found.length) : 'No cities found';
      body.innerHTML = '<div class="city-results">' + found.slice(0, finder.shown).map(resultRow).join('') +
        (found.length > finder.shown ? btn('Show more', 'more-results', 'secondary') : '') + '</div>';
      return;
    }
    if (finder.region) {
      const region = inRegion(finder.region);
      const places = Map.groupBy ? Map.groupBy(region, (c) => guide.get(c.id).place)
        : region.reduce((m, c) => m.set(guide.get(c.id).place, [...(m.get(guide.get(c.id).place) || []), c]), new Map());
      if (finder.place) {
        // "Athens, GA" is just "Athens" under Georgia. Its spoken name stays whole.
        const here = places.get(finder.place) || [], short = (c) => ({ name: guide.get(c.id).state ? c.title.replace(/, .+$/, '') : c.title });
        body.innerHTML = head(finder.place, here.length) + cityCards(here, short);
      } else if (region.length > MANY) {
        body.innerHTML = head(finder.region, region.length) + '<div class="places">' + [...places].sort(([a], [b]) => a.localeCompare(b, 'en')).map(([place, here]) => {
          const only = here.length === 1 ? here[0] : null, chosen = only && picking();
          return btn('<span><strong>' + esc(place) + '</strong><small>' + esc(only ? only.title : plural(here.length)) + '</small></span>' + (only ? mark : ''),
            only ? (picking() ? 'pick-city' : 'city') : 'finder-place', 'place' + (only && !picking() && owns(only.id) ? ' yours' : ''),
            (only ? 'data-city="' + only.id + '"' : 'data-place="' + esc(place) + '"') + (chosen ? ' aria-pressed="' + state.picked.includes(only.id) + '"' : ''));
        }).join('') + '</div>';
      } else body.innerHTML = head(finder.region, region.length) + cityCards(region);
    } else {
      const mine = picking() ? [] : cities.filter((c) => owns(c.id));
      const popular = guide.popular.map(cityById).filter((c) => cities.includes(c) && !mine.includes(c));
      const row = (title, list, options) => list.length ? '<h2>' + title + '</h2><div class="poster-row">' + list.map((c) => cityCard(c, options)).join('') + '</div>' : '';
      body.innerHTML = (mine.length ? '<h2>Your cities</h2>' + cityCards(mine) : '') + row('Popular cities', popular, { poster: true }) +
        '<h2>All cities</h2><div class="regions">' + guide.regions.map((name) => [name, inRegion(name)]).filter(([, list]) => list.length)
        .sort((a, b) => b[1].length - a[1].length).map(([name, list]) => btn(
          art(guide.popular.find((id) => list.some((c) => c.id === id)) || list[0].id, 'mini') + '<span><strong>' + esc(name) + '</strong><small>' + plural(list.length) + '</small></span>' + icon('arrow'),
          'finder-region', 'region', 'data-region="' + esc(name) + '"')).join('') + '</div>';
    }
    if (!focus) return;
    // Moving between levels starts at the top of the new one, for eyes and for screen readers.
    const dialog = box.closest('dialog'), pinned = screen.querySelector('.picked')?.offsetHeight || 0;
    if (dialog) dialog.scrollTop = 0;
    else if (box.getBoundingClientRect().top < pinned) window.scrollBy(0, box.getBoundingClientRect().top - pinned);
    (body.querySelector('h2[tabindex]') || box.querySelector('input')).focus({ preventScroll: true });
  }
  function finderHTML() {
    Object.assign(finder, { region: '', place: '', query: '', shown: 20 });
    return '<div class="city-finder"><div class="finder-search">' + searchField + '</div><p class="finder-status" role="status"></p><div class="finder-body"></div></div>';
  }
  function allCities() {
    layout('cities', (state.user ? back('library', 'My City Editions') : '') + '<div class="edition-page all-cities"><span class="eyebrow">City Editions</span>' +
      '<h1>Choose a city</h1><p>' + availableCities().length + ' cities · Play in your browser · From ' +
      formatPrice(plan('STANDARD_SINGLE').amountMinor) + '</p>' + finderHTML() + '</div>');
    drawFinder();
  }
  function landing(media = [], showPacks = false) {
    if (!details.ready(C.id)) {
      const ticket = ++version;
      details.load(C.id).then(() => {
        if (ticket === version) landing(media, showPacks);
      }, () => {
        if (ticket === version) offline();
      });
      return;
    }
    state.purchase = C.id;
    pathTo(cityPath());
    document.title = editionName(C.title) + ' | SideQuest';

    const owned = owns(C.id),
      single = baseOffer(C.id);
    const price = single ? formatPrice(single.amountMinor) : '';
    const citySelect = expanded() ? (
      availableCities().length < 2 ? '' :
      btn(icon('pin') + 'Change city', 'find-city', 'city-picker', 'id="city-picker"') +
      '<dialog class="city-search" aria-label="Change city"><div class="dialog-head"><h2' + (state.plans ? ' tabindex="-1" autofocus' : '') + '>Change city</h2>' +
      btn('Cancel', 'close-search', 'quiet') + '</div>' +
      (state.plans ? finderHTML() : searchField.replace('<input ', '<input autofocus ') + cityResults()) + '</dialog>'
    ) :
      '<label class="city-picker">' +
      icon('pin') +
      '<select aria-label="Change city" id="city-picker"><option value="" disabled selected>Change city</option>' +
      availableCities()
        .map(
          (c) =>
            '<option value="' +
            c.id +
            '" ' +
            (c.id === C.id ? 'aria-current="true"' : '') +
            '>' +
            esc(c.title) +
            '</option>',
        )
        .join('') +
      '</select><span aria-hidden="true">⌄</span></label>';
    if (trip && !owned && single && !showPacks) {
      if (!media.length) {
        const ticket = ++version;
        preload(journey.picture(trip)).then(photo => {
          if (ticket === version) landing([photo]);
        });
        return;
      }
      const detail = C.packs.length + ' packs · ' + editionCount(C) + ' quests · Play in your browser';
      layout('trip', journey.render(trip, {
        city: esc(C.title),
        picker: citySelect,
        action: btn('Get ' + esc(C.title) + ' · from ' + price, 'buy'),
        detail,
        info: btn('See both packs', 'trip-packs', 'trip-details'),
      }), media);
      journey.bind(screen);
      return;
    }
    const returnToTrip = showPacks ? back('landing') : '';
    if (C.id === 'chicago') return chicagoLanding(media, returnToTrip + (expanded() ? citySelect : ''));
    const controls = C.packs
      .map(
        (p) =>
          '<button type="button" class="scope-choice" data-action="scope" data-scope="' +
          p.scope +
          '" aria-pressed="' +
          (p.scope === scopeFor(C)) +
          '">' +
          img(p.coverUrl) +
          '<span class="scope-text"><strong>' +
          scopeName(p) +
          '</strong><small>' +
          esc(p.area) +
          '</small></span><span class="scope-mark">' +
          icon('check') +
          '</span></button>',
      )
      .join('');
    const open = owned
      ? btn('Open ' + esc(C.title), 'open-city')
      : single
        ? btn('Get ' + esc(C.title) + ' · ' + price, 'buy')
        : btn('My library', 'recover');
    layout(
      'edition',
      returnToTrip + '<div class="edition-page">' +
        '<div class="edition-heading"><div><span class="eyebrow">' +
        esc(C.country) +
        '</span><h1>' +
        esc(C.title) +
        '</h1></div>' +
        citySelect +
        '</div>' +
        '<p class="edition-total">2 packs · ' +
        editionCount(C) +
        ' quests · ' +
        (owned ? 'In your library' : price ? price + ' once' : '') +
        '</p>' +
        '<div class="offer-grid"><section class="area-card card"><div class="area-title"><h2>Where you’ll play</h2><span>Both included</span></div>' +
        '<div class="scope-choices" role="group" aria-label="Pack coverage">' +
        controls +
        '</div>' +
        compare('maps', areaPanel) +
        '</section>' +
        '<section class="edition-side"><div class="card edition-order"><h2>' +
        (C.packs.every((p) => (p.count || 10) === 10) ? '10 quests in each pack' : C.packs.map((p) => p.count).join(' + ') + ' quests') + '</h2>' +
        (C.id === 'new-york' || C.paid ? '<p>' + esc(C.title) + ' attraction admission and transport are separate.</p>' :
          '<p>No admission fees for these quests. Allow extra time and fare for travel between areas.</p>') +
        '<div class="browser-access">' +
        icon('check') +
        'Play in your browser · No subscription</div><div class="browser-access">' + icon('check') + 'Satisfaction guaranteed</div>' +
        open +
        (!owned && options().some((o) => o.capacity > 1)
          ? '<p class="muted">' +
            (options().some(isBundle)
              ? state.plans
                ? 'Family, two-city and five-city options'
                : expanded()
                ? 'Family and two-city options'
                : 'Family and two-city options at checkout'
              : 'Family option at checkout') +
            '</p>'
          : '') +
        (options().some(isCustom) ? btn('Custom Kraków', 'custom-buy', 'text-button') : '') +
        '</div><div class="card souvenir">' +
        compare('samples', activity) +
        '<div class="keepsake">' +
        icon('camera') +
        '<p>Take a selfie or save a field note in your private Journal. Share or download your Polaroid.</p></div></div></section></div></div>',
      media,
    );
  }

  function chicagoLanding(media, citySelect) {
    pathTo(cityPath());
    layout(
      'landing',
      '<div class="stack">' +
        citySelect +
        '<section class="card hero">' +
        img('/cities/assets/chicago.jpg', 'Illustrated Chicago cityscape', 'hero-art') +
        '<div class="hero-body"><span class="eyebrow">City Edition</span><h1>Chicago</h1><p class="sub">Two packs · 20 quests · One payment</p><div class="summary"><span>No subscription</span><span>No app download</span><span>Satisfaction guaranteed</span></div>' +
        btn(
          owns('chicago')
            ? 'Open Chicago'
            : 'Get Chicago · ' +
                (state.plans || state.offers.length > 1 ? 'from ' : '') +
                formatPrice(baseOffer('chicago').amountMinor),
          'buy',
        ) +
        btn('Already purchased?', 'recover', 'text-button') +
        '</div></section><div class="section-title"><h2>Both packs included</h2></div><div class="pair">' +
        C.packs.map(publicPack).join('') +
        '</div><div class="section-title"><h2>Quest preview</h2></div><div class="teasers">' +
        [C.packs[1].preview[1], C.packs[0].preview[2], C.packs[1].preview[0]]
          .map(
            (q) =>
              '<article class="teaser">' +
              img(q.heroUrl, '') +
              '<div><h3>' +
              esc(q.title) +
              '</h3><p>' +
              esc(q.subtitle) +
              '</p><div class="meta">' +
              esc(q.duration) +
              ' · ' +
              esc(q.cost) +
              '</div></div></article>',
          )
          .join('') +
        '</div><p class="smallprint">Attraction admission and transport are separate. Internet connection required.</p></div>',
      media,
    );
  }
  function emailField(value = '', readonly = false, label = 'Email address') {
    return (
      '<label class="field">' +
      label +
      '<input name="email" type="email" required autocomplete="email" placeholder="you@example.com" value="' +
      esc(value) +
      '" maxlength="254" ' +
      (readonly ? 'readonly' : '') +
      '></label>'
    );
  }
  function emailView() {
    if (state.oneReceipt) return landing();
    pathTo(cityPath());
    state.error = '';
    state.locator = '';
    layout(
      'email',
      back('landing') +
        card(
          disc('mail') +
            '<h1>My City Editions</h1><p>Enter your purchase or invitation email to get a new link and code.</p><form class="stack" id="email-form">' +
            emailField(state.email) +
            issue() +
            '<button class="primary" type="submit">Send access link</button></form>' +
            lockline(),
        ),
    );
  }
  function inboxView(receipt = false) {
    layout(
      'inbox',
      card(
        disc('mail') +
          (receipt ? '<span class="eyebrow">Payment confirmed</span>' : '') +
          '<h1>Check your email</h1><p>' +
          (receipt
            ? 'Open your receipt link or enter the 6-character code sent to ' +
              esc(state.maskedEmail || 'your email') +
              '.'
            : 'If this email has access, open the newest link and enter its code.') +
          '</p><p class="muted">You can use the link on any device. Each code works once for 24 hours.</p>' +
          (receipt && state.locator ? btn('Enter code', 'enter-code') : '') +
          (state.oneReceipt ? '' : btn('Request a new code', 'email', 'text-button')) +
          lockline(),
      ),
    );
  }
  function codeView() {
    state.error = '';
    layout(
      'code',
      card(
        disc('key') +
          '<span class="eyebrow">' +
          esc(editionName(currentTitle(), selectedCities().length > 1)) +
          '</span><h1>Enter your code</h1><p>Use the email address that received this link.</p><form class="stack" id="code-form">' +
          emailField(state.user?.email || state.email, !!state.user) +
          '<label class="field">6-character code<input class="code" name="code" type="text" autocomplete="one-time-code" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="32" required placeholder="••• •••"></label>' +
          issue() +
          '<button class="primary" type="submit">Open ' +
          esc(currentTitle()) +
          '</button></form>' +
          (state.oneReceipt ? '' : btn('Request a new code', 'resend', 'text-button')) +
          (state.user ? btn('Use another email', 'switch', 'text-button') : '') +
          lockline(),
      ),
    );
  }
  function orderSummary(o, compact = false) {
    if (!o) return '';
    const list = (o.cityIds || [C.id]).map((id) => catalogs[id]).filter(Boolean);
    const total = list.reduce((n, c) => n + editionCount(c), 0);
    const extra = list.filter(c => c.paid || ['chicago', 'new-york'].includes(c.id)).map(c => esc(c.title));
    const admission = extra.length > 2
      ? '<small>Attraction admission and transport are separate.</small>'
      : !extra.length && list.some(c => !firstCities.includes(c.id))
      ? '<small>No admission fees. Travel time and fares are extra.</small>'
      : extra.length
      ? '<small>' + extra.join(' + ') + ' attraction admission and transport are separate.</small>'
      : '<small>Citywide · 3 outings by foot and transit<br>Local · 2 walking chapters<br>No admission fees. Travel time and fares are extra.</small>';
    const cities = list
      .map(
        (c) =>
          '<strong>' +
          esc(c.title) +
          '</strong><ul>' +
          c.packs.map((p) => '<li>' + scopeName(p) + ' · ' + esc(p.heroTitle) + '</li>').join('') +
          '</ul>',
      )
      .join('');
    return (
      '<div class="order-lines">' +
      (compact ? '<details><summary>' + esc(o.cityName) + '</summary>' + cities + '</details>' : cities) +
      '<p>' +
      total +
      ' quests · ' +
      (o.capacity === 1 ? '1 account' : '5 accounts') +
      ' · ' +
      formatPrice(o.amountMinor) +
      ' USD</p>' +
      (isCustom(o)
        ? '<small>Submit two synthetic portraits and approve a sample. Check your email when both packs are ready.</small>'
        : '') +
      admission +
      '</div>'
    );
  }
  function chooseOffer(key) {
    const offer = options().find((o) => choiceKey(o) === key);
    if (!offer) return;
    state.tier = key;
    document.querySelector('#order-summary').innerHTML = orderSummary(offer);
    document.querySelector('.city-line h1').textContent = offer.cityName || C.title;
    document.querySelector('.city-line .eyebrow').textContent = isBundle(offer)
      ? 'City Editions'
      : 'City Edition';
    document.querySelector('#checkout-form button[type=submit]').textContent =
      'Continue to Stripe · ' + formatPrice(offer.amountMinor);
  }
  const tierNames = {
    STANDARD_SINGLE: 'One city',
    STANDARD_TWO: 'Two cities',
    STANDARD_FIVE: 'Five cities',
    STANDARD_FAMILY: 'Family',
    FAMILY_FIVE: 'Family, five cities',
  };
  const standardOffers = () => state.plans ? options() : state.offers.filter(o => !isCustom(o) && !o.cityIds.some(owns));
  // Names a saving only when the bundle really costs less than buying each city.
  function saving(o) {
    const cents = state.plans ? o.cities * plan('STANDARD_SINGLE').amountMinor - o.amountMinor : o.cityIds.reduce((n, id) => n + baseOffer(id).amountMinor, 0) - o.amountMinor;
    return cents >= 100 ? ' · Save ' + formatPrice(cents) : '';
  }
  function paywall() {
    const offers = standardOffers();
    state.error = '';
    const choices = Object.entries(tierNames).map(([tier, label]) => {
      const o = offers.find(o => o.tier === tier && o.cityIds.includes(C.id));
      if (!o) return '';
      const n = o.cities ?? o.cityIds.length;
      const detail = o.capacity === 5 ? n + (n === 1 ? ' city' : ' cities') + ' · 5 accounts' :
        '1 account' + saving(o);
      return btn('<span><strong>' + label + '</strong><small>' + detail +
        '</small></span><strong>' + formatPrice(o.amountMinor) + '</strong>' + icon('arrow'),
        'pick-tier', 'plan-row', 'data-tier="' + tier + '"' + (state.readOnly ? ' disabled' : ''));
    }).join('');
    if (!choices) return landing();
    layout('checkout', back('landing') + card(
      '<div class="plan-title"><span class="eyebrow">City Editions</span><h1>One-time payment</h1></div>' +
      (state.readOnly ? '<p role="status">Secure checkout isn’t available.</p>' : '') +
      '<div class="plan-list">' + choices + '</div>' +
      '<p class="smallprint">One account covers a group on one phone. Separate accounts have private Journals.</p>'
    ));
  }

  function pickedOffer(form) {
    const ids = new FormData(form).getAll('selection');
    if (state.plans) return ids.length === plan(state.tier).cities ? planOffer(plan(state.tier), ids) : undefined;
    return standardOffers().find(o => o.tier === state.tier && o.cityIds.length === ids.length &&
      o.cityIds.every(id => ids.includes(id)));
  }
  function updateSelection(form) {
    const o = pickedOffer(form);
    const choices = form.querySelectorAll('[name=selection]');
    const n = Number(form.dataset.count);
    const count = [...choices].filter(el => el.checked).length;
    for (const el of choices) el.disabled = n > 1 && count >= n && !el.checked;
    const submit = form.querySelector('[type=submit]');
    submit.disabled = !o;
    const summary = form.querySelector('#order-summary');
    summary.innerHTML = o ? orderSummary(o, true) :
      '<p class="remaining">' + count + ' of ' + n + ' selected</p>';
  }
  function pickCities(tier, initial = [C.id]) {
    const offers = standardOffers().filter(o => o.tier === tier);
    if (!offers.length) return paywall();
    if (state.readOnly) {
      return layout('selection', back('checkout') + card(
        '<h1>' + tierNames[tier] + '</h1>' + orderSummary(offers[0]) +
        '<p role="status">Secure checkout isn’t available.</p>'
      ));
    }
    state.tier = tier;
    const n = offers[0].cities ?? offers[0].cityIds.length;
    const eyebrow = '<div class="plan-title"><span class="eyebrow">' + tierNames[tier] + ' · ' + formatPrice(offers[0].amountMinor) + '</span><h1 tabindex="-1">';
    if (state.plans) {
      state.picked = initial.filter((id) => cityById(id) && !owns(id)).slice(0, n);
      layout('selection', back('plans') + card(eyebrow + '</h1></div><div class="picked" role="group" aria-label="Selected cities"></div>' + finderHTML() +
        '<form class="stack" id="checkout-form" data-count="' + n + '"><div id="picked-values"></div><div id="order-summary"></div>' + checkoutFields(offers[0]) + '</form>'));
      return drawPicked();
    }
    const cities = availableCities().filter(c => offers.some(o => o.cityIds.includes(c.id)));
    const choices = cities.map(c =>
      '<label class="city-option"><input name="selection" type="' + (n === 1 ? 'radio' : 'checkbox') +
      '" value="' + c.id + '"' + (initial.includes(c.id) ? ' checked' : '') + '><span>' +
      esc(c.title) + '</span></label>').join('');
    layout('selection', back('plans') + card(
      eyebrow + (n === 1 ? 'Choose a city' : 'Choose ' + n + ' cities') +
      '</h1></div><form class="stack" id="checkout-form" data-count="' + n + '">' +
      '<fieldset class="city-list" aria-label="City Editions">' + choices + '</fieldset>' +
      '<div id="order-summary" aria-live="polite"></div>' + checkoutFields(offers[0]) + '</form>'
    ));
    updateSelection(document.querySelector('#checkout-form'));
  }
  // The cities picked so far stay in view while someone looks for the next one. Once the
  // set is complete the finder makes way for the order, and taking one out brings it back.
  function drawPicked(changed = false) {
    const n = plan(state.tier).cities, full = state.picked.length === n;
    const form = screen.querySelector('#checkout-form'), title = screen.querySelector('.plan-title h1');
    title.textContent = full ? (n === 1 ? 'Your city' : 'Your ' + n + ' cities') : n === 1 ? 'Choose a city' : 'Choose ' + n + ' cities';
    // Every place in the set has its own slot, so all the picks show at once on a phone.
    const slot = (c) => c ? '<li data-city="' + c.id + '">' + btn(art(c.id) + (n === 1 ? '<span>' + esc(c.title) + '</span><b>Change</b>' : '<i>' + icon('close') + '</i>'),
      'drop-city', '', 'data-city="' + c.id + '" aria-label="' + (n === 1 ? 'Change ' : 'Remove ') + esc(c.title) + '"') + '</li>' : '<li class="open" aria-hidden="true"></li>';
    screen.querySelector('.picked').innerHTML = (n > 1 ? '<p role="status">' + state.picked.length + ' of ' + n + ' selected</p>' : '') +
      (n === 1 && !full ? '' : '<ul class="' + (n === 1 ? 'one' : '') + '">' + Array.from({ length: n }, (_, i) => slot(cityById(state.picked[i]))).join('') + '</ul>') +
      (n > 1 && state.picked.length ? '<p class="names">' + state.picked.map((id) => esc(cityById(id).title)).join('&nbsp;· ') + '</p>' : '');
    form.querySelector('#picked-values').innerHTML = state.picked.map((id) => '<input type="hidden" name="selection" value="' + id + '">').join('');
    form.querySelector('#order-summary').innerHTML = full ? orderSummary(pickedOffer(form), true) : '';
    form.hidden = !full;
    const opening = finderBox().hidden && !full;
    finderBox().hidden = full;
    if (!full && (opening || !changed)) { finderBox().replaceWith(document.createRange().createContextualFragment(finderHTML())); drawFinder(); }
    for (const el of finderBox().querySelectorAll('[aria-pressed]')) el.setAttribute('aria-pressed', state.picked.includes(el.dataset.city));
    if (changed && (full || opening)) { window.scrollTo(0, 0); title.focus({ preventScroll: true }); }
  }

  function checkoutFields(selected) {
    return emailField(state.user?.email || state.email, !!state.user) +
            '<p class="smallprint">Your link and code arrive by email after payment.</p>' +
            '<details class="preferences"><summary>Optional preferences</summary><label class="check-line"><input type="checkbox" name="consent" ' +
            (state.consent ? 'checked' : '') +
            '><span>Allow Google Ads measurement using the click ID, campaign and purchase amount.</span></label><label class="check-line"><input type="checkbox" name="marketing" ' +
            (state.marketing ? 'checked' : '') +
            '><span>Sign up for email updates about new packs and seasonal offers.</span></label></details>' +
            issue() +
            '<button class="primary" type="submit">Continue to Stripe · ' +
            formatPrice(selected.amountMinor) +
            '</button><p class="smallprint">Satisfaction guaranteed. If it isn’t right, we’ll fix it or find you something you’ll like better. If that doesn’t do it, you get your money back. <a href="https://tinysidequest.com/terms/" target="_blank" rel="noopener">Terms</a></p>';
  }
  function checkout(custom = false) {
    if (expanded() && !custom) return paywall();
    state.error = '';
    const available = options().filter(o => isCustom(o) === custom);
    if (!available.length) return landing();
    const selected = available.find((o) => choiceKey(o) === state.tier) || available[0];
    state.tier = choiceKey(selected);
    const choices = available
      .slice()
      .sort((a, b) => Number(isCustom(a)) - Number(isCustom(b)) || a.capacity - b.capacity)
      .map((o) => {
        const group = isBundle(o);
        return (
          (o.tier === 'CUSTOM_SINGLE'
            ? '<h2 class="custom-heading">Custom Kraków</h2><p class="smallprint">Private photos · Sample approval · Email when ready</p>'
            : '') +
          '<label class="tier"><input type="radio" name="tier" required value="' +
          esc(choiceKey(o)) +
          '" ' +
          (o === selected ? 'checked' : '') +
          '><span><strong>' +
          (group
            ? esc(o.cityName)
            : (isCustom(o) ? 'Custom ' : '') +
              (o.capacity === 1 ? 'Solo' : 'Family') +
              (C.id !== 'chicago' ? ' · ' + esc(C.title) : '')) +
          '</strong><small>' +
          (group
            ? o.cityIds.length + ' cities · 1 account' + saving(o)
            : o.capacity === 1
              ? expanded() && !isCustom(o)
                ? '1 city · 1 account'
                : '1 account · Any device'
              : '5 accounts including you') +
          '</small></span><strong>' +
          formatPrice(o.amountMinor) +
          '</strong></label>'
        );
      })
      .join('');
    layout(
      'checkout',
      back('landing') +
        card(
          '<div class="city-line">' +
            img(C.id === 'chicago' ? '/cities/assets/chicago.jpg' : C.packs[0].coverUrl) +
            '<div><span class="eyebrow">' +
            (isBundle(selected) ? 'City Editions' : 'City Edition') +
            '</span><h1>' +
            esc(selected.cityName || C.title) +
            '</h1></div></div>' +
            '<form class="stack" id="checkout-form"><fieldset><legend>One-time payment</legend>' +
            choices +
            '</fieldset><p class="smallprint">One account covers a group on one phone. Separate accounts have private Journals.</p>' +
            '<div id="order-summary" aria-live="polite">' +
            orderSummary(selected) +
            '</div>' +
            checkoutFields(selected) + '</form>',
        ),
    );
  }

  function pending() {
    layout(
      'pending',
      '<section class="card pending">' +
        disc('clock') +
        '<span class="eyebrow">Payment confirmation</span><h1>Checking your purchase.</h1><p>Once payment is confirmed, your link and code will arrive by email. You can close this page.</p>' +
        btn('Check again', 'checkorder') +
        btn('My library', 'library', 'text-button') +
        '</section>',
    );
    if (!DEMO) poll = setTimeout(() => checkOrder(), 3000);
  }
  function paidView() {
    if (!owns(C.id)) C = catalogs[state.cities[0]?.cityId] || C;
    pathTo(playPath());
    const purchased = selectedCities().every(owns) ? selectedCities().map(cityById) : [C];
    const count = purchased.reduce((n, c) => n + editionCount(c), 0);
    layout(
      'paid',
      '<div class="stack"><section class="card reward-card">' +
        disc('check') +
        '<span class="eyebrow">Access confirmed</span><h1>' +
        (purchased.length === 1 ? esc(editionName(purchased[0].title)) :
          purchased.length > 2 && state.plans ? purchased.length + ' City Editions' :
          purchased.map((c) => esc(c.title)).join(' + ')) +
        '</h1><p>' +
        count +
        ' quests · ' +
        purchased.length * 2 +
        ' packs unlocked</p>' +
        (purchased.length > 2 && state.plans ? cityCards(purchased, () => ({ action: 'my-city' })) : purchased
          .map(
            (c) =>
              (purchased.length > 1 ? '<h2>' + esc(c.title) + '</h2>' : '') +
              '<div class="pair">' +
              c.packs
                .map((p) =>
                  c.id === 'chicago' && !expanded() ? publicPack(p) : packTile(state.packs.get(p.id)),
                )
                .join('') +
              '</div>',
          )
          .join('')) +
        (C.id !== 'chicago'
          ? btn(
              'Start ' + esc(C.title) + ' · ' + (scopeFor(C) === 'local' ? 'Local' : 'Citywide'),
              'open-city',
            )
          : '') +
        btn(
          C.id === 'chicago' ? 'Start exploring' : 'My City Editions',
          'library',
          C.id === 'chicago' ? 'primary' : 'secondary',
        ) +
        familyButton() +
        '</section>' +
        (state.oneReceipt ? '' : '<div class="trust">' + icon('lock') +
          '<span>Use My library to sign in again on any device.</span></div>') + '</div>',
    );
  }

  async function checkOrder() {
    const request = ++version;
    clearTimeout(poll);
    try {
      let o = await api('GET', '/orders/' + encodeURIComponent(state.orderId));
      if (request !== version) return;
      if (cityById(o.cityId)) C = cityById(o.cityId);
      state.purchase = o.cityId || C.id;
      if (state.oneReceipt && o.state === 'paid' && !o.locator) {
        pending();
      } else if (o.state === 'paid') {
        state.maskedEmail = o.maskedEmail;
        state.locator = o.locator || '';
        inboxView(true);
      } else if (o.state === 'review') {
        layout(
          'review',
          card(
            disc('lock') +
              '<h1>Check your purchase email</h1><p>The checkout email could not be confirmed. Contact Support with your receipt before buying again.</p>',
          ),
        );
      } else if (o.state === 'pending') {
        if (state.view === 'pending' && !DEMO) poll = setTimeout(() => checkOrder(), 3000);
        else pending(o);
      } else
        layout(
          'expired',
          card(
            disc('clock') +
              '<h1>Purchase not active.</h1><p>' +
              (o.state === 'revoked'
                ? 'This purchase was refunded or revoked.'
                : 'This checkout expired before payment was confirmed.') +
              '</p>' +
              btn('My library', 'library') +
              btn('Return to ' + esc(C.title), 'landing', 'secondary'),
          ),
        );
    } catch (e) {
      if (request !== version) return;
      if (e.status === 401) timedOut();
      else
        layout(
          'error',
          card(
            '<h1>Couldn’t check your order.</h1><p>' +
              esc(e.message) +
              '</p>' +
              btn('Try again', 'checkorder') +
              btn('My library', 'library', 'secondary'),
          ),
        );
    }
  }
  async function submitCustom(action, input) {
    const path = '/custom/' + state.personal.id;
    const { grant } = await api('GET', path);
    await api('POST', path + '/' + action, { ...input, grant });
    await customView();
  }
  async function customView() {
    if (!state.personal) return loadLibrary();
    const v = ++version,
      path = '/custom/' + state.personal.id;
    clearTimeout(poll);
    const info = await api('GET', path);
    if (v !== version) return;
    state.personal.phase = info.phase;
    const nav = state.cities.length ? btn('My library', 'library', 'secondary') : '';
    if (info.phase === 'ready') {
      if (!(await loadLibrary(false))) return;
      return layout(
        'custom-ready',
        card(
          disc('check') +
            '<span class="eyebrow">Custom Kraków</span><h1>Your edition is ready</h1>' +
            '<p>2 packs · 20 quests</p><div class="pair">' +
            catalogs.krakow.packs.map((p) => packTile(state.packs.get(p.id))).join('') +
            '</div>' +
            btn('My City Editions', 'library') +
            familyButton(),
        ),
      );
    }
    if (info.phase === 'building') {
      if (state.view !== 'building')
        layout(
          'building',
          card(
            disc('clock') +
              '<span class="eyebrow">Custom Kraków</span>' +
              '<h1>Sample approved</h1><p role="status">Preparing both packs. Check your email when they’re ready.</p>' +
              btn('Check status', 'custom', 'secondary') +
              nav,
          ),
        );
      poll = setTimeout(() => customView().catch(() => loadLibrary()), 1200);
      return;
    }
    const intake = info.phase === 'photos';
    const sources = intake
      ? info.portraits.map((p) => 'data:image/png;base64,' + p)
      : Array.from({ length: info.samples }, (_, i) => '/api/city-player' + path + '/sample' + (i + 1));
    const media = await Promise.all(sources.map(preload));
    if (v !== version) return;
    if (media.some((i) => !i))
      return layout('custom-error', card('<h1>Couldn’t load photos</h1>' + btn('Try again', 'custom')));
    const body = intake
      ? '<h1>Private photos</h1><p>Two synthetic portraits for this order. Only the owner can review samples.</p>' +
        '<div class="references">' +
        sources.map((src, i) => '<img alt="Synthetic portrait ' + (i + 1) + '" src="' + src + '">').join('') +
        '</div>' +
        '<label class="check-line"><input type="checkbox" name="consent" required><span>Allow these synthetic photos to be used for this edition.</span></label>' +
        '<p class="smallprint">References are deleted when ready, on revocation, or after seven days awaiting approval. Family accounts see only final artwork.</p>'
      : '<h1>Choose a cover</h1><p>The selected sample becomes the Citywide cover.</p>' +
        sources
          .map(
            (src, i) =>
              '<label class="sample-choice">' +
              img(src, 'Kraków cover ' + (i + 1)) +
              '<span><input type="radio" name="choice" required value="' +
              (i + 1) +
              '" ' +
              (i === 0 ? 'checked' : '') +
              '> Sample ' +
              (i + 1) +
              '</span></label>',
          )
          .join('') +
        (info.samples === 1 ? btn('Request one alternate', 'alternate', 'secondary') : '');
    layout(
      'custom',
      card(
        '<span class="eyebrow">Custom Kraków · ' +
          (intake ? 'Order received' : 'Sample review') +
          '</span>' +
          '<form class="stack" id="custom-form">' +
          body +
          issue() +
          '<button class="primary" type="submit">' +
          (intake ? 'Upload and review' : 'Approve sample') +
          '</button></form>' +
          nav,
      ),
      media,
    );
  }
  async function loadLibrary(render = true) {
    const request = ++version;
    clearTimeout(poll);
    try {
      const l = await api('GET', '/library');
      const entries = await Promise.all(
        l.cities
          .flatMap((c) => c.packIds)
          .map(async (id) => {
            const [p, r] = await Promise.all([api('GET', '/packs/' + id), api('GET', '/progress/' + id)]);
            await preload(pArt(p));
            return [id, { ...p, completed: r.completed }];
          }),
      );
      if (request !== version) return false;
      await Promise.all(l.cities.map((c) => details.load(c.cityId).catch(() => {}))); // Without its map a pack still plays.
      if (request !== version) return false;
      const drafts = await CityMemories.listDrafts(state.user.id).catch(() => []);
      if (request !== version) return false;
      state.drafts = drafts;
      state.personal = l.personal || null;
      state.families = l.families || [];
      state.cities = l.cities;
      state.packs = new Map(entries);
      if (!entries.length && state.personal) {
        await customView();
        return true;
      }
      if (render || !entries.length) {
        pathTo(playPath());
        library();
      }
      return true;
    } catch (e) {
      if (request !== version) return false;
      if (e.status === 401) timedOut();
      else
        layout(
          'error',
          card(
            '<h1>Couldn’t open your library.</h1><p>' +
              esc(e.message) +
              '</p>' +
              btn('Try again', 'library') +
              btn('Account', 'account', 'secondary'),
          ),
        );
      return false;
    }
  }
  const pArt = (p) =>
    p.assetUrls?.[p.manifest.pack.coverAssetKey] || packMeta(p.manifest.pack.id)?.coverUrl || '';
  const qArt = (p, q) => p.assetUrls?.[q.heroAssetKey] || '';
  const getPack = () => state.packs.get(state.packId);
  const getQuest = () => getPack()?.manifest.quests.find((q) => q.id === state.questId);
  const completeCount = () => [...state.packs.values()].reduce((n, p) => n + p.completed.length, 0);
  const xps = (packs = [...state.packs.values()]) =>
    packs.reduce(
      (n, p) =>
        n +
        p.completed.reduce(
          (m, c) => m + (p.manifest.quests.find((q) => q.id === c.questId)?.gameplay?.xp || 0),
          0,
        ),
      0,
    );
  const packTile = (p) =>
    '<button type="button" class="pack-tile" data-action="pack" data-pack="' +
    esc(p.manifest.pack.id) +
    '">' +
    img(pArt(p), p.manifest.pack.coverAccessibilityLabel || '') +
    '<div class="label"><span class="eyebrow">' +
    (p.custom ? 'Custom · ' : '') +
    (packMeta(p.manifest.pack.id)?.scope === 'citywide' ? 'Citywide' : 'Local') +
    '</span><h3>' +
    esc(packName(p.manifest.pack)) +
    '</h3><span class="meta">' +
    p.completed.length +
    ' / ' +
    p.manifest.quests.length +
    ' completed</span></div></button>';
  const progress = (a, b) =>
    '<progress aria-label="Quest progress" value="' + a + '" max="' + b + '"></progress>';
  // Someone with several cities opens on their own cities, as pictures. Each one opens its two packs.
  const cityProgress = (c) => c.packs.map((p) => state.packs.get(p.id)).filter(Boolean)
    .reduce(([a, b], p) => [a + p.completed.length, b + p.manifest.quests.length], [0, 0]);
  function myCities() {
    const mine = state.cities.map((c) => cityById(c.cityId)).sort((a, b) => Number(b.id === C.id) - Number(a.id === C.id));
    return (mine.length > MANY ? '<div class="library-search">' + searchField + '<p role="status" hidden>No cities found</p>' : '<div>') +
      cityCards(mine, (c) => ({ action: 'my-city', note: cityProgress(c).join(' of ') + ' quests' })) + '</div>';
  }
  function library() {
    if (!owns(state.openCity)) state.openCity = null;
    const several = state.plans && state.cities.length > 1, open = several ? cityById(state.openCity) : null;
    if (open) C = open;
    const packs = [...state.packs.values()].filter((p) => !open || open.packs.some((x) => x.id === p.manifest.pack.id));
    const drafts = state.drafts.flatMap((d) => {
      const p = state.packs.get(d.packId);
      const q = p?.manifest.quests.find((q) => q.id === d.questId);
      if (!q || p.completed.some((c) => c.questId === q.id)) return [];
      return [
        btn(
          'Resume draft · ' + esc(q.title),
          'resume-draft',
          'secondary',
          'data-pack="' + esc(d.packId) + '" data-quest="' + esc(q.id) + '"',
        ),
      ];
    });
    const groups = several && !open ? myCities() : state.cities
      .filter((c) => !open || c.cityId === open.id)
      .sort((a, b) => Number(b.cityId === C.id) - Number(a.cityId === C.id))
      .map((c) => {
        const city = cityById(c.cityId);
        const ordered = city.packs
          .filter((p) => state.packs.has(p.id))
          .sort((a, b) => Number(b.scope === scopeFor(city)) - Number(a.scope === scopeFor(city)));
        return (
          '<div class="section-title"><h2>' +
          esc(state.cities.length > 1 && !open ? city.title : 'Your packs') +
          '</h2></div><div class="pair">' +
          ordered.map((p) => packTile(state.packs.get(p.id))).join('') +
          '</div>'
        );
      })
      .join('');
    const more =
      state.plans
        ? btn('Explore more cities', 'more-cities', 'secondary')
        : C.id === 'chicago' && !expanded()
        ? ''
        : availableCities()
            .filter((c) => !owns(c.id) && baseOffer(c.id))
            .map((c) => btn('Explore ' + esc(c.title), 'city', 'secondary', 'data-city="' + c.id + '"'))
            .join('');

    const total = packs.reduce((n, p) => n + p.manifest.quests.length, 0),
      done = packs.reduce((n, p) => n + p.completed.length, 0);
    layout(
      'library',
      packs.length
        ? (open ? back('my-cities', 'My City Editions') : '') + '<div class="stack"><span class="eyebrow">My City Editions</span><h1>' +
            esc(open ? open.title : several ? plural(state.cities.length) : libraryTitle()) +
            '</h1><div class="progress-wrap"><div class="progress-top"><div><h3>Your quest progress</h3><p class="muted">' +
            done +
            ' of ' +
            total +
            ' completed</p></div><span class="pill gold">' +
            xps(packs) +
            ' XP</span></div>' +
            progress(done, total) +
            '</div>' +
            (state.personal && state.personal.phase !== 'ready' ? btn('Custom Kraków', 'custom') : '') +
            drafts.join('') +
            groups +
            (open ? '' : more) +
            '<div class="trust">' +
            icon('map') +
            '<span>Pick any quest or follow a chapter. Your progress is saved to your account.</span></div>' +
            tabs('library') +
            '</div>'
        : '<div class="stack"><h1>My City Editions</h1><section class="empty">' +
            disc('map') +
            '<h2>No City Editions yet</h2><p>Make sure you’re signed in with your purchase email.</p>' +
            btn('Explore ' + esc(C.title), 'landing') +
            btn('Use another email', 'switch', 'secondary') +
            '</section>' +
            tabs('library') +
            '</div>',
    );
  }
  function questRow(p, q) {
    const done = p.completed.some((c) => c.questId === q.id);
    return (
      '<button type="button" class="quest-row" data-action="quest" data-quest="' +
      esc(q.id) +
      '">' +
      (q.riddle && !done ? '<span class="thumb">' + icon('key') + '</span>' : img(qArt(p, q), '')) +
      '<div><h3>' +
      esc(q.title) +
      '</h3><p>' +
      esc(q.area || q.location) +
      '</p><div class="meta">' +
      esc(q.duration) +
      ' · ' +
      esc(q.gameplay.cost) +
      '</div></div><span class="' +
      (done ? 'done-icon' : 'arrow') +
      '" aria-label="' +
      (done ? 'Completed' : 'Open quest') +
      '">' +
      (done ? '✓' : '›') +
      '</span></button>'
    );
  }
  function packView(media = []) {
    const p = getPack();
    if (!p) return library();
    C = cityForPack(p.manifest.pack.id);
    pathTo(playPath());
    const meta = packMeta(p.manifest.pack.id);
    const m = p.manifest,
      switcher = C.packs
        .map((x) =>
          btn(
            x.scope === 'citywide' ? 'Citywide' : 'Local',
            'pack',
            x.id === state.packId ? 'active' : '',
            'data-pack="' + x.id + '" aria-pressed="' + (x.id === state.packId) + '"',
          ),
        )
        .join('');
    const chapters = m.sections
      .map(
        (s) =>
          '<section class="chapter"><span class="eyebrow">' +
          esc(s.label) +
          '</span><h2>' +
          esc(s.title) +
          '</h2><p class="muted">' +
          esc(s.subtitle) +
          '</p>' +
          s.questIds
            .map((id) => m.quests.find((q) => q.id === id))
            .filter(Boolean)
            .map((q) => questRow(p, q))
            .join('') +
          '</section>',
      )
      .join('');
    layout(
      'pack',
      (state.plans && state.cities.length > 1 ? btn(icon('arrow') + ' ' + esc(C.title), 'my-city', 'quiet back', 'data-city="' + C.id + '"') : back('library', 'My City Editions')) +
        '<div class="stack"><nav class="switcher" aria-label="' +
        esc(C.title) +
        ' packs">' +
        switcher +
        '</nav><section class="cover-head">' +
        img(pArt(p), m.pack.coverAccessibilityLabel || '') +
        '<div class="caption"><span class="eyebrow">' +
        esc(editionName(C.title)) +
        '</span><h1>' +
        esc(packName(m.pack)) +
        '</h1><p>' +
        esc(m.pack.promise) +
        '</p><p class="muted">' +
        p.completed.length +
        ' of ' +
        m.quests.length +
        ' quests completed</p>' +
        progress(p.completed.length, m.quests.length) +
        collapsible('Planning tips', m.pack.itineraryCopy) +
        '</div></section>' +
        (C.id === 'chicago'
          ? ''
          : '<section class="card owned-area">' +
            CityCoverage.render(C.id, meta.scope) +
            '<p>' +
            areaText(C, meta) +
            '</p></section>') +
        chapters +
        tabs('library') +
        '</div>',
      media,
    );
  }
  const collapsible = (label, content) =>
    content ? '<details><summary>' + esc(label) + '</summary><p>' + esc(content) + '</p></details>' : '';
  function questView(reveal = false) {
    let p = getPack(),
      q = getQuest();
    if (!p || !q) return packView();
    const completion = p.completed.find((c) => c.questId === q.id);
    if (q.riddle && !completion && !reveal) {
      return layout(
        'riddle',
        back('packback', 'Back to pack') +
          card(
            img(pArt(p), '', 'hero-art') +
              '<span class="eyebrow">Optional riddle</span><h1>' +
              esc(q.title) +
              '</h1><p>' +
              esc(q.riddle.clue) +
              '</p>' +
              collapsible('Need a hint?', q.riddle.nudge) +
              btn('Reveal answer', 'reveal'),
          ),
      );
    }
    const map =
      'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent(
        p.directions?.[q.id] || q.mapQuery || [q.location, C.title, C.country || 'IL'].join(', '),
      );
    layout(
      'quest',
      back('packback', 'Back to pack') +
        '<div class="stack"><section class="card quest-detail">' +
        (qArt(p, q) ? img(qArt(p, q), 'Quest illustration', 'hero-art') : '') +
        '<div class="eyebrow">' +
        esc(q.gameplay?.category || 'Explore') +
        '</div><h1>' +
        esc(q.title) +
        '</h1><p>' +
        esc(q.subtitle) +
        '</p><div class="chips"><span class="pill">' +
        esc(q.duration) +
        '</span><span class="pill">' +
        esc(q.gameplay?.cost || '') +
        '</span><span class="pill gold">' +
        esc(q.gameplay?.xp || 0) +
        ' XP</span></div>' +
        (q.riddle ? '<p class="answer">' + esc(q.riddle.answer) + '</p>' : '') +
        '<a class="map-link"  href="' +
        esc(map) +
        '" target="_blank" rel="noopener noreferrer">' +
        icon('pin') +
        '<span>' +
        esc(q.location) +
        ' · Open map</span></a><div class="instruction"><h2>How to do this quest</h2><ol class="steps-list">' +
        (q.steps || [])
          .map((v, i) => '<li><span class="number">' + (i + 1) + '</span><span>' + esc(v) + '</span></li>')
          .join('') +
        '</ol></div><div class="instruction"><h2>What counts as done</h2><ul>' +
        q.proof.map((v) => '<li>' + esc(v) + '</li>').join('') +
        '</ul></div>' +
        collapsible('Before you go', q.logistics) +
        collapsible('Why this place?', q.why) +
        collapsible('Alternate way to do it', q.fallback) +
        collapsible('Safety and access', q.safety) +
        (completion ? btn('View saved memory', 'saved') : btn('Complete quest', 'capture')) +
        '</section>' +
        tabs('library') +
        '</div>',
    );
  }
  function capture() {
    const q = getQuest(),
      p = getPack();
    if (!q || !p || !state.user) return packView();
    state.error = '';
    layout(
      'capture',
      back('questback', 'Back to quest') +
        card(
          disc('camera') +
            '<span class="eyebrow">Photo or field note</span><h1>Save your memory</h1><p>' +
            esc(q.title) +
            '</p><div class="trust"><span>' +
            q.proof.map(esc).join(' ') +
            '</span></div>' +
            '<form class="stack" id="complete-form">' +
            CityMemories.captureHTML() +
            issue() +
            '<button class="primary" type="submit">Save quest</button></form><p class="smallprint">Your photo and reflection are private. You decide if you share them.</p>',
        ),
    );
    captureController = CityMemories.mountCapture(screen, {
      ownerId: state.user.id,
      packId: p.manifest.pack.id,
      quest: q,
      onError: setError,
      onChange: ({ photo, reflection }) => {
        state.photo = photo;
        state.reflection = reflection;
      },
    });
  }

  const polaroid = CityMemories.cardHTML;
  function memoryView(c) {
    let q = getQuest(),
      p = getPack();
    if (!q || !p || !c) return packView();
    layout(
      'memory',
      back('packback', 'Back to pack') +
        '<div class="stack"><section class="darkroom">' +
        (completeCount() === 1
          ? '<img class="badge" src="/cities/assets/first-quest.png" alt="First Quest badge">'
          : '') +
        '<span class="eyebrow">Memory saved · ' +
        esc(q.gameplay?.xp || 0) +
        ' XP</span><h1>Quest complete!</h1>' +
        polaroid(q, c) +
        (c.reflection ? '<p class="reflection">' + esc(c.reflection) + '</p>' : '') +
        btn(icon('share') + 'Share Polaroid', 'share', 'primary reward-cta', 'disabled') +
        btn(icon('download') + 'Download Polaroid', 'download', 'secondary', 'disabled') +
        btn('Back to quests', 'packback', 'quiet return-to-pack') +
        '</section>' +
        tabs('journal') +
        '</div>',
    );
    const v = version;
    CityMemories.hydrateCards(screen).then(() => {
      if (v === version && screen.querySelector('.memory-polaroid img'))
        screen
          .querySelectorAll('[data-action=share],[data-action=download]')
          .forEach((b) => (b.disabled = false));
    });
  }
  function journal() {
    const entries = [...state.packs.values()]
      .flatMap((p) =>
        p.completed.map((c) => ({ p, q: p.manifest.quests.find((x) => x.id === c.questId), c })),
      )
      .filter((x) => x.q)
      .sort((a, b) => new Date(b.c.completedAt) - new Date(a.c.completedAt));
    layout(
      'journal',
      '<div class="stack"><span class="eyebrow">' +
        esc(editionName(libraryTitle(), state.cities.length > 1)) +
        '</span><h1>Journal</h1><p>Your quest memories, saved in one place.</p>' +
        (entries.length
          ? '<div class="journal-grid">' +
            entries
              .map(
                ({ p, q, c }) =>
                  '<article class="card stack">' +
                  polaroid(q, c) +
                  (c.reflection ? '<p class="reflection">' + esc(c.reflection) + '</p>' : '') +
                  btn(
                    'Open memory',
                    'journal-item',
                    'secondary',
                    'data-pack="' + esc(p.manifest.pack.id) + '" data-quest="' + esc(q.id) + '"',
                  ) +
                  '</article>',
              )
              .join('') +
            '</div>'
          : '<section class="empty">' +
            disc('book') +
            '<h2>No memories yet.</h2><p>Complete a quest to start your Journal.</p>' +
            btn('Explore quests', 'library') +
            '</section>') +
        tabs('journal') +
        '</div>',
    );
    void CityMemories.hydrateCards(screen);
  }
  const familyButton = () => (state.families.length ? btn('Manage family seats', 'family', 'secondary') : '');
  async function family() {
    if (!(await loadLibrary(false)) || !state.cities.length) return;
    if (!state.families.length) return account();
    state.error = '';
    layout(
      'family',
      back('account', 'Account') +
        '<div class="stack"><h1>Family seats</h1>' +
        state.families
          .map((f) =>
            card(
              '<div class="seat-count"><strong>' +
                esc(f.cityName || C.title) +
                '</strong><span class="pill">' +
                f.seats.length +
                ' of 5 seats</span></div>' +
                '<p class="muted">Each account has a private Journal and works on any device.</p>' +
                f.seats
                  .map(
                    (s) =>
                      '<div class="seat"><div><strong class="text-fit">' +
                      esc(s.email) +
                      '</strong><small>' +
                      (s.slot === 1 ? 'Owner' : s.claimed ? 'Joined' : 'Invitation pending') +
                      '</small></div>' +
                      (s.claimed
                        ? ''
                        : '<div class="seat-actions">' +
                          btn(
                            'Resend',
                            'resend-invite',
                            'text-button',
                            'data-family="' + esc(f.id) + '" data-seat="' + esc(s.id) + '"',
                          ) +
                          btn(
                            'Revoke',
                            'revoke',
                            'text-button',
                            'data-family="' + esc(f.id) + '" data-seat="' + esc(s.id) + '"',
                          ) +
                          '</div>') +
                      '</div>',
                  )
                  .join('') +
                (f.seats.length < 5
                  ? '<form class="stack invite" data-family="' +
                    esc(f.id) +
                    '">' +
                    emailField('', false, 'Invitation email') +
                    '<button class="primary" type="submit">Send invitation</button></form>'
                  : '<strong>All seats reserved</strong>'),
            ),
          )
          .join('') +
        issue() +
        tabs('account') +
        '</div>',
    );
  }
  function account() {
    if (!state.user) {
      emailView();
      return;
    }
    layout(
      'account',
      '<div class="stack"><h1>Account</h1><section class="card stack">' +
        disc('user') +
        '<h2>Your verified email</h2><p class="text-fit">' +
        esc(state.user.email) +
        '</p>' +
        lockline() +
        familyButton() +
        btn('My library', 'library') +
        btn('Sign out', 'logout', 'secondary') +
        '</section>' +
        tabs('account') +
        '</div>',
    );
  }
  async function signOut(switching = false) {
    clearTimeout(expiry);
    clearTimeout(poll);
    version++;
    await api('POST', '/logout');
    state.retry = checkoutRetry(true);
    await detachCapture();
    if (state.user) await CityMemories.clearAccount(state.user.id).catch(() => {});
    CityMemories.setOwner(null);
    state.drafts = [];
    state.user = null;
    state.packs.clear();
    state.cities = [];
    state.email = '';
    state.photo = null;
    state.reflection = '';
    state.marketing = state.consent = false;
    attribution = {};
    state.families = [];
    state.personal = null;
    if (switching) {
      state.locator ? codeView() : emailView();
    } else {
      state.orderId = state.locator = '';
      landing();
    }
  }
  // Gate cached paid views on the server too. Ignore obsolete responses after a newer selection.
  document.addEventListener('click', async (e) => {
    let b = e.target.closest('button[data-action]');
    if (!b || state.busy) return;
    let a = b.dataset.action;
    try {
      if (
        [
          'resume-draft',
          'quest',
          'reveal',
          'packback',
          'capture',
          'questback',
          'saved',
          'journal-item',
        ].includes(a)
      ) {
        const id = b.dataset.pack || state.packId,
          v = ++version;
        const r = await api('GET', '/progress/' + id);
        if (v !== version) return;
        if (state.packs.has(id)) state.packs.get(id).completed = r.completed;
      }
      switch (a) {
        case 'landing':
          landing();
          break;
        case 'trip-packs': {
          const ticket = ++version;
          const media = await packImages(C);
          if (ticket === version) landing(media, true);
          break;
        }
        case 'find-city':
          if (state.plans) {
            finderBox().outerHTML = finderHTML();
            drawFinder();
          }
          document.querySelector('.city-search').showModal();
          break;
        case 'more-cities':
          allCities();
          break;
        case 'finder-region':
          finder.region = b.dataset.region;
          drawFinder(true);
          break;
        case 'finder-place':
          finder.place = b.dataset.place;
          drawFinder(true);
          break;
        case 'finder-back':
          if (finder.place) finder.place = '';
          else finder.region = '';
          drawFinder(true);
          break;
        case 'more-results': {
          const from = finder.shown;
          finder.shown += 20;
          drawFinder();
          finderBox().querySelectorAll('.result')[from]?.focus({ preventScroll: true });
          break;
        }
        case 'pick-city': {
          const id = b.dataset.city;
          if (state.picked.includes(id)) state.picked = state.picked.filter((x) => x !== id);
          else if (state.picked.length < plan(state.tier).cities) state.picked.push(id);
          drawPicked(true);
          // The next city is usually another search, so start it with an empty box.
          if (finder.query && !finderBox().hidden) {
            finder.query = finderBox().querySelector('input').value = '';
            drawFinder(true);
          }
          break;
        }
        case 'drop-city':
          state.picked = state.picked.filter((x) => x !== b.dataset.city);
          drawPicked(true);
          break;
        case 'my-city':
          C = cityById(b.dataset.city);
          state.openCity = C.id;
          pathTo(playPath());
          library();
          break;
        case 'my-cities':
          state.openCity = null;
          library();
          break;
        case 'close-search':
          b.closest('dialog').close();
          break;
        case 'city':
          b.closest('dialog')?.close();
          await changeCity(b.dataset.city);
          break;
        case 'scope':
          switchScope(b.dataset.scope);
          break;
        case 'enter-code':
          codeView();
          break;
        case 'resume-draft':
          state.packId = b.dataset.pack;
          state.questId = b.dataset.quest;
          C = cityForPack(state.packId);
          if (getPack().completed.some((c) => c.questId === state.questId)) packView();
          else capture();
          break;
        case 'custom':
          await customView();
          break;
        case 'alternate':
          busy(true);
          try {
            await submitCustom('alternate', {});
          } finally {
            busy(false);
          }
          break;
        case 'pick-tier':
          pickCities(b.dataset.tier);
          break;
        case 'plans': {
          const form = document.querySelector('#checkout-form');
          state.email = form.elements.email.value;
          state.marketing = form.elements.marketing.checked;
          state.consent = form.elements.consent.checked;
          paywall();
          break;
        }
        case 'custom-buy':
          state.orderId = '';
          checkout(true);
          break;
        case 'buy':
          state.orderId = '';
          if (C.id === 'krakow' && state.personal && state.personal.phase !== 'ready') await customView();
          else if (owns(C.id)) await loadLibrary();
          else checkout();
          break;
        case 'recover':
          state.user ? await loadLibrary() : emailView();
          break;
        case 'email':
          emailView();
          break;
        case 'resend': {
          const field = document.querySelector('#code-form [name=email]');
          if (!field.reportValidity()) break;
          state.email = field.value.trim();
          await api('POST', '/auth/request', { email: state.email, locator: state.locator });
          inboxView();
          break;
        }
        case 'family':
          await family();
          break;
        case 'resend-invite':
          await api('POST', '/families/' + b.dataset.family + '/resend', { seat: b.dataset.seat });
          await family();
          toast('Invitation sent.');
          break;
        case 'revoke':
          await api('POST', '/families/' + b.dataset.family + '/revoke', { seat: b.dataset.seat });
          await family();
          break;
        case 'checkout':
          checkout();
          break;
        case 'checkorder':
          await checkOrder();
          break;
        case 'library':
          state.openCity = null;
          if (state.user) await loadLibrary();
          else {
            emailView();
          }
          break;
        case 'open-city':
        case 'pack': {
          const id = a === 'open-city' ? C.packs.find((p) => p.scope === scopeFor(C)).id : b.dataset.pack,
            v = ++version;
          const p = state.packs.get(id);
          if (!p) break;
          const [r, ...media] = await Promise.all([
            api('GET', '/progress/' + id),
            preload(pArt(p)),
            ...p.manifest.quests.filter((q) => !q.riddle).map((q) => preload(qArt(p, q))),
          ]);
          if (v === version) p.completed = r.completed;
          if (v === version) {
            state.packId = id;
            packView(media);
          }
          break;
        }
        case 'packback':
          packView();
          break;
        case 'quest': {
          const v = ++version,
            p = getPack(),
            q = p.manifest.quests.find((q) => q.id === b.dataset.quest);
          await preload(qArt(p, q));
          if (v === version && expanded()) await api('POST', '/play/' + p.manifest.pack.id + '/' + q.id, {});
          if (v === version) {
            state.questId = q.id;
            questView();
          }
          break;
        }
        case 'reveal':
        case 'questback':
          questView(true);
          break;
        case 'capture':
          capture();
          break;

        case 'saved':
          memoryView(getPack().completed.find((c) => c.questId === state.questId));
          break;
        case 'download':
        case 'share': {
          const q = getQuest(),
            saved = getPack()?.completed.find((c) => c.questId === q.id);
          try {
            if (saved) await CityMemories[a](q, saved);
          } catch (error) {
            if (error.name !== 'AbortError')
              setError('Could not export. Try downloading your Polaroid again.');
          }
          break;
        }
        case 'journal':
          if ((await loadLibrary(false)) && state.cities.length) {
            const v = version;
            await Promise.all(
              [...state.packs.values()].flatMap((p) => p.completed.map((c) => preload(c.photoUrl))),
            );
            if (v === version) journal();
          }
          break;
        case 'journal-item':
          state.packId = b.dataset.pack;
          C = cityForPack(state.packId);
          state.questId = b.dataset.quest;
          memoryView(getPack().completed.find((c) => c.questId === state.questId));
          break;
        case 'account':
          account();
          break;
        case 'logout':
          await signOut();
          break;
        case 'switch':
          await signOut(true);
          break;
      }
    } catch (err) {
      if (err.status === 401 && state.user && state.view !== 'code') timedOut();
      else if (err.status === 404 && state.user) await loadLibrary();
      else setError(err.message || 'Please try again.');
    }
  });
  document.addEventListener('input', (e) => {
    if (e.target.type !== 'search') return;
    if (e.target.closest('.city-finder')) {
      Object.assign(finder, { query: e.target.value, shown: 20 });
      drawFinder();
    } else filterCities(e.target.closest('.city-search, .library-search'), fold(e.target.value));
  });
  document.addEventListener('change', (e) => {
    if (e.target.name === 'selection') updateSelection(e.target.form);
    if (e.target.id === 'city-picker') {
      const id = e.target.value;
      e.target.value = '';
      void changeCity(id);
    }
    if (e.target.name === 'tier') chooseOffer(e.target.value);
  });
  document.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (state.busy) return;
    let form = e.target,
      d = new FormData(form);
    busy(true);
    setError('');
    try {
      if (form.id === 'custom-form') {
        const input = d.has('choice')
          ? { choice: Number(d.get('choice')) }
          : {
              consent: d.has('consent'),
              photos: [...form.querySelectorAll('.references img')].map((i) => i.src.split(',')[1]),
            };
        await submitCustom(d.has('choice') ? 'approve' : 'submit', input);
      } else if (form.id === 'email-form') {
        state.email = String(d.get('email')).trim().toLowerCase();
        await api('POST', '/auth/request', { email: state.email });
        inboxView();
      } else if (form.id === 'code-form') {
        const r = await api('POST', '/auth/verify', {
          email: String(d.get('email')),
          locator: state.locator,
          code: String(d.get('code')),
        });
        state.retry = checkoutRetry(true);
        state.user = r.user;
        CityMemories.setOwner(r.user.id);
        state.orderId = state.locator = state.email = '';
        pathTo(playPath());
        watchExpiry();
        state.purchase = r.cityId || state.purchase;
        if (!selectedCities().includes(C.id)) C = cityById(selectedCities()[0]);
        if ((await loadLibrary(false)) && state.cities.length) {
          if (r.tier?.startsWith('CUSTOM_') && state.personal && state.personal.phase !== 'ready')
            await customView();
          else paidView();
        }
      } else if (form.classList.contains('invite')) {
        await api('POST', '/families/' + form.dataset.family + '/invite', {
          email: String(d.get('email')),
        });
        await family();
      } else if (form.id === 'checkout-form') {
        const offer = form.dataset.count ? pickedOffer(form) :
          options().find(o => choiceKey(o) === d.get('tier') && (!expanded() || isCustom(o)));
        if (!offer) throw Error('Choose an available edition.');
        state.purchase = offer.cityId || C.id;
        if (isBundle(offer)) {
          try {
            localStorage.setItem('sq-bundle-start', C.id);
            localStorage.setItem('sq-bundle-tier', offer.tier);
          } catch {}
        }
        state.email = String(d.get('email')).trim();
        state.consent = d.has('consent');
        state.marketing = d.has('marketing');
        let r = await api('POST', '/checkout', {
          cityId: state.purchase,
          ...(expanded() ? { cityIds: offer.cityIds, landingCity } : {}),
          email: state.email,
          tier: offer.tier,
          retry: state.retry,
          marketingConsent: state.marketing,
          attributionConsent: state.consent,
          attribution: state.consent ? attribution : {},
          ...(isLook(adLook) ? { look: adLook } : {}),
        });
        state.orderId = r.orderId;
        pathTo(
          '/cities/?order=' + encodeURIComponent(state.orderId) + '&city=' + encodeURIComponent(state.purchase),
        );
        attribution = {};
        if (!r.url) await checkOrder();
        else if (/^https:\/\/checkout\.stripe\.com\//.test(r.url)) location.assign(r.url);
        else if (document.body.dataset.local && r.url.startsWith(location.origin + '/?fixtureCheckout='))
          await checkOrder();
        else throw Error('Secure checkout isn’t available.');
      } else if (form.id === 'complete-form') {
        const controller = captureController;
        await controller.ready;
        const input = controller.value();
        if (!input.photoDataUrl && !input.reflection)
          throw Error('Add a photo or a reflection before saving.');
        const q = getQuest(),
          p = getPack();
        await controller.flush();
        const record = await api(
          'POST',
          '/progress/' + encodeURIComponent(p.manifest.pack.id) + '/' + encodeURIComponent(q.id),
          input,
        );
        await controller.clear();
        if (captureController !== controller) return;
        if (!p.completed.some((c) => c.questId === record.questId)) p.completed.push(record);
        state.photo = null;
        state.reflection = '';
        await preload(record.photoUrl);
        if (captureController === controller) memoryView(record);
      }
    } catch (err) {
      if (err.status === 401 && state.user && state.view !== 'code') timedOut();
      else if (err.status === 404 && state.user) await loadLibrary();
      else setError(err.message || 'Please try again.');
    } finally {
      busy(false);
    }
  });
  window.addEventListener('hashchange', () => {
    const next = /^#claim=([0-9a-f]{64})$/.exec(location.hash)?.[1];
    if (!next) return;
    state.locator = next;
    pathTo(cityPath());
    codeView();
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted && !DEMO) location.reload();
  });
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || !state.user || DEMO) return;
    const v = version;
    try {
      const me = await api('GET', '/me');
      if (v !== version) return;
      if (me.user?.id !== state.user.id) return timedOut();
      const current = await api('GET', '/library');
      const membership = (cities) =>
        cities
          .flatMap((c) => c.packIds)
          .sort()
          .join(',');
      if (
        v === version &&
        (membership(current.cities) !== membership(state.cities) ||
          state.personal?.id !== current.personal?.id)
      )
        await loadLibrary();
    } catch (e) {
      if (e.status === 401) timedOut();
      else toast('Check your connection.');
    }
  });
  (async () => {
    layout('loading', '<div class="loading" role="status">Getting ready…</div>');
    try {
      let r = await api('GET', '/me');
      state.user = r.user || null;
      CityMemories.setOwner(state.user?.id || null);
      watchExpiry();
      state.offers = r.offers || [];
      state.plans = r.plans || null;
      state.oneReceipt = r.oneReceipt === true;
      state.readOnly = r.readOnly === true;
      if (state.readOnly && !state.plans) return landing();
      if (!baseOffer(C.id) && availableCities().length) {
        C = availableCities()[0];
        state.purchase = C.id;
      }
      if (state.locator) {
        pathTo(cityPath());
        codeView();
      } else if (urlParams.has('cancelled')) {
        if (state.user && !(await loadLibrary(false))) return;
        pathTo(cityPath());
        let resumed = state.offers.find(o => o.cityId === state.purchase && isBundle(o));
        if (state.plans && selectedCities().length > 1) {
          const fits = state.plans.filter(p => p.cities === selectedCities().length);
          let last;
          try { last = localStorage.getItem('sq-bundle-tier'); } catch {}
          resumed = planOffer(fits.find(p => p.tier === last) || fits[0], selectedCities());
        }
        if (resumed && expanded()) pickCities(resumed.tier, resumed.cityIds);
        else {
          if (resumed) state.tier = state.purchase;
          checkout();
        }
      } else if (state.orderId) {
        await checkOrder();
      } else if (state.user && SideQuestStore.landing.test(location.pathname)) {
        if (await loadLibrary(false)) {
          if (C.id === 'krakow' && state.personal && state.personal.phase !== 'ready') {
            if (!['custom', 'building'].includes(state.view)) await customView();
          } else landing();
        }
      } else if (state.user) await loadLibrary();
      else if (openPlans && baseOffer(C.id)) paywall();
      else if (state.plans && !requestedCity) allCities();
      else landing();
    } catch {
      offline();
    }
  })();
})();

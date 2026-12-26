// Counts visits and button taps for each look, and tells the city store which look a buyer came from.
// Sends a page label and a random number that ends with the visit. No name, email, click ID or saved profile.
// Sends nothing until config.js has the PostHog key, or if the browser asks sites not to share.
(() => {
  'use strict';
  const root = document.documentElement, [, , persona, city] = location.pathname.split('/'), look = root.dataset.look;
  if (!('counted' in root.dataset)) return;
  const buttons = document.querySelectorAll('a.cta[data-next]');
  buttons.forEach(link => {
    const url = new URL(link.href);
    url.searchParams.set('look', look + '.' + persona);
    link.href = url.pathname + url.search;
  });
  const key = (window.SIDEQUEST || {}).posthog;
  if (!key || navigator.globalPrivacyControl || navigator.webdriver && !window.SIDEQUEST.test) return;
  const send = event => {
    try {
      const mark = 'sq-' + event + '-' + persona;
      if (sessionStorage.getItem(mark)) return;
      sessionStorage.setItem(mark, '1');
      const visit = sessionStorage.getItem('sq-visit') || crypto.randomUUID();
      sessionStorage.setItem('sq-visit', visit);
      fetch('https://us.i.posthog.com/i/v0/e/', {
        method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ api_key: key, event, distinct_id: visit, properties: { look, persona, city, $process_person_profile: false, $geoip_disable: true } }),
      }).catch(() => {});
    } catch {}
  };
  send('ad_page_viewed');
  buttons.forEach(link => link.addEventListener('click', () => send('ad_page_button_tapped')));
})();

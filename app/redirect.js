/* Sends visitors on to the App Store. Counts the visit first, with the same
   rules as site-analytics.js: no cookies, no storage, no query or referrer. */
(() => {
  'use strict';
  const store = document.getElementById('store').href;
  let gone = false;
  const go = () => { if (!gone) { gone = true; location.replace(store); } };
  // Never hold anyone up for the count.
  const limit = setTimeout(go, 600);
  const finish = () => { clearTimeout(limit); go(); };

  if (location.hostname !== 'tinysidequest.com' || location.protocol !== 'https:'
    || navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true
    || !crypto.randomUUID) { finish(); return; }

  fetch('/analytics-config.json', {credentials: 'omit'}).then(response => {
    if (!response.ok) throw new Error('Analytics unavailable');
    return response.json();
  }).then(config => {
    if (gone || !/^phc_[A-Za-z0-9]+$/.test(config.projectToken)
      || !['https://us.i.posthog.com', 'https://eu.i.posthog.com'].includes(config.apiHost)) return;
    const id = 'web-page-' + crypto.randomUUID();
    const send = (event, extra) => fetch(config.apiHost + '/i/v0/e/', {
      method: 'POST', headers: {'Content-Type': 'text/plain'}, credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true,
      body: JSON.stringify({api_key: config.projectToken, event, distinct_id: id, properties: {
        site_host: 'tinysidequest.com', page_path: '/app/', referral_source: 'direct_or_unknown', surface: 'marketing_website', schema_version: 1,
        $process_person_profile: false, $geoip_disable: true, $ip: '0.0.0.0', ...extra,
      }}),
    }).catch(() => {});
    send('website_page_viewed');
    send('website_store_link_clicked', {store: 'apple_app_store', placement: 'share_link'});
  }).catch(() => {}).finally(finish);
})();

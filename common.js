// Keeps ad click IDs on the way to checkout, and gives Android visitors something they can use today.
(() => {
  'use strict';
  const keep = ['gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  const now = new URLSearchParams(location.search);
  document.querySelectorAll('a[data-next]').forEach(link => {
    const url = new URL(link.getAttribute('href'), location.href);
    keep.forEach(name => { const value = now.get(name); if (value && value.length <= 300) url.searchParams.set(name, value); });
    link.href = url.pathname + url.search;
  });
  // The app is on iPhone. Android phones get the City Editions that play in a browser.
  if (/Android/i.test(navigator.userAgent)) document.documentElement.classList.add('android');
  document.querySelectorAll('[data-ios]').forEach(el => { el.hidden = document.documentElement.classList.contains('android'); });
  document.querySelectorAll('[data-android]').forEach(el => { el.hidden = !document.documentElement.classList.contains('android'); });
})();

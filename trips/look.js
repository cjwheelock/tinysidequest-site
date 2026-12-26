// The photo or app-art test. Gives each new visitor one look, half and half, and keeps it on their device.
// Add ?look=photo or ?look=art to see one look without being counted. Loads first so the page never flickers.
(() => {
  'use strict';
  const root = document.documentElement, real = v => v === 'photo' || v === 'art';
  let look = new URLSearchParams(location.search).get('look');
  if (!real(look)) {
    try {
      look = localStorage.getItem('sq-look');
      if (!real(look)) localStorage.setItem('sq-look', look = crypto.getRandomValues(new Uint8Array(1))[0] < 128 ? 'photo' : 'art');
      root.dataset.counted = '';
    } catch { look = 'photo'; }
  }
  root.dataset.look = look;
})();

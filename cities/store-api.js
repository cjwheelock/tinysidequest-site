// Connects the store pages on tinysidequest.com to the City Editions API.
// The sign-in stays on this device until the buyer signs out or it expires.
(() => {
  'use strict';
  const api = 'https://qoxoutfmmmuzjneyvryi.supabase.co/functions/v1/city-store', media = 'https://qoxoutfmmmuzjneyvryi.supabase.co', key = 'sq-city-session';
  let memory = null;
  const read = () => { try { return localStorage.getItem(key) || memory; } catch { return memory; } };
  const write = (v) => {
    memory = v;
    try { v ? localStorage.setItem(key, v) : localStorage.removeItem(key); } catch {}
  };
  window.SideQuestStore = Object.freeze({
    media,
    // First path part after /cities/ and /cities/play/.
    city: () => location.pathname.split('/').filter((x) => x && x !== 'cities' && x !== 'play')[0],
    landing: /^\/cities\/(?!play(?:\/|$))[^/]+\/?$/,
    ownImage: (u) => u.origin === location.origin || u.origin === media,
    ownPhoto: (u) => u.href.startsWith(api + '/photos/'),
    async fetch(path, options) {
      const session = read();
      const response = await fetch(api + path, { ...options, credentials: 'omit', referrerPolicy: 'no-referrer',
        headers: { ...options.headers, ...(session ? { 'x-city-session': session } : {}) } });
      if (path === '/auth/verify' && response.ok) {
        const data = await response.clone().json();
        if (/^[a-f0-9]{64}$/.test(data.session)) write(data.session);
      }
      if ((path === '/logout' && response.ok) || (path === '/me' && response.ok && session && !(await response.clone().json()).user)) write(null);
      return response;
    },
  });
})();

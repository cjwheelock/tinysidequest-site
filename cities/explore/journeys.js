// These are public, portable activities. They confer no pack access or account preferences.
(() => {
  'use strict';
  const trips = {
    two: {
      picture: 'travelers.jpg',
      alt: 'Two travelers looking at buildings together',
      subject: 'Traveling together',
      emphasis: 'together',
      intro: 'Split the letters in QUEST between you. Look for their shapes on your walk.',
      name: 'The Alphabet Went Missing',
      directions: 'Look for letters in pipes, branches, shadows and railings. Take a photo of each one.',
      labels: [...'QUEST'],
      task: 'Find the five letters in QUEST.',
      unit: 'found',
      question: 'Five photos in order.',
    },
    family: {
      picture: 'family.jpg',
      alt: 'A mother holds her daughter’s hand as they walk along a sidewalk',
      subject: 'Family adventures',
      emphasis: 'with the kids',
      intro: 'Pick a block and stay on one sidewalk. Can you spot all three details together?',
      name: 'Street Details',
      directions: 'Look at the buildings together. Door frames and lower windows count.',
      labels: ['A repeating shape', 'A curve', 'A change of material'],
      task: 'Can you spot all three?',
      unit: 'found',
      question: 'Which detail would you normally have walked past?',
    },
    date: {
      picture: 'date.jpg',
      alt: 'Two people looking at a menu together',
      subject: 'Date night games',
      emphasis: 'on date night',
      intro: 'Write a haiku together using only words from the restaurant menu.',
      name: 'Today’s Special: Haiku',
      directions: 'Open a menu. Use only the words you find there.',
      task: 'Check off each line.',
      labels: ['First line · 5 syllables', 'Second line · 7 syllables', 'Third line · 5 syllables'],
      unit: 'lines',
      question: 'Read it aloud to your table.',
    },
    friends: {
      picture: 'friends.jpg',
      alt: 'Friends sharing dinner around a table',
      subject: 'Things to do with friends',
      emphasis: 'with friends',
      intro: 'Share a dish you’ve never tried. After three bites, give it a five-word review.',
      name: 'The Three-Bite Field Guide',
      directions: 'Choose a dish or snack you have never tried.',
      task: 'Take three deliberate bites.',
      labels: ['First impression', 'Flavor and texture', 'Try a pairing if offered'],
      unit: 'bites',
      question: 'In five words, would you cross town for it?',
    },
    photo: {
      picture: 'photo-hunt.jpg',
      alt: 'A traveler taking a street photo with a phone',
      subject: 'Photo scavenger hunt',
      emphasis: 'in photos',
      intro: 'Pick a color, then hunt down five things of that color.',
      name: 'Paint the Town',
      directions: 'Snap a photo each time you find your color.',
      task: 'Check off each photo.',
      labels: ['1', '2', '3', '4', '5'],
      unit: 'photos',
      question: '',
    },
  };
  // Keep the campaign name, click IDs, and any free-form parameters out of the UI.
  function select(params) {
    const list = params.getAll('trip');
    return list.length === 1 && Object.hasOwn(trips, list[0]) ? list[0] : '';
  }
  const arrow = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
  const colors = ['Red','Orange','Yellow','Green','Blue','Purple','Pink'];
  const trail = `<svg class="trip-trail" viewBox="0 0 210 108" fill="none" aria-hidden="true">
    <path d="M4 72C44 40 56 106 99 88S128 32 111 48C88 70 142 99 179 56"
      stroke="#fff" stroke-width="5" stroke-dasharray="7 11" stroke-linecap="round"/>
    <g transform="rotate(12 179 34)" stroke="#080936" stroke-width="3" stroke-linejoin="round">
    <path d="M179 63q-22-22-22-36a22 22 0 1 1 44 0q0 14-22 36Z" fill="#ffd84d"/>
    <circle cx="179" cy="27" r="8" fill="white"/></g></svg>`;
  // City strings and actions come from the storefront's escaped, local catalog only.
  function render(key, { city = '', action, detail = '', picker = '', info = '' }) {
    const t = trips[key];
    const place = city || (key === 'family' ? 'your town' : 'the city');
    const folder = city ? '/cities/explore/' : './';
    return `<section class="journey" data-trip="${key}" aria-labelledby="trip-title">
      <figure class="trip-photo">
        <img fetchpriority="high" src="${folder}${t.picture}" alt="${t.alt}">${trail}
      </figure>
      <div class="trip-copy">
        <div class="trip-context"><span>${t.subject}</span>${picker}</div>
        <div data-intro>
          <h1 id="trip-title">Explore ${place} <span>${t.emphasis}.</span></h1>
          <p>${t.intro}</p>
          <button type="button" class="trip-try" data-try>Try a sample quest ${arrow}</button>
        </div>
        <section class="trip-sample" hidden>
          <button type="button" data-return>${arrow} Back</button>
          <h2 tabindex="-1" id="sample-title">${t.name}</h2>
          <p>${t.directions}</p>
          ${key === 'photo' ? '<label class="trip-color">Pick a color <select>' +
            colors.map(c => '<option>' + c + '</option>').join('') + '</select></label>' : ''}
          <fieldset><legend>${t.task}</legend><div class="trip-checks">
            ${t.labels.map(label => `<label><input type="checkbox"><span>${label}</span></label>`).join('')}
          </div></fieldset>
          <p class="trip-count" role="status"></p>
        </section>
        <div class="trip-offer">${action}${detail ? '<p>' + detail + '</p>' : ''}${info}</div>
      </div>
    </section>`;
  }
  function bind(root) {
    const box = root.querySelector('.journey');
    if (!box) return;
    const intro = box.querySelector('[data-intro]');
    const panel = box.querySelector('.trip-sample');
    const start = box.querySelector('[data-try]');
    const heading = panel.querySelector('h2');
    const labels = panel.querySelectorAll('input');
    const t = trips[box.dataset.trip];
    function progress() {
      const count = [...labels].filter(el => el.checked).length;
      const done = count === labels.length;
      panel.querySelector('[role=status]').textContent =
        count + ' of ' + labels.length + ' ' + t.unit + (done && t.question ? ' · ' + t.question : '');
      box.classList.toggle('trip-done', done);
    }
    function show(sample) {
      box.classList.toggle('trying', sample);
      intro.hidden = sample;
      panel.hidden = !sample;
      box.setAttribute('aria-labelledby', sample ? 'sample-title' : 'trip-title');
      (sample ? heading : start).focus({ preventScroll: true });
      const anchor = sample ? panel : box;
      if (anchor.getBoundingClientRect().top < 0 || anchor.getBoundingClientRect().bottom > innerHeight)
        anchor.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    start.addEventListener('click', () => show(true));
    panel.querySelector('[data-return]').addEventListener('click', () => show(false));
    panel.addEventListener('change', progress);
    progress();
  }
  const picture = key => '/cities/explore/' + trips[key].picture;
  window.SideQuestJourneys = Object.freeze({ select, render, bind, picture });
  const page = document.querySelector('main[data-app-trip]');
  if (page && Object.hasOwn(trips, page.dataset.appTrip)) {
    if (location.search && location.protocol !== 'file:') history.replaceState(null, '', location.pathname);
    const store = page.querySelector('a').outerHTML;
    page.innerHTML = render(page.dataset.appTrip, {
      action: store,
      detail: 'Pick a quest in the SideQuest app and save the memory in your Journal.',
    });
    bind(page);
  }
})();

// Explicit public projection. Never serialize locations, quest IDs, directions or
// the player's complete manifests into the public storefront.
(() => {
  function pack(id, heroTitle, scope, area, preview, title, activity) {
    const local = scope === 'local';
    return {
      id,
      heroTitle,
      scope,
      area,
      count: 10,
      duration: local ? '10–30 min' : '15–25 min',
      plan: local ? '2 walking chapters' : '3 separate outings',
      travel: local ? '' : 'Walking + transit',
      coverUrl: '/cities/assets/' + preview + '.jpg',
      title,
      activity,
    };
  }
  window.CityEditions = {
    'new-york': {
      id: 'new-york',
      title: 'New York City',
      country: 'United States',
      currency: 'USD',
      packs: [
        {
          ...pack('new-york-landmarks-and-city-life', 'Landmarks and City Life', 'citywide',
            'Across New York', 'nyc-wide', 'Bridge Lines', 'Make a small composition from cables and stone.'),
          duration: '10–30 min', plan: '3 chapters',
        },
        {
          ...pack('new-york-central-park', 'A Day Inside Central Park', 'local',
            'Central Park', 'nyc-local', 'Five Lines',
            'Draw it with only five lines.'),
          duration: '15–30 min', plan: '3 walking chapters',
        },
      ],
    },
    krakow: {
      id: 'krakow',
      title: 'Kraków',
      country: 'Poland',
      currency: 'USD',
      packs: [
        pack(
          'krakow-citywide-gardens-and-new-angles',
          'Gardens and New Angles',
          'citywide',
          'Across Kraków',
          'krakow-citywide-2',
          'Meadow Layers',
          'Find three distances in one open view.',
        ),
        pack(
          'krakow-rooflines-and-river-notes',
          'Rooflines and River Notes',
          'local',
          'Old Town & riverside',
          'krakow-local-2',
          'One Window, Two Moods',
          'Give a detail two different beginnings.',
        ),
      ],
    },
    vienna: {
      id: 'vienna',
      title: 'Vienna',
      country: 'Austria',
      currency: 'USD',
      packs: [
        pack(
          'vienna-citywide-circles-fragments-and-open-space',
          'Circles, Fragments and Open Space',
          'citywide',
          'Across Vienna',
          'vienna-citywide-3',
          'Square Notes',
          'Collect three edges around a street corner.',
        ),
        pack(
          'vienna-between-ornament-and-pause',
          'Between Ornament and Pause',
          'local',
          'Old town, Ring & Karlsplatz',
          'vienna-local-2',
          'Two Buildings, One Conversation',
          'Let a quiet facade answer a more elaborate neighbour.',
        ),
      ],
    },
  };
})();

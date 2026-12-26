/* Public area geometry from the published City Edition catalog, checked 2026-12-21.
 * Broad shading replaces individual quest anchors. Source-scale geography is
 * retained, with selected readable area labels. Street and venue labels are omitted.
 * Vienna districts verified against wien.info's Hietzing and Prater pages.
 */
(() => {
  'use strict';
  const data = {};
  let serial = 0;
  const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
  function selected(cityId, scope) {
    if (!Object.hasOwn(data, cityId) || !['citywide', 'local'].includes(scope)) return null;
    return data[cityId][scope];
  }
  function render(cityId, scope) {
    const frame = selected(cityId, scope);
    if (!frame) return '';
    const id = 'sq-coverage-' + (++serial);
    const title = data[cityId].title;
    const g = frame.geometry;
    const areas = frame.areas.join(', ');
    const scale = frame.scale;
    const distance = scale.meters >= 1000 ? scale.meters / 1000 + ' km' : scale.meters + ' m';
    const scopeName = scope === 'citywide' ? 'Citywide' : 'Local';
    return '<figure class="city-coverage city-coverage--' + scope + '" aria-label="' + escape(scopeName + ' pack coverage in ' + title) + '">' +
      '<div class="city-coverage__frame"><svg class="city-coverage__map" viewBox="0 0 376 320" role="img" aria-label="' + escape('Approximate coverage. ' + areas + '. Scale ' + distance + '.') + '">' +
      '<defs><radialGradient id="' + id + '" cx="50%" cy="50%" r="50%"><stop offset="0" class="city-coverage__stop-core"/><stop offset=".45" class="city-coverage__stop-middle"/><stop offset=".74" class="city-coverage__stop-edge"/><stop offset="1" class="city-coverage__stop-outside"/></radialGradient></defs>' +
      '<path class="city-coverage__land" d="' + g.land + '"/><path class="city-coverage__roads" d="' + g.roads + '"/><path class="city-coverage__main-road" d="' + g.mainRoads + '"/><path class="city-coverage__waterways" d="' + g.waterways + '"/><path class="city-coverage__water" fill-rule="evenodd" d="' + g.water + '"/>' +
      '<g fill="url(#' + id + ')">' + frame.regions.map(([x,y,rx,ry,rotation]) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + rotation + ' ' + x + ' ' + y + ')"/>').join('') + '</g>' +
      '<g class="city-coverage__labels" aria-hidden="true">' + frame.labels.map(([x,y,text])=>'<text x="' + x + '" y="' + y + '">' + escape(text) + '</text>').join('') + '</g>' +
      '<g class="city-coverage__scale" aria-hidden="true"><rect x="12" y="271" width="' + Math.max(76,scale.pixels+20) + '" height="39" rx="8"/><path d="M22 295v5h' + scale.pixels + 'v-5"/><text x="22" y="289">' + escape(distance) + '</text></g>' +
      '<g class="city-coverage__north" aria-hidden="true"><rect x="336" y="12" width="28" height="47" rx="9"/><path d="M350 34V21m-6 7 6-7 6 7"/><text x="350" y="51">N</text></g>' +
      '</svg></div><figcaption class="city-coverage__footer"><span class="city-coverage__legend"><span aria-hidden="true"></span>Approximate coverage</span>' +
      (data[cityId].credits ?? [['© OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright']]).map(([label, url]) =>
        '<a href="' + escape(url) + '" target="_blank" rel="noopener noreferrer">' + escape(label) + '</a>').join('') + '</figcaption></figure>';
  }
  window.CityCoverage = Object.freeze({
    render,
    add(cityId, frames) { data[cityId] = frames; },
    areas(cityId, scope) { return selected(cityId, scope)?.areas.slice() ?? []; },
  });
})();

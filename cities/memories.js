/* Private capture drafts and one rendered image for the Journal and export. */
(() => {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const DAY = 86400000;
  const draftAge = 7 * DAY;
  const imageLimit = 30 * 1024 * 1024;
  const cards = new Map();
  let logoUrl = '/cities/assets/logo.png';
  let activeOwner = null;
  let cardEpoch = 0;
  let database;
  const draftKey = (owner, pack, quest) => JSON.stringify([owner, pack, quest]);
  const validOwner = (owner) => typeof owner === 'string' && owner.length > 0 && owner.length < 200;
  function openDatabase() {
    if (!database) database = new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(Error('Draft storage unavailable'));
      const r = indexedDB.open('sidequest-city-memory-drafts-v1', 1);
      r.onupgradeneeded = () => {
        const s = r.result.createObjectStore('drafts', { keyPath: 'key' });
        s.createIndex('owner', 'owner');
      };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      r.onblocked = () => reject(Error('Draft storage unavailable'));
    }).catch((error) => { database = null; throw error; });
    return database;
  }
  async function transaction(write, action) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('drafts', write ? 'readwrite' : 'readonly');
      let result;
      try { const r = action(tx.objectStore('drafts')); if (r) r.onsuccess = () => { result = r.result; }; }
      catch (e) { tx.abort(); reject(e); return; }
      tx.oncomplete = () => resolve(result);
      tx.onabort = tx.onerror = () => reject(tx.error || Error('Draft storage unavailable'));
    });
  }
  async function listDrafts(owner) {
    if (!validOwner(owner)) return [];
    const rows = await transaction(true, (s) => {
      // Purge expired drafts on every visit, even if the abandoned quest is never reopened.
      const cursor=s.openCursor(), cutoff=Date.now()-draftAge;
      cursor.onsuccess=()=>{const item=cursor.result;if(item){if(item.value.updated<=cutoff)item.delete();item.continue();}};
      return s.index('owner').getAll(owner);
    });
    return (rows || []).filter((r) => r.updated > Date.now() - draftAge)
      .sort((a, b) => b.updated - a.updated)
      .map(({ pack, quest, updated }) => ({ packId: pack, questId: quest, updated }));
  }
  async function clearAccount(owner) {
    if (!validOwner(owner)) return;
    cards.forEach((c) => { c.then((r) => URL.revokeObjectURL(r.url)).catch(() => {}); });
    cards.clear();
    cardEpoch++;
    activeOwner = null;
    await transaction(true, (s) => {
      const r = s.index('owner').openKeyCursor(owner);
      r.onsuccess = () => { const c = r.result; if (c) { s.delete(c.primaryKey); c.continue(); } };
    });
  }
  function setOwner(owner) {
    if (activeOwner === owner) return;
    for (const entry of cards.values()) entry.then((r) => URL.revokeObjectURL(r.url)).catch(() => {});
    cards.clear();
    cardEpoch++;
    activeOwner = owner;
  }
  const initialCrop = () => ({ zoom: 1, x: 50, y: 50 });
  const bounded = (v, min, max, fallback) => Number.isFinite(Number(v)) ? Math.max(min, Math.min(max, Number(v))) : fallback;
  function cropRect(width, height, crop = initialCrop()) {
    const size = Math.min(width, height) / bounded(crop.zoom, 1, 3, 1);
    return { size, x: (width - size) * bounded(crop.x, 0, 100, 50) / 100, y: (height - size) * bounded(crop.y, 0, 100, 50) / 100 };
  }
  function picture(src) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => im.naturalWidth > 0 ? resolve(im) : reject(Error('Could not read photo.'));
      im.onerror = () => reject(Error('Could not read photo. Choose another image.'));
      if (new URL(src, location).origin !== location.origin) im.crossOrigin = 'anonymous';
      im.src = src;
    });
  }
  async function sourceFile(file) {
    if (!file) return null;
    if (file.size > imageLimit) throw Error('Choose an image under 30 MB.');
    if (file.type && !file.type.startsWith('image/')) throw Error('Choose an image.');
    const object = URL.createObjectURL(file);
    try {
      const im = await picture(object);
      if (im.naturalWidth * im.naturalHeight > 50000000) throw Error('Choose a smaller photo.');
      const ratio = Math.min(1, 1800 / Math.max(im.naturalWidth, im.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(im.naturalWidth * ratio);
      canvas.height = Math.round(im.naturalHeight * ratio);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.82);
    } finally { URL.revokeObjectURL(object); }
  }
  function captureHTML() {
    return '<div class="memory-capture" id="photo-area">' +
      '<div class="memory-pickers"><label class="memory-picker"><span>Take a selfie</span><input id="photo-selfie" type="file" accept="image/*" capture="user" aria-label="Take a selfie"></label>' +
      '<label class="memory-picker"><span>Choose a photo</span><input id="photo" type="file" accept="image/*" aria-label="Choose a photo"></label></div>' +
      '<div class="memory-edit" hidden><canvas class="photo-preview" width="1000" height="1000" role="img" aria-label="Polaroid photo crop"></canvas>' +
      '<div class="memory-crop-controls"><label>Zoom<input type="range" name="crop-zoom" min="1" max="3" step="0.02" value="1"></label>' +
      '<label>Horizontal position<input type="range" name="crop-x" min="0" max="100" step="1" value="50"></label>' +
      '<label>Vertical position<input type="range" name="crop-y" min="0" max="100" step="1" value="50"></label></div>' +
      '<button class="primary" type="button" data-memory-action="confirm">Use this crop</button>' +
      '<button class="secondary" type="button" data-memory-action="adjust" hidden>Adjust crop</button>' +
      '<div class="memory-photo-actions"><button class="text-button" type="button" data-memory-action="retake">Retake selfie</button>' +
      '<button id="remove-photo" class="text-button" type="button" data-memory-action="remove">Remove photo</button></div></div>' +
      '<p class="memory-draft-status smallprint" role="status" aria-live="polite"></p></div>' +
      '<label class="field">Add a reflection<textarea name="reflection" maxlength="2000" rows="3" placeholder="What did you notice?"></textarea></label>';
  }
  function mountCapture(root, options) {
    const { ownerId, packId, quest, onError = () => {}, onChange = () => {} } = options;
    if (!validOwner(ownerId) || !packId || !quest?.id) throw Error('Sign in to save a memory.');
    const holder = root.querySelector('#photo-area'), note = root.querySelector('[name=reflection]');
    if (!holder || !note) throw Error('Capture controls unavailable');
    const controls = holder.querySelector('.memory-crop-controls');
    const edit = holder.querySelector('.memory-edit');
    const canvas = holder.querySelector('canvas');
    const status = holder.querySelector('.memory-draft-status');
    const key = draftKey(ownerId, packId, quest.id);
    let model = { source: null, photo: null, reflection: '', crop: initialCrop() };
    let currentImage = null, disposed = false, cleared = false, imageVersion = 0, serial = Promise.resolve(), loading = true, picking = false, saveTimer;
    note.disabled = true;
    holder.querySelectorAll('input').forEach((input) => { input.disabled = true; });
    function draw() {
      if (disposed || !currentImage) return;
      const ctx = canvas.getContext('2d'), { x, y, size } = cropRect(currentImage.naturalWidth, currentImage.naturalHeight, model.crop);
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(currentImage, x, y, size, size, 0, 0, canvas.width, canvas.height);
    }
    function announce() { onChange({ photo: model.photo, reflection: model.reflection, pendingCrop: !!model.source && !model.photo }); }
    function show() {
      if (disposed) return;
      edit.hidden = !model.source;
      controls.hidden = !!model.photo;
      holder.querySelector('[data-memory-action=confirm]').hidden = !!model.photo;
      holder.querySelector('[data-memory-action=adjust]').hidden = !model.photo;
      for (const k of ['zoom', 'x', 'y']) holder.querySelector('[name=crop-' + k + ']').value = model.crop[k];
      draw(); announce();
    }
    function persist() {
      clearTimeout(saveTimer);
      if (cleared || loading) return serial;
      const row = { key, owner: ownerId, pack: packId, quest: quest.id, updated: Date.now(), ...model };
      serial = serial.catch(() => {}).then(() => cleared ? undefined : transaction(true, (s) =>
        row.source || row.reflection ? s.put(row) : s.delete(key))).then(() => {
        if (!disposed) status.textContent = row.source || row.reflection ? 'Draft saved on this device.' : '';
      }).catch(() => { if (!disposed) status.textContent = 'Draft could not be saved on this device. Keep this page open until you save your quest.'; });
      return serial;
    }
    function schedule() { if (!disposed) { status.textContent = 'Saving draft…'; clearTimeout(saveTimer); saveTimer = setTimeout(persist, 200); } }
    const ready = (async () => {
      try {
        const row = await transaction(false, (s) => s.get(key));
        if (disposed) return;
        if (row?.owner === ownerId && row.updated > Date.now() - draftAge) {
          model = { source: typeof row.source === 'string' && /^data:image\/jpeg;base64,/.test(row.source) ? row.source : null,
            photo: typeof row.photo === 'string' && /^data:image\/jpeg;base64,/.test(row.photo) ? row.photo : null,
            reflection: String(row.reflection || '').slice(0, 2000), crop: row.crop || initialCrop() };
          if (model.source) currentImage = await picture(model.source);
          if (!disposed) { note.value = model.reflection; status.textContent = 'Draft restored.'; show(); }
        } else if (row) await transaction(true, (s) => s.delete(key));
      } catch { if (!disposed) status.textContent = 'Draft storage is unavailable. Keep this page open until you save your quest.'; }
      finally { loading = false; if (!disposed) { note.disabled = false; holder.querySelectorAll('input').forEach((input) => { input.disabled = false; }); } }
    })();
    async function change(e) {
      if (!['photo', 'photo-selfie'].includes(e.target.id)) return;
      const file = e.target.files?.[0];
      if (!file) return;
      const generation = ++imageVersion;
      picking = true;
      onError(''); status.textContent = 'Preparing photo…';
      try {
        const source = await sourceFile(file), im = await picture(source);
        if (disposed || generation !== imageVersion) return;
        model.source = source; model.photo = null; model.crop = initialCrop(); currentImage = im;
        show(); await persist();
      } catch (error) {
        if (!disposed && generation === imageVersion) { onError(error.message); status.textContent = 'Choose another photo or add a field note.'; }
      } finally { e.target.value = ''; if (generation === imageVersion) picking = false; }
    }
    function input(e) {
      if (e.target === note) { model.reflection = note.value; announce(); schedule(); return; }
      const key = e.target.name?.match(/^crop-(zoom|x|y)$/)?.[1];
      if (key) { model.crop[key] = +e.target.value; model.photo = null; draw(); schedule(); }
    }
    async function click(e) {
      const target = e.target.closest('[data-memory-action]');
      if (!target) return;
      const action = target.dataset.memoryAction;
      if (action === 'retake') { holder.querySelector('#photo-selfie').click(); return; }
      if (action === 'confirm' && currentImage) {
        draw(); model.photo = canvas.toDataURL('image/jpeg', 0.84); onError('');
      }
      if (action === 'adjust') model.photo = null;
      if (action === 'remove') { imageVersion++; picking = false; model.source = model.photo = currentImage = null; model.crop = initialCrop(); }
      show(); await persist();
    }
    function hiding() { if (document.hidden) persist(); }
    holder.addEventListener('change', change); root.addEventListener('input', input); holder.addEventListener('click', click);
    document.addEventListener('visibilitychange', hiding);
    const controller = {
      ready,
      async flush() { await ready; return persist(); },
      value() {
        if (loading) throw Error('Please wait for your draft.');
        if (picking) throw Error('Please wait for your photo.');
        if (model.source && !model.photo) throw Error('Confirm the photo crop before saving.');
        return { photoDataUrl: model.photo || undefined, reflection: model.reflection.trim() };
      },
      async clear() {
        cleared = true; clearTimeout(saveTimer); imageVersion++;
        await serial.catch(() => {});
        await transaction(true, (s) => s.delete(key)).catch(() => {});
      },
      destroy() {
        const done = persist(); disposed = true; imageVersion++; clearTimeout(saveTimer);
        holder.removeEventListener('change', change); root.removeEventListener('input', input); holder.removeEventListener('click', click);
        document.removeEventListener('visibilitychange', hiding);
        return done;
      },
    };
    return controller;
  }
  const dateText = (c) => {
    const date = new Date(c.completedAt);
    return Number.isNaN(+date) ? '' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };
  const cardKey = (q, c) => JSON.stringify([activeOwner, q.id, q.title, c.photoUrl || '', c.photoUrl ? '' : c.reflection, c.completedAt]);
  function safePhoto(src) {
    if (typeof src !== 'string') return false;
    if (/^data:image\/jpeg;base64,/.test(src)) return true;
    try { const url = new URL(src, location.href); return SideQuestStore.ownPhoto(url); }
    catch { return false; }
  }
  function wrapText(ctx, text, maxWidth) {
    const result = [];
    for (const paragraph of String(text).split('\n')) {
      let line = '';
      for (const word of paragraph.split(/\s+/)) {
        let rest = word;
        if (line && ctx.measureText(line + ' ' + word).width > maxWidth) { result.push(line); line = ''; }
        while (ctx.measureText(rest).width > maxWidth) {
          let i = 1;
          while (i < rest.length && ctx.measureText(rest.slice(0, i + 1)).width <= maxWidth) i++;
          if (line) { result.push(line); line = ''; }
          result.push(rest.slice(0, i)); rest = rest.slice(i);
        }
        line += (line ? ' ' : '') + rest;
      }
      result.push(line);
    }
    return result;
  }
  async function prepareCard(q, c) {
    const key = cardKey(q, c);
    if (cards.has(key)) return cards.get(key);
    const epoch = cardEpoch;
    const pending = (async () => {
      await document.fonts?.ready;
      const canvas = document.createElement('canvas');
      canvas.width = 960; canvas.height = 1160;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fffdf1'; ctx.fillRect(0, 0, 960, 1160);
      ctx.fillStyle = '#ebe4f5'; ctx.fillRect(32, 32, 896, 896);
      if (c.photoUrl) {
        if (!safePhoto(c.photoUrl)) throw Error('Photo unavailable');
        const im = await picture(c.photoUrl), side = Math.min(im.naturalWidth, im.naturalHeight);
        ctx.drawImage(im, (im.naturalWidth - side) / 2, (im.naturalHeight - side) / 2, side, side, 32, 32, 896, 896);
      } else {
        ctx.fillStyle = '#3a2a78'; ctx.font = '700 36px system-ui';
        const full = String(c.reflection || 'Quest completed.');
        const lines = wrapText(ctx, full, 780);
        const excerpt = lines.slice(0, 16);
        if (lines.length > 16) excerpt[15] = excerpt[15].slice(0, -2) + '…';
        let y = 130 + Math.max(0, (700 - excerpt.length * 44) / 2);
        excerpt.forEach((line) => { ctx.fillText(line, 90, y); y += 44; });
      }
      ctx.fillStyle = '#080936'; let font = 42, lines;
      do { ctx.font = '850 ' + font + 'px system-ui'; lines = wrapText(ctx, q.title, 640); if (lines.length <= 3) break; font -= 2; } while (font > 26);
      if (lines.length > 3) { lines = lines.slice(0, 3); lines[2] = lines[2].slice(0, -2) + '…'; }
      lines.forEach((line, i) => ctx.fillText(line, 48, 975 + i * (font + 4)));
      ctx.fillStyle = '#625b78'; ctx.font = '28px system-ui'; ctx.fillText(dateText(c), 48, 1125);
      const logo = await picture(logoUrl);
      const logoWidth = 205, logoHeight = logo.naturalHeight / logo.naturalWidth * logoWidth;
      ctx.drawImage(logo, 707, 1125 - logoHeight, logoWidth, logoHeight);
      const blob = await new Promise((resolve, reject) => canvas.toBlob((b) => b ? resolve(b) : reject(Error('Export unavailable')), 'image/png'));
      if (epoch !== cardEpoch) throw Error('Account changed');
      const file = new File([blob], 'sidequest-memory.png', { type: 'image/png' });
      return { blob, file, url: URL.createObjectURL(blob) };
    })();
    cards.set(key, pending);
    pending.catch(() => { if (cards.get(key) === pending) cards.delete(key); });
    return pending;
  }
  function cardHTML(q, c) {
    // The serialized record stays only in the authenticated DOM for hydration.
    const data = JSON.stringify({ q: { id: q.id, title: q.title }, c });
    return '<figure class="polaroid memory-polaroid" data-memory-card="' + esc(data) + '"><div class="memory-card-loading" role="status">' +
      esc(q.title) + '<span>' + esc(dateText(c)) + '</span></div></figure>';
  }
  async function hydrateCards(root) {
    await Promise.all([...root.querySelectorAll('[data-memory-card]')].map(async (node) => {
      const data = node.dataset.memoryCard;
      if (!data || node.dataset.memoryLoaded) return;
      try {
        const { q, c } = JSON.parse(data), r = await prepareCard(q, c);
        if (!node.isConnected || node.dataset.memoryCard !== data) return;
        const im = new Image(); im.src = r.url;
        im.alt = [q.title, dateText(c), c.photoUrl ? 'Your quest photo' : String(c.reflection || 'Quest completed.')].filter(Boolean).join('. ');
        await im.decode();
        if (!node.isConnected || node.dataset.memoryCard !== data) return;
        node.replaceChildren(im); node.dataset.memoryLoaded = 'true';
      } catch { const loading = node.querySelector('.memory-card-loading'); if (loading) loading.textContent = 'Could not load this memory. Try again.'; }
    }));
  }
  async function download(q, c) {
    const r = await prepareCard(q, c), a = document.createElement('a');
    a.href = r.url; a.download = 'sidequest-memory.png'; a.click();
  }
  async function share(q, c) {
    // prepareCard is cached during rendering, keeping the user activation for share().
    const r = await prepareCard(q, c);
    if (navigator.canShare?.({ files: [r.file] })) { await navigator.share({ files: [r.file], title: q.title }); return; }
    await download(q, c);
  }
  function configure(options) {
    const next = options?.logoUrl;
    if (typeof next !== 'string' || !(/^data:image\/png;base64,/.test(next) || next === '/cities/assets/logo.png')) throw Error('Invalid logo');
    logoUrl = next;
  }
  window.CityMemories = Object.freeze({ configure, captureHTML, mountCapture, listDrafts, clearAccount, setOwner, cardHTML, hydrateCards, prepareCard, share, download, cropRect });
})();

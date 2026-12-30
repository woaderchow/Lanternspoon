/* Pictures. Every one is an original PNG, scaled smoothly by the browser and never re-encoded. */
'use strict';
const artSrc = id => id.includes('/') ? `${id}.webp?v=${ART_VERSION}` : ART_IDS.has(id) ? `assets/${id}.png?v=${ART_VERSION}` : `world/${id}.${/^(card|land)_/.test(id) ? 'jpg' : 'webp'}?v=${ART_VERSION}`;
const thumb = id => ART_IDS.has(id) ? id : 'thumbs/' + id;
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const picSeen = new Map(); /* the same tag is asked for on every redraw, so each is built once */
const pic = (id, alt = '', cls = 'pic') => { const k = id + '|' + alt + '|' + cls; let h = picSeen.get(k); if (!h) picSeen.set(k, h = `<img class="${cls}" src="${artSrc(id)}" alt="${esc(alt)}" draggable="false" decoding="async">`); return h; };
const icon = Object.fromEntries(Object.entries({ energy: 'energy', coins: 'coin', gems: 'gem', tickets: 'ticket', thread: 'thread', chest: 'chest', pack: 'pack', part: 'part', egg: 'egg', hammer: 'hammer' }).map(([k, f]) => [k, () => pic('ui_' + f, '', 'ic')]));

/* Restaurant: nine pictures on one 1536 by 1024 canvas, stacked back to front */
const sceneIds = (stage, done) => ['base', ...RENOS.map(r => r[0]).filter(k => done.includes(k))].map(k => `scene_${STAGES[stage].id}_${k}`);
const sceneHTML = (stage, done, fresh) => `<div class="scene" role="img" aria-label="${esc(STAGES[stage].name)}">${sceneIds(stage, done).map(id => pic(id, '', fresh && id.endsWith('_' + fresh) ? 'fresh' : '')).join('')}</div>`;

/* Loading: a few at a time, each picture once, with quiet retries */
const Art = (() => {
  const seen = new Map(), queue = []; let busy = 0;
  const load = (id, tries = 0) => new Promise(ok => { const i = new Image(); i.onload = () => ok(true); i.onerror = () => tries < 2 ? setTimeout(() => load(id, tries + 1).then(ok), 600 * (tries + 1)) : ok(false); i.src = artSrc(id); });
  function pump() { while (busy < 6 && queue.length) { const [id, ok] = queue.shift(); busy++; load(id).then(r => { busy--; if (!r) seen.delete(id); ok(r); pump(); }); } }
  const want = (ids, first) => Promise.all([...new Set(ids)].filter(id => typeof id === 'string' && id).map(id => { if (!seen.has(id)) seen.set(id, new Promise(ok => { queue[first ? 'unshift' : 'push']([id, ok]); })); pump(); return seen.get(id); }));
  addEventListener('error', e => { const t = e.target; if (t.tagName !== 'IMG' || (t.dataset.r | 0) > 2) return; t.dataset.r = (t.dataset.r | 0) + 1; const s = t.src; setTimeout(() => { t.src = ''; t.src = s; }, 700 * t.dataset.r); }, true);
  return { want, seen };
})();

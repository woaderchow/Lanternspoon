/* Drawing, touch and sound */
'use strict';
{
  const BUILD = +(document.currentScript?.src.match(/[?&]v=(\d+)/)?.[1] || 0);
  const $ = q => document.querySelector(q), S = () => G.S;
  const board = $('#board'), fx = $('#fx'), modal = $('#modal');
  let fresh = null, freshReno = '', sel = -1, lastTouch = Date.now(), sheet = null, tab = 'items', tinSel = -1;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* ---------- pictures ---------- */
  const foodArt = (c, l) => CHAINS[c].items[l - 1][1] || `item_${c}_${l}`;
  const foodPic = (c, l) => pic(foodArt(c, l), CHAINS[c].items[l - 1][0]);
  const dishPic = id => pic(RECIPES[id].art, RECIPES[id].name);
  const genPic = c => pic(GENS[c].art || 'gen_' + c, GENS[c].name);
  /* The snackling as it is now: its species, and sometimes a rare coat */
  const palArt = (id, st = G.grown(id) || 0) => G.form(id) + (S().look[id] ? '_rare' : '');
  const palName = id => CREATURES[G.form(id)].name;
  const palPic = id => pic(palArt(id), palName(id));
  /* Gentle idle motion for standard coats at small sizes. Rare coats keep their own still. */
  const palLive = id => S().look[id] || calm ? palPic(id) : `<span class="live" role="img" aria-label="${esc(palName(id))}" style="background-image:url(${artSrc('motion/' + G.form(id) + '_idle')});animation-delay:-${(id.length * 37 % 23) / 10}s"></span>`;
  const guest = (who, glad) => { if (who.startsWith('h:')) { const id = who.slice(2); return { name: palName(id), pal: 1, face: palLive(id) }; } const f = folkOf(who); return { name: f.name, face: pic(`${f.id}_${glad && f.faces.includes('delight') ? 'delight' : 'portrait'}`, f.name) }; };
  const wantPic = w => w.dish ? dishPic(w.dish) : foodPic(w.c, w.l);
  const tint = c => CHAINS[c].tint;
  function itemHTML(it, i) {
    if (it.t === 'f') return `<div class="it ${needed(it) ? 'need' : ''}">${foodPic(it.c, it.l)}${CHAINS[it.c].use ? `<span class="lv">${it.l}</span>` : ''}</div>`;
    if (it.t === 'd') return `<div class="it dish ${needed(it) ? 'need' : ''}">${dishPic(it.c)}</div>`;
    if (it.t === 'b') return `<div class="it">${icon.chest()}<span class="lv">${it.n}</span></div>`.replace('class="ic"', 'class="pic"');
    if (it.t === 'g') return `<div class="it ${it.l < GEN_MIN ? 'part' : 'gen'}">${genPic(it.c)}<span class="lv">${it.l}</span>${it.l < GEN_MIN ? `<span class="bolt">${icon.part()}</span>` : ''}${it.x ? `<span class="xp"><i style="width:${it.x / G.nextUnits(it) * 100}%"></i></span>` : ''}</div>`;
    const left = it.cook ? it.end - Date.now() : 0;
    return `<div class="it ware">${pic('ware_' + it.c, WARES[it.c].name)}${it.cook ? left > 0 ? `<span class="timer"><i data-t="${i}"></i></span>` : `<span class="rdy">${dishPic(it.cook)}</span>` : it.in.length ? `<span class="inside">${it.in.map(([c, l]) => foodPic(c, l)).join('')}</span>` : ''}</div>`;
  }
  let needSet = new Set();
  const keyOf = it => it.t === 'd' ? 'd' + it.c : it.c + it.l;
  const needed = it => needSet.has(keyOf(it));
  const giftHTML = r => `<span class="gift">${Object.keys(r).map(k => `<span>${icon[k]()} ${r[k]}</span>`).join('')}</span>`;
  const time = ms => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h > 47 ? `${Math.floor(h / 24)} days` : h ? `${h}h ${m}m` : m ? `${m}m ${s % 60}s` : `${s}s`; };

  /* ---------- main screen ---------- */
  const set = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
  function drawHud() {
    const s = S();
    set($('#hud'), `<div class="day num">Day ${s.day}<small>${s.dayServed} of ${s.dayTotal} served</small></div>
      <button class="res num" data-a="shop" aria-label="Energy">${icon.energy()}<span id="en">${s.energy}</span><small id="ew"></small></button>
      <div class="res num">${icon.coins()}${s.coins}</div><button class="res num" data-a="shop" aria-label="Gems">${icon.gems()}${s.gems}</button>
      <button class="gear" data-a="settings" aria-label="Settings"><i></i><i></i><i></i></button>`);
  }
  let scenery = false; /* the big paintings wait until the board can be played */
  const ahead_ = () => G.venueDone() ? S().open.find(v => !G.venueDone(v) && G.canTravel(v)) : null;
  function drawCustomers() {
    const s = S(), el = $('#customers'), x = el.scrollLeft;
    const html = s.dayDone ? `<div class="closed"><div class="big">Every table is happy</div><button class="btn ${ahead_() ? 'alt' : 'ok'}" data-a="endday">Close up for the night</button>${ahead_() ? `<button class="btn ok" data-a="travel" data-w="${ahead_()}">Travel to ${STAGES[VENUE[ahead_()]].name}</button>` : ''}</div>`
      : s.orders.map(o => ({ o, r: G.readiness(o) })).map(({ o, r }) => { const all = !r.includes(-1), held = all && G.robs(o), ok = all && !held, f = guest(o.who, ok);
        return `<div class="cust ${ok ? 'ready' : ''}" data-o="${o.id}"><button class="face ${f.pal ? 'pal' : ''}" data-a="who" data-w="${o.who}" aria-label="About ${esc(f.name)}">${f.face}</button><div class="ask"><b>${f.name}</b><div class="wants">${o.wants.map((w, i) => `<button class="want ${r[i] >= 0 ? 'ok' : ''}" style="--t:${w.dish ? '#fff' : tint(w.c)}" data-a="want" data-o="${o.id}" data-i="${i}" aria-label="${w.dish ? RECIPES[w.dish].name : CHAINS[w.c].items[w.l - 1][0]}">${wantPic(w)}</button>`).join('')}</div>${held ? `<button class="pay hold" data-a="servenow" data-o="${o.id}" aria-label="Saved for ${esc(guest(held.who).name)}’s dish. Serve now anyway">Serve now</button>` : `<div class="pay">${icon.coins()}${o.coins}${o.extra ? Object.keys(o.extra).map(k => icon[k]()).join('') : ''}</div>`}</div></div>`; }).join('');
    if (el.dataset.h !== html) { el.dataset.h = html; const old = new Map([...el.querySelectorAll('.cust')].map(d => [d.dataset.o, d])), t = document.createElement('template'); t.innerHTML = html; const kids = [...t.content.children].map(d => { const o = old.get(d.dataset.o); return o && o.outerHTML === d.outerHTML ? o : d; }); el.replaceChildren(...kids); el.scrollLeft = x; }
    const bk = s.stage + s.renos.join(); if (scenery && $('#back').dataset.k !== bk) { $('#back').dataset.k = bk; $('#back').innerHTML = sceneHTML(s.stage, s.renos); }
  }
  /* Things to act on come first. When they appear or go, the row ignores taps for a moment so a quick finger never lands on a neighbour. */
  let chipKey = '', chipAt = 0, loose_ = 0;
  function drawEvents() {
    const s = S(), f = s.fever, L = G.ledgerReady(), sp = G.spares().length, parts = loose_ = G.looseParts(), acts = [], add = (k, h) => acts.push([k, h]);
    if (fresh) add('refresh', '<button class="chip fresh" data-a="refresh"><i></i>Refresh to update</button>');
    if (s.parcels.length) add('parcel', `<button class="chip go" data-a="parcel" aria-label="Unpack ${s.parcels.length} parcels">${icon.chest()} Unpack ${s.parcels.length}</button>`);
    if (parts) add('parts', `<button class="chip go" data-a="parts" aria-label="Use ${parts} loose ${parts === 1 ? 'part' : 'parts'}">${icon.part()} Use ${parts} ${parts === 1 ? 'part' : 'parts'}</button>`);
    if (sp >= 5) add('spares', `<button class="chip go" data-a="spares" aria-label="Sell ${sp} spare foods for ${G.spareCoins()} coins">Sell ${sp} spares ${icon.coins()}${G.spareCoins()}</button>`);
    if (navigator.standalone === false && !APP && s.tut > 2 && note('snacklings-home') !== '1') add('home', '<button class="chip fresh" data-a="home">Add to Home Screen</button>');
    if (L > 0) add('ledger', '<button class="chip go" data-a="ledger">Supper ledger</button>');
    if (f) add('fever', `<button class="chip hot" data-a="fever">Stove fever ${f.tier}<span class="bar"><i style="width:${f.tier > 2 ? 100 : f.pts / (4 + f.tier * 3) * 100}%"></i></span></button>`);
    const key = acts.map(x => x[0]).join(); if (key !== chipKey) { if (chipKey || key) chipAt = Date.now(); chipKey = key; $('#events').scrollLeft = 0; }
    $('#events').classList.toggle('busy', acts.length > 0);
    set($('#events'), acts.map(x => x[1]).join('') + `<button class="chip" data-a="map">Map</button><button class="chip" data-a="tin">${icon.thread()} <span class="wd">Button tin</span> ${s.thread}</button>${L > 0 ? '' : '<button class="chip" data-a="ledger"><span class="wd">Supper ledger</span><span class="sh">Ledger</span></button>'}<button class="chip" data-a="cards">${icon.pack()} Cards</button>`);
  }
  function drawNav() {
    const s = S(), r = G.nextReno(), goals = GOALS.filter(g => !s.goals.got[g.id] && (s.goals.n[g.id] || 0) >= g.n).length, nw = Object.keys(s.found).length - Object.keys(s.claimed).length;
    const b = (a, t, d) => `<button data-a="${a}">${pic('ui_nav_' + a, '', 'nv')}<span>${t}</span>${d || ''}</button>`, n = x => x ? `<span class="dot">${x}</span>` : '';
    set($('#nav'), b('house', 'Restaurant', (r && s.coins >= r.cost) || (s.dayDone && G.venueDone() && s.open.some(v => !G.venueDone(v))) ? `<span class="dot h">${icon.hammer()}</span>` : '') + b('book', 'Recipes', n(nw)) + b('shelf', 'Pantry', s.storage.length ? `<span class="dot" style="background:#2c6e86">${s.storage.length}</span>` : '') + b('helpers', 'Snacklings', n(s.choose.length)) + b('goals', 'Goals', n(goals)) + b('shop', 'Shop', n(G.shopState().gift ? 0 : 1)));
  }
  const cells = [];
  function buildBoard() { for (let i = 0; i < CELLS; i++) { const d = document.createElement('div'); d.className = 'cell' + ((i % COLS + Math.floor(i / COLS)) % 2 ? ' alt' : ''); d.dataset.i = i; board.append(d); cells.push(d); } }
  const cache = [];
  function drawBoard() {
    needSet = new Set(); S().orders.forEach(o => o.wants.forEach(w => { needSet.add(w.dish ? 'd' + w.dish : w.c + w.l); if (w.dish) RECIPES[w.dish].needs.forEach(([c, l]) => needSet.add(c + l)); }));
    S().board.forEach((it, i) => { const h = it ? itemHTML(it, i) : ''; if (cache[i] !== h) { cells[i].innerHTML = h; cache[i] = h; } cells[i].classList.toggle('sel', i === sel && !!it); });
  }
  function drawInfo() {
    const it = S().board[sel], el = $('#infoMain');
    if (!it && G.sold) { el.innerHTML = `<div class="t"><b>${G.sold.list.length > 1 ? `Sold ${G.sold.list.length}` : 'Sold'} for ${G.sold.n}</b>Changed your mind?</div><button class="btn alt" data-a="undo">Undo</button>`; return; }
    if (!it) { el.innerHTML = `<div class="t"><b>${G.stage().name}</b>Tap or hold a basket for ingredients, then drag matching pairs together.</div>`; return; }
    let n = '', d = '', b = '';
    if (it.t === 'f') { const c = CHAINS[it.c], nx = c.items[it.l]; n = c.items[it.l - 1][0]; d = it.c === 'egg' ? it.l < 4 ? 'Merge two alike. The fourth egg hatches.' : 'It is stirring! Tap again to hatch.' : c.use ? `Tap again to collect ${c.use[it.l - 1]}. Merge first for more.` : `<span class="cn">${c.name}, </span>step ${it.l} of ${c.items.length}. ${nx ? `Two make: ${nx[0]}` : 'Fully grown.'}`; }
    if (it.t === 'd') { n = RECIPES[it.c].name; d = 'Ready to serve.'; }
    if (it.t === 'b') { n = 'Treasure chest'; d = `Hold to empty it. ${it.n} left, no energy needed.`; }
    if (it.t === 'g') { const g = GENS[it.c]; n = `${g.name}, level ${it.l}`; d = it.l < GEN_MIN ? 'Drop it on its basket.' : it.x ? `${it.x} of ${G.nextUnits(it)} parts to level ${it.l + 1}. 1 energy a tap.` : g.region ? `${Object.keys(g.out).length} local foods. Picks what customers want.` : `Makes ${Object.keys(g.out).map(c => CHAINS[c].name.toLowerCase()).join(' and ')}. 1 energy a tap.`; }
    if (it.t === 'w') { const left = it.end - Date.now(); n = WARES[it.c].name; d = it.cook ? left > 0 ? `${WARES[it.c].verb} ${RECIPES[it.cook].name}, ${time(left)}` : 'Done! Tap to plate up.' : it.in.length ? (p => p && p.missing.length ? `For ${RECIPES[p.id].name}, still needs ${p.missing.map(([c, l]) => CHAINS[c].items[l - 1][0].toLowerCase()).join(' and ')}.` : p ? `Ready to finish ${RECIPES[p.id].name}.` : 'Tap to take an ingredient back out.')(G.rest(sel)) : 'Drag recipe ingredients in here.';
      b = it.cook && left > 0 ? `<button class="btn ok" data-a="skip">${icon.tickets()} ${S().tickets}</button>` : `<button class="btn alt" data-a="ware" data-w="${it.c}">Recipes</button>`; }
    const mini = (a, art, label, cls = '') => `<button class="mini ${cls}" data-a="${a}">${art}<span>${label}</span></button>`;
    if (it.t !== 'w' && it.t !== 'b') b = (it.t === 'f' && !CHAINS[it.c].use ? mini('uses', pic('ui_nav_book', '', 'nv'), 'Recipes', 'gold') : (it.c === 'en' || it.c === 'co') && G.boosters().length > 1 ? mini('collect', pic('ui_' + (it.c === 'en' ? 'energy' : 'coin'), '', 'nv'), `Take all ${G.boosters().length}`, 'gold') : it.t === 'g' && loose_ ? mini('parts', pic('ui_part', '', 'nv'), 'Use parts', 'gold') : '') + mini('store', pic('ui_nav_shelf', '', 'nv'), 'Store') + (G.canSell(sel) ? mini('sell', pic('ui_coin', '', 'nv'), `Sell ${G.sellPrice(it)}`) : '');
    el.innerHTML = `<div class="t ${(b.match(/class="mini/g) || []).length > 2 && it.t === 'g' ? 'snug' : ''}"><b>${n}</b><span>${d}</span></div>${b}`;
  }
  let queued = false;
  function draw() { queued = false; if (sel >= 0 && !S().board[sel]) sel = -1; drawHud(); drawCustomers(); drawEvents(); drawNav(); drawBoard(); drawInfo(); drawFill(); coach(); if (sheet) sheet(); autoServe(); tellHeld(); }
  /* Customers help themselves once their whole order is on the board. Waits while a piece is being dragged or a menu is open. */
  let serveT = 0; const readyOrder = () => S().dayDone ? null : S().orders.find(o => !G.readiness(o).includes(-1) && !G.robs(o));
  function autoServe() { if (serveT || !readyOrder()) return; serveT = setTimeout(() => { serveT = 0; if (dr || sheet || $('#boot:not(.off)')) return; const o = readyOrder(); if (o) G.serve(o.id); }, 550); }
  /* Say once why a ready customer is waiting */
  const told = new Set(); function tellHeld() { if (sheet || dr) return; S().orders.forEach(o => { if (told.has(o.id) || G.readiness(o).includes(-1)) return; const q = G.robs(o); if (!q) return; told.add(o.id); const w = q.wants.find(w => w.dish); toast(`Saved for the ${esc(RECIPES[w.dish].name.toLowerCase())} you can cook`); }); }
  /* A button on any started pot when the rest of its recipe is on the board */
  function drawFill() {
    set($('#fill'), S().board.map((w, i) => { const p = w && w.t === 'w' && G.rest(i); if (!p || p.missing.length || !p.used.length) return ''; const [x, y] = mid(i), c = cells[i].offsetWidth, half = Math.max(c * .62, 34), W = fx.offsetWidth;
      return `<button data-a="fill" data-i="${i}" style="left:${Math.min(W - half, Math.max(half, x))}px;top:${Math.min(fx.offsetHeight - 12, y + c * .47)}px" aria-label="Add the other ingredients for ${esc(RECIPES[p.id].name)}"><i></i>Add rest</button>`; }).join(''));
  }
  function fly(html, from, x, y, k) {
    if (calm) return; const a = cells[from].getBoundingClientRect(), d = document.createElement('div'); d.className = 'flying'; d.innerHTML = html; d.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`; document.body.append(d);
    const m = d.animate([{ transform: 'none' }, { transform: 'scale(1.35)', offset: .25 }, { transform: `translate(${x - a.left - a.width / 2}px,${y - a.top - a.height / 2}px) scale(.7)` }], { duration: 480, delay: k * 80, easing: 'ease-in-out', fill: 'both' }); m.onfinish = m.oncancel = () => d.remove();
  }
  function flyToGuest(o, from) {
    const card = $(`.cust[data-o="${o.id}"]`); if (!card) return; const v = $('#customers').getBoundingClientRect(), c = card.getBoundingClientRect(), keep = (n, a, b) => Math.min(b, Math.max(a, n));
    o.wants.forEach((w, k) => fly(wantPic(w), from[k], keep(c.left + c.width / 2, v.left + 40, v.right - 40), keep(c.top + c.height / 2, v.top + 30, v.bottom - 30), k));
  }
  const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };

  function fit() { const w = $('#boardWrap'), c = Math.floor(Math.min((w.clientWidth - 12) / COLS, (w.clientHeight - 12) / ROWS)); document.documentElement.style.setProperty('--cell', Math.max(18, c) + 'px'); }
  let fitT; const refit = () => { cancelAnimationFrame(fitT); fitT = requestAnimationFrame(() => { fit(); drawFill(); coach(); }); };
  new ResizeObserver(refit).observe($('#boardWrap')); addEventListener('resize', () => { refit(); setTimeout(refit, 250); }); addEventListener('orientationchange', () => { dropGhost(); refit(); });
  ['gesturestart', 'dblclick'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));

  /* ---------- tutorial ---------- */
  /* The first dish anyone orders gets one pointer, until its recipe has been opened */
  const firstDish = () => S().tipDish || S().day > 12 || S().dayDone || Object.keys(S().served).length || S().board.some(x => x && (x.t === 'd' || x.t === 'w' && x.cook)) ? null : S().orders.slice(0, 2).flatMap(o => o.wants).find(w => w.dish)?.dish;
  function coach() {
    const el = $('#coach'), t = S().tut; if (t > 2 && firstDish() && modal.hidden) { const v = $('#stage').getBoundingClientRect(); el.hidden = false; el.textContent = `Tap the ${RECIPES[firstDish()].name.toLowerCase()} to see how to cook it`; el.style.left = v.left + v.width / 2 + 'px'; el.style.maxWidth = v.width - 16 + 'px'; el.style.top = v.bottom + 6 + 'px'; return; }
    if (t > 2 || S().day > 1 || !modal.hidden) { el.hidden = true; return; }
    el.hidden = false; el.textContent = ['Tap the garden basket to pick vegetables', 'Drag one item onto its twin to merge them', 'Make what your customers want. They take it as soon as it is ready'][t];
    const r = board.getBoundingClientRect(); el.style.left = r.left + r.width / 2 + 'px'; el.style.maxWidth = r.width - 16 + 'px'; el.style.top = r.bottom - el.offsetHeight - 10 + 'px';
  }

  /* ---------- touch ---------- */
  let dr = null;
  const cellAt = (x, y) => { const r = board.getBoundingClientRect(), s = r.width / COLS, c = Math.floor((x - r.left) / s), w = Math.floor((y - r.top) / s); return c < 0 || w < 0 || c >= COLS || w >= ROWS ? -1 : w * COLS + c; };
  const lift = () => dr.type === 'touch' ? .78 : .55;
  function dropGhost() { if (!dr) return; const d = dr; dr = null; if (d.g) { d.g.remove(); cells[d.i].style.opacity = ''; cells[d.o]?.classList.remove('over'); } }
  board.addEventListener('pointerdown', e => {
    lastTouch = Date.now(); if (e.button > 0) return; const i = cellAt(e.clientX, e.clientY); if (i < 0) return;
    if (dr) { if (dr.g) return; const was = dr.i; dr = null; tap(was); } /* two quick fingers count as two taps */
    try { board.setPointerCapture(e.pointerId); } catch (x) {} dr = { i, x: e.clientX, y: e.clientY, id: e.pointerId, type: e.pointerType }; const me = dr;
    const again = () => { /* hold a basket to keep picking */
      const g = S().board[me.i]; if (dr !== me || me.g || sheet || !g || !(g.t === 'b' || g.t === 'g' && g.l >= GEN_MIN && S().energy >= 1) || S().board.every(Boolean)) return;
      me.held = 1; sel = me.i; g.t === 'b' ? G.tapChest(me.i) : G.tapGen(me.i); setTimeout(again, 170); };
    setTimeout(again, 400);
  });
  function follow() { /* once per frame, so it keeps pace with 120 Hz screens */
    if (!dr?.g) return; dr.wait = 0; const w = dr.w; dr.g.style.transform = `translate3d(${dr.px - w / 2}px,${dr.py - w * lift()}px,0)`;
    const o = cellAt(dr.px, dr.py); if (o !== dr.o) { cells[dr.o]?.classList.remove('over'); cells[o]?.classList.add('over'); dr.o = o; }
  }
  board.addEventListener('pointermove', e => {
    if (!dr || e.pointerId !== dr.id || !S().board[dr.i]) return; dr.px = e.clientX; dr.py = e.clientY;
    if (!dr.g && Math.hypot(dr.px - dr.x, dr.py - dr.y) > (dr.type === 'mouse' ? 5 : 9)) { dr.g = document.createElement('div'); dr.g.id = 'ghost'; dr.g.innerHTML = cells[dr.i].innerHTML; document.body.append(dr.g); dr.w = dr.g.offsetWidth; cells[dr.i].style.opacity = .25; sel = dr.i; drawInfo(); follow(); }
    else if (dr.g && !dr.wait) dr.wait = requestAnimationFrame(follow);
  });
  const end = e => {
    if (!dr || e.pointerId !== dr.id) return; if (dr.g && e.type === 'pointerup') { dr.px = e.clientX; dr.py = e.clientY; follow(); } const d = dr; dr = null;
    if (d.g) { d.g.remove(); cells[d.i].style.opacity = ''; cells[d.o]?.classList.remove('over'); if (e.type === 'pointerup' && d.o >= 0 && d.o !== d.i) { const r = G.drop(d.i, d.o); if (r) sel = d.o; } redraw(); return; }
    if (e.type === 'pointerup' && !d.held) tap(d.i);
  };
  board.addEventListener('pointerup', end); board.addEventListener('pointercancel', end);
  function tap(i) {
    const it = S().board[i]; if (!it) { sel = -1; return redraw(); } const was = sel; sel = i;
    if (it.t === 'g') G.tapGen(i); else if (it.t === 'b') G.tapChest(i); else if (it.t === 'w') G.tapWare(i); else if (it.t === 'f' && CHAINS[it.c].use && was === i) G.useItem(i); else blip(420, .04);
    redraw();
  }

  /* ---------- effects and sound ---------- */
  const mid = i => { const r = cells[i].getBoundingClientRect(), w = fx.getBoundingClientRect(); return [r.left - w.left + r.width / 2, r.top - w.top + r.height / 2]; };
    function burst(i, n, cols) { if (calm) return; const [x, y] = mid(i); for (let k = 0; k < n; k++) { const d = document.createElement('i'), a = k / n * 6.28, r = 24 + Math.random() * 26; d.className = 'spark'; d.style.cssText = `left:${x - 4}px;top:${y - 4}px;background:${cols[k % cols.length]};--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px`; fx.append(d); setTimeout(() => d.remove(), 600); } }
  function float(i, html) { const [x, y] = mid(i), d = document.createElement('div'); d.className = 'float'; d.style.cssText = `left:${x}px;top:${y - 14}px`; d.innerHTML = html; fx.append(d); setTimeout(() => d.remove(), 900); }
  const popCell = i => requestAnimationFrame(() => requestAnimationFrame(() => { const e = cells[i].firstElementChild; if (e) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } }));
  let ac;
  function blip(f, len = .09, type = 'triangle', vol = .09, at = 0) { if (!S().sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); } catch (e) {} }
  const tune = (a, gap = .07) => a.forEach((f, k) => blip(f, .2, 'triangle', .08, k * gap));
  const buzz = n => { try { if (S().sound) navigator.vibrate?.(n); } catch (e) {} };
  function toast(html) { const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = html; const t = $('#toasts'); if (t.lastElementChild?.innerHTML === d.innerHTML) return; t.append(d); while (t.children.length > 2) t.firstChild.remove(); setTimeout(() => d.remove(), 2300); }

  const party = ['#ffd23f', '#f2604a', '#5cc0d6', '#fff'];
  /* Big moments wait their turn, so one never hides another */
  const parade = []; let parading = 0;
  function party_(f) { parade.push(f); nextParty(); }
  function nextParty() { if (parading || !parade.length) return; parading = setTimeout(() => { parading = 0; if (sheet && sheet.big !== 0 && modal.dataset.party) return; if (dr) return nextParty(); const f = parade.shift(); f(); modal.dataset.party = '1'; }, 60); }
  G.on((type, d) => {
    if (type === 'change') redraw();
    if (type === 'toast') { toast(d.text); blip(180, .12); }
    if (type === 'select') { sel = d.i; redraw(); }
    if (type === 'spawn') { popCell(d.to); blip(d.big ? 620 : 520 + Math.random() * 60, .07); if (d.big) burst(d.to, 12, party); }
    if (type === 'merge') { popCell(d.at); burst(d.at, 6 + d.l * 2, party); tune([330 + d.l * 60, 440 + d.l * 80], .05); buzz(8); }
    if (type === 'parts') { d.ups.forEach(u => { if (u.at >= 0) { popCell(u.at); burst(u.at, 16, party); } }); toast(`${d.n} ${d.n === 1 ? 'part' : 'parts'} used. ${d.ups.length ? d.ups.map(u => `${GENS[u.c].name} is now level ${u.l}`).join('. ') : 'Your baskets are closer to levelling up'}`); tune([392, 494, 587, 784], .07); }
    if (type === 'spares') { d.cells.forEach((i, k) => k < 14 && burst(i, 5, party)); toast(`Sold ${d.cells.length} spares for ${icon.coins()} ${d.n}`); tune([660, 880, 1046], .06); sel = -1; }
    if (type === 'plop') blip(240, .1, 'sine', .15);
    if (type === 'cook') tune([260, 310, 390]);
    if (type === 'ding') { tune([880, 1175], .1); redraw(); }
    if (type === 'gain') { float(d.at, `+${d.n} ${icon[d.kind]()}`); tune([660, 880], .05); }
    if (type === 'fill') { const c = cells[d.to].getBoundingClientRect(); d.moved.forEach((m, k) => fly(foodPic(m.c, m.l), m.from, c.left + c.width / 2, c.top + c.height / 2, k)); setTimeout(() => popCell(d.to), calm ? 0 : 480); }
    if (type === 'served') { flyToGuest(d.o, d.cells); d.cells.forEach(i => burst(i, 10, party)); toast(`${guest(d.o.who).name} paid ${icon.coins()} ${d.o.coins}`); tune([523, 659, 784, 1046]); buzz(20); }
    if (type === 'reward' && Object.keys(d.r).length) { toast(giftHTML(d.r)); tune([587, 740, 880]); }
    if (type === 'fever') toast(`Stove fever level ${d.tier}! Cooking is faster`);
    if (type === 'pack') toast('<span class="got">' + d.got.map(g => `<span class="card ${g.dup ? '' : 'nw'}">${cardPic(g.s, g.c)}</span>`).join('') + '</span>');
    if (type === 'news') show(() => sheetHTML('New in the kitchen', `<p class="big">${d.news.join(' and ')}</p><p>Waiting in your parcels above the board.</p><div class="acts"><button class="btn ok" data-a="unpack">Unpack now</button><button class="btn alt" data-a="close">Later</button></div>`));
    if (type === 'reno') tune([392, 494, 587, 784], .09);
    if (type === 'hatch' && !d.isNew && !d.rare && !d.extra) { toast(`${esc(palName(d.id))} came to visit and grew fonder of you`); tune([523, 659, 784], .09); }
    else if (type === 'hatch') { party_(() => { tune([523, 659, 784, 1046, 1318], .09); show(() => sheetHTML(d.how === 'guardian' ? 'A guardian joins you!' : d.rare ? 'A rare coat!' : d.isNew ? 'A new friend!' : 'An old friend', `<div class="mid"><div class="hero">${palPic(d.id)}</div><p class="big">${palName(d.id)}</p><p>${CREATURES[G.form(d.id)]?.entry || HELPER[d.id].about}</p><p>${d.rare ? 'Its colours are rare. You can switch between coats in its journal page.' : d.isNew ? perkText(d.id) + '. ' + (S().team.includes(d.id) ? 'It has started working in your kitchen.' : 'It is resting. Tap Snacklings to put it to work.') : 'You already know each other, so it grew fonder of you.'}</p>${d.extra ? `<div class="row"><div class="hp">${pic(d.extra, CREATURES[d.extra].name)}</div><div class="g"><b>${CREATURES[d.extra].name}</b><br>It brought a relative along for your journal.</div></div>` : ''}<button class="btn ok" data-a="pal" data-w="${d.id}">Meet ${palName(d.id)}</button></div>`)); }); }
    if (type === 'grew') party_(() => { tune([392, 523, 659, 784, 1046], .1); show(() => sheetHTML('Look who grew up!', `<div class="mid"><div class="hero">${palPic(d.id)}</div><p class="big">${palTitle(d.id)}</p><p>${CREATURES[G.form(d.id)]?.entry || ''}</p><p>${perkText(d.id)}.</p><button class="btn ok" data-a="close">Lovely</button></div>`)); });
    if (type === 'choose') party_(() => show(chooseSheet(d.id)));
    if (type === 'finished') party_(() => { tune([392, 523, 659, 784, 1046, 1318], .1); const v = STAGES[VENUE[d.id]], to = STAGES.find(x => S().open.includes(x.id) && !G.venueDone(x.id)), n = to; show(() => sheetHTML(`${v.name} is finished!`, `${sceneHTML(VENUE[d.id], RENOS.map(r => r[0]))}<p>Everyone gets a table tonight. You earned 50 gems, 100 energy and 2 treasure chests.</p>${d.region ? `<p><b>${REGION[d.region].name} is whole again.</b> ${REGION[d.region].chapter}</p>` : ''}${n ? `<p>${n.name} in ${n.place} is ready for you. ${S().dayDone ? '' : 'Finish today’s customers first, then travel there.'}</p>` : '<p>Every restaurant on the road is open. Cook wherever you like.</p>'}<div class="acts">${n && S().dayDone ? `<button class="btn ok" data-a="travel" data-w="${n.id}">Travel there now</button>` : ''}<button class="btn ${n && S().dayDone ? 'alt' : 'ok'}" data-a="map">See the map</button></div>`)); });
    if (type === 'moved') setTimeout(() => show(house), 0);
    if (type === 'missing') { blip(180, .1); toast('Still cooking that one up'); }
    if (type === 'noenergy') show(() => sheetHTML('Out of energy', `<p>One energy returns every ${TUNE.energySecs} seconds, even while the game is closed.</p><button class="btn" data-a="buy" data-w="energy">${icon.energy()} 100 for ${icon.gems()} ${G.energyPrice()}</button>`));
  });

  /* ---------- sheets ---------- */
  const sheetHTML = (title, body, tabs = '') => { const old = modal.querySelector('.body'), y = old ? old.scrollTop : 0; if (old && modal.dataset.t === title) { modal.querySelector('.tabhold').innerHTML = tabs; old.innerHTML = body; old.scrollTop = y; return; } modal.dataset.t = title; modal.innerHTML = `<div class="sheet" role="dialog" aria-label="${title}"><header><h2>${title}</h2><button class="x" data-a="close" aria-label="Close">✕</button></header><div class="tabhold">${tabs}</div><div class="body">${body}</div></div>`; };
  function show(f) { sheet = f; modal.hidden = false; modal.innerHTML = ''; f(); $('#coach').hidden = true; }
  function close() { if (sheet === homeSheet) { note('snacklings-home', '1'); history.replaceState(null, '', location.pathname); } sheet = null; back = null; delete modal.dataset.party; modal.hidden = true; modal.innerHTML = ''; redraw(); nextParty(); }

  const nextVenue = () => S().open.find(v => !G.venueDone(v) && v !== G.stage().id);
  const goBtn = id => id === G.stage().id ? '<b>You are here</b>' : G.canTravel(id) ? `<button class="btn ok" data-a="travel" data-w="${id}">Travel</button>` : S().open.includes(id) ? '<small>Close up for the day to travel</small>' : '<small>Not open yet</small>';
  function house() {
    const s = S(), r = G.nextReno(), st = G.stage(), m = G.mastered(), goal = G.goalMenu(), nv = nextVenue();
    const next = r ? `<div class="row"><div class="g"><b class="big">${r.name}</b><span class="bar"><i style="width:${Math.min(100, s.coins / r.cost * 100)}%"></i></span></div><button class="btn ok" data-a="reno" ${s.coins < r.cost ? 'disabled' : ''}>${icon.coins()} ${r.cost}</button></div>`
      : !G.venueDone() ? `<p class="big">Repairs are done. Now serve ${goal - m} more ${goal - m === 1 ? 'dish' : 'dishes'} you have not served here yet.</p>` : nv ? `<div class="row"><div class="g"><b class="big">Next: ${STAGES[VENUE[nv]].name}</b><br>${STAGES[VENUE[nv]].place}</div>${goBtn(nv)}</div>` : s.open.every(G.venueDone) && G.finished() === STAGES.length ? '<p class="big">The whole road is lit. Cook wherever you like.</p>' : '';
    sheetHTML(st.name, `<p>${st.place}. ${st.blurb}</p>${sceneHTML(s.stage, s.renos, freshReno)}${next}<div class="row"><div class="g">Repairs ${s.renos.length} of 8. Different dishes served ${Math.min(m, goal)} of ${goal}.</div><button class="btn alt" data-a="map">World map</button></div><p>Each repair adds recipes to the menu. ${G.finished()} of ${STAGES.length} restaurants finished.</p>`);
  }
  /* ---------- the Bell Road ---------- */
  const regionVenues = r => STAGES.filter(v => v.region === r), regionOpen = r => regionVenues(r).some(v => S().open.includes(v.id));
  const doneIn = r => regionVenues(r).filter(v => G.venueDone(v.id)).length;
  function map() {
    const here = G.region(); sheetHTML('The Bell Road', `<div class="world">${pic('bell_road', 'Map of the Bell Road')}${WORLD.regions.map(r => `<button class="pin ${r.id === here ? 'here' : regionOpen(r.id) ? '' : 'shut'}" style="left:${r.pin[0]}%;top:${r.pin[1]}%" data-a="region" data-w="${r.id}" aria-label="${r.name}${r.id === here ? ', you are here' : regionOpen(r.id) ? '' : ', not open yet'}">${doneIn(r.id)}/3</button>`).join('')}</div><div class="duo">${WORLD.regions.map(r => `<button class="row wide" data-a="region" data-w="${r.id}"><span class="seal">${pic('ui_seal_' + r.id)}</span><span class="g"><b>${r.name}</b><br>${regionOpen(r.id) ? `${doneIn(r.id)} of 3 restaurants finished` : 'Further along the road'}</span>${r.id === here ? '<b>Here</b>' : ''}</button>`).join('')}</div>`);
  }
  const regionSheet = id => () => {
    const r = REGION[id], vs = regionVenues(id), open = regionOpen(id), seen = doneIn(id), views = r.views.map((v, i) => [v, open && i < 1 + Math.ceil(seen * (r.views.length - 1) / 3)]);
    sheetHTML(r.name, `<div class="world">${pic('map_' + id, 'Map of ' + r.name)}${vs.map((v, i) => `<button class="pin ${v.id === G.stage().id ? 'here' : S().open.includes(v.id) ? '' : 'shut'}" style="left:${r.anchors[i][0]}%;top:${r.anchors[i][1]}%" data-a="venue" data-w="${v.id}" aria-label="${v.name}">${i + 1}</button>`).join('')}</div><p>${r.land}. ${r.cuisine}.</p>${vs.map((v, i) => `<div class="row"><button class="g left" data-a="venue" data-w="${v.id}"><b>${i + 1}. ${v.name}</b><br>${G.venueDone(v.id) ? 'Finished' : v.id === G.stage().id ? `${S().renos.length} of 8 repairs` : S().venues[v.id]?.renos ? `${S().venues[v.id].renos.length} of 8 repairs` : S().open.includes(v.id) ? 'Ready to repair' : 'Ahead'}</button>${goBtn(v.id)}</div>`).join('')}${open ? `<h3 class="chain">Stories</h3><p>${r.history}</p><p>${r.custom}</p>${seen === 3 ? `<p>${r.chapter}</p>` : ''}` : ''}<h3 class="chain">Places</h3><div class="views">${views.map(([[v, n], ok]) => ok ? `<button data-a="zoom" data-w="${v}" data-n="${esc(n)}">${pic('thumbs/' + v, n)}<span>${n}</span></button>` : '<div class="tile no">?</div>').join('')}</div><p></p><button class="btn alt" data-a="map">World map</button>`);
  };
  const venueSheet = id => () => { const i = VENUE[id], v = STAGES[i], open = S().open.includes(id), renos = id === G.stage().id ? S().renos : S().venues[id]?.renos || []; sheetHTML(v.name, `${open ? sceneHTML(i, renos) : ''}<p>${v.place}. ${v.blurb}</p><p>${v.recipes.length} recipes on the menu. ${open ? `${renos.length} of 8 repairs made.` : 'Finish the restaurants before it to open this one.'}</p><div class="acts">${goBtn(id)}<button class="btn alt" data-a="region" data-w="${v.region}">${v.place}</button></div>`); };
  const whoSheet = who => () => { const f = folkOf(who), n = S().met[f.id] || 0, d = RECIPES[f.dish], p = CREATURES[f.pal], root = p && p.family; sheetHTML(f.name, `<div class="bio"><div class="full">${pic(f.id, f.name)}</div><div><p><b>${f.job[0].toUpperCase() + f.job.slice(1)}</b> from ${REGION[f.home].name}</p><p>${f.mood}</p><p>${n >= 3 ? f.story : `Serve ${3 - n} more ${3 - n === 1 ? 'time' : 'times'} to hear their story.`}</p>${d ? `<p>Favourite dish: <b>${d.name}</b></p>` : ''}${p ? `<p>Travels with <b>${root in S().helpers ? p.name : 'a snackling you have not met'}</b></p>` : ''}<p>Served ${n} ${n === 1 ? 'time' : 'times'}.</p></div></div>`); };
  function book() {
    const s = S(), tabs = `<div class="tabs"><button class="${tab === 'items' ? 'on' : ''}" data-a="tab" data-w="items">Ingredients</button><button class="${tab === 'away' ? 'on' : ''}" data-a="tab" data-w="away">Far foods</button><button class="${tab === 'tools' ? 'on' : ''}" data-a="tab" data-w="tools">Tools</button>${STAGES.map((x, i) => s.open.includes(x.id) ? `<button class="${tab === i ? 'on' : ''}" data-a="tab" data-w="${i}">${x.name}</button>` : '').join('')}</div>`;
    const claimable = Object.keys(s.found).filter(k => !s.claimed[k]).length;
    const claim = claimable ? `<button class="btn ok" data-a="claimfound">Collect gems for ${claimable} new ${claimable === 1 ? 'discovery' : 'discoveries'}</button>` : '';
    let b;
    if (tab === 'items' || tab === 'away') b = Object.keys(CHAINS).filter(c => !CHAINS[c].use && (tab === 'items') === (FOOD.includes(c) || G.chainOpen(c)) && (FOOD.includes(c) || (CHAINS[c].region ? CHAINS[c].items.some((_, k) => s.found[`${c}_${k + 1}`]) : s.open.includes(GENS[c]?.venue)))).map(c => `<h3 class="chain">${CHAINS[c].name}</h3><div class="tiles lazy">${CHAINS[c].items.map((x, k) => { const f = s.found[`${c}_${k + 1}`]; return f ? `<button class="tile ${s.claimed[`${c}_${k + 1}`] ? '' : 'new'}" style="--t:${tint(c)}" data-a="src" data-w="${c}" data-i="${k + 1}" aria-label="${esc(x[0])}">${foodPic(c, k + 1)}</button>` : '<div class="tile no" title="Not found yet">?</div>'; }).join('')}</div>`).join('') || '<p>Foods from other regions are kept here once you find them.</p>';
    else if (tab === 'tools') { const t = WORLD.tools.filter(x => s.tools[x[0]]); b = `<p>${t.length} of ${WORLD.tools.length} tools used. Cook with one three times to master it, and its dishes finish 25% faster.</p><div class="tiles">${t.map(x => `<button class="tile" data-a="tool" data-w="${x[0]}">${pic(x[0], x[1])}<span class="lv">${s.tools[x[0]] >= 3 ? 'Mastered' : s.tools[x[0]] + '/3'}</span></button>`).join('')}</div>`; }
    else b = '<div class="duo">' + Object.values(RECIPES).filter(r => r.stage === tab).map(r => recHTML(r)).join('') + '</div>';
    sheetHTML('Recipe book', claim + b, tabs);
  }
  const recHTML = r => { const open = G.venueDone(STAGES[r.stage].id) || S().served[r.id] || G.recipeOpen(r), sv = S().served[r.id]; return `<div class="rec">${open ? `<button class="plate" data-a="zoom" data-w="${r.art}" data-n="${esc(r.name)}">${dishPic(r.id)}</button>` : '<div class="plate tile no">?</div>'}<div><b class="num">${open ? r.name : 'Not on the menu yet'}</b> ${sv ? `<small>served ${sv}</small>` : ''}${open ? `<div class="needs"><span class="w">${pic('ware_' + r.ware, WARES[r.ware].name)}</span>${r.needs.map(([c, l]) => `<button class="want" style="--t:${tint(c)}" data-a="src" data-w="${c}" data-i="${l}" aria-label="Where ${esc(CHAINS[c].items[l - 1][0].toLowerCase())} comes from">${foodPic(c, l)}</button>`).join('+')}<span>${r.needs.map(([c, l]) => CHAINS[c].items[l - 1][0]).join(', ')}</span></div>${r.tool ? `<small>Made with the ${TOOL[r.tool].name.toLowerCase()}</small>` : ''}` : '<div class="needs">Repair the restaurant or play more days</div>'}</div></div>`; };
  const wareSheet = w => () => sheetHTML(WARES[w].name, '<div class="duo">' + G.openRecipes().filter(r => r.ware === w).map(recHTML).join('') + '</div><p>Repairs add new recipes to the menu.</p>');
  /* Where an ingredient comes from, and how to grow it */
  const source = (c, l) => () => {
    const ch = CHAINS[c], has = Object.keys(GENS).filter(k => GENS[k].out[c]), g = has.find(G.genOpen) || has.find(k => GENS[k].region === G.region()) || has[0], G1 = GENS[g], best = S().board.reduce((b, x, i) => x && x.t === 'g' && x.c === g && x.l >= GEN_MIN && (b < 0 || x.l > S().board[b].l) ? i : b, -1);
    const shelf = S().storage.some(x => x.t === 'g' && x.c === g && x.l >= GEN_MIN), parcel = S().parcels.some(x => x.t === 'g' && x.c === g && x.l >= GEN_MIN), n = S().board.filter(x => x && x.t === 'f' && x.c === c && x.l === l).length;
    const where = best >= 0 ? `<button class="btn ok" data-a="spot" data-i="${best}">Show me on the board</button>` : `<p><b>${shelf ? 'Yours is on the pantry shelf.' : parcel ? 'Yours is waiting in your parcels.' : G1.region && G1.region !== G.region() ? `Found in ${REGION[G1.region].name}.` : G1.region && !G.genOpen(g) ? 'Repair the restaurant a little more to get this.' : G1.venue && G1.venue !== G.stage().id ? `You get this at ${STAGES[VENUE[G1.venue]].name}.` : G.genOpen(g) ? 'Merge its parts to build one.' : `It arrives on day ${G1.day || 3}.`}</b></p>`;
    sheetHTML(ch.items[l - 1][0], `<div class="from"><div class="it gen">${genPic(g)}</div><div><small>Comes from</small><b class="big">${G1.name}</b>${l > 1 ? `Pick ${ch.items[0][0].toLowerCase()} and merge up to step ${l}.` : 'Tap it to pick one.'} You have ${n} on the board.</div></div><div class="tiles">${ch.items.slice(0, l).map((x, k) => `<div class="tile ${k === l - 1 ? 'new' : ''}" style="--t:${ch.tint}">${foodPic(c, k + 1)}</div>`).join('')}</div><div class="acts">${where}<button class="btn alt" data-a="uses" data-w="${c}" data-i="${l}">Recipes with this</button>${back ? '<button class="btn alt" data-a="back">Back</button>' : ''}</div>`);
  };
  /* Everything an ingredient can go into: ready to use now, then after more merging, then at other restaurants */
  const uses = (c, l) => () => {
    const has = (r, f) => r.needs.some(([k, n]) => k === c && f(n)), here = G.openRecipes(), now = here.filter(r => has(r, n => n === l)), later = here.filter(r => !now.includes(r) && has(r, n => n > l));
    const away = Object.values(RECIPES).filter(r => r.stage !== S().stage && has(r, n => n >= l) && (S().served[r.id] || G.venueDone(STAGES[r.stage].id))), asked = new Set(S().orders.flatMap(o => o.wants).map(w => w.dish)), first = a => a.sort((x, y) => asked.has(y.id) - asked.has(x.id));
    const row = r => `<div>${asked.has(r.id) ? '<p class="ask1">A customer is waiting for this</p>' : ''}${recHTML(r)}${G.plan(r.id) ? `<button class="btn ok" data-a="cook" data-w="${r.id}">Cook it now</button>` : ''}</div>`, part = (t, a, f = row) => a.length ? `<h3 class="chain">${t}</h3><div class="duo">${first(a).map(f).join('')}</div>` : '';
    const name = CHAINS[c].items[l - 1][0], plain = S().orders.filter(o => o.wants.some(w => w.c === c && w.l === l)).map(o => guest(o.who).name);
    sheetHTML(name, `<div class="from"><div class="tile" style="--t:${tint(c)}">${foodPic(c, l)}</div><div>${plain.length ? `<b>${plain.join(' and ')} would like one as it is.</b>` : ''}<button class="btn alt" data-a="src" data-w="${c}" data-i="${l}">Where it comes from</button></div></div>${part('Recipes with this', now)}${part('After more merging', later)}${part('At other restaurants', away, recHTML)}${now.length + later.length + away.length ? '' : `<p>Nothing on tonight’s menu uses this.${plain.length ? '' : ' Customers may still ask for it as it is, or you can sell it.'}</p>`}${back ? '<div class="acts"><button class="btn alt" data-a="back">Back</button></div>' : ''}`);
  };
  const wantSheet = w => () => {
    if (w.dish) { S().tipDish = 1; const r = RECIPES[w.dish]; return sheetHTML(r.name, recHTML(r) + `<p>Drag these into the ${WARES[r.ware].name.toLowerCase()}. It starts on its own once everything is in.</p>${G.plan(r.id) ? `<button class="btn ok" data-a="cook" data-w="${r.id}">Cook it now</button>` : ''}`); }
    source(w.c, w.l)();
  };
  let shelfSel = -1;
  function shelf() {
    const s = S(); sheetHTML('Pantry shelf', `<p>${s.storage.length} of ${s.slots} spaces used. Tap to take something out.</p>${G.looseParts() ? `<button class="btn ok" data-a="parts">${icon.part()} Use ${G.looseParts()} ${G.looseParts() === 1 ? 'part' : 'parts'}</button> ` : ''}<button class="btn ${shelfSel === -1 ? 'alt' : 'ok'}" data-a="shelfmode">${shelfSel === -1 ? 'Merge items here' : 'Done merging'}</button><div class="tiles" style="margin-top:12px">${Array.from({ length: s.slots }, (_, k) => { const it = s.storage[k]; return it ? `<button class="tile ${shelfSel === k ? 'new' : ''}" data-a="unstore" data-i="${k}" style="--t:${it.t === 'g' ? '#f3cd86' : it.t === 'f' ? tint(it.c) : '#fff'}">${it.t === 'g' ? genPic(it.c) : it.t === 'd' ? dishPic(it.c) : it.t === 'b' ? icon.chest() : foodPic(it.c, it.l)}${it.t === 'g' ? `<span class="lv">${it.l}</span>` : ''}</button>` : '<div class="tile no"></div>'; }).join('')}</div>${s.slots < TUNE.storageMax ? `<p></p><button class="btn" data-a="buy" data-w="slot">Add a space ${icon.gems()} 20</button>` : ''}`);
  }
  const perkText = id => PERKS[HELPER[id].perk].text(G.perkOf(id));
  const palTitle = palName;
  let page = 'team';
  const palRow = (id, far) => { const s = S(), st = G.grown(id), p = s.helpers[id], on = s.team.includes(id), bi = G.berryCell(); return `<div class="row ${far > 7 ? 'far' : ''} ${on ? 'onduty' : ''}"><button class="hp" data-a="pal" data-w="${id}" aria-label="See ${esc(palName(id))} up close">${palLive(id)}</button><div class="g"><b>${palTitle(id)}</b><br><span class="duty ${on ? 'on' : ''}">${on ? 'Working' : 'Resting'}</span><br>${perkText(id)}${st < 2 ? `<span class="bar"><i style="width:${(p - GROW[st]) / (GROW[st + 1] - GROW[st]) * 100}%"></i></span>` : ''}</div><div class="two"><button class="btn ${on ? 'alt' : 'ok'}" data-a="team" data-w="${id}" aria-label="${on ? 'Let' : 'Put'} ${esc(palName(id))} ${on ? 'rest' : 'to work'}">${on ? 'Let it rest' : 'Put to work'}</button>${s.choose.includes(id) ? `<button class="btn" data-a="fork" data-w="${id}">Choose path</button>` : st < 2 && bi >= 0 ? `<button class="btn" data-a="feed" data-w="${id}">Feed <span class="bi">${foodPic('wild', s.board[bi].l)}</span></button>` : ''}</div></div>`; };
  /* The order is set when the page opens, so nobody jumps away while you choose */
  let palOrder = null;
  const crewSums = () => { const s = S(), t = {}; s.team.forEach(id => { const k = HELPER[id].perk; t[k] = (t[k] || 0) + G.perkOf(id); }); return Object.keys(t).map(k => `<li>${PERKS[k].text(Math.min(t[k], PERK_CAP[k]))}${t[k] >= PERK_CAP[k] ? ' (the most possible)' : ''}</li>`).join(''); };
  const crew = () => { const s = S(), n = G.places(), rest = Object.keys(s.helpers).length - s.team.length, gap = n - s.team.length; return `<div class="crewbox"><b class="big">Working now: ${s.team.length} of ${n}</b><div class="crew">${s.team.map(id => `<button data-a="pal" data-w="${id}" aria-label="${esc(palName(id))}, working">${palPic(id)}</button>`).join('')}${'<i></i>'.repeat(Math.max(0, gap))}</div>${s.team.length ? `<ul>${crewSums()}</ul>` : ''}${gap > 0 && rest > 0 ? `<button class="btn ok" data-a="fillteam">Fill ${Math.min(gap, rest)} empty ${Math.min(gap, rest) === 1 ? 'place' : 'places'}</button>` : ''}${n < CREW.most ? `<p>Another place opens for every ${CREW.every} restaurants you finish.</p>` : ''}</div>`; };
  const swapSheet = id => () => sheetHTML('Who should rest?', `<p>All ${G.places()} places are taken. Choose who swaps with ${esc(palName(id))}.</p><p>${esc(palName(id))}: ${perkText(id)}</p><div class="pick swap">${S().team.map(x => `<button data-a="swapin" data-w="${x}" data-i="${id}">${palPic(x)}<b>${palName(x)}</b><small>${perkText(x)}</small></button>`).join('')}</div><p></p><button class="btn" data-a="back">Back</button>`);
  function helpers() {
    const s = S(), mine = Object.keys(s.helpers), n = Object.keys(s.dex).length, all = Object.keys(CREATURES).length;
    const tabs = `<div class="tabs"><button class="${page === 'team' ? 'on' : ''}" data-a="page" data-w="team">Friends</button>${WORLD.regions.map(r => `<button class="${page === r.id ? 'on' : ''}" data-a="page" data-w="${r.id}">${r.name}</button>`).join('')}</div>`;
    let b; if (page === 'team') { const rank = id => (s.team.includes(id) ? 0 : 1) * 1e6 - s.helpers[id]; if (!palOrder) palOrder = [...mine].sort((a, c) => rank(a) - rank(c)); mine.forEach(id => palOrder.includes(id) || palOrder.push(id)); b = `<p>${n} of ${all} met. Merge eggs to hatch them. Only working snacklings give their bonus, and serving customers or eating wild berries helps them grow.</p>${mine.length ? crew() : ''}${s.partner ? '' : '<button class="btn ok" data-a="starter">Choose your first partner</button>'}<div class="duo">${palOrder.filter(id => id in s.helpers).map((id, k) => palRow(id, k)).join('') || '<p>No friends yet. Customers and nightly baskets bring eggs.</p>'}</div>`; }
    else { const list = Object.values(CREATURES).filter(c => c.region === page), got = list.filter(c => s.dex[c.id]).length; b = `<p>${got} of ${list.length} from ${REGION[page].name} in your journal.</p><div class="tiles big">${list.map(c => s.dex[c.id] ? `<button class="tile" data-a="species" data-w="${c.id}">${pic(c.id, c.name)}<span>${c.name}</span></button>` : '<div class="tile no">?</div>').join('')}</div>`; }
    sheetHTML('Snacklings', b, tabs);
  }
  const facts = c => `<div class="facts">${c.element.map(e => `<span>${pic('type_' + e.toLowerCase(), '', 'ic')} ${e}</span>`).join('')}<span>${c.rarity}</span><span>${c.skill}</span><span>${c.height} m</span><span>${c.weight} kg</span></div><p>${c.entry}</p><p><b>Lives in:</b> ${c.habitat}</p>`;
  const palSheet = id => () => {
    const s = S(), h = HELPER[id], c = CREATURES[G.form(id)], line = FAMILY(id).map(x => s.dex[x.id] ? `<button data-a="species" data-w="${x.id}">${pic(x.id, x.name)}<b>${x.name}</b></button>` : '<div><div class="tile no">?</div><b>Not met</b></div>');
    sheetHTML(palName(id), `<div class="hero">${palPic(id)}</div>${s.rare[id] ? `<div class="mid"><button class="btn alt" data-a="coat" data-w="${id}">${s.look[id] ? 'Show usual coat' : 'Show rare coat'}</button></div>` : ''}${c ? facts(c) : `<p>${h.about}</p>`}${line.length > 1 ? `<div class="ages">${line.join('')}</div>` : ''}${palRow(id)}<p></p><button class="btn" data-a="back">Back</button>`);
  };
  const speciesSheet = id => () => { const c = CREATURES[id], rare = S().rare[c.family]; sheetHTML(c.name, `<div class="hero">${pic(id, c.name)}</div>${facts(c)}${rare ? `<h3 class="chain">Rare coat</h3><div class="hero small">${pic(id + '_rare', 'Rare ' + c.name)}</div>` : ''}<button class="btn" data-a="back">Back</button>`); };
  const chooseSheet = id => () => sheetHTML('Which way will it grow?', `<p>${palName(id)} is ready to grow up, and there are two paths. This choice is yours to keep.</p><div class="pick">${CREATURES[G.form(id)].next.map(n => `<button data-a="grow" data-w="${id}" data-i="${n}">${pic(n, CREATURES[n].name)}<b>${CREATURES[n].name}</b><small>${CREATURES[n].entry}</small></button>`).join('')}</div>`);
  const starterSheet = () => sheetHTML('Choose your first partner', `<p>Three young snacklings are waiting by the kitchen door. The others can still hatch from eggs later.</p><div class="pick three">${HELPERS.filter(h => h.rarity === 'Starter').map(h => `<button data-a="partner" data-w="${h.id}">${pic(h.id, h.name)}<b>${h.name}</b><small>${PERKS[h.perk].text(PERKS[h.perk].by[0])}</small></button>`).join('')}</div>`);
  function goals() {
    const s = S(); sheetHTML('Goals', `<p>A new list arrives in ${time(s.goals.end - Date.now())}.</p>` + GOALS.map(g => { const n = Math.min(g.n, s.goals.n[g.id] || 0), got = s.goals.got[g.id]; return `<div class="row"><div class="g"><b>${g.text.replace('{n}', g.n)}</b><span class="bar"><i style="width:${n / g.n * 100}%"></i></span>${giftHTML(g.gift)}</div>${got ? 'Claimed' : `<button class="btn ok" data-a="goal" data-w="${g.id}" ${n < g.n ? 'disabled' : ''}>${n < g.n ? `${n}/${g.n}` : 'Claim'}</button>`}</div>`; }).join(''));
  }
  function ledger() {
    const s = S(), rdy = G.ledgerReady(); sheetHTML('Supper ledger', `<p>Every ${LEDGER_STEP} customers served fills a line. It is free, and a new page starts when this one is full.</p>${rdy > 0 ? `<button class="btn ok" data-a="ledgerclaim">Collect ${rdy} reward${rdy > 1 ? 's' : ''}</button>` : ''}${LEDGER.map((r, i) => { const need = (i + 1) * LEDGER_STEP; return `<div class="row"><b class="num" style="width:30px">${i + 1}</b><div class="g">${giftHTML(r)}</div>${i < s.ledger.taken ? 'Collected' : s.ledger.pts >= need ? 'Ready' : `${Math.max(0, need - s.ledger.pts)} to go`}</div>`; }).join('')}`);
  }
  const cardPic = (s, c) => pic(thumb(CARDS[s][2][c].id), CARDS[s][2][c].name);
  let deck = 'post';
  function cards() {
    const s = S(), sets = CARDS.map((x, k) => [x, k]).filter(([x]) => deck === 'post' ? !x[3] : x[3] === deck), n = Object.keys(s.cards).length, all = CARDS.reduce((a, x) => a + x[1].length, 0);
    const tabs = `<div class="tabs"><button class="${deck === 'post' ? 'on' : ''}" data-a="deck" data-w="post">Postcards</button>${WORLD.regions.map(r => `<button class="${deck === r.id ? 'on' : ''}" data-a="deck" data-w="${r.id}">${r.name}</button>`).join('')}</div>`;
    sheetHTML('Card album', `<p>${n} of ${all} collected. Customers and nightly baskets bring packs, and new regions add their cards to them. Finished sets pay gems and energy. Spares turn into coins.</p>` + sets.map(([x, k]) => `<h3 class="chain">${x[0]}, ${x[1].filter((_, c) => s.cards[k + '_' + c]).length} of ${x[1].length}${s.setsDone.includes(k) ? ' (finished)' : ''}</h3><div class="cards">${x[2].map((q, c) => s.cards[k + '_' + c] ? `<button class="card ${q.rarity.toLowerCase()}" data-a="cardview" data-w="${k}" data-i="${c}">${cardPic(k, c)}</button>` : '<div class="card no">?</div>').join('')}</div>`).join(''), tabs);
  }
  const cardSheet = (k, c) => () => { const q = CARDS[k][2][c], n = S().cards[k + '_' + c]; sheetHTML(q.name, `<div class="zoom pc">${pic(q.id, q.name)}</div>${q.caption ? `<p class="mid big">${q.caption}</p>` : ''}<p class="mid">${CARDS[k][3] ? q.rarity + '. ' : ''}${n > 1 ? `You have found it ${n} times.` : ''}</p><button class="btn" data-a="back">Back</button>`); };
  function shop() {
    const g = G.shopState(), row = (t, sub, w, price, dis) => `<div class="row"><div class="g"><b>${t}</b><br>${sub}</div><button class="btn ${w === 'gift' ? 'ok' : ''}" data-a="buy" data-w="${w}" ${dis ? 'disabled' : ''}>${price}</button></div>`;
    sheetHTML('Shop', '<p>Everything here uses coins and gems you earn by playing.</p>' + row('Daily gift', giftHTML({ energy: 30, gems: 5, tickets: 1 }), 'gift', g.gift ? 'Tomorrow' : 'Free', g.gift) + row('100 energy', 'Price resets each day', 'energy', `${icon.gems()} ${G.energyPrice()}`) + row('Treasure chest', 'Free ingredients and boosts', 'chest', `${icon.gems()} 25`) + row('3 quick-cook tickets', 'Finish a dish at once', 'tickets', `${icon.gems()} 15`) + row('Coin purse', `${G.purse()} coins towards your repairs`, 'purse', `${icon.gems()} 40`) + row('Stirring egg', 'Ready to hatch. New friends come first', 'nest', `${icon.gems()} 60`) + row('Card pack', 'Three cards for your album', 'pack', `${icon.gems()} 40`) + row('Mystery part', 'A piece of one of your baskets', 'part', `${icon.coins()} 300`));
  }
  const btnPic = l => pic('button_' + l, BUTTONS[l - 1][0]) + `<span class="lv">${l}</span>`;
  /* The tin keeps its elements between turns and only changes what moved, so animations are never cut short */
  function tin() {
    const s = S(), t = s.tin;
    if (!modal.querySelector('.tin')) sheetHTML('Button tin', `<p>Tap two matching buttons. Each match uses one thread, and a new button rolls into the gap.</p><p class="spool">${icon.thread()} <b id="tinThread"></b></p><div class="tin">${t.cells.map((l, i) => `<button data-a="tincell" data-i="${i}"></button>`).join('')}</div><div class="prizes">${Object.keys(TIN_PRIZES).map(l => `<div data-l="${l}"><span class="b">${btnPic(+l)}</span>${giftHTML(TIN_PRIZES[l])}</div>`).join('')}</div><p>Prizes refill after you make the moon button. <span id="tinRound"></span></p>`);
    const lit = tinSel >= 0 ? t.cells[tinSel] : 0;
    modal.querySelectorAll('.tin button').forEach((b, i) => { const l = t.cells[i]; if (b.dataset.l !== String(l)) { b.dataset.l = l; b.innerHTML = btnPic(l); b.setAttribute('aria-label', BUTTONS[l - 1][0]); } b.classList.toggle('sel', i === tinSel); b.classList.toggle('match', !!lit && l === lit && i !== tinSel); });
    modal.querySelectorAll('.prizes>div').forEach(p => p.classList.toggle('got', !!t.won[p.dataset.l])); $('#tinThread').textContent = `${s.thread} thread`; $('#tinRound').textContent = `Tin ${t.round}.`;
  }
  const tinCell = i => modal.querySelector(`.tin [data-i="${i}"]`), centre = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  function loose(html, x, y, size, cls = '') { const d = document.createElement('div'); d.className = 'loose ' + cls; d.innerHTML = html; d.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`; document.body.append(d); return d; }
  const play = (el, frames, o) => { const m = el.animate(frames, o); m.onfinish = m.oncancel = () => el.remove(); return m; };
  function sparks(x, y, n, reach = 60) { if (calm) return; for (let k = 0; k < n; k++) { const a = k / n * 6.283 + Math.random() * .4, r = reach * (.6 + Math.random() * .7), d = loose('', x, y, 7 + Math.random() * 6, k % 3 ? 'dotty' : 'star'); d.style.background = party[k % party.length]; play(d, [{ transform: 'scale(1)' }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) rotate(${200 * (k % 2 ? 1 : -1)}deg) scale(.2)`, opacity: 0 }], { duration: 520 + Math.random() * 260, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' }); } }
  function confetti() { if (calm) return; const r = modal.querySelector('.sheet').getBoundingClientRect(); for (let k = 0; k < 46; k++) { const x = r.left + Math.random() * r.width, d = loose('', x, r.top + 30, 8 + Math.random() * 7, 'slip'); d.style.background = party[k % party.length]; play(d, [{ transform: 'translateY(-40px) rotate(0)', opacity: 1 }, { transform: `translate(${(Math.random() - .5) * 140}px,${r.height * (.6 + Math.random() * .5)}px) rotate(${(Math.random() - .5) * 1400}deg)`, opacity: 0 }], { duration: 1300 + Math.random() * 900, delay: Math.random() * 250, easing: 'cubic-bezier(.2,.4,.6,1)', fill: 'both' }); } }
  let combo = 0, comboAt = 0;
  function tinTap(i) {
    if (tinSel === i) { tinSel = -1; return tin(); }
    if (tinSel < 0) { tinSel = i; tin(); if (!calm) tinCell(i).animate([{ transform: 'scale(.82)' }, { transform: 'scale(1.14) rotate(8deg)' }, { transform: 'none' }], { duration: 260 }); blip(420 + S().tin.cells[i] * 45, .08); return; }
    const a = tinSel, b = i, A = tinCell(a), B = tinCell(b), was = S().tin.cells[a], same = was === S().tin.cells[b], size = B.offsetWidth, [ax, ay] = centre(A), [bx, by] = centre(B), r = G.tinMerge(a, b);
    if (!r) { if (!calm) [A, B].forEach(el => el.animate([0, -5, 5, -4, 4, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 280 })); if (!same) { blip(190, .12, 'sine', .1); tinSel = i; } tin(); return; }
    const t = Date.now(); combo = t - comboAt < 2600 ? combo + 1 : 1; comboAt = t; tinSel = -1; tin(); buzz(r.won ? 30 : 10);
    const up = 1 + Math.min(combo - 1, 8) * .09; tune([(400 + r.l * 60) * up, (520 + r.l * 70) * up, (660 + r.l * 80) * up].slice(0, combo > 1 ? 3 : 2), .055);
    if (!calm) {
      const cover = loose(pic('button_' + was), bx, by, size), mover = loose(pic('button_' + was), ax, ay, size);
      play(cover, [{ transform: 'none' }, { transform: 'scale(.9)' }], { duration: 230, fill: 'both' });
      play(mover, [{ transform: 'scale(1.1)' }, { transform: `translate(${(bx - ax) / 2}px,${(by - ay) / 2 - 26}px) rotate(200deg) scale(1.25)`, offset: .55 }, { transform: `translate(${bx - ax}px,${by - ay}px) rotate(360deg) scale(.9)` }], { duration: 230, easing: 'ease-in', fill: 'both' });
      B.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.32)', offset: .45 }, { transform: 'scale(.94)', offset: .75 }, { transform: 'none' }], { duration: 380, delay: 225, fill: 'backwards' });
      A.animate([{ transform: 'translateY(-90px) rotate(-280deg)', opacity: 0 }, { transform: 'translateY(6px) rotate(14deg)', opacity: 1, offset: .7 }, { transform: 'translateY(-4px) rotate(-4deg)', offset: .86 }, { transform: 'none' }], { duration: 520, delay: 170, easing: 'ease-out', fill: 'backwards' });
      setTimeout(() => { sparks(bx, by, 8 + r.l * 2, 34 + r.l * 7); const ring = loose('', bx, by, size, 'ring'); play(ring, [{ transform: 'scale(.6)', opacity: 1 }, { transform: `scale(${1.5 + r.l * .16})`, opacity: 0 }], { duration: 420, fill: 'both' }); }, 215);
      if (combo > 1) { const c = loose(`Combo ${combo}!`, bx, by - size * .8, 130, 'combo'); play(c, [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: .25 }, { transform: 'translateY(-10px)', opacity: 1, offset: .7 }, { transform: 'translateY(-34px)', opacity: 0 }], { duration: 950, delay: 160, fill: 'both' }); }
      $('#tinThread').parentElement.animate([{ transform: 'scale(1.18)' }, { transform: 'none' }], { duration: 220 });
    }
    if (r.won) setTimeout(() => { tune([523, 659, 784, 1046, 1318], .08); confetti(); const p = modal.querySelector(`.prizes [data-l="${r.l}"]`); if (p && !calm) { p.animate([{ transform: 'none' }, { transform: 'scale(1.25) rotate(-4deg)' }, { transform: 'scale(1.1) rotate(4deg)' }, { transform: 'none' }], { duration: 700 }); const [x, y] = centre(p); sparks(x, y, 18, 70); } }, calm ? 0 : 420);
  }
  function tinHint() { const c = S().tin.cells, i = c.findIndex((l, k) => c.indexOf(l, k + 1) > 0); if (i < 0 || calm || tinSel >= 0 || !tinCell(i)) return; [i, c.indexOf(c[i], i + 1)].forEach(k => tinCell(k).animate([0, -10, 10, -7, 0].map(d => ({ transform: `rotate(${d}deg)` })), { duration: 520 })); }
  function night() { const s = S(); sheetHTML(`Day ${s.day} is done`, `<p>You served all ${s.dayTotal} customers. Here is tonight’s basket.</p><div class="row">${giftHTML(G.dayGift())}</div><button class="btn ok" data-a="nextday">Open for day ${s.day + 1}</button>`); }
  function feverInfo() { const f = S().fever; sheetHTML('Stove fever', f ? `<p>Serve customers to stoke the stove. Each level brings a gift and makes new dishes cook faster.</p><p class="big">Level ${f.tier} of 3. ${time(Math.max(0, f.end - Date.now()))} left.</p>` : '<p>The stove is resting.</p>'); }
  let armed = false, back = null;
  function settings() { const box = modal.querySelector('textarea'), v = box ? box.value : ''; sheetHTML('Settings', `<div class="row"><div class="g"><b>${APP ? 'Playing from your Home Screen' : 'Playing in your browser'}</b><br>${G.savedAt ? `Saved at ${new Date(G.savedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.` : 'This browser is not keeping your progress. Private browsing may be on.'}</div>${APP ? '' : '<button class="btn ok" data-a="home">Add to Home Screen</button>'}</div><div class="row"><div class="g"><b>Sound</b></div><button class="btn alt" data-a="sound">${S().sound ? 'On' : 'Off'}</button></div><div class="row"><div class="g"><b>Updates</b><br><span id="verMsg">${fresh ? 'A new version is ready.' : `You are on version ${BUILD}.`}</span></div>${fresh ? '<button class="btn ok" data-a="refresh">Refresh now</button>' : '<button class="btn alt" data-a="checknow">Check for updates</button>'}</div><p></p><b class="big">Move your game to another device</b><p>Send yourself a link and open it on the other device. If you play from a Home Screen icon there, copy the code instead and paste it into this box in the app.</p><button class="btn ok" data-a="send">Send a link</button> <button class="btn alt" data-a="copy">Copy my code</button><p></p><textarea id="code" aria-label="Save code" placeholder="Paste a code from your other device"></textarea><p id="codemsg"></p><button class="btn alt" data-a="load">Load this code</button><div class="row" style="margin-top:16px"><div class="g"><b>Start over</b><br>Erases this game.</div><button class="btn" data-a="reset">${armed ? 'Tap again to erase' : 'Erase'}</button></div>`); $('#code').value = v; }

  /* ---------- updates ---------- */
  /* version.json holds the newest build number. When it passes the one running here, offer a refresh at a calm moment. */
  let askAt = 0, looked = 0;
  async function lookForUpdate() {
    if (!BUILD || document.hidden || Date.now() - looked < 15000) return; looked = Date.now();
    try { const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const v = await r.json(); if (!(v.build > BUILD)) return;
      if (!fresh || fresh.build !== v.build) { fresh = v; const tried = +(new URLSearchParams(location.search).get('u')) === v.build; askAt = Date.now() + (tried ? 120000 : 0); redraw(); } } catch (e) {}
  }
  function offerPartner() { if (S().partner || S().tut < 3 || S().day < 2 || sheet || dr || $('#boot') || parade.length || askedPartner) return; askedPartner = true; show(starterSheet); }
  let askedPartner = false;
  /* One hello for saves whose first snacklings were traded */
  function offerHello() { const l = S().swapped; if (!l?.length || sheet || dr || $('#boot') || parade.length) return; const list = [...l]; G.greeted(); show(() => sheetHTML('New faces in the kitchen', `<p>Your first snacklings have moved on. These friends have taken their places, with all the friendship you built up.</p><div class="duo">${list.filter(([, b]) => b in S().helpers).map(([a, b]) => `<div class="row"><div class="hp">${palLive(b)}</div><div class="g"><b>${palName(b)}</b><br>in place of ${RETIRED[a].name}</div></div>`).join('')}</div><button class="btn ok" data-a="close">Say hello</button>`)); }
  async function checkNow() { const m = $('#verMsg'); m.textContent = 'Checking'; looked = 0; let ok = true; await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(r => ok = r.ok, () => ok = false); await lookForUpdate(); if (sheet === settings) { settings(); $('#verMsg').textContent = fresh ? 'A new version is ready.' : ok ? 'You have the newest version.' : 'Could not check. Are you online?'; } }
  function offerUpdate() { if (!fresh || !askAt || Date.now() < askAt || sheet || dr || S().tut < 3 || $('#boot') || document.hidden) return; askAt = 0; show(updateSheet); }
  const updateSheet = () => sheetHTML('A new version is ready', `<p>Refresh to get the latest Snacklings. Your progress is saved.</p>${Array.isArray(fresh.news) && fresh.news.length ? `<b class="big">What’s new</b><ul>${fresh.news.slice(0, 6).map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}<div class="acts"><button class="btn ok" data-a="refresh">Refresh now</button><button class="btn alt" data-a="later">Later</button></div>`);
  async function refresh() { G.write(); document.querySelectorAll('[data-a=refresh]').forEach(b => { b.disabled = true; b.textContent = 'Refreshing'; });
    try { await Promise.race([fetch(location.pathname, { cache: 'reload' }), new Promise(r => setTimeout(r, 4000))]); } catch (e) {} location.replace(location.pathname + '?u=' + fresh.build); }
  setTimeout(lookForUpdate, 4000); setInterval(lookForUpdate, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { looked = 0; lookForUpdate(); } });

  /* ---------- moving between devices ---------- */
  const say = t => { const m = $('#codemsg'); m ? m.textContent = t : toast(t); };
  async function copyText(text, good) { /* Safari needs the clipboard call inside the tap itself */
    try { if (window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then(t => new Blob([t], { type: 'text/plain' })) })]); else await navigator.clipboard.writeText(await text); say(good); }
    catch (x) { const c = $('#code'); if (c) { c.value = await text; c.focus(); c.select(); } say('Press and hold the code, then choose Copy.'); }
  }
  let offered = null;
  function offer(o) { offered = o; const line = x => `Day ${x.day}, ${x.v === 1 ? STAGES[VENUE[GENS[LEGACY_STAGE[x.stage]].venue]].name : STAGES[x.stage].name}`; show(() => sheetHTML('Load this game?', `<div class="row"><div class="g"><b>Arriving</b><br>${line(o)}</div></div><div class="row"><div class="g"><b>On this device now</b><br>${line(S())}</div></div><p>The arriving game will replace the one on this device.</p><button class="btn ok" data-a="adopt">Load it</button> <button class="btn alt" data-a="close">Keep this one</button>`)); }
  /* ---------- the Home Screen icon ---------- */
  /* iPad and iPhone give a Home Screen app its own storage, so it cannot see a game started in Safari.
     The page that gets added therefore carries the game in its address, and the app picks it up the first time it opens. */
  const APP = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches, onAdd = () => new URLSearchParams(location.search).has('app');
  const note = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  async function carry() {
    if (!APP || !onAdd() || location.hash.length < 60) return; const code = location.hash.slice(1), mark = code.slice(-24), o = await G.peek(code); history.replaceState(null, '', location.pathname);
    if (!o || note('snacklings-carried') === mark) return;
    if (G.untouched()) { note('snacklings-carried', mark); G.adopt(o); setTimeout(() => toast('Your game came with you'), 900); } else if ((o.at || 0) > (S().at || 0)) { note('snacklings-carried', mark); setTimeout(offer, 900, o); }
  }
  function homeSheet() { sheetHTML('Play it like an app', `<p>Add Snacklings to your Home Screen from this page. Your day ${S().day} game goes with it.</p><ol class="steps"><li>Tap <b>Share</b> in Safari, the square with an arrow pointing up. If you don’t see it, look under the three dots.</li><li>Choose <b>Add to Home Screen</b>. You may need to scroll or tap View More.</li><li>Leave <b>Open as Web App</b> on if you see it, then tap <b>Add</b>.</li><li>Open Snacklings from the new icon and always play there.</li></ol><p>Already have an old Snacklings icon? Delete it once the new one shows your game.</p><button class="btn alt" data-a="close">Not now</button>`); }
  function welcome() { sheetHTML('Bring your game with you?', `<p>This app keeps its own save. If you have played in Safari, open the game there, tap the menu and choose Add to Home Screen. That copies your game. Then come back and paste it.</p><div class="acts"><button class="btn ok" data-a="pastegame">Paste my game</button><button class="btn alt" data-a="close">Start a new game</button></div>`); }
  async function goHome() {
    G.write(); const code = G.packShort(); try { if (window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': code.then(t => new Blob([t], { type: 'text/plain' })) })]); else await navigator.clipboard.writeText(await code); } catch (e) {}
    const c = '#' + await code; if (onAdd()) { history.replaceState(null, '', location.pathname + '?app=1' + c); show(homeSheet); } else location.href = location.pathname + '?app=1' + c;
  }
  async function pasteGame() { let o = null; try { o = await G.peek(await navigator.clipboard.readText()); } catch (e) {} if (o) { G.adopt(o); sel = -1; close(); toast('Welcome back! Your game is here'); } else { show(settings); say('No game was on the clipboard. Paste your code into the box, then tap Load this code.'); } }
  async function fromLink() { if (APP) { if (G.untouched() && !sheet) show(welcome); } else if (onAdd() && location.hash.length > 60) return show(homeSheet); if (!location.hash.startsWith('#LS1.')) return; const o = await G.peek(location.hash.slice(1)); history.replaceState(null, '', location.pathname + location.search); o ? offer(o) : toast('That link did not hold a whole game. Try copying the code instead'); }
  addEventListener('hashchange', fromLink);

  /* ---------- buttons ---------- */
  document.addEventListener('click', e => {
    if (e.target === modal) return close(); const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, w = b.dataset.w, s = S(); if (b.classList.contains('chip') && Date.now() - chipAt < 450) return; lastTouch = Date.now(); blip(480, .04);
    if (a !== 'reset') armed = false;
    ({
      close, house: () => show(house), book: () => show(book), shelf: () => { shelfSel = -1; show(shelf); }, goals: () => show(goals), shop: () => show(shop), cards: () => show(cards), zoom: () => { const f = sheet, id = w, n = b.dataset.n; show(() => sheetHTML(esc(n), `<div class="zoom ${id.startsWith('card') ? 'pc' : ''}">${pic(id, n)}</div><button class="btn" data-a="back">Back</button>`)); back = f; }, back: () => { const f = back; back = null; if (f) { sheet = f; modal.innerHTML = ''; f(); if (sheet === f && back === null) sheet = f; } else close(); }, map: () => show(map), region: () => show(regionSheet(w)), venue: () => show(venueSheet(w)), travel: () => { close(); sel = -1; G.travel(w); }, who: () => w.startsWith('h:') ? show(palSheet(w.slice(2))) : show(whoSheet(w)),
      pal: () => { const f = sheet; show(palSheet(w)); back = f && !modal.dataset.party ? f : helpers; delete modal.dataset.party; }, species: () => { const f = sheet, b0 = back; show(speciesSheet(w)); back = () => { f(); back = b0; }; }, page: () => { page = w; palOrder = null; modal.querySelector('.body').scrollTop = 0; helpers(); }, deck: () => { deck = w; modal.querySelector('.body').scrollTop = 0; cards(); },
      cardview: () => { const y = modal.querySelector('.body').scrollTop; show(cardSheet(+w, +b.dataset.i)); back = () => { cards(); modal.querySelector('.body').scrollTop = y; }; }, coat: () => G.swapLook(w), fork: () => show(chooseSheet(w)), grow: () => { const to = b.dataset.i; close(); G.choose(w, to); }, starter: () => show(starterSheet), partner: () => { close(); G.partner(w); },
      tool: () => { const f = sheet, t = TOOL[w]; show(() => sheetHTML(t.name, `<div class="hero small">${pic(w, t.name)}</div><p>${t.effect}</p><p>Used ${S().tools[w]} ${S().tools[w] === 1 ? 'time' : 'times'}. ${S().tools[w] >= 3 ? 'Mastered: its dishes finish 25% faster.' : 'Use it three times to master it.'}</p><button class="btn" data-a="back">Back</button>`)); back = f; }, ledger: () => show(ledger), settings: () => show(settings), fever: () => show(feverInfo),
      tin: () => { tinSel = -1; G.tinInit(); show(tin); }, parcel: G.openParcel, unpack: () => { close(); G.openParcel(); }, spares: () => { sel = -1; G.sellSpares(); }, collect: () => { sel = -1; G.collectAll(); }, servenow: () => G.serve(+b.dataset.o), tidy: () => { sel = -1; G.tidy(); }, helpers: () => { palOrder = null; show(helpers); }, team: () => { const f = sheet, b0 = back; if (G.toggleTeam(w)) return toast(`${esc(palName(w))} is ${S().team.includes(w) ? 'now working' : 'now resting'}`); const y = modal.querySelector('.body')?.scrollTop || 0; show(swapSheet(w)); back = () => { f(); back = b0; const q = modal.querySelector('.body'); if (q) q.scrollTop = y; }; }, swapin: () => { const to = b.dataset.i, f = back; G.swapTeam(w, to); toast(`${esc(palName(to))} is now working. ${esc(palName(w))} is resting`); back = null; if (f) { sheet = f; modal.innerHTML = ''; f(); if (sheet === f) sheet = helpers; } else show(helpers); }, fillteam: () => G.fillTeam(), feed: () => G.feed(w), checknow: checkNow, refresh, later: () => { askAt = Date.now() + 30 * 60000; close(); }, parts: () => { G.useParts(); }, uses: () => { if (!w) { const it = S().board[sel]; if (it) { back = null; show(uses(it.c, it.l)); } return; } const f = sheet, b0 = back, y = modal.querySelector('.body')?.scrollTop || 0; back = () => { back = b0; f(); const q = modal.querySelector('.body'); if (q) q.scrollTop = y; }; show(uses(w, +b.dataset.i)); }, src: () => { const b0 = back, f = sheet, y = modal.querySelector('.body')?.scrollTop || 0; back = () => { back = b0; f(); const b = modal.querySelector('.body'); if (b) b.scrollTop = y; }; show(source(w, +b.dataset.i)); }, spot: () => { const i = +b.dataset.i; close(); sel = i; redraw(); requestAnimationFrame(() => requestAnimationFrame(() => { const e = cells[i]; e.classList.add('spot'); setTimeout(() => e.classList.remove('spot'), 2600); })); }, fill: () => { sel = +b.dataset.i; G.fill(sel); }, endday: () => show(night),
      nextday: () => { close(); G.endDay(); }, want: () => { back = null; show(wantSheet(s.orders.find(o => o.id == b.dataset.o).wants[b.dataset.i])); },
      undo: G.undoSell, cook: () => { if (G.cookNow(w)) close(); },
      sell: () => { G.sell(sel); sel = -1; }, store: () => { G.store(sel); }, skip: () => G.skipCook(sel), ware: () => show(wareSheet(w)),
      reno: () => { const r = G.nextReno(); freshReno = r && r.key; if (G.renovate()) modal.querySelector('.body')?.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => freshReno = '', 900); }, tab: () => { tab = isNaN(w) ? w : +w; modal.querySelector('.body').scrollTop = 0; book(); }, claimfound: () => G.claimAllFound(() => true),
      goal: () => G.claimGoal(w), ledgerclaim: G.claimLedger, buy: () => G.buy(w),
      shelfmode: () => { shelfSel = shelfSel === -1 ? -2 : -1; shelf(); },
      unstore: () => { const i = +b.dataset.i; if (shelfSel === -1) G.unstore(i); else if (shelfSel === -2) { shelfSel = i; shelf(); } else { if (shelfSel !== i && G.same(s.storage[shelfSel], s.storage[i])) { G.mergeStored(shelfSel, i); tune([440, 660]); shelfSel = -2; } else shelfSel = shelfSel === i ? -2 : i; shelf(); } },
      tincell: () => tinTap(+b.dataset.i),
      sound: () => { s.sound = !s.sound; G.done(); settings(); },
      home: goHome, pastegame: pasteGame,
      copy: () => copyText(G.packShort(), 'Code copied. Paste it into Settings on your other device.'),
      send: async () => { const url = location.href.split(/[?#]/)[0] + '#' + await G.packShort(); if (navigator.share) { try { await navigator.share({ title: 'My Snacklings game', url }); return say('Open the link on your other device to carry on.'); } catch (x) { if (x.name === 'AbortError') return; } } copyText(Promise.resolve(url), 'Link copied. Open it on your other device.'); },
      load: async () => { const o = await G.peek($('#code').value); o ? offer(o) : say('That code did not work. Copy the whole code and try again.'); },
      adopt: () => { if (offered) { G.adopt(offered); offered = null; sel = -1; close(); toast('Welcome back! Your game is here'); } },
      reset: () => { if (!armed) { armed = true; settings(); } else { armed = false; G.reset(); sel = -1; close(); } },
    })[a]?.();
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && sheet) return close(); if (sheet || e.metaKey || e.ctrlKey || e.altKey) return;
    const a = { t: 'tidy', p: 'parcel', r: 'house', b: 'book', h: 'helpers', g: 'goals' }[e.key.toLowerCase()]; if (a) document.querySelector(`#app [data-a=${a}]`)?.click();
  });
  navigator.storage?.persist?.().catch(() => {});
  addEventListener('pagehide', G.write); document.addEventListener('visibilitychange', () => { if (document.hidden) G.write(); else { G.tick(); redraw(); } });

  /* ---------- clock ---------- */
  function second() {
    G.tick(); autoServe(); offerHello(); offerPartner(); offerUpdate(); if (sheet === tin && Date.now() - lastTouch > 6000) { lastTouch = Date.now() - 2500; tinHint(); }
    const s = S(), en = $('#en'); if (en) en.textContent = s.energy; const w = G.energyWait(), ew = $('#ew'); if (ew) ew.textContent = w ? time(w) : '';
    document.querySelectorAll('[data-t]').forEach(b => { const x = s.board[b.dataset.t]; if (x?.cook) b.style.width = Math.min(100, (Date.now() - x.start) / (x.end - x.start) * 100) + '%'; });
    if (s.board[sel]?.t === 'w' && s.board[sel].cook) drawInfo();
    if (Date.now() - lastTouch > 7000 && !sheet) { lastTouch = Date.now() - 3000; for (let i = 0; i < CELLS; i++) { const j = s.board.findIndex((x, k) => k > i && G.same(s.board[i], x)); if (j > 0) { [i, j].forEach(k => { const el = cells[k].firstElementChild; el?.classList.remove('hint'); void el?.offsetWidth; el?.classList.add('hint'); }); break; } } }
  }
  /* Pictures the player can meet soon, most urgent first */
  function soon() {
    const s = S(), open = Object.keys(CHAINS).filter(c => CHAINS[c].use || G.chainOpen(c)), up = c => CHAINS[c].items.map((_, k) => `item_${c}_${k + 1}`);
    return { now: [...[...ART_IDS].filter(i => i.startsWith('ui_')), ...[...document.querySelectorAll('#app img')].filter(i => !i.closest('#back,.face')).map(i => i.src.match(/(?:assets|world)\/(\w+)\.(?:png|webp|jpg)/)?.[1])],
      later: [...FOLK.map(f => f.id + '_portrait'), ...open.filter(c => !CHAINS[c].region).flatMap(up), ...G.menu().flatMap(r => r.needs.filter(([c]) => CHAINS[c].region).flatMap(([c, l]) => CHAINS[c].items.slice(0, l).map(x => x[1]))), ...Object.keys(GENS).filter(G.genOpen).map(k => GENS[k].art || 'gen_' + k), ...Object.keys(WARES).map(k => 'ware_' + k), ...G.openRecipes().map(r => r.art), ...s.team.map(id => palArt(id)), ...BUTTONS.map((_, k) => 'button_' + (k + 1)), G.nextReno() && `scene_${G.stage().id}_${G.nextReno().key}`] };
  }
  let ahead = ''; const lookAhead = () => { const k = [S().day, S().stage, S().renos.length].join(); if (k !== ahead) { ahead = k; Art.want(soon().later); } };
  async function boot() {
    const back = G.restore().then(carry).catch(() => {}); const el = $('#boot'); el.querySelector('.bootart').innerHTML = calm ? pic('burrlet', 'Burrlet') : `<span class="live" role="img" aria-label="Burrlet" style="background-image:url(${artSrc('motion/burrlet_idle')})"></span>`; const ids = [...new Set(soon().now.filter(Boolean))]; let n = 0;
    ids.forEach(id => Art.want([id]).then(() => { el.querySelector('i').style.width = ++n / ids.length * 100 + '%'; }));
    let known = false; try { known = localStorage.getItem('snacklings-ready') === '1'; } catch (e) {}
    await Promise.race([Art.want(ids), new Promise(r => setTimeout(r, known ? 120 : 12000))]); /* a device that has played before already holds these pictures */
    await Promise.race([back, new Promise(r => setTimeout(r, 4000))]); try { localStorage.setItem('snacklings-ready', '1'); } catch (e) {} el.classList.add('off'); scenery = true; drawCustomers(); setTimeout(() => el.remove(), 450); fit(); coach(); fromLink(); setTimeout(lookAhead, 600); setInterval(lookAhead, 5000);
  }
  if ('serviceWorker' in navigator && location.hostname.endsWith('github.io')) navigator.serviceWorker.register('sw.js').catch(() => {});
  buildBoard(); G.init(); draw(); fit(); boot(); coach(); second(); setInterval(second, 1000); document.fonts?.ready.then(() => { fit(); coach(); });
  document.addEventListener('contextmenu', e => { if (e.target.closest('#app')) e.preventDefault(); });
}

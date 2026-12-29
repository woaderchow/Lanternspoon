/* Drawing, touch and sound */
'use strict';
{
  const BUILD = +(document.currentScript?.src.match(/[?&]v=(\d+)/)?.[1] || 0);
  const $ = q => document.querySelector(q), S = () => G.S;
  const board = $('#board'), fx = $('#fx'), modal = $('#modal');
  let fresh = null, freshReno = '', sel = -1, lastTouch = Date.now(), sheet = null, tab = 'items', tinSel = -1;
  /* ---------- pictures ---------- */
  const foodPic = (c, l) => pic(`item_${c}_${l}`, CHAINS[c].items[l - 1][0]);
  const dishPic = id => pic('dish_' + id, RECIPES[id].name);
  const genPic = c => pic('gen_' + c, GENS[c].name);
  const helperPic = (id, st) => pic(`helper_${id}_${st + 1}`, HELPER[id].name);
  const guest = who => who.startsWith('h:') ? { name: HELPER[who.slice(2)].name, pal: 1, face: helperPic(who.slice(2), G.grown(who.slice(2)) || 0) } : (f => ({ name: f.name, face: pic('folk_' + f.id, f.name) }))(FOLK.find(f => f.id === who));
  const wantPic = w => w.dish ? dishPic(w.dish) : foodPic(w.c, w.l);
  const tint = c => CHAINS[c].tint;
  function itemHTML(it, i) {
    if (it.t === 'f') return `<div class="it ${needed(it) ? 'need' : ''}">${foodPic(it.c, it.l)}${CHAINS[it.c].use ? `<span class="lv">${it.l}</span>` : ''}</div>`;
    if (it.t === 'd') return `<div class="it dish ${needed(it) ? 'need' : ''}">${dishPic(it.c)}</div>`;
    if (it.t === 'b') return `<div class="it">${icon.chest()}<span class="lv">${it.n}</span></div>`.replace('class="ic"', 'class="pic"');
    if (it.t === 'g') return `<div class="it ${it.l < GEN_MIN ? 'part' : 'gen'}">${genPic(it.c)}<span class="lv">${it.l}</span>${it.l < GEN_MIN ? `<span class="bolt">${icon.part()}</span>` : ''}</div>`;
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
  function drawCustomers() {
    const s = S(), el = $('#customers'), x = el.scrollLeft;
    const html = s.dayDone ? `<div class="closed"><div class="big">Every table is happy</div><button class="btn ok" data-a="endday">Close up for the night</button></div>`
      : s.orders.map(o => ({ o, r: G.readiness(o) })).map(({ o, r }) => { const f = guest(o.who), ok = !r.includes(-1);
        return `<div class="cust ${ok ? 'ready' : ''}" data-o="${o.id}"><div class="face ${f.pal ? 'pal' : ''}">${f.face}</div><div class="ask"><b>${f.name}</b><div class="wants">${o.wants.map((w, i) => `<button class="want ${r[i] >= 0 ? 'ok' : ''}" style="--t:${w.dish ? '#fff' : tint(w.c)}" data-a="want" data-o="${o.id}" data-i="${i}" aria-label="${w.dish ? RECIPES[w.dish].name : CHAINS[w.c].items[w.l - 1][0]}">${wantPic(w)}</button>`).join('')}</div><div class="pay">${icon.coins()}${o.coins}${o.extra ? Object.keys(o.extra).map(k => icon[k]()).join('') : ''}</div></div></div>`; }).join('');
    if (el.dataset.h !== html) { el.dataset.h = html; const old = new Map([...el.querySelectorAll('.cust')].map(d => [d.dataset.o, d])), t = document.createElement('template'); t.innerHTML = html; const kids = [...t.content.children].map(d => { const o = old.get(d.dataset.o); return o && o.outerHTML === d.outerHTML ? o : d; }); el.replaceChildren(...kids); el.scrollLeft = x; }
    const bk = s.stage + s.renos.join(); if ($('#back').dataset.k !== bk) { $('#back').dataset.k = bk; $('#back').innerHTML = sceneHTML(s.stage, s.renos); }
  }
  function drawEvents() {
    const s = S(), f = s.fever, L = G.ledgerReady();
    set($('#events'), (fresh ? '<button class="chip go" data-a="update">Update ready</button>' : '') + (s.parcels.length ? `<button class="chip go" data-a="parcel">${icon.chest()} Parcels ${s.parcels.length}</button>` : '')
      + (f ? `<button class="chip hot" data-a="fever">Stove fever ${f.tier}<span class="bar"><i style="width:${f.tier > 2 ? 100 : f.pts / (4 + f.tier * 3) * 100}%"></i></span></button>` : '')
      + `<button class="chip" data-a="tidy">Tidy</button><button class="chip" data-a="tin">${icon.thread()} Button tin ${s.thread}</button><button class="chip ${L > 0 ? 'go' : ''}" data-a="ledger">Supper ledger</button><button class="chip" data-a="cards">${icon.pack()} Postcards</button>`);
  }
  function drawNav() {
    const s = S(), r = G.nextReno(), goals = GOALS.filter(g => !s.goals.got[g.id] && (s.goals.n[g.id] || 0) >= g.n).length, nw = Object.keys(s.found).filter(k => !s.claimed[k]).length;
    const b = (a, t, d) => `<button data-a="${a}">${pic('ui_nav_' + a, '', 'nv')}<span>${t}</span>${d || ''}</button>`, n = x => x ? `<span class="dot">${x}</span>` : '';
    set($('#nav'), b('house', 'Restaurant', (r && s.coins >= r.cost) || G.canMove() ? `<span class="dot h">${icon.hammer()}</span>` : '') + b('book', 'Recipes', n(nw)) + b('shelf', 'Pantry', s.storage.length ? `<span class="dot" style="background:#2c6e86">${s.storage.length}</span>` : '') + b('helpers', 'Snacklings') + b('goals', 'Goals', n(goals)) + b('shop', 'Shop', n(G.shopState().gift ? 0 : 1)));
  }
  const cells = [];
  function buildBoard() { for (let i = 0; i < CELLS; i++) { const d = document.createElement('div'); d.className = 'cell' + ((i % COLS + Math.floor(i / COLS)) % 2 ? ' alt' : ''); d.dataset.i = i; board.append(d); cells.push(d); } }
  const cache = [];
  function drawBoard() {
    needSet = new Set(); S().orders.forEach(o => o.wants.forEach(w => { needSet.add(w.dish ? 'd' + w.dish : w.c + w.l); if (w.dish) RECIPES[w.dish].needs.forEach(([c, l]) => needSet.add(c + l)); }));
    S().board.forEach((it, i) => { const h = it ? itemHTML(it, i) : ''; if (cache[i] !== h) { cells[i].innerHTML = h; cache[i] = h; } cells[i].classList.toggle('sel', i === sel && !!it); });
  }
  function drawInfo() {
    const it = S().board[sel], el = $('#info');
    if (!it && G.sold) { el.innerHTML = `<div class="t"><b>Sold for ${G.sold.n}</b>Changed your mind?</div><button class="btn alt" data-a="undo">Undo</button>`; return; }
    if (!it) { el.innerHTML = `<div class="t"><b>${G.stage().name}</b>Tap or hold a basket for ingredients, then drag matching pairs together.</div>`; return; }
    let n = '', d = '', b = '';
    if (it.t === 'f') { const c = CHAINS[it.c], nx = c.items[it.l]; n = c.items[it.l - 1][0]; d = it.c === 'egg' ? it.l < 4 ? 'Merge two alike. The fourth egg hatches.' : 'It is stirring! Tap again to hatch.' : c.use ? `Tap again to collect ${c.use[it.l - 1]}. Merge first for more.` : `${c.name}, step ${it.l} of ${c.items.length}. ${nx ? `Two make: ${nx[0]}` : 'Fully grown.'}`; }
    if (it.t === 'd') { n = RECIPES[it.c].name; d = 'Ready to serve.'; }
    if (it.t === 'b') { n = 'Treasure chest'; d = `Tap ${it.n} more times. No energy needed.`; }
    if (it.t === 'g') { const g = GENS[it.c]; n = `${g.name}, level ${it.l}`; d = it.l < GEN_MIN ? `A part. Works from level ${GEN_MIN}.` : `Makes ${Object.keys(g.out).map(c => CHAINS[c].name.toLowerCase()).join(' and ')}. 1 energy a tap.`; }
    if (it.t === 'w') { const left = it.end - Date.now(); n = WARES[it.c].name; d = it.cook ? left > 0 ? `${WARES[it.c].verb} ${RECIPES[it.cook].name}, ${time(left)}` : 'Done! Tap to plate up.' : it.in.length ? (p => p && p.missing.length ? `For ${RECIPES[p.id].name}, still needs ${p.missing.map(([c, l]) => CHAINS[c].items[l - 1][0].toLowerCase()).join(' and ')}.` : p ? `Ready to finish ${RECIPES[p.id].name}.` : 'Tap to take an ingredient back out.')(G.rest(sel)) : 'Drag recipe ingredients in here.';
      b = it.cook && left > 0 ? `<button class="btn ok" data-a="skip">${icon.tickets()} ${S().tickets}</button>` : `<button class="btn alt" data-a="ware" data-w="${it.c}">Recipes</button>`; }
    if (it.t !== 'w' && it.t !== 'b') b = `<button class="btn alt" data-a="store">Store</button>${G.canSell(sel) ? `<button class="btn" data-a="sell">Sell ${G.sellPrice(it)}</button>` : ''}`;
    el.innerHTML = `<div class="t"><b>${n}</b>${d}</div>${b}`;
  }
  let queued = false;
  function draw() { queued = false; if (sel >= 0 && !S().board[sel]) sel = -1; drawHud(); drawCustomers(); drawEvents(); drawNav(); drawBoard(); drawInfo(); drawFill(); coach(); if (sheet) sheet(); autoServe(); }
  /* Customers help themselves once their whole order is on the board. Waits while a piece is being dragged or a menu is open. */
  let serveT = 0; const readyOrder = () => S().dayDone ? null : S().orders.find(o => !G.readiness(o).includes(-1));
  function autoServe() { if (serveT || !readyOrder()) return; serveT = setTimeout(() => { serveT = 0; if (dr || sheet || $('#boot:not(.off)')) return; const o = readyOrder(); if (o) G.serve(o.id); }, 550); }
  /* A button on any started pot when the rest of its recipe is on the board */
  function drawFill() {
    set($('#fill'), S().board.map((w, i) => { const p = w && w.t === 'w' && G.rest(i); if (!p || p.missing.length || !p.used.length) return ''; const [x, y] = mid(i), c = cells[i].offsetWidth, half = Math.max(c * .72, 34), W = fx.offsetWidth;
      return `<button data-a="fill" data-i="${i}" style="left:${Math.min(W - half, Math.max(half, x))}px;top:${y + c * .3}px" aria-label="Add the other ingredients for ${esc(RECIPES[p.id].name)}">Add rest</button>`; }).join(''));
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

  function fit() { const w = $('#boardWrap'), c = Math.floor(Math.min((w.clientWidth - 12) / COLS, (w.clientHeight - 12) / ROWS)); document.documentElement.style.setProperty('--cell', Math.max(24, c) + 'px'); }
  let fitT; const refit = () => { cancelAnimationFrame(fitT); fitT = requestAnimationFrame(() => { fit(); drawFill(); coach(); }); };
  new ResizeObserver(refit).observe($('#boardWrap')); addEventListener('resize', () => { refit(); setTimeout(refit, 250); }); addEventListener('orientationchange', () => { dropGhost(); refit(); });
  ['gesturestart', 'dblclick'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));

  /* ---------- tutorial ---------- */
  function coach() {
    const el = $('#coach'), t = S().tut; if (t > 2 || S().day > 1 || !modal.hidden) { el.hidden = true; return; }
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
      const g = S().board[me.i]; if (dr !== me || me.g || sheet || !g || g.t !== 'g' || g.l < GEN_MIN || S().energy < 1 || S().board.every(Boolean)) return;
      me.held = 1; sel = me.i; G.tapGen(me.i); setTimeout(again, 170); };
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
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function burst(i, n, cols) { if (calm) return; const [x, y] = mid(i); for (let k = 0; k < n; k++) { const d = document.createElement('i'), a = k / n * 6.28, r = 24 + Math.random() * 26; d.className = 'spark'; d.style.cssText = `left:${x - 4}px;top:${y - 4}px;background:${cols[k % cols.length]};--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r}px`; fx.append(d); setTimeout(() => d.remove(), 600); } }
  function float(i, html) { const [x, y] = mid(i), d = document.createElement('div'); d.className = 'float'; d.style.cssText = `left:${x}px;top:${y - 14}px`; d.innerHTML = html; fx.append(d); setTimeout(() => d.remove(), 900); }
  const popCell = i => requestAnimationFrame(() => requestAnimationFrame(() => { const e = cells[i].firstElementChild; if (e) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } }));
  let ac;
  function blip(f, len = .09, type = 'triangle', vol = .09, at = 0) { if (!S().sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); } catch (e) {} }
  const tune = (a, gap = .07) => a.forEach((f, k) => blip(f, .2, 'triangle', .08, k * gap));
  const buzz = n => { try { if (S().sound) navigator.vibrate?.(n); } catch (e) {} };
  function toast(html) { const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = html; const t = $('#toasts'); if (t.lastElementChild?.innerHTML === d.innerHTML) return; t.append(d); while (t.children.length > 3) t.firstChild.remove(); setTimeout(() => d.remove(), 2300); }

  const party = ['#ffd23f', '#f2604a', '#5cc0d6', '#fff'];
  G.on((type, d) => {
    if (type === 'change') redraw();
    if (type === 'toast') { toast(d.text); blip(180, .12); }
    if (type === 'select') { sel = d.i; redraw(); }
    if (type === 'spawn') { popCell(d.to); blip(d.big ? 620 : 520 + Math.random() * 60, .07); if (d.big) burst(d.to, 12, party); }
    if (type === 'merge') { popCell(d.at); burst(d.at, 6 + d.l * 2, party); tune([330 + d.l * 60, 440 + d.l * 80], .05); buzz(8); }
    if (type === 'plop') blip(240, .1, 'sine', .15);
    if (type === 'cook') tune([260, 310, 390]);
    if (type === 'ding') { tune([880, 1175], .1); redraw(); }
    if (type === 'gain') { float(d.at, `+${d.n} ${icon[d.kind]()}`); tune([660, 880], .05); }
    if (type === 'fill') { const c = cells[d.to].getBoundingClientRect(); d.moved.forEach((m, k) => fly(foodPic(m.c, m.l), m.from, c.left + c.width / 2, c.top + c.height / 2, k)); setTimeout(() => popCell(d.to), calm ? 0 : 480); }
    if (type === 'served') { flyToGuest(d.o, d.cells); d.cells.forEach(i => burst(i, 10, party)); toast(`${guest(d.o.who).name} paid ${icon.coins()} ${d.o.coins}`); tune([523, 659, 784, 1046]); buzz(20); }
    if (type === 'reward' && Object.keys(d.r).length) { toast(giftHTML(d.r)); tune([587, 740, 880]); }
    if (type === 'fever') toast(`Stove fever level ${d.tier}! Cooking is faster`);
    if (type === 'pack') toast('<span class="got">' + d.got.map(g => `<span class="card ${g.dup ? '' : 'nw'}">${cardPic(g.s, g.c)}</span>`).join('') + '</span>');
    if (type === 'news') show(() => sheetHTML('New in the kitchen', `<p class="big">${d.news.join(' and ')}</p><p>Waiting in your parcels. Tap Parcels above the board to unpack.</p><button class="btn ok" data-a="close">Lovely</button>`));
    if (type === 'reno') tune([392, 494, 587, 784], .09);
    if (type === 'hatch') { tune([523, 659, 784, 1046, 1318], .09); show(() => sheetHTML(d.isNew ? 'A new friend!' : 'An old friend', `<div class="mid"><div class="hero">${helperPic(d.id, G.grown(d.id))}</div><p class="big">${HELPER[d.id].name}</p><p>${HELPER[d.id].about}</p><p>${d.isNew ? PERKS[HELPER[d.id].perk].text(PERKS[HELPER[d.id].perk].by[0]) + '.' : 'You already know each other, so it grew fonder of you.'}</p><button class="btn ok" data-a="helpers">See your snacklings</button></div>`)); }
    if (type === 'grew') setTimeout(() => { tune([392, 523, 659, 784, 1046], .1); show(() => sheetHTML('Look who grew up!', `<div class="mid"><div class="hero">${helperPic(d.id, d.st)}</div><p class="big">${STAGE_NAMES[d.st]} ${HELPER[d.id].name}</p><p>${PERKS[HELPER[d.id].perk].text(PERKS[HELPER[d.id].perk].by[d.st])}.</p><button class="btn ok" data-a="helpers">Lovely</button></div>`)); }, 50);
    if (type === 'moved') setTimeout(() => show(house), 0);
    if (type === 'missing') { blip(180, .1); toast('Still cooking that one up'); }
    if (type === 'noenergy') show(() => sheetHTML('Out of energy', `<p>One energy returns every ${TUNE.energySecs} seconds, even while the game is closed.</p><button class="btn" data-a="buy" data-w="energy">${icon.energy()} 100 for ${icon.gems()} ${G.energyPrice()}</button>`));
  });

  /* ---------- sheets ---------- */
  const sheetHTML = (title, body, tabs = '') => { const old = modal.querySelector('.body'), y = old ? old.scrollTop : 0; if (old && modal.dataset.t === title) { modal.querySelector('.tabhold').innerHTML = tabs; old.innerHTML = body; old.scrollTop = y; return; } modal.dataset.t = title; modal.innerHTML = `<div class="sheet" role="dialog" aria-label="${title}"><header><h2>${title}</h2><button class="x" data-a="close" aria-label="Close">✕</button></header><div class="tabhold">${tabs}</div><div class="body">${body}</div></div>`; };
  function show(f) { sheet = f; modal.hidden = false; modal.innerHTML = ''; f(); $('#coach').hidden = true; }
  function close() { sheet = null; modal.hidden = true; modal.innerHTML = ''; redraw(); }

  function house() {
    const s = S(), r = G.nextReno(), st = G.stage(), m = G.mastered(), last = s.stage === STAGES.length - 1;
    const next = r ? `<div class="row"><div class="g"><b class="big">${r.name}</b><span class="bar"><i style="width:${Math.min(100, s.coins / r.cost * 100)}%"></i></span></div><button class="btn ok" data-a="reno" ${s.coins < r.cost ? 'disabled' : ''}>${icon.coins()} ${r.cost}</button></div>`
      : G.canMove() ? `<button class="btn ok" data-a="move">Pack up for ${STAGES[s.stage + 1].name}</button>` : last && m === 8 ? '<p class="big">The whole lantern road is lit. Keep the kitchen open as long as you like.</p>' : `<p class="big">${m < 8 ? 'Repairs are done. Now serve every recipe once.' : 'Everything is ready. Finish today’s customers to travel on.'}</p>`;
    sheetHTML(st.name, `<p>${st.place}. ${st.blurb}</p>${sceneHTML(s.stage, s.renos, freshReno)}${next}<div class="row"><div class="g">Repairs ${s.renos.length} of 8. Recipes served ${m} of 8.</div></div><p>Each repair adds a recipe to the menu.</p><h3 class="chain">The lantern road</h3>${STAGES.map((x, i) => `<div class="row"><div class="g"><b>${x.name}</b><br>${x.place}</div>${i < s.stage ? `<button class="btn alt" data-a="visit" data-i="${i}">Visit</button>` : i === s.stage ? 'You are here' : 'Ahead'}</div>`).join('')}`);
  }
  function book() {
    const s = S(), tabs = `<div class="tabs"><button class="${tab === 'items' ? 'on' : ''}" data-a="tab" data-w="items">Ingredients</button>${STAGES.map((x, i) => i <= s.stage ? `<button class="${tab === i ? 'on' : ''}" data-a="tab" data-w="${i}">${x.name}</button>` : '').join('')}</div>`;
    const claimable = Object.keys(s.found).filter(k => !s.claimed[k]).length;
    const claim = claimable ? `<button class="btn ok" data-a="claimfound">Collect gems for ${claimable} new discoveries</button>` : '';
    let b;
    if (tab === 'items') b = Object.keys(CHAINS).filter(c => !CHAINS[c].use && (FOOD.includes(c) || STAGES.findIndex(x => x.id === c) <= s.stage)).map(c => `<h3 class="chain">${CHAINS[c].name}</h3><div class="tiles">${CHAINS[c].items.map((x, k) => { const f = s.found[`${c}_${k + 1}`]; return f ? `<button class="tile ${s.claimed[`${c}_${k + 1}`] ? '' : 'new'}" style="--t:${tint(c)}" data-a="zoom" data-w="item_${c}_${k + 1}" data-n="${esc(x[0])}">${foodPic(c, k + 1)}</button>` : '<div class="tile no" title="Not found yet">?</div>'; }).join('')}</div>`).join('');
    else b = '<div class="duo">' + Object.values(RECIPES).filter(r => r.stage === tab).map(r => recHTML(r)).join('') + '</div>';
    sheetHTML('Recipe book', claim + b, tabs);
  }
  const recHTML = r => { const open = r.stage < S().stage || G.recipeOpen(r), sv = S().served[r.id]; return `<div class="rec">${open ? `<button class="plate" data-a="zoom" data-w="dish_${r.id}" data-n="${esc(r.name)}">${dishPic(r.id)}</button>` : '<div class="plate tile no">?</div>'}<div><b class="num">${open ? r.name : 'Not on the menu yet'}</b> ${sv ? `<small>served ${sv}</small>` : ''}${open ? `<div class="needs"><span class="w">${pic('ware_' + r.ware, WARES[r.ware].name)}</span>${r.needs.map(([c, l]) => `<button class="want" style="--t:${tint(c)}" data-a="src" data-w="${c}" data-i="${l}" aria-label="Where ${esc(CHAINS[c].items[l - 1][0].toLowerCase())} comes from">${foodPic(c, l)}</button>`).join('+')}<span>${r.needs.map(([c, l]) => CHAINS[c].items[l - 1][0]).join(', ')}</span></div>` : '<div class="needs">Repair the restaurant or play more days</div>'}</div></div>`; };
  const wareSheet = w => () => sheetHTML(WARES[w].name, '<div class="duo">' + G.openRecipes().filter(r => r.ware === w).map(recHTML).join('') + '</div><p>Repairs add new recipes to the menu.</p>');
  /* Where an ingredient comes from, and how to grow it */
  const source = (c, l) => () => {
    const ch = CHAINS[c], g = Object.keys(GENS).find(k => GENS[k].out[c]), G1 = GENS[g], best = S().board.reduce((b, x, i) => x && x.t === 'g' && x.c === g && x.l >= GEN_MIN && (b < 0 || x.l > S().board[b].l) ? i : b, -1);
    const shelf = S().storage.some(x => x.t === 'g' && x.c === g && x.l >= GEN_MIN), parcel = S().parcels.some(x => x.t === 'g' && x.c === g && x.l >= GEN_MIN), n = S().board.filter(x => x && x.t === 'f' && x.c === c && x.l === l).length;
    const where = best >= 0 ? `<button class="btn ok" data-a="spot" data-i="${best}">Show me on the board</button>` : `<p><b>${shelf ? 'Yours is on the pantry shelf.' : parcel ? 'Yours is waiting in your parcels.' : G1.stage != null && G1.stage !== S().stage ? `You get this at ${STAGES[G1.stage].name}.` : G.genOpen(g) ? 'Merge its parts to build one.' : `It arrives on day ${G1.day || 3}.`}</b></p>`;
    sheetHTML(ch.items[l - 1][0], `<div class="from"><div class="it gen">${genPic(g)}</div><div><small>Comes from</small><b class="big">${G1.name}</b>${l > 1 ? `Pick ${ch.items[0][0].toLowerCase()} and merge up to step ${l}.` : 'Tap it to pick one.'} You have ${n} on the board.</div></div><div class="tiles">${ch.items.slice(0, l).map((x, k) => `<div class="tile ${k === l - 1 ? 'new' : ''}" style="--t:${ch.tint}">${foodPic(c, k + 1)}</div>`).join('')}</div><div class="acts">${where}${back ? '<button class="btn alt" data-a="back">Back</button>' : ''}</div>`);
  };
  const wantSheet = w => () => {
    if (w.dish) { const r = RECIPES[w.dish]; return sheetHTML(r.name, recHTML(r) + `<p>Drag these into the ${WARES[r.ware].name.toLowerCase()}. It starts on its own once everything is in.</p>${G.plan(r.id) ? `<button class="btn ok" data-a="cook" data-w="${r.id}">Cook it now</button>` : ''}`); }
    source(w.c, w.l)();
  };
  let shelfSel = -1;
  function shelf() {
    const s = S(); sheetHTML('Pantry shelf', `<p>${s.storage.length} of ${s.slots} spaces used. Tap to take something out. To merge two parts here, turn on merging first.</p><button class="btn ${shelfSel === -1 ? 'alt' : 'ok'}" data-a="shelfmode">${shelfSel === -1 ? 'Merge parts' : 'Done merging'}</button><div class="tiles" style="margin-top:12px">${Array.from({ length: s.slots }, (_, k) => { const it = s.storage[k]; return it ? `<button class="tile ${shelfSel === k ? 'new' : ''}" data-a="unstore" data-i="${k}" style="--t:${it.t === 'g' ? '#f3cd86' : it.t === 'f' ? tint(it.c) : '#fff'}">${it.t === 'g' ? genPic(it.c) : it.t === 'd' ? dishPic(it.c) : it.t === 'b' ? icon.chest() : foodPic(it.c, it.l)}${it.t === 'g' ? `<span class="lv">${it.l}</span>` : ''}</button>` : '<div class="tile no"></div>'; }).join('')}</div>${s.slots < TUNE.storageMax ? `<p></p><button class="btn" data-a="buy" data-w="slot">Add a space ${icon.gems()} 20</button>` : ''}`);
  }
  function helpers() {
    const s = S(), n = Object.keys(s.helpers).length, bi = G.berryCell(), berry = bi >= 0 ? s.board[bi] : null;
    sheetHTML('Snacklings', `<p>${n} of ${HELPERS.length} found. Merge eggs to hatch them. Up to three can work in the kitchen, and serving customers or eating wild berries helps them grow.</p><div class="duo">` + HELPERS.map(h => {
      if (!(h.id in s.helpers)) return `<div class="row"><div class="tile no hp">?</div><div class="g"><b>Not met yet</b><br>${h.home <= s.stage ? 'Its eggs can turn up now' : 'Lives near ' + STAGES[h.home].place}</div></div>`;
      const st = G.grown(h.id), p = s.helpers[h.id], on = s.team.includes(h.id), P = PERKS[h.perk];
      return `<div class="row"><button class="hp" data-a="ages" data-w="${h.id}" aria-label="See ${h.name} up close">${helperPic(h.id, st)}</button><div class="g"><b>${STAGE_NAMES[st]} ${h.name}</b><br>${P.text(P.by[st])}${st < 2 ? `<span class="bar"><i style="width:${(p - GROW[st]) / (GROW[st + 1] - GROW[st]) * 100}%"></i></span>` : ''}</div><div class="two"><button class="btn ${on ? 'ok' : 'alt'}" data-a="team" data-w="${h.id}">${on ? 'Working' : 'Resting'}</button>${st < 2 && berry ? `<button class="btn" data-a="feed" data-w="${h.id}">Feed <span class="bi">${foodPic('wild', berry.l)}</span></button>` : ''}</div></div>`; }).join('') + '</div>');
  }
  function goals() {
    const s = S(); sheetHTML('Goals', `<p>A new list arrives in ${time(s.goals.end - Date.now())}.</p>` + GOALS.map(g => { const n = Math.min(g.n, s.goals.n[g.id] || 0), got = s.goals.got[g.id]; return `<div class="row"><div class="g"><b>${g.text.replace('{n}', g.n)}</b><span class="bar"><i style="width:${n / g.n * 100}%"></i></span>${giftHTML(g.gift)}</div>${got ? 'Claimed' : `<button class="btn ok" data-a="goal" data-w="${g.id}" ${n < g.n ? 'disabled' : ''}>${n < g.n ? `${n}/${g.n}` : 'Claim'}</button>`}</div>`; }).join(''));
  }
  function ledger() {
    const s = S(), rdy = G.ledgerReady(); sheetHTML('Supper ledger', `<p>Every ${LEDGER_STEP} customers served fills a line. It is free, and a new page starts when this one is full.</p>${rdy > 0 ? `<button class="btn ok" data-a="ledgerclaim">Collect ${rdy} reward${rdy > 1 ? 's' : ''}</button>` : ''}${LEDGER.map((r, i) => { const need = (i + 1) * LEDGER_STEP; return `<div class="row"><b class="num" style="width:30px">${i + 1}</b><div class="g">${giftHTML(r)}</div>${i < s.ledger.taken ? 'Collected' : s.ledger.pts >= need ? 'Ready' : `${Math.max(0, need - s.ledger.pts)} to go`}</div>`; }).join('')}`);
  }
  const cardPic = (s, c) => pic(`card_${s + 1}_${c + 1}`, CARDS[s][1][c]);
  function cards() { const s = S(); sheetHTML('Postcards', '<p>Customers sometimes leave postcards. Finish a set for 40 gems and 100 energy. Spares turn into coins.</p>' + CARDS.map((x, k) => `<h3 class="chain">${x[0]}${s.setsDone.includes(k) ? ' (finished)' : ''}</h3><div class="cards">${x[1].map((_, c) => s.cards[k + '_' + c] ? `<button class="card" data-a="zoom" data-w="card_${k + 1}_${c + 1}" data-n="${esc(CARDS[k][1][c])}">${cardPic(k, c)}</button>` : '<div class="card no">?</div>').join('')}</div>`).join('')); }
  function shop() {
    const g = G.shopState(), row = (t, sub, w, price, dis) => `<div class="row"><div class="g"><b>${t}</b><br>${sub}</div><button class="btn ${w === 'gift' ? 'ok' : ''}" data-a="buy" data-w="${w}" ${dis ? 'disabled' : ''}>${price}</button></div>`;
    sheetHTML('Shop', '<p>Everything here uses coins and gems you earn by playing.</p>' + row('Daily gift', giftHTML({ energy: 30, gems: 5, tickets: 1 }), 'gift', g.gift ? 'Tomorrow' : 'Free', g.gift) + row('100 energy', 'Price resets each day', 'energy', `${icon.gems()} ${G.energyPrice()}`) + row('Treasure chest', 'Free ingredients and boosts', 'chest', `${icon.gems()} 25`) + row('3 quick-cook tickets', 'Finish a dish at once', 'tickets', `${icon.gems()} 15`) + row('Mystery part', 'A piece of one of your generators', 'part', `${icon.coins()} 300`));
  }
  const btnPic = l => pic('button_' + l, BUTTONS[l - 1][0]) + `<span class="lv">${l}</span>`;
  function tin() {
    const s = S(), t = s.tin; sheetHTML('Button tin', `<p>Tap two matching buttons. Each match uses one thread, and a new button rolls into the gap. ${icon.thread()} <b>${s.thread}</b></p><div class="tin">${t.cells.map((l, i) => `<button class="${tinSel === i ? 'sel' : ''}" data-a="tincell" data-i="${i}" aria-label="${BUTTONS[l - 1][0]}">${btnPic(l)}</button>`).join('')}</div><div class="prizes">${Object.keys(TIN_PRIZES).map(l => `<div class="${t.won[l] ? 'got' : ''}"><span class="b">${btnPic(+l)}</span>${giftHTML(TIN_PRIZES[l])}</div>`).join('')}</div><p>Prizes refill after you make the moon button. Tin ${t.round}.</p>`);
  }
  function night() { const s = S(); sheetHTML(`Day ${s.day} is done`, `<p>You served all ${s.dayTotal} customers. Here is tonight’s basket.</p><div class="row">${giftHTML(G.dayGift())}</div><button class="btn ok" data-a="nextday">Open for day ${s.day + 1}</button>`); }
  function feverInfo() { const f = S().fever; sheetHTML('Stove fever', f ? `<p>Serve customers to stoke the stove. Each level brings a gift and makes new dishes cook faster.</p><p class="big">Level ${f.tier} of 3. ${time(Math.max(0, f.end - Date.now()))} left.</p>` : '<p>The stove is resting.</p>'); }
  let armed = false, back = null;
  const ages = id => () => { const h = HELPER[id], st = G.grown(id), P = PERKS[h.perk]; sheetHTML(h.name, `<div class="hero">${helperPic(id, st)}</div><p>${h.about} ${P.text(P.by[st])}.</p><div class="ages">${STAGE_NAMES.map((n, i) => `<div>${i <= st ? helperPic(id, i) : '<div class="tile no">?</div>'}<b>${n}</b></div>`).join('')}</div><button class="btn" data-a="back">Back</button>`); };
  function settings() { const box = modal.querySelector('textarea'), v = box ? box.value : ''; sheetHTML('Settings', `<div class="row"><div class="g"><b>Sound</b></div><button class="btn alt" data-a="sound">${S().sound ? 'On' : 'Off'}</button></div><p></p><b class="big">Move your game to another device</b><p>Send yourself a link and open it on the other device. If you play from a Home Screen icon there, copy the code instead and paste it into this box.</p><button class="btn ok" data-a="send">Send a link</button> <button class="btn alt" data-a="copy">Copy my code</button><p></p><textarea id="code" aria-label="Save code" placeholder="Paste a code from your other device"></textarea><p id="codemsg"></p><button class="btn alt" data-a="load">Load this code</button><div class="row" style="margin-top:16px"><div class="g"><b>Start over</b><br>Erases this game.</div><button class="btn" data-a="reset">${armed ? 'Tap again to erase' : 'Erase'}</button></div>`); $('#code').value = v; }

  /* ---------- updates ---------- */
  /* version.json holds the newest build number. When it passes the one running here, offer a refresh at a calm moment. */
  let askAt = 0, looked = 0;
  async function lookForUpdate() {
    if (!BUILD || document.hidden || Date.now() - looked < 20000) return; looked = Date.now();
    try { const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const v = await r.json(); if (!(v.build > BUILD)) return;
      if (!fresh || fresh.build !== v.build) { fresh = v; const tried = +(new URLSearchParams(location.search).get('u')) === v.build; askAt = Date.now() + (tried ? 120000 : 0); redraw(); } } catch (e) {}
  }
  function offerUpdate() { if (!fresh || !askAt || Date.now() < askAt || sheet || dr || S().tut < 3 || $('#boot') || document.hidden) return; askAt = 0; show(updateSheet); }
  const updateSheet = () => sheetHTML('A new version is ready', `<p>Refresh to get the latest Snacklings. Your progress is saved.</p>${Array.isArray(fresh.news) && fresh.news.length ? `<b class="big">What’s new</b><ul>${fresh.news.slice(0, 6).map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}<div class="acts"><button class="btn ok" data-a="refresh">Refresh now</button><button class="btn alt" data-a="later">Later</button></div>`);
  async function refresh() { G.write(); const b = modal.querySelector('[data-a=refresh]'); if (b) { b.disabled = true; b.textContent = 'Refreshing'; }
    try { await Promise.race([fetch(location.pathname, { cache: 'reload' }), new Promise(r => setTimeout(r, 4000))]); } catch (e) {} location.replace(location.pathname + '?u=' + fresh.build); }
  setTimeout(lookForUpdate, 4000); setInterval(lookForUpdate, 180000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { looked = 0; lookForUpdate(); } });

  /* ---------- moving between devices ---------- */
  const say = t => { const m = $('#codemsg'); m ? m.textContent = t : toast(t); };
  async function copyText(text, good) { /* Safari needs the clipboard call inside the tap itself */
    try { if (window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then(t => new Blob([t], { type: 'text/plain' })) })]); else await navigator.clipboard.writeText(await text); say(good); }
    catch (x) { const c = $('#code'); if (c) { c.value = await text; c.focus(); c.select(); } say('Press and hold the code, then choose Copy.'); }
  }
  let offered = null;
  function offer(o) { offered = o; const line = x => `Day ${x.day}, ${STAGES[x.stage].name}`; show(() => sheetHTML('Load this game?', `<div class="row"><div class="g"><b>Arriving</b><br>${line(o)}</div></div><div class="row"><div class="g"><b>On this device now</b><br>${line(S())}</div></div><p>The arriving game will replace the one on this device.</p><button class="btn ok" data-a="adopt">Load it</button> <button class="btn alt" data-a="close">Keep this one</button>`)); }
  async function fromLink() { if (!location.hash.startsWith('#LS1.')) return; const o = await G.peek(location.hash.slice(1)); history.replaceState(null, '', location.pathname + location.search); o ? offer(o) : toast('That link did not hold a whole game. Try copying the code instead'); }
  addEventListener('hashchange', fromLink);

  /* ---------- buttons ---------- */
  document.addEventListener('click', e => {
    if (e.target === modal) return close(); const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, w = b.dataset.w, s = S(); lastTouch = Date.now(); blip(480, .04);
    if (a !== 'reset') armed = false;
    ({
      close, house: () => show(house), book: () => show(book), shelf: () => { shelfSel = -1; show(shelf); }, goals: () => show(goals), shop: () => show(shop), cards: () => show(cards), zoom: () => { const f = sheet, id = w, n = b.dataset.n; show(() => sheetHTML(esc(n), `<div class="zoom ${id.startsWith('card') ? 'pc' : ''}">${pic(id, n)}</div><button class="btn" data-a="back">Back</button>`)); back = f; }, back: () => { const f = back; f ? show(f) : close(); }, ages: () => { const f = sheet; show(ages(w)); back = f; }, visit: () => { const f = sheet, i = +b.dataset.i; show(() => sheetHTML(STAGES[i].name, `${sceneHTML(i, RENOS.map(r => r[0]))}<p>${STAGES[i].place}. ${STAGES[i].blurb}</p><button class="btn" data-a="back">Back</button>`)); back = f; }, ledger: () => show(ledger), settings: () => show(settings), fever: () => show(feverInfo),
      tin: () => { tinSel = -1; G.tinInit(); show(tin); }, parcel: G.openParcel, tidy: () => { sel = -1; G.tidy(); }, helpers: () => show(helpers), team: () => G.toggleTeam(w), feed: () => G.feed(w), update: () => { askAt = 0; show(updateSheet); }, refresh, later: () => { askAt = Date.now() + 30 * 60000; close(); }, src: () => { const f = sheet, y = modal.querySelector('.body')?.scrollTop || 0; back = () => { f(); const b = modal.querySelector('.body'); if (b) b.scrollTop = y; }; show(source(w, +b.dataset.i)); }, spot: () => { const i = +b.dataset.i; close(); sel = i; redraw(); requestAnimationFrame(() => requestAnimationFrame(() => { const e = cells[i]; e.classList.add('spot'); setTimeout(() => e.classList.remove('spot'), 2600); })); }, fill: () => { sel = +b.dataset.i; G.fill(sel); }, endday: () => show(night),
      nextday: () => { close(); G.endDay(); }, want: () => { back = null; show(wantSheet(s.orders.find(o => o.id == b.dataset.o).wants[b.dataset.i])); },
      undo: G.undoSell, cook: () => { if (G.cookNow(w)) close(); },
      sell: () => { G.sell(sel); sel = -1; }, store: () => { G.store(sel); }, skip: () => G.skipCook(sel), ware: () => show(wareSheet(w)),
      reno: () => { const r = G.nextReno(); freshReno = r && r.key; if (G.renovate()) modal.querySelector('.body')?.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => freshReno = '', 900); }, move: () => G.moveOn(), tab: () => { tab = w === 'items' ? w : +w; modal.querySelector('.body').scrollTop = 0; book(); }, claimfound: () => G.claimAllFound(() => true),
      goal: () => G.claimGoal(w), ledgerclaim: G.claimLedger, buy: () => G.buy(w),
      shelfmode: () => { shelfSel = shelfSel === -1 ? -2 : -1; shelf(); },
      unstore: () => { const i = +b.dataset.i; if (shelfSel === -1) G.unstore(i); else if (shelfSel === -2) { shelfSel = i; shelf(); } else { if (shelfSel !== i && G.same(s.storage[shelfSel], s.storage[i])) { G.mergeStored(shelfSel, i); tune([440, 660]); shelfSel = -2; } else shelfSel = shelfSel === i ? -2 : i; shelf(); } },
      tincell: () => { const i = +b.dataset.i; if (tinSel < 0) tinSel = i; else { const r = G.tinMerge(tinSel, i); if (r) { tune([400 + r.l * 60, 520 + r.l * 70], .05); tinSel = -1; } else tinSel = tinSel === i ? -1 : i; } tin(); },
      sound: () => { s.sound = !s.sound; G.done(); settings(); },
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
    G.tick(); autoServe(); offerUpdate(); const s = S(), en = $('#en'); if (en) en.textContent = s.energy; const w = G.energyWait(), ew = $('#ew'); if (ew) ew.textContent = w ? time(w) : '';
    document.querySelectorAll('[data-t]').forEach(b => { const x = s.board[b.dataset.t]; if (x?.cook) b.style.width = Math.min(100, (Date.now() - x.start) / (x.end - x.start) * 100) + '%'; });
    if (s.board[sel]?.t === 'w' && s.board[sel].cook) drawInfo();
    if (Date.now() - lastTouch > 7000 && !sheet) { lastTouch = Date.now() - 3000; for (let i = 0; i < CELLS; i++) { const j = s.board.findIndex((x, k) => k > i && G.same(s.board[i], x)); if (j > 0) { [i, j].forEach(k => { const el = cells[k].firstElementChild; el?.classList.remove('hint'); void el?.offsetWidth; el?.classList.add('hint'); }); break; } } }
  }
  /* Pictures the player can meet soon, most urgent first */
  function soon() {
    const s = S(), open = Object.keys(CHAINS).filter(c => CHAINS[c].use || G.chainOpen(c)), up = c => CHAINS[c].items.map((_, k) => `item_${c}_${k + 1}`);
    return { now: [...sceneIds(s.stage, s.renos), ...[...ART_IDS].filter(i => i.startsWith('ui_')), ...[...document.querySelectorAll('#app img')].map(i => i.src.match(/assets\/(\w+)\.png/)?.[1])],
      later: [...FOLK.map(f => 'folk_' + f.id), ...open.flatMap(up), ...Object.keys(GENS).filter(G.genOpen).map(k => 'gen_' + k), ...Object.keys(WARES).map(k => 'ware_' + k), ...G.openRecipes().map(r => 'dish_' + r.id), ...Object.keys(s.helpers).map(id => `helper_${id}_${G.grown(id) + 1}`), ...BUTTONS.map((_, k) => 'button_' + (k + 1)), G.nextReno() && `scene_${G.stage().id}_${G.nextReno().key}`] };
  }
  let ahead = ''; const lookAhead = () => { const k = [S().day, S().stage, S().renos.length].join(); if (k !== ahead) { ahead = k; Art.want(soon().later); } };
  async function boot() {
    const el = $('#boot'); el.querySelector('.bootart').innerHTML = pic('helper_butterbun_1', 'Butterbun'); const ids = [...new Set(soon().now.filter(Boolean))]; let n = 0;
    ids.forEach(id => Art.want([id]).then(() => { el.querySelector('i').style.width = ++n / ids.length * 100 + '%'; }));
    await Promise.race([Art.want(ids), new Promise(r => setTimeout(r, 12000))]); el.classList.add('off'); setTimeout(() => el.remove(), 450); fit(); coach(); fromLink(); setTimeout(lookAhead, 600); setInterval(lookAhead, 5000);
  }
  if ('serviceWorker' in navigator && location.hostname.endsWith('github.io')) navigator.serviceWorker.register('sw.js').catch(() => {});
  buildBoard(); G.init(); draw(); fit(); boot(); coach(); second(); setInterval(second, 1000); document.fonts?.ready.then(() => { fit(); coach(); });
  document.addEventListener('contextmenu', e => { if (e.target.closest('#app')) e.preventDefault(); });
}

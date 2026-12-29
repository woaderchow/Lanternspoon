/* Drawing, touch and sound */
'use strict';
{
  const $ = q => document.querySelector(q), S = () => G.S;
  const board = $('#board'), fx = $('#fx'), modal = $('#modal');
  let sel = -1, lastTouch = Date.now(), sheet = null, tab = 'items', tinSel = -1;
  const nav = {
    house: '<svg viewBox="0 0 24 24"><path d="M2 12 12 3l10 9-2 1v8H4v-8z" fill="#ffb84d"/><path d="M10 21v-6h4v6z" fill="#7a3b2c"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M3 4h8l1 1 1-1h8v16h-8l-1 1-1-1H3z" fill="#fdf3df"/><path d="M12 5v15M6 8h3M6 11h3M15 8h3M15 11h3" stroke="#a5472f" stroke-width="1.6"/></svg>',
    shelf: '<svg viewBox="0 0 24 24"><path d="M3 3h18v18H3z" fill="#b9713c"/><path d="M5 5h14v6H5zM5 13h14v6H5z" fill="#5a3018"/><path d="M7 7h3v4H7zM13 8h4v3h-4zM8 15h4v4H8zM15 14h2v5h-2z" fill="#9fd0a0"/></svg>',
    flag: '<svg viewBox="0 0 24 24"><path d="M5 2h2v20H5z" fill="#fdf3df"/><path d="M7 3h13l-4 5 4 5H7z" fill="#7cc0ae"/></svg>',
    helpers: '<svg viewBox="0 0 24 24"><path d="M12 3c5 0 8 7 8 11a8 7 0 0 1-16 0c0-4 3-11 8-11z" fill="#fbe6ee"/><circle cx="9" cy="13" r="1.6" fill="#33202f"/><circle cx="15" cy="13" r="1.6" fill="#33202f"/><path d="M10 16q2 2 4 0" stroke="#33202f" stroke-width="1.4" fill="none"/></svg>',
    shop: '<svg viewBox="0 0 24 24"><path d="M4 10h16v11H4z" fill="#fdf3df"/><path d="M2 4h20l-1 7a3 3 0 0 1-4 0 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-4 0z" fill="#e2557f"/><path d="M9 14h6v7H9z" fill="#7a3b2c"/></svg>',
  };

  /* ---------- pictures ---------- */
  const foodPic = (c, l) => pic(`item_${c}_${l}`, c === 'egg' ? eggSVG(l) : c === 'wild' ? berrySVG(l) : emo(CHAINS[c].items[l - 1][1]));
  const guest = who => who.startsWith('h:') ? { name: HELPER[who.slice(2)].name, face: helperSVG(HELPER[who.slice(2)], G.grown(who.slice(2)) || 0) } : (f => ({ name: f.name, face: folkSVG(f) }))(FOLK.find(f => f.id === who));
  const dishPic = id => pic('dish_' + id, emo(RECIPES[id].icon));
  const wantPic = w => w.dish ? dishPic(w.dish) : foodPic(w.c, w.l);
  const tint = c => CHAINS[c].tint;
  function itemHTML(it, i) {
    if (it.t === 'f') return `<div class="it ${needed(it) ? 'need' : ''}">${foodPic(it.c, it.l)}${CHAINS[it.c].use ? `<span class="lv">${it.l}</span>` : ''}</div>`;
    if (it.t === 'd') return `<div class="it dish ${needed(it) ? 'need' : ''}">${dishPic(it.c)}</div>`;
    if (it.t === 'b') return `<div class="it">${icon.chest()}<span class="lv">${it.n}</span></div>`.replace('class="ic"', 'class="pic"');
    if (it.t === 'g') return `<div class="it ${it.l < GEN_MIN ? 'part' : 'gen'}">${pic(`gen_${it.c}`, emo(GENS[it.c].icon))}<span class="lv">${it.l}</span>${it.l >= GEN_MIN ? `<span class="bolt">${icon.energy()}</span>` : ''}</div>`;
    const left = it.cook ? it.end - Date.now() : 0;
    return `<div class="it ware">${wareSVG(it.c)}${it.cook ? left > 0 ? `<span class="timer"><i data-t="${i}"></i></span>` : `<span class="rdy">${dishPic(it.cook)}</span>` : it.in.length ? `<span class="inside">${it.in.map(([c, l]) => emo(CHAINS[c].items[l - 1][1])).join('')}</span>` : ''}</div>`;
  }
  let needSet = new Set();
  const keyOf = it => it.t === 'd' ? 'd' + it.c : it.c + it.l;
  const needed = it => needSet.has(keyOf(it));
  const giftHTML = r => `<span class="gift">${Object.keys(r).map(k => `<span>${icon[k]()} ${r[k]}</span>`).join('')}</span>`;
  const time = ms => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h > 47 ? `${Math.floor(h / 24)} days` : h ? `${h}h ${m}m` : m ? `${m}m ${s % 60}s` : `${s}s`; };

  /* ---------- main screen ---------- */
  function drawHud() {
    const s = S();
    $('#hud').innerHTML = `<div class="day num">Day ${s.day}<small>${s.dayServed} of ${s.dayTotal} served</small></div>
      <button class="res num" data-a="shop" aria-label="Energy">${icon.energy()}<span id="en">${s.energy}</span><small id="ew"></small></button>
      <div class="res num">${icon.coins()}${s.coins}</div><button class="res num" data-a="shop" aria-label="Gems">${icon.gems()}${s.gems}</button>
      <button class="gear" data-a="settings" aria-label="Settings"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg></button>`;
  }
  function drawCustomers() {
    const s = S(), el = $('#customers'), x = el.scrollLeft;
    el.innerHTML = s.dayDone ? `<div class="closed"><div class="big">Every table is happy</div><button class="btn ok" data-a="endday">Close up for the night</button></div>`
      : s.orders.map(o => ({ o, r: G.readiness(o) })).map(({ o, r }) => { const f = guest(o.who), ok = !r.includes(-1);
        return `<div class="cust ${ok ? 'ready' : ''}" data-o="${o.id}"><div class="face">${f.face}</div><div class="wants">${o.wants.map((w, i) => `<button class="want ${r[i] >= 0 ? 'ok' : ''}" style="--t:${w.dish ? '#fff' : tint(w.c)}" data-a="want" data-o="${o.id}" data-i="${i}" aria-label="${w.dish ? RECIPES[w.dish].name : CHAINS[w.c].items[w.l - 1][0]}">${wantPic(w)}</button>`).join('')}</div><button class="pay" data-a="serve" data-id="${o.id}">${ok ? 'Serve' : ''} ${icon.coins()}${o.coins}${o.extra ? Object.keys(o.extra).map(k => icon[k]()).join('') : ''}</button></div>`; }).join('');
    el.scrollLeft = x;
  }
  function drawEvents() {
    const s = S(), f = s.fever, L = G.ledgerReady();
    $('#events').innerHTML = (s.parcels.length ? `<button class="chip go" data-a="parcel">${icon.chest()} Parcels ${s.parcels.length}</button>` : '')
      + (f ? `<button class="chip hot" data-a="fever">Stove fever ${f.tier}<span class="bar"><i style="width:${f.tier > 2 ? 100 : f.pts / (4 + f.tier * 3) * 100}%"></i></span></button>` : '')
      + `<button class="chip" data-a="tidy">Tidy</button><button class="chip" data-a="tin">${icon.thread()} Button tin ${s.thread}</button><button class="chip ${L > 0 ? 'go' : ''}" data-a="ledger">Supper ledger</button><button class="chip" data-a="cards">${icon.pack()} Postcards</button>`;
  }
  function drawNav() {
    const s = S(), r = G.nextReno(), goals = GOALS.filter(g => !s.goals.got[g.id] && (s.goals.n[g.id] || 0) >= g.n).length, nw = Object.keys(s.found).filter(k => !s.claimed[k]).length;
    const b = (a, ic, t, d) => `<button data-a="${a}">${pic('ui_nav_' + a, ic)}${t}${d || ''}</button>`, n = x => x ? `<span class="dot">${x}</span>` : '';
    $('#nav').innerHTML = b('house', nav.house, 'Restaurant', (r && s.coins >= r.cost) || G.canMove() ? `<span class="dot h">${icon.hammer()}</span>` : '') + b('book', nav.book, 'Recipes', n(nw)) + b('shelf', nav.shelf, 'Pantry', s.storage.length ? `<span class="dot" style="background:#54345a">${s.storage.length}</span>` : '') + b('helpers', nav.helpers, 'Helpers') + b('goals', nav.flag, 'Goals', n(goals)) + b('shop', nav.shop, 'Shop', n(G.shopState().gift ? 0 : 1));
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
    if (!it) { el.innerHTML = `<div class="t"><b>${G.stage().name}</b>Tap a basket for ingredients, then drag matching pairs together.</div>`; return; }
    let n = '', d = '', b = '';
    if (it.t === 'f') { const c = CHAINS[it.c], nx = c.items[it.l]; n = c.items[it.l - 1][0]; d = it.c === 'egg' ? it.l < 4 ? 'Merge two alike. The fourth egg hatches.' : 'It is stirring! Tap again to hatch.' : c.use ? `Tap again to collect ${c.use[it.l - 1]}. Merge first for more.` : `${c.name}, step ${it.l} of ${c.items.length}. ${nx ? `Two make: ${nx[0]} ${nx[1]}` : 'Fully grown.'}`; }
    if (it.t === 'd') { n = RECIPES[it.c].name; d = 'Ready to serve.'; }
    if (it.t === 'b') { n = 'Treasure chest'; d = `Tap ${it.n} more times. No energy needed.`; }
    if (it.t === 'g') { const g = GENS[it.c]; n = `${g.name}, level ${it.l}`; d = it.l < GEN_MIN ? `A part. Works from level ${GEN_MIN}.` : `Makes ${Object.keys(g.out).map(c => CHAINS[c].name.toLowerCase()).join(' and ')}. 1 energy a tap.`; }
    if (it.t === 'w') { const left = it.end - Date.now(); n = WARES[it.c].name; d = it.cook ? left > 0 ? `${WARES[it.c].verb} ${RECIPES[it.cook].name}, ${time(left)}` : 'Done! Tap to plate up.' : it.in.length ? 'Tap to take an ingredient back out.' : 'Drag recipe ingredients in here.';
      b = it.cook && left > 0 ? `<button class="btn ok" data-a="skip">${icon.tickets()} ${S().tickets}</button>` : `<button class="btn alt" data-a="ware" data-w="${it.c}">Recipes</button>`; }
    if (it.t !== 'w' && it.t !== 'b') b = `<button class="btn alt" data-a="store">Store</button>${G.canSell(sel) ? `<button class="btn" data-a="sell">Sell ${G.sellPrice(it)}</button>` : ''}`;
    el.innerHTML = `<div class="t"><b>${n}</b>${d}</div>${b}`;
  }
  let queued = false;
  function draw() { queued = false; if (sel >= 0 && !S().board[sel]) sel = -1; drawHud(); drawCustomers(); drawEvents(); drawNav(); drawBoard(); drawInfo(); coach(); if (sheet) sheet(); }
  const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };

  function fit() { const w = $('#boardWrap'), c = Math.floor(Math.min((w.clientWidth - 20) / COLS, (w.clientHeight - 16) / ROWS)); document.documentElement.style.setProperty('--cell', Math.max(24, c) + 'px'); }
  addEventListener('resize', fit);

  /* ---------- tutorial ---------- */
  function coach() {
    const el = $('#coach'), t = S().tut; if (t > 2 || S().day > 1 || !modal.hidden) { el.hidden = true; return; }
    el.hidden = false; el.textContent = ['Tap the garden basket to pick vegetables', 'Drag one item onto its twin to merge them', 'Make what your customers want, then press Serve'][t];
    el.style.top = (board.getBoundingClientRect().bottom - 62) + 'px';
  }

  /* ---------- touch ---------- */
  let dr = null;
  const cellAt = (x, y) => { const r = board.getBoundingClientRect(), s = r.width / COLS, c = Math.floor((x - r.left) / s), w = Math.floor((y - r.top) / s); return c < 0 || w < 0 || c >= COLS || w >= ROWS ? -1 : w * COLS + c; };
  board.addEventListener('pointerdown', e => { lastTouch = Date.now(); const i = cellAt(e.clientX, e.clientY); if (i < 0) return; board.setPointerCapture(e.pointerId); dr = { i, x: e.clientX, y: e.clientY, id: e.pointerId }; });
  board.addEventListener('pointermove', e => {
    if (!dr || e.pointerId !== dr.id || !S().board[dr.i]) return;
    if (!dr.g && Math.hypot(e.clientX - dr.x, e.clientY - dr.y) > 7) { dr.g = document.createElement('div'); dr.g.id = 'ghost'; dr.g.innerHTML = cells[dr.i].innerHTML; document.body.append(dr.g); cells[dr.i].style.opacity = .25; sel = dr.i; drawInfo(); }
    if (dr.g) { dr.g.style.left = e.clientX + 'px'; dr.g.style.top = e.clientY + 'px'; const o = cellAt(e.clientX, e.clientY); if (o !== dr.o) { cells[dr.o]?.classList.remove('over'); cells[o]?.classList.add('over'); dr.o = o; } }
  });
  const end = e => {
    if (!dr || e.pointerId !== dr.id) return; const d = dr; dr = null;
    if (d.g) { d.g.remove(); cells[d.i].style.opacity = ''; cells[d.o]?.classList.remove('over'); if (e.type === 'pointerup' && d.o >= 0 && d.o !== d.i) { const r = G.drop(d.i, d.o); if (r) sel = d.o; } redraw(); return; }
    if (e.type === 'pointerup') tap(d.i);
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
  function blip(f, len = .09, type = 'triangle', vol = .09, at = 0) { if (!S().sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); } catch (e) {} }
  const tune = (a, gap = .07) => a.forEach((f, k) => blip(f, .2, 'triangle', .08, k * gap));
  const buzz = n => { try { if (S().sound) navigator.vibrate?.(n); } catch (e) {} };
  function toast(html) { const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = html; const t = $('#toasts'); if (t.lastElementChild?.innerHTML === d.innerHTML) return; t.append(d); while (t.children.length > 3) t.firstChild.remove(); setTimeout(() => d.remove(), 2300); }

  const party = ['#ffd34d', '#e2557f', '#7cc0ae', '#fff'];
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
    if (type === 'served') { d.cells.forEach(i => burst(i, 10, party)); toast(`${guest(d.o.who).name} paid ${icon.coins()} ${d.o.coins}`); tune([523, 659, 784, 1046]); buzz(20); }
    if (type === 'reward' && Object.keys(d.r).length) { toast(giftHTML(d.r)); tune([587, 740, 880]); }
    if (type === 'fever') toast(`Stove fever level ${d.tier}! Cooking is faster`);
    if (type === 'pack') toast('Postcards: ' + d.got.map(g => cardPic(g.s, g.c) + (g.dup ? '' : ' new')).join(' '));
    if (type === 'news') show(() => sheetHTML('New in the kitchen', `<p class="big">${d.news.join(' and ')}</p><p>Waiting in your parcels. Tap Parcels above the board to unpack.</p><button class="btn ok" data-a="close">Lovely</button>`));
    if (type === 'reno') tune([392, 494, 587, 784], .09);
    if (type === 'hatch') { tune([523, 659, 784, 1046, 1318], .09); show(() => sheetHTML(d.isNew ? 'A new friend!' : 'An old friend', `<div class="mid"><div class="hero">${helperSVG(HELPER[d.id], G.grown(d.id))}</div><p class="big">${HELPER[d.id].name}</p><p>${HELPER[d.id].about}</p><p>${d.isNew ? PERKS[HELPER[d.id].perk].text(PERKS[HELPER[d.id].perk].by[0]) + '.' : 'You already know each other, so it grew fonder of you.'}</p><button class="btn ok" data-a="helpers">See helpers</button></div>`)); }
    if (type === 'grew') setTimeout(() => { tune([392, 523, 659, 784, 1046], .1); show(() => sheetHTML('Look who grew up!', `<div class="mid"><div class="hero">${helperSVG(HELPER[d.id], d.st)}</div><p class="big">${STAGE_NAMES[d.st]} ${HELPER[d.id].name}</p><p>${PERKS[HELPER[d.id].perk].text(PERKS[HELPER[d.id].perk].by[d.st])}.</p><button class="btn ok" data-a="helpers">Lovely</button></div>`)); }, 50);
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
    sheetHTML(st.name, `<p>${st.place}. ${st.blurb}</p>${sceneSVG(s.stage, s.renos)}${next}<div class="row"><div class="g">Repairs ${s.renos.length} of 8. Recipes served ${m} of 8.</div></div><p>Each repair adds a recipe to the menu.</p><h3 class="chain">The lantern road</h3>${STAGES.map((x, i) => `<div class="row"><div class="g"><b>${x.name}</b><br>${x.place}</div>${i < s.stage ? 'Finished' : i === s.stage ? 'You are here' : 'Ahead'}</div>`).join('')}`);
  }
  function book() {
    const s = S(), tabs = `<div class="tabs"><button class="${tab === 'items' ? 'on' : ''}" data-a="tab" data-w="items">Ingredients</button>${STAGES.map((x, i) => i <= s.stage ? `<button class="${tab === i ? 'on' : ''}" data-a="tab" data-w="${i}">${x.name}</button>` : '').join('')}</div>`;
    const claimable = Object.keys(s.found).filter(k => !s.claimed[k]).length;
    const claim = claimable ? `<button class="btn ok" data-a="claimfound">Collect gems for ${claimable} new discoveries</button>` : '';
    let b;
    if (tab === 'items') b = Object.keys(CHAINS).filter(c => !CHAINS[c].use && (FOOD.includes(c) || STAGES.findIndex(x => x.id === c) <= s.stage)).map(c => `<h3 class="chain">${CHAINS[c].name}</h3><div class="tiles">${CHAINS[c].items.map((x, k) => { const f = s.found[`${c}_${k + 1}`]; return `<div class="tile ${f ? s.claimed[`${c}_${k + 1}`] ? '' : 'new' : 'no'}" style="--t:${tint(c)}" title="${f ? x[0] : 'Not found yet'}">${foodPic(c, k + 1)}</div>`; }).join('')}</div>`).join('');
    else b = Object.values(RECIPES).filter(r => r.stage === tab).map(r => recHTML(r)).join('');
    sheetHTML('Recipe book', claim + b, tabs);
  }
  const recHTML = r => { const open = r.stage < S().stage || G.recipeOpen(r), sv = S().served[r.id]; return `<div class="rec"><div class="plate ${open ? '' : 'tile no'}">${dishPic(r.id)}</div><div><b class="num">${open ? r.name : 'Not on the menu yet'}</b> ${sv ? `<small>served ${sv}</small>` : ''}${open ? `<div class="needs"><span class="w">${wareSVG(r.ware)}</span>${r.needs.map(([c, l]) => `<span class="want" style="--t:${tint(c)}">${foodPic(c, l)}</span>`).join('+')}<span>${r.needs.map(([c, l]) => CHAINS[c].items[l - 1][0]).join(', ')}</span></div>` : '<div class="needs">Repair the restaurant or play more days</div>'}</div></div>`; };
  const wareSheet = w => () => sheetHTML(WARES[w].name, G.openRecipes().filter(r => r.ware === w).map(recHTML).join('') || '<p>Nothing on the menu uses this yet. Repairs add new recipes.</p>');
  const wantSheet = w => () => {
    if (w.dish) { const r = RECIPES[w.dish]; return sheetHTML(r.name, recHTML(r) + `<p>Drag these into the ${WARES[r.ware].name.toLowerCase()}. It starts on its own once everything is in.</p>`); }
    const c = CHAINS[w.c], g = Object.keys(GENS).find(k => GENS[k].out[w.c]);
    sheetHTML(c.items[w.l - 1][0], `<p>Comes from the ${GENS[g].name.toLowerCase()}. Merge up to step ${w.l}.</p><div class="tiles">${c.items.slice(0, w.l).map((x, k) => `<div class="tile" style="--t:${c.tint}">${foodPic(w.c, k + 1)}</div>`).join('')}</div>`);
  };
  let shelfSel = -1;
  function shelf() {
    const s = S(); sheetHTML('Pantry shelf', `<p>${s.storage.length} of ${s.slots} spaces used. Tap to take something out. To merge two parts here, turn on merging first.</p><button class="btn ${shelfSel === -1 ? 'alt' : 'ok'}" data-a="shelfmode">${shelfSel === -1 ? 'Merge parts' : 'Done merging'}</button><div class="tiles" style="margin-top:12px">${Array.from({ length: s.slots }, (_, k) => { const it = s.storage[k]; return it ? `<button class="tile ${shelfSel === k ? 'new' : ''}" data-a="unstore" data-i="${k}" style="--t:${it.t === 'g' ? '#f3cd86' : it.t === 'f' ? tint(it.c) : '#fff'}">${it.t === 'g' ? pic('gen_' + it.c, emo(GENS[it.c].icon)) : it.t === 'd' ? dishPic(it.c) : it.t === 'b' ? icon.chest() : foodPic(it.c, it.l)}${it.t === 'g' ? `<span class="lv">${it.l}</span>` : ''}</button>` : '<div class="tile no"></div>'; }).join('')}</div>${s.slots < TUNE.storageMax ? `<p></p><button class="btn" data-a="buy" data-w="slot">Add a space ${icon.gems()} 20</button>` : ''}`);
  }
  function helpers() {
    const s = S(), n = Object.keys(s.helpers).length, bi = G.berryCell(), berry = bi >= 0 ? s.board[bi] : null;
    sheetHTML('Hearthlings', `<p>${n} of ${HELPERS.length} found. Merge eggs to hatch them. Up to three can work in the kitchen, and serving customers or eating wild berries helps them grow.</p>` + HELPERS.map(h => {
      if (!(h.id in s.helpers)) return `<div class="row"><div class="tile no hp">?</div><div class="g"><b>Not met yet</b><br>${h.home <= s.stage ? 'Its eggs can turn up now' : 'Lives near ' + STAGES[h.home].place}</div></div>`;
      const st = G.grown(h.id), p = s.helpers[h.id], on = s.team.includes(h.id), P = PERKS[h.perk];
      return `<div class="row"><div class="hp">${helperSVG(h, st)}</div><div class="g"><b>${STAGE_NAMES[st]} ${h.name}</b><br>${P.text(P.by[st])}${st < 2 ? `<span class="bar"><i style="width:${(p - GROW[st]) / (GROW[st + 1] - GROW[st]) * 100}%"></i></span>` : ''}</div><div class="two"><button class="btn ${on ? 'ok' : 'alt'}" data-a="team" data-w="${h.id}">${on ? 'Working' : 'Resting'}</button>${st < 2 && berry ? `<button class="btn" data-a="feed" data-w="${h.id}">Feed <span class="bi">${berrySVG(berry.l)}</span></button>` : ''}</div></div>`; }).join(''));
  }
  function goals() {
    const s = S(); sheetHTML('Goals', `<p>A new list arrives in ${time(s.goals.end - Date.now())}.</p>` + GOALS.map(g => { const n = Math.min(g.n, s.goals.n[g.id] || 0), got = s.goals.got[g.id]; return `<div class="row"><div class="g"><b>${g.text.replace('{n}', g.n)}</b><span class="bar"><i style="width:${n / g.n * 100}%"></i></span>${giftHTML(g.gift)}</div>${got ? 'Claimed' : `<button class="btn ok" data-a="goal" data-w="${g.id}" ${n < g.n ? 'disabled' : ''}>${n < g.n ? `${n}/${g.n}` : 'Claim'}</button>`}</div>`; }).join(''));
  }
  function ledger() {
    const s = S(), rdy = G.ledgerReady(); sheetHTML('Supper ledger', `<p>Every ${LEDGER_STEP} customers served fills a line. It is free, and a new page starts when this one is full.</p>${rdy > 0 ? `<button class="btn ok" data-a="ledgerclaim">Collect ${rdy} reward${rdy > 1 ? 's' : ''}</button>` : ''}${LEDGER.map((r, i) => { const need = (i + 1) * LEDGER_STEP; return `<div class="row"><b class="num" style="width:30px">${i + 1}</b><div class="g">${giftHTML(r)}</div>${i < s.ledger.taken ? 'Collected' : s.ledger.pts >= need ? 'Ready' : `${Math.max(0, need - s.ledger.pts)} to go`}</div>`; }).join('')}`);
  }
  const cardPic = (s, c) => pic(`card_${s + 1}_${c + 1}`, emo(CARDS[s][1][c]));
  function cards() { const s = S(); sheetHTML('Postcards', '<p>Customers sometimes leave postcards. Finish a set for 40 gems and 100 energy. Spares turn into coins.</p>' + CARDS.map((x, k) => `<h3 class="chain">${x[0]}${s.setsDone.includes(k) ? ' (finished)' : ''}</h3><div class="cards">${x[1].map((_, c) => s.cards[k + '_' + c] ? `<div class="card">${cardPic(k, c)}</div>` : '<div class="card no">?</div>').join('')}</div>`).join('')); }
  function shop() {
    const g = G.shopState(), row = (t, sub, w, price, dis) => `<div class="row"><div class="g"><b>${t}</b><br>${sub}</div><button class="btn ${w === 'gift' ? 'ok' : ''}" data-a="buy" data-w="${w}" ${dis ? 'disabled' : ''}>${price}</button></div>`;
    sheetHTML('Shop', '<p>Everything here uses coins and gems you earn by playing.</p>' + row('Daily gift', giftHTML({ energy: 30, gems: 5, tickets: 1 }), 'gift', g.gift ? 'Tomorrow' : 'Free', g.gift) + row('100 energy', 'Price resets each day', 'energy', `${icon.gems()} ${G.energyPrice()}`) + row('Treasure chest', 'Free ingredients and boosts', 'chest', `${icon.gems()} 25`) + row('3 quick-cook tickets', 'Finish a dish at once', 'tickets', `${icon.gems()} 15`) + row('Mystery part', 'A piece of one of your generators', 'part', `${icon.coins()} 300`));
  }
  const btnSVG = (l, c = '') => pic('button_' + l, `<svg viewBox="0 0 40 40" class="pic ${c}"><circle cx="20" cy="20" r="18" fill="${BUTTONS[l - 1][1]}" stroke="#0004" stroke-width="2"/><circle cx="20" cy="20" r="12.5" fill="none" stroke="#fff8" stroke-width="2"/>${(l % 2 ? [[16, 20], [24, 20]] : [[16, 16], [24, 16], [16, 24], [24, 24]]).map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="2.4" fill="#0008"/>`).join('')}<text x="20" y="38" text-anchor="middle" font-size="10" font-weight="800" fill="#fff" stroke="#0009" stroke-width="2.4" paint-order="stroke">${l}</text></svg>`);
  function tin() {
    const s = S(), t = s.tin; sheetHTML('Button tin', `<p>Tap two matching buttons. Each match uses one thread, and a new button rolls into the gap. ${icon.thread()} <b>${s.thread}</b></p><div class="tin">${t.cells.map((l, i) => `<button class="${tinSel === i ? 'sel' : ''}" data-a="tincell" data-i="${i}" aria-label="${BUTTONS[l - 1][0]}">${btnSVG(l)}</button>`).join('')}</div><div class="prizes">${Object.keys(TIN_PRIZES).map(l => `<div class="${t.won[l] ? 'got' : ''}">${btnSVG(+l, 'b')}${giftHTML(TIN_PRIZES[l])}</div>`).join('')}</div><p>Prizes refill after you make the moon button. Tin ${t.round}.</p>`);
  }
  function night() { const s = S(); sheetHTML(`Day ${s.day} is done`, `<p>You served all ${s.dayTotal} customers. Here is tonight’s basket.</p><div class="row">${giftHTML(G.dayGift())}</div><button class="btn ok" data-a="nextday">Open for day ${s.day + 1}</button>`); }
  function feverInfo() { const f = S().fever; sheetHTML('Stove fever', f ? `<p>Serve customers to stoke the stove. Each level brings a gift and makes new dishes cook faster.</p><p class="big">Level ${f.tier} of 3. ${time(Math.max(0, f.end - Date.now()))} left.</p>` : '<p>The stove is resting.</p>'); }
  let armed = false;
  function settings() { const box = modal.querySelector('textarea'), v = box ? box.value : ''; sheetHTML('Settings', `<div class="row"><div class="g"><b>Sound</b></div><button class="btn alt" data-a="sound">${S().sound ? 'On' : 'Off'}</button></div><p></p><b>Move your game to another device</b><p>The game saves on this device by itself. To move it, copy the code, then paste it on the other device.</p><textarea id="code" aria-label="Save code"></textarea><p id="codemsg"></p><button class="btn ok" data-a="copy">Copy my code</button> <button class="btn alt" data-a="load">Load this code</button><div class="row" style="margin-top:16px"><div class="g"><b>Start over</b><br>Erases this game.</div><button class="btn" data-a="reset">${armed ? 'Tap again to erase' : 'Erase'}</button></div>`); $('#code').value = v; }

  /* ---------- buttons ---------- */
  document.addEventListener('click', e => {
    if (e.target === modal) return close(); const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, w = b.dataset.w, s = S(); lastTouch = Date.now(); blip(480, .04);
    if (a !== 'reset') armed = false;
    ({
      close, house: () => show(house), book: () => show(book), shelf: () => { shelfSel = -1; show(shelf); }, goals: () => show(goals), shop: () => show(shop), cards: () => show(cards), ledger: () => show(ledger), settings: () => show(settings), fever: () => show(feverInfo),
      tin: () => { tinSel = -1; G.tinInit(); show(tin); }, parcel: G.openParcel, tidy: () => { sel = -1; G.tidy(); }, helpers: () => show(helpers), team: () => G.toggleTeam(w), feed: () => G.feed(w), serve: () => G.serve(+b.dataset.id), endday: () => show(night),
      nextday: () => { close(); G.endDay(); }, want: () => show(wantSheet(s.orders.find(o => o.id == b.dataset.o).wants[b.dataset.i])),
      sell: () => { G.sell(sel); sel = -1; }, store: () => { G.store(sel); }, skip: () => G.skipCook(sel), ware: () => show(wareSheet(w)),
      reno: () => G.renovate(), move: () => G.moveOn(), tab: () => { tab = w === 'items' ? w : +w; modal.querySelector('.body').scrollTop = 0; book(); }, claimfound: () => G.claimAllFound(() => true),
      goal: () => G.claimGoal(w), ledgerclaim: G.claimLedger, buy: () => G.buy(w),
      shelfmode: () => { shelfSel = shelfSel === -1 ? -2 : -1; shelf(); },
      unstore: () => { const i = +b.dataset.i; if (shelfSel === -1) G.unstore(i); else if (shelfSel === -2) { shelfSel = i; shelf(); } else { if (shelfSel !== i && G.same(s.storage[shelfSel], s.storage[i])) { G.mergeStored(shelfSel, i); tune([440, 660]); shelfSel = -2; } else shelfSel = shelfSel === i ? -2 : i; shelf(); } },
      tincell: () => { const i = +b.dataset.i; if (tinSel < 0) tinSel = i; else { const r = G.tinMerge(tinSel, i); if (r) { tune([400 + r.l * 60, 520 + r.l * 70], .05); tinSel = -1; } else tinSel = tinSel === i ? -1 : i; } tin(); },
      sound: () => { s.sound = !s.sound; G.done(); settings(); },
      copy: () => { $('#code').value = G.pack(); $('#code').select(); const ok = () => $('#codemsg') && ($('#codemsg').textContent = 'Copied.'), no = () => $('#codemsg') && ($('#codemsg').textContent = 'Press and hold the code to copy it.'); navigator.clipboard ? navigator.clipboard.writeText($('#code').value).then(ok, no) : no(); },
      load: () => { if (G.unpack($('#code').value)) { close(); toast('Game loaded'); } else $('#codemsg').textContent = 'That code did not work. Copy the whole code and try again.'; },
      reset: () => { if (!armed) { armed = true; settings(); } else { armed = false; G.reset(); sel = -1; close(); } },
    })[a]?.();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && sheet) close(); });
  addEventListener('pagehide', G.write); document.addEventListener('visibilitychange', () => { if (document.hidden) G.write(); else { G.tick(); redraw(); } });

  /* ---------- clock ---------- */
  function second() {
    G.tick(); const s = S(), en = $('#en'); if (en) en.textContent = s.energy; const w = G.energyWait(), ew = $('#ew'); if (ew) ew.textContent = w ? time(w) : '';
    document.querySelectorAll('[data-t]').forEach(b => { const x = s.board[b.dataset.t]; if (x?.cook) b.style.width = Math.min(100, (Date.now() - x.start) / (x.end - x.start) * 100) + '%'; });
    if (s.board[sel]?.t === 'w' && s.board[sel].cook) drawInfo();
    if (Date.now() - lastTouch > 7000 && !sheet) { lastTouch = Date.now() - 3000; for (let i = 0; i < CELLS; i++) { const j = s.board.findIndex((x, k) => k > i && G.same(s.board[i], x)); if (j > 0) { [i, j].forEach(k => { const el = cells[k].firstElementChild; el?.classList.remove('hint'); void el?.offsetWidth; el?.classList.add('hint'); }); break; } } }
  }
  buildBoard(); G.init(); draw(); fit(); coach(); second(); setInterval(second, 1000); document.fonts?.ready.then(() => { fit(); coach(); });
  document.addEventListener('contextmenu', e => { if (e.target.closest('#app')) e.preventDefault(); });
}

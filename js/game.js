/* Snacklings rules. No drawing here: ui.js listens through G.on(). */
'use strict';
const SAVE_KEY = 'lanternspoon-save-1';
const G = (() => {
  let S, listeners = [], saveT = null;
  const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];
  const now = () => Date.now(), dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const emit = (type, data) => listeners.forEach(f => f(type, data || {}));
  const weighted = o => { let t = rnd(Object.values(o).reduce((a, b) => a + b, 0)); for (const k in o) if ((t -= o[k]) < 0) return k; };

  function fresh() {
    return { v: 1, board: Array(CELLS).fill(null), energy: TUNE.energyMax, energyAt: now(), coins: TUNE.startCoins, gems: TUNE.startGems, tickets: 3, thread: 6,
      day: 1, stage: 0, renos: [], served: {}, doneStages: [], orders: [], dayTotal: 0, dayServed: 0, dayDone: false, storage: [], slots: TUNE.storageStart, parcels: [],
      found: {}, claimed: {}, cards: {}, setsDone: [], helpers: {}, team: [], hatched: 0, fever: null, feverRest: 0, tin: null, goals: null, ledger: { pts: 0, taken: 0, season: 1 },
      shop: { day: '', buys: 0, gift: false }, sound: true, tut: 0, stats: { merges: 0, served: 0 }, nextId: 1 };
  }
  const stage = () => STAGES[S.stage];
  const genOpen = k => { const g = GENS[k]; return g.stage != null ? g.stage === S.stage && (S.stage > 0 || S.day >= 3) : S.day >= g.day; };
  const chainOpen = c => Object.keys(GENS).some(k => genOpen(k) && GENS[k].out[c]);
  const wareOpen = w => S.day >= WARES[w].day;
  /* New recipes appear as the restaurant is repaired */
  const recipeOpen = r => r.stage === S.stage && r.order < 2 + S.renos.length && wareOpen(r.ware) && r.needs.every(([c]) => chainOpen(c));
  const openRecipes = () => Object.values(RECIPES).filter(recipeOpen);

  /* ---- items ---- food {t:'f',c,l} generator {t:'g',c,l} cookware {t:'w',c,in,cook,end} dish {t:'d',c} chest {t:'b',n} */
  const F = (c, l) => ({ t: 'f', c, l }), GN = (c, l) => ({ t: 'g', c, l });
  const freeCells = () => S.board.map((x, i) => x ? -1 : i).filter(i => i >= 0);
  function nearestFree(from) {
    const fx = from % COLS, fy = Math.floor(from / COLS); let best = -1, bd = 1e9;
    freeCells().forEach(i => { const d = Math.hypot(i % COLS - fx, Math.floor(i / COLS) - fy) + Math.random() * .2; if (d < bd) { bd = d; best = i; } });
    return best;
  }
  const same = (a, b) => a && b && a !== b && a.t === b.t && a.c === b.c && a.l === b.l && (a.t === 'f' ? a.l < CHAINS[a.c].items.length : a.t === 'g' && a.l < GEN_MAX);
  function discover(it) {
    const k = it.t === 'f' ? `${it.c}_${it.l}` : it.t === 'd' ? 'dish_' + it.c : null;
    if (k && !CHAINS[it.c]?.use && !S.found[k]) { S.found[k] = 1; return true; }
  }
  function put(it, i) { S.board[i] = it; discover(it); }
  function give(it) { const f = freeCells(); if (f.length > 2) { const i = pick(f); put(it, i); emit('spawn', { to: i }); } else S.parcels.push(it); }
  function openParcel() { const f = nearestFree(CELLS - 1); if (f < 0 || !S.parcels.length) return emit('toast', { text: 'Clear a square first' }); put(S.parcels.shift(), f); emit('spawn', { to: f }); done(); }

  /* ---- snacklings ---- */
  const grown = id => { const p = S.helpers[id]; return p >= GROW[2] ? 2 : p >= GROW[1] ? 1 : 0; };
  const perk = k => S.team.reduce((a, id) => a + (HELPER[id].perk === k ? PERKS[k].by[grown(id)] : 0), 0);
  const chance = k => Math.random() * 100 < perk(k);
  const maxEnergy = () => TUNE.energyMax + perk('cap');
  function befriend(id, n) { const was = grown(id); S.helpers[id] += n; if (grown(id) > was) emit('grew', { id, st: grown(id) }); }
  function hatch(i) {
    S.board[i] = null; const near = HELPERS.filter(h => h.home <= S.stage), fresh = near.filter(h => !(h.id in S.helpers));
    const h = fresh.length && (!S.hatched || Math.random() < .7) ? pick(fresh) : pick(near), isNew = !(h.id in S.helpers); S.hatched++;
    if (isNew) { S.helpers[h.id] = 0; if (S.team.length < 3) S.team.push(h.id); } emit('hatch', { id: h.id, isNew }); if (!isNew) befriend(h.id, 25); done();
  }
  function toggleTeam(id) { if (!(id in S.helpers)) return; const k = S.team.indexOf(id); if (k >= 0) S.team.splice(k, 1); else if (S.team.length < 3) S.team.push(id); else return emit('toast', { text: 'Three snacklings fit in the kitchen. Rest one first' }); done(); }
  const berryCell = () => S.board.reduce((b, x, i) => x && x.t === 'f' && x.c === 'wild' && (b < 0 || x.l > S.board[b].l) ? i : b, -1);
  function feed(id) { const i = berryCell(); if (i < 0) return emit('toast', { text: 'No wild berries on the board' }); const n = itemValue(S.board[i].l) * 2; S.board[i] = null; emit('toast', { text: `${HELPER[id].name} loved that` }); befriend(id, n); done(); }
  /* Sort the board: machines first, then food by kind */
  function tidy() { const rank = x => x.t === 'g' ? 0 : x.t === 'w' ? 1 : x.t === 'b' ? 2 : x.t === 'd' ? 3 : 4, ch = Object.keys(CHAINS), gs = Object.keys(GENS);
    const a = S.board.filter(Boolean).sort((x, y) => rank(x) - rank(y) || (x.t === 'g' ? gs.indexOf(x.c) - gs.indexOf(y.c) : ch.indexOf(x.c) - ch.indexOf(y.c)) || y.l - x.l); S.board = Array.from({ length: CELLS }, (_, i) => a[i] || null); done(); }

  /* ---- energy ---- */
  function tick() {
    const step = TUNE.energySecs * 1000;
    if (S.energy >= maxEnergy()) S.energyAt = now();
    else { const n = Math.floor((now() - S.energyAt) / step); if (n > 0) { S.energy = Math.min(maxEnergy(), S.energy + n); S.energyAt += n * step; } }
    let rang = false;
    S.board.forEach(w => { if (w && w.t === 'w' && w.end && now() >= w.end && !w.rang) { w.rang = true; rang = true; } });
    if (rang) emit('ding');
    if (S.fever && now() > S.fever.end) { S.fever = null; S.feverRest = now() + TUNE.feverRestMins * 60000; emit('toast', { text: 'The stove has cooled down' }); emit('change'); }
  }
  const energyWait = () => S.energy >= maxEnergy() ? 0 : Math.max(0, S.energyAt + TUNE.energySecs * 1000 - now());

  /* ---- board actions ---- */
  function tapGen(i) {
    const g = S.board[i];
    if (g.l < GEN_MIN) return emit('toast', { text: 'This is a part. Merge it with another to build it up' });
    if (S.energy < 1) return emit('noenergy');
    const to = nearestFree(i); if (to < 0) return emit('toast', { text: 'The board is full. Merge, sell or store something' });
    if (!chance('free')) S.energy--; const c = weighted(GENS[g.c].out), r = Math.random(), up = g.l - GEN_MIN;
    const l = (r < up * .05 ? 3 : r < up * .16 + .06 ? 2 : 1) + (chance('lucky') ? 1 : 0);
    put(F(c, l), to); emit('spawn', { from: i, to }); tut('gen'); done();
  }
  function useItem(i) {
    const it = S.board[i], amt = CHAINS[it.c].use[it.l - 1]; if (it.c === 'egg') return it.l < 4 ? emit('toast', { text: 'Merge matching eggs until one starts stirring' }) : hatch(i); S.board[i] = null;
    if (it.c === 'en') S.energy += amt; else S.coins += amt;
    emit('gain', { at: i, kind: it.c === 'en' ? 'energy' : 'coins', n: amt }); done();
  }
  function tapChest(i) {
    const b = S.board[i], to = nearestFree(i); if (to < 0) return emit('toast', { text: 'Clear a square first' });
    const r = Math.random(), need = S.orders.flatMap(o => o.wants).filter(w => !w.dish && w.l <= 5);
    const it = r < .28 ? F('en', 1 + rnd(2)) : r < .48 ? F('co', 1 + rnd(2)) : r < .75 && need.length ? (w => F(w.c, Math.max(1, w.l - rnd(2))))(pick(need)) : F(pick(FOOD.filter(chainOpen)), 2 + rnd(3));
    it.l = Math.min(it.l, CHAINS[it.c].items.length); put(it, to);
    if (--b.n <= 0) S.board[i] = null; emit('spawn', { from: i, to }); done();
  }
  const has = (needs, got) => { const n = needs.map(x => x.join()); return got.every(x => { const k = n.indexOf(x.join()); if (k < 0) return false; n.splice(k, 1); return true; }); };
  const fits = (w, it) => it.t === 'f' && !w.cook && openRecipes().some(r => r.ware === w.c && has(r.needs, [...w.in, [it.c, it.l]]));
  function addToWare(i, it) {
    const w = S.board[i]; w.in.push([it.c, it.l]);
    const r = openRecipes().find(r => r.ware === w.c && r.needs.length === w.in.length && has(r.needs, w.in));
    if (r) { const secs = r.secs / ((S.fever ? 1 + S.fever.tier * .5 : 1) * (1 + perk('cook') / 100)); w.cook = r.id; w.start = now(); w.end = now() + secs * 1000; w.rang = false; emit('cook', { at: i }); }
  }
  function tapWare(i) {
    const w = S.board[i];
    if (w.cook) {
      if (now() < w.end) return emit('select', { i });
      const to = nearestFree(i); if (to < 0) return emit('toast', { text: 'Clear a square first' });
      put({ t: 'd', c: w.cook }, to); Object.assign(w, { in: [], cook: null, end: 0 }); goal('cook'); emit('spawn', { from: i, to, big: true }); return done();
    }
    if (w.in.length) { const to = nearestFree(i); if (to < 0) return; const [c, l] = w.in.pop(); put(F(c, l), to); emit('spawn', { from: i, to }); return done(); }
    emit('select', { i });
  }
  function skipCook(i) { const w = S.board[i]; if (!w?.cook || now() >= w.end) return; if (S.tickets < 1) return emit('toast', { text: 'No quick-cook tickets left' }); S.tickets--; w.end = now(); done(); }
  function drop(a, b) {
    const x = S.board[a], y = S.board[b]; if (a === b || !x) return false;
    if (!y) { S.board[b] = x; S.board[a] = null; done(); return 'move'; }
    if (same(x, y)) {
      S.board[a] = null; const n = { ...y, l: y.l + 1 }; put(n, b); S.stats.merges++; goal('merge');
      if (S.day > 1 && n.t === 'f' && !CHAINS[n.c].use && Math.random() < .03) { const to = nearestFree(b); if (to >= 0) { put(F('egg', 1), to); emit('spawn', { from: b, to }); } }
      if (Math.random() < .035 && n.t === 'f' && !CHAINS[n.c].use) { const to = nearestFree(b); if (to >= 0) { put(F('en', 1), to); emit('spawn', { from: b, to }); } }
      emit('merge', { at: b, l: n.l }); tut('merge'); done(); return 'merge';
    }
    if (y.t === 'w' && fits(y, x)) { S.board[a] = null; addToWare(b, x); emit('plop', { at: b }); done(); return 'cook'; }
    S.board[a] = y; S.board[b] = x; done(); return 'swap';
  }
  const sellPrice = it => it.t === 'f' ? (CHAINS[it.c].use ? 0 : Math.max(1, Math.floor(itemValue(it.l) / 2))) : it.t === 'd' ? Math.round(recipeValue(RECIPES[it.c]) * 2) : it.t === 'g' ? it.l * 10 : 0;
  function canSell(i) {
    const it = S.board[i]; if (!it || it.t === 'w' || it.t === 'b') return false;
    if (it.t === 'g') return S.board.concat(S.storage).filter(x => x && x.t === 'g' && x.c === it.c && x.l >= it.l).length > 1 && it.l < 7;
    return sellPrice(it) > 0;
  }
  let sold = null;
  function undoSell() { if (!sold || S.coins < sold.n) return; const to = S.board[sold.i] ? nearestFree(sold.i) : sold.i; if (to < 0) return emit('toast', { text: 'Clear a square first' }); S.coins -= sold.n; S.board[to] = sold.it; sold = null; emit('spawn', { to }); done(); }
  /* Put a recipe's ingredients into its cookware straight from the board */
  /* The rest of a recipe already started in this cookware. Dishes customers want come first, then ones we can finish now. */
  function rest(i) {
    const w = S.board[i]; if (!w || w.t !== 'w' || w.cook || !w.in.length) return null;
    const wanted = new Set(S.orders.flatMap(o => o.wants).map(x => x.dish)), all = openRecipes().filter(r => r.ware === w.c && has(r.needs, w.in)).map(r => {
      const left = r.needs.map(x => x.join()); w.in.forEach(x => left.splice(left.indexOf(x.join()), 1)); const used = [], missing = [];
      left.map(x => x.split(',')).forEach(([c, l]) => { const k = S.board.findIndex((x, n) => x && x.t === 'f' && x.c === c && x.l === +l && !used.includes(n)); if (k < 0) missing.push([c, +l]); else used.push(k); });
      return { id: r.id, used, missing, score: (missing.length ? 0 : 2) + (wanted.has(r.id) ? 1 : 0) }; });
    return all.sort((a, b) => b.score - a.score)[0] || null;
  }
  function fill(i) { const p = rest(i); if (!p || p.missing.length || !p.used.length) return false; const moved = p.used.map(k => ({ from: k, c: S.board[k].c, l: S.board[k].l })); emit('fill', { to: i, moved }); p.used.forEach(k => { const it = S.board[k]; S.board[k] = null; addToWare(i, it); }); done(); return true; }
  function plan(id) { const r = RECIPES[id], w = S.board.findIndex(x => x && x.t === 'w' && x.c === r.ware && !x.cook); if (w < 0) return null; const used = []; const ok = r.needs.every(([c, l]) => { const i = S.board.findIndex((x, k) => x && x.t === 'f' && x.c === c && x.l === l && !used.includes(k)); used.push(i); return i >= 0; }); return ok && recipeOpen(r) ? { w, used } : null; }
  function cookNow(id) { const p = plan(id); if (!p) return false; while (S.board[p.w].in.length) { if (nearestFree(p.w) < 0) { emit('toast', { text: 'Clear a square first' }); return false; } tapWare(p.w); } p.used.forEach(i => drop(i, p.w)); return true; }
  function sell(i) { if (!canSell(i)) return; const n = sellPrice(S.board[i]); sold = { i, n, it: S.board[i] }; S.board[i] = null; S.coins += n; emit('gain', { at: i, kind: 'coins', n }); done(); }
  function store(i) { const it = S.board[i]; if (!it) return; if (it.t === 'w') return emit('toast', { text: 'Cookware stays on the board' }); if (S.storage.length >= S.slots) return emit('toast', { text: 'The pantry shelf is full' }); S.storage.push(it); S.board[i] = null; done(); }
  function unstore(k) { const to = nearestFree(CELLS - 4); if (to < 0) return emit('toast', { text: 'Clear a square first' }); S.board[to] = S.storage.splice(k, 1)[0]; done(); }
  function mergeStored(a, b) { if (!same(S.storage[a], S.storage[b])) return; S.storage[b] = { ...S.storage[b], l: S.storage[b].l + 1 }; discover(S.storage[b]); S.storage.splice(a, 1); S.stats.merges++; goal('merge'); done(); }

  /* ---- customers ---- */
  function wantItem(easy) {
    const cs = FOOD.concat(Object.keys(CHAINS).filter(c => GENS[c])).filter(chainOpen), c = pick(cs), n = CHAINS[c].items.length;
    const cap = Math.min(n, 3 + Math.floor(S.day / 6), GENS[c] ? 4 : 6), lo = S.day > 12 ? 3 : 2;
    return { c, l: easy ? 2 : Math.min(cap, lo + rnd(Math.max(1, cap - lo + 1))) };
  }
  function startDay() {
    const n = S.day === 1 ? 3 : S.day < 4 ? 4 + rnd(2) : 5 + rnd(4) + (S.day % 7 === 0 ? 4 : 0);
    S.orders = []; S.dayDone = false; S.dayServed = 0; S.dayTotal = n;
    const rec = openRecipes(), unserved = rec.filter(r => !S.served[r.id]); let folk = [];
    for (let k = 0; k < n; k++) {
      if (!folk.length) folk = FOLK.map(f => f.id).sort(() => Math.random() - .5);
      const wants = [];
      if (S.day === 1) wants.push({ c: 'veg', l: 2 + (k > 0) });
      else {
        if (rec.length && (Math.random() < .45 || (k === 1 && unserved.length))) wants.push({ dish: (k === 1 && unserved.length ? unserved[0] : pick(rec)).id });
        if (!wants.length || Math.random() < .35) wants.push(wantItem(k === 0));
        if (wants.length === 1 && !wants[0].dish && Math.random() < .4) { const w = wantItem(true); if (w.c !== wants[0].c) wants.push(w); }
      }
      const val = wants.reduce((a, w) => a + (w.dish ? recipeValue(RECIPES[w.dish]) : itemValue(w.l)), 0), r = Math.random();
      const o = { id: S.nextId++, who: folk.pop(), wants, coins: Math.round((val * 4 + 12) * (1 + S.stage * .12)) };
      if (S.day > 1) { if (r < .16) o.extra = { thread: 3 }; else if (r < .26) o.extra = { pack: 1 }; else if (r < .34) o.extra = { gems: 3 }; else if (r < .42) o.extra = { energy: 10 }; else if (r < .46) o.extra = { chest: 1 }; else if (r < .66) o.extra = { egg: 1 };
        const pals = Object.keys(S.helpers); if (pals.length && k === n - 1) { o.who = 'h:' + pick(pals); o.extra = { egg: 2 }; } }
      S.orders.push(o);
    }
  }
  const match = (w, it) => it && (w.dish ? it.t === 'd' && it.c === w.dish : it.t === 'f' && it.c === w.c && it.l === w.l);
  function readiness(o) { const used = new Set(); return o.wants.map(w => { const i = S.board.findIndex((it, k) => !used.has(k) && match(w, it)); if (i >= 0) used.add(i); return i; }); }
  function serve(id) {
    const k = S.orders.findIndex(o => o.id === id), o = S.orders[k]; if (!o) return; const r = readiness(o); if (r.includes(-1)) return emit('missing', { o });
    r.forEach(i => S.board[i] = null); o.wants.forEach(w => { if (w.dish) S.served[w.dish] = (S.served[w.dish] || 0) + 1; });
    S.orders.splice(k, 1); o.coins = Math.round(o.coins * (1 + perk('coins') / 100)); S.coins += o.coins; if (chance('gems')) S.gems++; S.team.forEach(id => befriend(id, 1)); if (o.who.startsWith('h:') && o.who.slice(2) in S.helpers) befriend(o.who.slice(2), 5); S.thread += 1; S.dayServed++; S.stats.served++; S.ledger.pts++;
    goal('serve'); emit('served', { o, cells: r }); if (o.extra) reward(o.extra);
    fever(o); tut('serve');
    if (!S.orders.length) { S.dayDone = true; goal('days'); }
    done();
  }
  function dayGift() {
    const d = S.day, g = { energy: 25, egg: 2, coins: 40 + d * 4, part: 1 };
    if (d % 2 === 0) g.tickets = 1; if (d % 3 === 0) g.pack = 1; if (d % 5 === 0) { g.gems = 10; g.chest = 1; } if (d % 7 === 0) g.part = 2;
    return g;
  }
  function endDay() {
    if (!S.dayDone) return; sold = null; try { localStorage.setItem(SAVE_KEY + '-backup', JSON.stringify(S)); } catch (e) {} reward(dayGift()); S.day++; const news = [];
    Object.keys(GENS).forEach(k => { if (GENS[k].stage == null ? GENS[k].day === S.day : S.stage === 0 && k === 'moss' && S.day === 3) { S.parcels.unshift(GN(k, GEN_MIN)); news.push(GENS[k].name); } });
    Object.keys(WARES).forEach(k => { if (WARES[k].day === S.day) { S.parcels.unshift({ t: 'w', c: k, in: [], cook: null, end: 0 }); news.push(WARES[k].name); } });
    startDay(); if (news.length) emit('news', { news }); done();
  }

  /* ---- rewards ---- */
  function partKind() { const o = Object.keys(GENS).filter(genOpen); return pick(o); }
  function reward(r, quiet) {
    for (const k in r) {
      const n = r[k];
      if (['energy', 'coins', 'gems', 'tickets', 'thread'].includes(k)) S[k] += n;
      else for (let q = 0; q < n; q++) { if (k === 'chest') S.parcels.push({ t: 'b', n: 6 + rnd(3) }); if (k === 'egg') S.parcels.push(F('egg', 1)); if (k === 'part') S.parcels.push(GN(partKind(), S.day > 15 ? 2 : 1)); if (k === 'pack') openPack(); }
    }
    if (!quiet) emit('reward', { r });
  }
  function openPack() {
    const got = []; for (let q = 0; q < 3; q++) { const s = rnd(CARDS.length), c = rnd(6), k = s + '_' + c, dup = !!S.cards[k]; S.cards[k] = (S.cards[k] || 0) + 1; if (dup) S.coins += 15; got.push({ s, c, dup }); }
    emit('pack', { got });
    CARDS.forEach((x, s) => { if (!S.setsDone.includes(s) && x[1].every((_, c) => S.cards[s + '_' + c])) { S.setsDone.push(s); reward({ gems: 40, energy: 100 }); emit('toast', { text: `Postcard set finished: ${x[0]}` }); } });
  }

  /* ---- stove fever: serve customers to stoke it, cooldown after ---- */
  function fever(o) {
    if (S.day < 4) return;
    if (!S.fever) { if (now() < S.feverRest) return; S.fever = { tier: 0, pts: 0, end: now() + TUNE.feverMins * 60000 }; emit('toast', { text: 'Stove fever! Serve customers to stoke it' }); }
    S.fever.pts += o.wants.length + (o.wants.some(w => w.dish) ? 1 : 0); const need = 4 + S.fever.tier * 3;
    if (S.fever.tier < 3 && S.fever.pts >= need) { S.fever.pts -= need; S.fever.tier++; reward([{ energy: 20 }, { chest: 1 }, { chest: 1, tickets: 2, gems: 5 }][S.fever.tier - 1]); emit('fever', { tier: S.fever.tier }); }
  }

  /* ---- restaurant ---- */
  const nextReno = () => S.renos.length < RENOS.length ? { key: RENOS[S.renos.length][0], name: RENOS[S.renos.length][1], cost: renoCost(S.stage, S.renos.length) } : null;
  function renovate() { const r = nextReno(); if (!r || S.coins < r.cost) return false; S.coins -= r.cost; S.renos.push(r.key); reward({ energy: 20 }, true); emit('reno', { r }); done(); return true; }
  const mastered = () => stage().recipes.filter(r => S.served[r[0]]).length;
  const canMove = () => S.renos.length === RENOS.length && mastered() === 8 && S.stage < STAGES.length - 1 && S.dayDone;
  function moveOn() {
    if (!canMove()) return; const old = STAGES[S.stage].id; S.doneStages.push(S.stage); let refund = 0;
    const keep = x => { if (!x) return x; const gone = x.c === old || (x.t === 'd' && RECIPES[x.c].stage === S.stage); if (gone) { refund += sellPrice(x); return null; } if (x.t === 'w' && !x.cook) x.in = []; return x; };
    S.board = S.board.map(keep); S.storage = S.storage.map(keep).filter(Boolean); S.parcels = S.parcels.map(keep).filter(Boolean);
    S.board.forEach(w => { if (w && w.t === 'w') Object.assign(w, { in: [], cook: null, end: 0 }); });
    S.coins += refund; S.stage++; S.renos = []; S.parcels.unshift(GN(STAGES[S.stage].id, GEN_MIN)); reward({ gems: 50, energy: 100, chest: 2 }, true); endDay(); emit('moved'); done();
  }

  /* ---- goals, ledger, button tin, shop ---- */
  function newGoals() { S.goals = { end: now() + 5 * 864e5, n: {}, got: {}, last: '' }; }
  function goal(id, n = 1) { if (!S.goals || now() > S.goals.end) newGoals(); S.goals.n[id] = (S.goals.n[id] || 0) + n; }
  function claimGoal(id) { const g = GOALS.find(x => x.id === id); if (S.goals.got[id] || (S.goals.n[id] || 0) < g.n) return; S.goals.got[id] = 1; reward(g.gift); done(); }
  const ledgerReady = () => Math.min(LEDGER.length, Math.floor(S.ledger.pts / LEDGER_STEP)) - S.ledger.taken;
  function claimLedger() { while (ledgerReady() > 0) reward(LEDGER[S.ledger.taken++]); if (S.ledger.taken >= LEDGER.length) S.ledger = { pts: 0, taken: 0, season: S.ledger.season + 1 }; done(); }
  const TIN = 30, tinNew = () => Math.random() < .72 ? 1 : 2;
  function tinInit() { if (!S.tin) { S.tin = { cells: Array.from({ length: TIN }, tinNew), won: {}, round: 1 }; done(); } return S.tin; }
  function tinMerge(a, b) {
    const t = S.tin, c = t.cells; if (a === b || c[a] !== c[b]) return false; if (S.thread < 1) { emit('toast', { text: 'You need thread. Customers bring it' }); return false; }
    S.thread--; goal('tin'); const l = Math.min(8, c[b] + 1); c[b] = l; c[a] = tinNew(); let won = null;
    if (TIN_PRIZES[l] && !t.won[l]) { t.won[l] = 1; won = TIN_PRIZES[l]; reward(won); }
    if (l === 8) { c[b] = 1; t.won = {}; t.round++; }
    done(); return { l, spawned: a, won };
  }
  function shopState() { if (S.shop.day !== dayKey()) S.shop = { day: dayKey(), buys: 0, gift: false }; return S.shop; }
  const energyPrice = () => 20 * Math.pow(2, Math.min(3, shopState().buys));
  function buy(what) {
    const sh = shopState(), pay = n => S.gems >= n ? (S.gems -= n, true) : (emit('toast', { text: 'Not enough gems yet' }), false);
    if (what === 'gift') { if (sh.gift) return; sh.gift = true; reward({ energy: 30, gems: 5, tickets: 1 }); }
    if (what === 'energy') { if (!pay(energyPrice())) return; sh.buys++; reward({ energy: 100 }); }
    if (what === 'tickets' && pay(15)) reward({ tickets: 3 });
    if (what === 'chest' && pay(25)) reward({ chest: 1 });
    if (what === 'slot') { if (S.slots >= TUNE.storageMax) return; if (pay(20)) S.slots++; }
    if (what === 'part') { if (S.coins < 300) return emit('toast', { text: 'Not enough coins yet' }); S.coins -= 300; reward({ part: 1 }); }
    done();
  }
  function claimFound(k) { if (!S.found[k] || S.claimed[k]) return 0; S.claimed[k] = 1; const n = k.startsWith('dish') ? 3 : +k.split('_')[1] >= 5 ? 3 : 1; S.gems += n; done(); return n; }
  function claimAllFound(filter) { let n = 0; Object.keys(S.found).filter(k => !S.claimed[k] && filter(k)).forEach(k => n += claimFound(k)); if (n) emit('reward', { r: { gems: n } }); }

  /* ---- tutorial: 0 tap basket, 1 merge, 2 serve, 3 finished ---- */
  function tut(did) { const was = S.tut; if (S.tut === 0 && did === 'gen' && S.board.some((a, i) => S.board.some((b, j) => i !== j && same(a, b)))) S.tut = 1; if (S.tut <= 1 && did === 'merge') S.tut = 2; if (S.tut <= 2 && did === 'serve') S.tut = 3; if (was !== S.tut) emit('tut'); }

  /* ---- saving ---- */
  function write() { saveT = null; try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
  function done() { if (!saveT) saveT = setTimeout(write, 300); emit('change'); }
  const pack = () => btoa(unescape(encodeURIComponent(JSON.stringify(S))));
  const valid = o => o && o.v === 1 && Array.isArray(o.board) && [72, CELLS].includes(o.board.length) && Array.isArray(o.orders) && STAGES[o.stage];
  /* Older saves used an 8-wide board */
  function upgrade(o) { if (o.board.length === 72) { const b = Array(CELLS).fill(null); o.board.forEach((x, i) => b[Math.floor(i / 8) * COLS + i % 8] = x); o.board = b; } o = Object.assign(fresh(), o); o.slots = Math.max(o.slots, TUNE.storageStart); if (o.day > 5 && ![...o.board, ...o.storage, ...o.parcels].some(x => x && x.t === 'g' && x.c === 'bramble')) o.parcels.unshift(GN('bramble', GEN_MIN)); return o; }
  /* Short codes for moving a game between devices: compressed, and safe inside a link */
  const squeeze = async (bytes, how) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(how)).arrayBuffer());
  async function packShort() { try { const b = await squeeze(new TextEncoder().encode(JSON.stringify(S)), new CompressionStream('deflate-raw')); let t = ''; b.forEach(x => t += String.fromCharCode(x)); return 'LS1.' + btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); } catch (e) { return pack(); } }
  async function peek(code) { /* read a code without loading it */
    code = String(code).replace(/\s+/g, ''); const at = code.indexOf('LS1.'); let o = null;
    try { if (at >= 0) { const b = Uint8Array.from(atob(code.slice(at + 4).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); o = JSON.parse(new TextDecoder().decode(await squeeze(b, new DecompressionStream('deflate-raw')))); } else o = JSON.parse(decodeURIComponent(escape(atob(code)))); } catch (e) {}
    return valid(o) ? o : null; }
  function adopt(o) { try { localStorage.setItem(SAVE_KEY + '-backup', JSON.stringify(S)); } catch (e) {} S = upgrade(o); sold = null; write(); done(); }
  function unpack(code) { try { const o = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); if (!valid(o)) return false; S = upgrade(o); write(); done(); return true; } catch (e) { return false; } }
  function begin() {
    S = fresh(); const mid = 3 + 4 * COLS; S.board[mid] = GN('garden', GEN_MIN + 1); [mid - COLS - 1, mid - COLS + 2].forEach(i => put(F('veg', 1), i)); newGoals(); startDay();
  }
  function init() {
    const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
    let o = read(SAVE_KEY); if (!valid(o)) o = read(SAVE_KEY + '-backup'); /* last night's copy, if the main save is damaged */
    if (valid(o)) S = upgrade(o); else begin();
    if (!S.goals || now() > S.goals.end) newGoals(); if (S.goals.last !== dayKey()) { S.goals.last = dayKey(); goal('login'); }
    tick(); write();
  }
  const reset = () => { try { localStorage.removeItem(SAVE_KEY + '-backup'); } catch (e) {} sold = null; begin(); write(); done(); };
  return { grown, perk, maxEnergy, toggleTeam, feed, berryCell, tidy, undoSell, get sold() { return sold; }, plan, cookNow, rest, fill, init, on: f => listeners.push(f), get S() { return S; }, tick, energyWait, stage, genOpen, chainOpen, wareOpen, recipeOpen, openRecipes, same, fits, tapGen, useItem, tapChest, tapWare, skipCook, drop, canSell, sellPrice, sell, store, unstore, mergeStored, openParcel,
    readiness, match, serve, dayGift, endDay, nextReno, renovate, mastered, canMove, moveOn, claimGoal, ledgerReady, claimLedger, tinInit, tinMerge, shopState, energyPrice, buy, claimAllFound, pack, unpack, packShort, peek, adopt, reset, reward, write, done };
})();

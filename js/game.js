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
    return { v: 2, board: Array(CELLS).fill(null), energy: TUNE.energyMax, energyAt: now(), coins: TUNE.startCoins, gems: TUNE.startGems, tickets: 3, thread: 6,
      day: 1, stage: 0, renos: [], served: {}, doneStages: [], orders: [], dayTotal: 0, dayServed: 0, dayDone: false, storage: [], slots: TUNE.storageStart, parcels: [],
      found: {}, claimed: {}, cards: {}, setsDone: [], helpers: {}, team: [], hatched: 0, swapped: [], forms: {}, dex: {}, rare: {}, look: {}, choose: [], partner: 0, venues: {}, open: ['fern_1'], gens: [], crates: {}, tools: {}, met: {}, fever: null, feverRest: 0, tin: null, goals: null, ledger: { pts: 0, taken: 0, season: 1 },
      shop: { day: '', buys: 0, gift: false }, sound: true, tut: 0, stats: { merges: 0, served: 0 }, nextId: 1 };
  }
  const stage = () => STAGES[S.stage];
  const region = () => stage().region, finished = () => Object.values(S.venues).filter(v => v.done).length;
  const genOpen = k => { const g = GENS[k]; return g.region ? g.region === region() && S.gens.includes(k) : g.venue ? g.venue === stage().id && (S.stage > 0 || S.day >= 3) : S.day >= g.day; };
  const menu = () => stage().recipes.map(r => RECIPES[r[0]]);
  const chainOpen = c => Object.keys(GENS).some(k => genOpen(k) && GENS[k].out[c]);
  const wareOpen = w => S.day >= WARES[w].day;
  /* New recipes appear as the restaurant is repaired */
  const recipeOpen = r => r.stage === S.stage && r.order < 2 + Math.ceil(S.renos.length * (stage().recipes.length - 2) / 8) && wareOpen(r.ware) && r.needs.every(([c]) => chainOpen(c));
  /* The menu only changes with the day, the restaurant, its repairs or a new basket, so it is worked out once for each */
  let menuKey = '', menuNow = [];
  const openRecipes = () => { const k = S.stage + '|' + S.day + '|' + S.renos.length + '|' + S.gens.join(); if (k !== menuKey) { menuKey = k; menuNow = menu().filter(recipeOpen); } return menuNow; };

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
  /* One tap unpacks everything that fits and leaves room to work. A crowded board takes one parcel at a time. */
  const ROOM = 10;
  function openParcel() {
    if (!S.parcels.length) return; if (nearestFree(CELLS - 1) < 0) return emit('toast', { text: 'Clear a square first' }); let n = 0;
    do { const f = nearestFree(CELLS - 1); put(S.parcels.shift(), f); emit('spawn', { to: f }); n++; } while (S.parcels.length && freeCells().length > ROOM);
    if (S.parcels.length && n > 1) emit('toast', { text: `${S.parcels.length} more can wait in your parcels` }); done();
  }

  /* ---- snacklings ---- */
  const grown = id => { const p = S.helpers[id]; return p >= GROW[2] ? 2 : p >= GROW[1] ? 1 : 0; };
  const form = id => S.forms[id] || id;
  const perkOf = (id, t = grown(id)) => Math.round(PERKS[HELPER[id].perk].by[t] * (PERK_BOOST[HELPER[id].rarity] || 1));
  const perk = k => Math.min(PERK_CAP[k], S.team.reduce((a, id) => a + (HELPER[id].perk === k ? perkOf(id) : 0), 0));
  const places = () => Math.min(CREW.most, CREW.start + Math.floor(finished() / CREW.every));
  const chance = k => Math.random() * 100 < perk(k);
  const maxEnergy = () => TUNE.energyMax + perk('cap');
  const see = id => { if (CREATURES[id]) S.dex[id] = 1; };
  function change(id, to) { S.forms[id] = to; see(to); }
  /* Growing up. Bell Road families change species, and a forked family asks which way to go. */
  function befriend(id, n) {
    const was = grown(id); S.helpers[id] += n; const st = grown(id); if (st <= was) return;
    for (let k = was; k < st; k++) { const next = CREATURES[form(id)]?.next || []; if (S.choose.includes(id)) break; if (next.length === 1) change(id, next[0]); else if (next.length > 1) S.choose.push(id); }
    if (S.choose.includes(id)) emit('choose', { id }); else emit('grew', { id, st });
  }
  function choose(id, to) { if (!S.choose.includes(id) || !CREATURES[form(id)].next.includes(to)) return false; S.choose = S.choose.filter(x => x !== id); change(id, to); const more = CREATURES[to].next; if (grown(id) === 2 && CREATURES[to].age === 2 && more.length === 1) change(id, more[0]); emit('grew', { id, st: grown(id) }); done(); return true; }
  function meet(id, how) { /* first or repeat meeting */
    const isNew = !(id in S.helpers), rare = !S.rare[id] && Math.random() < RARE_ODDS[isNew ? 0 : 1]; if (rare) { S.rare[id] = 1; S.look[id] = 1; }
    if (isNew) { S.helpers[id] = 0; see(id); if (S.team.length < places()) S.team.push(id); }
    let extra = null; if (!isNew && grown(id) === 2) { extra = FAMILY(id).find(c => !S.dex[c.id])?.id || null; if (extra) see(extra); }
    emit('hatch', { id, isNew, rare, extra, how }); if (!isNew) befriend(id, 25); return isNew;
  }
  function hatch(i) {
    S.board[i] = null; const regions = [...new Set(S.open.map(v => STAGES[VENUE[v]].region))], here = region();
    const rarePool = regions.length > 1 && Math.random() < .08, pool = r => HELPERS.filter(h => REGION[r].eggs.includes(h.id));
    const near = rarePool ? WORLD.rareEggs.map(id => HELPER[id]) : pool(Math.random() < .75 ? here : pick(regions)), fresh = near.filter(h => !(h.id in S.helpers));
    const h = fresh.length && (!S.hatched || Math.random() < .7) ? pick(fresh) : pick(near); S.hatched++; meet(h.id, 'egg'); done();
  }
  function partner(id) { if (S.partner || HELPER[id]?.rarity !== 'Starter') return false; S.partner = 1; meet(id, 'partner'); done(); return true; }
  const swapLook = id => { if (S.rare[id]) { S.look[id] = S.look[id] ? 0 : 1; done(); } };
  function toggleTeam(id) { if (!(id in S.helpers)) return; const k = S.team.indexOf(id); if (k >= 0) S.team.splice(k, 1); else if (S.team.length < places()) S.team.push(id); else return false; done(); return true; }
  function swapTeam(out, into) { const k = S.team.indexOf(out); if (k < 0 || !(into in S.helpers) || S.team.includes(into)) return; S.team[k] = into; done(); }
  /* Fill the empty places with the friends who help most */
  function fillTeam() { const worth = id => perkOf(id) / PERKS[HELPER[id].perk].by[2]; Object.keys(S.helpers).filter(id => !S.team.includes(id)).sort((a, b) => worth(b) - worth(a)).slice(0, places() - S.team.length).forEach(id => S.team.push(id)); done(); }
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
  const wantedNow = () => S.orders.flatMap(o => o.wants).flatMap(w => w.dish ? RECIPES[w.dish].needs : [[w.c, w.l]]);
  /* Region baskets hold many foods, so they favour whatever customers are still waiting for */
  function chooseFood(k) {
    const out = GENS[k].out; if (!GENS[k].region) return weighted(out); const have = new Map(), short = [];
    S.board.forEach(x => { if (x && x.t === 'f') have.set(x.c + x.l, (have.get(x.c + x.l) || 0) + 1); });
    wantedNow().forEach(([c, l]) => { if (!out[c]) return; const n = have.get(c + l) || 0; if (n) have.set(c + l, n - 1); else short.push(c); });
    if (short.length && Math.random() < .9) return pick(short); const menuFood = [...new Set(openRecipes().flatMap(r => r.needs.map(n => n[0])).filter(c => out[c]))];
    return menuFood.length ? pick(menuFood) : weighted(out);
  }
  function tapGen(i) {
    const g = S.board[i];
    if (g.l < GEN_MIN) return emit('toast', { text: 'This is a part. Merge it with another to build it up' });
    if (S.energy < 1) return emit('noenergy');
    const to = nearestFree(i); if (to < 0) return emit('toast', { text: 'The board is full. Merge, sell or store something' });
    if (!chance('free')) S.energy--; const c = chooseFood(g.c), r = Math.random(), up = g.l - GEN_MIN;
    const l = (r < up * .05 ? 3 : r < up * .16 + .06 ? 2 : 1) + (chance('lucky') ? 1 : 0), top = CHAINS[c].items.length;
    put(F(c, Math.min(l, top)), to); emit('spawn', { from: i, to }); tut('gen'); done();
  }
  function useItem(i) {
    const it = S.board[i], amt = CHAINS[it.c].use[it.l - 1]; if (it.c === 'egg') return it.l < 4 ? emit('toast', { text: 'Merge matching eggs until one starts stirring' }) : hatch(i); S.board[i] = null;
    if (it.c === 'en') S.energy += amt; else S.coins += amt;
    emit('gain', { at: i, kind: it.c === 'en' ? 'energy' : 'coins', n: amt }); done();
  }
  /* Every energy and coin piece on the board at once */
  const boosters = () => S.board.map((x, i) => x && x.t === 'f' && (x.c === 'en' || x.c === 'co') ? i : -1).filter(i => i >= 0);
  function collectAll() { const l = boosters(); if (!l.length) return false; const got = {}; l.forEach(i => { const it = S.board[i], k = it.c === 'en' ? 'energy' : 'coins', n = CHAINS[it.c].use[it.l - 1]; S.board[i] = null; S[k] += n; got[k] = (got[k] || 0) + n; emit('gain', { at: i, kind: k, n }); }); emit('reward', { r: got }); done(); return true; }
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
    if (r) { const secs = r.secs * (r.tool && S.tools[r.tool] >= 3 ? .75 : 1) / ((S.fever ? 1 + S.fever.tier * .5 : 1) * (1 + perk('cook') / 100)); w.cook = r.id; w.start = now(); w.end = now() + secs * 1000; w.rang = false; emit('cook', { at: i }); }
  }
  function tapWare(i) {
    const w = S.board[i];
    if (w.cook) {
      if (now() < w.end) return emit('select', { i });
      const to = nearestFree(i); if (to < 0) return emit('toast', { text: 'Clear a square first' });
      put({ t: 'd', c: w.cook }, to); const tl = RECIPES[w.cook].tool; if (tl) { S.tools[tl] = (S.tools[tl] || 0) + 1; if (S.tools[tl] === 3) emit('toast', { text: `${TOOL[tl].name} mastered. Its dishes cook faster now` }); } Object.assign(w, { in: [], cook: null, end: 0 }); goal('cook'); emit('spawn', { from: i, to, big: true }); return done();
    }
    if (w.in.length) { const to = nearestFree(i); if (to < 0) return; const [c, l] = w.in.pop(); put(F(c, l), to); emit('spawn', { from: i, to }); return done(); }
    emit('select', { i });
  }
  function skipCook(i) { const w = S.board[i]; if (!w?.cook || now() >= w.end) return; if (S.tickets < 1) return emit('toast', { text: 'No quick-cook tickets left' }); S.tickets--; w.end = now(); done(); }
  /* A part, or a smaller basket, can go straight into a bigger one of its kind. The sums match merging pairs by hand. */
  const units = g => Math.pow(2, g.l - 1) + (g.x || 0), nextUnits = g => Math.pow(2, g.l - 1);
  const feeds = (part, g) => part && g && part.t === 'g' && g.t === 'g' && part.c === g.c && part.l < g.l && g.l < GEN_MAX;
  function grow(g, n) { const o = { ...g, x: (g.x || 0) + n }; while (o.l < GEN_MAX && o.x >= nextUnits(o)) { o.x -= nextUnits(o); o.l++; } if (o.l >= GEN_MAX || !o.x) delete o.x; return o; }
  function partPlan() { /* loose parts on the board, shelf and in parcels, and the basket each would join */
    const spots = [...S.board.map((it, i) => ({ it, i, on: 'board' })), ...S.storage.map((it, i) => ({ it, i, on: 'storage' })), ...S.parcels.map((it, i) => ({ it, i, on: 'parcels' }))].filter(x => x.it && x.it.t === 'g'), plan = [];
    [...new Set(spots.map(x => x.it.c))].forEach(c => { const mine = spots.filter(x => x.it.c === c).sort((a, b) => (b.it.l >= GEN_MIN) - (a.it.l >= GEN_MIN) || (b.it.l < GEN_MAX) - (a.it.l < GEN_MAX) || (b.on === 'board') - (a.on === 'board') || b.it.l - a.it.l), home = mine[0], parts = mine.slice(1).filter(x => x.it.l < GEN_MIN); if (parts.length && home.it.l < GEN_MAX) plan.push({ home, parts }); });
    return plan;
  }
  const looseParts = () => partPlan().reduce((a, p) => a + p.parts.length, 0);
  function useParts() {
    const plan = partPlan(); if (!plan.length) return false; const gone = new Set(), ups = []; let n = 0;
    plan.forEach(({ home, parts }) => { const was = home.it.l, g = grow(home.it, parts.reduce((a, p) => a + units(p.it), 0)); S[home.on][home.i] = g; parts.forEach(p => gone.add(p.it)); n += parts.length; if (g.l > was) ups.push({ c: g.c, l: g.l, at: home.on === 'board' ? home.i : -1 }); });
    S.board = S.board.map(x => gone.has(x) ? null : x); S.storage = S.storage.filter(x => !gone.has(x)); S.parcels = S.parcels.filter(x => !gone.has(x));
    S.stats.merges += n; goal('merge', n); emit('parts', { n, ups }); done(); return true;
  }
  function drop(a, b) {
    const x = S.board[a], y = S.board[b]; if (a === b || !x) return false;
    if (!y) { S.board[b] = x; S.board[a] = null; done(); return 'move'; }
    if (same(x, y)) {
      S.board[a] = null; const n = x.t === 'g' ? grow(y, units(x)) : { ...y, l: y.l + 1 }; put(n, b); S.stats.merges++; goal('merge');
      if (S.day > 1 && n.t === 'f' && !CHAINS[n.c].use && Math.random() < .03) { const to = nearestFree(b); if (to >= 0) { put(F('egg', 1), to); emit('spawn', { from: b, to }); } }
      if (Math.random() < .035 && n.t === 'f' && !CHAINS[n.c].use) { const to = nearestFree(b); if (to >= 0) { put(F('en', 1), to); emit('spawn', { from: b, to }); } }
      emit('merge', { at: b, l: n.l }); tut('merge'); done(); return 'merge';
    }
    if (feeds(x, y) || feeds(y, x)) { const [big, small] = feeds(x, y) ? [y, x] : [x, y], n = grow(big, units(small)); S.board[a] = null; put(n, b); S.stats.merges++; goal('merge'); emit('merge', { at: b, l: n.l }); emit('toast', { text: n.l > big.l ? `${GENS[n.c].name} is now level ${n.l}` : `${GENS[n.c].name}: ${n.x} of ${nextUnits(n)} parts to level ${n.l + 1}` }); done(); return 'merge'; }
    if (y.t === 'w' && fits(y, x)) { S.board[a] = null; addToWare(b, x); emit('plop', { at: b }); done(); return 'cook'; }
    S.board[a] = y; S.board[b] = x; done(); return 'swap';
  }
  const full = it => it.t === 'f' && it.l === CHAINS[it.c].items.length; /* fully grown food sells for its whole value */
  const sellPrice = it => it.t === 'f' ? (CHAINS[it.c].use ? 0 : Math.max(1, Math.floor(itemValue(it.l) / (full(it) ? 1 : 2)))) : it.t === 'd' ? Math.round(recipeValue(RECIPES[it.c]) * 2) : it.t === 'g' ? it.l * 10 : 0;
  function canSell(i) {
    const it = S.board[i]; if (!it || it.t === 'w' || it.t === 'b') return false;
    if (it.t === 'g') return S.board.concat(S.storage).filter(x => x && x.t === 'g' && x.c === it.c && x.l >= it.l).length > 1 && it.l < 7;
    return sellPrice(it) > 0;
  }
  let sold = null; /* the last sale, one piece or many, kept for Undo */
  function undoSell() {
    if (!sold || S.coins < sold.n) return; if (freeCells().length < sold.list.length) return emit('toast', { text: `You need ${sold.list.length} free squares to undo that` });
    S.coins -= sold.n; sold.list.forEach(({ i, it }) => { const to = S.board[i] ? nearestFree(i) : i; S.board[to] = it; emit('spawn', { to }); }); sold = null; done();
  }
  /* Fully grown food nobody is waiting for. Keeps one of anything this restaurant cooks with, and all wild berries. */
  function spares() {
    const keep = new Map(), k = (c, l) => c + '_' + l; openRecipes().forEach(r => r.needs.forEach(([c, l]) => keep.set(k(c, l), 1)));
    const now = new Map(); wantedNow().forEach(([c, l]) => now.set(k(c, l), (now.get(k(c, l)) || 0) + 1)); now.forEach((n, x) => keep.set(x, Math.max(n, keep.get(x) || 0)));
    return S.board.map((it, i) => { if (!it || !full(it) || CHAINS[it.c].use || it.c === 'wild') return -1; const x = k(it.c, it.l), n = keep.get(x) || 0; if (n) { keep.set(x, n - 1); return -1; } return i; }).filter(i => i >= 0);
  }
  const spareCoins = () => spares().reduce((a, i) => a + sellPrice(S.board[i]), 0);
  function sellSpares() { const l = spares(); if (!l.length) return false; const n = spareCoins(); sold = { n, list: l.map(i => ({ i, it: S.board[i] })) }; l.forEach(i => S.board[i] = null); S.coins += n; emit('spares', { cells: l, n }); done(); return true; }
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
  function sell(i) { if (!canSell(i)) return; const n = sellPrice(S.board[i]); sold = { n, list: [{ i, it: S.board[i] }] }; S.board[i] = null; S.coins += n; emit('gain', { at: i, kind: 'coins', n }); done(); }
  function store(i) { const it = S.board[i]; if (!it) return; if (it.t === 'w') return emit('toast', { text: 'Cookware stays on the board' }); if (S.storage.length >= S.slots) return emit('toast', { text: 'The pantry shelf is full' }); S.storage.push(it); S.board[i] = null; done(); }
  function unstore(k) { const to = nearestFree(CELLS - 4); if (to < 0) return emit('toast', { text: 'Clear a square first' }); S.board[to] = S.storage.splice(k, 1)[0]; done(); }
  function mergeStored(a, b) { if (!same(S.storage[a], S.storage[b])) return; S.storage[b] = S.storage[b].t === 'g' ? grow(S.storage[b], units(S.storage[a])) : { ...S.storage[b], l: S.storage[b].l + 1 }; discover(S.storage[b]); S.storage.splice(a, 1); S.stats.merges++; goal('merge'); done(); }

  /* ---- customers ---- */
  function wantItem(easy) {
    const base = [...FOOD, stage().legacy].filter(c => c && chainOpen(c)), local = [...new Set(openRecipes().flatMap(r => r.needs.map(n => n[0])).filter(c => CHAINS[c].region && chainOpen(c)))];
    const c = pick(local.length && Math.random() < .5 ? local : base), n = CHAINS[c].items.length;
    const cap = Math.min(n, 3 + Math.floor(S.day / 6), GENS[c] ? 4 : 6), lo = Math.min(cap, S.day > 12 ? 3 : 2);
    return { c, l: easy ? Math.min(n, 2) : lo + rnd(cap - lo + 1) };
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
      const o = { id: S.nextId++, who: folk.pop(), wants, coins: Math.round((val * 4 + 12) * (1 + finished() * .13)) };
      if (S.day > 1) { if (r < .16) o.extra = { thread: 3 }; else if (r < .26) o.extra = { pack: 1 }; else if (r < .34) o.extra = { gems: 3 }; else if (r < .42) o.extra = { energy: 10 }; else if (r < .46) o.extra = { chest: 1 }; else if (r < .66) o.extra = { egg: 1 };
        const pals = Object.keys(S.helpers); if (pals.length && k === n - 1) { o.who = 'h:' + pick(pals); o.extra = { egg: 2 }; } }
      S.orders.push(o);
    }
  }
  const match = (w, it) => it && (w.dish ? it.t === 'd' && it.c === w.dish : it.t === 'f' && it.c === w.c && it.l === w.l);
  function readiness(o) { const used = new Set(); return o.wants.map(w => { const i = S.board.findIndex((it, k) => !used.has(k) && match(w, it)); if (i >= 0) used.add(i); return i; }); }
  /* Would serving this order take the last ingredient of a dish that is ready to cook for someone else? Returns that order. Only looks at the first three, the ones on screen. */
  function robs(o) {
    const dishes = S.orders.slice(0, 3).filter(q => q !== o && q.wants.some(w => w.dish)); if (!dishes.length || o.wants.every(w => w.dish)) return null;
    const take = new Set(readiness(o)), made = d => S.board.some(x => x && (x.t === 'd' && x.c === d || x.t === 'w' && x.cook === d));
    const can = (r, gone) => S.board.some(w => { if (!w || w.t !== 'w' || w.c !== r.ware) return false; const need = r.needs.map(x => x.join()); if (!w.cook && has(r.needs, w.in)) w.in.forEach(x => need.splice(need.indexOf(x.join()), 1)); const used = new Set(gone); return need.every(x => { const i = S.board.findIndex((it, k) => it && it.t === 'f' && it.c + ',' + it.l === x && !used.has(k)); used.add(i); return i >= 0; }); });
    return dishes.find(q => q.wants.some(w => w.dish && !made(w.dish) && can(RECIPES[w.dish], []) && !can(RECIPES[w.dish], take))) || null;
  }
  function serve(id) {
    const k = S.orders.findIndex(o => o.id === id), o = S.orders[k]; if (!o) return; const r = readiness(o); if (r.includes(-1)) return emit('missing', { o });
    r.forEach(i => S.board[i] = null); o.wants.forEach(w => { if (w.dish) S.served[w.dish] = (S.served[w.dish] || 0) + 1; });
    S.orders.splice(k, 1); o.coins = Math.round(o.coins * (1 + perk('coins') / 100)); S.coins += o.coins; if (chance('gems')) S.gems++; S.team.forEach(id => befriend(id, 1)); if (o.who.startsWith('h:') && o.who.slice(2) in S.helpers) befriend(o.who.slice(2), 5); S.thread += 1; S.dayServed++; S.stats.served++; S.ledger.pts++;
    goal('serve'); emit('served', { o, cells: r }); if (o.extra) reward(o.extra);
    if (!o.who.startsWith('h:')) S.met[folkOf(o.who).id] = (S.met[folkOf(o.who).id] || 0) + 1;
    fever(o); tut('serve'); checkVenue();
    if (!S.orders.length) { S.dayDone = true; goal('days'); }
    done();
  }
  function dayGift() {
    const d = S.day, g = { energy: 25, egg: 2, coins: 40 + d * 4, part: 1 };
    if (d % 2 === 0) { if (S.tickets < 20) g.tickets = 1; else g.coins += 30 + finished() * 10; } if (d % 3 === 0) g.pack = 1; if (d % 5 === 0) { g.gems = 10; g.chest = 1; } if (d % 7 === 0) g.part = 2;
    return g;
  }
  function endDay() {
    if (!S.dayDone) return; sold = null; try { localStorage.setItem(SAVE_KEY + '-backup', JSON.stringify(S)); } catch (e) {} reward(dayGift()); S.day++; const news = [];
    Object.keys(GENS).forEach(k => { if (GENS[k].day ? GENS[k].day === S.day : false) { S.parcels.unshift(GN(k, GEN_MIN)); news.push(GENS[k].name); } });
    Object.keys(WARES).forEach(k => { if (WARES[k].day === S.day) { S.parcels.unshift({ t: 'w', c: k, in: [], cook: null, end: 0 }); news.push(WARES[k].name); } });
    news.push(...syncGens(true)); startDay(); if (news.length) emit('news', { news }); done();
  }

  /* ---- rewards ---- */
  function partKind() { /* skip baskets that cannot grow any more */
    const o = Object.keys(GENS).filter(genOpen), all = [...S.board, ...S.storage, ...S.parcels], can = o.filter(k => !all.some(x => x && x.t === 'g' && x.c === k && x.l >= GEN_MAX)); return pick(can.length ? can : o); }
  function reward(r, quiet) {
    for (const k in r) {
      const n = r[k];
      if (['energy', 'coins', 'gems', 'tickets', 'thread'].includes(k)) S[k] += n;
      else for (let q = 0; q < n; q++) { if (k === 'chest') S.parcels.push({ t: 'b', n: 6 + rnd(3) }); if (k === 'egg') S.parcels.push(F('egg', 1)); if (k === 'part') S.parcels.push(GN(partKind(), S.day > 15 ? 2 : 1)); if (k === 'pack') openPack(); }
    }
    if (!quiet) emit('reward', { r });
  }
  function openPack() {
    const got = [], near = new Set(S.open.map(v => STAGES[VENUE[v]].region)), pool = CARDS.flatMap((x, s) => !x[3] || near.has(x[3]) ? x[2].map((k, c) => [s, c, CARD_ODDS[k.rarity]]) : []), sum = pool.reduce((a, x) => a + x[2], 0);
    for (let q = 0; q < 3; q++) { let t = Math.random() * sum; const [s, c] = pool.find(x => (t -= x[2]) < 0) || pool[0], k = s + '_' + c, dup = !!S.cards[k]; S.cards[k] = (S.cards[k] || 0) + 1; if (dup) S.coins += 15; got.push({ s, c, dup }); }
    emit('pack', { got });
    CARDS.forEach((x, s) => { if (!S.setsDone.includes(s) && x[1].every((_, c) => S.cards[s + '_' + c])) { S.setsDone.push(s); reward({ gems: x[3] ? 80 : 40, energy: 100 }); emit('toast', { text: `Card set finished: ${x[0]}` }); } });
  }

  /* ---- stove fever: serve customers to stoke it, cooldown after ---- */
  function fever(o) {
    if (S.day < 4) return;
    if (!S.fever) { if (now() < S.feverRest) return; S.fever = { tier: 0, pts: 0, end: now() + TUNE.feverMins * 60000 }; emit('toast', { text: 'Stove fever! Serve customers to stoke it' }); }
    S.fever.pts += o.wants.length + (o.wants.some(w => w.dish) ? 1 : 0); const need = 4 + S.fever.tier * 3;
    if (S.fever.tier < 3 && S.fever.pts >= need) { S.fever.pts -= need; S.fever.tier++; reward([{ energy: 20 }, { chest: 1 }, { chest: 1, tickets: 2, gems: 5 }][S.fever.tier - 1]); emit('fever', { tier: S.fever.tier }); }
  }

  /* ---- restaurant ---- */
  const nextReno = () => S.renos.length < RENOS.length ? { key: RENOS[S.renos.length][0], name: stage().labels[S.renos.length], cost: repairCost(finished(), S.renos.length) } : null;
  function renovate() { const r = nextReno(); if (!r || S.coins < r.cost) return false; S.coins -= r.cost; S.renos.push(r.key); reward({ energy: 20 }, true); emit('reno', { r }); const news = syncGens(); if (news.length) emit('toast', { text: `New in your parcels: ${news.join(' and ')}` }); checkVenue(); done(); return true; }
  const mastered = (i = S.stage) => STAGES[i].recipes.filter(r => S.served[r[0]]).length;
  const goalMenu = () => menuGoal(S.stage), venueDone = (id = stage().id) => !!S.venues[id]?.done;
  const missing = k => !JSON.stringify([S.board, S.storage, S.parcels, S.crates]).includes(`"t":"g","c":"${k}"`);
  /* Region baskets arrive one by one as repairs are made, and come along to later restaurants in the region */
  function syncGens() {
    const news = [], st = stage(), n = S.renos.length, first = st.id.endsWith('_1'); if (S.stage === 0 && S.day < 3) return news;
    const at = !first ? [0, 0, 0] : st.legacy ? [1, 3, 5] : [0, 2, 4];
    Object.keys(GENS).filter(k => GENS[k].region === st.region && !S.gens.includes(k) && n >= at[GENS[k].step]).forEach(k => { S.gens.push(k); S.parcels.unshift(GN(k, GEN_MIN + 1)); news.push(GENS[k].name); });
    const old = st.legacy; if (old && genOpen(old) && missing(old)) { S.parcels.unshift(GN(old, GEN_MIN)); news.push(GENS[old].name); }
    return news;
  }
  /* A restaurant is finished once it is repaired and its menu has been served */
  function checkVenue() {
    const st = stage(); if (venueDone() || S.renos.length < RENOS.length || mastered() < goalMenu()) return false;
    S.venues[st.id] = { renos: [...S.renos], done: 1 }; const next = STAGES.find(v => !S.open.includes(v.id)); if (next) S.open.push(next.id);
    reward({ gems: 50, energy: 100, chest: 2 }, true); const all = STAGES.filter(v => v.region === st.region).every(v => venueDone(v.id)); let friends = [];
    if (all) { friends.push(REGION[st.region].guardian); const n = WORLD.regions.filter(r => STAGES.filter(v => v.region === r.id).every(v => venueDone(v.id))).length; [3, 6, 10].forEach((k, i) => { if (n === k) friends.push(WORLD.mythical[i]); }); }
    emit('finished', { id: st.id, next: next?.id, region: all ? st.region : null }); friends.filter(id => !(id in S.helpers)).forEach(id => meet(id, 'guardian')); return true;
  }
  const canTravel = id => S.dayDone && S.open.includes(id) && id !== stage().id;
  /* Moving house: local foods and baskets wait in a crate until you come back */
  function travel(id) {
    if (!canTravel(id)) return false; const from = stage(); S.venues[from.id] = { ...S.venues[from.id], renos: [...S.renos] };
    S.board.forEach((w, i) => { if (w && w.t === 'w') { if (w.cook) { S.parcels.push({ t: 'd', c: w.cook }); } else w.in.forEach(([c, l]) => S.parcels.push(F(c, l))); Object.assign(w, { in: [], cook: null, end: 0 }); } });
    S.stage = VENUE[id]; S.renos = [...(S.venues[id]?.renos || [])]; const news = syncGens(), key = from.id, crate = S.crates[key] = S.crates[key] || [];
    const fitsHere = x => !x || x.t === 'w' || x.t === 'b' || (x.t === 'g' ? !(GENS[x.c].region || GENS[x.c].venue) || genOpen(x.c) : x.t === 'd' ? RECIPES[x.c].stage === S.stage : CHAINS[x.c].use || chainOpen(x.c));
    const move = x => { if (fitsHere(x)) return x; crate.push(x); return null; };
    S.board = S.board.map(move); S.storage = S.storage.map(move).filter(Boolean); S.parcels = S.parcels.map(move).filter(Boolean);
    Object.keys(S.crates).forEach(k => { const back = S.crates[k].filter(fitsHere); if (back.length) { S.parcels.push(...back); S.crates[k] = S.crates[k].filter(x => !fitsHere(x)); } if (!S.crates[k].length) delete S.crates[k]; });
    endDay(); emit('moved', { news }); done(); return true;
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
  const purse = () => Math.round(repairCost(finished(), 3) / 20) * 10; /* about half a repair at any point in the game */
  function buy(what) {
    const sh = shopState(), pay = n => S.gems >= n ? (S.gems -= n, true) : (emit('toast', { text: 'Not enough gems yet' }), false);
    if (what === 'gift') { if (sh.gift) return; sh.gift = true; reward({ energy: 30, gems: 5, tickets: 1 }); }
    if (what === 'energy') { if (!pay(energyPrice())) return; sh.buys++; reward({ energy: 100 }); }
    if (what === 'tickets' && pay(15)) reward({ tickets: 3 });
    if (what === 'chest' && pay(25)) reward({ chest: 1 });
    if (what === 'pack' && pay(40)) reward({ pack: 1 });
    if (what === 'nest' && pay(60)) { S.parcels.push(F('egg', 4)); emit('toast', { text: 'A stirring egg is in your parcels' }); }
    if (what === 'purse' && pay(40)) reward({ coins: purse() });
    if (what === 'slot') { if (S.slots >= TUNE.storageMax) return; if (pay(20)) S.slots++; }
    if (what === 'part') { if (S.coins < 300) return emit('toast', { text: 'Not enough coins yet' }); S.coins -= 300; reward({ part: 1 }); }
    done();
  }
  function claimFound(k) { if (!S.found[k] || S.claimed[k]) return 0; S.claimed[k] = 1; const n = k.startsWith('dish') ? 3 : +k.split('_')[1] >= 5 ? 3 : 1; S.gems += n; done(); return n; }
  function claimAllFound(filter) { let n = 0; Object.keys(S.found).filter(k => !S.claimed[k] && filter(k)).forEach(k => n += claimFound(k)); if (n) emit('reward', { r: { gems: n } }); }

  /* ---- tutorial: 0 tap basket, 1 merge, 2 serve, 3 finished ---- */
  function tut(did) { const was = S.tut; if (S.tut === 0 && did === 'gen' && S.board.some((a, i) => S.board.some((b, j) => i !== j && same(a, b)))) S.tut = 1; if (S.tut <= 1 && did === 'merge') S.tut = 2; if (S.tut <= 2 && did === 'serve') S.tut = 3; if (was !== S.tut) emit('tut'); }

  /* ---- saving ---- */
  /* Every save is kept twice on the device: in localStorage, and in a small database in case the first is ever lost */
  let blank = false, vaultOpen = null, vaultReady = false, savedAt = 0;
  const vault = () => vaultOpen = vaultOpen || new Promise((ok, no) => { const q = indexedDB.open('snacklings', 1); q.onupgradeneeded = () => q.result.createObjectStore('save'); q.onsuccess = () => ok(q.result); q.onerror = q.onblocked = () => no(q.error); });
  async function vaultPut(text) { try { const db = await vault(); db.transaction('save', 'readwrite').objectStore('save').put(text, 'game'); } catch (e) { vaultOpen = null; } }
  async function vaultGet() { try { const db = await vault(); return await new Promise(ok => { const q = db.transaction('save').objectStore('save').get('game'); q.onsuccess = () => ok(JSON.parse(q.result || 'null')); q.onerror = () => ok(null); }); } catch (e) { return null; } }
  function write() { saveT = null; S.at = now(); const text = JSON.stringify(S); try { localStorage.setItem(SAVE_KEY, text); savedAt = S.at; } catch (e) {} if (vaultReady) vaultPut(text); }
  /* Runs once at the start. Uses the second copy when the first is missing or older. Never waits long. */
  async function restore() {
    const had = blank, at = loadedAt; let o = null; if (typeof indexedDB !== 'undefined') o = await Promise.race([vaultGet(), new Promise(f => setTimeout(f, 1500, null))]);
    vaultReady = typeof indexedDB !== 'undefined'; if (valid(o) && (had || (o.at || 0) > at)) { S = upgrade(o); syncGens(); checkVenue(); blank = false; tick(); done(); } write(); return !blank;
  }
  let loadedAt = 0;
  const untouched = () => S.day === 1 && !S.dayServed && S.tut < 2; /* nothing here worth keeping yet */
  function done() { if (!saveT) saveT = setTimeout(write, 300); emit('change'); }
  const pack = () => btoa(unescape(encodeURIComponent(JSON.stringify(S))));
  const valid = o => o && (o.v === 1 ? LEGACY_STAGE[o.stage] : o.v === 2 && STAGES[o.stage]) && Array.isArray(o.board) && [72, CELLS].includes(o.board.length) && Array.isArray(o.orders);
  /* Older saves used an 8-wide board */
  /* Version 1 had six restaurants. Each has a home on the Bell Road, so repairs, dishes and progress carry straight over. */
  function toRoad(o) {
    if (o.v !== 1) return o; const at = old => GENS[LEGACY_STAGE[old]].venue, all = RENOS.map(r => r[0]); o = JSON.parse(JSON.stringify(o));
    o.venues = {}; (o.doneStages || []).forEach(i => o.venues[at(i)] = { renos: all, done: 1 }); const here = at(o.stage); o.open = [...new Set([...Object.keys(o.venues), here])]; if (o.open.length > 1) { const next = STAGES.find(v => !o.open.includes(v.id)); if (next) o.open.push(next.id); }
    o.stage = VENUE[here]; o.v = 2; o.gens = []; o.moved = 1; return o;
  }
  /* Trade retired snacklings for animated ones, keeping friendship, kitchen places and visits */
  function trade(o) {
    const gone = Object.keys(o.helpers).filter(id => RETIRED[id]); if (!gone.length) return o; const to = {}; o.retired = { ...o.retired }; o.swapped = [...(o.swapped || [])];
    gone.forEach(id => {
      const r = RETIRED[id], p = o.helpers[id], free = l => l.map(x => HELPER[x]).filter(h => h && h.rarity !== 'Starter' && !(h.id in o.helpers)), near = free(REGION[r.region].eggs), h = near.find(x => x.perk === r.perk) || near[0] || free(WORLD.regions.flatMap(x => x.eggs))[0];
      o.retired[id] = p; delete o.helpers[id]; if (!h) return; to[id] = h.id; o.helpers[h.id] = p; o.dex[h.id] = 1;
      let now = h.id; for (let k = 0; k < (p >= GROW[2] ? 2 : p >= GROW[1] ? 1 : 0); k++) { const next = CREATURES[now].next; if (next.length > 1) { o.choose.push(h.id); break; } if (next.length) { now = next[0]; o.forms[h.id] = now; o.dex[now] = 1; } }
      o.swapped.push([id, h.id]);
    });
    o.team = o.team.map(id => to[id] || id).filter((id, i, a) => id in o.helpers && a.indexOf(id) === i); o.orders.forEach(q => { const id = q.who.slice(2); if (q.who.startsWith('h:') && RETIRED[id]) q.who = to[id] ? 'h:' + to[id] : 'posy_thimble'; }); return o;
  }
  const greeted = () => { S.swapped = []; done(); };
  function upgrade(o) { o = toRoad(o); if (o.board.length === 72) { const b = Array(CELLS).fill(null); o.board.forEach((x, i) => b[Math.floor(i / 8) * COLS + i % 8] = x); o.board = b; } o = Object.assign(fresh(), o); o.slots = Math.max(o.slots, TUNE.storageStart); if (o.day > 5 && ![...o.board, ...o.storage, ...o.parcels].some(x => x && x.t === 'g' && x.c === 'bramble')) o.parcels.unshift(GN('bramble', GEN_MIN)); return trade(o); }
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
    if (valid(o)) { if (o.v === 1 && !read(SAVE_KEY + '-before-road')) try { localStorage.setItem(SAVE_KEY + '-before-road', JSON.stringify(o)); } catch (e) {} S = upgrade(o); loadedAt = o.at || 0; syncGens(); checkVenue(); } else { blank = true; begin(); }
    if (!S.goals || now() > S.goals.end) newGoals(); if (S.goals.last !== dayKey()) { S.goals.last = dayKey(); goal('login'); }
    tick(); write();
  }
  const reset = () => { try { localStorage.removeItem(SAVE_KEY + '-backup'); } catch (e) {} sold = null; begin(); write(); done(); };
  return { places, swapTeam, fillTeam, restore, untouched, get savedAt() { return savedAt; }, spares, spareCoins, sellSpares, boosters, collectAll, robs, purse, grown, perk, maxEnergy, toggleTeam, feed, berryCell, tidy, looseParts, useParts, nextUnits, feeds, undoSell, get sold() { return sold; }, plan, cookNow, rest, fill, init, on: f => listeners.push(f), get S() { return S; }, tick, energyWait, stage, genOpen, chainOpen, wareOpen, recipeOpen, openRecipes, same, fits, tapGen, useItem, tapChest, tapWare, skipCook, drop, canSell, sellPrice, sell, store, unstore, mergeStored, openParcel,
    readiness, match, serve, dayGift, endDay, nextReno, renovate, mastered, finished, goalMenu, venueDone, canTravel, travel, greeted, form, perkOf, choose, partner, swapLook, region, menu, syncGens, claimGoal, ledgerReady, claimLedger, tinInit, tinMerge, shopState, energyPrice, buy, claimAllFound, pack, unpack, packShort, peek, adopt, reset, reward, write, done };
})();
